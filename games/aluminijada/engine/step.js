/* ALUMINIJADA — step.js: en korak igre (1/60 s): vnos { m: tipke, c: ukaz } → dogodki. Edina vstopna točka, ki spreminja stanje.
   Ukazi: orozje { id }, cas { n }, meri { a, p }, ogenj { a, p }, tarca { x, y, a: lega }, smer, konec. */
import { WEAPON } from '../data/weapons.js';
import { alive, activeUnit, afterFire, canUse, endTurn, scoreOut, stepTurn } from './turn.js';
import { moveUnit } from './unit.js';
import { attach as attachRope, moveRope } from './rope.js';
import { bodyDist, damageOf, drop, explode, fireMelee, fireRay, flyShot, launch, spawn } from './shots.js';
import { stepItems } from './items.js';
import { useTarget } from './target.js';
import { int } from './rng.js';
import { B } from '../data/balance.js';
import { cos, facesRight, sin } from './trig.js';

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
  if (u.m !== 'tla' || w.kind === 'gradnja' || w.kind === 'tarca') return;      // orožja z mestom sproži ukaz tarca
  if (!s.salvo && t.ammo[w.id] > 0) t.ammo[w.id]--;
  if (w.kind === 'izstrelek') {
    spawn(s, launch(s.T, w, u, u.a, t.p, t.fuse));
    ev.push({ e: 'strel', u: u.id, w: w.id, x: u.x, y: u.y, a: u.a, p: t.p });
  } else if (w.kind === 'odlozeno') { spawn(s, drop(s.T, w, u)); ev.push({ e: 'odlozeno', u: u.id, w: w.id, x: u.x, y: u.y }); } else if (w.kind === 'zarek') fireRay(s, u, w, u.a, ev);
  else if (w.kind === 'blizina') fireMelee(s, u, w, u.a, ev);
  const left = (s.salvo || w.salvo || 1) - 1;
  if (left > 0) s.salvo = left; else afterFire(s, w);
}

function place(s, u, t, c, ev) {
  const w = WEAPON[t.w];
  if ((w.kind !== 'gradnja' && w.kind !== 'tarca') || u.m !== 'tla' || !canUse(s, t.id, w) || !useTarget(s, u, w, c, ev)) return;
  if (t.ammo[w.id] > 0) t.ammo[w.id]--;
  afterFire(s, w);
}

/** Izstrelek se razleti na drobce v pahljači navzgor; naključje je iz stanja tekme. */
function burst(s, r, q, w, ev) {
  const d = w.drobci;
  ev.push({ e: 'razlet', w: w.id, x: r.x, y: r.y });
  for (let i = 0; i < d.n; i++) {
    const a = 256 + Math.round((i - (d.n - 1) / 2) * d.sir) + int(s, -12, 12), v = int(s, d.v[0], d.v[1]);
    spawn(s, { w: d.w, x: r.x, y: r.y, vx: cos(a) * v, vy: -sin(a) * v, t: 0, fuse: -1, own: q.own, out: 1, mir: 0, hop: 0 });
  }
}

function command(s, u, c, ev) {
  const t = s.teams[u.team];
  switch (c.k) {
    case 'orozje': if (!s.salvo && u.m !== 'vrv' && canUse(s, t.id, WEAPON[c.id])) { t.w = c.id; ev.push({ e: 'orozje', id: c.id }); } break;
    case 'cas': if (Number.isInteger(c.n)) t.fuse = Math.max(1, Math.min(5, c.n)); break;
    case 'meri': aim(s, u, t, c); break;
    case 'ogenj': aim(s, u, t, c); fire(s, u, t, ev); break;
    case 'tarca': place(s, u, t, c, ev); break;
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
  else if (input?.c?.k === 'konec' && s.stage === 'umik') endTurn(s, ev);      // umik je mogoče končati prej
  const moves = s.stage === 'poteza' || s.stage === 'umik';
  for (const q of s.units) {
    if (q.m === 'ven') continue;
    const mine = moves && q === u, kk = mine ? k : 0, pp = mine ? press : 0;
    if (q.m === 'vrv') moveRope(s, q, kk, pp, ev); else moveUnit(s, q, kk, pp, ev);
    if (q.y - 9 > s.water) {
      q.m = 'ven'; q.out = 'voda'; q.hp = 0; q.dmg = 0; q.rope = null; scoreOut(s, q);
      ev.push({ e: 'voda', u: q.id, x: q.x, y: s.water });
    }
  }
  const boom = [];
  s.shots = s.shots.filter(q => {
    const hop = q.hop, r = flyShot(q, s);
    if (q.hop > hop) ev.push({ e: 'odboj', w: q.w, x: q.x, y: q.y, n: q.hop });
    if (!r) return true;
    if (r.k === 'voda') ev.push({ e: 'pljusk', w: q.w, x: r.x, y: r.y });
    else if (r.k !== 'ven') boom.push([r, q]);
    return false;
  });
  for (const [r, q] of boom) { const w = WEAPON[q.w]; if (w.drobci) burst(s, r, q, w, ev); else explode(s, r.x, r.y, w, ev, damageOf(w, q)); }
  for (const [x, y, w] of stepItems(s, bodyDist, ev)) explode(s, x, y, w, ev);
  stepTurn(s, ev);
  return ev;
}
