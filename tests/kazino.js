/* Testi kazina (motor, golden, simulacija RTP). */
import { evalLines, evalSpin, makeRng, validateConfig, winTier } from '../games/kazino/engine/core.js';
import { FEATURES, revealStone } from '../games/kazino/engine/features.js';
import { CONFIG } from '../games/kazino/machines/zlatorog.js';
import { MACHINES } from '../games/kazino/machines/index.js';
import { machinesSql } from '../tools/kazino-sql.mjs';
import { LocalBackend } from '../shared/adapters/local.js';
import { questsFor, expandTemplates } from '../shared/quests.js';
import { CATALOG, offerPool, dailyOffer } from '../shared/cosmetics.js';
import { EXCHANGE } from '../shared/economy.js';
import { simulate, jackpotShare, shopSim, SHOP_PLAYERS, RTP_MIN, RTP_MAX } from './kazino-sim.js';

// mali avtomat: 3×3, 2 liniji; simboli 0 A, 1 B, 2 wild, 3 scatter
const MINI = {
  cols: 3, rows: 3, bets: [10], symbols: ['a', 'b', 'w', 's'], wild: 2, scatter: 3,
  lines: [[1, 1, 1], [0, 1, 2]], pays: [[0, 0, 2, 10], [0, 0, 0, 20], [0, 0, 0, 50], []],
  strips: { base: [[0], [0], [0]], free: [[1], [1], [1]] }, features: [],
};
const FS = { type: 'freeSpins', min: 3, awards: [0, 0, 0, 10, 15, 20], pays: [0, 0, 0, 20, 100, 500], retrigger: 5, step: 1, maxMult: 10, maxWin: 1000 };
const ZERO = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
const ctxOf = (grid, over = {}) => ({ cfg: MINI, mode: 'base', mult: 1, state: {}, events: [], lines: [], units: 0, grid: grid.map(c => c.slice()), ...over });

export function kazinoTests(test, { eq, ok }) {
  test('kazino: linije — od leve, prekinitev, dve liniji hkrati', () => {
    eq(evalLines(MINI, [[1, 0, 1], [1, 0, 1], [1, 0, 1]]).filter(l => l.line === 0), [{ line: 0, sym: 0, n: 3, units: 10 }]);
    eq(evalLines(MINI, [[1, 0, 1], [1, 0, 1], [1, 1, 1]]), [{ line: 0, sym: 0, n: 2, units: 2 }], '2 enaka plačata');
    eq(evalLines(MINI, [[3, 1, 0], [0, 0, 0], [0, 0, 0]]), [], 'z leve ni vrste');
    eq(evalLines(MINI, ZERO).length, 2);
  });
  test('kazino: wild nadomesti simbol, sami wildi plačajo svoje, scatter prekine linijo', () => {
    eq(evalLines(MINI, [[0, 2, 0], [0, 1, 0], [0, 2, 0]])[0], { line: 0, sym: 1, n: 3, units: 20 });
    eq(evalLines(MINI, [[0, 2, 0], [0, 2, 0], [0, 2, 0]]).find(l => l.line === 0), { line: 0, sym: 2, n: 3, units: 50 });
    eq(evalLines(MINI, [[3, 2, 3], [3, 3, 3], [3, 2, 3]]), []);
    eq(evalLines(MINI, [[0, 3, 0], [0, 2, 0], [0, 2, 0]]).filter(l => l.line === 0), [], 'scatter na začetku');
  });
  test('kazino: razširjeni wild prekrije cel kolut, drugih ne', () => {
    const c = ctxOf([[0, 2, 0], [2, 0, 1], [0, 0, 0]]);
    FEATURES.expandingWild.afterGrid(c, { reels: [1, 2] });
    eq(c.grid, [[0, 2, 0], [2, 2, 2], [0, 0, 0]]);
    eq(c.events, [{ type: 'expand', reel: 1, from: [0] }]);
  });
  test('kazino: scatter plača in sproži brezplačne (3/4/5 → 10/15/20)', () => {
    for (const [n, spins, pay] of [[2, 0, 0], [3, 10, 20], [4, 15, 100], [5, 20, 500]]) {
      const cells = Array.from({ length: 9 }, (_, i) => (i < n ? 3 : 0));
      const c = ctxOf([cells.slice(0, 3), cells.slice(3, 6), cells.slice(6)]);
      FEATURES.freeSpins.evaluate(c, FS);
      FEATURES.freeSpins.afterSpin(c, FS);
      eq(c.units, pay);
      ok(!!c.state.freeSpins === !!spins);
      if (spins) eq(c.state.freeSpins, { left: spins, total: spins, mult: 1, won: 0, spins: 0 });
    }
  });
  test('kazino: množitelj raste ob dobitku, obstane pri ×10, brez dobitka ostane', () => {
    const go = (mult, units) => {
      const fs = { left: 5, total: 10, mult, won: 0, spins: 5 };
      const c = ctxOf(ZERO, { mode: 'free', state: { freeSpins: fs }, units, scatters: 0 });
      FEATURES.freeSpins.afterSpin(c, FS);
      eq(fs.mult, mult, 'staro stanje se ne spremeni na mestu');
      return c.state.freeSpins;
    };
    eq(go(1, 10), { left: 4, total: 10, mult: 2, won: 10, spins: 6 });
    eq(go(3, 0).mult, 3);
    eq(go(10, 10).mult, 10);
  });
  test('kazino: ponovna sprožitev +5, konec, zgornja meja', () => {
    const run = (fs, units, scatters) => {
      const c = ctxOf(ZERO, { mode: 'free', state: { freeSpins: fs }, units, scatters });
      FEATURES.freeSpins.afterSpin(c, FS);
      return c;
    };
    let c = run({ left: 1, total: 10, mult: 2, won: 5, spins: 9 }, 0, 3);
    eq(c.state.freeSpins.left, 5);
    eq(c.state.freeSpins.total, 15);
    c = run({ left: 1, total: 10, mult: 2, won: 5, spins: 9 }, 7, 0);
    ok(!c.state.freeSpins);
    eq(c.events, [{ type: 'freeEnd', won: 12, spins: 10, capped: false }]);
    c = run({ left: 8, total: 10, mult: 10, won: 990, spins: 2 }, 500, 0);
    eq(c.units, 10);
    ok(!c.state.freeSpins);
    eq(c.events[0].capped, true);
  });
  test('kazino: lepljivi wildi ostanejo med brezplačnimi in izginejo na koncu', () => {
    const fs = { left: 3, total: 10, mult: 1, won: 0, spins: 7 };
    let c = ctxOf(ZERO, { mode: 'free', state: { freeSpins: fs, stickyWilds: [4] } });
    FEATURES.stickyWilds.afterGrid(c);
    eq(c.grid[1][1], 2);
    c.grid[2][0] = 2;
    FEATURES.stickyWilds.afterSpin(c);
    eq(c.state.stickyWilds, [4, 6]);
    c = ctxOf([[2, 0, 0], [0, 0, 0], [0, 0, 0]], { mode: 'base', state: {} });
    FEATURES.stickyWilds.afterSpin(c);
    ok(!c.state.stickyWilds, 'osnovna igra ne lepi');
    c = ctxOf([[2, 0, 0], [0, 0, 0], [0, 0, 0]], { mode: 'free', state: { stickyWilds: [0] } });
    FEATURES.stickyWilds.afterSpin(c);
    ok(!c.state.stickyWilds, 'konec funkcije');
  });
  test('kazino: scatter pod lepljivim wildom ne šteje, množitelj velja za cel vrtljaj', () => {
    const cfg = { ...MINI, strips: { base: [[0], [0], [0]], free: [[3], [3], [0]] }, features: [FS, { type: 'stickyWilds' }] };
    const r = evalSpin(cfg, 1, { freeSpins: { left: 2, total: 10, mult: 4, won: 0, spins: 8 }, stickyWilds: [0, 1, 2, 3, 4, 5] });
    ok(!r.events.some(e => e.type === 'scatter'));
    eq(r.lines.reduce((a, l) => a + l.units, 0), 20);
    eq(r.units, 80, 'dve liniji × množitelj 4');
    eq(r.mult, 4);
  });
  test('kazino: isto seme → isti izid, stanje se ne spremeni', () => {
    const st = Object.freeze({ freeSpins: Object.freeze({ left: 4, total: 10, mult: 2, won: 0, spins: 6 }), stickyWilds: Object.freeze([3, 4, 5]) });
    eq(evalSpin(CONFIG, 123456, st), evalSpin(CONFIG, 123456, st));
    const a = makeRng(99), b = makeRng(99);
    for (let i = 0; i < 20; i++) eq(a(), b());
  });
  test('kazino: konfiguracije veljavne, druge velikosti mreže delujejo', () => {
    for (const m of MACHINES) { eq(validateConfig(m.cfg), [], m.id); eq(m.names.length, m.cfg.symbols.length); }
    CONFIG.strips.base.forEach((s, c) => eq(s.includes(9), [0, 2, 4].includes(c), 'skrinja na kolutu ' + c));
    for (const s of CONFIG.strips.free) ok(!s.includes(9), 'v brezplačnih skrinj ni');
    ok(validateConfig({ ...CONFIG, strips: { base: CONFIG.strips.base.map(s => [9, 7, ...s]) } }).length > 0, 'skrinja ob wildu ni dovoljena');
    const big = { ...MINI, cols: 6, rows: 5, lines: [[4, 4, 4, 4, 4, 4]], pays: [[0, 0, 0, 1, 2, 3, 9], [], [], []], strips: { base: Array(6).fill([0]) } };
    eq(evalSpin(big, 5).units, 9);
  });
  test('kazino: stopnje velikih dobitkov (×15, ×40, ×100)', () => {
    eq([14.9, 15, 40, 99.9, 100].map(x => winTier(x)?.id || null), [null, 'big', 'mega', 'mega', 'epic']);
  });
  test('kazino: golden — JS = kazino_eval (izidi potrjeni z md5 na Supabaseu)', ctx => {
    const g = ctx.kazinoGolden;
    eq(g.v, CONFIG.v, 'po spremembi konfiguracije: tools/kazino-golden.mjs');
    for (const c of g.cases) eq(evalSpin(CONFIG, c.seed, c.state), c.out, 'seme ' + c.seed);
    ok(g.cases.length >= 190);
    for (const t of ['expand', 'freeStart', 'retrigger', 'freeEnd', 'scatter', 'bonusStart', 'jackpot']) ok(g.cases.some(c => c.out.events.some(e => e.type === t)), t);
    return `${g.cases.length} primerov`;
  });
  test('kazino: konfiguracija = SQL', ctx => {
    const sql = ctx.kazinoSql.replace(/\r\n/g, '\n');
    ok(sql.includes(machinesSql()), 'poženi node tools/kazino-sql.mjs --write');
    for (const f of CONFIG.features) ok(sql.includes('private.kazino_f_' + f.type.toLowerCase() + '('), f.type);
    ok(!/grant (insert|update|delete|all)[^;]*kazino_/i.test(sql), 'klient ne sme pisati');
  });
  test('kazino: offline zavrne RPC-je, naloge le za dogodke', async ctx => {
    const b = new LocalBackend({ userId: 'kz-test' });
    for (const fn of [() => b.kazinoState(), () => b.kazinoSpin({ machine: 'zlatorog', bet: 10 }), () => b.kazinoBonusReveal({ machine: 'zlatorog', pick: 0 }), () => b.kazinoJackpot(), () => b.kazinoLeaderboard()]) {
      let code = null;
      try { await fn(); } catch (e) { code = e.code; }
      eq(code, 'online_only');
    }
    ok(ctx.games.some(g => g.id === 'kazino' && g.online === true && g.status === 'live'));
    eq(expandTemplates(ctx.games).filter(q => q.game === 'kazino').map(q => q.event), ['kazino:bonus', 'kazino:free']);
    eq(questsFor('2026-12-02', ctx.games).length, 5);
  });
  const BON = { ...MINI, symbols: ['a', 'b', 'w', 's', 'x'], bonus: 4, pays: [...MINI.pays, []] };
  const PB = { type: 'pickBonus', reels: [0, 2], picks: 3, stones: [5, 10, 100, 0, 20, 30] };
  test('kazino: bonus — skrinje na vseh izbranih kolutih, samo v osnovni igri', () => {
    const run = (grid, over = {}) => { const c = ctxOf(grid, { cfg: BON, rng: makeRng(3), ...over }); FEATURES.pickBonus.afterSpin(c, PB); return c; };
    const full = [[0, 4, 0], [0, 0, 0], [4, 0, 0]];
    const c = run(full);
    eq(c.events, [{ type: 'bonusStart', cells: [1, 6], picks: 3 }]);
    eq([...c.state.pickBonus.order].sort((a, b) => a - b), [0, 5, 10, 20, 30, 100], 'vsi kamni, premešani');
    eq(c.state.pickBonus.left, 3);
    eq(run(full).state, c.state, 'isto seme → isti kamni');
    ok(!run([[4, 4, 0], [4, 0, 0], [0, 0, 0]]).state.pickBonus, 'dve na istem kolutu ne štejeta');
    ok(!run(full, { mode: 'free' }).state.pickBonus, 'v brezplačnih ne');
  });
  test('kazino: bonus — izbira, dodatna izbira, ponovitev zavrnjena, kamen je kozmetičen', () => {
    const play = picks => {
      let pb = { order: [10, 0, 100, 5, 20, 30], picks: [], left: 3, won: 0 };
      for (const p of picks) { const n = revealStone(pb, p); ok(n, 'veljavna izbira ' + p); pb = n; }
      return pb;
    };
    eq(play([4, 1]).left, 3, 'dodatna izbira');
    eq(play([4, 1, 0, 2, 3]).won, 135);
    eq(play([4, 1, 0, 2, 3]).left, 0);
    eq(play([0, 1, 2, 3, 4]).won, play([5, 4, 3, 2, 1]).won, 'isti znesek');
    const pb = play([4]);
    for (const bad of [4, -1, 6, 1.5, null]) eq(revealStone(pb, bad), null);
    eq(revealStone(play([0, 1, 2, 3, 4]), 5), null, 'po koncu');
    eq(pb.picks, [4], 'staro stanje se ne spremeni');
  });
  test('kazino: jackpot — sorazmeren z vložkom, v brezplačnih nikoli', () => {
    const J = { type: 'jackpot', rate: 1, start: 10000, perChip: 1000 };
    const hit = (value, bet, mode = 'base') => { const c = ctxOf(ZERO, { mode, state: { bet }, rng: () => value }); FEATURES.jackpot.afterSpin(c, J); return c.events.length === 1; };
    eq([hit(9999, 10), hit(10000, 10), hit(10000, 20), hit(0, 10, 'free'), hit(0, undefined)], [true, false, true, false, false]);
    const s = jackpotShare(CONFIG);
    ok(s.rtp > 0.0105 && s.rtp < 0.0115 && s.every(50) > 190000 && s.every(50) < 210000);
    ok(Math.abs(s.every(10) / s.every(500) - 50) < 1e-9);
  });
  test('kazino: RTP 94,5–96,5 % (3.000.000 vrtljajev)', () => {
    const notes = [];
    for (const m of MACHINES) {
      const r = simulate(m.cfg, 3e6);
      ok(r.rtp >= RTP_MIN && r.rtp <= RTP_MAX, `${m.id}: RTP ${(r.rtp * 100).toFixed(2)} %`);
      ok(r.bonusEvery > 180 && r.bonusEvery < 220, 'bonus na ' + r.bonusEvery);
      ok(r.share.bonus > 0.022 && r.share.bonus < 0.032, 'delež bonusa ' + r.share.bonus);
      ok(r.hitEvery > 3.5 && r.hitEvery < 4.5, 'dobitek na ' + r.hitEvery);
      ok(r.freeEvery > 130 && r.freeEvery < 170, 'brezplačni na ' + r.freeEvery);
      notes.push(`${m.id} ${(r.rtp * 100).toFixed(2)} %, dobitek 1/${r.hitEvery.toFixed(2)}, brezplačni 1/${r.freeEvery.toFixed(0)}, bonus 1/${r.bonusEvery.toFixed(0)}`);
    }
    return notes.join('; ');
  });
  const chipItems = CATALOG.filter(i => i.currency === 'chips');
  test('kazino: predmeti za žetone niso v dnevni ponudbi', () => {
    ok(chipItems.length >= 4 && chipItems.length <= 6);
    const pool = offerPool();
    ok(chipItems.every(i => !pool.includes(i.id)));
    for (let d = 1; d <= 28; d++) ok(dailyOffer('2026-12-' + String(d).padStart(2, '0')).every(id => !chipItems.some(i => i.id === id)));
  });
  test('kazino: menjava JS = SQL, kovanci samo odtekajo', ctx => {
    const sql = ctx.kazinoSql;
    const m = sql.match(/'coins', (\d+), 'chips', (\d+), 'per_day', (\d+),\s+'left', greatest\(0, (\d+) -/);
    ok(m, 'kazino_exchange_info');
    eq(m.slice(1).map(Number), [EXCHANGE.COINS, EXCHANGE.CHIPS, EXCHANGE.PER_DAY, EXCHANGE.PER_DAY]);
    // v kazino.sql je ena sama sprememba kovancev, in ta je odštevanje
    const code = sql.replace(/--.*$/gm, '');
    const sets = [...code.matchAll(/set coins = ([^,\n]*?) where/g)].map(x => x[1]);
    eq(sets, ['p.coins - c']);
    eq((code.match(/update public\.profiles/g) || []).length, 1);
    ok(!/grant_coins|award_coins/.test(code), 'kazino ne sme podeljevati kovancev');
    const led = [...code.matchAll(/insert into public\.coin_ledger[^;]*;/g)].map(x => x[0]);
    ok(led.length === 1 && /\(uid, d, -c, 'kazino'/.test(led[0]));
  });
  test('kazino: čas do nakupa (najcenejši nekaj dni, najdražji 2–3 tedne)', () => {
    const prices = chipItems.map(i => i.price), lo = Math.min(...prices), hi = Math.max(...prices), out = [];
    for (const [name, p] of Object.entries(SHOP_PLAYERS)) {
      const t = shopSim(MACHINES[0].cfg, p, [lo, hi], { runs: 60 });
      ok(Math.abs(t.coinsPerDay + p.exchanges * EXCHANGE.COINS) < 1e-9, name + ': kovanci samo odtekajo, največ z menjavo');
      out.push(`${name} ${t.days.map(d => d.median ?? '>60').join(' / ')}`);
      if (name === 'aktiven' || name === 'previden') {
        ok(t.days[0].median >= 2 && t.days[0].median <= 6, name + ': najcenejši ' + t.days[0].median);
        ok(t.days[1].median >= 13 && t.days[1].median <= 22, name + ': najdražji ' + t.days[1].median);
      }
    }
    return 'dan nakupa: ' + out.join(', ');
  });
}
