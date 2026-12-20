/* =====================================================================
   Testi zbirke Arkane (prompts/73-arkana-zbirka.md): paketki, varovalka, prah, decki iz zbirke,
   katalog = SQL, golden (JS žreb = private.arkana_roll), offline online_only, kratka simulacija gospodarstva.
   Registrira jih tests/tests.js.
   ===================================================================== */
import { PACKS, ECONOMY, DUST, RARITIES, packConfig, rollPack, oddsTable, dustValue, craftCost, surplus, ownedCounts, missingFor, albumProgress, cardNo, STARTERS } from '../games/arkana/cards/packs.js';
import { SET1 } from '../games/arkana/cards/set1.js';
import { SET2 } from '../games/arkana/cards/set2.js';
import { PRESETS, STARTER_PRESETS } from '../games/arkana/decks/presets.js';
import { checkDeck as cloudDeck } from '../games/arkana/cloud.js';
import { arkanaSql } from '../tools/arkana-sql.mjs';
import { LocalBackend } from '../shared/adapters/local.js';
import { runEcon, checkTargets, TARGETS } from './arkana-econ-sim.js';

const RAR = Object.fromEntries(SET1.map(c => [c.id, c.rarity]));

export function arkanaZbirkaTests(test, { eq, ok }) {
  test('arkana zbirka: verjetnosti rež in različic se seštejejo v 1', () => {
    const P = PACKS.zora;
    eq(P.slots.reduce((a, s) => a + s.n, 0), 9, '9 kart v paketku');
    for (const s of P.slots) eq(Object.values(s.w).reduce((a, b) => a + b, 0), 10000, 'reža ' + JSON.stringify(s.w));
    for (const s of P.slots) for (const r of Object.keys(s.w)) ok(RARITIES.includes(r), r);
    ok(P.finish.duh.w + P.finish.ultimativna.w < 10000);
    ok(P.finish.duh.rarities.every(r => r === 'super' || r === 'ultra'), 'duh samo super/ultra');
    const t = oddsTable();
    eq(t.rows.length, P.slots.length);
    eq(t.pity, P.pity);
  });
  test('arkana zbirka: paketek — 9 različnih kart, sestava, razvrstitev, determinizem', () => {
    const cfg = packConfig();
    const rank = { navadna: 0, redka: 1, super: 2, ultra: 3 };
    for (let s = 1; s < 1500; s++) {
      const r = rollPack(cfg, s * 7919, s % 10);
      eq(r.cards.length, 9);
      eq(new Set(r.cards.map(c => c.id)).size, 9, 'brez ponovitev, seme ' + s);
      eq(r.cards.filter(c => c.r === 'navadna').length >= 7, true);
      ok(r.cards.filter(c => c.r !== 'navadna').length >= 2, 'reža redka ali boljša + zlata');
      for (const c of r.cards) { eq(RAR[c.id], c.r); if (c.f === 'duh') ok(c.r === 'super' || c.r === 'ultra'); }
      for (let i = 1; i < 9; i++) ok(rank[r.cards[i].r] >= rank[r.cards[i - 1].r] || r.cards[i].f !== 'osnovna' || r.cards[i - 1].f !== 'osnovna', 'najboljša zadnja');
    }
    eq(rollPack(cfg, 42, 3), rollPack(cfg, 42, 3));
  });
  test('arkana zbirka: varovalka — ultra najkasneje vsak 10. paketek', () => {
    const cfg = packConfig();
    for (let s = 1; s < 2000; s++) { const r = rollPack(cfg, s * 104729, cfg.pity - 1); ok(r.cards.some(c => c.r === 'ultra'), 'seme ' + s); eq(r.pity, 0); }
    let pity = 0, gap = 0, maxGap = 0;
    for (let i = 1; i <= 3000; i++) {
      const r = rollPack(cfg, i * 2246822519 % 4294967296, pity);
      gap++;
      if (r.cards.some(c => c.r === 'ultra')) { maxGap = Math.max(maxGap, gap); gap = 0; eq(r.pity, 0); } else eq(r.pity, pity + 1);
      pity = r.pity;
    }
    ok(maxGap <= cfg.pity, 'največji razmik ' + maxGap);
    return `največji razmik ${maxGap}`;
  });
  test('arkana zbirka: vrednosti prahu, izdelava, razstavi odvečne', () => {
    eq(['navadna', 'redka', 'super', 'ultra'].map(r => dustValue(r)), [5, 20, 80, 300]);
    eq(dustValue('redka', 'ultimativna'), 80);
    eq(dustValue('ultra', 'duh'), 6000);
    eq(craftCost('navadna'), DUST.craft.navadna);
    eq(craftCost('redka'), DUST.craft.redka);
    eq(craftCost('super'), null);
    eq(craftCost('ultra'), null);
    const nav = SET1.find(c => c.rarity === 'navadna').id, sup = SET1.find(c => c.rarity === 'super').id;
    const coll = [{ card: nav, finish: 'osnovna', qty: 6 }, { card: nav, finish: 'ultimativna', qty: 1 }, { card: sup, finish: 'osnovna', qty: 2 }, { card: sup, finish: 'duh', qty: 1 }];
    const s1 = surplus(coll, id => RAR[id]);
    eq(s1.items, [{ card: nav, finish: 'osnovna', qty: 4 }], 'različice ostanejo, skupaj 3 + različice');
    eq(s1.dust, 20);
    const s2 = surplus(coll, id => RAR[id], { keepFinishes: false });
    ok(s2.items.some(x => x.finish === 'osnovna' && x.qty === 4));
    eq(surplus([{ card: nav, finish: 'osnovna', qty: 3 }], id => RAR[id]).items, []);
  });
  test('arkana zbirka: deck iz zbirke — kaj manjka, lastništvo, cloud', () => {
    const p = PRESETS[0];
    const own = ownedCounts(Object.entries(STARTERS[p.id]).map(([card, qty]) => ({ card, finish: 'osnovna', qty })));
    eq(missingFor(p.list, own), [], 'začetni deck je popoln');
    const id = p.list[0];
    const less = { ...own, [id]: own[id] - 1 };
    eq(missingFor(p.list, less), [{ id, need: own[id], have: own[id] - 1 }]);
    eq(ownedCounts([{ card: 'a', finish: 'osnovna', qty: 2 }, { card: 'a', finish: 'duh', qty: 1 }]).a, 3);
    eq(cloudDeck({ id: 'd1', name: 'X', cards: [], t: 1, own: true }).own, true);
    eq('own' in cloudDeck({ id: 'd1', name: 'X', cards: [], t: 1, own: 'da' }), false);
    eq(Object.keys(STARTERS), STARTER_PRESETS.map(q => q.id));
    for (const q of STARTER_PRESETS) eq(Object.values(STARTERS[q.id]).reduce((a, b) => a + b, 0), q.list.length, q.id);
    const pr = albumProgress([{ card: id, finish: 'osnovna', qty: 1 }]);
    eq(pr.all, [1, SET1.length]);
    eq(cardNo(SET1[0].id), '001/' + String(SET1.length).padStart(3, '0'));
    eq(cardNo(SET2[0].id), '001/080');
    eq(albumProgress([{ card: SET2[0].id, finish: 'osnovna', qty: 1 }], SET2).all, [1, 80]);
  });
  test('arkana zbirka: katalog, paketki in gospodarstvo = SQL', ctx => {
    const sql = ctx.arkanaSql.replace(/\r\n/g, '\n');
    ok(sql.includes(arkanaSql()), 'poženi node tools/arkana-sql.mjs --write');
    ok(!/grant (insert|update|delete|all)[^;]*arkana_/i.test(sql), 'klient ne sme pisati');
    for (const t of ['arkana_wallets', 'arkana_collection', 'arkana_packs', 'arkana_pack_log', 'arkana_ledger', 'arkana_cards', 'arkana_config']) ok(new RegExp(`alter table public\\.${t}\\s+enable row level security`).test(sql), 'RLS ' + t);
    ok(/security definer/.test(sql) && !/create or replace function public\.[^(]+\([^)]*\)[^$]*security definer/i.test(sql), 'definer samo v private');
    ok(sql.includes('extensions.gen_random_bytes'), 'strežniško seme');
    for (const k of ['start', 'daily', 'trainingPerDay']) ok(sql.includes(`"${k}":${ECONOMY[k]}`), k);
  });
  test('arkana zbirka: golden — JS žreb = private.arkana_roll (md5 potrjen na Supabaseu)', ctx => {
    const g = ctx.arkanaGolden;
    eq(g.v, PACKS.zora.v, 'po spremembi paketkov: tools/arkana-golden.mjs');
    for (const [set, cases] of [[g.set, g.cases], ['mrak', g.mrak]]) {
      const cfg = packConfig(set);
      for (const c of cases) eq(rollPack(cfg, c.seed, c.pity), c.out, `${set} seme ${c.seed}`);
      const ids = new Set(Object.values(cfg.pools).flat());
      ok(cases.every(c => c.out.cards.every(x => ids.has(x.id))), set + ': samo karte kompleta');
    }
    ok(g.mrak.length >= 60);
    ok(g.cases.length >= 190);
    ok(g.cases.some(c => c.out.cards.some(x => x.f === 'duh')), 'primer z duhom');
    ok(g.cases.some(c => c.out.cards.some(x => x.f === 'ultimativna')), 'primer z ultimativno');
    return `${g.cases.length} primerov`;
  });
  test('arkana zbirka: offline zavrne RPC-je (online_only), naloge', async ctx => {
    const b = new LocalBackend({ userId: 'ak-test' });
    for (const fn of ['state', 'open_pack', 'starter', 'reward', 'dismantle', 'craft', 'album']) {
      let code = null;
      try { await b.arkana(fn, {}); } catch (e) { code = e.code; }
      eq(code, 'online_only', fn);
    }
    const g = ctx.games.find(x => x.id === 'arkana');
    ok(g && !g.online, 'Arkana ni online-only igra (trening deluje offline)');
    ok(g.quests.some(q => q.event === 'arkana:pack') && g.quests.some(q => q.event === 'arkana:dismantle' && q.target === 10));
  });
  test('arkana zbirka: simulacija gospodarstva v dogovorjenih razponih', () => {
    const r = runEcon({ n: 60 });
    eq(checkTargets(r), []);
    return `${r.packsPerDay.toFixed(2)} paketka/dan, 90 % ${r.d90}. dan, 100 % ${r.d100}. dan (cilj ${TARGETS.days100.join('–')})`;
  });
}
