/* =====================================================================
   KAMNITO KOLO — generator dnevne proge: seme hub.dailySeed() → 6 kratkih odsekov (~3 min skupaj).
   Odseki si sledijo v vrstnem redu tem (gozd, reka, pečine, jama, pobočje, vulkan), težavnost vzorcev narašča.
   Vzorci so iz knjižnice patterns.js (isti kot v ročnih odsekih); stik dveh vzorcev uredi track.js
   (vmesna ravnina, če se izstopna in vstopna hitrost ne prekrivata). Na koncu Grabež na nižji težavnosti
   (2 preskoka) ali »zadnji skok čez prepad«. Vsi imajo enako progo.
   ===================================================================== */
import { rng as makeRng } from '../../shared/util.js';
import { build } from './track.js';
import { byTheme, THEMES } from './patterns.js';
import { DAILY } from './balance.js';

const NAMES = { gozd: 'Gozd', reka: 'Reka', pecine: 'Pečine', jama: 'Jama', pobocje: 'Pobočje', vulkan: 'Vulkan' };
const MAXD = [1, 2, 2, 2, 3, 3];
const cache = new Map();

/** Seznam pripravljenih kosov (za teste): [{ theme, pieces: [...] }]. */
export function dailyPlan(seed) {
  const r = makeRng(String(seed) + ':kolo:daily');
  const finale = r() < 0.5 ? 'grabez' : 'skok';
  return THEMES.map((theme, i) => {
    const pool = byTheme(theme, MAXD[i]);
    const pieces = [];
    let len = 0, last = '';
    while (len < DAILY.length - (i === 5 && finale === 'skok' ? 400 : 0)) {
      let p = r.pick(pool);
      if (p.id === last) p = r.pick(pool);
      if (p.id === last) continue;
      pieces.push(r.int(5, 10) * 20, p.id);
      len += p.length + 150;
      last = p.id;
    }
    if (i === 5 && finale === 'skok') pieces.push(160, '"ZADNJI_SKOK!>', 60, 'luknja-siroka', 200);
    return { theme, pieces, boss: i === 5 && finale === 'grabez' ? 'grabez' : null };
  });
}

/** Odseki dnevne proge za seme (predpomnjeno). */
export function dailySections(seed) {
  const key = String(seed);
  if (cache.has(key)) return cache.get(key);
  const secs = dailyPlan(key).map((d, i) => build(
    { id: `dnevna-${i + 1}`, n: i + 1, name: `${NAMES[d.theme]}`, theme: d.theme, boss: d.boss, bossHits: d.boss ? DAILY.bossHits : null,
      h0: d.theme === 'pobocje' ? 60 : 0 },
    d.pieces,
  ));
  cache.set(key, secs);
  if (cache.size > 32) cache.delete(cache.keys().next().value);
  return secs;
}
