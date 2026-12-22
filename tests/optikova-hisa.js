// Testi: Optikova hiša — ključavnice, motor sob, reševalnik čez vse sobe v registru, shranjevanje in združevanje napredka.
import { lockFull, lockMoves, lockOk, lockSet, lockSize, lockStart, lockValues } from '../games/optikova-hisa/engine/locks.js';
import { EXIT, HINTS, LENSES, MAX_FAILS, PAUSE_MS, applyAction, before, canPair, checkRoom, choiceOf, choicesOf, clueAfter, hintsFor, inventory, isRight, makeState, open, restoreState, seesOf, starsFor, toolsOf, visible } from '../games/optikova-hisa/engine/room.js';
import { beforeExit, candidates, solve } from '../games/optikova-hisa/engine/solver.js';
import { rngFrom } from '../games/optikova-hisa/engine/rng.js';
import { CAMPAIGN, ROOMS, nextRoom, unlocked } from '../games/optikova-hisa/rooms/index.js';
import { SEGMENTS } from '../games/optikova-hisa/rooms/temnica.js';
import { BUNCHES, CAPS, RULES, barrelText } from '../games/optikova-hisa/rooms/klet.js';
import { DRAWERS, PINS, THINGS } from '../games/optikova-hisa/rooms/trgovina74.js';
import { MONTHS } from '../games/optikova-hisa/rooms/vrt.js';
import { ENTRY, FLAT, MIRRORS, SIDE, STARS, trace } from '../games/optikova-hisa/rooms/observatorij.js';
import { COLS, PAIRS, halfOf } from '../games/optikova-hisa/rooms/soba12.js';
import { SHARDS, countShards, dataOf, hintsOf, isWhole, nextHint, options, pick, shardOf, startSearch } from '../games/optikova-hisa/rooms/shards.js';
import { gearTurn } from '../games/optikova-hisa/rooms/delavnica.js';
import { EMPTY, checkProgress, checkRun, mergeProgress, mergeRun, withEnd, withMixed, withResult, withShard } from '../games/optikova-hisa/cloud.js';
import { mergeBags } from '../shared/progress.js';
import { SLOTS } from '../games/optikova-hisa/cloud.js';
import { fairSeed, isMixed } from '../games/optikova-hisa/rooms/index.js';
import { DAILY, dayNumber, roomOfDay } from '../games/optikova-hisa/daily/index.js';
import { HINT_MS, KEEP, NONE, attemptOf, checkDaily, finishAttempt, keepAttempt, mergeDaily, resultOf, streakOf } from '../games/optikova-hisa/daily/attempt.js';
import { dailySeed, dayStart } from '../shared/util.js';
import { BIG, XP, createRewards, earned, keyOf, longestStreak, rewardOf } from '../games/optikova-hisa/rewards.js';
import { gameEvents } from '../shared/quests.js';
import { gameAch, def as achDef } from '../shared/achievements.js';
import { GAME_ITEMS, GAME_SLOTS } from '../shared/cosmetics.js';

const SEEDS = Array.from({ length: 200 }, (_, i) => (i % 2 ? i : `s${i}`));
const json = v => JSON.parse(JSON.stringify(v));
const run = (room, s, list) => list.reduce((x, a) => applyAction(room, x, a).state, s);
const types = r => r.events.map(e => e.t);
const freeze = o => { Object.values(o).forEach(v => v && typeof v === 'object' && freeze(v)); return Object.freeze(o); };
const { preizkus: P, vzorec: Z } = ROOMS;
/** Stanje preizkusne sobe tik po prvem dejanju, ki ustreza pogoju. */
const upTo = (room, seed, is) => { const p = solve(room, seed); return run(room, makeState(room, seed), p.slice(0, p.findIndex(is) + 1)); };
const solvedTo = (room, seed, id) => { let s = makeState(room, seed); for (const a of solve(room, seed)) { s = applyAction(room, s, a).state; if (s.solved.includes(id)) return s; } return s; };

export function optikovaHisaTests(test, { eq, ok }) {
  const T = (name, f) => test('optikova-hisa: ' + name, f);

  T('ključavnice — velikost, seznam vrednosti in premiki med njimi', () => {
    const size = { predal: [{ type: 'wheels', n: 4, m: 10 }, 10000], ocala: [{ type: 'wheels', sizes: [3, 6, 6] }, 108], ura: [{ type: 'wheels', n: 1, m: 144 }, 144], omara: [{ type: 'switches', n: 12, pick: 3 }, 220], elektrika: [{ type: 'switches', n: 8 }, 256], sef: [{ type: 'order', n: 9, k: 4 }, 3024], igrace: [{ type: 'place', things: 5, spots: 8 }, 6720], miza: [{ type: 'place', things: 6, spots: 6, free: true }, 13327], sodi: [{ type: 'pour', caps: [12, 8, 5, 3], start: [12, 0, 0, 0] }, 144] };
    for (const [name, [l, n]] of Object.entries(size)) {
      const all = lockValues(l), r = rngFrom(name);
      eq(lockSize(l), n, name); eq(all.length, n, name + ' seznam'); eq(new Set(all.map(v => v.join())).size, n, name + ' ponovitve');
      ok(all.every(v => lockOk(l, v) && lockFull(l, v)), name + ' neveljavna vrednost');
      let v = lockStart(l, r);
      ok(lockOk(l, v), name + ' začetek');
      for (let i = 0; i < 60; i++) {
        const to = all[Math.floor(i * n / 60)];
        for (const m of lockMoves(l, v, to)) { v = lockSet(l, v, m); ok(v && lockOk(l, v), name + ' premik'); }
        eq(v, to, name);
      }
    }
  });
  T('ključavnice — kolesca se zavrtijo naokrog, zasedeni mesti se zamenjata, neveljaven premik nima učinka', () => {
    const w = { type: 'wheels', n: 2, m: 10 }, p = { type: 'place', things: 3, spots: 4 }, o = { type: 'order', n: 5, k: 3 }, s = { type: 'switches', n: 4 };
    eq(lockSet(w, [9, 0], { i: 0, d: 1 }), [0, 0]); eq(lockSet(w, [0, 0], { i: 1, d: -1 }), [0, 9]); eq(lockSet(w, [3, 0], { i: 0, value: 3 }), null);
    eq(lockSet(p, [0, 1, -1], { i: 0, value: 1 }), [1, 0, -1]); eq(lockSet(p, [0, 1, -1], { i: 2, value: 1 }), [0, -1, 1]); eq(lockSet(p, [0, 1, -1], { i: 0, value: null }), [-1, 1, -1]);
    eq(lockSet(o, [1], { i: 1 }), null); eq(lockSet(o, [1, 2], {}), []); eq(lockSet(s, [0, 1, 0, 0], { i: 1 }), [0, 0, 0, 0]);
    for (const [l, v] of [[w, [0, 0]], [p, [0, 1, -1]], [o, []], [s, [0, 0, 0, 0]]]) for (const a of [{ i: 99, value: 0 }, { i: -1, d: 1 }, { i: 'x' }, { i: 0.5, d: 1 }]) eq(lockSet(l, v, a), null);
    eq(lockSet(w, [0, 0], { i: 0, d: NaN }), null); eq(lockSet(p, [0, 1, -1], { i: 0, value: 7 }), null);
  });

  for (const room of Object.values(ROOMS)) {
    T(`${room.id} — 200 semen: ena rešitev, vsaka leča je nujna, pot pelje do izhoda`, () => {
      eq(checkRoom(room), []);
      const min = {};
      for (const seed of SEEDS) {
        let s = makeState(room, seed);
        for (const p of room.puzzles) {
          eq(candidates(room, p.id, s.data).length, 1, `${seed}/${p.id}`);
          for (const l of p.uses) {
            if (seesOf(p).includes(l) && !p.clues.some(c => c.lenses.includes(l))) continue;                 // leča za pogled na ključavnico: glej test »brez rentgena«
            const n = candidates(room, p.id, s.data, room.lenses.filter(x => x !== l)).length;
            ok(n > 1, `${seed}: ${p.id} brez ${l} ima ${n} rešitev`);
            min[`${p.id}−${l}`] = Math.min(min[`${p.id}−${l}`] ?? 1e9, n);
          }
          ok(!isRight(p, s.values[p.id], s.data), `${seed}: ${p.id} je rešena že na začetku`);
        }
        const plan = solve(room, seed);
        ok(plan, `${seed}: ni poti`);
        for (const a of plan) { const r = applyAction(room, s, a); ok(r.events.length && !r.events.some(e => ['wrong', 'locked', 'missing', 'paused', 'incomplete'].includes(e.t)), `${seed}: ${JSON.stringify(a)} → ${types(r)}`); s = r.state; }
        ok(s.done && s.solved.length === room.puzzles.length, `${seed}: ni konca`);
      }
      return 'najmanj možnosti brez leče: ' + Object.entries(min).map(([k, n]) => `${k} ${n}`).join(', ');
    });
    T(`${room.id} — namigi: trije na uganko, brez lukenj v besedilu`, () => {
      for (const seed of SEEDS) {
        const s = makeState(room, seed);
        for (const id of [...room.puzzles.map(p => p.id), EXIT]) eq(hintsFor(room, s, id).filter(t => t && !/undefined|NaN|null/.test(t)).length, HINTS, `${seed}/${id}`);
      }
    });
    T(`${room.id} — namig leče se ne vidi, dokler uganka ni na vrsti`, () => {
      for (const seed of SEEDS.slice(0, 10)) {
        let s = makeState(room, seed);
        for (const a of solve(room, seed)) {
          for (const l of [null, ...room.lenses]) for (const c of visible(room, s, l)) {
            const [pid, cid] = c.split('/'), clue = room.puzzles.find(p => p.id === pid).clues.find(x => x.id === cid);
            ok(clueAfter(clue).every(id => s.solved.includes(id)), `${c} pred časom`);
          }
          s = applyAction(room, s, a).state;
        }
        const all = new Set([null, ...room.lenses, ...(room.pairs || [])].flatMap(l => visible(room, s, l)));
        eq(all.size, room.puzzles.reduce((n, p) => n + p.clues.length, 0), 'na koncu so vidni vsi namigi');
      }
    });
    T(`${room.id} — »narobe« je enak za vse napačne vrednosti`, () => {
      for (const p of room.puzzles) {
        const seen = new Set();
        let base = makeState(room, 7);
        for (const a of solve(room, 7)) { if (open(room, base).includes(p.id) && toolsOf(room, p.id).every(i => base.items[i] === p.id)) break; base = applyAction(room, base, a).state; }
        const all = lockValues(p.lock), step = Math.max(1, Math.floor(all.length / 300));
        for (let i = 0; i < all.length; i += step) {
          if (isRight(p, all[i], base.data)) continue;
          let s = base, ev = [];
          for (const m of [...lockMoves(p.lock, s.values[p.id], all[i]).map(m => ({ t: 'set', id: p.id, ...m, at: 0 })), ...(p.lock.type === 'order' ? [] : [{ t: 'try', id: p.id, at: 0 }])]) { const r = applyAction(room, s, m); s = r.state; ev = r.events.filter(e => e.t !== 'set'); }
          s.values[p.id] = null;
          seen.add(JSON.stringify([ev, s]));
        }
        eq(seen.size, 1, `${p.id}: različni odzivi`);
      }
    });
    T(`${room.id} — stanje preživi JSON in obnovo po vsakem dejanju, vhod se ne spremeni`, () => {
      for (const seed of [1, 'abc', 77]) {
        let a = freeze(makeState(room, seed)), b = json(a);
        for (const x of solve(room, seed)) { a = freeze(applyAction(room, a, x).state); b = restoreState(room, json(applyAction(room, b, x).state)); eq(b, a); }
      }
    });
  }

  T('seme optik-1 — preizkusna soba ima enake rešitve kot prototip', () => {
    const d = makeState(P, 'optik-1').data, one = id => candidates(P, id, d)[0];
    eq([one('predal').map(i => d.chart.wheel[i]).join(''), one('ura')[0], one('sef')], PROTOTIP);
  });
  T('delavnica — zobniki imajo natanko eno rešitev za vse oznake, žice vodijo vsaka k svojemu stroju', () => {
    const D = ROOMS.delavnica, clue = D.puzzles.find(p => p.id === 'zobniki').clues[0], all = lockValues({ type: 'wheels', n: 3, m: 8 });
    for (const notch of all.filter((_, i) => i % 37 === 0)) {
      const hits = new Set();                                                                     // 512 leg da 512 različnih postavitev zarez, zato vsaki oznaki ustreza ena
      for (const v of all) { const mark = gearTurn(v).map((t, i) => (((notch[i] + t) % 8) + 8) % 8); ok(clue.ok(v, { gears: { notch, mark } })); hits.add(mark.join()); }
      eq(hits.size, 512);
    }
    for (const seed of SEEDS) {
      const { power: { wire, lane, hot }, grind } = makeState(D, seed).data;
      eq(new Set(wire).size, 8, seed); eq(new Set(lane).size, 8, seed); ok(hot.length >= 3 && hot.length <= 5, seed); eq(new Set(grind.settings.map(String)).size, 4, seed);
    }
  });
  T('trgovina — štirje recepti se razlikujejo, brez toplote ostanejo 4 možnosti, brez UV 36', () => {
    const R = ROOMS.trgovina;
    for (const seed of SEEDS) {
      const d = makeState(R, seed).data;
      eq(new Set(d.recipes.map(x => JSON.stringify(x))).size, 4, seed); eq(new Set(d.recipes.map(x => x.frame)).size, 3, seed); ok(d.recipes.every(x => x.left !== x.right), seed);
      eq([['uv'], ['toplota']].map(l => candidates(R, 'recept', d, l).length), [4, 36], seed);
    }
    eq(makeState(R, 1).lenses, []);
  });
  T('otroška soba — igrače, višine in postaje so vse različne, uganki sta na začetku odprti hkrati', () => {
    const O = ROOMS.otroska, uniq = (a, n, m) => eq(new Set(a).size, n, m);
    for (const seed of SEEDS) {
      const s = makeState(O, seed), { toys, meter, train } = s.data;
      uniq(toys.boxes, 5, seed); eq([...toys.boxes].sort(), toys.spots.filter(Boolean).sort(), seed); uniq(meter.heights, 3, seed); eq([...meter.kids].sort(), [...meter.wheels].sort(), seed);
      uniq(train.stops, 6, seed); eq([...train.stops].sort(), [...train.table].sort(), seed); uniq(train.hot, 4, seed); eq(open(O, s), ['igrace', 'merilo'], seed);
    }
    eq(toolsOf(O, 'vlakec').sort(), ['kljuc', 'lokomotiva']);
  });
  T('jedilnica — šest gostov na vsakem seznamu, prazni ostaneta natanko stola, ki sta topla', () => {
    const J = ROOMS.jedilnica;
    for (const seed of SEEDS) {
      const { seats, rings, portraits, letters, warm } = makeState(J, seed).data.table, who = [...seats].sort(), v = candidates(J, 'miza', makeState(J, seed).data)[0];
      for (const x of [rings, portraits, Object.keys(letters)]) eq([...x].sort(), who, seed);
      eq(new Set(Object.values(letters)).size, 6, seed); eq([0, 1, 2, 3, 4, 5].filter(k => !v.includes(k)), warm, seed); eq(v.filter(k => k < 0).length, 2, seed);
    }
    eq(open(J, makeState(J, 1)), ['miza', 'ura']); eq(inventory(solvedTo(J, 1, 'ura')).includes('rocica'), false);
  });
  T('pretakanje — vsa stanja so dosegljiva, iz vsakega se da nazaj na začetek, pot je najkrajša in pripelje do cilja', () => {
    const locks = Object.values(ROOMS).flatMap(r => r.puzzles.map(p => p.lock)).filter(l => l.type === 'pour');
    ok(locks.length); eq(lockSize({ type: 'pour', caps: [8, 5, 3], start: [8, 0, 0] }), 16, 'trije sodi imajo premalo stanj');
    for (const l of locks) {
      const all = lockValues(l), sum = v => v.reduce((a, b) => a + b, 0), walk = (v, list) => list.reduce((x, m) => { const n = lockSet(l, x, m); ok(n && lockOk(l, n) && sum(n) === sum(l.start), 'premik'); return n; }, v);
      for (const v of all) { ok(v.every((x, i) => x >= 0 && x <= l.caps[i])); eq(walk(l.start, lockMoves(l, l.start, v)), v); eq(walk(v, lockMoves(l, v, l.start)), l.start, 'nazaj na začetek'); }
      const far = lockMoves(l, l.start, all.at(-1)).length, seen = new Set([l.start.join()]);                 // neodvisno preštete plasti: po n potezah je dosegljivo vse, česar pot je dolga največ n
      let rim = [l.start];
      for (let n = 0; n <= far; n++) {
        ok(rim.every(v => lockMoves(l, l.start, v).length === n), `plast ${n}`);
        rim = rim.flatMap(v => l.caps.flatMap((_, i) => l.caps.flatMap((_, value) => { const x = lockSet(l, v, { i, value }); return x && !seen.has(x.join()) && seen.add(x.join()) ? [x] : []; })));
      }
      eq(seen.size, all.length); eq(lockSet(l, all.at(-1), {}), l.start); eq(lockSet(l, l.start, {}), null); eq(lockStart(l), l.start);
      for (const a of [{ i: 1, value: 0 }, { i: 0, value: 0 }, { i: 0, value: 9 }, { i: -1, value: 1 }, { i: 0 }, { i: 'x', value: 1 }]) eq(lockSet(l, l.start, a), null);
      for (const v of [[9, 1, 1, 1], [12, 0, 0], [6, 6, 0, 0.5], [0, 12, 0, 0], null]) ok(!lockOk(l, v), String(v));
    }
  });
  T('pretakanje — cilj je 6–8 potez daleč, brez praznega soda; shranjeno stanje sredi pretakanja se obnovi, nedosegljivo ne', () => {
    const K = ROOMS.klet, { lock } = K.puzzles.find(p => p.id === 'sodi');
    for (const seed of SEEDS) {
      const s = makeState(K, seed), { goal, uv, past } = s.data.barrels, path = lockMoves(lock, lock.start, goal);
      ok(path.length >= 6 && path.length <= 8 && goal.every(Boolean), seed); eq([...uv, ...past].sort(), [0, 1, 2, 3], seed); eq(s.values.sodi, [12, 0, 0, 0]);
      let x = s;
      for (const m of path) { x = applyAction(K, x, { t: 'set', id: 'sodi', ...m, at: 0 }).state; eq(restoreState(K, json(x)), x); }
      eq(types(applyAction(K, x, { t: 'try', id: 'sodi', at: 0 })), ['solved']);
      eq(applyAction(K, x, { t: 'set', id: 'sodi', at: 0 }).state.values.sodi, lock.start);
    }
    const bad = json(makeState(K, 1)); bad.values.sodi = [8, 2, 1, 1]; eq(restoreState(K, bad), null);
  });
  T('pretakanje brez rentgena — leča je potrebna, količin pa ne pove ne napis ne prvi namig', () => {
    const K = ROOMS.klet, p = K.puzzles.find(x => x.id === 'sodi'), s = makeState(K, 1), rest = K.lenses.filter(l => l !== 'rentgen');
    eq(seesOf(p), ['rentgen']); ok(p.uses.includes('rentgen')); eq(checkRoom({ ...K, puzzles: K.puzzles.map(x => (x.id === 'sodi' ? { ...x, uses: ['uv', 'preteklost'] } : x)) }).length, 1);
    const said = new Set(lockValues(p.lock).map(v => JSON.stringify([CAPS.map((_, i) => [[], ...rest.map(l => [l]), rest].map(l => barrelText(i, v, l))), hintsFor(K, { ...s, values: { ...s.values, sodi: v } }, 'sodi').slice(0, 2)])));
    eq(said.size, 1); ok(barrelText(0, [7, 0, 0, 0], ['rentgen']).includes('7/12'));
    ok(!applyAction(K, s, { t: 'set', id: 'sodi', i: 0, value: 2, at: 0 }).events.some(e => 'value' in e || 'amount' in e), 'dogodek ne nosi količin');
  });
  T('vinska klet — pravila, grozdi in sled so v mejah', () => {
    const K = ROOMS.klet;
    for (const seed of SEEDS) {
      const { glasses: { marks, order, cards }, vine: { counts, warm } } = makeState(K, seed).data, rules = cards.filter(Boolean);
      eq([...marks].sort(), [...order].sort(), seed); eq([marks.length, cards.length, counts.length], [5, 5, BUNCHES], seed); ok(rules.length >= 4 && rules.length <= 5, `${seed}: pravil ${rules.length}`);
      ok(rules.every(q => RULES[q.t].ok(order.indexOf(q.a), order.indexOf(q.b))) && rules.filter(q => q.t === 'levo').length <= 2, seed);
      ok(counts.every(n => n >= 1 && n <= 9) && new Set(warm.map(i => counts[i])).size === 3, seed);
    }
    eq(open(K, makeState(K, 1)), ['kozarci', 'sodi']); eq(toolsOf(K, 'grozd'), ['tolkalo']);
  });
  T('arhiv — kartica, goriščne razdalje in lege risb so v mejah, vsak par stekel se da zložiti', () => {
    const A = ROOMS.arhiv;
    for (const seed of SEEDS) {
      const { files: { drawers, card }, bench: { focus, warm }, slides } = makeState(A, seed).data;
      eq([new Set(drawers).size, new Set(card).size], [12, 3], seed); ok(card.every(k => drawers.includes(k)), seed);
      eq(new Set(focus).size, 5, seed); ok(focus.every(n => n >= 2 && n <= 7) && warm[0] !== warm[1], seed); eq(slides.length, 4); ok(slides.every(x => x >= 0 && x < 6), seed);
    }
    eq(open(A, makeState(A, 1)), ['predali', 'klop']); eq(A.pairs.length, 6); ok(canPair(A, makeState(A, 1)));
    for (const l of A.lenses) eq(visible(A, solvedTo(A, 1, 'klop'), l).filter(c => c.startsWith('projektor/')), solvedTo(A, 1, 'klop').solved.length > 1 ? [`projektor/${l}`] : []);
  });
  T('odprte uganke — v vzorčni sobi dve hkrati, namig za izbrano, izhod šele po obeh', () => {
    let s = makeState(Z, 3);
    eq(open(Z, s), ['stikala', 'skatle']);
    s = run(Z, s, [{ t: 'hint', id: 'skatle' }, { t: 'hint', id: 'skatle' }, { t: 'hint', id: EXIT }, { t: 'hint', id: 'ni' }]);
    eq([s.hints.stikala, s.hints.skatle, s.hints[EXIT]], [0, 2, 0]);
    eq(types(applyAction(Z, s, { t: 'exit' })), ['locked']);
    eq(open(Z, solvedTo(Z, 3, 'skatle')), [EXIT]);
    let p = makeState(P, 1); eq(open(P, p), ['predal']); for (let i = 0; i < 5; i++) p = applyAction(P, p, { t: 'hint', id: 'predal' }).state; eq(p.hints.predal, 3);
  });
  T('leča je predmet — izbirnik jo dobi šele, ko jo vzameš', () => {
    const s = makeState(Z, 1); eq(s.lenses, ['uv', 'rentgen', 'preteklost']);
    const r = applyAction(Z, s, { t: 'take', item: 'steklo' }); eq(r.events, [{ t: 'take', item: 'steklo', lens: 'toplota' }]); eq(r.state.lenses, Z.lenses); eq(inventory(r.state), []);
    eq(applyAction(Z, r.state, { t: 'take', item: 'steklo' }).events, []);
  });
  T('vrstni red — zaklenjeno, manjka predmet, predmet iz zaprtega predala', () => {
    const s = makeState(P, 1);
    eq(applyAction(P, s, { t: 'set', id: 'sef', i: 0, at: 0 }), { state: s, events: [{ t: 'locked', id: 'sef' }] });
    eq(applyAction(P, s, { t: 'take', item: 'rocica' }), { state: s, events: [] });
    eq(types(applyAction(P, s, { t: 'use', item: 'rocica', on: 'ura' })), ['missing']); eq(types(applyAction(P, s, { t: 'use', item: 'rocica', on: 'sef' })), []);
    const d = solvedTo(P, 1, 'predal');
    eq(applyAction(P, d, { t: 'try', id: 'ura', at: 0 }).events, [{ t: 'missing', id: 'ura', item: 'rocica' }]);
    eq(inventory(upTo(P, 1, a => a.t === 'take')), ['rocica']); eq(inventory(upTo(P, 1, a => a.t === 'use')), []);
    eq(types(applyAction(P, solvedTo(P, 1, 'sef'), { t: 'exit' })), ['missing']);
    for (const t of ['toString', 'ni', '__proto__', undefined]) eq(applyAction(P, s, { t }), { state: s, events: [] });
  });
  T('premor — po treh napačnih zapored 5 s, tudi če čas ni veljaven', () => {
    let s = makeState(P, 4), r;
    const go = a => { r = applyAction(P, s, a); s = r.state; };
    for (let i = 0; i < 3; i++) go({ t: 'try', id: 'predal', at: 1000 });
    eq(types(r), ['wrong', 'pause']); eq(s.until.predal, 1000 + PAUSE_MS);
    for (const [i, x] of candidates(P, 'predal', s.data)[0].entries()) go({ t: 'set', id: 'predal', i, value: x });       // nastavljanje med premorom je dovoljeno
    go({ t: 'try', id: 'predal', at: 999 + PAUSE_MS }); eq(types(r), ['paused']);
    for (const at of [undefined, NaN, '9e9']) { go({ t: 'try', id: 'predal', at }); eq(r.events, []); }
    go({ t: 'try', id: 'predal', at: 1000 + PAUSE_MS }); eq(types(r), ['solved']);
    s = solvedTo(P, 4, 'ura'); const bad = [...candidates(P, 'sef', s.data)[0]].reverse();
    for (let n = 0; n < 3; n++) for (const i of bad) go({ t: 'set', id: 'sef', i, at: 0 });
    eq(types(r), ['set', 'wrong', 'pause']); eq(s.values.sef, []); go({ t: 'set', id: 'sef', i: 1, at: 10 }); eq(types(r), ['paused']);
  });
  T('nepopolna vrednost ni napačen poskus', () => {
    const r = applyAction(Z, makeState(Z, 1), { t: 'try', id: 'skatle', at: 0 }); eq(r.events, [{ t: 'incomplete', id: 'skatle' }]); eq(r.state.fails.skatle, 0);
  });
  T('soba s slabimi podatki se ne zažene', () => {
    const tweak = f => { const r = { ...P, puzzles: P.puzzles.map(p => ({ ...p, clues: p.clues.map(c => ({ ...c })) })) }; f(r); return checkRoom(r).join(); };
    ok(/premalo/.test(tweak(r => { r.puzzles[0].lock = { type: 'wheels', n: 1, m: 99 }; }))); ok(/po ključavnici/.test(tweak(r => { r.puzzles[0].clues[0].from = 'sef'; })));
    ok(/uses/.test(tweak(r => { r.puzzles[0].uses = ['toplota']; }))); ok(/samo nase/.test(tweak(r => { r.puzzles[0].needs = ['sef']; }))); ok(/neznan/.test(tweak(r => { r.exit = { needs: ['x'] }; })));
    let e; try { makeState({ ...P, exit: { needs: ['x'] } }, 1); } catch (x) { e = x; } ok(e);
    eq([...before(P, 'sef')].sort(), ['predal', 'ura']);
  });
  T('dve leči — namig para se vidi samo skozi zloženo držalo, brez držala se stekli ne zložita', () => {
    const R = ROOMS.temnica, all = [...R.lenses, null], s = makeState(R, 1), t = applyAction(R, s, { t: 'take', item: 'dvojno' }).state, pair = R.puzzles.flatMap(p => p.clues.filter(c => c.pair).map(c => `${p.id}/${c.id}`));
    eq(pair, ['negativi/zlozeno', 'opeke/oboje']); eq(t.items.dvojno, 'leca'); ok(!inventory(R, t).some(i => (i.id ?? i) === 'dvojno'), 'držalo ni med predmeti');
    const end = solvedTo(R, 1, 'opeke');
    for (const x of [s, t, end]) for (const l of all) ok(!visible(R, x, l).some(c => pair.includes(c)), `skozi ${l}`);
    ok(!canPair(R, s)); eq(visible(R, s, ['uv', 'rentgen']), []); ok(canPair(R, t));
    eq(visible(R, t, ['rentgen', 'uv']).filter(c => pair.includes(c)), ['negativi/zlozeno']); ok(!visible(R, t, ['uv', 'toplota']).includes('negativi/zlozeno'));
    eq(visible(R, end, ['toplota', 'preteklost']).filter(c => pair.includes(c)), ['opeke/oboje']);
    ok(canPair(ROOMS.kurilnica, makeState(ROOMS.kurilnica, 1)), 'v Kurilnico ga igralec prinese s seboj');
    for (const id of ['trgovina', 'delavnica', 'otroska', 'jedilnica']) ok(!canPair(ROOMS[id], makeState(ROOMS[id], 1)), id);
  });
  T('dve leči — soba z napačnim parom se ne zažene', () => {
    const R = ROOMS.temnica, tweak = f => { const r = { ...R, items: R.items.map(i => ({ ...i })), puzzles: R.puzzles.map(p => ({ ...p, clues: p.clues.map(c => ({ ...c })), gives: [...(p.gives || [])] })) }; f(r); return checkRoom(r).join(); };
    eq(tweak(() => {}), ''); ok(/nima para/.test(tweak(r => { r.pairs = [['uv', 'rentgen']]; }))); ok(/nima para/.test(tweak(r => { r.puzzles[0].clues[2].lenses = ['uv']; })));
    for (const p of [['uv'], ['uv', 'uv'], ['uv', 'rentgen', 'toplota'], ['uv', 'daljnogled']]) ok(/par /.test(tweak(r => { r.pairs = [...R.pairs, p]; })), p.join());
    ok(/prepozno/.test(tweak(r => { r.puzzles[2].gives = ['dvojno']; })), 'držalo šele za uganko, ki ga rabi');
  });
  T('temnica in kurilnica — negativi, kadi, opeke, ročaji, razdelilniki in kotel so v mejah', () => {
    const A = ROOMS.temnica, B = ROOMS.kurilnica;
    for (const seed of SEEDS) {
      const { plates, baths, bricks } = makeState(A, seed).data, { handles, pipes, boiler } = makeState(B, seed).data;
      plates.digits.forEach((d, i) => { ok(plates.uv[i] && plates.xray[i], seed); eq([...plates.uv[i], ...plates.xray[i]].sort().join(''), [...SEGMENTS[d]].sort().join(''), seed); });
      ok(baths.lines.every(n => n >= 1 && n <= 6) && baths.rows.every(r => r.length === 6), seed); eq([...baths.order].sort(), [0, 1, 2], seed);
      eq([bricks.fresh.length, bricks.warm.length, bricks.fresh.filter(i => bricks.warm.includes(i)).length], [6, 7, 4], seed);
      eq([handles.heat.filter(Boolean).length, handles.whorl.length, handles.whorl.filter(k => handles.heat[k]).length, new Set(handles.heat.filter(Boolean)).size], [6, 4, 4, 6], seed);
      ok(pipes.tables.length === 3 && pipes.tables.flat().every(x => x >= 0 && x < 4) && pipes.shift.some(Boolean), seed); eq([new Set(boiler.keys).size, new Set(boiler.plate.map(p => p.heat)).size], [9, 4], seed);
    }
  });
  T('pokvarjen ali tuj zapis sobe se zavrne brez napake', () => {
    const good = solvedTo(P, 5, 'ura'), bad = f => { const s = json(good); f(s); return restoreState(P, s); };
    eq(restoreState(P, json(good)), good);
    for (const x of [null, undefined, 5, 'x', {}, []]) eq(restoreState(P, x), null);
    const cases = { v: s => { s.v = 99; }, rv: s => { s.rv = 9; }, soba: s => { s.room = 'vzorec'; }, 'preskočena uganka': s => { s.solved = ['ura']; }, 'dvakrat rešena': s => { s.solved.push('ura'); }, kolesca: s => { s.values.predal = [1, 2, 3, 40]; }, 'rešena z napačno vrednostjo': s => { s.values.predal = s.values.predal.map(x => (x + 1) % 10); }, sef: s => { s.values.sef = [1, 1]; }, 'manjka polje': s => { delete s.fails; }, premor: s => { s.until.sef = 'x'; }, namigi: s => { s.hints.sef = 9; }, 'ključ iz zaprtega sefa': s => { s.items.kljuc = 'inv'; }, 'ročica na sefu': s => { s.items.rocica = 'sef'; }, 'rešena brez ročice': s => { s.items.rocica = 'inv'; } };
    for (const [name, f] of Object.entries(cases)) eq(bad(f), null, name);
    eq(bad(s => { s.data = { zlo: 1 }; s.lenses = []; }), good, 'podatki in leče se izračunajo znova');
  });
  T('napredek z dveh naprav — boljši rezultat po sobah, drobci skupaj, slabši poskus ne pokvari boljšega', () => {
    const a = { ...EMPTY, rooms: { trgovina: { stars: 3, hints: 0, ms: 900 }, x: { stars: 1, hints: 5, ms: 50 } }, shards: ['d1'] }, b = { ...EMPTY, rooms: { trgovina: { stars: 2, hints: 1, ms: 400 }, y: { stars: 2, hints: 2, ms: 70 } }, shards: ['d2'], ends: ['krog'] };
    const m = mergeProgress(a, b);
    eq(m.rooms.trgovina, { stars: 3, hints: 0, ms: 400 }); eq(Object.keys(m.rooms).sort(), ['trgovina', 'x', 'y']); eq(m.shards, ['d1', 'd2']); eq(m.ends, ['krog']);
    eq(json(mergeProgress(b, a).rooms.trgovina), m.rooms.trgovina); eq(checkProgress(json(m)), m);
    eq(withResult(m, 'trgovina', { stars: 1, hints: 6, ms: 999 }), mergeProgress(m, EMPTY));
    eq(checkProgress({ rooms: { ok: { stars: 2, hints: 0, ms: 1 }, 'S L A B O': { stars: 2 }, y: { stars: 9, hints: 0, ms: 1 } }, shards: [1, 'd1'] }), { v: 1, rooms: { ok: { stars: 2, hints: 0, ms: 1 } }, mixed: {}, shards: ['d1'], ends: [] });
    for (const x of [null, 3, {}, { rooms: [] }]) eq(checkProgress(x), undefined);
    eq([0, 1, 2, 3, 9].map(starsFor), [3, 2, 2, 1, 1]);
  });
  T('soba v teku — novejša zmaga, nagrobnik je močnejši od starejše sobe', () => {
    const at = (rev, ms) => ({ rev, room: 'preizkus', state: makeState(P, 1), ms, pins: 0 }), gone = { rev: 6, gone: true };
    eq(checkRun(json(at(5, 10))), at(5, 10)); eq(checkRun(gone), gone);
    eq(mergeRun(at(5, 10), at(4, 99)).rev, 5); eq(mergeRun(at(5, 10), at(5, 99)).ms, 99); eq(mergeRun(at(5, 10), gone), gone); eq(mergeRun(at(7, 1), gone).rev, 7);
    eq(mergeBags(SLOTS.soba, { soba: at(5, 10) }, { soba: gone }).soba, gone);
    for (const x of [null, { rev: 0, gone: true }, { rev: 2, room: 'preizkus' }, { ...at(1, 1), ms: -1 }, { ...at(1, 1), state: 'x' }, { ...at(1, 1), state: { a: 'x'.repeat(30000) } }]) eq(checkRun(x), undefined);
    ok(JSON.stringify(at(1, 1)).length < 4000, 'soba v teku je prevelika');
  });
  T('trgovina 1974 — isti podatki, ista šifra in ista postavitev kot 1. soba', () => {
    const A = ROOMS.trgovina, B = ROOMS.trgovina74; eq([B.era, A.era, B.seed], [1974, undefined, A.seed]); ok(B.layout === A.layout);
    const code = (r, id, s) => { const l = r.puzzles.find(p => p.id === id), d = r.vary(s); return lockValues(l.lock).filter(v => l.clues.every(c => c.ok(v, d))).map(v => v.join()); };
    const wheels = A.puzzles.find(p => p.lock.type === 'wheels' && p.lock.n === 4 && p.lock.m === 10).id;
    for (const s of [A.seed, ...SEEDS]) {
      const a = json(A.vary(s)), b = json(B.vary(s)); for (const k of Object.keys(a)) eq(b[k], a[k], `${s} ${k}`);
      eq([...b.pins].sort((x, y) => x - y), Array.from({ length: 12 }, (_, i) => i), 'vsak zatič svoj predalček'); eq(new Set(b.trail).size, 4); eq(b.trail[3], 0, 'zadnje je steklo');
    }
    for (const s of [A.seed, ...SEEDS.slice(0, 8)]) { const c = code(A, wheels, s); eq(c.length, 1); eq(code(B, 'geslo', s), c); }
    eq([PINS.length, DRAWERS.length, Object.keys(THINGS).length], [12, 12, 9]);
  });
  T('vrt — podatki, dvoumnost z enim steklom in izhod samo skozi prihodnost', () => {
    const R = ROOMS.vrt, G = R.puzzles.find(p => p.id === 'grede'), all = lockValues(G.lock); eq([R.era, R.exit.through, MONTHS.length], [1974, 'preteklost', 12]);
    for (const s of SEEDS) {
      const d = R.vary(s); eq(new Set(d.sun.signs).size, 12); eq([...d.flowers.rings].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8]); eq(d.flowers.warm.length, 4); eq(d.garden.beds.length, 7);
      const n = G.clues.map(c => all.filter(v => c.ok(v, d)).length); ok(n[0] > 1 && n[1] > 1, `${s}: eno steklo zadošča`); eq(all.filter(v => G.clues.every(c => c.ok(v, d))).length, 1);
    }
  });
  T('leto 1974 — par se vidi samo skozi obe stekli, soba z napačnim izhodom pade', () => {
    const B = ROOMS.trgovina74, c = B.puzzles.find(p => p.id === 'sledi').clues[0]; ok(c.pair); eq(c.lenses, ['toplota', 'preteklost']); eq(B.pairs, [c.lenses]);
    ok(checkRoom(ROOMS.vrt).length === 0 && checkRoom({ ...ROOMS.vrt, exit: { ...ROOMS.vrt.exit, through: 'ni' } }).length > 0);
    ok(Object.values(ROOMS).filter(r => r.era).every(r => ['trgovina74', 'vrt', 'observatorij'].includes(r.id)));
  });
  T('kampanja — soba je odprta, ko je rešena prejšnja', () => {
    eq(CAMPAIGN.length, 12); ok(!unlocked('ni')); ok(unlocked('preizkus')); eq(nextRoom('preizkus'), null);
    ok(unlocked('trgovina') && !unlocked('delavnica') && unlocked('delavnica', { trgovina: {} }) && unlocked('delavnica', { delavnica: {} })); ok(unlocked('otroska', { delavnica: {} }) && !unlocked('jedilnica', { delavnica: {} }));
    eq(['trgovina', 'delavnica', 'otroska', 'jedilnica', 'temnica', 'kurilnica', 'klet', 'arhiv'].map(nextRoom), ['delavnica', 'otroska', 'jedilnica', 'temnica', 'kurilnica', 'klet', 'arhiv', 'trgovina74']);
    eq(['trgovina74', 'vrt', 'observatorij', 'soba12'].map(nextRoom), ['vrt', 'observatorij', 'soba12', null]); ok(!unlocked('trgovina74', { klet: {} }) && unlocked('trgovina74', { arhiv: {} }) && unlocked('vrt', { trgovina74: {} })); ok(unlocked('observatorij', { vrt: {} }) && !unlocked('soba12', { vrt: {} }) && unlocked('soba12', { observatorij: {} })); ok(unlocked('klet', { kurilnica: {} }) && !unlocked('arhiv', { kurilnica: {} }));
    eq(Object.values(ROOMS).filter(x => x.chapter).map(x => x.id), ['jedilnica', 'arhiv']); ok(['jedilnica', 'arhiv'].every(id => ROOMS[id].chapter.title && ROOMS[id].chapter.text));
  });
  T('žarek — sled, zloženo zrcalo, plošča in pravilo o zrcalih zunaj poti', () => {
    const flat = Array(MIRRORS).fill(FLAT), b = { row: 2, mirrors: [15, 3, 33, 5, 6, 7, 8], plates: [] };      // zrcala: (3,2), (3,0), (3,5) in štiri drugod
    eq(trace(b, flat), { path: [0, 1, 2, 3, 4, 5].map(x => [x, 2]), hit: [0], exit: SIDE + 2, plate: false }); eq(ENTRY(2), 3 * SIDE + 2);
    const up = trace(b, [0, FLAT, FLAT, FLAT, FLAT, FLAT, FLAT]); eq([up.path.at(-1), up.exit, up.hit], [[3, 0], 3, [0, 1]]);
    const down = trace(b, [1, FLAT, FLAT, FLAT, FLAT, FLAT, FLAT]); eq([down.path.at(-1), down.exit, down.hit], [[3, 5], 2 * SIDE + 3, [0, 2]]);
    eq(trace(b, [0, 0, FLAT, FLAT, FLAT, FLAT, FLAT]).hit.slice(0, 3), [0, 1, 3], '/ obrne žarek navzgor v desno');
    const wall = trace({ ...b, plates: [14] }, flat); eq([wall.plate, wall.exit, wall.path.at(-1)], [true, null, [2, 2]]); eq(trace({ ...b, plates: [14] }, flat, false).exit, SIDE + 2);
  });
  T('žarek — natanko ena rešitev; odveč zrcalo brez pravila ali plošča brez rentgena jo pokvari', () => {
    const R = ROOMS.observatorij, p = R.puzzles.find(x => x.id === 'zarek'), all = lockValues(p.lock); let more = 0;
    for (const s of SEEDS.slice(0, 40)) {
      const d = R.vary(s), B = d.bench, good = all.filter(v => p.clues.every(c => c.ok(v, d))); eq(good.length, 1, `${s}`);
      const t = trace(B, good[0]); eq([t.exit, t.plate], [B.goal, false], s); ok(good[0].every((x, i) => x === FLAT || t.hit.includes(i)), s); ok(good[0].some((x, i) => x === FLAT && !t.hit.includes(i)), `${s}: nobeno zrcalo ni odveč`);
      ok(!B.mirrors.some(c => B.plates.includes(c)) && new Set(B.mirrors).size === MIRRORS, s); if (all.filter(v => trace(B, v).exit === B.goal).length > 1) more++;
    }
    ok(more === 40, 'brez pravila o zloženih zrcalih je možnosti več');
  });
  T('observatorij in soba12 — ozvezdje, maketa, dlan in okvir so v mejah', () => {
    for (const s of SEEDS) {
      const { map, scope } = ROOMS.observatorij.vary(s), { model, palm, frame } = ROOMS.soba12.vary(s);
      eq([new Set(map.order).size, map.warm.length, scope.stars.length, new Set(scope.house).size, new Set(scope.house.map(i => scope.heat[i])).size], [12, 4, STARS, 5, 5], s); ok(map.warm.every((h, i) => h >= 0 && h < 24 && (!i || h === map.warm[i - 1] + 1)), s);
      ok(scope.stars.every((a, i) => Math.hypot(...a) < 0.81 && scope.stars.every((b, k) => k <= i || Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.3)), `${s}: zvezdi sta preblizu`);
      eq(new Set(model.rooms).size, 6, s); ok(model.pipes.every(t => t.some(Boolean)) && model.doors.every(t => t.some(Boolean)), s);
      for (const h of palm.heat) eq([...h].sort(), [1, 2, 3, 4, 5], s); ok(palm.heat[0].join() !== palm.heat[1].join(), s); eq(new Set(frame.signs).size, 4, s);
      PAIRS.forEach((p, i) => eq(p.map(l => halfOf({ frame }, i, l)).sort(), ['low', 'top'], s));
    }
    eq(COLS, 3);
  });
  T('izbira konca — brez veljavne izbire se soba ne konča, oba konca jo rešita in ostaneta v shrambi', () => {
    const R = ROOMS.soba12, s = beforeExit(R, 3), ids = choicesOf(R, s).map(c => c.id); eq([...ids].sort(), ['nadaljuj', 'prekini']); eq([s.done, s.end, s.solved.length], [false, null, 3]);
    eq(restoreState(R, json(s)), s, 'soba tik pred izbiro'); eq(starsFor(Object.values(s.hints).reduce((a, b) => a + b, 0)), 3);
    for (const choice of [undefined, null, 'ni', 5, 'odpri']) { const r = applyAction(R, s, { t: 'exit', choice }); eq(types(r), ['choose']); ok(!r.state.done && r.state.end === null); }
    for (const id of ids) {
      const r = applyAction(R, s, { t: 'exit', choice: id }), t = r.state; ok(t.done); eq([t.end, choiceOf(R, t.end, t).id], [id, id]); eq(restoreState(R, json(t)), t); { const c = choiceOf(R, id, t); ok(c.name && c.text && c.icon); }
      eq(restoreState(R, { ...json(t), end: 'ni' }), null); eq(restoreState(R, { ...json(t), end: null }), null); eq(restoreState(R, { ...json(s), end: id }), null);
    }
    const early = applyAction(R, makeState(R, 3), { t: 'exit', choice: ids[0] }); ok(!early.state.done && !early.state.end); ok(!('end' in makeState(ROOMS.trgovina, 1)));
    ok(checkRoom({ ...R, exit: { ...R.exit, choice: [R.exit.choice[0]] } }).length > 0 && checkRoom({ ...R, exit: { ...R.exit, choice: [R.exit.choice[0], R.exit.choice[0]] } }).length > 0);
    const p = withResult({ ...EMPTY, rooms: {} }, 'soba12', { stars: 2, hints: 1, ms: 5000 }), q = withEnd(withEnd(withEnd(p, ids[0]), ids[1]), ids[0]); eq([...q.ends].sort(), [...ids].sort()); eq(q.rooms, p.rooms); eq(checkProgress(json(q)), q);
  });
  T('drobci — v 200 semenih natanko ena prava stvar, brez katere od stekel jih ostane vsaj toliko, kot pravi tabela', () => {
    const least = { trgovina: [9, 9], delavnica: [3, 3], otroska: [20, 4], jedilnica: [3, 7], temnica: [6, 6], kurilnica: [5, 5], klet: [6, 12], arhiv: [4, 4, 4, 4] };
    eq(SHARDS.map(s => s.id), Object.keys(least)); eq(SHARDS.map(s => ROOMS[s.id].chapter ?? null).length, 8);
    for (const sh of SHARDS) {
      const min = sh.uses.map(() => 99);
      for (const seed of [...SEEDS, sh.seed]) {
        const d = dataOf(sh, seed), all = options(sh, d); eq(all.length, 1, `${sh.id}/${seed}`); eq(dataOf(sh, seed), d);
        sh.uses.forEach((l, k) => { const n = options(sh, d, LENSES.filter(x => x !== l)); ok(n.includes(all[0])); min[k] = Math.min(min[k], n.length); });
        const h = hintsOf(sh, d); ok(h.length === HINTS && h.every(t => typeof t === 'string' && t.length > 9 && !/undefined|NaN/.test(t)), `${sh.id}/${seed} namigi`);
      }
      min.forEach((n, k) => ok(n >= least[sh.id][k], `${sh.id} brez ${sh.uses[k]}: ${n}`));
      ok(options(sh, dataOf(sh))[0] > 0 && shardOf(sh.id) === sh && sh.line, sh.id + ' stalno seme');
    }
  });
  T('drobci — obisk: napačna, premor po treh, najdba enkrat; stanje sobe z vsemi stekli je veljavno', () => {
    for (const sh of SHARDS) {
      const d = dataOf(sh), i = options(sh, d)[0], bad = (i + 1) % sh.n; let s = startSearch(false), r;
      for (const x of [-1, sh.n, 1.5, null, undefined]) eq(pick(sh, d, s, x, 0), { s, event: null });
      for (let k = 1; k < MAX_FAILS; k++) { r = pick(sh, d, s, bad, 100); eq(r.event, 'empty'); s = r.s; }
      r = pick(sh, d, s, bad, 100); eq([r.event, r.s.until], ['pause', 100 + PAUSE_MS]); s = r.s; eq(pick(sh, d, s, i, 99 + PAUSE_MS), { s, event: 'paused' });
      for (let k = 0; k < 5; k++) s = nextHint(s); eq(s.hints, HINTS);
      r = pick(sh, d, s, i, 100 + PAUSE_MS); eq([r.event, r.s.found], ['found', true]); eq(pick(sh, d, r.s, i, 1e6).event, null); eq(pick(sh, d, startSearch(true), i, 0).event, null);
      const base = ROOMS[sh.id], tour = { ...base, lenses: [...LENSES], pairs: LENSES.flatMap((a, k) => LENSES.slice(k + 1).map(b => [a, b])) }, v = beforeExit(tour, tour.seed), plain = beforeExit(base, base.seed);
      eq([v.data, v.solved, v.values, v.done], [plain.data, plain.solved, plain.values, false], sh.id); eq([...v.lenses].sort(), [...LENSES].sort()); for (const [a, b] of tour.pairs) ok(canPair(tour, v, a, b), `${sh.id} ${a}+${b}`);
    }
    let p = { ...EMPTY }; for (const [k, sh] of SHARDS.entries()) { ok(!isWhole(p.shards)); p = withShard(withShard(p, sh.id), sh.id); eq(countShards(p.shards), k + 1); } ok(isWhole(p.shards)); eq(checkProgress(json(p)), p); eq(countShards(['ni', 'soba12']), 0);
    const half = SHARDS.map((s, k) => [s.id, k % 2]); eq(isWhole(mergeProgress({ ...EMPTY, shards: half.filter(x => x[1]).map(x => x[0]) }, { ...EMPTY, shards: half.filter(x => !x[1]).map(x => x[0]) }).shards), true, 'dve napravi');
  });
  T('peta leča — samo v odprt okvir, samo enkrat, samo v zadnji sobi; brez nje tretje izbire ni; star zapis se obnovi', () => {
    const R = ROOMS.soba12, s = beforeExit(R, 3), put = x => applyAction(R, x, { t: 'glass' }); eq(s.glass, false);
    let early = makeState(R, 3); for (const a of solve(R, 3)) { if (early.solved.length === R.puzzles.length) break; const r = put(early); eq([r.state.glass, types(r)], [false, []]); early = applyAction(R, early, a).state; }
    const r = put(s), t = r.state; eq([t.glass, types(r)], [true, ['glass']]); eq(types(put(t)), []); eq(choicesOf(R, s).length, 2); eq(choicesOf(R, t).map(c => c.id), [...choicesOf(R, s).map(c => c.id), 'odpri']);
    eq(choiceOf(R, 'odpri', s) ?? null, null); eq(restoreState(R, json(t)), t); const { glass, ...old } = json(s); eq(restoreState(R, old), s, 'zapis izpred pete leče');
    eq(restoreState(R, { ...json(makeState(R, 3)), glass: true }), null); const end = applyAction(R, t, { t: 'exit', choice: 'odpri' }).state; eq([end.done, end.end], [true, 'odpri']); eq(restoreState(R, json(end)), end); eq(restoreState(R, { ...json(end), glass: false }), null);
    for (const id of ['nadaljuj', 'prekini']) eq(applyAction(R, t, { t: 'exit', choice: id }).state.end, id);
    eq(hintsFor(R, s, EXIT).length, HINTS); ok(!/lečo|peta/i.test(hintsFor(R, s, EXIT).join(' ')), 'brez leče namig ne omeni pete'); 
    for (const x of Object.values(ROOMS)) if (x !== R) { const q = makeState(x, 1); ok(!('glass' in q)); eq(types(applyAction(x, q, { t: 'glass' })), []); }
  });
  T('premešana soba — ima svoj zapis, stalne sobe, drobcev in koncev ne spremeni', () => {
    const p = { ...EMPTY, rooms: { trgovina: { stars: 1, hints: 5, ms: 900 } }, shards: ['d1'], ends: ['prekini'] }, a = withMixed(p, 'trgovina', { ms: 500, stars: 3 }), b = withMixed(withMixed(a, 'trgovina', { ms: 700, stars: 1 }), 'klet', { ms: 90, stars: 2 });
    eq(a.mixed, { trgovina: { n: 1, ms: 500, stars: 3 } }); eq(b.mixed, { trgovina: { n: 2, ms: 500, stars: 3 }, klet: { n: 1, ms: 90, stars: 2 } });
    for (const x of [a, b]) eq([x.rooms, x.shards, x.ends], [p.rooms, p.shards, p.ends]);
    eq(checkProgress(json(b)), b); eq(mergeProgress(a, b).mixed.trgovina, { n: 2, ms: 500, stars: 3 }); eq(withResult(b, 'trgovina', { stars: 3, hints: 0, ms: 1000 }).mixed, b.mixed);
    eq(checkProgress({ rooms: {} }).mixed, {}, 'star zapis brez mixed'); eq(checkProgress({ rooms: {}, mixed: { a: { n: 0, ms: 1, stars: 1 }, b: 3, 'S L': { n: 1, ms: 1, stars: 1 }, c: { n: 2, ms: 5, stars: 2 } } }).mixed, { c: { n: 2, ms: 5, stars: 2 } });
    for (const { id } of CAMPAIGN) { const R = ROOMS[id]; eq([isMixed(makeState(R, R.seed)), isMixed(makeState(R, 'm77'))], [false, true], id); }
  });
  T('izbira semena — room.fair preskoči slaba semena, brez njega ostane prvo', () => {
    eq(fairSeed(ROOMS.trgovina, 'm5'), 'm5'); const R = { vary: s => s, fair: s => s === 'm5-3' }; eq(fairSeed(R, 'm5'), 'm5-3'); eq(fairSeed({ ...R, fair: () => false }, 'm5'), 'm5'); eq(fairSeed({ ...R, fair: () => true }, 'm5'), 'm5');
    for (const r of Object.values(ROOMS)) if (r.fair) { ok(r.fair(r.vary(r.seed)), `${r.id}: stalno seme ni pošteno`); let bad = 0; for (const s of SEEDS) { if (!r.fair(r.vary(s))) bad++; ok(r.fair(r.vary(fairSeed(r, s)))); } ok(bad < SEEDS.length * 0.6, `${r.id}: zavrnjenih ${bad}`); }
  });
  T('dnevna soba — 400 dni: cele šesterice, nikoli ista dva dni zapored, tudi čez premik ure in letnico', () => {
    const names = [], t0 = Date.UTC(2026, 11, 20, 11); let day0 = null;
    for (let i = 0; i < 400; i++) { const day = dailySeed(new Date(t0 + i * 864e5)), n = dayNumber(day); if (day0 !== null) eq(n, day0 + 1, day); day0 = n; names.push([n, roomOfDay(day).room.id]); eq(roomOfDay(day).seed, `dnevna:${day}`); }
    eq(new Set(names.map(x => names[0][0] <= x[0] && x[1])).size, DAILY.length);
    const six = {}; names.forEach(([n, id], i) => { if (i) ok(id !== names[i - 1][1], `ponovitev ${n}`); (six[Math.floor(n / 6)] ||= []).push(id); });
    const full = Object.values(six).filter(x => x.length === 6); ok(full.length >= 65); for (const x of full) eq(new Set(x).size, 6);
    for (const [y, m, d] of [[2027, 2, 28], [2026, 9, 25]]) for (const h of [0, 1, 2, 3, 12, 21]) { const now = new Date(Date.UTC(y, m, d, h)), next = dayStart(new Date(dayStart(now).getTime() + 36 * 3600e3)); eq(dayNumber(dailySeed(next)), dayNumber(dailySeed(now)) + 1); ok(next > now && dailySeed(new Date(next - 1)) === dailySeed(now), 'konec dneva ob premiku ure'); }
    for (const r of DAILY) { eq(unlocked(r.id, {}), false); ok(unlocked(r.id, { trgovina: { stars: 1 } }) && nextRoom(r.id) === null && !CAMPAIGN.some(c => c.id === r.id)); }
  });
  T('dnevni poskus — šteje prvi, polnoč, druga naprava, namigi in niz', () => {
    const day = '2027-01-10', next = '2027-01-11', { room, seed } = roomOfDay(day), s = makeState(room, seed), h = applyAction(room, s, { t: 'hint', id: room.puzzles[0].id }).state;
    let v = keepAttempt(NONE, day, h, 1000); eq(checkDaily(json(v)), v); eq(attemptOf(v, day).ms, 1000); eq(attemptOf(v, next), null, 'včerajšnji se umakne');
    const done = finishAttempt(v, day, h, 5000, 777); eq(resultOf(done, day), { ms: 5000 + HINT_MS, hints: 1, at: 777 }); eq([attemptOf(done, day), keepAttempt(done, day, s, 1), finishAttempt(done, day, s, 1, 999)], [null, null, null], 'drugi poskus brez zapisa');
    eq(resultOf(finishAttempt(v, day, h, 5000, 777), next), null, 'začet pred polnočjo šteje za svoj dan');
    const late = finishAttempt(keepAttempt(v, next, s, 5), day, h, 6000, 800); eq([late.day, attemptOf(late, next).ms, resultOf(late, day).ms], [next, 5, 66000]); eq(keepAttempt(late, day, s, 1), null);
    /* druga naprava: končan zmaga, za isti dan ostane prej končan, vrstni red združitve ni pomemben */
    const other = finishAttempt(keepAttempt(NONE, day, s, 1), day, s, 100, 900), run = keepAttempt(keepAttempt(keepAttempt(v, day, h, 2), day, h, 3), day, h, 9000);
    for (const [a, b] of [[done, other], [other, done]]) eq(resultOf(mergeDaily(a, b), day).at, 777);
    for (const [a, b] of [[done, run], [run, done]]) { const m = mergeDaily(a, b); eq([m.done, m.state, attemptOf(m, day)], [true, null, null]); eq(checkDaily(json(m)), m); }
    eq(attemptOf(mergeDaily(v, run), day).ms, 9000); eq(mergeBags(SLOTS.dnevna, { dnevna: done }, { dnevna: run }).dnevna.done, true);
    const last = {}; for (let i = 0; i < 90; i++) last[dailySeed(new Date(Date.UTC(2027, 0, 1 + i, 12)))] = { ms: 1, hints: 0, at: i }; const w = checkDaily({ rev: 1, day: '2027-03-31', state: null, ms: 0, done: true, last }); eq(Object.keys(w.last).length, KEEP);
    eq([streakOf(w, '2027-03-31'), streakOf(w, '2027-04-01'), streakOf(w, '2027-04-02')], [60, 60, 0]); eq([streakOf(NONE, day), streakOf(done, day), streakOf(done, next)], [0, 1, 1]);
    for (const x of [null, 3, {}, { ...v, rev: 0 }, { ...v, day: 'x' }, { ...v, last: null }]) eq(checkDaily(x), undefined);
  });
  /** Hub, ki si zapomni klice, in shramba zavihka. */
  const fakeHub = (have = []) => { const calls = []; return { calls, device: false, getAchievements: async () => have.map(key => ({ key })), ...Object.fromEntries(['awardXp', 'reportGame', 'submitScore', 'reportEvent', 'unlock'].map(n => [n, async (...a) => { calls.push([n, ...a]); }])) }; };
  const fakeStore = () => { const m = {}; return { load: (k, d) => (k in m ? json(m[k]) : d), save: (k, v) => { m[k] = json(v); } }; };
  const st = (id, seed = ROOMS[id].seed) => makeState(ROOMS[id], seed), names = c => c.map(x => x[0]), count = (c, n) => names(c).filter(x => x === n).length;

  T('nagrade — tabela: XP po vrsti sobe, igralci, dnevna z rezultatom; vaja, obisk, izbira, preizkusna soba in gledalec nič', () => {
    const xp = o => rewardOf(o)?.find(x => x[0] === 'awardXp')[1], rep = o => rewardOf(o).find(x => x[0] === 'reportGame')[1], m = 'igra';
    for (const { id } of CAMPAIGN) { eq(xp({ mode: m, state: st(id) }), BIG.includes(id) ? XP.big : XP.room, id); eq(xp({ mode: m, state: st(id), rooms: { [id]: {} } }), XP.again); eq(xp({ mode: m, state: st(id, 'm5') }), XP.mixed); }
    eq([XP.room, XP.big, XP.again, XP.mixed, XP.daily], [60, 90, 10, 40, 50]);
    eq(rep({ mode: m, state: st('trgovina'), players: 3 }), { won: true, players: 3 });
    const d = DAILY[0], r = rewardOf({ mode: 'dnevna', state: st(d.id, 'dnevna:2027-01-10'), daily: { day: '2027-01-10', ms: 184600, hints: 1 } });
    eq(r.slice(0, 3), [['awardXp', 50, 'dnevna soba'], ['reportGame', { won: true, players: 1, score: 185, daily: true }], ['submitScore', 185, { seed: '2027-01-10', meta: { hints: 1, soba: d.id } }]]);
    for (const mode of ['vaja', 'obisk', 'izbira']) eq(rewardOf({ mode, state: st('soba12') }), null, mode);
    eq([rewardOf({ mode: m, state: st('preizkus') }), rewardOf({ mode: m, state: st('vzorec') }), rewardOf({ mode: m, state: st('trgovina'), players: 0 }), rewardOf({ mode: 'dnevna', state: st(d.id) })], [null, null, null, null]);
  });
  T('nagrade — natanko enkrat: dvakratni konec, osvežitev med oddajo, prevzem hosta; nič pri "soon" in na TV', async () => {
    const o = { mode: 'igra', state: st('trgovina'), players: 2, gid: 'abc' }, store = fakeStore(), hub = fakeHub(), R = createRewards({ hub, store, live: () => true });
    R.give(o); R.give(o); await R.idle(); await createRewards({ hub, store, live: () => true }).give(o); eq([count(hub.calls, 'awardXp'), count(hub.calls, 'reportGame')], [1, 1]);
    eq(keyOf({ ...o, rev: 5 }), keyOf({ ...o, rev: 9 }), 'v družbi samo gid'); ok(keyOf({ state: o.state, rev: 5 }) !== keyOf({ state: o.state, rev: 9 }), 'sam: vsaka igra svoj ključ');
    /* stran se zapre med prvim klicem: po osvežitvi gredo samo še preostali koraki */
    const s2 = fakeStore(), h2 = fakeHub(); h2.awardXp = (...a) => { h2.calls.push(['awardXp', ...a]); return new Promise(() => {}); };
    createRewards({ hub: h2, store: s2, live: () => true }).give(o); await new Promise(r => setTimeout(r, 5)); eq(names(h2.calls), ['awardXp']);
    const h3 = fakeHub(); await createRewards({ hub: h3, store: s2, live: () => true }).check(EMPTY, NONE); eq(names(h3.calls), names(rewardOf(o)).slice(1));
    for (const [live, device] of [[false, false], [true, true]]) { const h = fakeHub(), S = fakeStore(); h.device = device; const X = createRewards({ hub: h, store: S, live: () => live }); X.give(o); X.check({ ...EMPTY, rooms: { trgovina: { stars: 3 } } }, NONE); await X.idle(); eq(h.calls, []); eq(S.load('optikova-hisa:nagrade', null), null); }
  });
  T('nagrade — dosežki iz napredka (tudi izpred objave), enkrat; vsi v katalogu in vsi dosegljivi', async () => {
    const all = Object.fromEntries(CAMPAIGN.map(r => [r.id, { stars: 3, hints: 0, ms: 1 }])), days = n => Object.fromEntries(Array.from({ length: n }, (_, i) => [dailySeed(new Date(Date.UTC(2027, 0, 28 + i, 12))), { ms: 1, hints: 0, at: i }]));
    eq(earned(EMPTY, NONE), []); eq(earned({ ...EMPTY, rooms: { trgovina: { stars: 1 } } }, NONE), ['prva-soba']);
    const full = earned({ rooms: all, mixed: { klet: { n: 1, ms: 1, stars: 3 } }, shards: SHARDS.map(s => s.id), ends: ROOMS.soba12.exit.choice.map(c => c.id) }, { last: days(7) });
    eq([...full, 'skupaj', 'cetverica'].sort(), gameAch('optikova-hisa', { hidden: true }).map(a => a.key).sort());
    for (const k of full) ok(achDef('optikova-hisa', k), k);
    eq([longestStreak(days(6)), longestStreak(days(9)), longestStreak({ '2027-01-01': 1, '2027-01-03': 1 })], [6, 9, 1]);
    const h = fakeHub(['prva-soba']), R = createRewards({ hub: h, store: fakeStore(), live: () => true }), p = { ...EMPTY, rooms: { trgovina: { stars: 3 } } }; R.check(p, NONE); await R.check({ ...p, mixed: { klet: { n: 1, ms: 1, stars: 1 } } }, NONE); await R.check(p, NONE); eq(h.calls, [['unlock', 'premesana']]);
  });
  T('nagrade — vsaka naloga ima dogodek, ki ga igra res pošlje; samo dnevna soba odda rezultat; držala v katalogu', ctx => {
    if (!ctx?.games) return 'preskočeno (brez games.json)';
    const g = ctx.games.find(x => x.id === 'optikova-hisa'), sent = new Set(), scores = [];
    for (const o of [{ mode: 'igra', state: st('trgovina'), players: 4 }, { mode: 'igra', state: st('klet', 'm1') }, { mode: 'dnevna', state: st(DAILY[0].id, 1), daily: { day: '2027-01-10', ms: 1000, hints: 0 } }]) for (const [n, a] of rewardOf(o)) {
      if (n === 'reportEvent') sent.add(a); if (n === 'reportGame') { const ev = gameEvents({ game: g.id, ...a }); ev.forEach(e => sent.add(e.name)); if (ev.some(e => e.name === 'score:optikova-hisa')) scores.push(o.mode); }
    }
    eq(scores, ['dnevna']); eq([g.scoreOrder, g.scoreUnit], ['asc', 's']); ok(g.quests.length >= 7 && g.quests.length <= 8 && 'emhw'.split('').every(t => g.quests.some(q => q.tier === t)));
    for (const q of g.quests) ok(sent.has(q.event) && q.from, q.id);
    const I = GAME_ITEMS.filter(i => i.game === 'optikova-hisa'); eq(GAME_SLOTS['optikova-hisa'], ['drzalo']); eq(I.length, 6); eq(I.filter(i => i.unlock?.free).length, 1); eq(new Set(I.filter(i => i.price).map(i => i.price)).size, 4);
    for (const i of I) { ok(i.value.rim.length === 3 && i.value.rim.every(c => /^#[0-9a-f]{6}$/.test(c)), i.id); if (ctx.schemaSql) ok(ctx.schemaSql.includes(`('${i.id}', 'game'`), i.id); }
  });
  T('meja — engine/, rooms/ in daily/ brez DOM, časa, naključja in prikaza', async () => {
    const files = [...['locks', 'room', 'solver', 'rng'].map(f => `engine/${f}.js`), 'rooms/index.js', 'rooms/tablica.js', 'rooms/ura.js', 'rooms/sef.js', 'rooms/shards.js', ...['common', 'index', 'attempt'].map(f => `daily/${f}.js`), ...Object.values(ROOMS).map(r => `${r.daily ? 'daily' : 'rooms'}/${r.id}.js`)];
    for (const f of files) {
      const url = new URL(`../games/optikova-hisa/${f}`, import.meta.url);
      const src = url.protocol === 'file:' ? await (await import('node:fs/promises')).readFile(url, 'utf8') : await (await fetch(url)).text();
      const m = src.match(/\b(document|window|Date|setTimeout|setInterval|requestAnimationFrame|performance|localStorage)\b|Math\.random|from '[^']*(view|ui)\//);
      ok(!m, `${f}: ${m && m[0]}`);
    }
  });
}
/** Izračunano s prototypes/optikova-hisa/rules/solver.js: črke na predalu, čas ure (× 5 min), tipke sefa. */
const PROTOTIP = ['GNZB', 48, [0, 5, 4, 7]];
