/* ALUMINIJADA — step.js: en korak igre (1/60 s): vnos { m: tipke, c: ukaz } → dogodki. Edina vstopna točka, ki spreminja stanje.
   Ukazi: orozje { id }, cas { n }, meri { a, p }, ogenj { a, p }, smer, konec. */
import { WEAPON } from '../data/weapons.js';
import { alive, activeUnit, afterFire, canUse, endTurn, stepTurn } from './turn.js';
import { moveUnit } from './unit.js';
import { attach as attachRope, moveRope } from './rope.js';
import { explode, fireMelee, fireRay, flyShot, launch } from './shots.js';
import { B } from '../data/balance.js';
import { facesRight } from './trig.js';

function aim(s, u, t, c) {
  if (Number.isInteger(c.a)) {
    u.a = c.a & 1023;
    if (u.a !== 256 && u.a !== 768) u.dir = facesRight(u.a) ? 1 : -1;
  }
  if (Number.isInteger(c.p)) t.p = Math.max(0, Math.min(100, c.p));
}

function fire(s, u, t, ev) {
  const w = WEAPON[t.w];
  if (!canUse(s, t.id, w)) return;
  if (w.kind === 'vrv') {
    if (u.m === 'leti' || u.hooks < 0) return;      // po petem pripetju se je treba dotakniti tal
    const more = u.hooks > 0;                       // naslednja pripetja iste uporabe
    if (!attachRope(s, u, u.a, ev)) return;
    if (more) u.hooks--; else { if (t.ammo[w.id] > 0) t.ammo[w.id]--; u.hooks = B.ropeHooks - 1; }
    if (!u.hooks) u.hooks = -1;                     // to je zadnje pripetje
    return;
  }
  if (u.m !== 'tla') return;
  if (!s.salvo && t.ammo[w.id] > 0) t.ammo[w.id]--;
  if (w.kind === 'izstrelek') {
    s.shots.push(launch(s.T, w, u, u.a, t.p, t.fuse));
    ev.push({ e: 'strel', u: u.id, w: w.id, x: u.x, y: u.y, a: u.a, p: t.p });
  } else if (w.kind === 'zarek') fireRay(s, u, w, u.a, ev);
  else if (w.kind === 'blizina') fireMelee(s, u, w, u.a, ev);
  const left = (s.salvo || w.salvo || 1) - 1;
  if (left > 0) s.salvo = left; else afterFire(s, w);
}

function command(s, u, c, ev) {
  const t = s.teams[u.team];
  switch (c.k) {
    case 'orozje': if (!s.salvo && u.m !== 'vrv' && canUse(s, t.id, WEAPON[c.id])) { t.w = c.id; ev.push({ e: 'orozje', id: c.id }); } break;
    case 'cas': if (Number.isInteger(c.n)) t.fuse = Math.max(1, Math.min(5, c.n)); break;
    case 'meri': aim(s, u, t, c); break;
    case 'ogenj': aim(s, u, t, c); fire(s, u, t, ev); break;
    case 'smer': u.dir = -u.dir; u.a = (512 - u.a) & 1023; break;
    case 'konec': endTurn(s, ev); break;
    default:
  }
}

/** @returns {object[]} dogodki koraka za prikaz in zvok */
export function step(s, input) {
  const ev = [];
  if (s.stage === 'konec') return ev;
  const k = (input?.m | 0) & 31, press = k & ~s.keys, u = activeUnit(s);
  s.keys = k; s.t++;
  if (input?.c && s.stage === 'poteza' && alive(u)) command(s, u, input.c, ev);
  const moves = s.stage === 'poteza' || s.stage === 'umik';
  for (const q of s.units) {
    if (q.m === 'ven') continue;
    const mine = moves && q === u, kk = mine ? k : 0, pp = mine ? press : 0;
    if (q.m === 'vrv') moveRope(s, q, kk, pp, ev); else moveUnit(s, q, kk, pp, ev);
    if (q.y - 9 > s.water) {
      q.m = 'ven'; q.out = 'voda'; q.hp = 0; q.dmg = 0; q.rope = null;
      ev.push({ e: 'voda', u: q.id, x: q.x, y: s.water });
    }
  }
  const boom = [];
  s.shots = s.shots.filter(q => {
    const hop = q.hop, r = flyShot(q, s);
    if (q.hop > hop) ev.push({ e: 'odboj', w: q.w, x: q.x, y: q.y });
    if (!r) return true;
    if (r.k === 'voda') ev.push({ e: 'pljusk', w: q.w, x: r.x, y: r.y });
    else if (r.k !== 'ven') boom.push([r, q]);
    return false;
  });
  for (const [r, q] of boom) explode(s, r.x, r.y, WEAPON[q.w], ev);
  stepTurn(s, ev);
  return ev;
}
