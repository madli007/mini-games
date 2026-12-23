// Testi: Vražja gostilna, nagrade huba — kaj odda končana partija, natanko enkrat (osvežitev, prenos hosta, vrnitev), dosežki, naloge in slike z rezervo.
import { autoGame } from '../games/vrazja-gostilna/engine/auto.js';
import { GUESTS } from '../games/vrazja-gostilna/engine/bots.js';
import { ITEMS } from '../games/vrazja-gostilna/engine/items.js';
import { LOGIC } from '../games/vrazja-gostilna/engine/minis.js';
import { SHORT_GAME, standings } from '../games/vrazja-gostilna/engine/game.js';
import { nightOf } from '../games/vrazja-gostilna/engine/runda.js';
import { DOZEN, XP, addStats, bestMini, checkStats, createRewards, lastMinute, marks, paidKey, rewardOf, soleMug, statKey, xpOf } from '../games/vrazja-gostilna/rewards.js';
import { FACE } from '../games/vrazja-gostilna/view/devil.js';
import { PREDMETI, VRAG } from '../games/vrazja-gostilna/art/opisi.js';
import { picHTML, picUrl } from '../games/vrazja-gostilna/art/pictures.js';
import { def as achDef, gameAch } from '../shared/achievements.js';
import { gameEvents } from '../shared/quests.js';
import { merge } from '../shared/progress.js';
import { world } from './vrazja-gostilna-net.js';

const GAME = 'vrazja-gostilna', copy = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const fakeStore = () => { const m = new Map(); return { load: (k, d) => (m.has(k) ? copy(m.get(k)) : d), save: (k, v) => { m.set(k, copy(v)); } }; };
const fakeHub = (userId = 'jaz') => { const calls = [], hub = { calls, userId, device: false, guest: false }; for (const n of ['awardXp', 'reportGame', 'reportEvent', 'unlock']) hub[n] = async (...a) => { calls.push([n, ...a]); }; return hub; };
const count = (hub, name) => hub.calls.filter(c => c[0] === name).length;
/** Končano stanje, ki ga test po potrebi popravi. */
const ended = (n = 4, seed = 'n', rounds) => autoGame({ seed, players: GUESTS.slice(0, n), rounds, places: s => s.players.map((_, i) => i + 1) }).s;
const winner = s => standings(s).indexOf(1), loser = s => standings(s).findIndex(p => p > 1);

export function vrazjaGostilnaNagradeTests(test, { eq, ok }) {
  const T = (name, f) => test('vrazja-gostilna nagrade: ' + name, f);

  T('XP in oddaja: boti niso igralci, kratka partija polovico, nedokončana in preizkusna nič', () => {
    const s = ended(), w = winner(s), l = loser(s), of = (o, name) => rewardOf({ state: s, stats: {}, ...o }).find(c => c[0] === name)[1];
    eq([of({ seat: l, people: 1 }, 'awardXp'), of({ seat: w, people: 1 }, 'awardXp'), of({ seat: w, people: 3 }, 'awardXp')], [XP.game, XP.game + XP.bots, XP.game + XP.people]);
    eq(of({ seat: w, people: 1 }, 'reportGame'), { won: true, players: 1, score: s.players[w].keys });
    ok(!gameEvents({ game: GAME, ...of({ seat: w, people: 1 }, 'reportGame') }).some(e => ['win', 'mp', 'party'].includes(e.name)), 'zmaga proti botom ni zmaga v družbi');
    ok(gameEvents({ game: GAME, ...of({ seat: w, people: 2 }, 'reportGame') }).some(e => e.name === 'win'));
    eq(xpOf({ won: true, people: 2, rounds: SHORT_GAME }), 50);
    eq(rewardOf({ state: { ...s, phase: 'roll' }, seat: 0, people: 1 }), null); eq(rewardOf({ state: s, seat: -1, people: 1 }), null); eq(rewardOf({ state: { ...s, rounds: 1 }, seat: 0, people: 1 }), null);
  });
  T('natanko enkrat: ponovljen zapis, osvežitev pred izplačilom in med klici', async () => {
    const hub = fakeHub(), store = fakeStore(), o = { key: 'g1', state: ended(), seat: 0, people: 2 }, make = h => createRewards({ hub: h, store, live: () => true });
    const A = make(hub);
    ok(A.note(o) > 0); eq(A.note(o), 0); eq(hub.calls, [], 'pred izidom nič');
    const B = make(hub); eq(B.note(o), 0, 'po osvežitvi'); await B.pay(); await A.pay(); await B.pay();
    eq([count(hub, 'awardXp'), count(hub, 'reportGame'), B.stats().partije], [1, 1, 1]);
    const h2 = fakeHub(); h2.awardXp = (...a) => { h2.calls.push(['awardXp', ...a]); return new Promise(() => {}); };
    const C = make(h2); C.note({ ...o, key: 'g2' }); C.pay(); await new Promise(r => setTimeout(r, 5));
    const h3 = fakeHub(); await make(h3).pay(); eq([count(h2, 'awardXp'), count(h3, 'awardXp'), count(h3, 'reportGame')], [1, 0, 1]);
    const other = fakeHub('drug'); eq(createRewards({ hub: other, store, live: () => true }).note(o) > 0, true, 'drug igralec v istem brskalniku');
  });
  T('soba: host odide, igralec se vrne; vsak človek odda enkrat, vsi z istim izidom', async () => {
    for (let i = 0; i < 6; i++) {
      const W = world({ seed: 'nagrade' + i, people: 3, size: 4, rounds: SHORT_GAME }), hubs = {}, R = {}, stores = {};
      const boot = u => { stores[u] ??= fakeStore(); hubs[u] ??= fakeHub(u); R[u] = createRewards({ hub: hubs[u], store: stores[u], live: () => true }); };
      ['u0', 'u1', 'u2'].forEach(boot);
      const settle = () => { for (const [u, { node: n }] of W.nodes) if (n.state?.phase === 'end' && n.seat >= 0) R[u].note({ key: n.gid, state: n.state, seat: n.seat, people: n.roster.filter(([id, away], k) => id && (k === n.seat || !away)).length }); };
      W.run(() => W.nodes.get('u1').node.seq > 10 + i * 5); W.drop('u0', i % 2 === 0);
      ok(W.run(() => { settle(); return W.ended(); }), 'konec'); settle();
      boot('u2'); W.drop('u2'); W.add('u2', { back: true }); W.run(() => W.nodes.get('u2').node.state, 20000); settle();
      for (const u of ['u0', 'u1', 'u2']) await R[u].pay();
      eq(['u0', 'u1', 'u2'].map(u => count(hubs[u], 'reportGame')), [0, 1, 1]);
      eq(hubs.u1.calls.find(c => c[0] === 'reportGame')[1].players, 2, 'kdor je odšel, ne šteje');
    }
  });
  T('TV, gost, neobjavljena igra ne oddajo in ne shranijo ničesar', async () => {
    for (const [live, more] of [[false, {}], [true, { device: true }], [true, { guest: true }]]) {
      const hub = Object.assign(fakeHub(), more), store = fakeStore(), R = createRewards({ hub, store, live: () => live });
      eq(R.note({ key: 'x', state: ended(), seat: 0, people: 2 }), 0); await R.pay(); await R.mini({ id: 'vrc', res: Array(5).fill([1, 2]) }, 0);
      eq([hub.calls, store.load(paidKey('jaz'), null), store.load(statKey('jaz'), null)], [[], null, null]);
    }
  });
  T('dosežki: vsi v katalogu, vsi dosegljivi, vsaj dva skrita', () => {
    const all = gameAch(GAME, { hidden: true }), s = ended(8), w = winner(s), p = s.players[w], got = new Set(['sam-vrc', 'zadnji-hip']), take = (fix, people = 1, stats = {}) => { const c = structuredClone(s); Object.assign(c.players[w], fix); c.minis[0] = 'misi'; for (const [k, yes] of Object.entries(marks(c, w, people, stats))) if (yes) got.add(k); };
    eq(Object.keys(marks(s, w, 1)).concat('sam-vrc', 'zadnji-hip').sort(), all.map(a => a.key).sort());
    take({ buys: [], tops: [], loan: false, keys: p.keys + 1 }); ok(got.has('drobni-tisk') && !got.has('prvi-kljuc') && !got.has('macka') && !got.has('dolznik'));
    take({ buys: [2, 3], tops: [-1] }); ok(got.has('prvi-kljuc') && !got.has('dva-kljuca') && !got.has('macka'), 'miš ni mačka');
    take({ buys: [2, 2], tops: [1], loan: true }, 2, Object.fromEntries(Object.keys(LOGIC).map(id => ['m-' + id, 1])));
    const many = k => marks(s, w, 1, Object.fromEntries(Object.keys(LOGIC).slice(-k).map(id => ['m-' + id, 1]))); eq([5, 6, 11, 12].map(k => [many(k)['vse-mini'], many(k).dvanajst]), [[false, false], [true, false], [true, false], [true, true]], 'šest in dvanajst različnih:'); eq(DOZEN, 12);
    eq([...got].sort(), all.map(a => a.key).sort()); ok(all.filter(a => a.hidden).length >= 2 && all.length >= 8 && all.length <= 12);
    for (const k of got) ok(achDef(GAME, k), k);
    const m = (res, id = 'vrc') => soleMug({ id, res }, 0), five = Array(5).fill([3, 1, 1]);
    const hip = (gaps, id = 'runda') => lastMinute({ id, seed: 'h', res: gaps.map((g, i) => [g == null ? -1 : nightOf('h', i).slam - g, 500]) }, 0);
    eq([hip([1, 1000, 600, null]), hip([200, 1001, 600, null]), hip([0, 300, 300, null]), hip([200, 300, 300]), hip([200, 300, 300, 5], 'pivo')], [true, false, false, false, false], 'zadnja sekunda:');
    eq([m(five), m([...five.slice(1), [1, 1, 2]]), m([...five.slice(1), [0, 1, 2]]), m([...five.slice(1), [null, 1, 2]]), m(five.slice(1)), m(five, 'pivo')], [true, false, false, false, false, false]);
  });
  T('stanje beleži dobljene mini igre, nakupe in posojilo; ujema se z dogodki', () => {
    let loans = 0, crowd = 0;
    for (let i = 0; i < 40; i++) {
      const n = 2 + i % 7, { s, log } = autoGame({ seed: 'zapis' + i, players: GUESTS.slice(0, n) });
      s.players.forEach((p, j) => {
        eq(p.buys.length, log.filter(e => e.type === 'key' && e.player === j).length); eq(p.tops.filter(r => r > 0).length, p.wins);
        eq(p.loan, log.some(e => e.type === 'bet' && e.offer === 'posojilo' && e.player === j)); loans += p.loan; crowd += p.tops.some(r => r < 0);
        ok(p.tops.every(r => r > 0 || ['misi', 'sodi'].includes(s.minis[-r - 1])));
      });
    }
    ok(loans && crowd, `${loans} ${crowd}`);
  });
  T('statistika: sešteva, zavrne tuj zapis, združi dve napravi', () => {
    const s = ended(), a = addStats(null, s, 0), b = addStats(a, s, 0);
    eq([a.partije, b.partije, b.kljuci || 0], [1, 2, 2 * s.players[0].keys]); eq(bestMini({}), null); eq(bestMini({ 'm-vrc': 2, 'm-klop': 5 }), { id: 'klop', n: 5 });
    eq(checkStats({ partije: 3, zmage: -1, kljuci: 'x', 'm-vrc': 1.5, tuje: 4 }), { partije: 3 }); eq(checkStats({ 'm-cekin': 2, 'm-zdravje': 1, 'm-runda': 3, 'm-<b>': 4 }), { 'm-cekin': 2, 'm-zdravje': 1, 'm-runda': 3 }, 'nove in še neznane mini igre ostanejo:'); eq(checkStats([1]), undefined); eq(checkStats('x'), undefined);
    eq(merge.maxBy({ partije: 3, zmage: 1 }, { partije: 2, kljuci: 4 }), { partije: 3, kljuci: 4, zmage: 1 });
  });
  T('vsaka naloga ima dogodek, ki ga igra res pošlje', ctx => {
    if (!ctx?.games) return 'preskočeno (brez games.json)';
    const g = ctx.games.find(x => x.id === GAME), s = ended(), w = winner(s), sent = new Set();
    Object.assign(s.players[w], { buys: [1], tops: [1] });
    for (const [n, a] of rewardOf({ state: s, seat: w, people: 2, stats: {} })) { if (n === 'reportEvent') sent.add(a); if (n === 'reportGame') gameEvents({ game: GAME, ...a }).forEach(e => sent.add(e.name)); }
    ok(g.quests.length >= 6 && g.quests.length <= 8 && 'emhw'.split('').every(t => g.quests.some(q => q.tier === t)));
    for (const q of g.quests) ok(sent.has(q.event) && q.from, q.id);
  });
  T('slike: opis za vsak izraz in predmet, brez slike rezerva', () => {
    eq(Object.values(FACE).sort(), VRAG.map(v => v.id).sort()); eq(PREDMETI.map(p => p.id), Object.keys(ITEMS));
    eq(picUrl('predmeti', 'ni-ga'), ''); eq(picUrl('vrag', 'toString'), ''); eq(picHTML('predmeti', 'ni-ga', '🧄'), '🧄');
  });
}
