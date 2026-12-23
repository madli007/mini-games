/* ALUMINIJADA — maps/index.js: seznam pripravljenih kart. */
import s1 from './s1.js';
import m1 from './m1.js';
import l1 from './l1.js';
export const MAPS = { s1, m1, l1 };
/** Primerna karta za število ekip. */
export const mapFor = n => (n >= 5 ? 'l1' : 'm1');
