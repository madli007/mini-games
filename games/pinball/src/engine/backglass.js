/* =====================================================================
   SLIKE MIZE — naslovnica (vrh začetnega menija) in backglass (slika ohišja).
   view.ui.art = { cover: id, glass: id, focus: 'y %' }, slike in opisi: ../../art/ (PINBALL_ART).
   Backglass nikoli ne vzame prostora mizi:
     ozek zaslon  pas nad DMD-jem, samo če je višina prosta
     širok zaslon osvetljena plošča na vrhu desnega stolpca (CSS jo skrči pred paneli)
   Brez slike ali ob napaki nalaganja ostane vse tako kot prej.
   ===================================================================== */
import { PINBALL_ART } from '../../art/img/index.js';

/** Najnižji pas, ki je še videti kot slika (px). */
const MIN_H = 56, GAP = 8;

/** URL slike ali null. @param {string} [id] */
export function artUrl(id) {
  const e = id && Object.hasOwn(PINBALL_ART, id) ? PINBALL_ART[id] : null;
  return e ? new URL(`../../art/img/${e.f}?v=${e.v}`, import.meta.url).href : null;
}

/** Višina pasu nad DMD-jem: kolikor je prosto, največ 16:9; 0 = ni prostora. */
export function stripHeight(free, width) {
  const h = Math.floor(Math.min(free - GAP, width * 9 / 16));
  return h >= MIN_H ? h : 0;
}

export class Backglass {
  /** @param {{glass?:string, focus?:string}} [art] @param {() => void} onReady slika je naložena → nova postavitev */
  constructor(art, onReady) {
    this.ready = false;
    this.level = -1;
    const url = artUrl(art?.glass);
    if (!url) return;
    const img = new Image();
    img.onload = () => {
      const make = (cls, parent) => {
        const d = document.createElement('div'), i = img.cloneNode();
        d.className = 'backglass ' + cls; d.setAttribute('aria-hidden', 'true');
        i.alt = ''; i.draggable = false; i.style.objectPosition = '50% ' + (art.focus || '50%');
        d.append(i); parent?.prepend(d);
        return d;
      };
      this.top = make('top', document.getElementById('cab'));
      this.side = make('side-glass glass', document.getElementById('sideR'));
      this.ready = true;
      onReady();
    };
    img.src = url;
  }
  /** @param {boolean} wide @param {number} free prosta višina nad mizo @param {number} width širina mize */
  layout(wide, free, width) {
    if (!this.ready) return;
    const h = wide ? 0 : stripHeight(free, width);
    this.top.style.display = h ? 'block' : 'none';
    this.top.style.height = h + 'px';
    this.top.style.width = width + 'px';
  }
  /** Osvetlitev po dogajanju: 0 pred igro, 1–2 igra, 3+ multiball. */
  setLevel(lvl) {
    if (lvl === this.level) return;
    this.level = lvl;
    document.body.dataset.glass = lvl === 0 ? 'attract' : lvl >= 3 ? 'hot' : 'play';
  }
}
