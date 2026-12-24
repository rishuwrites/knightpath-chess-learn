// Synthesized Web Audio sound effects — zero external audio files required.

class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(freq: number, endFreq: number, duration: number, type: OscillatorType, volume: number, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public move() {
    this.playTone(260, 140, 0.065, 'triangle', 0.16);
  }

  public capture() {
    this.playTone(190, 80, 0.09, 'sawtooth', 0.11);
    this.playTone(420, 160, 0.05, 'triangle', 0.09);
  }

  public check() {
    this.playTone(540, 440, 0.09, 'triangle', 0.13);
    this.playTone(680, 520, 0.12, 'triangle', 0.11, 0.05);
  }

  public castle() {
    this.playTone(240, 130, 0.06, 'triangle', 0.14);
    this.playTone(290, 150, 0.06, 'triangle', 0.14, 0.09);
  }

  public star() {
    this.playTone(587.33, 587.33, 0.11, 'sine', 0.14);
    this.playTone(880, 880, 0.18, 'triangle', 0.14, 0.07);
  }

  public correct() {
    this.playTone(523.25, 523.25, 0.1, 'triangle', 0.14);
    this.playTone(659.25, 659.25, 0.1, 'triangle', 0.14, 0.08);
    this.playTone(783.99, 783.99, 0.2, 'triangle', 0.14, 0.16);
  }

  public wrong() {
    this.playTone(210, 165, 0.13, 'sawtooth', 0.09);
    this.playTone(165, 130, 0.16, 'sawtooth', 0.09, 0.09);
  }

  public complete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, n, i === notes.length - 1 ? 0.38 : 0.14, 'triangle', 0.15, i * 0.09);
    });
  }

  public promote() {
    this.playTone(440, 660, 0.12, 'triangle', 0.14);
    this.playTone(660, 880, 0.18, 'triangle', 0.14, 0.08);
  }
}

export const sounds = new SoundEngine();
