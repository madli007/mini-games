/* =====================================================================
   Testi menjave in tržnice Arkane (prompts/76-arkana-trznica.md): meje cen, provizija, veljavnost ponudbe,
   vpliv na decke, povprečje 7 dni, filtri, pošta, konfiguracija = SQL, offline online_only, kratka simulacija.
   SQL scenariji (zaklep, sprejem, hkratni nakup, ohranitev vsote): tools/arkana-market-check.sql (MCP).
   Registrira jih tests/tests.js.
   ===================================================================== */
import {
  MARKET, MSG_KEYS, priceBounds, feeOf, netOf, tradable, priceError, mergeItems, itemCount, offerErrors, deckImpact,
  priceStats, lowestPrice, sparkSVG, filterListings, mailItems,
} from '../games/arkana/market/logic.js';
import { CARD } from '../games/arkana/cards/index.js';
import { arkanaSql } from '../tools/arkana-sql.mjs';
import { LocalBackend } from '../shared/adapters/local.js';
import { ARKANA_RPC, KNOWN } from '../shared/adapters/supabase.js';
import { def } from '../shared/achievements.js';
import { runMarket, checkMarket } from './arkana-econ-sim.js';

const card = id => CARD[id];

export function arkanaTrznicaTests(test, { eq, ok }) {
  test('arkana tržnica: meje cen po redkosti in različici, provizija 5 % (najmanj 1, navzgor)', () => {
    eq(priceBounds('navadna'), [5, 200]);
    eq(priceBounds('ultra'), [100, 8000]);
    eq(priceBounds('super', 'ultimativna'), [90, 6000]);
    eq(priceBounds('redka', 'duh'), [50, 3000]);
    eq(priceBounds('xx'), null);
    eq(feeOf(5), 1); eq(feeOf(20), 1); eq(feeOf(21), 2); eq(feeOf(150), 8); eq(feeOf(8000), 400);
    eq(netOf(150), 142);
    eq(priceError(4, 'navadna'), 'bad_price'); eq(priceError(5, 'navadna'), null); eq(priceError(201, 'navadna'), 'bad_price');
    eq(priceError(10.5, 'redka'), 'bad_price'); eq(priceError(500, 'ultra', 'duh'), null);
    for (const r of ['navadna', 'redka', 'super', 'ultra']) ok(priceBounds(r)[0] < priceBounds(r)[1], r);
    ok(MARKET.price.navadna[1] < MARKET.price.redka[1] && MARKET.price.redka[1] < MARKET.price.super[1] && MARKET.price.super[1] < MARKET.price.ultra[1], 'meje naraščajo z redkostjo');
  });
  test('arkana tržnica: karte kampanje se ne menjajo, Zora da', () => {
    ok(tradable(card('kresnik')));
    ok(tradable(card('iskrica')));
    ok(!tradable(card('morana')), 'nagrada šefa');
    ok(!tradable(card('pohorska-krona')));
    ok(!tradable(null));
  });
  test('arkana tržnica: veljavnost ponudbe (prazna, preveč kart, iskre, lastništvo, sporočilo)', () => {
    const mine = [{ card: 'iskrica', finish: 'osnovna', qty: 3 }, { card: 'kresnik', finish: 'duh', qty: 1 }];
    const theirs = [{ card: 'lintvern', finish: 'osnovna', qty: 1 }];
    const ctx = { mine, theirs, iskre: 300, card };
    eq(offerErrors({ give: [{ card: 'iskrica', finish: 'osnovna', qty: 2 }], want: [{ card: 'lintvern', finish: 'osnovna', qty: 1 }], giveIskre: 50, wantIskre: 0, msg: 'pozdrav' }, ctx), []);
    eq(offerErrors({ give: [], want: [], giveIskre: 100 }, ctx), ['empty_offer']);
    ok(offerErrors({ give: [{ card: 'iskrica', finish: 'osnovna', qty: 4 }], want: [] }, ctx).includes('not_owned'));
    ok(offerErrors({ give: [{ card: 'kresnik', finish: 'osnovna', qty: 1 }], want: [] }, ctx).includes('not_owned'), 'različica je del ponudbe');
    ok(offerErrors({ give: [], want: [{ card: 'lintvern', finish: 'osnovna', qty: 2 }] }, ctx).includes('target_missing'));
    ok(offerErrors({ give: [{ card: 'iskrica', finish: 'osnovna', qty: 1 }], want: [], giveIskre: 400 }, ctx).includes('not_enough_iskre'));
    ok(offerErrors({ give: [{ card: 'iskrica', finish: 'osnovna', qty: 1 }], want: [], wantIskre: MARKET.offerMaxIskre + 1 }, ctx).includes('bad_iskre'));
    ok(offerErrors({ give: [{ card: 'iskrica', finish: 'osnovna', qty: 11 }], want: [] }, { ...ctx, mine: [{ card: 'iskrica', finish: 'osnovna', qty: 20 }] }).includes('too_many_cards'));
    ok(offerErrors({ give: [{ card: 'morana', finish: 'osnovna', qty: 1 }], want: [] }, { ...ctx, mine: [{ card: 'morana', finish: 'osnovna', qty: 1 }] }).includes('not_tradable'));
    ok(offerErrors({ give: [{ card: 'iskrica', finish: 'osnovna', qty: 1 }], want: [], msg: 'bitcoin' }, ctx).includes('bad_msg'));
    eq(mergeItems([{ card: 'b', finish: 'osnovna', qty: 1 }, { card: 'a', finish: 'duh', qty: 1 }, { card: 'b', finish: 'osnovna', qty: 2 }, { card: 'c', finish: 'osnovna', qty: 0 }]),
      [{ card: 'a', finish: 'duh', qty: 1 }, { card: 'b', finish: 'osnovna', qty: 3 }]);
    eq(itemCount([{ qty: 2 }, { qty: 3 }]), 5);
    ok(MSG_KEYS.length >= 4 && MSG_KEYS.every(k => /^[a-z-]{1,20}$/.test(k)), 'ključi sporočil = SQL check');
  });
  test('arkana tržnica: opozorilo, ko menjava vzame karto iz decka', () => {
    const coll = [{ card: 'iskrica', finish: 'osnovna', qty: 2 }, { card: 'iskrica', finish: 'duh', qty: 1 }, { card: 'kresnik', finish: 'osnovna', qty: 1 }];
    const decks = [
      { id: 'a', name: 'Ogenj', own: true, cards: ['iskrica', 'iskrica', 'iskrica', 'kresnik'] },
      { id: 'b', name: 'Peskovnik', own: false, cards: ['iskrica', 'kresnik'] },
      { id: 'c', name: 'Samo kresnik', own: true, cards: ['kresnik'] },
    ];
    eq(deckImpact(decks, coll, [{ card: 'iskrica', finish: 'osnovna', qty: 1 }]).map(x => [x.deck.id, x.missing]), [['a', [{ id: 'iskrica', need: 3, have: 2 }]]]);
    eq(deckImpact(decks, coll, [{ card: 'kresnik', finish: 'osnovna', qty: 1 }]).map(x => x.deck.id), ['a', 'c']);
    eq(deckImpact(decks, [...coll, { card: 'iskrica', finish: 'osnovna', qty: 5 }], [{ card: 'iskrica', finish: 'osnovna', qty: 1 }]), [], 'odvečna karta ne moti');
    eq(deckImpact(decks, coll, []), []);
  });
  test('arkana tržnica: povprečje 7 dni, 30-dnevni niz, najnižja ponudba, graf', () => {
    const now = Date.parse('2026-12-20T12:00:00Z');
    const prices = [
      ['lintvern', 'osnovna', '2026-12-20', 2, 600], ['lintvern', 'osnovna', '2026-12-15', 1, 400],
      ['lintvern', 'osnovna', '2026-12-10', 3, 900], ['lintvern', 'duh', '2026-12-19', 1, 5000], ['kresnik', 'osnovna', '2026-12-19', 1, 800],
    ];
    const s = priceStats(prices, 'lintvern', 'osnovna', now);
    eq(s.n7, 3); eq(s.avg7, Math.round(1000 / 3)); eq(s.n30, 6);
    eq(s.series.length, 30); eq(s.series[29].day, '2026-12-20'); eq(s.series[29].avg, 300); eq(s.series[28].avg, null);
    eq(priceStats(prices, 'zlatorog', 'osnovna', now).avg7, null);
    const L = [{ card: 'lintvern', finish: 'osnovna', price: 420 }, { card: 'lintvern', finish: 'osnovna', price: 380 }, { card: 'lintvern', finish: 'duh', price: 4000 }];
    eq(lowestPrice(L, 'lintvern', 'osnovna'), 380); eq(lowestPrice(L, 'lintvern', 'duh'), 4000); eq(lowestPrice(L, 'lintvern', null), 380); eq(lowestPrice(L, 'kresnik', 'osnovna'), null);
    ok(sparkSVG(s.series).startsWith('<svg') && sparkSVG(s.series).includes('<path'), 'graf s črto');
    ok(!sparkSVG(priceStats([], 'x', 'osnovna', now).series).includes('<path'), 'brez prodaj ni črte');
  });
  test('arkana tržnica: filtri in razvrščanje oglasov', () => {
    const L = [
      { id: 1, card: 'lintvern', finish: 'osnovna', price: 400, created_at: '2026-12-10T10:00:00Z' },
      { id: 2, card: 'iskrica', finish: 'osnovna', price: 10, created_at: '2026-12-12T10:00:00Z' },
      { id: 3, card: 'kresnik', finish: 'duh', price: 9000, created_at: '2026-12-11T10:00:00Z' },
      { id: 4, card: 'vodna-vila', finish: 'ultimativna', price: 60, created_at: '2026-12-13T10:00:00Z' },
      { id: 5, card: 'neobstojeca', finish: 'osnovna', price: 1, created_at: '2026-12-13T10:00:00Z' },
    ];
    const ids = (f, o) => filterListings(L, f, { card, ...o }).map(l => l.id);
    eq(ids({}), [2, 4, 1, 3], 'privzeto najcenejše, neznana karta izpade');
    eq(ids({ sort: '-price' }), [3, 1, 4, 2]);
    eq(ids({ sort: 'new' }), [4, 2, 3, 1]);
    eq(ids({ q: 'ISKR' }), [2]);
    eq(ids({ rar: 'ultra' }), [3]);
    eq(ids({ fin: 'ultimativna' }), [4]);
    eq(ids({ el: 'Voda' }), [4]);
    eq(ids({ type: 'bitje', set: 'zora' }).length, 4);
    eq(ids({ missing: true }, { owned: { iskrica: 3, kresnik: 1 } }), [4, 1]);
  });
  test('arkana tržnica: pošta — nove ponudbe zame, izidi mojih, prodani/potekli oglasi', () => {
    const me = 'A';
    const st = {
      offers: [
        { id: 1, from: 'B', to: 'A', status: 'open', seen: false },
        { id: 2, from: 'A', to: 'B', status: 'accepted', seen: false },
        { id: 3, from: 'A', to: 'B', status: 'open', seen: true },
        { id: 4, from: 'B', to: 'A', status: 'declined', seen: true },
        { id: 5, from: 'A', to: 'C', status: 'expired', seen: true },
      ],
      listings: [{ id: 9, status: 'sold', seen: false }, { id: 8, status: 'expired', seen: false }, { id: 7, status: 'open', seen: true }, { id: 6, status: 'cancelled', seen: false }],
    };
    eq(mailItems(st, me).map(x => x.kind), ['offer', 'offer-accepted', 'listing-sold', 'listing-expired']);
    eq(mailItems({}, me), []);
  });
  test('arkana tržnica: konfiguracija v SQL = MARKET, RPC-ji in RLS v arkana.sql', () => {
    const sql = arkanaSql();
    const m = sql.match(/\('market', '(.*?)'::jsonb\)/);
    ok(m, 'vrstica market');
    eq(JSON.parse(m[1].replace(/''/g, "'")), MARKET);
  });
  test('arkana tržnica: offline — lokalni adapter zavrne RPC-je (online_only)', async () => {
    const b = new LocalBackend();
    for (const fn of ['market', 'market_buy', 'trade_offer', 'trade_state']) {
      let code = null;
      try { await b.arkana(fn, {}); } catch (e) { code = e.code; }
      eq(code, 'online_only', fn);
    }
  });
  test('arkana tržnica: Supabase adapter dovoli vse klice tržnice in pozna kode napak', () => {
    for (const fn of ['market', 'market_list', 'market_cancel', 'market_buy', 'trade_state', 'trade_offer', 'trade_accept', 'trade_decline', 'trade_cancel', 'mail_seen', 'traders']) ok(ARKANA_RPC.includes(fn), fn);
    // vsaka koda napake iz SQL (razdelek MENJAVA IN TRŽNICA) mora priti do UI kot e.code
    for (const c of ['bad_iskre', 'bad_items', 'bad_msg', 'bad_price', 'bad_target', 'daily_limit', 'empty_offer', 'not_available', 'not_open', 'not_owned', 'not_tradable', 'own_listing', 'rate_limit', 'target_missing', 'too_many_cards', 'too_many_listings', 'too_many_offers', 'unknown_listing', 'unknown_offer', 'unknown_player']) ok(KNOWN.includes(c), 'koda ' + c);
  });
  test('arkana tržnica: dosežki v katalogu', () => {
    for (const k of ['prva-menjava', 'prva-prodaja', 'trgovec', 'zbiratelj-duhov']) ok(def('arkana', k), k);
  });
  test('arkana tržnica: kratka simulacija — ritem paketkov ostane, provizija je majhen odtok (cela: node tests/arkana-econ-sim.js --market)', () => {
    const r = runMarket({ groups: 2, size: 8, days: 90 });
    eq(checkMarket(r), []);
    return `paketki ${(r.ratio * 100).toFixed(0)} % brez tržnice, odtok ${(r.feeShare * 100).toFixed(2)} % dohodka`;
  });
}
