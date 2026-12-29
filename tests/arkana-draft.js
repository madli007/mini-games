/* Testi drafta Arkane »vzemi in podaj« (games/arkana/draft/logic.js, prompt 101). Enakost s SQL: tools/arkana-draft-golden.mjs. */
import { DRAFT, TOTAL, CARD_VAL, openPack, botPick, newDraft, advance, pick, viewOf, seedsFrom, draftDeck, draftConfig, elementCounts, rivals } from '../games/arkana/draft/logic.js';
import { checkSealedDeck, SEALED, SEALED_RULES, sealedConfig } from '../games/arkana/sealed/logic.js';
import { SET1 } from '../games/arkana/cards/set1.js';

const seatsOf = (n, humans = 0, level = 'vesc') => Array.from({ length: n }, (_, i) => ({ id: i < humans ? 'u' + i : 'bot:' + i, bot: i < humans ? null : level }));
const make = (key, n, o = {}) => newDraft({ seats: seatsOf(n, o.humans, o.level), seeds: seedsFrom(key, n), timed: o.timed ?? true, now: 0 });
const allCards = st => st.seeds.flatMap(s => openPack(s)).map(c => `${c.id}/${c.r}/${c.f}`).sort().join();

export function arkanaDraftTests(test, { eq, ok }) {
  test('arkana draft: vsak dobi 30 kart, nobena ne izgine in se ne podvoji (2–8 sedežev)', () => {
    for (const n of [2, 4, 5, 8]) {
      const st = make('k' + n, n);
      advance(st, 0);
      ok(st.done, 'sami boti končajo takoj');
      for (const p of st.picks) eq(p.length, 30);
      eq(st.picks.flat().map(c => `${c.id}/${c.r}/${c.f}`).sort().join(), allCards(st), `${n} sedežev: iste karte kot v paketkih`);
    }
    eq(TOTAL, 30);
    for (let s = 1; s < 60; s++) { const p = openPack(s); eq(p.length, 10); eq(new Set(p.map(c => c.id)).size, 10, 'v paketku ni ponovitve'); }
  });

  test('arkana draft: isto seme = isti draft', () => {
    const run = key => { const st = make(key, 8); advance(st, 0); return JSON.stringify(st.picks); };
    eq(run('a'), run('a'));
    ok(run('a') !== run('b'));
  });

  test('arkana draft: podajanje levo, desno, levo', () => {
    const st = make('smer', 4, { humans: 4 });
    for (const [r, d] of [[0, 1], [1, -1], [2, 1]]) {
      eq(st.no, r * 10);
      const before = st.cur.map(p => p.map(c => c.id));
      for (let s = 0; s < 4; s++) ok(pick(st, s, st.no, before[s][0]));
      ok(advance(st, 0));
      for (let s = 0; s < 4; s++) eq(st.cur[(s + d + 4) % 4].map(c => c.id).join(), before[s].slice(1).join(), `paketek ${r + 1}`);
      while (st.no < (r + 1) * 10) { st.cur.forEach((p, s) => pick(st, s, st.no, p[0].id)); advance(st, 0); }
    }
    ok(st.done);
  });

  test('arkana draft: izbira velja enkrat, samo iz svojega paketka in za pravo izbiro; čaka na vse', () => {
    const st = make('izb', 4, { humans: 2 });
    const id = st.cur[0][3].id, foreign = st.cur[1].find(c => !st.cur[0].some(x => x.id === c.id)).id;
    ok(!pick(st, 0, 0, foreign), 'karta iz tujega paketka');
    ok(!pick(st, 0, 1, id), 'napačna zaporedna izbira');
    ok(!pick(st, -1, 0, id), 'gledalec');
    ok(pick(st, 0, 0, id));
    ok(!pick(st, 0, 0, st.cur[0][0].id), 'dvojna izbira');
    ok(!advance(st, 1000), 'drugi človek še izbira');
    ok(pick(st, 1, 0, st.cur[1][0].id) && advance(st, 1000));
    eq(st.no, 1);
    eq(st.picks[0][0].id, id);
    eq(st.until, 1000 + DRAFT.time[9] * 1000, 'nov čas teče od izbire');
  });

  test('arkana draft: časovnik izbere kot bot, odsotnega prevzame bot, po premoru nadoknadi', () => {
    const st = make('cas', 4, { humans: 2 });
    const want = st.cur[0][botPick(DRAFT.auto, st.cur[0], [], st.seed)].id;
    ok(!advance(st, DRAFT.time[10] * 1000 - 1));
    ok(advance(st, DRAFT.time[10] * 1000));
    eq(st.no, 1); eq(st.picks[0][0].id, want);
    st.away[1] = true;
    ok(pick(st, 0, 1, st.cur[0][0].id) && advance(st, st.at + 5), 'na odsotnega ne čaka');
    advance(st, 24 * 3600e3);
    ok(st.done && st.picks.every(p => p.length === 30), 'zapuščen draft se konča');
    const solo = make('solo', 8, { humans: 1, timed: false });
    ok(!advance(solo, 1e12), 'vadba nima časovnika');
  });

  test('arkana draft: pogled igralca ne razkrije tujih kart', () => {
    const st = make('pogled', 4, { humans: 2 });
    pick(st, 1, 0, st.cur[1][0].id);
    const v = viewOf(st, 0, 0), tv = viewOf(st, -1, 0);
    eq(v.pack.length, 10); eq(v.seats[1].picked, true); eq(v.seats[0].picked, false);
    ok(tv.pack === null && tv.picks === null && tv.chosen === null && tv.bots === null);
    const only = JSON.stringify(v), hidden = [...st.cur[1], ...st.cur[2], ...st.cur[3]].filter(c => !st.cur[0].some(x => x.id === c.id));
    ok(hidden.every(c => !only.includes(`"${c.id}"`)), 'tuje karte');
    ok(!only.includes('seed') && !JSON.stringify(tv).includes('seed'), 'semena');
    advance(st, 1e9);
    eq(Object.keys(viewOf(st, -1, 0).bots).join(), 'bot:2,bot:3', 'po koncu so znane le karte botov');
  });

  test('arkana draft: boti sestavijo veljaven deck in se držijo 1–2 elementov', () => {
    const info = [];
    for (const [level, min] of [['vajenec', 0.4], ['vesc', 0.62], ['mojster', 0.7]]) {
      let share = 0, n = 0;
      for (let k = 0; k < 12; k++) {
        const st = make(level + k, 8, { level });
        advance(st, 0);
        st.picks.forEach((p, s) => {
          const c = elementCounts(p), all = c.reduce((a, b) => a + b, 0), top = c.slice().sort((a, b) => b - a);
          share += (top[0] + top[1]) / all; n++;
          const deck = draftDeck(p, k + ':' + s), ck = checkSealedDeck(deck, p);
          ok(ck.ok, `${level} ${k}/${s}: ${ck.errors[0]}`);
          ok(elementCounts(deck.map(id => ({ id }))).filter(x => x).length <= 2, 'deck ima največ dva elementa');
        });
      }
      ok(share / n >= min, `${level}: delež dveh glavnih elementov ${(share / n).toFixed(2)}`);
      info.push(`${level} ${Math.round(share / n * 100)} %`);
    }
    return info.join(' · ');
  });

  test('arkana draft: gospodarstvo je isto kot pri paketnem turnirju, konfiguracija je celoštevilska', () => {
    const c = draftConfig();
    ok(!('entry' in c) && !('rewards' in c) && !('perWeek' in c), 'brez svoje vstopnine, nagrad in meje');
    eq(sealedConfig().entry, SEALED.entry);
    ok(TOTAL < SEALED.packs * 9 && TOTAL >= SEALED_RULES.deckMin, 'manj kart kot sealed, dovolj za deck');
    eq(Object.keys(CARD_VAL).length, SET1.length);
    ok(Object.values(CARD_VAL).every(v => v.every(Number.isInteger)));
    eq(rivals(8).join(), '1,7,4');
  });
}
