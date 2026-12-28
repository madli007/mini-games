// LANE WARS — tech.js: drevo znanja kot podatki in čista logika: tri veje po pet stopenj, cene, izbira A ali B, preverjanje zapisa in pretvorba v spremembe pravil.
import { UNITS } from './balance.js';

/* Znanje = število zvezdic iz kampanje (stars v campaign.js). Drevo velja samo za igralca v kampanji in proti AI, nikoli v dnevnem izzivu.
   Vozlišče: ch = [[target, stat, { mul | add }], …] kot v mods.js (target 'elita' = vse elitne enote), text(p) = učinek, kjer je p številka iz prve spremembe.
   Dohodka na sekundo tu ni namenoma: odstotek se zaokroži v nič, +1 pa odloči zrcalno partijo. Enako se v nič zaokrožijo majhni odstotki pri xpTime in killGold; več izkušenj (xpKill, xpLoss) pa je že pri +2 premočno, ker prej odpre novo dobo. */
export const CENE = [2, 3, 4, 5, 6];
const rule = (stat, change) => ['pravila', stat, change];
export const VEJE = [
  { id: 'vojska', name: 'Vojska', desc: 'Več enot, hitreje na stezi.', stopnje: [
    [{ id: 'v1', name: 'Kronska vadba', ikona: 'elita', ch: [['elita', 'cost', { mul: 96 }]], text: (p) => `Elitne enote so ${p} % cenejše.` }],
    [{ id: 'v2', name: 'Hitri vajenci', ikona: 'ura', ch: [['enote', 'build', { mul: 97 }]], text: (p) => `Enote izdelaš ${p} % hitreje.` }],
    [{ id: 'v3a', name: 'Nabor', ikona: 'pehota', ch: [['pehota', 'build', { mul: 92 }]], text: (p) => `Pehoto izdelaš ${p} % hitreje.` },
      { id: 'v3b', name: 'Strelski klub', ikona: 'strelec', ch: [['strelec', 'build', { mul: 92 }]], text: (p) => `Strelce izdelaš ${p} % hitreje.` }],
    [{ id: 'v4', name: 'Večji pok', ikona: 'napad', ch: [['napadi', 'dmg', { mul: 106 }]], text: (p) => `Posebni napad naredi ${p} % več škode.` }],
    [{ id: 'v5', name: 'Osebna garda', ikona: 'elita', ch: [['elita', 'dmg', { mul: 106 }]], text: (p) => `Elitne enote naredijo ${p} % več škode.` }],
  ] },
  { id: 'gospodarstvo', name: 'Gospodarstvo', desc: 'Močnejši začetek in cenejši razvoj.', stopnje: [
    [{ id: 'g1', name: 'Polna mošnja', ikona: 'zlato', ch: [rule('startGold', { add: 8 })], text: (p) => `Začneš z ${p} zlata več.` }],
    [{ id: 'g2', name: 'Dober nakoval', ikona: 'kovacnica', ch: [rule('smithCost', { mul: 96 })], text: (p) => `Kovačnica je ${p} % cenejša.` }],
    [{ id: 'g3a', name: 'Slovesen prehod', ikona: 'izkusnje', ch: [rule('evolveHp', { mul: 108 })], text: (p) => `Nova doba bazi doda ${p} % več HP.` },
      { id: 'g3b', name: 'Suh rov', ikona: 'rudnik', ch: [rule('mineCost', { mul: 96 })], text: (p) => `Rudnik je ${p} % cenejši.` }],
    [{ id: 'g4', name: 'Skrita skrinja', ikona: 'zlato', ch: [rule('startGold', { add: 10 })], text: (p) => `Začneš še s ${p} zlata več.` }],
    [{ id: 'g5', name: 'Vojni plen', ikona: 'plen', ch: [rule('killGold', { add: 1 })], text: (p) => `Uboj prinese še ${p} % cene ubite enote.` }],
  ] },
  { id: 'obramba', name: 'Obramba', desc: 'Trdna baza in čas za protiudarec.', stopnje: [
    [{ id: 'o1', name: 'Debelejši zid', ikona: 'baza', ch: [rule('baseHp', { mul: 106 }), rule('evolveHp', { mul: 106 })], text: (p) => `Baza ima ${p} % več HP.` }],
    [{ id: 'o2', name: 'Zidarski ceh', ikona: 'stolp', ch: [['stolpi', 'cost', { mul: 94 }]], text: (p) => `Stolpi so ${p} % cenejši.` }],
    [{ id: 'o3a', name: 'Širše obzidje', ikona: 'stolp', ch: [rule('slotCost', { mul: 80 })], text: (p) => `Mesta za stolpe so ${p} % cenejša.` },
      { id: 'o3b', name: 'Pošten odkup', ikona: 'zlato', ch: [rule('sell', { add: 20 })], text: (p) => `Prodaja stolpa vrne še ${p} % cene več.` }],
    [{ id: 'o4', name: 'Vedno pripravljeni', ikona: 'napad', ch: [rule('specialCd', { mul: 95 })], text: (p) => `Posebni napad se polni ${p} % krajši čas.` }],
    [{ id: 'o5', name: 'Živi zid', ikona: 'oklep', ch: [['oklep', 'hp', { mul: 104 }]], text: (p) => `Oklepne enote imajo ${p} % več HP.` }],
  ] },
];
/** Vsa vozlišča po vrsti: { id: { …vozlišče, veja, stopnja, cena } }. */
export const VOZLISCA = Object.fromEntries(VEJE.flatMap((v) => v.stopnje.flatMap((s, i) => s.map((n) => [n.id, { ...n, veja: v.id, stopnja: i, cena: CENE[i] }]))));

const at = (ids, veja, stopnja) => ids.find((x) => VOZLISCA[x].veja === veja && VOZLISCA[x].stopnja === stopnja);
export const opis = (id) => { const n = VOZLISCA[id], { mul, add } = n.ch[0][2]; return n.text(add ?? Math.abs(mul - 100)); };
export const porabljeno = (ids) => ids.reduce((s, id) => s + VOZLISCA[id].cena, 0);

/** Obdrži samo vozlišča, ki so znana, po vrsti odprta, brez druge možnosti iste stopnje in plačljiva s tem Znanjem. */
export function ocisti(ids, znanje = Infinity) {
  const out = [];
  for (const id of Array.isArray(ids) ? ids : []) {
    if (typeof id !== 'string' || !Object.hasOwn(VOZLISCA, id)) continue;
    const { veja, stopnja, cena } = VOZLISCA[id];
    if (!at(out, veja, stopnja) && (!stopnja || at(out, veja, stopnja - 1)) && porabljeno(out) + cena <= znanje) out.push(id);
  }
  return out;
}
/** 'ima' · 'kupi' · 'zamenjaj' (izbrana je druga možnost iste stopnje) · 'drago' · 'zaprto' (manjka prejšnja stopnja). */
export function stanje(ids, id, znanje) {
  const { veja, stopnja, cena } = VOZLISCA[id];
  if (ids.includes(id)) return 'ima';
  if (at(ids, veja, stopnja)) return 'zamenjaj';
  if (stopnja && !at(ids, veja, stopnja - 1)) return 'zaprto';
  return porabljeno(ids) + cena <= znanje ? 'kupi' : 'drago';
}
/** Nov seznam po nakupu ali zamenjavi A/B; če ni mogoče, vrne istega. */
export function izberi(ids, id, znanje) {
  const s = stanje(ids, id, znanje), { veja, stopnja } = VOZLISCA[id];
  return s === 'kupi' ? [...ids, id] : s === 'zamenjaj' ? ids.map((x) => (x === at(ids, veja, stopnja) ? id : x)) : ids;
}
export const kajKupiti = (ids, znanje) => Object.keys(VOZLISCA).some((id) => stanje(ids, id, znanje) === 'kupi');
/** Ali je katera veja končana (dosežek ucenjak)? */
export const celaVeja = (ids) => VEJE.some((v) => at(ids, v.id, CENE.length - 1));

const ELITE = Object.keys(UNITS).filter((u) => UNITS[u].elite && !UNITS[u].faction);      // velja tudi za enoto ljudstva na istem mestu (mods.js)
/** Spremembe pravil za createState({ tech: [modsOf(ids), []] }); vrstni red nakupov ne vpliva. */
export const modsOf = (ids) => Object.keys(VOZLISCA).filter((id) => ids.includes(id)).flatMap((id) => VOZLISCA[id].ch.flatMap(([target, stat, change]) => (target === 'elita' ? ELITE : [target]).map((t) => ({ target: t, stat, ...change }))));

const MAX_REV = 1e9;      // merge.newer primerja 32-bitna cela števila
/** Zapis { rev, v: [id, …] } iz shrambe ali z druge naprave. Znanja tu ne pozna: ceno glede na zvezdice preveri ocisti(ids, znanje) ob branju, da počasnejši prenos zvezdic ne izbriše izbire. */
export function preveriDrevo(z) {
  if (!z || typeof z !== 'object' || !Array.isArray(z.v) || !Number.isInteger(z.rev) || z.rev < 0 || z.rev > MAX_REV) return undefined;
  return { rev: z.rev, v: ocisti(z.v) };
}
