/* =====================================================================
   MOTORIST — napredek online (shared/progress.js → game_saves, slot »napredek«)
   motorist:u:<uid>:best    { <proga>: ms }            najboljši rezultat (čas + kazen) → manjši
   motorist:u:<uid>:medals  { <proga>: 1…3 }           medalje → večja
   motorist:u:<uid>:clean   { <proga>: 1 }             prevoženo brez napake → večje
   motorist:u:<uid>:xp      { day, by: { <proga>: n }} XP danes (meja na progo) → novejši dan, večje
   motorist:u:<uid>:daily   { <dan>: 0 (začeto) | ms }  dnevna proga, prvi poskus → večje
   motorist:u:<uid>:cupdone { <pokal>: 1 + medalja }   končan turnir (Normalna/Brez napake) → večje
   motorist:u:<uid>:cupbest { <pokal>:<težavnost>: [kumulativni rezultati] } najboljši turnir → manjši skupni
   motorist:u:<uid>:cupweeks [teden]                   končani tedenski pokali → unija
   motorist:u:<uid>:rnd     [ključ]                    prevožene naključne proge (randomKey) → unija, največ 50
   motorist:u:<uid>:routes  [proga:razcep:pot]         prevožene poti razcepov (forks.js routeKey) → unija, največ 600
   motorist:u:<uid>:cupsave:<pokal> { run, t }        shranjen Maraton → novejši (t); nagrobnik { gone, t }
   V »best« so tudi custom:<id> (proge skupnosti) in own:<hash> (lastne proge).
   Ghosti so na strežniku v motorist_ghosts; lokalni so le predpomnilnik.
   ===================================================================== */
import { merge as M, cloudSync } from '../../shared/progress.js';
import { checkSave } from './cups.js';

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const ID = /^[\w:.-]{1,60}$/;
const nums = (lo, hi) => v => {
  if (!isObj(v)) return undefined;
  const out = {};
  for (const [k, n] of Object.entries(v).slice(0, 2000)) if (ID.test(k) && Number.isFinite(n) && n >= lo && n <= hi) out[k] = Math.round(n);
  return out;
};
/** { '2026-12-03': 0 (začeto) | ms (prvi poskus) }, zadnjih 60 dni */
const days = v => (isObj(v) ? Object.fromEntries(Object.entries(v).filter(([k, n]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && Number.isFinite(n) && n >= 0 && n < 3600e3).sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 60)) : undefined);
export function mergeXp(a, b) {
  if (!a || !b) return a || b;
  if (a.day !== b.day) return a.day > b.day ? a : b;
  return { day: a.day, by: M.maxBy(a.by, b.by) };
}
const checkXp = v => (isObj(v) && /^\d{4}-\d{2}-\d{2}$/.test(v.day) ? { day: v.day, by: nums(0, 1000)(v.by) || {} } : undefined);

/** { ključ: [naraščajoči kumulativni rezultati] } */
const cupBest = v => {
  if (!isObj(v)) return undefined;
  const out = {};
  for (const [k, a] of Object.entries(v).slice(0, 500)) {
    if (ID.test(k) && Array.isArray(a) && a.length && a.length <= 20 && a.every((n, i) => Number.isFinite(n) && n > 0 && n < 36000e3 && (!i || n >= a[i - 1]))) out[k] = a.map(Math.round);
  }
  return out;
};
/** Po ključih zmaga turnir z manjšim skupnim rezultatom. */
export const mergeCupBest = (a, b) => {
  const out = { ...(b || {}) };
  for (const [k, v] of Object.entries(a || {})) if (!out[k] || v[v.length - 1] <= out[k][out[k].length - 1]) out[k] = v;
  return out;
};
/** Ključi prevoženih naključnih prog (dosežek Kockar). */
const rndList = v => (Array.isArray(v) ? v.filter(x => typeof x === 'string' && /^[a-z0-9]{1,14}$/.test(x)).slice(-50) : undefined);
/** Prevožene poti razcepov »<proga>:<razcep>:<pot>« (dosežka Vsaka pot, Raziskovalec). */
export const routeList = v => (Array.isArray(v) ? v.filter(x => typeof x === 'string' && /^[a-z0-9-]{1,43}:\d:[ABC]$/.test(x)).slice(-600) : undefined);
const weekList =v => (Array.isArray(v) ? v.filter(x => typeof x === 'string' && /^\d{4}-W\d{2}$/.test(x)).slice(-200) : undefined);

export const RULES = [
  { name: 'best', key: u => `motorist:u:${u}:best`, check: nums(1, 3600e3), merge: M.minBy },
  { name: 'medals', key: u => `motorist:u:${u}:medals`, check: nums(0, 3), merge: M.maxBy },
  { name: 'clean', key: u => `motorist:u:${u}:clean`, check: nums(0, 1), merge: M.maxBy },
  { name: 'daily', key: u => `motorist:u:${u}:daily`, check: days, merge: M.maxBy },
  { name: 'xp', key: u => `motorist:u:${u}:xp`, check: checkXp, merge: mergeXp },
  { name: 'cupdone', key: u => `motorist:u:${u}:cupdone`, check: nums(1, 4), merge: M.maxBy },
  { name: 'cupbest', key: u => `motorist:u:${u}:cupbest`, check: cupBest, merge: mergeCupBest },
  { name: 'cupweeks', key: u => `motorist:u:${u}:cupweeks`, check: weekList, merge: M.union(200) },
  { name: 'rnd', key: u => `motorist:u:${u}:rnd`, check: rndList, merge: M.union(50) },
  { name: 'routes', key: u => `motorist:u:${u}:routes`, check: routeList, merge: M.union(600) },
  { name: 'cupsave:', prefix: u => `motorist:u:${u}:cupsave:`, re: /^[a-z0-9-]{2,20}$/, check: checkSave, merge: M.latest },
];
export const startCloud = hub => cloudSync(hub, { slot: 'napredek', rules: RULES }).ready;
