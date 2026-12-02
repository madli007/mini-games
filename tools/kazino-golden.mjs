// Enakost JS motorja in private.kazino_eval.
//   node tools/kazino-golden.mjs          → izpiše SQL; poženi ga v Supabaseu (execute_sql)
//   node tools/kazino-golden.mjs --write  → zapiše tests/kazino-golden.json (šele, ko se md5 ujema)
// Primeri so verige: začetno seme, osnovno stanje; dokler tečejo brezplačni vrtljaji, se seme poveča za STEP.
// SQL vrne md5 vseh izidov v kanonični obliki jsonb; JS izračuna isti md5 iz svojih izidov. Enak md5 =
// vsak izid (mreža, linije, dogodki, stanje) je enak znak za znakom.
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { CONFIG } from '../games/kazino/machines/zlatorog.js';
import { evalSpin } from '../games/kazino/engine/core.js';

export const STEP = 7919;
const BET = 500;              // največji vložek: jackpot je v nizu dovolj pogost (1 na 20.000)

/** Zapis kot jsonb::text (ključi po dolžini, nato po bajtih). */
export function pgText(v) {
  if (Array.isArray(v)) return '[' + v.map(pgText).join(', ') + ']';
  if (v && typeof v === 'object') {
    const keys = Object.keys(v).sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
    return '{' + keys.map(k => JSON.stringify(k) + ': ' + pgText(v[k])).join(', ') + '}';
  }
  return JSON.stringify(v);
}

function chain(seed) {
  const out = [];
  let state = { bet: BET };
  do {
    const r = evalSpin(CONFIG, seed, state);
    out.push({ seed, state, out: r });
    state = r.state;
    seed += STEP;
    if (state.bet !== BET) throw new Error('stanje je izgubilo vložek');
  } while (state.freeSpins);
  return out;
}

// 60 navadnih semen + verige s funkcijo (tudi z lepljivimi wildi, ponovno sprožitvijo, ×10 in zgornjo mejo)
const seeds = [];
for (let s = 1; s <= 60; s++) seeds.push(s);
const has = (c, f) => c.some(f);
const want = [
  c => c.length > 1 && has(c, x => x.out.events.some(e => e.type === 'retrigger')),
  c => c.length > 1 && has(c, x => x.out.mult === 10),
  c => c[0].out.events.some(e => e.type === 'freeStart' && e.n === 4),
  c => c[0].out.events.some(e => e.type === 'freeStart' && e.n === 5),
  c => has(c, x => x.out.events.some(e => e.type === 'freeEnd' && e.capped)),
  c => has(c, x => x.out.events.some(e => e.type === 'bonusStart')),
  c => has(c, x => x.out.events.some(e => e.type === 'bonusStart') && x.out.state.pickBonus.order[0] === 0),
  c => has(c, x => x.out.events.some(e => e.type === 'jackpot')),
  c => c.length > 1 && has(c, x => (x.state.stickyWilds || []).length >= 6),
];
for (const w of want) for (let s = 1000; s < 4e6; s++) if (!seeds.includes(s) && w(chain(s))) { seeds.push(s); break; }
for (let s = 1000, n = 0; n < 5; s++) if (!seeds.includes(s) && chain(s).length > 1) { seeds.push(s); n++; }
seeds.push(2147483648, 4000000000);

const cases = seeds.flatMap(chain);
const md5 = createHash('md5').update(cases.map(c => pgText(c.out)).join('\n')).digest('hex');

if (process.argv.includes('--write')) {
  const file = new URL('../tests/kazino-golden.json', import.meta.url);
  writeFileSync(file, `{"machine":"${CONFIG.id}","v":${CONFIG.v},"md5":"${md5}","cases":[\n${cases.map(c => JSON.stringify(c)).join(',\n')}\n]}\n`);
  console.log(`kazino-golden.json: ${cases.length} primerov`);
} else {
  console.log(`-- pričakovano: ${cases.length} primerov, md5 ${md5}, vsota ${cases.reduce((a, c) => a + c.out.units, 0)}
with recursive seeds as (select s, o from unnest(array[${seeds.join(',')}]::bigint[]) with ordinality x(s, o)),
cfg as materialized (select config c from public.kazino_machines where id = '${CONFIG.id}'),
r as (
  select o, 0 as k, s, private.kazino_eval((select c from cfg), s, '{"bet":${BET}}'::jsonb) as e from seeds
  union all
  select o, k + 1, s + ${STEP}, private.kazino_eval((select c from cfg), s + ${STEP}, e -> 'state') from r where e -> 'state' ? 'freeSpins'
)
select count(*) as n, md5(string_agg(e::text, E'\\n' order by o, k)) as md5, sum((e ->> 'units')::int) as vsota from r;`);
}
