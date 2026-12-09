/* =====================================================================
   MOTORIST — editor/share.js: deljenje proge s povezavo ?custom=… (pristop kot Krogla).
   JSON → deflate (CompressionStream, če obstaja) → base64url. Predpona: z = stisnjeno, j = nestisnjeno.
   Ob branju je velikost omejena, proga pa vedno očiščena in preverjena.
   ===================================================================== */
import { sanitizeTrack } from './model.js';

export const MAX_LINK = 8000;
const MAX_IN = 120000, MAX_JSON = 200000;
const hasCS = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';

const enc = b => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
function dec(s) {
  if (!/^[A-Za-z0-9_-]*$/.test(s)) throw new Error('Povezava vsebuje neveljavne znake.');
  let b;
  try { b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)); } catch { throw new Error('Povezava je pokvarjena.'); }
  return Uint8Array.from(b, c => c.charCodeAt(0));
}
async function pipe(bytes, stream, limit = Infinity) {
  const rd = new Blob([bytes]).stream().pipeThrough(stream).getReader(), parts = [];
  let n = 0;
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    n += value.length;
    if (n > limit) { rd.cancel().catch(() => {}); throw new Error('Proga v povezavi je prevelika.'); }
    parts.push(value);
  }
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
/** Proga → podatki za ?custom=. */
export async function encodeTrack(T) {
  const { name, theme, desc, terrain, objects, start, checkpoints, finish, forks } = T;
  const b = new TextEncoder().encode(JSON.stringify({ name, theme, desc, terrain, objects, start, checkpoints, finish, ...(forks?.length ? { forks: forks.map(f => ({ ...f, routes: f.routes.map(({ dev, ...r }) => r) })) } : {}) }));
  if (hasCS()) try { return 'z' + enc(await pipe(b, new CompressionStream('deflate'))); } catch { /* brez stiskanja */ }
  return 'j' + enc(b);
}
/** Podatki iz povezave → preverjena proga; ob napaki Error s slovenskim sporočilom. */
export async function decodeTrack(s) {
  if (typeof s !== 'string' || s.length < 2) throw new Error('Povezava je prazna ali odrezana.');
  if (s.length > MAX_IN) throw new Error('Povezava je predolga.');
  if (s[0] !== 'z' && s[0] !== 'j') throw new Error('Neznana oblika povezave.');
  let b = dec(s.slice(1));
  if (s[0] === 'z') {
    if (!hasCS()) throw new Error('Ta brskalnik ne zna razširiti stisnjene proge.');
    try { b = await pipe(b, new DecompressionStream('deflate'), MAX_JSON); } catch (e) { throw new Error(/prevelika/.test(e.message) ? e.message : 'Povezava je pokvarjena.'); }
  }
  if (b.length > MAX_JSON) throw new Error('Proga v povezavi je prevelika.');
  return parseTrack(new TextDecoder().decode(b), 'Povezava je pokvarjena.');
}
export function parseTrack(json, msg = 'Datoteka ni veljaven JSON.') {
  let L;
  try { L = JSON.parse(json); } catch { throw new Error(msg); }
  return sanitizeTrack(L);
}
