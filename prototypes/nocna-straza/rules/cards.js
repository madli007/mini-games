/* Nočna straža (prototip) — junaki, karte, veljavne tarče in učinki. */
import { DIRS, at, dist, firstInLine, foes, heroes, inside, isUnit, opposite, reach, unitAt } from './board.js';
import { addStar, cleanup, emit, hurt, pushAll } from './push.js';

export const HEROES = {
  klepec: { name: 'Peter Klepec', short: 'Klepec', hp: 8 },
  krpan: { name: 'Martin Krpan', short: 'Krpan', hp: 10 },
  vila: { name: 'Vila', short: 'Vila', hp: 6 },
};

/* star: + dobitek, − cena; kind pove način ciljanja */
export const CARDS = {
  palica: { hero: 'klepec', name: 'Pastirska palica', star: 1, dmg: 1, push: 2, kind: 'melee', run: 2, text: 'Od blizu. Porine stran od Klepca.' },
  zalet: { hero: 'klepec', name: 'Zalet s planine', star: 1, dmg: 1, push: 2, kind: 'rush', range: 4, text: 'V ravni črti do 4 polja. Klepec priteče do tarče.' },
  met: { hero: 'klepec', name: 'Met čez ramo', star: 1, dmg: 1, push: 1, kind: 'throw', run: 2, text: 'Od blizu. Tarčo vrže za Klepca in jo tam porine naprej.' },
  hrast: { hero: 'klepec', name: 'Izruvani hrast', star: -3, dmg: 2, push: 3, kind: 'sweep', run: 2, text: 'Od blizu. Zadene še polji levo in desno od tarče.' },
  sunek: { hero: 'krpan', name: 'Krpanov sunek', star: 1, dmg: 2, push: 1, kind: 'melee', run: 2, text: 'Od blizu. Porine stran od Krpana.' },
  sol: { hero: 'krpan', name: 'Sol v oči', star: 1, dmg: 0, push: 0, kind: 'cancel', range: 3, text: 'Do 3 polj. Prekliče napovedani napad.' },
  tla: { hero: 'krpan', name: 'Udarec ob tla', star: -2, dmg: 1, push: 2, kind: 'slam', text: 'Vse sovražnike in sode tik ob Krpanu porine stran.' },
  cokla: { hero: 'krpan', name: 'Lipova cokla', star: -2, dmg: 4, push: 3, kind: 'melee', run: 2, text: 'Od blizu. Najmočnejši udarec.' },
  veter: { hero: 'vila', name: 'Sunek vetra', star: 1, dmg: 0, push: 2, kind: 'wind', range: 4, text: 'Do 4 polj. Smer izbereš sam.' },
  klic: { hero: 'vila', name: 'Vabeči klic', star: 1, dmg: 0, push: 3, kind: 'pull', range: 5, text: 'Do 5 polj. Potegne proti Vili, vmes trči v vse.' },
  ples: { hero: 'vila', name: 'Vilinji ples', star: -1, dmg: 0, push: 0, kind: 'swap', range: 4, text: 'Zamenja mesti dveh likov do 4 polj od Vile.' },
  rosa: { hero: 'vila', name: 'Zdravilna rosa', star: -1, dmg: 0, push: 0, kind: 'heal', range: 4, heal: 3, text: 'Junaku do 4 polj vrne 3 zdravja.' },
};

const pushable = e => !!e && (e.side === 'foe' || e.type === 'barrel');
const pushTargets = s => [...foes(s), ...s.objs.filter(o => o.type === 'barrel')];
/** Vabeči klic: največ korakov v smeri d proti Vili (v isti črti se ustavi na polju pred njo, sicer v njeni vrstici ali stolpcu). */
const pullCap = (h, e, d) => (h.x - e.x) * DIRS[d][0] + (h.y - e.y) * DIRS[d][1] - (h.x === e.x || h.y === e.y ? 1 : 0);
const atLeft = d => (d + 3) % 4, atRight = d => (d + 1) % 4;

/** Vsa dejanja, ki jih karta omogoča s trenutnega položaja (brez preverjanja ★ in števila kart). */
export function cardActions(s, id) {
  const k = CARDS[id], h = s.units.find(u => u.kind === k.hero && !u.down), out = [];
  if (!h) return out;
  const add = (e, dir, more) => out.push({ t: 'card', card: id, x: e.x, y: e.y, ...(dir == null ? {} : { dir }), ...more });
  const run = k.run ? reach(s, h, k.run) : null;
  const canStand = (x, y) => run.some(c => c.x === x && c.y === y);
  switch (k.kind) {
    case 'melee': case 'sweep':
      for (const e of pushTargets(s)) for (let d = 0; d < 4; d++) if (canStand(e.x - DIRS[d][0], e.y - DIRS[d][1])) add(e, d);
      break;
    case 'throw':   // Klepec stoji na strani, kamor leti tarča; pristane za njim
      for (const e of pushTargets(s)) for (let d = 0; d < 4; d++) {
        const [dx, dy] = DIRS[d], lx = e.x + 2 * dx, ly = e.y + 2 * dy;
        if (!canStand(e.x + dx, e.y + dy) || !inside(lx, ly)) continue;
        const l = at(s, lx, ly);
        if (!l || l.type === 'well' || l === h) add(e, d);   // Klepčevo staro polje se s pritekom sprosti
      }
      break;
    case 'rush':
      for (let d = 0; d < 4; d++) { const f = firstInLine(s, h, d, k.range); if (f && pushable(f.e)) add(f.e, d); }
      break;
    case 'pull':
      for (const e of [...pushTargets(s), ...heroes(s)]) if (e !== h && dist(h, e) <= k.range) for (let d = 0; d < 4; d++) if (pullCap(h, e, d) > 0) add(e, d);
      break;
    case 'wind':
      for (const e of [...pushTargets(s), ...heroes(s)]) if (e !== h && dist(h, e) <= k.range) for (let d = 0; d < 4; d++) add(e, d);
      break;
    case 'cancel': for (const e of foes(s)) if (e.intent && dist(h, e) <= k.range) add(e); break;
    case 'slam': if (DIRS.some(([dx, dy]) => pushable(at(s, h.x + dx, h.y + dy)))) add(h); break;
    case 'heal': for (const e of heroes(s)) if (e.hp < e.max && dist(h, e) <= k.range) add(e); break;
    case 'swap': {
      const us = s.units.filter(u => !u.down && dist(h, u) <= k.range);
      for (let i = 0; i < us.length; i++) for (let j = i + 1; j < us.length; j++) add(us[i], null, { x2: us[j].x, y2: us[j].y });
    }
  }
  return out;
}

const WHY = { cancel: 'ni napada', heal: 'vsi zdravi', slam: 'nihče ob njem', swap: 'ni para', rush: 'ni v črti' };
/** Zakaj karte ni mogoče igrati (kratko besedilo) ali null. */
export function cardBlock(s, id) {
  const k = CARDS[id];
  if (!s.units.some(u => u.kind === k.hero && !u.down)) return 'junak je padel';
  if (s.plays <= 0) return 'ni več kart';
  if (k.star < 0 && s.star < -k.star) return 'premalo ★';
  if (!cardActions(s, id).length) return WHY[k.kind] || 'predaleč';
  return null;
}

function runTo(c, h, x, y) {
  if (h.x === x && h.y === y) return;
  const p = reach(c.s, h, 9).find(q => q.x === x && q.y === y);
  emit(c, 'run', { id: h.id, path: p.path });
  h.x = x; h.y = y;
}

/** Udari in porini eno tarčo (enoto ali sod). */
function strike(c, e, k, dir) {
  emit(c, 'hit', { id: e.id, dmg: k.dmg, dir });
  if (isUnit(e)) hurt(c, e, k.dmg, 'udarec');
  pushAll(c, e, dir, k.push);
}

export function playCard(c, a) {
  const s = c.s, k = CARDS[a.card], h = s.units.find(u => u.kind === k.hero), e = at(s, a.x, a.y), d = a.dir;
  s.hand.splice(s.hand.indexOf(a.card), 1);
  s.discard.push(a.card);
  s.plays--;
  emit(c, 'card', { card: a.card, id: h.id });
  addStar(c, k.star);
  const swing = dir => emit(c, 'swing', { id: h.id, dir, card: a.card });
  switch (k.kind) {
    case 'melee': case 'rush':
      runTo(c, h, e.x - DIRS[d][0], e.y - DIRS[d][1]);
      swing(d);
      strike(c, e, k, d);
      break;
    case 'sweep': {
      runTo(c, h, e.x - DIRS[d][0], e.y - DIRS[d][1]);
      const side = t => at(s, e.x + DIRS[t][0], e.y + DIRS[t][1]);
      const hits = [e, side(atLeft(d)), side(atRight(d))].filter(pushable).map(t => ({ t, x: t.x, y: t.y }));
      swing(d);
      for (const q of hits) if (at(s, q.x, q.y) === q.t) strike(c, q.t, k, d);   // kdor je medtem odletel, ni več v dosegu
      break;
    }
    case 'throw': {
      const [dx, dy] = DIRS[d];
      runTo(c, h, e.x + dx, e.y + dy);
      swing(opposite(d));
      emit(c, 'hit', { id: e.id, dmg: k.dmg, dir: d });
      if (isUnit(e)) hurt(c, e, k.dmg, 'udarec');
      const lx = h.x + dx, ly = h.y + dy, well = at(s, lx, ly);
      emit(c, 'toss', { id: e.id, x: lx, y: ly });
      if (well) {   // pristane v vodnjaku: korak vanj naredi porivanje s polja junaka (težkemu dodamo odbito moč)
        e.x = h.x; e.y = h.y;
        pushAll(c, e, d, e.heavy ? 2 : 1);
      } else { e.x = lx; e.y = ly; pushAll(c, e, d, k.push); }
      break;
    }
    case 'slam': {
      emit(c, 'slam', { id: h.id });
      const hits = DIRS.map(([dx, dy], i) => ({ t: at(s, h.x + dx, h.y + dy), i })).filter(q => pushable(q.t)).map(q => ({ ...q, x: q.t.x, y: q.t.y }));
      for (const q of hits) if (at(s, q.x, q.y) === q.t) strike(c, q.t, k, q.i);
      break;
    }
    case 'wind': emit(c, 'gust', { id: h.id, target: e.id, dir: d }); pushAll(c, e, d, k.push); break;
    case 'pull': emit(c, 'call', { id: h.id, target: e.id, dir: d }); pushAll(c, e, d, k.push, { cap: pullCap(h, e, d) }); break;
    case 'cancel': e.intent = null; emit(c, 'cancel', { id: e.id, from: h.id }); break;
    case 'heal': { const n = Math.min(k.heal, e.max - e.hp); e.hp += n; emit(c, 'heal', { id: e.id, n, hp: e.hp }); break; }
    case 'swap': {
      const b = unitAt(s, a.x2, a.y2);
      [e.x, b.x] = [b.x, e.x]; [e.y, b.y] = [b.y, e.y];
      emit(c, 'swap', { a: e.id, b: b.id, ax: e.x, ay: e.y, bx: b.x, by: b.y });
    }
  }
  cleanup(c);
}
