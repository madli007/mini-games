/* =====================================================================
   MOTORIST — scenery.js: teren proge (ekstrudiran profil), objekti, zastavice in table. Okolica za progo je v okolica.js.
   ===================================================================== */
import * as THREE from 'three';
import { surfaceMaterial, glow, withWave } from '../krogla/render/materials.js';
import { hazardStripes } from '../krogla/render/textures.js';
import { talniMaterial } from '../krogla/render/tla.js';
import { partsOf, linePoints, groundY, killY } from './track.js';

const Z0 = -4, Z1 = 2;            // globina proge (6 m), motor vozi pri z = 0

/* ------------------------------------------------------------ teren */

/** Trak med dvema točkama v smeri z. */
function ribbon(pts, za, zb, uvScale) {
  const pos = [], uv = [];
  let s = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], l = Math.hypot(x1 - x0, y1 - y0);
    const q = [[x0, y0, zb, s], [x1, y1, zb, s + l], [x1, y1, za, s + l], [x0, y0, zb, s], [x1, y1, za, s + l], [x0, y0, za, s]];
    for (const [x, y, z, u] of q) { pos.push(x, y, z); uv.push(u / uvScale, z / uvScale); }
    s += l;
  }
  return geo(pos, uv);
}
function geo(pos, uv) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
/** Sprednja stena od črte do dna (dno(x)). */
function face(pts, bottom, z, uvScale) {
  const pos = [], uv = [], gl = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    if (x1 - x0 < 1e-4) continue;
    const b0 = bottom(x0, y0), b1 = bottom(x1, y1);
    for (const [x, y] of [[x0, b0], [x1, b1], [x1, y1], [x0, b0], [x1, y1], [x0, y0]]) { pos.push(x, y, z); uv.push(x / uvScale, y / uvScale); gl.push((x === x0 ? y0 : y1) - y); }
  }
  const g = geo(pos, uv);
  g.setAttribute('aGlob', new THREE.Float32BufferAttribute(gl, 1));      // globina pod vozno črto (za prerez zemlje)
  return g;
}

export function buildTerrain(T, lk, parent, q) {
  const low = killY(T) - 5, neon = T.theme === 'neon';
  const top = lk.steza ? talniMaterial(lk.steza, null, q.detail > 0) : surfaceMaterial(lk.top, { color: lk.topTint, emissive: neon ? '#7a4dff' : null, emissiveIntensity: 1.3 });
  const side = surfaceMaterial(lk.side, { color: lk.sideTint, emissive: neon ? '#4de1ff' : null, emissiveIntensity: 0.8 });
  const stena = lk.stena ? talniMaterial({ ...lk.stena, stena: true }, null, q.detail > 0) : side;
  const edge = neon ? glow(lk.edge, 2.2) : new THREE.MeshStandardMaterial({ color: lk.edge, roughness: 0.6, emissive: lk.edge, emissiveIntensity: 0.18 });
  const ice = surfaceMaterial('ice', { color: '#d8f2ff' });
  const belts = [];
  const add = (g, m, shadow = true) => { const k = new THREE.Mesh(g, m); k.receiveShadow = shadow; parent.add(k); return k; };
  for (const part of partsOf(T)) {
    const pts = linePoints(part), f = pts[0], l = pts[pts.length - 1];
    const bottom = part.thick ? (x, y) => y - part.thick : () => low;
    const topMesh = add(ribbon(part.thick ? pts : [[f[0], low], ...pts, [l[0], low]], Z0, Z1, 3), top);
    if (part.thick && T.forks?.length) topMesh.castShadow = q.shadows;     // zgornja pot razcepa meče senco na spodnjo
    if (part.thick) { add(ribbon([...pts].reverse().map(p => [p[0], p[1] - part.thick]), Z0, Z1, 3), side); for (const [p, s] of [[f, 1], [l, -1]]) add(ribbon(s > 0 ? [[p[0], p[1] - part.thick], p] : [p, [p[0], p[1] - part.thick]], Z0, Z1, 3), side); }
    add(face(pts, bottom, Z1, 4), stena);
    // poudarjen rob vozne črte: spredaj in tik ob motorju
    add(face(pts.map(p => [p[0], p[1] + 0.015]), (x, y) => y - 0.14, Z1 + 0.012, 1), edge, false);
    const line = add(ribbon(pts.map(p => [p[0], p[1] + 0.012]), -0.05, 0.05, 1), edge, false);
    line.visible = neon;
    for (const z of part.zones || []) {
      const cut = clip(pts, z.from, z.to);
      if (cut.length < 2) continue;
      if (z.surface === 'ice') {
        add(ribbon(cut.map(p => [p[0], p[1] + 0.015]), Z0 + 0.1, Z1 - 0.02, 4), ice);
        add(face(cut, (x, y) => y - 0.32, Z1 + 0.02, 4), ice);
      } else {
        const m = surfaceMaterial('conveyor', { emissive: '#ffb030', emissiveIntensity: 0.9 });
        for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) if (m[k]) { m[k] = m[k].clone(); m[k].userData = {}; m[k].needsUpdate = true; m[k].rotation = z.speed > 0 ? -Math.PI / 2 : Math.PI / 2; }
        add(ribbon(cut.map(p => [p[0], p[1] + 0.02]), -1.6, 1.4, 3), m);
        belts.push({ m, speed: z.speed });
      }
    }
  }
  return {
    update(t) { for (const b of belts) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) if (b.m[k]) b.m[k].offset.x = -(t * b.speed / 3) % 1; },
    dispose() { for (const b of belts) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) b.m[k]?.dispose(); },
  };
}
function clip(pts, a, b) {
  const out = [], at = x => { for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1]; if (x >= x0 && x <= x1 && x1 > x0) return [x, y0 + (y1 - y0) * (x - x0) / (x1 - x0)]; } return null; };
  const p = at(a), r = at(b);
  if (p) out.push(p);
  for (const k of pts) if (k[0] > a && k[0] < b) out.push(k);
  if (r) out.push(r);
  return out;
}

/* ------------------------------------------------------------ objekti */

export function buildObjectViews(T, lk, parent, q) {
  const wood = surfaceMaterial('wood'), metal = surfaceMaterial('metal', { color: '#dfe3ea' }), stone = surfaceMaterial(lk.side, { color: lk.sideTint });
  const red = new THREE.MeshStandardMaterial({ color: '#e0342c', roughness: 0.45, metalness: 0.3 }), yellow = new THREE.MeshStandardMaterial({ color: '#ffc400', roughness: 0.5, metalness: 0.2 });
  const dark = new THREE.MeshStandardMaterial({ color: '#30323c', roughness: 0.5, metalness: 0.6 });
  const stripes = new THREE.MeshStandardMaterial({ map: hazardStripes(), roughness: 0.6 });
  const D = 2.4;
  const mesh = (g, m, p = parent) => { const k = new THREE.Mesh(g, m); k.castShadow = k.receiveShadow = q.shadows; p.add(k); return k; };
  const box = (w, h, d, m, p) => mesh(new THREE.BoxGeometry(w, h, d), m, p);
  const cyl = (r, len, m, p) => { const k = mesh(new THREE.CylinderGeometry(r, r, len, 24), m, p); k.rotation.x = Math.PI / 2; return k; };
  const solid = { block: T.theme === 'gradbisce' ? yellow : T.theme === 'tovarna' ? metal : stone, pipe: ['gradbisce', 'tovarna', 'neon'].includes(T.theme) };
  const views = (T.objects || []).map(def => {
    const g = new THREE.Group(); parent.add(g);
    switch (def.type) {
      case 'block': box(def.w, def.h, D + 0.8, solid.block, g); box(def.w + 0.04, 0.07, D + 0.84, stripes, g).position.y = def.h / 2 - 0.03; break;
      case 'ramp': {
        const w = def.w / 2, s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo((def.dir || 1) > 0 ? w : -w, def.h); s.closePath();
        const e = new THREE.ExtrudeGeometry(s, { depth: D, bevelEnabled: false }); e.translate(0, 0, -D / 2); mesh(e, wood, g); break;
      }
      case 'crate': {
        box(def.w, def.h, Math.max(0.9, def.w), wood, g);
        for (const s of [-1, 1]) box(def.w + 0.03, 0.06, Math.max(0.9, def.w) + 0.04, dark, g).position.y = s * (def.h / 2 - 0.06);
        break;
      }
      case 'log': {
        cyl(def.r, D, solid.pipe ? metal : wood, g);
        for (const s of [-1, 1]) { const c = cyl(def.r * 0.82, 0.03, solid.pipe ? dark : yellowish(), g); c.position.z = s * (D / 2 + 0.01); }
        box(def.r * 1.5, 0.05, D + 0.06, solid.pipe ? yellow : dark, g).visible = solid.pipe;
        break;
      }
      case 'seesaw': box(def.len, 0.18, D, wood, g); for (const s of [-1, 1]) box(0.3, 0.2, D + 0.04, stripes, g).position.x = s * (def.len / 2 - 0.15); break;
      case 'barrel': { const r = def.r || 0.42; cyl(r, 1.2, red, g); for (const z of [-0.4, 0, 0.4]) { const k = cyl(r + 0.015, 0.06, dark, g); k.position.z = z; } const w = box(0.5, 0.18, 0.02, stripes, g); w.position.z = 0.62; break; }
      case 'lift': { box(def.w, def.h || 0.4, D + 1.2, metal, g); box(def.w + 0.02, 0.1, D + 1.24, stripes, g).position.y = (def.h || 0.4) / 2 - 0.06; break; }
      case 'bridge': {
        const n = def.n || Math.max(3, Math.round(def.len)), w = def.len / n;
        for (let i = 0; i < n; i++) box(w - 0.03, 0.16, D, wood, g);
        break;
      }
    }
    // negibni podstavki
    if (def.type === 'seesaw') { const h = def.y - (groundY(T, def.x, def.y) ?? def.y - 1); const k = mesh(new THREE.ConeGeometry(0.55, h, 4), dark); k.position.set(def.x, def.y - h / 2, 0); k.rotation.y = Math.PI / 4; }
    if (def.type === 'lift') {
      const p = def.path, len = Math.hypot(p[0], p[1]), k = box(0.16, len + 1.2, 0.16, dark);
      k.position.set(def.x + p[0] / 2, def.y + p[1] / 2, -2.2); k.rotation.z = Math.atan2(-p[0], p[1]);
    }
    return { def, g };
  });
  function yellowish() { return surfaceCut ||= new THREE.MeshStandardMaterial({ color: '#d8b07a', roughness: 0.9 }); }
  return {
    update(W, lead = 0) {
      W.objects.forEach((o, i) => {
        const v = views[i];
        if (o.bodies) { o.bodies.forEach((b, k) => { const c = v.g.children[k], p = b.getPosition(); c.position.set(p.x, p.y, 0); c.rotation.z = b.getAngle(); }); return; }
        v.g.visible = !o.gone;
        if (o.gone) return;
        const p = o.body.getPosition(), s = o.body.getLinearVelocity();
        v.g.position.set(p.x + s.x * lead, p.y + s.y * lead, 0); v.g.rotation.z = o.body.getAngle();
      });
    },
  };
}
let surfaceCut = null;

/* ------------------------------------------------------------ start, kontrolne točke, cilj */

export function buildMarkers(T, parent, q) {
  const pole = new THREE.MeshStandardMaterial({ color: '#e8e8f0', roughness: 0.4, metalness: 0.5 });
  const flag = c => withWave(new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.8, emissive: c, emissiveIntensity: 0.25 }), 0.06);
  const off = flag('#8d93b8'), on = flag('#39ff88');
  const pg = new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), fg = new THREE.PlaneGeometry(1, 0.6, 10, 4);
  const cps = T.checkpoints.map(c => {
    const y = groundY(T, c.x, c.y !== undefined ? c.y + 0.5 : Infinity) ?? 0, g = new THREE.Group();
    g.position.set(c.x, y, -1.4); parent.add(g);
    const p = new THREE.Mesh(pg, pole); p.position.y = 1.3; p.castShadow = q.shadows; g.add(p);
    const f = new THREE.Mesh(fg, off); f.position.set(0.5, 0.7, 0); g.add(f);
    return { f, on: false, h: 0.7 };
  });
  // ciljna vrata s šahovnico
  const fy = groundY(T, T.finish.x) ?? 0, gate = new THREE.Group();
  gate.position.set(T.finish.x, fy, 0); parent.add(gate);
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 32;
  const cx = cv.getContext('2d');
  for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { cx.fillStyle = (i + j) % 2 ? '#111' : '#fff'; cx.fillRect(i * 16, j * 16, 16, 16); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter;
  const chk = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.25 });
  for (const z of [-2.2, 1.7]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.2, 10), pole); p.position.set(0, 2.1, z); p.castShadow = q.shadows; gate.add(p); }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.8, 3.9), chk); beam.position.set(0, 3.9, -0.25); gate.add(beam);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.8), chk); side.position.set(0, 4.6, -2.2); gate.add(side);
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 5.8).rotateX(-Math.PI / 2), chk); mat.position.set(0, 0.02, -1); gate.add(mat);
  const sy = groundY(T, T.start.x) ?? 0, st = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 5.8).rotateX(-Math.PI / 2), chk); st.position.set(T.start.x + 1.3, sy + 0.02, -1); parent.add(st);
  return {
    update(run, dt) { cps.forEach((c, i) => { const o = i <= run.cp; if (o !== c.on) { c.on = o; c.f.material = o ? on : off; } const h = o ? 2.25 : 0.7; c.h += (h - c.h) * Math.min(1, dt * 5); c.f.position.y = c.h; }); },
    dispose() { tex.dispose(); off.dispose(); on.dispose(); },
  };
}

/* ------------------------------------------------------------ razcepi: tabla pred razcepom in senca pod zgornjo potjo */

/** Tabla s potmi (A ↑ / B → / C ↓) iz platna; puščice in črke so narisane v kodi. */
function signTexture(f) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64 + f.routes.length * 92;
  const g = cv.getContext('2d'), n = f.routes.length;
  g.fillStyle = '#1d2430'; g.fillRect(0, 0, cv.width, cv.height);
  g.strokeStyle = '#ffd23f'; g.lineWidth = 12; g.strokeRect(6, 6, cv.width - 12, cv.height - 12);
  g.fillStyle = '#ffd23f'; g.font = 'bold 38px system-ui, sans-serif'; g.textBaseline = 'middle'; g.fillText('RAZCEP', 30, 42);
  f.routes.forEach((r, i) => {
    const y = 64 + i * 92 + 46, cx = 70, a = i === 0 ? -Math.PI / 2 : i === n - 1 ? Math.PI / 2 : 0;
    g.save(); g.translate(cx, y); g.rotate(a);                                     // puščica
    g.fillStyle = ['#5dffa0', '#4de1ff', '#ff9f1c'][i];
    g.beginPath(); g.moveTo(34, 0); g.lineTo(2, -28); g.lineTo(2, -12); g.lineTo(-32, -12); g.lineTo(-32, 12); g.lineTo(2, 12); g.lineTo(2, 28); g.closePath(); g.fill();
    g.restore();
    g.fillStyle = '#ffffff'; g.font = 'bold 60px system-ui, sans-serif'; g.fillText(r.id, 120, y + 2);
    g.font = '36px system-ui, sans-serif'; g.fillStyle = '#dfe6f2'; g.fillText((r.name || '').slice(0, 16), 180, y + 2);
  });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { t, aspect: cv.width / cv.height };
}

export function buildForkSigns(T, parent, q) {
  const tex = [], mats = [];
  const pole = new THREE.MeshStandardMaterial({ color: '#c8ccd6', roughness: 0.5, metalness: 0.6 });
  mats.push(pole);
  for (const f of T.forks || []) {
    const x = f.x0 - 5, y = groundY(T, x) ?? 0, { t, aspect } = signTexture(f), h = 1.7, w = h * aspect;
    tex.push(t);
    const m = new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.55, roughness: 0.8 });
    mats.push(m);
    const g = new THREE.Group(); g.position.set(x, y, -2.6); parent.add(g);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2 + h, 8), pole); p.position.set(s * (w / 2 - 0.2), (2.2 + h) / 2, -0.05); p.castShadow = q.shadows; g.add(p); }
    const board = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); board.position.set(0, 2.2 + h / 2 - 0.1, 0); board.castShadow = q.shadows; g.add(board);
  }
  // mehka senca na spodnji poti pod lebdečimi deli razcepov (deluje tudi brez senc sonca)
  const dark = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.32, depthWrite: false });
  mats.push(dark);
  const inFork = x => (T.forks || []).some(f => x >= f.x0 && x <= f.x1);
  for (const part of partsOf(T)) {
    if (!part.thick) continue;
    const pts = linePoints(part);
    let run = [];
    const flush = () => { if (run.length > 1) { const k = new THREE.Mesh(ribbon(run, Z0 + 0.3, Z1 - 0.3, 3), dark); k.renderOrder = 2; parent.add(k); } run = []; };
    for (let x = pts[0][0]; x <= pts[pts.length - 1][0] + 1e-6; x += 0.5) {
      const top = groundY({ terrain: [part] }, x), below = top === null || !inFork(x) ? null : groundY(T, x, top - part.thick - 0.05);
      if (below === null || top - below > 12) flush(); else run.push([x, below + 0.03]);
    }
    flush();
  }
  return { dispose() { tex.forEach(t => t.dispose()); } };
}
