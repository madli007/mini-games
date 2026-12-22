/* VRAŽJA GOSTILNA — engine/game.js: potek partije za 2–8 igralcev kot stroj stanj: act(s, akcija) → { state, events }. Brez DOM in brez ure; stanje je čist JSON. */
import { rng } from '../../../shared/util.js';
import { BRIDGES, KEY_NODES, NODES, barrelSpots, dist, exits } from './board.js';
import { LOGIC, minisFor } from './minis.js';
import { payouts, pickSides, soloOf } from './sides.js';

export const ROUNDS = 7, KEY_PRICE = 10, START_COINS = 8, PASS = 3, FIELD = 3;
export const MIN_PLAYERS = 2, MAX_PLAYERS = 8;
/** Cekini za mesta v mini igri po številu igralcev. Med prvim in zadnjim je vedno vsaj 5 razlike, da se poraz (moč zadnjega) ne splača. */
export const PRIZES = {
  2: [8, 3], 3: [8, 4, 2], 4: [8, 5, 3, 1], 5: [8, 6, 4, 2, 1],
  6: [9, 7, 5, 3, 2, 1], 7: [9, 7, 6, 4, 3, 2, 1], 8: [10, 8, 6, 5, 4, 3, 2, 1],
};
export const prizes = s => PRIZES[s.players.length].map(v => v * (s.rule === 'dvojno' ? 2 : 1));
/** Končni nagradi: vsaka je vredna en ključ; ob izenačenju ga dobi revnejši. */
export const AWARDS = {
  mize: { icon: '🏆', name: 'Kralj mize', text: 'največ dobljenih mini iger', of: p => p.wins },
  pot: { icon: '👣', name: 'Zlati podplat', text: 'najdaljša prehojena pot', of: p => p.walked },
};
export const LOAN = { get: 8, pay: 12 }, SELF = { stake: 3, win: 10 }, DOUBLE = 5, DUEL = 5, EXTRA = 5;

/** Vragova pravila; v 1. krogu ga še ni, potem vsak krog drugo. */
export const RULES = {
  dvojna: { icon: '🎲', name: 'Dvojna kocka', text: 'Vsak vrže dve kocki.' },
  rikverc: { icon: '↩', name: 'Rikverc', text: 'Vsi hodijo v nasprotno smer.' },
  sestica: { icon: '6', name: 'Prekleta šestica', text: `Kdor vrže 6, plača vragu 5 cekinov.` },
  razprodaja: { icon: '🗝', name: 'Razprodaja', text: 'Ključ stane samo 5 cekinov.' },
  zeparji: { icon: '✋', name: 'Žeparji', text: 'Komur greš mimo, mu vzameš 2 cekina.' },
  stoli: { icon: '🪑', name: 'Zamenjava stolov', text: 'Po mini igri prvi in zadnji zamenjata mesti na plošči.' },
  dvojno: { icon: '×2', name: 'Vrag časti', text: 'Mini igra prinese dvakrat toliko cekinov.' },
};

const roll = (s, max) => Math.floor(rng(`${s.seed}:${s.n++}`)() * max);
const board = s => ({ bridge: s.bridge, barrel: s.barrel });
export const back = s => s.rule === 'rikverc';
export const price = s => (s.rule === 'razprodaja' ? 5 : KEY_PRICE);
export const current = s => (s.phase === 'power' ? s.power.player : s.order[s.turn]);
export const toKey = (s, from) => dist(board(s), from, s.chest, back(s));
export const pathsFrom = (s, n) => exits(board(s), n, back(s));
/** Koliko korakov ima do ključa nekdo, ki stoji na polju n (če stoji na samem ključu, mora naokrog). */
export const ahead = (s, n) => (n === s.chest ? 1 + Math.min(...pathsFrom(s, n).map(m => toKey(s, m))) : toKey(s, n));

/** players: [{ name, bot }], bot = null (človek) ali { style, skill } (engine/bots.js). Sedež = indeks. */
export function createGame({ seed = '1', players = [], rounds = ROUNDS, awards = Object.keys(AWARDS) } = {}) {
  if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) throw new Error(`Igralcev mora biti ${MIN_PLAYERS}–${MAX_PLAYERS}`);
  const r = rng(`${seed}:start`);
  const minis = [], can = minisFor(players.length);          // vsaka dovoljena pride na vrsto, preden se katera ponovi
  while (minis.length < rounds) {
    const next = r.shuffle(can);
    if (next[0] === minis.at(-1)) next.push(next.shift());
    minis.push(...next);
  }
  return {
    seed: String(seed), n: 0, rounds, awards, round: 1, phase: 'roll', turn: 0,
    order: r.shuffle(players.map((_, i) => i)),
    players: players.map((p, id) => ({ id, name: p.name, bot: p.bot || null, pos: 0, coins: START_COINS, keys: 0, debt: 0, bet: false, boost: 0, wins: 0, walked: 0 })),
    chest: r.pick([5, 6, 7, 12]), bridge: 0, barrel: null, barrelTill: 0,
    rule: null, rules: r.shuffle(Object.keys(RULES)), minis, sides: null, steps: 0, power: null, places: null,
  };
}

/** Vse dovoljene akcije. V fazi »mini« akcijo { type:'mini', places } sestavi mini igra. */
export function legal(s) {
  const p = s.players[current(s)];
  switch (s.phase) {
    case 'rule': return [{ type: 'next' }];
    case 'roll': return [{ type: 'roll' }, ...(p.coins >= EXTRA ? [{ type: 'roll', extra: true }] : [])];
    case 'fork': return pathsFrom(s, p.pos).map(to => ({ type: 'path', to }));
    case 'bet': return [
      ...(p.coins >= DOUBLE ? [{ type: 'bet', offer: 'dvojno' }] : []),
      ...(p.coins >= SELF.stake && !p.bet ? [{ type: 'bet', offer: 'nase' }] : []),
      ...(p.debt ? [] : [{ type: 'bet', offer: 'posojilo' }]),
      { type: 'bet', offer: 'ne' }];
    case 'duel': return s.players.filter(q => q.id !== p.id).map(q => ({ type: 'duel', target: q.id }));
    case 'power': return [
      ...BRIDGES.map((_, i) => i).filter(i => i !== s.bridge).map(i => ({ type: 'power', kind: 'most', target: i })),
      ...barrelSpots(board(s)).map(e => ({ type: 'power', kind: 'sod', target: e })),
      ...s.power.spots.map(n => ({ type: 'power', kind: 'kljuc', target: n }))];
    default: return [];
  }
}

/** Mesta iz točk (več je bolje), izenačeni si mesto delijo: [30,10,30,0] → [1,3,1,4]. */
export const placesOf = scores => scores.map(a => 1 + scores.filter(b => b > a).length);
/** Končni vrstni red: ključi, nato cekini. */
export const standings = s => placesOf(s.players.map(p => p.keys * 10000 + p.coins));

/** Strani mini igre, ki pride na vrsto: ključ je vreden 10 cekinov, sam proti vsem je trenutno vodilni. */
export function sidesFor(s) {
  const kind = LOGIC[s.minis[s.round - 1]].sides;
  return pickSides(kind, s.players.map(p => p.keys * (kind === 'sam' ? 10000 : KEY_PRICE) + p.coins), rng(`${s.seed}:strani:${s.round}`));
}
const wealth = q => q.keys * 1000 + q.coins;
const poorest = list => list.slice().sort((x, y) => wealth(x) - wealth(y))[0];

export function act(state, a) {
  const s = structuredClone(state), ev = [];
  if (a.type !== s.phase && !(a.type === 'next' && s.phase === 'rule') && !(a.type === 'path' && s.phase === 'fork')) throw new Error(`Akcija ${a.type} ni dovoljena v fazi ${s.phase}`);
  if (a.type !== 'mini' && !legal(s).some(l => JSON.stringify(l) === JSON.stringify(a))) throw new Error('Neveljavna izbira: ' + JSON.stringify(a));
  const p = s.players[current(s)];
  const pay = (q, amount, why) => {            // nihče ne gre pod 0; vrne dejanski znesek
    const d = Math.max(-q.coins, amount);
    q.coins += d;
    ev.push({ type: 'coins', player: q.id, d, why, coins: q.coins });
    return d;
  };
  const newChest = () => {
    // čim dlje od najbližjega igralca: ena od treh najboljših možnosti (nedosegljiva polja ne štejejo)
    const best = KEY_NODES.filter(n => n !== s.chest)
      .map(n => ({ n, d: Math.min(...s.players.map(q => dist(board(s), q.pos, n, back(s)))) }))
      .filter(o => Number.isFinite(o.d)).sort((x, y) => y.d - x.d || x.n - y.n).slice(0, 3);
    s.chest = best[roll(s, best.length)].n;
    ev.push({ type: 'chest', to: s.chest, why: 'nov' });
  };
  const endTurn = () => { s.turn++; s.phase = s.turn < s.order.length ? 'roll' : 'mini'; if (s.phase === 'mini') s.sides = sidesFor(s); };
  const land = () => {
    const t = NODES[p.pos].t;
    ev.push({ type: 'land', player: p.id, t });
    if (t === 'plus') pay(p, FIELD, 'polje');
    if (t === 'minus') pay(p, -FIELD, 'polje');
    if (t === 'pivo') { p.boost = 3; ev.push({ type: 'boost', player: p.id }); }
    if (t === 'stava') { s.phase = 'bet'; return; }
    if (t === 'dvoboj') { s.phase = 'duel'; return; }
    endTurn();
  };
  const go = to => {
    const from = p.pos;
    p.pos = to; s.steps--; p.walked++;
    ev.push({ type: 'step', player: p.id, from, to, left: s.steps });
    if (to === 0) pay(p, PASS, 'pult');
    if (s.rule === 'zeparji') for (const q of s.players) if (q.id !== p.id && q.pos === to && q.coins > 0) pay(p, -pay(q, -2, 'zepar'), 'zepar');
    if (to === s.chest) {
      if (p.coins >= price(s)) {
        pay(p, -price(s), 'kljuc');
        p.keys++;
        ev.push({ type: 'key', player: p.id, keys: p.keys });
        newChest();
      } else ev.push({ type: 'poor', player: p.id, missing: price(s) - p.coins });
    }
  };
  const walk = () => {
    while (s.steps > 0) {
      const out = pathsFrom(s, p.pos);
      if (out.length > 1) { s.phase = 'fork'; return; }
      go(out[0]);
    }
    land();
  };
  const nextRound = () => {
    s.power = null;
    if (s.round >= s.rounds) {
      for (const q of s.players) if (q.debt) {
        const lack = q.debt - q.coins, lost = lack > 0 && q.keys > 0;
        pay(q, -q.debt, 'dolg');
        q.debt = 0;
        if (lost) q.keys--;
        ev.push({ type: 'debt', player: q.id, lost, keys: q.keys });
      }
      for (const kind of s.awards) {            // po obračunu dolgov razglasi vrag še končni nagradi
        const val = AWARDS[kind].of, top = Math.max(...s.players.map(val));
        if (!top) continue;
        const w = poorest(s.players.filter(q => val(q) === top));
        w.keys++;
        ev.push({ type: 'award', player: w.id, kind, value: top, keys: w.keys });
      }
      s.phase = 'end';
      ev.push({ type: 'end', places: standings(s) });
      return;
    }
    s.round++;
    ev.push({ type: 'round', round: s.round });
    if (s.barrel && s.round > s.barrelTill) { s.barrel = null; ev.push({ type: 'barrel', edge: null }); }
    s.order = s.order.slice().sort((x, y) => s.places[x] - s.places[y]);   // boljši v mini igri meče prej
    s.turn = 0;
    s.phase = 'rule';
  };

  switch (a.type) {
    case 'next':
      s.rule = s.rules[(s.round - 2) % s.rules.length];
      s.phase = 'roll';
      ev.push({ type: 'rule', rule: s.rule });
      break;
    case 'roll': {
      if (a.extra) pay(p, -EXTRA, 'kocka');
      const dice = Array.from({ length: (s.rule === 'dvojna' ? 2 : 1) + (a.extra ? 1 : 0) }, () => 1 + roll(s, 6));
      s.steps = dice.reduce((x, y) => x + y, 0) + p.boost;
      ev.push({ type: 'dice', player: p.id, dice, boost: p.boost, total: s.steps });
      p.boost = 0;
      if (s.rule === 'sestica' && dice.includes(6)) pay(p, -5, 'sestica');
      walk();
      break;
    }
    case 'path': s.phase = 'roll'; go(a.to); walk(); break;
    case 'bet':
      if (a.offer === 'dvojno') { const won = roll(s, 2) === 1; ev.push({ type: 'bet', player: p.id, offer: a.offer, won }); pay(p, won ? DOUBLE : -DOUBLE, 'stava'); }
      else {
        ev.push({ type: 'bet', player: p.id, offer: a.offer });
        if (a.offer === 'nase') { pay(p, -SELF.stake, 'stava'); p.bet = true; }
        if (a.offer === 'posojilo') { pay(p, LOAN.get, 'posojilo'); p.debt = LOAN.pay; }
      }
      endTurn();
      break;
    case 'duel': {
      const q = s.players[a.target];
      let x, y;
      do { x = 1 + roll(s, 6); y = 1 + roll(s, 6); } while (x === y);
      const won = x > y, [w, l] = won ? [p, q] : [q, p];
      ev.push({ type: 'duel', player: p.id, target: q.id, dice: [x, y], won });
      pay(w, -pay(l, -DUEL, 'dvoboj'), 'dvoboj');
      endTurn();
      break;
    }
    case 'mini': {
      if (a.places?.length !== s.players.length || a.places.some(v => !Number.isInteger(v) || v < 1 || v > s.players.length)) throw new Error('Neveljavna mesta: ' + JSON.stringify(a.places));
      s.places = a.places.slice();
      ev.push({ type: 'places', places: s.places });
      const prize = payouts(prizes(s), s.places, s.sides), solo = soloOf(s.sides);
      for (const q of s.players) {
        pay(q, prize[q.id], 'mini');
        if (s.places[q.id] === 1 && (solo < 0 || q.id === solo)) q.wins++;       // zmaga množice nad enim ne šteje za Kralja mize
        if (q.bet) { q.bet = false; const won = s.places[q.id] === 1; ev.push({ type: 'self', player: q.id, won }); if (won) pay(q, SELF.win, 'stava'); }
      }
      const worst = Math.max(...s.places);
      const last = poorest(s.players.filter(q => s.places[q.id] === worst));
      const first = s.players.filter(q => s.places[q.id] === 1).sort((x, y) => wealth(y) - wealth(x)).find(q => q.id !== last.id);
      s.sides = null;
      if (s.rule === 'stoli' && first) {
        [first.pos, last.pos] = [last.pos, first.pos];
        ev.push({ type: 'swap', a: first.id, b: last.id });
      }
      if (s.round >= s.rounds) { nextRound(); break; }          // po zadnjem krogu sprememba plošče nima več smisla
      const spots = [];
      while (spots.length < 2) { const n = KEY_NODES[roll(s, KEY_NODES.length)]; if (n !== s.chest && !spots.includes(n)) spots.push(n); }
      s.power = { player: last.id, spots };
      s.phase = 'power';
      break;
    }
    case 'power':
      if (a.kind === 'most') { s.bridge = a.target; if (s.barrel && !barrelSpots({ bridge: s.bridge }).some(e => e[0] === s.barrel[0] && e[1] === s.barrel[1])) { s.barrel = null; ev.push({ type: 'barrel', edge: null }); } ev.push({ type: 'bridge', to: s.bridge, player: p.id }); }
      if (a.kind === 'sod') { s.barrel = a.target; s.barrelTill = s.round + 1; ev.push({ type: 'barrel', edge: s.barrel, player: p.id }); }
      if (a.kind === 'kljuc') { s.chest = a.target; ev.push({ type: 'chest', to: s.chest, why: 'poraženec', player: p.id }); }
      nextRound();
      break;
  }
  return { state: s, events: ev };
}
