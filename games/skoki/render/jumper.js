/* =====================================================================
   SMUČARSKI SKOKI — render/jumper.js: proceduralni 3D skakalec: drže in gibanje
   (telo in dres: telo.js, oprema: oprema.js). Poza izhaja iz stanja simulacije (drža, odriv, V-položaj,
   nagib, mahanje z rokami, priprava, telemark, dve nogi, dotik, padec).
   Videz je parameter (skin): dres, čelada, smuči, zastava — fizika je za vse enaka.
   Lokalni koordinatni sistem: izhodišče = vezi smuči (točka iz simulacije),
   +x = naprej vzdolž smuči, +y = gor pravokotno na smuči, z = levo/desno.
   V letu: V-položaj s skupaj repi smuči in razprtimi konicami, roke ob telesu,
   tokovnice in plapolanje dresa, ko je let blizu optimalnega (v.glide).
   ===================================================================== */
import * as THREE from 'three';
import { dres, telo } from './telo.js';
import { glava, rokavica, smuckaSCevljem } from './oprema.js';

export const DEFAULT_SKIN = { id: 'osnovni', suit: '#e63946', suit2: '#ffffff', helmet: '#ffd23f', skis: '#1d3557', skiTip: '#ffd23f', flag: ['#ffffff', '#1e66ff', '#e3263a'], goggles: '#ff7a1a' };
export const GHOST_SKIN = { id: 'ghost', suit: '#9fe8ff', suit2: '#ffffff', helmet: '#cfffff', skis: '#9fe8ff', skiTip: '#ffffff', flag: ['#ffffff', '#ffffff', '#ffffff'], goggles: '#ffffff' };

const L_SHIN = 0.47, L_THIGH = 0.47, L_TORSO = 0.6, L_UARM = 0.31, L_FARM = 0.29;
const MIR_KOT = 0.025, MIR_DEL = 0.45;   // mirne smuči v letu (samo izris): prikazani kot = MIR_KOT + MIR_DEL · kot iz simulacije
const SKI_TAIL = 1.02;   // od vezi do repa smuči (vezi so malo za sredino)

/* ---------------- poze (2D v ravnini smuči: pelvis, kot trupa, roke, stopala)
   arm = kot nadlakti glede na trup (−180 = ob telesu nazaj), armOut = razmik rok od telesa (m), v = kot V (°) */
const POSES = {
  sit:    { px: -0.35, py: 0.5, torso: 75, arm: -160, elbow: 30, fF: 0.05, fB: -0.05, v: 0, head: 10, armOut: 0.04 },
  tuck:   { px: -0.3, py: 0.48, torso: 10, arm: -168, elbow: 6, fF: 0.0, fB: 0.0, v: 0, head: 38, armOut: 0.02 },
  stand:  { px: -0.02, py: 0.93, torso: 82, arm: -100, elbow: 10, fF: 0.0, fB: 0.0, v: 0, head: 5, armOut: 0.1 },
  push:   { px: 0.22, py: 0.9, torso: 38, arm: -160, elbow: 6, fF: 0, fB: 0, v: 4, head: 22, armOut: 0.06 },
  fly:    { px: 0.79, py: 0.64, torso: 11, arm: -172, elbow: 4, fF: 0, fB: 0, v: 38, head: 16, armOut: 0.15 },
  sitair: { px: 0.45, py: 0.72, torso: 46, arm: -150, elbow: 14, fF: 0, fB: 0, v: 26, head: 15, armOut: 0.24 },
  prep:   { px: 0.25, py: 0.85, torso: 62, arm: -60, elbow: 25, fF: 0, fB: 0, v: 6, head: 10, armOut: 0.3 },
  tele:   { px: 0.0, py: 0.7, torso: 80, arm: -72, elbow: 8, fF: 0.42, fB: -0.42, v: 0, head: 0, armOut: 0.46, wide: 1 },
  teleP:  { px: -0.06, py: 0.5, torso: 60, arm: -62, elbow: 12, fF: 0.42, fB: -0.42, v: 0, head: 8, armOut: 0.44, wide: 0.9 },
  two:    { px: -0.12, py: 0.6, torso: 58, arm: -40, elbow: 30, fF: 0.03, fB: -0.03, v: 0, head: 10, armOut: 0.3 },
  touch:  { px: -0.3, py: 0.42, torso: 40, arm: -95, elbow: 0, fF: 0.1, fB: -0.1, v: 0, head: 10, armOut: 0.3 },
  plug:   { px: -0.1, py: 0.78, torso: 66, arm: -120, elbow: 30, fF: 0, fB: 0, v: -34, head: 4, armOut: 0.24 },
  cheer:  { px: -0.02, py: 0.92, torso: 84, arm: 55, elbow: 10, fF: 0, fB: 0, v: 0, head: -5, armOut: 0.22 },
  // padec: drsenje na hrbtu (noge naprej, kolena pokrčena) in na trebuhu (glava naprej, roke iztegnjene)
  slideB: { px: -0.74, py: 0.15, torso: 168, arm: -170, elbow: 14, fF: 0.08, fB: -0.14, v: 14, head: 18, armOut: 0.42 },
  slideF: { px: 0.8, py: 0.17, torso: -2, arm: 12, elbow: 22, fF: 0.04, fB: -0.1, v: 26, head: 24, armOut: 0.34 },
  fall:   { px: -0.1, py: 0.35, torso: 0, arm: 30, elbow: 40, fF: 0.2, fB: -0.2, v: 18, head: 0, armOut: 0.3 },
};
for (const p of Object.values(POSES)) p.wide ??= 0;   // 1 = roke široko vstran (telemark)
const KEYS = Object.keys(POSES.tuck);

function lerpPose(a, b, t) { const o = {}; for (const k of KEYS) o[k] = a[k] + (b[k] - a[k]) * t; return o; }

/** Drža, zavrtena okrog gležnjev za kot open (rad); v: delež razprtja smuči v V. */
function leanPose(p, open, v) {
  const a = Math.max(-0.35, Math.min(1.25, open || 0)), c = Math.cos(a), s = Math.sin(a), y = p.py - 0.16;
  return { ...p, px: p.px * c - y * s, py: 0.16 + p.px * s + y * c, torso: p.torso + a * 180 / Math.PI, v: p.v * v };
}

/** 2-kostna IK v ravnini: stopalo (fx, fy) → koleno proti +x (naprej). */
function knee(fx, fy, px, py, l1, l2) {
  const dx = px - fx, dy = py - fy;
  let d = Math.hypot(dx, dy);
  d = Math.min(d, l1 + l2 - 1e-4);
  const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const base = Math.atan2(dy, dx);
  const ang = base - a;   // koleno naprej
  return [fx + Math.cos(ang) * l1, fy + Math.sin(ang) * l1];
}

/**
 * @param {Object} skin
 * @param {{ghost?:boolean}} opt
 */
export function makeJumper(skin = DEFAULT_SKIN, { ghost = false, tok = true } = {}) {
  const root = new THREE.Group();        // položaj + nagib (pitch)
  const body = new THREE.Group();        // padec: dodatna rotacija
  root.add(body);
  const mk = (color, o = {}) => ghost
    ? new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.38, emissive: color, emissiveIntensity: 0.9, depthWrite: false, roughness: 0.4 })
    : new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o });
  const M = {
    dres: mk(skin.suit, { roughness: 0.62 }), koza: mk('#e8b98f', { roughness: 0.6 }), usta: mk('#a8584c'), celada: mk(skin.helmet, { roughness: 0.2, metalness: 0.12 }),
    ocala: ghost ? mk(skin.goggles) : new THREE.MeshStandardMaterial({ color: skin.goggles, roughness: 0.06, metalness: 0.85, envMapIntensity: 1.8, side: THREE.DoubleSide }),
    temno: mk('#14171c', { roughness: 0.5, side: THREE.DoubleSide }), trak: mk(skin.suit2, { roughness: 0.7, side: THREE.DoubleSide }), smuci: mk(skin.skis, { roughness: 0.25, metalness: 0.1, side: THREE.DoubleSide }), rob: mk('#22262d', { roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide }),
    cevelj: mk('#1d2129', { roughness: 0.45 }), podplat: mk('#d9dde2'), pas: mk(skin.skiTip, { roughness: 0.5 }), vez: mk('#b4bbc4', { roughness: 0.28, metalness: 0.75 }), rokavica: mk('#1b1f26', { roughness: 0.7 }),
  };
  if (!ghost) { Object.assign(M.dres, dres(skin), { bumpScale: 1.5 }); M.dres.color.set('#ffffff'); }

  // smuči s čevlji (vsaka v svoji skupini za V-položaj in telemark zamik)
  const skis = [1, -1].map(side => { const g = smuckaSCevljem(M, skin, { ghost }); g.position.z = side * 0.12; body.add(g); return g; });
  const T = telo(M.dres), head = glava(M, skin, { ghost }), hands = [1, -1].map(side => rokavica(M.rokavica, side));
  body.add(T.mesh, head, ...hands);
  const vrat = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.12, 14), M.koza); body.add(vrat);

  // tokovnice: tanke prosojne črte, ki v dobrem letu drsijo mimo telesa in smuči (občutek vzgona)
  const flows = [];
  if (!ghost && tok) {
    const fm = new THREE.MeshBasicMaterial({ color: '#e8f6ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const lanes = [[0.05, 0.55], [0.08, -0.55], [0.55, 0.32], [0.62, -0.3], [0.95, 0.18], [0.3, 0.75], [0.3, -0.75], [-0.04, 0.0]];
    lanes.forEach(([y, z], i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9 + (i % 3) * 0.35, 0.014), fm);
      m.rotation.x = Math.PI / 2 * (i % 2);   // polovica vodoravno, polovica pokončno (vidno z več strani)
      m.position.set(0, y, z); m.renderOrder = 6; m.userData.ph = i * 0.37; m.userData.sp = 1 + (i % 4) * 0.18;
      root.add(m); flows.push(m);
    });
    flows.mat = fm;
  }
  if (ghost) root.traverse(o => { o.castShadow = false; o.renderOrder = 5; });

  let cur = { ...POSES.sit };
  let flailT = 0, flutT = 0, glideS = 0, flowT = 0, mir = 0;

  /**
   * Nastavi pozo iz posnetka stanja.
   * @param {Object} v {x, y, pitch, phase, crouch, air, alpha, prep, landType, landT, fallen, flail, cheer, t, glide, windH, speed}
   * @param {number} dt
   */
  function pose(v, dt) {
    root.position.set(v.x, v.y, v.z || 0);
    let target, k = 12;
    // DSJ 4: smuči so v mirnem letu skoraj vodoravne in bliže telesu. V simulaciji nihajo od +20° do −10°, izris razpon stisne
    // (samo videz; pred pristankom se popravek izteče, da se smuči poravnajo s snegom kot v simulaciji)
    const mirC = v.phase === 'air' && v.air > 0.3 && !v.prep && !v.fallen ? 1 : 0;
    mir += (mirC - mir) * (v.snap ? 1 : 1 - Math.exp(-(mirC ? 4 : 11) * Math.max(0, dt)));
    const dvig = v.phase === 'air' && !v.fallen ? mir * (MIR_KOT - (1 - MIR_DEL) * v.pitch) : 0;
    if (v.fallen && (v.fallen === 'inrun' || v.phase !== 'air')) { target = v.fallen === 'nose' ? POSES.slideF : POSES.slideB; k = 9; }
    else if (v.phase === 'gate') target = POSES.sit;
    else if (v.phase === 'inrun') { target = v.ext > 0 ? lerpPose(POSES.tuck, POSES.push, v.ext) : lerpPose(POSES.stand, POSES.tuck, v.crouch); if (v.ext > 0) k = 30; }
    else if (v.phase === 'air') {
      if (v.air < 0) target = POSES.tuck;
      else if (v.fallen) { target = POSES.fall; }
      else if (v.prep) { target = POSES.prep; k = 14; }
      else {
        // telo in smuči sta v simulaciji ločena: letalno držo zavrtimo okrog gležnjev za toliko, kolikor je telo bolj pokonci
        const u = Math.min(1, v.air / 0.55), sitK = v.air < 0.6 ? 0 : Math.max(0, Math.min(1, (v.alpha - 36) / 30));
        target = leanPose(lerpPose(POSES.fly, POSES.sitair, sitK), v.open - sitK * 0.3 - dvig * 0.7, u * u * (3 - 2 * u));
        k = 26;
      }
    } else {
      // pristanek in iztek
      const lt = v.landT;
      const kind = v.fallen ? 'fall' : v.landType;
      if (kind === 'fall') target = POSES.fall;
      else if (kind === 'touch') target = lt < 0.9 ? POSES.touch : POSES.stand;
      else if (kind === 'tele') target = lt < 0.16 ? POSES.teleP : lt < 1.9 ? POSES.tele : lt < 2.6 ? (v.cheer ? POSES.cheer : POSES.stand) : POSES.plug;   // udarec v globok počep, telemark ~2 s, nato plug (DSJ 4)
      else target = lt < 0.8 ? POSES.two : lt < 2.7 ? (v.cheer ? POSES.cheer : POSES.stand) : POSES.plug;
      k = lt < 0.2 ? 30 : 6;
    }
    const a = 1 - Math.exp(-k * Math.max(0, dt));
    cur = lerpPose(cur, target, v.snap ? 1 : a);
    const p = { ...cur };
    // mahanje z rokami ob nestabilnosti
    if (v.flail && v.phase === 'air' && !v.prep && !v.fallen) { flailT += dt * 14; p.arm = -110 + Math.sin(flailT) * 60; p.elbow = 30 + Math.sin(flailT * 1.3) * 20; }
    // jadranje (zglajeno): dres plapola, roke rahlo »nosijo« zrak
    glideS += ((v.glide || 0) - glideS) * Math.min(1, dt * 6);
    const inFlight = v.phase === 'air' && v.air >= 0.3 && !v.prep && !v.fallen;
    if (inFlight) {
      flutT += dt * (22 + (v.speed || 25) * 0.6);
      const fl = (0.4 + glideS) * 0.9;
      p.arm += Math.sin(flutT) * fl; p.elbow += Math.sin(flutT * 1.7) * fl * 0.8; p.head += Math.sin(flutT * 0.9) * fl * 0.5;
      p.armOut += glideS * 0.04;
    }

    // pri prevračanju glava ne sme pod sneg: telo se dvigne za toliko, kolikor bi se pogreznilo
    if (v.fallen && v.fallen !== 'inrun') root.position.y += Math.max(0, -Math.sin(v.rel + 0.2) * 1.4 - (v.phase === 'air' ? Math.max(0, v.hag) : 0));
    root.rotation.set(v.phase === 'air' ? v.roll || 0 : 0, 0, v.pitch + dvig, 'ZYX');
    // padec: po udarcu drsi po snegu, se počasi zavrti okrog navpičnice, nagne na bok in poskakuje na neravninah
    body.position.set(0, 0, 0); body.rotation.set(0, 0, 0);
    if (v.fallen && (v.fallen === 'inrun' || v.phase !== 'air')) {
      const d = v.slid || 0, t = v.slideT || 0, hit = Math.min(1, t / 0.5), on = hit * hit * (3 - 2 * hit);
      const fast = Math.min(1, (v.speed || 0) / 16), air = v.phase === 'air', bump = air ? 0 : fast;
      // v smučini je prostora malo (ograja), na doskočišču ga lahko obrne počez ali z glavo naprej
      const yaw = v.side * on * (0.28 * Math.sin(d / 7) + (v.fallen === 'nose' ? 0.8 : 1.5) * (1 - Math.exp(-(v.outSlid || 0) / 22)));
      const lean = v.side * on * (v.fallen === 'nose' ? 0.4 : 1) * (0.3 + 0.22 * Math.sin(d * 0.31) * fast);
      body.rotation.set(lean, yaw, 0, 'YXZ');
      // vrti se okrog bokov, ne okrog stopal
      const c = Math.cos(yaw), sn = Math.sin(yaw);
      body.position.set(p.px * (1 - c), Math.abs(lean) * 0.14 + bump * 0.06 * Math.abs(Math.sin(d * 0.9)) + (air ? 0 : 0.3 * Math.exp(-4 * t) * Math.abs(Math.sin(t * 8))), p.px * sn);
      // ohlapne roke, noge in glava
      const w = Math.sin(d * 0.8) * fast, w2 = Math.sin(d * 0.53 + 1) * fast;
      p.arm += w * 16; p.elbow += w2 * 14; p.torso += w2 * 4; p.head += w * 6; p.fF += w2 * 0.07; p.fB -= w * 0.07; p.v += w * 8;
    }

    // smuči: V-položaj (repi skupaj, konici narazen), telemark zamik
    const half = p.v * Math.PI / 360;
    skis.forEach((g, i) => {
      const side = i === 0 ? 1 : -1;
      const raz = Math.max(0, Math.min(1, p.v / 38)) * (v.phase === 'air' && !v.fallen ? 1 : 0);   // v letu: drsna ploskev malo navzven, repa narazen (med V in H)
      g.rotation.set(-side * 0.34 * raz, -side * half, 0);
      // rep smučke (x = −SKI_TAIL) ostane blizu sredine; vezi se ob V nekoliko razmaknejo
      if (p.v < 0) { g.position.z = side * (0.12 - Math.sin(half) * 0.9); g.position.x = i === 0 ? p.fF : p.fB; return; }   // plug: konici skupaj, repa narazen
      g.position.z = side * (0.12 * (1 - p.v / 60) + 0.065 * (p.v / 60) + Math.sin(half) * SKI_TAIL * (p.v / 60) + 0.13 * raz);
      g.position.x = i === 0 ? p.fF : p.fB;
    });
    // noge (IK) od stopal do medenice; v V-položaju stopala sledijo smučem
    const tr = p.torso * Math.PI / 180, kolena = [];
    // hrbet je v zaletu in letu rahlo usločen, pokonci raven
    T.trup(p.px, p.py, tr, 0.045 * Math.max(0, Math.cos(tr)));
    [1, -1].forEach((side, i) => {
      const fx = i === 0 ? p.fF : p.fB, fy = 0.16, fz = skis[i].position.z, hz = side * 0.088;
      const [kx, ky] = knee(fx, fy, p.px, p.py, L_SHIN, L_THIGH);
      kolena.push(kx, ky);
      T.okoncina(i, [p.px, p.py, hz], [kx, ky, (fz + hz) / 2 + side * 0.01], [fx - 0.016, fy + 0.09, fz], side);
    });
    T.kroj(p.px, p.py, (kolena[0] + kolena[2]) / 2, (kolena[1] + kolena[3]) / 2, Math.abs(kolena[0] - kolena[2]) / 0.5);
    const cx = Math.cos(tr), cy = Math.sin(tr);
    const sx = p.px + cx * L_TORSO * 0.9, sy = p.py + cy * L_TORSO * 0.9;
    const hx0 = p.px + cx * (L_TORSO + 0.21), hy0 = p.py + cy * (L_TORSO + 0.21);
    vrat.position.set(p.px + cx * (L_TORSO + 0.1), p.py + cy * (L_TORSO + 0.1), 0); vrat.rotation.z = tr - Math.PI / 2;
    head.position.set(hx0, hy0, 0);
    head.rotation.set(0, 0, tr - Math.PI / 2 + p.head * Math.PI / 180);
    [1, -1].forEach((side, i) => {
      const a1 = tr + p.arm * Math.PI / 180, a2 = a1 + p.elbow * Math.PI / 180 * (side > 0 ? 1 : 1.1);
      const kr = 1 - 0.72 * p.wide, lu = L_UARM * kr, lf = L_FARM * kr;   // v ravnini smuči so roke krajše, ko so iztegnjene vstran
      const ex = sx + Math.cos(a1) * lu, ey = sy + Math.sin(a1) * lu;
      const hx = ex + Math.cos(a2) * lf, hy = ey + Math.sin(a2) * lf;
      const ze = side * (0.215 + p.armOut * 0.6), zh = side * (0.21 + p.armOut);
      T.okoncina(2 + i, [sx, sy, side * 0.155], [ex, ey, ze], [hx, hy, zh], side);
      hands[i].position.set(hx, hy, zh); hands[i].rotation.set(0, -Math.atan2(zh - ze, L_FARM), a2, 'ZYX');
    });
    T.konec();

    // tokovnice: vidne le v letu, močnejše pri dobrem jadranju in čelnem vetru, slabše v hrbtnem
    if (flows.length) {
      const wk = Math.max(0.5, Math.min(1.5, 1 + (v.windH || 0) * 0.2));
      const op = inFlight ? Math.min(0.55, glideS * 0.45 * wk) * Math.min(1, (v.air - 0.3) * 3) : 0;
      flows.mat.opacity += (op - flows.mat.opacity) * Math.min(1, dt * 8);
      flows.forEach(m => { m.visible = flows.mat.opacity > 0.01; });
      if (flows.mat.opacity > 0.01) {
        flowT += dt * (v.speed || 25) * 0.22;
        flows.forEach(m => {
          const u = (flowT * m.userData.sp + m.userData.ph) % 1;
          m.position.x = 1.9 - u * 3.8;
          m.scale.x = 0.6 + Math.sin(u * Math.PI) * 0.6;
        });
      }
    }
  }

  function dispose() {
    root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { o.material.map?.dispose(); o.material.bumpMap?.dispose(); o.material.dispose(); } });
  }
  return { root, pose, dispose };
}
