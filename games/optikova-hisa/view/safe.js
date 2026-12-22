/* OPTIKOVA HIŠA — safe.js: sef v steni (uganka iz rooms/sef.js): vrata s tipkami, živali v UV, topli odtisi in žica do zvonca. */
import * as THREE from 'three';
import { box, cyl, disc, lam } from './kit.js';
import { animalCanvas } from './animals.js';
import { keypad } from './locks/order.js';

/** plate: tipke so na snemljivi plošči (skupina, ki jo soba pokaže, ko je nameščena). Vrne { g, door (vrti y), plate }. */
export function wallSafe(K, id, spot, wall, at, { animals, hot, bell }, { plate = false } = {}) {
  const { solid, inner, decal, group, clue, M, glyphs, print } = K, sf = group(wall, at);
  for (const [w, h, x, y] of [[0.7, 0.03, 0, 0.42], [0.7, 0.03, 0, -0.42], [0.03, 0.84, -0.335, 0], [0.03, 0.84, 0.335, 0]]) solid(sf, box(w, h, 0.16), M.iron, { past: M.green, x: 'solid', temp: 0.09, at: [x, y, 0.08], lines: false });
  solid(sf, box(0.66, 0.82, 0.01), M.black, { x: null, temp: 0.06, at: [0, 0, 0.008], lines: false });
  const door = group(sf, [-0.32, 0, 0.15]), face = group(door, [0.32, 0, 0]), on = plate ? group(face, [0, 0, 0.012]) : face;
  solid(face, box(0.64, 0.81, 0.04), M.steel, { past: lam('#4f6e58'), x: 'soft', temp: 0.1 });
  if (plate) {
    solid(face, box(0.52, 0.63, 0.006), M.black, { x: null, temp: 0.07, lines: false, cast: false, at: [0, 0.115, 0.02] });
    for (const x of [-0.2, 0.2]) for (const y of [-0.12, 0.35]) solid(face, disc(0.016, 0.02, 12), M.brass, { x: 'solid', temp: 0.12, lines: false, at: [x, y, 0.026] });       // vijaki, na katere gre plošča
    solid(on, box(0.54, 0.65, 0.012), M.iron, { x: 'soft', temp: 0.11, at: [0, 0.115, 0.016] });
  }
  const pad = keypad(K, id, spot, on, { each(k, g) {
    clue(`${id}/zivali`, decal(g, 0.125, 0.125, glyphs(160, 160, c => c.drawImage(animalCanvas(animals[k], 128), 16, 16), 14), { uv: [0.75, 0.55, 2.1] }, [0, 0, 0.018]));
    if (hot.includes(k)) clue(`${id}/prsti`, decal(g, 0.1, 0.12, print, { toplota: 0.72 }, [0, 0, 0.0175]));
  } });
  for (let k = 0; k < 3; k++) { const b = solid(face, cyl(0.012, 0.2, 10), M.brass, { x: 'solid', temp: 0.12, at: [0, -0.315, 0.05], lines: false }); b.rotation.z = k * Math.PI / 3; b.scale.y = 0.75; }
  solid(face, disc(0.028, 0.06, 18), M.brass, { x: 'solid', temp: 0.12, at: [0, -0.315, 0.05], lines: false });
  { const b = clue(`${id}/zvonec`, group(on)), [x, y] = pad.keyPos(bell), gx = x + 0.08, top = 0.325, z = -0.03;            // zvonec in njegova žica
    K.pipe(b, [[x, y, z], [gx, y, z], [gx, top, z], [0.235, top, z]], 0.0075);
    inner(b, disc(0.03, 0.03, 20), 'wire', [x, y, z]);
    inner(b, new THREE.SphereGeometry(0.052, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 'bone', [0.235, 0.325, z]);
    inner(b, new THREE.TorusGeometry(0.055, 0.008, 8, 24).rotateX(Math.PI / 2), 'wire', [0.235, 0.325, z]); inner(b, new THREE.SphereGeometry(0.014, 10, 8), 'wire', [0.235, 0.3, z]); }
  for (const y of [0.2, -0.05, -0.3]) inner(face, box(0.09, 0.03, 0.03), 'bone', [0.3, y, -0.03]);
  return { g: sf, door, plate: on };
}
