// Subtle procedural Web Audio synthesizer — silent by default until toggled on.
// Zero external audio assets.

const PENTATONIC = [220, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33];

export class WorldAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private enabled = false;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public toggle(): boolean {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.ensureContext();
      if (this.ctx?.state === 'suspended') {
        void this.ctx.resume();
      }
      if (this.master && this.ctx) {
        this.master.gain.cancelScheduledValues(this.ctx.currentTime);
        this.master.gain.setTargetAtTime(0.18, this.ctx.currentTime, 0.25);
      }
      this.playChime(2, 0.45);
    } else if (this.master && this.ctx) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.18);
    }
    return this.enabled;
  }

  private ensureContext(): void {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.0001;
    this.master.connect(this.ctx.destination);

    // Subtle deep midnight ambient pad
    const droneGain = this.ctx.createGain();
    droneGain.gain.value = 0.12;
    this.droneFilter = this.ctx.createBiquadFilter();
    this.droneFilter.type = 'lowpass';
    this.droneFilter.frequency.value = 180;
    this.droneFilter.Q.value = 1.2;

    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = 55; // A1
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 82.41; // E2

    osc1.connect(this.droneFilter);
    osc2.connect(this.droneFilter);
    this.droneFilter.connect(droneGain);
    droneGain.connect(this.master);

    osc1.start();
    osc2.start();
  }

  public updateWorldEnergy(ratio: number): void {
    if (!this.droneFilter || !this.ctx) return;
    const targetFreq = 160 + ratio * 380;
    this.droneFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.6);
  }

  public playChime(noteIndex = 0, volume = 0.35): void {
    if (!this.enabled || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const freq = PENTATONIC[Math.abs(noteIndex) % PENTATONIC.length] ?? 220;

    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2.0, now);

    const overGain = this.ctx.createGain();
    overGain.gain.value = 0.12;

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(volume, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);

    osc.connect(env);
    overtone.connect(overGain);
    overGain.connect(env);
    env.connect(this.master);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 1.7);
    overtone.stop(now + 1.7);
  }

  public playSecretChord(): void {
    if (!this.enabled || !this.ctx || !this.master) return;
    [3, 4, 6, 7].forEach((n, idx) => {
      window.setTimeout(() => this.playChime(n, 0.22), idx * 110);
    });
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.master = null;
      this.droneFilter = null;
    }
  }
}
