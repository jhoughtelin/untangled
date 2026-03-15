type SoundName =
  | 'tap' | 'draw' | 'connect' | 'erase' | 'complete'
  | 'perfect' | 'button' | 'unlock' | 'streak' | 'error'
  | 'hint' | 'navigate';

class SoundManager {
  private ctx: AudioContext | null = null;
  private muted = false;

  async init(): Promise<void> {
    try {
      this.ctx = new AudioContext();
    } catch {
      // Audio not available
    }
  }

  private generateTone(frequency: number, duration: number, type: OscillatorType = 'sine'): void {
    if (!this.ctx || this.muted) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  play(name: SoundName, pitchShift?: number): void {
    if (this.muted || !this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();

    switch (name) {
      case 'tap': this.generateTone(800, 0.05, 'sine'); break;
      case 'draw': this.generateTone(600 * (pitchShift ?? 1), 0.03, 'sine'); break;
      case 'connect': this.generateTone(1200, 0.15, 'sine'); break;
      case 'erase': this.generateTone(300, 0.1, 'sawtooth'); break;
      case 'complete':
        this.generateTone(523, 0.15, 'sine');
        setTimeout(() => this.generateTone(659, 0.15, 'sine'), 100);
        setTimeout(() => this.generateTone(784, 0.3, 'sine'), 200);
        break;
      case 'perfect':
        this.generateTone(784, 0.1, 'sine');
        setTimeout(() => this.generateTone(1047, 0.2, 'sine'), 100);
        break;
      case 'button': this.generateTone(700, 0.04, 'square'); break;
      case 'unlock': this.generateTone(880, 0.2, 'sine'); break;
      case 'streak': this.generateTone(660, 0.08, 'sine'); break;
      case 'error': this.generateTone(200, 0.15, 'sawtooth'); break;
      case 'hint': this.generateTone(500, 0.1, 'triangle'); break;
      case 'navigate': this.generateTone(400, 0.06, 'sine'); break;
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }
}

export const soundManager = new SoundManager();
