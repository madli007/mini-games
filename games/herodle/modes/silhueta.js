/* =====================================================================
   HERODLE — način Silhueta 👤 (prompt 67): preprost SVG lik, sestavljen iz podatkov
   (silhouettes.js + paleta in simbol iz hints.js; izris silhouette-svg.js). Na začetku
   črn obris; po 2 napačnih barve kostuma, po 4 simbol, po 6 univerzum in glavna ekipa.
   Neomejeno poskusov, »Predam se«. Rezultat = poskusi.
   Online strežnik vrne le sestavljeno obliko za trenutno stopnjo (ne celotnega vnosa).
   ===================================================================== */
import { SIL_STAGE_AT, SIL_CARD_STAGE } from '../logic.js';
import { svgFor } from '../silhouette-svg.js';
import { createHintMode, triesCounter } from './hintmode.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STEPS = [
  { at: SIL_STAGE_AT[1], icon: '🎨', label: 'Barve kostuma' },
  { at: SIL_STAGE_AT[2], icon: '🔣', label: 'Simbol' },
  { at: SIL_STAGE_AT[3], icon: '🌌', label: 'Univerzum in ekipa' },
];
const left = n => `čez ${n} ${n === 1 ? 'napačen poskus' : n === 2 ? 'napačna poskusa' : n <= 4 ? 'napačne poskuse' : 'napačnih poskusov'}`;

const mode = createHintMode({
  id: 'silhueta',
  intro: 'Čigava je ta silhueta? Po 2 napačnih dobi barve, po 4 simbol, po 6 izveš še univerzum in ekipo.',
  board: (h, { fresh, full, finished, wrong }) => {
    const s = h.sil;
    if (!s?.shape) return '';
    // po koncu (in s polnim vnosom) pokaži celotno podobo
    const end = finished && full;
    const stage = end ? Math.max(s.stage, SIL_CARD_STAGE) : s.stage;
    const pal = end ? full.palette : s.palette;
    const sym = end ? full.symbol : s.symbol;
    const svg = svgFor(s.shape, pal || null, stage, { symbol: sym, id: 'hmsil' });
    const val = i => {
      if (i === 0 && stage >= 1) return '<b>vidne na liku</b>';
      if (i === 1 && stage >= 2) return sym ? `<b>${esc(sym)}</b>` : '<b>brez simbola</b>';
      if (i === 2 && (s.stage >= 3 || end)) return s.universe ? `<b>${esc(s.universe)} · ${esc(s.team)}</b>` : '<b>razkrito</b>';
      return null;
    };
    return `<div class="hd-sil${fresh != null ? ' fresh' : ''}">
      <div class="hd-sil__stage hd-sil__stage--${stage}">${svg}</div>
      <ul class="hd-clues hd-sil__clues">${STEPS.map((st, i) => {
        const v = val(i);
        return v ? `<li class="on${fresh === i ? ' pop' : ''}"><span aria-hidden="true">${st.icon}</span> ${st.label}: ${v}</li>`
          : `<li class="off"><span aria-hidden="true">🔒</span> ${st.label}: <i>${left(st.at - wrong)}</i></li>`;
      }).join('')}</ul>
    </div>`;
  },
  counter: triesCounter,
  achievements: n => (n === 1 ? ['senca'] : []),
  loadFull: async heroId => {
    const [{ SIL }, { HINTS }] = await Promise.all([import('../silhouettes.js'), import('../hints.js')]);
    return SIL[heroId] && HINTS[heroId] ? { ...SIL[heroId], palette: HINTS[heroId].palette, symbol: HINTS[heroId].symbol } : null;
  },
});

export const { id, label, icon, isSolved, isDone, mount, unmount, currentPool } = mode;
