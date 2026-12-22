/* Optikova hiša (prototip) — scene.js: soba kot maketa iz osnovnih oblik in tekstur na canvasu. Vsak predmet pove, kakšen je skozi
   vsako lečo (lenses.js: solid, inner, decal). Vrne ročaje, ki jih premika game.js. */
import * as THREE from 'three';
import { decal, inner, reg, solid } from './lenses.js';
import { animalCanvas } from './animals.js';
import { handAngles } from '../rules/puzzles.js';

const H = 2.3, WALL = 2.8;                                    // pol sobe, višina sten
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const cyl = (r, h, n = 24, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n);
const disc = (r, h, n = 36) => cyl(r, h, n).rotateX(Math.PI / 2);
const lam = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
const shiny = (color, s = 60) => new THREE.MeshPhongMaterial({ color, shininess: s, specular: 0x998866 });
const glow = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function tex(w, h, draw, mask = false) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  if (!mask) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
/** Ponovljiv šum za risane materiale (samo videz). */
const noise = (n => () => ((n = (n * 16807) % 2147483647) / 2147483647))(4242);

const wood = (base, dark, planks, vertical = false) => tex(512, 512, (c, w, h) => {
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  if (vertical) { c.translate(w, 0); c.rotate(Math.PI / 2); }
  const ph = h / planks;
  for (let i = 0; i < planks; i++) {
    c.fillStyle = `rgba(0,0,0,${noise() * 0.16})`; c.fillRect(0, i * ph, w, ph);
    c.strokeStyle = dark;
    for (let k = 0; k < 9; k++) {
      c.globalAlpha = 0.1 + noise() * 0.18; c.lineWidth = 1 + noise() * 2;
      const y = (i + noise()) * ph; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + noise() * 10 - 5, w * 0.6, y + noise() * 10 - 5, w, y); c.stroke();
    }
    c.globalAlpha = 0.75; c.lineWidth = 3; c.beginPath(); c.moveTo(0, i * ph); c.lineTo(w, i * ph); c.stroke();
    const x = noise() * w; c.beginPath(); c.moveTo(x, i * ph); c.lineTo(x, (i + 1) * ph); c.stroke(); c.globalAlpha = 1;
  }
});
const wallNow = () => tex(1024, 624, (c, w, h) => {
  c.fillStyle = '#6f7f74'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(${noise() > 0.5 ? '40,52,46' : '150,160,140'},${0.02 + noise() * 0.05})`; c.beginPath(); c.ellipse(noise() * w, noise() * h, 20 + noise() * 110, 14 + noise() * 60, noise() * 3, 0, 7); c.fill(); }
  c.strokeStyle = 'rgba(30,35,30,.35)'; c.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) { let x = noise() * w, y = noise() * 90; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 7; k++) c.lineTo(x += noise() * 30 - 15, y += 8 + noise() * 16); c.stroke(); }
});
const wallPast = () => tex(1024, 624, (c, w, h) => {
  c.fillStyle = '#b5713c'; c.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 64) { c.fillStyle = 'rgba(120,58,28,.45)'; c.fillRect(x, 0, 30, h); }
  for (let y = 20; y < h; y += 58) for (let x = 15; x < w; x += 64) {
    c.fillStyle = 'rgba(244,205,130,.6)'; c.beginPath(); c.ellipse(x, y, 6, 13, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(x - 9, y + 8, 4, 9, 0.8, 0, 7); c.fill(); c.beginPath(); c.ellipse(x + 9, y + 8, 4, 9, -0.8, 0, 7); c.fill();
    c.fillStyle = 'rgba(244,205,130,.35)'; c.beginPath(); c.arc(x + 32, y + 29, 5, 0, 7); c.fill();
  }
});
const rug = (a, b, d) => tex(512, 340, (c, w, h) => {
  c.fillStyle = a; c.fillRect(0, 0, w, h); c.strokeStyle = b; c.lineWidth = 12; c.strokeRect(22, 22, w - 44, h - 44);
  c.lineWidth = 4; c.strokeRect(44, 44, w - 88, h - 88); c.fillStyle = d;
  for (let i = 0; i < 5; i++) { const x = 96 + i * 80; c.beginPath(); c.moveTo(x, h / 2 - 70); c.lineTo(x + 34, h / 2); c.lineTo(x, h / 2 + 70); c.lineTo(x - 34, h / 2); c.fill(); }
});
const halo = tex(128, 128, (c, w) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }, true);
const round = tex(128, 128, c => { c.fillStyle = '#fff'; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); }, true);
const print = (() => tex(128, 128, c => {                       // prstni odtis: topla lisa z rebri
  const g = c.createRadialGradient(64, 64, 6, 64, 64, 60); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.beginPath(); c.ellipse(64, 64, 48, 60, 0, 0, 7); c.fill();
  c.globalCompositeOperation = 'destination-out'; c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.5)';
  for (let r = 10; r < 60; r += 11) { c.beginPath(); c.ellipse(64, 72, r * 0.75, r, 0, Math.PI * 1.02, Math.PI * 1.98); c.stroke(); }
}, true))();

const glyphs = (w, h, draw, blur = 0) => tex(w, h, c => {
  c.fillStyle = c.strokeStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (blur) { c.shadowColor = '#fff'; c.shadowBlur = blur; }
  draw(c);
}, true);

/** Kazalca: vrteči skupini okoli središča; kot v smeri urnega kazalca. */
function hands(parent, z, make) {
  const hour = new THREE.Group(), minute = new THREE.Group();
  hour.position.z = z; minute.position.z = z + 0.012;
  make(hour, 0.115, 0.026); make(minute, 0.182, 0.014);
  parent.add(hour, minute);
  return t => { const a = handAngles(t); hour.rotation.z = -a.hour * Math.PI / 180; minute.rotation.z = -a.minute * Math.PI / 180; };
}
const clockFace = (bg, ink, serif) => tex(256, 256, c => {
  c.fillStyle = bg; c.fillRect(0, 0, 256, 256); c.translate(128, 128); c.fillStyle = c.strokeStyle = ink;
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6; c.save(); c.rotate(a); c.lineWidth = i % 3 ? 4 : 8; c.beginPath(); c.moveTo(0, -118); c.lineTo(0, i % 3 ? -104 : -100); c.stroke(); c.restore();
    c.font = `bold ${i % 3 ? 21 : 29}px ${serif ? 'Georgia,serif' : 'Arial,sans-serif'}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(i || 12, Math.sin(a) * 84, -Math.cos(a) * 84 + 1);
  }
});

export const CLOCKS = [[-0.36, 0.31], [0.36, 0.31], [0, -0.33]];
const CLOCK_AT = [-0.98, 1.62], SAFE_AT = [1.2, 1.5];
export const keyPos = k => [((k % 3) - 1) * 0.16, 0.09 - (Math.floor(k / 3) - 1) * 0.16];
export const wheelX = i => (i - 1.5) * 0.185;

export function buildScene(data) {
  const scene = new THREE.Scene(), S = { scene, spots: [], wheels: [], lamps: [], sparkles: [] };
  const M = {
    dark: lam('#4a2f1e'), wood: lam('#8a5a36'), brass: shiny('#c79a45'), iron: shiny('#5a6166', 40), steel: lam('#69757b'), ivory: lam('#efe5cc'),
    cloth: lam('#cfc8b8'), black: lam('#1c1a19'), cream: lam('#efe0bd'), red: lam('#8d2f2a'), white: lam('#e9e4d6'), grey: lam('#b9b4aa'), green: lam('#3f5d4a'), glass: lam('#a9c7cc', { transparent: true, opacity: 0.22, depthWrite: false }),
  };
  M.counter = lam('#fff', { map: wood('#7a4b2c', '#2d170b', 4) }); M.counterPast = lam('#fff', { map: wood('#a8683a', '#4a240f', 4) });
  M.panel = lam('#fff', { map: wood('#6d4327', '#28130a', 5, true) }); M.panelPast = lam('#fff', { map: wood('#96582e', '#4a240f', 5, true) });

  /* ---------- luč: vsak čas ima svojo in s tem svojo senco ---------- */
  function lights(era, spotC, spotI, skyC, floorC, hemiI, pointI) {
    const g = new THREE.Group(), s = new THREE.SpotLight(spotC, spotI, 12, 1.22, 0.55, 1.6), p = new THREE.PointLight(spotC, pointI, 9, 1.7);
    s.position.set(0.1, 2.62, 0.25); s.target.position.set(0.1, 0, 0.2); s.castShadow = true;
    s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.002; s.shadow.normalBias = 0.02; s.shadow.camera.near = 0.3; s.shadow.autoUpdate = false; s.shadow.needsUpdate = true;
    p.position.set(0.1, 1.95, 0.25);
    const f = new THREE.DirectionalLight(skyC, hemiI * 0.35); f.position.set(0.5, 0.7, 1.4);                   // nežna polnilna luč, da so sprednje ploskve berljive
    g.add(s, s.target, p, f, new THREE.HemisphereLight(skyC, floorC, hemiI)); g.userData.shadow = s.shadow; scene.add(g);
    return { era, g };
  }
  const suns = [lights('oko', '#ffca85', 13, '#a9b4c9', '#6a4c34', 1.7, 5.5), lights('preteklost', '#ffd79a', 17, '#ffe6b8', '#8a5632', 1.9, 5)];
  S.onMode = m => { suns[0].g.visible = m !== 'preteklost'; suns[1].g.visible = m === 'preteklost'; };
  S.shadows = () => suns.forEach(s => { s.g.userData.shadow.needsUpdate = true; });

  /* ---------- tla in stene ---------- */
  const floor = solid(scene, box(H * 2 + 0.24, 0.14, H * 2 + 0.24), lam('#fff', { map: wood('#6b472f', '#23130b', 9) }), { past: lam('#fff', { map: wood('#9a6236', '#4a2812', 9) }), x: 'wall', temp: 0.07, at: [0, -0.07, 0] });
  floor.castShadow = false;
  const wn = lam('#fff', { map: wallNow() }), wp = lam('#fff', { map: wallPast() });
  const wainN = lam('#fff', { map: wood('#51402f', '#1d120b', 12, true) }), wainP = lam('#fff', { map: wood('#7d4424', '#371a0b', 12, true) });
  const walls = ['N', 'E', 'S', 'W'].map((id, i) => {
    const g = new THREE.Group(), a = [0, -Math.PI / 2, Math.PI, Math.PI / 2][i];
    g.rotation.y = a; g.position.set(-Math.sin(a) * H, 0, -Math.cos(a) * H);
    solid(g, box(H * 2 + 0.24, WALL, 0.12), wn, { past: wp, x: 'wall', temp: 0.1, cast: false, at: [0, WALL / 2, -0.06] });
    solid(g, box(H * 2, 0.86, 0.03), wainN, { past: wainP, x: 'wall', temp: 0.085, cast: false, at: [0, 0.43, 0.015] });
    solid(g, box(H * 2, 0.05, 0.05), M.dark, { x: null, temp: 0.12, cast: false, at: [0, 0.88, 0.025] });
    for (let k = -3; k <= 3; k++) { const s = inner(g, box(0.05, WALL, 0.05), 'soft'); s.position.set(k * 0.72, WALL / 2, -0.06); }        // nosilci v steni
    scene.add(g); g.updateMatrixWorld();
    return { id, g, inward: V(Math.sin(a), 0, Math.cos(a)), at: g.position.clone() };
  });
  const [N, E, So, W] = walls.map(w => w.g);
  /** Stena, za katero je kamera, se skrije. Vrne true ob spremembi. */
  S.cutWalls = cam => walls.reduce((ch, w) => { const v = cam.clone().sub(w.at).dot(w.inward) > 0.02; const c = v !== w.g.visible; w.g.visible = v; return ch || c; }, false);

  solid(scene, box(2.7, 0.012, 1.8), lam('#fff', { map: rug('#4d4a52', '#77716a', '#5d5a60') }), { past: lam('#fff', { map: rug('#8e2b25', '#e3b45c', '#c9803a') }), x: null, temp: 0.09, cast: false, lines: false, at: [0.1, 0.006, 0.75] });

  /* ---------- svetilka ---------- */
  const lamp = new THREE.Group(); lamp.position.set(0.1, 2.32, 0.25); scene.add(lamp);
  solid(lamp, cyl(0.008, 0.6, 6), M.black, { at: [0, 0.4, 0], cast: false, temp: 0.2, x: 'solid', lines: false });
  solid(lamp, cyl(0.24, 0.2, 28, 0.06), lam('#2f5a4a', { side: THREE.DoubleSide, emissive: '#1d3a2e' }), { past: lam('#c1622b', { side: THREE.DoubleSide, emissive: '#7a3510' }), cast: false, temp: 0.36, at: [0, 0.06, 0] });
  const bulb = solid(lamp, new THREE.SphereGeometry(0.07, 18, 12), glow(5, 3.6, 1.9), { past: glow(6, 4.6, 2.6), cast: false, temp: 0.95, x: 'bone', lines: false, at: [0, -0.04, 0] });
  bulb.castShadow = false;

  /* ---------- pult s predalom ---------- */
  const counter = new THREE.Group(); counter.position.set(0.1, 0, 0.25); scene.add(counter);
  const cm = { past: M.counterPast };
  solid(counter, box(2.0, 0.06, 0.74), M.counter, { ...cm, at: [0, 0.98, 0] });
  solid(counter, box(1.88, 0.95, 0.03), M.counter, { ...cm, at: [0, 0.475, -0.3] });
  for (const x of [-0.925, 0.925]) solid(counter, box(0.03, 0.95, 0.6), M.counter, { ...cm, at: [x, 0.475, 0] });
  for (const x of [-0.7, 0.7]) solid(counter, box(0.44, 0.95, 0.03), M.counter, { ...cm, at: [x, 0.475, 0.3] });
  solid(counter, box(0.98, 0.42, 0.03), M.counter, { ...cm, at: [0, 0.21, 0.3] });
  solid(counter, box(0.98, 0.05, 0.03), M.counter, { ...cm, at: [0, 0.925, 0.3] });
  solid(counter, box(0.98, 0.02, 0.6), M.dark, { at: [0, 0.41, 0], lines: false });
  const drawer = S.drawer = new THREE.Group(); drawer.position.set(0, 0.66, 0.3); counter.add(drawer);
  solid(drawer, box(0.95, 0.46, 0.04), M.wood, { past: lam('#b9743f'), temp: 0.12, at: [0, 0, 0.012] });
  solid(drawer, box(0.86, 0.02, 0.5), M.dark, { at: [0, -0.2, -0.26], lines: false });
  for (const x of [-0.43, 0.43]) solid(drawer, box(0.02, 0.3, 0.5), M.dark, { at: [x, -0.06, -0.26], lines: false });
  solid(drawer, box(0.86, 0.3, 0.02), M.dark, { at: [0, -0.06, -0.5], lines: false });
  for (const x of [-0.42, 0.42]) { solid(drawer, disc(0.03, 0.05), M.brass, { x: 'solid', temp: 0.13, at: [x, 0, 0.06], lines: false }); }
  for (const s of [1, -1]) solid(drawer, box(0.78, 0.05, 0.05), M.brass, { x: null, temp: 0.1, at: [0, 0.022 + s * 0.081, 0.056], cast: false });        // okence: vidna je samo izbrana črka
  for (const s of [1, -1]) solid(drawer, box(0.02, 0.112, 0.05), M.brass, { x: null, temp: 0.1, at: [s * 0.38, 0.022, 0.056], cast: false, lines: false });
  // kolesca: valji z desetimi črkami
  const NL = data.chart.wheel.length, R = 0.115, WW = 0.14, TILT = 0.2;
  const strip = tex(128, 128 * NL, (c, w) => {
    c.fillStyle = '#fff'; c.font = 'bold 104px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    data.chart.wheel.forEach((ch, i) => { for (const y of [1 - i / NL, -i / NL]) c.fillText(ch, w / 2, y * 128 * NL + 6); });
  }, true);
  const arc = new THREE.CylinderGeometry(R + 0.0015, R + 0.0015, WW * 0.98, 60, 1, true);
  { const p = arc.attributes.position, uv = arc.attributes.uv, n = arc.attributes.normal;             // u čez širino, v po obodu, črke pokonci
    for (let i = 0; i < p.count; i++) { const a = uv.getX(i) * Math.PI * 2, x = p.getY(i); p.setXYZ(i, x, Math.sin(a) * (R + 0.0015), Math.cos(a) * (R + 0.0015)); n.setXYZ(i, 0, Math.sin(a), Math.cos(a)); uv.setXY(i, x / (WW * 0.98) + 0.5, a / (Math.PI * 2)); } }
  const inkMat = (C, c) => new C({ map: strip, transparent: true, depthWrite: false, color: c, side: THREE.DoubleSide });
  const inkL = inkMat(THREE.MeshLambertMaterial, '#2a1a12'), arrow = glyphs(64, 64, c => { c.beginPath(); c.moveTo(32, 14); c.lineTo(56, 46); c.lineTo(8, 46); c.fill(); });
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group(); g.position.set(wheelX(i), 0, -0.042); drawer.add(g);
    solid(g, cyl(R, WW, 40).rotateZ(Math.PI / 2), M.ivory, { x: 'soft', temp: 0.2, lines: false });
    const ink = reg(new THREE.Mesh(arc), { oko: inkL, preteklost: inkL, toplota: inkMat(THREE.MeshBasicMaterial, new THREE.Color(0.06, 0, 0)), uv: inkMat(THREE.MeshBasicMaterial, new THREE.Color(0.05, 0.03, 0.16)), rentgen: Object.assign(inkMat(THREE.MeshBasicMaterial, new THREE.Color(0.25, 0.6, 0.4)), { side: THREE.BackSide }) });
    ink.renderOrder = 3; g.add(ink);
    S.wheels.push(g);
    for (const s of [1, -1]) {
      const a = decal(drawer, 0.075, 0.055, arrow, { oko: [0.95, 0.75, 0.42], preteklost: [1, 0.8, 0.5], toplota: 0.27, uv: [0.09, 0.05, 0.28], rentgen: [0.12, 0.32, 0.2] }, [wheelX(i), 0.022 + s * 0.15, 0.036]);
      if (s < 0) a.rotation.z = Math.PI;
    }
  }
  S.wheelTo = (i, v) => { S.wheels[i].rotation.x = v * Math.PI * 2 / NL - TILT; };
  // ročica v predalu
  const crank = (parent, k = 1, era = 'both') => {
    const g = new THREE.Group(); g.scale.setScalar(k); parent.add(g);
    const o = { era, x: 'bone', temp: 0.14, lines: false };
    solid(g, cyl(0.016, 0.16, 12).rotateX(Math.PI / 2), M.brass, { ...o, at: [0, 0, 0] });
    solid(g, box(0.2, 0.034, 0.02), M.brass, { ...o, at: [0.09, 0, 0.075] });
    solid(g, cyl(0.022, 0.1, 14).rotateX(Math.PI / 2), M.red, { ...o, at: [0.18, 0, 0.13] });
    return g;
  };
  S.crankItem = crank(drawer, 1.15); S.crankItem.position.set(-0.1, -0.13, -0.24); S.crankItem.rotation.x = -Math.PI / 2;

  // drobnarije na pultu
  solid(counter, box(0.36, 0.025, 0.26), M.green, { past: M.red, at: [-0.62, 1.022, 0.05], x: null });
  glasses(counter, [-0.62, 1.05, 0.05], 0.3, M.black, 'now');
  solid(counter, cyl(0.07, 0.05, 20), M.brass, { at: [0.72, 1.035, 0.1], x: 'solid', temp: 0.12, lines: false });          // stojalo za lečo
  solid(counter, cyl(0.008, 0.26, 8), M.brass, { at: [0.72, 1.17, 0.1], x: 'solid', lines: false });
  solid(counter, new THREE.TorusGeometry(0.1, 0.012, 10, 32), M.brass, { at: [0.72, 1.4, 0.1], x: 'solid', lines: false });
  solid(counter, new THREE.CircleGeometry(0.095, 32), lam('#cfe6ea', { transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }), { at: [0.72, 1.4, 0.1], x: 'soft', lines: false, cast: false });

  function glasses(parent, at, rot, mat, era) {
    const g = new THREE.Group(); g.position.set(...at); g.rotation.set(-0.5, rot, 0); parent.add(g);
    const o = { era, x: 'solid', lines: false };
    for (const s of [-1, 1]) {
      solid(g, new THREE.TorusGeometry(0.05, 0.007, 8, 24), mat, { ...o, at: [s * 0.062, 0, 0] });
      solid(g, cyl(0.004, 0.13, 6).rotateX(Math.PI / 2), mat, { ...o, at: [s * 0.112, 0.015, -0.065] });
    }
    solid(g, box(0.03, 0.008, 0.008), mat, { ...o, at: [0, 0.012, 0] });
    return g;
  }

  /* ---------- tablica za vid (zahodna stena) ---------- */
  const chart = new THREE.Group(); chart.position.set(0.62, 1.62, 0); W.add(chart);
  solid(chart, box(0.98, 1.5, 0.04), M.dark, { at: [0, 0, 0.03], temp: 0.12 });
  const { rows, nums, hotRow } = data.chart, RH = 0.28, ry = i => (2 - i) * RH, cx = j => (j - 1.5) * 0.215;
  for (let i = 0; i < 5; i++) solid(chart, box(0.9, RH - 0.016, 0.02), lam('#e4ddc8'), { past: lam('#f6ecd2'), x: 'soft', temp: 0.25, at: [0, ry(i), 0.055], cast: false });
  const PX = 1024 / 1.4, W5 = Math.round(0.9 * PX), px = j => W5 / 2 + cx(j) * PX, py = i => 512 - ry(i) * PX, size = i => 128 - i * 9;
  const letters = glyphs(W5, 1024, c => rows.forEach((r, i) => { c.font = `bold ${size(i)}px Arial, sans-serif`; r.forEach((ch, j) => c.fillText(ch, px(j), py(i) - 14)); }));
  decal(chart, 0.9, 1.4, letters, { oko: [0.02, 0.018, 0.016], preteklost: [0.03, 0.02, 0.012] }, [0, 0, 0.067]);
  const digits = glyphs(W5, 1024, c => nums.forEach((r, i) => { c.font = 'bold 96px Georgia, serif'; r.forEach((n, j) => { c.fillText(n, px(j), py(i) + 34); }); }), 22);
  decal(chart, 0.9, 1.4, digits, { uv: [0.85, 0.62, 2.3] }, [0, 0, 0.069]);
  for (let k = 0; k < 6; k++) {                                          // sledi prstov čez eno vrstico
    const p = decal(chart, 0.085, 0.115, print, { toplota: 0.62 + (k % 3) * 0.07 }, [-0.36 + k * 0.145, ry(hotRow) + Math.sin(k * 2.1) * 0.035, 0.07]);
    p.rotation.z = -0.3 + k * 0.1;
  }
  decal(chart, 0.98, RH * 0.72, halo, { toplota: 0.42 }, [0, ry(hotRow), 0.0685]);

  /* ---------- ure (severna stena) ---------- */
  const cl = S.clockGroup = new THREE.Group(); cl.position.set(...CLOCK_AT, 0); N.add(cl);
  const { now, wire, times } = data.clock, FRAMES = [['#7b2f22', true], ['#2f4a63', false], ['#3d3324', true]];
  CLOCKS.forEach(([x, y], i) => {
    const nail = inner(cl, disc(0.018, 0.12), 'bone'); nail.position.set(x, y, -0.02);
    if (i !== now) decal(cl, 0.5, 0.5, round, { oko: [0.62, 0.68, 0.58] }, [x, y, 0.004]);                               // svetel madež
    const g = new THREE.Group(); g.position.set(x, y, 0); cl.add(g);                                                 // ura leta 1974
    const [col, serif] = FRAMES[i], o = { era: 'past', lines: false };
    solid(g, disc(0.24, 0.07), lam(col), { ...o, at: [0, 0, 0.035] });
    solid(g, new THREE.CircleGeometry(0.212, 40), new THREE.MeshLambertMaterial({ map: clockFace('#fbf1d8', '#23170f', serif) }), { ...o, cast: false, at: [0, 0, 0.0725] });
    hands(g, 0.08, (h, len, w) => { const m = solid(h, box(w, len, 0.006), M.black, { ...o, cast: false }); m.position.y = len / 2 - 0.02; })(times[i]);
    solid(g, disc(0.014, 0.03, 12), M.brass, { ...o, at: [0, 0, 0.09] });
  });
  { const g = S.clockNow = new THREE.Group(); g.position.set(...CLOCKS[now], 0); cl.add(g);
    const o = { era: 'now' };
    solid(g, disc(0.24, 0.07), M.brass, { ...o, temp: 0.16, at: [0, 0, 0.035] });
    solid(g, new THREE.CircleGeometry(0.212, 40), new THREE.MeshLambertMaterial({ map: clockFace('#d9d2bd', '#2a2119', true) }), { ...o, x: null, temp: 0.12, cast: false, lines: false, at: [0, 0, 0.0725] });
    S.setClock = hands(g, 0.08, (h, len, w) => {
      const m = solid(h, box(w, len, 0.006), M.black, { ...o, x: 'bone', temp: 0.3, cast: false, lines: false }); m.position.y = len / 2 - 0.02;
      const l = m.material; m.userData.mats.uv = glow(0.12, 0.07, 0.36); m.userData.mats.oko = l;
    });
    solid(g, disc(0.016, 0.03, 16), M.iron, { ...o, x: 'bone', temp: 0.3, at: [0, 0, 0.095], lines: false });
    solid(g, disc(0.042, 0.075, 20), M.brass, { ...o, x: 'solid', temp: 0.16, at: [0, -0.262, 0.038], lines: false }); solid(g, box(0.028, 0.028, 0.004), M.black, { ...o, x: null, temp: 0.08, at: [0, -0.262, 0.077], lines: false, cast: false });          // luknja za ročico pod številčnico
    S.crankIn = crank(g, 0.8, 'now'); S.crankIn.position.set(0, -0.262, 0.1); S.crankIn.rotation.z = -0.25;
    // zobniki
    S.gears = [[-0.07, 0.05, 0.075, 12], [0.055, 0.065, 0.055, 9], [0.03, -0.07, 0.085, 14], [-0.085, -0.075, 0.045, 8]].map(([x, y, r, n], i) => {
      const w = new THREE.Group(); w.position.set(x, y, 0.03); g.add(w);
      inner(w, new THREE.TorusGeometry(r * 0.82, r * 0.13, 6, 30), 'solid'); inner(w, disc(r * 0.2, 0.02, 12), 'bone');
      for (let k = 0; k < n; k++) { const t = inner(w, box(r * 0.2, r * 0.26, 0.014), 'solid'); const a = k * Math.PI * 2 / n; t.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); t.rotation.z = a - Math.PI / 2; }
      for (let k = 0; k < 2; k++) { const s = inner(w, box(r * 1.6, r * 0.1, 0.01), 'solid'); s.rotation.z = k * Math.PI / 2; }
      w.userData.rate = (i % 2 ? -1 : 1) / r; return w;
    }); }
  const pipe = (parent, pts, r, kind) => { for (let i = 1; i < pts.length; i++) { const a = V(...pts[i - 1]), b = V(...pts[i]); const m = inner(parent, cyl(r, a.distanceTo(b), 8), kind); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); if (i < pts.length - 1) { const s = inner(parent, new THREE.SphereGeometry(r, 8, 6), kind); s.position.copy(b); } } };
  { const [ax, ay] = CLOCKS[now], [bx, by] = CLOCKS[wire], z = -0.05;
    const pts = ay === by ? [[ax, ay, z], [ax, 0.03, z], [bx, 0.03, z], [bx, by, z]] : ay > by ? [[ax, ay, z], [ax, by, z], [bx, by, z]] : [[ax, ay, z], [bx, ay, z], [bx, by, z]];
    pipe(cl, pts, 0.011, 'wire');
    const t = inner(cl, new THREE.TorusGeometry(0.075, 0.013, 8, 30), 'wire'); t.position.set(bx, by, z);
    const c = inner(cl, disc(0.034, 0.02, 20), 'wire'); c.position.set(bx, by, z); }

  /* ---------- lesena plošča in sef ---------- */
  const sf = S.safeGroup = new THREE.Group(); sf.position.set(...SAFE_AT, 0); N.add(sf);
  const side = (w, h, x, y) => solid(sf, box(w, h, 0.16), M.iron, { past: M.green, x: 'solid', temp: 0.09, at: [x, y, 0.08], lines: false });
  side(0.7, 0.03, 0, 0.42); side(0.7, 0.03, 0, -0.42); side(0.03, 0.84, -0.335, 0); side(0.03, 0.84, 0.335, 0);
  solid(sf, box(0.66, 0.82, 0.01), M.black, { x: null, temp: 0.06, at: [0, 0, 0.008], lines: false });
  const sd = S.safeDoor = new THREE.Group(); sd.position.set(-0.32, 0, 0.15); sf.add(sd);
  const face = new THREE.Group(); face.position.set(0.32, 0, 0); sd.add(face);
  solid(face, box(0.64, 0.81, 0.04), M.steel, { past: lam('#4f6e58'), x: 'soft', temp: 0.1 });
  const keyMat = lam('#d8d2c2'), keyPast = lam('#f0e6cc'), key = box(0.128, 0.128, 0.03);
  S.keys = [];
  for (let k = 0; k < 9; k++) {
    const g = new THREE.Group(), [x, y] = keyPos(k); g.position.set(x, y, 0.03); face.add(g);
    solid(g, key, keyMat, { past: keyPast, x: 'soft', temp: 0.2, cast: false });
    const map = glyphs(160, 160, c => c.drawImage(animalCanvas(data.safe.animals[k], 128), 16, 16), 14);
    decal(g, 0.125, 0.125, map, { uv: [0.75, 0.55, 2.1] }, [0, 0, 0.018]);
    if (data.safe.hot.includes(k)) decal(g, 0.1, 0.12, print, { toplota: 0.72 }, [0, 0, 0.0175]);
    S.keys.push(g);
  }
  for (let i = 0; i < 4; i++) {                                                   // lučke: koliko tipk je pritisnjenih
    const off = new THREE.Group(), on = new THREE.Group(); face.add(off, on);
    const x = (i - 1.5) * 0.085, y = 0.345, m = solid(off, disc(0.02, 0.02, 16), M.black, { x: 'solid', temp: 0.12, at: [x, y, 0.028], lines: false, cast: false });
    m.userData.mats.uv = glow(0.02, 0.012, 0.07);
    const l = solid(on, disc(0.021, 0.024, 16), glow(3, 1.6, 0.4), { x: 'wire', temp: 0.5, at: [x, y, 0.028], lines: false, cast: false });
    l.userData.mats.uv = glow(0.5, 0.4, 0.9); l.userData.mats.toplota = glow(0.36, 0, 0);
    S.lamps.push({ on, off });
  }
  for (let k = 0; k < 3; k++) { const b = solid(face, cyl(0.012, 0.2, 10), M.brass, { x: 'solid', temp: 0.12, at: [0, -0.315, 0.05], lines: false }); b.rotation.z = k * Math.PI / 3; b.scale.y = 0.75; }
  solid(face, disc(0.028, 0.06, 18), M.brass, { x: 'solid', temp: 0.12, at: [0, -0.315, 0.05], lines: false });
  { const b = data.safe.bell, [x, y] = keyPos(b), gx = x + 0.08, top = 0.325, z = -0.03;               // zvonec in njegova žica
    pipe(face, [[x, y, z], [gx, y, z], [gx, top, z], [0.235, top, z]], 0.0075, 'wire');
    const c = inner(face, disc(0.03, 0.03, 20), 'wire'); c.position.set(x, y, z);
    const bell = inner(face, new THREE.SphereGeometry(0.052, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 'bone'); bell.position.set(0.235, 0.325, z);
    const rim = inner(face, new THREE.TorusGeometry(0.055, 0.008, 8, 24).rotateX(Math.PI / 2), 'wire'); rim.position.set(0.235, 0.325, z);
    const cl2 = inner(face, new THREE.SphereGeometry(0.014, 10, 8), 'wire'); cl2.position.set(0.235, 0.3, z); }
  for (const y of [0.2, -0.05, -0.3]) { const r = inner(face, box(0.09, 0.03, 0.03), 'bone'); r.position.set(0.3, y, -0.03); }
  const doorKey = parent => {
    const g = new THREE.Group(), o = { x: 'bone', temp: 0.13, lines: false }; parent.add(g);
    solid(g, new THREE.TorusGeometry(0.042, 0.011, 10, 24), M.brass, { ...o, at: [0, 0.085, 0] });
    solid(g, cyl(0.01, 0.16, 10), M.brass, { ...o, at: [0, -0.035, 0] });
    solid(g, box(0.045, 0.018, 0.012), M.brass, { ...o, at: [0.024, -0.1, 0] }); solid(g, box(0.034, 0.016, 0.012), M.brass, { ...o, at: [0.019, -0.07, 0] });
    return g;
  };
  S.keyItem = doorKey(sf); S.keyItem.position.set(-0.17, -0.27, 0.06); S.keyItem.rotation.z = Math.PI / 2;
  const pn = S.panel = new THREE.Group(); pn.position.z = 0.215; sf.add(pn);
  solid(pn, box(0.82, 0.94, 0.035), M.panel, { past: M.panelPast, x: 'soft', temp: 0.1 });
  for (const [w, h, x, y] of [[0.82, 0.05, 0, 0.445], [0.82, 0.05, 0, -0.445], [0.05, 0.84, -0.385, 0], [0.05, 0.84, 0.385, 0]]) solid(pn, box(w, h, 0.02), M.dark, { x: 'soft', temp: 0.12, at: [x, y, 0.026], lines: false });
  for (const x of [-0.43, 0.43]) solid(sf, box(0.03, 1.8, 0.05), M.dark, { x: 'soft', temp: 0.11, at: [x, -0.42, 0.21], lines: false });          // vodili

  /* ---------- sedem slik (južna stena) ---------- */
  data.safe.pics.forEach((a, i) => {
    const x = (i - 3) * 0.575, y = 1.62;
    decal(So, 0.5, 0.64, tex(4, 4, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 4, 4); }, true), { oko: [0.6, 0.66, 0.57] }, [x, y, 0.004]);
    const nail = inner(So, disc(0.012, 0.1, 10), 'bone'); nail.position.set(x, y + 0.27, -0.01);
    const o = { era: 'past', lines: false };
    solid(So, box(0.52, 0.66, 0.03), i % 2 ? M.dark : M.brass, { ...o, at: [x, y, 0.016] });
    solid(So, new THREE.PlaneGeometry(0.47, 0.61), lam('#fff', { map: tex(376, 488, c => { c.fillStyle = '#f7ecd0'; c.fillRect(0, 0, 376, 488); c.strokeStyle = '#c9b184'; c.lineWidth = 5; c.strokeRect(12, 12, 352, 464); c.drawImage(animalCanvas(a, 340, '#2b1a10'), 18, 74); }) }), { ...o, cast: false, at: [x, y, 0.0325] });
  });

  /* ---------- izhodna vrata in okno (vzhodna stena) ---------- */
  const DX = -0.75, DW = 0.94, DH = 2.08;
  solid(E, box(DW + 0.14, DH + 0.08, 0.05), M.dark, { at: [DX, DH / 2 + 0.03, 0.02], temp: 0.11, x: 'soft' });
  const street = tex(128, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1b2744'); g.addColorStop(0.6, '#4b5f86'); g.addColorStop(1, '#222b3d'); c.fillStyle = g; c.fillRect(0, 0, w, h); const r = c.createRadialGradient(80, 80, 2, 80, 80, 60); r.addColorStop(0, '#fff3c4'); r.addColorStop(1, 'rgba(255,220,140,0)'); c.fillStyle = r; c.fillRect(0, 0, w, h); });
  solid(E, new THREE.PlaneGeometry(DW, DH), new THREE.MeshBasicMaterial({ map: street }), { past: glow(1.4, 1.1, 0.7), x: null, temp: 0.03, lines: false, cast: false, at: [DX, DH / 2, 0.047] });
  const door = S.door = new THREE.Group(); door.position.set(DX - DW / 2, 0, 0.075); E.add(door);
  solid(door, box(DW, DH, 0.05), lam('#54362a'), { past: lam('#8d5631'), temp: 0.1, at: [DW / 2, DH / 2, 0] });
  for (const [y, h] of [[1.55, 0.72], [0.48, 0.66]]) solid(door, box(DW - 0.2, h + 0.06, 0.012), M.dark, { temp: 0.09, x: null, cast: false, lines: false, at: [DW / 2, y, 0.026] });
  for (const [y, h] of [[1.55, 0.72], [0.48, 0.66]]) solid(door, box(DW - 0.26, h, 0.02), lam('#64412f'), { past: lam('#a4683c'), temp: 0.12, x: 'soft', at: [DW / 2, y, 0.03] });
  const HX = DW - 0.13, HY = 1.03;
  solid(door, box(0.075, 0.3, 0.014), M.brass, { x: 'soft', temp: 0.12, at: [HX, HY - 0.05, 0.032], lines: false });
  solid(door, disc(0.022, 0.06, 14), M.brass, { x: 'solid', temp: 0.13, at: [HX, HY, 0.06], lines: false });
  S.lever = new THREE.Group(); S.lever.position.set(HX, HY, 0.09); door.add(S.lever);
  solid(S.lever, box(0.19, 0.034, 0.024), M.brass, { x: 'solid', temp: 0.14, at: [-0.08, 0, 0], lines: false });
  solid(door, disc(0.011, 0.02, 10), M.black, { x: 'solid', temp: 0.08, at: [HX, HY - 0.13, 0.036], lines: false, cast: false });
  for (const [w, h, x, y] of [[0.13, 0.2, 0, -0.07], [0.12, 0.03, 0.05, -0.13], [0.03, 0.12, -0.03, -0.06]]) { const m = inner(door, box(w, h, 0.02), 'solid'); m.position.set(HX + x, HY + y, 0); }
  S.keyIn = doorKey(door); S.keyIn.position.set(HX, HY - 0.13, 0.1); S.keyIn.rotation.x = Math.PI / 2; S.keyIn.scale.setScalar(0.8);
  // sveža sled roke: štirje prsti čez kljuko, dlan in palec
  S.trace = new THREE.Group(); door.add(S.trace);
  { const map = tex(256, 256, c => {
      c.filter = 'blur(5px)'; c.fillStyle = c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineWidth = 27;
      [[62, 96, 84], [96, 78, 74], [130, 80, 74], [163, 98, 86]].forEach(([x, y0]) => { c.beginPath(); c.moveTo(x, y0); c.lineTo(x + 3, 158); c.stroke(); });
      c.beginPath(); c.ellipse(116, 184, 62, 42, 0.1, 0, 7); c.fill(); c.lineWidth = 30; c.beginPath(); c.moveTo(168, 196); c.lineTo(214, 150); c.stroke();
    }, true);
    decal(S.trace, 0.27, 0.27, map, { toplota: 0.86 }, [HX - 0.085, HY - 0.02, 0.125]).renderOrder = 5; }
  solid(E, box(1.16, 1.16, 0.05), M.dark, { at: [1.05, 1.62, 0.02], temp: 0.11, x: 'soft' });
  const sky = (a, b, moon) => new THREE.MeshBasicMaterial({ map: tex(256, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = moon; c.beginPath(); c.arc(180, 70, 22, 0, 7); c.fill(); c.fillStyle = 'rgba(10,12,20,.75)'; for (let i = 0; i < 7; i++) { const x = i * 40 - 10, y = 170 + noise() * 36; c.fillRect(x, y, 38, 100); c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x + 19, y - 24); c.lineTo(x + 42, y); c.fill(); } }) });
  solid(E, new THREE.PlaneGeometry(1.04, 1.04), sky('#141d3a', '#46557c', '#e9ecd8'), { past: sky('#f0b45c', '#fbe3a6', '#fff8dc'), x: null, temp: 0.02, lines: false, cast: false, at: [1.05, 1.62, 0.047] });
  for (const r of [0, Math.PI / 2]) solid(E, box(1.06, 0.035, 0.03), M.dark, { x: null, temp: 0.1, at: [1.05, 1.62, 0.055], lines: false, cast: false }).rotation.z = r;

  /* ---------- vitrina (zahodna stena) ---------- */
  const vt = new THREE.Group(); vt.position.set(-0.96, 0, 0.27); W.add(vt);
  solid(vt, box(1.1, 0.62, 0.46), M.counter, { past: M.counterPast, at: [0, 0.31, 0] });
  for (const x of [-0.53, 0.53]) for (const z of [-0.21, 0.21]) solid(vt, box(0.04, 1.3, 0.04), M.dark, { x: 'soft', at: [x, 1.27, z], lines: false });
  solid(vt, box(1.14, 0.05, 0.5), M.dark, { at: [0, 1.94, 0] });
  for (const y of [1.0, 1.4]) solid(vt, box(1.04, 0.018, 0.42), M.wood, { at: [0, y, 0] });
  solid(vt, box(1.04, 1.3, 0.006), M.glass, { x: 'wall', temp: 0.14, at: [0, 1.27, 0.215], cast: false }).userData.mats = { oko: M.glass, preteklost: M.glass };
  const cols = [M.black, M.red, M.brass, M.green, M.iron];
  [0.66, 1.05, 1.45].forEach((y, r) => { for (let i = 0; i < 3; i++) { const era = (i + r * 2) % 4 === 1 ? 'past' : 'both'; glasses(vt, [(i - 1) * 0.33, y + 0.06, 0.02], (i - 1) * -0.2, cols[(i + r * 2) % 5], era); } });

  /* ---------- samo danes ---------- */
  const sheet = new THREE.Group(); sheet.position.set(1.72, 0, 1.0); sheet.rotation.y = -Math.PI / 2; scene.add(sheet);                              // pokrit naslanjač
  solid(sheet, box(0.8, 0.5, 0.75), M.cloth, { era: 'now', at: [0, 0.25, 0], x: 'soft', temp: 0.12 }); solid(sheet, box(0.8, 0.55, 0.24), M.cloth, { era: 'now', at: [0, 0.74, -0.26], x: 'soft', temp: 0.12 });
  for (const [x, z, s, r] of [[-1.85, 1.75, 0.46, 0.3], [-1.3, 1.95, 0.34, -0.2], [-1.82, 1.72, 0.3, 0.7]]) { const b = solid(scene, box(s, s * 0.8, s), lam('#8b6a45'), { era: 'now', x: 'soft', temp: 0.09, at: [x, s === 0.3 ? 0.49 : s * 0.4, z] }); b.rotation.y = r; }
  { const l = solid(scene, cyl(0.025, 1.15, 8), M.wood, { era: 'now', x: 'solid', at: [1.95, 0.56, 1.95], lines: false }); l.rotation.z = -0.16; solid(scene, box(0.34, 0.14, 0.08), M.brass, { era: 'now', x: 'soft', at: [1.86, 0.08, 1.95] }); }       // metla

  /* ---------- leto 1974: pohištvo in Vid, ujet sredi giba ---------- */
  const P = { era: 'past', lines: false }, limb = (g, a, b, r, m) => { const A = V(...a), B = V(...b), o = solid(g, new THREE.CapsuleGeometry(r, A.distanceTo(B), 5, 12), m, P); o.position.copy(A).lerp(B, 0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), B.sub(A).normalize()); return o; };
  const vid = new THREE.Group(); vid.position.set(-0.12, 0, -0.52); vid.rotation.y = 0.12; scene.add(vid);
  const trousers = lam('#3a3a46'), coat = lam('#857b68'), hair = lam('#8f8a80'), skin = lam('#b07a52');
  limb(vid, [-0.1, 0.08, 0], [-0.1, 0.78, 0], 0.075, trousers); limb(vid, [0.1, 0.08, 0.02], [0.1, 0.78, 0], 0.075, trousers);
  solid(vid, cyl(0.235, 0.86, 18, 0.18), coat, { ...P, at: [0, 1.02, 0] }); solid(vid, new THREE.SphereGeometry(0.19, 18, 10), coat, { ...P, at: [0, 1.43, 0] }).scale.y = 0.55;
  solid(vid, box(0.12, 0.3, 0.02), M.red, { ...P, at: [0, 1.32, 0.175] });
  limb(vid, [0, 1.48, 0.01], [0, 1.56, 0.02], 0.055, skin);
  const head = new THREE.Group(); head.position.set(0.01, 1.7, 0.03); head.rotation.set(-0.32, 0.25, 0.08); vid.add(head);
  solid(head, new THREE.SphereGeometry(0.135, 22, 16), skin, P).scale.set(0.92, 1.12, 1);
  solid(head, new THREE.SphereGeometry(0.142, 20, 12, 0, Math.PI * 2, 0, 1.25), hair, { ...P, at: [0, 0.02, -0.025] }); solid(head, new THREE.SphereGeometry(0.026, 10, 8), skin, { ...P, at: [0, -0.01, 0.14] });
  { const b = solid(head, new THREE.CapsuleGeometry(0.02, 0.07, 4, 8).rotateZ(Math.PI / 2), hair, { ...P, at: [0, -0.052, 0.125] }); b.scale.z = 0.8; }
  for (const s of [-1, 1]) solid(head, new THREE.TorusGeometry(0.036, 0.006, 8, 20), M.black, { ...P, at: [s * 0.046, 0.024, 0.13] });
  limb(vid, [0.19, 1.4, 0], [0.42, 1.46, 0.12], 0.058, coat); limb(vid, [0.42, 1.46, 0.12], [0.46, 1.78, 0.28], 0.05, coat); solid(vid, new THREE.SphereGeometry(0.052, 12, 10), skin, { ...P, at: [0.46, 1.86, 0.31] });
  solid(vid, new THREE.TorusGeometry(0.095, 0.011, 8, 28), M.brass, { ...P, at: [0.42, 1.99, 0.35] }); solid(vid, new THREE.CircleGeometry(0.09, 26), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.25, 0.6), transparent: true, opacity: 0.5, side: THREE.DoubleSide }), { ...P, cast: false, at: [0.42, 1.99, 0.35] });
  limb(vid, [-0.19, 1.4, 0], [-0.33, 1.2, 0.18], 0.058, coat); limb(vid, [-0.33, 1.2, 0.18], [-0.24, 1.1, 0.44], 0.05, coat); solid(vid, new THREE.SphereGeometry(0.052, 12, 10), skin, { ...P, at: [-0.22, 1.09, 0.5] });
  glasses(scene, [-0.62, 1.42, 0.35], 0.9, M.black, 'past').rotation.z = 0.8;                                   // očala, ki padajo in ne padejo
  [[-0.5, 1.62, 0.2, 0.5], [-0.78, 1.5, 0.45, -0.7], [-0.4, 1.3, 0.56, 1.2]].forEach(([x, y, z, r]) => solid(scene, box(0.15, 0.002, 0.2), M.white, { ...P, at: [x, y, z] }).rotation.set(r, r * 2, 0.4));
  { const g = new THREE.Group(); g.position.set(1.72, 0, 1.0); g.rotation.y = -1.3; scene.add(g);                         // naslanjač
    for (const [w, h, d, x, y, z] of [[0.62, 0.22, 0.62, 0, 0.36, 0], [0.66, 0.66, 0.16, 0, 0.72, -0.28], [0.13, 0.34, 0.62, -0.36, 0.5, 0], [0.13, 0.34, 0.62, 0.36, 0.5, 0]]) solid(g, box(w, h, d), lam('#2f6a5a'), { ...P, at: [x, y, z] });
    for (const x of [-0.3, 0.3]) for (const z of [-0.25, 0.25]) solid(g, cyl(0.025, 0.25, 8), M.dark, { ...P, at: [x, 0.12, z] }); }
  { const g = new THREE.Group(); g.position.set(1.98, 0, -1.92); g.scale.setScalar(0.9); scene.add(g);                                               // gramofon
    solid(g, box(0.6, 0.6, 0.5), M.wood, { ...P, at: [0, 0.3, 0] }); solid(g, box(0.46, 0.1, 0.4), M.dark, { ...P, at: [0, 0.65, 0] }); solid(g, cyl(0.17, 0.012, 28), M.black, { ...P, at: [-0.02, 0.71, 0] });
    solid(g, new THREE.CylinderGeometry(0.21, 0.025, 0.4, 20, 1, true), shiny('#d2a24a').clone(), { ...P, at: [0.02, 1.02, -0.04] }).rotation.set(0.75, 0.6, 0); g.children.at(-1).material.side = THREE.DoubleSide; }
  { const g = new THREE.Group(); g.position.set(-2.02, 0, -1.98); g.scale.setScalar(0.96); scene.add(g);                                              // obešalnik
    solid(g, cyl(0.025, 1.8, 10), M.dark, { ...P, at: [0, 0.9, 0] }); solid(g, cyl(0.22, 0.04, 20), M.dark, { ...P, at: [0, 0.02, 0] }); solid(g, cyl(0.2, 0.75, 14, 0.09), lam('#6b4a33'), { ...P, at: [0.1, 1.2, 0.02] });
    solid(g, cyl(0.17, 0.015, 24), M.grey, { ...P, at: [0, 1.83, 0] }); solid(g, cyl(0.1, 0.12, 20), M.grey, { ...P, at: [0, 1.89, 0] }); }

  /* ---------- mesta za pogled od blizu ---------- */
  const spot = (id, name, parent, [x, y, z], [w, h, d], view, wall = null) => {
    const m = new THREE.Mesh(box(w, h, d)); m.visible = false; m.position.set(x, y, z); parent.add(m); m.userData.spot = id;
    parent.updateWorldMatrix(true, false); m.updateMatrixWorld();
    const q = parent.getWorldQuaternion(new THREE.Quaternion()), c = parent.localToWorld(V(...(view.at || [x, y, z])));
    const dir = V(...(view.dir || [0, 0, 1])).normalize().applyQuaternion(q), right = V(1, 0, 0).applyQuaternion(q);
    const spk = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, color: new THREE.Color(1, 0.72, 0.3), opacity: 0 }));
    spk.scale.set(Math.max(w, 0.7) * 1.5, Math.max(h, 0.7) * 1.5, 1); spk.position.copy(m.position); spk.visible = false; spk.renderOrder = 9; parent.add(spk);
    S.spots.push({ id, name, mesh: m, wall, sparkle: spk, view: { id, center: c, dir, right, up: dir.clone().cross(right), w: view.w, h: view.h, clip: view.clip } });
  };
  spot('ura', 'Ura', cl, [0, 0, 0.06], [1.36, 1.2, 0.14], { w: 1.24, h: 1.2, clip: 0.85 }, N);
  spot('sef', 'Lesena plošča', sf, [0, 0, 0.14], [0.86, 0.98, 0.3], { w: 0.92, h: 1.0, clip: 0.95 }, N);
  spot('tablica', 'Tablica za vid', chart, [0, 0, 0.05], [1.0, 1.5, 0.12], { w: 1.02, h: 1.56, clip: 0.85 }, W);
  spot('vitrina', 'Vitrina z očali', vt, [0, 1.0, 0], [1.1, 1.95, 0.5], { at: [0, 1.28, 0.2], w: 1.16, h: 1.45, clip: 0.6 }, W);
  spot('slike', 'Stena z madeži', So, [0, 1.62, 0.05], [4.1, 0.8, 0.1], { w: 4.02, h: 0.9, clip: 0.74 }, So);
  spot('vrata', 'Izhodna vrata', E, [DX, 1.05, 0.08], [1.05, 2.1, 0.2], { at: [DX + 0.1, 1.05, 0.05], w: 0.86, h: 1.25, clip: 0.85 }, E);
  spot('predal', 'Predal', counter, [0, 0.66, 0.34], [0.96, 0.5, 0.12], { at: [0, 0.68, 0.38], w: 0.96, h: 0.78, dir: [0, 0.3, 1], clip: 0.8 });

  { const v = S.spots.at(-1).view, dir = V(0, 1.25, 1).normalize();                                  // odprt predal pogledaš bolj od zgoraj
    S.drawerOpen = { ...v, dir, up: dir.clone().cross(v.right), center: v.center.clone().add(V(0, 0.02, 0.12)), h: 0.85, clip: 1 }; }

  /* ---------- kar se da prijeti v pogledu od blizu ---------- */
  S.grab = { predal: [], ura: [], sef: [], vrata: [] };
  const grab = (where, parent, at, size, data2) => { const m = new THREE.Mesh(box(...size)); m.visible = false; m.position.set(...at); m.userData.grab = data2; parent.add(m); S.grab[where].push(m); return m; };
  for (let i = 0; i < 4; i++) grab('predal', drawer, [wheelX(i), 0, 0.06], [0.18, 0.4, 0.06], { t: 'wheel', i });
  for (const x of [-0.42, 0.42]) grab('predal', drawer, [x, 0, 0.07], [0.09, 0.3, 0.06], { t: 'pull' });
  grab('predal', S.crankItem, [0.07, 0, 0.06], [0.36, 0.2, 0.26], { t: 'takeCrank' });
  grab('ura', S.clockNow, [0, -0.03, 0.1], [0.56, 0.62, 0.06], { t: 'hands' });
  for (let k = 0; k < 9; k++) grab('sef', face, [...keyPos(k), 0.05], [0.158, 0.158, 0.04], { t: 'key', k });
  grab('sef', sf, [0, 0, 0.1], [0.5, 0.6, 0.06], { t: 'takeKey' });
  grab('vrata', door, [HX - 0.06, HY - 0.05, 0.1], [0.34, 0.42, 0.1], { t: 'door' });

  /* okvir za tipkovnico, viden skozi vse leče */
  { const g = S.ring = new THREE.Group(), white = glow(1.6, 1.6, 1.6), hot = glow(1, 0, 0); g.visible = false;
    for (const [w, h, x, y] of [[1, 0.05, 0, 0.5], [1, 0.05, 0, -0.5], [0.05, 1, 0.5, 0], [0.05, 1, -0.5, 0]]) { const m = new THREE.Mesh(box(w, h, 0.02)); reg(m, { oko: white, toplota: hot, uv: white, rentgen: white, preteklost: white }); m.position.set(x, y, 0); g.add(m); } }
  S.ringAt = (where, i) => {
    S.ring.visible = where === 'predal' || where === 'sef';
    if (where === 'predal') { drawer.add(S.ring); S.ring.position.set(wheelX(i), 0, 0.09); S.ring.scale.set(0.165, 0.24, 1); }
    if (where === 'sef') { const [x, y] = keyPos(i); face.add(S.ring); S.ring.position.set(x, y, 0.055); S.ring.scale.set(0.15, 0.15, 1); }
  };
  return S;
}
