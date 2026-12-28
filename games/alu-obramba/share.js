/* =====================================================================
   ALU OBRAMBA — share.js: nivo v povezavi ?nivo=L… (pristop kot Krogla in Motorist).
   JSON → deflate-raw (CompressionStream) → base64url. »Lz« = stisnjeno, »Lj« = nestisnjeno; velika črka L loči kodo
   od nivojev kampanje (1-7, n3-4, zaboj-1 …), objavljen nivo pa je v povezavi z uuid. Dokaz zmage ne gre v povezavo.
   ===================================================================== */
import { cleanLevel } from './custom.js';

export const MAX_LINK = 6000;
const MAX_JSON = 60000;
export const isCode = s => /^L[zj][A-Za-z0-9_-]{8,}$/.test(s || '');
export const isUuid = s => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(s || '');

const enc = b => btoa(Array.from(b, x => String.fromCharCode(x)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dec = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
async function pipe(bytes, stream) {
  const rd = new Blob([bytes]).stream().pipeThrough(stream).getReader(), out = [];
  let n = 0;
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    if ((n += value.length) > MAX_JSON) { rd.cancel().catch(() => {}); throw new Error('Nivo v povezavi je prevelik.'); }
    out.push(value);
  }
  return new Uint8Array(await new Blob(out).arrayBuffer());
}
export async function encodeLevel(D, { compress = typeof CompressionStream === 'function' } = {}) {
  const { v, ...L } = cleanLevel(D), b = new TextEncoder().encode(JSON.stringify(L));
  if (compress) try { return 'Lz' + enc(await pipe(b, new CompressionStream('deflate-raw'))); } catch { /* brez stiskanja */ }
  return 'Lj' + enc(b);
}
/** Koda → očiščen nivo; ob napaki Error s sporočilom za igralca. */
export async function decodeLevel(s) {
  if (!isCode(s) || s.length > MAX_JSON) throw new Error('Povezava do nivoja je odrezana ali pokvarjena.');
  let L;
  try {
    let b = dec(s.slice(2));
    if (s[1] === 'z') b = await pipe(b, new DecompressionStream('deflate-raw'));
    L = JSON.parse(new TextDecoder().decode(b));
  } catch (e) { throw new Error(/prevelik/.test(e.message) ? e.message : 'Povezava do nivoja je odrezana ali pokvarjena.'); }
  if (!Array.isArray(L?.waves)) throw new Error('V povezavi ni nivoja.');
  return cleanLevel(L);
}
