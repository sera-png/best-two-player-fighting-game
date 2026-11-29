// Ember Clash — all sound is synthesized with WebAudio: no audio files, no network.
// Short oscillator/noise bursts for hits, blocks and specials, a bell for rounds,
// and a quiet two-bar bass-and-hat loop underneath the fight.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicTimer = null;
    this.muted = false;
  }

  /** Must be called from a user gesture at least once; browsers block audio before that. */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol = 0.25, filterFreq = 1200, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  jab() { this.noise(0.07, 0.22, 2400); this.tone(190, 0.07, 'triangle', 0.16, 90); }
  kick() { this.noise(0.11, 0.3, 1500); this.tone(130, 0.11, 'triangle', 0.22, 60); }
  sweep() { this.noise(0.09, 0.24, 900); this.tone(150, 0.09, 'sine', 0.16, 70); }
  block() { this.tone(620, 0.06, 'square', 0.08, 520); this.noise(0.05, 0.1, 4200); }
  whiff() { this.noise(0.06, 0.08, 3200); }
  special() { this.tone(300, 0.28, 'sawtooth', 0.12, 900); this.noise(0.25, 0.14, 2600); }
  fireball() { this.noise(0.3, 0.16, 1800); this.tone(220, 0.3, 'sawtooth', 0.08, 660); }
  hit() { this.noise(0.09, 0.32, 1800); this.tone(110, 0.12, 'square', 0.2, 55); }
  ko() { this.noise(0.5, 0.4, 700); this.tone(70, 0.5, 'sine', 0.32, 30); }
  bell() { this.tone(880, 0.5, 'sine', 0.2); this.tone(1318, 0.4, 'sine', 0.1, null, 0.02); }
  select() { this.tone(520, 0.08, 'square', 0.1, 780); }
  roundWin() { this.tone(523, 0.14, 'triangle', 0.16); this.tone(659, 0.14, 'triangle', 0.16, null, 0.12); this.tone(784, 0.3, 'triangle', 0.18, null, 0.24); }

  /** A quiet loop: a bass note and a hat tick every half beat. */
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    let step = 0;
    const bass = [55, 55, 65.4, 49];
    this.musicTimer = window.setInterval(() => {
      if (this.muted) { step += 1; return; }
      const bar = Math.floor(step / 8) % bass.length;
      if (step % 2 === 0) this.tone(bass[bar], 0.22, 'triangle', 0.07, bass[bar] * 0.99);
      if (step % 2 === 1) this.noise(0.03, 0.035, 8000);
      step += 1;
    }, 210);
  }

  stopMusic() {
    if (this.musicTimer) { window.clearInterval(this.musicTimer); this.musicTimer = null; }
  }
}
