/* =====================================================================
   SMUČARSKI SKOKI — render/telo.js: gladko telo skakalca v enem kosu. Trup, noge in roke so cevi iz obročev, ki sledijo sklepom in se v kolenu
   in komolcu mehko upognejo; med nogami je ohlapen kroj dresa. Dres (stranice, šivi, gube, številka, zastava na rokavu) je narisan na teksturo.
   Obroče vsako sličico premakne procesor (~1500 točk), kosti in uteži niso potrebne.
   ===================================================================== */
import * as THREE from 'three';

const TAU = Math.PI * 2;
/* trup: [vzdolž hrbtenice (m), polovica debeline, polovica širine, premik proti hrbtu] */
const TRUP = [
  [-0.17, 0.02, 0.03, 0], [-0.155, 0.085, 0.115, 0], [-0.1, 0.122, 0.158, 0.008], [-0.02, 0.137, 0.175, 0.014], [0.07, 0.127, 0.166, 0.008], [0.16, 0.112, 0.15, 0],
  [0.25, 0.108, 0.15, 0], [0.34, 0.116, 0.165, 0.004], [0.43, 0.124, 0.184, 0.01], [0.51, 0.12, 0.196, 0.014], [0.57, 0.104, 0.184, 0.016], [0.615, 0.08, 0.135, 0.014], [0.645, 0.063, 0.085, 0.008], [0.69, 0.058, 0.063, 0], [0.7, 0.045, 0.05, 0],
];
/* noga od kolka do gležnja in roka od rame do zapestja: polmera (debelina, širina) po obročih */
const NOGA = [[0.02, 0.03], [0.09, 0.085], [0.108, 0.1], [0.107, 0.1], [0.1, 0.096], [0.092, 0.09], [0.085, 0.084], [0.08, 0.08], [0.08, 0.078], [0.08, 0.077], [0.078, 0.075], [0.077, 0.074], [0.08, 0.075], [0.079, 0.073], [0.072, 0.068], [0.066, 0.063], [0.078, 0.067], [0.09, 0.069], [0.05, 0.04]];
const ROKA = [[0.03, 0.03], [0.078, 0.07], [0.08, 0.07], [0.072, 0.064], [0.062, 0.057], [0.057, 0.053], [0.054, 0.05], [0.054, 0.05], [0.053, 0.049], [0.054, 0.05], [0.052, 0.049], [0.047, 0.045], [0.041, 0.041], [0.043, 0.043], [0.03, 0.03]];
/* ohlapno blago med nogama: od medenice proti kolenom */
const KROJ = [[0.02, 0.02], [0.095, 0.15], [0.092, 0.15], [0.08, 0.135], [0.062, 0.115], [0.04, 0.09], [0.012, 0.05]];
/* deli atlasa [u0, v0, u1, v1] */
const A_TRUP = [0, 0, 1, 0.5], A_NOGA = [0, 0.5, 0.5, 1], A_ROKA = [0.5, 0.5, 1, 1];

/** Telo: { mesh, trup(…), okoncina(…), kroj(…), konec() }; podatke dobi od jumper.pose. */
export function telo(mat, { senca = true } = {}) {
  const deli = [{ n: TRUP.length, m: 26, uv: A_TRUP }, { n: NOGA.length, m: 16, uv: A_NOGA }, { n: NOGA.length, m: 16, uv: A_NOGA, zrcalo: true }, { n: ROKA.length, m: 12, uv: A_ROKA }, { n: ROKA.length, m: 12, uv: A_ROKA, zrcalo: true }, { n: KROJ.length, m: 16, uv: [0.11, 0.6, 0.13, 0.62] }];
  let tock = 0; const idx = [], uv = [];
  for (const d of deli) {
    d.c = Float32Array.from({ length: d.m + 1 }, (_, j) => Math.cos(j % d.m / d.m * TAU)); d.s = Float32Array.from({ length: d.m + 1 }, (_, j) => Math.sin(j % d.m / d.m * TAU));
    d.g = Float32Array.from({ length: d.n * (d.m + 1) }, (_, k) => Math.sin((k / (d.m + 1) | 0) * 2.6 + d.c[k % (d.m + 1)] * 2 + d.s[k % (d.m + 1)] * 3));   // stalen vzorec gub
    d.zac = tock; tock += d.n * (d.m + 1);
    for (let i = 0; i < d.n; i++) for (let j = 0; j <= d.m; j++) {
      uv.push(d.uv[0] + (d.uv[2] - d.uv[0]) * j / d.m, 1 - (d.uv[1] + (d.uv[3] - d.uv[1]) * i / (d.n - 1)));
      if (i < d.n - 1 && j < d.m) { const a = d.zac + i * (d.m + 1) + j, b = a + d.m + 1; if (d.zrcalo) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1); }
    }
  }
  const P = new Float32Array(tock * 3), N = new Float32Array(tock * 3), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.7, 0), 2.2);
  const mesh = new THREE.Mesh(g, mat); mesh.castShadow = senca;

  /** Obroč i dela d: središče, smer poti (dx, dy, dz), polmera; s = stran (±1): kot 0 je vedno na zunanji strani. guba = nabrano blago. */
  function obroc(d, i, cx, cy, cz, dx, dy, dz, ry, rz, s, guba = 0) {
    const q = Math.hypot(dx, dy, dz) || 1; dx /= q; dy /= q; dz /= q;
    // b = pravokotno na pot v ravnini smuči (pri trupu hrbet), l = vstran
    const w = Math.hypot(dx, dy) || 1e-6, bx = -dy / w, by = dx / w, lx = -dz * by, ly = dz * bx, lz = dx * by - dy * bx;
    for (let j = 0, k = (d.zac + i * (d.m + 1)) * 3; j <= d.m; j++, k += 3) {
      const f = 1 + guba * d.g[i * (d.m + 1) + j], u = d.c[j] * rz * f * s, v = d.s[j] * ry * f;
      P[k] = cx + lx * u + bx * v; P[k + 1] = cy + ly * u + by * v; P[k + 2] = cz + lz * u;
    }
  }
  /** Normale dela iz sosednjih točk; s = −1 pri zrcaljenih delih. */
  function normale(d, s) {
    const V = d.m + 1;
    for (let i = 0; i < d.n; i++) for (let j = 0; j < V; j++) {
      const k = (d.zac + i * V + j) * 3, jm = (d.zac + i * V + (j === 0 ? d.m - 1 : j - 1)) * 3, jp = (d.zac + i * V + (j === d.m ? 1 : j + 1)) * 3, im = i ? k - V * 3 : k, ip = i < d.n - 1 ? k + V * 3 : k;
      const ax = P[jp] - P[jm], ay = P[jp + 1] - P[jm + 1], az = P[jp + 2] - P[jm + 2], bx = P[ip] - P[im], by = P[ip + 1] - P[im + 1], bz = P[ip + 2] - P[im + 2];
      const x = (az * by - ay * bz) * s, y = (ax * bz - az * bx) * s, z = (ay * bx - ax * by) * s, q = Math.hypot(x, y, z) || 1;
      N[k] = x / q; N[k + 1] = y / q; N[k + 2] = z / q;
    }
  }
  const T = [0, 0, 0, 0, 0, 0];   // točka in smer na poti
  /** Pot a → b → c z zaobljenim sklepom (kvadratni lok dolžine 2r); u 0–1. */
  function pot(u, a, b, c, r) {
    const l1 = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1e-6, l2 = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) || 1e-6, t = u * (l1 + l2);
    for (let k = 0; k < 3; k++) {
      const d1 = (b[k] - a[k]) / l1, d2 = (c[k] - b[k]) / l2;
      if (t < l1 - r) { T[k] = a[k] + d1 * t; T[k + 3] = d1; } else if (t > l1 + r) { T[k] = b[k] + d2 * (t - l1); T[k + 3] = d2; }
      else { const h = (t - l1 + r) / (2 * r); T[k] = b[k] - d1 * r * (1 - h) * (1 - h) + d2 * r * h * h; T[k + 3] = d1 * (1 - h) + d2 * h; }
    }
  }
  return {
    mesh,
    /** x, y = medenica; kot trupa (rad); krivina = usločen hrbet (m). */
    trup(x, y, kot, krivina = 0) {
      const d = deli[0], c = Math.cos(kot), s = Math.sin(kot);
      TRUP.forEach(([t, ry, rz, h], i) => {
        const k = Math.max(0, Math.min(1, t / 0.66)), n = h + krivina * 4 * k * (1 - k), dn = t > 0 && t < 0.66 ? krivina * 4 * (1 - 2 * k) / 0.66 : 0;
        obroc(d, i, x + c * t - s * n, y + s * t + c * n, 0, c - s * dn, s + c * dn, 0, ry, rz, 1);
      });
      normale(d, 1);
    },
    /** i: 0/1 noga, 2/3 roka; a, b, c = [x, y, z] kolk–koleno–gleženj ali rama–komolec–zapestje; stran ±1. */
    okoncina(i, a, b, c, stran) {
      const d = deli[1 + i], R = i < 2 ? NOGA : ROKA, r = i < 2 ? 0.13 : 0.09;
      for (let k = 0; k < d.n; k++) { pot(k / (d.n - 1), a, b, c, r); obroc(d, k, T[0], T[1], T[2], T[3], T[4], T[5], R[k][0], R[k][1], stran, k > 1 && k < d.n - 4 ? 0.035 : 0); }
      normale(d, stran);
    },
    /** Blago med nogama: od medenice (x, y) proti sredini med kolenoma; pri razkoraku (0–1) je krajše. */
    kroj(x, y, kx, ky, razkorak = 0) {
      const d = deli[5], l = Math.hypot(kx - x, ky - y) || 1, dx = (kx - x) / l, dy = (ky - y) / l;
      KROJ.forEach(([ry, rz], i) => { const t = -0.05 + i * 0.052 * (1 - 0.7 * Math.min(1, razkorak)); obroc(d, i, x + dx * t, y + dy * t, 0, dx, dy, 0, ry, rz, 1); });
      normale(d, 1);
    },
    konec() { g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; },
  };
}

/* ---------------- risba dresa ---------------- */
const W = 1024, svetlost = c => { const k = new THREE.Color(c); return k.r * 0.3 + k.g * 0.59 + k.b * 0.11; };
function platno(risi) { const c = document.createElement('canvas'); c.width = c.height = W; risi(c.getContext('2d')); return c; }
/* u = 0 zunanja stran, 0,25 hrbet, 0,5 notranja (pri trupu druga stran), 0,75 prsi */
function gube(g, moc) {   // ponovljivo nabrano blago: ob sklepih in v pasu
  let n = 77; const r = () => ((n = (n * 16807) % 2147483647) / 2147483647);
  const pas = (x0, x1, y, h, kolk) => { for (let i = 0; i < kolk; i++) { const x = x0 + r() * (x1 - x0), yy = y + (r() - 0.5) * h, l = 30 + r() * 90, d = (r() - 0.5) * 26; for (const [o, b] of [[0, '0,0,0'], [4, '255,255,255']]) { g.strokeStyle = `rgba(${b},${moc * (0.4 + r() * 0.6)})`; g.lineWidth = 2.5 + r() * 4; g.beginPath(); g.moveTo(x - l / 2, yy + o); g.quadraticCurveTo(x, yy + d + o, x + l / 2, yy + o + d * 0.4); g.stroke(); } } };
  g.save(); g.beginPath(); g.rect(0, 0, W, W / 2); g.clip(); pas(0, W, 190, 110, 34); pas(0, W, 400, 60, 16); g.restore();
  g.save(); g.beginPath(); g.rect(0, W / 2, W / 2, W / 2); g.clip(); pas(0, W / 2, 570, 60, 14); pas(0, W / 2, 768, 90, 26); pas(0, W / 2, 985, 50, 18); g.restore();
  g.save(); g.beginPath(); g.rect(W / 2, W / 2, W / 2, W / 2); g.clip(); pas(W / 2, W, 575, 50, 12); pas(W / 2, W, 765, 80, 20); pas(W / 2, W, 975, 50, 10); g.restore();
}
/** Teksturi dresa { map, bumpMap }: suit = osnova, suit2 = vložki, flag = barve zastave na rokavu. */
export function dres({ suit, suit2, flag }, stevilka = 7) {
  const siv = svetlost(suit) > 0.35 ? 'rgba(0,0,0,.34)' : 'rgba(255,255,255,.22)';
  const c = platno(g => {
    g.fillStyle = suit; g.fillRect(0, 0, W, W);
    const lik = (barva, t) => { g.fillStyle = barva; g.beginPath(); t.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); g.strokeStyle = siv; g.lineWidth = 3; g.stroke(); };
    // trup: zgoraj medenica, spodaj vrat; stranska vložka in rama v drugi barvi
    for (const u of [0, 512, 1024]) lik(suit2, [[u - 30, 0], [u + 30, 0], [u + 52, 200], [u + 34, 300], [u + 96, 372], [u + 96, 400], [u, 380], [u - 96, 400], [u - 96, 372], [u - 34, 300], [u - 52, 200]]);
    g.fillStyle = suit2; g.fillRect(0, 452, W, 60); g.fillStyle = siv; g.fillRect(0, 450, W, 3);
    g.strokeStyle = siv; g.lineWidth = 4; g.beginPath(); g.moveTo(768, 60); g.lineTo(768, 452); g.stroke(); g.fillStyle = '#c9ced4'; g.fillRect(765, 428, 6, 16);   // zadrga
    // številka na prsih in hrbtu (platno je proti vratu obrnjeno navzdol)
    for (const [x, k] of [[256, 1], [768, 1]]) { g.save(); g.translate(x, 336); g.scale(-1 * k, -1); g.fillStyle = '#fbfbf6'; g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.beginPath(); g.roundRect(-74, -58, 148, 116, 10); g.fill(); g.stroke(); g.fillStyle = suit; g.fillRect(-74, -46, 148, 15); g.fillStyle = '#15181d'; g.font = '800 78px system-ui, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(stevilka), 0, 17); g.restore(); }
    // noga: zunanji pas, ki se proti gležnju zoži, in manšeta
    for (const u of [0, 512]) { g.save(); g.beginPath(); g.rect(0, 512, 512, 512); g.clip(); lik(suit2, [[u - 34, 512], [u + 34, 512], [u + 46, 640], [u + 20, 760], [u + 40, 880], [u + 16, 975], [u - 16, 975], [u - 40, 880], [u - 20, 760], [u - 46, 640]]); g.restore(); }
    g.fillStyle = suit2; g.fillRect(0, 976, 512, 48); g.fillStyle = siv; g.fillRect(0, 974, 512, 3); g.fillRect(254, 512, 3, 462);
    // roka: rama, pas in zastava
    g.fillStyle = suit2; g.fillRect(512, 512, 512, 66); g.fillRect(512, 965, 512, 59); g.fillStyle = siv; g.fillRect(512, 577, 512, 3); g.fillRect(512, 963, 512, 3); g.fillRect(766, 580, 3, 384);
    if (flag) for (const u of [512, 1024]) { g.save(); g.beginPath(); g.rect(512, 512, 512, 512); g.clip(); flag.forEach((b, i) => { g.fillStyle = b; g.fillRect(u - 62, 622 + i * 62 / flag.length, 124, 62 / flag.length + 1); }); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2; g.strokeRect(u - 62, 622, 124, 62); g.restore(); }
    gube(g, 0.13);
  });
  const b = platno(g => { g.fillStyle = '#808080'; g.fillRect(0, 0, W, W); gube(g, 0.5); });
  const map = new THREE.CanvasTexture(c), bumpMap = new THREE.CanvasTexture(b); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return { map, bumpMap };
}
