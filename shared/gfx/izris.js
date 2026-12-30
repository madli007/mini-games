/* =====================================================================
   SKUPNA GRAFIKA — gfx/izris.js: ovojnica WebGLRenderer. Stopnje kakovosti,
   velikost in gostota pik, sence, samodejno zniževanje, naknadna obdelava
   (naloži se šele, ko jo stopnja rabi) in posnetek slike.
   ===================================================================== */
import * as THREE from 'three';
import { izberi, naprava, nizja, merilec, STOPNJE } from './kakovost.js';

/** Osnovne nastavitve stopenj; igra jih razširi s svojimi (delci, okras …). */
export const STOPNJE_IZRISA = {
  ultra: { ratio: 2, shadows: true, shadowMap: 2048, obdelava: true },
  high: { ratio: 2, shadows: true, shadowMap: 2048, obdelava: false },
  medium: { ratio: 1.5, shadows: true, shadowMap: 1024, obdelava: false },
  low: { ratio: 1, shadows: false, shadowMap: 0, obdelava: false },
};

export class Izris {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{scena:THREE.Scene, kamera:THREE.PerspectiveCamera, sonce?:THREE.DirectionalLight, kakovost?:string, 
   *   stopnje?:Object, obSpremembi?:(k:string)=>void, obVelikosti?:(w:number,h:number)=>void}} o
   *   kakovost: stopnja ali 'auto'; stopnje: dodatne nastavitve igre po stopnjah
   */
  constructor(canvas, { scena, kamera, sonce = null, kakovost = 'auto', stopnje = {}, obSpremembi, obVelikosti }) {
    Object.assign(this, { canvas, scena, kamera, sonce, obSpremembi, obVelikosti });
    this.stopnje = Object.fromEntries(STOPNJE.map(k => [k, { ...STOPNJE_IZRISA[k], ...stopnje[k] }]));
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
    this.gl.toneMapping = THREE.ACESFilmicToneMapping;
    this.gl.shadowMap.type = THREE.PCFShadowMap;   // od r182 že sam mehča rob
    this.gl.info.autoReset = false;                // klici cele sličice, tudi z obdelavo
    this.merilec = merilec();
    this.obdelava = null; this.videz = undefined;
    /** Izpolni se, ko je obdelava trenutne stopnje naložena (ali ne uspe: ostane neposreden izris). */
    this.pripravljen = Promise.resolve();
    this.nastaviKakovost(kakovost);
  }

  get q() { return this.stopnje[this.kakovost]; }

  /** Izbira igralca: stopnja ali 'auto' (začetna po napravi, nato se po potrebi sama zniža). */
  nastaviKakovost(k) {
    this.samodejno = !this.stopnje[k];
    this._uporabi(this.samodejno ? izberi(naprava()) : k);
  }

  /** Po menjavi prizora: iste nastavitve na novih predmetih. */
  osvezi() { this._uporabi(this.kakovost); }

  _uporabi(k) {
    this.kakovost = k;
    const q = this.q;
    this.gl.shadowMap.enabled = q.shadows;
    if (this.sonce) {
      this.sonce.castShadow = q.shadows;
      if (q.shadows) { this.sonce.shadow.map?.dispose(); this.sonce.shadow.map = null; this.sonce.shadow.mapSize.set(q.shadowMap, q.shadowMap); }
    }
    // materiali s sencami se morajo prevesti na novo
    this.scena.traverse(o => { if (o.material) for (const m of [o.material].flat()) m.needsUpdate = true; });
    if (q.obdelava) this.pripravljen = this._nalozi(); else this._brezObdelave();
    this.merilec.ponastavi();
    this.velikost();
    this.obSpremembi?.(k);
  }

  async _nalozi() {
    if (this.obdelava) return;
    try {
      const { Obdelava } = await import('./obdelava.js');
      if (!this.q.obdelava || this.obdelava || this.konec) return;   // medtem je izbrana druga stopnja
      this.obdelava = new Obdelava(this.gl, this.scena, this.kamera);
      this.obdelava.nastavi(this.videz);
      this.velikost();
    } catch (e) { console.info('Grafika: naknadna obdelava ni na voljo, ostane neposreden izris.', e?.message || e); }
  }

  _brezObdelave() { this.obdelava?.dispose(); this.obdelava = null; }

  /** Videz obdelave za temo (glej Obdelava.nastavi) in osvetlitev. */
  nastaviVidez(videz, osvetlitev = 1) {
    this.videz = videz; this.gl.toneMappingExposure = osvetlitev;
    this.obdelava?.nastavi(videz);
  }

  /** Velikost po CSS platna. */
  velikost() {
    const r = this.canvas.getBoundingClientRect(), w = Math.max(1, r.width | 0), h = Math.max(1, r.height | 0);
    this.gl.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, this.q.ratio));
    this.gl.setSize(w, h, false);
    this.obdelava?.velikost(w, h, this.gl.getPixelRatio());
    this.kamera.aspect = w / h;
    this.obVelikosti?.(w, h);
    this.kamera.updateProjectionMatrix();
  }

  /** Izriši sličico; dt = 0 med pavzo. */
  slicica(dt) {
    this.gl.info.reset();
    if (this.obdelava) this.obdelava.izrisi(dt); else this.gl.render(this.scena, this.kamera);
    if (this.merilec.slicica(dt) && this.samodejno) { const k = nizja(this.kakovost); if (k) this._uporabi(k); }
  }

  /** Slika platna brez vmesnika. @returns {Promise<Blob|null>} */
  posnetek(vrsta = 'image/png', kakovost) {
    this.slicica(0);
    return new Promise(r => this.canvas.toBlob(r, vrsta, kakovost));
  }

  info() { const r = this.gl.info.render; return { calls: r.calls, tris: r.triangles, q: this.kakovost, fps: Math.round(this.merilec.fps) }; }

  dispose() { this.konec = true; this._brezObdelave(); this.gl.dispose(); }
}
