// Testi: Vražja gostilna — plošča, pravila za 2–8 igralcev, boti, mini igre iz semena, tempo in simulacija partij (samo čista logika).
import { rng } from '../shared/util.js';
import { BRIDGES, KEY_NODES, NODES, barrelSpots, dist, exits } from '../games/vrazja-gostilna/engine/board.js';
import { AWARDS, MAX_PLAYERS, PRIZES, ROUNDS, RULES, act, ahead, createGame, legal, placesOf, price, prizes, standings } from '../games/vrazja-gostilna/engine/game.js';
import { GUESTS, STYLES, choose, guests } from '../games/vrazja-gostilna/engine/bots.js';
import { DT, TIME, createTray, shove, stepTray, trayBots, trayDone, trayRands, trayScores } from '../games/vrazja-gostilna/engine/tray.js';
import { EARLY, LATE, callPoints, callsOf, level, levels, pourScore, poursOf, timeTo, times } from '../games/vrazja-gostilna/engine/skill.js';
import { autoGame, autoScores, autoTray } from '../games/vrazja-gostilna/engine/auto.js';
import { TIMES, duration, estimate } from '../games/vrazja-gostilna/engine/tempo.js';

const boards = () => BRIDGES.flatMap((_, bridge) => [null, ...barrelSpots({ bridge })].map(barrel => ({ bridge, barrel })));
const people = n => Array.from({ length: n }, (_, i) => ({ name: 'Igralec ' + i, bot: null }));
const json = v => JSON.parse(JSON.stringify(v));

export function vrazjaGostilnaTests(test, { eq, ok }) {
  const T = (name, f) => test('vrazja-gostilna: ' + name, f);
  const at = (over = {}, pl = {}, n = 4) => { const s = createGame({ seed: 'x', players: people(n) }); s.order = s.players.map((_, i) => i); Object.assign(s, over); Object.assign(s.players[0], pl); return s; };
  const fails = (f, m) => { let e; try { f(); } catch (x) { e = x; } ok(e, m); };

  T('plošča — 20 polj, v zaslonu, brez prekrivanja', () => {
    eq(NODES.length, 20);
    NODES.forEach((a, i) => { ok(a.x > 5 && a.x < 95 && a.y > 5 && a.y < 85, 'polje ' + i); NODES.forEach((b, j) => ok(i === j || Math.hypot(a.x - b.x, a.y - b.y) > 12, `polji ${i} in ${j} sta preblizu`)); });
  });
  T('plošča — pri vsakem mostu in sodu je z vsakega polja izhod, naprej in nazaj', () => {
    for (const b of boards()) for (const back of [false, true]) for (let n = 0; n < 20; n++) ok(exits(b, n, back).length > 0, JSON.stringify([b, n, back]));
  });
  T('plošča — ključ je pri vsaki legi mostu dosegljiv z vsakega polja', () => {
    for (let bridge = 0; bridge < 3; bridge++) for (const g of KEY_NODES) for (let n = 0; n < 20; n++) ok(dist({ bridge }, n, g) < 25, `most ${bridge}: ${n} → ${g}`);
  });
  T('plošča — sod zapre pot, most jo prestavi', () => {
    eq(exits({ bridge: 0 }, 3), [4, 15]);
    eq(exits({ bridge: 0, barrel: [3, 15] }, 3), [4]);
    eq(exits({ bridge: 1 }, 3), [4]);
    eq(exits({ bridge: 1 }, 5), [6, 16]);
  });

  T('ključ — kupi se mimogrede, stane 10, ob razprodaji 5, nato se preseli', () => {
    let r = act(at({ chest: 1 }, { coins: 12 }), { type: 'roll' });
    eq(r.state.players[0].keys, 1);
    ok(r.state.chest !== 1);
    const s = at({ chest: 1, rule: 'razprodaja' }, { coins: 5 });
    eq([price(s), act(s, { type: 'roll' }).state.players[0].keys], [5, 1]);
    r = act(at({ chest: 1 }, { coins: 9 }), { type: 'roll' });
    eq(r.state.players[0].keys, 0);
    ok(r.events.some(e => e.type === 'poor' && e.missing === 1));
  });
  T('ključ — pri 8 igralcih se preseli na eno od treh najbolj oddaljenih polj', () => {
    for (let i = 0; i < 60; i++) {
      const s = at({ seed: 'k' + i, chest: 1, bridge: i % 3 }, { coins: 20 }, 8), r = rng('m' + i);
      s.players.forEach((p, j) => { if (j) p.pos = r.int(0, 19); });
      // stanje ob nakupu: igralec 0 stoji na polju 1, ostali so na svojih mestih
      const res = act(s, { type: 'roll' }), first = res.events.find(e => e.type === 'chest'), now = [1, ...s.players.slice(1).map(p => p.pos)];
      const b = { bridge: s.bridge, barrel: null }, near = n => Math.min(...now.map(p => dist(b, p, n)));
      const third = KEY_NODES.filter(n => n !== 1).map(near).sort((x, y) => y - x)[2];
      ok(near(first.to) >= third && near(first.to) > 0, `seme ${i}: razdalja ${near(first.to)}, tretja najboljša ${third}`);
    }
  });
  T('druga kocka stane 5 in se prišteje', () => {
    eq(act(at({ chest: 12 }, { coins: 5 }), { type: 'roll', extra: true }).events.find(e => e.type === 'dice').dice.length, 2);
    eq(legal(at({}, { coins: 4 })).length, 1);
  });
  T('razdalja do ključa — kdor stoji na njem, mora naokrog', () => { const s = at({ chest: 7 }); eq([ahead(s, 6), ahead(s, 7) > 9], [1, true]); });
  T('stave — dvojno, nase in posojilo', () => {
    const s = at({ phase: 'bet' }, { coins: 5 });
    const d = act(s, { type: 'bet', offer: 'dvojno' }).state.players[0].coins;
    ok(d === 0 || d === 10);
    let t = act(s, { type: 'bet', offer: 'nase' }).state;
    eq([t.players[0].coins, t.players[0].bet], [2, true]);
    t.phase = 'mini';
    eq(act(t, { type: 'mini', places: [1, 2, 3, 4] }).state.players[0].coins, 2 + 8 + 10);
    eq(act(t, { type: 'mini', places: [2, 1, 3, 4] }).state.players[0].coins, 2 + 5);
    t = act(s, { type: 'bet', offer: 'posojilo' }).state;
    eq([t.players[0].coins, t.players[0].debt], [13, 12]);
    ok(!legal(at({ phase: 'bet' }, { coins: 0, debt: 12 })).some(a => a.offer !== 'ne'), 'brez denarja in z dolgom ostane le zavrnitev');
  });
  T('dolg na koncu brez cekinov vzame ključ', () => {
    const r = act(at({ phase: 'mini', round: ROUNDS, awards: [] }, { coins: 2, keys: 2, debt: 12 }), { type: 'mini', places: [4, 1, 2, 3] });
    eq([r.state.phase, r.state.players[0].keys, r.state.players[0].coins], ['end', 1, 0]);
  });
  T('končni nagradi — največ dobljenih mini iger in najdaljša pot, ob izenačenju revnejši', () => {
    const s = at({ phase: 'mini', round: ROUNDS });
    [[2, 30, 9], [2, 41, 3], [0, 12, 0], [0, 41, 0]].forEach(([wins, walked, coins], i) => Object.assign(s.players[i], { wins, walked, coins }));
    const r = act(s, { type: 'mini', places: [2, 2, 1, 4] }), aw = r.events.filter(e => e.type === 'award');
    eq(aw.map(e => [e.kind, e.player, e.value]), [['mize', 1, 2], ['pot', 3, 41]]);
    eq(r.state.players.map(p => p.keys), [0, 1, 0, 1]);
    eq(Object.keys(AWARDS), ['mize', 'pot']);
  });
  T('nagrade — tabela za 2–8 igralcev pada, prvi ima vsaj 5 več od zadnjega', () => {
    for (let n = 2; n <= MAX_PLAYERS; n++) {
      const p = PRIZES[n];
      eq(p.length, n);
      ok(p.every((v, i) => v > 0 && (!i || v < p[i - 1])) && p[0] - p.at(-1) >= 5, n + ' igralcev');
      const s = at({ phase: 'mini', rule: 'dvojno' }, {}, n), r = act(s, { type: 'mini', places: s.players.map((_, i) => i + 1) });
      eq(prizes(s), p.map(v => v * 2));
      eq(r.state.players.map(q => q.coins), p.map(v => 8 + v * 2));
    }
  });
  T('poraz v mini igri se ne splača', () => {
    const wins = last => { let w = 0; for (let g = 0; g < 80; g++) { const { s } = autoGame({ seed: 'm' + g, players: people(4), places: (st, r) => { const v = st.players.map(() => r()); v[0] = last ? -1 : 2; return placesOf(v); } }); if (standings(s)[0] === 1) w++; } return w; };
    const first = wins(false), last = wins(true);
    ok(first > last * 3, `prvi ${first}, zadnji ${last}`);
    return `vedno prvi ${first}/80, vedno zadnji ${last}/80 zmag`;
  });
  T('poraženec mini igre dobi moč, izenačenje dobi revnejši', () => {
    const s = at({ phase: 'mini' }, { coins: 9 });
    eq(act(s, { type: 'mini', places: [3, 1, 2, 3] }).state.power.player, 3);
    const p = act(s, { type: 'mini', places: [4, 1, 2, 3] }).state;
    eq(p.power.player, 0);
    ok(['most', 'sod', 'kljuc'].every(k => legal(p).some(a => a.kind === k)));
  });
  T('sod drži en krog', () => {
    let s = act(at({ phase: 'mini' }), { type: 'mini', places: [4, 1, 2, 3] }).state;
    s = act(s, legal(s).find(a => a.kind === 'sod')).state;
    ok(s.barrel && s.round === 2);
    s.phase = 'mini';
    s = act(s, { type: 'mini', places: [4, 1, 2, 3] }).state;
    s = act(s, legal(s).find(a => a.kind === 'kljuc')).state;
    eq(s.barrel, null);
  });
  T('zamenjava stolov in žeparji', () => {
    let s = at({ phase: 'mini', rule: 'stoli' }, { pos: 7 });
    s.players[3].pos = 12;
    s = act(s, { type: 'mini', places: [1, 2, 3, 4] }).state;
    eq([s.players[0].pos, s.players[3].pos], [12, 7]);
    s = at({ rule: 'zeparji', chest: 12 });
    s.players[1].pos = 1;
    eq(act(s, { type: 'roll' }).state.players[1].coins, 6);
  });
  T('neveljavne akcije, mesta in število igralcev se zavrnejo', () => {
    for (const a of [{ type: 'path', to: 4 }, { type: 'bet', offer: 'ne' }]) fails(() => act(at(), a), a.type);
    for (const places of [undefined, [1, 2, 3], [0, 1, 2, 3], [1, 2, 3, 9]]) fails(() => act(at({ phase: 'mini' }), { type: 'mini', places }), JSON.stringify(places));
    for (const n of [1, 9]) fails(() => createGame({ players: people(n) }), n + ' igralcev');
  });
  T('mesta — izenačeni si mesto delijo', () => eq(placesOf([30, 10, 30, 0]), [1, 3, 1, 4]));
  T('vragova pravila se v partiji ne ponovijo', () => {
    const r = autoGame({ seed: 'r' }).log.filter(e => e.type === 'rule').map(e => e.rule);
    eq([r.length, new Set(r).size], [ROUNDS - 1, ROUNDS - 1]);
    ok(r.every(k => RULES[k]));
  });

  T('partije z 2, 3, 4, 5 in 8 igralci — konec, cekini nikoli pod 0, vedno je izbira, isto seme isti izid', () => {
    for (const n of [2, 3, 4, 5, 8]) for (let i = 0; i < 40; i++) {
      const { s } = autoGame({ seed: `t${n}-${i}`, players: GUESTS.slice(0, n), check: st => {
        ok(st.players.every(p => p.coins >= 0 && p.keys >= 0 && Number.isInteger(p.coins)), 'cekini');
        ok(st.phase === 'mini' || st.phase === 'end' || legal(st).length > 0, 'brez izbire v ' + st.phase);
      } });
      ok(standings(s).includes(1));
      eq(s.players.length, n);
    }
    eq(autoGame({ seed: 'a' }).s, autoGame({ seed: 'a' }).s);
  });
  T('stanje je čist JSON — preživi prenos in da isti nadaljnji potek', () => {
    let max = 0;
    for (const n of [2, 5, 8]) {
      const states = [], { log } = autoGame({ seed: 'j' + n, players: GUESTS.slice(0, n), check: s => states.push(s) });
      const acts = log.filter(e => e.type === '@').map(e => e.a);
      states.forEach(s => { eq(json(s), s); max = Math.max(max, JSON.stringify(s).length); });
      for (const from of [3, Math.floor(acts.length / 2), acts.length - 4]) {
        let s = json(states[from]);
        for (const a of acts.slice(from + 1)) { const r = act(s, json(a)); eq(json(r.events), r.events); s = json(r.state); }
        eq(s, states.at(-1), `${n} igralcev od koraka ${from}:`);
      }
    }
    ok(max < 4096, 'stanje ' + max + ' B');
    return `največ ${max} B pri 8 igralcih`;
  });
  T('značaj bota je podatek igralca, ne sedeža', () => {
    ok(GUESTS.length >= 8 && new Set(GUESTS.map(g => g.name[0])).size === GUESTS.length && GUESTS.every(g => STYLES[g.bot.style]), 'gostje');
    ok(!guests(6, ['Metka', 'jan']).some(g => /^[MJ]/.test(g.name)) && guests(7, ['Metka', 'jan']).length === 7, 'začetnice');
    eq(guests(3, ['Metka']).map(g => g.name), ['Jaka', 'Berta', 'Lojze']);
    const bets = (style, seat) => { let k = 0; for (let i = 0; i < 200; i++) { const s = at({ phase: 'bet', turn: seat, chest: 12 }); s.players[seat].bot = { style, skill: 0.5 }; if (choose(s, seat, rng('b' + i)).offer !== 'ne') k++; } return k; };
    for (const seat of [0, 3]) ok(bets('hazarder', seat) > bets('previden', seat) * 2, 'sedež ' + seat);
    eq(bets('hazarder', 0), bets('hazarder', 3));
  });

  T('mini igre — isto seme da iste vzklike, pipe in vrčke', () => {
    eq(callsOf('s'), callsOf('s')); eq(poursOf('s'), poursOf('s')); eq(createTray(8, 's'), createTray(8, 's'));
    ok(JSON.stringify(callsOf('s')) !== JSON.stringify(callsOf('z')));
    for (const id of ['zdravje', 'pivo', 'pladenj']) for (const n of [2, 8]) { const sk = Array(n).fill(0.5); eq(autoScores(id, 'q', sk), autoScores(id, 'q', sk)); eq(autoScores(id, 'q', sk).length, n); }
  });
  T('mini igre — človek na sedežu 3 dobi svoj rezultat, boti pa enakega kot brez njega', () => {
    const sk = Array(5).fill(0.5), me = 3, bots = all => all.filter((_, i) => i !== me);
    const c = callsOf('h')[0];
    let all = times('h', 0, c, sk, me, 90);
    eq([all[me], callPoints(all)[me]], [90, 4]);
    eq(bots(all), bots(times('h', 0, c, sk, -1)));
    eq(callPoints(times('h', 0, c, sk, me, EARLY))[me], -1);
    eq(callPoints(times('h', 0, c, sk, me, LATE))[me], 0);
    const p = poursOf('h')[1];
    all = levels('h', 1, p, sk, me, p.target);
    eq(pourScore(p, all[me]), 100);
    eq(bots(all), bots(levels('h', 1, p, sk, -1)));
    const w = createTray(5, 'h'), r = trayRands('h', 5);
    shove(w, me, w.mugs[me].x, w.mugs[me].y); w.t = 0; shove(w, me, w.mugs[me].x * 9, w.mugs[me].y * 9);   // naravnost čez rob
    while (!trayDone(w)) { trayBots(w, sk, r, me); stepTray(w); }
    eq(placesOf(trayScores(w))[me], 5, 'človek pade prvi:');
  });
  T('na zdravje — prvi največ, prenagljen −1, zamudnik 0; pri 8 dobi točke polovica mize', () => {
    eq(callPoints([300, EARLY, 250, LATE]), [2, -1, 3, 0]);
    eq(callPoints([1, 2, 3, 4, 5, 6, 7, 8]), [5, 4, 3, 2, 1, 0, 0, 0]);
  });
  T('točenje — točke, čez rob, čas do črte', () => {
    const p = { speed: 0.3, accel: 0.1, target: 0.8 };
    eq([pourScore(p, 0.8), pourScore(p, 1.01), pourScore(p, 0.2)], [100, 0, 0]);
    ok(Math.abs(level(p, timeTo(p, 0.8)) - 0.8) < 1e-9);
  });
  T('pladenj — vrčki se na začetku ne dotikajo, sunek premakne, prešibek in prehiter ne štejeta', () => {
    for (let n = 2; n <= 8; n++) { const m = createTray(n, 'p' + n).mugs; m.forEach((a, i) => m.forEach((b, j) => ok(i === j || Math.hypot(a.x - b.x, a.y - b.y) > 0.24, n + ' vrčkov'))); }
    const w = createTray(4, 'p');
    ok(!shove(w, 0, 0.01, 0) && shove(w, 0, 1, 0) && !shove(w, 0, 1, 0));
    const x = w.mugs[0].x;
    stepTray(w);
    ok(w.mugs[0].x > x);
  });
  T('pladenj — z 2, 4 in 8 vrčki se konča v času in ima enega zmagovalca', () => {
    for (const n of [2, 4, 8]) for (let i = 0; i < 12; i++) { const w = autoTray('w' + i, Array(n).fill(0.5)); ok(w.t <= TIME + DT * 2 && w.mugs.every(m => Number.isFinite(m.x))); eq(placesOf(trayScores(w)).filter(v => v === 1).length, w.mugs.some(m => m.alive) ? 1 : w.out.at(-1).length); }
  });
  T('tempo — vsak dogodek ima trajanje, partija z 8 ljudmi je pod 18 minut', () => {
    let sum = 0;
    for (let i = 0; i < 20; i++) {
      const { log } = autoGame({ seed: 'd' + i, players: GUESTS });
      for (const e of log) if (e.type !== '@') ok(e.type in TIMES && duration(e) >= 0, e.type);
      sum += estimate(log, 8);
    }
    const min = sum / 20 / 60000;
    ok(min < 18, min.toFixed(1) + ' min');
    return min.toFixed(1) + ' min';
  });
}
