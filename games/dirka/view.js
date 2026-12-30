/* =====================================================================
   HRČKOVA DIRKA — view.js: izris dirke.
   Podrazred ArenaRenderer (Rušilec): isti svet, hrčki, imena, obroči in učinki. Drugačno:
   kamera za svojo kroglo (Renderer._camera iz Krogle, obrača se s progo) ali za vodilno skupino (TV),
   senca sledi kameri, ciljna črta, črte kontrolnih točk.
   ===================================================================== */
import * as THREE from 'three';
import { ArenaRenderer } from '../rusilec/view.js';
import { routeAt } from '../frnikole/race.js';
import { okrasiStezo } from '../frnikole/steza.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/** Smer kamere (yaw), ki gleda vzdolž tangente (tx, tz). */
export const yawOf = (tx, tz) => Math.atan2(-tx, -tz);

export class RaceRenderer extends ArenaRenderer {
  constructor(canvas, opts) {
    super(canvas, opts);
    this.focus = { x: 0, y: 0, z: 0 };
    this.calm = false;      // mirna kamera: brez obračanja s progo
  }

  load(L, world, skin, opts = {}) {
    super.load(L, world, skin, opts);
    // senca sledi kameri (arena ima senco čez vse, za progo bi bila pregroba)
    if (this.q.shadows) {
      const sc = this.sun.shadow.camera, r = this.q.shadowR;
      sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.updateProjectionMatrix();
    }
    this.G = opts.geo || this.G;   // geometrija proge (track.js)
    // začetni obroč Krogle stoji na prvem mestu mreže: dirka ima startno črto
    this.level.traverse(o => { const g = o.geometry?.parameters; if (g && g.innerRadius === 0.36 && g.outerRadius === 0.5) o.parent.visible = false; });
    this._marks();
    this.cam.init = false;
  }

  /** Brez AO (Ultra): imena in prosojni ghosti bi v njem pustili temne črte. */
  _configurePost() { this.q.ao = false; super._configurePost(); }

  /** Steza (robniki, sledi, start in cilj: ../frnikole/steza.js) in črte kontrolnih točk. */
  _marks() {
    const { G } = this;
    const strip = (s, depth, mat, up = 0.016) => {
      const p = routeAt(G.main, s);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(p.w, depth).rotateX(-Math.PI / 2), mat);
      m.position.set(p.x, G.main.gy[p.seg] + up, p.z); m.rotation.y = yawOf(p.tx, p.tz); m.renderOrder = 1;
      m.receiveShadow = true;
      this.level.add(m);
      return { p, m };
    };
    this.cpMats = G.cps.map(s => {
      const mat = new THREE.MeshBasicMaterial({ color: '#4de1ff', transparent: true, opacity: 0.35, depthWrite: false });
      if (Math.abs(s - G.finish) > 0.6 && Math.abs(s - G.from) > 0.6) strip(s, 0.28, mat);
      return mat;
    });
    okrasiStezo({ L: this.L, w: this.w, look: this.look, q: this.q, parent: this.level });
  }

  /** Osveži črte: prevožene kontrolne točke so zelene, naslednja utripa. */
  setCheckpoint(k) {
    this.cpMats?.forEach((m, i) => {
      m.color.set(i <= k ? '#39ff88' : '#4de1ff');
      m.opacity = i <= k ? 0.2 : i === k + 1 ? 0.55 + (this.reduced ? 0 : 0.25 * Math.sin(this.vt * 5)) : 0.3;
    });
  }

  /** Kamera: opt.focus { x, y, z, vx, vz, dead, yaw, zoom, cut } */
  _arenaCamera(dt, opt) {
    const f = opt.focus;
    if (!f) { super._arenaCamera(dt, opt); return; }
    this.bounds.r = this.q.shadowR;
    Object.assign(this.focus, { x: f.x, y: f.y, z: f.z });
    const c = this.cam;
    if (f.cut) { c.init = false; c.baseYaw = c.yaw = f.yaw; }
    if (!this.calm || f.cut) {
      const e = wrap(f.yaw - c.baseYaw);
      c.baseYaw = wrap(c.baseYaw + e * Math.min(1, dt * (f.turn || 1.8)));
    }
    c.zoom = (c.zoom || 1) + ((f.zoom || 1.15) - (c.zoom || 1)) * (f.cut ? 1 : Math.min(1, dt * 1.5));
    const b = { vx: f.vx || 0, vz: f.vz || 0, grounded: !f.dead };
    // pogled malo pred kroglo; pri nizkem FPS več manjših korakov, da kamera ne zaostane
    const lead = f.dead ? 0 : 0.22, at = { x: f.x + b.vx * lead, y: f.y, z: f.z + b.vz * lead };
    const w = Object.create(this.w, { ball: { value: b }, dead: { value: !!f.dead } });
    const n = Math.max(1, Math.ceil(dt / 0.034));
    for (let k = 0; k < n; k++) this._camera(w, at, dt / n, { rotate: false });
    this.view.yaw = c.yaw;
  }
  _shadowFollow() { super._shadowFollow(this.focus); }
}
