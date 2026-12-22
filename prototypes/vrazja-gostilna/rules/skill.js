/* VRAŽJA GOSTILNA — rules/skill.js: točkovanje in boti za »Na zdravje!« (refleks) in »Toči do črte« (občutek). Brez DOM. */

/* --- Toči do črte: drži za točenje, spusti pri črti --- */
export const POURS = 3;
export const makePour = (rand, i) => ({ speed: 0.26 + i * 0.09 + rand() * 0.08, accel: 0.05 + i * 0.05, target: 0.62 + rand() * 0.28 });
export const level = (p, t) => p.speed * t + p.accel * t * t;
export const timeTo = (p, y) => (-p.speed + Math.sqrt(p.speed ** 2 + 4 * p.accel * y)) / (2 * p.accel);
/** 0–100; čez rob = 0. */
export const pourScore = (p, y) => (y > 1 ? 0 : Math.max(0, Math.round(100 - Math.abs(y - p.target) * 420)));
export const botPour = (p, skill, rand) => Math.max(0.1, p.target + (rand() + rand() + rand() - 1.5) * (0.26 - skill * 0.2));

/* --- Na zdravje!: tapni samo ob pravem vzkliku --- */
export const CALLS = 5, WINDOW = 1600;
export const FAKES = ['NA ZDRAV … ilišče!', 'NA SONCE!', 'NA ZDRAVNIKA!', 'NAZDRAVLJE … nega?', 'NA ZADRAVEC!', 'NA MORJE!', 'NA RAČUN!', 'ZDRAVO!'];
export const REAL = 'NA ZDRAVJE!';
/** Potek klica: 0–2 lažna vzklika, nato pravi. Časi so premori v ms. */
export const makeCall = (rand, i) => ({
  fakes: Array.from({ length: i === 0 ? 0 : Math.floor(rand() * 3) }, () => ({ wait: 700 + rand() * 1100, text: FAKES[Math.floor(rand() * FAKES.length)] })),
  wait: 900 + rand() * 1500,
});
export const botReact = (skill, rand) => 250 + (1 - skill) * 330 + (rand() + rand() - 1) * 170;
export const botFooled = (skill, rand) => rand() < 0.2 - skill * 0.2;
/** Točke klica: times[i] = ms, Infinity (prepozno) ali -1 (prezgodaj). Prvi 3, drugi 2, tretji 1, prenagljen −1. */
export function callPoints(times) {
  return times.map(t => (t < 0 ? -1 : t === Infinity ? 0 : Math.max(0, 3 - times.filter(o => o >= 0 && o < t).length)));
}
