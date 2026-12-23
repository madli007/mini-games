/* ALUMINIJADA — pot.js: kam lahko pride kovinar — hoja s skoki in zamahi z vrvjo, preizkušeni na kopiji kovinarja z istim gibanjem kot v igri.
   Pot je seznam vnosov { m, c } in točke, kjer se da varno ustaviti. */
import { B } from '../data/balance.js';
import { at, LED } from './terrain.js';
import { moveUnit, LEVO, DESNO, SKOK, GOR } from './unit.js';
import { attach, moveRope, release } from './rope.js';
import { bodyDist } from './shots.js';

const V = m => ({ m, c: null });
/** Okolje za varnost poti. */
export const okolje = s => ({ T: s.T, W: s.W, voda: s.water, mine: s.items.filter(i => i.k === 'mina').map(i => [i.x, i.y - 3]), zaboji: s.items.filter(i => i.k === 'zaboj') });
const varno = (o, u) => u.y < o.voda - 9 && u.x > 10 && u.x < o.W - 10 && !o.mine.some(([x, y]) => bodyDist(u, x, y) < B.mineNear + 3);
/** Premik kopije; vrne false ob škodi. */
function korak(o, u, m, press) { const ev = []; moveUnit({ T: o.T }, u, m, press, ev); return !ev.some(e => e.e === 'padec'); }
/** Do pristanka; vrne seznam tipk ali null, če to ni varno. */
function pristani(o, u, m, keys, naj = 170) {
  for (let i = 0; i < naj && u.m !== 'tla'; i++) { if (!korak(o, u, m, 0) || u.y > o.voda - 9) return null; keys.push(V(m)); }
  return u.m === 'tla' ? keys : null;
}
function skok(o, u, m, drugi) {
  const keys = [V(SKOK)];
  if (!korak(o, u, SKOK, SKOK)) return null;
  for (let i = 1; drugi && i < drugi; i++) { korak(o, u, m, 0); keys.push(V(m)); }
  if (drugi) { korak(o, u, m | SKOK, SKOK); keys.push(V(m | SKOK)); }
  return pristani(o, u, m, keys);
}

/** Hoja v smer d (1 ali −1), največ naj korakov. Vrne { keys, tocke: [{ n, x, y, u, zaboji }] }; ustavi se pred nevarnostjo. */
export function hoja(o, u0, d, naj) {
  const m = d > 0 ? DESNO : LEVO, keys = [], tocke = [], pobral = new Set();
  let u = { ...u0 };
  while (keys.length < naj) {
    let nov = null, q = { ...u };
    const obrat = q.dir !== d, k = [];
    let ok = true;
    for (let i = 0; i < (obrat ? 14 : 8) && ok; i++) { ok = korak(o, q, m, 0) && q.y < o.voda - 9; k.push(V(m)); }
    if (ok && q.m !== 'tla') ok = !!pristani(o, q, m, k);
    if (ok && (q.x - u.x) * d >= 4 && varno(o, q)) nov = [q, k];
    if (!nov) for (const drugi of [0, 9, 3, 15]) {
      q = { ...u };
      const zac = [];
      if (q.dir !== d) { q.dir = d; q.a = (512 - q.a) & 1023; zac.push({ m: 0, c: { k: 'smer' } }); }
      const r = skok(o, q, m, drugi);
      if (r && (q.x - u.x) * d >= 7 && varno(o, q)) { nov = [q, [...zac, ...r]]; break; }
    }
    if (!nov || keys.length + nov[1].length > naj) break;
    u = nov[0]; keys.push(...nov[1]);
    for (const z of o.zaboji) if (bodyDist(u, z.x, z.y - 6) <= B.crateTouch) pobral.add(z.id);
    const t = { n: keys.length, x: u.x, y: u.y, u: { ...u, vx: 0 }, zaboji: pobral.size };
    if (at(o.T, u.x, u.y + 1) === LED) { const w = { ...u }; let vredu = true; for (let i = 0; i < 90 && vredu; i++) vredu = korak(o, w, 0, 0) && varno(o, w); if (!vredu) continue; t.x = w.x; t.y = w.y; t.u = w; }
    tocke.push(t);
  }
  return { keys, tocke };
}

/** Zamahi s kljuko: samo tisti, ki se na kopiji varno končajo na tleh. Vsak je { keys, x, y, u }. */
export function* zamahi(o, u0) {
  for (const d of [1, -1]) for (const kot of [96, 144, 192]) for (const [niha, gor] of [[45, 0], [75, 0], [40, 30], [30, 60]]) {
    const u = { ...u0 }, m = d > 0 ? DESNO : LEVO, a = d > 0 ? kot : 512 - kot, env = { T: o.T }, keys = [{ m: 0, c: { k: 'orozje', id: 'kljuka' } }, { m: 0, c: { k: 'ogenj', a, p: 60 } }];
    u.a = a; u.dir = d;
    if (!attach(env, u, a, [])) break;
    u.hooks = B.ropeHooks - 1;
    let ok = true;
    const giblji = k => { moveRope(env, u, k, 0, []); ok = ok && u.m === 'vrv' && u.y < o.voda - 14; keys.push(V(k)); };
    // prvi korak vrvi gre v istem vnosu kot met kljuke
    moveRope(env, u, 0, 0, []);
    for (let i = 0; i < gor && ok; i++) giblji(m | GOR);
    for (let i = 0; i < niha && ok; i++) giblji(m);
    if (!ok) { yield null; continue; }
    release(u, []); keys.push(V(SKOK));
    if (pristani(o, u, m, keys, 240) && varno(o, u) && Math.abs(u.x - u0.x) + Math.abs(u.y - u0.y) > 40) yield { keys, n: keys.length, x: u.x, y: u.y, u: { ...u }, zaboji: 0, vrv: 1 };
    else yield null;
  }
}
