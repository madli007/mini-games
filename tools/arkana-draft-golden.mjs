// Enakost drafta JS (games/arkana/draft/logic.js) in SQL (private.arkana_draft_new / _advance / _bot).
//   node tools/arkana-draft-golden.mjs   → izpiše SQL; poženi ga v Supabaseu (execute_sql), md5 se mora ujemati s pričakovanim
// Primeri c = 0 … 47: 4 ali 8 sedežev, vse tri težavnosti, na sedežu 0 človek brez izbire (samodejna izbira ob izteku časa),
// odigrano do konca (lihi) ali do sredine (sodi). Seme paketka i = ((c + 1)·1000003 + i·2654435761) mod 2^32.
import { createHash } from 'node:crypto';
import { newDraft, advance, draftConfig, DRAFT } from '../games/arkana/draft/logic.js';
import { pgText } from './arkana-golden-text.mjs';

const md5 = s => createHash('md5').update(s).digest('hex');
const N = 48, LEVELS = ['vajenec', 'vesc', 'mojster'];
const seedOf = (c, i) => Number((BigInt(c + 1) * 1000003n + BigInt(i) * 2654435761n) % 4294967296n);
const out = [];
for (let c = 0; c < N; c++) {
  const n = c % 4 < 2 ? 4 : 8, level = LEVELS[c % 3];
  const seats = Array.from({ length: n }, (_, i) => ({ id: 's' + i, bot: i ? level : null }));
  const st = newDraft({ seats, seeds: Array.from({ length: n * DRAFT.packs + 1 }, (_, i) => seedOf(c, i)), now: 0 });
  advance(st, c % 2 ? 1e9 : 95000);
  out.push(pgText(st));
}
const seed = i => `((c + 1) * 1000003::bigint + (${i}) * 2654435761::bigint) % 4294967296`;
console.log(`-- pričakovano: ${N} primerov, md5 ${md5(out.join('\n'))}; konfiguracija ${md5(pgText(draftConfig()))}
select count(*) n, md5(string_agg(private.arkana_draft_advance(private.arkana_draft_new(
    (select jsonb_agg(jsonb_build_object('id', 's' || i, 'bot', case when i > 0 then (array['vajenec', 'vesc', 'mojster'])[c % 3 + 1] end) order by i) from generate_series(0, m - 1) i),
    (select jsonb_agg(${seed('i')} order by i) from generate_series(0, m * ${DRAFT.packs} - 1) i),
    ${seed(`m * ${DRAFT.packs}`)}, 0), case when c % 2 = 1 then 1000000000 else 95000 end)::text, E'\\n' order by c)) md5,
  (select md5(config::text) from public.arkana_config where id = 'draft') konfiguracija
from (select c, case when c % 4 < 2 then 4 else 8 end m from generate_series(0, ${N - 1}) c) x;`);
