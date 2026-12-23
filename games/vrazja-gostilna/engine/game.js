/* VRAŽJA GOSTILNA — engine/game.js: potek partije za 2–8 igralcev kot stroj stanj: act(s, akcija) → { state, events }. Brez DOM in brez ure; stanje je čist JSON. */
import { rng } from '../../../shared/util.js';
import { BRIDGES, KEY_NODES, NODES, barrelSpots, dist, exits } from './board.js';
import { LOGIC, minisFor } from './minis.js';
import { BETS, DOUBLE, GUESS, ITEMS, LOAN, MAX_ITEMS, OFFER, PAWN, SELF, SLOW, STEAL, shopOf } from './items.js';
import { SILENT, pick } from './lines.js';
import { payouts, pickSides, soloOf } from './sides.js';

export const ROUNDS = 7, SHORT_GAME = 4, KEY_PRICE = 10, START_COINS = 8, PASS = 3, FIELD = 3;
/** Privzeto število krogov: pri veliki mizi eden manj, da partija ne traja predolgo. */
export const roundsFor = n => (n >= 7 ? ROUNDS - 1 : ROUNDS);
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
export const DUEL = 5, EXTRA = 5, CROWD = 3, TAX = 5, SHORT = 3;

/** Vragova pravila; v 1. krogu ga še ni, potem vsak krog drugo. */
export const RULES = {
  dvojna: { icon: '🎲', name: 'Dvojna kocka', text: 'Vsak vrže dve kocki.' },
  rikverc: { icon: '↩', name: 'Rikverc', text: 'Vsi hodijo v nasprotno smer.' },
  sestica: { icon: '6', name: 'Prekleta šestica', text: `Kdor vrže 6, plača vragu 5 cekinov.` },
  razprodaja: { icon: '🗝', name: 'Razprodaja', text: 'Ključ stane samo 5 cekinov.' },
  zeparji: { icon: '✋', name: 'Žeparji', text: 'Komur greš mimo, mu vzameš 2 cekina.' },
  stoli: { icon: '🪑', name: 'Zamenjava stolov', text: 'Po mini igri prvi in zadnji zamenjata mesti na plošči.' },
  gneca: { icon: '👥', name: 'Gneča', text: `Kdor pristane na zasedenem polju, plača ${CROWD} cekine najrevnejšemu tam.` },
  davek: { icon: '💰', name: 'Davek na bogastvo', text: `Najbogatejši takoj plača ${TAX} cekinov najrevnejšemu.` },
  obrnjena: { icon: '🙃', name: 'Obrnjena gostilna', text: 'Polja +3 vzamejo, polja −3 dajo.' },
  kratke: { icon: '🦵', name: 'Kratke noge', text: `Vse nad ${SHORT} na kocki šteje kot ${SHORT}.` },
  bezi: { icon: '🏃', name: 'Ključ beži', text: 'Ključ zdaj in po vsakem nakupu pobegne najdlje od vseh.' },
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
/** Cekini, ki jih prinese polje te vrste (Obrnjena gostilna zamenja + in −). */
export const fieldCoins = (s, t) => (t === 'plus' ? FIELD : t === 'minus' ? -FIELD : 0) * (s.rule === 'obrnjena' ? -1 : 1);

/** players: [{ name, bot }], bot = null (človek) ali { style, skill } (engine/bots.js). Sedež = indeks. */
export function createGame({ seed = '1', players = [], rounds = roundsFor(players.length), awards = Object.keys(AWARDS) } = {}) {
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
    // items = predmeti, wet = mokra krpa čaka na met, guess = napoved zmagovalca mini igre, lost = zaporedni porazi, no = zavrnjene stave;
    // za nagrade huba (rewards.js): tops = krogi, v katerih je dobil mini igro (−krog: kot množica proti enemu), buys = krogi, v katerih je kupil ključ, loan = je kdaj vzel posojilo
    players: players.map((p, id) => ({ id, name: p.name, bot: p.bot || null, pos: 0, coins: START_COINS, keys: 0, debt: 0, bet: false, boost: 0, wins: 0, walked: 0, items: [], wet: false, guess: null, lost: 0, no: 0, tops: [], buys: [], loan: false })),
    chest: r.pick([5, 6, 7, 12]), bridge: 0, barrel: null, barrelTill: 0,
    rule: null, rules: r.shuffle(Object.keys(RULES)).slice(0, Math.max(1, rounds - 1)), minis: minis.slice(0, rounds), sides: null, steps: 0, power: null, places: null,
    // offers = ponujene stave, used = predmet v tej potezi že uporabljen, fix = nabita kocka, said = števci zbadljivk (lines.js)
    offers: null, used: false, fix: 0, said: SILENT,
  };
}

/** Kaj lahko igralec na začetku poteze naredi s predmeti (največ eden na potezo; česen deluje sam). */
export function uses(s) {
  if (s.phase !== 'roll' || s.used) return [];
  const p = s.players[current(s)], others = s.players.filter(q => q.id !== p.id), on = list => list.map(q => q.id);
  const targets = {
    kocka: () => Array.from({ length: s.rule === 'kratke' ? SHORT : 6 }, (_, i) => i + 1),
    krpa: () => on(others.filter(q => !q.wet)),
    menjava: () => on(others.filter(q => q.pos !== p.pos)),
    sod: () => barrelSpots(board(s)),
    zep: () => on(others.filter(q => q.coins > 0)),
    cesen: () => [],
  };
  return [...new Set(p.items)].flatMap(item => targets[item]().map(target => ({ type: 'item', item, target })));
}
/** Stave, ki jih igralec zdaj lahko sprejme. Napoved potrebuje tretjega za mizo: pri dveh bi se splačalo namenoma izgubiti. */
const canBet = (s, p) => {
  const can = {
    dvojno: p.coins >= DOUBLE, nase: p.coins >= SELF.stake && !p.bet, posojilo: !p.debt,
    napoved: p.coins >= GUESS.stake && p.guess == null && s.players.length > 2, zastava: p.keys > 0, slepi: s.players.some(q => q.pos !== p.pos),
  };
  return Object.keys(BETS).filter(k => can[k]);
};

/** Vse dovoljene akcije. V fazi »mini« akcijo { type:'mini', places } sestavi mini igra. */
export function legal(s) {
  const p = s.players[current(s)];
  switch (s.phase) {
    case 'rule': return [{ type: 'next' }];
    case 'roll': return [{ type: 'roll' }, ...(p.coins >= EXTRA ? [{ type: 'roll', extra: true }] : []), ...uses(s)];
    case 'fork': return pathsFrom(s, p.pos).map(to => ({ type: 'path', to }));
    case 'shop': return [...shopOf(s).filter(k => ITEMS[k].price <= p.coins).map(item => ({ type: 'shop', item })), { type: 'shop', item: 'ne' }];
    case 'bet': return [
      ...s.offers.flatMap(offer => (offer === 'napoved' ? s.players.filter(q => q.id !== p.id).map(q => ({ type: 'bet', offer, target: q.id })) : [{ type: 'bet', offer }])),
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
/** Ob teh plačilih vrag praznega mošnjička ne komentira (igralec je zapravil po svoji volji ali pa je konec). */
const OWN = ['kljuc', 'predmet', 'kocka', 'vlozek', 'dolg'];

export function act(state, a) {
  const s = structuredClone(state), ev = [];
  if ((a.type === 'mini') !== (s.phase === 'mini')) throw new Error(`Akcija ${a.type} ni dovoljena v fazi ${s.phase}`);
  if (a.type !== 'mini' && !legal(s).some(l => JSON.stringify(l) === JSON.stringify(a))) throw new Error('Neveljavna izbira: ' + JSON.stringify(a));
  const p = s.players[current(s)];
  const pay = (q, amount, why) => {            // nihče ne gre pod 0; vrne dejanski znesek
    const d = Math.max(-q.coins, amount);
    q.coins += d;
    ev.push({ type: 'coins', player: q.id, d, why, coins: q.coins });
    if (d < 0 && !q.coins && !OWN.includes(why)) ev.push({ type: 'taunt', player: q.id, l: pick(s, 'prazen') });
    return d;
  };
  /** Česen gosta q odbije dejanje drugega gosta (kraja, krpa, zamenjava); pred vragom ne varuje. */
  const garlic = q => {
    if (!q.items.includes('cesen')) return false;
    q.items.splice(q.items.indexOf('cesen'), 1);
    ev.push({ type: 'block', player: q.id, by: p.id, l: pick(s, 'block') });
    return true;
  };
  const swap = (x, y, why) => { [x.pos, y.pos] = [y.pos, x.pos]; ev.push({ type: 'swap', a: x.id, b: y.id, why }); };
  const barrel = () => { s.barrel = a.target; s.barrelTill = s.round + 1; ev.push({ type: 'barrel', edge: s.barrel, player: p.id, l: pick(s, 'done') }); };
  /** Edini vodilni ali −1. */
  const leader = () => { const pl = standings(s); return pl.filter(v => v === 1).length === 1 ? pl.indexOf(1) : -1; };
  const newChest = (why = 'nov') => {
    // čim dlje od najbližjega igralca: ena od treh najboljših možnosti, ob pravilu »Ključ beži« najboljša (nedosegljiva polja ne štejejo)
    const best = KEY_NODES.filter(n => n !== s.chest)
      .map(n => ({ n, d: Math.min(...s.players.map(q => dist(board(s), q.pos, n, back(s)))) }))
      .filter(o => Number.isFinite(o.d)).sort((x, y) => y.d - x.d || x.n - y.n).slice(0, s.rule === 'bezi' ? 1 : 3);
    s.chest = best[roll(s, best.length)].n;
    ev.push({ type: 'chest', to: s.chest, why });
  };
  const endTurn = () => { s.turn++; s.used = false; s.phase = s.turn < s.order.length ? 'roll' : 'mini'; if (s.phase === 'mini') s.sides = sidesFor(s); };
  const land = () => {
    const t = NODES[p.pos].t, d = fieldCoins(s, t), here = s.players.filter(q => q.id !== p.id && q.pos === p.pos);
    if (s.rule === 'gneca' && here.length && p.coins) pay(poorest(here), -pay(p, -CROWD, 'gneca'), 'gneca');
    ev.push({ type: 'land', player: p.id, t, d, ...(d ? { l: pick(s, d > 0 ? 'plus' : 'minus') } : t === 'stava' ? { l: pick(s, 'bet') } : {}) });
    if (d) pay(p, d, 'polje');
    if (t === 'pivo') { p.boost = 3; ev.push({ type: 'boost', player: p.id, l: pick(s, 'pivo') }); }
    if (t === 'stava') {
      const on = rng(`${s.seed}:${s.n++}`).shuffle(canBet(s, p)).slice(0, OFFER);
      s.offers = Object.keys(BETS).filter(k => on.includes(k));
      s.phase = 'bet';
      return;
    }
    if (t === 'dvoboj') { s.phase = 'duel'; return; }
    endTurn();
  };
  /** En korak; true, če se igralec ustavi pri pultu. */
  const go = to => {
    const from = p.pos;
    p.pos = to; s.steps--; p.walked++;
    ev.push({ type: 'step', player: p.id, from, to, left: s.steps });
    if (to === 0) pay(p, PASS, 'pult');
    if (s.rule === 'zeparji') for (const q of s.players) if (q.id !== p.id && q.pos === to && q.coins > 0 && !garlic(q)) pay(p, -pay(q, -2, 'zepar'), 'zepar');
    if (to === s.chest) {
      if (p.coins >= price(s)) {
        const was = leader();
        pay(p, -price(s), 'kljuc');
        p.keys++; p.buys.push(s.round);
        ev.push({ type: 'key', player: p.id, keys: p.keys, l: pick(s, was >= 0 && was !== p.id && leader() === p.id ? 'vodstvo' : 'key') });
        newChest();
      } else ev.push({ type: 'poor', player: p.id, missing: price(s) - p.coins, l: pick(s, 'poor') });
    }
    if (to !== 0 || p.items.length >= MAX_ITEMS || !shopOf(s).some(k => ITEMS[k].price <= p.coins)) return false;
    s.phase = 'shop';
    ev.push({ type: 'shop', player: p.id, l: pick(s, 'shop') });
    return true;
  };
  const walk = () => {
    while (s.steps > 0) {
      const out = pathsFrom(s, p.pos);
      if (out.length > 1) { s.phase = 'fork'; return; }
      if (go(out[0])) return;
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
        ev.push({ type: 'award', player: w.id, kind, value: top, keys: w.keys, l: pick(s, 'award') });
      }
      s.phase = 'end';
      ev.push({ type: 'end', places: standings(s), l: pick(s, 'end') });
      return;
    }
    s.round++;
    ev.push({ type: 'round', round: s.round, ...(s.round === s.rounds ? { l: pick(s, 'krog') } : {}) });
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
      if (s.rule === 'bezi') newChest('bezi');
      if (s.rule === 'davek') {
        const list = s.players.slice().sort((x, y) => y.coins - x.coins || y.keys - x.keys), rich = list[0], poor = list.at(-1);
        if (rich.coins > poor.coins) pay(poor, -pay(rich, -TAX, 'davek'), 'davek');
      }
      break;
    case 'roll': {
      if (a.extra) pay(p, -EXTRA, 'kocka');
      const dice = Array.from({ length: (s.rule === 'dvojna' ? 2 : 1) + (a.extra ? 1 : 0) }, () => 1 + roll(s, 6));
      if (s.fix) dice[0] = s.fix;               // nabita je samo prva kocka
      s.steps = dice.reduce((x, y) => x + (s.rule === 'kratke' ? Math.min(SHORT, y) : y), 0) + p.boost;
      if (p.wet) s.steps = Math.max(1, s.steps - SLOW);
      ev.push({ type: 'dice', player: p.id, dice, boost: p.boost, wet: p.wet, total: s.steps });
      p.boost = 0; p.wet = false; s.fix = 0;
      if (s.rule === 'sestica' && dice.includes(6)) { ev.push({ type: 'six', player: p.id, l: pick(s, 'six') }); pay(p, -5, 'sestica'); }
      walk();
      break;
    }
    case 'path': s.phase = 'roll'; if (!go(a.to)) walk(); break;
    case 'shop': {
      const buy = a.item !== 'ne';
      s.phase = 'roll';
      if (buy) { pay(p, -ITEMS[a.item].price, 'predmet'); p.items.push(a.item); }
      ev.push({ type: 'buy', player: p.id, item: a.item, ...(buy ? { l: pick(s, 'buy') } : {}) });
      walk();
      break;
    }
    case 'item': {
      const q = ['krpa', 'menjava', 'zep'].includes(a.item) ? s.players[a.target] : null;
      p.items.splice(p.items.indexOf(a.item), 1);
      s.used = true;
      ev.push({ type: 'item', player: p.id, item: a.item, target: a.target, l: pick(s, 'item') });
      if (a.item === 'kocka') s.fix = a.target;
      if (a.item === 'sod') barrel();
      if (!q || garlic(q)) break;
      if (a.item === 'krpa') { q.wet = true; ev.push({ type: 'wet', player: q.id }); }
      if (a.item === 'menjava') swap(p, q, 'predmet');
      if (a.item === 'zep') pay(p, -pay(q, -STEAL, 'zep'), 'zep');
      break;
    }
    case 'bet': {
      const say = (kind, more = {}) => ev.push({ type: 'bet', player: p.id, offer: a.offer, ...more, ...(kind ? { l: pick(s, kind) } : {}) });
      s.offers = null;
      if (a.offer === 'dvojno') { const won = roll(s, 2) === 1; say(won ? 'won' : 'lost', { won }); pay(p, won ? DOUBLE : -DOUBLE, 'stava'); }
      if (a.offer === 'nase') { say(); pay(p, -SELF.stake, 'vlozek'); p.bet = true; }
      if (a.offer === 'posojilo') { say('loan'); pay(p, LOAN.get, 'posojilo'); p.debt = LOAN.pay; p.loan = true; }
      if (a.offer === 'napoved') { say('guess', { target: a.target }); pay(p, -GUESS.stake, 'vlozek'); p.guess = a.target; }
      if (a.offer === 'zastava') { p.keys--; say('pawn', { keys: p.keys }); pay(p, PAWN, 'zastava'); }
      if (a.offer === 'slepi') { const list = s.players.filter(q => q.pos !== p.pos); say('blind'); swap(p, list[roll(s, list.length)], 'slepi'); }
      if (a.offer === 'ne') { p.no++; say(p.no % 3 ? 'no' : 'ne3'); }
      endTurn();
      break;
    }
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
      const prize = payouts(prizes(s), s.places, s.sides), solo = soloOf(s.sides), worst = Math.max(...s.places);
      for (const q of s.players) {
        pay(q, prize[q.id], 'mini');
        const crowd = solo >= 0 && q.id !== solo;              // zmaga množice nad enim ne šteje za Kralja mize
        if (s.places[q.id] === 1) { q.tops.push(crowd ? -s.round : s.round); if (!crowd) q.wins++; }
        q.lost = worst > 1 && s.places[q.id] === worst ? q.lost + 1 : 0;
      }
      for (const q of s.players) {
        if (q.bet) { q.bet = false; const won = s.places[q.id] === 1; ev.push({ type: 'self', player: q.id, won, l: pick(s, won ? 'won' : 'lost') }); if (won) pay(q, SELF.win, 'stava'); }
        if (q.guess != null) { const target = q.guess, won = s.places[target] === 1; q.guess = null; ev.push({ type: 'guess', player: q.id, target, won, l: pick(s, won ? 'won' : 'lost') }); if (won) pay(q, GUESS.win, 'stava'); }
        if (q.lost && q.lost % 3 === 0) ev.push({ type: 'taunt', player: q.id, l: pick(s, 'poraz3') });
      }
      const last = poorest(s.players.filter(q => s.places[q.id] === worst));
      const first = s.players.filter(q => s.places[q.id] === 1).sort((x, y) => wealth(y) - wealth(x)).find(q => q.id !== last.id);
      s.sides = null;
      if (s.rule === 'stoli' && first) swap(first, last, 'stoli');
      if (s.round >= s.rounds) { nextRound(); break; }          // po zadnjem krogu sprememba plošče nima več smisla
      const spots = [];
      while (spots.length < 2) { const n = KEY_NODES[roll(s, KEY_NODES.length)]; if (n !== s.chest && !spots.includes(n)) spots.push(n); }
      s.power = { player: last.id, spots };
      s.phase = 'power';
      break;
    }
    case 'power':
      if (a.kind === 'most') { s.bridge = a.target; if (s.barrel && !barrelSpots({ bridge: s.bridge }).some(e => e[0] === s.barrel[0] && e[1] === s.barrel[1])) { s.barrel = null; ev.push({ type: 'barrel', edge: null }); } ev.push({ type: 'bridge', to: s.bridge, player: p.id, l: pick(s, 'done') }); }
      if (a.kind === 'sod') barrel();
      if (a.kind === 'kljuc') { s.chest = a.target; ev.push({ type: 'chest', to: s.chest, why: 'poraženec', player: p.id, l: pick(s, 'done') }); }
      nextRound();
      break;
  }
  return { state: s, events: ev };
}
