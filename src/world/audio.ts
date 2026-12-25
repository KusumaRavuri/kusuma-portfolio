// Subtle click-only Web Audio chimes — silent by default until toggled on,
// with zero continuous background hum so phones stay completely quiet when idle
// or rotating between portrait and landscape.

const PENTATONIC = [220, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33];

type AudioParamWithHold = AudioParam & {
  cancelAndHoldAtTime?: (time: number) => AudioParam;
};

export class WorldAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private pendingTimeouts: Set<number> = new Set();
  private suspendTimer: number | null = null;
  private rotationResumeTimer: number | null = null;
  private lastViewportWidth = 0;
  private lastViewportHeight = 0;
  private lastChimeTime = 0;
  private rotating = false;
  private enabled = false;
  private disposed = false;

  private readonly handleVisibilityChange = (): void => {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    if (document.hidden) {
      this.clearRotationTimer();
      this.clearPendingTimeouts();
      this.fadeMasterTo(0.0, 0.06);
      this.scheduleSuspend(100);
    } else if (!this.rotating) {
      void this.resumeContext();
    }
  };

  private readonly handleOrientationChange = (): void => {
    if (!this.enabled || !this.ctx) return;
    this.pauseForLayoutChange();
  };

  private readonly handleResize = (): void => {
    if (!this.enabled || !this.ctx) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dw = Math.abs(w - this.lastViewportWidth);
    const dh = Math.abs(h - this.lastViewportHeight);
    this.lastViewportWidth = w;
    this.lastViewportHeight = h;
    if (dw < 24 && dh < 120) return;
    this.pauseForLayoutChange();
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

  private clearRotationTimer(): void {
    if (this.rotationResumeTimer !== null) {
      window.clearTimeout(this.rotationResumeTimer);
      this.rotationResumeTimer = null;
    }
  }

  private clearPendingTimeouts(): void {
    this.pendingTimeouts.forEach((id) => window.clearTimeout(id));
    this.pendingTimeouts.clear();
  }

  private scheduleSuspend(delayMs: number): void {
    this.clearSuspendTimer();
    this.suspendTimer = window.setTimeout(() => {
      this.suspendTimer = null;
      if ((this.enabled && !this.rotating && !document.hidden) || this.disposed) return;
      if (this.ctx && this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => undefined);
      }
    }, delayMs);
  }

  private pauseForLayoutChange(): void {
    this.rotating = true;
    this.clearPendingTimeouts();
    this.fadeMasterTo(0.0, 0.03);
    this.scheduleSuspend(50);

    this.clearRotationTimer();
    this.rotationResumeTimer = window.setTimeout(() => {
      this.rotationResumeTimer = null;
      this.rotating = false;
      if (this.enabled && !document.hidden && !this.disposed) {
        void this.resumeContext();
      }
    }, 520);
  }

  private enable(): void {
    if (this.disposed) return;
    this.clearSuspendTimer();
    this.clearRotationTimer();
    this.rotating = false;
    this.lastViewportWidth = window.innerWidth;
    this.lastViewportHeight = window.innerHeight;

    if (!this.ctx) {
      this.init();
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
      window.addEventListener('orientationchange', this.handleOrientationChange);
      window.addEventListener('resize', this.handleResize);
    }
    this.enabled = true;
    void this.resumeContext();
  }

  private async resumeContext(): Promise<void> {
    const ctx = this.ctx;
    if (!ctx || !this.enabled || this.rotating || this.disposed) return;

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return;
      }
    }

    if (!this.enabled || this.rotating || this.disposed || this.ctx !== ctx) return;
    this.fadeMasterTo(0.18, 0.08);
  }

  private disable(): void {
    this.enabled = false;
    this.rotating = false;
    this.clearPendingTimeouts();
    this.clearRotationTimer();
    this.fadeMasterTo(0.0, 0.12);
    this.scheduleSuspend(180);
  }

  private holdParam(param: AudioParam, now: number): void {
    const p = param as AudioParamWithHold;
    if (typeof p.cancelAndHoldAtTime === 'function') {
      p.cancelAndHoldAtTime(now);
    } else {
      param.cancelScheduledValues(now);
      param.setValueAtTime(param.value, now);
    }
  }

  private fadeMasterTo(target: number, durationSec: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const gain = this.masterGain.gain;
    this.holdParam(gain, now);
    gain.linearRampToValueAtTime(target, now + durationSec);
  }

  private init(): void {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx({ latencyHint: 'playback' });
    } catch {
      this.ctx = new AudioCtx();
    }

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
  }

  public updateWorldEnergy(_ratio: number): void {
    // No continuous background drone — kept for SceneEngine compatibility
  }

  public playChime(noteIndex = 0, volume = 0.28): void {
    if (
      !this.enabled ||
      this.rotating ||
      !this.ctx ||
      !this.masterGain ||
      this.ctx.state !== 'running'
    ) {
      return;
    }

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
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
    env.gain.linearRampToValueAtTime(0.0, now + 1.28);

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
    osc.stop(now + 1.32);
    overtone.stop(now + 1.32);
  }

  public playSecretChord(): void {
    if (!this.enabled || this.rotating) return;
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
    this.rotating = false;
    this.clearPendingTimeouts();
    this.clearSuspendTimer();
    this.clearRotationTimer();
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('orientationchange', this.handleOrientationChange);
    window.removeEventListener('resize', this.handleResize);
    try {
      void this.ctx?.close();
    } catch {
      // Ignore already-closed audio contexts
    }
    this.ctx = null;
    this.masterGain = null;
    this.limiter = null;
  }
}
