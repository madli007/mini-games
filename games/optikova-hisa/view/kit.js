/* OPTIKOVA HIŠA — kit.js: gradniki sob (stene, tla, luč, omara, predal, slika, vrata, okno, napis, drobnarije); vsak ima podobo za vse leče. */
import * as THREE from 'three';
import { V, box, createStage } from './stage.js';
import { deske, lam, mehka, miza, omet, opaz, preproga, rjuha, robovi, shiny, snop, tapeta } from './snovi.js';

export { V, box, lam, mehka, shiny };
export const cyl = (r, h, n = 24, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n);
export const disc = (r, h, n = 36) => cyl(r, h, n).rotateX(Math.PI / 2);
export const glow = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
export const WALL = 2.8;                                   // višina sten

/** Privzeta paleta; soba jo dopolni s svojo. Pari so [danes, 1974]. */
export const PALETTE = {
  wall: '#6f7f74', wallStains: ['40,52,46', '150,160,140'], paper: '#b5713c', stripe: 'rgba(120,58,28,.45)', motif: '244,205,130',
  floor: [['#6b472f', '#23130b'], ['#9a6236', '#4a2812']], wainscot: [['#51402f', '#1d120b'], ['#7d4424', '#371a0b']],
  furniture: [['#7a4b2c', '#2d170b'], ['#a8683a', '#4a240f']], panel: [['#6d4327', '#28130a'], ['#96582e', '#4a240f']],
  rug: [['#4d4a52', '#77716a', '#5d5a60'], ['#8e2b25', '#e3b45c', '#c9803a']], shade: [['#2f5a4a', '#1d3a2e'], ['#c1622b', '#7a3510']], door: ['#54362a', '#8d5631'], doorPanel: ['#64412f', '#a4683c'],
  light: ['#ffca85', '#ffd79a'], sky: ['#a9b4c9', '#ffe6b8'], ground: ['#6a4c34', '#8a5632'], stain: [0.62, 0.68, 0.58],
};

export function createKit(room, palette = {}) {
  const S = createStage(room), P = { ...PALETTE, ...palette }, { solid, inner, decal, scene, keep } = S;
  const noise = (n => () => ((n = (n * 16807) % 2147483647) / 2147483647))(4242);       // ponovljiv šum za risane materiale (samo videz)
  function tex(w, h, draw, mask = false) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
    const t = keep(new THREE.CanvasTexture(cv));
    if (!mask) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }
  /** Maska iz belih znakov (za decal); blur = sij. */
  const glyphs = (w, h, draw, blur = 0) => tex(w, h, c => { c.fillStyle = c.strokeStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; if (blur) { c.shadowColor = '#fff'; c.shadowBlur = blur; } draw(c); }, true);
  /** Deske; rob = mehka tema ob robovih (tla), N = velikost platna. */
  const wood = (barvi, planks, vertical = false, { N = 512, rob = 0 } = {}) => lam('#fff', { map: tex(N, N, (c, w, h) => { c.save(); if (vertical) { c.translate(w, 0); c.rotate(Math.PI / 2); } deske(c, w, h, barvi, planks, noise, !rob); c.restore(); if (rob) robovi(c, w, h, [rob * w, rob * w, rob * w, rob * w], 0.55); }) });
  const wainscot = (barvi, n = 9) => lam('#fff', { map: tex(1536, 288, (c, w, h) => opaz(c, w, h, barvi, n, noise)) });
  const wallNow = () => tex(1536, 936, c => { c.scale(1.5, 1.5); omet(c, 1024, 624, P.wall, P.wallStains, noise); }), wallPast = () => tex(1536, 936, c => { c.scale(1.5, 1.5); tapeta(c, 1024, 624, P); });
  const rugTex = barve => lam('#fff', { map: tex(1024, 680, c => { c.scale(2, 2); preproga(c, 512, 340, barve, noise); }) });
  const halo = S.halo, round = tex(128, 128, c => { c.fillStyle = '#fff'; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); }, true), blank = tex(4, 4, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 4, 4); }, true);
  const print = tex(128, 128, c => {                       // prstni odtis: topla lisa z rebri
    const g = c.createRadialGradient(64, 64, 6, 64, 64, 60); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.beginPath(); c.ellipse(64, 64, 48, 60, 0, 0, 7); c.fill();
    c.globalCompositeOperation = 'destination-out'; c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.5)';
    for (let r = 10; r < 60; r += 11) { c.beginPath(); c.ellipse(64, 72, r * 0.75, r, 0, Math.PI * 1.02, Math.PI * 1.98); c.stroke(); }
  }, true);
  const M = {
    dark: lam('#4a2f1e', { les: true }), wood: lam('#8a5a36', { les: true }), brass: shiny('#c79a45'), iron: shiny('#5a6166', 40), steel: lam('#69757b'), ivory: lam('#efe5cc'), cloth: lam('#cfc8b8'), black: lam('#1c1a19'),
    red: lam('#8d2f2a'), white: lam('#e9e4d6'), grey: lam('#b9b4aa'), green: lam('#3f5d4a'), glass: lam('#a9c7cc', { transparent: true, opacity: 0.22, depthWrite: false }),
    furniture: wood(P.furniture[0], 4), furniturePast: wood(P.furniture[1], 4), panel: wood(P.panel[0], 5, true), panelPast: wood(P.panel[1], 5, true),
  };
  const group = (parent, [x, y, z] = [0, 0, 0], ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); return g; };

  /* ---------- soba ---------- */
  /** Tla, štiri stene in luč za danes in za leto 1974; half = pol stranice. Vrne stene { N, E, S, W } (z gleda v sobo). */
  function shell({ half = 2.3 } = {}) {
    const lights = (era, i, spotI, hemiI, pointI) => {
      const g = new THREE.Group(), s = new THREE.SpotLight(P.light[i], spotI, 12, 1.22, 0.55, 1.6), p = new THREE.PointLight(P.light[i], pointI, 9, 1.7);
      s.position.set(0.1, 2.62, 0.25); s.target.position.set(0.1, 0, 0.2); s.castShadow = true;
      s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.002; s.shadow.normalBias = 0.02; s.shadow.camera.near = 0.3; s.shadow.autoUpdate = false; s.shadow.needsUpdate = true;
      p.position.set(0.1, 1.95, 0.25);
      const f = new THREE.DirectionalLight(P.sky[i], hemiI * 0.35); f.position.set(0.5, 0.7, 1.4);                   // nežna polnilna luč, da so sprednje ploskve berljive
      g.add(s, s.target, p, f, new THREE.HemisphereLight(P.sky[i], P.ground[i], hemiI)); scene.add(g);
      S.lights.push({ era, group: g, shadow: s.shadow });
    };
    lights('oko', 0, 13, 1.7, 5.5); lights('preteklost', 1, 17, 1.9, 5);
    const w = half * 2 + 0.24, view = m => ({ [S.NOW]: m, [S.THEN]: m }), plinth = S.reg(new THREE.Mesh(box(w + 0.22, 0.1, w + 0.22), M.dark), view(M.dark)), trim = S.reg(new THREE.Mesh(box(w + 0.06, 0.025, w + 0.06), M.brass), view(M.brass));
    // podstavek makete in miza pod njim: samo za oko in preteklost, leče ju ne kažejo
    const R = w * 1.04, desk = keep(new THREE.MeshBasicMaterial({ transparent: true, color: new THREE.Color(0.2, 0.17, 0.15), map: tex(1024, 1024, c => miza(c, 1024, (w / 2 + 0.11) / R, noise)) })), table = S.reg(new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2).rotateX(-Math.PI / 2), desk), view(desk));
    trim.position.y = -0.15; plinth.position.y = -0.21; table.position.y = -0.262; scene.add(plinth, trim, table);
    const wn = lam('#fff', { map: wallNow() }), wp = lam('#fff', { map: wallPast() }), wainN = wainscot(P.wainscot[0]), wainP = wainscot(P.wainscot[1]);
    solid(scene, box(w, 0.14, w), wood(P.floor[0], 11, false, { N: 1024, rob: 0.07 }), { past: wood(P.floor[1], 11, false, { N: 1024, rob: 0.07 }), x: 'wall', temp: 0.07, cast: false, at: [0, -0.07, 0] });
    return Object.fromEntries(['N', 'E', 'S', 'W'].map((id, i) => {
      const a = [0, -Math.PI / 2, Math.PI, Math.PI / 2][i], g = group(scene, [-Math.sin(a) * half, 0, -Math.cos(a) * half], a);
      solid(g, box(w, WALL, 0.12), wn, { past: wp, x: 'wall', temp: 0.1, cast: false, at: [0, WALL / 2, -0.06] });
      solid(g, box(half * 2, 0.86, 0.03), wainN, { past: wainP, x: 'wall', temp: 0.085, cast: false, at: [0, 0.43, 0.015] });
      solid(g, box(half * 2, 0.05, 0.05), M.dark, { x: null, temp: 0.12, cast: false, at: [0, 0.88, 0.025] });
      const crown = S.reg(new THREE.Mesh(box(w, 0.07, 0.17), M.dark), view(M.dark)); crown.position.set(0, WALL + 0.02, -0.045); crown.receiveShadow = true; g.add(crown);      // letev na vrhu stene
      for (let k = -3; k <= 3; k++) inner(g, box(0.05, WALL, 0.05), 'soft', [k * half * 0.313, WALL / 2, -0.06]);        // nosilci v steni
      g.updateMatrixWorld();
      S.walls.push({ id, g, inward: V(Math.sin(a), 0, Math.cos(a)), at: g.position.clone() });
      return [id, g];
    }));
  }
  const rug = (w, d, x, z) => solid(scene, box(w, 0.012, d), rugTex(P.rug[0]), { past: rugTex(P.rug[1]), x: null, temp: 0.09, cast: false, lines: false, at: [x, 0.006, z] });
  function lamp() {
    const g = group(scene, [0.1, 2.32, 0.25]), shade = ([c, e]) => lam(c, { side: THREE.DoubleSide, emissive: e });
    solid(g, cyl(0.008, 0.6, 6), M.black, { at: [0, 0.4, 0], cast: false, temp: 0.2, x: 'solid', lines: false });
    solid(g, cyl(0.24, 0.2, 28, 0.06), shade(P.shade[0]), { past: shade(P.shade[1]), cast: false, temp: 0.36, at: [0, 0.06, 0] });
    solid(g, new THREE.SphereGeometry(0.07, 18, 12), glow(5, 3.6, 1.9), { past: glow(6, 4.6, 2.6), cast: false, temp: 0.95, x: 'bone', lines: false, at: [0, -0.04, 0] });
    solid(g, new THREE.TorusGeometry(0.24, 0.007, 8, 40).rotateX(Math.PI / 2), M.brass, { x: null, cast: false, lines: false, at: [0, -0.04, 0] }).userData.mats.toplota = null;
    const now = snop(P.light[0]), then = snop(P.light[1]), cone = S.reg(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 1.5, 2.2, 48, 1, true), now), { [S.NOW]: now, [S.THEN]: then }); cone.position.set(0, -1.15, 0); cone.renderOrder = 5; g.add(cone);
  }
  /** Oblazinjen naslanjač; seat in back = temperaturi sedala in naslona, o = možnosti solid. */
  function armchair(g, cloth, o = {}, seat = 0.12, back = 0.12) {
    const q = { ...o, lines: false }, put = (geo, m, at, t = 0.1) => solid(g, geo, m, { ...q, temp: t, at });
    put(mehka(0.66, 0.2, 0.62, 0.035), cloth, [0, 0.22, 0]); put(mehka(0.5, 0.15, 0.56, 0.06), cloth, [0, 0.385, 0.05], seat);
    put(mehka(0.66, 0.66, 0.17, 0.075), cloth, [0, 0.62, -0.25], back).rotation.x = -0.1; put(mehka(0.46, 0.4, 0.12, 0.055), cloth, [0, 0.62, -0.17], back).rotation.x = -0.1;
    for (const x of [-0.32, 0.32]) { put(mehka(0.13, 0.36, 0.62, 0.04), cloth, [x, 0.34, 0.02]); put(new THREE.CapsuleGeometry(0.075, 0.5, 6, 16).rotateX(Math.PI / 2), cloth, [x, 0.52, 0.02]); put(disc(0.05, 0.012, 20), M.dark, [x, 0.52, 0.345]); }
    for (const x of [-0.27, 0.27]) for (const z of [-0.24, 0.26]) put(cyl(0.018, 0.13, 10, 0.028), M.dark, [x, 0.065, z]);
  }
  /** Naslanjač pod rjuho; o = možnosti solid (npr. era). */
  function sheeted(g, o = {}) {
    for (const [w, h, d, x, z] of [[0.7, 0.5, 0.68, 0, 0.02], [0.74, 1.0, 0.27, 0, -0.24], [0.2, 0.68, 0.7, -0.32, 0.03], [0.2, 0.68, 0.7, 0.32, 0.03]]) solid(g, rjuha(w, h, d), M.cloth, { temp: 0.12, lines: false, ...o, at: [x, 0, z] });
  }

  /* ---------- stene ---------- */
  /** Slika: danes le madež in žebelj, leta 1974 okvir z motivom draw(c, 376, 488). clue = namig, ki ga nosi: pred časom je okvir zakrit. */
  function picture(wall, x, y, draw, { frame = M.dark, clue = null } = {}) {
    const o = { era: 'past', lines: false }, sheet = f => lam('#fff', { map: tex(376, 488, f) });
    decal(wall, 0.5, 0.64, blank, { [S.NOW]: P.stain.map(v => v * 0.97) }, [x, y, 0.004]);
    inner(wall, disc(0.012, 0.1, 10), 'bone', [x, y + 0.27, -0.01]);
    solid(wall, box(0.52, 0.66, 0.03), frame, { ...o, at: [x, y, 0.016] });
    const art = solid(wall, new THREE.PlaneGeometry(0.47, 0.61), sheet(c => { c.fillStyle = '#f7ecd0'; c.fillRect(0, 0, 376, 488); c.strokeStyle = '#c9b184'; c.lineWidth = 5; c.strokeRect(12, 12, 352, 464); draw(c, 376, 488); }), { ...o, cast: false, at: [x, y, 0.0325] });
    if (clue) S.clue(clue, art, solid(wall, new THREE.PlaneGeometry(0.47, 0.61), sheet(c => { const g = c.createLinearGradient(0, 0, 376, 0); for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, i % 2 ? '#b8ab90' : '#d9cdb2'); c.fillStyle = g; c.fillRect(0, 0, 376, 488); }), { ...o, cast: false, at: [x, y, 0.033] }));
    return art;
  }
  /** Napis na steni ali pohištvu; look pove, skozi katere leče se vidi. */
  const sign = (parent, w, h, lines, at, { look = { oko: [0.03, 0.024, 0.02], preteklost: [0.03, 0.02, 0.012] }, board = M.white, size = 60 } = {}) => {
    if (board) solid(parent, box(w, h, 0.02), board, { x: 'soft', temp: 0.12, cast: false, at });
    const W = Math.round(w * 800), H = Math.round(h * 800);
    return decal(parent, w, h, glyphs(W, H, c => { c.font = `bold ${size}px Georgia, serif`; lines.forEach((t, i) => c.fillText(t, W / 2, H / 2 + (i - (lines.length - 1) / 2) * size * 1.25, W - 24)); }), look, [at[0], at[1], at[2] + 0.012]);
  };
  /** Kratka oznaka (številka, črka), vidna skozi vse leče; ink = barva s prostim očesom. */
  const label = (parent, text, size, at, ink = [0.03, 0.024, 0.02], era = 'both') => decal(parent, size * Math.max(1, text.length * 0.62), size, glyphs(Math.round(96 * Math.max(1, text.length * 0.62)), 96, (c => { c.font = 'bold 78px Georgia, serif'; c.fillText(text, 48 * Math.max(1, text.length * 0.62), 52); })), S.only({ oko: ink, preteklost: ink, toplota: 0.3, uv: [0.1, 0.06, 0.3], rentgen: [0.2, 0.5, 0.32] }, era), at);
  /** Vhodna vrata s kljuko; vrne { door (vrti y), lever (vrti z), at: [x, y] kljuke v vratih }. */
  function door(wall, x, { w = 0.94, h = 2.08 } = {}) {
    const street = tex(128, 256, (c, a, b) => { const g = c.createLinearGradient(0, 0, 0, b); g.addColorStop(0, '#1b2744'); g.addColorStop(0.6, '#4b5f86'); g.addColorStop(1, '#222b3d'); c.fillStyle = g; c.fillRect(0, 0, a, b); const r = c.createRadialGradient(80, 80, 2, 80, 80, 60); r.addColorStop(0, '#fff3c4'); r.addColorStop(1, 'rgba(255,220,140,0)'); c.fillStyle = r; c.fillRect(0, 0, a, b); });
    solid(wall, box(w + 0.14, h + 0.08, 0.05), M.dark, { at: [x, h / 2 + 0.03, 0.02], temp: 0.11, x: 'soft' });
    solid(wall, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: street }), { past: glow(1.4, 1.1, 0.7), x: null, temp: 0.03, lines: false, cast: false, at: [x, h / 2, 0.047] });
    const d = group(wall, [x - w / 2, 0, 0.075]), hx = w - 0.13, hy = 1.03;
    solid(d, box(w, h, 0.05), lam(P.door[0]), { past: lam(P.door[1]), temp: 0.1, at: [w / 2, h / 2, 0] });
    for (const [y, k] of [[1.55, 0.72], [0.48, 0.66]]) {
      solid(d, box(w - 0.2, k + 0.06, 0.012), M.dark, { temp: 0.09, x: null, cast: false, lines: false, at: [w / 2, y, 0.026] });
      solid(d, box(w - 0.26, k, 0.02), lam(P.doorPanel[0]), { past: lam(P.doorPanel[1]), temp: 0.12, x: 'soft', at: [w / 2, y, 0.03] });
    }
    solid(d, box(0.075, 0.3, 0.014), M.brass, { x: 'soft', temp: 0.12, at: [hx, hy - 0.05, 0.032], lines: false });
    solid(d, disc(0.022, 0.06, 14), M.brass, { x: 'solid', temp: 0.13, at: [hx, hy, 0.06], lines: false });
    const lever = group(d, [hx, hy, 0.09]);
    solid(lever, box(0.19, 0.034, 0.024), M.brass, { x: 'solid', temp: 0.14, at: [-0.08, 0, 0], lines: false });
    solid(d, disc(0.011, 0.02, 10), M.black, { x: 'solid', temp: 0.08, at: [hx, hy - 0.13, 0.036], lines: false, cast: false });
    for (const [a, b, dx, dy] of [[0.13, 0.2, 0, -0.07], [0.12, 0.03, 0.05, -0.13], [0.03, 0.12, -0.03, -0.06]]) inner(d, box(a, b, 0.02), 'solid', [hx + dx, hy + dy, 0]);
    return { door: d, lever, at: [hx, hy] };
  }
  function windowAt(wall, x, y) {
    const sky = (a, b, moon) => new THREE.MeshBasicMaterial({ map: tex(256, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = moon; c.beginPath(); c.arc(180, 70, 22, 0, 7); c.fill(); c.fillStyle = 'rgba(10,12,20,.75)'; for (let i = 0; i < 7; i++) { const px = i * 40 - 10, py = 170 + noise() * 36; c.fillRect(px, py, 38, 100); c.beginPath(); c.moveTo(px - 4, py); c.lineTo(px + 19, py - 24); c.lineTo(px + 42, py); c.fill(); } }) });
    solid(wall, box(1.16, 1.16, 0.05), M.dark, { at: [x, y, 0.02], temp: 0.11, x: 'soft' });
    solid(wall, new THREE.PlaneGeometry(1.04, 1.04), sky('#141d3a', '#46557c', '#e9ecd8'), { past: sky('#f0b45c', '#fbe3a6', '#fff8dc'), x: null, temp: 0.02, lines: false, cast: false, at: [x, y, 0.047] });
    for (const r of [0, Math.PI / 2]) solid(wall, box(1.06, 0.035, 0.03), M.dark, { x: null, temp: 0.1, at: [x, y, 0.055], lines: false, cast: false }).rotation.z = r;
  }

  /* ---------- pohištvo ---------- */
  /** Pult ali omarica z odprtino za predal na sredini (h = višina plošče). */
  function counter(at) {
    const g = group(scene, at), o = { past: M.furniturePast };
    solid(g, box(2.0, 0.06, 0.74), M.furniture, { ...o, at: [0, 0.98, 0] }); solid(g, box(1.88, 0.95, 0.03), M.furniture, { ...o, at: [0, 0.475, -0.3] });
    for (const x of [-0.925, 0.925]) solid(g, box(0.03, 0.95, 0.6), M.furniture, { ...o, at: [x, 0.475, 0] });
    for (const x of [-0.7, 0.7]) solid(g, box(0.44, 0.95, 0.03), M.furniture, { ...o, at: [x, 0.475, 0.3] });
    solid(g, box(0.98, 0.42, 0.03), M.furniture, { ...o, at: [0, 0.21, 0.3] }); solid(g, box(0.98, 0.05, 0.03), M.furniture, { ...o, at: [0, 0.925, 0.3] });
    solid(g, box(0.98, 0.02, 0.6), M.dark, { at: [0, 0.41, 0], lines: false });
    return g;
  }
  /** Predal za counter; odpreš ga s premikom z (0,3 zaprt → 0,66 odprt). */
  function drawer(parent) {
    const g = group(parent, [0, 0.66, 0.3]);
    solid(g, box(0.95, 0.46, 0.04), M.wood, { past: lam('#b9743f'), temp: 0.12, at: [0, 0, 0.012] });
    solid(g, box(0.86, 0.02, 0.5), M.dark, { at: [0, -0.2, -0.26], lines: false });
    for (const x of [-0.43, 0.43]) solid(g, box(0.02, 0.3, 0.5), M.dark, { at: [x, -0.06, -0.26], lines: false });
    solid(g, box(0.86, 0.3, 0.02), M.dark, { at: [0, -0.06, -0.5], lines: false });
    for (const x of [-0.42, 0.42]) solid(g, disc(0.03, 0.05), M.brass, { x: 'solid', temp: 0.13, at: [x, 0, 0.06], lines: false });
    return g;
  }
  /** Omara s steklom in policami (spodaj zaprta). Vrne skupino. */
  function cabinet(wall, at, shelves = [1.0, 1.4]) {
    const g = group(wall, at);
    solid(g, box(1.1, 0.62, 0.46), M.furniture, { past: M.furniturePast, at: [0, 0.31, 0] });
    for (const x of [-0.53, 0.53]) for (const z of [-0.21, 0.21]) solid(g, box(0.04, 1.3, 0.04), M.dark, { x: 'soft', at: [x, 1.27, z], lines: false });
    solid(g, box(1.14, 0.05, 0.5), M.dark, { at: [0, 1.94, 0] });
    for (const y of shelves) solid(g, box(1.04, 0.018, 0.42), M.wood, { at: [0, y, 0] });
    solid(g, box(1.04, 1.3, 0.006), M.glass, { x: 'wall', temp: 0.14, at: [0, 1.27, 0.215], cast: false }).userData.mats = { oko: M.glass, preteklost: M.glass };
    return g;
  }

  /* ---------- drobnarije ---------- */
  function glasses(parent, at, rot, mat, era = 'both') {
    const g = group(parent, at), o = { era, x: 'solid', lines: false }; g.rotation.set(-0.5, rot, 0);
    for (const s of [-1, 1]) { solid(g, new THREE.TorusGeometry(0.05, 0.007, 8, 24), mat, { ...o, at: [s * 0.062, 0, 0] }); solid(g, cyl(0.004, 0.13, 6).rotateX(Math.PI / 2), mat, { ...o, at: [s * 0.112, 0.015, -0.065] }); }
    solid(g, box(0.03, 0.008, 0.008), mat, { ...o, at: [0, 0.012, 0] });
    return g;
  }
  function crank(parent, k = 1, era = 'both') {
    const g = group(parent), o = { era, x: 'bone', temp: 0.14, lines: false }; g.scale.setScalar(k);
    solid(g, cyl(0.016, 0.16, 12).rotateX(Math.PI / 2), M.brass, { ...o, at: [0, 0, 0] }); solid(g, box(0.2, 0.034, 0.02), M.brass, { ...o, at: [0.09, 0, 0.075] }); solid(g, cyl(0.022, 0.1, 14).rotateX(Math.PI / 2), M.red, { ...o, at: [0.18, 0, 0.13] });
    return g;
  }
  function doorKey(parent) {
    const g = group(parent), o = { x: 'bone', temp: 0.13, lines: false };
    solid(g, new THREE.TorusGeometry(0.042, 0.011, 10, 24), M.brass, { ...o, at: [0, 0.085, 0] }); solid(g, cyl(0.01, 0.16, 10), M.brass, { ...o, at: [0, -0.035, 0] });
    solid(g, box(0.045, 0.018, 0.012), M.brass, { ...o, at: [0.024, -0.1, 0] }); solid(g, box(0.034, 0.016, 0.012), M.brass, { ...o, at: [0.019, -0.07, 0] });
    return g;
  }
  /** Steklo leče v medeninastem obroču, obrnjeno v smer z. */
  function lensGlass(parent, at, color, { r = 0.1, glow: e = '#000', opacity = 1, era = 'both' } = {}) {
    const g = group(parent, at), o = { era, lines: false };
    solid(g, new THREE.TorusGeometry(r, r * 0.13, 10, 36), M.brass, { ...o, x: 'solid', temp: 0.13 });
    solid(g, disc(r * 0.95, 0.012, 36), lam(color, { emissive: e, transparent: opacity < 1, opacity }), { ...o, x: 'soft', temp: 0.12 });
    return g;
  }
  /** Vrtljiva kljuka z rozeto (kot v door), kot samostojen predmet. */
  function handle(parent) {
    const g = group(parent), o = { x: 'bone', temp: 0.13, lines: false };
    solid(g, disc(0.024, 0.07, 14), M.brass, { ...o, at: [0.09, 0, -0.03] }); solid(g, box(0.2, 0.036, 0.026), M.brass, { ...o, at: [0, 0, 0] });
    return g;
  }
  /** Žica ali cev v rentgenu skozi točke. */
  function pipe(parent, pts, r, kind = 'wire') {
    for (let i = 1; i < pts.length; i++) {
      const a = V(...pts[i - 1]), b = V(...pts[i]), m = inner(parent, cyl(r, a.distanceTo(b), 8), kind);
      m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
      if (i < pts.length - 1) inner(parent, new THREE.SphereGeometry(r, 8, 6), kind).position.copy(b);
    }
  }
  /** Ud ali palica med točkama (privzeto samo leto 1974; za ljudi, ujete sredi giba). */
  function limb(g, a, b, r, m, era = 'past') {
    const A = V(...a), B = V(...b), o = solid(g, new THREE.CapsuleGeometry(r, A.distanceTo(B), 5, 12), m, { era, lines: false });
    o.position.copy(A).lerp(B, 0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), B.sub(A).normalize());
    return o;
  }
  /** Človek leta 1974, ujet sredi giba, vedno brez obraza; gleda v +z. h = višina do temena (tudi pri sedečem velja višina stoječega),
      head = velikost glave (otroci 1,25), arms = [leva, desna] kot { e: komolec, h: dlan } glede na trup, era 'now' = človek iz našega časa. Vrne { g, up, head, hands: [leva, desna] }. */
  function person(parent, at, ry = 0, { h = 1.72, coat = '#857b68', legs = '#3a3a46', hair = '#6e675c', skin = '#b07a52', sit = false, skirt = false, head: hs = 1, lean = 0, turn = 0, arms = [], era = 'past' } = {}) {
    const o = { era, lines: false }, part = (q, a, b, k, m) => limb(q, a, b, k, m, era), g = group(parent, at, ry), y0 = sit ? 0.5 : 0.84, [c, l, r, s] = [coat, legs, hair, skin].map(x => lam(x)), ball = (q, a = 18, b = 12) => new THREE.SphereGeometry(q, a, b);
    g.scale.setScalar(h / (1.58 + 0.15 * hs));
    for (const x of [-0.1, 0.1]) if (sit) { part(g, [x, 0.53, 0.02], [x, 0.53, 0.4], 0.08, l); part(g, [x, 0.5, 0.42], [x, 0.08, 0.44], 0.062, l); } else part(g, [x, 0.07, x * 0.3], [x, 0.8, 0], 0.075, l);
    if (skirt) solid(g, sit ? box(0.42, 0.14, 0.5) : cyl(0.3, 0.5, 20, 0.17), c, { ...o, at: sit ? [0, 0.55, 0.2] : [0, 0.62, 0] });
    const up = group(g, [0, y0, 0]); up.rotation.x = lean;
    solid(up, cyl(0.205, 0.56, 20, 0.175), c, { ...o, at: [0, 0.24, 0] }); solid(up, ball(0.195, 20, 12), c, { ...o, at: [0, 0.5, 0] }).scale.set(1, 0.5, 0.8);
    part(up, [0, 0.54, 0], [0, 0.64, 0.01], 0.052, s);
    const top = group(up, [0, 0.74, 0.015]); top.rotation.y = turn;
    solid(top, ball(0.128 * hs, 22, 16), s, o).scale.set(0.92, 1.08, 1); solid(top, ball(0.139 * hs, 22, 14), r, { ...o, at: [0, 0.022, -0.028] }).scale.set(0.96, 0.92, 0.94);
    const hands = [-1, 1].map((k, i) => {
      const a = arms[i] || {}, e = a.e || [k * 0.27, 0.27, 0.06], p = a.h || [k * 0.15, 0.2, 0.32];
      part(up, [k * 0.19, 0.49, 0], e, 0.055, c); part(up, e, p, 0.045, c); solid(up, ball(0.05, 12, 10), s, { ...o, at: p });
      return group(up, p);
    });
    return { g, up, head: top, hands };
  }
  return Object.assign(S, { mehka, papers: { now: wallNow, past: wallPast }, person, THREE, P, M, tex, glyphs, wood, halo, round, blank, print, noise, group, shell, rug, lamp, armchair, sheeted, wainscot, picture, sign, door, windowAt, counter, drawer, cabinet, glasses, crank, doorKey, label, lensGlass, handle, pipe, limb });
}
