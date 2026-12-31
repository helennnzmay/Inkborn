const STORE_MUTE = 'mojue.muted';
const STORE_MUSIC = 'mojue.music';
const STORE_SFX = 'mojue.sfx';

export class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.noiseBuf = null;
    this.muted = localStorage.getItem(STORE_MUTE) === '1';
    this.musicOn = localStorage.getItem(STORE_MUSIC) !== '0';
    this.sfxOn = localStorage.getItem(STORE_SFX) !== '0';
    this.ambientOn = false;
    this._amb = null;
    this._pluckTimer = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.72;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.musicOn ? 1 : 0;
    this.musicGain.connect(this.master);
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.sfxOn ? 1 : 0;
    this.sfxGain.connect(this.master);
    return this.ctx;
  }

  get now() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  setMuted(muted) {
    this.muted = muted;
    localStorage.setItem(STORE_MUTE, muted ? '1' : '0');
    if (this.master && this.ctx) {
      this.master.gain.cancelScheduledValues(this.now);
      this.master.gain.setTargetAtTime(muted ? 0 : 0.72, this.now, 0.05);
    }
  }

  toggleMuted() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setMusic(on) {
    this.musicOn = Boolean(on);
    localStorage.setItem(STORE_MUSIC, this.musicOn ? '1' : '0');
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicOn ? 1 : 0, this.now, 0.08);
    }
  }

  setSfx(on) {
    this.sfxOn = Boolean(on);
    localStorage.setItem(STORE_SFX, this.sfxOn ? '1' : '0');
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxOn ? 1 : 0, this.now, 0.04);
    }
  }

  _noise() {
    if (this.noiseBuf) return this.noiseBuf;
    const len = Math.floor(this.ctx.sampleRate * 2);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    return buf;
  }

  _out(vol, music = false) {
    const g = this.ctx.createGain();
    g.gain.value = vol;
    g.connect(music ? this.musicGain : this.sfxGain);
    return g;
  }

  pluck(freq, vol = 0.08, dur = 1.5, music = false) {
    if (!this.ensure()) return;
    const t = this.now;
    const out = this._out(vol, music);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2600;
    lp.Q.value = 0.6;
    lp.connect(out);
    for (const [type, detune, level] of [['triangle', -3, 0.5], ['sine', 4, 0.55], ['sine', 0, 0.2]]) {
      const o = this.ctx.createOscillator();
      o.type = type;
      o.frequency.value = freq;
      o.detune.value = detune;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(level, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(lp);
      o.start(t);
      o.stop(t + dur + 0.06);
    }
  }

  _noiseBurst({ vol = 0.2, dur = 0.18, type = 'bandpass', freq = 900, q = 0.8, sweepTo = null, music = false }) {
    if (!this.ensure()) return;
    const t = this.now;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noise();
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(music ? this.musicGain : this.sfxGain);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  tone({ freq = 220, to = null, dur = 0.5, vol = 0.1, type = 'sine', music = false }) {
    if (!this.ensure()) return;
    const t = this.now;
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(music ? this.musicGain : this.sfxGain);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  seal() {
    if (!this.ensure()) return;
    this.pluck(659.25, 0.055, 0.8);
    setTimeout(() => this.pluck(880, 0.04, 0.9), 55);
    this._noiseBurst({ vol: 0.055, dur: 0.1, freq: 1400, q: 1.4 });
  }

  stamp() {
    this._noiseBurst({ vol: 0.16, dur: 0.12, type: 'bandpass', freq: 720, q: 1.1 });
    this.tone({ freq: 120, to: 70, dur: 0.14, vol: 0.08 });
  }

  wrong() {
    this.tone({ freq: 146, to: 110, dur: 0.3, vol: 0.075, type: 'triangle' });
    this._noiseBurst({ vol: 0.05, dur: 0.16, type: 'lowpass', freq: 420, q: 0.5 });
  }

  whoosh() {
    this._noiseBurst({ vol: 0.2, dur: 0.34, type: 'bandpass', freq: 420, q: 0.8, sweepTo: 2600 });
    this.tone({ freq: 260, to: 90, dur: 0.3, vol: 0.05, type: 'triangle' });
  }

  thunder() {
    this._noiseBurst({ vol: 0.3, dur: 0.55, type: 'lowpass', freq: 900, q: 0.4 });
    this._noiseBurst({ vol: 0.16, dur: 0.12, type: 'bandpass', freq: 2400, q: 0.8 });
    this.tone({ freq: 62, to: 38, dur: 0.7, vol: 0.16 });
  }

  chime() {
    if (!this.ensure()) return;
    const t = this.now;
    for (const [f, v, d] of [[523.25, 0.07, 2.4], [659.25, 0.05, 2.1], [1046.5, 0.03, 1.7]]) {
      const o = this.ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(this.master);
      o.start(t);
      o.stop(t + d + 0.05);
    }
  }

  gong() {
    if (!this.ensure()) return;
    const t = this.now;
    this._noiseBurst({ vol: 0.2, dur: 0.3, type: 'lowpass', freq: 700, q: 0.4 });
    for (const [f, v, d] of [[82, 0.15, 3.2], [123, 0.08, 2.6], [164, 0.05, 2.2], [246, 0.025, 1.6]]) {
      const o = this.ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(this.master);
      o.start(t);
      o.stop(t + d + 0.05);
    }
  }

  hurt() {
    this.tone({ freq: 74, to: 44, dur: 0.55, vol: 0.18 });
    this._noiseBurst({ vol: 0.13, dur: 0.35, type: 'lowpass', freq: 500, q: 0.5 });
  }

  splat() {
    this._noiseBurst({ vol: 0.11, dur: 0.16, type: 'lowpass', freq: 780, q: 0.5 });
  }

  tick(strong = false) {
    this.pluck(strong ? 392 : 523.25, 0.06, 0.7);
  }

  ambientStart() {
    if (!this.ensure() || this.ambientOn) return;
    this.ambientOn = true;
    const t = this.now;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noise();
    src.loop = true;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 360;
    lp.Q.value = 0.3;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.02, t + 2.5);
    src.connect(lp).connect(g).connect(this.musicGain);
    src.start(t);
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lg = this.ctx.createGain();
    lg.gain.value = 0.008;
    lfo.connect(lg).connect(g.gain);
    lfo.start(t);
    this._amb = { src, lfo, g };

    const notes = [261.63, 293.66, 329.63, 392, 440, 523.25];
    const schedule = () => {
      if (!this.ambientOn) return;
      const f = notes[Math.floor(Math.random() * notes.length)];
      this.pluck(f, 0.018, 2.6, true);
      this._pluckTimer = setTimeout(schedule, 5200 + Math.random() * 6500);
    };
    this._pluckTimer = setTimeout(schedule, 2600);
  }

  ambientStop() {
    this.ambientOn = false;
    clearTimeout(this._pluckTimer);
    if (this._amb) {
      const { src, lfo, g } = this._amb;
      const t = this.now;
      try {
        g.gain.cancelScheduledValues(t);
        g.gain.setTargetAtTime(0.0001, t, 0.4);
        src.stop(t + 1.6);
        lfo.stop(t + 1.6);
      } catch (err) { /* already stopped */ }
      this._amb = null;
    }
  }
}
