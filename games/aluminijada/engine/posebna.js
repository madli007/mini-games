/* ALUMINIJADA — posebna.js: izvedba orožij, ki niso navaden pok: Termit (rov navzdol), pošiljke z neba, Stiskalnica (profil), Gasilnik (oblak), stanja kovinarja (Folija, Kava, Varnostna kopija) in Padalo. */
import { cos, sin } from './trig.js';
import { at, ray, JEKLO } from './terrain.js';
import { bodyDist, dig, push, spawn } from './shots.js';
import { hitItem, itemDist } from './items.js';
import { MID, nedotakljiv } from './unit.js';

/* ---------- Termit ---------- */
/** Izstrelek se je dotaknil: vname se in gori navzdol do globine, jekla ali vode. */
export function vname(s, r, q, w, ev) {
  const { r: R, g } = w.vrta, x = Math.round(r.x), y = Math.round(r.y); let dno = Math.min(s.water, y + g - R);
  for (const i of [-8, 0, 8]) for (let j = y; j < dno + R; j++) if (at(s.T, x + i, j) === JEKLO) { dno = Math.min(dno, j - R); break; }
  s.shots.push({ ...q, x, y, vx: 0, vy: 0, t: 0, gori: 1, do: Math.max(y, dno), kop: y, z: [] });
  ev.push({ e: 'vname', w: w.id, x, y });
}
/** Med gorenjem: rov po kosih in škoda vsakemu ob njem, enkrat. */
export function zge(s, q, w, ev) {
  const R = w.vrta.r, kos = Math.ceil((w.vrta.g - R) / 9);
  if (q.kop <= q.y && (q.kop < q.do || !q.kopal)) { const y2 = Math.min(q.kop + kos, q.do); dig(s, { k: 'rov', x: q.x, y: q.kop, x2: q.x, y2, r: R, p: 1 }); q.kop = y2 + (y2 === q.do ? 1 : 0); q.kopal = 1; }
  const hits = [];
  for (const u of s.units) {
    if (u.m === 'ven' || nedotakljiv(s, u) || q.z.includes(u.id) || bodyDist(u, q.x, q.y) > w.reach) continue;
    q.z.push(u.id); u.dmg += w.dmg; hits.push([u.id, w.dmg]); push(s, u, u.x >= q.x ? w.odriv : -w.odriv, -w.odriv);
  }
  for (const i of s.items) if (itemDist(i, q.x, q.y) <= R) hitItem(s, i, ev);
  if (hits.length) ev.push({ e: 'zadetek', w: w.id, x: q.x, y: q.y, hits });
}

/* ---------- z neba ---------- */
export function zNeba(s, u, w, x, ev) {
  const d = w.nebo, y = -20;
  for (let i = 0; i < d.n; i++) { const k = u.dir > 0 ? i : d.n - 1 - i; spawn(s, { w: d.w, x: x + (k - (d.n - 1) / 2) * d.raz, y, vx: 0, vy: d.v, t: 0, fuse: -1, own: u.id, out: 1, mir: 0, hop: 0, cak: d.prej + i * d.cak, ...(s.kava ? { sib: 1 } : {}) }); }
  ev.push({ e: 'uporaba', u: u.id, w: w.id, x, y, l: d.n * d.raz });
}

/** DROP TABLE in Mainframe: ena pošiljka naravnost nad x; med čakanjem jo prikaz vnaprej označi. */
export function odZgoraj(s, u, w, x, ev) {
  spawn(s, { w: w.id, x, y: -20, vx: 0, vy: 240, t: 0, fuse: -1, own: u.id, out: 1, mir: 0, hop: 0, cak: 54, ...(w.prebija ? { n: w.prebija, z: {} } : {}), ...(s.kava ? { sib: 1 } : {}) });
  ev.push({ e: 'uporaba', u: u.id, w: w.id, x, y: -20, l: w.pas || 24 });
}

/* ---------- odrivi od blizu ---------- */
const odrini = (i, vx, vy) => { i.vx = vx; i.vy = vy; i.mir = 0; };
/** Kako daleč seže profil v smeri a. */
export const dolzinaProfila = (T, u, w, a) => { const x = u.x, y = u.y - MID, h = ray(T, x, y, x + cos(a) * w.profil.l, y - sin(a) * w.profil.l); return h ? h.d : w.profil.l; };
/** Ali profil dolžine L zadene kovinarja t? */
export function naProfilu(u, t, w, a, L) { const c = cos(a), q = sin(a); for (let i = 0; i <= L; i += 3) if (bodyDist(t, u.x + c * i, u.y - MID - q * i) <= w.profil.w / 2) return true; return false; }
/** Stiskalnica: profil odrine vse do prve trdne snovi. */
export function iztisni(s, u, w, a, ev) {
  const c = cos(a), q = sin(a), L = dolzinaProfila(s.T, u, w, a), hits = [], vy = Math.min(-q * w.odriv, -w.odriv * 0.3);
  for (const t of s.units) { if (t.id === u.id || t.m === 'ven' || !naProfilu(u, t, w, a, L)) continue; t.dmg += w.dmg; hits.push([t.id, w.dmg]); push(s, t, c * w.odriv, vy); }
  for (const i of s.items) for (let k = 0; k <= L; k += 4) if (itemDist(i, u.x + c * k, u.y - MID - q * k) <= w.profil.w / 2) { odrini(i, c * w.odriv, vy); break; }
  ev.push({ e: 'zamah', u: u.id, w: w.id, x: u.x + c * L, y: u.y - MID - q * L, a, l: L, hits });
}
/** Ali oblak iz kovinarja u v smeri a doseže točko? Zid iz tal ga ustavi. */
export function vOblaku(T, u, w, a, x, y) {
  const ux = u.x, uy = u.y - MID, dx = x - ux, dy = y - uy, d = Math.sqrt(dx * dx + dy * dy);
  return d <= w.oblak.l && (d < 14 || (dx * cos(a) - dy * sin(a)) / d > 0.72) && !ray(T, ux, uy, x, y, 0);
}
/** Gasilnik: odrine kovinarje, mine in zaboje ter pogasi žar (tudi pod nogami) in prižgan sod. */
export function pogasi(s, u, w, a, ev) {
  const c = cos(a), q = sin(a), hits = [], v = d => w.odriv * (1 - 0.35 * d / w.oblak.l);
  for (const t of s.units) {
    if (t.id === u.id || t.m === 'ven' || !vOblaku(s.T, u, w, a, t.x, t.y - MID)) continue;
    const V = v(Math.abs(t.x - u.x)); t.dmg += w.dmg; hits.push([t.id, w.dmg]); push(s, t, c * V, Math.min(-q * V, -V * 0.35));
  }
  for (const i of s.items) if (vOblaku(s.T, u, w, a, i.x, i.y - 6)) { const V = v(Math.abs(i.x - u.x)); odrini(i, c * V, Math.min(-q * V, -V * 0.35)); i.pad = 0; if (i.k === 'sod') i.t = -1; }
  const n = s.zar.length; s.zar = s.zar.filter(z => bodyDist(u, z.x, z.y) > 18 && !vOblaku(s.T, u, w, a, z.x, z.y - 3));
  ev.push({ e: 'zamah', u: u.id, w: w.id, x: u.x + c * 40, y: u.y - MID - q * 40, a, l: w.oblak.l, hits, zar: n - s.zar.length });
}

/* ---------- stanja kovinarja ---------- */
const uporabil = (u, w, ev) => { ev.push({ e: 'uporaba', u: u.id, w: w.id, x: u.x, y: u.y }); return ''; };
/** Orožja vrste stanje; vrnejo razlog zavrnitve ali ''. Kopija velja za zadnje shranjeno mesto. */
export const STANJA = {
  folija: (s, u, w, ev) => { if (u.fol) return 'folijo že imaš'; u.fol = 1; return uporabil(u, w, ev); },
  kava: (s, u, w, ev) => { if (s.kava) return 'kavo si že popil'; s.kava = 2; return uporabil(u, w, ev); },
  kopija: (s, u, w, ev) => { u.kop = [u.x, u.y]; return uporabil(u, w, ev); },
};
export function odpri(s, u, w, ev) { u.m = 'pada'; u.skok = 0; u.j = 0; ev.push({ e: 'uporaba', u: u.id, w: w.id, x: u.x, y: u.y }); }
