/* VRAŽJA GOSTILNA — engine/izbor.js: katere mini igre pridejo v partijo in v kakšnem vrstnem redu. Čista funkcija semena, velikosti mize, števila krogov in prejšnjega izbora. */
import { rng } from '../../../shared/util.js';
import { LOGIC, minisFor } from './minis.js';

/** Kratka partija (engine/game.js) ima natanko eno igro s stranmi. */
const SHORT = 4;
/** Najmanj in največ iger s stranmi (ekipi, eden proti vsem) pri n igralcih. */
export function sidedRange(n, rounds) {
  if (n < 3) return [0, 0];
  if (rounds < SHORT) return [0, 1];
  return n === 3 ? [0, 2] : rounds === SHORT ? [1, 1] : [1, 3];
}
/**
 * V partiji se nobena ne ponovi in igri s stranmi nista nikoli zapored; prednost imajo tiste, ki jih v prev (izbor prejšnje partije) ni bilo.
 * Če je krogov več, kot to dopušča (samo ?krogi=), se izbor po sedmih nadaljuje od začetka.
 */
export function pickMinis(seed, n, rounds, prev = null) {
  const r = rng(`${seed}:izbor`), can = minisFor(n), old = Array.isArray(prev) ? prev.filter(id => can.includes(id)) : [];
  const fresh = l => { const x = r.shuffle(l); return [...x.filter(id => !old.includes(id)), ...x.filter(id => old.includes(id))]; };
  const sided = can.filter(id => LOGIC[id].sides), plain = can.filter(id => !LOGIC[id].sides), [lo, hi] = sidedRange(n, rounds);
  if (rounds > plain.length + Math.min(hi, sided.length)) { const a = pickMinis(seed, n, 7, prev); return [...a, ...pickMinis(`${seed}+`, n, rounds - 7, a)]; }
  // z znanim prejšnjim izborom pridejo na vrsto vse, ki jih tam ni bilo; sicer odloči naključje (pri 5–7 krogih in polni mizi najraje dve)
  const want = old.length ? sided.filter(id => !old.includes(id)).length : hi > 2 ? [1, 2, 2, 3][Math.floor(r() * 4)] : lo + Math.floor(r() * (hi - lo + 1));
  const k = Math.max(lo, rounds - plain.length, Math.min(hi, sided.length, want));
  const out = r.shuffle(fresh(plain).slice(0, rounds - k)), gaps = r.shuffle(Array.from({ length: out.length + 1 }, (_, i) => i)).slice(0, k).sort((a, b) => b - a);
  fresh(sided).slice(0, k).forEach((id, i) => out.splice(gaps[i], 0, id));       // vsaka v svojo vrzel, od zadaj naprej
  return out;
}
