// SQL blok za public.kazino_machines iz games/kazino/machines/*.js (en vir resnice).
// Uporaba: node tools/kazino-sql.mjs           → izpiše blok
//          node tools/kazino-sql.mjs --write   → zamenja blok KAZINO_MACHINES v supabase/games/kazino.sql
// (test »kazino: konfiguracija = SQL« preveri, da se ujemata).
import { MACHINES } from '../games/kazino/machines/index.js';

const q = s => `'${String(s).replace(/'/g, "''")}'`;

export function machinesSql(machines = MACHINES) {
  const rows = machines.map(m => `  (${q(m.id)}, ${q(JSON.stringify(m.cfg))}::jsonb, true)`);
  return `-- KAZINO_MACHINES:BEGIN (ustvari: node tools/kazino-sql.mjs --write)
insert into public.kazino_machines (id, config, active) values
${rows.join(',\n')}
on conflict (id) do update set config = excluded.config, active = excluded.active;
update public.kazino_machines set active = false where id not in (${machines.map(m => q(m.id)).join(', ')});
-- KAZINO_MACHINES:END`;
}

if (typeof process !== 'undefined' && /kazino-sql\.mjs$/.test(process.argv?.[1] || '')) {
  if (process.argv.includes('--write')) {
    const fs = await import('node:fs');
    const file = new URL('../supabase/games/kazino.sql', import.meta.url);
    const s = fs.readFileSync(file, 'utf8');
    fs.writeFileSync(file, s.replace(/-- KAZINO_MACHINES:BEGIN[\s\S]*?-- KAZINO_MACHINES:END/, () => machinesSql()));
    console.log('kazino.sql: blok KAZINO_MACHINES posodobljen.');
  } else console.log(machinesSql());
}
