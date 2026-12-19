/* JAMAR — šefi: registracija po imenu (entiteta »sef« → kind).
   Vsak modul: make(A) → stanje, step(s, b, A), hit(s, b, how, dmg) → 0 odbito / 1 zadet, touchHurts(b), vulnerable(b).
   A = arena { x0, y0, x1, y1 } v ploščicah (tla so v vrstici y1). Izris: <kind>.draw.js. */
import * as rilec from './rilec.js';
import * as godrnjac from './godrnjac.js';
import * as sablozob from './sablozob.js';
import * as ognjerog from './ognjerog.js';
import * as pozeruh from './pozeruh.js';

export const BOSSES = { rilec, godrnjac, sablozob, ognjerog, pozeruh };
export const BOSS_NAMES = { rilec: 'RILEC', godrnjac: 'GODRNJAČ', sablozob: 'SABLOZOB', ognjerog: 'OGNJEROG', pozeruh: 'POŽERUH' };
