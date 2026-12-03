/* =====================================================================
   MOTORIST — napredek online (shared/progress.js → game_saves, slot »napredek«)
   motorist:u:<uid>:best    { <proga>: ms }            najboljši rezultat (čas + kazen) → manjši
   motorist:u:<uid>:medals  { <proga>: 1…3 }           medalje → večja
   motorist:u:<uid>:clean   { <proga>: 1 }             prevoženo brez napake → večje
   motorist:u:<uid>:xp      { day, by: { <proga>: n }} XP danes (meja na progo) → novejši dan, večje
   motorist:u:<uid>:daily   { <dan>: 0 (začeto) | ms }  dnevna proga, prvi poskus → večje
   V »best« so tudi custom:<id> (proge skupnosti) in own:<hash> (lastne proge).
   Ghosti so na strežniku v motorist_ghosts; lokalni so le predpomnilnik.
   ===================================================================== */
import { merge as M, cloudSync } from '../../shared/progress.js';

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

export const RULES = [
  { name: 'best', key: u => `motorist:u:${u}:best`, check: nums(1, 3600e3), merge: M.minBy },
  { name: 'medals', key: u => `motorist:u:${u}:medals`, check: nums(0, 3), merge: M.maxBy },
  { name: 'clean', key: u => `motorist:u:${u}:clean`, check: nums(0, 1), merge: M.maxBy },
  { name: 'daily', key: u => `motorist:u:${u}:daily`, check: days, merge: M.maxBy },
  { name: 'xp', key: u => `motorist:u:${u}:xp`, check: checkXp, merge: mergeXp },
];
export const startCloud = hub => cloudSync(hub, { slot: 'napredek', rules: RULES }).ready;
