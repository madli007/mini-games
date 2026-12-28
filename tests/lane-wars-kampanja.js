/* =====================================================================
   Testi: Lane wars — kampanja (prompts/lane-wars/07): cilji, valovi, prepovedi, šef in karavana, podatki bitk, zvezdice, odklepanje, dve napravi.
   ===================================================================== */
import { RULES as R, UNITS, G, sec } from '../games/lane-wars/balance.js';
import { createState, step, spawn, hashState } from '../games/lane-wars/sim.js';
import { check, BAN } from '../games/lane-wars/commands.js';
import { defOf, ruleOf } from '../games/lane-wars/mods.js';
import { createAi } from '../games/lane-wars/ai.js';
import { createTally } from '../games/lane-wars/stats.js';
import { reportOf } from '../games/lane-wars/report.js';
import { CLOUD_RULES, createCampaign } from '../games/lane-wars/cloud.js';
import { mergeBags } from '../shared/progress.js';
import { HINTS } from '../games/lane-wars/hints.js';
import { MISSIONS, missionOpts, missionOf, validateMission, chapterOf, isBoss, goalText, banText } from '../games/lane-wars/missions.js';
import * as K from '../games/lane-wars/campaign.js';

const run = (st, n) => { const ev = []; for (let i = 0; i < n && !st.over; i++) ev.push(...step(st)); return ev; };
const GOALS = { baza: {}, prezivi: { until: sec(20) }, 'pod-casom': { until: sec(20) }, ubij: {}, karavana: {} };
const sef = { t: 10, side: 1, u: 'mamut', name: 'Šef', hp: 300, dmg: 200, cost: 400 }, karavana = { t: 10, side: 0, u: 'zelvar', name: 'Voz', hp: 200, speed: 50 };
const battle = (t, extra) => createState({ goals: [{ t, ...GOALS[t] }], ...(t === 'ubij' && { sef }), ...(t === 'karavana' && { karavana }), ...extra });

export function laneWarsKampanjaTests(test, { eq, ok }) {
  test('lane-wars kampanja: padec moje baze je pri vsakem cilju poraz, padec nasprotnikove zmaga', () => {
    for (const t of Object.keys(GOALS)) for (const side of [0, 1]) {
      const st = battle(t); run(st, 15); st.sides[side].base = 0; step(st); ok(st.over, t); eq(st.winner, 1 - side, t); eq(st.reason, 'baza');
    }
    for (const t of ['prezivi', 'ubij', 'karavana', 'pod-casom']) { const st = battle(t); run(st, 15); for (const s of st.sides) s.base = 0; step(st); eq(st.winner, 1, t + ': obe bazi hkrati je poraz'); }
  });
  test('lane-wars kampanja: preživetje in časovna omejitev', () => {
    const a = battle('prezivi'); run(a, sec(20) - 1); ok(!a.over); step(a); eq(a.winner, 0); eq(a.reason, 'prezivi'); eq(a.t, sec(20));
    const b = battle('pod-casom'); run(b, sec(30)); eq(b.winner, 1); eq(b.reason, 'pod-casom'); eq(b.t, sec(20));
    for (const t of ['ubij', 'karavana']) { const st = battle(t, { [t === 'ubij' ? 'sef' : 'karavana']: { ...(t === 'ubij' ? sef : karavana), t: R.end - 2, speed: 1 } }); run(st, R.end + 5); eq(st.winner, 1, t + ' ob koncu časa'); eq(st.t, R.end); }
  });
  test('lane-wars kampanja: šef ima svoje številke, njegov padec je zmaga', () => {
    const st = battle('ubij'), ev = run(st, 11), a = st.sides[1].units[0], d = defOf(st.sides[1], a); ok(!st.over); ok(ev.some((e) => e.e === 'spawn' && e.as === 'sef')); eq(a.as, 'sef');
    eq(d.hp, UNITS.mamut.hp * 3); eq(d.dmg, UNITS.mamut.dmg * 2); eq(d.name, 'Šef'); eq(a.hp, d.hp); eq(d.traits.zalet, UNITS.mamut.traits.zalet); eq(UNITS.mamut.hp, 254, 'osnovna enota ostane');
    const gold = st.sides[0].gold; a.hp = 1; spawn(st, 0, 'pracar', R.length - a.x - 400); step(st); eq(st.winner, 0); eq(st.reason, 'ubij'); ok(st.sides[0].gold >= gold + 400 * ruleOf(st.sides[0], 'killGold') / 100 * G, 'nagrada po ceni šefa');
    const early = battle('ubij'); run(early, 5); ok(!early.over, 'pred prihodom šefa se bitka ne konča');
  });
  test('lane-wars kampanja: karavana ne napada, ne ovira kolone in pride na cilj', () => {
    const st = battle('karavana'); run(st, 11); const v = st.sides[0].units[0]; eq(v.as, 'karavana'); v.x = 2000; const fast = spawn(st, 0, 'kijas', 1700), close = spawn(st, 0, 'zelvar', 2100), was = v.x;
    run(st, 5); eq(v.x, was + 5 * 50, 'voz gre mimo soborca pred sabo'); ok(fast.x > 1700 + 4 * UNITS.kijas.speed, 'voz enote ne ustavi'); ok(close.x > 2100);
    st.sides[0].units = [v]; const foe = spawn(st, 1, 'zelvar', R.length - v.x - 250), hp = foe.hp, vhp = v.hp, x = v.x; const ev = run(st, 40); eq(foe.hp, hp, 'ne napada'); eq(v.x, x, 'pred nasprotnikom stoji'); ok(v.hp < vhp, 'spredaj je tarča'); ok(!ev.some((e) => e.e === 'attack' && e.side === 0));
    st.sides[1].units = []; v.x = R.length - R.contact - 20; run(st, 3); eq(st.winner, 0); eq(st.reason, 'karavana');
    const b = battle('karavana'); run(b, 12); b.sides[0].units[0].hp = 0; b.sides[0].units.length = 0; step(b); eq(b.winner, 1); eq(b.reason, 'karavana');
  });
  test('lane-wars kampanja: karavana za prvo enoto ni tarča', () => {
    const st = battle('karavana'); run(st, 11); const v = st.sides[0].units[0], hp = v.hp; v.x = 3000; const a = spawn(st, 0, 'zelvar', 3300); a.hp = 1e6; spawn(st, 1, 'kijas', R.length - 3600); spawn(st, 1, 'pracar', R.length - 3900); run(st, 3); eq(v.hp, hp); ok(a.hp < 1e6);
  });
  test('lane-wars kampanja: valovi pridejo ob svojem času, zastonj in na svojo stezo', () => {
    const st = createState({ lanes: [{ len: 10000 }, { len: 10000 }], waves: [{ t: 30, side: 1, u: 'lovec', lane: 1, n: 3 }, { t: 40, u: 'pracar' }], factions: [null, 'stepnjaki'] });
    run(st, 29); eq(st.sides[1].units.length, 0); const gold = st.sides[1].gold, ev = run(st, 20), units = st.sides[1].units; eq(units.filter((u) => u.lane === 1 && u.u === 'lovec').length, 3); eq(units.filter((u) => u.u === 'pracar' && u.lane === 0).length, 1);
    ok(st.sides[1].gold > gold); eq(ev.filter((e) => e.e === 'val').length, 2); eq(ev.filter((e) => e.e === 'spawn' && e.val).length, 4);
  });
  test('lane-wars kampanja: prepovedi zavrnejo ukaze z razlogom, samo za svojo stran, AI jih upošteva', () => {
    const st = createState({ ban: [['stolpi', 'elita', 'nalozbe', 'napad', 'strelec'], []], maxEra: [0, 1] }), no = (c, side = 0) => check(st, { ...c, side }).startsWith(BAN); for (const s of st.sides) { s.gold = 9e5; s.xp = 9e5; } st.t = sec(70);
    const all = [{ t: 'tower', slot: 0, k: 'kamnomet' }, { t: 'buySlot' }, { t: 'train', u: 'mamut' }, { t: 'train', u: 'pracar' }, { t: 'smith', cls: 'pehota' }, { t: 'mine' }, { t: 'special' }, { t: 'evolve' }];
    for (const c of all) { ok(no(c), c.t); eq(check(st, { ...c, side: 1 }), '', 'druga stran ' + c.t); } eq(check(st, { t: 'train', u: 'kijas', side: 0 }), '');
    step(st, [{ t: 'evolve', side: 1 }]); ok(no({ t: 'evolve' }, 1), 'samo en prehod'); ok(!HINTS.find((h) => h.id === 'stolp').when(st)); ok(!HINTS.find((h) => h.id === 'doba').when(st));
    for (const level of ['lahko', 'tezko']) { const s = createState({ ban: [['stolpi', 'elita', 'nalozbe', 'napad'], []], maxEra: [0, 0], mods: [[], [{ target: 'pravila', stat: 'baseHp', add: 90000 }]] }), me = createAi(0, 'stolpar', level, 3); let sent = 0; while (s.t < sec(150) && !s.over) { const c = me.think(s); for (const x of c) { eq(check(s, x), ''); ok(x.t === 'train' && !UNITS[x.u].elite); sent++; } step(s, c); } ok(sent > 8, `${level}: AI kljub prepovedim pošilja (${sent})`); }
  });
  test('lane-wars kampanja: začetna doba vsake strani, stolpi in enote', () => {
    const st = createState({ eras: [1, 2], units: [[{ u: 'kijas', x: 500 }], []], towers: [[], ['kamnomet', 'skalomet']] }); eq(st.sides.map((s) => s.era).join(), '1,2'); eq(st.sides[1].base, 1000); eq(st.sides[0].units[0].x, 500); eq(st.sides[1].slots, 2); eq(st.sides[1].towers[1].k, 'skalomet');
  });
  test('lane-wars kampanja: podatki vseh bitk so veljavni, napake se najdejo', () => {
    MISSIONS.forEach((m, i) => { eq(validateMission(m).join(), ''); ok(goalText(m).length > 10); banText(m); if (i) ok(m.id > MISSIONS[i - 1].id, 'vrstni red'); });
    const chapters = [...new Set(MISSIONS.map(chapterOf))]; chapters.forEach((c, i) => { eq(c, i); const list = MISSIONS.filter((m) => chapterOf(m) === c); eq(list.length, 5, 'poglavje je celo'); ok(isBoss(list[4]) && list[4].goal.t === 'ubij'); if (c) ok(list.some((m) => m.map !== 'ena'), 'bitka na več stezah'); });
    eq(MISSIONS.length, 25); for (const t of Object.keys(GOALS)) ok(MISSIONS.filter((x) => x.goal.t === t).length >= 2, 'cilj vsaj dvakrat: ' + t); for (let c = 0; c < 5; c++) ok(MISSIONS.some((x) => chapterOf(x) === c && !x.ban?.[0].includes('elita') && x.stars.some((s) => s.t === 'elita')) , 'elita v poglavju ' + (c + 1));
    const m = MISSIONS[0]; for (const bad of [{ id: 'x' }, { goal: { t: 'prezivi' } }, { goal: { t: 'ubij' } }, { stars: [m.stars[0], m.stars[0]] }, { waves: [{ at: 5, u: 'ni', n: 1 }] }, { waves: [{ at: 5, u: 'kijas', n: 1 }] }, { waves: [{ at: 5, u: 'pracar', n: 1, lane: 1 }] }, { ban: [['nic'], []] }, { stars: [{ t: 'elita' }, { t: 'cas', s: 60 }] }, { era: [1, 0] }]) ok(validateMission({ ...m, ...bad }).length, JSON.stringify(bad));
  });
  test('lane-wars kampanja: vsaka bitka da isti hash s kopijo stanja sredi boja', () => {
    for (const m of MISSIONS) {
      const st = createState(missionOpts(m, { seed: 5, faction: 'gorjani' })), ais = () => [createAi(0, 'napadalec', 'tezko', 5), createAi(1, 'napadalec', 'lahko', 6)], go = (s, a, n) => { for (let i = 0; i < n && !s.over; i++) step(s, [...a[0].think(s), ...a[1].think(s)]); };
      go(st, ais(), sec(100)); const copy = JSON.parse(JSON.stringify(st)); go(st, ais(), sec(60)); go(copy, ais(), sec(60)); eq(hashState(st), hashState(copy), m.id);
    }
  });
  test('lane-wars kampanja: »Lažje« da igralcu več zlata in trdnejšo bazo, nasprotniku nič', () => {
    for (const m of MISSIONS) { const a = createState(missionOpts(m)), b = createState(missionOpts(m, { easy: true })); ok(b.sides[0].gold > a.sides[0].gold && b.sides[0].base > a.sides[0].base, m.id); eq(b.sides[1].gold, a.sides[1].gold); eq(b.sides[1].base, a.sides[1].base); if (m.goal.t === 'pod-casom') eq(b.goals[0].until, a.goals[0].until + sec(60)); else eq(b.goals[0].until, a.goals[0].until); }
  });
  test('lane-wars kampanja: zvezdice — zmaga, dodatna pogoja, »Lažje« samo prva', () => {
    const m = { stars: [{ t: 'baza', n: 70 }, { t: 'uboji', n: 5 }] }, st = createState(), t = createTally(), me = st.sides[0]; eq(K.starsOf(m, st, t), 0); st.winner = 1; eq(K.starsOf(m, st, t), 0); st.winner = 0; eq(K.starsOf(m, st, t), 3); me.stats.kills = 5; eq(K.starsOf(m, st, t), 7); eq(K.starsOf(m, st, t, true), 1); me.base = 340; eq(K.starsOf(m, st, t), 5);
    eq(K.starState(m, st, t).join(), 'ne,da'); me.stats.kills = 0; eq(K.starState(m, st, t).join(), 'ne,caka'); eq(K.count(5), 2);
    const is = (s) => K.ZVEZDICE[s.t].ok(st, t, s); ok(is({ t: 'brez-stolpa' }) && is({ t: 'brez-elite' }) && is({ t: 'brez-napada' }) && is({ t: 'brez-nalozb' }) && !is({ t: 'elita' })); t.sent.mamut = 1; me.mine = 1; me.stats.specials = 1; t.add([{ e: 'tower', side: 0 }], st);
    ok(!is({ t: 'brez-stolpa' }) && !is({ t: 'brez-elite' }) && !is({ t: 'brez-napada' }) && !is({ t: 'brez-nalozb' }) && is({ t: 'elita' })); st.t = sec(61); ok(!is({ t: 'cas', s: 60 })); me.stats.lost = 4; ok(!is({ t: 'izgube', n: 3 }) && is({ t: 'izgube', n: 4 }));
  });
  test('lane-wars kampanja: zvezdice se seštevajo, bitke se odpirajo po vrsti, pomoč po drugem porazu', () => {
    let p = {}; const [a, b] = MISSIONS; ok(K.unlocked(p, a.id) && !K.unlocked(p, b.id)); p = K.record(p, a.id, 0, 900); ok(!K.easyOffered(p, a.id)); p = K.record(p, a.id, 0, 900); ok(K.easyOffered(p, a.id) && !K.unlocked(p, b.id));
    p = K.record(p, a.id, 1, 1000, true); eq(p[a.id].join(), '1,0,2', 'čas z »Lažje« ne šteje'); ok(K.unlocked(p, b.id) && !K.easyOffered(p, a.id)); p = K.record(p, a.id, 3, 1200); p = K.record(p, a.id, 5, 1500); eq(p[a.id].join(), '7,1200,2'); eq(K.stars(p), 3); eq(K.current(p), b); eq(K.nextOf(a.id), b); eq(K.nextOf(MISSIONS.at(-1).id), null);
    eq(K.achievements(p).join(), ''); for (const m of MISSIONS.filter((x) => chapterOf(x) === 0)) p = K.record(p, m.id, 1, 1000); eq(K.achievements(p).join(), 'poglavje-1'); for (const m of MISSIONS) p = K.record(p, m.id, 1, 1000); eq(K.achievements(p).join(), 'poglavje-1,kampanja'); for (const m of MISSIONS) p = K.record(p, m.id, 7, 1000); eq(K.stars(p), 75); eq(K.achievements(p).join(), 'poglavje-1,kampanja,vse-zvezdice');
  });
  test('lane-wars kampanja: dve napravi — unija zvezdic, krajši čas, pokvarjen zapis se zavrže', () => {
    eq(JSON.stringify(K.mergeProgress({ '1-1': [3, 900, 1], '1-2': [1, 0, 2] }, { '1-1': [5, 800, 0], '1-2': [1, 700, 0], '1-3': [0, 0, 1] })), JSON.stringify({ '1-1': [7, 800, 1], '1-2': [1, 700, 2], '1-3': [0, 0, 1] }));
    eq(JSON.stringify(K.checkProgress({ '1-1': [7, 800, 0], '9-9': [7, 1, 0], '1-2': [8, 1, 0], '1-3': [2, 5, 0], '1-4': 'x', '1-5': [0, 50, 0], '5-5': [1, 600] })), JSON.stringify({ '1-1': [7, 800, 0], '5-5': [1, 600, 0] }), 'poznejša poglavja ostanejo'); for (const x of [null, 5, 'a', []]) eq(K.checkProgress(x), undefined);
    const out = mergeBags(CLOUD_RULES, { kampanja: { '1-1': [1, 900, 0] } }, { kampanja: { '1-1': [5, 950, 0] } }); eq(out.kampanja['1-1'].join(), '5,900,0'); eq(mergeBags(CLOUD_RULES, { kampanja: { '1-1': [1, 900, 0] } }, { kampanja: 'smeti' }).kampanja['1-1'].join(), '1,900,0');
    const db = new Map(), store = { load: (k, d) => (db.has(k) ? JSON.parse(db.get(k)) : d), save: (k, v) => db.set(k, JSON.stringify(v)) }; createCampaign('u', store).record('1-1', 7, 800, false); eq(createCampaign('u', store).get()['1-1'].join(), '7,800,0', 'osvežitev'); eq(Object.keys(createCampaign('v', store).get()).length, 0, 'drug igralec');
  });
  test('lane-wars kampanja: oddaja v hub — XP kot proti AI, brez dosežkov igre proti AI', () => {
    const st = createState(missionOpts(missionOf('1-1'), { faction: 'gorjani' })), t = createTally(); st.over = true; st.winner = 0; st.sides[0].stats.kills = 9;
    const r = reportOf(st, t, 'lahko', null, 0, { mask: 7, all: 7, ach: ['poglavje-1'] }), names = r.events.map((e) => e[0]); eq(r.xp, 60); eq(r.ach.join(), 'poglavje-1'); eq(r.submit, null); ok(r.game.won); ok(['lane-wars:zmaga', 'lane-wars:bitka', 'lane-wars:tri-zvezdice', 'lane-wars:kills', 'lane-wars:zmaga-gorjani'].every((n) => names.includes(n)) && !names.includes('lane-wars:doba'));
    const l = reportOf(st, t, 'lahko', null, 0, { mask: 0, all: 7, ach: [] }); eq(l.xp, 20); ok(!l.game.won && l.events.every((e) => e[0] === 'lane-wars:kills'));
  });
}
