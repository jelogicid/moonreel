// Procedural Web Audio API sound effects (100% offline, zero external audio assets).

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastTick = 0;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        try {
          this.ctx = new AudioCtx();
        } catch {
          return null;
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, endFreq, duration, type = 'sine', gainVal = 0.12) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  cast() {
    this.playTone(280, 620, 0.18, 'triangle', 0.1);
  }

  splash() {
    this.playTone(240, 85, 0.24, 'sine', 0.14);
  }

  bite() {
    this.playTone(660, 880, 0.1, 'sine', 0.14);
    setTimeout(() => this.playTone(990, 1180, 0.12, 'sine', 0.12), 70);
  }

  reelTick(tension) {
    const now = performance.now ? performance.now() : Date.now();
    if (now - this.lastTick < 75) return;
    this.lastTick = now;
    const pitch = 220 + tension * 340;
    this.playTone(pitch, pitch * 1.05, 0.04, 'triangle', 0.045);
  }

  catchSuccess(rarity) {
    const base = rarity === 'legendary' ? 523 : rarity === 'epic' ? 494 : 440;
    this.playTone(base, base * 1.25, 0.14, 'triangle', 0.13);
    setTimeout(() => this.playTone(base * 1.25, base * 1.5, 0.18, 'triangle', 0.13), 110);
    setTimeout(() => this.playTone(base * 1.5, base * 2, 0.26, 'sine', 0.14), 220);
  }

  snap() {
    this.playTone(340, 70, 0.25, 'sawtooth', 0.13);
  }

  buy() {
    this.playTone(587, 880, 0.12, 'sine', 0.11);
  }
}
