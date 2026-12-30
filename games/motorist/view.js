/* =====================================================================
   MOTORIST — view.js: izris 2,5D (Three.js 0.187.0). Fizika je 2D v ravnini z = 0.
   Iz Krogle uporablja nebo, teksture, materiale, post-processing, delce in lestvico kakovosti.
   ===================================================================== */
import * as THREE from 'three';
import { QUALITY, QUALITY_ORDER } from '../krogla/render.js';
import { makeSky, envFor, pripniOkolje, clearEnvCache, sunDirection } from '../krogla/render/sky.js';
import { WAVE, disposeMaterial } from '../krogla/render/materials.js';
import { FX, ambient } from '../krogla/render/fx.js';
import { Post } from '../krogla/render/post.js';
import { BikeView, DEFAULT_COLORS } from './bikeview.js';
import { buildTerrain, buildObjectViews, buildMarkers, buildForkSigns } from './scenery.js';
import { buildBackground } from './okolica.js';
import { lookOf } from './themes.js';
import { riderPose, poseFrom, torsoAngle } from './bike.js';
import { BIKE as B } from './config.js';
import { bounds } from './track.js';

const RAINBOW = ['#ff3b3b', '#ff9a1f', '#ffe23f', '#39ff88', '#4da3ff', '#a35bff'];
const CONFETTI = ['#ff4fd8', '#4de1ff', '#ffd23f', '#39ff88', '#ffffff'];
/**
 * Sled iz izpuha (oprema »sled«). x, y: konec izpuha · sp: hitrost · k: delež (ghosti manj).
 * @returns {void}
 */
export function emitTrail(fx, kind, x, y, z, sp, dt, q, k = 1) {
  if (!fx || !kind || kind === 'brez' || dt <= 0) return;
  const want = dt * 26 * q.particles * k * (0.25 + Math.min(1, sp / 5));
  if (Math.random() >= want) return;
  if (kind === 'dim') fx.puff(x, y, z, '#9a9aa8', 1, 0.5, 1.1, -0.5);
  else if (kind === 'iskre') fx.spark(x, y, z, Math.random() < 0.5 ? '#ffb02e' : '#ffd23f', 1, 1.6, 0.45, 2.4);
  else if (kind === 'sneg') fx.puff(x, y, z, '#ffffff', 1, 0.6, 1.4, 0.4);
  else if (kind === 'mavrica') fx.spark(x, y, z, RAINBOW[Math.floor(performance.now() / 90) % RAINBOW.length], 1, 0.7, 0.8, 1.6);
  else if (kind === 'ogenj') { fx.spark(x, y, z, '#ff6a00', 1, 1.2, 0.35, 3); if (Math.random() < 0.5) fx.puff(x, y + 0.1, z, '#4a3a36', 1, 0.4, 0.9, -0.8); }
  else if (kind === 'konfeti') fx.spark(x, y, z, CONFETTI[(Math.random() * CONFETTI.length) | 0], 1, 1.4, 0.9, 1.5);
}
/** Izpuh v koordinatah šasije. */
const EXHAUST = [-0.74, 0.2];

const reducedMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

export class View {
  constructor(canvas, { quality = 'high', shake = true, post = true } = {}) {
    this.canvas = canvas;
    this.opts = { shake, post };
    this.reduced = reducedMotion();
    this.msaa = quality === 'low';
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: this.msaa, powerPreference: 'high-performance', stencil: false });
    this.gl.outputColorSpace = THREE.SRGBColorSpace;
    this.gl.toneMapping = THREE.ACESFilmicToneMapping;
    this.gl.shadowMap.type = THREE.PCFShadowMap;   // od r182 že sam mehča rob
    this.gl.info.autoReset = false;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.5, 500);
    this.level = new THREE.Group(); this.scene.add(this.level);
    pripniOkolje(this.scene);
    this.hemi = new THREE.HemisphereLight('#fff', '#446', 0.8);
    this.sun = new THREE.DirectionalLight('#fff', 3);
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.post = new Post(this.gl, this.scene, this.camera);
    this.cam = { x: 0, y: 2, d: 12, lead: 2, shake: 0, init: false };
    this.vt = 0; this.gen = 0; this.lost = false;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { clearEnvCache(); this.lost = false; this.setQuality('low'); });
    this.setQuality(quality, true);
  }

  setQuality(key, initial = false) {
    this.key = QUALITY[key] ? key : 'high';
    this.q = { ...QUALITY[this.key], ao: false, dof: false };
    this.gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.q.ratio));
    this.gl.shadowMap.enabled = this.q.shadows;
    this.sun.castShadow = this.q.shadows;
    if (this.q.shadows) {
      this.sun.shadow.map?.dispose(); this.sun.shadow.map = null;
      this.sun.shadow.mapSize.set(Math.min(2048, this.q.shadowMap), Math.min(2048, this.q.shadowMap));
      const c = this.sun.shadow.camera; c.left = -20; c.right = 20; c.top = 16; c.bottom = -16; c.near = 1; c.far = 90; c.updateProjectionMatrix();
    }
    if (!initial && this.track) this.load(this.track, this.colors);
    this.resize();
  }
  /** Za eno stopnjo nižja kakovost (pri nizkem FPS); vrne ključ ali null. */
  lower() { const k = QUALITY_ORDER[QUALITY_ORDER.indexOf(this.key) + 1]; if (!k) return null; this.setQuality(k); return k; }

  resize() {
    const r = this.canvas.getBoundingClientRect(), w = Math.max(1, r.width | 0), h = Math.max(1, r.height | 0);
    this.w = w; this.h = h;
    this.gl.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this._post();
  }
  _post() {
    if (!this.look) return;
    if (!this.q.post || !this.opts.post) { this.post.dispose(); return; }
    this.post.configure({ ao: false, bloom: this.q.bloom, aa: this.q.aa, dof: false, ca: false }, this.look, this.w, this.h, this.gl.getPixelRatio());
  }

  load(track, colors = DEFAULT_COLORS) {
    this.clear();
    const gen = ++this.gen, lk = this.look = lookOf(track);
    this.track = track; this.colors = colors;
    this.gl.toneMappingExposure = lk.exposure;
    this.scene.environment = envFor(this.gl, lk);
    this.gl.setClearColor(lk.fog[0]);
    this.scene.fog = new THREE.FogExp2(lk.fog[0], lk.fog[1]);
    this.sky = makeSky(lk); this.scene.add(this.sky);
    this.sunDir = sunDirection(lk);
    this.sun.color.set(lk.light.sun[0]); this.sun.intensity = lk.light.sun[1];
    this.hemi.color.set(lk.light.hemi[0]); this.hemi.groundColor.set(lk.light.hemi[1]); this.hemi.intensity = lk.light.hemi[2];
    this.terrain = buildTerrain(track, lk, this.level, this.q);
    this.objects = buildObjectViews(track, lk, this.level, this.q);
    this.markers = buildMarkers(track, this.level, this.q);
    this.signs = buildForkSigns(track, this.level, this.q);
    this.forkSpan = (track.forks || []).map(f => [f.x0 - 14, f.x1 - 4]);
    buildBackground(track, lk, this.level, this.q, () => gen === this.gen, this.sunDir);
    this.fx = new FX(this.level, this.q, this.reduced);
    this.amb = null;
    if (lk.snow && !this.reduced) { const b = bounds(track); this.snow = { n: Math.round(220 * this.q.particles), acc: 0, b }; } else this.snow = null;
    this.level.traverse(o => { for (const m of [].concat(o.material || [])) if (m.envMapIntensity !== undefined && !m.userData.env) { m.envMapIntensity *= lk.light.env; m.userData.env = true; } });
    this.bike = new BikeView(this.level, { colors, shadows: this.q.shadows });
    this.bike.root.visible = !this.hidden;
    if (this.rivals) { const l = [...this.rivals.values()]; this.rivals = null; this.setRivals(l); }
    this.cam.init = false;
    this.setGhost(this.ghostData);
    this._post();
  }
  clear() {
    this.gen++;
    const seen = new Set();
    this.bike?.dispose(); this.ghost?.dispose(); this.bike = this.ghost = null;
    for (const o of this.rivals?.values() || []) o.view.dispose();
    if (this.rivals) for (const o of this.rivals.values()) o.view = null;
    this.terrain?.dispose(); this.markers?.dispose(); this.signs?.dispose(); this.signs = null;
    this.level.traverse(o => {
      if (o.geometry && !o.geometry.userData.keep && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
      for (const m of [].concat(o.material || [])) if (!seen.has(m)) { seen.add(m); disposeMaterial(m); }
      if (o.isInstancedMesh) o.dispose();
    });
    this.level.clear();
    if (this.sky) { this.scene.remove(this.sky); this.sky.geometry.dispose(); this.sky.material.dispose(); this.sky = null; }
  }

  /** Ghost: { sample(t) → {x,y,a,lean,rear,front,crashed,wa} | null, colors? } ali null. Z barvami opreme je prosojen v njih. */
  setGhost(g) {
    this.ghostData = g || null;
    this.ghost?.dispose(); this.ghost = null;
    if (g && this.track) this.ghost = g.colors ? new BikeView(this.level, { colors: g.colors, tint: true, opacity: 0.34 }) : new BikeView(this.level, { ghost: '#7af0ff' });
  }

  /** Sled mojega motorja (oprema). */
  setTrail(kind) { this.trail = kind || 'brez'; }
  /** Moj motor skrit (TV pogled, gledalec). */
  hideSelf(on) { this.hidden = !!on; if (this.bike) this.bike.root.visible = !on; }

  /**
   * Tekmeci v dirki v živo: [{ id, src: { sample(t) }, colors, trail, lite }]. Prosojni motorji v barvah opreme, brez trkov.
   * Isti id z istim videzom ostane (model se ne gradi znova).
   */
  setRivals(list) {
    const keep = new Map();
    for (const [i, r] of (list || []).entries()) {
      const key = r.id + '|' + JSON.stringify(r.colors) + '|' + !!r.lite, old = this.rivals?.get(r.id);
      const view = old && old.key === key && old.view ? old.view : new BikeView(this.level, { colors: r.colors, tint: true, opacity: 0.42, lite: !!r.lite });
      if (old?.view && old.view !== view) old.view.dispose();
      keep.set(r.id, { ...r, key, view, z: -0.7 - (i % 4) * 0.32, last: null, stale: false });
    }
    for (const [id, o] of this.rivals || []) if (!keep.has(id)) o.view?.dispose();
    this.rivals = keep;
  }
  /** Položaji tekmecev ob zadnjem izrisu: [{ id, x, y, crashed, stale }] (za imena in kamero TV). */
  rivalStates() { return [...(this.rivals?.values() || [])].filter(o => o.last).map(o => ({ id: o.id, ...o.last, stale: o.stale })); }
  /** Točka sveta → zaslon (px glede na platno) ali null, če je za kamero. */
  project(x, y, z = 0) {
    const v = this._pv || (this._pv = new THREE.Vector3());
    v.set(x, y, z).project(this.camera);
    if (v.z > 1) return null;
    return { x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h };
  }

  shake(v) { if (this.opts.shake && !this.reduced) this.cam.shake = Math.max(this.cam.shake, Math.min(0.5, v)); }

  /** Učinek dogodka fizike. */
  event(e, run) {
    const fx = this.fx, lk = this.look;
    if (!fx) return;
    const p = run.W.bike.chassis.getPosition();
    if (e.type === 'land') {
      const k = Math.min(1, (e.v - 90) / 400);
      if (lk.hot || this.track.theme === 'neon') fx.spark(e.x, e.y, 0, lk.edge, 4 + k * 10, 2 + k * 3, 0.5); else fx.puff(e.x, e.y, 0, lk.dust, 4 + k * 12, 1.4 + k * 1.5, 0.8, 0.8);
      if (e.v > 220) this.shake(k * 0.35);
    } else if (e.type === 'crash') { fx.puff(p.x, p.y, 0, lk.dust, 14, 2.2, 0.9, 0.8); this.shake(0.3); }
    else if (e.type === 'boom') { fx.spark(e.x, e.y, 0, '#ff9a3a', 60, 8, 0.9, 4); fx.spark(e.x, e.y, 0, '#ffe08a', 30, 5, 0.6, 2); fx.puff(e.x, e.y + 0.4, 0, '#4a4248', 26, 3, 1.5, -0.6); this.shake(0.5); }
    else if (e.type === 'crack') fx.puff(e.x, e.y, 0, '#a87a4a', 8, 1.6, 0.7, 5);
    else if (e.type === 'checkpoint') fx.spark(p.x, p.y + 0.6, -0.5, '#39ff88', 22, 3, 0.8, 2);
    else if (e.type === 'finish') { fx.confetti(p.x + 1.5, p.y + 1.5, 0, 110); fx.spark(p.x, p.y + 1, 0, '#ffd23f', 36, 4, 1, 3); }
    else if (e.type === 'hop') fx.puff(p.x - 0.6, p.y - 0.6, 0, lk.dust, 6, 1.2, 0.5, 0.8);
  }

  /**
   * @param {*} run stanje vožnje
   * @param {number} lead ostanek akumulatorja (s) — položaje premaknemo za hitrost × lead
   * @param {number} dt realni čas
   */
  render(run, lead, dt, { ghostT = run.t, riding = true, rivalT = null, focus = null } = {}) {
    if (this.lost || !this.track) return;
    this.gl.info.reset();
    this.vt += dt;
    WAVE.uTime.value = this.vt;
    const b = run.W.bike, at = q => { const p = q.getPosition(), v = q.getLinearVelocity(); return [p.x + v.x * lead, p.y + v.y * lead, q.getAngle() + q.getAngularVelocity() * lead]; };
    const c = at(b.chassis), r = at(b.rear.body), f = at(b.front.body), v = b.chassis.getLinearVelocity();
    let pose = riderPose(b);
    if (!b.ragdoll) pose = poseFrom(c[0], c[1], c[2], b.rider.getAngle() - b.chassis.getAngle());
    this.bike.update({ x: c[0], y: c[1], a: c[2], rx: r[0], ry: r[1], ra: r[2], fx: f[0], fy: f[1], fa: f[2], pose, headLift: b.ragdoll ? 0.1 : undefined });
    this.objects.update(run.W, lead);
    this.terrain.update(run.t);
    this.markers.update(run, dt);
    this._ghost(ghostT);
    if (rivalT != null) this._rivals(rivalT, dt);
    if (riding && !this.hidden && this.fx && this.trail && this.trail !== 'brez' && !b.ragdoll) {
      const cs = Math.cos(c[2]), sn = Math.sin(c[2]);
      emitTrail(this.fx, this.trail, c[0] + EXHAUST[0] * cs - EXHAUST[1] * sn, c[1] + EXHAUST[0] * sn + EXHAUST[1] * cs, 0.12, Math.abs(v.x), dt, this.q);
    }
    // prah in iskre ob kolesih
    if (riding && !this.hidden && this.fx && dt > 0) {
      const sp = Math.abs(v.x), lk = this.look, spin = -b.rear.body.getAngularVelocity() * B.wheelR - v.x;
      if (b.rear.ground && Math.random() < dt * this.q.particles * (sp * 1.6 + Math.abs(spin) * 14)) {
        if (Math.abs(spin) > 2.5 && (lk.hot || this.track.theme === 'neon')) this.fx.spark(r[0] - 0.1, r[1] - 0.3, 0, lk.edge, 3, 2.4, 0.35, 1.5);
        else this.fx.puff(r[0] - 0.15, r[1] - 0.28, 0, lk.dust, 1, 0.7 + sp * 0.05, 0.7, -0.2);
      }
      if (b.scrape > 4) this.fx.spark(c[0], c[1] - 0.2, 0.1, '#ffd08a', 3, 2.5, 0.35, 2);
    }
    if (this.snow) { this.snow.acc += dt * 70 * this.q.particles; while (this.snow.acc > 1) { this.snow.acc--; this.fx.puff(this.cam.x + (Math.random() - 0.4) * 34, this.cam.y + 5 + Math.random() * 6, -4 + Math.random() * 6, '#ffffff', 1, 0.3, 2.6, 1.6); } }
    if (focus) this._camera([focus.x, focus.y, 0], { x: focus.vx || 0, y: focus.vy || 0 }, { ragdoll: false, rear: { ground: true }, front: { ground: true } }, pose, dt, focus.span || 0);
    else this._camera(c, v, b, pose, dt);
    this.fx.update(dt);
    this.sky.position.copy(this.camera.position);
    this.sky.material.uniforms.uTime.value = this.vt;
    if (this.q.shadows) {
      const g = 40 / this.sun.shadow.mapSize.x, tx = Math.round((this.cam.x + 1) / g) * g, ty = Math.round((this.cam.y - 1) / g) * g;
      this.sun.target.position.set(tx, ty, -2); this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, 45); this.sun.target.updateMatrixWorld();
    }
    if (this.post.composer) this.post.render(dt, 0.5, 0); else this.gl.render(this.scene, this.camera);
  }

  _ghost(t) {
    const g = this.ghost;
    if (!g) return;
    const s = this.ghostData.sample(t);
    g.root.visible = !!s && !s.done;
    if (!g.root.visible) return;
    const c = Math.cos(s.a), n = Math.sin(s.a), at = (p, ax, k) => [s.x + (p[0] + ax[0] * k) * c - (p[1] + ax[1] * k) * n, s.y + (p[0] + ax[0] * k) * n + (p[1] + ax[1] * k) * c];
    const r = at(B.rear, B.axisRear, s.rear), f = at(B.front, B.axisFront, s.front);
    g.update({ x: s.x, y: s.y, a: s.a, rx: r[0], ry: r[1], ra: s.wa, fx: f[0], fy: f[1], fa: s.wa, pose: poseFrom(s.x, s.y, s.a, torsoAngle(Math.max(-1, Math.min(1, s.lean)))) });
    g.root.position.z = -0.5;
  }

  _rivals(t, dt) {
    const lite = this.q.particles < 0.6;
    for (const o of this.rivals.values()) {
      const g = o.view;
      if (!g) continue;
      const s = o.src.sample(t);
      g.root.visible = !!s;
      if (!s) { o.last = null; continue; }
      const stale = !!o.src.stale?.();
      if (stale !== o.stale) { o.stale = stale; g.setOpacity(stale ? 0.18 : 0.42); }
      const c = Math.cos(s.a), n = Math.sin(s.a), at = (p, ax, k) => [s.x + (p[0] + ax[0] * k) * c - (p[1] + ax[1] * k) * n, s.y + (p[0] + ax[0] * k) * n + (p[1] + ax[1] * k) * c];
      const r = at(B.rear, B.axisRear, s.rear), f = at(B.front, B.axisFront, s.front);
      g.update({ x: s.x, y: s.y, a: s.a, rx: r[0], ry: r[1], ra: s.wa, fx: f[0], fy: f[1], fa: s.wa, pose: poseFrom(s.x, s.y, s.a, torsoAngle(Math.max(-1, Math.min(1, s.lean)))) });
      g.root.position.z = o.z;
      const sp = o.last && dt > 0 ? Math.hypot(s.x - o.last.x, s.y - o.last.y) / dt : 0;
      if (o.trail && o.trail !== 'brez' && !s.crashed && !stale && sp > 0.5) emitTrail(this.fx, o.trail, s.x + EXHAUST[0] * c - EXHAUST[1] * n, s.y + EXHAUST[0] * n + EXHAUST[1] * c, o.z + 0.12, sp, dt, this.q, lite ? 0.3 : 0.6);
      o.last = { x: s.x, y: s.y, crashed: s.crashed };
    }
  }

  /** span: širina skupine (TV pogled) — kamera se odmakne, da so vidni vsi. */
  _camera(c, v, b, pose, dt, span = 0) {
    const k = this.cam, asp = this.camera.aspect;
    const tx = b.ragdoll ? pose.hip[0] : c[0], ty = b.ragdoll ? pose.hip[1] : c[1];
    const sp = Math.hypot(v.x, v.y), air = !b.rear.ground && !b.front.ground;
    const wide = asp < 1 ? 1.35 / Math.max(0.5, asp) ** 0.35 : asp < 1.4 ? 1.12 : this.h < 450 ? 0.82 : 1;
    // ob razcepu se kamera oddalji in malo spusti, da so vidne vse poti
    const fork = this.forkSpan?.some(([a, b2]) => tx >= a && tx <= b2) ? 1 : 0;
    k.fork = (k.fork ?? 0) + (fork - (k.fork ?? 0)) * (1 - Math.exp(-1.5 * dt));
    const want = (10.5 + Math.min(7, sp * 0.42) + (air ? 1.4 : 0) + k.fork * 4.5) * wide + Math.min(40, span * 0.75 / Math.max(0.6, asp));
    const lead = Math.max(-1.5, Math.min(4.2, v.x * 0.32)) * (asp < 1 ? 0.45 : 1) + (asp < 1 ? 0.7 : 1.2);
    const s = (a, t, r) => a + (t - a) * (1 - Math.exp(-r * dt));
    if (!k.init || Math.hypot(tx - k.x, ty - k.y) > 25) { k.x = tx; k.y = ty; k.d = want; k.lead = lead; k.init = true; }
    k.x = s(k.x, tx, 14); k.y = s(k.y, ty, 6); k.d = s(k.d, want, want > k.d ? 1.8 : 1.1); k.lead = s(k.lead, lead, 1.8);
    k.shake = Math.max(0, k.shake - dt * 1.6);
    const sh = k.shake * k.shake * 1.6, ox = (Math.random() - 0.5) * sh, oy = (Math.random() - 0.5) * sh;
    const cx = k.x + k.lead + ox, cy = k.y + 0.5 + oy - (k.fork || 0) * 1.4;
    this.camera.position.set(cx - 0.7, cy + 1.2 + k.d * 0.13, k.d);
    this.camera.lookAt(cx, cy + (asp < 1 ? -0.9 : 0.25), 0);
  }

  dispose() { this.clear(); this.post.dispose(); this.gl.dispose(); }
}
