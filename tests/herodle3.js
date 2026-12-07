/* =====================================================================
   Testi Herodla — prompt 41 (novi liki MCU, Debi v MCU, medij, prepoznavnost,
   različice razporeda, težavnost tedna). Registrira jih tests/tests.js.
   ctx.herodleOfflineV1: tests/fixtures/herodle-offline-v1.json (posneto PRED spremembo)
   ===================================================================== */
import { HEROES, heroById } from '../games/herodle/heroes.js';
import { HINTS } from '../games/herodle/hints.js';
import * as HL from '../games/herodle/logic.js';
import { ROSTER_V1 } from '../games/herodle/roster.js';
import { cellHtml } from '../games/herodle/modes/klasika.js';
import { heroesSql, fixtureJson } from '../tools/herodle-sql.mjs';
import * as Q from '../shared/quests.js';

/**
 * @param {(name:string, fn:Function)=>void} test
 * @param {{eq:Function, ok:Function}} h
 */
export function herodle3Tests(test, { eq, ok }) {
  const H = id => heroById(id);

  test('herodle3: 250+ likov, nova polja veljavna, inMcu ⇔ mcuDebut in medium', () => {
    ok(HEROES.length >= 250, 'likov: ' + HEROES.length);
    for (const h of HEROES) {
      ok(HL.MEDIUMS.includes(h.medium) || h.medium === null, h.id + ' medium');
      ok(HL.FAMES.includes(h.fame), h.id + ' fame');
      eq(h.inMcu, h.mcuDebut !== null, h.id + ': inMcu ⇔ mcuDebut');
      eq(h.inMcu, h.medium !== null, h.id + ': inMcu ⇔ medium');
      if (h.mcuDebut !== null) ok(h.mcuDebut >= 2008 && h.mcuDebut <= 2026, h.id + ' leto');
      if (h.universe === 'DC') eq(h.inMcu, false, h.id);
    }
    // validacija sama ujame napake
    const bad = { ...H('iron-man'), mcuDebut: null };
    ok(HL.validateHero(bad).some(e => e.includes('inMcu')), 'inMcu brez mcuDebut');
    ok(HL.validateHero({ ...H('iron-man'), medium: 'kino' }).some(e => e.startsWith('medium')));
    ok(HL.validateHero({ ...H('iron-man'), fame: 4 }).includes('fame'));
    const by = m => HEROES.filter(h => h.medium === m).length;
    return `${HEROES.length} likov · MCU ${HEROES.filter(h => h.inMcu).length} (film ${by('film')}, Disney+ ${by('disney+')}, Netflix ${by('netflix')})`;
  });

  test('herodle3: popravljen inMcu (Netflix, Deadpool & Wolverine, Ironheart …)', () => {
    for (const id of ['luke-cage', 'iron-fist', 'blade', 'juggernaut', 'mephisto', 'venom', 'doctor-doom', 'daredevil', 'kingpin']) ok(H(id).inMcu, id);
    for (const id of ['kraven', 'rhino', 'carnage', 'magneto', 'storm', 'miles-morales']) eq(H(id).inMcu, false, id);
    eq(H('luke-cage').medium, 'netflix');
    eq(H('mephisto').medium, 'disney+');
    eq(H('daredevil').mcuDebut, 2015);
    // nobeden od starih MCU likov ni izpadel (sicer bi arhivski Samo MCU iskal lik zunaj bazena)
    for (const id of ROSTER_V1['klasika-mcu']) ok(H(id)?.inMcu, id + ' še v MCU');
  });

  test('herodle3: prepoznavnost ~35 / 40 / 25 %', () => {
    const n = HEROES.length;
    const p = f => HEROES.filter(h => h.fame === f).length / n;
    ok(Math.abs(p(1) - 0.35) <= 0.06 && Math.abs(p(2) - 0.40) <= 0.06 && Math.abs(p(3) - 0.25) <= 0.06, [1, 2, 3].map(p).join());
    return [1, 2, 3].map(f => `${f}: ${Math.round(100 * p(f))} %`).join(' · ');
  });

  test('herodle3: novi liki imajo popolne namige, brez imen v dosjeju, brez dvojnikov', () => {
    const old = new Set(ROSTER_V1.klasika);
    const fresh = HEROES.filter(h => !old.has(h.id));
    ok(fresh.length >= 60, 'novih: ' + fresh.length);
    for (const h of fresh) {
      eq(HL.validateHints(HINTS[h.id], h), [], h.id);
      for (const d of HINTS[h.id].dossier) eq(HL.leaksName(d, h), null, `${h.id}: »${d}«`);
    }
    const names = new Map();
    for (const h of HEROES) for (const x of [h.name, ...h.aliases]) {
      const k = HL.normalize(x);
      ok(!names.has(k) || names.get(k) === h.id, `»${x}« pri ${h.id} in ${names.get(k)}`);
      names.set(k, h.id);
    }
    ok(HEROES.filter(h => h.teams.includes('Young Avengers')).length >= 4, 'Young Avengers');
    return `${fresh.length} novih (Marvel ${fresh.filter(h => h.universe === 'Marvel').length}, DC ${fresh.filter(h => h.universe === 'DC').length})`;
  });

  test('herodle3: iskanje — »Hank« in »Ant-Man« ponudita oba nosilca', () => {
    const ids = q => HL.search(HEROES, q).map(r => r.hero.id);
    ok(ids('Ant-Man').includes('ant-man') && ids('Ant-Man').includes('hank-pym'), ids('Ant-Man').join());
    ok(ids('Hank').includes('hank-pym'), 'Hank');
    eq(ids('ant-man')[0], 'ant-man', 'točen zadetek prvi');
    ok(ids('hawkeye').includes('kate-bishop'));
    eq(ids('parker')[0], 'spider-man', 'bolj znan lik prvi');
  });

  test('herodle3: offline razpored do dneva izvedbe je enak kot PRED spremembo (vsi načini)', ctx => {
    const fx = ctx.herodleOfflineV1;
    ok(fx && fx.days, 'manjka tests/fixtures/herodle-offline-v1.json');
    let n = 0;
    for (const [d, modes] of Object.entries(fx.days)) for (const [m, id] of Object.entries(modes)) { eq(HL.offlineHeroId(m, d, HEROES), id, `${d} ${m}`); n++; }
    ok(fx.to < HL.ROSTER_V2_FROM, 'fikstura sega le do V2');
    eq(Object.keys(fx.days).length, HL.daysBetween(fx.from, fx.to) + 1);
    return `${n} likov dneva (${fx.from} … ${fx.to})`;
  });

  test('herodle3: V2 — brez ponovitev v oknu, v bazenu, različni liki isti dan', () => {
    const days = 400;
    const last = Object.fromEntries(HL.LEGACY_MODE_IDS.map(m => [m, new Map()]));
    let clash = 0;
    for (let i = 0; i < days; i++) {
      const d = HL.addDays(HL.ROSTER_V2_FROM, i);
      const ids = HL.LEGACY_MODE_IDS.map(m => HL.offlineHeroId(m, d, HEROES));
      if (new Set(ids).size !== ids.length) clash++;
      HL.LEGACY_MODE_IDS.forEach((m, k) => {
        const id = ids[k];
        ok(HL.inPool(HL.isHintMode(m) ? 'klasika' : m, H(id)), `${m} ${d}: ${id} ni v bazenu`);
        const win = HL.fillWindow(HL.poolHeroes(HL.isHintMode(m) ? 'klasika' : m, HEROES).length);
        if (last[m].has(id)) ok(i - last[m].get(id) > win, `${m}: ${id} se ponovi po ${i - last[m].get(id)} dneh (okno ${win})`);
        last[m].set(id, i);
      });
    }
    eq(clash, 0, 'trki med načini isti dan');
    // prehod V1 → V2: prvi dan V2 ne ponovi včerajšnjega lika
    for (const m of HL.LEGACY_MODE_IDS) ok(HL.offlineHeroId(m, HL.ROSTER_V2_FROM, HEROES) !== HL.offlineHeroId(m, HL.addDays(HL.ROSTER_V2_FROM, -1), HEROES), m);
    // novi liki se pojavijo v prihodnjih dneh
    const old = new Set(ROSTER_V1.klasika);
    let fresh = 0;
    for (let i = 0; i < 60; i++) if (!old.has(HL.offlineHeroId('klasika', HL.addDays(HL.ROSTER_V2_FROM, i), HEROES))) fresh++;
    ok(fresh > 0, 'novi liki v razporedu');
  });

  test('herodle3: težavnost tedna — ≥ 90 % dni v enem letu po pravilu (vsi načini)', () => {
    const out = [];
    for (const m of HL.LEGACY_MODE_IDS) {
      let good = 0;
      for (let i = 0; i < 365; i++) {
        const d = HL.addDays(HL.ROSTER_V2_FROM, i);
        if (HL.dayFame(d).includes(H(HL.offlineHeroId(m, d, HEROES)).fame)) good++;
      }
      ok(good / 365 >= 0.9, `${m}: ${good}/365`);
      out.push(`${m} ${Math.round(100 * good / 365)} %`);
    }
    return out.join(' · ');
  });

  test('herodle3: dan v tednu, oznaka težavnosti in razdalja prepoznavnosti', () => {
    eq(HL.weekday('2026-11-28'), 6, 'sobota');
    eq(HL.weekday('2026-11-30'), 1, 'ponedeljek');
    eq(HL.weekday('1969-12-31'), 3, 'pred 1970');
    eq(HL.dayLevel('2026-11-28'), null, 'pred V2 brez težavnosti');
    eq(HL.dayLevel('2026-11-29'), 3, 'nedelja');
    eq(HL.dayLevel('2026-11-30'), 1, 'ponedeljek');
    eq(HL.dayLevel('2026-12-02'), 2, 'sreda');
    eq(HL.dayLevel('2026-12-04'), 2, 'petek');
    eq(HL.levelText('2026-12-05'), '🌶️🌶️🌶️ težko');
    eq(HL.levelText('2026-12-01'), '🌶️ lahko');
    eq(HL.dayFame('2026-12-03'), [1, 2], 'četrtek');
    eq([1, 2, 3].map(f => HL.fameDist(f, [1])), [0, 1, 2]);
    eq([1, 2, 3].map(f => HL.fameDist(f, [2, 3])), [1, 0, 0]);
    eq([1, 2, 3].map(f => HL.fameDist(f, [1, 2])), [0, 0, 1]);
  });

  test('herodle3: Debi v MCU — zeleno, ±2 rumeno, ±3 rdeče, puščica; samo z mcu', () => {
    const at = y => ({ ...H('iron-man'), mcuDebut: y });
    const t = at(2018);
    eq(HL.compare(at(2018), t, { mcu: true }).debut, 'g');
    eq(HL.compare(at(2018), t, { mcu: true }).ddir, null);
    eq(HL.compare(at(2016), t, { mcu: true }).debut, 'y');
    eq(HL.compare(at(2016), t, { mcu: true }).ddir, 'up', 'skriti je kasnejši');
    eq(HL.compare(at(2020), t, { mcu: true }).ddir, 'down');
    eq(HL.compare(at(2015), t, { mcu: true }).debut, 'r');
    eq(HL.compare(at(2021), t, { mcu: true }).debut, 'r');
    ok(!('debut' in HL.compare(at(2018), t)), 'Mešano/DC brez stolpca');
    eq(HL.attrsFor('klasika').length, 7);
    const mcu = HL.attrsFor('klasika-mcu');
    eq(mcu.length, 7, 'Samo MCU: 7 stolpcev');
    ok(!mcu.some(a => a.key === 'universe') && mcu.some(a => a.key === 'debut'));
    eq(mcu[mcu.findIndex(a => a.key === 'year') + 1].key, 'debut', 'Debi za prvim stripom');
    // težki način upošteva zeleni Debi
    const hist = [{ hero: H('falcon'), result: HL.compare(H('falcon'), H('scarlet-witch'), { mcu: true }) }];
    eq(hist[0].result.debut, 'g');
    ok(HL.hardModeViolation(hist, H('iron-man')).includes('Debi'), 'drugo leto debija');
  });

  test('herodle3: fikstura vsebuje pare Samo MCU in stare pare 1. faze', ctx => {
    const fx = ctx.herodleFixture;
    const mcu = fx.pairs.filter(p => p.mcu);
    ok(mcu.length >= 50, 'MCU parov: ' + mcu.length);
    ok(mcu.some(p => p.result.debut === 'y') && mcu.some(p => p.result.debut === 'g') && mcu.some(p => p.result.debut === 'r'), 'robni primeri debija');
    const old = new Set(ROSTER_V1.klasika);
    ok(fx.pairs.filter(p => !p.mcu && old.has(p.guess) && old.has(p.target)).length >= 200, 'stari pari ostanejo');
    eq(JSON.stringify(fx), JSON.stringify(JSON.parse(fixtureJson())), 'fikstura je sveža');
  });

  test('herodle3: star shranjen poskus brez »Debi v MCU« se izriše kot siva celica', () => {
    const old = HL.compare(H('falcon'), H('thor'));          // poskus, shranjen pred stolpcem
    const html = cellHtml(H('falcon'), HL.DEBUT_ATTR, old, 5);
    ok(html.includes('c-n') && html.includes('—'), html);
    const fresh = HL.compare(H('falcon'), H('thor'), { mcu: true });
    const h2 = cellHtml(H('falcon'), HL.DEBUT_ATTR, fresh, 5);
    ok(h2.includes('c-' + fresh.debut) && h2.includes('2014'), h2);
    ok(h2.includes('hd-arr down'), 'puščica: Thor je debitiral prej');
    // deljenje: 7. kvadratek v Samo MCU, ⬛ za star poskus; Mešano ostane 7 simbolov
    const txt = HL.shareText({ date: '2026-11-30', mode: 'klasika-mcu', results: [old, fresh], solved: false, gaveUp: true }).split('\n');
    eq(txt[0], 'Herodle #9 🌶️ · Klasika (Samo MCU) · X/∞');
    ok(txt[1].endsWith('⬛'), 'star poskus brez debija');
    ok(txt[2].endsWith('⬇️'), 'debi: Thor 2011 < Falcon 2014, več kot 2 leti');
    eq(HL.shareRow(old), HL.shareRow(old, { debut: false }));
    eq(HL.shareText({ date: '2026-11-25', mode: 'klasika-mcu', results: [old], solved: false, gaveUp: true }).split('\n')[1], HL.shareRow(old), 'stari dnevi brez 7. simbola');
  });

  test('herodle3: deljenje s čilijem, statistika po težavnosti, XP na težak dan', () => {
    eq(HL.hintShareText({ date: '2026-12-06', mode: 'emoji', attempts: 4, solved: true }), 'Herodle #15 🌶️🌶️🌶️ · 😶‍🌫️ Emoji 4/5');
    eq(HL.hintShareText({ date: '2026-11-28', mode: 'emoji', attempts: 4, solved: true }), 'Herodle #7 · 😶‍🌫️ Emoji 4/5', 'pred V2 brez čilija');
    eq(HL.shareAllText({ date: '2026-12-01', hint: [{ mode: 'kostum', attempts: 2, solved: true }] }), 'Herodle #10 🌶️ · 🎨 Kostum 2');
    const s = HL.computeStats({
      '2026-11-28': { solved: true, attempts: 2 },     // pred V2
      '2026-11-30': { solved: true, attempts: 3 },     // pon
      '2026-12-01': { solved: true, attempts: 5 },     // tor
      '2026-12-05': { solved: true, attempts: 9 },     // sob
      '2026-12-06': { solved: false, attempts: 4, gaveUp: true },
    }, '2026-12-06');
    eq(s.byLevel[1], { n: 2, avg: 4 });
    eq(s.byLevel[2], { n: 0, avg: null });
    eq(s.byLevel[3], { n: 1, avg: 9 });
    eq(HL.xpFor({ solved: true, attempts: 4, hardDay: true }), 20);
    eq(HL.xpFor({ solved: true, attempts: 4 }), 15);
    eq(HL.xpForHint({ solved: true, attempts: 2, hardDay: true }), 30);
    eq(HL.xpForHint({ solved: false, attempts: 2, hardDay: true }), 0);
  });

  test('herodle3: bonus — »Debi v MCU« in »Kje prvič« samo od V2 in brez unsure', () => {
    const h = H('loki');
    ok(!HL.bonusTypesFor(h, HEROES).some(t => t === 'medium' || t === 'mcuDebut'), 'pred V2 ni novih vprašanj');
    const t2 = HL.bonusTypesFor(h, HEROES, { v2: true });
    ok(t2.includes('medium') && t2.includes('mcuDebut'));
    ok(!HL.bonusTypesFor(H('kang'), HEROES, { v2: true }).includes('mcuDebut'), 'unsure mcuDebut');
    ok(!HL.bonusTypesFor(H('batman'), HEROES, { v2: true }).includes('medium'), 'ni v MCU');
    const qs = HL.pickBonus(H('jessica-jones'), HEROES, 'x', 10, { v2: true });
    const med = qs.find(q => q.type === 'medium');
    eq(med.options, ['Film', 'Disney+', 'Netflix']);
    eq(med.correct, ['Netflix']);
    eq(HL.scoreBonus(med, 'Netflix'), 1);
    const deb = qs.find(q => q.type === 'mcuDebut');
    eq([deb.min, deb.max, deb.answer], [2008, 2026, 2015]);
    ok(Math.abs(deb.start - deb.answer) >= 4, 'drsnik ne izda odgovora');
    ok(qs.find(q => q.type === 'actor').text.includes('seriji'), 'igralec iz serije');
    // V1 dan: liki in vrste vprašanj kot ob objavi
    eq(HL.heroesForDate('2026-11-28', HEROES).length, 180);
    eq(HL.heroesForDate('2026-11-29', HEROES), HEROES);
  });

  test('herodle3: SQL — stolpci fame/mcu_debut/medium, brisanje le prihodnjih dni pred polnjenjem', ctx => {
    const sql = heroesSql();
    ok(sql.includes('in_mcu, fame, mcu_debut, medium, first_film) values'));
    const del = sql.indexOf('delete from public.herodle_daily where date > private.herodle_today()');
    ok(del > 0 && del < sql.indexOf('select private.herodle_fill('), 'najprej brisanje prihodnjih, nato polnjenje');
    ok(sql.includes(`('jessica-jones', 'Marvel', array['Defenders']::text[], 'Človek', array['Nesreča']::text[], 'Ž', 2001, 'Antijunak', true, 2, 2015, 'netflix', null)`));
    ok(!/date\s*(<|<=)\s*private\.herodle_today\(\)/.test(sql), 'ne briše preteklih');
    eq(ctx.herodleHeroesSql.replace(/\r\n/g, '\n'), sql, 'herodle-heroes.sql je svež');
  });

  test('herodle3: naloge — nova predloga ne spremeni že objavljenih (from, days)', ctx => {
    const all = Q.expandTemplates(ctx.games);
    const hard = all.find(t => t.id === 'herodle-hard-day');
    ok(hard && hard.days.join() === '0,6' && hard.from === '2026-11-29', 'naloga na težak dan samo ob vikendih');
    for (const d of ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']) ok(!Q.questsFor(d, ctx.games).some(q => q.id.endsWith('herodle-hard-day')), d);
    // pred »from« se naloge ne spremenijo: enako, kot če predlog ne bi bilo
    const without = JSON.parse(JSON.stringify(ctx.games));
    const hd = without.find(g => g.id === 'herodle');
    hd.quests = hd.quests.filter(q => !q.from);
    for (const d of ['2026-11-25', '2026-11-28', '2026-11-29']) {
      const a = Q.questsFor(d, ctx.games).filter(q => q.slot.startsWith('w') || d < '2026-11-29').map(q => q.id);
      const b = Q.questsFor(d, without).filter(q => q.slot.startsWith('w') || d < '2026-11-29').map(q => q.id);
      eq(a, b, d);
    }
  });
}
