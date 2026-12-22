/* Optikova hiša (prototip) — testi pravil in reševalnika. Zagon: node prototypes/optikova-hisa/tests/run-node.mjs */
import { ANIMALS, LENSES, NEEDS, ORDER, STEPS, clockText, hintsFor, rowCode, vary } from '../rules/puzzles.js';
import { PAUSE_MS, applyAction, inventory, makeRoom, stage } from '../rules/room.js';
import { candidates, solve } from '../rules/solver.js';

const eq = (a, b, m) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error(`${m || 'razlika'}: ${x} ≠ ${y}`); };
const ok = (v, m) => { if (!v) throw new Error(m || 'ni res'); };
const SEEDS = Array.from({ length: 500 }, (_, i) => (i % 2 ? i : `s${i}`));
const each = f => SEEDS.forEach(seed => { try { f(vary(seed), seed); } catch (e) { throw new Error(`seme ${seed}: ${e.message}`); } });
const without = l => LENSES.filter(x => x !== l);
const run = (s, list) => list.reduce((x, a) => applyAction(x, a).state, s);
const types = r => r.events.map(e => e.t);
const plan = s => solve(s.data, s.drawer.wheels);
const upTo = (s, t) => { const p = plan(s); return run(s, p.slice(0, p.findIndex(a => a.t === t) + 1)); };
const freeze = o => { Object.values(o).forEach(v => v && typeof v === 'object' && freeze(v)); return Object.freeze(o); };

const T = {
  'vse leče: natanko ena rešitev, ta odpre ključavnico in pripelje do izhoda'() {
    each((d, seed) => {
      for (const id of ORDER) eq(candidates(id, d).length, 1, id);
      let s = makeRoom(seed);
      const solved = [];
      for (const a of plan(s)) { const r = applyAction(s, a); s = r.state; solved.push(...r.events.filter(e => e.t === 'solved').map(e => e.id)); }
      eq(solved, ORDER); eq(stage(s), 'konec');
    });
  },
  'vsaka potrebna leča je nujna, ostale niso'() {
    each(d => {
      for (const id of ORDER) for (const l of LENSES) {
        const n = candidates(id, d, without(l)).length;
        ok(NEEDS[id].includes(l) ? n > 1 : n === 1, `${id} brez ${l}: ${n}`);
      }
    });
  },
  'število možnih rešitev brez leče'() {
    each(d => {
      const n = (id, l) => candidates(id, d, without(l)).length;
      eq(n('predal', 'toplota'), 5, 'predal/toplota'); eq(n('predal', 'uv'), 24, 'predal/uv');
      ok(n('ura', 'rentgen') >= 2, 'ura/rentgen'); eq(n('ura', 'preteklost'), 144, 'ura/preteklost');
      eq(n('sef', 'toplota'), 15, 'sef/toplota'); ok(n('sef', 'uv') > 1, 'sef/uv');
      eq(n('sef', 'rentgen'), 5, 'sef/rentgen'); eq(n('sef', 'preteklost'), 24, 'sef/preteklost');
    });
  },
  'podatki: ure, žica, vrstice, slike'() {
    each(d => {
      const { chart: c, clock: k, safe: f } = d;
      eq(new Set([...k.times, k.stopped]).size, 4, 'časi'); ok(k.wire !== k.now && k.wire >= 0 && k.wire < 3, 'žica do današnje ure');
      eq(new Set(c.rows.map((r, i) => rowCode(r, c.nums[i]))).size, 5, 'rešitve vrstic');
      ok(c.rows.every(r => new Set(r).size === 4 && r.every(x => c.wheel.includes(x))), 'črke');
      ok(!/[AEIOUR]/.test(c.wheel.join('')), 'iz črk bi lahko nastala beseda');
      eq(new Set(f.animals).size, 9); eq(new Set(f.pics).size, 7); eq(f.hot.length, 5);
      ok(f.hot.includes(f.bell), 'zvonec ni topel'); ok(f.hot.every(i => f.pics.includes(f.animals[i])), 'topla žival ni na sliki');
      ok(f.pics.every(a => f.animals.includes(a)), 'slika brez tipke');
    });
  },
  'raznolikost: semena spremenijo vse podatke'() {
    const seen = f => new Set(SEEDS.map(s => JSON.stringify(f(vary(s))))).size;
    eq(seen(d => d.chart.hotRow), 5); eq(seen(d => d.clock.wire), 3); eq(seen(d => d.clock.now), 3); eq(seen(d => d.safe.bell), 9);
    ok(seen(d => candidates('predal', d)) > 450); ok(seen(d => candidates('ura', d)) > 80); ok(seen(d => candidates('sef', d)) > 400);
  },
  'vrstni red: sef šele po uri, ura šele z ročico, vrata šele s ključem'() {
    const s = makeRoom(1), p = plan(s), keys = p.filter(a => a.t === 'key');
    eq(run(s, keys), s, 'sef pred uro');
    for (const a of [{ t: 'setTime', time: 5 }, { t: 'start', at: 0 }, { t: 'insertCrank' }]) {
      const r = applyAction(s, a); eq(r.state, s); eq(types(r), ['missing']);
    }
    const d = upTo(s, 'pull'); ok(d.drawer.open); eq(types(applyAction(d, { t: 'start', at: 0 })), ['missing'], 'ročica je še v predalu');
    for (const x of [s, d, upTo(s, 'start')]) {
      eq(types(applyAction(x, { t: 'unlock' })), ['missing']); ok(!run(x, [{ t: 'unlock' }, { t: 'openDoor' }]).door.open);
      eq(run(x, [{ t: 'takeKey' }]), x, 'ključ iz zaprtega sefa');
    }
    eq(run(s, [{ t: 'takeCrank' }]), s, 'ročica iz zaprtega predala');
    eq(inventory(upTo(s, 'takeCrank')), ['rocica']); eq(inventory(upTo(s, 'takeKey')), ['kljuc']); eq(inventory(upTo(s, 'unlock')), []);
  },
  'zvonec pobriše vnos in ne šteje kot napačen poskus'() {
    const s = upTo(makeRoom(2), 'start'), b = s.data.safe.bell, k = candidates('sef', s.data)[0];
    const x = run(s, [{ t: 'key', k: k[0], at: 0 }, { t: 'key', k: k[1], at: 0 }]); eq(x.safe.input, k.slice(0, 2));
    const r = applyAction(x, { t: 'key', k: b, at: 0 }); eq(types(r), ['key', 'bell']); eq(r.state, s);
  },
  'napačna šifra ne spremeni ničesar drugega'() {
    const s = upTo(makeRoom(3), 'start'), k = [...candidates('sef', s.data)[0]].reverse();
    const x = run(s, k.map(n => ({ t: 'key', k: n, at: 0 }))); eq(x.fails.sef, 1); x.fails.sef = 0; eq(x, s);
    const p = makeRoom(3), y = run(p, [{ t: 'pull', at: 0 }]); eq(y.fails.predal, 1); y.fails.predal = 0; eq(y, p);
  },
  'premor po treh napačnih zapored'() {
    let s = makeRoom(4), r;
    for (let i = 0; i < 3; i++) { r = applyAction(s, { t: 'pull', at: 1000 }); s = r.state; }
    eq(types(r), ['wrong', 'pause']); eq(s.until.predal, 1000 + PAUSE_MS);
    const good = plan(s).slice(0, 5).map(a => (a.t === 'pull' ? { ...a, at: 1000 + PAUSE_MS - 1 } : a));
    const early = run(s, good); ok(!early.drawer.open, 'odprto med premorom'); eq(early.fails.predal, 0);
    ok(applyAction(early, { t: 'pull', at: 1000 + PAUSE_MS }).state.drawer.open, 'po premoru');
  },
  'kolesca in čas se zavrtijo naokrog'() {
    const s = makeRoom(5), w = s.drawer.wheels[1];
    eq(run(s, Array(10).fill({ t: 'wheel', i: 1, d: 1 })).drawer.wheels[1], w); eq(run(s, [{ t: 'wheel', i: 1, d: -10 }]).drawer.wheels[1], w);
    const u = upTo(s, 'insertCrank'); eq(run(u, [{ t: 'setTime', time: -1 }]).clock.time, STEPS - 1); eq(run(u, [{ t: 'setTime', time: STEPS }]).clock.time, 0);
    eq(clockText(0), '12:00'); eq(clockText(STEPS - 1), '11:55'); eq(clockText(54), '4:30');
  },
  'namigi: trije na uganko, zadnji pove rešitev'() {
    each((d, seed) => {
      for (const id of [...ORDER, 'vrata']) eq(hintsFor(id, d).filter(t => t && !/undefined|NaN/.test(t)).length, 3, id);
      ok(hintsFor('predal', d)[2].includes([...candidates('predal', d)[0]].join(' – ')));
      ok(hintsFor('ura', d)[2].includes(clockText(candidates('ura', d)[0])));
      const names = candidates('sef', d)[0].map(k => ANIMALS[d.safe.animals[k]]).join(', '); ok(hintsFor('sef', d)[2].includes(names), String(seed));
    });
    let s = makeRoom(1); for (let i = 0; i < 5; i++) s = applyAction(s, { t: 'hint' }).state; eq(s.hints.predal, 3);
  },
  'isto seme je ista soba; vhod se ne spremeni; stanje preživi JSON'() {
    for (const seed of [1, 'abc', 77]) {
      eq(makeRoom(seed), makeRoom(seed));
      let a = freeze(makeRoom(seed)), b = JSON.parse(JSON.stringify(a));
      for (const x of plan(a)) { a = freeze(applyAction(a, x).state); b = JSON.parse(JSON.stringify(applyAction(b, x).state)); eq(a, b); }
    }
    ok(JSON.stringify(vary(1)) !== JSON.stringify(vary(2)));
    const s = makeRoom(1); eq(applyAction(s, { t: 'toString' }), { state: s, events: [] }); eq(applyAction(s, { t: 'ni' }).state, s);
  },
};

export async function runAll(read) {
  T['meja: rules/ brez DOM, časa, naključja in prikaza'] = async () => {
    for (const f of ['rules/puzzles.js', 'rules/room.js', 'rules/solver.js']) {
      const m = (await read(f)).match(/\b(document|window|Date|setTimeout|setInterval|requestAnimationFrame|performance)\b|Math\.random|from '[^']*view\//);
      ok(!m, `${f}: ${m && m[0]}`);
    }
  };
  const out = [];
  for (const [name, f] of Object.entries(T)) { try { await f(); out.push({ name }); } catch (e) { out.push({ name, error: e.message }); } }
  return out;
}
