/* Motorist: proge vozi posneti vnos (bot). x = prevožena razdalja. */
import { sestavi } from '../igra.js';
const proga = (id, ime, track, n, o = {}) => ({ id, ime, q: `bot=1&track=${track}`, je: w => w.motorist?.play?.run, cas: w => w.motorist.play?.codes && (w.motorist.play.__n = (w.motorist.play.__n || 0) + 1) > n, opis: w => { const p = w.motorist.view.camera?.position; return p && [p.x, p.y, p.z].map(v => +v.toFixed(2)); }, podpis: `Proga ${track}, bot, ${n} sličic`, ...o });
export const { PRIZORI, url, pripravljen, postavi } = sestavi('motorist', [
  proga('kamnolom', 'Kamnolom', '01-kamnolom', 420), proga('zamrznjeno', 'Zamrznjeno', '04-zamrznjeno', 420), proga('tovarna', 'Tovarna', '05-tovarna', 420),
  proga('gozd', 'Viharni gozd', '07-viharni-gozd', 420), proga('neon', 'Neonska noč', '10-neonska-noc', 420), proga('livarna', 'Livarna, Ultra', '26-livarna', 420, { q: 'bot=1&track=26-livarna&q=ultra' }),
  proga('telefon', 'Hlodi na telefonu, Srednja', '02-hlodi', 420, { q: 'bot=1&track=02-hlodi&q=medium', w: 375, h: 812, ratio: 2 }),
]);
