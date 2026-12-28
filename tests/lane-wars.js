/* =====================================================================
   Testi: Lane wars (prompts/lane-wars/02) — simulacija, ukazi, pravila dob, spremembe pravil, determinizem in simetrija.
   ===================================================================== */
import { RULES as R, UNITS, TOWERS, SPECIALS, ERAS, G, sec } from '../games/lane-wars/balance.js';
import { createState, step, spawn, hashState, unitDamage, pressure, flagIncome } from '../games/lane-wars/sim.js';
import { check, mineLate } from '../games/lane-wars/commands.js';
import { human } from '../tools/lib/lane-wars-igralec.mjs';
import { SIDE_RULES, unitOf, unitsOf, towerOf, ruleOf, incomeOf } from '../games/lane-wars/mods.js';
import { FACTIONS, FACTION_IDS } from '../games/lane-wars/factions.js';
import { MAPS, mapOpts } from '../games/lane-wars/maps.js';
import { createAi, playMatch, specialHits, laneView, chooseLane, PERSONAS, LEVELS } from '../games/lane-wars/ai.js';
import { createTally, power, clock, advice } from '../games/lane-wars/stats.js';
import { DAILY_MODS, DAILY_MAPS_FROM, DAILY_FACTIONS_FROM, dailyOf, dailyScore, newTry, checkTry, mergeTry } from '../games/lane-wars/daily.js';
import { createTries, CLOUD_RULES } from '../games/lane-wars/cloud.js';
import { gameAch } from '../shared/achievements.js';
import { reportOf, send, LIVE } from '../games/lane-wars/report.js';
import { mergeBags } from '../shared/progress.js';
import { HINTS } from '../games/lane-wars/hints.js';
import { STYLE } from '../games/lane-wars/fx.js';
import { HOJA, NAPAD, PADEC, TIP, cikel, kolk, stopalo, hoja, noga, napad, padec, mirovanje, zamah, doUdarca } from '../games/lane-wars/gibi.js';
import { createGibalec } from '../games/lane-wars/gibalec.js';
import { LIKI } from '../games/lane-wars/art/liki.js';

const run = (st, n, cmds = () => []) => { const ev = []; for (let i = 0; i < n && !st.over; i++) ev.push(...step(st, cmds(st))); return ev; };
const rich = (opts) => { const st = createState(opts); for (const s of st.sides) { s.gold = 50000 * G; s.xp = 50000 * G; } return st; };
const evolve = (st, side, era) => { while (st.sides[side].era < era) step(st, [{ t: 'evolve', side }]); return st; };
/** Zaporedje ukazov brez AI: psevdonaključno iz semena, tudi neveljavni. */
const noise = (seed) => { let s = seed; const r = (n) => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return (s >>> 8) % n; };
  return (st) => (st.t % 7 ? [] : [0, 1].map((side) => { const E = { ...ERAS[st.sides[side].era], units: unitsOf(st.sides[side]) }, k = r(12);
    return k < 7 ? { t: 'train', side, u: E.units[r(4)] } : k === 7 ? { t: 'tower', side, slot: r(3), k: E.towers[r(2)] } : k === 8 ? { t: 'special', side } : k === 9 ? { t: 'evolve', side } : k === 10 ? { t: 'buySlot', side } : { t: 'cancel', side, slot: r(6) }; })); };

export function laneWarsTests(test, { eq, ok }) {
  test('lane-wars: podatki petih dob', () => {
    eq(ERAS.length, 5); eq(Object.values(UNITS).filter((d) => !d.faction).length, 20); eq(Object.keys(UNITS).length, 35); eq(Object.keys(TOWERS).length, 10); eq(Object.keys(SPECIALS).length, 5);
    ERAS.forEach((e, i) => {
      eq(e.units.length, 4); eq(e.towers.length, 2); ok(SPECIALS[e.special]);
      eq(e.units.filter((u) => UNITS[u].elite).length, 1);
      eq(e.units.slice(0, 3).map((u) => UNITS[u].cls).join(), 'pehota,strelec,oklep');
      ok(e.units.every((u) => UNITS[u].era === i) && e.towers.every((w) => TOWERS[w].era === i));
      ok(!TOWERS[e.towers[0]].area && TOWERS[e.towers[1]].area > 0, 'hiter in območni stolp');
    });
    for (const d of [...Object.values(UNITS), ...Object.values(TOWERS)]) for (const v of Object.values(d)) if (typeof v === 'number') ok(Number.isInteger(v), d.name);
  });

  const duel = (u, foe, { f = null, dist = 300, extra = () => {} } = {}) => { const st = createState({ factions: [f, null] }), a = spawn(st, 0, u, 5000), b = spawn(st, 1, foe, R.length - 5000 - dist); a.cd = b.cd = 0; extra(st, a, b); return { st, a, b }; };
  test('lane-wars: ljudstva — v vsaki dobi ena svoja enota istega razreda, dovoljena samo svojemu ljudstvu', () => {
    eq(FACTION_IDS.join(), 'gorjani,brodarji,stepnjaki');
    for (const f of FACTION_IDS) {
      const F = FACTIONS[f]; ok(F.name && F.desc && F.plus.length && F.minus && F.znak && /^#[0-9a-f]{6}$/.test(F.color), f); eq(F.own.length, 5);
      F.eras.forEach((units, era) => {
        const own = units.filter((u) => UNITS[u].faction); eq(units.length, 4); eq(own.length, 1); const u = own[0], d = UNITS[u], o = UNITS[d.for];
        eq(d.faction, f); eq(d.era, era); eq(d.cls, o.cls); eq(!!d.elite, !!o.elite); eq(units.indexOf(u), ERAS[era].units.indexOf(d.for)); eq(Object.keys(d.traits).length, 1, u + ' ima eno posebnost');
        const st = rich({ era, factions: [f, FACTION_IDS[(FACTION_IDS.indexOf(f) + 1) % 3]] }); eq(check(st, { t: 'train', side: 0, u }), '', u); eq(check(st, { t: 'train', side: 0, u: d.for }), 'Enota ni iz te dobe', d.for);
        eq(check(st, { t: 'train', side: 1, u }), 'Enota ni iz te dobe'); eq(check(rich({ era }), { t: 'train', side: 0, u }), 'Enota ni iz te dobe', 'brez ljudstva');
      });
    }
  });

  test('lane-wars: ljudstva — vsak bonus res spremeni število in samo za svojo stran', () => {
    for (const f of FACTION_IDS) for (const m of FACTIONS[f].mods) {
      const st = createState({ factions: [f, null] }), plain = createState(), [a, b] = st.sides, read = (s) => (m.target === 'pravila' ? ruleOf(s, m.stat) : m.target === 'stolpi' ? towerOf(s, 'kamnomet')[m.stat] : unitOf(s, m.target === 'oklep' ? 'zelvar' : m.target === 'strelec' ? 'ostrostrelec' : 'kijas')[m.stat]);
      ok(read(a) !== read(plain.sides[0]), `${f} ${m.target} ${m.stat}`); eq(read(b), read(plain.sides[1]), 'druga stran'); if (m.stat === 'baseHp') ok(a.base !== b.base);
    }
  });

  test('lane-wars: Odboj vrne del škode samo od blizu', () => {
    const a = duel('jezar', 'kijas'), hits = step(a.st).filter((e) => e.e === 'hit'), back = hits.find((e) => e.thorns); ok(back); eq(back.id, a.b.id); eq(back.dmg, Math.floor(hits.find((e) => e.side === 0 && !e.thorns).dmg * UNITS.jezar.traits.odboj / 100));
    ok(!step(duel('jezar', 'pracar').st).some((e) => e.thorns), 'strelcu ne vrne');
  });
  test('lane-wars: Popravilo vsako sekundo zdravi soborca ob sebi, ne čez polno in ne sebe', () => {
    const st = createState({ factions: ['gorjani', null] }), a = spawn(st, 0, 'grenadir', 3000), b = spawn(st, 0, 'rudar', 2650), far = spawn(st, 0, 'sabljac', 1000); const full = a.hp; a.hp -= 100; b.hp -= 100; far.hp -= 100; const me = b.hp, his = far.hp;
    const ev = run(st, sec(2)); eq(a.hp, full - 100 + 2 * UNITS.rudar.traits.popravilo); eq(b.hp, me, 'sebe ne'); eq(far.hp, his, 'daleč'); ok(ev.some((e) => e.e === 'heal' && e.id === a.id)); a.hp = full - 1; run(st, sec(2)); eq(a.hp, full);
  });
  test('lane-wars: Mreža upočasni hojo in udarce, nato popusti', () => {
    const { st, b } = duel('ribic', 'kijas', { dist: 600, extra: (s, a) => { a.hp = 1e6; } }); b.hp = 1e6; step(st); ok(b.mreza > st.t, 'ujet');
    const pot = (net) => { const s = createState(), k = spawn(s, 0, 'kijas', 1000); if (net) k.mreza = s.t + net; run(s, 20); return k.x - 1000; }; eq(pot(0), 20 * UNITS.kijas.speed); eq(pot(1000), 20 * Math.floor(UNITS.kijas.speed / 2)); ok(pot(10) > pot(1000) && pot(10) < pot(0));
    const udarci = (net) => { const x = duel('kijas', 'zelvar'); x.a.hp = x.b.hp = 1e6; if (net) x.a.mreza = 1e6; return run(x.st, sec(20)).filter((e) => e.e === 'attack' && e.id === x.a.id).length; }; ok(udarci(1) < udarci(0) && udarci(1) > udarci(0) / 2);
  });
  test('lane-wars: Prebod zadene še naslednjega v koloni, prvega z vso močjo', () => {
    const { st, b } = duel('harpunar', 'mecevalec', { dist: 500 }), c = spawn(st, 1, 'mecevalec', b.x - 350), d = spawn(st, 1, 'mecevalec', b.x - 700); const ev = step(st).filter((e) => e.e === 'hit' && e.side === 1);
    eq(ev.map((e) => e.id).sort().join(), [b.id, c.id].join()); const one = ev.find((e) => e.id === b.id), two = ev.find((e) => e.pierce); eq(two.id, c.id); eq(two.dmg, Math.floor(one.dmg * UNITS.harpunar.traits.prebod / 100)); eq(d.hp, UNITS.mecevalec.hp);
  });
  test('lane-wars: Plen da zlato samo za svoj uboj', () => {
    const gold = (u) => { const { st, b } = duel(u, 'zelvar', { f: 'stepnjaki' }); b.hp = 1; const g = st.sides[0].gold, e = step(st).find((x) => x.e === 'death'); return [st.sides[0].gold - g, e.loot || 0]; }, [a, loot] = gold('lovec'), [b, no] = gold('kijas');
    eq(loot, Math.floor(UNITS.zelvar.cost * UNITS.lovec.traits.plen / 100)); eq(no, 0); eq(a - b, Math.floor(UNITS.zelvar.cost * G * UNITS.lovec.traits.plen / 100));
  });
  test('lane-wars: Bes okrepi udarec pod polovico življenja', () => {
    const dmg = (hp) => { const { st, a } = duel('konjenik', 'zelvar'); a.hp = hp; return step(st).find((e) => e.e === 'hit' && e.side === 1); }, full = UNITS.konjenik.hp, half = dmg(full / 2), low = dmg(full / 2 - 1);
    ok(!half.rage && low.rage); eq(low.dmg, Math.floor(half.dmg * (100 + UNITS.konjenik.traits.bes) / 100));
  });
  test('lane-wars: ljudstva — zrcalni izid in isti hash s kopijo stanja za vse pare', () => {
    for (const [i, [f, g]] of [['gorjani', 'brodarji'], ['brodarji', 'stepnjaki'], ['stepnjaki', 'gorjani'], ['gorjani', null], ['stepnjaki', 'stepnjaki']].entries()) {
      const mk = (x) => { const s = createState(mapOpts(i % 2 ? 'prelazi' : 'ena', { seed: 1 + i, factions: x })); s.sides.forEach((o) => { o.xp = 6000 * G; }); return s; }, n = noise(i + 1), log = [], p = mk([f, g]); let copy = null, own = 0;
      while (!p.over) { const c = n(p); if (p.t === 500) copy = JSON.parse(JSON.stringify(p)); if (copy) step(copy, c); log.push(c); own += step(p, c).filter((e) => e.e === 'spawn' && UNITS[e.u]?.faction).length; }
      eq(hashState(copy), hashState(p)); const q = mk([g, f]); for (const c of log) step(q, c.map((x) => ({ ...x, side: 1 - x.side })));
      eq(q.t, p.t); eq(q.winner, p.winner < 0 ? -1 : 1 - p.winner); eq(JSON.stringify(q.sides[1]), JSON.stringify(p.sides[0])); eq(JSON.stringify(q.sides[0]), JSON.stringify(p.sides[1]));
    }
  });
  test('lane-wars: AI z vsakim ljudstvom kupuje njegove enote in pošilja samo veljavne ukaze', () => {
    for (const f of FACTION_IDS) { const st = createState({ factions: [f, f] }), a = createAi(0, 'zbiralec', 'tezko', 3), b = createAi(1, 'napadalec', 'srednje', 4), seen = new Set();
      while (!st.over) { const c = [...a.think(st), ...b.think(st)]; for (const x of c) { eq(check(st, x), '', JSON.stringify(x)); if (x.t === 'train') seen.add(x.u); } step(st, c); } ok(FACTIONS[f].own.filter((u) => seen.has(u)).length >= 2, `${f}: ${[...seen]}`); }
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
    eq(st.sides[0].gold, g + 60 * G + R.income[0]);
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
    eq(d('kijas', 'zelvar'), 21); eq(d('kijas', 'pracar'), 14); eq(d('zelvar', 'pracar'), 25); eq(d('pracar', 'kijas'), 33); eq(d('mecevalec', 'kijas'), 26); eq(d('droid', 'kijas'), Math.floor(92 * 1.4)); eq(d('kijas', 'droid'), 14);
  });

  test('lane-wars: Zalet', () => {
    const first = (x) => { const s = createState(); spawn(s, 0, 'mamut', x); spawn(s, 1, 'kijas', 4000).hp = 9999; return run(s, sec(20)).find((e) => e.e === 'hit' && e.side === 1).dmg; };
    eq(first(0), 2 * UNITS.mamut.dmg); eq(first(5000), UNITS.mamut.dmg);
  });

  test('lane-wars: Ščit prestreže del strela in podaljša življenje kolone', () => {
    const shot = (gap) => { const s = createState(); spawn(s, 0, 'lokostrelec', 7000); spawn(s, 1, 'mecevalec', 2300); spawn(s, 1, 'scitonosa', 2300 - gap); return step(s).filter((e) => e.e === 'hit' && e.side === 1); };
    const a = shot(350); eq(a.length, 2); eq(a.reduce((n, e) => n + e.dmg, 0), Math.floor(UNITS.lokostrelec.dmg * 1.5)); ok(a.some((e) => e.shield && e.id === 2)); eq(shot(900).length, 1);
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
    eq(hit('musketir', 1).dmg, 65); ok(hit('musketir', 1).cover); eq(hit('musketir', 0).dmg, 87); eq(hit('sabljac', 1).dmg, 38);
    // V koloni: čelo v stiku stoji, zato ga kritje res varuje; med hodom ne.
    const s = createState(); spawn(s, 0, 'vozilo', 5000); spawn(s, 0, 'musketir', 4650); spawn(s, 1, 'pesak', 3000);
    const all = run(s, sec(6)).filter((e) => e.e === 'hit' && e.side === 1 && e.strong !== undefined);
    ok(all.some((e) => e.cover), 'v stiku s kritjem');
    const m = createState(); spawn(m, 0, 'musketir', 3000); spawn(m, 1, 'pesak', 5000); ok(!run(m, 30).find((e) => e.e === 'hit' && e.side === 1).cover, 'med hodom brez');
  });

  test('lane-wars: Polje vpije škodo in se obnovi po 3 s brez zadetka', () => {
    const s = createState(); const p = spawn(s, 1, 'plazma', 4700); spawn(s, 0, 'droid', 5000).cd = 0;
    step(s); eq(p.hp, 950); eq(p.sh, 300 - 138);
    s.sides[0].units = []; run(s, R.fieldWait - 1); eq(p.sh, 162); run(s, 1); ok(p.sh > 162); run(s, 20); eq(p.sh, 300);
    p.sh = 10; spawn(s, 0, 'droid', R.length - p.x - 300); step(s); eq(p.sh, 0); eq(p.hp, 950 - 128);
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
    eq(st.sides[0].gold, g - (R.slotCost[1] + TOWERS.kamnomet.cost / 2) * G + R.income[0]); eq(st.sides[0].towers[1], null); eq(st.sides[0].slots, 2);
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
    eq(spawn(st, 0, 'kijas').hp, 123); eq(spawn(st, 1, 'kijas').hp, 82); eq(spawn(st, 0, 'pracar').hp, 66);
    const g = st.sides.map((s) => s.gold); step(st); eq(st.sides[0].gold - g[0], 10); eq(st.sides[1].gold - g[1], 8);
    eq(st.sides[0].def.w.kamnomet.dmg, 10); eq(st.sides[0].def.u.vitez.cost, Math.floor(UNITS.vitez.cost * 0.9)); eq(st.sides[0].def.u.scitonosa.traits.scit, 60);
    eq(UNITS.kijas.hp, 82); eq(UNITS.scitonosa.traits.scit, 50);
    let err = ''; try { createState({ mods: [[{ target: 'ni', stat: 'hp', mul: 2 }]] }); } catch (e) { err = e.message; } ok(err.includes('ni.hp'));
  });

  test('lane-wars: kovačnica — cena, učinek, meje, velja tudi v novi dobi', () => {
    const st = rich(), s = st.sides[0]; spawn(st, 0, 'kijas').hp = 50; spawn(st, 0, 'zelvar');
    eq(check(st, { t: 'smith', side: 0, cls: 'x' }), 'Neznan razred'); eq(check(st, { t: 'smith', side: 0, cls: 'constructor' }), 'Neznan razred'); eq(check(st, { t: 'smith', side: 0 }), 'Neznan razred');
    const g = s.gold, ev = step(st, [{ t: 'smith', side: 0, cls: 'pehota' }]);
    eq(s.gold, g - R.smithCost[0] * G + R.income[0]); ok(ev.some((e) => e.e === 'smith' && e.cls === 'pehota' && e.n === 1));
    const up = (v, n) => Math.floor(v * (100 + n * R.smithGain) / 100);
    eq(unitOf(s, 'kijas').hp, up(82, 1)); eq(unitOf(s, 'kijas').dmg, up(14, 1)); eq(s.units.find((u) => u.u === 'kijas').hp, 50 + up(82, 1) - 82, 'enota na stezi je takoj trdnejša');
    eq(s.units.find((u) => u.u === 'zelvar').hp, 200); eq(unitOf(s, 'zelvar').hp, 200); eq(unitOf(st.sides[1], 'kijas').hp, 82); eq(UNITS.kijas.hp, 82);
    step(st, [{ t: 'smith', side: 0, cls: 'pehota' }, { t: 'smith', side: 0, cls: 'pehota' }, { t: 'smith', side: 0, cls: 'pehota' }]);
    eq(s.smith.pehota, 3); eq(check(st, { t: 'smith', side: 0, cls: 'pehota' }), 'Najvišja stopnja'); eq(s.stats.spent, R.smithCost.reduce((a, b) => a + b, 0));
    evolve(st, 0, 4); eq(unitOf(s, 'droid').hp, up(494, 3)); eq(spawn(st, 0, 'droid').hp, up(494, 3));
    s.gold = 0; eq(check(st, { t: 'smith', side: 0, cls: 'oklep' }), 'Premalo zlata');
    const m = rich({ mods: [[{ target: 'kijas', stat: 'hp', mul: 200 }]] }); step(m, [{ t: 'smith', side: 0, cls: 'pehota' }]); eq(unitOf(m.sides[0], 'kijas').hp, up(164, 1), 'kovačnica ohrani prejšnje spremembe');
  });

  test('lane-wars: rudnik — dohodek, povračilo, konec ob zaostritvi', () => {
    const st = rich(), s = st.sides[0]; step(st, [{ t: 'mine', side: 0 }]); eq(s.mine, 1); let g = s.gold; step(st); eq(s.gold - g, R.income[0] + R.mineGain);
    step(st, [{ t: 'mine', side: 0 }, { t: 'mine', side: 0 }, { t: 'mine', side: 0 }]); eq(s.mine, 3); eq(check(st, { t: 'mine', side: 0 }), 'Najvišja stopnja'); eq(incomeOf(s, 0), R.income[0] + 3 * R.mineGain);
    st.t = R.mineUntil; g = s.gold; step(st); eq(s.gold - g, R.income[0], 'po 5:00 ne izplačuje več');
    for (const c of R.mineCost) ok(c / R.mineGain >= 80 && c / R.mineGain <= 130, 'povrne se v približno dveh minutah');
    // Zadnji dovoljeni nakup se natanko povrne, korak pozneje je zavrnjen.
    const e = createState(), f = createState(), at = R.mineUntil - sec(R.mineCost[0] / R.mineGain); e.t = f.t = at; ok(!mineLate(e, 0)); step(e, [{ t: 'mine', side: 0 }]); step(f);
    while (e.t < R.mineUntil) { step(e); step(f); } ok(Math.abs(e.sides[0].gold - f.sides[0].gold) <= R.mineGain * 2, `${e.sides[0].gold - f.sides[0].gold}`);
    const l = rich(); l.t = at + 1; eq(check(l, { t: 'mine', side: 0 }), 'Rudnik se do 5:00 ne bi povrnil'); l.sides[0].gold = 0; l.t = 0; eq(check(l, { t: 'mine', side: 0 }), 'Premalo zlata');
  });

  // Vsi ukazi, tudi prodaja in naložbe; da vsako pravilo pride na vrsto.
  const busy = (seed) => { const n = noise(seed); let q = seed; const r = (k) => { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; return (q >>> 16) % k; };
    return (st) => [...n(st), ...(st.t % 200 ? [] : [0, 1].flatMap((side) => Array.from({ length: 5 }, () => ({ t: 'train', side, u: ERAS[st.sides[side].era].units[r(3)] })))), ...(st.t % 40 ? [] : [0, 1].map((side) => [{ t: 'sell', side, slot: r(3) }, { t: 'mine', side }, { t: 'smith', side, cls: ['pehota', 'strelec', 'oklep'][r(3)] }, { t: 'tower', side, slot: 0, k: ERAS[st.sides[side].era].towers[r(2)] }][r(4)]))]; };
  const playMod = (mods, flip, era = 0, t0 = 0, behind = false) => { const st = createState({ era, mods: flip ? [[], mods] : [mods] }), n = busy(5); st.t = t0;
    if (!era) st.sides[flip !== behind ? 1 : 0].era = 1;                      // spremenjena stran je dobo naprej (bonus dobe) ali zadaj (da njeni stolpi streljajo)
    for (const s of st.sides) { s.gold += 20000 * G; s.base += 4000; s.maxBase += 4000; }
    while (!st.over && st.t < sec(540)) step(st, n(flip ? { t: st.t, sides: [st.sides[1], st.sides[0]] } : st).map((c) => ({ ...c, side: flip ? 1 - c.side : c.side })));
    return st; };
  const bare = (s) => JSON.stringify({ ...s, def: 0, mods: 0 });

  test('lane-wars: vsako dovoljeno pravilo res deluje in samo za svojo stran, ostala se zavrnejo', () => {
    const plain = [[0, 0], [4, 0], [0, sec(300), true], [0, sec(300)]].map((e) => playMod([], false, ...e).sides.map(bare).join());
    const refill = (mods) => { const st = createState({ mods }); return [0, 1].map((i) => { const p = spawn(st, i, 'plazma'); p.sh = 0; st.t = R.fieldWait; step(st); return p.sh; }).join(); };
    eq(refill([]), '15,15'); eq(refill([[{ target: 'pravila', stat: 'fieldFill', mul: 50 }]]), '30,15'); eq(refill([[], [{ target: 'pravila', stat: 'fieldFill', mul: 50 }]]), '15,30');
    for (const stat of SIDE_RULES.filter((x) => x !== 'fieldFill')) {
      const m = [{ target: 'pravila', stat, mul: stat === 'cap' ? 20 : 40 }], kind = stat.startsWith('field') ? 1 : stat === 'pressureTower' ? 2 : stat === 'pressureBase' ? 3 : 0, from = [[0, 0], [4, 0], [0, sec(300), true], [0, sec(300)]][kind], a = playMod(m, false, ...from), b = playMod(m, true, ...from);    // Polje ima šele zadnja doba, zaostritev je po 5:00
      ok(a.sides.map(bare).join() !== plain[kind], `${stat} ne naredi ničesar`);
      eq(bare(b.sides[1]), bare(a.sides[0]), stat); eq(bare(b.sides[0]), bare(a.sides[1]), stat);
    }
    const bad = (m) => { try { createState({ mods: [[m]] }); return ''; } catch (e) { return e.message; } };
    for (const stat in R) if (!SIDE_RULES.includes(stat)) ok(bad({ target: 'pravila', stat, mul: 50 }).includes(stat), stat);
    for (const [target, stat] of [['pravila', 'ni'], ['kijas', 'era'], ['enote', 'traits.ni'], ['kijas', 'traits.scit'], ['kamnomet', 'area'], ['stolpi', 'hp'], ['napadi', 'cost']]) ok(bad({ target, stat, mul: 50 }), target + '.' + stat);
  });

  test('lane-wars: AI vlaga po osebnosti, Težko kuje razred proti nasprotnikovi vojski', () => {
    const inv = (s) => s.mine + Object.values(s.smith).reduce((a, b) => a + b, 0);
    for (const p in PERSONAS) { const st = playMatch(createAi(0, p, 'tezko', 3), createAi(1, p, 'tezko', 4, { noInvest: true })); ok(inv(st.sides[0]) >= 2, p); eq(inv(st.sides[1]), 0); }
    const picks = (foe) => { const st = createState(), a = createAi(0, 'zbiralec', 'tezko', 5, { style: { mine: [], smith: [0], towers: [] }, noTowers: true }); st.sides[0].gold = 500 * G; for (let i = 0; i < 3; i++) spawn(st, 1, foe, i * 400);
      for (const u of ['kijas', 'pracar', 'zelvar', 'zelvar']) spawn(st, 0, u); a.next = 0; return a.think(st).find((c) => c.t === 'smith')?.cls; };
    eq(picks('zelvar'), 'pehota'); eq(picks('kijas'), 'strelec'); eq(picks('pracar'), 'oklep');
  });

  const DAYS = Array.from({ length: 200 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10));
  test('lane-wars: dnevni izziv je vsak dan isti za vse in vsak modifikator deluje', () => {
    ok(DAILY_MODS.length >= 8); eq(new Set(DAILY_MODS.map((m) => m.id)).size, DAILY_MODS.length);
    eq(JSON.stringify(dailyOf('2027-01-05')), JSON.stringify(dailyOf('2027-01-05')));
    const all = DAYS.map(dailyOf); for (const [k, n] of [['persona', 3], ['era', 3]]) eq(new Set(all.map((d) => d[k])).size, n, k); eq(new Set(all.map((d) => d.mod.id)).size, DAILY_MODS.length); eq(new Set(all.map((d) => d.seed)).size, 200);
    const play = (mods) => { const st = playMatch(createAi(0, 'zbiralec', 'tezko', 3), createAi(1, 'napadalec', 'tezko', 4), undefined, createState({ mods: [mods, mods] })); return st.t + st.sides.map(bare).join(); }, plain = play([]);
    for (const m of DAILY_MODS) ok(play(m.mods) !== plain, m.id + ' ne spremeni partije');
    eq(new Set(all.map((d) => d.map)).size, Object.keys(MAPS).length); for (const d of all) eq(createState(d.opts).lanes.length, MAPS[d.map].lanes.length);
    for (const i of [0, 1]) eq(new Set(all.map((d) => d.factions[i])).size, 3); ok(all.some((d) => d.factions[0] === d.factions[1]) && all.some((d) => d.factions[0] !== d.factions[1]));
    const st = createState({ ...all.find((d) => d.era === 2 && d.map === 'ena').opts, factions: undefined }); eq(st.sides.map((s) => s.era).join(), '2,2'); eq(st.sides[0].base, 500 + 200 + 300); eq(JSON.stringify(st.sides[0]), JSON.stringify(st.sides[1]), 'isti pogoji'); ok(st.sides[0].gold >= 2 * 80 * G);
  });

  test('lane-wars: dnevni izzivi pred uvedbo zemljevidov ostanejo enaki', () => {
    const d = dailyOf('2026-12-27'); eq(d.map, 'ena'); eq(JSON.stringify(Object.keys(d.opts)), '["seed","era","mods"]'); eq(hashState(createState(d.opts)), '28754155');
    ok(DAILY_MAPS_FROM > '2026-12-27'); eq(dailyOf('2026-12-26').opts.lanes, undefined); ok(DAILY_FACTIONS_FROM > '2026-12-27'); eq(d.factions, null); eq(dailyOf(DAILY_FACTIONS_FROM).opts.factions.length, 2);
  });
  test('lane-wars: točke dnevnega izziva — zmaga vedno nad porazom', () => {
    const end = (winner, f) => { const st = createState(); st.over = true; st.winner = winner; f(st); return dailyScore(st); };
    const worst = end(0, (s) => { s.sides[0].base = 1; s.t = R.end; }), best = end(1, (s) => { s.sides[1].base = 1; s.sides[1].maxBase = 1900; s.sides[0].era = 4; s.sides[0].base = 0; });
    ok(worst >= 1000 && best <= 900, `${worst} / ${best}`); ok(end(-1, (s) => { s.sides[1].base = 0; s.sides[0].era = 4; }) <= 900, 'neodločeno'); eq(end(0, (s) => { s.t = sec(30); }), 2000);
    ok(end(0, (s) => { s.t = sec(200); }) > end(0, (s) => { s.t = sec(300); })); ok(end(1, (s) => { s.sides[1].base = 100; }) > end(1, (s) => { s.sides[1].base = 300; }));
  });

  test('lane-wars: prvi dnevni poskus se porabi ob začetku in preživi osvežitev', () => {
    const mem = {}, store = { load: (k, d) => (k in mem ? JSON.parse(mem[k]) : d), save: (k, v) => { mem[k] = JSON.stringify(v); } }, day = '2027-01-05';
    let t = createTries('u1', store); eq(t.get(day), null); const at = t.begin(day, 1000); eq(at, 1000);
    t = createTries('u1', store); eq(t.begin(day, 2000), 0, 'po osvežitvi je vadba'); ok(!t.finish(day, 0, 1500), 'vadba ne šteje'); eq(t.get(day).done, false);
    ok(t.finish(day, at, 1500)); ok(!t.finish(day, at, 1900), 'samo enkrat'); eq(t.get(day).score, 1500); ok(t.get(day).win);
    ok(createTries('u2', store).begin(day, 5) && t.begin('2027-01-06', 6), 'drug igralec, drug dan');
    const a = { at: 5, done: true, score: 700, win: false }, b = { at: 9, done: true, score: 1800, win: true }; eq(mergeTry(a, b), a); eq(mergeTry(b, a), a); eq(mergeTry(newTry(5), a), a); eq(mergeTry(a, newTry(5)), a);
    eq(mergeBags(CLOUD_RULES, { ['daily:' + day]: b }, { ['daily:' + day]: a })['daily:' + day], a); eq(checkTry({ at: 0 }), undefined); eq(checkTry('x'), undefined); eq(checkTry({ at: 1, done: true, score: 1e9 }).score, 2000);
  });

  test('lane-wars: oddaja v hub, dosežki in naloge', async (ctx) => {
    eq(LIVE, ctx.games.find((g) => g.id === 'lane-wars').status === 'live', 'LIVE in games.json se morata ujemati');
    const st = createState(), tally = createTally(); st.winner = 0; st.over = true; st.sides[0].stats.kills = 150;
    let r = reportOf(st, tally, 'tezko'); eq(r.xp, 100); eq(reportOf(st, tally, 'srednje').xp, 80); eq(reportOf(st, tally, 'lahko').xp, 60); eq(r.submit, null);
    eq(r.ach.join(), 'prva-zmaga,tezko,brez-stolpov,zgodnja-doba,nedotaknjen'); eq(r.events[0].join(), 'lane-wars:kills,1,100');
    tally.add([{ e: 'tower', side: 0, slot: 0 }], st); st.sides[0].era = 4; st.sides[0].smith.pehota = 3; st.sides[0].base = 100;
    eq(reportOf(st, tally, 'lahko').ach.join(), 'prva-zmaga,vesolje,kovac,prodano'); ok(!reportOf(st, tally, 'lahko', null, 2).ach.includes('vesolje'), 'začetek v poznejši dobi');
    st.sides[0].towers[0] = { k: 'kamnomet', cd: 0 }; ok(!reportOf(st, tally, 'lahko').ach.includes('prodano'));
    st.winner = 1; r = reportOf(st, tally, 'tezko', { day: 'd', score: 700, counts: true }); eq(r.xp, 20); eq(r.submit.score, 700); eq(r.ach.join(), 'vesolje'); eq(reportOf(st, tally, 'tezko', { day: 'd', score: 700, counts: false }).submit, null);
    const ach = gameAch('lane-wars').map((a) => a.key); eq(ach.length, 21); for (const k of ['vajenec', 'ucenjak', 'poglavje-1', 'prva-zmaga', 'vesolje', 'tezko', 'brez-stolpov', 'zgodnja-doba', 'nedotaknjen', 'kovac', 'prodano', 'dve-fronti', 'zastavonosa', ...FACTION_IDS.map((f) => 'zmaga-' + f)]) ok(ach.includes(k), k);
    const quests = ctx.games.find((g) => g.id === 'lane-wars').quests; eq(quests.length, 9);
    for (const f of FACTION_IDS) { const s = createState({ factions: [f, null] }); s.winner = 0; s.over = true; const t = createTally(), q = reportOf(s, t, 'srednje'); ok(q.ach.includes('zmaga-' + f)); ok(!reportOf(s, t, 'lahko').ach.includes('zmaga-' + f)); const names = q.events.map((e) => e[0]); ok(names.includes('lane-wars:zmaga-' + f) && names.includes('lane-wars:zmaga-ljudstvo')); s.winner = 1; ok(!reportOf(s, t, 'srednje').events.some((e) => e[0].startsWith('lane-wars:zmaga'))); }
    for (const q of quests) ok(['play:lane-wars', 'daily:lane-wars', 'lane-wars:kills', 'lane-wars:doba', 'lane-wars:zmaga', 'lane-wars:zmaga-ljudstvo', 'lane-wars:bitka', 'lane-wars:tri-zvezdice', 'lane-wars:dvoboj-zmaga'].includes(q.event), q.id);
    const calls = [], hub = new Proxy({}, { get: (_, k) => async () => { calls.push(k); } });
    eq(await send(hub, r, false), false); eq(calls.length, 0); await send(hub, r, true); eq(calls.join(), 'submitScore,reportGame,reportEvent,reportEvent,awardXp,unlock');
  });

  test('lane-wars: dve stezi v stanju', () => {
    const st = rich({ lanes: [{ len: 10000 }, { len: 8000 }] });
    step(st, [{ t: 'train', side: 0, u: 'kijas', lane: 1 }, { t: 'train', side: 1, u: 'kijas' }]);
    const ev = run(st, sec(5)); eq(st.sides[0].units[0].lane, 1); ok(!ev.some((e) => e.e === 'attack'));
    const more = run(st, sec(12)); ok(more.filter((e) => e.e === 'hit').length === 0, 'enoti na različnih stezah se ne vidita');
    ok(st.sides.every((s) => s.base < R.baseHp), 'vsaka pride do svoje baze');
  });

  test('lane-wars: dosežka za Tri prelaze in zastavo', () => {
    const st = createState(mapOpts('prelazi')), tally = createTally(); st.over = true; st.winner = 0; st.flag.owner = 0;
    for (let i = 0; i < 180 * 20 - 1; i++) tally.add([], st); ok(!reportOf(st, tally, 'lahko').ach.includes('zastavonosa')); st.flag.owner = 1; tally.add([], st); st.flag.owner = 0; tally.add([], st);
    const a = reportOf(st, tally, 'lahko').ach; ok(a.includes('zastavonosa') && a.includes('dve-fronti')); eq(tally.held.join(), '3600,1');
    st.winner = 1; eq(reportOf(st, tally, 'lahko').ach.join(), 'zastavonosa'); const two = createState(mapOpts('dolini')); two.winner = 0; ok(!reportOf(two, createTally(), 'lahko').ach.includes('dve-fronti'));
  });
  const MULTI = Object.keys(MAPS).filter((k) => MAPS[k].lanes.length > 1);
  test('lane-wars: zemljevidi — podatki, ena steza ostane brez vsake sledi', () => {
    eq(JSON.stringify(createState(mapOpts('ena', { seed: 3 }))), JSON.stringify(createState({ seed: 3 }))); eq('flag' in createState(), false);
    for (const id of MULTI) {
      const M = MAPS[id], st = createState(mapOpts(id, { mods: [[], [{ target: 'pravila', stat: 'startGold', add: 7 }]] })); eq(st.lanes.map((l) => l.len).join(), M.lanes.join());
      ok(M.name && M.desc); eq(st.sides[1].gold - st.sides[0].gold, 7 * G, 'spremembe partije se dodajo zemljevidu'); eq(!!st.flag, !!M.flag); if (M.flag) ok(M.lanes[M.flag.lane]);
    }
  });
  test('lane-wars: posebni napad in krajša steza delujejo samo na svoji stezi', () => {
    const st = createState({ lanes: [{ len: 7500 }, { len: 11000 }] }); st.sides[0].specialAt = -1e6;
    const a = spawn(st, 1, 'zelvar', 1000, 0), b = spawn(st, 1, 'zelvar', 1000, 1);
    eq(check(st, { t: 'special', side: 0, lane: 2 }), 'Te steze ni'); eq(specialHits(st, 0, 1), 1);
    const ev = step(st, [{ t: 'special', side: 0, lane: 1 }]); eq(ev.find((e) => e.e === 'special').lane, 1); run(st, sec(6)); ok(b.hp < 200, 'zadeta'); eq(a.hp, 200, 'druga steza cela');
    const t = createState({ lanes: [{ len: 7500 }, { len: 11000 }] }), at = {}; spawn(t, 0, 'kijas', 0, 0); spawn(t, 0, 'kijas', 0, 1);
    while (!t.over && !at[2]) for (const e of step(t)) if (e.e === 'attack' && !e.to) at[e.id] ||= t.t;
    ok(at[1] < at[2] - 50, 'po krajši pride prej');
  });
  test('lane-wars: zastavo prevzame enota, ki pride do nje brez nasprotnika v bližini', () => {
    const flag = { lane: 1, gain: 3 }, mk = () => createState({ lanes: [{ len: 10000 }, { len: 10000 }], flag }), plain = createState({ lanes: [{ len: 10000 }, { len: 10000 }] });
    let st = mk(); eq(st.flag.owner, -1); spawn(st, 0, 'kijas', 4000, 0); run(st, sec(3)); eq(st.flag.owner, -1, 'napačna steza');
    st = mk(); const a = spawn(st, 0, 'kijas', 4000, 1); const ev = run(st, sec(3)); eq(ev.filter((e) => e.e === 'flag').length, 1); eq(st.flag.owner, 0); eq(flagIncome(st, 0), 3); eq(flagIncome(st, 1), 0);
    a.hp = 0; st.sides[0].units = []; run(st, sec(1)); eq(st.flag.owner, 0, 'ostane tudi brez enote');
    spawn(st, 1, 'kijas', 4500, 1); run(st, sec(2)); eq(st.flag.owner, 1, 'nasprotnik jo prevzame');
    st = mk(); spawn(st, 0, 'kijas', 4850, 1); spawn(st, 1, 'kijas', 4850, 1); step(st); eq(st.flag.owner, -1, 'med bojem je nihče ne prevzame');
    st = mk(); st.flag.owner = 0; run(st, sec(10)); run(plain, sec(10)); eq(st.sides[0].gold - plain.sides[0].gold, 30 * G); eq(st.sides[1].gold, plain.sides[1].gold);
    st.t = R.pressureAt; eq(flagIncome(st, 0), 0, 'ob zaostritvi usahne'); eq(flag.owner, undefined, 'podatki zemljevida ostanejo nedotaknjeni');
  });
  test('lane-wars: vsak zemljevid — kopija stanja da isti hash, zamenjava strani zrcalni izid', () => {
    for (const id of MULTI) for (const seed of [1, 2]) {
      const mk = () => { const s = createState(mapOpts(id, { seed })); s.sides.forEach((x) => { x.xp = 6000 * G; }); return s; }, n = noise(seed), log = [], p = mk(); let copy = null, took = 0, k = 0;
      while (!p.over) { const c = n(p).map((x) => (x.t === 'train' || x.t === 'special' ? { ...x, lane: k++ * 7 % 5 % p.lanes.length } : x)); if (p.t === 500) copy = JSON.parse(JSON.stringify(p)); if (copy) step(copy, c); log.push(c); took += step(p, c).filter((e) => e.e === 'flag').length; }
      ok(copy, 'partija traja dovolj dolgo'); eq(hashState(copy), hashState(p), id); if (p.flag) ok(took > 0, 'zastava je bila prevzeta');
      const q = mk(); for (const c of log) step(q, c.map((x) => ({ ...x, side: 1 - x.side })));
      eq(q.t, p.t, id); eq(q.winner, p.winner < 0 ? -1 : 1 - p.winner); eq(JSON.stringify(q.sides[1]), JSON.stringify(p.sides[0])); eq(JSON.stringify(q.sides[0]), JSON.stringify(p.sides[1])); if (p.flag) eq(q.flag.owner, p.flag.owner < 0 ? -1 : 1 - p.flag.owner);
    }
  });
  test('lane-wars: AI na več stezah — brani ogroženo, gre po zastavo, pošilja samo veljavne ukaze po vseh stezah', () => {
    const st = createState(mapOpts('prelazi')); eq(chooseLane(st, 0, laneView(st, 0)), 1, 'zastava'); st.flag.owner = 0;
    spawn(st, 1, 'zelvar', 7000, 2); spawn(st, 0, 'kijas', 100, 0); ok(laneView(st, 0)[2].threat); eq(chooseLane(st, 0, laneView(st, 0)), 2, 'obramba'); eq(laneView(st, 0)[0].threat, false);
    for (const id of MULTI) for (const l in LEVELS) {
      const sent = MAPS[id].lanes.map(() => 0);                // Lahko v posamezni partiji kako stezo spusti, zato šteje seštevek treh
      for (const k of [5, 7, 9]) { const s = createState(mapOpts(id)), a = createAi(0, 'zbiralec', l, k), b = createAi(1, 'napadalec', l, k + 1); while (!s.over) { const c = a.think(s); for (const x of c) { eq(check(s, x), '', JSON.stringify(x)); if (x.t === 'train') sent[x.lane]++; } step(s, [...c, ...b.think(s)]); } }
      ok(sent.every((x) => x > 0), `${id} ${l}: ${sent}`);
    }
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

  test('lane-wars: sama pehota v skupinah ne premaga mešane vojske niti Težko', () => {
    const wins = (mk) => { let w = 0; for (let i = 0; i < 12; i++) { const s = i % 2, a = human(s, 1000 + i * 7, { what: [0], group: 4 }), b = mk(1 - s, 1001 + i * 7, i); if (playMatch(s ? b : a, s ? a : b).winner === s) w++; } return w; };
    const m = wins((s, k) => human(s, k, { what: 'mesano', group: 4, smith: 'strelec' })), t = wins((s, k, i) => createAi(s, Object.keys(PERSONAS)[(i >> 1) % 3], 'tezko', k));
    ok(m <= 3, `proti mešani ${m}/12`); ok(t <= 7, `proti Težko ${t}/12`);
  });

  test('lane-wars: AI si zapomni, kaj je nasprotnik pošiljal, tudi ko je steza prazna', () => {
    const buys = (seen) => { let n = 0; for (let k = 0; k < 12; k++) { const st = createState(), ai = createAi(0, 'napadalec', 'tezko', k); if (seen) for (let i = 0; i < 4; i++) spawn(st, 1, 'kijas', 200 * i);
      st.sides[0].gold = 0; run(st, 30); ai.next = 0; ai.think(st); st.sides[1].units = []; run(st, 60); st.sides[0].gold = 60 * G; ai.next = 0; ai.plan = null; if (ai.think(st).some((c) => c.u === 'pracar')) n++; } return n; };
    ok(buys(true) > buys(false), `${buys(true)} / ${buys(false)}`);
  });

  test('lane-wars: dohodek raste z dobo in ga zna spremeniti pravilo ene strani', () => {
    const st = rich({ mods: [[{ target: 'pravila', stat: 'income', add: 2 }]] });
    eq(incomeOf(st.sides[1]), R.income[0]); evolve(st, 1, 4); evolve(st, 0, 4); eq(incomeOf(st.sides[1]), R.income[4]); eq(incomeOf(st.sides[0]), R.income[4] + 2); ok(R.income.every((v, i) => !i || v > R.income[i - 1]));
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

  test('lane-wars: nasvet ob porazu pove protiukrep, ki ga je manjkalo', () => {
    const s = { era: 1, mine: 0, smith: { pehota: 0, strelec: 0, oklep: 0 } }, t = (sent, causes, built = 0) => advice({ sent, causes, built }, s);
    // resnična partija uporabnika: 26 od 30 enot je bila pehota, podrli so jo strelci
    eq(t({ kijas: 22, mecevalec: 4, pracar: 2, lokostrelec: 2 }, { pracar: 16, kijas: 6, lokostrelec: 3, scitonosa: 3, zelvar: 1, creda: 1 }), 'Največ tvojih enot (19 od 30) so podrli strelci. Proti njim pošlji oklep: ' + ERAS[1].units.filter((u) => UNITS[u].cls === 'oklep').map((u) => UNITS[u].name.toLowerCase()).join(' ali ') + '.');
    ok(t({ zelvar: 20 }, { kijas: 15 }).includes('je podrla pehota. Proti njej pošlji strelce')); ok(t({ pracar: 20 }, { zelvar: 15 }).includes('je podrl oklep. Proti njemu pošlji pehoto'));
    ok(t({ kijas: 2 }, { pracar: 2 }).startsWith('Poslal si malo')); ok(t({ zelvar: 20 }, { pracar: 15 }).includes('skoraj samo oklep'));
    const mix = { zelvar: 8, pracar: 6, kijas: 6 }, even = { pracar: 5, kijas: 5, kamnomet: 8 }; ok(t(mix, even).includes('brez stolpa')); ok(t(mix, even, 1).includes('Nisi vlagal'));
    ok(advice({ sent: mix, causes: even, built: 1 }, { ...s, mine: 1 }).startsWith('Bilo je tesno')); ok(advice(createTally(), s).length > 20);
  });

  test('lane-wars: namigi pridejo ob pravem trenutku in kažejo na pravi gumb', () => {
    const by = Object.fromEntries(HINTS.map((h) => [h.id, h])), st = createState(); ok(HINTS.length <= 5); ok(!HINTS.some((h) => h.when(st)), 'na začetku ni namiga');
    st.t = 101; ok(by.enota.when(st) && !by.protiukrep.when(st));
    for (const [u, want] of [['kijas', 'strelec'], ['pracar', 'oklep'], ['zelvar', 'pehota']]) { st.sides[1].units = []; spawn(st, 1, u, 100); ok(by.protiukrep.when(st)); eq(UNITS[ERAS[0].units[by.protiukrep.mark(st)[1]]].cls, want); ok(!/undefined/.test(by.protiukrep.text(st))); }
    st.sides[1].units[0].x = 6000; ok(by.stolp.when(st)); st.sides[0].towers[0] = { k: 'kamnomet', cd: 0 }; ok(!by.stolp.when(st) && by.stolp.done(st));
    ok(!by.doba.when(st)); st.sides[0].xp = ERAS[0].next * G; ok(by.doba.when(st)); st.sides[0].era = 4; ok(!by.doba.when(st), 'v zadnji dobi ni namiga');
    ok(!by.napad.when(st)); st.t = R.specialCd; ok(!by.napad.when(st)); spawn(st, 1, 'kijas', 0); ok(by.napad.when(st));
  });

  const NOGE = (u) => (HOJA[u].zver ? 'abcd' : HOJA[u].S ? 'ab' : '').split('');
  test('lane-wars: gibi — stopalo med oporo ne drsi in noga doseže tla', () => {
    for (const u in LIKI) for (const v of [1.4, 2.4, 3.7].map((q) => q * UNITS[u].speed)) {                    // namizje, telefon, nizek ležeč telefon
      const L = cikel(u, v), h = HOJA[u], o = LIKI[u].okostje; let bilo = null, tla = 0;
      for (let i = 0; h.S && i <= 200; i++) { const p = i / 200, s = stopalo(h, L, p); if (!s.tla) { bilo = null; continue; } tla++; const prst = h.zver ? 4 : 5, f = stopalo(h, L, p, prst), x = p * L + f.x - prst * (1 - Math.cos(f.k)); if (bilo !== null) ok(Math.abs(x - bilo) < 1e-6, u + ' drsi'); bilo = x; }
      ok(!h.S || tla > 34, u + ' ' + tla); ok(!h.takt || v / L <= h.takt * 1.02, 'takt');
      if (h.r) ok(Math.abs(L / h.r / (2 * Math.PI / h.naper) % 1) < 1e-6 || Math.abs(L / h.r / (2 * Math.PI / h.naper) % 1 - 1) < 1e-6, u + ' kolo se ob ponovitvi zatakne');
      for (let i = 0; i < 48; i++) { const P = hoja(u, o, i / 48, L); for (const [,del, sklep, n] of LIKI[u].sloji.filter((x) => x[0] === 'noga')) {
        const D = LIKI[u].deli[del], m = LIKI[u].merilo / (D.vecji || 1), [jx] = o[sklep], [hx, hy] = kolk(LIKI[u], P, o[sklep]);
        const q = noga(hx, hy, jx * (LIKI[u].razpon ?? 0) + P[n + 'x'], P[n + 'y'] - (D.tla - D.glezenj) / m, (D.koleno - D.sklep[1]) / m, (D.glezenj - D.koleno) / m);
        const zgreseno = Math.hypot(q.ax - jx * (LIKI[u].razpon ?? 0) - P[n + 'x'], q.ay - P[n + 'y'] + (D.tla - D.glezenj) / m); ok(zgreseno < 0.8, `${u} ${n} ${i}: noga ne doseže za ${zgreseno.toFixed(2)}`); } }
    }
  });
  test('lane-wars: gibi — udarec na sliki in v simulaciji sta narazen največ en korak (vseh 35 enot)', () => {
    for (const u in UNITS) {
      // 1) zamah doseže vrh ob času 0
      const polje = { sekac: 'ra', praca: 'ra', scit: 'rb', jezdec: 'kx', met: 'ra', puska: 'rax', mech: 'rax', lok: 'nateg', top: 'cx', vozilo: 'cx' }[TIP[u]], f = LIKI[u] ? (t) => napad(u, LIKI[u].okostje, t - NAPAD[u].let)[polje] : zamah;
      let naj = 0, kdaj = null; for (let t = -300; t <= 200; t += 5) { const v = Math.abs(f(t) - f(t - 5)); if (v > naj + 1e-9) { naj = v; kdaj = t; } } ok(Math.abs(kdaj) <= 50, `${u}: najhitrejši del zamaha ob ${kdaj} ms`);
      // 2) napoved pred korakom z udarcem kaže natanko ta korak; prvi stik med hojo sme zgrešiti za en korak
      const st = createState(), a = spawn(st, 0, u, 4200), b = spawn(st, 1, 'mech', 4200); b.hp = 1e9; a.hp = 1e9; let n = Infinity, udarcev = 0;
      for (let i = 0; i < 260; i++) { const x0 = a.x, y0 = b.x, ev = step(st); if (ev.some((e) => e.e === 'attack' && e.side === 0)) { udarcev++; ok(Math.abs(n - 1) <= 1, `${u}: napoved ${n}`); } n = doUdarca(UNITS[u], a, R.length, b, x0, y0); }
      ok(udarcev >= 3, u + ' ' + udarcev);
    }
    const st = createState(), a = spawn(st, 0, 'pracar', 6000); a.cd = 0; const b = { x: 3500 }; eq(doUdarca(UNITS.pracar, a, R.length, b, 6000, 3500), Infinity, 'v dimu ne zamahuje'); ok(KONCNE(napad('pracar', LIKI.pracar?.okostje || LIKI.kijas.okostje, 0)));
  });
  test('lane-wars: gibi — med hojo, napadom in mirovanjem nič ne preskoči', () => {
    for (const u in LIKI) {
      let P = null; const g = createGibalec((a, b, key, drza) => { P = drza(); return P; }), v = 120, d = NAPAD[u]; let pred = null, x = 0;
      for (let ms = 0; ms < 5000; ms += 10) {
        const hodi = ms < 1500 || ms > 3700, z = ms - 2300, tau = z >= d.od && z < d.do ? z : null; if (hodi) x += v / 100; g.lik('1', u, 0, { T: ms / 50, x, v, tau, hodi, now: ms, faza: 0.2 });
        if (pred) for (const k of [...NOGE(u).flatMap((n) => [n + 'x', n + 'y']), 'hx', 'hy']) ok(Math.abs(P[k] - pred[k]) < 7, `${u} ${k} ob ${ms}: ${pred[k].toFixed(1)} → ${P[k].toFixed(1)}`);
        if (pred && Math.abs(z + d.let) > 120 && Math.abs(z) > 120) for (const k of ['nag', 'ra', 'gl', 'jz'].filter((q) => q in P)) ok(Math.abs(P[k] - pred[k]) < 0.75, `${u} ${k} ob ${ms}: ${pred[k].toFixed(2)} → ${P[k].toFixed(2)}`);
        pred = P;
      }
    }
  });
  const KONCNE = (P) => Object.values(P).every(Number.isFinite);
  test('lane-wars: liki — podatki delov so celi, vsak gib da samo števila, padec se konča na tleh', () => {
    for (const [u, L] of Object.entries(LIKI)) {
      ok(UNITS[u] && HOJA[u] && NAPAD[u], u); ok(L.sloji.every(([, del]) => del === null || L.deli[del]), u + ' sloji');
      for (const [n, a] of Object.entries(L.deli)) { const [x, y, w, h] = a.izrez; ok(x >= 0 && y >= 0 && x + w <= 1024 && y + h <= 1024 && a.sklep[0] >= x && a.sklep[0] <= x + w && a.sklep[1] >= y && a.sklep[1] <= y + h, u + ' ' + n); }
      for (let t = -1000; t <= PADEC; t += 25) ok(KONCNE(napad(u, L.okostje, t)) && KONCNE(padec(u, L.okostje, t)) && KONCNE(mirovanje(u, L.okostje, t / 1000)), u);
      const a = padec(u, L.okostje, 0), b = padec(u, L.okostje, PADEC); ok(Math.abs(b.rot) > 1.2 || b.nag > 1.2 || b.hy > a.hy + 12 || b.tema > 0.4, u + ' obleži');
    }
  });
  test('lane-wars: vsak strelec in stolp ima videz izstrelka', () => {
    for (const u in UNITS) if (UNITS[u].cls === 'strelec') ok(STYLE[u], u);
    for (const w in TOWERS) ok(STYLE[w], w); for (const k in STYLE) ok(UNITS[k] || TOWERS[k], k);
  });
}
