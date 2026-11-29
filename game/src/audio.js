// Sound, synthesized live with WebAudio — no audio files, no network. A
// punch is a filtered noise burst under a low thump, a block is a short
// metallic ping, the round bell is a struck sine, and the K.O. is a falling
// saw. Everything is a no-op until the first key or click, because browsers
// only let audio start after a gesture.

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._musicTimer = null;
  }

  init() {
    if (this.ctx) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freq, dur, type, gain, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(amp);
    amp.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  _noise(dur, gain, filterFreq) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(this.ctx.destination);
    src.start(t0);
  }

  /** A landing blow: noise crack over a low thump. Heavier moves thump lower. */
  punch(heavy) {
    this._noise(0.09, heavy ? 0.5 : 0.32, heavy ? 900 : 1600);
    this._tone(heavy ? 90 : 130, 0.12, 'sine', 0.5, 45);
  }

  block() {
    this._tone(1250, 0.07, 'square', 0.12, 900);
    this._noise(0.05, 0.14, 3200);
  }

  whiff() {
    this._noise(0.08, 0.1, 700);
  }

  jump() {
    this._tone(280, 0.12, 'sine', 0.1, 520);
  }

  special() {
    this._noise(0.22, 0.3, 2400);
    this._tone(220, 0.25, 'sawtooth', 0.14, 880);
  }

  bell() {
    this._tone(880, 0.7, 'sine', 0.22);
    this._tone(1318, 0.5, 'sine', 0.1);
  }

  ko() {
    this._tone(392, 0.9, 'sawtooth', 0.22, 55);
    this._noise(0.5, 0.3, 500);
  }

  click() {
    this._tone(660, 0.05, 'square', 0.08);
  }
}
