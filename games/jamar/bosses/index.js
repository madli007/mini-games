/* JAMAR — šefi: registracija po imenu (entiteta »sef« → kind).
   Vsak modul: make(A) → stanje, step(s, b, A), hit(s, b, how) → 0 odbito / 1 zadet, touchHurts(b), vulnerable(b).
   A = arena { x0, y0, x1, y1 } v ploščicah (tla so v vrstici y1). Izris: <kind>.draw.js. */
import * as rilec from './rilec.js';
import * as godrnjac from './godrnjac.js';

export const BOSSES = { rilec, godrnjac };
export const BOSS_NAMES = { rilec: 'RILEC', godrnjac: 'GODRNJAČ' };
