// Testi: teme in naslovne slike iger (shared/themes.js) — igre obstajajo, imajo sliko, besedilo je na poudarku in ploščah berljivo.
import { THEMES, artUrl, loadArt } from '../shared/themes.js';

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const mix = (a, b, k) => a.map((v, i) => v * k + b[i] * (1 - k));   // kot color-mix(in srgb, a k, b)

export function temeTests(test, { eq, ok }) {
  test('teme: vsaka tema je igra iz games.json, objavljena ima naslovno sliko', async ctx => {
    if (!ctx?.games) return 'preskočeno (brez games.json)';
    const art = await loadArt();
    const live = new Set(ctx.games.filter(g => g.status === 'live').map(g => g.id)), vse = new Set(ctx.games.map(g => g.id));
    for (const id of Object.keys(THEMES)) {
      ok(vse.has(id), id + ' je v games.json');
      if (!live.has(id)) continue;                                      // igra v pripravi ima temo lahko prej kot sliko
      ok(artUrl(art, id).includes(`/games/hub/art/img/${id}.webp?v=`), id + ' ima sliko');
    }
    eq(artUrl(art, 'ni-igre'), '');
    eq(artUrl(art, 'constructor'), '');
  });

  test('teme: kontrast naslovov, utišanega besedila in izbranega zavihka je vsaj 4,5', () => {
    for (const [id, [gt, tint]] of Object.entries(THEMES)) {
      const accent = rgb(gt), panel2 = mix(rgb(tint), rgb('#151838'), .30), dim = mix(accent, rgb('#a3a9d2'), .22);   // --mg-panel-2, --mg-dim v ui.css
      ok(ratio(accent, panel2) >= 4.5, `${id}: naslov ${ratio(accent, panel2).toFixed(2)}`);
      ok(ratio(dim, panel2) >= 4.5, `${id}: utišano ${ratio(dim, panel2).toFixed(2)}`);
      ok(ratio(accent, rgb('#1a1300')) >= 4.5, `${id}: zavihek ${ratio(accent, rgb('#1a1300')).toFixed(2)}`);
    }
  });
}
