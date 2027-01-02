/* =====================================================================
   SMUČARSKI SKOKI — render/rampa.js: zaletna rampa v slogu TV prenosa (theme.slog = 'tv', po zgledu DSJ 4).
   Betonsko korito s poševnima stenama, hodnika s stopnicami in mrežasto ograjo, jeklen paličen nosilec,
   stolpi s križnimi vezmi, startna hala s stekleno fasado in jaškom ter stranica odskočne mize.
   ===================================================================== */
import * as THREE from 'three';
import { part, join } from '../../../shared/gfx/oblike.js';
import { hash } from './tex.js';
import { ograja, vejice, plosce, stiri, platno, gladko, lin } from './tv-slog.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), GOR = V(0, 1, 0);
const TEMNO = '#16324a', MODRO = '#1f4d73';
/** Hodnika ob koritu: bližnji je nižji, da kamera od strani vidi skakalca in smučke. */
const BLIZU = { z0: 2.0, z1: 3.1, y: -0.62 }, DALEC = { z0: -2.15, z1: -3.3, y: 0.42 };

/** Palice [[a, b, debelina], …] kot en InstancedMesh. */
function palice(d, mat) {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, Math.max(1, d.length)), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V(0, 0, 0);
  d.forEach(([a, b, t], i) => { s.subVectors(b, a); const l = s.length(); q.setFromUnitVectors(GOR, s.normalize()); im.setMatrixAt(i, m.compose(a.clone().add(b).multiplyScalar(0.5), q, V(t, l, t))); });
  im.count = d.length; im.castShadow = true; im.receiveShadow = true;
  return im;
}

let betonT = null;
/** Beton: stiki plošč na 4 m, luknjice opaža in rahle lise. u = vzdolž rampe (1 = 4 m). */
const beton = () => betonT ||= (() => { const t = platno(256, 256, (g, w, h) => {
  g.fillStyle = '#f2f3f4'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${hash(i, 1, 4) < 0.5 ? '90,100,112' : '255,255,255'},${0.03 + hash(i, 2, 4) * 0.05})`; g.beginPath(); g.ellipse(hash(i, 3, 4) * w, hash(i, 4, 4) * h, 6 + hash(i, 5, 4) * 30, 3 + hash(i, 6, 4) * 12, 0, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(52,62,74,.75)'; g.fillRect(0, 0, 3, h); g.fillStyle = 'rgba(52,62,74,.3)'; g.fillRect(w / 2, 0, 2, h);
  g.fillStyle = 'rgba(60,70,82,.5)'; for (const x of [22, 106, 150, 234]) for (const y of [64, 192]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();

/** Korito, hodnika in zaobljen spodnji del: prerez [z, y, ton] vzdolž zaleta. */
function korito(P, luc) {
  const pr = [[BLIZU.z1, -1.15, 0.55], [BLIZU.z1, BLIZU.y, 0.95], [BLIZU.z0, BLIZU.y, 0.7], [BLIZU.z0, 0.14, 1], [1.72, 0.14, 0.9], [1.12, 0, 1], [-1.12, 0, 0.86], [-1.78, DALEC.y + 0.16, 1], [DALEC.z0, DALEC.y + 0.16, 0.7], [DALEC.z0, DALEC.y, 0.72], [DALEC.z1, DALEC.y, 0.8], [DALEC.z1, -1.15, 0.5], [-2.1, -1.62, 0.36], [2.1, -1.62, 0.5], [BLIZU.z1, -1.15, 1]];
  const p = [], c = [], uv = [], n = P.length; let s = 0;
  const dol = [0]; for (let i = 1; i < pr.length; i++) dol.push(dol[i - 1] + Math.hypot(pr[i][0] - pr[i - 1][0], pr[i][1] - pr[i - 1][1]));
  for (let i = 1; i < n; i++) {
    const a = P[i], b = P[i - 1], e = s + Math.hypot(a.x - b.x, a.y - b.y);
    for (let k = 0; k < pr.length - 1; k++) {
      const [z0, y0, t] = pr[k], [z1, y1] = pr[k + 1], A = lin('#eceef0', t * luc(i)), B = lin('#eceef0', t * luc(i - 1));
      stiri(p, [a.x, a.y + y0, z0], [b.x, b.y + y0, z0], [a.x, a.y + y1, z1], [b.x, b.y + y1, z1]);
      c.push(...A, ...B, ...A, ...B, ...B, ...A);
      stiri(uv, [e / 4, dol[k] / 2], [s / 4, dol[k] / 2], [e / 4, dol[k + 1] / 2], [s / 4, dol[k + 1] / 2]);
    }
    s = e;
  }
  const m = new THREE.Mesh(plosce(p, { c, uv }), new THREE.MeshStandardMaterial({ map: beton(), vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }));
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** Stopnice na obeh hodnikih; ob zaletnih mestih modro-bele (kot sedeži čakajočih), drugje sive. */
function stopnice(P, hill, luc) {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.75 }), P.length * 2), m = new THREE.Matrix4(), c = new THREE.Color(), q = new THREE.Quaternion();
  const od = hill.gateD(1) - 3, sneg = new THREE.Color('#dfe6ee'), modra = new THREE.Color('#2f7fb4'), siva = new THREE.Color('#aab4bf'); let k = 0;
  P.forEach((a, i) => {
    if (i < 14 || a.th < 0.2) return;
    const start = a.s >= od, v = 0.5 * Math.sin(a.th) + 0.07;
    for (const [h, z] of [[DALEC, -2.72], [BLIZU, 2.52]]) {
      im.setMatrixAt(k, m.compose(V(a.x, a.y + h.y + v / 2 - 0.03, z), q, V(0.46, v, 1.0)));
      im.setColorAt(k++, c.copy(start ? (Math.floor(i / 2) % 2 ? modra : sneg) : siva).multiplyScalar(Math.max(0.45, luc(i))));
    }
  });
  im.count = k; im.castShadow = im.receiveShadow = true;
  return im;
}

/** Paličen nosilec pod koritom in stolpi s križnimi vezmi; nizko nad tlemi stojijo polni stebri. */
function konstrukcija(P, teren, q) {
  const jeklo = [], tanko = [], steb = [], n = P.length, KOR = 6, VIS = 2.9;
  const vrh = i => P[i].y - 1.62, dno = (x, z) => teren(x, z), gl = i => Math.min(VIS, Math.max(0, vrh(i) - dno(P[i].x, 0) - 1.6));
  for (let i = 24; i < n; i += KOR) {
    const j = Math.min(n - 1, i + KOR), a = P[i], b = P[j], ga = gl(i), gb = gl(j);
    if (ga < 1.2 || gb < 1.2) continue;
    for (const z of [-2.1, 2.1]) {
      jeklo.push([V(a.x, vrh(i) - ga, z), V(b.x, vrh(j) - gb, z), 0.24], [V(a.x, vrh(i) + 0.1, z), V(a.x, vrh(i) - ga, z), 0.17]);
      tanko.push((i / KOR) % 2 ? [V(a.x, vrh(i), z), V(b.x, vrh(j) - gb, z), 0.13] : [V(a.x, vrh(i) - ga, z), V(b.x, vrh(j), z), 0.13]);
    }
    tanko.push([V(a.x, vrh(i) - ga, -2.1), V(a.x, vrh(i) - ga, 2.1), 0.12]);
    if (q.detail) tanko.push([V(a.x, vrh(i) - ga, -2.1), V(b.x, vrh(j) - gb, 2.1), 0.08]);
  }
  for (let i = 20; i < n - 8; i += 24) {
    const a = P[i], t = vrh(i) - gl(i), h = t - Math.min(dno(a.x, -2), dno(a.x, 2));
    if (vrh(i) - dno(a.x, 0) < 0.6) continue;
    if (gl(i) < 1.2 || h < 5) { for (const z of [-1.9, 1.9]) steb.push([V(a.x, dno(a.x, z) - 1, z), V(a.x, vrh(i) + 0.15, z), 0.95]); continue; }
    // stolp: štiri noge, ki se navzdol razširijo, križi na vseh štirih stranicah
    const nog = (sx, sz, y) => { const u = Math.min(1, (t - y) / 45); return V(a.x + sx * (1.3 + u * 1.6), y, sz * (2.1 + u * 2.4)); }, kor = [[-1, -1], [1, -1], [1, 1], [-1, 1]], tla = Math.min(...kor.map(([x, z]) => dno(a.x + x * 2, z * 3))) - 1;
    for (const [x, z] of kor) { jeklo.push([nog(x, z, tla), nog(x, z, t), 0.34]); const d = nog(x, z, dno(a.x + x * 2, z * 3)); steb.push([V(d.x, d.y - 1.5, d.z), V(d.x, d.y + 0.5, d.z), 1.3]); }
    const et = Math.max(1, Math.round(h / 6));
    for (let e = 0; e < et; e++) {
      const y0 = t - h * e / et, y1 = t - h * (e + 1) / et;
      kor.forEach(([x, z], k) => { const [x2, z2] = kor[(k + 1) % 4]; tanko.push([nog(x, z, y0), nog(x2, z2, y1), 0.13], [nog(x2, z2, y0), nog(x, z, y1), 0.13], [nog(x, z, y0), nog(x2, z2, y0), 0.16]); });
    }
  }
  const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.3 });
  return [palice(jeklo, mat(MODRO)), palice(tanko, mat(TEMNO)), palice(steb, new THREE.MeshStandardMaterial({ color: '#2a5f8a', roughness: 0.8 }))];
}

/** Startna hala na vrhu: modra pločevina, osvetljena steklena fasada, previsna streha z lučmi in jašek dvigala do tal. */
function hala(top, teren) {
  const g = new THREE.Group(), d = [], k = (w, h, l, b, x, y, z = 0) => d.push(part(new THREE.BoxGeometry(w, h, l), b, x, y, z));
  const tla = Math.min(teren(top.x - 6, -4), teren(top.x - 6, 4)) - 2 - top.y;
  // ohišje (x = 0 je čelna stena za zaletom), temeljna plošča in streha
  k(8, 7.4, 0.3, '#235a86', -4.4, 3.1, -5.2); k(8, 7.4, 0.3, '#235a86', -4.4, 3.1, 5.2); k(0.3, 7.4, 10.6, '#1b4668', -8.3, 3.1);
  k(9, 0.7, 11.2, '#b9c3cd', -4.2, -0.95); k(13.5, 0.55, 12.4, '#183c5a', -2.2, 7.05); k(13.1, 0.12, 12, '#dfe8f2', -2.2, 7.4);
  for (let i = 0; i <= 8; i++) for (const z of [-5.38, 5.38]) k(0.1, 7.3, 0.1, '#15364f', -8.2 + i, 3.1, z);   // rebra pločevine
  for (const z of [-5.4, 5.4]) k(0.35, 7.8, 0.35, '#12304a', 3.9, 3, z > 0 ? 5.9 : -5.9);   // stebra previsa
  // čelna stena: okvirji stekla in vrata
  for (let i = 0; i <= 6; i++) k(0.16, 5.6, 0.14, '#12304a', -0.35, 3.8, -5.1 + i * 1.7);
  for (const y of [1.05, 3.6, 6.5]) k(0.16, 0.16, 10.4, '#12304a', -0.35, y);
  // jašek dvigala s poudarjenimi vogali
  k(5.4, -tla, 6.4, '#8f9cab', -5.2, tla / 2 - 1.2); for (const x of [-7.95, -2.45]) for (const z of [-3.25, 3.25]) k(0.35, -tla, 0.35, '#1f4d73', x, tla / 2 - 1.2, z);
  const m = new THREE.Mesh(join(d), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.1 })); m.castShadow = m.receiveShadow = true; g.add(m);
  const plosca = (w, h, x, y, z, ry, mat) => { const e = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); e.position.set(x, y, z); e.rotation.y = ry; g.add(e); return e; };
  const steklo = new THREE.MeshStandardMaterial({ color: '#16324a', emissive: '#4f9bd0', emissiveIntensity: 0.55, roughness: 0.15, metalness: 0.4, side: THREE.DoubleSide }), topla = new THREE.MeshStandardMaterial({ color: '#332a1c', emissive: '#ffd9a0', emissiveIntensity: 0.9, side: THREE.DoubleSide });
  plosca(10.3, 5.5, -0.42, 3.8, 0, Math.PI / 2, steklo); plosca(2.2, 2.3, -0.3, 1.0, 0, Math.PI / 2, topla);
  for (const z of [-3.24, 3.24]) plosca(0.9, Math.max(1, -tla - 5), -5.2, tla / 2 - 0.5, z * 1.002, z > 0 ? 0 : Math.PI, steklo);   // stekleni pas jaška
  const napis = platno(1024, 192, (x, w, h) => { x.fillStyle = '#235a86'; x.fillRect(0, 0, w, h); x.fillStyle = '#f2f6fb'; x.font = '900 120px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('MINI GAMES', w / 2, h / 2 + 6, w * 0.9); });
  plosca(7, 1.3, -4.4, 5.2, 5.4, 0, new THREE.MeshStandardMaterial({ map: napis, emissiveMap: napis, emissive: '#ffffff', emissiveIntensity: 0.35, roughness: 0.6 }));
  // reflektorji pod streho
  const luc = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.1, 0.9), new THREE.MeshBasicMaterial({ color: new THREE.Color('#eaf4ff').multiplyScalar(1.7) }), 8), mm = new THREE.Matrix4();
  for (let i = 0; i < 8; i++) luc.setMatrixAt(i, mm.makeTranslation(i % 2 ? 1 : 3.6, 6.72, -4.2 + (i >> 1) * 2.8)); g.add(luc);
  g.position.set(top.x - 0.6, top.y, 0);
  return g;
}

/** Stranica odskočne mize z napisom, čelo in konzola pod njo. */
function miza(hill) {
  const g = new THREE.Group(), L = 9, W = BLIZU.z1 + 0.04, zad = hill.inrunAt(L), y0 = -hill.height - 0.6;
  const napis = platno(1024, 256, (x, w, h) => { const b = x.createLinearGradient(0, 0, 0, h); b.addColorStop(0, '#b9c8d8'); b.addColorStop(1, '#8fa2b6'); x.fillStyle = b; x.fillRect(0, 0, w, h); x.fillStyle = '#0c2382'; x.font = '900 150px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('MINI GAMES', w / 2, h / 2 + 8, w * 0.92); x.strokeStyle = '#1f4d73'; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10); });
  const p = [], u = [];
  for (const z of [W, -W]) { stiri(p, [zad.x, zad.y + y0, z], [0.02, y0, z], [zad.x, zad.y + 0.1, z], [0.02, 0.1, z]); stiri(u, ...(z > 0 ? [[0, 0], [1, 0], [0, 1], [1, 1]] : [[1, 0], [0, 0], [1, 1], [0, 1]])); }
  g.add(new THREE.Mesh(plosce(p, { uv: u }), new THREE.MeshStandardMaterial({ map: napis, side: THREE.DoubleSide, roughness: 0.8 })));
  const c = []; stiri(c, [0.03, y0, W], [0.03, y0, -W], [0.03, 0, W], [0.03, 0, -W]); stiri(c, [zad.x, zad.y + y0, W], [zad.x, zad.y + y0, -W], [zad.x, zad.y + 0.1, W], [zad.x, zad.y + 0.1, -W]);
  // pokrov med stranico in koritom (bližnji hodnik je nižji od mize)
  for (const [a, b] of [[1.7, W], [-W, -1.7]]) stiri(c, [zad.x, zad.y + 0.1, a], [0.02, 0.1, a], [zad.x, zad.y + 0.1, b], [0.02, 0.1, b]);
  g.add(new THREE.Mesh(plosce(c), new THREE.MeshStandardMaterial({ color: '#93a4b6', emissive: '#4d5f73', emissiveIntensity: 0.45, side: THREE.DoubleSide, roughness: 0.9 })));
  return g;
}

/** Celotna rampa. inPts: [{x, y, s, th}] od mize navzgor (korak 0,5 m). */
export function buildRampa(hill, inPts, teren, q) {
  const g = new THREE.Group(), n = inPts.length, luc = i => 0.5 + 0.5 * (1 - gladko(0.15, 0.8, i / n));
  const red = inPts.filter((_, i) => i % 4 === 0), rocaj = { rocaj: '#9fdcff' };
  g.add(korito(inPts, luc), stopnice(inPts, hill, luc), ...konstrukcija(inPts, teren, q), hala(hill.top, teren), miza(hill));
  g.add(ograja(red.slice(5).map(a => ({ x: a.x, y: a.y + BLIZU.y, z: BLIZU.z1 - 0.06 })), 0.85, rocaj), ograja(red.map(a => ({ x: a.x, y: a.y + DALEC.y, z: DALEC.z1 + 0.06 })), 1.15, rocaj));
  // vejice ob smučini (občutek hitrosti)
  const t = []; inPts.forEach((a, i) => { if (i % 3 === 0) for (const z of [-0.78, 0.78]) t.push([a.x, a.y + 0.02, z, 0.34]); });
  g.add(vejice(t));
  return g;
}

/** Štartne deske po slikah pravih skakalnic: rjav les (Willingen), svetel les (Titisee-Neustadt), siv kovinski profil. */
const DESKE = { les: ['#a8682f', 0.26, 0.06, 0.7, 0], svetla: ['#d9b98a', 0.24, 0.07, 0.65, 0], siva: ['#aeb6c0', 0.2, 0.09, 0.4, 0.5] };
const DESKA = { willingen: 'les', 'titisee-neustadt': 'svetla', reflektor: 'les' };

/** Štartna deska: en sam kos čez celo širino zaleta, vpet ob straneh. Izhodišče je pri bokih sedečega skakalca; tv = široko betonsko korito. */
export function klopca(id, tv) {
  let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [barva, sir, deb, hrap, kov] = DESKE[DESKA[id] || Object.keys(DESKE)[h % 3]], z0 = tv ? -1.5 : -1.27, z1 = tv ? 1.93 : 1.27;
  const g = new THREE.Group(), y = -0.15 - deb / 2, c = (z0 + z1) / 2;
  const kos = (w, v, l, mat, px, py, pz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, v, l), mat); m.position.set(px, py, pz); m.castShadow = m.receiveShadow = true; g.add(m); };
  kos(sir, deb, z1 - z0, new THREE.MeshStandardMaterial({ color: barva, roughness: hrap, metalness: kov }), 0, y, c);
  // objemki: na betonskem robu stoji nosilec, drugje deska visi na ograji
  const jeklo = new THREE.MeshStandardMaterial({ color: '#4a5464', roughness: 0.45, metalness: 0.6 });
  for (const z of tv ? [1.84] : [-1.15, 1.15]) { kos(sir + 0.05, deb + 0.04, 0.08, jeklo, 0, y, z); kos(0.07, 0.24, 0.07, jeklo, 0, y + (tv ? -0.15 : 0.1), z); }
  g.position.set(0.08, 0.5, 0);
  return g;
}

/** Rdeča tabla za zaletnim mestom (del skupine štartne deske). */
export function tablaMesta() {
  const g = new THREE.Group(), t = platno(256, 256, (x, w, h) => { x.fillStyle = '#c01f2b'; x.fillRect(0, 0, w, h); x.fillStyle = '#eef3f8'; x.fillRect(34, 92, w - 68, 84); x.fillStyle = '#0c2382'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 44px system-ui, sans-serif'; x.fillText('MINI', w / 2, 118); x.fillText('GAMES', w / 2, 154, 170); x.fillStyle = '#fff'; x.font = 'bold 30px system-ui, sans-serif'; x.fillText('miniigre.si', w / 2, 46, 200); });
  const m = new THREE.MeshStandardMaterial({ color: '#8d1620', roughness: 0.6 }), f = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.22, roughness: 0.6 });
  for (const z of [-1.1, 1.1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.35, 1.25), [f, f, m, m, m, m]); b.position.set(-0.9, 0.85, z); b.castShadow = true; g.add(b); }
  return g;
}
