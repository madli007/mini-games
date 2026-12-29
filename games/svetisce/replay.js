/* =====================================================================
   POT V SVETIŠČE — posnetek vnosov (RLE po korakih) in predvajanje.
   Tek je določen s seedom, načinom, začetnim krogom/preizkušnjo in zaporedjem vnosov (runStep).
   Zapis RLE: »<maska hex><dolžina base36>« ločeno s piko, npr. "05k.2a.6c.0h" (maska 0–f).
   Posnetek: { v: 2 (različica pravil, run.js RULES_V; 1 = 1. del, samo klasična pot), seed, mode, round, trial, inputs: '<rle>', score, frames }
   Koda za URL (?replay=…): base64url(JSON).
   ===================================================================== */
import { runInit, runStep } from './run.js';

export const MAX_BYTES = 10000;

/** Snemalnik: push(maska) vsak korak, rle() vrne niz. */
export function recorder() {
  const segs = [];
  let cur = -1, n = 0;
  return {
    push(m) {
      m &= 15;
      if (m === cur && n < 36 * 36 * 36 - 1) { n++; return; }
      if (n) segs.push(cur.toString(16) + n.toString(36));
      cur = m; n = 1;
    },
    rle() { return n ? [...segs, cur.toString(16) + n.toString(36)].join('.') : segs.join('.'); },
    get frames() { return segs.reduce((a, s) => a + parseInt(s.slice(1), 36), 0) + n; },
  };
}

export function encodeRle(arr) {
  const rec = recorder();
  for (const m of arr) rec.push(m);
  return rec.rle();
}
export function decodeRle(str) {
  const out = [];
  if (!str) return out;
  for (const s of String(str).split('.')) {
    const m = parseInt(s[0], 16), n = parseInt(s.slice(1), 36);
    if (!Number.isFinite(m) || !Number.isFinite(n) || n < 1 || n > 1e6) throw new Error('bad_replay');
    for (let i = 0; i < n; i++) out.push(m);
  }
  return out;
}

/** Predvajalnik vnosov: next() → maska (po koncu 0). */
export function player(rle) {
  const arr = decodeRle(rle);
  let i = 0;
  return { next: () => (i < arr.length ? arr[i++] : 0), get done() { return i >= arr.length; }, length: arr.length };
}

/** Simuliraj posnetek do konca (ali do konca vnosov) → končno stanje teka. */
export function simulate(rep, { maxFrames = 60 * 60 * 60 } = {}) {
  const r = runInit({ seed: rep.seed, mode: rep.mode, round: rep.round, trial: rep.trial, v: rep.v });
  const p = player(rep.inputs);
  let f = 0;
  while (!r.over && f < maxFrames && !p.done) { runStep(r, p.next()); f++; }
  return r;
}

/** Ali je posnetek veljaven in pod mejo velikosti. */
export function validReplay(rep) {
  return !!rep && (rep.v === 1 || rep.v === 2) && typeof rep.seed === 'string' && rep.seed.length <= 80 &&
    ['adventure', 'daily', 'practice'].includes(rep.mode) && typeof rep.inputs === 'string' &&
    /^[0-9a-f][0-9a-z]+(\.[0-9a-f][0-9a-z]+)*$/.test(rep.inputs || '0') && JSON.stringify(rep).length <= MAX_BYTES;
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
