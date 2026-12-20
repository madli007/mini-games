/* Testi 2v2 Arkane (prompts/77 §1): vrstni red, skupna vitalnost, prvi krog, zaščita soigralca, vrstni red odzivov,
   predaja/prazen deck, bot v ekipi, commit-reveal s štirimi sedeži (ljudje + boti, prenos voznika). */
import { createGame, legalActions, applyAction, viewFor, wonBy, RULES_2V2, TEAMS_2V2, attackTargets, isLegal } from '../games/arkana/engine/game.js';
import { chooseAction } from '../games/arkana/bot/bot.js';
import { rngFrom } from '../games/arkana/engine/rng.js';
import { PRESETS } from '../games/arkana/decks/presets.js';
import { canMulligan } from '../games/arkana/ui/board.js';
import { DuelClient, newMatch } from '../games/arkana/online/duel-client.js';

const FILL = Array(30).fill('vitez-svetle-sulice');
/** Prizor za 4 igralce. spec[p] = { f: [[id, pos?, down?]], s: [id], h: [id], g: [id] } */
function scene(spec, { active = 0, turn = 9, phase = 'glavna', rules = {} } = {}) {
  const ids = x => [...(x.f || []).map(y => y[0]), ...(x.s || []), ...(x.h || []), ...(x.g || [])];
  const s = createGame({ seed: 'x', players: spec.map((x, i) => ({ deck: [...ids(x), ...FILL], name: 'P' + i })), rules: { ...RULES_2V2, hand: 0, ...rules } });
  const N = {};
  spec.forEach((x, p) => {
    const P = s.players[p];
    const take = id => { const i = P.deck.findIndex(u => s.cards[u].id === id); const u = P.deck.splice(i, 1)[0]; N[p + ':' + id] = u; return u; };
    (x.f || []).forEach(([id, pos = 'atk', down = false], i) => { P.field[i] = { uid: take(id), pos, down, turn: 1, att: false, moved: false, mods: [], stun: 0 }; });
    (x.s || []).forEach((id, i) => { P.spells[i] = { uid: take(id), down: true, turn: 1 }; });
    P.hand = (x.h || []).map(take);
    P.pozaba = (x.g || []).map(take);
    P.mull = 0;
  });
  Object.assign(s, { turn, active, phase, first: 0 });
  return { s, N };
}
const act = (s, a) => applyAction(s, a).state;

function botGame(decks, seed, levels) {
  let s = createGame({ seed, players: decks.map((d, i) => ({ deck: d, name: 'P' + i })), rules: RULES_2V2 });
  const r = decks.map((_, i) => rngFrom(seed + i));
  const order = [];
  let n = 0, early = false;
  for (; s.winner == null && n < 3000; n++) {
    const p = [0, 1, 2, 3].find(q => legalActions(s, q).length);
    const a = chooseAction(viewFor(s, p), p, levels[p], r[p]);
    if (a.type === 'attack' && s.turn <= 4) early = true;
    const t = s.turn;
    s = act(s, a);
    if (s.turn !== t) order.push(s.active);
    if (s.players[0].vit !== s.players[2].vit || s.players[1].vit !== s.players[3].vit) throw new Error('vitalnost ekipe ni skupna');
  }
  return { s, n, order, early };
}

function memServer() {
  const S = { state: null, version: 0, subs: [] };
  return { S, transport: id => ({
    async get() { await null; return { state: JSON.parse(JSON.stringify(S.state)), version: S.version }; },
    async set(state, exp) {
      await null;
      if (exp != null && exp !== S.version) throw Object.assign(new Error('konflikt'), { code: 'version_conflict' });
      S.state = JSON.parse(JSON.stringify(state)); const v = ++S.version, st = S.state;
      for (const x of S.subs) if (x.id !== id) setTimeout(() => x.cb(JSON.parse(JSON.stringify(st)), v), 0);
      return v;
    },
  }) };
}
const memStore = () => { const m = new Map(); return { load: (k, d) => (m.has(k) ? JSON.parse(m.get(k)) : d), save: (k, v) => m.set(k, JSON.stringify(v)) }; };

/** Tekma 2v2 v pomnilniku; bots = sedeži botov; dropDriverAt = po toliko potezah voznik odide (prevzame drugi človek). */
async function proto(bots, { dropDriverAt = null } = {}) {
  const srv = memServer(), seats = [0, 1, 2, 3].map(p => (bots.includes(p) ? 'bot:' + p : 'u' + p));
  srv.S.state = newMatch({ id: 't' + bots.join(''), seats, names: seats, cfg: { vit: 4000, time: 0 }, bots: seats.map((_, p) => (bots.includes(p) ? { level: 'vajenec', deck: PRESETS[p].list } : null)) });
  srv.S.version = 1;
  const humans = [0, 1, 2, 3].filter(p => !bots.includes(p));
  let gone = null;
  const C = humans.map(me => new DuelClient({ transport: srv.transport(me), me, store: memStore(), hooks: { isDriver: c => c.me === humans.find(h => h !== gone) } }));
  C.forEach((c, i) => srv.S.subs.push({ id: humans[i], cb: (st, v) => c.ingest(st, v) }));
  await Promise.all(C.map(c => c.start()));
  C.forEach(c => c.setDeck(PRESETS[(c.me + 1) % 6].list));
  const rng = { s: 5 };
  let leaks = 0;
  for (let it = 0; it < 9000; it++) {
    await new Promise(r => setTimeout(r, 0));
    await Promise.all(C.map(c => c.idle()));
    if (C.every(c => c.M.done)) break;
    for (const c of C) {
      if (dropDriverAt != null && gone == null && c.G?.log.length > dropDriverAt) gone = humans[0];
      const s = c.state;
      if (!s || s.winner != null || c.G.pend || c.G.log.length !== c.applied) continue;
      for (const p of humans) if (p !== c.me) for (const u of s.players[p].hand) if (!s.cards[u].pub && s.cards[u].id) leaks++;
      if (await c.botMove((v, p, b) => chooseAction(v, p, b.level, rng))) continue;
      if (legalActions(s, c.me).length) await c.submit(chooseAction(viewFor(s, c.me), c.me, 'vajenec', rng));
    }
  }
  return { M: srv.S.state, leaks };
}

export function arkana2v2Tests(test, { eq, ok }) {
  test('arkana 2v2: boti odigrajo dvoboj — vrstni red A1 → B1 → A2 → B2, skupna vitalnost, v prvem krogu ni napadov', () => {
    let turns = 0;
    for (let g = 0; g < 4; g++) {
      const r = botGame([0, 1, 2, 3].map(i => PRESETS[(i + g) % 6].list), 'g' + g, ['vesc', 'vesc', 'vajenec', 'vesc']);
      ok(r.s.winner != null, 'konča se');
      r.order.forEach((p, i) => { if (i) eq(p, (r.order[i - 1] + 1) % 4, 'vrstni red'); });
      ok(!r.early, 'v prvem krogu ni napada');
      eq(wonBy(r.s, 0), wonBy(r.s, 2)); ok(wonBy(r.s, 0) !== wonBy(r.s, 1));
      turns += r.s.turn;
    }
    return `povprečno ${turns / 4} potez`;
  });
  test('arkana 2v2: prvi krog brez boja, nato napad na polje kateregakoli nasprotnika; Straža velja le za svoje polje', () => {
    const spec = [{ f: [['medved-s-sneznika']] }, { f: [['kamniti-moz', 'def'], ['lastovka']] }, {}, { f: [['danica']] }];
    const { s } = scene(spec, { turn: 4 });
    ok(!legalActions(s, 0).some(a => a.type === 'battle'), 'poteza 4 še brez boja');
    const { s: s2, N } = scene(spec, { turn: 5 });
    const b = act(s2, { type: 'battle', p: 0 });
    const t = attackTargets(b, 0, N['0:medved-s-sneznika']);
    eq(t.map(x => x.target).sort(), [N['1:kamniti-moz'], N['3:danica']].sort(), 'Straža ščiti svoje polje, drugo polje je odprto');
    ok(!isLegal(b, { type: 'attack', p: 0, uid: N['0:medved-s-sneznika'], target: 'direct', tp: 2 }), 'soigralca ni mogoče napasti');
  });
  test('arkana 2v2: škoda in zdravljenje veljata za ekipo; vitalnost 0 konča dvoboj za oba', () => {
    const { s, N } = scene([{ f: [['medved-s-sneznika']], h: ['studenec-zivljenja'] }, {}, {}, { f: [['danica']] }]);
    let x = act(s, { type: 'cast', p: 0, uid: N['0:studenec-zivljenja'] });
    eq([x.players[0].vit, x.players[2].vit], [7000, 7000]);
    x = act(x, { type: 'battle', p: 0 });
    x = act(x, { type: 'attack', p: 0, uid: N['0:medved-s-sneznika'], target: 'direct', tp: 1 });
    eq([x.players[1].vit, x.players[3].vit], [4200, 4200]);
    const y = scene([{ f: [['medved-s-sneznika']] }, {}, {}, {}], { phase: 'boj', rules: { vit: 1800 } });
    const e = act(y.s, { type: 'attack', p: 0, uid: y.N['0:medved-s-sneznika'], target: 'direct', tp: 3 });
    ok(e.winner === 0 && e.players[1].out && e.players[3].out && !e.players[2].out);
    ok(wonBy(e, 2) && !wonBy(e, 3));
  });
  test('arkana 2v2: zanka in hitri urok ščitita soigralca, odziv dobijo nasprotniki po vrsti', () => {
    // P0 napade P1; P3 (soigralec P1) ima zanko, P1 ima hitri urok
    const { s, N } = scene([{ f: [['medved-s-sneznika']] }, { f: [['danica']], s: ['jutranja-megla'] }, { s: ['kamniti-zid'] }, { s: ['kamniti-zid'] }], { phase: 'boj' });
    let x = act(s, { type: 'attack', p: 0, uid: N['0:medved-s-sneznika'], target: N['1:danica'], tp: 1 });
    eq(x.window.p, 1, 'prvi po vrsti je P1');
    x = act(x, { type: 'pass', p: 1 });
    eq(x.window.p, 3, 'nato soigralec; P2 (ekipa napadalca) ne dobi okna');
    ok(legalActions(x, 3).some(a => a.type === 'respond'));
    x = act(x, { type: 'respond', p: 3, uid: N['3:kamniti-zid'] });
    eq(x.players[1].vit, 6000, 'napad je ustavljen');
    ok(x.players[1].field[0], 'Danica preživi');
    // hitri urok na soigralčevo bitje
    const z = scene([{ f: [['medved-s-sneznika']] }, { f: [['danica', 'def']] }, {}, { s: ['jutranja-megla'] }], { phase: 'boj' });
    let w = act(z.s, { type: 'attack', p: 0, uid: z.N['0:medved-s-sneznika'], target: z.N['1:danica'], tp: 1 });
    w = act(w, { type: 'respond', p: 3, uid: z.N['3:jutranja-megla'], target: z.N['1:danica'] });
    ok(w.players[1].field[0], '+800 OBR reši soigralčevo bitje');
    // oba »Naprej« → napad se razreši
    let v = act(s, { type: 'attack', p: 0, uid: N['0:medved-s-sneznika'], target: N['1:danica'], tp: 1 });
    v = act(act(v, { type: 'pass', p: 1 }), { type: 'pass', p: 3 });
    ok(!v.players[1].field[0] && v.players[3].vit === 5300);
  });
  test('arkana 2v2: »tvoja« roka, deck in Pozaba so lastni; soigralčeve roke ne vidiš', () => {
    const { s, N } = scene([{ h: ['triglavska-roza'], g: ['danica'] }, {}, { g: ['lastovka'], h: ['iskrica'] }, {}]);
    const t = legalActions(s, 0).filter(a => a.type === 'cast').map(a => a.target);
    eq(t, [N['0:danica']]);
    const v = viewFor(s, 0);
    eq(v.players[2].hand.length, 1); eq(v.cards[v.players[2].hand[0]].id, null);
  });
  test('arkana 2v2: predaja ali prazen deck enega člana je poraz ekipe', () => {
    const { s } = scene([{}, {}, {}, {}]);
    const c = act(s, { type: 'concede', p: 3 });
    ok(wonBy(c, 0) && wonBy(c, 2)); eq(c.reason, 'concede');
    s.players[1].deck = [];
    const d = act(s, { type: 'end', p: 0 });
    ok(d.reason === 'deck' && wonBy(d, 0));
    eq(TEAMS_2V2, [0, 1, 0, 1]);
  });
  test('arkana dvoboj: protokol 2v2 — 2 človeka + 2 bota, voznik sredi igre odide, vse preverjeno', async () => {
    const a = await proto([1, 3], { dropDriverAt: 20 });
    ok(a.M.done && !a.M.done.invalid, JSON.stringify(a.M.done));
    ok(a.M.games[0].verdict.every(v => v === 'ok')); eq(a.leaks, 0);
    ok(a.M.done.w === 0 || a.M.done.w === 1);
    return `${a.M.games[0].log.length} potez, ${Math.round(JSON.stringify(a.M).length / 1024)} KB`;
  });
  test('arkana 2v2: izbira začetne roke velja, tudi če jo medtem potrdi kdo drug', () => {
    const s = createGame({ seed: 'm', players: [0, 1, 2, 3].map(i => ({ deck: FILL, name: 'P' + i })), rules: RULES_2V2 });
    const hand = s.players[0].hand;
    const s2 = act(act(s, { type: 'mulligan', p: 2, idx: [] }), { type: 'mulligan', p: 3, idx: [0, 1] });
    ok(s2 !== s && canMulligan(s2, 0, hand));
    ok(!canMulligan(act(s2, { type: 'mulligan', p: 0, idx: [] }), 0, hand), 'že potrjena roka');
  });
  test('arkana dvoboj: protokol 2v2 — 4 ljudje, skupno seme iz štirih prispevkov, brez uhajanja rok', async () => {
    const a = await proto([]);
    ok(a.M.done && !a.M.done.invalid, JSON.stringify(a.M.done)); eq(a.leaks, 0);
    ok(a.M.games[0].verdict.every(v => v === 'ok'));
    return `${a.M.games[0].log.length} potez, ${Math.round(JSON.stringify(a.M).length / 1024)} KB`;
  });
}
