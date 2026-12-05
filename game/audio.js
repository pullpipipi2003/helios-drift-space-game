// Offline procedural WebAudio synthesizer for plasma thrusters, active sonar chirps, and relic chimes.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.thrustGain = null;
    this.thrustFilter = null;
  }

  unlock() {
    if (this.muted || this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 56;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 140;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.0001;

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();

      this.thrustFilter = filter;
      this.thrustGain = gain;
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted && this.thrustGain && this.ctx) {
      this.thrustGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.05);
    }
    return this.muted;
  }

  updateThrusterSynth(thrusting, braking) {
    if (!this.ctx || !this.thrustGain || this.muted) return;
    const now = this.ctx.currentTime;
    const target = thrusting ? 0.055 : braking ? 0.032 : 0.0001;
    const cutoff = thrusting ? 260 : 150;
    this.thrustGain.gain.setTargetAtTime(target, now, 0.06);
    this.thrustFilter.frequency.setTargetAtTime(cutoff, now, 0.08);
  }

  playSonarPing(echoCount = 2) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this.tone(412, 824, 0.34, 0.07, 'sine', now);
    const replies = Math.min(4, Math.max(1, echoCount));
    for (let i = 0; i < replies; i++) {
      this.tone(620 + i * 90, 520 + i * 70, 0.22, 0.03, 'triangle', now + 0.22 + i * 0.14);
    }
  }

  playDiscoveryChime() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((freq, idx) => {
      this.tone(freq, freq * 1.005, 0.45, 0.055, 'triangle', now + idx * 0.08);
    });
  }

  playWarpJump() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this.tone(120, 680, 0.55, 0.08, 'sawtooth', now);
    this.tone(240, 960, 0.50, 0.05, 'sine', now + 0.06);
  }

  tone(startFreq, endFreq, duration, volume, type, when) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, when);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), when + duration);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(volume, when + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(when);
    osc.stop(when + duration + 0.03);
  }
}
