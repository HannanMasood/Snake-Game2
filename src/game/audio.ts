class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'square',
    volume = 0.06,
    delaySec = 0,
    endFreq?: number
  ): void {
    if (this.muted) return;
    this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;

    try {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + durationSec + 0.015);
    } catch {
      // Ignore audio scheduling errors in restricted contexts
    }
  }

  public playStart(): void {
    this.playTone(330, 0.07, 'square', 0.05, 0);
    this.playTone(440, 0.07, 'square', 0.05, 0.07);
    this.playTone(587.33, 0.12, 'square', 0.055, 0.14);
  }

  public playTurn(): void {
    this.playTone(185, 0.028, 'triangle', 0.03, 0, 145);
  }

  public playEat(): void {
    this.playTone(523.25, 0.055, 'square', 0.055, 0, 783.99);
    this.playTone(783.99, 0.065, 'square', 0.045, 0.05, 1046.5);
  }

  public playBonusSpawn(): void {
    this.playTone(659.25, 0.06, 'triangle', 0.045, 0);
    this.playTone(880, 0.08, 'triangle', 0.045, 0.065);
  }

  public playBonusEat(): void {
    this.playTone(523.25, 0.06, 'square', 0.055, 0);
    this.playTone(659.25, 0.06, 'square', 0.055, 0.055);
    this.playTone(783.99, 0.06, 'square', 0.055, 0.11);
    this.playTone(1046.5, 0.14, 'square', 0.06, 0.165);
  }

  public playPause(paused: boolean): void {
    if (paused) {
      this.playTone(440, 0.06, 'square', 0.04, 0);
      this.playTone(320, 0.08, 'square', 0.04, 0.065);
    } else {
      this.playTone(320, 0.06, 'square', 0.04, 0);
      this.playTone(440, 0.08, 'square', 0.04, 0.065);
    }
  }

  public playGameOver(): void {
    this.playTone(330, 0.12, 'sawtooth', 0.055, 0, 260);
    this.playTone(260, 0.14, 'sawtooth', 0.055, 0.11, 190);
    this.playTone(190, 0.24, 'sawtooth', 0.06, 0.23, 95);
  }

  public playNewRecord(): void {
    this.playTone(523.25, 0.08, 'square', 0.055, 0.02);
    this.playTone(659.25, 0.08, 'square', 0.055, 0.1);
    this.playTone(783.99, 0.08, 'square', 0.055, 0.18);
    this.playTone(1046.5, 0.12, 'square', 0.06, 0.26);
    this.playTone(783.99, 0.07, 'square', 0.05, 0.39);
    this.playTone(1046.5, 0.24, 'square', 0.065, 0.47);
  }
}

export const retroAudio = new RetroAudioEngine();
