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

// primeri za oba kompleta: semena 1..n z varovalko 0..9 po vrsti, + primeri z različicami in prisiljeno ultro
const want = [
  r => r.cards.some(c => c.f === 'duh'),
  r => r.cards.some(c => c.f === 'duh' && c.r === 'ultra'),
  r => r.cards.some(c => c.f === 'ultimativna' && c.r === 'navadna'),
  r => r.cards.some(c => c.f === 'ultimativna' && c.r === 'super'),
  r => r.cards.filter(c => c.r === 'ultra').length === 2,
  r => r.cards.filter(c => c.f !== 'osnovna').length >= 2,
];
function build(set, n0, per) {
  const cfg = packConfig(set), cases = [];
  for (let s = 1; s <= n0; s++) cases.push({ seed: s * 2654435761 % 4294967296, pity: s % 10 });
  for (const w of want) {
    let n = 0;
    for (let s = 1000; s < 5e6 && n < per; s++) { const r = rollPack(cfg, s, 3); if (w(r)) { cases.push({ seed: s, pity: 3 }); n++; } }
  }
  cases.push({ seed: 0, pity: 9 }, { seed: 4294967295, pity: 9 }, { seed: 2147483648, pity: 0 }, { seed: 123456789, pity: 12 });
  for (const c of cases) c.out = rollPack(cfg, c.seed, c.pity);
  return { set, cfg, cases, md5: createHash('md5').update(cases.map(c => pgText(c.out)).join('\n')).digest('hex') };
}
const Z = build('zora', 170, 4), M = build('mrak', 60, 2);
const cfgMd5 = Object.fromEntries([['zora', Z.cfg], ['mrak', M.cfg], ['economy', { ...ECONOMY, dust: DUST }], ['starters', STARTERS]]
  .map(([k, v]) => [k, createHash('md5').update(pgText(v)).digest('hex')]));

if (process.argv.includes('--write')) {
  const file = new URL('../tests/arkana-golden.json', import.meta.url);
  const rows = cs => cs.map(c => JSON.stringify(c)).join(',\n');
  writeFileSync(file, `{"set":"zora","v":${Z.cfg.v},"md5":"${Z.md5}","md5mrak":"${M.md5}","config":${JSON.stringify(cfgMd5)},"cases":[\n${rows(Z.cases)}\n],"mrak":[\n${rows(M.cases)}\n]}\n`);
  console.log(`arkana-golden.json: ${Z.cases.length} + ${M.cases.length} primerov`);
} else {
  const sql = ({ set, cases }) => `select '${set}' as komplet, count(*) as n, md5(string_agg(private.arkana_roll((select config from public.arkana_config where id = '${set}'), c.s, c.p)::text, E'\\n' order by c.o)) as md5
from unnest(array[${cases.map(c => c.seed).join(',')}]::bigint[], array[${cases.map(c => c.pity).join(',')}]::int[]) with ordinality c(s, p, o)`;
  console.log(`-- pričakovano: zora ${Z.cases.length} primerov, md5 ${Z.md5}; mrak ${M.cases.length}, md5 ${M.md5}; konfiguracija ${JSON.stringify(cfgMd5)}
${sql(Z)}
union all
${sql(M)};
select id, md5(config::text) from public.arkana_config where id in ('zora', 'mrak', 'economy', 'starters');`);
}
