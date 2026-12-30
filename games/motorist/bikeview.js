/* =====================================================================
   MOTORIST — bikeview.js: model motorja in voznika: sestavi oblike iz motor.js in voznik.js, materiale in vzmetenje. Deli se ujemajo s telesi fizike
   (config.js → BIKE), poza voznika pride iz bike.js (riderPose / poseFrom).
   ===================================================================== */
import * as THREE from 'three';
import { BIKE as B } from './config.js';
import { DEFAULT_COLORS } from './gear.js';
import { sasija, kolo, vzmet, risbaPlastike } from './motor.js';
import { Voznik } from './voznik.js';

/** Privzete barve (oprema iz trgovine: gear.js → colorsOf). */
export { DEFAULT_COLORS };

const UP = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();

/**
 * Materiali. ghost: barva (enobarven prosojen ghost) · tint: prosojen ghost v barvah opreme (dirka v živo, ghost z opremo).
 * Oprema: c.metal (zrcalen okvir in rezervoar), c.glow (žareč rezervoar in poudarki), c.helmetMetal.
 */
function makeMats(c, ghost, tint, opacity) {
  const plain = ghost || tint;
  const M = (color, rough = 0.5, metal = 0, glow = false) => (plain
    ? new THREE.MeshBasicMaterial({ color: tint ? color : ghost, transparent: true, opacity, depthWrite: false })
    : new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...(glow ? { emissive: color, emissiveIntensity: 0.9 } : {}) }));
  const met = c.metal ? [0.12, 1] : null;
  const m = {
    frame: M(c.frame, met ? met[0] : 0.35, met ? met[1] : 0.7), tank: M(c.tank, met ? met[0] : 0.3, met ? met[1] : 0.05, c.glow), accent: M(c.accent, 0.4, 0, c.glow), dark: M('#23242c', 0.7), tire: M('#17171a', 0.95),
    rim: M('#c8ccd8', 0.3, 0.9), rimD: M(c.accent, 0.35, 0.5, c.glow), engine: M('#8a8e98', 0.42, 0.8), plate: M('#f4f4ee', 0.5), telo: M(c.suit, 0.8), helmet: M(c.helmet, c.helmetMetal ? 0.1 : 0.25, c.helmetMetal ? 1 : 0), sencnik: M(c.accent, 0.4), visor: M(c.visor, 0.08, 0.6), glove: M('#1d1f28', 0.8), skorenj: M(c.suit2, 0.5),
  };
  if (!plain) { m.tank.map = risbaPlastike(c); m.tank.color.set('#ffffff'); if (c.glow) { m.tank.emissive.set('#ffffff'); m.tank.emissiveMap = m.tank.map; } }
  return m;
}

export class BikeView {
  /** lite: brez čepov gum in naper (ghosti drugih na šibkejših napravah) · tint + opacity: prosojen v barvah opreme */
  constructor(parent, { colors = DEFAULT_COLORS, ghost = null, tint = false, opacity = 0.3, shadows = true, lite = false } = {}) {
    this.root = new THREE.Group(); parent.add(this.root);
    this.lite = lite;
    const c = { ...DEFAULT_COLORS, ...colors }, m = this.m = makeMats(c, ghost, tint, opacity);
    this.ghost = !!(ghost || tint);
    this.geos = new Set();
    this.shadows = shadows && !this.ghost;
    this.chassis = new THREE.Group(); this.root.add(this.chassis);
    for (const [k, g] of Object.entries(sasija())) this._mesh(g, m[k], this.chassis);
    const w = kolo(lite);
    [this.rear, this.front] = [0, 1].map(() => { const g = new THREE.Group(); this.root.add(g); for (const [k, q] of Object.entries(w)) this._mesh(q, m[k], g); return g; });
    const valj = r => new THREE.CylinderGeometry(r, r, 1, 12), kvader = (x, z) => new THREE.BoxGeometry(x, 1, z), spring = vzmet();
    this.links = {};   // veriga in vzmet sta pri prosojnem motorju skriti
    for (const [k, g, mat] of [['shockR', spring, m.accent], ['shockB', valj(0.02), m.rim], ['swingL', kvader(0.052, 0.026), m.engine], ['swingR', kvader(0.052, 0.026), m.engine], ['chainA', kvader(0.011, 0.012), m.dark], ['chainB', kvader(0.011, 0.012), m.dark],
      ['forkL', valj(0.021), m.rim], ['forkR', valj(0.021), m.rim], ['slideL', valj(0.031), m.accent], ['slideR', valj(0.031), m.accent], ['guardL', kvader(0.055, 0.014), m.plate], ['guardR', kvader(0.055, 0.014), m.plate]]) this.links[k] = this._mesh(g, mat, this.root);
    this.voznik = new Voznik(this.root, m, c, { ghost: this.ghost, senca: this.shadows, dodaj: (g, mat, p) => this._mesh(g, mat, p) });
    this.head = this.voznik.head;
    if (this.ghost) for (const k of ['chainA', 'chainB', 'shockR']) this.links[k].visible = false;
  }
  _mesh(geo, mat, parent) {
    this.geos.add(geo);
    const q = new THREE.Mesh(geo, mat);
    q.castShadow = this.shadows; q.receiveShadow = this.shadows;
    parent.add(q);
    return q;
  }
  /** Del dolžine 1 med točkama (z odmikom v globino). */
  _link(q, a, b, z0 = 0, z1 = z0) {
    v1.set(a[0], a[1], z0); v2.set(b[0], b[1], z1).sub(v1);
    const l = Math.max(0.01, v2.length());
    q.position.copy(v1).addScaledVector(v2, 0.5);
    q.quaternion.setFromUnitVectors(UP, v2.divideScalar(l));
    q.scale.set(1, l, 1);
  }

  /**
   * @param {{x,y,a, rx,ry,ra, fx,fy,fa, pose}} s položaj šasije, koles in poza voznika
   */
  update(s) {
    const K = this.links;
    this.chassis.position.set(s.x, s.y, 0); this.chassis.rotation.z = s.a;
    this.rear.position.set(s.rx, s.ry, 0); this.rear.rotation.z = s.ra;
    this.front.position.set(s.fx, s.fy, 0); this.front.rotation.z = s.fa;
    const c = Math.cos(s.a), n = Math.sin(s.a), g = p => [s.x + p[0] * c - p[1] * n, s.y + p[0] * n + p[1] * c], med = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    const R = [s.rx, s.ry], F = [s.fx, s.fy], piv = g([-0.12, -0.06]), top = g([0.4, 0.44]);
    this._link(K.swingL, piv, R, -0.085); this._link(K.swingR, piv, R, 0.085);
    const vrh = g([-0.16, 0.24]), dno = med(piv, R, 0.45);
    this._link(K.shockR, med(vrh, dno, 0.15), med(vrh, dno, 0.85)); this._link(K.shockB, vrh, dno);
    // veriga na strani z < 0: zgornji in spodnji krak med zobnikoma
    const l = Math.hypot(R[0] - piv[0], R[1] - piv[1]) || 1, ox = -(R[1] - piv[1]) / l, oy = (R[0] - piv[0]) / l;
    this._link(K.chainA, [piv[0] + ox * 0.032, piv[1] + oy * 0.032], [R[0] + ox * 0.098, R[1] + oy * 0.098], -0.061); this._link(K.chainB, [piv[0] - ox * 0.032, piv[1] - oy * 0.032], [R[0] - ox * 0.098, R[1] - oy * 0.098], -0.061);
    const mid = med(top, F, 0.58);
    for (const [k, z] of [['L', -0.095], ['R', 0.095]]) { this._link(K['slide' + k], top, mid, z); this._link(K['fork' + k], mid, F, z); this._link(K['guard' + k], med(top, F, 0.68), med(top, F, 1.04), z * 1.28); }
    this.voznik.update(s.pose, s.headLift ?? 0.45);
  }
  /** Prosojnost ghosta (zamrznjen igralec brez povezave je bolj prosojen). */
  setOpacity(o) { if (this.ghost) for (const q of Object.values(this.m)) q.opacity = o; }
  dispose() {
    this.root.parent?.remove(this.root);
    this.voznik.dispose();
    this.geos.forEach(g => g.dispose());
    Object.values(this.m).forEach(q => { q.map?.dispose(); q.bumpMap?.dispose(); q.dispose(); });
  }
}
