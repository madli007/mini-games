/* ALUMINIJADA — cakanje.js: kaj velja za igralca, ki čaka — ocena časa do poteze iz dejanskih trajanj te tekme, vnaprej izbrano orožje in ali igrajo samo še boti. Čista logika. */
import { WEAPON } from '../data/weapons.js';
import { B } from '../data/balance.js';
import { activeUnit, canUse, teamAlive } from '../engine/turn.js';
import { doVrste } from './vrsta.js';

/** Izhodišče, dokler ni meritev: sekunde poteze zunaj namerjanja in cela poteza bota (tools/aluminijada-sim.mjs). */
const OKOLI = 5.2, BOT = 10;
const povp = q => (q && q[1] ? q[0] / q[1] : null);

export class Trajanja {
  constructor() { this.ekipe = new Map(); this.vrste = { clovek: [0, 0], bot: [0, 0] }; this.zac = null; }
  /** Pokliči ob začetku vsake poteze; bot = potezo vodi bot. Preskočene poteze (skok v času) se ne štejejo. */
  poteza(s, bot) {
    const u = activeUnit(s), z = this.zac;
    if (z && s.turn === z.turn + 1 && s.t > z.t) {
      const d = (s.t - z.t) / 60, v = this.vrste[z.bot ? 'bot' : 'clovek'], e = this.ekipe.get(z.team) || [0, 0];
      v[0] += d; v[1]++; e[0] += d; e[1]++; this.ekipe.set(z.team, e);
    }
    this.zac = u ? { turn: s.turn, t: s.t, team: u.team, bot: !!bot } : null;
  }
  /** Pričakovana dolžina poteze ekipe v sekundah. */
  ocena(s, team, bot) {
    const e = this.ekipe.get(team);
    return (e?.[1] >= 2 ? povp(e) : null) ?? povp(this.vrste[bot ? 'bot' : 'clovek']) ?? (bot ? BOT : OKOLI + s.cfg.tTurn * 0.6 + B.tRetreat);
  }
  /** { potez, sekund } do poteze ekipe; null, če je ekipa na vrsti, izločena ali je tekme konec. boti = po ekipah. */
  do(s, ekipa, boti = []) {
    const red = doVrste(s, ekipa), u = activeUnit(s); if (!red.length || !u) return null;
    const zdaj = this.zac?.turn === s.turn ? (s.t - this.zac.t) / 60 : 0, o = t => this.ocena(s, t, boti[t]);
    return { potez: red.length, sekund: Math.max(3, o(u.team) - zdaj) + red.slice(0, -1).reduce((a, t) => a + o(t), 0) };
  }
}
export const potezBeseda = n => (n === 1 ? 'potezo' : n === 2 ? 'potezi' : n < 5 ? 'poteze' : 'potez');
/** »na vrsti si čez 3 poteze, približno 2 min« */
export function cakanjeNapis(q) {
  if (!q) return '';
  const cas = q.sekund < 75 ? `${Math.max(10, Math.round(q.sekund / 10) * 10)} s` : `${Math.max(1, Math.round(q.sekund / 60))} min`;
  return `${q.potez === 1 ? 'naslednji si na vrsti' : `na vrsti si čez ${q.potez} ${potezBeseda(q.potez)}`}, približno ${cas}`;
}

/** Orožje, ki ga igralec lahko izbere za naslednjo potezo: ima zalogo in bo do takrat odprto. */
export const zaNaprej = (s, ekipa, w) => (s.teams[ekipa]?.ammo[w.id] ?? 0) !== 0 && w.od <= s.round + 1;
/** Ukaz za vnaprej izbrano orožje ob začetku poteze; null, če ga ni več, še ni odprto ali je že v roki. */
export function ukazVnaprej(s, ekipa, id) {
  const u = activeUnit(s);
  if (!id || !Object.hasOwn(WEAPON, id) || !u || u.team !== ekipa || s.stage !== 'poteza' || s.salvo || s.dej || u.m === 'vrv') return null;
  return s.teams[ekipa].w !== id && canUse(s, ekipa, WEAPON[id]) ? { k: 'orozje', id } : null;
}
/** Ali so vsi prisotni ljudje izločeni in igrajo samo še boti? sedezi = [{ uid }], ods = odsotni po sedežih. */
export const samoBoti = (s, sedezi, ods = []) => s.stage !== 'konec' && sedezi.some(q => q.uid) && !sedezi.some((q, i) => q.uid && !ods[i] && teamAlive(s, i));
