/* ALUMINIJADA — lik.js: sestavi kovinarja iz delov (deli.js) po drži (gib.js) in ga doda v sveženj ploščic. */
import { sklep } from './gib.js';
import { narisi } from './oprema.js';

const mul = (m, a, b, c, d, e, f) => [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]];
const tr = (m, x, y, r = 0) => { const c = Math.cos(r), s = Math.sin(r); return mul(m, c, s, -s, c, x, y); };
const tocka = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

/**
 * @param {import('./serija.js').Serija} S sveženj
 * @param {{x:number, y:number, dir:number, ekipa:string, zdravje:number, vrv?:[number, number]|null, blisk?:number, a?:number, obraz?:string, kapa?:string|null, cas?:number}} o  zdravje 0–1, vrv = točka, proti kateri drži, kapa = dodatek na čeladi (oprema.js)
 */
export function lik(S, p, o) {
  const k = 1 + (o.blisk || 0) * 2.2, c = [k, k, k, o.a ?? 1];
  let M = [o.dir * p.sx, 0, 0, p.sy, o.x + p.x, o.y + p.y];
  if (p.rot) { M = tr(M, 0, -11, p.rot * o.dir); M = mul(M, 1, 0, 0, 1, 0, 11); }
  const kos = (ime, m) => S.del(ime, m, c);
  const [bx, by] = p.bok, T = tr(M, bx, by, p.trup), R = (i, x, y) => { // trup in glava v skupnem sistemu
    const s = Math.sin(p.trup), q = Math.cos(p.trup); return [bx + q * x - s * y, by + s * x + q * y]; };
  const ud = (a, b, l1, l2, s, n1, n2) => { const j = sklep(a[0], a[1], b[0], b[1], l1, l2, s), r2 = Math.atan2(b[1] - j[1], b[0] - j[0]); kos(n1, tr(M, a[0], a[1], Math.atan2(j[1] - a[1], j[0] - a[0]))); kos(n2, tr(M, j[0], j[1], r2)); return [j[0] + Math.cos(r2) * l2, j[1] + Math.sin(r2) * l2]; };
  const noga = i => { const [x, y, r] = p.noge[i], e = ud(R(i, i ? 1.5 : -1.5, 0.2), [x, y - 1.5], 3, 2.7, -1, 'stegno', 'golen'); kos('cevelj', tr(M, e[0] - 0.4, e[1] + 0.1, r)); };
  const rama = i => R(i, i ? 2.4 : -2.9, -4.9 + p.dih * 0.5);
  const roka = (i, cilj) => { const e = ud(rama(i), cilj, 3.1, 2.7, 1, 'nadlaket', 'podlaket'); kos('roka', tr(M, e[0], e[1])); return e; };

  let r1 = p.roke[1];
  if (!r1) {                                     // na vrvi: sprednja roka sega proti vrvi
    const q = o.vrv || [o.x, o.y - 40], dx = q[0] - o.x, dy = q[1] - (o.y - 11), L = Math.hypot(dx, dy) || 1, g = Math.sin(-p.rot), h = Math.cos(-p.rot), ux = dx / L * o.dir, uy = dy / L;
    r1 = [2 + (ux * h - uy * g) * 7.5, -11 + (ux * g + uy * h) * 7.5];
  }
  roka(0, p.roke[0]); noga(0); noga(1);
  kos('telo:' + o.ekipa, tr(T, 0, -3.6));
  if (o.zdravje < 0.8) S.del('prah', tr(T, 0, -3.6), [1, 1, 1, Math.min(1, (0.8 - o.zdravje) * 1.7)]);
  const G = tr(T, 0.4, -9.1 + p.dih * 0.4, p.glava);
  kos('obraz_' + p.izraz, G);
  if (o.obraz) kos(o.obraz, G);
  if (o.zdravje < 0.65) S.del('prah', mul(G, 0.85, 0, 0, 0.85, 0.4, 0.6), [1, 1, 1, Math.min(1, (0.7 - o.zdravje) * 2)]);
  if (o.zdravje < 0.55) kos('obliz', mul(G, 0.62, 0, 0, 0.62, -1.4, 2.1));
  if (o.zdravje < 0.3) kos('povoj', mul(G, 0.98, 0, 0, 0.9, 0, -1.5));
  const C = tr(G, -0.1, -1.7, -0.05); kos('celada:' + o.ekipa, C); if (o.kapa) narisi(S, 'kapa', o.kapa, C, c, o.cas);
  let ustje = null;
  if (p.orozje) {
    const w = p.orozje, W = tr(M, w.x, w.y, w.rot);
    if (!w.skrij) kos('o_' + w.id, W);
    ustje = tocka(W, 14, 0);
  }
  const e = roka(1, r1);
  if (p.sendvic) kos('sendvic', tr(M, e[0] + 1, e[1] - 1.6, -0.15));
  return { ustje, roka: tocka(M, e[0], e[1]), glava: tocka(G, 0, -9) };
}
