/* Hrčkova krogla: proge vozi bot. cas = sekunde vožnje (world.t). */
import { sestavi } from '../igra.js';
const proga = (id, ime, lvl, cas, o = {}) => ({ id, ime, q: `bot=1&lvl=${lvl}`, je: w => w.__kr?.play?.world, cas: w => (w.__kr.play.world.time ?? w.__kr.play.world.t ?? 0) >= cas, opis: w => { const b = w.__kr.play.world.ball; return [b.x, b.y, b.z].map(v => +v.toFixed(2)); }, podpis: `Proga ${lvl}, bot, ${cas} s`, ...o });
export const { PRIZORI, url, pripravljen, postavi } = sestavi('krogla', [
  proga('vrtnarija', 'Vrtnarija', 2, 5), proga('ledena', 'Ledena dvorana', 8, 5), proga('neon', 'Neon', 10, 5), proga('nebo', 'Nebo', 11, 5),
  proga('ognjenik', 'Ognjenik', 23, 6), proga('kristalna', 'Kristalna jama', 26, 6),
  proga('ultra', 'Laboratorij, Ultra (z AO)', 21, 5, { q: 'bot=1&lvl=21&q=ultra' }), proga('nizka', 'Kuhinja, Nizka', 4, 5, { q: 'bot=1&lvl=4&q=low' }),
  proga('telefon', 'Tovarna na telefonu, Srednja', 6, 5, { q: 'bot=1&lvl=6&q=medium', w: 375, h: 812, ratio: 2 }),
]);
