// Audio is intentionally disabled throughout the portfolio.
// Keep this class API so existing interactions continue to work silently.

export class WorldAudio {
  public isEnabled(): boolean {
    return false;
  }

  public toggle(): boolean {
    return false;
  }

  public updateWorldEnergy(_ratio: number): void {
    // Intentionally silent.
  }

  public playChime(_noteIndex = 0, _volume = 0.35): void {
    // Intentionally silent.
  }

  public playSecretChord(): void {
    // Intentionally silent.
  }

  public dispose(): void {
    // No audio resources are created.
  }
}
