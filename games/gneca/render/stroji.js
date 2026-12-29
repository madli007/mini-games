/* =====================================================================
   GNEČA — render/stroji.js: izris elementov Tovarne in Zime (tekoči trak,
   stiskalnica, led, snežna kepa) in dodatki na vratih (semafor vrat z
   urnikom, ledeni ovoj). Ritem je iz elements.js oz. iz stanja simulacije.
   ===================================================================== */
import * as THREE from 'three';
import { beltPush, gateOpen } from '../elements.js';
import { B } from '../balance.js';

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
const stripes = (a, b) => canvasTex(64, 64, (g, w, h) => {
  g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b;
  for (const x of [-64, 0, 64]) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 32, h); g.lineTo(x + 96, 0); g.lineTo(x + 64, 0); g.fill(); }
});

const BUILD = {
  belt(o, { mat, geo, tex }) {
    const m = new THREE.Group(), cell = 1.25;
    const t = tex(canvasTex(64, 64, (g, w, h) => {
      g.fillStyle = '#3d4452'; g.fillRect(0, 0, w, h); g.fillStyle = '#343a47'; g.fillRect(0, 0, 4, h);
      g.fillStyle = '#ffcf3a'; g.beginPath(); g.moveTo(18, 12); g.lineTo(30, 12); g.lineTo(46, 32); g.lineTo(30, 52); g.lineTo(18, 52); g.lineTo(34, 32); g.fill();
    }));
    t.repeat.set(o.w / cell, Math.max(1, Math.round(o.d / cell)));
    const top = new THREE.Mesh(geo(new THREE.PlaneGeometry(o.w, o.d)), mat({ map: t, roughness: 0.85, side: THREE.DoubleSide }));
    top.rotation.x = -Math.PI / 2; top.position.y = 0.025; m.add(top);
    const steel = mat({ color: '#8b93a3', roughness: 0.4, metalness: 0.7 });
    for (const s of [-1, 1]) { const r = new THREE.Mesh(geo(new THREE.BoxGeometry(o.w, 0.08, 0.14)), steel); r.position.set(0, 0.04, s * o.d / 2); m.add(r); }
    let off = 0;
    return { m, flat: true, update(s, time, dt) {
      const v = beltPush(o, time);
      top.scale.x = Math.sign(v);
      off = (off + Math.abs(v) * dt / cell) % 1; t.offset.x = -off;
    } };
  },
  press(o, { mat, geo, tex }) {
    const m = new THREE.Group();
    const steel = mat({ color: '#707a8c', roughness: 0.4, metalness: 0.65 }), dark = mat({ color: '#39404e', roughness: 0.6, metalness: 0.4 });
    const st = tex(stripes('#ffcf3a', '#20242e')); st.repeat.set(Math.round(o.w), 0.5);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(geo(new THREE.BoxGeometry(0.22, 3.1, 0.3)), dark); p.position.set(s * (o.w / 2 + 0.02), 1.55, 0); m.add(p); }
    const beam = new THREE.Mesh(geo(new THREE.BoxGeometry(o.w + 0.3, 0.3, 0.5)), dark); beam.position.y = 3.1; m.add(beam);
    const head = new THREE.Group(); m.add(head);
    const block = new THREE.Mesh(geo(new THREE.BoxGeometry(o.w - 0.24, 0.5, o.d)), steel); block.position.y = 0.3; head.add(block);
    const edge = new THREE.Mesh(geo(new THREE.BoxGeometry(o.w - 0.2, 0.22, o.d + 0.04)), mat({ map: st, roughness: 0.6 })); edge.position.y = 0.14; head.add(edge);
    const rod = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.16, 0.16, 2.6, 10)), steel); rod.position.y = 1.8; head.add(rod);
    // senca nevarnosti na tleh: močnejša, bližje ko je udarec
    const dm = new THREE.MeshBasicMaterial({ color: '#ff3b30', transparent: true, opacity: 0.2, depthWrite: false });
    const zone = new THREE.Mesh(geo(new THREE.PlaneGeometry(o.w, o.d)), dm); zone.rotation.x = -Math.PI / 2; zone.position.y = 0.02; m.add(zone);
    return { m, own: [dm], update(s, time) {
      const u = (((time + o.phase) % o.every) + o.every) % o.every / o.every, near = Math.max(0, Math.min(1, 1 - (1 - o.duty - u) * o.every / 0.6));
      head.position.y = s.h * 1.95 + (s.down ? 0 : near * 0.04 * Math.sin(time * 70));
      dm.opacity = s.down ? 0.5 : 0.14 + near * 0.4;
    } };
  },
  ice(o, { mat, geo, tex }) {
    const m = new THREE.Group();
    const t = tex(canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#7cc8ee'; g.fillRect(0, 0, w, h);
      let q = 5; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
      for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(255,255,255,${0.3 + r() * 0.5})`; g.lineWidth = 1 + r() * 2.5; const x = r() * w, y = r() * h, a = -0.9 + r() * 0.5, l = 20 + r() * 70; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    }));
    t.repeat.set(Math.max(1, Math.round(o.w / 5)), Math.max(1, Math.round(o.d / 5)));
    const p = new THREE.Mesh(geo(new THREE.PlaneGeometry(o.w, o.d)), mat({ map: t, roughness: 0.12, metalness: 0.15 }));
    p.rotation.x = -Math.PI / 2; p.position.y = 0.015; m.add(p);
    const rim = mat({ color: '#ffffff', roughness: 0.9 });
    for (const s of [-1, 1]) { const b = new THREE.Mesh(geo(new THREE.CapsuleGeometry(0.1, o.w - 0.2, 3, 8)), rim); b.rotation.z = Math.PI / 2; b.position.set(0, 0.0, s * o.d / 2); b.scale.x = 0.6; m.add(b); }
    return { m, flat: true };
  },
  snowball(o, { mat, geo }) {
    const m = new THREE.Group();
    const b = new THREE.Mesh(geo(new THREE.IcosahedronGeometry(1, 2)), mat({ color: '#f3f9ff', roughness: 0.95, flatShading: true })); m.add(b);
    const chip = mat({ color: '#7fb0d8', roughness: 1 });
    // rdeč krog na tleh: kepa je nevarna
    const dm = new THREE.MeshBasicMaterial({ color: '#ff3b30', transparent: true, opacity: 0.35, depthWrite: false });
    const ring = new THREE.Mesh(geo(new THREE.CircleGeometry(1.15, 28)), dm); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; m.add(ring);
    for (let k = 0; k < 7; k++) { const c = new THREE.Mesh(geo(new THREE.IcosahedronGeometry(0.16, 0)), chip), a = k * 2.4, y = 1 - (k + 0.5) * 2 / 7, r = Math.sqrt(1 - y * y); c.position.set(Math.cos(a) * r * 0.93, y * 0.93, Math.sin(a) * r * 0.93); b.add(c); }
    return { m, own: [dm], update(s) {
      m.visible = s.on; if (!s.on) return;
      ring.scale.setScalar(s.rr); m.position.z = -s.zz; b.position.y = s.rr; b.scale.setScalar(s.rr); b.rotation.x = s.ang;
    } };
  },
};

/** Ali ta modul zna narisati oviro. */
export const isMachine = type => Object.hasOwn(BUILD, type);
/** @returns {{ m: THREE.Group, flat?: boolean, own?: any[], update?: (s:any, time:number, dt:number)=>void }} */
export const buildMachine = (o, tools) => BUILD[o.type](o, tools);

/** Dodatki na vratih: semafor (urnik), ledeni ovoj (zamrznjena ali jih ledeni velikan lahko zamrzne). */
export function gateExtras(g, grp, { mat, geo, canFreeze }) {
  let lamp = null, lm = null, ice = null;
  if (g.cycle) {
    lm = mat({ color: '#101418', emissive: '#2ee66b', emissiveIntensity: 1.4 });
    lamp = new THREE.Mesh(geo(new THREE.SphereGeometry(0.17, 12, 8)), lm); lamp.position.y = 2.1; grp.add(lamp);
  }
  if (g.frozen || canFreeze) {
    ice = new THREE.Mesh(geo(new THREE.BoxGeometry(g.w + 0.3, 2.05, 0.5)), mat({ color: '#cdeeff', roughness: 0.1, transparent: true, opacity: 0.55, depthWrite: false }));
    ice.position.y = 1; ice.renderOrder = 1; grp.add(ice);
  }
  let max = Math.max(g.frozen || 0, B.frost.refreeze);
  return s => {
    const time = s.time;
    if (lamp) {
      // zadnjo sekundo pred spremembo utripa
      const soon = gateOpen(g, time) !== gateOpen(g, time + 0.8);
      lm.emissive.set(s.g.open ? '#2ee66b' : '#ff3b30'); lm.emissiveIntensity = soon && Math.sin(time * 22) > 0 ? 0.15 : 1.4;
    }
    if (ice) { max = Math.max(max, s.g.frozen); ice.visible = s.g.frozen > 0; ice.scale.y = 0.35 + 0.65 * s.g.frozen / max; ice.position.y = ice.scale.y; }
  };
}
