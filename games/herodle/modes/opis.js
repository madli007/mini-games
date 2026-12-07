/* =====================================================================
   HERODLE — način Opis 💬 (prompt 67): lik opisan s petimi kratkimi prizori
   in navadami (descriptions.js), od splošnega do konkretnega. Viden je prvi stavek,
   vsak napačen poskus razkrije naslednjega. Po 5 napačnih se opis zapre (ni rešeno).
   Rezultat = poskusi (1–5). Za razliko od Dosjeja (dejstva) so to prizori iz zgodbe.
   ===================================================================== */
import { OPIS_COUNT } from '../logic.js';
import { createHintMode, attemptsOf } from './hintmode.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STEP = ['značaj', 'navada', 'trenutek', 'prizor', 'kretnja'];

const mode = createHintMode({
  id: 'opis',
  intro: 'Kdo je to? Pet stavkov, od splošnega do konkretnega — vsak napačen poskus pove naslednjega.',
  board: (h, { fresh, full, finished }) => {
    const d = h.opis || [];
    const items = Array.from({ length: OPIS_COUNT }, (_, i) => {
      if (d[i]) return `<li class="on${i === fresh ? ' say' : ''}"><span class="no" title="${STEP[i]}">${i + 1}</span><p class="tx">${esc(d[i])}</p></li>`;
      if (finished && full) return `<li class="late"><span class="no">${i + 1}</span><p class="tx">${esc(full.lines[i])}</p></li>`;
      return `<li class="off" aria-label="Stavek ${i + 1}: še skrit"><span class="no">${i + 1}</span><p class="tx"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><small>${STEP[i]}</small></p></li>`;
    }).join('');
    return `<ol class="hd-opis">${items}</ol>
      ${finished ? '' : `<p class="hd-hm__step">${d.length < OPIS_COUNT ? `Stavek ${d.length}/${OPIS_COUNT} · še ${OPIS_COUNT - d.length + 1} ${OPIS_COUNT - d.length + 1 === 1 ? 'poskus' : OPIS_COUNT - d.length + 1 === 2 ? 'poskusa' : OPIS_COUNT - d.length + 1 <= 4 ? 'poskusi' : 'poskusov'}` : 'Zadnji stavek — zadnji poskus!'}</p>`}`;
  },
  counter: g => (g.solved || g.lost || g.gaveUp ? `${attemptsOf(g) || g.wrong}/${OPIS_COUNT}` : `Stavek ${Math.min(OPIS_COUNT, (g.wrong | 0) + 1)}/${OPIS_COUNT}`),
  achievements: n => (n === 1 ? ['prvi-stavek'] : []),
  loadFull: async heroId => (await import('../descriptions.js')).DESCRIPTIONS[heroId] || null,
  lostTitle: 'Zgodba je povedana, ime pa ne. Iskali smo …',
});

export const { id, label, icon, isSolved, isDone, mount, unmount, currentPool } = mode;
