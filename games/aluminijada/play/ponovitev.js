/* ALUMINIJADA — ponovitev.js: počasna ponovitev zadnjega zadetka iz posnetka stanja in zapisa vnosov poteze (motor jo odigra znova, tekme ne spreminja). */
import { clone } from '../engine/state.js';
import { step } from '../engine/step.js';
import { vnosi } from '../engine/zapis.js';

const PRED = 130, PO = 105, NAJ = 280;

/** Odločilni korak v potezi: zadnji zadetek in kdaj se njegove posledice končajo; null, če ga ni. */
export function odlocilni(start, zapis) {
  const s = clone(start); let i = 0, hit = -1, end = -1;
  for (const v of vnosi(zapis)) {
    for (const e of step(s, v)) {
      if ((e.e === 'eksplozija' || e.e === 'zarek' || e.e === 'zamah' || e.e === 'zadetek') && e.hits.length) { hit = i; end = i + PO; }
      else if (e.e === 'voda' || e.e === 'padec') { if (hit < 0 || i - hit > NAJ) hit = i; end = Math.max(end, i + 70); }
    }
    i++;
  }
  return hit < 0 ? null : { hit, od: Math.max(0, hit - PRED), do: Math.min(i - 1, end, hit + NAJ) };
}

export class Ponovitev {
  /** start = posnetek ob začetku poteze (clone), zapis = zapis iste poteze. */
  constructor(start, zapis) {
    this.k = odlocilni(start, zapis);
    if (!this.k) { this.konec = true; return; }
    this.s = clone(start); this.src = vnosi(zapis); this.i = 0;
    while (this.i < this.k.od) { step(this.s, this.src.next().value); this.i++; }
    this.konec = false;
  }
  /** Hitrost predvajanja: ob zadetku najpočasneje. */
  get hitrost() { const d = this.i - this.k.hit; return d > -28 && d < 40 ? 0.3 : 0.65; }
  korak() {
    const q = this.src.next();
    if (q.done || this.i++ >= this.k.do) { this.konec = true; return []; }
    return step(this.s, q.value);
  }
}
