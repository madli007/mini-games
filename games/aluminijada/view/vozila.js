/* ALUMINIJADA — vozila.js: prikaz orožij faze 10 — viličar in dron med vožnjo, virus, posodobitev, omara, pas izbrisa ter znaki okužbe, posodobitve in kopije na kovinarjih.
   Funkcije dobijo prikaz (View) kot v; stanje samo berejo. */
import { OBRAT } from '../data/obrati.js';
import { WEAPON } from '../data/weapons.js';
import { poza, spomin } from './gib.js';
import { lik } from './lik.js';

const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);

/** Vozilo na karti: viličar s kolesi in utripalko ali dron s propelerji; obroč nad njim je vidna ura vožnje. */
export function vozilo(v, s, x, y, dt, luci) {
  const S = v.S, q = s.dej.v, w = WEAPON[s.dej.k], barva = hex(OBRAT[s.teams[s.units[s.active].team].obrat].barva), t = v.t, malo = s.dej.t < 120, utrip = Math.sin(t * (malo ? 22 : 9)) > 0;
  if (w.voz.leti) {
    const nagib = (q.vx || 0) * 0.0022; S.kos('krogla', x, y + 30, 0, 0.5, 0.12, [0, 0, 0, 0.25]);
    S.kos('vdron', x, y + Math.sin(t * 5) * 0.7, nagib, 1.3, 1.3, undefined, 1); for (const k of [-1, 1]) S.kos('krogla', x + k * 9.9, y - 5.7 + k * nagib * 9, 0, 0.54 + 0.1 * Math.sin(t * 60 + k), 0.09, [1.1, 1.25, 1.4, 0.8]);
    S.kos('krogla', x, y + 2.6, 0, 0.22, 0.22, utrip ? [3, 0.4, 0.3] : [0.4, 0.1, 0.1], 0, 1); luci.push({ x, y, r: 90, k: 0.5, c: [0.8, 1.2, 1.8] });
    if (dt && Math.random() < 0.25) v.fx.dodaj({ k: 'krogla', x, y: y + 4, vy: 30, s0: 0.12, s1: 0.02, c0: [0.5, 1.2, 2.2], add: 1, zivi: 0.35 });
  } else {
    const d = q.dir, o = 1.2; S.del('vvilicar', [d * o, 0, 0, o, x, y + 0.6]); for (const k of [-6.3, 5.3]) S.kos('vkolo', x + k * d, y - 2.6, x / 3.2, 1.2, 1.2, undefined, 1);
    if (utrip) S.kos('krogla', x - d * 2, y - 22, 0, 0.42, 0.42, [3, 1.7, 0.3], 0, 1); luci.push({ x: x + d * 14, y: y - 8, r: 130, k: 0.6, c: [1.8, 1.6, 1.1] });
    if (dt && q.m === 'tla' && Math.abs(q.vx) > 30 && Math.random() < 0.5) v.fx.prah(x - d * 8, y, 1, 18); if (dt && Math.random() < 0.3) v.fx.dim(x - d * 10, y - 9, 5, 1, [0.4, 0.4, 0.44], 0.4);
  }
  const yy = y - (w.voz.leti ? 18 : 32), c = Math.max(0, s.dej.t / (w.voz.t * 60)), sir = 26; v.V.trak('poln', x - sir / 2 - 1, yy, x + sir / 2 + 1, yy, 5, [0.03, 0.05, 0.1, 0.9]); v.V.trak('poln', x - sir / 2, yy, x - sir / 2 + sir * c, yy, 3, malo ? [1.4, 0.35, 0.25, 1] : [barva[0] * 1.2, barva[1] * 1.2, barva[2] * 1.2, 1]);
  if (s.dej.brez) v.V.kos('puscica', x, yy - 8, 0, 0.8, 0.8, [1.5, 0.4, 0.3, utrip ? 1 : 0.4]);
}

/** Izstrelki faze 10; vrne true, če je bil med njimi. */
export function izstrelek(v, q, x, y, vrt, dt, luci) {
  const S = v.S, F = v.fx;
  if (q.w === 'virus') { const p = 1 + 0.12 * Math.sin(v.t * 14); S.kos('krogla', x, y, 0, 0.9 * p, 0.9 * p, [0.5, 2, 0.5, 0.6], 0, 1); S.kos('virus', x, y, vrt, 0.9, 0.9, undefined, 1); if (dt && q.t % 2 === 0) F.dodaj({ k: 'krogla', x, y, s0: 0.24, s1: 0.04, c0: [0.5, 2, 0.6], a: 0.7, add: 1, zivi: 0.5 }); luci.push({ x, y, r: 90, k: 0.5, c: [0.6, 1.9, 0.6] }); return true; }
  if (q.w === 'posodobitev') { S.kos('posodobitev', x, y, Math.sin(q.t * 0.12) * 0.3, 0.95, 0.95, undefined, 1); if (dt) F.dodaj({ k: 'pika', x: x + (Math.random() - 0.5) * 6, y: y + (Math.random() - 0.5) * 6, s0: 0.4, s1: 0.1, c0: [0.4, 0.8, 2], a: 0.7, zivi: 0.5 }); luci.push({ x, y, r: 80, k: 0.45, c: [0.6, 1, 2] }); return true; }
  if (q.w === 'mainframe') { S.kos('omara', x, y - 10, Math.sin(q.t * 0.2) * 0.05, 1.15, 1.15, undefined, 1); if (dt && q.t % 2 === 0) F.dodaj({ k: 'dim1', x, y: y - 26, s0: 0.3, s1: 0.8, c0: [0.8, 0.85, 0.95], a: 0.4, zivi: 0.6, lit: 1 }); luci.push({ x, y, r: 130, k: 0.6, c: [0.7, 1.2, 1.9] }); return true; }
  return q.w === 'droptable';
}
/** Vnaprejšnja oznaka pasu DROP TABLE ali poti omare čez vso karto. */
export function pas(v, s, q, okno) {
  const w = WEAPON[q.w], r = (w.pas || 26) / 2, p = 0.6 + 0.4 * Math.sin(v.t * 16), c = w.pas ? [1.5, 0.35, 0.3] : [0.5, 0.95, 1.8], x = q.x;
  v.V.trak('poln', x, okno.y0, x, Math.min(okno.y1, s.water), r * 2, [...c, 0.16 + 0.12 * p], 0, 0.5); for (const k of [-r, r]) v.V.trak('poln', x + k, okno.y0, x + k, Math.min(okno.y1, s.water), 1.4, [...c, 0.95]);
  const od = Math.floor(okno.y0 / 40) * 40; for (let y = od + (v.t * 60) % 40; y < Math.min(okno.y1, s.water); y += 40) v.V.kos('puscica', x, y, 0, 0.8, 0.8, [...c, 0.9 * p]);
}
/** Črte namerjanja za orožji, ki padeta naravnost dol. */
export function namera(v, s, w, x, okno, c) { const r = (w.pas || 26) / 2; v.V.trak('poln', x, okno.y0, x, s.water, r * 2, [...c, 0.16]); for (const k of [-r, r]) for (let y = Math.floor(okno.y0 / 14) * 14; y < Math.min(okno.y1, s.water); y += 14) v.V.trak('poln', x + k, y, x + k, y + 7, 1.1, [...c, 0.8]); }

/** Znaki na kovinarju: mehurčki virusa, zaklenjena stopala med posodobitvijo. */
export function znaki(v, u, x, y, dt) {
  const S = v.S, t = v.t;
  if (u.vir) { S.kos('obroc', x, y - 11, 0, 0.8 + 0.04 * Math.sin(t * 5 + u.id), 1.02, [0.4, 1.6, 0.4, 0.75]); for (let i = 0; i < 3; i++) { const a = t * 1.8 + i * 2.1 + u.id; S.kos('virus', x + Math.cos(a) * 11, y - 12 + Math.sin(a * 1.3) * 9, a, 0.36, 0.36, [1, 1, 1, 0.95]); } if (dt && Math.random() < dt * 5) v.fx.dodaj({ k: 'krogla', x: x + (Math.random() - 0.5) * 12, y: y - 6, vy: -22, s0: 0.13, s1: 0.03, c0: [0.5, 1.9, 0.5], add: 1, zivi: 0.9 }); }
  if (u.pos) { const p = (t * 0.6 + u.id * 0.3) % 1; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, k = ((i / 8 - p) % 1 + 1) % 1; S.kos('pika', x + Math.cos(a) * 9, y + 0.5 + Math.sin(a) * 3, 0, 0.75, 0.75, [0.5, 1, 2.2, 0.35 + 0.65 * (1 - k)]); } if (u.pos === 2) S.kos('obroc', x, y - 1, 0, 0.85, 0.28, [0.6, 1.1, 2.4, 1]); }
}
/** Oznaka shranjenega mesta: obris kovinarja v barvi ekipe in znak diskete. */
export function kopija(v, s, u) {
  const [x, y] = u.kop, ekipa = u.ob || s.teams[u.team].obrat, b = hex(OBRAT[ekipa].barva), p = 0.75 + 0.25 * Math.sin(v.t * 2.4 + u.id);
  lik(v.S, poza(spomin({ ...u, m: 'tla' }), { ...u, m: 'tla', vx: 0, vy: 0 }, {}), { x, y, dir: 1, ekipa, zdravje: 1, a: 0.32 });
  v.S.kos('obroc', x, y - 11, 0, 0.74, 0.98, [b[0] * 1.3, b[1] * 1.3, b[2] * 1.3, p]); v.S.kos('kopija', x, y - 31 + Math.sin(v.t * 2 + u.id) * 1.2, 0, 0.72, 0.72, undefined);
}

/** Dogodki faze 10; vrne true, če je dogodek njegov. */
export function dogodek(v, s, e, nap, tresi) {
  const f = v.fx, val = (x, y, r, r1, c, zivi) => f.crte.push({ v: 'val', x, y, r, r1, c, t: 0, zivi });
  switch (e.e) {
    case 'okuzba': val(e.x, e.y, 4, e.r * 1.6, [0.5, 2, 0.5], 0.6); for (let i = 0; i < 34; i++) { const a = i * 2.4, q = 30 + Math.random() * 90; f.dodaj({ k: i % 3 ? 'dim1' : 'krogla', x: e.x, y: e.y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 10, u: 2.6, s0: 0.25, s1: i % 3 ? 1 : 0.05, c0: [0.45, 1.3, 0.4], a: 0.65, add: i % 3 ? 0 : 1, zivi: 0.8 + Math.random() * 0.8, rot: i }); } f.luc(e.x, e.y, 150, [0.6, 2.2, 0.6], 0.5);
      for (const id of e.kdo) { const u = s.units[id]; nap(u.x, u.y - 44, 'Okužen: −8 na krog', 'is-virus', 2.4); } if (!e.kdo.length) nap(e.x, e.y - 24, 'Brez okužbe', '', 1.2); return true;
    case 'izbris': for (let y = Math.max(0, e.y); y < s.water; y += 9) for (const k of [-1, 1]) if (Math.random() < 0.8) f.dodaj({ k: Math.random() < 0.5 ? 'poln' : 'drobec', x: e.x + k * Math.random() * e.l / 2, y, vx: k * (30 + Math.random() * 90), vy: -20 - Math.random() * 70, g: 260, s0: 1.6, s1: 0.4, c0: [1.5, 0.4, 0.34], add: 0.4, zivi: 0.6 + Math.random() * 0.7, rot: y, vr: 8 }); f.crte.push({ v: 'zarek', x: e.x, y: 0, x1: e.x, y1: s.water, t: 0, zivi: 0.3 }); f.luc(e.x, e.y + 40, 260, [2.4, 0.6, 0.5], 0.5); nap(e.x, e.y - 26, 'Tabela izbrisana', 'is-warm', 1.9); tresi(9); return true;
    case 'obnovljen': v.seen.delete(e.u); val(e.x, e.y - 11, 40, 8, [0.5, 1.4, 2.4], 0.7); for (let i = 0; i < 26; i++) f.dodaj({ k: 'krogla', x: e.x + (Math.random() - 0.5) * 18, y: e.y - Math.random() * 24, vy: -30 - Math.random() * 60, s0: 0.15, s1: 0.03, c0: [0.5, 1.4, 2.6], add: 1, zivi: 0.6 + Math.random() * 0.6 }); f.luc(e.x, e.y - 10, 150, [0.7, 1.5, 2.5], 0.6); nap(e.x, e.y - 46, 'Obnovljen iz kopije', 'is-cool', 2.4); return true;
    case 'propadla': nap(e.x, Math.min(e.y, s.water) - 30, 'Kopija ni uspela', 'is-dmg', 2.2); f.voda(e.x, s.water, 0.3); return true;
    case 'vozskok': f.prah(e.x, e.y, 5, 36); return true;
    default: return false;
  }
}
/** Uporaba orožij faze 10; vrne true, če je bila njihova. */
export function uporaba(v, s, e, nap) {
  const f = v.fx, u = s.units[e.u], val = (r, r1, c) => f.crte.push({ v: 'val', x: e.x, y: e.y - 11, r, r1, c, t: 0, zivi: 0.5 });
  if (e.w === 'kopija') { val(9, 34, [0.5, 1.4, 2.4]); nap(e.x, e.y - 46, 'Kopija shranjena', 'is-cool', 1.8); }
  else if (e.w === 'kava') { f.dim(e.x, e.y - 24, 7, 6, [0.95, 0.92, 0.88], 0.6); nap(e.x, e.y - 46, 'Dva strela po 60 %', 'is-warm', 1.8); }
  else if (e.w === 'droptable' || e.w === 'mainframe') nap(u.x, u.y - 46, e.w === 'droptable' ? 'DROP TABLE tla;' : 'Mainframe prihaja', 'is-warm', 1.6);
  else if (e.w === 'vilicar' || e.w === 'dron') { f.prah(e.x, e.y, 6, 40); nap(e.x, e.y - 34, e.w === 'dron' ? 'Vzlet' : 'Motor teče', 'is-warm', 1.2); }
  else return false;
  return true;
}
