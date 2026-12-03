// Planck v Node: prenese pripeto različico s CDN in jo uvozi iz pomnilnika (brez kopije v repoju). Brez interneta vrne null.
import { PLANCK_URL } from '../games/motorist/config.js';
let p = null;
export const planckNode = () => (p ||= fetch(PLANCK_URL, { signal: AbortSignal.timeout(20000) })
  .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
  .then(t => import('data:text/javascript;base64,' + Buffer.from(t).toString('base64')))
  .catch(() => null));
