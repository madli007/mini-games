/* OPTIKOVA HIŠA — input.js: dotik in miška: v sobi vrti maketo in odpira poglede, v pogledu od blizu poteg in dotik preda prijemu (stage.grab). */
import * as THREE from 'three';

/** Toliko časa mora prst mirovati, da pokaže mesto drugim (co-op). */
const HOLD = 480;
/** api: stage(), busy(), enter(mesto), act(dejanje), points() (co-op: dolg pritisk kaže), point(mesto, [x, y, z]) */
export function createInput(canvas, C, api) {
  const ray = new THREE.Raycaster(), P = new Map(), p2 = new THREE.Vector2();
  let grab = null, start = null, moved = false, pinch = 0, holdT = 0, lazy = false;

  const aim = (x, y) => { p2.set((x / canvas.clientWidth) * 2 - 1, 1 - (y / canvas.clientHeight) * 2); ray.setFromCamera(p2, C.cam); return ray; };
  const spotAt = (x, y) => aim(x, y).intersectObjects(api.stage().spots.filter(s => !s.wall || s.wall.visible).map(s => s.mesh), false)[0]?.object.userData.spot;
  function grabAt(x, y) {
    const S = api.stage(), list = (S.grabs[C.focus.id] || []).filter(m => { const g = m.userData.grab; return g.take ? api.canTake(g.take) : g.when ? g.when() : true; });
    const h = aim(x, y).intersectObjects(list, false)[0];
    return h && { h: h.object.userData.grab, local: h.object.worldToLocal(h.point.clone()) };
  }
  const pxPerM = () => canvas.clientHeight / (2 * Math.tan(C.cam.fov * Math.PI / 360) * C.cam.position.distanceTo(C.focus.center));
  /** Dogodek za prijem: premik od začetka, zadetek v prostoru prijema, pike na meter, presečišče z ravnino z = 0 predmeta. */
  const ev = e => ({
    dx: e.clientX - start.x, dy: e.clientY - start.y, local: grab.local, px: pxPerM(),
    plane(obj) {
      const o = obj.getWorldPosition(new THREE.Vector3()), n = new THREE.Vector3(0, 0, 1).applyQuaternion(obj.getWorldQuaternion(new THREE.Quaternion()));
      const hit = aim(e.clientX, e.clientY).ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n, o), new THREE.Vector3());
      return hit && obj.worldToLocal(hit);
    },
  });
  /** Mesto pod prstom in točka na njem. */
  function hitAt(x, y) {
    const S = api.stage(), list = C.focus ? S.spots.filter(s => s.id === C.focus.id) : S.spots.filter(s => !s.wall || s.wall.visible);
    const h = aim(x, y).intersectObjects(list.map(s => s.mesh), false)[0];
    return h && { id: h.object.userData.spot, at: h.point.toArray().map(v => Math.round(v * 1000) / 1000) };
  }
  function hold() {
    if (!start || moved || P.size !== 1 || !api.stage() || !api.points()) return;
    const h = hitAt(start.x, start.y), e = { clientX: start.x, clientY: start.y };
    if (!h) return;
    if (!lazy) drop(e);
    grab = start = null; moved = true; lazy = false;
    api.point(h.id, h.at);
  }
  const drop = e => { if (grab) grab.h.up?.(ev(e), false); grab = null; };
  const dist = () => { const [a, b] = [...P.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };

  canvas.addEventListener('pointerdown', e => {
    if (!api.stage() || api.busy()) return;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* sintetični dogodek */ }
    clearTimeout(holdT);
    if (P.size === 1) drop(e);
    P.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (P.size === 2) { moved = true; pinch = dist(); return; }
    if (P.size > 2) return;
    start = { x: e.clientX, y: e.clientY }; moved = false;
    grab = C.focus && !C.flying ? grabAt(e.clientX, e.clientY) : null;
    lazy = !!grab?.h.down && !grab.h.up && !grab.h.drag && api.points();              // tipka se v co-opu sproži ob spustu, da jo lahko tudi samo pokažem
    if (!lazy) grab?.h.down?.(ev(e));
    if (api.points()) holdT = setTimeout(hold, HOLD);
  });
  canvas.addEventListener('pointermove', e => {
    if (!api.stage()) return;
    const p = P.get(e.pointerId);
    if (!p) { if (e.pointerType === 'mouse') canvas.style.cursor = api.busy() ? '' : (C.focus ? grabAt(e.clientX, e.clientY) : spotAt(e.clientX, e.clientY)) ? 'pointer' : 'grab'; return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (P.size === 2) { const d = dist(); if (pinch) C.zoom(pinch / d); pinch = d; return; }
    if (!start) return;
    const first = !moved;
    if (first && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 7) return;
    moved = true;
    if (grab?.h.drag) grab.h.drag(ev(e)); else if (!grab?.h.down) C.drag(first ? e.clientX - start.x : dx, first ? e.clientY - start.y : dy);
  });
  function up(e) {
    if (!P.delete(e.pointerId) || !api.stage()) return;
    pinch = 0;
    clearTimeout(holdT);
    if (P.size) { start = null; grab = null; return; }
    if (lazy && grab && e.type === 'pointerup' && !api.busy()) grab.h.down(ev(e));
    lazy = false;
    const g = grab, tap = !moved && start && e.type === 'pointerup' && !api.busy();
    if (g) { const x = ev(e); grab = null; g.h.up?.(x, tap); if (tap && g.h.take) api.act({ t: 'take', item: g.h.take }); if (tap && g.h.exit) api.act({ t: 'exit' }); } else if (tap && !C.focus) { const id = spotAt(e.clientX, e.clientY); if (id) api.enter(id); }
  }
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('contextmenu', e => { if (api.stage() && api.points()) e.preventDefault(); });
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (api.stage() && !api.busy()) C.zoom(Math.exp(e.deltaY * 0.0011)); }, { passive: false });
  return { get held() { return P.size > 0; }, reset() { clearTimeout(holdT); P.clear(); grab = start = null; } };
}
