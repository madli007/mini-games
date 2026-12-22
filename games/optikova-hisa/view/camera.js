/* OPTIKOVA HIŠA — camera.js: vrtenje makete, približevanje in prelet k pogledu od blizu. Leča kamere nikoli ne premakne. */
import * as THREE from 'three';

const FOV = 35, TAN = Math.tan((FOV / 2) * Math.PI / 180);
const V = () => new THREE.Vector3();
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = k => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);

export function createCamera() {
  const cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
  const view = { w: 1, h: 1, top: 0, bottom: 0 }, want = { top: 0, bottom: 0 };
  const orbit = { az: 0.62, pol: 0.52, zoom: 1, vaz: 0 };
  const home = { pos: V(), target: V(), near: 1 };
  const cur = { pos: V(), target: V(), near: 1 }, from = { pos: V(), target: V(), near: 1 };
  let size = 1, focus = null, pan = { x: 0, y: 0, zoom: 1 }, fly = null, dirty = true, calm = false;

  /** Razdalja, pri kateri gre pravokotnik w × h v prosti del zaslona. */
  function fit(w, h) {
    const free = Math.max(80, view.h - view.top - view.bottom);
    return Math.max((h * view.h) / free, (w * view.h) / (view.w * 0.97)) / (2 * TAN);
  }
  function goal() {
    if (!focus) {
      const d = fit((view.w > view.h ? 6.3 : 5.9) * size, 5.1 * (0.4 + 0.6 * size)) * orbit.zoom, c = Math.cos(orbit.pol);
      home.target.set(0, 1.12, 0);
      home.pos.set(Math.sin(orbit.az) * c * d, 1.12 + Math.sin(orbit.pol) * d, Math.cos(orbit.az) * c * d);
      home.near = Math.max(0.2, d - 5 * size);
      return home;
    }
    const d = fit(focus.w, focus.h) * pan.zoom;
    home.target.copy(focus.center).addScaledVector(focus.right, pan.x).addScaledVector(focus.up, pan.y);
    home.pos.copy(home.target).addScaledVector(focus.dir, d);
    home.near = Math.max(0.1, d - focus.clip);
    return home;
  }
  return {
    cam, orbit,
    get focus() { return focus; },
    get flying() { return !!fly; },
    set calm(v) { calm = v; },
    /** Nova soba: začetni pogled brez preleta; k = velikost glede na običajno sobo (pol stranice 2,3). */
    reset(k = 1) { size = k; focus = null; fly = null; pan = { x: 0, y: 0, zoom: 1 }; Object.assign(orbit, { az: 0.62, pol: 0.52, zoom: 1, vaz: 0 }); dirty = true; },
    /** top in bottom: koliko zaslona zavzame vmesnik; smooth: kader se tja zapelje (odprta beležka). */
    resize(w, h, top, bottom, smooth = false) {
      Object.assign(view, { w, h }); Object.assign(want, { top, bottom });
      if (!smooth || calm) Object.assign(view, want);
      cam.aspect = w / h; dirty = true;
    },
    go(f, now, ms = 620) {
      from.pos.copy(cur.pos); from.target.copy(cur.target); from.near = cur.near;
      focus = f; pan = { x: 0, y: 0, zoom: 1 }; orbit.vaz = 0;
      fly = { t: now, ms: calm ? 1 : ms };
    },
    drag(dx, dy) {
      if (!focus) {
        orbit.vaz = -dx * 0.0062; orbit.az += orbit.vaz;
        orbit.pol = clamp(orbit.pol + dy * 0.005, 0.16, 1.12);
      } else {
        const k = (2 * TAN * cur.pos.distanceTo(cur.target)) / view.h;
        pan.x = clamp(pan.x - dx * k, -focus.w * 0.35, focus.w * 0.35);
        pan.y = clamp(pan.y + dy * k, -focus.h * 0.3, focus.h * 0.3);
      }
      dirty = true;
    },
    /** Pogled od blizu (focus) se je premaknil: kamera naj mu sledi. */
    touch() { dirty = true; },
    zoom(k) {
      if (focus) pan.zoom = clamp(pan.zoom * k, 0.4, 1.15); else orbit.zoom = clamp(orbit.zoom * k, 0.42, 1.15);
      dirty = true;
    },
    /** Vrne true, če se je pogled spremenil. held = prst je na zaslonu (brez vztrajnosti). */
    update(now, held) {
      if (!focus && !held && Math.abs(orbit.vaz) > 0.0004) { orbit.az += orbit.vaz; orbit.vaz *= calm ? 0 : 0.92; dirty = true; }
      const dt = want.top - view.top, db = want.bottom - view.bottom, settle = Math.abs(dt) + Math.abs(db) > 0.5;
      if (settle) { view.top += dt * 0.2; view.bottom += db * 0.2; dirty = true; } else Object.assign(view, want);
      if (!fly && !dirty) return false;
      const g = goal();
      if (fly) {
        const k = Math.min(1, (now - fly.t) / fly.ms), e = ease(k);
        cur.pos.lerpVectors(from.pos, g.pos, e); cur.target.lerpVectors(from.target, g.target, e);
        const c0 = from.pos.distanceTo(from.target) - from.near, c1 = g.pos.distanceTo(g.target) - g.near;                    // koliko pred ciljem se vidi: med preletom ne reže tega, kar gledaš
        cur.near = k < 1 ? Math.max(0.1, Math.min(from.near + (g.near - from.near) * e * e, cur.pos.distanceTo(cur.target) - c0 - (c1 - c0) * e)) : g.near;
        if (k >= 1) fly = null;
      } else { cur.pos.copy(g.pos); cur.target.copy(g.target); cur.near = g.near; }
      cam.setViewOffset(view.w, view.h, 0, view.h / 2 - (view.top + (view.h - view.top - view.bottom) / 2), view.w, view.h);
      cam.position.copy(cur.pos); cam.lookAt(cur.target);
      cam.near = cur.near; cam.far = cur.near + 60; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      dirty = !!fly || settle;
      return true;
    },
  };
}
