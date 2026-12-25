// Subtle procedural Web Audio synthesizer — silent by default until toggled on.
// Tuned to avoid pops, clipping, and resume glitches on mobile browsers.

const PENTATONIC = [220, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33];

export class WorldAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private droneGain: GainNode | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private pendingTimeouts: Set<number> = new Set();
  private suspendTimer: number | null = null;
  private lastChimeTime = 0;
  private targetEnergy = 0;
  private enabled = false;
  private disposed = false;

  private readonly handleVisibilityChange = (): void => {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    if (document.hidden) {
      this.fadeMasterTo(0.0, 0.12);
    } else {
      void this.resumeAndFadeIn();
    }
  };

  public isEnabled(): boolean {
    return this.enabled;
  }

  public toggle(): boolean {
    if (!this.enabled) {
      this.enable();
    } else {
      this.disable();
    }
    return this.enabled;
  }

  private clearSuspendTimer(): void {
    if (this.suspendTimer !== null) {
      window.clearTimeout(this.suspendTimer);
      this.suspendTimer = null;
    }
  }

  private clearPendingTimeouts(): void {
    this.pendingTimeouts.forEach((id) => window.clearTimeout(id));
    this.pendingTimeouts.clear();
  }

  private enable(): void {
    if (this.disposed) return;
    this.clearSuspendTimer();

    if (!this.ctx) {
      this.init();
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
    this.enabled = true;
    void this.resumeAndFadeIn();
  }

  private async resumeAndFadeIn(): Promise<void> {
    const ctx = this.ctx;
    if (!ctx || !this.enabled || this.disposed) return;

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return;
      }
    }

    if (!this.enabled || this.disposed || this.ctx !== ctx) return;
    this.startDrone();
    this.fadeMasterTo(0.14, 0.45);
    this.updateWorldEnergy(this.targetEnergy);
  }

  private disable(): void {
    this.enabled = false;
    this.clearPendingTimeouts();
    this.clearSuspendTimer();

    this.fadeMasterTo(0.0, 0.18);

    // Wait for fade-out to finish before stopping oscillators and suspending
    // so mobile audio hardware never emits a stop/cut pop.
    this.suspendTimer = window.setTimeout(() => {
      this.suspendTimer = null;
      if (this.enabled || this.disposed) return;
      this.stopDrone();
      if (this.ctx && this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => undefined);
      }
    }, 260);
  }

  private fadeMasterTo(target: number, durationSec: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const gain = this.masterGain.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(target, now + durationSec);
  }

  private init(): void {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();

    // Soft limiter prevents digital clipping/crackling on phone speakers
    this.limiter = this.ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -12;
    this.limiter.knee.value = 24;
    this.limiter.ratio.value = 6;
    this.limiter.attack.value = 0.01;
    this.limiter.release.value = 0.2;
    this.limiter.connect(this.ctx.destination);

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0;
    this.masterGain.connect(this.limiter);

    // Gentle low-pass filter keeps ambient pad smooth on small speakers
    this.droneFilter = this.ctx.createBiquadFilter();
    this.droneFilter.type = 'lowpass';
    this.droneFilter.frequency.value = 290;
    this.droneFilter.Q.value = 0.7;
    this.droneFilter.connect(this.masterGain);

    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.14;
    this.droneGain.connect(this.droneFilter);
  }

  private startDrone(): void {
    if (!this.ctx || !this.droneGain || this.droneOsc1 || this.droneOsc2) return;
    const now = this.ctx.currentTime;

    // Pure sine waves avoid harsh buzz/resonance on mobile speakers
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(164.81, now); // E3
    osc1.connect(this.droneGain);
    osc1.start(now);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(220.0, now); // A3
    osc2.connect(this.droneGain);
    osc2.start(now);

    this.droneOsc1 = osc1;
    this.droneOsc2 = osc2;
  }

  private stopDrone(): void {
    const osc1 = this.droneOsc1;
    const osc2 = this.droneOsc2;
    this.droneOsc1 = null;
    this.droneOsc2 = null;

    for (const osc of [osc1, osc2]) {
      if (!osc) continue;
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore already-stopped oscillators
      }
    }
  }

  public updateWorldEnergy(ratio: number): void {
    this.targetEnergy = Math.min(1, Math.max(0, ratio));
    if (!this.ctx || !this.droneGain || !this.enabled || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const target = 0.12 + this.targetEnergy * 0.14;
    this.droneGain.gain.cancelScheduledValues(now);
    this.droneGain.gain.setValueAtTime(this.droneGain.gain.value, now);
    this.droneGain.gain.linearRampToValueAtTime(target, now + 0.8);
  }

  public playChime(noteIndex = 0, volume = 0.28): void {
    if (!this.enabled || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;

    // Rate-limit overlapping taps so mobile audio buffers don't crackle
    const nowMs = performance.now();
    if (nowMs - this.lastChimeTime < 65) return;
    this.lastChimeTime = nowMs;

    const now = this.ctx.currentTime;
    const freq = PENTATONIC[Math.abs(noteIndex) % PENTATONIC.length] ?? 220;
    const peak = Math.min(0.28, Math.max(0.05, volume));

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const overtone = this.ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.value = 0.14;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.035);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);
    env.gain.linearRampToValueAtTime(0.0, now + 1.32);

    osc.connect(env);
    overtone.connect(overtoneGain);
    overtoneGain.connect(env);
    env.connect(this.masterGain);

    osc.onended = () => {
      osc.disconnect();
      overtone.disconnect();
      overtoneGain.disconnect();
      env.disconnect();
    };

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 1.36);
    overtone.stop(now + 1.36);
  }

  public playSecretChord(): void {
    if (!this.enabled) return;
    [0, 2, 4, 6].forEach((n, idx) => {
      const id = window.setTimeout(() => {
        this.pendingTimeouts.delete(id);
        this.playChime(n, 0.2);
      }, idx * 120);
      this.pendingTimeouts.add(id);
    });
  }

  public dispose(): void {
    this.disposed = true;
    this.enabled = false;
    this.clearPendingTimeouts();
    this.clearSuspendTimer();
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.stopDrone();
    try {
      void this.ctx?.close();
    } catch {
      // Ignore already-closed audio contexts
    }
    this.ctx = null;
    this.masterGain = null;
    this.limiter = null;
    this.droneFilter = null;
    this.droneGain = null;
  }
}
