/* VRAŽJA GOSTILNA — engine/skill.js: vsebina iz semena, točkovanje in boti za »Na zdravje!« (refleks) in »Toči do črte« (občutek). Brez DOM. */
import { rng } from '../../../shared/util.js';
const botRand = (seed, id, i) => rng(`${seed}:bot:${id}:${i}`);

/* --- Toči do črte: drži za točenje, spusti pri črti --- */
export const POURS = 3;
/** Najvišji nivo (malo čez rob) in koliko ms ima igralec, da začne točiti. */
export const OVER = 1.02, POUR_WAIT = 8000;
export const makePour = (rand, i) => ({ speed: 0.26 + i * 0.09 + rand() * 0.08, accel: 0.05 + i * 0.05, target: 0.62 + rand() * 0.28 });
export const level = (p, t) => p.speed * t + p.accel * t * t;
export const timeTo = (p, y) => (-p.speed + Math.sqrt(p.speed ** 2 + 4 * p.accel * y)) / (2 * p.accel);
/** 0–100; čez rob = 0. */
export const pourScore = (p, y) => (y > 1 ? 0 : Math.max(0, Math.round(100 - Math.abs(y - p.target) * 420)));
export const botPour = (p, skill, rand) => Math.max(0.1, p.target + (rand() + rand() + rand() - 1.5) * (0.26 - skill * 0.2));

/** Vse pipe mini igre: enake za vse z istim semenom. */
export const poursOf = seed => { const r = rng(`${seed}:pipa`); return Array.from({ length: POURS }, (_, i) => makePour(r, i)); };
/** Kam natoči bot na sedežu id v krogu i. */
export const botLevel = (seed, i, id, skill, p) => botPour(p, skill, botRand(seed, id, i));
/** Nivoji vseh v krogu i: na sedežu me človekov (mine), drugje botov; me = −1: sami boti. */
export const levels = (seed, i, p, skills, me, mine) => skills.map((k, j) => (j === me ? mine : botLevel(seed, i, j, k, p)));

/* --- Na zdravje!: tapni samo ob pravem vzkliku --- */
export const CALLS = 5, WINDOW = 1600;
/** Kako dolgo je lažni vzklik na zaslonu (ms). */
export const FAKE_MS = 620;
/** Posebna časa klica: prezgodaj in prepozno (števili, da gresta v JSON). */
export const EARLY = -1, LATE = 99999;
export const FAKES = ['NA ZDRAV … ilišče!', 'NA SONCE!', 'NA ZDRAVNIKA!', 'NAZDRAVLJE … nega?', 'NA ZADRAVEC!', 'NA MORJE!', 'NA RAČUN!', 'ZDRAVO!'];
export const REAL = 'NA ZDRAVJE!';
/** Potek klica: 0–2 lažna vzklika, nato pravi. Časi so premori v ms. */
export const makeCall = (rand, i) => ({
  fakes: Array.from({ length: i === 0 ? 0 : Math.floor(rand() * 3) }, () => ({ wait: 700 + rand() * 1100, text: FAKES[Math.floor(rand() * FAKES.length)] })),
  wait: 900 + rand() * 1500,
});
export const botReact = (skill, rand) => 250 + (1 - skill) * 330 + (rand() + rand() - 1) * 170;
export const botFooled = (skill, rand) => rand() < 0.2 - skill * 0.2;
/** Vsi klici mini igre: enaki za vse z istim semenom. */
export const callsOf = seed => { const r = rng(`${seed}:vzkliki`); return Array.from({ length: CALLS }, (_, i) => makeCall(r, i)); };
/** Odziv bota na sedežu id v klicu i: ms ali EARLY. */
export const botTime = (seed, i, id, skill, call) => { const r = botRand(seed, id, i); return call.fakes.length && botFooled(skill, r) ? EARLY : botReact(skill, r); };
/** Časi vseh v klicu i: na sedežu me človekov (mine), drugje botov; me = −1: sami boti. */
export const times = (seed, i, call, skills, me, mine) => skills.map((k, j) => (j === me ? mine : botTime(seed, i, j, k, call)));
/** Točke klica: do 4 igralcev 3, 2, 1, pri več jih dobi približno polovica mize; prenagljen −1, zamudnik 0. */
export function callPoints(all) {
  const top = Math.max(3, Math.ceil(all.length / 2) + 1);
  return all.map(t => (t < 0 ? -1 : t >= LATE ? 0 : Math.max(0, top - all.filter(o => o >= 0 && o < t).length)));
}
