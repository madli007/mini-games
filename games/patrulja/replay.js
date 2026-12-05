/* =====================================================================
   LETALSKA PATRULJA — posnetek vnosov (RLE po korakih) in predvajanje.
   Tek je določen s seedom, načinom, začetnim nivojem in zaporedjem mask (simStep).
   RLE: »<maska 2 hex><dolžina base36>« ločeno s piko, npr. "10k.12a.003c" (maska 0–3f: L R U D FIRE LOOP).
   Posnetek: { v: 2, seed, mode, level, inf, inputs: '<rle>', score, frames } · koda za URL: base64url(JSON).
   v: 2 od 2. dela (16 nivojev, seznam igralcev v sim) — posnetki v: 1 se ne predvajajo več enako, zato jih zavrnemo.
   ===================================================================== */
import { simInit, simStep } from './sim.js';

export const MAX_BYTES = 10000;
export const VERSION = 2;
/** Največja dolžina kode za objavo med ghoste (base64url JSON ≤ MAX_BYTES). */
export const MAX_CODE = Math.ceil(MAX_BYTES * 4 / 3) + 8;
const MAXRUN = 36 ** 3 - 1;

export function recorder() {
  const segs = [];
  let cur = -1, n = 0;
  const seg = () => cur.toString(16).padStart(2, '0') + n.toString(36);
  return {
    push(m) {
      m &= 63;
      if (m === cur && n < MAXRUN) { n++; return; }
      if (n) segs.push(seg());
      cur = m; n = 1;
    },
    rle() { return n ? [...segs, seg()].join('.') : segs.join('.'); },
  };
}

export function encodeRle(arr) { const r = recorder(); for (const m of arr) r.push(m); return r.rle(); }
export function decodeRle(str) {
  const out = [];
  if (!str) return out;
  for (const s of String(str).split('.')) {
    const m = parseInt(s.slice(0, 2), 16), n = parseInt(s.slice(2), 36);
    if (!Number.isFinite(m) || m > 63 || !Number.isFinite(n) || n < 1 || n > 1e6) throw new Error('bad_replay');
    for (let i = 0; i < n; i++) out.push(m);
  }
  return out;
}

/** Predvajalnik: next() → maska (po koncu 0). */
export function player(rle) {
  const arr = decodeRle(rle);
  let i = 0;
  return { next: () => (i < arr.length ? arr[i++] : 0), get done() { return i >= arr.length; }, length: arr.length };
}

/** Simuliraj posnetek brez izrisa → končno stanje. */
export function simulate(rep, { maxFrames = 60 * 60 * 30 } = {}) {
  const s = simInit({ seed: rep.seed, mode: rep.mode, level: rep.level, infLoops: !!rep.inf });
  const p = player(rep.inputs);
  let f = 0;
  while (!s.over && f < maxFrames && !p.done) { simStep(s, p.next()); f++; }
  return s;
}

export function validReplay(rep) {
  return !!rep && rep.v === VERSION && typeof rep.seed === 'string' && rep.seed.length <= 80 &&
    ['campaign', 'continue', 'daily', 'practice'].includes(rep.mode) && Number.isInteger(rep.level) && rep.level >= 0 && rep.level <= 16 &&
    typeof rep.inputs === 'string' && /^([0-3][0-9a-f][0-9a-z]+(\.[0-3][0-9a-f][0-9a-z]+)*)?$/.test(rep.inputs) &&
    JSON.stringify(rep).length <= MAX_BYTES;
}

const b64 = typeof btoa === 'function' ? btoa : s => Buffer.from(s, 'binary').toString('base64');
const unb64 = typeof atob === 'function' ? atob : s => Buffer.from(s, 'base64').toString('binary');
export function toCode(rep) {
  return b64(unescape(encodeURIComponent(JSON.stringify(rep)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function fromCode(code) {
  try {
    const rep = JSON.parse(decodeURIComponent(escape(unb64(String(code).replace(/-/g, '+').replace(/_/g, '/')))));
    return validReplay(rep) ? rep : null;
  } catch { return null; }
}
