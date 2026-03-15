class HapticsManager {
  private enabled = true;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  private vibrate(pattern: number | number[]): void {
    if (!this.enabled) return;
    try {
      navigator?.vibrate?.(pattern);
    } catch {
      // Vibration API not available
    }
  }

  pathExtend(): void {
    this.vibrate(15);
  }

  connectionMade(): void {
    this.vibrate(30);
  }

  levelComplete(): void {
    this.vibrate([50, 30, 50, 30, 100]);
  }

  buttonTap(): void {
    this.vibrate(10);
  }

  error(): void {
    this.vibrate([30, 20, 30]);
  }
}

export const haptics = new HapticsManager();
