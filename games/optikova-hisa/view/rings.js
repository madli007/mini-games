/* OPTIKOVA HIŠA — rings.js: obroč »poglej sem« v barvi igralca nad mestom v sobi (co-op). Pokaže mesto, ne leče ali podatka. */
import { Vector3 } from 'three';

const LAST = 4000, EDGE = 34;

export function createRings(root, cam) {
  const list = new Set(), p = new Vector3();
  const remove = r => { r.el.remove(); list.delete(r); };
  return {
    /** at = [x, y, z] v prostoru sobe; vsak igralec ima naenkrat en obroč. */
    add(at, color, name) {
      for (const r of list) if (r.name === name) remove(r);
      const el = document.createElement('div'), label = document.createElement('b');
      el.className = 'ring'; el.style.setProperty('--c', color); label.textContent = name; el.append(label); root.append(el);
      list.add({ el, name, at: new Vector3(...at), until: performance.now() + LAST });
    },
    /** Kliči po vsakem premiku kamere; kar je zunaj pogleda, ostane ob robu. */
    draw(w, h) {
      for (const r of list) {
        if (performance.now() > r.until) { remove(r); continue; }
        const behind = p.copy(r.at).applyMatrix4(cam.matrixWorldInverse).z > 0;
        p.applyMatrix4(cam.projectionMatrix);
        const sx = behind ? -Math.sign(p.x) * 2 : p.x, sy = behind ? -Math.sign(p.y) * 2 : p.y, x = (sx + 1) / 2 * w, y = (1 - sy) / 2 * h;
        const cx = Math.min(w - EDGE, Math.max(EDGE, x)), cy = Math.min(h - EDGE, Math.max(EDGE + 60, y));
        r.el.classList.toggle('edge', cx !== x || cy !== y);
        r.el.style.transform = `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px)`;
      }
    },
    clear() { for (const r of list) remove(r); },
  };
}
