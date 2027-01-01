/* =====================================================================
   JAMAR — okno vaškega menjalca: retro prizor (menjalec za pultom, Jamar s kupljenim), kratek dialog, nadgradnje.
   ===================================================================== */
import { ui } from '../../shared/hub.js';
import { drawText, textWidth } from '../../shared/retro/font.js';
import { UPGRADES } from './balance.js';
import { P } from './palette.js';
import { put } from './sprites.js';
import { drawBackdrop, tileCanvas } from './tilesets.js';
import { balance, buy } from './menjalec.js';
import { lookFrom } from './looks.js';
import { fmt } from './ui-game.js';
import './sprites2.js';

const LINES = {
  prvi: ['DOBRODOŠEL, LOVEC!', 'ZA HRANO IMAM MARSIKAJ.'], prazno: ['ZALOGA JE SKORAJ PRAZNA.', 'PRINESI VEČ, KOT VAS RABI.'], vse: ['VSE SI ŽE KUPIL!', 'PULT JE PRAZEN, VAS PA SITA.'], izbira: ['IZBERI, LOVEC.', 'VSE DRŽI ZA VEDNO.'],
  vreca: ['TRIJE KAMENČKI,', 'VEDNO PRI ROKI.'], sapa: ['DIHAJ SKOZI TRSTIKO.', 'TUDI RIBE ZAVIDAJO.'], malha: ['VELIKA MALHA,', 'HRANA TI NE UIDE VEČ.'], zamah: ['DALJŠI KIJ,', 'DALJŠI OBRAZI ZVERI.'], srcek: ['SRČEK NA VRVICI.', 'PAZI NANJ!'], kij: ['TA KIJ BO ČUTIL', 'CELO POŽERUH.'],
};
function paint(c, f, up, line, equipped) {
  drawBackdrop(c, 'gozd', 180, 0, 0, f);
  for (let x = 0; x < 320; x += 16) c.drawImage(tileCanvas('gozd', '#', 1, (x >> 4) & 7), x, 104);
  put(c, 'menjalec', (f >> 5) & 1, 226, 104);
  put(c, 'stoji' + lookFrom(equipped, up).body, (f >> 4) & 3, 130, 104);
  const w = Math.max(...line.map(t => textWidth(t))) + 14, x = Math.min(314 - w, 226 - w / 2) | 0;
  c.fillStyle = P.white; c.fillRect(x, 6, w, 8 + line.length * 12); c.fillRect(224, 14 + line.length * 12, 6, 4); c.fillRect(226, 18 + line.length * 12, 3, 4);
  line.forEach((t, i) => drawText(c, t, x + 7, 11 + i * 12, P.ink));
}
/** st: { z(), up(), save(z, up), equipped, onBuy(k, up) }. Razreši se ob zaprtju. */
export async function openTrader(st, { go = 'Nazaj v vas', reduced = false, sfx = () => {} } = {}) {
  let raf = 0, line = balance(st.z(), st.up()) < 120 ? LINES.prazno : st.up() ? LINES.izbira : LINES.prvi;
  if (UPGRADES.every(u => st.up() & u.bit)) line = LINES.vse;
  const el = document.createElement('div');
  el.className = 'jm-trade';
  el.innerHTML = `<canvas width="320" height="120" class="jm-titlecv" aria-label="Vaški menjalec za pultom"></canvas>
    <div class="mg-row mg-row--between"><span>V zalogi vasi: <b data-bal></b></span><span class="mg-small mg-muted">Nadgradnje držijo za vedno.</span></div><div class="jm-up" data-list></div>
    <p class="mg-small mg-muted" style="margin:0">Veljajo na Poti, v treningu in (če to izbereš) pri izbiri nivoja. Časovne lestvice in dnevni nivo so <b>brez nadgradenj — enako za vse</b>.</p>`;
  const c = el.querySelector('canvas').getContext('2d');
  c.imageSmoothingEnabled = false;
  const list = () => {
    const b = balance(st.z(), st.up()), up = st.up();
    el.querySelector('[data-bal]').textContent = `🍖 ${fmt(b)}`;
    el.querySelector('[data-list]').innerHTML = UPGRADES.map(u => {
      const own = up & u.bit;
      return `<div class="jm-up__i ${own ? 'is-on' : ''}"><span>${u.icon}</span><div><b>${ui.esc(u.name)}</b><small>${ui.esc(u.desc)}</small></div><button type="button" class="mg-btn mg-btn--small ${own ? 'mg-btn--ghost' : 'mg-btn--cyan'}" data-k="${u.k}" ${own || b < u.cost ? 'disabled' : ''}>${own ? '✓ Imaš' : `🍖 ${u.cost}`}</button></div>`;
    }).join('');
  };
  el.addEventListener('click', e => {
    const k = e.target.closest('[data-k]')?.dataset.k;
    if (!k) return;
    const r = buy(st.z(), st.up(), k);
    if (!r.ok) return;
    st.save(r.z, r.up); line = UPGRADES.every(u => r.up & u.bit) ? LINES.vse : LINES[k];
    sfx('buy'); st.onBuy?.(k, r.up); list();
    if (reduced) paint(c, 0, st.up(), line, st.equipped);
  });
  list();
  let f = 0;
  const tick = () => { paint(c, f++, st.up(), line, st.equipped); if (!reduced) raf = requestAnimationFrame(tick); };
  tick();
  await ui.modal({ title: 'Vaški menjalec', content: el, wide: true, actions: [{ label: go, value: true, kind: 'primary' }] });
  cancelAnimationFrame(raf);
}
