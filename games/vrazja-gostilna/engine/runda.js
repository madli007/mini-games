/* VRAŽJA GOSTILNA — engine/runda.js: »Še eno rundo?« (tveganje): kdaj vrag zaloputne vrata in znaki pred tem iz semena, rast računa, točkovanje in boti. Rezultat = ms odhoda ali STAYED. Brez DOM. */
import { rng } from '../../../shared/util.js';

export const NIGHTS = 4, STAYED = -1, SAFE = 1500, LONGEST = 10000, SHOW = 2600;
/** Po zaloputnjenih vratih telefon toliko počaka, preden odda »ostal«, da druge naprave tega ne izvejo prej. */
export const SHUT = 700;
/** Povprečen čas do vrat po varnem začetku (ms). */
const MEAN = 3900;
/** Znak pred vrati: kako verjetno je pravi in koliko prej pride (ms); lažni pridejo na vsakih GAP. */
const REAL = 0.5, WARN = [700, 1300], GAP = [700, 2300];

/** Krog i: slam = ko se vrata zaprejo; signs = [{ t, kind (0–2), real }] po času. Pravega in lažnega znaka se na zaslonu ne da ločiti. */
let memo = { key: null };
export function nightOf(seed, i) {
  const key = `${seed}|${i}`;
  if (memo.key === key) return memo.v;
  const r = rng(`${seed}:runda:${i}`), between = ([a, b]) => a + r() * (b - a), cut = 1 - Math.exp(-(LONGEST - SAFE) / MEAN);
  const slam = Math.round(SAFE - MEAN * Math.log(1 - r() * cut)), signs = [], warn = slam - between(WARN), real = r() < REAL && warn > 500;
  for (let t = 200 + between(GAP); t < slam - 200; t += between(GAP)) if (!real || Math.abs(t - warn) > 700) signs.push({ t: Math.round(t), kind: Math.floor(r() * 3), real: false });
  if (real) signs.push({ t: Math.round(warn), kind: Math.floor(r() * 3), real: true });
  memo = { key, v: { slam, signs: signs.sort((a, b) => a.t - b.t) } };
  return memo.v;
}
/** Znesek na računu ob času t (ms). */
export const billAt = t => Math.round(3 + 6 * Math.max(0, t) / 1000);
/** Zadnji krog šteje dvojno. */
export const nightTimes = i => (i === NIGHTS - 1 ? 2 : 1);
/** Kdor odide pravočasno, dobi znesek, kdor ostane, nič. */
export const nightPoints = (all, seed, i) => { const { slam } = nightOf(seed, i); return all.map(t => (t >= 0 && t < slam ? billAt(t) * nightTimes(i) : 0)); };
/** Bot si izbere znesek; boljši večkrat posluša prave znake, slabši se ustraši tudi lažnih. */
export function botNight(seed, i, id, skill) {
  const r = rng(`${seed}:bot:${id}:${i}`), { slam, signs } = nightOf(seed, i), plan = 1300 + (r() + r()) * 3700;
  for (const s of signs) {
    const flee = r() < (s.real ? 0.15 + skill * 0.6 : 0.3 - skill * 0.25), t = s.t + 350 + r() * 450;
    if (flee && s.t < plan && t < slam) return Math.round(t);
  }
  return plan < slam ? Math.round(plan) : STAYED;
}
/** V koliko krogih je odšel v zadnji sekundi pred vragom (dosežek). res = rezultati vseh po krogih. */
export const lastSeconds = (seed, res, seat) => res.filter((all, i) => { const t = all[seat], { slam } = nightOf(seed, i); return t >= 0 && t < slam && slam - t <= 1000; }).length;
