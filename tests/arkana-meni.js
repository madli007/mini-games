/* =====================================================================
   Testi glavnega menija Arkane (ui/menu.js). Registrira jih tests/tests.js.
   ===================================================================== */
import { CARD } from '../games/arkana/cards/index.js';
import { ART_IMAGES } from '../games/arkana/art/img/index.js';
import { PLAY, COLLECT, duelsWins, menuHTML, regionOfDay } from '../games/arkana/ui/menu.js';

export function arkanaMeniTests(test, { eq, ok }) {
  const base = { day: '2026-12-21', sub: {}, off: [], badge: {}, saved: '', settings: [{ go: 'mute', label: 'Zvok' }] };
  const gos = h => [...h.matchAll(/data-go="([a-z]+)"/g)].map(x => x[1]);

  test('arkana meni: glavni gumb je kampanja, vsa dejanja so v meniju, slike ploščic obstajajo', () => {
    eq(gos(menuHTML(base)), ['camp', 'puzzle', 'camp', 'online', 'train', 'packs', 'album', 'decks', 'market', 'rules', 'stats', 'mute']);
    for (const t of [...PLAY, ...COLLECT]) ok(CARD[t.art] && ART_IMAGES[t.art], t.art);
  });

  test('arkana meni: nedokončan dvoboj, brez povezave, značka in ubežana besedila', () => {
    const h = menuHTML({ ...base, saved: '<b>x', off: ['camp', 'market'], badge: { market: 3 }, sub: { train: '<i>y' } });
    ok(gos(h).includes('resume') && gos(h).includes('drop') && h.includes('&lt;b&gt;x') && h.includes('&lt;i&gt;y'));
    eq(gos(h)[0], 'resume');
    eq(gos(menuHTML({ ...base, off: ['camp'] }))[0], 'train');
    eq(h.match(/is-off/g).length, 2);
    ok(/Tržnica <span class="ak-mbadge">3</.test(h));
  });

  test('arkana meni: pokrajina se menja vsak dan, neveljaven datum ne podre menija', () => {
    const days = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26'];
    eq(new Set(days.map(d => regionOfDay(d).id)).size, 6);
    ok(regionOfDay('?').id);
  });

  test('arkana meni: sklanjatev dvobojev in zmag', () => {
    eq([duelsWins(1, 0), duelsWins(2, 1), duelsWins(4, 2), duelsWins(5, 3), duelsWins(101, 102)], ['1 dvoboj · 0 zmag', '2 dvoboja · 1 zmaga', '4 dvoboji · 2 zmagi', '5 dvobojev · 3 zmage', '101 dvoboj · 102 zmagi']);
  });
}
