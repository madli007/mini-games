/* =====================================================================
   MOTORIST — sound.js: sintetiziran motor in drsanje, vzorci Kenney (CC0, sounds/) in posneta glasba po temah (glasba.js).
   Če se vzorec ne naloži, ostane sintetičen nadomestek; brez posnetka glasbe je tišina.
   ===================================================================== */
import { createSkladbe } from '../../shared/glasba.js';
import { skladbaZa } from './glasba.js';
import { POSNETKI } from './sounds/index.js';

const GLASBA = 0.55;                                  // −27 LUFS: 6–8 dB pod motorjem ob plinu, 5 dB nad prostim tekom, pod vsemi učinki (izmerjeno)
const FILES = ['land', 'crash', 'metal', 'boom', 'crack', 'checkpoint', 'click', 'finish', 'gold'];
const SYNTH = {
  land: [[90, 0.16, 'sine', 0.5]], crash: [[70, 0.3, 'square', 0.3], [150, 0.2, 'sawtooth', 0.2]], metal: [[900, 0.15, 'square', 0.12]],
  boom: [[50, 0.8, 'sine', 0.8], [35, 1, 'sawtooth', 0.3]], crack: [[300, 0.08, 'square', 0.2]], checkpoint: [[660, 0.14, 'triangle', 0.3], [990, 0.2, 'triangle', 0.25]],
  click: [[500, 0.05, 'triangle', 0.2]], finish: [[523, 0.2, 'triangle', 0.3], [784, 0.5, 'triangle', 0.3]], gold: [[659, 0.2, 'triangle', 0.3], [1046, 0.7, 'triangle', 0.3]],
};

export class Sound {
  constructor() { this.ctx = null; this.on = true; this.music = true; this.song = null; this.buf = {}; this.last = {}; }
  /** Ob prvi interakciji uporabnika. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = c.createGain(); this.master.gain.value = this.on ? 0.8 : 0; this.master.connect(c.destination);
      const mus = c.createGain(); mus.gain.value = GLASBA; mus.connect(this.master);
      this.rec = createSkladbe({ ac: c, izhod: mus, seznam: POSNETKI, mapa: new URL('./sounds/', import.meta.url) });
      this.rec.vklopi(this.on && this.music);
      if (this.song) this.rec.igraj(this.song);
      const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const loop = (f, type, q) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(this.master); s.start(0, Math.random()); return { f: fl, g }; };
      this.exhaust = loop(260, 'bandpass', 0.8);
      this.scrape = loop(2600, 'bandpass', 1.6);
      const osc = t => { const o = c.createOscillator(); o.type = t; o.frequency.value = 50; return o; };
      this.o1 = osc('sawtooth'); this.o2 = osc('square');
      this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 400; this.lp.Q.value = 2;
      this.eng = c.createGain(); this.eng.gain.value = 0;
      const g2 = c.createGain(); g2.gain.value = 0.5;
      this.o1.connect(this.lp); this.o2.connect(g2).connect(this.lp); this.lp.connect(this.eng).connect(this.master);
      this.o1.start(); this.o2.start();
      for (const n of FILES) fetch(new URL(`./sounds/${n}.ogg`, import.meta.url)).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then(a => c.decodeAudioData(a)).then(q => { this.buf[n] = q; }).catch(() => {});
    } catch { this.ctx = null; }
  }
  set(on) { this.on = on; if (this.ctx) this.master.gain.setTargetAtTime(on ? 0.8 : 0, this.ctx.currentTime, 0.03); this.rec?.vklopi(on && this.music); }
  /** Stikalo glasbe; učinki in motor ostanejo. */
  setMusic(on) { this.music = on; this.rec?.vklopi(this.on && on); }
  /** Skladba proge; ista teče naprej, null = glasba utihne. */
  playMusic(track) { this.song = track ? skladbaZa(track) : null; if (this.song) this.rec?.igraj(this.song); else this.rec?.ustavi(); }
  /** Pavza: glasba je tišja. */
  duck(on) { this.rec?.nastavi({ tiho: on }); }

  /** Motor: vrtljaji 0…1, plin, zdrs; kliči vsako sličico. */
  engine(rpm, throttle, scrape = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, r = Math.min(1.1, Math.max(0, rpm)), f = 46 + r * 125 + (throttle ? 14 : 0);
    this.o1.frequency.setTargetAtTime(f, t, 0.05); this.o2.frequency.setTargetAtTime(f * 0.5 + 1.5, t, 0.05);
    this.lp.frequency.setTargetAtTime(220 + r * 900 + (throttle ? 450 : 0), t, 0.06);
    this.eng.gain.setTargetAtTime(0.05 + (throttle ? 0.075 : 0) + r * 0.03, t, 0.05);
    this.exhaust.f.frequency.setTargetAtTime(180 + r * 500, t, 0.06);
    this.exhaust.g.gain.setTargetAtTime(0.02 + (throttle ? 0.05 : 0.01), t, 0.06);
    this.scrape.g.gain.setTargetAtTime(Math.min(0.14, scrape * 0.012), t, 0.04);
  }
  quiet() { if (this.ctx) for (const g of [this.eng, this.exhaust.g, this.scrape.g]) g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06); }

  play(n, v = 1, rate = 1) {
    if (!this.ctx || !this.on) return;
    const t = this.ctx.currentTime;
    if (t - (this.last[n] || -1) < 0.06) return;
    this.last[n] = t;
    const g = this.ctx.createGain(); g.gain.value = v; g.connect(this.master);
    if (this.buf[n]) { const s = this.ctx.createBufferSource(); s.buffer = this.buf[n]; s.playbackRate.value = rate; s.connect(g); s.start(); return; }
    for (const [f, d, type, vol] of SYNTH[n] || []) {
      const o = this.ctx.createOscillator(), q = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f * rate, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f * 0.6), t + d);
      q.gain.setValueAtTime(vol, t); q.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(q).connect(g); o.start(t); o.stop(t + d + 0.02);
    }
  }
  event(e, medal) {
    if (e.type === 'land') { if (e.v > 110) this.play('land', Math.min(0.9, e.v / 500), 0.9 + Math.random() * 0.2); }
    else if (e.type === 'crash') this.play(e.quiet ? 'click' : 'crash', 0.8);
    else if (e.type === 'finish') this.play(medal === 'gold' ? 'gold' : 'finish', 0.8);
    else if (['boom', 'crack', 'checkpoint'].includes(e.type)) this.play(e.type, 0.8);
    else if (e.type === 'salto') this.play('checkpoint', 0.5, 1.4);
  }
}
