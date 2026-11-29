// Emberfall Duel — synthesized sound effects (WebAudio, no audio files).
// Short noise/oscillator bursts: a whoosh as a strike leaves, a crack on hit,
// a bright tick on block, and a falling tone for the KO. Created lazily on the
// first user gesture so the page never fights the browser's autoplay rules.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const len = this.ctx.sampleRate * 0.5;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  noise(dur, filterFreq, gain, type = 'bandpass') {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + dur);
  }

  tone(freqFrom, freqTo, dur, gain, type = 'square') {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur);
  }

  whoosh(heavy) { this.noise(heavy ? 0.22 : 0.13, heavy ? 700 : 1100, heavy ? 0.5 : 0.32); }
  cast(frost) {
    // Fire rises and roars; frost falls and rings.
    if (frost) { this.tone(1500, 480, 0.28, 0.2, 'sine'); this.noise(0.2, 4200, 0.14, 'highpass'); }
    else { this.tone(150, 740, 0.24, 0.3, 'sawtooth'); this.noise(0.26, 850, 0.24); }
  }
  hit(heavy) {
    this.noise(heavy ? 0.2 : 0.12, 2400, heavy ? 0.6 : 0.4, 'highpass');
    this.tone(heavy ? 190 : 260, 60, heavy ? 0.24 : 0.15, heavy ? 0.55 : 0.38, 'triangle');
  }
  block() { this.tone(880, 620, 0.09, 0.3, 'square'); this.noise(0.07, 3200, 0.22, 'highpass'); }
  ko() { this.tone(320, 38, 0.8, 0.6, 'sawtooth'); this.noise(0.5, 300, 0.4, 'lowpass'); }
  bell() { this.tone(1240, 1180, 0.5, 0.25, 'sine'); this.tone(1860, 1800, 0.34, 0.12, 'sine'); }
  select() { this.tone(520, 780, 0.12, 0.3, 'triangle'); }
}
