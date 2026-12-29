/* =====================================================================
   Testi Herodla — prompt 67 (načina Opis 💬 in Silhueta 👤).
   Registrira jih tests/tests.js.
   ctx.herodleOfflineV2: tests/fixtures/herodle-offline-v2.json (posneto PRED spremembo, EPOCH … +60 dni)
   ctx.herodleStages:    tests/fixtures/herodle-stages.json (visibleHints = private.herodle_hints_for)
   ctx.herodleSql:       supabase/games/herodle.sql
   ===================================================================== */
import { HEROES } from '../games/herodle/heroes.js';
import { HINTS } from '../games/herodle/hints.js';
import { DESCRIPTIONS } from '../games/herodle/descriptions.js';
import { SIL } from '../games/herodle/silhouettes.js';
import { svgFor, colorsIn } from '../games/herodle/silhouette-svg.js';
import * as HL from '../games/herodle/logic.js';
import { stagesJson, stagesCheckSql } from '../tools/herodle-sql.mjs';

/**
 * @param {(name:string, fn:Function)=>void} test
 * @param {{eq:Function, ok:Function}} h
 */
export function herodle6Tests(test, { eq, ok }) {
  const byId = new Map(HEROES.map(h => [h.id, h]));
  const opisPool = HL.opisPool(HEROES, DESCRIPTIONS);
  const silPool = HL.silhouettePool(HEROES, SIL);
  const pools = { opis: opisPool, silhueta: silPool };

  test('herodle6: Opis — 5 stavkov ≤ 90 znakov, brez imena, ekipe, doma, letnic, narekovajev in dosjeja', () => {
    const bad = [];
    for (const h of HEROES) {
      const e = HL.validateDescription(DESCRIPTIONS[h.id], h, HINTS[h.id]);
      if (e.length) bad.push(`${h.id}: ${e.join(', ')}`);
    }
    eq(bad.slice(0, 5).join(' | '), '');
    eq(Object.keys(DESCRIPTIONS).filter(id => !byId.has(id)).join(), '', 'opis za neznan lik');
    // Jaccard: nobena vrstica ni podobna dosjeju (> 0,5)
    eq(HL.jaccard('Junak z ščitom', 'junak z ščitom'), 1);
    ok(HL.jaccard('Ena dva tri', 'štiri pet šest') === 0);
  });

  test('herodle6: Opis — bazen brez negotovih 4. in 5. stavkov', () => {
    ok(opisPool.length >= 80, `bazen ${opisPool.length}`);
    for (const id of opisPool) ok(!DESCRIPTIONS[id].unsure.some(i => i >= 3), id);
    const out = HEROES.filter(h => DESCRIPTIONS[h.id].unsure.some(i => i >= 3)).map(h => h.id);
    eq(out.filter(id => opisPool.includes(id)).join(), '', 'negotovi so izven bazena');
    return `bazen ${opisPool.length}/${HEROES.length}`;
  });

  test('herodle6: Silhueta — podatki veljavni, bazen ≥ 80, podpis oblike deli največ 3 liki', () => {
    const bad = HEROES.map(h => [h.id, HL.validateSilhouette(SIL[h.id])]).filter(([, e]) => e.length);
    eq(bad.slice(0, 5).map(([id, e]) => `${id}: ${e.join(', ')}`).join(' | '), '');
    ok(silPool.length >= 80, `bazen ${silPool.length}`);
    const count = new Map();
    for (const h of HEROES) { const k = HL.silSignature(SIL[h.id]); count.set(k, (count.get(k) || 0) + 1); }
    for (const id of silPool) ok(count.get(HL.silSignature(SIL[id])) <= HL.SIL_SHARE_MAX, id);
    for (const id of silPool) eq(SIL[id].unsure.length, 0, id + ' unsure');
    return `bazen ${silPool.length}/${HEROES.length}`;
  });

  test('herodle6: svgFor — deterministično, viewBox 0 0 200 300, oznaka brez imena, stopnja 0 brez barv palete', () => {
    for (const h of HEROES) {
      const pal = HINTS[h.id].palette.map(c => c.toLowerCase());
      const s0 = svgFor(SIL[h.id], HINTS[h.id].palette, 0, { symbol: HINTS[h.id].symbol, id: h.id });
      eq(s0, svgFor(SIL[h.id], HINTS[h.id].palette, 0, { symbol: HINTS[h.id].symbol, id: h.id }), h.id + ' deterministično');
      ok(s0.includes('viewBox="0 0 200 300"'), h.id);
      const label = /aria-label="([^"]*)"/.exec(s0)?.[1] || '';
      ok(label && !HL.leaksName(label, h), h.id + ' oznaka');
      const leak = colorsIn(s0).filter(c => pal.includes(c));
      eq(leak.join(), '', h.id + ': barva palete na stopnji 0');
      // stopnja 1 pokaže glavno barvo
      ok(colorsIn(svgFor(SIL[h.id], HINTS[h.id].palette, 1, { id: h.id })).includes(pal[0]), h.id + ' stopnja 1');
      // ime lika ni nikjer v SVG
      ok(!HL.leaksName(svgFor(SIL[h.id], HINTS[h.id].palette, 3, { symbol: HINTS[h.id].symbol, id: 'x' }).replace(/<[^>]*>/g, ' '), h), h.id + ' besedilo');
    }
  });

  test('herodle6: stopnje — Opis min(5, 1+w), Silhueta 0/2/4/6, konec Opisa po 5 napačnih', () => {
    eq([0, 1, 2, 3, 4, 5, 6, 7, 8].map(HL.silStage).join(''), '001122333');
    eq(HL.SIL_STAGE_AT.join(), '0,2,4,6');
    eq([0, 4, 9].map(w => HL.hintStage('opis', w).opis).join(), '1,5,5');
    eq(HL.hintLost('opis', 4), false); eq(HL.hintLost('opis', 5), true);
    eq(HL.hintLost('silhueta', 50), false, 'Silhueta brez omejitve');
    eq(HL.hintLimit('silhueta'), null);
    const h = byId.get('batman');
    const e = HL.hintEntry('silhueta', 'batman', { HINTS, SIL });
    const v0 = HL.visibleHints('silhueta', e, 0, h).sil;
    eq(Object.keys(v0).sort().join(), 'shape,stage');
    const v2 = HL.visibleHints('silhueta', e, 4, h).sil;
    ok(v2.palette && 'symbol' in v2 && !v2.universe, 'stopnja 2');
    const v3 = HL.visibleHints('silhueta', e, 6, h).sil;
    eq(v3.universe, 'DC'); eq(v3.team, h.teams[0] || 'Brez ekipe');
    eq(HL.stepGuess('opis', { wrong: 4 }, 'x', 'y').lost, true, 'opis: 5. napačen = konec');
  });

  test('herodle6: stari razpored (V1/V2) je enak kot PRED promptom 67 (EPOCH … +60 dni)', ctx => {
    const fx = ctx.herodleOfflineV2;
    ok(fx && fx.days, 'manjka tests/fixtures/herodle-offline-v2.json');
    let n = 0;
    for (const [d, modes] of Object.entries(fx.days)) if (d < HL.ROSTER_V3_FROM) for (const [m, id] of Object.entries(modes)) { eq(HL.offlineHeroId(m, d, HEROES), id, `${d} ${m}`); n++; }
    eq(Object.keys(fx.days).length, 61);
    eq(HL.LEGACY_MODE_IDS.length, 6);
    return `${n} likov dneva`;
  });

  test('herodle6: V3 — šele od MODES_V3_FROM, v bazenu, različno od ostalih načinov, brez ponovitev v oknu', () => {
    eq(HL.MODES_V3_FROM, '2026-12-08');
    let threw = false;
    try { HL.offlineHeroId('opis', HL.addDays(HL.MODES_V3_FROM, -1), HEROES, pools); } catch (e) { threw = e.message === 'date_too_early'; }
    ok(threw, 'pred V3 ni uganke');
    eq(HL.modeOnDate('opis', '2026-12-07'), false); eq(HL.modeOnDate('silhueta', '2026-12-08'), true);
    eq(HL.modeOnDate('dosje', '2026-11-22'), true);
    const last = { opis: new Map(), silhueta: new Map() };
    let clash = 0;
    for (let i = 0; i < 300; i++) {
      const d = HL.addDays(HL.MODES_V3_FROM, i);
      const day = Object.fromEntries(HL.ALL_MODE_IDS.map(m => [m, HL.offlineHeroId(m, d, HEROES, pools)]));
      const ids = Object.values(day);
      if (new Set(ids).size !== ids.length) clash++;
      for (const m of HL.NEW_MODE_IDS) {
        ok(pools[m].includes(day[m]), `${d} ${m} izven bazena`);
        const win = HL.fillWindow(pools[m].length);
        const prev = last[m].get(day[m]);
        ok(prev == null || i - prev > win, `${d} ${m}: ${day[m]} ponovljen po ${i - prev} dneh`);
        last[m].set(day[m], i);
      }
      eq(HL.offlineHeroId('silhueta', d, HEROES, pools), day.silhueta, 'deterministično');
    }
    eq(clash, 0, 'trki med načini isti dan');
  });

  test('herodle6: deljenje — vrstica in vrsta kvadratkov, brez imena', () => {
    const d = '2026-12-12';   // sobota: težak dan
    const t = HL.hintShareText({ date: d, mode: 'opis', attempts: 3, solved: true });
    eq(t, `Herodle #${HL.puzzleNumber(d)}${HL.chiliTag(d)} · 💬 Opis 3/5\n⬛⬛🟩`);
    eq(HL.hintShareText({ date: d, mode: 'opis', attempts: 5, solved: false }).split('\n')[1], '⬛⬛⬛⬛⬛');
    eq(HL.hintShareLine({ mode: 'opis', attempts: 5, solved: false }), '💬 Opis X/5');
    eq(HL.hintShareLine({ mode: 'silhueta', attempts: 4, solved: true }), '👤 Silhueta 4');
    eq(HL.hintShareRow({ mode: 'silhueta', attempts: 4, solved: true }), '⬛⬛🎨🟩');
    eq(HL.hintShareRow({ mode: 'silhueta', attempts: 7, solved: true }), '⬛⬛🎨🎨🔣🔣🟩');
    ok([...HL.hintShareRow({ mode: 'silhueta', attempts: 20, solved: true })].length <= 10, 'skrajšano');
    const all = HL.shareAllText({ date: d, hint: [{ mode: 'dosje', attempts: 2, solved: true }, { mode: 'opis', attempts: 1, solved: true }, { mode: 'silhueta', attempts: 3, solved: true }] });
    ok(all.includes('💬 Opis 1/5 🟩') || all.includes('💬 Opis 1/5'), all);
    ok(all.includes('👤 Silhueta 3'), all);
    for (const h of HEROES.slice(0, 40)) ok(!HL.leaksName(all, h), h.id);
  });

  test('herodle6: popolni dan ostane Klasika + Emoji + Kostum + Dosje', () => {
    const win = { solved: true, guesses: [{}] };
    const st = { klasika: win, emoji: win, kostum: win, dosje: win, opis: {}, silhueta: {} };
    ok(HL.isPerfectDay(st), 'brez novih načinov');
    eq(HL.PERFECT_HINT_IDS.join(), 'emoji,kostum,dosje');
  });

  test('herodle6: stopnje JS = SQL (fikstura sveža, SQL pravila)', ctx => {
    const fx = ctx.herodleStages;
    ok(fx && fx.cases, 'manjka tests/fixtures/herodle-stages.json');
    eq(JSON.stringify(fx), JSON.stringify(JSON.parse(stagesJson())), 'fikstura je sveža (node tools/herodle-sql.mjs)');
    for (const c of fx.cases) eq(JSON.stringify(HL.visibleHints(c.mode, HL.hintEntry(c.mode, c.hero, { HINTS, DESCRIPTIONS, SIL }), c.wrong, byId.get(c.hero))), JSON.stringify(c.hints), `${c.mode} ${c.hero} ${c.wrong}`);
    ok(stagesCheckSql().includes('private.herodle_hints_for'), 'preverba SQL');
    const sql = (ctx.herodleSql || '').replace(/\r\n/g, '\n');
    ok(sql.includes(`select date '${HL.MODES_V3_FROM}'`), 'herodle_v3_from = MODES_V3_FROM');
    ok(/when 'dosje' then p_wrong >= 6 when 'opis' then p_wrong >= 5/.test(sql), 'herodle_hint_lost');
    ok(sql.includes('when p_wrong >= 6 then 3 when p_wrong >= 4 then 2 when p_wrong >= 2 then 1 else 0'), 'herodle_sil_stage');
    ok(sql.includes(`x.opis[1:least(5, 1 + greatest(p_wrong, 0))]`), 'opis rez');
    ok(sql.includes(`'dosje', 'opis', 'silhueta']`), 'herodle_fill: nova načina na koncu');
    eq((sql.match(/'emoji', 'kostum', 'dosje', 'opis', 'silhueta', 'skupine'\)/g) || []).length, 7, 'check (mode in …)');
  });
}
