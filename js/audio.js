/* ==========================================================================
   Chameleon Theodolite – Procedural Web Audio Feedback
   ========================================================================== */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, duration, type = 'sine', volume = 0.12, endFreq = null, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playPigmentShift() {
    this.playTone(460, 0.09, 'triangle', 0.09, 690);
  }

  playFire() {
    this.playTone(620, 0.14, 'sawtooth', 0.07, 260);
  }

  playSuccess() {
    this.playTone(523.25, 0.14, 'sine', 0.11, null, 0);
    this.playTone(659.25, 0.16, 'sine', 0.11, null, 0.07);
    this.playTone(783.99, 0.22, 'triangle', 0.12, null, 0.14);
  }

  playError() {
    this.playTone(190, 0.18, 'sawtooth', 0.11, 110, 0);
    this.playTone(145, 0.2, 'square', 0.08, 95, 0.08);
  }

  playPredatorHit() {
    this.playTone(320, 0.22, 'sawtooth', 0.14, 90, 0);
    this.playTone(180, 0.35, 'sawtooth', 0.14, 55, 0.12);
  }

  playLevelWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, 'triangle', 0.12, null, idx * 0.09);
    });
  }
}
