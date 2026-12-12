// Zero-dependency Web Audio synthesizer for porcelain chimes, slashes, and Shatter chords.

export class CourtAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx && typeof window !== 'undefined') {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (Ctor) this.ctx = new Ctor();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, endFreq, duration, type = 'sine', volume = 0.08, delay = 0) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playCardHover() {
    this.tone(740, 880, 0.06, 'sine', 0.025);
  }

  playAttack() {
    this.tone(420, 120, 0.14, 'triangle', 0.11);
    this.tone(980, 620, 0.08, 'sine', 0.05, 0.02);
  }

  playBlock() {
    this.tone(240, 320, 0.16, 'sine', 0.09);
    this.tone(520, 660, 0.14, 'triangle', 0.05, 0.03);
  }

  playShatter() {
    this.tone(587.3, 587.3, 0.35, 'triangle', 0.11, 0);
    this.tone(880, 880, 0.38, 'sine', 0.09, 0.03);
    this.tone(1174.6, 1174.6, 0.42, 'sine', 0.07, 0.06);
  }

  playTurnEnd() {
    this.tone(330, 220, 0.22, 'triangle', 0.07);
  }

  playVictory() {
    [440, 554.37, 659.25, 880].forEach((f, idx) => {
      this.tone(f, f * 1.01, 0.45, 'sine', 0.08, idx * 0.08);
    });
  }
}
