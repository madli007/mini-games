/* ALUMINIJADA — izzivi.js: zavihek Izzivi v meniju — zgoraj dnevni izziv (play/dnevni.js), spodaj naloge z enim strelom (play/naloge.js). */
export class Izzivi {
  constructor(dnevni, naloge) { this.dnevni = dnevni; this.naloge = naloge; }
  html() { return this.dnevni.html() + (this.naloge?.html() || ''); }
  klik(a, v) { return this.dnevni.klik(a, v) || !!this.naloge?.klik(a, v); }
  poIzrisu(el) { this.dnevni.poIzrisu(el); }
}
