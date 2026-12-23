/* ALUMINIJADA — zvok.js: zvoki iz dogodkov motorja: vzorci Kenney (sounds/) in sintetizirani poki, izstrelek, voda, vrv; brez vzorca ostane sintetični ton. */
const VZORCI = ['korak1', 'korak2', 'korak3', 'korak4', 'kovina', 'zemlja', 'kamenje', 'plosca', 'udarec', 'padec', 'zebelj', 'kljuka', 'klik', 'izbira', 'ura', 'poteza', 'zmaga', 'izenaceno'];
const TON = { korak1: [160, 0.04], korak2: [140, 0.04], korak3: [260, 0.03], korak4: [230, 0.03], kovina: [820, 0.12], zemlja: [110, 0.09], kamenje: [90, 0.2], plosca: [300, 0.25], udarec: [80, 0.18], padec: [100, 0.14], zebelj: [500, 0.1], kljuka: [1200, 0.08], klik: [500, 0.04], izbira: [640, 0.06], ura: [900, 0.05], poteza: [660, 0.18], zmaga: [660, 0.7], izenaceno: [330, 0.7] };

export class Zvok {
  constructor(on = true) { this.on = on; this.ctx = null; this.buf = {}; this.last = {}; this.x = 800; this.sir = 800; this.odpri = () => this.unlock(); for (const t of ['pointerdown', 'keydown']) addEventListener(t, this.odpri, { capture: true }); this.unlock(); }
  /** Brskalnik zvok dovoli šele po dejanju igralca. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    try {
      const c = this.ctx = new AudioContext();
      this.out = c.createGain(); this.out.gain.value = this.on ? 0.75 : 0;
      const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; this.out.connect(k).connect(c.destination);
      const b = this.sum = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      for (const n of VZORCI) fetch(new URL(`../sounds/${n}.ogg`, import.meta.url)).then(r => (r.ok ? r.arrayBuffer() : Promise.reject())).then(a => c.decodeAudioData(a)).then(q => { this.buf[n] = q; }).catch(() => {});
    } catch { this.ctx = null; }
  }
  set(on) { this.on = on; if (this.ctx) this.out.gain.setTargetAtTime(on ? 0.75 : 0, this.ctx.currentTime, 0.03); }
  /** Izhod z glasnostjo in lego glede na kamero. */
  izhod(v, x) { const c = this.ctx, g = c.createGain(); g.gain.value = v; if (x == null) { g.connect(this.out); return g; } const p = c.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, (x - this.x) / this.sir)); g.connect(p).connect(this.out); return g; }
  play(n, v = 1, rate = 1, x) {
    if (!this.ctx || !this.on || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime; if (t - (this.last[n] ?? -1) < 0.045) return; this.last[n] = t;
    const g = this.izhod(v, x);
    if (this.buf[n]) { const s = this.ctx.createBufferSource(); s.buffer = this.buf[n]; s.playbackRate.value = rate * (0.95 + Math.random() * 0.1); s.connect(g); s.start(); return; }
    const [f, d] = TON[n], o = this.ctx.createOscillator(), q = this.ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f * rate, t); o.frequency.exponentialRampToValueAtTime(f * rate * 0.6, t + d); q.gain.setValueAtTime(0.4, t); q.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(q).connect(g); o.start(t); o.stop(t + d + 0.02);
  }
  /** Šum skozi filter: f0 → f1 v času d. */
  sumenje(v, d, f0, f1, tip = 'lowpass', x, q = 0.7, nabeg = 0.004) {
    if (!this.ctx || !this.on || this.ctx.state !== 'running') return;
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), e = c.createGain(); s.buffer = this.sum; s.loop = true; f.type = tip; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + d);
    e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(1, t + nabeg); e.gain.exponentialRampToValueAtTime(0.0008, t + d); s.connect(f).connect(e).connect(this.izhod(v, x)); s.start(t, Math.random()); s.stop(t + d + 0.05);
  }
  bas(v, f0, f1, d, x) { if (!this.ctx || !this.on || this.ctx.state !== 'running') return; const c = this.ctx, t = c.currentTime, o = c.createOscillator(), e = c.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); e.gain.setValueAtTime(1, t); e.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(e).connect(this.izhod(v, x)); o.start(t); o.stop(t + d + 0.02); }
  /** Pok v treh velikostih: majhen (do 14), srednji (do 32), velik. */
  pok(r, x) {
    const k = r <= 14 ? 0 : r <= 32 ? 1 : 2;
    this.sumenje([0.4, 0.85, 1][k], [0.3, 0.9, 1.7][k], [2600, 1900, 1300][k], [220, 70, 42][k], 'lowpass', x); this.bas([0.45, 0.95, 1.1][k], [150, 120, 92][k], [55, 34, 24][k], [0.22, 0.6, 1.2][k], x);
    this.sumenje([0.12, 0.2, 0.25][k], 0.05, 6000, 3000, 'highpass', x);
    if (k) setTimeout(() => this.play('kamenje', 0.5 + k * 0.15, 0.85, x), 140);
  }
  /** snov(x, y) pove, v kaj se je kaj zaletelo. */
  dogodki(s, list, snov) {
    for (const e of list) switch (e.e) {
      case 'strel': if (e.w === 'kovicnik') { this.sumenje(0.55, 0.55, 900, 3200, 'bandpass', e.x, 0.8, 0.02); this.bas(0.4, 210, 70, 0.16, e.x); } else { this.sumenje(0.22, 0.22, 500, 1500, 'bandpass', e.x, 1, 0.05); } break;
      case 'eksplozija': this.pok(e.r, e.x); break;
      case 'zarek': this.sumenje(0.5, 0.12, 5000, 900, 'lowpass', e.x0); this.play('zebelj', 0.8, 1.1, e.x); break;
      case 'zamah': this.sumenje(0.3, 0.2, 500, 1600, 'bandpass', e.x, 1.2, 0.06); if (e.hits.length) { this.play('plosca', 0.9, 0.9, e.x); this.play('udarec', 0.9, 1, e.x); } break;
      case 'odboj': this.play(snov(e.x, e.y) > 1 ? 'kovina' : 'zemlja', 0.7, 1, e.x); break;
      case 'skok': this.sumenje(0.13, 0.16, 400, 1100, 'bandpass', s.units[e.u].x, 1.2, 0.03); break;
      case 'pristanek': this.play('padec', 0.35, 1.2, e.x); break;
      case 'udarec': this.play('padec', 0.7, 1, e.x); break;
      case 'padec': this.play('udarec', 0.9, 0.85, e.x); break;
      case 'vrv': this.play('kljuka', 0.8, 1, e.x); this.sumenje(0.16, 0.14, 1200, 2600, 'bandpass', e.x, 2, 0.01); break;
      case 'vrvmimo': this.sumenje(0.2, 0.25, 1500, 500, 'bandpass', e.x, 1.6, 0.02); break;
      case 'spust': this.play('kljuka', 0.35, 1.35, s.units[e.u].x); break;
      case 'pljusk': this.sumenje(0.35, 0.5, 2400, 500, 'bandpass', e.x, 0.6, 0.01); break;
      case 'voda': this.sumenje(0.7, 0.9, 2000, 300, 'bandpass', e.x, 0.5, 0.012); this.bas(0.3, 160, 60, 0.3, e.x); break;
      case 'orozje': this.play('izbira', 0.5); break;
      case 'poteza': this.play('poteza', 0.45); break;
      default:
    }
  }
  korak(x, snov) { this.play((snov > 1 ? ['korak3', 'korak4'] : ['korak1', 'korak2'])[Math.random() * 2 | 0], 0.28, 1.15, x); }
  destroy() { for (const t of ['pointerdown', 'keydown']) removeEventListener(t, this.odpri, { capture: true }); setTimeout(() => this.ctx?.close().catch(() => {}), 60); }
}
