/* ALUMINIJADA — uvodbar.js: okvir pod zgornjo vrstico za korake uvoda in kratka pojasnila orožij. */
const $ = s => document.querySelector(s);

export class UvodBar {
  constructor() { this.t = 0; }
  /** glava: »2/4« ali ime orožja; gumb: { napis, ob } ; ms: samo se skrije po toliko ms (0 = ostane). */
  pokazi(glava, txt, gumb, ms = 0) {
    const e = $('#uvod'); clearTimeout(this.t);
    e.innerHTML = '<b></b><span></span><button type="button"></button>'; e.children[0].textContent = glava; e.children[1].textContent = txt;
    const b = e.children[2]; b.textContent = gumb.napis; if (gumb.napis === '✕') b.setAttribute('aria-label', 'Zapri pojasnilo');
    b.onclick = () => { b.blur(); gumb.ob(); };
    e.classList.remove('mg-hidden'); if (ms) this.t = setTimeout(() => this.skrij(), ms);
  }
  skrij() { clearTimeout(this.t); $('#uvod').classList.add('mg-hidden'); }
}
