// LANE WARS — pari.js: pravila dvoboja brez vmesnika: pošteni pari ljudstev po zemljevidih, podatki partije (meta) in potek niza na dve zmagi.
import { FACTIONS, FACTION_IDS } from './factions.js';
import { MAPS, mapOpts } from './maps.js';
import { createState, VERZIJA } from './sim.js';

/* Pari, ki so v meritvi `node tools/lane-wars-tune.mjs --samo dvoboj` zunaj 40–60 %: na tem zemljevidu se igrajo brez ljudstev (O21). Oznaka je »prvo:drugo« po vrstnem redu FACTION_IDS, nazadnje »brez«. Po spremembi številk izmeri znova. */
export const NEPOSTENI = {
  bliznjica: ['gorjani:brodarji', 'gorjani:stepnjaki', 'gorjani:brez', 'brodarji:stepnjaki'],
  prelazi: ['gorjani:brodarji', 'gorjani:brez', 'brodarji:stepnjaki', 'brodarji:brez'],
};
export const FORMATI = { 1: 'ena igra', 2: 'na dve zmagi' };
export const NAJVEC_IGER = 5;                          // neodločene igre ne podaljšujejo niza v nedogled

const red = [...FACTION_IDS, null], ime = (f) => (f ? FACTIONS[f].name : 'igralec brez ljudstva');
export const oznaka = (a, b) => [a, b].sort((x, y) => red.indexOf(x) - red.indexOf(y)).map((f) => f || 'brez').join(':');
export const posten = (map, a, b) => a === b || !(NEPOSTENI[map] || []).includes(oznaka(a, b));
/** Ljudstvi, s katerima se partija res igra: nepošten par igra brez njiju. */
export const poravnaj = (map, [a, b]) => (posten(map, a, b) ? [a, b] : [null, null]);
/** Stavek za lobby o parih, ki na zemljevidu odpadejo; '' če jih ni. */
export function razlaga(map) {
  const l = (NEPOSTENI[map] || []).map((p) => p.split(':').map((f) => ime(f === 'brez' ? null : f)).join(' in '));
  return l.length ? `Na zemljevidu ${MAPS[map].name} ti pari niso izenačeni, zato se igrajo brez ljudstev: ${l.join(', ')}.` : '';
}

/** Podatki partije, ki jih host pošlje vsem. izbrani = ljudstvi, ki sta ju izbrala igralca, igralci = [{ id, nickname, avatar, equipped }] po straneh. */
export const novaPartija = ({ id, map, bo, seed, izbrani, igralci, zmage = [0, 0], n = 1, izidi = [] }) => ({ id, v: VERZIJA, map, bo, seed, izbrani, f: poravnaj(map, izbrani), igralci, zmage, n, izidi });
export const stanjePartije = (m) => createState(mapOpts(m.map, { seed: m.seed, ...(m.f.some(Boolean) && { factions: m.f }) }));

/** Stanje niza po končani partiji: { zmage, izidi, konec, zmagovalec: 0 | 1 | -1 }. */
export function niz(m, winner) {
  const zmage = m.zmage.map((x, i) => x + (winner === i ? 1 : 0)), izidi = [...m.izidi, winner], cilj = m.bo === 2 ? 2 : 1, konec = m.bo !== 2 || Math.max(...zmage) >= cilj || m.n >= NAJVEC_IGER;
  return { zmage, izidi, konec, zmagovalec: zmage[0] === zmage[1] ? -1 : zmage[0] > zmage[1] ? 0 : 1 };
}
/** Preobrat: niz na dve zmagi, dobljen po izgubljeni prvi igri. */
export const obrat = (m, r, side) => m.bo === 2 && r.konec && r.zmagovalec === side && r.zmage[side] >= 2 && r.izidi[0] === 1 - side;
