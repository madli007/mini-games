/* =====================================================================
   KAMNITO KOLO — generator dnevne proge: seme hub.dailySeed() → 6 kratkih odsekov (~3 min skupaj).
   Svet (1–3) izbere seme (dailyWorld); odseki si sledijo v vrstnem redu tem tega sveta, težavnost vzorcev narašča.
   Vzorci so iz knjižnice patterns.js (isti kot v ročnih odsekih); stik dveh vzorcev uredi track.js
   (vmesna ravnina, če se izstopna in vstopna hitrost ne prekrivata). Pred PRVO pojavitvijo vsake mehanike
   (led, liana, zalet …) je napis-uvod (MECH_INTRO) — dnevna proga ne zahteva ničesar brez opozorila.
   Finale: šef sveta na nižji težavnosti (2 zadetka) ali »zadnji skok čez prepad«. Vsi imajo enako progo.
   1. svet je natanko enak kot v 1. delu (isto zaporedje naključnih števil).
   ===================================================================== */
import { rng as makeRng } from '../../shared/util.js';
import { build } from './track.js';
import { byTheme, WORLD_THEMES, MECH_INTRO } from './patterns.js';
import { DAILY } from './balance.js';

export const NAMES = {
  gozd: 'Gozd', reka: 'Reka', pecine: 'Pečine', jama: 'Jama', pobocje: 'Pobočje', vulkan: 'Vulkan',
  snezna: 'Snežna ravnica', jezero: 'Jezero', sveca: 'Ledene sveče', mamut: 'Mamuti', plaz: 'Plaz', prelaz: 'Prelaz',
  mocvirje: 'Močvirje', bronto: 'Brontozaver', liane: 'Liane', para: 'Gejzirji', ptero: 'Pterozavri', vrh: 'Vrh',
};
const MAXD = [1, 2, 2, 2, 3, 3];
const BOSS = ['grabez', 'mrazoklun', 'gnezdo'];
const BOSS_INTRO = [null, 'ZALET:_1_S_NA_5._STOPNJI!>', 'UJEMI_ŽAR_V_SKOKU!^'];
const cache = new Map();

/** Svet dnevne proge (1–3) — isti za vse. */
export function dailyWorld(seed) {
  return 1 + Math.floor(makeRng(String(seed) + ':kolo:svet')() * 3);
}

/** Seznam pripravljenih kosov (za teste): [{ theme, pieces: [...], boss }]. */
export function dailyPlan(seed, world = dailyWorld(seed)) {
  const r = makeRng(String(seed) + ':kolo:daily');
  const finale = r() < 0.5 ? BOSS[world - 1] : 'skok';
  const seen = new Set();
  return WORLD_THEMES[world - 1].map((theme, i) => {
    const pool = byTheme(theme, MAXD[i]);
    const pieces = [];
    let len = 0, last = '';
    while (len < DAILY.length - (i === 5 && finale === 'skok' ? 400 : 0)) {
      let p = r.pick(pool);
      if (p.id === last) p = r.pick(pool);
      if (p.id === last) continue;
      const flat = r.int(5, 10) * 20;
      if (p.mech && !seen.has(p.mech)) { seen.add(p.mech); pieces.push(flat, '"' + MECH_INTRO[p.mech], 60, p.id); } else pieces.push(flat, p.id);
      len += p.length + 150;
      last = p.id;
    }
    if (i === 5 && finale === 'skok') pieces.push(160, '"ZADNJI_SKOK!>', 60, 'luknja-siroka', 200);
    else if (i === 5 && BOSS_INTRO[world - 1]) pieces.push(120, '"' + BOSS_INTRO[world - 1], 80);
    return { theme, pieces, boss: i === 5 && finale !== 'skok' ? finale : null, world };
  });
}

/** Odseki dnevne proge za seme (predpomnjeno); world vsili svet (posnetki v1 so bili vedno v 1. svetu). */
export function dailySections(seed, world = dailyWorld(seed)) {
  const key = String(seed) + '|' + world;
  if (cache.has(key)) return cache.get(key);
  const secs = dailyPlan(String(seed), world).map((d, i) => build(
    { id: `dnevna-${i + 1}`, n: i + 1, name: `${NAMES[d.theme]}`, theme: d.theme, boss: d.boss, bossHits: d.boss ? DAILY.bossHits : null,
      h0: d.theme === 'pobocje' ? 60 : 0, world: d.world },
    d.pieces,
  ));
  cache.set(key, secs);
  if (cache.size > 32) cache.delete(cache.keys().next().value);
  return secs;
}
