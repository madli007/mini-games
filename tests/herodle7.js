/* =====================================================================
   Testi Herodla — prompt 68 (Vsiljivec 🕵️, Časovni trak ⏳, ultra dan 💎).
   Registrira jih tests/tests.js. ctx.herodleSql: supabase/games/herodle.sql
   ===================================================================== */
import { HEROES } from '../games/herodle/heroes.js';
import * as HL from '../games/herodle/logic.js';
import * as G from '../games/herodle/groups.js';
import * as O from '../games/herodle/oddone.js';
import * as T from '../games/herodle/timeline.js';
import * as C from '../games/herodle/collection.js';
import * as store from '../games/herodle/store.js';
import { klasikaIds } from '../games/herodle/daily.js';
import { dayStatsHtml } from '../games/herodle/stats-day.js';

/**
 * @param {(name:string, fn:Function)=>void} test
 * @param {{eq:Function, ok:Function}} h
 */
export function herodle7Tests(test, { eq, ok }) {
  const byId = new Map(HEROES.map(h => [h.id, h]));
  const FROM = HL.MODES_V4_FROM;
  const MON = '2026-12-21', WED = '2026-12-23', SAT = '2026-12-19', SUN = '2026-12-20';
  const answersFor = (p, good, ms = 5000) => p.rounds.map((r, i) => {
    const id = i < good ? r.odd : r.ids.find(x => x !== r.odd);
    return O.step(p, [], i, id, ms).answer;
  });

  test('herodle7: Vsiljivec — 2000 seedov: enoličen vsiljivec, brez ponovitve lika ali kategorije v dnevu', () => {
    let similar = 0, n = 0;
    for (let i = 0; i < 2000; i++) {
      const p = O.generate(HEROES, 'test-' + i, HL.addDays(FROM, i % 400));
      eq(O.validatePuzzle(p, HEROES).join('; '), '', `seed ${i}`);
      for (const r of p.rounds) { n++; if (r.decoy) similar++; }
    }
    ok(similar / n >= 0.85, `podobnih vsiljivcev samo ${Math.round(100 * similar / n)} %`);
    return `${n} rund, ${Math.round(100 * similar / n)} % s podobnim vsiljivcem`;
  });

  test('herodle7: Vsiljivec — validatePuzzle zazna dvoumno rundo', () => {
    const p = O.generate(HEROES, 'x', FROM);
    const r = p.rounds[0];
    const bad = { ...p, rounds: [{ ...r, odd: r.ids.find(i => i !== r.odd) }, ...p.rounds.slice(1)] };
    ok(O.validatePuzzle(bad, HEROES).length > 0);
    // štirje iz Marvela in en iz DC, ki ni vsiljivec → univerzum izloči napačnega
    const amb = { ...p, rounds: [{ ids: ['black-widow', 'black-panther', 'black-bolt', 'black-canary', 'hulk'], odd: 'hulk', cat: 'r:ime-crna' }, ...p.rounds.slice(1)] };
    ok(O.validatePuzzle(amb, HEROES).some(e => e.includes('x:marvel izloči black-canary')));
  });

  test('herodle7: Vsiljivec — deterministika, težavnost po rundah in dnevu, liki po prepoznavnosti', () => {
    const s = d => JSON.stringify(O.generate(HEROES, O.offlineSeed(d), d));
    eq(s(FROM), s(FROM));
    ok(s(FROM) !== s(HL.addDays(FROM, 7)));
    const sum = { 1: [0, 0, 0], 3: [0, 0, 0] };
    for (let i = 0; i < 280; i++) {
      const d = HL.addDays(FROM, i), l = HL.dayLevel(d), p = O.generate(HEROES, 'lvl', d);
      eq(p.rounds.map(r => r.d).join(), O.PROFILE[l].join(), d);
      if (sum[l]) { sum[l][0] += p.rounds.reduce((a, r) => a + r.d, 0); sum[l][1]++; sum[l][2] += p.rounds.flatMap(r => r.ids).reduce((a, x) => a + byId.get(x).fame, 0) / 25; }
    }
    ok(sum[1][0] / sum[1][1] < sum[3][0] / sum[3][1], 'vikend ima težje kategorije');
    ok(sum[1][2] / sum[1][1] < sum[3][2] / sum[3][1], 'vikend ima manj znane like');
  });

  test('herodle7: Vsiljivec — razlog drži (iz podatkov)', () => {
    const { list } = O.allCategories(HEROES);
    const kinds = { cat: 0, universe: 0, none: 0 };
    for (let i = 0; i < 300; i++) {
      for (const r of O.generate(HEROES, 'razlog-' + i, HL.addDays(FROM, i)).rounds) {
        const inner = s => s.replace(/»/g, '›').replace(/«/g, '‹');
        ok(r.reason.includes(`»${inner(r.label)}«`), r.reason);
        ok(!HL.leaksName(r.reason.replace(/»[^«]*«/g, ''), byId.get(r.odd)), 'razlog ne imenuje lika');
        if (r.decoy === 'universe') {
          kinds.universe++;
          const u = byId.get(r.odd).universe;
          ok(r.ids.every(x => byId.get(x).universe === u) && r.reason.startsWith(`Isti univerzum (${u})`), r.reason);
        } else if (r.decoy) {
          kinds.cat++;
          const c = list.find(x => x.id === r.decoy);
          ok(r.ids.every(x => c.ids.has(x)), `${r.decoy} ne velja za vseh pet`);
          ok(r.reason.startsWith(`»${inner(c.label)}« velja za vseh pet`), r.reason);
        } else { kinds.none++; ok(r.reason.startsWith('Ni član: '), r.reason); }
      }
    }
    ok(kinds.cat > kinds.none, JSON.stringify(kinds));
  });

  test('herodle7: Vsiljivec — pravila: ena napaka ne konča, ista runda drugič zavrnjena, meja časa, rešeno ≥ 4/5', () => {
    const p = O.generate(HEROES, 'p', WED);
    const wrong = p.rounds[0].ids.find(x => x !== p.rounds[0].odd);
    let a = O.step(p, [], 0, wrong, 99e9);
    eq(a.kind, 'answer'); eq(a.answer.ok, false); eq(a.answer.ms, O.MAX_MS); eq(a.answer.odd, p.rounds[0].odd);
    eq(O.step(p, a.answers, 0, p.rounds[0].odd).kind, 'answered');
    eq(O.step(p, a.answers, 1, p.rounds[0].odd).kind, 'invalid', 'lik ni v tej rundi');
    eq(O.step(p, a.answers, 7, 'thor').kind, 'invalid');
    let list = a.answers;
    for (let r = 1; r < 5; r++) list = O.step(p, list, r, p.rounds[r].odd, 2000).answers;
    const s = O.summary(list);
    eq([s.correct, s.solved, s.lost].join(), '4,true,false');
    eq(O.step(p, list, 0, wrong).kind, 'finished');
    eq(O.summary(answersFor(p, 3)).lost, true);
    eq(O.summary(list.slice(0, 4)).finished, false);
  });

  test('herodle7: Vsiljivec — lestvica (pravilni, nato čas) in XP', () => {
    ok(O.scoreOf(5, 90000) < O.scoreOf(4, 1000), 'več pravilnih je bolje (asc)');
    ok(O.scoreOf(5, 30000) < O.scoreOf(5, 31000), 'nato krajši čas');
    ok(O.scoreOf(5, 9e9) < O.scoreOf(4, 0), 'predolg čas ne preskoči razreda');
    eq(O.fmtScore(O.scoreOf(4, 38200)), '4/5 · 38 s'); eq(O.fmtScore(O.scoreOf(0, 75000)), '0/5 · 1 min 15 s');
    eq([O.xpFor({ correct: 5 }), O.xpFor({ correct: 4 }), O.xpFor({ correct: 5, hardDay: true }), O.xpFor({ correct: 0, hardDay: true })].join(), '15,8,20,0');
  });

  test('herodle7: Trak — 2000 seedov: različna leta (enolično), razmiki po dnevu, brez dvomljivih likov', () => {
    for (let i = 0; i < 2000; i++) {
      const d = HL.addDays(FROM, i % 400), p = T.generate(HEROES, 't-' + i, d);
      eq(T.validatePuzzle(p, HEROES).join('; '), '', `seed ${i}`);
      const y = p.ids.map(x => T.yearOf(byId.get(x), p.key));
      eq(new Set(y).size, 5);
      if (HL.dayLevel(d) < 3) for (let k = 1; k < 5; k++) ok(y[k] - y[k - 1] >= 3, `${d}: ${y}`);
      for (const x of p.ids) ok(!byId.get(x).unsure.includes(T.KEYS[p.key].field), x);
      if (p.key === 'mcu') ok(p.ids.every(x => byId.get(x).inMcu), 'le liki MCU');
    }
  });

  test('herodle7: Trak — merilo 4 : 3, nedelja MCU; deterministika; brez današnjih likov Klasike', () => {
    const w = Array.from({ length: 7 }, (_, i) => T.criterion(HL.addDays(MON, i)));
    eq(w.filter(k => k === 'comic').length, 4); eq(w.filter(k => k === 'mcu').length, 3); eq(T.criterion(SUN), 'mcu');
    for (let i = 0; i < 60; i++) {
      const d = HL.addDays(FROM, i), ex = klasikaIds(HEROES, d);
      eq(ex.length, 3);
      const p = T.generate(HEROES, T.offlineSeed(d), d, { exclude: ex });
      eq(p.ids.filter(x => ex.includes(x)).join(), '', d);
      eq(JSON.stringify(p), JSON.stringify(T.generate(HEROES, T.offlineSeed(d), d, { exclude: ex })));
    }
    // izključitev res deluje tudi, ko bi bil lik sicer izbran
    const p = T.generate(HEROES, 'e', SAT);
    ok(!T.generate(HEROES, 'e', SAT, { exclude: [p.ids[0]] }).ids.includes(p.ids[0]));
  });

  test('herodle7: Trak — barve, zaklenjena mesta, premikanje, trije poskusi', () => {
    const p = { ids: ['a', 'b', 'c', 'd', 'e'] };
    eq(T.colorsFor(p.ids, ['a', 'c', 'b', 'e', 'd']).join(''), 'gyyyy');
    eq(T.colorsFor(p.ids, ['e', 'b', 'c', 'd', 'a']).join(''), 'rgggr');
    let s = T.step(p, T.freshGame(), ['a', 'd', 'c', 'b', 'e']);
    eq(s.kind, 'try'); eq(s.colors.join(''), 'grgrg');
    const lock = T.lockedIdx(s.state.colors);
    eq(lock.join(), '0,2,4');
    // zaklenjen žeton se ne premakne, ostali ga preskočijo
    eq(T.moveItem(['a', 'd', 'c', 'b', 'e'], lock, 1, 3).join(''), 'abcde');
    eq(T.moveItem(['a', 'd', 'c', 'b', 'e'], lock, 0, 3).join(''), 'adcbe', 'zaklenjenega ni mogoče prijeti');
    eq(T.moveItem(['a', 'd', 'c', 'b', 'e'], lock, 1, 2).join(''), 'adcbe', 'na zaklenjeno mesto ni mogoče');
    eq(T.moveItem(['a', 'b', 'c', 'd', 'e'], [], 0, 4).join(''), 'bcdea');
    eq(T.step(p, s.state, ['d', 'a', 'c', 'b', 'e']).kind, 'invalid', 'premaknjeno zaklenjeno mesto');
    eq(T.step(p, s.state, ['a', 'd', 'c', 'b', 'e']).kind, 'repeat', 'ista razvrstitev ne stane');
    eq(T.step(p, s.state, ['a', 'a', 'c', 'b', 'e']).kind, 'invalid');
    const w = T.step(p, s.state, ['a', 'b', 'c', 'd', 'e']);
    eq(w.state.solved, true); eq(T.step(p, w.state, ['a', 'b', 'c', 'd', 'e']).kind, 'finished');
    let l = T.step(p, T.freshGame(), ['b', 'c', 'd', 'e', 'a']).state;
    l = T.step(p, l, ['c', 'd', 'e', 'a', 'b']).state;
    eq(l.lost, false);
    l = T.step(p, l, ['d', 'e', 'a', 'b', 'c']).state;
    eq(l.lost, true); eq(l.tries.length, 3);
    eq([T.scoreOf({ solved: true, tries: 2 }), T.scoreOf({ solved: false, tries: 3 })].join(), '2,4');
    eq([T.xpFor({ solved: true, tries: 1 }), T.xpFor({ solved: true, tries: 3, hardDay: true }), T.xpFor({ solved: false, tries: 3 })].join(), '25,20,0');
  });

  test('herodle7: deljenje — oblika in brez imen', () => {
    const p = O.generate(HEROES, 'share', WED);
    const a = answersFor(p, 5, 7600).map((x, i) => (i === 2 ? { ...x, ok: false } : x));
    eq(O.shareText({ date: WED, answers: a }), `Herodle #${HL.puzzleNumber(WED)}${HL.chiliTag(WED)} · 🕵️ Vsiljivec 4/5 · 38 s\n🟩🟩🟥🟩🟩`);
    const t = T.generate(HEROES, 'share', SUN);
    const st = T.step(t, T.step(t, T.freshGame(), [t.ids[1], t.ids[0], ...t.ids.slice(2)]).state, t.ids).state;
    const txt = T.shareText({ date: SUN, solved: true, colors: st.colors, key: t.key });
    eq(txt, `Herodle #${HL.puzzleNumber(SUN)}${HL.chiliTag(SUN)} · ⏳ Trak 2/3 (MCU)\n🟨🟨🟩🟩🟩\n🟩🟩🟩🟩🟩`);
    eq(T.shareLine({ solved: false, colors: st.colors, key: 'comic' }), '⏳ Trak X/3 (strip)');
    const both = O.shareText({ date: WED, answers: a }) + txt;
    for (const r of p.rounds) ok(!both.includes(r.label), r.label);
    for (const id of [...p.rounds.flatMap(r => r.ids), ...t.ids]) ok(!HL.leaksName(both, byId.get(id)), id);
  });

  test('herodle7: ultra dan — vsi dnevni načini; popolni in super dan ostaneta enaka', () => {
    const win = { solved: true }, st = { 'klasika-dc': win };
    for (const m of HL.ULTRA_MODES.slice(1)) st[m] = win;
    eq(HL.ULTRA_MODES.length, 9);
    ok(HL.isUltraDay(st, FROM), 'kateri koli bazen Klasike');
    eq(HL.isUltraDay(st, HL.addDays(FROM, -1)), false, 'pred začetkom ga ni');
    for (const m of HL.ULTRA_MODES.slice(1)) eq(HL.isUltraDay({ ...st, [m]: { solved: false, lost: true } }, FROM), false, m);
    eq(HL.isUltraDay({ ...st, emoji: { solved: true, gaveUp: true } }, FROM), false, 'predano ne šteje');
    const only = { klasika: win, emoji: win, kostum: win, dosje: win };
    ok(HL.isPerfectDay(only)); eq(HL.isUltraDay(only, FROM), false);
    eq(HL.isPerfectDay({ ...st, dosje: {} }), false);
    eq(G.SUPER_LINE, '🌟 Super dan');
    store.setScope('t68u-' + Date.now());
    ok(store.markUltra(FROM)); eq(store.markUltra(FROM), false, 'nagrada le enkrat'); eq(store.ultraDays().join(), FROM);
    eq(store.perfectDays().length + store.superDays().length, 0);
    eq(store.mergeValue('ultra-days', ['2026-12-18'], [FROM]).join(), `${FROM},2026-12-18`);
  });

  test('herodle7: načina v seznamih — od dneva izvedbe, brez lika dneva', () => {
    for (const m of HL.V4_MODE_IDS) {
      ok(HL.EVERY_MODE_IDS.includes(m)); ok(!HL.ALL_MODE_IDS.includes(m)); ok(!HL.FILL_ORDER.includes(m)); ok(!HL.isHintMode(m));
      eq(HL.modeOnDate(m, HL.addDays(FROM, -1)), false); eq(HL.modeOnDate(m, FROM), true);
    }
    eq(HL.modeOnDate('opis', '2026-12-07'), false); eq(HL.modeOnDate('skupine', '2026-11-22'), true);
    eq(HL.modeLabel('vsiljivec') + HL.modeIcon('trak') + HL.modeLabel('skupine'), 'Vsiljivec⏳Skupine');
  });

  test('herodle7: Herodex — pravilne runde in razvrščen trak so 👁️ videni; arhiv ne vpliva na niz', () => {
    const ev = C.historyEvents([{ kind: 'g', mode: 'vsiljivec', date: FROM, game: { seen: ['thor', 'hulk', 'ni-ga'] } }, { kind: 'a', mode: 'trak', date: FROM, game: { seen: ['loki'] } },
      { kind: 'g', mode: 'trak', date: FROM, game: { lost: true, seen: [] } }], new Set(byId.keys()));
    eq(ev.map(e => `${e.heroId}:${e.ev.t}:${e.ev.src}`).join(), 'thor:0:dan,hulk:0:dan,loki:0:arhiv');
    eq(C.applyEvent({ thor: { t: 2, d: FROM } }, 'thor', ev[0].ev).entry.t, 2, 'stopnja se ne zniža');
    ok(C.entryLine(ev[0].ev).startsWith('Viden: '), C.entryLine(ev[0].ev));
    store.setScope('t68a-' + Date.now());
    const v = store.archiveView();
    v.saveGame('vsiljivec', FROM, { ...O.freshGame(), solved: true });
    v.recordDay('vsiljivec', FROM, { solved: true, attempts: 5 });
    eq(Object.keys(store.statsDays('vsiljivec')).length, 0); ok(!store.loadGame('vsiljivec', FROM).solved);
    ok(store.loadArchive('vsiljivec', FROM).solved);
  });

  test('herodle7: statistika dneva — Vsiljivec (pravilni, čas), Trak (poskusi)', () => {
    const g = (correct, ms, extra = {}) => ({ guesses: [1, 2, 3, 4, 5], correct, ms, solved: correct >= 4, lost: correct < 4, ...extra });
    const s = C.dayStatsAgg('vsiljivec', [g(5, 20000), g(4, 40000), g(2, 60000), { guesses: [1], correct: 1 }, { guesses: [] }, null]);
    eq(JSON.stringify(s), JSON.stringify({ players: 4, finished: 3, solved: 2, pct: 67, avg: 3.7, ms: 40000, hist: [0, 0, 1, 0, 1, 1] }));
    eq(C.betterThanOddone(s, 5), 100); eq(C.betterThanOddone(s, 4), 50); eq(C.betterThanOddone(s, 2), 0);
    eq(C.beatsAverage(s, { done: true, attempts: 4 }, 'vsiljivec'), true); eq(C.beatsAverage(s, { done: true, attempts: 2 }, 'vsiljivec'), false);
    const h = dayStatsHtml(s, { done: true, solved: true, attempts: 4 }, { mode: 'vsiljivec' });
    ok(h.includes('3,7 / 5') && h.includes('40 s') && (h.match(/hd-mini__col/g) || []).length === 6, h);
    const t = C.dayStatsAgg('trak', [{ guesses: [[], []], solved: true }, { guesses: [[], [], []], lost: true }]);
    eq([t.players, t.solved, t.avg, t.hist[1]].join(), '2,1,2,1');
  });

  test('herodle7: SQL — tabeli nista berljivi, pravila in datum kot v JS', ctx => {
    const s = (ctx?.herodleSql || '').replace(/\r/g, '');
    if (!s) return 'brez SQL';
    for (const t of ['herodle_oddone', 'herodle_timeline']) {
      ok(s.includes(`alter table public.${t} enable row level security`) && s.includes(`revoke all on table public.${t} from public, anon, authenticated`), t);
      ok(!new RegExp(`grant [a-z, ]+ on table public\\.${t}`).test(s), t);
      for (const f of ['check', 'state', 'import']) ok(!new RegExp(`grant execute on function private\\.${t}_${f}`).test(s), `${t}_${f} ni dovoljena`);
    }
    ok(s.includes(`select date '${FROM}'`), 'herodle_v4_from = MODES_V4_FROM');
    const lists = s.match(/mode (?:not )?in \('klasika'[^)]*\)/g) || [];
    eq(lists.filter(m => !m.includes("'vsiljivec', 'trak'")).length, 0, 'načina v vseh seznamih');
    ok(s.includes(`count(*) filter (where a.ok) >= ${O.PASS}`)); ok(s.includes(`least(${O.MAX_MS}`)); ok(s.includes(`s.n >= ${T.TRIES}`));
  });

  test('herodle7: uvoz (tools/herodle-oddone.mjs) — kompakten zapis se razširi v isto uganko', async () => {
    if (typeof process === 'undefined') return 'samo Node';
    const X = await import('../tools/herodle-oddone.mjs');
    const p = X.oddonePayload(HEROES, 'skrivnost-za-test', FROM, 30);
    eq(p.data.length, 30 * X.ODDONE_DAY);
    for (const d of X.expandOddone(p, HEROES)) {
      const want = O.generate(HEROES, 'skrivnost-za-test', d.date).rounds.map(({ ids, odd, label, reason }) => ({ ids, odd, label, reason }));
      eq(JSON.stringify(d.rounds), JSON.stringify(want), d.date);
    }
    const t = X.timelinePayload(HEROES, 'skrivnost-za-test', FROM, 30);
    eq(t.data.length, 30 * X.TIMELINE_DAY);
    for (let i = 0; i < 30; i++) {
      const d = HL.addDays(FROM, i), vs = X.timelineVariants(HEROES, 'skrivnost-za-test', d);
      eq(new Set(vs.flatMap(v => v.ids)).size, 15, 'različice brez skupnih likov');
      for (const v of vs) eq(T.validatePuzzle(v, HEROES).join(), '', d);
      eq(t.data[i * 31], T.criterion(d) === 'mcu' ? 'm' : 'c');
    }
    ok(X.oddoneSql(p, HEROES).startsWith(`select private.herodle_oddone_import('${FROM}'`));
  });
}
