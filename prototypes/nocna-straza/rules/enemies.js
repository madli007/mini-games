/* Nočna straža (prototip) — sovražniki: napovedi (smer, ne junak), izvedba napadov, premiki. Vse je deterministično. */
import { DIRS, W, at, field, foes, heroes, inside, isUnit, reach, unitById } from './board.js';
import { cleanup, emit, explode, hurt, pushAll, react, sink, topple } from './push.js';

export const FOES = {
  vedomec: { name: 'Vedomec', hp: 4, move: 3, attack: 'claw', dmg: 3, text: 'udari na sosednje polje' },
  mora: { name: 'Mora', hp: 3, move: 3, attack: 'shot', dmg: 3, text: 'ustreli v ravni črti do prve ovire' },
  volkodlak: { name: 'Volkodlak', hp: 7, move: 3, attack: 'charge', dmg: 4, push: 2, range: 3, heavy: true, text: 'se zaleti do 3 polja; če zgreši, trči v oviro' },
};

/**
 * Pot napada s polja (x, y) v smer: { cells, hit, end }. Napadalec sam se pri zasedenosti ne šteje.
 * Uporabljajo jo izbira napada, izvedba in prikaz, zato se ne morejo raziti.
 */
export function trace(s, u, dir, x = u.x, y = u.y) {
  const k = FOES[u.kind], [dx, dy] = DIRS[dir], cells = [];
  const max = k.attack === 'claw' ? 1 : k.attack === 'shot' ? 9 : k.range;
  for (let i = 1; i <= max; i++) {
    const cx = x + dx * i, cy = y + dy * i;
    if (!inside(cx, cy)) return { cells, hit: null, end: 'wall' };
    const e = at(s, cx, cy);
    if (!e || e === u || (k.attack === 'shot' && e.type === 'well')) { cells.push([cx, cy]); continue; }
    if (e.type !== 'rock') cells.push([cx, cy]);
    return { cells, hit: e, end: isUnit(e) ? 'unit' : e.type };
  }
  return { cells, hit: null, end: 'free' };
}

/** (a) Izvedi napovedani napad z mesta, kjer sovražnik zdaj stoji. */
function attack(c, u) {
  const s = c.s, k = FOES[u.kind], dir = u.intent.dir, tr = trace(s, u, dir);
  u.intent = null;
  if (k.attack !== 'charge') {
    emit(c, k.attack, { id: u.id, dir, cells: tr.cells, hit: tr.hit?.id ?? null, end: tr.end });
    if (isUnit(tr.hit)) hurt(c, tr.hit, k.dmg, 'napad');
    else if (k.attack === 'shot' && tr.hit?.type === 'barrel') explode(c, tr.hit);
    else if (k.attack === 'shot' && tr.hit?.type === 'logs') topple(c, tr.hit, dir);
    cleanup(c);
    return;
  }
  emit(c, 'charge', { id: u.id, dir });
  const [dx, dy] = DIRS[dir];
  for (let r = k.range; r > 0; r--) {
    const x = u.x + dx, y = u.y + dy, o = inside(x, y) ? at(s, x, y) : null;
    if (inside(x, y) && !o) { u.x = x; u.y = y; emit(c, 'step', { id: u.id, x, y, dir, charge: true }); continue; }
    if (isUnit(o)) {
      emit(c, 'hit', { id: o.id, dmg: k.dmg, by: u.id, dir });
      hurt(c, o, k.dmg, 'napad');
      pushAll(c, o, dir, k.push);
    } else if (o?.type === 'well') sink(c, u, x, y);
    else {
      emit(c, 'bump', { id: u.id, x, y, dir, n: 1 + r, into: o ? o.type : 'wall', other: o?.id ?? null, chain: c.chain++ });
      hurt(c, u, 1 + r, 'trk');
      u.dizzy = true;
      emit(c, 'dizzy', { id: u.id });
      react(c, o, dir);
    }
    break;
  }
  cleanup(c);
}

export function attackAll(c) {
  for (const u of foes(c.s)) u.dizzy = false;
  for (const id of foes(c.s).map(u => u.id)) {
    const u = unitById(c.s, id);
    if (u?.intent) attack(c, u);
  }
}

/** Junaki po prednosti: najbližji po poti, manj zdravja, vrstni red. */
function ranked(s, u) {
  return heroes(s).map((h, i) => { const f = field(s, h); return { h, f, i, d: f[u.y * W + u.x] }; })
    .sort((a, b) => a.d - b.d || a.h.hp - b.h.hp || a.i - b.i);
}

function go(c, u, p) {
  if (!p.d) return;
  emit(c, 'walk', { id: u.id, path: p.path });
  u.x = p.x; u.y = p.y;
}

/** (c) Premik in nova napoved enega sovražnika. `still`: brez premika (pred prvo potezo). Omotičen to potezo počiva. */
export function plan(c, u, still = false) {
  const s = c.s;
  if (u.dizzy) return;
  const order = ranked(s, u);
  if (!order.length) return;
  const cells = reach(s, u, still ? 0 : FOES[u.kind].move);   // že po številu korakov in stalnem vrstnem redu smeri
  for (const { h } of order) for (const p of cells) for (let dir = 0; dir < 4; dir++) {
    if (trace(s, u, dir, p.x, p.y).hit !== h) continue;
    go(c, u, p);
    u.intent = { dir };
    emit(c, 'intent', { id: u.id, dir });
    return;
  }
  const f = order[0].f;
  let best = cells[0];
  for (const p of cells) if (f[p.y * W + p.x] < f[best.y * W + best.x]) best = p;
  go(c, u, best);
}
