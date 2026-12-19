/* =====================================================================
   JAMAR — posnetek vnosov (RLE po korakih) in predvajanje (čista logika).
   Tek = nivo (id + hash) + način + začetne točke/življenja (Pot) + zaporedje mask (simStep, 6 bitov).
   RLE: en znak maske (64 znakov: A–Z a–z 0–9 - _) + dolžina base36 (1 se izpusti), ločeno s piko: »Cq.S1a.A«.
   Posnetek: { v: 1, id, h, mode, carry?: [točke, življenja, naslednje življenje], inputs, frames, score } · koda za URL: base64url(JSON).
   Ghost = posnetek v načinu »nivo« (ghost.js).
   ===================================================================== */
import { simInit, simStep, MODES } from './sim.js';

export const VERSION = 1;
export const MAX_BYTES = 12000;
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

export function recorder() {
  const segs = [];
  let cur = -1, n = 0;
  const seg = () => ABC[cur] + (n > 1 ? n.toString(36) : '');
  return {
    push(m) {
      m &= 63;
      if (m === cur) { n++; return; }
      if (n) segs.push(seg());
      cur = m; n = 1;
    },
    rle: () => (n ? [...segs, seg()].join('.') : ''),
  };
}
export function encodeRle(arr) { const r = recorder(); for (const m of arr) r.push(m); return r.rle(); }
const RLE = /^([A-Za-z0-9_-][0-9a-z]{0,4}(\.[A-Za-z0-9_-][0-9a-z]{0,4})*)?$/;
export function decodeRle(str) {
  if (!str) return [];
  if (!RLE.test(str)) throw new Error('neveljaven posnetek');
  const out = [];
  for (const s of str.split('.')) {
    const n = s.length > 1 ? parseInt(s.slice(1), 36) : 1, m = ABC.indexOf(s[0]);
    if (n < 1 || out.length + n > 60 * 60 * 30) throw new Error('neveljaven posnetek');
    for (let i = 0; i < n; i++) out.push(m);
  }
  return out;
}
/** Predvajalnik: next() → maska (po koncu 0). */
export function player(rle) {
  const a = typeof rle === 'string' ? decodeRle(rle) : rle;
  let i = 0;
  return { next: () => (i < a.length ? a[i++] : 0), get done() { return i >= a.length; }, length: a.length };
}

/** Neobvezni polji: up = maska nadgradenj menjalca (1–63), round: 2 = DRUGI LOV. */
export function validReplay(r) {
  return !!r && r.v === VERSION && /^[a-z0-9-]{1,24}$/.test(r.id || '') && /^[0-9a-f]{8}$/.test(r.h || '') && MODES.includes(r.mode) &&
    (r.carry == null || (Array.isArray(r.carry) && r.carry.length === 3 && r.carry.every(Number.isInteger))) &&
    (r.up == null || (Number.isInteger(r.up) && r.up >= 0 && r.up < 64)) && (r.round == null || r.round === 1 || r.round === 2) && Number.isInteger(r.frames) && r.frames > 0 && typeof r.inputs === 'string' && RLE.test(r.inputs) && JSON.stringify(r).length <= MAX_BYTES;
}
/** Začetno stanje posnetka na nivoju (JSON ali pripravljen). */
export const initFor = (rep, level) => simInit({ level, mode: rep.mode, up: rep.up || 0, round: rep.round || 1, carry: rep.carry ? { score: rep.carry[0], lives: rep.carry[1], nextLife: rep.carry[2] } : null });
/** Simuliraj posnetek brez izrisa → končno stanje. */
export function simulate(rep, level) {
  const s = initFor(rep, level), p = player(rep.inputs);
  while (!s.over && !p.done) simStep(s, p.next());
  return s;
}

/** Zmagovit tek kot ghost nivoja: brez nadgradenj, 1. krog; začetne točke in življenja Poti na gibanje ne vplivajo. */
export const asGhost = (rep, gained) => { const { carry, up, round, ...r } = rep; return !up && (round || 1) === 1 ? { ...r, mode: 'nivo', score: gained } : null; };
/** Največja dolžina podatkov ghosta v tabeli jamar_ghosts (base64). */
export const MAX_GHOST_B64 = 12000;
const b64 = s => (typeof btoa === 'function' ? btoa(s) : Buffer.from(s, 'binary').toString('base64'));
const unb64 = s => (typeof atob === 'function' ? atob(s) : Buffer.from(s, 'base64').toString('binary'));
/** Za objavo (hub.saveGhost): navaden base64 zapisa JSON. */
export const toB64 = rep => b64(JSON.stringify(rep));
export function fromB64(str) { try { const r = JSON.parse(unb64(String(str))); return validReplay(r) ? r : null; } catch { return null; } }
export const toCode = rep => b64(JSON.stringify(rep)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function fromCode(code) {
  try { const r = JSON.parse(unb64(String(code).replace(/-/g, '+').replace(/_/g, '/'))); return validReplay(r) ? r : null; } catch { return null; }
}
