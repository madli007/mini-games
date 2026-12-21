/* =====================================================================
   Testi izbire decka v Arkani: povzetek (decks/summary.js) in kartica (ui/deckcard.js), tudi za lastne decke.
   Registrira jih tests/tests.js.
   ===================================================================== */
import { PRESETS } from '../games/arkana/decks/presets.js';
import { CARD } from '../games/arkana/cards/index.js';
import { deckCurve, deckElement, deckStyle, deckSummary, mainCard } from '../games/arkana/decks/summary.js';
import { deckCardHTML, deckGridHTML } from '../games/arkana/ui/deckcard.js';

export function arkanaDeckiTests(test, { eq, ok }) {
  test('arkana decki: krivulja šteje samo bitja, raven 7 in 8 sta skupaj', () => {
    eq(deckCurve(PRESETS[0].list), [3, 5, 5, 3, 0, 1, 2]);
    for (const p of PRESETS) eq(deckCurve(p.list).reduce((a, b) => a + b, 0), p.list.filter(id => CARD[id].type === 'bitje').length, p.id);
    eq(deckCurve(['plima', 'vrtinec']), [0, 0, 0, 0, 0, 0, 0]);
  });

  test('arkana decki: element in glavna karta pripravljenih deckov', () => {
    for (const p of PRESETS) eq(deckElement(p.list), p.element, p.id);
    eq(PRESETS.map(p => mainCard(p.list)), ['zmaj-smarne-gore', 'povodni-moz', 'speci-kralj', 'vetrni-zmaj', 'zlatorog', 'trot', 'vrhovna-coprnica', 'ajd']);
    ok(CARD[mainCard(['plima', 'vrtinec'])], 'deck brez bitij ima glavno karto');
  });

  test('arkana decki: slog igre se ujema z opisi, zahtevnost imajo vsi pripravljeni', () => {
    eq(Object.fromEntries(PRESETS.map(p => [p.id, deckStyle(p.list)])), {
      'kresni-ogenj': ['Napad', 'Neposredna škoda'], 'globine-ljubljanice': ['Obramba', 'Vračanje v roko'],
      'pohorski-skrati': ['Obramba'], 'vetrovi-nanosa': ['Napad', 'Vlečenje kart'], 'straza-svita': ['Obramba', 'Zdravljenje'],
      'nocna-mora': ['Vstajenje', 'Zanke'], 'coprniski-zbor': ['Vstajenje'], 'zivo-barje': ['Obramba'],
    });
    ok(PRESETS.every(p => [1, 2, 3].includes(p.diff)));
  });

  test('arkana decki: prazen deck in neznane karte ne podrejo prikaza', () => {
    eq(deckSummary(['ni-te-karte']), { element: null, main: null, curve: [0, 0, 0, 0, 0, 0, 0], style: [] });
    ok(deckCardHTML({ key: 'd:x', name: 'X', icon: '📗', cards: [] }).includes('data-deck="d:x"'));
  });

  test('arkana decki: kartica — lastni deck varno izpiše ime in nima zahtevnosti, izbran je označen', () => {
    const own = { key: 'd:"1', name: '<img src=x onerror=1>', icon: '📗', cards: PRESETS[2].list, desc: '30 kart iz zbirke' };
    const h = deckCardHTML(own, { attr: 'data-k' });
    ok(h.includes('&lt;img src=x') && !h.includes('<img src=x'), 'ime ubežano');
    ok(h.includes('data-k="d:&quot;1"') && h.includes('aria-pressed="false"'));
    ok(!h.includes('ak-dcard__diff') && h.includes('30 kart iz zbirke') && h.includes('#ak-art-speci-kralj'));
    const pre = PRESETS.map(p => ({ key: 'p:' + p.id, name: p.name, icon: p.icon, cards: p.list }));
    const g = deckGridHTML(pre, { on: 'p:zivo-barje' });
    eq(g.match(/ak-dcard__diff/g).length, 8);
    eq(g.match(/aria-pressed="true"/g).length, 1);
    ok(/data-deck="p:zivo-barje" aria-pressed="true"/.test(g) && g.includes('loading="lazy"'));
  });
}
