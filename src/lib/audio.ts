// Gentle Web Audio API sound feedback for games and reward claims

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(val: boolean) {
    this.enabled = val;
  }

  private getCtx(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.08, delay = 0) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public click() {
    this.playTone(520, 0.055, 'triangle', 0.045);
  }

  public correct() {
    this.playTone(587.33, 0.12, 'sine', 0.075, 0);
    this.playTone(880, 0.16, 'sine', 0.075, 0.08);
  }

  public wrong() {
    this.playTone(260, 0.14, 'sawtooth', 0.04, 0);
    this.playTone(210, 0.18, 'sawtooth', 0.04, 0.09);
  }

  public coin() {
    this.playTone(987.77, 0.1, 'sine', 0.07, 0);
    this.playTone(1318.51, 0.22, 'sine', 0.08, 0.07);
  }

  public flip() {
    this.playTone(420, 0.07, 'triangle', 0.04);
  }

  public victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, 'triangle', 0.075, idx * 0.09);
    });
  }
}

export const soundFx = new SoundEngine();
