/* =====================================================================
   SKUPNA GRAFIKA — gfx/kakovost.js: stopnje kakovosti, začetna izbira po
   napravi in merilec FPS, ki predlaga nižjo stopnjo. Čista logika brez
   three.js in DOM (tests/gfx.js).
   ===================================================================== */

/** Od najboljše do najnižje. */
export const STOPNJE = ['ultra', 'high', 'medium', 'low'];
export const IMENA = { ultra: 'Ultra', high: 'Visoka', medium: 'Srednja', low: 'Nizka' };

/** Začetna stopnja; telefon nikoli ne začne nad srednjo, vgrajena grafika tudi ne. @param {{dotik:boolean, jedra:number, gpu?:string}} n */
export function izberi({ dotik, jedra, gpu = '' }) {
  if (/SwiftShader|llvmpipe|Software|Basic Render/i.test(gpu)) return 'low';
  if (dotik) return jedra >= 8 ? 'medium' : 'low';
  if (/Intel|Iris|UHD|Radeon\(TM\) Graphics|Radeon Graphics/i.test(gpu) && !/Arc/i.test(gpu)) return 'medium';
  return jedra >= 12 ? 'ultra' : jedra >= 6 ? 'high' : 'medium';
}

let ime = null;
/** Ime grafične kartice, kot ga pove brskalnik (prebere se enkrat). */
function grafika() {
  if (ime !== null) return ime;
  ime = '';
  try {
    const g = document.createElement('canvas').getContext('webgl2'), e = g?.getExtension('WEBGL_debug_renderer_info');
    if (e) ime = String(g.getParameter(e.UNMASKED_RENDERER_WEBGL));
    g?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { /* brez podatka */ }
  return ime;
}

/** Podatki o tej napravi za izberi(). */
export function naprava() {
  try { return { dotik: matchMedia('(pointer: coarse)').matches, jedra: navigator.hardwareConcurrency || 4, gpu: grafika() }; }
  catch { return { dotik: false, jedra: 4 }; }
}

/** Naslednja nižja stopnja ali null, če nižje ni. */
export const nizja = k => { const i = STOPNJE.indexOf(k); return i < 0 ? null : STOPNJE[i + 1] ?? null; };

/**
 * Merilec FPS. `slicica(dt)` vrne true, ko je bilo `sekund` zaporednih sekund pod `meja` FPS.
 * dt = 0 (pavza) se ne šteje.
 */
export function merilec({ meja = 45, sekund = 2 } = {}) {
  let n = 0, t = 0, slabe = 0;
  return {
    fps: 60,
    slicica(dt) {
      if (!(dt > 0)) return false;
      n++; t += dt;
      if (t < 1) return false;
      this.fps = n / t; n = 0; t = 0;
      slabe = this.fps < meja ? slabe + 1 : 0;
      if (slabe < sekund) return false;
      slabe = 0;
      return true;
    },
    ponastavi() { n = 0; t = 0; slabe = 0; },
  };
}
