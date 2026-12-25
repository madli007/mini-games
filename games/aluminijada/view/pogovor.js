/* ALUMINIJADA — pogovor.js: pogovor pred misijo in po njej — portret govorca iz delov lika (deli.js), ena vrstica naenkrat; dotik ali tipka naprej, »Preskoči« konča. */
import { EKIPNI, SKUPNI } from './deli.js';
import { MISIJSKI } from './enote.js';
import { OBRAT } from '../data/obrati.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** Govorci, ki jih nariše lik iz rjavci.js: [del, povečava, x, y tal]. */
const LIKI = { sef: ['delovodja', 0.86, 10, 27.5], velikan: ['velikan', 0.62, 9.6, 33], oksid: ['oksid', 0.78, 9.6, 34.5] };
/** Doprsni portret; kdo = 'joze' | 'livar' | 'sef' | 'velikan' | 'oksid' | drugo, obrat = barva čelade in jopiča. */
export function portret(cv, kdo, obrat, izraz = 'miren') {
  const n = cv.width, g = cv.getContext('2d'), o = OBRAT[obrat], k = n / 21; g.clearRect(0, 0, n, n); g.save(); g.scale(k, k);
  if (LIKI[kdo]) { const [ime, m, x, y] = LIKI[kdo]; g.translate(x, y); g.scale(m, m); MISIJSKI[ime][1](g); g.restore(); return; }
  g.translate(10, 19.6);
  const del = (d, x, y, r = 0) => { g.save(); g.translate(x, y); g.rotate(r); d[1](g, o); g.restore(); };
  g.save(); g.scale(1.25, 1.25); del(EKIPNI.telo, 0, 1); g.restore();
  del(SKUPNI['obraz_' + izraz], 0.4, -8.2);
  if (kdo === 'joze') del(MISIJSKI.brki, 0.4, -8.2);
  if (kdo === 'livar') { g.save(); g.globalAlpha = 0.85; del(SKUPNI.prah, 1, -7.4); g.restore(); }
  del(EKIPNI.celada, 0.3, -9.9, -0.05); g.restore();
}
export class Pogovor {
  /** el = okno (#over), govorci: { joze: { ime, obrat }, jaz, … }, vrstice: [[kdo, besedilo]], zvok(ime), konec() */
  constructor(el, { vrstice, govorci, zvok, konec }) {
    this.i = -1; this.v = vrstice; this.g = govorci; this.zvok = zvok; this.ob = konec; this.el = el; this.t0 = performance.now();
    el.innerHTML = '<div class="al-pog" role="dialog" aria-label="Pogovor" tabindex="-1"><canvas width="168" height="168" aria-hidden="true"></canvas><div class="al-pog__t" aria-live="polite"><b></b><p></p></div><div class="al-pog__g"><small></small><button type="button" class="mg-btn mg-btn--small mg-btn--ghost" data-preskoci>Preskoči</button><button type="button" class="mg-btn mg-btn--small mg-btn--primary" data-naprej>Naprej</button></div></div>';
    el.classList.remove('mg-hidden'); el.classList.add('al-over--light', 'al-over--pog');
    el.onclick = e => { if (e.target.closest('[data-preskoci]')) this.koncaj(); else this.naprej(); };
    // tipke gredo mimo igre, dokler je pogovor odprt; držana preslednica od prej ne preskoči vrstice
    this.tipka = e => { if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.mg-modal')) return; const p = document.activeElement?.closest?.('[data-preskoci]'); if (e.code === 'Tab') return; e.stopPropagation(); if (e.code === 'Escape' || (p && /^(Enter|Space)$/.test(e.code))) { e.preventDefault(); if (!e.repeat) this.koncaj(); } else if (/^(Enter|NumpadEnter|Space|ArrowRight|ArrowDown|KeyD)$/.test(e.code)) { e.preventDefault(); if (!e.repeat) this.naprej(); } };
    addEventListener('keydown', this.tipka, true); el.firstElementChild.focus({ preventScroll: true });
    this.naprej(true);
  }
  naprej(prvic) {
    if (this.done || (!prvic && performance.now() - this.t0 < 180)) return;
    this.t0 = performance.now(); if (++this.i >= this.v.length) { this.koncaj(); return; }
    const [kdo, txt] = this.v[this.i], g = this.g[kdo], e = this.el, desno = kdo === 'jaz'; e.firstElementChild.classList.toggle('is-desno', desno);
    e.firstElementChild.style.setProperty('--c', OBRAT[g.obrat].barva); e.querySelector('b').innerHTML = esc(g.ime); e.querySelector('p').textContent = txt; e.querySelector('small').textContent = `${this.i + 1}/${this.v.length}`;
    e.querySelector('[data-naprej]').textContent = this.i === this.v.length - 1 ? 'V redu' : 'Naprej'; portret(e.querySelector('canvas'), kdo, g.obrat, /!$/.test(txt) ? 'vesel' : 'miren'); if (!prvic) this.zvok?.('vrstica');
  }
  zapri() { this.done = true; removeEventListener('keydown', this.tipka, true); this.el.onclick = null; this.el.classList.add('mg-hidden'); this.el.classList.remove('al-over--pog', 'al-over--light'); }
  koncaj() { if (this.done) return; this.zapri(); this.ob(); }
}
