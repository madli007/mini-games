/* =====================================================================
   JAMAR — bonus predmeti (sekira, vreča kamenčkov, želvji oklep, srček, peščena ura, zlati zob),
   črke J-A-M-A-R, premične / padajoče / skrite ploščadi in predmeti v svetu (skale, panj, kapniki, kristali, ribe).
   ===================================================================== */
import { SUB, T, overlap, wave } from './engine/physics.js';
import { setTiles } from './engine/tiles.js';
import { ITEMS, LETTERS, LETTERS_PTS, FPS, FALLPLAT, CRUMBLE, SINK, DROP_WARN, BEES, STONE } from './balance.js';
import { stepNature } from './nature.js';
import { addScore, collect, spawnFood } from './food.js';

/** Učinek bonusa. */
export function give(s, k) {
  const p = s.p, it = ITEMS[k];
  addScore(s, it.pts);
  if (k === 'sekira') p.axe = it.frames;
  else if (k === 'vreca') p.stones = Math.min(9, p.stones + it.n);
  else if (k === 'oklep') p.shell = true;
  else if (k === 'srcek') p.hp = Math.min(p.maxHp, p.hp + 1);
  else if (k === 'ura') s.time += it.secs * FPS;
  else if (k === 'zob') s.tooth = true;
  s.events.push({ t: 'item', k, x: p.x, y: p.y, pts: it.pts });
}

export function stepItems(s) {
  const p = s.p, L = s.L;
  while (s.give.length) give(s, s.give.pop());
  for (let i = 0; i < L.items.length; i++) {
    const it = L.items[i];
    if (s.got[i] || Math.abs(it.x - p.x) > 1500 || !overlap(p, it)) continue;
    s.got = s.got.slice(); s.got[i] = 1;
    if (it.letter != null) {
      s.letters |= 1 << it.letter;
      addScore(s, 500);
      s.events.push({ t: 'letter', i: it.letter, x: it.x, y: it.y });
      if (s.letters === (1 << LETTERS.length) - 1) {
        s.events.push({ t: 'letters' });
        if (!s.lettersDone) { s.lettersDone = true; if (!s.inf) { s.lives++; s.events.push({ t: 'life' }); } }
        addScore(s, LETTERS_PTS);
      }
    } else give(s, it.k);
  }
}

/** Ploščadi (pred premikom igralca): nihajoče, v toku, padajoče, skrite. Igralec na njih potuje z njimi. */
export function stepPlats(s) {
  const p = s.p;
  for (let i = 0; i < s.pl.length; i++) {
    const a = s.pl[i], ox = a.x;
    a.py = a.y;
    const ride = p.on === i + 2 && p.st === 'tla';
    if (a.m === 'niha') {
      const u = wave(s.t + a.ph, a.per);
      a.x = a.x0 + ((a.dx * u) >> 10); a.y = a.y0 + ((a.dy * u) >> 10);
    } else if (a.m === 'tok') {
      const c = (((s.t + a.ph) % a.per) + a.per) % a.per;
      a.x = a.x0 + Math.floor((a.dx * c) / a.per);
      a.y = a.y0 + (c < 24 ? (24 - c) * 40 : c > a.per - 40 ? (c - a.per + 40) * 24 : 0);   // izplava na začetku, na koncu potone
      if (Math.abs(a.x - ox) > T) { a.py = a.y; a.vx = 0; continue; }
    } else if (a.m === 'pada') {
      if (a.st === 0 && ride) { a.st = 1; a.c = FALLPLAT.shake; s.events.push({ t: 'shake', x: a.x, y: a.y }); } else if (a.st === 1) { if (--a.c <= 0) { a.st = 2; a.vy = 0; } } else if (a.st === 2) {
        a.vy = Math.min(300, a.vy + 14); a.y += a.vy;
        if (a.y > a.y0 + 14 * T) { a.st = 3; a.c = FALLPLAT.gone; a.on = false; a.y = a.py = a.y0; }
      } else if (a.st === 3 && --a.c <= 0) { a.st = 0; a.on = true; }
    } else if (a.m === 'krhka') {
      if (a.st === 0 && ride) { a.st = 1; a.c = CRUMBLE.shake; s.events.push({ t: 'shake', x: a.x, y: a.y }); } else if (a.st === 1) { if (--a.c <= 0) { a.st = 3; a.c = CRUMBLE.gone; a.on = false; s.events.push({ t: 'crumble', x: a.x + a.w / 2, y: a.y }); } } else if (a.st === 3 && --a.c <= 0) { a.st = 0; a.on = true; }
    } else if (a.m === 'tone') {
      a.c = ride ? Math.min(SINK.max, a.c + SINK.down) : Math.max(0, a.c - SINK.up);
      a.y = a.y0 + a.c;
    } else if (a.m === 'sveca') { if (a.on && --a.c <= 0) a.on = false; } else if (a.m === 'skrita' && !a.seen && ride) { a.seen = true; s.events.push({ t: 'reveal', x: a.x + a.w / 2, y: a.y }); }
    a.vx = a.x - ox;
    if (ride && a.on) { p.y = a.y; p.carry = a.vx; }
  }
}

/** Predmeti: razbijne skale, panj, kapniki, kristali, ribe. club = hitbox kija ali null. */
export function stepObjects(s, club, hurt) {
  const p = s.p;
  let dead = false;
  for (const o of s.ob) {
    if (Math.abs((o.x0 ?? o.x) - p.x) > 260 * SUB) continue;
    if (o.flash) o.flash--;
    const hit = club && o.aid !== p.aid && overlap(club, o);
    if (stepNature(s, o, club, hurt)) continue;
    if (o.k === 'visi') {                              // viseča skala v finalu: kij jo zbije (boss pozeruh)
      if (o.st === 0 && hit) { o.aid = p.aid; o.st = 1; o.vy = 0; if (p.atk === 2) s.pogoNow = true; s.events.push({ t: 'crack', x: o.x, y: o.y }); }
    } else if (o.k === 'skala') {
      if (!hit) continue;
      o.aid = p.aid; o.hp -= p.axe ? 2 : 1; o.flash = 8;
      if (p.atk === 2) s.pogoNow = true;
      if (o.hp <= 0) { s.grid = setTiles(s.grid, o.tx, o.ty, o.tw, o.th, '.'); o.dead = dead = true; addScore(s, 50); s.events.push({ t: 'smash', x: o.x, y: o.y, w: o.tw, h: o.th }); } else s.events.push({ t: 'crack', x: o.x, y: o.y });
    } else if (o.k === 'panj') {
      if (!hit || o.hp <= 0) continue;
      o.hp = 0; o.flash = 10;
      spawnFood(s, 'satovje', o.x, o.y, p.dir * 30, -120, 600);
      s.sh.push({ k: 'cebele', x: o.x, y: o.y - 10 * SUB, vx: 0, vy: 0, hw: 5 * SUB, h: 10 * SUB, t: BEES.frames, w: 40 });
      s.events.push({ t: 'hive', x: o.x, y: o.y });
    } else if (o.k === 'kristal') {
      if (hit && !o.lit) { o.lit = true; addScore(s, 50); s.events.push({ t: 'crystal', x: o.x, y: o.y }); }
    } else if (o.k === 'kapnik') {
      if (o.st === 0) {
        if (Math.abs(p.x - o.x) < 34 * SUB && p.y > o.y && p.y - o.y < 12 * T) { o.st = 1; o.c = DROP_WARN; s.events.push({ t: 'shake', x: o.x, y: o.y }); }
      } else if (--o.c <= 0) { o.dead = dead = true; s.sh.push({ k: 'kapnik', x: o.x, y: o.y, vx: 0, vy: 0, g: 15, hw: 4 * SUB, h: 13 * SUB, t: 400 }); }
    } else if (o.k === 'riba') {
      const c = (s.t + o.ph) % o.per;
      if (c >= 60) { o.y = o.y0 + 2 * T; continue; }
      const d = c - 30;
      o.y = o.y0 - Math.floor((o.top * (900 - d * d)) / 900); o.x = o.x0 + d * o.vx;
      if (c === 1) s.events.push({ t: 'splash', x: o.x, y: o.y0 });
      if (overlap(p, o) || (club && overlap(club, o))) { o.dead = dead = true; collect(s, 'riba', o.x, o.y); }
    }
  }
  if (dead) s.ob = s.ob.filter(o => !o.dead);
}

/** Vrzi kamenček. */
export function throwStone(s) {
  const p = s.p;
  p.stones--;
  s.sh.push({ k: 'moj', x: p.x + p.dir * 8 * SUB, y: p.y - 8 * SUB, vx: p.dir * STONE.v, vy: 0, hw: 3 * SUB, h: 6 * SUB, t: STONE.life });
}
