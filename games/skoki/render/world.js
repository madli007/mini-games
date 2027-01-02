/* =====================================================================
   SMUČARSKI SKOKI — render/world.js: 3D okolica skakalnice iz profila.
   Fizika je 2D (x, y); svet je 3D: z je širina (kamera gleda iz +z proti −z).
   Teren (višinsko polje), zaletna smučina na jekleni konstrukciji s stopnicami,
   doskočišče iz zbitega snega s črtami daljave, K, HS in »zeleno črto« rekorda,
   iztečišče z ograjo in panoji, jezero, sneženje, reflektorji. Gozd, sneg, gore,
   publika in objekti so v svojih modulih. Kakovost (q) določa gostoto.
   ===================================================================== */
import * as THREE from 'three';
import { snow, inrunTrack, label, board, dot, fbm, hash, countryFlag } from './tex.js';
import { mestaDreves, buildGozd, buildPalme, vejica } from './gozd.js';
import { snezniMaterial, ratrak, stareSledi } from './sneg.js';
import { buildGore } from './gore.js';
import { buildPublika } from './publika.js';
import { buildObjekti, buildMesto, hiska } from './objekti.js';
import { svetloba, buildSmreke, buildOznake } from './tv-slog.js';
import { buildRampa, tablaMesta } from './rampa.js';

const V3 = THREE.Vector3;
export const WAVE = { uTime: { value: 0 }, uCheer: { value: 0 } };

/** Polovična širina pripravljenega doskočišča na loku s. */
export function hillHalfWidth(hill, s) {
  const k = hill.k;
  if (s < 0) return 1.6;
  return Math.min(4 + s / k * 13, 22) + Math.max(0, s - hill.def.landing.lArc) * 0.12;
}

/** Višina terena (x, z) — pod skakalnico tik pod profilom, ob straneh dolina. */
function makeTerrainFn(hill, seed) {
  const endX = hill.land[hill.land.length - 1][1];
  const topX = hill.top.x;
  const base = x => {
    if (x >= 0) return hill.groundAt(Math.min(x, endX)).y + (x > endX ? (x - endX) * 0.22 : 0);
    // pod zaletom: teren se dviga za zaletom, a ostaja pod smučino (stolp je vse višji)
    const xi = Math.max(x, topX);
    const g = hill.groundAt(xi).y - hill.height - 0.12 * -xi;
    return g + (x < topX ? (topX - x) * 0.55 : 0);
  };
  return (x, z) => {
    const b = base(x);
    const s = x >= 0 ? hill.groundAt(Math.min(x, endX)).s : -1;
    const hw = (x >= 0 ? hillHalfWidth(hill, s) : 4) + 2;
    const az = Math.abs(z);
    if (az <= hw) return b - 0.25;
    const d = az - hw;
    // dolina: blizu skakalnice položno, dlje (gozd, pobočja) strmeje
    const far = Math.max(0, d - (z < 0 ? 90 : 70));
    const bank = d * (z < 0 ? 0.04 : 0.1) + far * (z < 0 ? 0.28 : 0.18) + fbm(x * 0.012, z * 0.012, seed, 4) * Math.min(1, d / 50) * 14 - 0.25;
    return b + bank;
  };
}

function ribbon(pts, widthFn, { uvScale = 1 } = {}) {
  // pts: [{x, y, s}] vzdolž profila; trak po z od −w do +w
  const pos = [], uv = [], idx = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], w = widthFn(p, i);
    pos.push(p.x, p.y, -w, p.x, p.y, w);
    uv.push(-w / 4 * uvScale, p.s / 4 * uvScale, w / 4 * uvScale, p.s / 4 * uvScale);
    if (i < n - 1) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Pas čez doskočišče na loku s (črta daljave). */
function lineAt(hill, s, w, color, emissive = 0, opacity = 1) {
  const a = hill.landAt(s - w / 2), b = hill.landAt(s + w / 2);
  const hw = hillHalfWidth(hill, s) - 0.3;
  const g = new THREE.BufferGeometry();
  const lift = 0.035;
  g.setAttribute('position', new THREE.Float32BufferAttribute([a.x, a.y + lift, -hw, a.x, a.y + lift, hw, b.x, b.y + lift, -hw, b.x, b.y + lift, hw], 3));
  g.setIndex([0, 1, 2, 1, 3, 2]);   // normala navzgor (prej obrnjena → nevidno od zgoraj)
  g.computeVertexNormals();
  const m = emissive
    ? new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(emissive), transparent: opacity < 1, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 })
    : new THREE.MeshStandardMaterial({ color, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -6 });
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = !emissive;
  return mesh;
}

/** Črtkan pas čez doskočišče (črtice dash, presledki gap, v metrih čez širino) — vidnejše od daleč, kot na pravih skakalnicah. */
function dashedLineAt(hill, s, w, color, emissive = 1, { dash = 1.4, gap = 0.9 } = {}) {
  const a = hill.landAt(s - w / 2), b = hill.landAt(s + w / 2);
  const hw = hillHalfWidth(hill, s) - 1.2, lift = 0.036;
  const pos = [], idx = [];
  const n = Math.max(1, Math.floor((2 * hw + gap) / (dash + gap)));
  const z0 = -((n * dash + (n - 1) * gap) / 2);
  for (let i = 0; i < n; i++) {
    const za = z0 + i * (dash + gap), zb = za + dash, k = i * 4;
    pos.push(a.x, a.y + lift, za, a.x, a.y + lift, zb, b.x, b.y + lift, za, b.x, b.y + lift, zb);
    idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(emissive), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 }));
}

/* =====================================================================
   Gradnja sveta
   ===================================================================== */
/**
 * @param {Object} hill zgrajena skakalnica (hill.js)
 * @param {Object} q nastavitve kakovosti (scene.js QUALITY)
 * @returns {{group:THREE.Group, recordLine:Function, hillRecordLine:Function, gateBars:THREE.Object3D[], setGate:Function, terrainAt:Function, crowdAnchor:THREE.Vector3}}
 */
export function buildWorld(hill, q, { crowdFlag = null } = {}) {
  const T = hill.def.theme, TV = T.slog === 'tv';   // TV: slog nočnega prenosa (tv-slog.js)
  const seed = hill.id.length * 7 + 3;
  const group = new THREE.Group();
  const terrainAt = makeTerrainFn(hill, seed);
  const sn = snow(q.detail >= 2 ? 512 : 256, q.detail >= 2);
  const endX = hill.land[hill.land.length - 1][1];

  /* ---------------- drevesa: mesta najprej, da so pod njimi temnejša tla */
  const obmocje = { x0: hill.top.x - 160, x1: endX + 260, z0: -240, z1: 220 };
  const rob = x => (x >= 0 ? hillHalfWidth(hill, hill.groundAt(Math.min(x, endX)).s) : 4);
  const prosto = (x, z) => {
    const d = Math.abs(z) - rob(x);
    if (z > 0 && z < 70) return 0;                                                       // pred kamero ni dreves
    if (d < (x < 20 ? 14 : 13)) return 0;
    if (x > hill.def.landing.lArc * 0.75 && x < endX + 40 && z < 0 && d < 24) return 0;    // tribuna
    if (T.env === 'jezero' && x > endX + 30 && z > -120 && z < 140) return 0;            // jezero
    if (T.town && x > endX + 34) return 0.12;                                            // mesto
    if (z < 0 && Math.abs(x - hill.landAt(hill.k * 0.52).x) < 10 && d < 27) return 0;       // sodniški stolp
    return d < 24 && !TV ? 0.45 : 1;
  };
  const drevesa = T.trees === 0 ? [] : mestaDreves({ T, seed, decor: q.decor, obmocje: { ...obmocje, x0: obmocje.x0 + 10, z0: -232, z1: 200 }, prosto, visina: terrainAt, fbm });

  /* ---------------- teren */
  {
    const { x0, x1, z0, z1 } = obmocje;
    const st = q.detail >= 2 ? 2.5 : q.detail >= 1 ? 3.5 : 5;
    const nx = Math.ceil((x1 - x0) / st), nz = Math.ceil((z1 - z0) / st);
    const pos = new Float32Array((nx + 1) * (nz + 1) * 3), uv = new Float32Array((nx + 1) * (nz + 1) * 2), col = new Float32Array((nx + 1) * (nz + 1) * 3);
    // senca dreves na tleh: pod krošnjo in v smeri od sonca
    const tema = new Float32Array((nx + 1) * (nz + 1)), az0 = T.sky.sun[0] * Math.PI / 180, sx = -Math.sin(az0), sz = Math.cos(az0), dolg = Math.min(2.2, 1 / Math.tan(Math.max(18, T.sky.sun[1]) * Math.PI / 180));
    for (const d of drevesa) for (const [t, moc] of [[0, 0.4], [0.35, 0.3], [0.75, 0.2]]) {
      const x = d.x + sx * d.h * t * dolg, z = d.z + sz * d.h * t * dolg, r = d.h * 0.22 * (1 - t * 0.6) + 1.2;
      const i0 = Math.max(0, Math.ceil((x - r - x0) / st)), i1 = Math.min(nx, Math.floor((x + r - x0) / st)), j0 = Math.max(0, Math.ceil((z - r - z0) / st)), j1 = Math.min(nz, Math.floor((z + r - z0) / st));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const f = 1 - Math.hypot(x0 + i * st - x, z0 + j * st - z) / r; if (f > 0) tema[j * (nx + 1) + i] = Math.min(0.62, tema[j * (nx + 1) + i] + moc * f); }
    }
    const sencna = new THREE.Color(T.terrain ? '#6b5a48' : '#5f7cab');
    const rock = new THREE.Color(T.rock || '#8b8f9c'), white = new THREE.Color(T.terrain || '#ffffff'), grass = new THREE.Color('#6f9a4a'), tmp = new THREE.Color();
    let p = 0;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + i * st, z = z0 + j * st, y = terrainAt(x, z);
      pos[p * 3] = x; pos[p * 3 + 1] = y; pos[p * 3 + 2] = z;
      uv[p * 2] = x / 6; uv[p * 2 + 1] = z / 6;
      const r = Math.max(0, fbm(x * 0.05, z * 0.05, 31, 3) - 0.62) * 3 * Math.min(1, Math.abs(z) / 60);
      tmp.copy(white).lerp(rock, Math.min(0.7, r));
      if (T.spring) { const gr = Math.max(0, fbm(x * 0.02 + 7, z * 0.02, 37, 3) - 0.48) * 4 * Math.min(1, Math.max(0, Math.abs(z) - 30) / 40); tmp.lerp(grass, Math.min(0.85, gr)); }
      if (!T.terrain) tmp.multiplyScalar(0.93 + 0.1 * fbm(x * 0.03 + 4, z * 0.03, 43, 3));
      tmp.lerp(sencna, tema[p]);
      if (TV) tmp.multiplyScalar(svetloba(x, Math.max(0, Math.abs(z) - rob(x))));
      col[p * 3] = tmp.r; col[p * 3 + 1] = tmp.g; col[p * 3 + 2] = tmp.b;
      p++;
    }
    const idx = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = snezniMaterial({ color: T.terrain ? '#ffffff' : '#f4f8ff', vertexColors: true, map: T.terrain ? null : sn.map, normalMap: sn.normalMap, roughnessMap: sn.roughnessMap, roughness: 1, normalScale: new THREE.Vector2(0.6, 0.6) }, { blescice: !T.terrain && q.detail >= 1 });
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.name = 'terrain';
    group.add(mesh);
  }

  /* ---------------- doskočišče (zbit sneg) */
  const landPts = [];
  for (let s = 0; s <= hill.endS + 25; s += q.detail >= 1 ? 0.75 : 1.5) { const p = hill.landAt(s); landPts.push({ x: p.x, y: p.y + 0.02, s }); }
  {
    const g = ribbon(landPts, p => hillHalfWidth(hill, p.s), { uvScale: 0.8 });
    const m = snezniMaterial({ color: TV ? '#cfe3ff' : '#dfe8f4', ...ratrak(), roughness: 0.9, normalScale: new THREE.Vector2(0.9, 0.9), envMapIntensity: 0.7 }, { blescice: q.detail >= 1 });
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.name = 'landing';
    group.add(mesh);
    if (q.detail >= 1) group.add(stareSledi(hill, seed, Math.round((hill.k < 40 ? 6 : 14) * q.decor)));
    // smrečje ob robovih doskočišča (zelene črtice za občutek globine, kot na pravih skakalnicah)
    if (!TV) {
      const dash = new THREE.InstancedMesh(vejica(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true }), Math.ceil((hill.endS + 20) / 2) * 2 + 4);
      const mtx = new THREE.Matrix4(), qn = new THREE.Quaternion(), ax = new V3(0, 0, 1), sc = new V3(1, 1, 1), ps = new V3();
      let k = 0;
      for (let s = 2; s < hill.endS + 15; s += 2) {
        const p = hill.landAt(s), hw = hillHalfWidth(hill, s);
        qn.setFromAxisAngle(ax, -p.theta);
        for (const side of [-1, 1]) { ps.set(p.x, p.y + 0.04, side * (hw - 0.5)); mtx.compose(ps, qn, sc); dash.setMatrixAt(k++, mtx); }
      }
      dash.count = k; dash.receiveShadow = true; group.add(dash);
    }
    // robova (nizek snežni nasip)
    for (const side of [-1, 1]) {
      const pos = [], idx = [];
      landPts.forEach((p, i) => {
        const w = hillHalfWidth(hill, p.s);
        pos.push(p.x, p.y, side * w, p.x, p.y + 0.45, side * (w + 0.4), p.x, terrainAt(p.x, side * (w + 2.2)) + 0.1, side * (w + 2.2));
        if (i) { const a = (i - 1) * 3, b = i * 3; idx.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2); }
      });
      const bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex(side > 0 ? idx : idx.map((_, i, a) => a[i - (i % 3) + (2 - (i % 3))])); bg.computeVertexNormals();
      const be = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ color: TV ? '#b4cbe8' : '#eef4fb', roughness: 0.95, side: THREE.DoubleSide }));
      be.receiveShadow = true; group.add(be);
    }
  }

  /* ---------------- črte daljave, K, HS, številke */
  const lines = new THREE.Group(); lines.name = 'lines';
  const s0 = Math.ceil(hill.k * 0.45 / 5) * 5;
  for (let s = s0; !TV && s <= hill.hs + 15; s += 5) {
    if (Math.abs(s - hill.k) < 0.01 || Math.abs(s - hill.hs) < 0.01 || s === Math.round(hill.def.landing.pArc * 0.85)) continue;
    // vsakih 5 m črtkana črta čez doskočišče (vsakih 10 m debelejša in temnejša) — vidna tudi od daleč
    lines.add(dashedLineAt(hill, s, s % 10 === 0 ? 0.5 : 0.35, s % 10 === 0 ? '#0f2f8f' : '#2a4fb8', 1.0, s % 10 === 0 ? { dash: 1.8, gap: 0.8 } : { dash: 1.1, gap: 1.1 }));
    if (s % 10 === 0) {
      const p = hill.landAt(s), hw = hillHalfWidth(hill, s);
      for (const side of [1, -1]) {
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshBasicMaterial({ map: label(String(s), { color: '#ffffff', bg: '#1d3b7a' }), toneMapped: false }));
        pl.position.set(p.x, p.y + 0.9, side * (hw + 0.9));
        if (side < 0) pl.rotation.y = 0; else pl.rotation.y = 0;
        lines.add(pl);
      }
    }
  }
  // P-točka (začetek doskočišča), K-točka in HS: debele črte čez celo doskočišče, oznake in količki na obeh straneh
  const P_S = Math.round(hill.def.landing.pArc * 0.85);
  if (TV) lines.add(buildOznake(hill, { polSirina: hillHalfWidth, teren: terrainAt, P_S, q }));
  const MARKS = TV ? [] : [[P_S, 'P ' + P_S, '#1fb86b'], [hill.k, 'K ' + hill.k, '#e3263a'], [hill.hs, 'HS ' + hill.hs, '#2f6bff']];
  for (const [s, , colr] of MARKS) {
    lines.add(lineAt(hill, s, s === P_S ? 0.4 : 0.9, colr, 2.0));
    // K in HS: še črtkani spremljevalni črti 1,5 m pred in za — debela »vrata«, ki jih vidiš že iz zraka
    if (s !== P_S) for (const d of [-1.5, 1.5]) lines.add(dashedLineAt(hill, s + d, 0.3, colr, 1.6, { dash: 0.9, gap: 0.7 }));
  }
  const poleG = new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6); poleG.translate(0, 1.3, 0);
  for (const [s, txt, colr] of MARKS) {
    const p = hill.landAt(s), hw = hillHalfWidth(hill, s);
    for (const side of [1, -1]) {
      const z = side * (hw + 1.1);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.4), new THREE.MeshBasicMaterial({ map: label(txt, { color: '#ffffff', bg: colr, w: 192 }), toneMapped: false, side: THREE.DoubleSide }));
      pl.position.set(p.x, p.y + 2.1, z);
      lines.add(pl);
      const pole = new THREE.Mesh(poleG, new THREE.MeshStandardMaterial({ color: colr, emissive: colr, emissiveIntensity: 0.4 }));
      pole.position.set(p.x - 1.9, p.y, z); pole.castShadow = true;
      lines.add(pole);
    }
  }
  // barvna pasova ob robovih: P → K zelen, K → HS rdeč, za HS moder (območje pristanka na prvi pogled)
  for (const [s0, s1, colr] of TV ? [] : [[P_S, hill.k, '#1fb86b'], [hill.k, hill.hs, '#e3263a'], [hill.hs, hill.hs + 12, '#2f6bff']]) {
    for (const side of [-1, 1]) {
      const pos = [], idx = [];
      let i = 0;
      for (let s = s0; s <= s1 + 1e-6; s += 1) {
        const p = hill.landAt(s), hw = hillHalfWidth(hill, s);
        pos.push(p.x, p.y + 0.045, side * (hw - 0.15), p.x, p.y + 0.045, side * (hw - 1.05));
        if (i) { const k = (i - 1) * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
        i++;
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      lines.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(colr).multiplyScalar(1.3), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 })));
    }
  }
  group.add(lines);
  let recLine = null;
  const recordLine = s => {
    if (recLine) { lines.remove(recLine); recLine.geometry.dispose(); recLine.material.dispose(); recLine = null; }
    if (s && s > 5) { recLine = lineAt(hill, s, 0.45, '#2bff7a', 2.2, 0.85); recLine.renderOrder = 2; lines.add(recLine); }
  };
  // rekord skakalnice (pravi ali najdaljši na lestvici): zlata črta čez celo širino
  let hrLine = null;
  const hillRecordLine = s => {
    if (hrLine) { lines.remove(hrLine); hrLine.geometry.dispose(); hrLine.material.dispose(); hrLine = null; }
    if (s && s > 5) { hrLine = lineAt(hill, s, 0.6, '#ffc21a', 2.6, 0.95); hrLine.renderOrder = 3; lines.add(hrLine); }
  };

  /* ---------------- zalet: smučina, krov, ograja, stopnice, konstrukcija */
  const inPts = [];
  for (let d = 0; d <= hill.inrunLen; d += 0.5) { const p = hill.inrunAt(d); inPts.push({ x: p.x, y: p.y, s: d, th: p.theta }); }
  {
    const tex = inrunTrack(); tex.repeat.set(1, 1);
    const tg = ribbon(inPts.map(p => ({ ...p, y: p.y + 0.01 })), () => 0.75);
    const trackM = new THREE.MeshStandardMaterial({ color: '#f2f6fb', map: tex, roughness: 0.55, metalness: 0.0, envMapIntensity: 0.5 });
    const track = new THREE.Mesh(tg, trackM); track.receiveShadow = true; group.add(track);
    if (TV) group.add(buildRampa(hill, inPts, terrainAt, q));
    // krov: zaprt kvader (zgoraj, ob straneh, spodaj) vzdolž zaleta
    if (!TV) {
      const W = 2.4, Dp = 0.6, pos = [], idx = [];
      inPts.forEach((p, i) => {
        const y0 = p.y - 0.02, y1 = p.y - Dp;
        // 0: zgoraj −z, 1: zgoraj +z, 2: spodaj +z, 3: spodaj −z
        pos.push(p.x, y0, -W, p.x, y0, W, p.x, y1, W, p.x, y1, -W);
        if (i) {
          const o = (i - 1) * 4, n = i * 4;
          const quad = (a0, a1) => idx.push(o + a0, n + a0, o + a1, o + a1, n + a0, n + a1);
          quad(1, 0); quad(2, 1); quad(0, 3); quad(3, 2);
        }
      });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const dMesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#59606c', roughness: 0.75, metalness: 0.35, side: THREE.DoubleSide }));
      dMesh.castShadow = true; dMesh.receiveShadow = true; group.add(dMesh);
    }
    if (!TV) {
    // ograji: nizka ob smučini (±1,15) in višja na robu krova (±2,35)
    const railM = new THREE.MeshStandardMaterial({ color: '#d9dde3', roughness: 0.35, metalness: 0.8 });
    const RAILS = [[-1.15, 0.55], [1.15, 0.55], [-2.35, 0.95], [2.35, 0.95]];
    for (const [z, h] of RAILS) {
      const pts = inPts.map(p => new V3(p.x, p.y + h, z));
      const curve = new THREE.CatmullRomCurve3(pts.filter((_, i) => i % 4 === 0));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, 0.035, 5, false), railM);
      tube.castShadow = true; group.add(tube);
    }
    const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 1, 0.05), railM, (Math.ceil(inPts.length / 6) + 1) * RAILS.length);
    let k = 0; const mtx = new THREE.Matrix4(), sc1 = new V3(), q1 = new THREE.Quaternion(), p1 = new V3();
    for (let i = 0; i < inPts.length; i += 6) for (const [z, h] of RAILS) { p1.set(inPts[i].x, inPts[i].y + h / 2, z); sc1.set(1, h, 1); mtx.compose(p1, q1, sc1); posts.setMatrixAt(k++, mtx); }
    posts.count = k; group.add(posts);
    // stopnice na krovu ob smučini (bližnja stran, med ograjama)
    const stepM = new THREE.MeshStandardMaterial({ color: '#7a828e', roughness: 0.6, metalness: 0.6 });
    const steps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.16, 0.9), stepM, inPts.length);
    k = 0;
    for (let i = 4; i < inPts.length; i++) { const p = inPts[i]; if (p.th < 0.3) continue; mtx.makeTranslation(p.x, p.y + 0.06, 1.75); steps.setMatrixAt(k++, mtx); }
    steps.count = k; steps.castShadow = true; steps.receiveShadow = true; group.add(steps);
    // jeklena konstrukcija: stebri in diagonale (rešetka)
    const steel = new THREE.MeshStandardMaterial({ color: '#8a929e', roughness: 0.4, metalness: 0.85 });
    const beams = [];
    for (let i = 10; i < inPts.length; i += 10) {
      const p = inPts[i];
      for (const z of [-2, 2]) {
        const yb = terrainAt(p.x, z);
        if (p.y - 0.6 - yb > 0.5) beams.push([new V3(p.x, yb, z), new V3(p.x, p.y - 0.6, z), 0.16]);
      }
      if (i + 10 < inPts.length) {
        const n = inPts[i + 10];
        for (const z of [-2, 2]) {
          const yb = Math.max(terrainAt(p.x, z), terrainAt(n.x, z));
          const top = Math.min(p.y, n.y) - 0.6;
          if (top - yb > 3) {
            beams.push([new V3(p.x, yb + 0.5, z), new V3(n.x, top, z), 0.07]);
            beams.push([new V3(n.x, yb + 0.5, z), new V3(p.x, top, z), 0.07]);
          }
        }
        const yb = terrainAt(p.x, 0);
        for (let y = yb + 4; y < p.y - 2; y += 4) beams.push([new V3(p.x, y, -2), new V3(p.x, y, 2), 0.06]);
      }
    }
    const beamMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), steel, beams.length);
    const up = new V3(0, 1, 0), dir = new V3(), quat = new THREE.Quaternion(), sc = new V3(), mid = new V3();
    beams.forEach(([a, b, t], i) => {
      dir.subVectors(b, a); const len = dir.length(); dir.normalize();
      quat.setFromUnitVectors(up, dir); sc.set(t, len, t); mid.addVectors(a, b).multiplyScalar(0.5);
      mtx.compose(mid, quat, sc); beamMesh.setMatrixAt(i, mtx);
    });
    beamMesh.castShadow = true; group.add(beamMesh);
    }
    // greda in štartna hiška na vrhu
    const top = hill.top;
    if (!TV) group.add(hiska(top, !T.spring && !T.terrain));
    // drog z zastavo nad štartno hiško: država prave skakalnice, Luna (brez vetra: na prečki, ne plapola), sicer MINI GAMES
    {
      const moon = !!hill.def.physics?.noAir;
      const code = moon ? 'MOON' : hill.def.real?.country || 'MG';
      const FW = 4.2, FH = 2.8, PH = 9;
      const px = top.x - 3.6, py = top.y + (TV ? 7.3 : 3.3), pz = -2.6;
      const poleM = new THREE.MeshStandardMaterial({ color: '#d9dde3', metalness: 0.8, roughness: 0.35 });
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, PH, 8), poleM);
      pole.position.set(px, py + PH / 2, pz); pole.castShadow = true; group.add(pole);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: '#e8c341', metalness: 0.9, roughness: 0.25 }));
      knob.position.set(px, py + PH + 0.1, pz); group.add(knob);
      const fg = new THREE.PlaneGeometry(FW, FH, 16, 8); fg.translate(FW / 2 + 0.08, -FH / 2, 0);
      const fm = new THREE.MeshStandardMaterial({ map: countryFlag(code), side: THREE.DoubleSide, roughness: 0.75 });
      if (!moon) {
        fm.onBeforeCompile = sh => {
          sh.uniforms.uTime = WAVE.uTime;
          sh.vertexShader = sh.vertexShader.replace('void main() {', 'uniform float uTime;\nvoid main() {')
            .replace('#include <begin_vertex>', `#include <begin_vertex>
              float k = clamp(position.x / ${FW.toFixed(1)}, 0.0, 1.0);
              transformed.z += (sin(position.x * 1.9 - uTime * 4.2) * 0.32 + sin(position.x * 3.7 - uTime * 6.3 + position.y) * 0.1) * k;
              transformed.y += sin(position.x * 1.3 - uTime * 3.1) * 0.12 * k * k;`);
        };
        fm.customProgramCacheKey = () => 'bigflag';
      } else {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, FW + 0.2, 6), poleM);
        bar.rotation.z = Math.PI / 2; bar.position.set(px + FW / 2 + 0.08, py + PH - 0.05, pz); group.add(bar);
      }
      const fl = new THREE.Mesh(fg, fm);
      fl.position.set(px, py + PH - 0.08, pz); fl.castShadow = true;
      group.add(fl);
    }
    // kabina trenerjev ob mizi
    if (!TV) {
    const cab = new THREE.Group();
    const cb = new THREE.Mesh(new THREE.BoxGeometry(4, 2.4, 3), new THREE.MeshStandardMaterial({ color: '#e8edf3', roughness: 0.4, metalness: 0.2 }));
    cb.castShadow = true; cab.add(cb);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1), new THREE.MeshStandardMaterial({ color: '#1b2a3a', roughness: 0.05, metalness: 0.9, envMapIntensity: 2 }));
    win.position.set(0, 0.3, 1.51); cab.add(win);
    cab.position.set(6, terrainAt(6, -hillHalfWidth(hill, 6) - 5) + 1.2, -hillHalfWidth(hill, 6) - 5);
    group.add(cab);
    }
  }

  /* ---------------- zaletna mesta: le prečka izbranega mesta (za skakalcem) + oštevilčene oznake ob ograji */
  const gateBars = [];
  const markers = [];
  {
    for (let gi = 1; gi <= hill.def.gates.count; gi++) {
      const p = hill.inrunAt(hill.gateD(gi));
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.26), new THREE.MeshBasicMaterial({ map: label(String(gi), { color: '#ffffff', bg: '#2b3140', w: 96, h: 64, font: 'bold 46px system-ui, sans-serif' }), toneMapped: false, side: THREE.DoubleSide }));
      m.position.set(p.x, p.y + (TV ? 1.12 : 0.72), TV ? -3.14 : -1.17);
      m.userData.base = m.material;
      m.userData.active = new THREE.MeshBasicMaterial({ map: label(String(gi), { color: '#14141e', bg: '#ffd23f', w: 96, h: 64, font: 'bold 46px system-ui, sans-serif' }), toneMapped: false, side: THREE.DoubleSide });
      group.add(m); markers.push(m);
    }
  }
  const gateBar = new THREE.Group();
  {
    const bm = new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ffb000', emissiveIntensity: 0.5, roughness: 0.4, metalness: 0.4 });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.3, 8), bm); bar.rotation.x = Math.PI / 2; bar.position.y = 0.38;
    gateBar.add(bar);
    for (const z of [-1.15, 1.15]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.4, 0.06), bm); st.position.set(0, 0.2, z); gateBar.add(st); }
    if (TV) gateBar.add(tablaMesta());
    bar.castShadow = true; group.add(gateBar); gateBars.push(gateBar);
  }
  const setGate = g => {
    const p = hill.inrunAt(hill.gateD(g) + 0.45);   // prečka je za skakalcem (višje po zaletu)
    gateBar.position.set(p.x, p.y, 0); gateBar.rotation.set(0, 0, -p.theta);
    markers.forEach((m, i) => { m.material = i === g - 1 ? m.userData.active : m.userData.base; });
  };

  /* ---------------- iztečišče: ograja in reklamni panoji */
  if (!TV) {
    const sA = hill.def.landing.lArc - 10, sB = hill.endS + 20;
    const txt = T.boards || ['MINI GAMES'];
    const colors = [['#ff4fd8', '#ffffff'], ['#0f1a3a', '#ffd23f'], ['#1e66ff', '#ffffff'], ['#ffd23f', '#14141e'], ['#39ff88', '#0b1220']];
    let bi = 0;
    for (const side of [1, -1]) {
      for (let s = sA; s < sB; s += 8) {
        const p = hill.landAt(s), p2 = hill.landAt(s + 8);
        const hw = hillHalfWidth(hill, s) + 0.8;
        const len = Math.hypot(p2.x - p.x, p2.y - p.y);
        const [bg, fg] = colors[bi % colors.length];
        const m = new THREE.MeshStandardMaterial({ map: board(txt[bi % txt.length], bg, fg), roughness: 0.5, emissive: '#ffffff', emissiveMap: board(txt[bi % txt.length], bg, fg), emissiveIntensity: 0.25 });
        bi++;
        const pl = new THREE.Mesh(new THREE.BoxGeometry(len - 0.2, 0.9, 0.08), m);
        pl.position.set((p.x + p.x + (p2.x - p.x)) / 2, (p.y + p2.y) / 2 + 0.55, side * hw);
        pl.rotation.z = Math.atan2(p2.y - p.y, p2.x - p.x);
        pl.castShadow = true;
        group.add(pl);
      }
    }
    // mreža ob doskočišču
    const netM = new THREE.MeshStandardMaterial({ color: '#2a5bd7', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
    for (const side of [-1]) {
      const pts = [];
      for (let s = 4; s < sA; s += 2) pts.push({ ...hill.landAt(s), s });
      const pos = [], idx = [];
      pts.forEach((p, i) => { const w = hillHalfWidth(hill, p.s) + 1.6; pos.push(p.x, p.y, side * w, p.x, p.y + 1.6, side * w); if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      group.add(new THREE.Mesh(g, netM));
    }
  }

  /* ---------------- gozd, objekti, publika, gore */
  if (drevesa.length && TV) group.add(...buildSmreke(drevesa, { q, rob }));
  else if (drevesa.length) group.add(...buildGozd(drevesa, { T, q, WAVE, blizu: m => m.z < 0 && Math.abs(m.z) < rob(m.x) + (q.detail >= 2 ? 75 : 40) }));
  const okolje = { T, q, seed, WAVE, crowdFlag, polSirina: hillHalfWidth, teren: terrainAt, endX };
  group.add(buildObjekti(hill, okolje));
  const { group: publika, crowdAnchor } = buildPublika(hill, okolje); group.add(publika);
  if ((T.mountains ?? 1) > 0) group.add(buildGore({ T, seed, detail: q.detail, obmocje, teren: terrainAt, dno: hill.land[hill.land.length - 1][2] }));

  /* ---------------- jezero */
  if (T.env === 'jezero') {
    const lake = new THREE.Mesh(new THREE.CircleGeometry(140, 48), new THREE.MeshStandardMaterial({ color: '#2d6f9e', roughness: 0.06, metalness: 0.1, envMapIntensity: 1.5 }));
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(endX + 150, hill.land[hill.land.length - 1][2] + 0.6, 10);
    lake.receiveShadow = true; group.add(lake);
  }

  /* ---------------- mesto pod skakalnico (prave skakalnice: Innsbruck, Zakopane): hiše za iztekom, zvečer z lučmi */
  if (T.town) {
    group.add(buildMesto(hill, okolje));
  }

  /* ---------------- sneženje */
  let snowPts = null;
  if ((T.snowfall ?? 0) > 0 && q.particles > 0) {
    const N = Math.round(2500 * T.snowfall * q.particles);
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { pos[i * 3] = (hash(i, 51, 1) - 0.5) * 120; pos[i * 3 + 1] = hash(i, 52, 1) * 60; pos[i * 3 + 2] = (hash(i, 53, 1) - 0.5) * 120; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ map: dot(), size: 0.22, transparent: true, depthWrite: false, opacity: 0.85, color: '#ffffff' });
    m.onBeforeCompile = sh => {
      sh.uniforms.uTime = WAVE.uTime;
      sh.vertexShader = sh.vertexShader.replace('void main() {', 'uniform float uTime;\nvoid main() {')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          transformed.y = mod(transformed.y - uTime * 1.6, 60.0) - 20.0;
          transformed.x += sin(uTime * 0.7 + position.z) * 1.5;`);
    };
    m.customProgramCacheKey = () => 'snowfall';
    snowPts = new THREE.Points(g, m); snowPts.frustumCulled = false;
    group.add(snowPts);
  }

  /* ---------------- reflektorji (nočna): drogovi, žarometi, svetlobni stožci v megli */
  if (T.spotlights) {
    const n = T.spotlights;
    const poleM = new THREE.MeshStandardMaterial(TV ? { color: '#6d7884', roughness: 0.8 } : { color: '#3a3f4c', metalness: 0.7, roughness: 0.4 });
    const lampM = new THREE.MeshBasicMaterial({ color: '#fffbe8', toneMapped: false });
    const beamM = new THREE.MeshBasicMaterial({ color: '#d8e4ff', transparent: true, opacity: 0.035, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    for (let i = 0; i < n; i++) {
      const sx = -20 + (hill.def.landing.lArc + 30) * i / Math.max(1, n - 1);
      const p = sx < 0 ? hill.inrunAt(-sx) : hill.landAt(sx);
      const side = i % 2 ? 1 : -1;
      const z = side * (hillHalfWidth(hill, Math.max(0, sx)) + (TV && side > 0 ? 48 : 14));   // v TV slogu bližnji drogovi ne smejo pred kamero
      const base = terrainAt(p.x, z);
      const h = Math.max(18, p.y - base + 22);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, h, 6), poleM); pole.position.set(p.x, base + h / 2, z); group.add(pole);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 0.5), lampM); lamp.position.set(p.x, base + h, z); lamp.lookAt(p.x + 10, p.y, 0); group.add(lamp);
      if (TV) continue;
      // stožec svetlobe od žarometa do doskočišča
      const to = new V3(p.x + 14, p.y - 4, -side * 2), from = new V3(p.x, base + h, z);
      const len = from.distanceTo(to);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(5.5, len, 20, 1, true), beamM);
      cone.position.copy(from).lerp(to, 0.5);
      cone.quaternion.setFromUnitVectors(new V3(0, -1, 0), to.clone().sub(from).normalize());
      group.add(cone);
    }
  }

  /* ---------------- palme (puščava) */
  if (T.palms) {
    const n = Math.max(1, Math.round(150 * T.palms * q.decor)), mesta = [];
    for (let t = 0; mesta.length < n && t < n * 10; t++) {
      const x = hill.top.x - 100 + hash(t, 61, seed) * (endX - hill.top.x + 300), z = -200 + hash(t, 62, seed) * 380;
      if (Math.abs(z) < rob(x) + 14 || (z > 0 && z < 70) || (x > hill.def.landing.lArc * 0.75 && x < endX + 40 && z < 0 && -z < rob(x) + 24)) continue;
      mesta.push({ x, z, y: terrainAt(x, z), h: 7 + hash(t, 63, seed) * 6, a: hash(t, 65, seed) * 6.28, v: hash(t, 64, seed) });
    }
    group.add(buildPalme(mesta, WAVE));
  }

  /* ---------------- Zemlja nad lunarnim obzorjem */
  if (T.earth) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#1d5fb8'; x.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 40; i++) { x.fillStyle = i % 3 ? '#3f8f4a' : '#c9b27a'; x.beginPath(); x.ellipse(hash(i, 71, 3) * 256, 20 + hash(i, 72, 3) * 88, 8 + hash(i, 73, 3) * 26, 5 + hash(i, 74, 3) * 14, hash(i, 75, 3) * 3, 0, 6.3); x.fill(); }
    x.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 30; i++) { x.beginPath(); x.ellipse(hash(i, 76, 3) * 256, hash(i, 77, 3) * 128, 12 + hash(i, 78, 3) * 30, 3 + hash(i, 79, 3) * 6, 0, 0, 6.3); x.fill(); }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const earth = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), new THREE.MeshBasicMaterial({ map: tex, fog: false }));
    earth.position.set(hill.top.x + 500, 520, -1900); earth.rotation.set(0.3, 1.2, 0.2);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(97, 32, 16), new THREE.MeshBasicMaterial({ color: '#6fb6ff', transparent: true, opacity: 0.25, side: THREE.BackSide, fog: false, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.position.copy(earth.position);
    group.add(earth, halo);
  }

  return { group, recordLine, hillRecordLine, gateBars, setGate, terrainAt, crowdAnchor, snowPts, lines };
}
