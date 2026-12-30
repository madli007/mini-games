/* =====================================================================
   SMUČARSKI SKOKI — audio.js: zvok prizorišča in skoka (posnetek iz sounds/, brez njega WebAudio sinteza).
   Zanke smuči in vetra (višina po hitrosti) ter publike (glasnejša z daljavo), tišina ob odrivu,
   vzklik, ploskanje, razočaranje, kravji zvonci, fanfara, pristanek, padec, glasba v meniju.
   Semafor in odličen odriv sta vedno iz kode.
   ===================================================================== */
import { createSkladbe, naloziIz } from '../../shared/glasba.js';
import { POSNETKI } from './sounds/index.js';

const MAPA = new URL('./sounds/', import.meta.url);
const GLASBA = 0.35;                                  // glasnost skladbe v meniju
/** Zanke: glasnost posnetka pri jakosti 1 in razpon playbackRate (počasi … hitro). */
export const ZANKE = { ski: { id: 'smuci', g: 0.7, od: 0.75, do: 1.25 }, wind: { id: 'veter', g: 0.68, od: 0.8, do: 1.2 }, crowd: { id: 'publika', g: 0.5, od: 1, do: 1 } };
/** Glasnost učinkov v dB (v datotekah so vsi izenačeni), uglašena ob dosedanji sintezi. */
export const DB = { vzklik: -8, ploskanje: -9, razocaranje: -8, zvonci: -10, start: -10, odriv: -8, pristanek: -2, padec: -4, fanfara: -10 };
/** Hitrost predvajanja zanke za jakost 0–1. */
export const hitrostZanke = (k, x) => ZANKE[k].od + (ZANKE[k].do - ZANKE[k].od) * Math.max(0, Math.min(1, x));

export class Audio {
  /** posnetki = null: samo sinteza (primerjava na strani za poslušanje). */
  constructor({ posnetki = POSNETKI } = {}) {
    this.ctx = null; this.muted = false; this.music = null; this.loops = null; this.loopsOn = false;
    this.posnetki = posnetki || {}; this.buf = new Map(); this.zanke = {}; this.glasovi = {}; this.nalaga = false;
    this.musicOn = false; this.skladbe = null;        // musicOn = meni želi glasbo (posnetek ali sinteza)
  }

  /** Zanke (smuči, veter, publika) le med igro; v meniju in med pavzo popolna tišina. */
  setLoops(on) {
    this.loopsOn = on;
    if (this.loopBus) this.loopBus.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, on ? 0.2 : 0.03);
  }

  /** Ustvari kontekst ob prvi uporabnikovi akciji. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    // skrit zavihek = tišina (tudi glasba v meniju)
    document.addEventListener('visibilitychange', () => { if (document.hidden) c.suspend(); else c.resume(); });
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 0.8; this.master.connect(c.destination);
    const len = c.sampleRate * 2;
    this.noise = c.createBuffer(1, len, c.sampleRate);
    const d = this.noise.getChannelData(0);
    let b = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b = 0.97 * b + 0.03 * w; d[i] = w * 0.5 + b * 2; }
    this.loopBus = c.createGain(); this.loopBus.gain.value = this.loopsOn ? 1 : 0; this.loopBus.connect(this.master);
    this._loops();
    const izhod = c.createGain(); izhod.gain.value = GLASBA; izhod.connect(this.master);
    this.skladbe = createSkladbe({ ac: c, izhod, seznam: this.posnetki, mapa: MAPA, obNapaki: () => { if (this.musicOn) this._synth(true); } });
    this.skladbe.vklopi(!this.muted);
    this._nalozi();
    // glasba, ki jo je meni želel pred prvim dotikom; zamik, da klik na »Skoči« skladbe ne naloži po nepotrebnem
    setTimeout(() => { if (this.musicOn) this.menuMusic(true); }, 400);
  }

  /** Posnetki se naložijo eden za drugim ob prvem dotiku; dokler posnetka ni (ali se ne naloži), igra sinteza. */
  async _nalozi() {
    if (this.nalaga || this.muted) return;
    this.nalaga = true;
    const nalozi = naloziIz(this.ctx, this.posnetki, MAPA), zanke = Object.keys(ZANKE);
    for (const id of [...zanke.map(k => ZANKE[k].id), ...Object.keys(DB)]) {
      if (!this.posnetki[id] || this.buf.has(id)) continue;
      const b = await nalozi(id).catch(() => null);
      this.buf.set(id, b);
      const k = zanke.find(x => ZANKE[x].id === id);
      if (b && k) this._zanka(k, b);
    }
    this.nalaga = false;
  }

  /** Posneta zanka prevzame vlogo sintetične (update jo krmili namesto nje). */
  _zanka(k, b) {
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), z = this.posnetki[ZANKE[k].id].zanka;
    s.buffer = b; s.loop = true; s.loopStart = z[0]; s.loopEnd = Math.min(z[1], b.duration);
    s.playbackRate.value = ZANKE[k].od; g.gain.value = 0;
    s.connect(g); g.connect(this.loopBus); s.start(0, z[0]);
    this.zanke[k] = { s, g };
    this.loops[k].g.gain.setTargetAtTime(0, c.currentTime, 0.1);
    if (k === 'crowd') this.loops.lfoGain.gain.setTargetAtTime(0, c.currentTime, 0.1);
  }

  /** Zaigra posnetek učinka; false = ni naložen, naj igra sinteza. Isti učinek se ne podvaja: prejšnji izzveni. traja = prej utihne (s). */
  _posnetek(id, { glasnost = 1, traja = 0 } = {}) {
    const b = this.buf.get(id);
    if (!b || !this.ctx) return false;
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), g = c.createGain(), prej = this.glasovi[id];
    if (prej) { prej.g.gain.setTargetAtTime(0, t, 0.06); prej.s.stop(t + 0.4); }
    s.buffer = b; g.gain.value = glasnost * 10 ** (DB[id] / 20);
    s.connect(g); g.connect(this.master); s.start(t);
    if (traja && traja < b.duration) { g.gain.setTargetAtTime(0, t + traja, 0.12); s.stop(t + traja + 0.8); }
    const glas = this.glasovi[id] = { s, g };
    s.onended = () => { g.disconnect(); if (this.glasovi[id] === glas) delete this.glasovi[id]; };
    return true;
  }

  setMuted(m) {
    this.muted = m;
    this.skladbe?.vklopi(!m); if (this.ctx) this._nalozi();
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.05);
  }

  _src(loop = true) { const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.loop = loop; return s; }

  _loops() {
    const c = this.ctx;
    const mk = (type, f, q) => { const n = this._src(); const flt = c.createBiquadFilter(); flt.type = type; flt.frequency.value = f; flt.Q.value = q; const g = c.createGain(); g.gain.value = 0; n.connect(flt); flt.connect(g); g.connect(this.loopBus); n.start(); return { flt, g }; };
    const ski = mk('bandpass', 900, 0.8);
    const wind = mk('lowpass', 500, 0.5);
    const crowd = mk('bandpass', 1100, 0.6);
    // publika: amplitudna modulacija za »valovanje«
    const lfo = c.createOscillator(); lfo.frequency.value = 0.7; const lg = c.createGain(); lg.gain.value = 0; lfo.connect(lg); lg.connect(crowd.g.gain); lfo.start();
    this.loops = { ski, wind, crowd, lfoGain: lg };
  }

  /**
   * Zanke vsako sličico.
   * @param {{ski:number, wind:number, crowd:number, speed:number}} v 0–1 jakosti
   */
  update(v) {
    if (!this.ctx || !this.loops) return;
    const t = this.ctx.currentTime, L = this.loops, Z = this.zanke;
    const zanka = (k, jakost, x, tau) => { Z[k].g.gain.setTargetAtTime(jakost * ZANKE[k].g, t, tau); Z[k].s.playbackRate.setTargetAtTime(hitrostZanke(k, x), t, 0.1); };
    if (Z.ski) zanka('ski', v.ski, v.speed, 0.05);
    else {
      L.ski.g.gain.setTargetAtTime(v.ski * 0.2, t, 0.05);
      L.ski.flt.frequency.setTargetAtTime(500 + v.speed * 1500, t, 0.1);
    }
    if (Z.wind) zanka('wind', v.wind, v.wind, 0.08);
    else {
      L.wind.g.gain.setTargetAtTime(v.wind * 0.28, t, 0.08);
      L.wind.flt.frequency.setTargetAtTime(300 + v.wind * 900, t, 0.1);
    }
    if (Z.crowd) zanka('crowd', 0.06 + v.crowd * 0.94, 0, 0.25);
    else {
      L.crowd.g.gain.setTargetAtTime(0.01 + v.crowd * 0.17, t, 0.25);
      L.lfoGain.gain.setTargetAtTime(0.005 + v.crowd * 0.05, t, 0.25);
    }
  }

  silence() {
    if (!this.loops) return;
    const t = this.ctx.currentTime;
    for (const x of [...['ski', 'wind', 'crowd'].map(k => this.loops[k].g), this.loops.lfoGain, ...Object.values(this.zanke).map(z => z.g)]) x.gain.setTargetAtTime(0, t, 0.05);
  }

  _tone(f, dur, { type = 'sine', gain = 0.2, at = 0, slide = 0, attack = 0.005 } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + at;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  _burst(dur, { f = 800, q = 1, gain = 0.3, at = 0, type = 'bandpass' } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + at;
    const n = this._src(false), flt = c.createBiquadFilter(), g = c.createGain();
    flt.type = type; flt.frequency.value = f; flt.Q.value = q;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(flt); flt.connect(g); g.connect(this.master); n.start(t, Math.random()); n.stop(t + dur + 0.05);
  }

  beep(last = false) { this._tone(last ? 1320 : 880, last ? 0.35 : 0.12, { type: 'square', gain: 0.08 }); }
  takeoff(perfect) { if (!this._posnetek('odriv')) this._burst(0.06, { f: 2500, q: 2, gain: 0.35 }); if (perfect) this._tone(1760, 0.25, { gain: 0.08, at: 0.02 }); }
  land(hard = 0) { if (this._posnetek('pristanek', { glasnost: 0.8 + hard * 0.5 })) return; this._tone(90, 0.25, { gain: 0.35 + hard * 0.2, slide: 0.5 }); this._burst(0.25, { f: 400, q: 0.7, gain: 0.25 + hard * 0.2, type: 'lowpass' }); }
  crash() { if (this._posnetek('padec')) return; for (let i = 0; i < 5; i++) { this._tone(70 + Math.random() * 40, 0.2, { gain: 0.3, at: i * 0.18, slide: 0.6 }); this._burst(0.3, { f: 600, gain: 0.3, at: i * 0.18, type: 'lowpass' }); } }
  /** Publika: do 0,75 ploskanje, nad tem vzklik. */
  cheer(level = 1) { if (this._posnetek(level < 0.75 ? 'ploskanje' : 'vzklik', { glasnost: Math.min(1.2, 0.6 + level * 0.5) })) return; for (let i = 0; i < 3; i++) this._burst(1.2 + level, { f: 1000 + i * 400, q: 0.5, gain: 0.12 * level, at: i * 0.08 }); }
  /** Razočaranje ob padcu. */
  groan() { if (!this._posnetek('razocaranje')) this.cheer(0.3); }
  bells(n = 8) {
    if (this._posnetek('zvonci', { traja: 0.5 + n * 0.25 })) return;
    for (let i = 0; i < n; i++) {
      const f = 520 + Math.random() * 260, at = i * 0.16 + Math.random() * 0.08;
      this._tone(f, 0.5, { type: 'triangle', gain: 0.07, at }); this._tone(f * 2.76, 0.25, { gain: 0.03, at });
    }
  }
  fanfare() { if (this._posnetek('fanfara')) return; [523, 659, 784, 1047].forEach((f, i) => this._tone(f, 0.35 + (i === 3 ? 0.4 : 0), { type: 'sawtooth', gain: 0.05, at: i * 0.14, attack: 0.02 })); }
  whoosh() { if (this._posnetek('start')) return; this._burst(0.5, { f: 600, q: 0.4, gain: 0.15, type: 'lowpass' }); }

  /** Glasba v meniju: posnetek, če ga ni ali se ne naloži, sinteza. */
  menuMusic(on) {
    this.musicOn = on;
    if (!this.ctx) return;
    if (this.skladbe.manjka('meni')) { this._synth(on); return; }
    if (on) this.skladbe.igraj('meni'); else { this.skladbe.ustavi(); this._synth(false); }
  }

  /** Rezerva: preprosta glasba (arpeggio v zanki). */
  _synth(on) {
    if (on && !this.music) {
      const notes = [262, 330, 392, 523, 392, 330, 294, 349, 440, 587, 440, 349];
      let i = 0;
      this.music = setInterval(() => {
        if (this.muted || document.hidden) return;
        const f = notes[i++ % notes.length];
        this._tone(f, 0.5, { type: 'triangle', gain: 0.035 });
        if (i % 6 === 1) this._tone(f / 2, 1.2, { type: 'sine', gain: 0.04 });
      }, 260);
    } else if (!on && this.music) { clearInterval(this.music); this.music = null; }
  }
}
