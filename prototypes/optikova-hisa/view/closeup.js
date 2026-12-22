/* Optikova hiša (prototip) — closeup.js: dotik in miška. V sobi vrti maketo in odpira poglede, v pogledu od blizu vrti kolesca,
   vleče kazalca in pritiska tipke. O pravilnosti ne odloča, samo javlja dejanja. */
import * as THREE from 'three';
import { STEPS, handAngles } from '../rules/puzzles.js';

const norm = a => ((a % 360) + 540) % 360 - 180;

/** api: act(dejanje), enter(id), busy(), state(), wheelDrag(i, premik|null) */
export function createInput(canvas, C, S, api) {
  const ray = new THREE.Raycaster(), P = new Map(), p2 = new THREE.Vector2();
  let grab = null, start = null, moved = false, pinch = 0;

  const aim = (x, y) => { p2.set((x / canvas.clientWidth) * 2 - 1, 1 - (y / canvas.clientHeight) * 2); ray.setFromCamera(p2, C.cam); return ray; };
  const spotAt = (x, y) => { const vis = S.spots.filter(s => !s.wall || s.wall.visible), h = aim(x, y).intersectObjects(vis.map(s => s.mesh), false)[0]; return h && h.object.userData.spot; };
  function grabAt(x, y) {
    const s = api.state(), list = (S.grab[C.focus.id] || []).filter(m => {
      const t = m.userData.grab.t;
      if (t === 'wheel' || t === 'pull') return !s.drawer.open;
      if (t === 'takeCrank') return s.drawer.open && s.crank === 'predal';
      if (t === 'key') return s.clock.open && !s.safe.open;
      if (t === 'takeKey') return s.safe.open && s.key === 'sef';
      return true;
    });
    const h = aim(x, y).intersectObjects(list, false)[0];
    return h && { ...h.object.userData.grab, mesh: h.object, local: h.object.worldToLocal(h.point.clone()) };
  }
  /** Kot v ravnini ure, v stopinjah od 12 v smeri urnega kazalca. */
  function clockAngle(x, y) {
    const o = S.clockNow.getWorldPosition(new THREE.Vector3()), n = new THREE.Vector3(0, 0, 1).applyQuaternion(S.clockNow.getWorldQuaternion(new THREE.Quaternion()));
    const hit = aim(x, y).ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n, o), new THREE.Vector3());
    if (!hit) return null;
    const l = S.clockNow.worldToLocal(hit);
    return { a: Math.atan2(l.x, l.y) * 180 / Math.PI, r: Math.hypot(l.x, l.y) };
  }
  const pxPerM = () => canvas.clientHeight / (2 * Math.tan(C.cam.fov * Math.PI / 360) * C.cam.position.distanceTo(C.focus.center));

  canvas.addEventListener('pointerdown', e => {
    if (api.busy()) return;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* sintetični dogodek */ }
    P.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (P.size === 2) { drop(); moved = true; pinch = dist(); return; }
    if (P.size > 2) return;
    start = { x: e.clientX, y: e.clientY }; moved = false;
    grab = C.focus && !C.flying ? grabAt(e.clientX, e.clientY) : null;
    if (grab?.t === 'wheel') grab.done = 0;
    if (grab?.t === 'hands') {
      const c = clockAngle(e.clientX, e.clientY), s = api.state();
      if (c && s.crank === 'ura' && !s.clock.open) {
        const { hour, minute } = handAngles(s.clock.time), dh = Math.abs(norm(c.a - hour)), dm = Math.abs(norm(c.a - minute));
        Object.assign(grab, { last: c.a, time: s.clock.time, per: dh < dm && c.r < 0.17 ? 2.5 : 30 });     // bližji kazalec
      }
    }
    if (grab?.t === 'key') { api.act({ t: 'key', k: grab.k }); grab.used = true; }
  });
  canvas.addEventListener('pointermove', e => {
    const p = P.get(e.pointerId);
    if (!p) { if (e.pointerType === 'mouse') canvas.style.cursor = api.busy() ? '' : (C.focus ? grabAt(e.clientX, e.clientY) : spotAt(e.clientX, e.clientY)) ? 'pointer' : 'grab'; return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (P.size === 2) { const d = dist(); if (pinch) C.zoom(pinch / d); pinch = d; return; }
    if (!start) return;
    if (!moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 7) return;
    if (!moved) { moved = true; if (!grab || (grab.t !== 'wheel' && grab.t !== 'hands')) { C.drag(e.clientX - start.x, e.clientY - start.y); return; } }
    if (grab?.t === 'wheel') {
      const step = Math.max(24, pxPerM() * 0.055), v = (e.clientY - start.y) / step, n = Math.round(v);
      if (n !== grab.done) { api.act({ t: 'wheel', i: grab.i, d: n - grab.done, drag: true }); grab.done = n; }
      api.wheelDrag(grab.i, v - n);
    } else if (grab?.t === 'hands' && grab.per) {
      const c = clockAngle(e.clientX, e.clientY);
      if (c && c.r > 0.03) { grab.time += norm(c.a - grab.last) / grab.per; grab.last = c.a; api.act({ t: 'setTime', time: ((Math.round(grab.time) % STEPS) + STEPS) % STEPS }); }
    } else if (!grab?.used && !(grab?.t === 'hands')) C.drag(dx, dy);
  });
  function dist() { const [a, b] = [...P.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }
  function drop() { if (grab?.t === 'wheel') api.wheelDrag(grab.i, 0); grab = null; }
  function up(e) {
    if (!P.delete(e.pointerId)) return;
    pinch = 0;
    const g = grab, tap = !moved && start && e.type === 'pointerup' && P.size === 0;
    drop();
    if (P.size) { start = null; return; }
    if (!tap || api.busy()) return;
    if (!C.focus) { const id = spotAt(e.clientX, e.clientY); if (id) api.enter(id); return; }
    if (!g || g.used) return;
    if (g.t === 'wheel') api.act({ t: 'wheel', i: g.i, d: g.local.y > 0.045 ? -1 : 1 });
    else if (g.t === 'hands') api.act({ t: 'touchClock' });
    else api.act({ t: g.t });
  }
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (!api.busy()) C.zoom(Math.exp(e.deltaY * 0.0011)); }, { passive: false });
  return { get held() { return P.size > 0; } };
}
