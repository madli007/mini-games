/* =====================================================================
   KAMNITO KOLO — posnetek vnosov (RLE po korakih) in predvajanje.
   Tek je določen s seedom, načinom, začetnim odsekom in zaporedjem mask (simStep).
   RLE: »<maska 1 hex><dolžina base36>« ločeno s piko, npr. "0k.1a.43" (maska 0–f: FAST SLOW JUMP DUCK).
   Posnetek teka: { v: 2, seed, mode, start, inf, inputs: '<rle>', score, frames, scope? (dirka: 'odsek:N' | 'svet:W' | 'dnevna') } · koda za URL: base64url(JSON).
   Posnetek odseka (ghost): { v: 2, n, inputs, frames } — simulira se kot vadba odseka n (1–18) od začetka.
   Za objavo (hub.saveGhost, tabela kolo_ghosts) se JSON zakodira v navaden base64 (toB64 / fromB64).
   ===================================================================== */
import { simInit, simStep, MODES } from './sim.js';
import { dailySections } from './daily.js';

export const VERSION = 2;          // 2: 18 odsekov (2. del); posnetki v1 (odseki 1–6) ostanejo veljavni
export const VERSIONS = [1, 2];
export const NSECT = 18;
export const MAX_BYTES = 8000;          // dnevni tek mora biti manjši (test)
export const MAX_GHOST = 6000;          // posnetek odseka v game_saves (6 odsekov + dnevni tek < 60 kB)
const MAXRUN = 36 ** 3 - 1;

export function recorder() {
  const segs = [];
  let cur = -1, n = 0;
  const seg = () => cur.toString(16) + n.toString(36);
  return {
    push(m) {
      m &= 15;
      if (m === cur && n < MAXRUN) { n++; return; }
      if (n) segs.push(seg());
      cur = m; n = 1;
    },
    get length() { return segs.length; },
    rle() { return n ? [...segs, seg()].join('.') : segs.join('.'); },
  };
}

export function encodeRle(arr) { const r = recorder(); for (const m of arr) r.push(m); return r.rle(); }
export function decodeRle(str) {
  const out = [];
  if (!str) return out;
  for (const s of String(str).split('.')) {
    const m = parseInt(s[0], 16), n = parseInt(s.slice(1), 36);
    if (!Number.isFinite(m) || m > 15 || !Number.isFinite(n) || n < 1 || n > 1e6) throw new Error('bad_replay');
    for (let i = 0; i < n; i++) out.push(m);
  }
  return out;
}

/** Predvajalnik: next() → maska (po koncu 0). */
export function player(rle) {
  const arr = decodeRle(rle);
  let i = 0;
  return { next: () => (i < arr.length ? arr[i++] : 0), get done() { return i >= arr.length; }, get i() { return i; }, length: arr.length };
}

/** Začetno stanje za posnetek teka. */
export const initFor = (rep, extra = {}) => simInit({
  seed: rep.seed, mode: rep.mode, start: rep.start, inf: !!rep.inf, scope: rep.scope,
  ...(rep.v === 1 && rep.mode === 'dnevna' ? { sections: dailySections(rep.seed, 1) } : {}), ...extra,
});

/** Simuliraj posnetek brez izrisa → končno stanje. */
export function simulate(rep, { maxFrames = 60 * 60 * 30 } = {}) {
  const s = initFor(rep);
  const p = player(rep.inputs);
  let f = 0;
  while (!s.over && f < maxFrames && !p.done) { simStep(s, p.next()); f++; }
  return s;
}

const RLE_RE = /^([0-9a-f][0-9a-z]+(\.[0-9a-f][0-9a-z]+)*)?$/;
export function validReplay(rep) {
  return !!rep && VERSIONS.includes(rep.v) && typeof rep.seed === 'string' && rep.seed.length <= 80 && MODES.includes(rep.mode) &&
    (rep.scope == null || (typeof rep.scope === 'string' && /^(odsek:\d{1,2}|svet:[1-3]|dnevna)$/.test(rep.scope))) &&
    Number.isInteger(rep.start) && rep.start >= 1 && rep.start <= (rep.v === 1 ? 6 : NSECT) && typeof rep.inputs === 'string' && RLE_RE.test(rep.inputs) &&
    JSON.stringify(rep).length <= 60000;
}
export function validGhost(g) {
  return !!g && VERSIONS.includes(g.v) && Number.isInteger(g.n) && g.n >= 1 && g.n <= (g.v === 1 ? 6 : NSECT) && typeof g.inputs === 'string' &&
    RLE_RE.test(g.inputs) && Number.isInteger(g.frames) && g.frames > 0 && g.inputs.length <= MAX_GHOST;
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

/** Navaden base64 (za hub.saveGhost: [A-Za-z0-9+/=]). */
export const toB64 = obj => b64(unescape(encodeURIComponent(JSON.stringify(obj))));
export function fromB64(str) {
  try { return JSON.parse(decodeURIComponent(escape(unb64(String(str))))); } catch { return null; }
}
/** Največja dolžina podatkov ghosta v tabeli kolo_ghosts (base64). */
export const MAX_GHOST_B64 = 12000;
