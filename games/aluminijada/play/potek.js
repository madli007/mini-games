/* ALUMINIJADA — potek.js: potek tekme na eni napravi — motor s fiksnim korakom, vir vnosa poteze (človek ali bot), zapis in posnetek poteze. Brez DOM. Enak vmesnik ima seja v sobi (net/protokol.js). */
import { karta } from '../data/maps/index.js';
import { clone, createGame } from '../engine/state.js';
import { step } from '../engine/step.js';
import { activeUnit } from '../engine/turn.js';
import { createZapis, zapisi } from '../engine/zapis.js';
import { Bot, Mirna, NIC } from './viri.js';

export const STEP = 1 / 60;
/** Največ ms računanja bota na sličico; med preskokom več. */
const KOS_MS = 5, PRESKOK_MS = 11;
const ura = () => performance.now();

export class Krajevna {
  /** na: { clovek: vir človeka, stoj(): ali čaka na igralca, pred(s): pred korakom, po(s, dogodki, tiho): po koraku, zacetek(s): kaj se odigra pred prikazom (nadaljevanje dnevnega izziva), vir: posnetek namesto človeka, dnevnik: play/dnevnik.js ali nič } */
  constructor(cfg, na) {
    this.na = na; this.s = createGame(karta(cfg.map), cfg); this.boti = cfg.teams.map(t => t.bot || null); this.spomin = this.boti.map(() => ({})); this.hitro = 1; this.acc = 0; this.zapisi = []; na.dnevnik?.zacni(this.s); na.zacetek?.(this.s);
    this.novaPoteza();
  }
  /** Delež naslednjega koraka za gladek izris. */
  get mix() { return Math.min(1, this.acc / STEP); }
  novaPoteza() {
    this.zapis = createZapis(); this.zapisi.push(this.zapis); this.posnetek = clone(this.s);
    const u = activeUnit(this.s), b = u && this.boti[u.team];
    this.vir = b?.t === 'mirna' ? new Mirna() : b ? new Bot(this.s, b, this.spomin[u.team]) : this.na.vir || this.na.clovek;
  }
  korak() {
    const s = this.s, tiho = !!this.vir.preskok, moj = this.vir === this.na.clovek, vnos = this.vir.korak(s);
    this.na.pred(s);
    zapisi(this.zapis, vnos);
    const ev = step(s, vnos); this.na.dnevnik?.korak(s, ev, moj);
    for (const e of ev) { if (e.e === 'poteza') this.novaPoteza(); if (e.e === 'konec') this.vir = NIC; }
    this.na.po(s, ev, tiho);
  }
  naprej(dt) {
    const v = this.vir, bot = v.vrsta === 'bot';
    if (v.preskok) {                                   // preskok na izid: toliko korakov, kolikor jih gre v sličico
      const t0 = ura();
      v.misli(PRESKOK_MS);
      while (v.v && this.vir === v && ura() - t0 < PRESKOK_MS) { this.korak(); if (this.s.stage === 'obracun') { v.preskok = false; break; } }      // izid (škoda in izločitve) se pokaže v običajni hitrosti
      this.acc = 0;
      return;
    }
    if (bot) v.misli(KOS_MS);
    this.acc += dt * (bot ? this.hitro : 1);
    while (this.acc >= STEP && !this.na.stoj() && !this.vir.preskok) { this.acc -= STEP; this.korak(); }
    if (this.na.stoj()) this.acc = 0;
  }
}
