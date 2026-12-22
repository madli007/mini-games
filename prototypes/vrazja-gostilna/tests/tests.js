/* VRAŽJA GOSTILNA — tests/tests.js: testi pravil in simulacija partij (samo čista logika). */
import { rng } from '../../../shared/util.js';
import { BRIDGES, KEY_NODES, NODES, barrelSpots, dist, exits } from '../rules/board.js';
import { RULES, act, ahead, createGame, current, legal, placesOf, price, standings } from '../rules/game.js';
import { STYLE, choose } from '../rules/bots.js';
import { DT, botTray, createTray, shove, stepTray, trayDone, trayScores } from '../rules/tray.js';
import { callPoints, botPour, botReact, level, makePour, pourScore, timeTo } from '../rules/skill.js';

const ok = (v, m) => { if (!v) throw new Error(m || 'ni res'); };
const eq = (a, b, m = '') => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m} dobil ${JSON.stringify(a)}, pričakoval ${JSON.stringify(b)}`); };
const boards = () => BRIDGES.flatMap((_, bridge) => [null, ...barrelSpots({ bridge })].map(barrel => ({ bridge, barrel })));

export function playTray(rand, skills) {
  const w = createTray(skills.length, rand);
  while (!trayDone(w)) { skills.forEach((k, i) => botTray(w, i, k, rand)); stepTray(w); }
  return w;
}
/** Mesta v mini igri, kot jih dosežejo boti (človek = bot 0). */
export function miniPlaces(id, rand) {
  const sk = STYLE.map(s => s.skill);
  if (id === 'pladenj') return placesOf(trayScores(playTray(rand, sk)));
  const sum = [0, 0, 0, 0];
  if (id === 'pivo') for (let i = 0; i < 3; i++) { const p = makePour(rand, i); sk.forEach((k, j) => { sum[j] += pourScore(p, botPour(p, k, rand)); }); }
  else for (let i = 0; i < 5; i++) callPoints(sk.map(k => botReact(k, rand))).forEach((v, j) => { sum[j] += v; });
  return placesOf(sum);
}
export function playGame(seed, check = () => {}) {
  const rand = rng('bot:' + seed);
  let s = createGame({ seed });
  const log = [];
  for (let guard = 0; s.phase !== 'end'; guard++) {
    if (guard > 2000) throw new Error('partija se ne konča');
    const a = s.phase === 'mini' ? { type: 'mini', places: miniPlaces(s.minis[s.round - 1], rand) } : choose(s, current(s), rand);
    const r = act(s, a);
    log.push(...r.events);
    s = r.state;
    check(s);
  }
  return { s, log };
}

export function runAll() {
  const out = [], test = (name, f) => { try { f(); out.push({ name }); } catch (e) { out.push({ name, error: e.message }); } };
  const at = (over, pl = {}) => { const s = createGame({ seed: 'x' }); s.order = [0, 1, 2, 3]; Object.assign(s, over); Object.assign(s.players[0], pl); return s; };

  test('plošča: 20 polj, v zaslonu, brez prekrivanja', () => {
    eq(NODES.length, 20);
    NODES.forEach((a, i) => { ok(a.x > 5 && a.x < 95 && a.y > 5 && a.y < 85, 'polje ' + i); NODES.forEach((b, j) => ok(i === j || Math.hypot(a.x - b.x, a.y - b.y) > 12, `polji ${i} in ${j} sta preblizu`)); });
  });
  test('plošča: pri vsakem mostu in sodu je z vsakega polja izhod, naprej in nazaj', () => {
    for (const b of boards()) for (const back of [false, true]) for (let n = 0; n < 20; n++) ok(exits(b, n, back).length > 0, JSON.stringify([b, n, back]));
  });
  test('plošča: ključ je pri vsaki legi mostu dosegljiv z vsakega polja', () => {
    for (let bridge = 0; bridge < 3; bridge++) for (const g of KEY_NODES) for (let n = 0; n < 20; n++) ok(dist({ bridge }, n, g) < 25, `most ${bridge}: ${n} → ${g}`);
  });
  test('plošča: sod zapre pot, most jo prestavi', () => {
    eq(exits({ bridge: 0 }, 3), [4, 15]);
    eq(exits({ bridge: 0, barrel: [3, 15] }, 3), [4]);
    eq(exits({ bridge: 1 }, 3), [4]);
    eq(exits({ bridge: 1 }, 5), [6, 16]);
  });
  test('ključ: kupi se mimogrede, stane 10, ob razprodaji 5, nato se preseli', () => {
    let s = at({ chest: 1, steps: 0 }, { coins: 12, pos: 0 });
    let r = act(s, { type: 'roll' });
    eq(r.state.players[0].keys, 1);
    ok(r.state.chest !== 1);
    s = at({ chest: 1, rule: 'razprodaja' }, { coins: 5 });
    eq([price(s), act(s, { type: 'roll' }).state.players[0].keys], [5, 1]);
    r = act(at({ chest: 1 }, { coins: 9 }), { type: 'roll' });
    eq(r.state.players[0].keys, 0);
    ok(r.events.some(e => e.type === 'poor' && e.missing === 1));
  });
  test('druga kocka stane 5 in se prišteje', () => {
    const r = act(at({ chest: 12 }, { coins: 5 }), { type: 'roll', extra: true });
    eq(r.events.find(e => e.type === 'dice').dice.length, 2);
    eq(legal(at({}, { coins: 4 })).length, 1);
  });
  test('razdalja do ključa: kdor stoji na njem, mora naokrog', () => {
    const s = at({ chest: 7 });
    eq([ahead(s, 6), ahead(s, 7) > 9], [1, true]);
  });
  test('stave: dvojno, nase in posojilo', () => {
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
  test('dolg: na koncu brez cekinov vzame ključ', () => {
    const s = at({ phase: 'mini', round: 6 }, { coins: 2, keys: 2, debt: 12 });
    const r = act(s, { type: 'mini', places: [4, 1, 2, 3] });
    eq([r.state.phase, r.state.players[0].keys, r.state.players[0].coins], ['end', 1, 0]);
  });
  test('poraženec mini igre dobi moč, izenačenje dobi revnejši', () => {
    const s = at({ phase: 'mini' }, { coins: 9 });
    eq(act(s, { type: 'mini', places: [3, 1, 2, 3] }).state.power.player, 3);
    const p = act(s, { type: 'mini', places: [4, 1, 2, 3] }).state;
    eq(p.power.player, 0);
    ok(['most', 'sod', 'kljuc'].every(k => legal(p).some(a => a.kind === k)));
  });
  test('sod drži en krog', () => {
    let s = act(at({ phase: 'mini' }), { type: 'mini', places: [4, 1, 2, 3] }).state;
    s = act(s, legal(s).find(a => a.kind === 'sod')).state;
    ok(s.barrel && s.round === 2);
    s.phase = 'mini';
    s = act(s, { type: 'mini', places: [4, 1, 2, 3] }).state;
    s = act(s, legal(s).find(a => a.kind === 'kljuc')).state;
    eq(s.barrel, null);
  });
  test('zamenjava stolov, žeparji, šestica', () => {
    let s = at({ phase: 'mini', rule: 'stoli' }, { pos: 7 });
    s.players[3].pos = 12;
    s = act(s, { type: 'mini', places: [1, 2, 3, 4] }).state;
    eq([s.players[0].pos, s.players[3].pos], [12, 7]);
    s = at({ rule: 'zeparji', chest: 12 }, { pos: 0 });
    s.players[1].pos = 1;
    s = act(s, { type: 'roll' }).state;
    eq(s.players[1].coins, 3);
  });
  test('neveljavne akcije se zavrnejo', () => {
    for (const a of [{ type: 'path', to: 4 }, { type: 'bet', offer: 'ne' }]) { let e; try { act(at({}), a); } catch (x) { e = x; } ok(e, a.type); }
  });
  test('mesta: izenačeni si mesto delijo', () => eq(placesOf([30, 10, 30, 0]), [1, 3, 1, 4]));
  test('200 partij z boti: konec, cekini nikoli pod 0, isto seme isti izid', () => {
    for (let i = 0; i < 200; i++) {
      const { s } = playGame('t' + i, st => { ok(st.players.every(p => p.coins >= 0 && p.keys >= 0 && Number.isInteger(p.coins)), 'cekini'); ok(st.phase === 'mini' || st.phase === 'end' || legal(st).length > 0, 'brez izbire v ' + st.phase); });
      ok(standings(s).includes(1));
    }
    eq(playGame('a').s, playGame('a').s);
  });
  test('vragova pravila se v partiji ne ponovijo', () => { const { log } = playGame('r'); const r = log.filter(e => e.type === 'rule').map(e => e.rule); eq([r.length, new Set(r).size], [5, 5]); ok(r.every(k => RULES[k])); });
  test('točenje: točke, čez rob, čas do črte', () => {
    const p = { speed: 0.3, accel: 0.1, target: 0.8 };
    eq([pourScore(p, 0.8), pourScore(p, 1.01), pourScore(p, 0.2)], [100, 0, 0]);
    ok(Math.abs(level(p, timeTo(p, 0.8)) - 0.8) < 1e-9);
  });
  test('na zdravje: prvi 3, prenagljen −1, zamudnik 0', () => eq(callPoints([300, -1, 250, Infinity]), [2, -1, 3, 0]));
  test('pladenj: sunek premakne, prešibek in prehiter se ne štejeta', () => {
    const w = createTray(4, rng('p'));
    ok(!shove(w, 0, 0.01, 0) && shove(w, 0, 1, 0) && !shove(w, 0, 1, 0));
    const x = w.mugs[0].x;
    stepTray(w);
    ok(w.mugs[0].x > x);
  });
  test('pladenj: konča se v času in da veljavna mesta', () => {
    for (let i = 0; i < 40; i++) { const w = playTray(rng('w' + i), [0.5, 0.5, 0.5, 0.5]); ok(w.t <= 40 + DT * 2); const pl = placesOf(trayScores(w)); eq(pl.filter(v => v === 1).length, 1); ok(w.mugs.every(m => Number.isFinite(m.x))); }
  });
  return out;
}
