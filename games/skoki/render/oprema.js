/* =====================================================================
   SMUČARSKI SKOKI — render/oprema.js: oprema skakalca iz kode: čelada z očali in glava, rokavici, skakalni čevelj z vezmi in smučka s privihano konico.
   ===================================================================== */
import * as THREE from 'three';

const S = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), glad = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mreza = (g, mat, starš, senca = true) => { const m = new THREE.Mesh(g, mat); m.castShadow = senca; starš.add(m); return m; };
/** Ploskev iz mreže n × m točk f(u, v) → [x, y, z]. */
function ploskev(n, m, f) {
  const p = [], uv = [], ix = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { p.push(...f(i / n, j / m)); uv.push(i / n, 1 - j / m); if (i < n && j < m) { const a = i * (m + 1) + j, b = a + m + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  return g;
}
const platno = (w, h, risi) => { const c = document.createElement('canvas'); c.width = w; c.height = h; risi(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/* ---------------- glava ---------------- */
/** Spodnji rob čelade (kot od temena) glede na smer f (0 = naprej): spredaj nad očali, ob straneh čez ušesa. */
const rob = f => { const a = Math.abs(f); return (69 + 47 * glad(0.75, 1.25, a) - 6 * glad(2, 3.1, a)) * S; };
const lupina = (f, t, k = 1) => { const s = Math.sin(t), x = Math.cos(f) * s; return [(x > 0 ? x * 0.152 : x * 0.166) * k, Math.cos(t) * 0.152 * k + 0.012, Math.sin(f) * s * 0.136 * k]; };
/** Čelada z lističi, ki se ožajo proti zatilju; zastava na obeh straneh. */
function risbaCelade({ helmet, suit2, flag }) {
  return platno(512, 256, (g, w, h) => {
    g.fillStyle = helmet; g.fillRect(0, 0, w, h);
    const temno = 'rgba(12,16,24,.82)';
    for (const s of [-1, 1]) { g.fillStyle = suit2; g.beginPath(); g.moveTo(w / 2 + s * 20, h); g.quadraticCurveTo(w / 2 + s * 46, h * 0.5, w / 2 + s * 26, 0); g.lineTo(w / 2 + s * 44, 0); g.quadraticCurveTo(w / 2 + s * 76, h * 0.5, w / 2 + s * 54, h); g.fill(); }
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { g.fillStyle = temno; g.beginPath(); g.ellipse(w / 2 + s * (92 + i * 34), h * (0.5 + i * 0.08), 7, 26, s * 0.25, 0, 7); g.fill(); }   // zračniki
    if (flag) for (const s of [-1, 1]) { const x = w / 2 + s * 168 - 22, y = h * 0.62; flag.forEach((b, i) => { g.fillStyle = b; g.fillRect(x, y + i * 26 / flag.length, 44, 26 / flag.length + 1); }); }
  });
}
export function glava(M, skin, { ghost = false } = {}) {
  const head = new THREE.Group();
  const obraz = new THREE.SphereGeometry(0.118, 24, 18), p = obraz.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = glad(0.02, -0.11, y); z *= 0.9 - k * 0.22; if (x > 0) x *= 1 + k * 0.1; y *= y < 0 ? 1.18 : 1; p.setXYZ(i, x, y, z); }   // ožja čeljust in brada
  obraz.computeVertexNormals(); mreza(obraz, M.koza, head);
  const nos = mreza(new THREE.SphereGeometry(0.021, 12, 10), M.koza, head, false); nos.scale.set(1.15, 1.35, 0.8); nos.position.set(0.122, -0.038, 0);
  if (!ghost) { const usta = mreza(new THREE.SphereGeometry(0.02, 10, 6), M.usta, head, false); usta.scale.set(0.35, 0.22, 1.2); usta.position.set(0.118, -0.083, 0); }
  // u teče od zatilja čez levo stran in čelo nazaj do zatilja, da je sredina teksture spredaj
  mreza(ploskev(44, 16, (u, v) => { const f = (0.5 - u) * Math.PI * 2; return lupina(f, v * rob(f)); }), M.celada, head);
  if (!ghost) { M.celada.map = risbaCelade(skin); M.celada.color.set('#ffffff'); }
  const tocke = Array.from({ length: 40 }, (_, i) => { const f = (i / 40 - 0.5) * Math.PI * 2; return new THREE.Vector3(...lupina(f, rob(f), 0.99)); });
  mreza(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tocke, true), 80, 0.0075, 6, true), M.temno, head, false);
  // očala: ukrivljeno steklo v okvirju in trak čez čelado
  const ocala = (r, h) => (u, v) => { const f = (u - 0.5) * 2.05, k = 1 - Math.abs(u - 0.5) ** 4 * 5; return [Math.cos(f) * r - 0.008, 0.012 + (0.5 - v) * h * k - (Math.abs(f) < 0.22 ? (v > 0.6 ? -(v - 0.6) * 0.035 * (1 - Math.abs(f) / 0.22) : 0) : 0), Math.sin(f) * r * 0.9]; };
  mreza(ploskev(24, 6, ocala(0.137, 0.084)), M.temno, head, false); mreza(ploskev(24, 6, ocala(0.143, 0.064)), M.ocala, head, false);
  if (!ghost) mreza(ploskev(30, 2, (u, v) => { const f = 1 + u * (Math.PI * 2 - 2); return lupina(f > Math.PI ? f - Math.PI * 2 : f, (86 + v * 13 + 5 * Math.sin(u * Math.PI)) * S, 1.022); }), M.trak, head, false);
  return head;
}

/** Rokavica: dlan s palcem, prsti skupaj; kaže vzdolž +x. */
export function rokavica(mat, stran) {
  const g = new THREE.Group(), dlan = new THREE.CapsuleGeometry(0.036, 0.075, 6, 14).rotateZ(-Math.PI / 2).scale(1, 0.62, 1.12).translate(0.045, 0, 0), palec = new THREE.CapsuleGeometry(0.014, 0.035, 4, 8).rotateZ(-Math.PI / 2).rotateY(-stran * -0.6).translate(0.035, -0.012, -stran * 0.042), mansa = new THREE.CylinderGeometry(0.047, 0.043, 0.05, 16).rotateZ(-Math.PI / 2).translate(-0.022, 0, 0);
  mreza(dlan, mat, g); mreza(palec, mat, g); mreza(mansa, mat, g);
  return g;
}

/* ---------------- čevelj, vezi in smučka ---------------- */
const TAIL = 1.02, DOLZINA = 2.55, SIR = 0.115, DEB = 0.02;
/** Prerez čevlja od strani, izvlečen v širino z zaobljenimi robovi. */
const izrez = (t, sirina, posnetek) => { const s = new THREE.Shape(); t.forEach((q, i) => (i === 0 ? s.moveTo(...q) : q.length === 4 ? s.quadraticCurveTo(...q) : s.lineTo(...q))); return new THREE.ExtrudeGeometry(s, { depth: sirina - 2 * posnetek, bevelEnabled: true, bevelSize: posnetek, bevelThickness: posnetek, bevelSegments: 3, curveSegments: 8, steps: 1 }).translate(0, 0, -sirina / 2 + posnetek); };
const CEVELJ = [[-0.115, 0.055], [0.15, 0.055], [0.172, 0.06, 0.165, 0.085], [0.12, 0.115, 0.06, 0.14], [0.055, 0.2, 0.065, 0.262], [0.0, 0.282, -0.07, 0.268], [-0.092, 0.16, -0.115, 0.055]];
/** Smučka: trak s širšo in privihano konico; zgornja ploskev ima svojo risbo. */
function smucka(M, skin, ghost) {
  const g = new THREE.Group(), postaje = [], n = 34, ravno = DOLZINA - TAIL - 0.3;
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = -TAIL + u * DOLZINA, k = Math.max(0, x - ravno), s = SIR * (0.93 + 0.1 * glad(0.55, 0.9, u) + 0.05 * glad(0.2, 0, u)) * Math.sqrt(clamp((1 - u) / 0.035, 0.06, 1)) * Math.sqrt(clamp((u + 0.004) / 0.012, 0.3, 1));
    postaje.push([x - k * k * 0.18, k * k * 1.35, s / 2, DEB * (1 - 0.55 * glad(0.8, 1, u))]);
  }
  const zgoraj = ploskev(n, 1, (u, v) => { const [x, y, s, d] = postaje[Math.round(u * n)]; return [x, y + d, (v - 0.5) * 2 * s]; });
  const rob = [], ix = []; postaje.forEach(([x, y, s, d], i) => { for (const [a, b] of [[-s, d], [-s, 0], [-s, 0], [s, 0], [s, 0], [s, d]]) rob.push(x, y + b, a); if (i) for (let j = 0; j < 6; j += 2) { const a = (i - 1) * 6 + j, b = i * 6 + j; ix.push(a, a + 1, b, b, a + 1, b + 1); } });
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(rob, 3)); r.setIndex(ix); r.computeVertexNormals();
  mreza(zgoraj, M.smuci, g); mreza(r, M.rob, g);
  if (!ghost) {
    M.smuci.color.set('#ffffff');
    M.smuci.map = platno(1024, 64, (c, w, h) => {
      c.fillStyle = skin.skis; c.fillRect(0, 0, w, h); c.fillStyle = skin.skiTip; c.beginPath(); c.moveTo(w, 0); c.lineTo(w * 0.86, 0); c.lineTo(w * 0.83, h); c.lineTo(w, h); c.fill();
      for (const [a, s] of [[0.8, 8], [0.775, 4]]) { c.beginPath(); c.moveTo(w * a, 0); c.lineTo(w * a + s, 0); c.lineTo(w * a + s - 30, h); c.lineTo(w * a - 30, h); c.fill(); }
      c.fillRect(0, 0, w * 0.05, h); c.globalAlpha = 0.9; c.fillRect(w * 0.08, h * 0.12, w * 0.68, 4); c.fillRect(w * 0.08, h * 0.82, w * 0.68, 4); c.globalAlpha = 1;
      c.font = '800 34px system-ui, Arial, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText('MINI GAMES', w * 0.655, h / 2 + 1); c.fillText('MINI GAMES', w * 0.19, h / 2 + 1);
    });
  }
  return g;
}
/** Smučka z vezmi in čevljem; izhodišče = vez, +x naprej. */
export function smuckaSCevljem(M, skin, { ghost = false } = {}) {
  const g = smucka(M, skin, ghost), kos = (geo, mat, x, y, z = 0, rz = 0) => { const m = mreza(geo, mat, g); m.position.set(x, y, z); m.rotation.z = rz; return m; };
  mreza(izrez(CEVELJ, 0.108, 0.018), M.cevelj, g);
  kos(new THREE.BoxGeometry(0.3, 0.024, 0.1), M.podplat, 0.022, 0.046);
  for (const [x, y, rz, l] of [[0.075, 0.133, -0.62, 0.1], [0.028, 0.19, -0.12, 0.1], [0.022, 0.24, -0.12, 0.1]]) kos(new THREE.BoxGeometry(l, 0.017, 0.113), M.pas, x - 0.03, y, 0, rz);   // jermeni
  kos(new THREE.BoxGeometry(0.36, 0.016, 0.084), M.vez, 0.03, DEB + 0.008); kos(new THREE.BoxGeometry(0.05, 0.05, 0.096), M.vez, 0.178, 0.045); kos(new THREE.CylinderGeometry(0.008, 0.008, 0.13, 8).rotateX(Math.PI / 2), M.vez, 0.16, 0.062);
  for (const z of [-0.03, 0.03]) kos(new THREE.CylinderGeometry(0.0055, 0.0055, 0.13, 6), M.vez, -0.132, 0.078, z, 0.18);   // palici za peto
  return g;
}
