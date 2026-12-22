/* OPTIKOVA HIŠA — clocks.js: stena s tremi mesti za uro (uganka iz rooms/ura.js): današnja ura, ure leta 1974 in žica v steni. */
import * as THREE from 'three';
import { box, disc, lam } from './kit.js';
import { clockFace, dial, hands } from './locks/wheels.js';
import { clockText } from '../rooms/ura.js';

const CLOCKS = [[-0.36, 0.31], [0.36, 0.31], [0, -0.33]];
/** id = uganka, spot = mesto, tool = predmet, ki ga ura potrebuje. Vrne { g, crank } (ročica na uri). */
export function clockWall(K, id, spot, wall, at, { now, wire, times }, { tool = null } = {}) {
  const { solid, inner, decal, group, clue, M } = K, cl = group(wall, at);
  CLOCKS.forEach(([x, y], i) => {
    inner(cl, disc(0.018, 0.12), 'bone', [x, y, -0.02]);
    if (i !== now) decal(cl, 0.5, 0.5, K.round, { oko: K.P.stain }, [x, y, 0.004]);                                        // svetel madež
    const g = group(cl, [x, y, 0]), [col, serif] = [['#7b2f22', true], ['#2f4a63', false], ['#3d3324', true]][i], o = { era: 'past', lines: false };
    solid(g, disc(0.24, 0.07), lam(col), { ...o, at: [0, 0, 0.035] });
    solid(g, new THREE.CircleGeometry(0.212, 40), clockFace(K, '#fbf1d8', '#23170f', serif), { ...o, cast: false, at: [0, 0, 0.0725] });
    const h = hands(K, g, 0.08, (p, len, w) => solid(p, box(w, len, 0.006), M.black, { ...o, cast: false, at: [0, len / 2 - 0.02, 0] }));
    h.set(times[i]); clue(`${id}/casi`, h.g);                                                                              // pred časom so ure brez kazalcev
    solid(g, disc(0.014, 0.03, 12), M.brass, { ...o, at: [0, 0, 0.09] });
  });
  const clockNow = group(cl, [...CLOCKS[now], 0]);
  dial(K, id, spot, clockNow, { text: clockText, tool });
  const crank = K.crank(clockNow, 0.8, 'now'); crank.position.set(0, -0.262, 0.1); crank.rotation.z = -0.25;
  { const w = clue(`${id}/zica`, group(cl)), [ax, ay] = CLOCKS[now], [bx, by] = CLOCKS[wire], z = -0.05;
    K.pipe(w, ay === by ? [[ax, ay, z], [ax, 0.03, z], [bx, 0.03, z], [bx, by, z]] : ay > by ? [[ax, ay, z], [ax, by, z], [bx, by, z]] : [[ax, ay, z], [bx, ay, z], [bx, by, z]], 0.011);
    inner(w, new THREE.TorusGeometry(0.075, 0.013, 8, 30), 'wire', [bx, by, z]); inner(w, disc(0.034, 0.02, 20), 'wire', [bx, by, z]); }
  return { g: cl, crank };
}
