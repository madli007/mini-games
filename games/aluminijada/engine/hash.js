/* ALUMINIJADA — hash.js: odtis stanja in maske terena (FNV-1a) za primerjavo med napravami in v testih. */
export function hashText(s, h = 0x811c9dc5) {
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
export function hashMask(m, h = 0x811c9dc5) {
  for (let i = 0; i < m.length; i++) { h ^= m[i]; h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
/** Skupni odtis tekme: »stanje-teren«. */
export const hashGame = s => hashText(JSON.stringify(s)).toString(16) + '-' + hashMask(s.T.m).toString(16);
