// Sound synthesis: every effect is a tiny WebAudio oscillator recipe —
// card snaps, suit chimes, warden thuds, resonance arpeggios, win/loss
// stingers. No audio files, no network; starts on first user gesture.

const SUIT_NOTES = { ember: 392, tide: 523.25, thorn: 440, star: 659.25 };

export class SoundSynth {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur = 0.14, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur = 0.1, gain = 0.08, delay = 0) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const amp = ctx.createGain();
    amp.gain.value = gain;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1600;
    src.connect(filter).connect(amp).connect(ctx.destination);
    src.start(t0);
  }

  cardPlay(suit) {
    this.noise(0.07, 0.07);
    this.tone(SUIT_NOTES[suit] || 440, 0.16, 'triangle', 0.1);
  }

  cardDraw() { this.noise(0.05, 0.04); }

  hitWarden(big = false) {
    this.tone(big ? 90 : 130, 0.22, 'sawtooth', 0.14, 55);
    this.noise(0.12, 0.1);
  }

  hitPlayer(big = false) {
    this.tone(big ? 75 : 110, 0.26, 'square', 0.1, 48);
    this.noise(0.14, 0.09);
  }

  shieldUp() { this.tone(740, 0.18, 'sine', 0.08, 990); }

  resonance(suit, grand = false) {
    const base = SUIT_NOTES[suit] || 440;
    const steps = grand ? [1, 1.25, 1.5, 2, 2.5] : [1, 1.5, 2];
    steps.forEach((mult, i) => this.tone(base * mult, 0.22, 'triangle', 0.11, null, i * 0.07));
  }

  summon() {
    this.tone(262, 0.3, 'triangle', 0.1, 523);
    this.noise(0.16, 0.05, 0.05);
  }

  floorClear() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.12, null, i * 0.11));
  }

  victory() {
    [392, 523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.42, 'triangle', 0.13, null, i * 0.13));
  }

  defeat() {
    [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.5, 'sine', 0.12, f * 0.94, i * 0.2));
  }

  uiClick() { this.tone(880, 0.06, 'sine', 0.05); }
}
