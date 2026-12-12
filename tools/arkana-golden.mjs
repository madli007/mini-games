// Enakost JS žreba (games/arkana/cards/packs.js: rollPack) in private.arkana_roll.
//   node tools/arkana-golden.mjs          → izpiše SQL; poženi ga v Supabaseu (execute_sql)
//   node tools/arkana-golden.mjs --write  → zapiše tests/arkana-golden.json (šele, ko se md5 ujema)
// SQL vrne md5 vseh izidov v kanonični obliki jsonb (in md5 konfiguracije v bazi); JS izračuna isti md5.
// Enak md5 = vsak paketek (karte, redkosti, različice, vrstni red, varovalka) je enak znak za znakom.
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { packConfig, rollPack, ECONOMY, DUST, STARTERS } from '../games/arkana/cards/packs.js';

/** Zapis kot jsonb::text (ključi po dolžini, nato po bajtih). */
export function pgText(v) {
  if (Array.isArray(v)) return '[' + v.map(pgText).join(', ') + ']';
  if (v && typeof v === 'object') {
    const keys = Object.keys(v).sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
    return '{' + keys.map(k => JSON.stringify(k) + ': ' + pgText(v[k])).join(', ') + '}';
  }
  return JSON.stringify(v);
}

const cfg = packConfig('zora');
// 200 primerov: semena 1..170 z varovalko 0..9 po vrsti, + primeri z različicami duh / ultimativna in prisiljeno ultro
const cases = [];
for (let s = 1; s <= 170; s++) cases.push({ seed: s * 2654435761 % 4294967296, pity: s % 10 });
const want = [
  r => r.cards.some(c => c.f === 'duh'),
  r => r.cards.some(c => c.f === 'duh' && c.r === 'ultra'),
  r => r.cards.some(c => c.f === 'ultimativna' && c.r === 'navadna'),
  r => r.cards.some(c => c.f === 'ultimativna' && c.r === 'super'),
  r => r.cards.filter(c => c.r === 'ultra').length === 2,
  r => r.cards.filter(c => c.f !== 'osnovna').length >= 2,
];
for (const w of want) {
  let n = 0;
  for (let s = 1000; s < 5e6 && n < 4; s++) { const r = rollPack(cfg, s, 3); if (w(r)) { cases.push({ seed: s, pity: 3 }); n++; } }
}
cases.push({ seed: 0, pity: 9 }, { seed: 4294967295, pity: 9 }, { seed: 2147483648, pity: 0 }, { seed: 123456789, pity: 12 });
for (const c of cases) c.out = rollPack(cfg, c.seed, c.pity);

const md5 = createHash('md5').update(cases.map(c => pgText(c.out)).join('\n')).digest('hex');
const cfgMd5 = Object.fromEntries([['zora', cfg], ['economy', { ...ECONOMY, dust: DUST }], ['starters', STARTERS]]
  .map(([k, v]) => [k, createHash('md5').update(pgText(v)).digest('hex')]));

if (process.argv.includes('--write')) {
  const file = new URL('../tests/arkana-golden.json', import.meta.url);
  writeFileSync(file, `{"set":"zora","v":${cfg.v},"md5":"${md5}","config":${JSON.stringify(cfgMd5)},"cases":[\n${cases.map(c => JSON.stringify(c)).join(',\n')}\n]}\n`);
  console.log(`arkana-golden.json: ${cases.length} primerov`);
} else {
  console.log(`-- pričakovano: ${cases.length} primerov, md5 ${md5}; konfiguracija ${JSON.stringify(cfgMd5)}
with c(o, s, p) as (
  select g, (g::bigint * 2654435761) % 4294967296, g % 10 from generate_series(1, 170) g
  union all
  select 170 + x.o, x.s, x.p from unnest(array[${cases.slice(170).map(c => c.seed).join(',')}]::bigint[], array[${cases.slice(170).map(c => c.pity).join(',')}]::int[]) with ordinality x(s, p, o)),
cfg as materialized (select config from public.arkana_config where id = 'zora')
select count(*) as n, md5(string_agg(private.arkana_roll((select config from cfg), c.s, c.p)::text, E'\\n' order by c.o)) as md5,
  (select jsonb_object_agg(id, md5(config::text)) from public.arkana_config) as config
from c;`);
}
