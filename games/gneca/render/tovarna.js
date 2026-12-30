/* =====================================================================
   GNEČA — render/tovarna.js: okolica Tovarne iz kode (k modelom Kenney iz
   decor.js). Betonska tla, jeklena steza z varnostnimi robovi, hale z
   osvetljenimi okni, dimniki z dimom, cevovod in svetilke.
   ===================================================================== */
import * as THREE from 'three';
import { part, join } from '../../../shared/gfx/oblike.js';
import { okolica, platno, nakljucje, TAU } from './okolica.js';

/** Betonske plošče z madeži olja (8 m na ponovitev). */
const beton = () => platno(512, 512, (g, w, h) => {
  const r = nakljucje(13);
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const v = 214 + r() * 22 | 0; g.fillStyle = `rgb(${v} ${v} ${v + 3})`; g.fillRect(x * 256, y * 256, 256, 256); }
  for (let k = 0; k < 5200; k++) { const s = r() < 0.5 ? 255 : 90; g.fillStyle = `rgba(${s},${s},${s},.10)`; g.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5); }
  for (let k = 0; k < 7; k++) { const x = 60 + r() * 390, y = 60 + r() * 390, d = 14 + r() * 40, p = g.createRadialGradient(x, y, 0, x, y, d); p.addColorStop(0, 'rgba(60,58,66,.34)'); p.addColorStop(0.7, 'rgba(60,58,66,.2)'); p.addColorStop(1, 'rgba(60,58,66,0)'); g.fillStyle = p; g.fillRect(x - d, y - d, d * 2, d * 2); }
  g.strokeStyle = 'rgba(70,72,84,.75)'; g.lineWidth = 4; for (const d of [0, 256, 512]) { g.beginPath(); g.moveTo(d, 0); g.lineTo(d, h); g.moveTo(0, d); g.lineTo(w, d); g.stroke(); }
  g.strokeStyle = 'rgba(70,72,84,.5)'; g.lineWidth = 1.6;
  for (let k = 0; k < 4; k++) { let x = 40 + r() * 430, y = 40 + r() * 430; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 5; j++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
}, true);

/** Jeklena steza: plošče z zakovicami, ob robu rumeno-črne proge (20 m na ponovitev). */
function jeklo() {
  const risi = barva => (g, w, h) => {
    const r = nakljucje(21); g.fillStyle = barva ? '#5d6472' : '#303030'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 3; x++) {
      const pw = w / 3, ph = h / 8, X = x * pw, Y = y * ph, v = r();
      g.fillStyle = barva ? `hsl(${216 + v * 8} ${10 + v * 4}% ${66 + v * 7}%)` : '#b8b8b8'; g.fillRect(X + 2, Y + 2, pw - 4, ph - 4);
      // rebra proti zdrsu
      if ((x + y) % 2) { g.fillStyle = barva ? 'rgba(255,255,255,.16)' : '#e6e6e6'; for (let j = 0; j < 9; j++) for (let i = 0; i < 12; i++) { g.save(); g.translate(X + 20 + i * 12, Y + 16 + j * 12); g.rotate((i + j) % 2 ? 0.7 : -0.7); g.fillRect(-4, -1, 8, 2); g.restore(); } }
      g.fillStyle = barva ? '#444a57' : '#ffffff'; for (const a of [9, pw / 2, pw - 9]) for (const b of [9, ph - 9]) { g.beginPath(); g.arc(X + a, Y + b, 3, 0, TAU); g.fill(); }
    }
    if (!barva) return;
    for (let k = 0; k < 60; k++) { g.strokeStyle = `rgba(${r() < 0.5 ? '255,255,255' : '50,52,62'},.16)`; g.lineWidth = 1; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 26, y + r() * 70); g.stroke(); }
    for (const X of [0, w - 26]) { g.save(); g.beginPath(); g.rect(X, 0, 26, h); g.clip(); g.fillStyle = '#efb52c'; g.fillRect(X, 0, 26, h); g.fillStyle = '#2b2d36'; for (let y = -64; y < h + 64; y += 64) { g.beginPath(); g.moveTo(X, y); g.lineTo(X + 26, y - 26); g.lineTo(X + 26, y + 6); g.lineTo(X, y + 32); g.fill(); } g.restore(); }
  };
  return { map: platno(512, 1024, risi(true), true), bump: platno(512, 1024, risi(false)) };
}

const okno = lit => (lit ? () => [2.1, 1.25, 0.42] : '#39435a');
/** Hala z žagasto streho; širina 12, višina 6, globina 8. */
const hala = seme => {
  const r = nakljucje(seme), zid = ['#7d6a72', '#6f7689', '#86705f'][seme % 3], d = [part(new THREE.BoxGeometry(12, 5, 8), zid, 0, 2.5), part(new THREE.BoxGeometry(12.3, 0.35, 8.3), '#4c5262', 0, 5.05), part(new THREE.BoxGeometry(12.2, 0.7, 8.2), '#565c6c', 0, 0.35)];
  for (let k = 0; k < 4; k++) { const s = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(3, 0), new THREE.Vector2(0, 1.7)]), g = new THREE.ExtrudeGeometry(s, { depth: 8, bevelEnabled: false }); d.push(part(g, '#5a6275', -6 + k * 3, 5.2, -4)); }
  for (let v = 0; v < 2; v++) for (let k = 0; k < 7; k++) { d.push(part(new THREE.BoxGeometry(1, 1.05, 0.1), okno(r() < 0.6), -4.95 + k * 1.65, 1.75 + v * 1.8, 4.02)); }
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) d.push(part(new THREE.BoxGeometry(0.1, 1.3, 1.1), okno(r() < 0.6), s * 6.02, 2.9, -2.7 + k * 1.8));
  return join(d);
};
const dimnik = () => { const d = []; for (let k = 0; k < 7; k++) d.push(part(new THREE.CylinderGeometry(0.98 - k * 0.06, 1.04 - k * 0.06, 2, 14), k > 3 ? (k % 2 ? '#e9e4dc' : '#c8432f') : '#8c7f7c', 0, 1 + k * 2)); d.push(part(new THREE.CylinderGeometry(0.72, 0.66, 0.4, 14), '#4c5262', 0, 14.1)); return join(d); };
const silos = () => { const d = [part(new THREE.CylinderGeometry(2, 2, 7, 18), '#aeb6c4', 0, 4), part(new THREE.SphereGeometry(2, 18, 6, 0, TAU, 0, Math.PI / 2), '#8f98a9', 0, 7.5)]; for (const y of [1.5, 3.7, 5.9]) d.push(part(new THREE.CylinderGeometry(2.06, 2.06, 0.18, 18), '#e0a22a', 0, y)); for (let k = 0; k < 4; k++) d.push(part(new THREE.CylinderGeometry(0.14, 0.14, 1, 6), '#4c5262', Math.cos(k * 1.57 + 0.78) * 1.6, 0.4, Math.sin(k * 1.57 + 0.78) * 1.6)); return join(d); };
const svetilka = () => join([part(new THREE.CylinderGeometry(0.16, 0.2, 0.3, 8), '#e0a22a', 0, 0.15), part(new THREE.CylinderGeometry(0.06, 0.08, 3.1, 8), '#3a4050', 0, 1.6), part(new THREE.BoxGeometry(0.8, 0.08, 0.1), '#3a4050', 0.34, 3.12), part(new THREE.BoxGeometry(0.52, 0.1, 0.26), '#3a4050', 0.6, 3.08), part(new THREE.BoxGeometry(0.44, 0.06, 0.2), () => [3.2, 2.6, 1.5], 0.6, 3.0)]);

export function buildTovarna(L, look, o) {
  const O = okolica(L, o), { hw, Ln, rnd, gladka, oglata } = O;
  O.tla({ osnova: look.ground, svetla: look.ground, temna: '#747a86', tekstura: beton(), korak: 8, izbokline: 0, material: { roughness: 0.82 } });
  O.cesta(jeklo(), { roughness: 0.55, metalness: 0.25 });

  /* --- varnostni robnik: rumeno in črno --- */
  const rob = []; for (const s of [-1, 1]) for (let z = 6, k = 0; z > -Ln - 4; z -= 1.1, k++) rob.push([s * (hw + 0.17), 0.17, z - 0.55, 1, 0, 0, k % 2 ? '#2e313b' : '#f0b429']);
  O.postavi(part(new THREE.BoxGeometry(0.34, 0.34, 1.1), '#ffffff'), gladka, rob);

  /* --- cevovod vzdolž proge in svetilke --- */
  const zs = -Ln / 2 + 2, dol = Ln + 26, cev = part(new THREE.CylinderGeometry(1, 1, dol, 12), '#ffffff', 0, 0, 0, Math.PI / 2), cevi = [], nosilci = [], obroci = [];
  for (const s of [-1, 1]) {
    const x = s * (hw + 17.5);
    cevi.push([x, 2.3, zs, [0.42, 0.42, 1], 0, 0, '#c65a3a'], [x + s * 0.95, 2.2, zs, [0.3, 0.3, 1], 0, 0, '#5f8fb0'], [x + s * 0.5, 3, zs, [0.22, 0.22, 1], 0, 0, '#d9b04a']);
    for (let z = 10; z > -Ln - 10; z -= 7) { nosilci.push([x + s * 0.4, 0, z, 1, 0]); obroci.push([x, 2.3, z - 3, 1, 0, 0, '#a8462c'], [x + s * 0.95, 2.2, z - 1.6, 0.74, 0, 0, '#4a7694']); }
  }
  O.postavi(cev, gladka, cevi);
  O.postavi(join([part(new THREE.BoxGeometry(0.2, 2, 0.2), '#3f4656', -0.8, 1), part(new THREE.BoxGeometry(0.2, 2, 0.2), '#3f4656', 0.8, 1), part(new THREE.BoxGeometry(2.3, 0.18, 0.3), '#3f4656', 0, 1.82)]), oglata, nosilci);
  O.postavi(part(new THREE.CylinderGeometry(0.52, 0.52, 0.24, 14), '#ffffff', 0, 0, 0, Math.PI / 2), gladka, obroci);
  const luci = []; for (let z = -2; z > -Ln; z -= 14) { luci.push([-hw - 0.75, 0, z, 1, 0]); luci.push([hw + 0.75, 0, z - 7, 1, Math.PI]); }
  O.postavi(svetilka(), gladka, luci);

  /* --- hale, dimniki in silosi na obzorju --- */
  const hale = [[], [], []], dimniki = [], sil = [];
  for (let k = 0; k < 14; k++) {
    const s = k % 2 ? 1 : -1, i = Math.floor(k / 2), m = 1.1 + rnd() * 0.7, x = s * (10 + i * 15 + rnd() * 5), z = -Ln - 34 - rnd() * 26 - (i % 2) * 14;
    hale[k % 3].push([x, -0.1, z, [m, m * (0.9 + rnd() * 0.6), m], (rnd() - 0.5) * 0.3]);
    if (rnd() < 0.72) dimniki.push([x + (rnd() - 0.5) * 12, 0, z - 8, 0.9 + rnd() * 0.6, 0]);
  }
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const z = -4 - k * (Ln + 18) / 4 - rnd() * 5; hale[(k + (s > 0 ? 1 : 0)) % 3].push([s * (hw + 33 + rnd() * 6), -0.1, z, 1.15 + rnd() * 0.4, -s * Math.PI / 2]); if (k % 2) sil.push([s * (hw + 23.5), 0, z - 9, 0.9, 0], [s * (hw + 23.5), 0, z - 13.4, 0.9, 0]); else dimniki.push([s * (hw + 40), 0, z - 6, 1.1, 0]); }
  hale.forEach((m, k) => O.postavi(hala(k + 3), oglata, m, false));
  O.postavi(dimnik(), gladka, dimniki, false); O.postavi(silos(), gladka, sil, false);
  O.dim(dimniki.map(([x, , z, m]) => [x, 14.4 * m, z]), { barva: '#e9dfd6', visina: 11, velikost: 5.5, prosojnost: 0.2, naVir: 12, veter: 1.2 });
  // para iz jaškov ob progi
  const jaski = [[-hw - 2.2, 0.05, -Ln * 0.22], [hw + 2.4, 0.05, -Ln * 0.5], [-hw - 2.6, 0.05, -Ln * 0.8]];
  O.postavi(join([part(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 16), '#3f4656', 0, 0.02), ...[-0.3, -0.1, 0.1, 0.3].map(x => part(new THREE.BoxGeometry(0.07, 0.04, 0.8), '#1f222b', x, 0.05))]), gladka, jaski.map(([x, y, z]) => [x, y - 0.03, z, 1, 0]), false);
  O.dim(jaski, { barva: '#ffffff', visina: 2.6, velikost: 1.1, prosojnost: 0.22, naVir: 12, veter: 0.4 });
  return O;
}
