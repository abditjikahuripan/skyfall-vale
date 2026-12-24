// SKYFALL VALE — procedural WebAudio: a soft sunset pad, wind that follows
// your speed, and chimes/zaps/fanfares for shards, bolts and quests.
// Starts only after the first user gesture; never blocks loading.

export class ValeAudio {
  constructor() { this.ctx = null; this.muted = false; }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.ctx = ctx;
      this.master = ctx.createGain(); this.master.gain.value = 0.5;
      this.master.connect(ctx.destination);
      // ambient pad: two detuned triangles through a slow filter
      const padGain = ctx.createGain(); padGain.gain.value = 0.045;
      const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 640;
      for (const f of [196, 294, 392]) {
        const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
        o.connect(filter); o.start();
      }
      filter.connect(padGain); padGain.connect(this.master);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
      const lfoGain = ctx.createGain(); lfoGain.gain.value = 240;
      lfo.connect(lfoGain); lfoGain.connect(filter.frequency); lfo.start();
      // wind: filtered noise, gain set from flight speed each frame
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 0.6;
      this.windGain = ctx.createGain(); this.windGain.gain.value = 0.02;
      noise.connect(bp); bp.connect(this.windGain); this.windGain.connect(this.master);
      noise.start();
    } catch { this.ctx = null; }
  }
  setWind(speedFrac) {
    if (this.windGain) this.windGain.gain.value = this.muted ? 0 : 0.015 + speedFrac * 0.09;
  }
  tone(freq, dur, type = 'sine', vol = 0.16, slide = 0) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  chime() { this.tone(1180, 0.5, 'sine', 0.18); this.tone(1770, 0.65, 'sine', 0.12); }
  ring() { this.tone(880, 0.35, 'triangle', 0.16); this.tone(1320, 0.45, 'triangle', 0.13); }
  zap() { this.tone(920, 0.18, 'sawtooth', 0.09, -640); }
  hit() { this.tone(180, 0.22, 'square', 0.14, -90); }
  hurt() { this.tone(240, 0.3, 'sawtooth', 0.15, -140); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.55, 'triangle', 0.17), i * 115)); }
  whaleSong() { this.tone(392, 1.4, 'sine', 0.13, 120); this.tone(587, 1.8, 'sine', 0.08, -80); }
}
