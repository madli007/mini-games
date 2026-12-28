/* =====================================================================
   Testi: Lane wars — drevo znanja (prompts/lane-wars/08): cene in vrstni red, izbira A/B, ponastavitev, tuj zapis, učinek vsakega vozlišča, dnevni izziv in nasprotnik brez drevesa.
   ===================================================================== */
import { ERAS, UNITS, G } from '../games/lane-wars/balance.js';
import { createState, hashState } from '../games/lane-wars/sim.js';
import { FACTION_IDS } from '../games/lane-wars/factions.js';
import { ruleOf, unitOf } from '../games/lane-wars/mods.js';
import { dailyOf } from '../games/lane-wars/daily.js';
import { MISSIONS, missionOf, missionOpts } from '../games/lane-wars/missions.js';
import { CLOUD_RULES, createTech } from '../games/lane-wars/cloud.js';
import { mergeBags } from '../shared/progress.js';
import * as T from '../games/lane-wars/tech.js';
import { zaslonDrevesa } from '../games/lane-wars/drevo.js';
import { listBitke, zemljevid, konecBitke } from '../games/lane-wars/kampanja.js';

const VSE = Object.keys(T.VOZLISCA), polno = (ab = 0) => T.VEJE.flatMap((v) => v.stopnje.map((s) => (s[ab] || s[0]).id));

export function laneWarsDrevoTests(test, { eq, ok }) {
  test('lane-wars drevo: tri veje po pet stopenj, cene 2–6, celota 60, tretja stopnja je A ali B', () => {
    eq(T.CENE.join(), '2,3,4,5,6'); eq(T.VEJE.length, 3); eq(T.porabljeno(polno()), 60); ok(T.porabljeno(polno()) <= MISSIONS.length * 3); eq(new Set(VSE).size, 18);
    for (const v of T.VEJE) { eq(v.stopnje.map((s) => s.length).join(), '1,1,2,1,1', v.id); for (const n of v.stopnje.flat()) { ok(n.name && n.ikona && /\d/.test(T.opis(n.id)), n.id); ok(!n.ch.some((c) => c[1] === 'income'), 'dohodka drevo ne spreminja'); } }
  });
  test('lane-wars drevo: nakup po vrsti in po ceni, zamenjava A/B je brezplačna, ponastavitev vrne vse', () => {
    let v = []; eq(T.stanje(v, 'v1', 1), 'drago'); eq(T.izberi(v, 'v1', 1), v); eq(T.stanje(v, 'v2', 75), 'zaprto'); eq(T.izberi(v, 'v2', 75), v); ok(!T.kajKupiti(v, 1) && T.kajKupiti(v, 2));
    for (const id of ['v1', 'v2', 'v3a']) v = T.izberi(v, id, 9); eq(v.join(), 'v1,v2,v3a'); eq(T.stanje(v, 'v1', 9), 'ima'); eq(T.stanje(v, 'v3b', 9), 'zamenjaj'); eq(T.stanje(v, 'v4', 9), 'drago'); eq(T.stanje(v, 'v4', 14), 'kupi');
    v = T.izberi(v, 'v3b', 9); eq(v.join(), 'v1,v2,v3b'); eq(T.porabljeno(v), 9); ok(!T.celaVeja(v)); for (const id of ['v4', 'v5']) v = T.izberi(v, id, 20); ok(T.celaVeja(v)); eq(T.porabljeno([]), 0);
  });
  test('lane-wars drevo: neveljavna vozlišča in tuj zapis odpadejo', () => {
    eq(T.ocisti(['v1', 'v3a', 'x', 7, null, 'v1', 'v2', 'v3a', 'v3b', 'toString', 'o2']).join(), 'v1,v2,v3a'); eq(T.ocisti(['v1', 'v2', 'v3a'], 5).join(), 'v1,v2', 'premalo zvezdic'); eq(T.ocisti(polno(), 0).length, 0); eq(T.ocisti('v1').length, 0);
    for (const z of [null, 5, 'a', [], {}, { rev: 1 }, { rev: -1, v: [] }, { rev: 2 ** 31, v: [] }, { rev: 1.5, v: [] }, { rev: '1', v: [] }]) eq(T.preveriDrevo(z), undefined); eq(JSON.stringify(T.preveriDrevo({ rev: 3, v: ['v1', 'v5'], x: 1 })), '{"rev":3,"v":["v1"]}');
  });
  test('lane-wars drevo: novejši zapis zmaga (tudi ponastavitev), osvežitev ohrani izbiro', () => {
    const m = (a, b) => mergeBags(CLOUD_RULES, { drevo: a }, { drevo: b }).drevo; eq(m({ rev: 2, v: ['v1', 'v2'] }, { rev: 3, v: [] }).v.length, 0); eq(m({ rev: 4, v: ['g1'] }, { rev: 3, v: ['v1', 'v2'] }).v.join(), 'g1'); eq(m({ rev: 3, v: ['g1'] }, { rev: 3, v: ['v1', 'v2'] }).v.join(), 'v1,v2'); eq(m({ rev: 1, v: ['g1'] }, { rev: 1e300, v: [] }).v.join(), 'g1'); eq(m({ rev: 1, v: ['g1'] }, 'smeti').v.join(), 'g1');
    const db = new Map(), store = { load: (k, d) => (db.has(k) ? JSON.parse(db.get(k)) : d), save: (k, v) => db.set(k, JSON.stringify(v)) }, a = createTech('u', store); eq(a.get().length, 0); a.set(['o1']); a.set(['o1', 'o2']); eq(createTech('u', store).get().join(), 'o1,o2'); a.set([]); eq(JSON.stringify([...db.values()].map((x) => JSON.parse(x))), '[{"rev":3,"v":[]}]'); eq(createTech('drugi', store).get().length, 0);
  });
  test('lane-wars drevo: vsako vozlišče spremeni vsaj eno številko moje strani, nasprotnikove nobene', () => {
    const plain = JSON.stringify(createState().sides[1]);
    for (const f of [null, ...FACTION_IDS]) { const opts = f ? { factions: [f, null] } : {}, base = createState(opts).sides[0];
      for (const id of VSE) { const st = createState({ ...opts, tech: [T.modsOf([id]), []] }), s = st.sides[0]; ok(JSON.stringify(s.def) !== JSON.stringify(base.def), `${f} ${id}`); eq(JSON.stringify(st.sides[1]), plain, id);
        for (const { target, stat } of T.modsOf([id])) if (target === 'pravila') ok(JSON.stringify(ruleOf(s, stat)) !== JSON.stringify(ruleOf(base, stat)), `${f} ${id} ${stat}`); } }
    for (const e of ERAS) { const s = createState({ tech: [T.modsOf(['v1', 'v3a']), []] }).sides[0]; ok(unitOf(s, e.units[0]).build < UNITS[e.units[0]].build && unitOf(s, e.units[3]).cost < UNITS[e.units[3]].cost, e.name); }
  });
  test('lane-wars drevo: velja po ljudstvu in bitki, vrstni red nakupov ne vpliva, prazno drevo je ista partija', () => {
    const tech = T.modsOf(polno()); eq(JSON.stringify(T.modsOf(polno().reverse())), JSON.stringify(tech)); eq(hashState(createState({ tech: [T.modsOf([]), []] })), hashState(createState()));
    const s = createState({ factions: ['gorjani', null], tech: [tech, []] }).sides[0]; eq(JSON.stringify(s.mods.slice(-tech.length)), JSON.stringify(tech), 'drevo je zadnje');
    for (const m of MISSIONS) { const a = createState(missionOpts(m, { faction: 'brodarji' })), b = createState(missionOpts(m, { faction: 'brodarji', tech })); eq(JSON.stringify(a.sides[1]), JSON.stringify(b.sides[1]), m.id); eq(b.sides[0].gold, a.sides[0].gold + 18 * G); ok(b.sides[0].base > a.sides[0].base); eq(hashState(createState(missionOpts(m, { tech: [] }))), hashState(createState(missionOpts(m)))); }
  });
  test('lane-wars drevo: dnevni izziv drevesa ne pozna', () => {
    for (const day of ['2026-12-26', '2026-12-28', '2027-01-05', '2027-02-14']) ok(!('tech' in dailyOf(day).opts), day);
    eq(hashState(createState(dailyOf('2026-12-30').opts)), hashState(createState({ ...dailyOf('2026-12-30').opts, tech: [T.modsOf([]), []] })));
  });
  test('lane-wars drevo in kampanja: zasloni se sestavijo (tudi »Lažje«)', () => {
    const h = zaslonDrevesa(['v1', 'v2', 'v3a'], 12, false, 'Meni'); for (const id of VSE) ok(h.includes(`data-vozlisce="${id}"`), id); ok(h.includes('zamenjaj') && h.includes('· manjka 2') && !/undefined|NaN|\$\{/.test(h));
    for (const m of MISSIONS) { const l = listBitke(m, { [m.id]: [0, 0, 2] }, ''); ok(l.includes('data-boj="2"') && l.includes(m.goal.t === 'pod-casom' ? 'minuta več' : 'trdnejša baza') && !/undefined|\$\{/.test(l), m.id); }
    ok(zemljevid({}, false, '<x>').includes('<x>')); const st = createState(); ok(konecBitke(missionOf('1-1'), st, 3, 3, false, 2).includes('+2 Znanje')); ok(!konecBitke(missionOf('1-1'), st, 1, 3, false, 0).includes('Znanje'));
  });
}
