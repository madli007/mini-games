/* =====================================================================
   GNEČA — render/puscava.js: okolica Puščave iz kode. Sipine, mize na
   obzorju, kamnita cesta z robniki, rastje, skale, kosti, porušen zid,
   prah v vetru in kotaleči se grmi. Vse ponovljive stvari so InstancedMesh.
   ===================================================================== */
import * as THREE from 'three';
import { part, join, spremeni } from './oblike.js';

const TAU = Math.PI * 2;
const gladko = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const nakljucje = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

/** Višina sipin: ob stezi ravno, za stolpom in ob straneh vedno višje. */
export function visinaTal(x, z, hw, Ln) {
  const stran = gladko(hw + 2.5, hw + 20, Math.abs(x)), zadaj = gladko(Ln + 5, Ln + 45, -z), m = Math.max(stran, zadaj);
  if (!m) return 0;
  const u = x * 0.05 + Math.sin(z * 0.031) * 1.3 + Math.sin(x * 0.021 + 2) * 0.8, v = z * 0.062 + Math.sin(x * 0.047) * 1.1;
  const greben = 1 - Math.abs(Math.sin(u + v * 0.55)), val = 0.5 + 0.5 * Math.sin(v * 0.8 - u * 0.4 + 1.7);
  const dalec = 1 + gladko(25, 120, Math.abs(x) - hw) * 0.8 - gladko(Ln + 5, Ln + 40, -z) * 0.62;
  return m * dalec * (greben * greben * 2.1 + val * 1.1) - m * 0.4;
}

/* ------------------------------------------------------------ teksture */

function platno(w, h, risi) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; risi(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

/** Valovit pesek, ki se ponavlja brez roba (siva: barva in izbokline). */
const pesek = () => platno(256, 256, (g, w, h) => {
  const im = g.createImageData(w, h), rnd = nakljucje(5);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = x / w * TAU, b = y / h * TAU;
    const s = Math.sin(b * 9 + Math.sin(a) * 1.4 + Math.sin(a * 2 + b) * 0.7), moc = 0.55 + 0.45 * Math.sin(a + Math.cos(b) * 1.5);
    const v = 232 + s * 13 * moc + (rnd() - 0.5) * 16, i = (y * w + x) * 4;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
});

/** Kamnita cesta: nepravilne plošče v pesku. Vrne barvo in izbokline (20 m na ponovitev). */
function cesta(look) {
  const rnd = nakljucje(17), plosce = [];
  for (let r = 0; r < 16; r++) { let x = -rnd() * 60; while (x < 512) { const w = 70 + rnd() * 75; plosce.push([x, r * 64, w, 64, rnd(), rnd()]); x += w; } }

  const risi = barva => (g, w, h) => {
    g.fillStyle = barva ? '#d9b27a' : '#404040'; g.fillRect(0, 0, w, h);
    const q = nakljucje(29);
    for (const [x, y, pw, ph, t, n] of plosce) {
      const o = 2.5 + n * 2;
      g.fillStyle = barva ? `hsl(${35 + t * 5} ${40 + n * 12}% ${62 + t * 9}%)` : `rgb(${175 + t * 60 | 0} ${175 + t * 60 | 0} ${175 + t * 60 | 0})`;
      g.beginPath(); g.roundRect(x + o, y + o, pw - o * 2, ph - o * 2, 9 + n * 8); g.fill();
      if (barva && n > 0.72) { g.strokeStyle = 'rgba(120,80,40,.28)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + pw * t, y + 5); g.lineTo(x + pw * 0.5, y + ph * 0.5); g.lineTo(x + pw * (1 - t * 0.6), y + ph - 6); g.stroke(); }
    }
    for (let k = 0; k < 2600; k++) { const s = q() < 0.5; g.fillStyle = barva ? (s ? 'rgba(255,244,214,.16)' : 'rgba(130,88,44,.12)') : 'rgba(90,90,90,.2)'; g.fillRect(q() * w, q() * h, 1 + q() * 3, 1 + q() * 2); }
    if (!barva) return;
    // pesek, ki ga je nanesel veter
    for (let k = 0; k < 26; k++) {
      const rob = q() < 0.7, x = rob ? (q() < 0.5 ? q() * 60 : w - q() * 60) : q() * w, y = q() * h, r = 30 + q() * 60;
      for (const dy of [-h, 0, h]) { const p = g.createRadialGradient(x, y + dy, 0, x, y + dy, r); p.addColorStop(0, 'rgba(232,196,138,.75)'); p.addColorStop(1, 'rgba(232,196,138,0)'); g.fillStyle = p; g.fillRect(x - r, y + dy - r, r * 2, r * 2); }
    }
    for (const s of [0, 1]) { const p = g.createLinearGradient(s ? w : 0, 0, s ? w - 46 : 46, 0); p.addColorStop(0, look.ground); p.addColorStop(1, 'rgba(220,174,108,0)'); g.fillStyle = p; g.fillRect(s ? w - 46 : 0, 0, 46, h); }
  };

  const map = platno(512, 1024, risi(true)); map.colorSpace = THREE.SRGBColorSpace;
  return { map, bump: platno(512, 1024, risi(false)) };
}

const pika = () => platno(32, 32, g => { const p = g.createRadialGradient(16, 16, 0, 16, 16, 16); p.addColorStop(0, '#fff'); p.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = p; g.fillRect(0, 0, 32, 32); });

/* ------------------------------------------------------------ oblike */

/** Rebrast steber kaktusa z zaobljenim vrhom, spodaj temnejši. */
function rebra(r, h, x = 0, y = 0, z = 0, rz = 0) {
  const g = new THREE.CapsuleGeometry(r, h, 4, 20);
  spremeni(g, p => { const a = Math.atan2(p.z, p.x), k = 1 + 0.13 * Math.cos(a * 10); p.x *= k; p.z *= k; });
  g.computeVertexNormals();
  g.translate(0, h / 2, 0);
  return part(g, (px, py, pz) => { const reb = 0.5 + 0.5 * Math.cos(Math.atan2(pz - z, px - x) * 10); return [0.09 + reb * 0.075 + py * 0.012, 0.24 + reb * 0.12 + py * 0.022, 0.085 + reb * 0.04]; }, x, y, z, 0, rz);
}
const roka = (s, y, d, h, r = 0.13) => [rebra(r, d, 0, y, 0, -s * Math.PI / 2), rebra(r, h, s * (d + 0.02), y, 0)];
const cvet = (x, y) => part(new THREE.IcosahedronGeometry(0.09, 0), '#ff6f91', x, y, 0);

const kaktusi = () => [
  () => [rebra(0.23, 2.5), ...roka(1, 1.15, 0.5, 0.95), ...roka(-1, 0.8, 0.46, 1.25), cvet(0, 2.78), cvet(0.52, 2.25)],
  () => [rebra(0.21, 1.9), ...roka(-1, 0.95, 0.44, 0.7), cvet(0, 2.14)],
  () => [rebra(0.26, 0.55), rebra(0.2, 0.3, 0.42, 0, 0.16), rebra(0.18, 0.22, -0.34, 0, 0.24), cvet(0, 0.84)],
].map(f => join(f()));

const opuncija = () => {
  const list = (x, y, z, r, a) => { const g = new THREE.SphereGeometry(r, 10, 8); g.scale(1, 1.25, 0.3); g.rotateY(a); return part(g, (px, py) => [0.17 + py * 0.05, 0.34 + py * 0.08, 0.13], x, y, z, 0, x * -0.5); };
  return join([list(0, 0.32, 0, 0.32, 0.2), list(0.3, 0.72, 0.03, 0.26, 0.5), list(-0.27, 0.74, 0, 0.24, -0.4), list(0.08, 0.98, 0.05, 0.22, 0.1), part(new THREE.IcosahedronGeometry(0.06, 0), '#e8415f', 0.36, 1.06), part(new THREE.IcosahedronGeometry(0.06, 0), '#e8415f', -0.3, 1.06)]);
};
/** Šop bilk ali suh grm. */
const sop = (n, h, r, barva, nagib) => {
  const rnd = nakljucje(n * 31 + 7), c = new THREE.Color(barva), del = [];
  for (let k = 0; k < n; k++) {
    const a = k / n * TAU + rnd(), l = h * (0.6 + rnd() * 0.5), g = new THREE.ConeGeometry(r, l, 3); g.translate(0, l / 2, 0); g.rotateZ(-nagib * (0.4 + rnd() * 0.8)); g.rotateY(a);
    const s = 0.75 + rnd() * 0.4; del.push(part(g, () => [c.r * s, c.g * s, c.b * s]));
  }
  return join(del);
};
/** Skala: nepravilna, zgoraj svetlejša od sonca in peska. */
const skala = (seme, c, d = 2) => {
  const g = spremeni(new THREE.IcosahedronGeometry(1, d), p => { const k = 0.82 + 0.2 * Math.sin(p.x * 3.1 + seme) * Math.cos(p.y * 2.7 + seme * 2) + 0.12 * Math.sin(p.z * 5.3 + p.x * 4 + seme); p.multiplyScalar(k); p.y *= 0.72; if (p.y < -0.25) p.y = -0.25; });
  return part(g, (x, y) => { const s = 0.72 + gladko(-0.2, 0.6, y) * 0.5; return [c.r * s, c.g * s, c.b * s * 0.95]; });
};
const kosti = () => {
  const b = '#efe4cc', del = [part(new THREE.CapsuleGeometry(0.05, 1.7, 2, 6), b, 0, 0.42, 0, Math.PI / 2)];
  for (let k = 0; k < 5; k++) { const g = new THREE.TorusGeometry(0.42 - Math.abs(k - 1.6) * 0.05, 0.035, 5, 12, Math.PI); del.push(part(g, b, 0, 0.02, -0.6 + k * 0.3)); }
  const glava = new THREE.IcosahedronGeometry(0.24, 1); glava.scale(0.8, 0.75, 1.25);
  del.push(part(glava, b, 0, 0.24, -1.25), part(new THREE.ConeGeometry(0.05, 0.45, 5), b, 0.28, 0.42, -1.12, 0, -0.9), part(new THREE.ConeGeometry(0.05, 0.45, 5), b, -0.28, 0.42, -1.12, 0, 0.9));
  for (const s of [-1, 1]) del.push(part(new THREE.IcosahedronGeometry(0.06, 0), '#3a2a20', s * 0.12, 0.3, -1.42));
  return join(del);
};
/** Miza: melišče spodaj, navpične stene s plastmi, raven vrh. Višina 1, polmer približno 1. */
const miza = seme => {
  const g = new THREE.CylinderGeometry(1, 1, 1, 22, 14); g.translate(0, 0.5, 0);
  spremeni(g, p => {
    const y = p.y, a = Math.atan2(p.z, p.x), sredina = Math.hypot(p.x, p.z) < 0.01;
    if (sredina) return;
    const obris = 0.78 + 0.13 * Math.sin(a * 2 + seme) + 0.09 * Math.sin(a * 5 + seme * 3) + 0.05 * Math.sin(a * 11 + seme * 7);
    const profil = y < 0.38 ? 1.5 - gladko(0, 0.38, y) * 0.62 : 0.88 - (y - 0.38) * 0.12 + (Math.floor(y * 14) % 3 === 0 ? 0.045 : 0);
    p.x = Math.cos(a) * obris * profil; p.z = Math.sin(a) * obris * profil;
    if (y > 0.97) p.y += 0.04 * Math.sin(a * 3 + seme);
  });
  const plasti = ['#b5603a', '#d38a55', '#a9542f', '#e0a26a', '#bf6c42', '#cf8450'].map(c => new THREE.Color(c)), pes = new THREE.Color('#d49b5e');
  return part(g, (x, y) => { const c = y < 0.36 ? pes : plasti[Math.floor(y * 14 + 0.01) * 5 % 7 % plasti.length]; return [c.r, c.g, c.b]; });
};
const kotalec = () => { const del = []; for (let k = 0; k < 9; k++) { const g = new THREE.TorusGeometry(0.4 - (k % 3) * 0.05, 0.018, 3, 12); g.rotateX(k * 1.1); g.rotateY(k * 2.3); del.push(part(g, k % 2 ? '#a9844f' : '#8a6a3c')); } return join(del); };

/* ------------------------------------------------------------ gradnja */

/**
 * @param {any} L nivo
 * @param {any} look tema
 * @param {{shadows:boolean, decor:number, mat:Function, geo:Function, own:Function}} o own: odda teksturo v čiščenje
 */
export function buildPuscava(L, look, { shadows, decor, mat, geo, own }) {
  const root = new THREE.Group(), hw = L.width / 2, Ln = L.length, rnd = nakljucje(11), narejeno = [];
  const H = (x, z) => visinaTal(x, z, hw, Ln);

  /* --- tla: gostejša mreža ob stezi --- */
  const n = decor < 0.6 ? 80 : decor < 1 ? 110 : 150, g = geo(new THREE.PlaneGeometry(2, 2, n, n)), P = g.attributes.position, U = g.attributes.uv, barve = new Float32Array(P.count * 3);
  const osnova = new THREE.Color(look.ground), svetla = new THREE.Color('#f3cf94'), temna = new THREE.Color('#c48a50'), c = new THREE.Color();
  for (let i = 0; i < P.count; i++) {
    const a = P.getX(i), b = P.getY(i), x = Math.sign(a) * (Math.abs(a) * 45 + a ** 4 * 195), z = -Ln / 2 + 8 - (b * 90 + Math.sign(b) * b ** 4 * 170), y = H(x, z);
    P.setXYZ(i, x, y - 0.06, z); U.setXY(i, x / 7, z / 7);
    c.copy(osnova).lerp(svetla, gladko(0.8, 3.6, y) * 0.8).lerp(temna, gladko(0.25, -0.4, y) * 0.55);
    c.lerp(temna, 0.22 * gladko(hw + 3.5, hw, Math.abs(x)));
    barve.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(barve, 3)); g.computeVertexNormals();
  const tp = own(pesek());
  const tla = new THREE.Mesh(g, mat({ vertexColors: true, roughness: 1, map: tp, bumpMap: tp, bumpScale: 3 })); tla.receiveShadow = shadows; root.add(tla);

  /* --- cesta in robniki --- */
  const t = cesta(look), rep = Math.max(1, Math.round((Ln + 10) / 20)); own(t.map); own(t.bump); t.map.repeat.set(1, rep); t.bump.repeat.set(1, rep);
  const steza = new THREE.Mesh(geo(new THREE.PlaneGeometry(L.width, Ln + 10)), mat({ map: t.map, bumpMap: t.bump, bumpScale: 2, roughness: 0.95 }));
  steza.rotation.x = -Math.PI / 2; steza.position.set(0, 0, -Ln / 2 + 1); steza.receiveShadow = shadows; root.add(steza);

  const gladka = mat({ vertexColors: true, roughness: 0.85 }), oglata = mat({ vertexColors: true, roughness: 0.95, flatShading: true });
  const q = new THREE.Object3D(), barva = new THREE.Color();
  /** Postavi geometrijo na mesta [x, y, z, merilo, zasuk, nagib?, barva?]. */
  const postavi = (geom, m, mesta, senca = shadows) => {
    if (!mesta.length) { geom.dispose(); return null; }
    const im = new THREE.InstancedMesh(geo(geom), m, mesta.length);
    mesta.forEach(([x, y, z, s, a, nagib = 0, ton], i) => {
      q.position.set(x, y, z); q.rotation.set(nagib, a, 0); if (Array.isArray(s)) q.scale.set(...s); else q.scale.setScalar(s); q.updateMatrix(); im.setMatrixAt(i, q.matrix);
      if (ton) im.setColorAt(i, barva.setScalar(ton));
    });
    im.castShadow = senca; im.receiveShadow = shadows; im.frustumCulled = false; root.add(im); narejeno.push(im);
    return im;
  };

  const blok = part(new THREE.BoxGeometry(0.42, 0.42, 1), '#cf9a5f'), bloki = [];
  for (const s of [-1, 1]) for (let z = 6; z > -Ln - 4;) { const d = 0.75 + rnd() * 0.7; bloki.push([s * (hw + 0.2 + rnd() * 0.05), 0.12 + rnd() * 0.05, z - d / 2, [1, 0.85 + rnd() * 0.35, d - 0.05], (rnd() - 0.5) * 0.1, (rnd() - 0.5) * 0.06, 0.82 + rnd() * 0.3]); z -= d; }
  postavi(blok, oglata, bloki);

  /* --- rastje in skale v skupinah --- */
  const mesto = (od, dol, zadaj = 30) => { const s = rnd() < 0.5 ? -1 : 1, x = s * (hw + od + rnd() * dol), z = 5 - rnd() * (Ln + zadaj); return [x, z]; };
  const okostja = [[-hw - 3.4, -Ln * 0.3, 1.1, 0.7], [hw + 4.2, -Ln * 0.72, 1, 2.4]];
  const nabor = (k, od, dol, m0, m1, zadaj) => Array.from({ length: Math.round(k * decor) }, () => {
    let [x, z] = mesto(od, dol, zadaj); while (okostja.some(o => Math.hypot(x - o[0], z - o[1]) < 2.4)) [x, z] = mesto(od, dol, zadaj);
    return [x, H(x, z) - 0.05, z, m0 + rnd() * (m1 - m0), rnd() * TAU]; });
  const [k1, k2, k3] = kaktusi();
  postavi(k1, gladka, nabor(15, 2, 20, 0.8, 1.35)); postavi(k2, gladka, nabor(13, 1.6, 17, 0.7, 1.25)); postavi(k3, gladka, nabor(14, 1.2, 10, 0.7, 1.2));
  postavi(opuncija(), gladka, nabor(14, 1.3, 10, 0.7, 1.2));
  const kamen = new THREE.Color(look.rock), male = [], velike = [], trava = [], grmi = [];
  for (let k = 0; k < Math.round(15 * decor); k++) {
    const [x, z] = mesto(2.6, 17), r = 0.6 + rnd() * 1.1; velike.push([x, H(x, z) + r * 0.1, z, r, rnd() * TAU]);
    for (let j = 0; j < 4; j++) { const a = rnd() * TAU, d = r + 0.2 + rnd() * 0.9, u = x + Math.cos(a) * d, w = z + Math.sin(a) * d; if (Math.abs(u) < hw + 0.8) continue; (j < 2 ? male : trava).push([u, H(u, w), w, j < 2 ? 0.14 + rnd() * 0.26 : 0.7 + rnd() * 0.6, rnd() * TAU]); }
  }
  male.push(...nabor(50, 0.7, 13, 0.08, 0.26)); trava.push(...nabor(70, 0.7, 15, 0.6, 1.2)); grmi.push(...nabor(22, 1, 15, 0.7, 1.3));
  postavi(skala(1, kamen), oglata, velike.filter((_, i) => i % 2)); postavi(skala(4, kamen), oglata, velike.filter((_, i) => !(i % 2))); postavi(skala(2, kamen, 1), oglata, male);
  postavi(sop(9, 0.55, 0.03, '#c2a154', 0.55), oglata, trava); postavi(sop(16, 0.75, 0.03, '#8d6f45', 0.95), oglata, grmi);
  postavi(kosti(), gladka, okostja.map(([x, z, s, a]) => [x, H(x, z), z, s, a]));

  /* --- porušen zid ob stolpu --- */
  const kvader = part(new THREE.BoxGeometry(1, 0.6, 0.9), '#cb9058'), zid = [];
  for (const s of [-1, 1]) for (let k = 0; k < 13; k++) {
    const visina = Math.max(1, Math.round(5.5 - k * 0.33 + Math.sin(k * 1.9 + s) * 1.3));
    for (let r = 0; r < visina; r++) { const x = s * (hw + 0.6 + k * 1.02 + (r % 2) * 0.25); zid.push([x, 0.28 + r * 0.6, -Ln - 1.2, [1, 1, 0.95 + rnd() * 0.12], (rnd() - 0.5) * 0.05, 0, 0.8 + rnd() * 0.32]); }
    if (rnd() < 0.6) zid.push([s * (hw + 1 + k), 0.22, -Ln + 0.2 + rnd() * 1.6, 0.7 + rnd() * 0.3, rnd() * 3, rnd() * 0.5, 0.9]);
  }
  postavi(kvader, oglata, zid);

  /* --- mize na obzorju (daleč: brez senc) --- */
  const daljne = [[], [], []];
  for (let k = 0; k < 19; k++) {
    const s = k % 2 ? 1 : -1, x = s * (20 + Math.floor(k / 2) * 15 + rnd() * 12), z = -Ln - 85 - rnd() * 60, h = 8 + rnd() * 9, r = 6 + rnd() * 10;
    daljne[k % 3].push([x, -1, z, [r, h, r], rnd() * TAU]);
  }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const x = s * (hw + 42 + rnd() * 26), z = -10 - k * 32 - rnd() * 12, r = 5 + rnd() * 6; daljne[k].push([x, -1, z, [r, 6 + rnd() * 7, r], rnd() * TAU]); }
  daljne.forEach((m, k) => postavi(miza(k * 2.3 + 1), oglata, m, false));

  /* --- veter: prah in kotalci --- */
  const N = Math.round(150 * decor), vp = new Float32Array(N * 3), D = Ln + 26, S = 2 * (hw + 17);
  for (let i = 0; i < N; i++) { vp[i * 3] = (rnd() - 0.5) * S; vp[i * 3 + 1] = 0.2 + rnd() ** 2 * 3.6; vp[i * 3 + 2] = 6 - rnd() * D; }
  const pg = geo(new THREE.BufferGeometry()); pg.setAttribute('position', new THREE.BufferAttribute(vp, 3).setUsage(THREE.DynamicDrawUsage));
  const pm = own(new THREE.PointsMaterial({ color: '#fff0cf', size: 0.42, map: own(pika()), transparent: true, opacity: 0.3, depthWrite: false }));
  const prah = new THREE.Points(pg, pm); prah.frustumCulled = false; root.add(prah);
  const kot = [-1, 1, 1].map((s, i) => ({ x: s * (hw + 3 + i * 1.8), z: -Ln * (0.2 + i * 0.3), v: 1.5 + i * 0.5, r: 0.8 + i * 0.12 }));
  const km = postavi(kotalec(), gladka, kot.map(k => [k.x, 0.4, k.z, k.r, 0])); km.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  return {
    root,
    update(t, dt) {
      if (!(dt > 0)) return;
      for (let i = 0; i < N; i++) {
        vp[i * 3] += dt * (1.6 + (i % 7) * 0.35); vp[i * 3 + 1] += Math.sin(t * 1.3 + i) * dt * 0.12;
        if (vp[i * 3] > S / 2) vp[i * 3] -= S;
      }
      pg.attributes.position.needsUpdate = true;
      kot.forEach((k, i) => {
        k.z -= k.v * dt; if (k.z < -Ln - 25) k.z = 8;
        const skok = Math.abs(Math.sin(t * 2.1 + i * 2)) * 0.35;
        q.position.set(k.x + Math.sin(t * 0.5 + i) * 0.7, H(k.x, k.z) + 0.36 * k.r + skok, k.z); q.rotation.set(-t * k.v * 1.6, i, 0); q.scale.setScalar(k.r); q.updateMatrix(); km.setMatrixAt(i, q.matrix);
      });
      km.instanceMatrix.needsUpdate = true;
    },
    dispose() { narejeno.forEach(m => m.dispose()); },
  };
}
