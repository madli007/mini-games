/* ALUMINIJADA — viri.js: viri vnosa za potezo — človek na tej napravi ali bot; oba vrneta en vnos { m, c } na korak. Tretji vir je omrežje (net/protokol.js). Brez DOM. */
import { botOf } from '../data/boti.js';
import { mislec } from '../engine/bots.js';
import { activeUnit } from '../engine/turn.js';
import { SKOK } from '../engine/unit.js';
import { vnosi } from '../engine/zapis.js';

const ura = () => performance.now();
export const NIC = { vrsta: 'nic', korak: () => null };
/** Človek: sample() vrne vnos za en korak (play/vnos.js). */
export const clovek = sample => ({ vrsta: 'clovek', korak: sample });

/** Mirna tarča v uvodu: svojo potezo takoj konča, potek jo preskoči. */
export class Mirna {
  constructor() { this.vrsta = 'mirna'; this.preskok = true; this.v = true; }
  misli() {}
  korak(s) { return s.stage === 'poteza' ? { m: 0, c: { k: 'konec' } } : null; }
}

export class Bot {
  /** s = stanje na začetku poteze ali sredi nje (prevzem); bot = { t, z }; spomin = navaden objekt ekipe. */
  constructor(s, bot, spomin) {
    this.vrsta = 'bot'; this.bot = bot; this.spomin = spomin; this.v = null; this.g = null; this.k = 0; this.preskok = false; this.mesta = {}; this.tezavnost = botOf(bot).t.ime;
    this.w0 = s.active < 0 ? null : s.teams[activeUnit(s).team].w;
    if (s.stage === 'priprava') this.g = mislec(s, bot, spomin);
  }
  get misliSe() { return !!this.g && !this.v; }
  /** Mesto, ki ga bo bot izbral za orožje v roki (za predogled). */
  mesto(w) { return this.mesta[w] || null; }
  /** Nadaljuje razmišljanje, največ toliko ms. */
  misli(ms) {
    if (!this.misliSe) return;
    const t0 = ura();
    do { const r = this.g.next(); if (r.done) { const { zapis } = r.value; let w = this.w0; for (const [, c] of zapis.c) if (c.k === 'orozje') w = c.id; else if (c.k === 'tarca') this.mesta[w] = c; this.v = vnosi(zapis); return; } } while (ura() - t0 < ms);
  }
  /** Vnos za en korak: zapis poteze, do takrat pa vidno razmišljanje (cev niha). */
  korak(s) {
    if (s.stage === 'priprava') return null;
    if (this.v) return this.v.next().value || null;
    if (s.stage !== 'poteza') return null;
    const u = activeUnit(s);
    if (!this.g) {                                     // prevzem sredi poteze: najprej na tla, šele nato načrt
      if (s.salvo || s.dej) return { m: 0, c: { k: 'konec' } };
      if (u.m === 'vrv') return { m: this.k++ % 2 ? SKOK : 0, c: null };
      if (u.m !== 'tla') return null;
      this.g = mislec(s, this.bot, this.spomin); this.g.next(); this.k = 0;
    }
    if (this.k++ % 3) return null;
    const n = this.k / 3, d = [1, 1, 2, 2, 1, 1, 0, -1, -1, -2, -2, -1, -1, 0][Math.floor(n) % 14] * 3, a = (u.a + d) & 1023;
    return { m: 0, c: { k: 'meri', a: Math.abs(a - 256) < 12 || Math.abs(a - 768) < 12 ? u.a : a } };
  }
}
