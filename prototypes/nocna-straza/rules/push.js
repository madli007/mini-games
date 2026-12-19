/* Nočna straža (prototip) — škoda, porivanje in odzivi okolja. Ena sama funkcija porivanja za karte, napade in zalet. */
import { DIRS, at, inside, isUnit, unitAt, objAt } from './board.js';

export const STAR_MAX = 8;
export const BLAST = 3;      // sod
export const LOGS = 3;       // hlodi
export const LOGS_REACH = 2;

/** Kontekst enega dejanja: stanje (že kopija) in dogodki za prikaz. */
export const context = s => ({ s, ev: [], chain: 0, sum: 0 });
export const emit = (c, t, data) => { c.ev.push({ t, ...data }); };

export function addStar(c, n) {
  const was = c.s.star;
  c.s.star = Math.max(0, Math.min(STAR_MAX, was + n));
  if (c.s.star !== was) emit(c, 'star', { n: c.s.star - was, star: c.s.star });
}

/** src: 'udarec' (karta), 'napad' (sovražnik) ali okolje: 'trk', 'sod', 'hlodi', 'vodnjak'. */
export const isEnv = src => src !== 'udarec' && src !== 'napad';

export function hurt(c, u, n, src) {
  if (n <= 0) return;
  const was = u.hp;
  u.hp = Math.max(0, was - n);
  if (u.side === 'foe' && isEnv(src)) c.sum += n;
  if (was > 0 && u.hp === 0) u.by = src;
  emit(c, 'dmg', { id: u.id, n, hp: u.hp, src });
}

function remove(c, u, sunk) {
  const s = c.s;
  emit(c, 'die', { id: u.id, kind: u.kind, side: u.side, by: u.by, sunk });
  if (u.side === 'hero') { u.down = true; return; }
  s.units.splice(s.units.indexOf(u), 1);
  s.stats[isEnv(u.by) ? 'env' : u.by === 'napad' ? 'own' : 'hit']++;
  if (isEnv(u.by)) addStar(c, 1);
}

/** Odstrani premagane. Kliče se šele, ko je porivanje v celoti končano. */
export function cleanup(c) {
  for (const u of [...c.s.units]) if (u.hp <= 0 && !u.down) remove(c, u, false);
}

const dropObj = (s, o) => { const i = s.objs.indexOf(o); if (i >= 0) s.objs.splice(i, 1); return i >= 0; };

export function explode(c, o) {
  const s = c.s;
  if (!dropObj(s, o)) return;      // že eksplodiral v verigi
  emit(c, 'explode', { id: o.id, x: o.x, y: o.y });
  const near = e => Math.abs(e.x - o.x) <= 1 && Math.abs(e.y - o.y) <= 1;
  for (const u of s.units.filter(u => !u.down && near(u))) hurt(c, u, BLAST, 'sod');
  for (const b of s.objs.filter(b => b.type === 'barrel' && near(b))) explode(c, b);
}

export function topple(c, o, dir) {
  const s = c.s, [dx, dy] = DIRS[dir], cells = [];
  if (!dropObj(s, o)) return;
  for (let i = 1; i <= LOGS_REACH; i++) {
    const x = o.x + dx * i, y = o.y + dy * i, t = inside(x, y) ? objAt(s, x, y) : null;
    if (!inside(x, y) || t?.type === 'rock' || t?.type === 'logs') break;
    cells.push([x, y]);
  }
  emit(c, 'logs', { id: o.id, x: o.x, y: o.y, dir, cells });
  for (const [x, y] of cells) {
    const u = unitAt(s, x, y), b = objAt(s, x, y);
    if (u) hurt(c, u, LOGS, 'hlodi');
    if (b?.type === 'barrel') explode(c, b);
  }
}

/** Enota pade v vodnjak: takoj premagana. */
export function sink(c, u, x, y) {
  u.x = x; u.y = y;
  emit(c, 'well', { id: u.id, x, y });
  if (u.hp > 0) { if (u.side === 'foe') c.sum += u.hp; u.by = 'vodnjak'; u.hp = 0; }
  remove(c, u, true);
}

/** Odziv ovire na trk (škodo trka je klicatelj že naredil). */
export function react(c, o, dir) {
  if (o?.type === 'barrel') explode(c, o);
  if (o?.type === 'logs') topple(c, o, dir);
}

/**
 * Porini enoto ali sod. `cap` omeji število korakov (Vabeči klic se ustavi pred Vilo brez trka).
 * Vrstni red pri trku: škoda trka → odziv predmeta → domino naprej.
 */
export function push(c, e, dir, power, { depth = 0, cap = 99 } = {}) {
  const s = c.s, [dx, dy] = DIRS[dir], unit = isUnit(e);
  if (unit && e.heavy) power = Math.max(0, power - 1);
  for (let r = Math.min(power, cap); r > 0; r--) {
    const x = e.x + dx, y = e.y + dy, n = 1 + r;
    const o = inside(x, y) ? at(s, x, y) : null;
    if (inside(x, y) && !o) {
      emit(c, 'step', { id: e.id, x, y, dir });
      e.x = x; e.y = y;
      continue;
    }
    if (o?.type === 'well') {
      if (unit) sink(c, e, x, y);
      else { dropObj(s, e); emit(c, 'well', { id: e.id, x, y, barrel: true }); }
      return;
    }
    const hitUnit = isUnit(o);
    emit(c, 'bump', { id: e.id, x, y, dir, n, into: hitUnit ? 'unit' : o ? o.type : 'wall', other: o?.id ?? null, chain: c.chain++ });
    if (unit) hurt(c, e, n, 'trk');
    if (hitUnit) { hurt(c, o, n, 'trk'); s.stats.domino = Math.max(s.stats.domino, depth + 1); }
    else react(c, o, dir);
    if (!unit) explode(c, e);
    if (hitUnit) push(c, o, dir, r - 1, { depth: depth + 1 });
    return;
  }
}

/** Celotno porivanje z zaključkom: odstrani premagane in zapiše statistiko. */
export function pushAll(c, e, dir, power, opt) {
  c.sum = 0;
  push(c, e, dir, power, opt);
  c.s.stats.best = Math.max(c.s.stats.best, c.sum);
  cleanup(c);
}
