/* =====================================================================
   Testi ilustracij kart kot slik: manifest (art/img/index.js), prikaz z rezervo na SVG, prompti.
   Registrira jih tests/tests.js (brez node: modulov — teče tudi v tests.html).
   ===================================================================== */
import { ALL_CARDS } from '../games/arkana/cards/index.js';
import { ART_IMAGES } from '../games/arkana/art/img/index.js';
import { promptFor, PILOT, SUBJECTS, STYLE, AVOID } from '../games/arkana/art/prompts.js';
import { cardHTML, artImgHTML } from '../games/arkana/ui/card.js';

const IDS = new Set(ALL_CARDS.map(c => c.id));

export function arkanaArtTests(test, { eq, ok }) {
  test('arkana slike: manifest — samo obstoječe karte, veljavna imena in hash', () => {
    for (const [id, im] of Object.entries(ART_IMAGES)) {
      ok(IDS.has(id), 'karta ' + id);
      ok(new RegExp(`^${id}\\.(webp|png|jpe?g)$`).test(im.f), 'datoteka ' + im.f);
      ok(/^[0-9a-f]{8}$/.test(im.v), 'hash ' + id);
    }
    return `${Object.keys(ART_IMAGES).length} slik`;
  });
  test('arkana slike: karta s sliko ima <img> čez SVG, brez slike le SVG, slaba imena zavrne', () => {
    const fake = { iskrica: { f: 'iskrica.webp', v: 'abcdef12' } };
    const h = artImgHTML('iskrica', fake);
    ok(/<img class="ak-artimg" src="[^"]*art\/img\/iskrica\.webp\?v=abcdef12"/.test(h), h);
    ok(h.includes('onerror="this.remove()"') && h.includes('loading="lazy"'));
    eq(artImgHTML('iskrica', {}), '');
    eq(artImgHTML('x', { x: { f: '../x.webp', v: '1' } }), '', 'pot izven mape');
    eq(artImgHTML('x', { x: { f: 'x.svg', v: '1' } }), '', 'napačna končnica');
    const noImg = ALL_CARDS.find(c => !ART_IMAGES[c.id]);
    if (noImg) {
      const html = cardHTML(noImg, { size: 'l' });
      ok(html.includes(`#ak-art-${noImg.id}`) && !html.includes('ak-artimg'), 'brez slike le SVG');
    }
    for (const id of Object.keys(ART_IMAGES)) {
      const html = cardHTML(ALL_CARDS.find(c => c.id === id), { size: 'm' });
      ok(html.includes(`#ak-art-${id}`) && html.includes('ak-artimg'), 'SVG ostane kot rezerva: ' + id);
      ok(!cardHTML(ALL_CARDS.find(c => c.id === id), { size: 'm', art: 'svg' }).includes('ak-artimg'), 'art: svg brez slike: ' + id);
    }
  });
  test('arkana slike: prompti — vsaka karta, pilot ročno opisan, enoten slog, brez besedila', () => {
    for (const id of Object.keys(SUBJECTS)) ok(IDS.has(id), 'SUBJECTS ' + id);
    eq(PILOT.length, 6);
    eq(new Set(PILOT.map(id => ALL_CARDS.find(c => c.id === id).element)).size, 6, 'en na element');
    for (const id of PILOT) eq(promptFor(ALL_CARDS.find(c => c.id === id)).draft, false, 'pilot ' + id);
    for (const c of ALL_CARDS) {
      const p = promptFor(c);
      ok(p.prompt.includes(STYLE) && p.prompt.endsWith(AVOID), 'slog ' + c.id);
      ok(!/undefined|null|NaN/.test(p.prompt), 'prazno polje ' + c.id);
    }
    return `${ALL_CARDS.filter(c => promptFor(c).draft).length} osnutkov`;
  });
}
