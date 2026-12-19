/* Nočna straža (prototip) — bitka: postavitev, poteza, okrepitve, konec.
   API: createBattle({ seed, layout }), legalActions(s), preview(s, a), applyAction(s, a) → { state, events }.
   Stanje je navaden JSON; isto seme in ista dejanja dajo isto bitko. */
import { rngFrom, rint, shuffle } from '../../../games/arkana/engine/rng.js';
import { H, W, dist, foes, heroes, isFree, reach, unitById } from './board.js';
import { CARDS, HEROES, cardActions, cardBlock, playCard } from './cards.js';
import { FOES, attackAll, plan } from './enemies.js';
import { context, emit } from './push.js';

export const HAND = 5, PLAYS = 3, SWAPS = 2, MOVE = 3;

const MAP = [
  '....#.',
  '.S....',
  '#..O..',
  '..H..S',
  '.S....',
  '.....#',
  '......',
];
const TYPES = { '#': 'rock', S: 'barrel', H: 'logs', O: 'well' };
const START = [['klepec', 1, 5], ['krpan', 3, 5], ['vila', 2, 6]];

/* foes: začetni sovražniki; late: [po kateri potezi, vrsta, x, y] */
export const LAYOUTS = {
  A: {
    foes: [['vedomec', 0, 3], ['vedomec', 2, 1], ['vedomec', 4, 3], ['mora', 3, 0], ['volkodlak', 5, 1]],
    late: [[1, 'vedomec', 0, 0], [1, 'mora', 5, 0], [1, 'vedomec', 1, 0], [2, 'volkodlak', 2, 0], [2, 'mora', 5, 2], [2, 'vedomec', 0, 1]],
  },
  B: {
    foes: [['vedomec', 1, 3], ['vedomec', 3, 4], ['vedomec', 4, 4], ['mora', 5, 2], ['volkodlak', 2, 0]],
    late: [[1, 'vedomec', 5, 0], [1, 'mora', 0, 0], [1, 'vedomec', 1, 0], [2, 'volkodlak', 3, 0], [2, 'mora', 5, 2], [2, 'vedomec', 0, 1]],
  },
  C: {
    foes: [['vedomec', 0, 4], ['vedomec', 3, 4], ['vedomec', 4, 2], ['mora', 1, 2], ['volkodlak', 4, 1]],
    late: [[1, 'vedomec', 2, 0], [1, 'mora', 5, 0], [1, 'vedomec', 1, 0], [2, 'volkodlak', 0, 0], [2, 'mora', 5, 2], [2, 'vedomec', 0, 1]],
  },
};

function makeFoe(s, kind, x, y) {
  const k = FOES[kind];
  return { id: `f${s.next++}`, side: 'foe', kind, x, y, hp: k.hp, max: k.hp, heavy: !!k.heavy, intent: null, dizzy: false };
}

export function createBattle({ seed = 1, layout } = {}) {
  const rng = rngFrom(seed), picked = 'ABC'[rint(rng, 3)], id = LAYOUTS[layout] ? layout : picked, L = LAYOUTS[id];
  const s = {
    seed, layout: id, rng, next: 1, turn: 1, phase: 'player', star: 2, plays: PLAYS, swaps: SWAPS, moves: 1,
    units: START.map(([kind, x, y]) => ({ id: kind, side: 'hero', kind, x, y, hp: HEROES[kind].hp, max: HEROES[kind].hp, down: false })),
    objs: [],
    late: L.late.map(([turn, kind, x, y]) => ({ turn, kind, x, y })),
    deck: shuffle(rng, Object.keys(CARDS)), hand: [], discard: [],
    stats: { env: 0, hit: 0, own: 0, domino: 0, best: 0 },
  };
  MAP.forEach((row, y) => [...row].forEach((ch, x) => { if (TYPES[ch]) s.objs.push({ id: `o${s.next++}`, type: TYPES[ch], x, y }); }));
  for (const [kind, x, y] of L.foes) s.units.push(makeFoe(s, kind, x, y));
  const c = context(s);
  for (const u of foes(s)) plan(c, u, true);
  fill(c);
  return s;
}

/** Povleci eno karto; prazen kup se dopolni s premešanimi odloženimi (razen `except`). */
function draw(c, except = null) {
  const s = c.s;
  if (!s.deck.length) {
    const back = s.discard.filter(k => k !== except);
    if (!back.length) return false;
    s.deck = shuffle(s.rng, back);
    s.discard = s.discard.filter(k => k === except);
    emit(c, 'reshuffle', {});
  }
  const card = s.deck.pop();
  s.hand.push(card);
  emit(c, 'draw', { card });
  return true;
}
function fill(c) { while (c.s.hand.length < HAND && draw(c)); }

/** Okrepitve, ki pridejo ob koncu te poteze (polje je označeno ves čas igralčeve poteze). */
export const arriving = s => s.late.filter(l => l.turn <= s.turn);

export function moveActions(s, u) {
  if (s.phase !== 'player' || s.moves <= 0 || u.down || u.side !== 'hero') return [];
  return reach(s, u, MOVE).slice(1).map(p => ({ t: 'move', id: u.id, x: p.x, y: p.y }));
}
const canSwap = s => s.swaps > 0 && s.deck.length + s.discard.length > 0;

export function legalActions(s) {
  if (s.phase !== 'player') return [];
  const out = [];
  for (const k of s.hand) if (!cardBlock(s, k)) out.push(...cardActions(s, k));
  if (canSwap(s)) for (const k of s.hand) out.push({ t: 'swap', card: k });
  for (const u of heroes(s)) out.push(...moveActions(s, u));
  out.push({ t: 'end' });
  return out;
}

const KEYS = ['t', 'card', 'id', 'x', 'y', 'dir', 'x2', 'y2'];
const same = (a, b) => KEYS.every(k => a[k] === b[k]);
function isLegal(s, a) {
  if (s.phase !== 'player') return false;
  if (a.t === 'end') return true;
  if (a.t === 'move') { const u = unitById(s, a.id); return !!u && moveActions(s, u).some(b => same(a, b)); }
  if (!s.hand.includes(a.card)) return false;
  if (a.t === 'swap') return canSwap(s);
  return a.t === 'card' && !cardBlock(s, a.card) && cardActions(s, a.card).some(b => same(a, b));
}

function over(c) {
  const s = c.s;
  if (s.phase !== 'player') return true;
  if (!heroes(s).length) s.phase = 'lost';
  else if (!foes(s).length && !s.late.length) s.phase = 'won';
  else return false;
  emit(c, 'end', { won: s.phase === 'won' });
  return true;
}

function nearestFree(s, l) {
  let best = null;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isFree(s, x, y) && (!best || dist(l, { x, y }) < dist(l, best))) best = { x, y };
  return best;
}

function arrive(c) {
  const s = c.s;
  for (const l of arriving(s)) {
    let p = l;
    if (!isFree(s, l.x, l.y)) {
      // enkrat počaka, nato pride na najbližje prosto polje (sicer bi junak na tem polju bitko ustavil za vedno)
      if (!l.waited) { l.waited = true; emit(c, 'blocked', { x: l.x, y: l.y }); continue; }
      p = nearestFree(s, l);
    }
    const u = makeFoe(s, l.kind, p.x, p.y);
    s.units.push(u);
    s.late.splice(s.late.indexOf(l), 1);
    emit(c, 'spawn', { id: u.id, kind: u.kind, x: u.x, y: u.y, hp: u.hp });
  }
}

function endTurn(c) {
  const s = c.s;
  emit(c, 'foeTurn', {});
  attackAll(c);
  if (over(c)) return;
  arrive(c);
  for (const u of foes(s)) plan(c, u);
  s.turn++;
  s.plays = PLAYS; s.swaps = SWAPS; s.moves = 1;
  emit(c, 'turn', { turn: s.turn });
  fill(c);
}

const copy = s => JSON.parse(JSON.stringify(s));

/** Izvede dejanje na kopiji stanja; vhodnega stanja ne spremeni. */
export function applyAction(s0, a) {
  if (!isLegal(s0, a)) throw new Error(`Nedovoljeno dejanje: ${JSON.stringify(a)}`);
  const s = copy(s0), c = context(s);
  if (a.t === 'card') { playCard(c, a); over(c); }
  else if (a.t === 'swap') {
    s.hand.splice(s.hand.indexOf(a.card), 1);
    s.discard.push(a.card);
    s.swaps--;
    emit(c, 'discard', { card: a.card });
    draw(c, a.card);
  } else if (a.t === 'move') {
    const u = unitById(s, a.id), p = reach(s, u, MOVE).find(q => q.x === a.x && q.y === a.y);
    emit(c, 'run', { id: u.id, path: p.path });
    u.x = a.x; u.y = a.y;
    s.moves--;
  } else endTurn(c);
  return { state: s, events: c.ev };
}

/** Predogled je ista koda kot izvedba. */
export const preview = (s, a) => applyAction(s, a);

/** Kaj bi naredili napovedani napadi, če bi potezo končal zdaj (za bota in opozorila v prikazu). */
export function forecast(s0) {
  const c = context(copy(s0));
  attackAll(c);
  return { state: c.s, events: c.ev };
}
