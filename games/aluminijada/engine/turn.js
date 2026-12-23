/* ALUMINIJADA — turn.js: potek tekme — stopnje poteze (priprava, poteza, umik, umiritev, obracun, konec), vrstni red, veter in zmagovalec. */
import { B } from '../data/balance.js';
import { WEAPON } from '../data/weapons.js';
import { int } from './rng.js';
import { release } from './rope.js';

export const secs = n => Math.round(n * 60);
export const alive = u => u.m !== 'ven';
export const teamAlive = (s, t) => s.units.some(u => u.team === t && alive(u));
export const activeUnit = s => (s.active < 0 ? null : s.units[s.active]);
/** Ima ekipa orožje in ali je v tem krogu že odprto? */
export const canUse = (s, t, w) => !!w && s.teams[t].ammo[w.id] !== 0 && s.round >= w.od;

function stage(s, name, sec) { s.stage = name; s.clock = secs(sec); }

export function startTurn(s, ev) {
  const n = s.order.length;
  let i = s.cur;
  for (let k = 0; k < n; k++) {
    i++;
    if (i >= n) { i = 0; s.round++; }
    if (teamAlive(s, s.order[i])) break;
  }
  s.cur = i; s.turn++;
  const t = s.teams[s.order[i]], mine = s.units.filter(u => u.team === t.id);
  while (!alive(mine[t.next % mine.length])) t.next++;
  s.active = mine[t.next % mine.length].id;
  t.next = (t.next + 1) % mine.length;
  s.wind = int(s, -10, 10);
  s.salvo = 0;
  if (!canUse(s, t.id, WEAPON[t.w])) t.w = 'kovicnik';
  stage(s, 'priprava', B.tReady);
  ev.push({ e: 'poteza', team: t.id, u: s.active, wind: s.wind });
}

const calm = s => !s.shots.length && s.units.every(u => u.m === 'tla' || u.m === 'ven');

function settle(s, ev) {
  const u = activeUnit(s);
  if (u?.m === 'vrv') release(u, ev);
  s.salvo = 0;
  stage(s, 'umiritev', B.tSettleMax);
}
/** Strel je oddan: ura potez se ustavi, začne se umik. */
export function afterFire(s, w) { s.salvo = 0; stage(s, 'umik', w.umik ?? B.tRetreat); }

function count(s, ev) {
  let any = false;
  for (const u of s.units) {
    if (!u.dmg) continue;
    if (!alive(u)) { u.dmg = 0; continue; }
    any = true;
    const n = Math.min(u.hp, u.dmg);
    u.hp -= n; ev.push({ e: 'skoda', u: u.id, n, x: u.x, y: u.y });
    u.dmg = 0;
    if (u.hp <= 0) { u.m = 'ven'; u.out = 'malica'; u.vx = u.vy = 0; ev.push({ e: 'izlocen', u: u.id, x: u.x, y: u.y }); }
  }
  stage(s, 'obracun', any ? B.tCount : B.tCountNone);
}

/** Konec koraka: ura in prehodi med stopnjami. */
export function stepTurn(s, ev) {
  s.clock--;
  const u = activeUnit(s);
  switch (s.stage) {
    case 'priprava': if (s.clock <= 0) stage(s, 'poteza', s.cfg.tTurn); break;
    case 'poteza': case 'umik':
      if (!alive(u) || u.dmg > 0 || s.clock <= 0) settle(s, ev);
      break;
    case 'umiritev':
      if (s.clock <= 0) s.shots = [];
      if (s.clock <= 0 || (calm(s) && s.clock < secs(B.tSettleMax - B.tSettleMin))) count(s, ev);
      break;
    case 'obracun': {
      if (s.clock > 0) break;
      const left = s.order.filter(t => teamAlive(s, t));
      if (left.length > 1) { startTurn(s, ev); break; }
      s.stage = 'konec'; s.clock = 0; s.active = -1; s.winner = left.length ? left[0] : -1;
      ev.push({ e: 'konec', winner: s.winner });
      break;
    }
    default:
  }
}
/** Igralec sam konča potezo. */
export const endTurn = settle;
