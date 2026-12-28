// LANE WARS — campaign.js: pravila kampanje brez vmesnika: pogoji zvezdic, odklepanje, zapis napredka in združevanje dveh naprav.
import { UNITS, TPS } from './balance.js';
import { MISSIONS, chapterOf, isBoss, mmss } from './missions.js';

const elites = (tally) => Object.entries(tally.sent).reduce((n, [u, k]) => n + (UNITS[u].elite ? k : 0), 0);
/* Pogoji zvezdic: text in short (med bojem) za prikaz, ok(st, tally, s) med bitko in ob koncu; final = pogoj se lahko izpolni šele na koncu ali pozneje, zato med bitko »še ne« ni zgrešen. */
export const ZVEZDICE = {
  baza: { text: (s) => `baza vsaj ${s.n} % HP`, short: (s) => `baza ${s.n} %`, ok: (st, t, s) => st.sides[0].base * 100 >= st.sides[0].maxBase * s.n },
  cas: { text: (s) => `zmaga pred ${mmss(s.s)}`, short: (s) => `pred ${mmss(s.s)}`, ok: (st, t, s) => st.t <= s.s * TPS },
  izgube: { text: (s) => `največ ${s.n} izgubljenih enot`, short: (s) => `izgube do ${s.n}`, ok: (st, t, s) => st.sides[0].stats.lost <= s.n },
  uboji: { text: (s) => `vsaj ${s.n} ubojev`, short: (s) => `${s.n} ubojev`, ok: (st, t, s) => st.sides[0].stats.kills >= s.n, final: true },
  elita: { text: () => 'pošlji elitno enoto', short: () => 'elita', ok: (st, t) => elites(t) > 0, final: true },
  'brez-stolpa': { text: () => 'brez postavljenega stolpa', short: () => 'brez stolpa', ok: (st, t) => !t.built },
  'brez-elite': { text: () => 'brez elitnih enot', short: () => 'brez elite', ok: (st, t) => !elites(t) },
  'brez-napada': { text: () => 'brez posebnega napada', short: () => 'brez napada', ok: (st) => !st.sides[0].stats.specials },
  'brez-nalozb': { text: () => 'brez kovačnice in rudnika', short: () => 'brez naložb', ok: (st) => !st.sides[0].mine && Object.values(st.sides[0].smith).every((n) => !n) },
};
export const starText = (s) => ZVEZDICE[s.t].text(s);
/** Stanje obeh dodatnih pogojev med bitko: 'da' (zdaj izpolnjen), 'ne' (zgrešen) ali 'caka' (še ni izpolnjen). */
export const starState = (m, st, tally) => m.stars.map((s) => (ZVEZDICE[s.t].ok(st, tally, s) ? 'da' : ZVEZDICE[s.t].final ? 'caka' : 'ne'));
/** Bitna maska osvojenih zvezdic te bitke: 1 = zmaga, 2 in 4 = dodatna pogoja. Z »Lažje« samo zmaga. */
export function starsOf(m, st, tally, easy = false) {
  if (st.winner !== 0) return 0;
  return easy ? 1 : 1 | m.stars.reduce((n, s, i) => n | (ZVEZDICE[s.t].ok(st, tally, s) ? 2 << i : 0), 0);
}
export const count = (mask) => (mask & 1) + (mask >> 1 & 1) + (mask >> 2 & 1);

/* Napredek: { id bitke: [maska zvezdic, najboljši čas v korakih (0 = ga še ni), število porazov (največ 2)] }. Znanje (faza 08) je seštevek zvezdic. */
export const MAX_LOSS = 2;
const int = (v, max) => (Number.isInteger(v) && v >= 0 && v <= max ? v : null);
/** Obdrži samo pravilne zapise; bitk, ki jih ta različica igre še ne pozna, ne zavrže. */
export function checkProgress(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const out = {};
  for (const [id, r] of Object.entries(v)) {
    if (!/^[1-5]-[1-5]$/.test(id) || !Array.isArray(r)) continue;
    const mask = int(r[0], 7), time = int(r[1], 20000), lost = int(r[2] ?? 0, MAX_LOSS);
    if (mask === null || time === null || lost === null || (mask && !(mask & 1)) || (time && !mask)) continue;
    out[id] = [mask, time, lost];
  }
  return out;
}
/** Dve napravi: unija zvezdic, krajši čas, več porazov. */
export function mergeProgress(a, b) {
  const out = { ...a };
  for (const [id, r] of Object.entries(b)) { const o = out[id]; out[id] = o ? [o[0] | r[0], o[1] && r[1] ? Math.min(o[1], r[1]) : o[1] || r[1], Math.max(o[2], r[2])] : r; }
  return out;
}
/** Vpiše odigrano bitko (čista funkcija). mask 0 = poraz; čas šteje samo brez »Lažje«. */
export function record(progress, id, mask, time, easy = false) {
  const [m, t, l] = progress[id] || [0, 0, 0];
  return { ...progress, [id]: mask ? [m | mask, easy ? t : t ? Math.min(t, time) : time, l] : [m, t, Math.min(MAX_LOSS, l + 1)] };
}
export const maskOf = (progress, id) => progress[id]?.[0] || 0;
/** Znanje: vse zvezdice skupaj. */
export const stars = (progress) => MISSIONS.reduce((n, m) => n + count(maskOf(progress, m.id)), 0);
/** Bitka je odprta, če je dobljena prejšnja (prva v poglavju čaka na šefa prejšnjega). */
export const unlocked = (progress, id) => { const i = MISSIONS.findIndex((m) => m.id === id); return i === 0 || (i > 0 && !!maskOf(progress, MISSIONS[i - 1].id)); };
/** »Lažje« se ponudi po drugem porazu, dokler bitka ni dobljena. */
export const easyOffered = (progress, id) => (progress[id]?.[2] || 0) >= MAX_LOSS && !maskOf(progress, id);
export const nextOf = (id) => MISSIONS[MISSIONS.findIndex((m) => m.id === id) + 1] || null;
/** Prva nedobljena bitka (ali null, ko so vse). */
export const current = (progress) => MISSIONS.find((m) => !maskOf(progress, m.id)) || null;
/** Dosežki po zapisani zmagi. */
export function achievements(progress) {
  const won = (list) => list.length > 0 && list.every((m) => maskOf(progress, m.id)), ach = [];
  if (won(MISSIONS.filter((m) => chapterOf(m) === 0))) ach.push('poglavje-1');
  if (won(MISSIONS)) ach.push('kampanja');
  if (stars(progress) === MISSIONS.length * 3) ach.push('vse-zvezdice');
  return ach;
}
export { isBoss };
