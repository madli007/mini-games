/* Optikova hiša: AI ambient (sounds/index.js, zvok/zvok.config.js) in izbira ambienta po sobi (view/music.js). Registrira jih tests/tests.js. */
import { ambientOf, status } from '../games/optikova-hisa/view/music.js';
import { CAMPAIGN, chapterOf } from '../games/optikova-hisa/rooms/index.js';
import { POSNETKI } from '../games/optikova-hisa/sounds/index.js';
import cfg from '../games/optikova-hisa/zvok/zvok.config.js';

export function optikovaHisaZvokTests(test, { eq, ok }) {
  test('optikova-hisa zvok: manifest se ujema s seznamom, zanke imajo meje', () => {
    const ids = cfg.items().map((i) => i.id).sort(); eq(Object.keys(POSNETKI).sort(), ids); eq(ids, ['hisa', 'klet', 'vrt']);
    for (const id of ids) { const p = POSNETKI[id]; ok(p.f === id + '.ogg' && /^[0-9a-f]{8}$/.test(p.v), id); ok(p.zanka[1] > p.zanka[0] + 25 && p.zanka[1] <= p.s, 'meje: ' + id); }
  });
  test('optikova-hisa zvok: vsaka soba kampanje ima posnet ambient', () => {
    eq(CAMPAIGN.map((r) => ambientOf(chapterOf(r.id), r.id)), ['hisa', 'hisa', 'hisa', 'hisa', 'klet', 'klet', 'klet', 'klet', 'hisa', 'vrt', 'vrt', 'hisa']);
    eq(ambientOf(1, 'radio'), 'hisa', 'dnevna soba'); eq(status().ambient, null);
  });
}
