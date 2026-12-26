/* =====================================================================
   Testi: Lane wars (prompts/lane-wars/02) — simulacija, ukazi, pravila dob, spremembe pravil, determinizem in simetrija.
   ===================================================================== */
import { RULES as R, UNITS, TOWERS, SPECIALS, ERAS, G, sec } from '../games/lane-wars/balance.js';
import { createState, step, spawn, hashState, unitDamage, pressure } from '../games/lane-wars/sim.js';
import { check } from '../games/lane-wars/commands.js';
import { createAi, playMatch, specialHits, PERSONAS, LEVELS } from '../games/lane-wars/ai.js';
import { createTally, power, clock } from '../games/lane-wars/stats.js';
import { HINTS } from '../games/lane-wars/hints.js';
import { STYLE } from '../games/lane-wars/fx.js';

const run = (st, n, cmds = () => []) => { const ev = []; for (let i = 0; i < n && !st.over; i++) ev.push(...step(st, cmds(st))); return ev; };
const rich = (opts) => { const st = createState(opts); for (const s of st.sides) { s.gold = 50000 * G; s.xp = 50000 * G; } return st; };
const evolve = (st, side, era) => { while (st.sides[side].era < era) step(st, [{ t: 'evolve', side }]); return st; };
/** Zaporedje ukazov brez AI: psevdonaključno iz semena, tudi neveljavni. */
const noise = (seed) => { let s = seed; const r = (n) => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return (s >>> 8) % n; };
  return (st) => (st.t % 7 ? [] : [0, 1].map((side) => { const E = ERAS[st.sides[side].era], k = r(12);
    return k < 7 ? { t: 'train', side, u: E.units[r(4)] } : k === 7 ? { t: 'tower', side, slot: r(3), k: E.towers[r(2)] } : k === 8 ? { t: 'special', side } : k === 9 ? { t: 'evolve', side } : k === 10 ? { t: 'buySlot', side } : { t: 'cancel', side, slot: r(6) }; })); };

export function laneWarsTests(test, { eq, ok }) {
  test('lane-wars: podatki petih dob', () => {
    eq(ERAS.length, 5); eq(Object.keys(UNITS).length, 20); eq(Object.keys(TOWERS).length, 10); eq(Object.keys(SPECIALS).length, 5);
    ERAS.forEach((e, i) => {
      eq(e.units.length, 4); eq(e.towers.length, 2); ok(SPECIALS[e.special]);
      eq(e.units.filter((u) => UNITS[u].elite).length, 1);
      eq(e.units.slice(0, 3).map((u) => UNITS[u].cls).join(), 'pehota,strelec,oklep');
      ok(e.units.every((u) => UNITS[u].era === i) && e.towers.every((w) => TOWERS[w].era === i));
      ok(!TOWERS[e.towers[0]].area && TOWERS[e.towers[1]].area > 0, 'hiter in območni stolp');
    });
    for (const d of [...Object.values(UNITS), ...Object.values(TOWERS)]) for (const v of Object.values(d)) if (typeof v === 'number') ok(Number.isInteger(v), d.name);
  });

  test('lane-wars: neveljavni ukazi imajo razlog in ne spremenijo stanja', () => {
    const st = createState();
    const bad = [
      [{ t: 'train', side: 0, u: 'mamut' }, 'Premalo zlata'], [{ t: 'train', side: 0, u: 'vitez' }, 'Enota ni iz te dobe'], [{ t: 'train', side: 0, u: 'x' }, 'Enota ni iz te dobe'],
      [{ t: 'train', side: 0, u: 'kijas', lane: 1 }, 'Te steze ni'], [{ t: 'train', side: 2, u: 'kijas' }, 'Neznana stran'], [null, 'Neznana stran'],
      [{ t: 'cancel', side: 0, slot: 0 }, 'Mesto v vrsti je prazno'], [{ t: 'cancel', side: 0, slot: 'length' }, 'Mesto v vrsti je prazno'],
      [{ t: 'tower', side: 0, slot: 1, k: 'kamnomet' }, 'Mesto še ni odprto'], [{ t: 'tower', side: 0, slot: -1, k: 'kamnomet' }, 'Mesto še ni odprto'], [{ t: 'tower', side: 0, slot: 0, k: 'ionski' }, 'Stolp ni iz te dobe'],
      [{ t: 'sell', side: 0, slot: 0 }, 'Tu ni stolpa'], [{ t: 'sell', side: 0, slot: 9 }, 'Tu ni stolpa'], [{ t: 'evolve', side: 0 }, 'Premalo izkušenj'], [{ t: 'special', side: 0 }, 'Posebni napad se še polni'], [{ t: 'hop', side: 0 }, 'Neznan ukaz'],
    ];
    for (const [c, why] of bad) eq(check(st, c), why, JSON.stringify(c));
    const a = createState(), b = createState();
    step(a, bad.map((x) => x[0])); step(b); eq(hashState(a), hashState(b));
    a.sides[0].gold = 0;
    eq(check(a, { t: 'tower', side: 0, slot: 0, k: 'kamnomet' }), 'Premalo zlata'); eq(check(a, { t: 'buySlot', side: 0 }), 'Premalo zlata');
    const r = rich(); step(r, Array.from({ length: 6 }, () => ({ t: 'train', side: 0, u: 'kijas' })));
    eq(r.sides[0].queue.length, 5); eq(check(r, { t: 'train', side: 0, u: 'kijas' }), 'Vrsta je polna');
    r.sides[0].queue = []; for (let i = 0; i < R.cap; i++) spawn(r, 0, 'kijas');
    eq(check(r, { t: 'train', side: 0, u: 'kijas' }), 'Največ 20 enot');
    step(r, [{ t: 'buySlot', side: 0 }, { t: 'buySlot', side: 0 }, { t: 'tower', side: 0, slot: 0, k: 'kamnomet' }]);
    eq(check(r, { t: 'buySlot', side: 0 }), 'Vsa mesta so odprta'); eq(check(r, { t: 'tower', side: 0, slot: 0, k: 'kamnomet' }), 'Mesto je zasedeno');
    evolve(r, 0, 4); eq(check(r, { t: 'evolve', side: 0 }), 'Zadnja doba');
    r.over = true; eq(check(r, { t: 'buySlot', side: 0 }), 'Igra je končana');
  });

  test('lane-wars: proizvodnja, preklic in nova doba', () => {
    const st = createState();
    step(st, [{ t: 'train', side: 0, u: 'kijas' }, { t: 'train', side: 0, u: 'pracar' }]);
    const g = st.sides[0].gold; step(st, [{ t: 'cancel', side: 0, slot: 1 }]);
    eq(st.sides[0].gold, g + 60 * G + R.income);
    run(st, sec(3)); eq(st.sides[0].units.length, 1); eq(st.sides[1].units.length, 0);
    const r = rich(); step(r, [{ t: 'train', side: 0, u: 'kijas' }, { t: 'tower', side: 0, slot: 0, k: 'kamnomet' }, { t: 'evolve', side: 0 }]);
    const s = r.sides[0];
    eq(s.era, 1); eq(s.base, R.baseHp + R.evolveHp[0]); eq(s.queue[0].u, 'kijas'); eq(s.towers[0].k, 'kamnomet'); eq(s.stats.evolveAt.length, 1);
    eq(check(r, { t: 'train', side: 0, u: 'kijas' }), 'Enota ni iz te dobe'); eq(check(r, { t: 'train', side: 0, u: 'mecevalec' }), '');
  });

  test('lane-wars: ena kolona, brez prehitevanja, strelec čez enoto pred sabo', () => {
    const st = createState(); for (const u of ['zelvar', 'kijas', 'kijas', 'pracar', 'mamut']) spawn(st, 0, u);
    for (let i = 0; i < 150; i++) {
      step(st); const a = st.sides[0].units;
      eq(a.map((u) => u.id).join(), '1,2,3,4,5');
      for (let k = 1; k < 5; k++) ok(a[k].x === 0 || a[k - 1].x - a[k].x >= R.gap, 'razmik');
    }
    const q = createState(); spawn(q, 0, 'kijas', 5000); spawn(q, 0, 'pracar', 4650); spawn(q, 0, 'kijas', 4300); spawn(q, 1, 'zelvar', 4700);
    eq([...new Set(run(q, 20).filter((e) => e.e === 'attack' && e.side === 0).map((e) => e.id))].sort().join(), '1,2');
  });

  test('lane-wars: razredi in bonus dobe', () => {
    const d = (a, b) => unitDamage(UNITS[a], UNITS[b]);
    eq(d('kijas', 'zelvar'), 21); eq(d('kijas', 'pracar'), 14); eq(d('zelvar', 'pracar'), 25); eq(d('pracar', 'kijas'), 31); eq(d('mecevalec', 'kijas'), 26); eq(d('droid', 'kijas'), Math.floor(87 * 1.4)); eq(d('kijas', 'droid'), 14);
  });

  test('lane-wars: Zalet', () => {
    const first = (x) => { const s = createState(); spawn(s, 0, 'mamut', x); spawn(s, 1, 'kijas', 4000).hp = 9999; return run(s, sec(20)).find((e) => e.e === 'hit' && e.side === 1).dmg; };
    eq(first(0), 2 * UNITS.mamut.dmg); eq(first(5000), UNITS.mamut.dmg);
  });

  test('lane-wars: Ščit prestreže del strela in podaljša življenje kolone', () => {
    const shot = (gap) => { const s = createState(); spawn(s, 0, 'lokostrelec', 7000); spawn(s, 1, 'mecevalec', 2300); spawn(s, 1, 'scitonosa', 2300 - gap); return step(s).filter((e) => e.e === 'hit' && e.side === 1); };
    const a = shot(350); eq(a.length, 2); eq(a.reduce((n, e) => n + e.dmg, 0), 52); ok(a.some((e) => e.shield && e.id === 2)); eq(shot(900).length, 1);
    // V koloni: kako dolgo prvi mečevalec zdrži pred tremi lokostrelci, če je za njim ščitonoša ali navaden želvar.
    const live = (u) => { const s = createState(); spawn(s, 1, 'mecevalec', 4650); spawn(s, 1, u, 4300); spawn(s, 0, 'zelvar', 5050); spawn(s, 0, 'lokostrelec', 4700);
      while (s.sides[1].units.some((x) => x.id === 1)) step(s); return s.t; };
    ok(live('scitonosa') > live('zelvar'), `${live('scitonosa')} / ${live('zelvar')}`);
  });

  test('lane-wars: Eksplozija zadene sosede tarče', () => {
    const s = createState(); spawn(s, 0, 'grenadir', 5000); for (let i = 0; i < 4; i++) spawn(s, 1, 'sabljac', 4700 - 350 * i);
    eq(step(s).filter((e) => e.e === 'hit' && e.side === 1).map((e) => `${e.id}:${e.dmg}`).sort().join(), '1:30,2:15,3:15');
  });

  test('lane-wars: Kritje velja samo za stoječo enoto in samo proti strelcem', () => {
    const hit = (by, still) => { const s = createState(); spawn(s, 0, by, 5000); spawn(s, 1, 'pesak', 4700).still = still; return step(s).find((e) => e.e === 'hit' && e.side === 1); };
    eq(hit('musketir', 1).dmg, 63); ok(hit('musketir', 1).cover); eq(hit('musketir', 0).dmg, 84); eq(hit('sabljac', 1).dmg, 38);
    // V koloni: čelo v stiku stoji, zato ga kritje res varuje; med hodom ne.
    const s = createState(); spawn(s, 0, 'vozilo', 5000); spawn(s, 0, 'musketir', 4650); spawn(s, 1, 'pesak', 3000);
    const all = run(s, sec(6)).filter((e) => e.e === 'hit' && e.side === 1 && e.strong !== undefined);
    ok(all.some((e) => e.cover), 'v stiku s kritjem');
    const m = createState(); spawn(m, 0, 'musketir', 3000); spawn(m, 1, 'pesak', 5000); ok(!run(m, 30).find((e) => e.e === 'hit' && e.side === 1).cover, 'med hodom brez');
  });

  test('lane-wars: Polje vpije škodo in se obnovi po 3 s brez zadetka', () => {
    const s = createState(); const p = spawn(s, 1, 'plazma', 4700); spawn(s, 0, 'droid', 5000).cd = 0;
    step(s); eq(p.hp, 950); eq(p.sh, 300 - Math.floor(87 * 1.5));
    s.sides[0].units = []; run(s, R.fieldWait - 1); eq(p.sh, 170); run(s, 1); ok(p.sh > 170); run(s, 20); eq(p.sh, 300);
    p.sh = 10; spawn(s, 0, 'droid', R.length - p.x - 300); step(s); eq(p.sh, 0); eq(p.hp, 950 - 120);
  });

  test('lane-wars: ostrostrelec meri na strelca za prvo enoto', () => {
    const at = (by) => { const s = createState(); spawn(s, 0, by, 5000); spawn(s, 1, 'pesak', 4700); spawn(s, 1, 'musketir', 4350); return step(s).find((e) => e.e === 'attack' && e.side === 0).to; };
    eq(at('ostrostrelec'), 2); eq(at('musketir'), 1);
  });

  test('lane-wars: posebni napadi vseh dob in polnjenje', () => {
    ERAS.forEach((E, era) => {
      const st = evolve(rich(), 0, era), near = E.special === 'olje' ? 7600 : 5000;
      ok(check(st, { t: 'special', side: 0 }) !== '', 'na začetku se polni');
      st.t = st.sides[0].specialAt + R.specialCd; const xp = st.sides[0].xp, gold = st.sides[0].gold;
      for (let i = 0; i < 3; i++) spawn(st, 1, E.units[0], near - i * 350);
      const ev = run(st, 1, () => [{ t: 'special', side: 0 }]); ok(ev.some((e) => e.e === 'special' && e.k === E.special));
      ok(st.sides[0].xp >= xp && st.sides[0].gold >= gold, 'brezplačen'); ok(check(st, { t: 'special', side: 0 }) !== '', 'odmor');
      const hit = new Set(run(st, sec(9)).filter((e) => e.e === 'hit' && e.side === 1).map((e) => e.id));
      eq(hit.size, 3, E.special); eq(st.fx.length, 0);
    });
    // Dim utiša strelce v območju, pehote ne.
    const quiet = (u, fx) => { const s = evolve(rich(), 0, 3); s.t = R.specialCd * 2; spawn(s, 1, u, 5000); spawn(s, 0, 'zelvar', 4700).hp = 1e6; s.sides[1].units[0].hp = 1e6;
      return run(s, sec(3), () => (fx && !s.fx.length ? [{ t: 'special', side: 0 }] : [])).filter((e) => e.e === 'attack' && e.side === 1).length; };
    eq(quiet('ostrostrelec', true), 0); ok(quiet('ostrostrelec', false) > 0); ok(quiet('pesak', true) > 0);
  });

  test('lane-wars: stolpi, mesta in prodaja', () => {
    let st = rich(); step(st, [{ t: 'tower', side: 0, slot: 0, k: 'kamnomet' }]);
    spawn(st, 1, 'kijas', 6000).cd = 0; run(st, 5); eq(st.sides[1].units[0].hp, UNITS.kijas.hp, 'zunaj dosega');
    run(st, sec(1.5)); ok(st.sides[1].units[0].hp < UNITS.kijas.hp); eq(st.sides[0].base, R.baseHp);
    st = rich(); step(st, [{ t: 'tower', side: 0, slot: 0, k: 'skalomet' }]); for (let i = 0; i < 4; i++) spawn(st, 1, 'zelvar', 8400 - i * 350);
    eq(step(st).filter((e) => e.e === 'hit').map((e) => e.dmg).sort((a, b) => a - b).join(), '9,9,19');
    st = rich(); const g = st.sides[0].gold;
    step(st, [{ t: 'buySlot', side: 0 }, { t: 'tower', side: 0, slot: 1, k: 'kamnomet' }, { t: 'sell', side: 0, slot: 1 }]);
    eq(st.sides[0].gold, g - (R.slotCost[1] + TOWERS.kamnomet.cost / 2) * G + R.income); eq(st.sides[0].towers[1], null); eq(st.sides[0].slots, 2);
  });

  test('lane-wars: zaostritev in konec', () => {
    eq([299, 300, 330].map((s) => pressure(sec(s))).join(), '0,1,2');
    const base = (t) => { const s = createState(); s.t = t; spawn(s, 0, 'kijas', 9800); return step(s).find((e) => e.e === 'base').dmg; };
    eq(base(0), 14); eq(base(sec(300)), Math.floor(14 * 1.6));
    const tow = (t) => { const s = rich(); step(s, [{ t: 'tower', side: 0, slot: 0, k: 'strelnica' }, { t: 'evolve', side: 0 }]); step(s, [{ t: 'tower', side: 0, slot: 0, k: 'strelnica' }]); s.t = t; s.sides[0].towers[0].cd = 0; spawn(s, 1, 'zelvar', 8000); return step(s).find((e) => e.e === 'hit')?.dmg; };
    eq(tow(0), 11); eq(tow(sec(300)), 8); eq(tow(sec(450)), undefined);
    let st = createState(); st.sides[1].base = 400; run(st, R.end); ok(st.over); eq(st.t, R.end); eq(st.reason, 'cas'); eq(st.winner, 0);
    st = createState(); run(st, R.end); eq(st.winner, -1);
    st = createState(); st.sides[0].base = 10; spawn(st, 1, 'kijas', 9800); step(st); eq(st.reason, 'baza'); eq(st.winner, 1); eq(step(st).length, 0);
  });

  test('lane-wars: spremembe pravil samo za eno stran', () => {
    const st = createState({ mods: [[{ target: 'pehota', stat: 'hp', mul: 150 }, { target: 'pravila', stat: 'income', add: 2 }, { target: 'kamnomet', stat: 'dmg', add: 3 }, { target: 'doba:1', stat: 'cost', mul: 90 }, { target: 'scitonosa', stat: 'traits.scit', add: 10 }]] });
    eq(spawn(st, 0, 'kijas').hp, 129); eq(spawn(st, 1, 'kijas').hp, 86); eq(spawn(st, 0, 'pracar').hp, 60);
    const g = st.sides.map((s) => s.gold); step(st); eq(st.sides[0].gold - g[0], 10); eq(st.sides[1].gold - g[1], 8);
    eq(st.sides[0].def.w.kamnomet.dmg, 10); eq(st.sides[0].def.u.vitez.cost, Math.floor(UNITS.vitez.cost * 0.9)); eq(st.sides[0].def.u.scitonosa.traits.scit, 60);
    eq(UNITS.kijas.hp, 86); eq(UNITS.scitonosa.traits.scit, 50);
    let err = ''; try { createState({ mods: [[{ target: 'ni', stat: 'hp', mul: 2 }]] }); } catch (e) { err = e.message; } ok(err.includes('ni.hp'));
  });

  test('lane-wars: dve stezi v stanju', () => {
    const st = rich({ lanes: [{ len: 10000 }, { len: 8000 }] });
    step(st, [{ t: 'train', side: 0, u: 'kijas', lane: 1 }, { t: 'train', side: 1, u: 'kijas' }]);
    const ev = run(st, sec(5)); eq(st.sides[0].units[0].lane, 1); ok(!ev.some((e) => e.e === 'attack'));
    const more = run(st, sec(12)); ok(more.filter((e) => e.e === 'hit').length === 0, 'enoti na različnih stezah se ne vidita');
    ok(st.sides.every((s) => s.base < R.baseHp), 'vsaka pride do svoje baze');
  });

  test('lane-wars: isti hash po 5000 korakih, tudi s kopijo stanja', () => {
    const play = (copyAt) => { let s = createState({ seed: 7 }); s.sides.forEach((x) => { x.base = x.maxBase = 1e6; x.xp = 6000 * G; }); const n = noise(5);
      for (let i = 0; i < 5000; i++) { if (i === copyAt) s = JSON.parse(JSON.stringify(s)); step(s, n(s)); } eq(s.t, 5000); ok(s.sides.every((x) => x.era === 4 && x.stats.kills > 10)); return hashState(s); };
    eq(play(), play(2500));
  });

  test('lane-wars: zamenjava strani da zrcalni izid', () => {
    for (const seed of [1, 2, 3]) {
      const p = createState(), n = noise(seed), log = []; p.sides.forEach((x) => { x.xp = 6000 * G; });
      while (!p.over) { const c = n(p); log.push(c); step(p, c); }
      const q = createState(); q.sides.forEach((x) => { x.xp = 6000 * G; });
      for (const c of log) step(q, c.map((x) => ({ ...x, side: 1 - x.side })));
      ok(q.over); eq(q.t, p.t); eq(q.winner, p.winner < 0 ? -1 : 1 - p.winner);
      eq(JSON.stringify(q.sides[1]), JSON.stringify(p.sides[0])); eq(JSON.stringify(q.sides[0]), JSON.stringify(p.sides[1]));
    }
  });

  test('lane-wars: AI odigra celo partijo z vsako osebnostjo in težavnostjo, samo z veljavnimi ukazi', () => {
    const run2 = (p, l, k) => { const st = createState(), a = createAi(0, p, l, k), b = createAi(1, 'napadalec', l, k + 1);
      while (!st.over) { const c = a.think(st); for (const x of c) eq(check(st, x), '', JSON.stringify(x)); step(st, [...c, ...b.think(st)]); } return st; };
    for (const p in PERSONAS) for (const l in LEVELS) { const st = run2(p, l, 3); ok(st.sides[0].stats.spent > 300, p + l); eq(hashState(st), hashState(run2(p, l, 3)), 'isto seme, ista partija'); }
  });

  test('lane-wars: AI ne vidi nasprotnikovega zlata, izkušenj in vrste', () => {
    for (const p in PERSONAS) {
      const a = createAi(0, p, 'tezko', 9), b = createAi(0, p, 'tezko', 9), foe = createAi(1, 'zbiralec', 'srednje', 4), st = createState();
      while (!st.over) { const spy = JSON.parse(JSON.stringify(st)); Object.assign(spy.sides[1], { gold: 1e7, xp: 1e7, queue: [{ u: 'kijas', lane: 0, left: 9 }], specialAt: 0, stats: {} });
        const c = a.think(st); eq(JSON.stringify(b.think(spy)), JSON.stringify(c)); step(st, [...c, ...foe.think(st)]); }
    }
  });

  test('lane-wars: težja stopnja premaga lažjo, Težko sproži posebni napad na skupino', () => {
    const T = Object.keys(PERSONAS);
    for (const [hi, lo] of [['srednje', 'lahko'], ['tezko', 'srednje']]) { let w = 0; const n = 60;
      for (let i = 0; i < n; i++) { const s = i % 2, A = createAi(s, T[i % 3], hi, i * 7 + 1), B = createAi(1 - s, T[(i >> 1) % 3], lo, i * 7 + 2); if (playMatch(s ? B : A, s ? A : B).winner === s) w++; } ok(w >= n * 0.6, `${hi}: ${w}/${n}`); }
    const st = createState(), a = createAi(0, 'napadalec', 'tezko', 1); st.t = R.specialCd; spawn(st, 1, 'kijas', 3000);
    const asks = () => { for (let i = 0; i < 40; i++) { if (a.think(st).some((c) => c.t === 'special')) return true; st.t++; } return false; };
    ok(!asks(), 'ena enota ni dovolj'); spawn(st, 1, 'pracar', 2650); eq(specialHits(st, 0), 2); ok(asks());
  });

  test('lane-wars: samo pošiljanje elite ne premaga Težko', () => {
    let w = 0; const T = Object.keys(PERSONAS);
    for (let i = 0; i < 12; i++) {
      const st = createState(), side = i % 2, a = createAi(1 - side, T[i % 3], 'tezko', i * 7 + 2);
      while (!st.over) { const E = ERAS[st.sides[side].era]; step(st, [{ t: 'evolve', side }, { t: 'train', side, u: E.units[3] }, ...a.think(st)]); }
      if (st.winner === side) w++;
    }
    ok(w <= 4, `${w}/12`);
  });

  test('lane-wars: AI elito tudi res kupi, ne samo načrtuje', () => {
    const T = Object.keys(PERSONAS);
    for (const l in LEVELS) {
      let n = 0;
      for (let i = 0; i < 18; i++) {
        const a = createAi(0, T[i % 3], l, i * 7 + 1), think = a.think;
        a.think = (st) => { const c = think(st); n += c.filter((x) => x.t === 'train' && UNITS[x.u].elite).length; return c; };
        playMatch(a, createAi(1, T[(i / 3 | 0) % 3], l, i * 7 + 2));
      }
      ok(n >= 4, `${l}: ${n} v 18 partijah`);
    }
  });

  test('lane-wars: AI brani bazo že pred eno enoto in ne čaka na dražjo', () => {
    for (const p in PERSONAS) for (const l in LEVELS) for (let k = 1; k <= 10; k++) {
      const st = createState(), a = createAi(0, p, l, k); st.t = sec(100); st.sides[0].gold = 62 * G; st.sides[0].specialAt = st.t;
      a.next = st.t; a.spending = false; a.plan = 'mamut'; a.planAt = st.t; spawn(st, 1, 'zelvar', 9700).hp = 1e6; st.sides[0].base = 1e6;
      let n = 0; while (!st.sides[0].queue.length && !st.sides[0].units.length && n < 200) { step(st, a.think(st)); n++; }
      ok(n < (l === 'lahko' ? 200 : 60), `${p} ${l}: ${n} korakov`);
    }
  });

  test('lane-wars: števci partije se ujemajo s simulacijo in je ne spremenijo', () => {
    const st = rich({ seed: 9 }), twin = rich({ seed: 9 }), t = createTally(0), a = noise(9), b = noise(9);
    for (let i = 0; i < 5000 && !st.over; i++) { t.add(step(st, a(st)), st); step(twin, b(twin)); }
    eq(hashState(st), hashState(twin)); const sum = (o) => Object.values(o).reduce((x, y) => x + y, 0), me = st.sides[0];
    eq(sum(t.sent), me.nid - 1); eq(sum(t.causes), me.stats.lost);
    ok(t.best().worth > 0 && UNITS[t.best().u] && t.worth[t.best().u] === Math.max(...Object.values(t.worth)));
    eq(createTally().best(), null); eq(clock(sec(65)), '1:05');
    const m = createState(); eq(power(m.sides[0]), 0); spawn(m, 0, 'zelvar').hp /= 2; eq(power(m.sides[0]), UNITS.zelvar.cost / 2);
  });

  test('lane-wars: namigi pridejo ob pravem trenutku in kažejo na pravi gumb', () => {
    const by = Object.fromEntries(HINTS.map((h) => [h.id, h])), st = createState(); ok(HINTS.length <= 5); ok(!HINTS.some((h) => h.when(st)), 'na začetku ni namiga');
    st.t = 101; ok(by.enota.when(st) && !by.protiukrep.when(st));
    for (const [u, want] of [['kijas', 'strelec'], ['pracar', 'oklep'], ['zelvar', 'pehota']]) { st.sides[1].units = []; spawn(st, 1, u, 100); ok(by.protiukrep.when(st)); eq(UNITS[ERAS[0].units[by.protiukrep.mark(st)[1]]].cls, want); ok(!/undefined/.test(by.protiukrep.text(st))); }
    st.sides[1].units[0].x = 6000; ok(by.stolp.when(st)); st.sides[0].towers[0] = { k: 'kamnomet', cd: 0 }; ok(!by.stolp.when(st) && by.stolp.done(st));
    ok(!by.doba.when(st)); st.sides[0].xp = ERAS[0].next * G; ok(by.doba.when(st)); st.sides[0].era = 4; ok(!by.doba.when(st), 'v zadnji dobi ni namiga');
    ok(!by.napad.when(st)); st.t = R.specialCd; ok(!by.napad.when(st)); spawn(st, 1, 'kijas', 0); ok(by.napad.when(st));
  });

  test('lane-wars: vsak strelec in stolp ima videz izstrelka', () => {
    for (const u in UNITS) if (UNITS[u].cls === 'strelec') ok(STYLE[u], u);
    for (const w in TOWERS) ok(STYLE[w], w); for (const k in STYLE) ok(UNITS[k] || TOWERS[k], k);
  });
}
