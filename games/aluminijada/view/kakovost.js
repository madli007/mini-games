/* ALUMINIJADA — kakovost.js: stopnje kakovosti prikaza, privzeta po napravi in samodejno znižanje pod 45 FPS. */
export const KAKOVOST = {
  visoka: { ime: 'Visoka', dpr: 2, post: true, bloom: true, odsev: true, delci: 900, gostota: 1, plasti: 3, oktave: 2, valov: 4 },
  srednja: { ime: 'Srednja', dpr: 1.5, post: true, bloom: false, odsev: false, delci: 520, gostota: 0.65, plasti: 3, oktave: 2, valov: 4 },
  nizka: { ime: 'Nizka', dpr: 1, post: false, bloom: false, odsev: false, delci: 220, gostota: 0.35, plasti: 1, oktave: 1, valov: 2 },
};
export const VRSTNI = ['visoka', 'srednja', 'nizka'];

export function zaznaj() {
  try {
    const touch = matchMedia('(pointer: coarse)').matches, n = navigator.hardwareConcurrency || 4;
    if (touch) return n >= 8 ? 'srednja' : 'nizka';
    return n >= 6 ? 'visoka' : 'srednja';
  } catch { return 'srednja'; }
}

/** Merilnik sličic: po treh zaporednih sekundah pod mejo vrne true (čas je za nižjo stopnjo). Zastoji zavihka ne štejejo. */
export class Merilnik {
  constructor(meja = 45) { this.meja = meja; this.fps = 60; this.reset(); }
  reset() { this.n = 0; this.t = 0; this.slabo = 0; }
  add(dt) {
    if (!(dt > 0)) return false;
    if (dt > 0.25) { this.reset(); return false; }
    this.n++; this.t += dt;
    if (this.t < 1) return false;
    this.fps = this.n / this.t; this.n = 0; this.t = 0;
    this.slabo = this.fps < this.meja ? this.slabo + 1 : 0;
    if (this.slabo < 3) return false;
    this.slabo = 0;
    return true;
  }
}

/** Samodejna stopnja: ob počasnem izrisu se zniža. Če nižja ne pomaga, zaslon ali brskalnik sam omejuje sličice (30 Hz, varčevanje) in se vrne prejšnja. */
export class Samodejna {
  constructor(raven = zaznaj()) { this.raven = raven; this.m = new Merilnik(); this.prej = null; this.omejeno = false; }
  /** Vrne novo stopnjo, ko se spremeni, sicer null. */
  add(dt) {
    const slabo = this.m.add(dt);
    if (this.omejeno) return null;
    if (this.prej && (slabo || this.m.fps >= this.m.meja)) {
      const p = this.prej; this.prej = null;
      if (slabo && this.m.fps < p.fps * 1.12) { this.omejeno = true; this.raven = p.raven; return this.raven; }
    }
    const i = VRSTNI.indexOf(this.raven);
    if (!slabo || i === VRSTNI.length - 1) return null;
    this.prej = { raven: this.raven, fps: this.m.fps }; this.raven = VRSTNI[i + 1]; this.m.reset();
    return this.raven;
  }
}
