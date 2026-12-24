/* ALUMINIJADA — dejanje.js: trajno dejanje na potezi — orožje, ki po sprožitvi teče samo (Gorilnik; vozili sta v engine/vozila.js). Ura poteze stoji, tipke dobi dejanje in ne kovinar,
   ukaz ogenj ali konec ga konča, nato sledi umik. Stanje: s.dej = { k: orožje, t: še toliko korakov, … }. Novo dejanje = vrstica v DEJANJA. */
import { orozje } from '../data/weapons.js';
import { cos, sin } from './trig.js';
import { at } from './terrain.js';
import { free, grounded, toAir, MID } from './unit.js';
import { bodyDist, dig, push } from './shots.js';
import { hitItem, itemDist } from './items.js';
import { afterFire } from './turn.js';

const DT = 1 / 60;
/** Kot, omejen na največ kot enot nad ali pod vodoravno. */
export function omeji(a, kot) { const desno = cos(a) >= 0; let e = (desno ? a : 512 - a) & 1023; if (e > 512) e -= 1024; e = Math.max(-kot, Math.min(kot, e)); return (desno ? e : 512 - e) & 1023; }
/** So pod nogami (ali v rovu za njimi) tla? */
function opora(T, x, y) { for (const i of [-5, 0, 5]) for (let j = 1; j <= 10; j++) if (at(T, x + i, y + j)) return true; return false; }

const DEJANJA = {
  gorilnik: {
    zacni: (s, u, w) => { const a = omeji(u.a, w.rov.kot); u.a = a; return { t: w.rov.t * 60, a, x: u.x, y: u.y, p: 0, n: 0, z: [] }; },
    /** Vrne true, ko je konec. */
    korak(s, u, d, w, ev) {
      const { r, v, t } = w.rov, c = cos(d.a), q = sin(d.a), kos = v * t / 10;
      if (d.n < 10 && d.p >= d.n * kos) { const y = d.y - MID, o = d.n * kos; dig(s, { k: 'rov', x: Math.round(d.x + c * o), y: Math.round(y - q * o), x2: Math.round(d.x + c * (o + kos)), y2: Math.round(y - q * (o + kos)), r, p: 1 }); d.n++; }
      d.p += v * DT;
      const x = d.x + c * d.p, y = d.y - q * d.p, hits = [];
      if (x < 8 || x > s.W - 8 || !free(s.T, x, y)) return true;                 // jeklo ali rob karte
      u.x = x; u.y = y; u.vx = u.vy = 0;
      const fx = x + c * r, fy = y - MID - q * r;
      for (const e of s.units) if (e !== u && e.m !== 'ven' && !d.z.includes(e.id) && bodyDist(e, fx, fy) <= 8) { d.z.push(e.id); e.dmg += w.dmg; hits.push([e.id, w.dmg]); push(s, e, c * w.odriv, Math.min(-q * w.odriv, -w.odriv * 0.4)); }
      for (const i of s.items) if (i.k === 'sod' && itemDist(i, fx, fy) <= 6) hitItem(s, i, ev);
      if (hits.length) ev.push({ e: 'zadetek', w: w.id, x: fx, y: fy, hits });
      return !opora(s.T, x, y);
    },
  },
};

export function zacniDejanje(s, u, w, ev) { s.dej = { k: w.id, ...DEJANJA[w.id].zacni(s, u, w), ...(s.kava ? { sib: 1 } : {}) }; ev.push({ e: 'uporaba', u: u.id, w: w.id, x: u.x, y: u.y, a: u.a }); }
/** Konec dejanja: kovinar je spet navaden, začne se umik. */
export function koncajDejanje(s, u, ev) {
  const w = orozje(s.dej, s.dej.k); s.dej = null;
  if (u.m === 'tla') { u.y = Math.floor(u.y + 0.5); if (!free(s.T, u.x, u.y)) { let n = 0; while (n++ < 6 && !free(s.T, u.x, u.y)) u.y--; } if (!grounded(s.T, u)) { toAir(u, 'zrak'); u.vx = u.vy = 0; } }
  ev.push({ e: 'dejanjekonec', u: u.id, w: w.id, x: u.x, y: u.y });
  afterFire(s, w);
}
/** En korak dejanja; k = držane tipke, press = na novo pritisnjene. */
export function korakDejanja(s, u, k, press, ev) {
  const d = s.dej;
  if (u.m !== 'tla' || u.dmg > 0) { s.dej = null; return; }                       // škoda ali odriv ga prekine, potezo konča turn.js
  if (d.t-- <= 0 || DEJANJA[d.k].korak(s, u, d, orozje(d, d.k), ev, k, press)) koncajDejanje(s, u, ev);
}
