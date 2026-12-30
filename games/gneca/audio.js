/* =====================================================================
   GNEČA — audio.js: zvok igre. Pogosti zvoki (strel, »pop«, udarec) so WebAudio sinteza, omejeni na enega na nekaj deset ms;
   velikana, padec stolpa, fanfara in poraz so AI posnetki iz sounds/ (brez njih sinteza); glasba za meni in igro (brez datoteke tišina).
   ===================================================================== */
import * as S from '../../shared/storage.js';
import { createSkladbe, createUcinki } from '../../shared/glasba.js';
import { POSNETKI } from './sounds/index.js';

const MAPA = new URL('./sounds/', import.meta.url);
/** Glasnost posnetih učinkov v dB (v datotekah so izenačeni), izmerjena proti sintezi. */
const DB = { giant: -7, egiant: -6, crash: 1, fanfare: -4, lose: -8 };
/** Skladba in glasnost po delih igre; med igro tišja, ker so strel, »pop« in udarec zelo tihi. */
const SCENE = { meni: ['meni', 0.16], igra: ['igra', 0.1] };

export class Audio {
  constructor() {
    this.ctx = null;
    this.muted = !!S.load('gneca:mute', false);
    this.glasba = !!S.load('gneca:glasba', true);
    this.scena = null; this.tiho = false;
    this.last = {};
  }

  /** Ustvari kontekst ob prvi interakciji; posnetki: false = samo sinteza (stran za poslušanje). */
  unlock({ posnetki = true } = {}) {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 0.5;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      if (posnetki) {
        this.skladbe = createSkladbe({ ac: this.ctx, izhod: this.ctx.destination, seznam: POSNETKI, mapa: MAPA });
        this.ucinki = createUcinki({ ac: this.ctx, izhod: this.master, seznam: POSNETKI, mapa: MAPA, db: DB, niha: ['giant', 'egiant'] });
        this._ozadje();
      }
    } catch { this.ctx = null; }
  }

  setMuted(m) { this.muted = m; S.save('gneca:mute', m); this._ozadje(); }
  /** Stikalo glasbe; utišan zvok utiša tudi glasbo. */
  setGlasba(on) { this.glasba = on; S.save('gneca:glasba', on); this._ozadje(); }
  /** Del igre: 'meni' | 'igra' | null (tišina). Velja tudi pred prvim dotikom. */
  setScena(s, { tiho = false } = {}) { this.scena = s; this.tiho = tiho; this._ozadje(); }

  _ozadje() {
    if (!this.skladbe) return;
    this.skladbe.vklopi(this.glasba && !this.muted);
    if (!this.muted) this.ucinki.nalozi();
    const s = SCENE[this.scena];
    if (s) this.skladbe.igraj(s[0], { glasnost: s[1], tiho: this.tiho }); else this.skladbe.ustavi();
  }

  /** Kaj je naloženo in kaj igra (preverjanje v brskalniku). */
  get stanje() { return { scena: this.scena, glasba: this.skladbe?.igra || null, ucinkov: this.ucinki?.stevilo || 0 }; }
  _posnetek(id, o) { return !!this.ucinki?.predvajaj(id, o); }

  _ok(key, gapMs) {
    if (this.muted || !this.ctx) return false;
    const now = performance.now();
    if (this.last[key] && now - this.last[key] < gapMs) return false;
    this.last[key] = now;
    return true;
  }

  _tone(freq, dur, { type = 'sine', vol = 0.2, slide = 0, delay = 0 } = {}) {
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }

  _noise(dur, { vol = 0.2, freq = 1200, q = 1, delay = 0 } = {}) {
    const c = this.ctx, t = c.currentTime + delay;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t); s.stop(t + dur + 0.02);
  }

  shot() { if (this._ok('shot', 90)) this._tone(420 + Math.random() * 60, 0.06, { type: 'triangle', vol: 0.06, slide: 0.6 }); }
  pop() { if (this._ok('pop', 45)) this._tone(700 + Math.random() * 500, 0.07, { type: 'sine', vol: 0.09, slide: 1.8 }); }
  hit() { if (this._ok('hit', 40)) this._noise(0.07, { vol: 0.12, freq: 900 + Math.random() * 600, q: 2 }); }
  minus() { if (this._ok('minus', 80)) this._tone(260, 0.12, { type: 'square', vol: 0.05, slide: 0.5 }); }
  zap() { if (this._ok('zap', 60)) this._tone(1400, 0.05, { type: 'sawtooth', vol: 0.035, slide: 0.4 }); }
  giant(id = 'giant') { if (this._ok(id, 200) && !this._posnetek(id)) { this._tone(90, 0.4, { type: 'sawtooth', vol: 0.18, slide: 0.5 }); this._noise(0.3, { vol: 0.15, freq: 300 }); } }
  egiant() { this.giant('egiant'); }
  tower() { if (this._ok('tower', 70)) this._noise(0.1, { vol: 0.1, freq: 500, q: 3 }); }
  press() { if (this._ok('press', 200)) { this._tone(75, 0.16, { type: 'square', vol: 0.07, slide: 0.5 }); this._noise(0.12, { vol: 0.08, freq: 1800, q: 4 }); } }
  ice() { if (this._ok('ice', 150)) [1900, 2500, 3200].forEach((f, i) => this._tone(f, 0.12, { type: 'triangle', vol: 0.05, slide: 0.8, delay: i * 0.045 })); }
  swap() { if (this._ok('swap', 200)) [330, 247].forEach((f, i) => this._tone(f, 0.12, { type: 'square', vol: 0.06, delay: i * 0.11 })); }
  crash() {
    if (this.muted || !this.ctx) return;
    if (this._posnetek('crash')) return;
    this._noise(1.2, { vol: 0.35, freq: 220, q: 0.7 });
    this._tone(70, 1.0, { type: 'sine', vol: 0.3, slide: 0.4 });
  }
  fanfare() {
    if (this.muted || !this.ctx) return;
    if (this._posnetek('fanfare', { zamik: 0.5 })) return;
    [523, 659, 784, 1047].forEach((f, i) => this._tone(f, i === 3 ? 0.5 : 0.16, { type: 'triangle', vol: 0.16, delay: 0.5 + i * 0.13 }));
  }
  lose() {
    if (this.muted || !this.ctx) return;
    if (this._posnetek('lose')) return;
    [392, 330, 262].forEach((f, i) => this._tone(f, 0.25, { type: 'triangle', vol: 0.14, delay: i * 0.2 }));
  }
  click() { if (this._ok('click', 30)) this._tone(880, 0.04, { type: 'square', vol: 0.05 }); }

  /** Zvoki iz dogodkov simulacije. */
  events(evs) {
    if (this.muted || !this.ctx) return;
    for (const e of evs) {
      switch (e.t) {
        case 'shot': this.shot(); break;
        case 'pop': this.pop(); break;
        case 'clash': this.hit(); break;
        case 'minus': case 'cut': this.minus(); break;
        case 'zap': this.zap(); break;
        case 'giant': this.giant(); break;
        case 'egiant': this.egiant(); break;
        case 'tower': this.tower(); break;
        case 'turretdown': this.crash(); break;
        case 'press': this.press(); break;
        case 'thaw': case 'freeze': case 'ballbreak': this.ice(); break;
        case 'gateswap': this.swap(); break;
        case 'win': this.crash(); this.fanfare(); break;
        case 'lose': this.lose(); break;
        default: break;
      }
    }
  }
}
