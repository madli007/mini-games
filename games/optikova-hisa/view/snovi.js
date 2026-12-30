/* OPTIKOVA HIŠA — snovi.js: videz snovi za prosto oko in preteklost: letnice in drobne lise na barvanih ploskvah, odsev v medenini, risani les, omet, tapete in preproga, sij pod svetilko, pokrit naslanjač. */
import * as THREE from 'three';

/** Dodatek Lambertovemu materialu: drobne lise, na lesu letnice vzdolž daljše stranice (atribut aOs iz solid()). */
function detajl(s) {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aOs; varying vec3 vL, vOs;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position; vOs = aOs;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vL, vOs;
float oh(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float on(vec3 p){ vec3 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(mix(oh(i), oh(i + vec3(1,0,0)), f.x), mix(oh(i + vec3(0,1,0)), oh(i + vec3(1,1,0)), f.x), f.y), mix(mix(oh(i + vec3(0,0,1)), oh(i + vec3(1,0,1)), f.x), mix(oh(i + vec3(0,1,1)), oh(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
{ float os = dot(vOs, vec3(1.)); vec3 q = vL + 7.3; float lisa = on(q * 7.) * .6 + on(q * 31.) * .4 - .5;
  #ifdef LES
    float let = on(q * mix(vec3(38.), mix(vec3(95.), vec3(2.6), vOs), os) + lisa * 1.5) - .5; diffuseColor.rgb *= 1. + let * .62 + lisa * .24;
  #elif defined(USE_MAP)
    diffuseColor.rgb *= 1. + lisa * .07;
  #else
    diffuseColor.rgb *= 1. + lisa * .20 + (on(q * mix(vec3(60.), mix(vec3(80.), vec3(4.), vOs), os)) - .5) * .10;
  #endif
}`);
}
const kljuc = () => 'optik-detajl';
/** les: izrazite letnice. */
export function lam(color, { les = false, ...o } = {}) {
  const m = new THREE.MeshLambertMaterial({ color, ...o });
  if (les) m.defines = { ...m.defines, LES: 1 };
  m.onBeforeCompile = detajl; m.customProgramCacheKey = kljuc;
  return m;
}
/** Daljša stranica škle: po njej tečejo letnice. */
export function letnice(geo) {
  if (geo.type !== 'BoxGeometry' || geo.attributes.aOs) return;
  const { width: a, height: b, depth: c } = geo.parameters, m = Math.max(a, b, c), n = geo.attributes.position.count, v = new Float32Array(n * 3), i = m === a ? 0 : m === b ? 1 : 2;
  for (let k = 0; k < n; k++) v[k * 3 + i] = 1;
  geo.setAttribute('aOs', new THREE.BufferAttribute(v, 3));
}

/** Odsev sobe v kovini: temna tla, topla luč in svetlo okno. Ena slika za vse sobe, zato je ne sproščamo. */
let soba = null;
function odsev() {
  if (soba) return soba;
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 128);
  for (const [k, b] of [[0, '#e9b56a'], [0.22, '#a8794a'], [0.46, '#6b4d33'], [0.54, '#2b1a10'], [1, '#120a06']]) g.addColorStop(k, b);
  c.fillStyle = g; c.fillRect(0, 0, 256, 128); c.filter = 'blur(3px)';
  c.fillStyle = '#fff1cf'; c.beginPath(); c.ellipse(128, 22, 26, 9, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(20, 26, 18, 8, 0, 0, 7); c.fill(); c.fillStyle = '#cfdcf2'; c.fillRect(196, 34, 13, 22); c.fillRect(66, 36, 9, 18);
  soba = new THREE.CanvasTexture(cv); soba.mapping = THREE.EquirectangularReflectionMapping; soba.colorSpace = THREE.SRGBColorSpace;
  return soba;
}
export const shiny = (color, s = 60) => new THREE.MeshPhongMaterial({ color, shininess: s, specular: 0x998866, envMap: odsev(), combine: THREE.MixOperation, reflectivity: s >= 60 ? 0.34 : 0.2 });

/* ---------- risane površine ---------- */
/** Deske v platno w × h; ležeče, pokončne zavrti klicatelj. cele = brez stikov po dolžini in brez grč (pohištvo in plošče ugank: temna lisa bi bila lahko videti kot namig). */
export function deske(c, w, h, [base, dark], n, r, cele = false) {
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  const ph = h / n;
  const deska = (x0, x1, y) => {
    c.save(); c.beginPath(); c.rect(x0, y, x1 - x0, ph); c.clip();
    const t = r(); c.fillStyle = t > 0.62 ? `rgba(255,214,160,${(t - 0.62) * 0.26})` : `rgba(0,0,0,${(0.62 - t) * 0.34})`; c.fillRect(x0, y, x1 - x0, ph);
    c.strokeStyle = dark; const grca = !cele && r() < 0.42 ? [x0 + (0.15 + r() * 0.7) * (x1 - x0), y + (0.25 + r() * 0.5) * ph, ph * (0.06 + r() * 0.07)] : null;
    for (let k = 0, m = Math.max(7, ph / 5 | 0); k < m; k++) {
      const yy = y + (k + r()) / m * ph, nih = ph * 0.05; c.globalAlpha = 0.07 + r() * 0.2; c.lineWidth = 0.6 + r() * 1.7; c.beginPath();
      for (let x = x0; x <= x1 + 24; x += 24) { let d = Math.sin(x * 0.006 + k * 0.5 + y) * nih; if (grca) { const e = (x - grca[0]) / (grca[2] * 4), v = yy - grca[1]; d += Math.sign(v || 1) * grca[2] * 1.3 * Math.exp(-e * e) * Math.exp(-Math.abs(v) / (ph * 0.3)); } x === x0 ? c.moveTo(x, yy + d) : c.lineTo(x, yy + d); }
      c.stroke();
    }
    if (grca) { c.globalAlpha = 0.55; c.fillStyle = dark; c.beginPath(); c.ellipse(grca[0], grca[1], grca[2] * 1.5, grca[2], 0, 0, 7); c.fill(); }
    c.globalAlpha = 0.16; c.fillStyle = '#ffe2b4'; c.fillRect(x0, y + 1.5, x1 - x0, Math.max(1.5, ph * 0.03)); c.globalAlpha = 0.3; c.fillStyle = '#000'; c.fillRect(x0, y + ph * 0.95, x1 - x0, ph * 0.05);
    c.globalAlpha = 0.6; c.fillStyle = dark; for (const x of [x0 + 9, x1 - 9]) for (const k of [0.25, 0.75]) { c.beginPath(); c.arc(x, y + ph * k, 1.8, 0, 7); c.fill(); }
    c.restore();
    c.globalAlpha = 0.85; c.strokeStyle = dark; c.lineWidth = Math.max(2, w / 420); c.strokeRect(x0, y, x1 - x0, ph); c.globalAlpha = 1;
  };
  for (let i = 0; i < n; i++) { if (cele) { deska(0, w, i * ph); continue; } const x = (0.15 + r() * 0.7) * w; deska(0, x, i * ph); deska(x, w, i * ph); }
}
/** Mehka tema ob robovih; [levo, zgoraj, desno, spodaj] = širina v točkah. */
export function robovi(c, w, h, [l, t, d, b], a = 0.5) {
  for (const [x0, y0, x1, y1, on] of [[0, 0, l, 0, l], [0, 0, 0, t, t], [w, 0, w - d, 0, d], [0, h, 0, h - b, b]]) if (on) { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(12,7,4,${a})`); g.addColorStop(0.35, `rgba(12,7,4,${a * 0.4})`); g.addColorStop(1, 'rgba(12,7,4,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
}
/** Opaž s poglobljenimi polji, spodaj zidna letev. */
export function opaz(c, w, h, barvi, n, r) {
  c.save(); c.translate(w, 0); c.rotate(Math.PI / 2); deske(c, h, w, barvi, n * 2, r, true); c.restore();
  const p = w / n, letev = h * 0.12;
  for (let i = 0; i < n; i++) {
    const x = i * p + p * 0.14, y = h * 0.11, a = p * 0.72, b = h - letev - h * 0.2;
    c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x, y, a, b); c.lineWidth = 5; c.strokeStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.moveTo(x, y + b); c.lineTo(x, y); c.lineTo(x + a, y); c.stroke();
    c.strokeStyle = 'rgba(255,214,160,.26)'; c.beginPath(); c.moveTo(x + a, y); c.lineTo(x + a, y + b); c.lineTo(x, y + b); c.stroke(); c.lineWidth = 2; c.strokeStyle = 'rgba(255,214,160,.13)'; c.strokeRect(x + 11, y + 11, a - 22, b - 22);
  }
  c.fillStyle = 'rgba(0,0,0,.32)'; c.fillRect(0, h - letev, w, letev); c.fillStyle = 'rgba(255,214,160,.25)'; c.fillRect(0, h - letev, w, 3); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, h - letev - 4, w, 4);
  robovi(c, w, h, [w * 0.06, h * 0.1, w * 0.06, 0], 0.45);
}
/** Star omet: madeži, sledi vode od stropa in razpoke. */
export function omet(c, w, h, barva, [temna, svetla], r) {
  c.fillStyle = barva; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 150; i++) { c.fillStyle = `rgba(${r() > 0.5 ? temna : svetla},${0.02 + r() * 0.05})`; c.beginPath(); c.ellipse(r() * w, r() * h, 14 + r() * 110, 9 + r() * 60, r() * 3, 0, 7); c.fill(); }
  for (let i = 0; i < 26; i++) { const x = r() * w, d = 50 + r() * 240, g = c.createLinearGradient(0, 0, 0, d); g.addColorStop(0, `rgba(${temna},${0.05 + r() * 0.12})`); g.addColorStop(1, `rgba(${temna},0)`); c.fillStyle = g; c.fillRect(x, 0, 5 + r() * 26, d); }
  for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${r() > 0.5 ? temna : svetla},.10)`; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1); }
  c.strokeStyle = 'rgba(30,30,26,.38)';
  for (let i = 0; i < 6; i++) { let x = r() * w, y = r() * 60; c.lineWidth = 0.8 + r(); c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 9; k++) c.lineTo(x += r() * 26 - 13, y += 6 + r() * 13); c.stroke(); }
  robovi(c, w, h, [w * 0.05, h * 0.09, w * 0.05, 0], 0.42);
}
/** Tapeta leta 1974: progi, venci listov in cvet, natisnjen z rahlo senco. */
export function tapeta(c, w, h, { paper, stripe, motif }) {
  c.fillStyle = paper; c.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 64) { c.fillStyle = stripe; c.fillRect(x, 0, 30, h); c.fillStyle = `rgba(${motif},.28)`; c.fillRect(x - 4, 0, 1.4, h); c.fillRect(x + 32.6, 0, 1.4, h); }
  const cvet = (x, y, k) => {
    const list = (dx, dy, a, l, s) => { c.beginPath(); c.ellipse(x + dx, y + dy, s, l, a, 0, 7); c.fill(); };
    list(0, 0, 0, 13, 6); list(-9, 8, 0.8, 9, 4); list(9, 8, -0.8, 9, 4); if (k) { list(-6.5, -9, -0.5, 5.5, 2.2); list(6.5, -9, 0.5, 5.5, 2.2); c.beginPath(); c.arc(x, y - 17, 2.2, 0, 7); c.fill(); c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y + 12); c.quadraticCurveTo(x + 5, y + 24, x, y + 36); c.stroke(); }
  };
  for (let y = 20; y < h; y += 58) for (let x = 15; x < w; x += 64) {
    c.fillStyle = c.strokeStyle = 'rgba(40,18,8,.22)'; cvet(x + 1.4, y + 1.8, true); c.fillStyle = c.strokeStyle = `rgba(${motif},.62)`; cvet(x, y, true);
    c.fillStyle = stripe; c.beginPath(); c.ellipse(x, y + 1, 2.2, 6.5, 0, 0, 7); c.fill();
    c.fillStyle = `rgba(${motif},.38)`; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(x + 32 + Math.cos(k * 1.571) * 4, y + 29 + Math.sin(k * 1.571) * 4, 2.6, 0, 7); c.fill(); }
  }
  robovi(c, w, h, [w * 0.05, h * 0.08, w * 0.05, 0], 0.36);
}
/** Preproga: tkana obroba, medaljoni in resice na krajših straneh. */
export function preproga(c, w, h, [a, b, d], r) {
  c.fillStyle = a; c.fillRect(0, 0, w, h);
  c.strokeStyle = b; c.lineWidth = 12; c.strokeRect(26, 22, w - 52, h - 44); c.lineWidth = 3; c.strokeRect(46, 42, w - 92, h - 84); c.strokeRect(68, 64, w - 136, h - 128);
  c.fillStyle = d; const zob = (x, y) => { c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x + 7, y); c.lineTo(x, y + 6); c.lineTo(x - 7, y); c.fill(); };
  for (let x = 58; x < w - 50; x += 18) { zob(x, 53); zob(x, h - 53); } for (let y = 72; y < h - 60; y += 18) { zob(57, y); zob(w - 57, y); }
  for (let i = 0; i < 5; i++) {
    const x = 104 + i * (w - 208) / 4, y = h / 2, romb = (k, s) => { c.fillStyle = s; c.beginPath(); c.moveTo(x, y - 74 * k); c.lineTo(x + 35 * k, y); c.lineTo(x, y + 74 * k); c.lineTo(x - 35 * k, y); c.fill(); };
    romb(1, d); romb(0.74, a); romb(0.52, b); romb(0.26, a);
  }
  for (let y = 0; y < h; y += 3) { c.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.11})`; c.fillRect(0, y, w, 1.3); } for (let x = 0; x < w; x += 4) { c.fillStyle = `rgba(255,235,205,${r() * 0.06})`; c.fillRect(x, 0, 1.4, h); }
  for (let y = 0; y < h; y += 4) { c.fillStyle = r() > 0.3 ? '#cdbd9b' : '#8f8068'; c.fillRect(0, y, 11, 2.6); c.fillRect(w - 11, y, 11, 2.6); c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, y + 2.6, 11, 1.4); c.fillRect(w - 11, y + 2.6, 11, 1.4); }
}
/** Miza, na kateri stoji maketa: temne deske, ki se izgubijo v temo, s senco pod podstavkom. pol = delež polovice platna do roba podstavka. */
export function miza(c, w, pol, r) {
  deske(c, w, w, ['#5a3a24', '#1a0d06'], 13, r);
  const m = w / 2, R = pol * m; c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, 0, w, w);
  c.save(); c.shadowColor = 'rgba(0,0,0,.95)'; c.shadowBlur = w * 0.07; c.fillStyle = '#000'; for (let i = 0; i < 2; i++) c.fillRect(m - R, m - R, R * 2, R * 2); c.restore();
  const g = c.createRadialGradient(m, m, m * 0.5, m, m, m); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalCompositeOperation = 'destination-in'; c.fillStyle = g; c.fillRect(0, 0, w, w);
}

/** Lijak svetlobe pod svetilko; od blizu ugasne, da ne prekrije namigov. */
export const snop = barva => new THREE.ShaderMaterial({
  uniforms: { b: { value: new THREE.Color(barva) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: 'varying vec3 vN, vP; varying float vY; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; vY = uv.y; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: 'uniform vec3 b; varying vec3 vN, vP; varying float vY; void main(){ vec3 v = cameraPosition - vP; float d = length(v), f = abs(dot(normalize(vN), v / d)); gl_FragColor = vec4(b * vY * vY * f * f * .075 * smoothstep(3.5, 7., d), 1.); }',
});

/** Škatla z zaobljenimi robovi (r = polmer): oblazinjeno pohištvo, litoželezna peč, blago. */
export function mehka(w, h, d, r = 0.05) {
  const g = new THREE.BoxGeometry(w, h, d, 10, 10, 10), p = g.attributes.position, n = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3(), H = [w / 2 - r, h / 2 - r, d / 2 - r], S = [w, h, d];
  for (let i = 0; i < p.count; i++) {
    a.fromBufferAttribute(p, i);
    for (let k = 0; k < 3; k++) { const v = a.getComponent(k) / S[k] * 10, s = Math.sign(v), q = Math.abs(v); a.setComponent(k, q <= 2 ? v / 2 * H[k] : s * (H[k] + (q - 2) / 3 * r)); }   // notranji pas je raven, zadnji trije so rob
    b.set(...[0, 1, 2].map(k => Math.min(H[k], Math.max(-H[k], a.getComponent(k))))); a.sub(b);
    if (a.lengthSq() < 1e-9) a.fromBufferAttribute(n, i);
    a.normalize(); n.setXYZ(i, a.x, a.y, a.z); b.addScaledVector(a, r); p.setXYZ(i, b.x, b.y, b.z);
  }
  return g;
}

/** Kos pohištva pod rjuho: zaobljena škatla, ki se pri tleh naguba. */
export function rjuha(w, h, d, gube = 0.05) {
  const g = new THREE.SphereGeometry(1, 56, 30), p = g.attributes.position, z = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), k = p.getZ(i), q = Math.hypot(x, k) || 1e-6, cu = x / q, su = k / q, t = Math.max(0, 0.75 - (z(y, 0.32) * 0.5 + 0.5)), a = Math.atan2(su, cu), f = 1 + gube * t * (1.4 + Math.sin(a * 17) + 0.6 * Math.sin(a * 29 + 1.7)), R = z(q, 0.32);
    p.setXYZ(i, z(cu, 0.34) * R * w / 2 * f, z(y, 0.32) * h / 2 + h / 2, z(su, 0.34) * R * d / 2 * f);
  }
  g.computeVertexNormals();
  return g;
}
