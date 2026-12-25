/* ALUMINIJADA — fokus.js: okno čez igro in tipkovnica — tabulatorka ostane v oknu, ob zaprtju se fokus vrne na gumb, ki ga je odprl. */
const viden = e => !!e?.isConnected && e !== document.body && e.getClientRects().length > 0;

export class Fokus {
  constructor(el) { this.el = el; this.prej = null; this.odprt = false; this.tab = e => this.krozi(e); }
  /** Pokliči, preden fokus prestaviš v okno. Zamenjava vsebine odprtega okna ohrani prvi gumb. */
  odpri() {
    if (this.odprt) return;
    const f = document.activeElement; this.odprt = true; this.prej = f && !this.el.contains(f) && f !== document.body ? f : null; this.el.addEventListener('keydown', this.tab);
  }
  /** vrni = false, ko igralec nadaljuje igro in fokus na gumbu bi ga motil. */
  zapri(vrni = true) {
    if (!this.odprt) return;
    this.odprt = false; this.el.removeEventListener('keydown', this.tab); if (this.el.contains(document.activeElement)) document.activeElement.blur();
    if (vrni && viden(this.prej)) this.prej.focus({ preventScroll: true }); this.prej = null;
  }
  krozi(e) {
    if (e.code !== 'Tab') return;
    const b = [...this.el.querySelectorAll('button, input, select, a[href], [tabindex="0"]')].filter(x => !x.disabled && viden(x)); if (!b.length) return;
    const i = b.indexOf(document.activeElement), k = e.shiftKey ? (i <= 0 ? b.length - 1 : i - 1) : i === b.length - 1 ? 0 : i + 1; e.preventDefault(); e.stopPropagation(); b[k].focus();
  }
}
