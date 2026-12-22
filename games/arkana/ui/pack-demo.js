/* ARKANA — ui/pack-demo.js: testno odpiranje paketkov (?paketek=1). Brez prijave in strežnika: naključne karte se nikamor ne shranijo. */
import { ui } from '../../../shared/hub.js';
import { packConfig, rollPack } from '../cards/packs.js';
import { ritual, packHTML } from './packs.js';
import { fxDialog, fxLabel } from './fx-settings.js';
import * as SND from '../sound.js';

/** Naključen paketek. want: '' (običajne verjetnosti), 'ultra' (zagotovljena ultra redka) ali 'duh' (zadnja karta je duh). */
export function demoPack(set, want = '', seed = Math.floor(Math.random() * 2 ** 32)) {
  const cfg = packConfig(set);
  const cards = rollPack(cfg, seed, want === 'ultra' ? cfg.pity : 0).cards.map(c => ({ ...c }));
  if (want === 'duh') cards[cards.length - 1].f = 'duh';
  return { cards };
}

const CHOICES = [
  ['zora', '', 1, 'Zora arkan'], ['mrak', '', 1, 'Mrak nad Barjem'],
  ['zora', 'ultra', 1, 'Z ultra redko karto'], ['mrak', 'duh', 1, 'Z različico »duh«'], ['zora', '', 5, '5 paketkov zapored'],
];

export function packDemo(app) {
  const back = new URL(location.href);
  back.searchParams.delete('paketek');
  let last = 0;
  const render = () => {
    app.innerHTML = `<section class="ak-screen mg-container ak-shopscr">
      <div class="mg-row"><a class="mg-btn mg-btn--ghost mg-btn--small" href="${ui.esc(back.href)}">← Arkana</a><h2 class="ak-h2" style="margin:0">Testni paketki</h2></div>
      <div class="mg-card ak-shop">
        ${packHTML('is-hint', CHOICES[last][0])}
        <div class="ak-shop__side">
          <p style="margin:0">Preizkusi odpiranje. Karte so naključne in se <b>ne shranijo</b>; iskre in zbirka ostanejo nespremenjene.</p>
          ${CHOICES.map(([, , , label], i) => `<button type="button" class="mg-btn ${i === last ? 'mg-btn--pink' : 'mg-btn--ghost'}" data-i="${i}">${label}</button>`).join('')}
          <button type="button" class="mg-btn mg-btn--ghost mg-btn--small" data-fxset>🎇 Učinki: ${ui.esc(fxLabel())}</button>
        </div>
      </div></section>`;
  };
  let busy = false;
  app.addEventListener('click', async e => {
    const b = e.target.closest('button');
    if (!b || busy) return;
    SND.unlock(); SND.play('click');
    busy = true;
    try {
      if (b.dataset.fxset != null) await fxDialog(ui);
      else if (b.dataset.i) {
        last = +b.dataset.i;
        const [set, want, n] = CHOICES[last];
        await ritual(Array.from({ length: n }, () => demoPack(set, want)), { ui, demo: true });
      }
    } finally { busy = false; render(); }
  });
  render();
}
