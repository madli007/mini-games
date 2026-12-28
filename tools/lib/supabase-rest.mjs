// SUPABASE — supabase-rest.mjs: branje in popravki tabel s service ključem iz okolja (SUPABASE_SERVICE_ROLE_KEY), samo za lokalna orodja.
// Ključa nikoli ne vpiši v repo, ukaz ali izpis. Uporabljata ga herodle-groups.mjs (--revalidate) in herodle-reports.mjs.
import { SUPABASE_URL } from '../../shared/config.js';

async function rest(path, opt = {}) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!key) throw new Error('Nastavi SUPABASE_SERVICE_ROLE_KEY v okolju (Supabase → Settings → API keys; nikoli v repo).');
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...opt, headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=representation', ...opt.headers } });
  if (!r.ok) throw new Error(`Supabase ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

export const restGet = path => rest(path);
export const restPatch = (path, body) => rest(path, { method: 'PATCH', body: JSON.stringify(body) });
