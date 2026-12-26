// LANE WARS — gibalec.js: izbira giba za vsako enoto (hoja po prevoženi poti, mirovanje, napad po napovedi udarca, padec) in mehki prehodi med njimi.
import { LIKI } from './art/liki.js';
import { NAPAD, PADEC, cikel, hoja, mirovanje, napad, padec, zmes } from './gibi.js';

const MS = 50, FAZ = 24, DIHA = 12, KORAK = 40, PREHOD = 110, UMIR = 2600;       // ms na korak simulacije, sličic hoje, dihanja, ms na sličico napada, prehod, dolžina diha
const proti = (v, cilj, d) => (v < cilj ? Math.min(cilj, v + d) : Math.max(cilj, v - d));

/** slika(u, stran, ključ ali null, drža) vrne sličico; brez ključa jo nariše sproti (prehodi in mešani gibi). */
export function createGibalec(slika, { calm = false } = {}) {
  const stanja = new Map();
  const dobi = (id) => { let s = stanja.get(id); if (!s) stanja.set(id, s = { h: 0, n: 0, T: null, udar: -1e9, L: 0 }); return s; };
  return {
    /** Udarec v simulaciji: T je prikazani čas (v korakih), ob katerem se je zgodil. */
    udarec(id, T) { dobi(id).udar = T; },
    /** Čas napada v ms (0 = udarec) ali null; cez = korakov do udarca od prikazanega trenutka. */
    casNapada(id, u, T, cez) { const a = NAPAD[u], od = (T - dobi(id).udar) * MS; return od >= 0 && od < a.do ? od : -cez * MS >= a.od ? -cez * MS : null; },
    /** x = prehojena pot v enotah lika, v = polna hitrost (enot/s), tau = čas napada ali null, now = ura za dihanje. */
    lik(id, u, side, { T, x, v, tau, hodi, zalet = false, now, faza = 0 }) {
      const s = dobi(id), o = LIKI[u].okostje, dt = s.T === null ? 1e9 : Math.max(0, T - s.T) * MS; s.T = T;
      s.h = proti(s.h, hodi ? 1 : 0, dt / PREHOD); s.n = proti(s.n, tau === null ? 0 : 1, dt / (PREHOD * 0.7)); if (tau !== null) s.tau = tau; if (s.n && tau === null && s.tau !== undefined) s.tau += dt;
      const L = cikel(u, v), p = ((x / L + faza) % 1 + 1) % 1, i = Math.floor(p * FAZ), d = calm ? 0 : Math.floor(((now / UMIR + faza) % 1 + 1) % 1 * DIHA), j = Math.round((s.tau || 0) / KORAK);
      const drzaH = () => hoja(u, o, s.h === 1 && !s.n ? i / FAZ : p, L, zalet), drzaM = () => mirovanje(u, o, d / DIHA), drzaN = () => napad(u, o, s.n === 1 && !s.h ? j * KORAK : s.tau);
      if (!s.n && s.h === 1) return slika(u, side, `${zalet ? 'zalet' : 'hoja'}${Math.round(L)}:${i}`, drzaH);
      if (!s.n && !s.h) return slika(u, side, 'mir:' + d, drzaM);
      if (s.n === 1 && !s.h) return slika(u, side, 'napad:' + j, drzaN);
      return slika(u, side, null, () => {
        const M = s.h < 1 ? drzaM() : null, H = s.h ? drzaH() : null, osnova = !H ? M : !M ? H : zmes(M, H, s.h); if (!s.n) return osnova;
        const N = zmes(osnova, drzaN(), s.n); if (s.h) for (const k of ['ax', 'ay', 'ak', 'bx', 'by', 'bk', 'cx', 'cy', 'ck', 'dx', 'dy', 'dk', 'hy', 'kot', 'jy']) if (k in N) N[k] += ((osnova[k] ?? 0) - N[k]) * s.h;   // med hojo noge hodijo naprej
        return N;
      });
    },
    padec(u, side, t) { const j = Math.floor(Math.min(t, 900) / KORAK); return slika(u, side, 'padec:' + j, () => padec(u, LIKI[u].okostje, j * KORAK)); },
    trajanjePadca: PADEC,
    /** Seznam opravil, ki vnaprej pripravijo sličice hoje, mirovanja in napada (igra jih opravi po nekaj na okvir). */
    ogrej(u, side, v) {
      const o = LIKI[u].okostje, L = cikel(u, v), a = NAPAD[u], n = (k) => Array.from({ length: k }, (_, i) => i);
      return [...n(FAZ).map((i) => () => slika(u, side, `hoja${Math.round(L)}:${i}`, () => hoja(u, o, i / FAZ, L))), ...n(calm ? 1 : DIHA).map((i) => () => slika(u, side, 'mir:' + i, () => mirovanje(u, o, i / DIHA))),
        ...n(Math.round((a.do - a.od) / KORAK)).map((i) => i + Math.round(a.od / KORAK)).map((j) => () => slika(u, side, 'napad:' + j, () => napad(u, o, j * KORAK)))];
    },
    pocisti(ziv) { for (const id of stanja.keys()) if (!ziv?.has(id)) stanja.delete(id); },
  };
}
