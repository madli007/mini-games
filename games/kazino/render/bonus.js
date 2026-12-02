/* =====================================================================
   KAZINO — zaslon bonusa z izbiro (»Zakladi Triglava«). Nagrade pozna le
   strežnik: klik pošlje številko kamna, odgovor jo razkrije. Zaslon se
   nariše iz javnega stanja, zato preživi osvežitev strani.
   ===================================================================== */
import { ui } from '../../../shared/hub.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const STONE = `<svg viewBox="0 0 100 80" aria-hidden="true"><path d="M8 72 L14 38 L34 12 L62 8 L88 34 L94 70 Z" fill="#7d86a3" stroke="#2c3350" stroke-width="4" stroke-linejoin="round"/>
<path d="M34 12 L62 8 L54 30 L26 40 Z" fill="#a9b2cc"/><path d="M54 30 L88 34 L94 70 L60 72 Z" fill="#5d6685"/><path d="M42 52 l10 -8 l4 12 z" fill="#ffd23f" opacity=".85"/></svg>`;

/**
 * @param {HTMLElement} board
 * @param {{stones:number, left:number, won:number, picks:{i:number, units:number}[]}} pb javno stanje bonusa
 * @param {{bet:number, reveal:(i:number)=>Promise<Object|null>, sound:Object, onClose?:()=>void}} opt
 *   reveal vrne odgovor strežnika ali null (napaka; zaslon ostane)
 * @returns {Promise<Object>} zadnji odgovor strežnika; { lost: true }, če se je stanje medtem spremenilo
 */
export function playBonus(board, pb, { bet, reveal, sound, onClose }) {
  return new Promise(resolve => {
    const chips = u => ui.coins(u * bet / 10);
    const el = document.createElement('div');
    el.className = 'kz-overlay kz-bonus';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Zakladi Triglava');
    el.innerHTML = `<h2>Zakladi Triglava</h2><p class="kz-bonus__info" aria-live="polite"></p>
      <div class="kz-stones">${Array.from({ length: pb.stones }, (_, i) => `<button type="button" class="kz-stone" data-i="${i}" aria-label="Kamen ${i + 1}">${STONE}<b></b></button>`).join('')}</div>
      <button type="button" class="mg-btn mg-btn--primary kz-bonus__go" hidden>Naprej</button>`;
    el.activate = () => { const go = el.querySelector('.kz-bonus__go'); if (!go.hidden) go.click(); };   // preslednica med izbiro ne naredi nič
    const info = el.querySelector('.kz-bonus__info');
    const btns = [...el.querySelectorAll('.kz-stone')];
    const open = (i, units, cls) => {
      btns[i].classList.add('open', cls);
      if (!units) btns[i].classList.add('extra');
      btns[i].disabled = true;
      btns[i].querySelector('b').textContent = units ? chips(units) : '+1 izbira';
    };
    const status = (left, won) => {
      info.innerHTML = `${left > 0 ? `Izberi kamen · še <b>${left}</b>` : 'Konec bonusa'} · dobiček <b>${chips(won)}</b>`;
    };
    pb.picks.forEach(p => open(p.i, p.units, 'mine'));
    status(pb.left, pb.won);
    board.appendChild(el);

    let wait = false;
    el.querySelector('.kz-stones').addEventListener('click', async e => {
      const b = e.target.closest('.kz-stone');
      if (!b || b.disabled || wait) return;
      wait = true;
      b.classList.add('shake');
      sound.play('pick');
      const [r] = await Promise.all([reveal(+b.dataset.i), sleep(350)]);
      b.classList.remove('shake');
      wait = false;
      if (!r) return;
      if (r.lost) { el.remove(); onClose?.(); resolve(r); return; }
      open(r.pick, r.units, 'mine');
      if (r.best) b.classList.add('best');
      sound.play(r.best ? 'big' : r.units ? 'coins' : 'scatter');
      status(r.left, r.won);
      if (!r.done) return;
      wait = true;
      await sleep(700);
      for (const x of r.rest || []) open(x.i, x.units, 'rest');
      info.innerHTML = `Bonus ti je prinesel <b>${ui.coins(r.win)}</b> žetonov (×${(r.won / 10).toLocaleString('sl-SI')})`;
      sound.play('win');
      const go = el.querySelector('.kz-bonus__go');
      go.hidden = false;
      go.addEventListener('click', () => { sound.play('click'); el.remove(); onClose?.(); resolve(r); }, { once: true });
      go.focus();
    });
  });
}
