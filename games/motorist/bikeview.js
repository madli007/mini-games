/* =====================================================================
   MOTORIST — bikeview.js: model motorja in voznika iz primitivov Three.js. Deli se ujemajo s telesi fizike
   (config.js → BIKE), poza voznika pride iz bike.js (riderPose / poseFrom).
   ===================================================================== */
import * as THREE from 'three';
import { BIKE as B } from './config.js';
import { DEFAULT_COLORS } from './gear.js';

/** Privzete barve (oprema iz trgovine: gear.js → colorsOf). */
export { DEFAULT_COLORS };

const UP = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();

/**
 * Materiali. ghost: barva (enobarven prosojen ghost) · tint: prosojen ghost v barvah opreme (dirka v živo, ghost z opremo).
 * Oprema: c.metal (zrcalen okvir in rezervoar), c.glow (žareč rezervoar in poudarki), c.helmetMetal.
 */
function makeMats(c, ghost, tint, opacity) {
  const M = (color, rough = 0.5, metal = 0, glow = false) => (ghost || tint
    ? new THREE.MeshBasicMaterial({ color: tint ? color : ghost, transparent: true, opacity, depthWrite: false })
    : new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...(glow ? { emissive: color, emissiveIntensity: 0.9 } : {}) }));
  const met = c.metal ? [0.12, 1] : null;
  return {
    frame: M(c.frame, met ? met[0] : 0.35, met ? met[1] : 0.7), tank: M(c.tank, met ? met[0] : 0.3, met ? met[1] : 0.1, c.glow), accent: M(c.accent, 0.4, 0, c.glow), dark: M('#23242c', 0.7), tire: M('#17171a', 0.95),
    rim: M('#c8ccd8', 0.3, 0.9), engine: M('#7a7e88', 0.45, 0.8), suit: M(c.suit, 0.75), suit2: M(c.suit2, 0.7), helmet: M(c.helmet, c.helmetMetal ? 0.1 : 0.25, c.helmetMetal ? 1 : 0), visor: M(c.visor, 0.1, 0.4), glove: M('#1d1f28', 0.8),
  };
}

export class BikeView {
  /** lite: brez čepov gum in naper (ghosti drugih na šibkejših napravah) · tint + opacity: prosojen v barvah opreme */
  constructor(parent, { colors = DEFAULT_COLORS, ghost = null, tint = false, opacity = 0.3, shadows = true, lite = false } = {}) {
    this.root = new THREE.Group(); parent.add(this.root);
    this.lite = lite;
    this.m = makeMats({ ...DEFAULT_COLORS, ...colors }, ghost, tint, opacity);
    this.ghost = !!(ghost || tint);
    this.geos = [];
    this.shadows = shadows && !this.ghost;
    this.chassis = new THREE.Group(); this.root.add(this.chassis);
    this._frame(this.chassis);
    this.rear = this._wheel(); this.front = this._wheel();
    this.links = {};
    const m = this.m;
    for (const [k, r, mat] of [['shockR', 0.035, m.accent], ['swingL', 0.03, m.engine], ['swingR', 0.03, m.engine], ['forkL', 0.03, m.rim], ['forkR', 0.03, m.rim], ['slideL', 0.042, m.accent], ['slideR', 0.042, m.accent]]) this.links[k] = this._rod(r, mat);
    // ude rišemo kot palice med sklepi (leva in desna stran)
    for (const s of [-1, 1]) for (const [k, r, mat] of [['upperArm', 0.065, m.suit], ['foreArm', 0.055, m.suit2], ['thigh', 0.095, m.suit], ['shin', 0.075, m.suit2]]) this.links[k + s] = this._rod(r, mat, true);
    this.torso = this._rod(0.15, m.suit, true);
    this.hips = this._mesh(new THREE.SphereGeometry(0.15, 12, 10), m.suit2, this.root);
    this.joints = {};
    for (const s of [-1, 1]) for (const [k, r, mat] of [['hand', 0.065, m.glove], ['foot', 0.08, m.dark], ['knee', 0.09, m.accent], ['elbow', 0.07, m.accent]]) this.joints[k + s] = this._mesh(new THREE.SphereGeometry(r, 10, 8), mat, this.root);
    this.head = new THREE.Group(); this.root.add(this.head);
    this._mesh(new THREE.SphereGeometry(0.175, 18, 14), m.helmet, this.head);
    const vis = this._mesh(new THREE.SphereGeometry(0.15, 14, 10), m.visor, this.head); vis.position.set(0.055, 0.005, 0); vis.scale.set(0.95, 0.5, 0.85);
    const peak = this._mesh(new THREE.BoxGeometry(0.2, 0.025, 0.2), m.accent, this.head); peak.position.set(0.16, 0.1, 0); peak.rotation.z = -0.15;
    const chin = this._mesh(new THREE.BoxGeometry(0.12, 0.08, 0.16), m.helmet, this.head); chin.position.set(0.13, -0.1, 0);
    this.dust = 0;
  }
  _mesh(geo, mat, parent) {
    this.geos.push(geo);
    const q = new THREE.Mesh(geo, mat);
    q.castShadow = this.shadows; q.receiveShadow = this.shadows;
    parent.add(q);
    return q;
  }
  _rod(r, mat, round = false) {
    const q = this._mesh(round ? new THREE.CapsuleGeometry(r, 1, 4, 10) : new THREE.CylinderGeometry(r, r, 1, 10), mat, this.root);
    q.userData.round = round;
    return q;
  }
  /** Palica med točkama (z odmikom v globino). */
  _link(q, a, b, z0 = 0, z1 = z0) {
    v1.set(a[0], a[1], z0); v2.set(b[0], b[1], z1).sub(v1);
    const l = Math.max(0.01, v2.length());
    q.position.copy(v1).addScaledVector(v2, 0.5);
    q.quaternion.setFromUnitVectors(UP, v2.divideScalar(l));
    q.scale.set(1, l / (q.userData.round ? 1.1 : 1), 1);
  }
  _bar(g, a, b, r, mat, z0 = 0, z1 = z0) { const q = this._mesh(new THREE.CylinderGeometry(r, r, 1, 8), mat, g); this._link(q, a, b, z0, z1); return q; }
  _prism(g, pts, depth, mat, bevel = 0.03) {
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 4 });
    geo.translate(0, 0, -depth / 2);
    return this._mesh(geo, mat, g);
  }
  _frame(g) {
    const m = this.m;
    this._prism(g, [[-0.2, -0.14], [0.22, -0.16], [0.28, 0.02], [0.1, 0.14], [-0.16, 0.1]], 0.2, m.engine);
    this._prism(g, [[-0.1, 0.2], [0.34, 0.22], [0.42, 0.3], [0.3, 0.42], [0.02, 0.36]], 0.16, m.tank, 0.05);
    this._prism(g, [[-0.72, 0.34], [-0.1, 0.27], [0, 0.32], [-0.1, 0.36], [-0.6, 0.41]], 0.13, m.dark, 0.03);
    this._prism(g, [[-0.98, 0.42], [-0.6, 0.3], [-0.5, 0.36], [-0.65, 0.41]], 0.1, m.tank, 0.02);     // zadnji blatnik
    this._prism(g, [[0.5, 0.2], [0.62, 0.26], [1.02, 0.2], [0.98, 0.26], [0.62, 0.33]], 0.1, m.tank, 0.02);   // sprednji blatnik
    this._prism(g, [[0.5, 0.3], [0.58, 0.32], [0.56, 0.54], [0.47, 0.52]], 0.16, m.suit2, 0.02);      // tablica
    this._prism(g, [[-0.5, 0.06], [-0.12, 0.1], [-0.16, 0.26], [-0.56, 0.24]], 0.2, m.tank, 0.02);
    for (const z of [-0.1, 0.1]) {
      this._bar(g, [0.42, 0.4], [0.22, -0.14], 0.028, m.frame, z * 0.6);
      this._bar(g, [0.42, 0.4], [-0.15, 0.26], 0.025, m.frame, z);
      this._bar(g, [-0.15, 0.26], [-0.14, -0.1], 0.025, m.frame, z);
      this._bar(g, [-0.14, -0.1], [0.22, -0.14], 0.025, m.frame, z);
      this._bar(g, [-0.15, 0.2], [-0.55, 0.3], 0.02, m.frame, z);
    }
    this._bar(g, [0.12, 0], [0.16, -0.18], 0.045, m.rim, 0.14, 0.16);
    this._bar(g, [0.1, -0.1], [-0.35, -0.02], 0.04, m.rim, 0.16); this._bar(g, [-0.35, -0.02], [-0.72, 0.18], 0.055, m.dark, 0.16, 0.17);
    this._bar(g, B.bar, B.bar, 0.02, m.dark, -0.36, 0.36);
    this._bar(g, [0.42, 0.4], B.bar, 0.03, m.frame, 0);
    for (const s of [-1, 1]) { this._bar(g, B.bar, B.bar, 0.032, m.glove, s * 0.24, s * 0.37); this._bar(g, B.peg, B.peg, 0.025, m.engine, s * 0.08, s * 0.24); }
  }
  _wheel() {
    const g = new THREE.Group(), m = this.m; this.root.add(g);
    const R = B.wheelR;
    this._mesh(new THREE.TorusGeometry(R - 0.055, 0.055, this.lite ? 6 : 10, this.lite ? 18 : 36), m.tire, g).scale.z = 1.25;
    if (this.lite) { this._mesh(new THREE.TorusGeometry(R - 0.1, 0.018, 4, 16), m.rim, g); return g; }
    const knob = new THREE.BoxGeometry(0.045, 0.03, 0.13);
    const kn = new THREE.InstancedMesh(knob, m.tire, 28), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1);
    this.geos.push(knob);
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; Q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), a + Math.PI / 2); kn.setMatrixAt(i, M4.compose(new THREE.Vector3(Math.cos(a) * (R - 0.004), Math.sin(a) * (R - 0.004), 0), Q, S)); }
    g.add(kn);
    this._mesh(new THREE.TorusGeometry(R - 0.1, 0.018, 8, 30), m.rim, g);
    const spoke = new THREE.CylinderGeometry(0.006, 0.006, (R - 0.1) * 2, 4); this.geos.push(spoke);
    const sp = new THREE.InstancedMesh(spoke, m.rim, 9);
    for (let i = 0; i < 9; i++) { Q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), i / 9 * Math.PI); sp.setMatrixAt(i, M4.compose(new THREE.Vector3(0, 0, (i % 2 - 0.5) * 0.05), Q, S)); }
    g.add(sp);
    const hub = this._mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 12), m.accent, g); hub.rotation.x = Math.PI / 2;
    const disc = this._mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.012, 18), m.engine, g); disc.rotation.x = Math.PI / 2; disc.position.z = 0.07;
    return g;
  }

  /**
   * @param {{x,y,a, rx,ry,ra, fx,fy,fa, pose}} s položaj šasije, koles in poza voznika
   */
  update(s) {
    const { links: K, joints: J } = this;
    this.chassis.position.set(s.x, s.y, 0); this.chassis.rotation.z = s.a;
    this.rear.position.set(s.rx, s.ry, 0); this.rear.rotation.z = s.ra;
    this.front.position.set(s.fx, s.fy, 0); this.front.rotation.z = s.fa;
    const c = Math.cos(s.a), n = Math.sin(s.a), g = p => [s.x + p[0] * c - p[1] * n, s.y + p[0] * n + p[1] * c];
    const R = [s.rx, s.ry], F = [s.fx, s.fy], piv = g([-0.12, -0.06]), top = g([0.4, 0.44]);
    this._link(K.swingL, piv, R, -0.09); this._link(K.swingR, piv, R, 0.09);
    this._link(K.shockR, g([-0.2, 0.2]), [piv[0] * 0.45 + R[0] * 0.55, piv[1] * 0.45 + R[1] * 0.55]);
    const mid = [top[0] * 0.45 + F[0] * 0.55, top[1] * 0.45 + F[1] * 0.55];
    for (const [k, z] of [['L', -0.1], ['R', 0.1]]) { this._link(K['slide' + k], top, mid, z); this._link(K['fork' + k], mid, F, z); }
    const p = s.pose;
    this._link(this.torso, p.hip, p.shoulder);
    this.torso.scale.x = 0.8; this.torso.scale.z = 1.15;
    this.hips.position.set(p.hip[0], p.hip[1], 0);
    for (const z of [-1, 1]) {
      this._link(K['upperArm' + z], p.shoulder, p.elbow, z * 0.2, z * 0.27); this._link(K['foreArm' + z], p.elbow, p.hand, z * 0.27, z * 0.29);
      this._link(K['thigh' + z], p.hip, p.knee, z * 0.1, z * 0.19); this._link(K['shin' + z], p.knee, p.foot, z * 0.19, z * 0.17);
      J['hand' + z].position.set(p.hand[0], p.hand[1], z * 0.29); J['foot' + z].position.set(p.foot[0], p.foot[1], z * 0.18);
      J['foot' + z].scale.set(1.35, 0.8, 1);
      J['knee' + z].position.set(p.knee[0], p.knee[1], z * 0.19); J['elbow' + z].position.set(p.elbow[0], p.elbow[1], z * 0.27);
    }
    this.head.position.set(p.head[0], p.head[1], 0);
    this.head.rotation.z = p.headAngle + (s.headLift ?? 0.45);
  }
  /** Prosojnost ghosta (zamrznjen igralec brez povezave je bolj prosojen). */
  setOpacity(o) { if (this.ghost) for (const q of Object.values(this.m)) q.opacity = o; }
  dispose() {
    this.root.parent?.remove(this.root);
    this.root.traverse(o => { if (o.isInstancedMesh) o.dispose(); });
    this.geos.forEach(g => g.dispose());
    Object.values(this.m).forEach(q => q.dispose());
  }
}
