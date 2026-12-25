/* ALUMINIJADA — editor/model.js: urejanje zapisa karte — dodaj, premakni, izbriši, zrcali, začetna mesta, iskanje oblike pod kazalcem in zgodovina korakov. Čista logika; zapis se nikoli ne spremeni, vsaka funkcija vrne novega. */
import { izZapisa, MEJE, preveriObliko, PRAZNA, vZapis } from '../engine/lastna.js';
import { B } from '../data/balance.js';
import { build, smooth } from '../engine/terrain.js';
import { free } from '../engine/unit.js';
import { izberiMesta, pregled, VELIKOSTI } from '../engine/ozemlja.js';

const zamenjaj = (l, i, v) => l.map((q, j) => (j === i ? v : q));
const med = (v, a, b) => Math.max(a, Math.min(b, v)), zao = v => Math.round(v) || 0;
export const sirina = q => VELIKOSTI[q.vel].W;

/* ---------- zgodovina ---------- */
/** Razveljavi in uveljavi. Koraki so celi zapisi, ki si nespremenjene oblike delijo. */
export class Zgodovina {
  constructor(q, naj = 100) { this.l = [q]; this.i = 0; this.naj = naj; }
  get zdaj() { return this.l[this.i]; }
  dodaj(q) { if (q === this.zdaj) return q; this.l.length = this.i + 1; this.l.push(q); if (this.l.length > this.naj + 1) this.l.shift(); this.i = this.l.length - 1; return q; }
  get nazaj() { return this.i > 0; } get naprej() { return this.i < this.l.length - 1; }
  razveljavi() { if (this.nazaj) this.i--; return this.zdaj; }
  uveljavi() { if (this.naprej) this.i++; return this.zdaj; }
}

/* ---------- oblike ---------- */
const vX = (q, x) => med(zao(x), -MEJE.rob, sirina(q) + MEJE.rob), vY = y => med(zao(y), MEJE.vrh, MEJE.dno);
/** Obris oblike kot { x0, y0, x1, y1 }. */
export function okvir(o) {
  if (o[0] === 'p') return { x0: o[2], y0: o[3], x1: o[2] + o[4], y1: o[3] + o[5] };
  if (o[0] === 'k') return { x0: o[2] - o[4], y0: o[3] - o[4], x1: o[2] + o[4], y1: o[3] + o[4] };
  const r = o[0] === 'c' ? o[2] : 0, p = tocke(o), x = p.map(t => t[0]), y = p.map(t => t[1]);
  return { x0: Math.min(...x) - r, y0: Math.min(...y) - r, x1: Math.max(...x) + r, y1: Math.max(...y) + r };
}
/** Točke mnogokotnika ali poteze; gladko = tudi vmesne točke krivulje. */
export function tocke(o, gladko = false) { const p = []; for (let i = 3; i < o.length; i += 2) p.push([o[i], o[i + 1]]); return gladko && o[0] === 'm' && o[2] ? smooth(p) : p; }
/** Prerišana poteza: odvečne točke na skoraj ravni črti izgine (Ramer–Douglas–Peucker). */
export function poenostavi(p, e = 1.5) {
  if (p.length < 3) return p;
  const [ax, ay] = p[0], [bx, by] = p.at(-1), dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy); let naj = 0, k = 0;
  for (let i = 1; i < p.length - 1; i++) { const d = L ? Math.abs((p[i][0] - ax) * dy - (p[i][1] - ay) * dx) / L : Math.hypot(p[i][0] - ax, p[i][1] - ay); if (d > naj) { naj = d; k = i; } }
  return naj <= e ? [p[0], p.at(-1)] : [...poenostavi(p.slice(0, k + 1), e).slice(0, -1), ...poenostavi(p.slice(k), e)];
}
export const pravokotnik = (q, m, x0, y0, x1, y1) => { const a = vX(q, Math.min(x0, x1)), b = vX(q, Math.max(x0, x1)), c = vY(Math.min(y0, y1)), d = vY(Math.max(y0, y1)); return b - a < 4 || d - c < 4 ? null : ['p', m, a, c, b - a, d - c]; };
export const krog = (q, m, x, y, r) => (r < MEJE.krog[0] ? null : ['k', m, vX(q, x), vY(y), med(zao(r), ...MEJE.krog)]);
export const mnogokotnik = (q, m, gladko, p) => { const t = p.map(([x, y]) => [vX(q, x), vY(y)]).filter((v, i, l) => !i || v[0] !== l[i - 1][0] || v[1] !== l[i - 1][1]); return t.length < 3 ? null : ['m', m, gladko ? 1 : 0, ...t.flat()]; };
export const copic = (q, m, r, p) => ['c', m, r, ...poenostavi(p.map(([x, y]) => [vX(q, x), vY(y)])).flat()];
export const dodajObliko = (q, o) => (o ? { ...q, map: [...q.map, o] } : q);

const premik = (o, dx, dy) => (o[0] === 'p' || o[0] === 'k' ? [o[0], o[1], o[2] + dx, o[3] + dy, ...o.slice(4)] : [...o.slice(0, 3), ...o.slice(3).map((v, i) => v + (i % 2 ? dy : dx))]);
/** Premik, omejen tako, da oblika ostane v dovoljenem polju; krogi in poteze smejo segati čez rob s polmerom. */
function omejen(q, o, dx, dy) {
  const p = o[0] === 'p' ? [[o[2], o[3]], [o[2] + o[4], o[3] + o[5]]] : o[0] === 'k' ? [[o[2], o[3]]] : tocke(o), x = p.map(t => t[0]), y = p.map(t => t[1]);
  return [med(zao(dx), -MEJE.rob - Math.min(...x), sirina(q) + MEJE.rob - Math.max(...x)), med(zao(dy), MEJE.vrh - Math.min(...y), MEJE.dno - Math.max(...y))];
}
/** Kaj je izbrano: { k: 'oblika' | 'trak' | 'mesto', i }. */
export function premakni(q, s, dx, dy) {
  if (s.k === 'oblika') { const o = q.map[s.i], [a, b] = omejen(q, o, dx, dy); return a || b ? { ...q, map: zamenjaj(q.map, s.i, premik(o, a, b)) } : q; }
  if (s.k === 'trak') { const [x, y, w, v] = q.trakovi[s.i]; return { ...q, trakovi: zamenjaj(q.trakovi, s.i, [med(x + zao(dx), 0, sirina(q) - w), med(y + zao(dy), 40, 700), w, v]) }; }
  const [x, y] = q.mesta[s.i]; return { ...q, mesta: zamenjaj(q.mesta, s.i, [med(x + zao(dx), 0, sirina(q)), med(y + zao(dy), 0, 720)]) };
}
const POLJE = { oblika: 'map', trak: 'trakovi', mesto: 'mesta' };
export const izbrisi = (q, s) => ({ ...q, [POLJE[s.k]]: q[POLJE[s.k]].filter((_, i) => i !== s.i) });
export const obstaja = (q, s) => !!s && s.i < q[POLJE[s.k]].length;
export const prebarvaj = (q, i, m) => ({ ...q, map: zamenjaj(q.map, i, [q.map[i][0], m, ...q.map[i].slice(2)]) });

/* ---------- pod kazalcem ---------- */
const naDaljici = (x, y, a, b, c, d) => { const dx = c - a, dy = d - b, t = med(((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - a - t * dx, y - b - t * dy); };
export function zadane(o, x, y, rob = 0) {
  const v = okvir(o); if (x < v.x0 - rob || x > v.x1 + rob || y < v.y0 - rob || y > v.y1 + rob) return false;
  if (o[0] === 'p') return true;
  if (o[0] === 'k') return Math.hypot(x - o[2], y - o[3]) <= o[4] + rob;
  const p = tocke(o, true);
  if (o[0] === 'c') return p.length < 2 ? Math.hypot(x - p[0][0], y - p[0][1]) <= o[2] + rob : p.some((t, i) => i && naDaljici(x, y, ...p[i - 1], ...t) <= o[2] + rob);
  let not = false; p.forEach(([ax, ay], i) => { const [bx, by] = p[(i + 1) % p.length]; if ((ay <= y) !== (by <= y) && x < ax + (y - ay) * (bx - ax) / (by - ay)) not = !not; if (naDaljici(x, y, ax, ay, bx, by) <= rob) not = true; });
  return not;
}
/** Najvišja stvar pod točko: najprej mesta in trakovi, nato zadnja narisana oblika. rob = dovoljena napaka prsta v enotah. */
export function podTocko(q, x, y, rob = 6) {
  let best = null; q.mesta.forEach(([a, b], i) => { const d = Math.hypot(x - a, y - (b - 11)); if (d <= 14 + rob && (!best || d < best.d)) best = { k: 'mesto', i, d }; }); if (best) return { k: 'mesto', i: best.i };
  for (let i = q.trakovi.length - 1; i >= 0; i--) { const [a, b, w] = q.trakovi[i]; if (x >= a - rob && x <= a + w + rob && y >= b - rob - 6 && y <= b + 12 + rob) return { k: 'trak', i }; }
  for (const r of [0, rob]) for (let i = q.map.length - 1; i >= 0; i--) if (zadane(q.map[i], x, y, r)) return { k: 'oblika', i };
  return null;
}

/* ---------- celotna karta ---------- */
const zrcalna = (o, W) => (o[0] === 'p' ? ['p', o[1], W - o[2] - o[4], ...o.slice(3)] : o[0] === 'k' ? ['k', o[1], W - o[2], ...o.slice(3)] : [...o.slice(0, 3), ...o.slice(3).map((v, i) => (i % 2 ? v : W - v))]);
const isti = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
/** Ali je oblika sama sebi zrcalna slika (pravokotnik ali krog na sredini)? */
const simetricna = (o, W) => isti(o, zrcalna(o, W));
/** Leva polovica karte se prezrcali na desno: oblike, ki so v celoti desno, izginejo; tiste čez sredino ostanejo in dobijo par. Vsaka stoji tik pred svojim parom, zato je tla povsod zrcalna. */
export function zrcali(q) {
  const W = sirina(q), S = W / 2, map = [];
  for (const o of q.map) {
    if (okvir(o).x0 >= S) continue;
    const z = zrcalna(o, W); if (map.length > 1 && isti(map.at(-1), o) && isti(map.at(-2), z)) continue;      // že narejen par (gumb pritisnjen dvakrat)
    map.push(o); if (!simetricna(o, W)) map.push(z);
  }
  const trakovi = [], mesta = [];
  for (const t of q.trakovi) if (t[0] + t[2] <= S) trakovi.push(t, [W - t[0] - t[2], t[1], t[2], -t[3]]);
  for (const [x, y] of q.mesta) if (x <= S - B.apart / 2) mesta.push([x, y], [W - x, y]);
  return { ...q, map, trakovi: trakovi.slice(0, MEJE.trakov), mesta: mesta.sort((a, b) => a[0] - b[0]).slice(0, MEJE.mest[1]) };
}
/** Druga velikost: karta ostane na sredini, kar pade čez rob, se odstrani. */
export function velikost(q, vel) {
  if (vel === q.vel) return q; const W = VELIKOSTI[vel].W, d = (W - sirina(q)) / 2, n = { ...q, vel, size: [W / 20, 36] }, v = o => preveriObliko({ ...n, map: [o], trakovi: [], mesta: [] }).q;
  return { ...n, map: q.map.map(o => premik(o, d, 0)).filter(v), trakovi: q.trakovi.map(([x, ...r]) => [x + d, ...r]).filter(([x, , w]) => x >= 0 && x + w <= W), mesta: q.mesta.map(([x, y]) => [x + d, y]).filter(([x]) => x >= 0 && x <= W) };
}

/* ---------- začetna mesta ---------- */
/** Stopala na najbližja tla: iz zraka pade, iz tal zleze največ 80 enot navzgor. */
export function naTla(T, x, y) {
  x = med(zao(x), 12, T.W - 12); y = med(zao(y), 24, T.H - 1); const y0 = y;
  if (!free(T, x, y)) { while (y > 24 && y0 - y < 80 && !free(T, x, y)) y--; return free(T, x, y) ? [x, y] : [x, y0]; }
  while (y < T.H - 1 && free(T, x, y + 1)) y++; return y >= T.H - 1 ? [x, y0] : [x, y];
}
/** Po spremembi tal mesta spet stojijo; tista, ki nimajo več tal, ostanejo, da jih seznam napak pokaže. */
export function poravnajMesta(q, T = build(izZapisa(q))) { const m = q.mesta.map(([x, y]) => naTla(T, x, y)); return m.some((p, i) => p[0] !== q.mesta[i][0] || p[1] !== q.mesta[i][1]) ? { ...q, mesta: m } : q; }
/** Nov nabor mest po pravilih generatorja; slabo število pove preverjanje. seme spremeni izbor. */
export function predlagajMesta(q, seme = 1) {
  const map = izZapisa({ ...q, mesta: [] }), T = build(map), naj = Math.min(MEJE.mest[1] - 8, VELIKOSTI[q.vel].naj); let l = izberiMesta(map, T, { rng: seme >>> 0 }, naj);
  // v zaprti karti (strop) zrak nima stika z nebom: izhodišče je najširša votlina, zato poskusi od vsakega prostega kota posebej
  if (map.strop && l.length < MEJE.mest[0]) { const po = new Set(); for (let y = 100; y < map.voda - 40 && po.size < 40; y += 40) for (let x = 60; x < T.W - 40; x += 80) { const p = naTla(T, x, y); if (free(T, ...p) && !free(T, p[0], p[1] + 1) && p[1] < map.voda - B.shore) po.add(p.join()); } for (const k of po) { const n = izberiMesta(map, T, { rng: seme >>> 0 }, naj, k.split(',').map(Number)); if (n.length > l.length) l = n; if (l.length >= naj) break; } }
  return { ...q, mesta: l.map(([x, y]) => [zao(x), zao(y)]).sort((a, b) => a[0] - b[0]).slice(0, MEJE.mest[1]) };
}

/* ---------- izhodišča ---------- */
/** Kopija ročne karte ali ozemlja; mesta, ki po pravilih niso dobra, odpadejo (pri premalo se predlagajo nova). */
export function izKarte(m, ime) {
  let q = vZapis(m, ime); const k = izZapisa(q), slaba = new Set(pregled(k, { naj: 0, polno: [0, 1], jeklo: 1 }).filter(e => e.i != null).map(e => e.i));
  if (slaba.size) q = { ...q, mesta: q.mesta.filter((_, i) => !slaba.has(i)) };
  return q.mesta.length < MEJE.mest[0] ? predlagajMesta(q) : q;
}
export { PRAZNA };
