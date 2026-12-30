/* Hrčkova dirka: vadba s petimi boti; igralec miruje, zato kamera gleda štart in bote. */
import { sestavi, po } from '../igra.js';
const dirka = (id, ime, track, n, o = {}) => ({ id, ime, q: 'dev=1', ls: { 'dirka:practice': { bots: 5, botLevel: 2, track, laps: 1, mode: 'bump' } }, klik: ['#btnPractice'], je: w => w.__di?.sess && w.__di.renderer, cas: po(n), opis: w => w.__di.sess.phase, podpis: `Proga ${track}, ${n} sličic po začetku`, ...o });
export const { PRIZORI, url, pripravljen, postavi } = sestavi('dirka', [
  dirka('vrt', 'Vrtni spust', '01-vrtni-spust', 330), dirka('kuhinja', 'Velika kuhinja', '02-velika-kuhinja', 330), dirka('greben', 'Ledeni greben', '04-ledeni-greben', 330), dirka('neon', 'Neonski krog, Ultra', '05-neonski-krog', 330, { q: 'dev=1&q=ultra' }),
  dirka('telefon', 'Nočna izmena na telefonu, Srednja', '03-nocna-izmena', 330, { q: 'dev=1&q=medium', w: 375, h: 812, ratio: 2 }),
]);
