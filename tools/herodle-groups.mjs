// =====================================================================
//  HERODLE — uganke načina Skupine za Supabase (prompt 43).
//
//  Generator iz games/herodle/groups.js s SKRIVNIM seedom iz okolja (nikoli v repo!) sestavi uganke
//  za naslednjih N dni in izpiše SQL, ki ga poženeš na Supabase (SQL editor ali psql) kot lastnik baze:
//      select private.herodle_groups_import('<kompakten JSON>'::jsonb);
//  Uvoz je idempotenten: pretekli in današnji dnevi se ne prepišejo, prihodnji se posodobijo.
//
//  Uporaba (PowerShell):
//      $env:HERODLE_GROUPS_SEED = '<vsaj 24 naključnih znakov>'
//      node tools/herodle-groups.mjs --days 365 --out $env:TEMP\herodle-groups.sql
//  Možnosti: --from YYYY-MM-DD (privzeto danes po Ljubljani), --days N (privzeto 365),
//            --chunk N (dni na en stavek select; privzeto vsi v enem), --out pot (privzeto stdout).
//  Izhoda NE shranjuj v repo (vsebuje rešitve).
// =====================================================================
import { writeFileSync } from 'node:fs';
import { HEROES } from '../games/herodle/heroes.js';
import { generate, buildCategories } from '../games/herodle/groups.js';
import { addDays, isValidDate } from '../games/herodle/logic.js';

/** Kompakten JSON za private.herodle_groups_import (čisto, za teste). */
export function importPayload(heroes, secret, from, days) {
  const hIdx = new Map(heroes.map((h, i) => [h.id, i]));
  const cats = buildCategories(heroes);
  const cIdx = new Map(cats.map((c, i) => [c.id, i]));
  const usedCats = new Map();
  const out = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(from, i);
    const p = generate(heroes, secret, date);
    const gOf = new Map(p.groups.flatMap((g, k) => g.ids.map(id => [id, k])));
    const cs = p.groups.map(g => {
      if (!usedCats.has(g.id)) usedCats.set(g.id, usedCats.size);
      return usedCats.get(g.id);
    });
    out.push([date, p.tiles.map(id => hIdx.get(id)), p.tiles.map(id => gOf.get(id)).join(''), cs]);
  }
  const catList = [...usedCats.keys()].map(id => [id, cats[cIdx.get(id)].label]);
  return { heroes: heroes.map(h => h.id), cats: catList, days: out };
}

/** SQL stavki (po chunk dni). */
export function importSql(payload, chunk = payload.days.length) {
  const parts = [];
  for (let i = 0; i < payload.days.length; i += chunk) {
    const body = JSON.stringify({ heroes: payload.heroes, cats: payload.cats, days: payload.days.slice(i, i + chunk) });
    if (body.includes('$hg$')) throw new Error('nepričakovan znak v podatkih');
    parts.push(`select private.herodle_groups_import($hg$${body}$hg$::jsonb);`);
  }
  return parts.join('\n') + '\n';
}

const ljToday = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Ljubljana' }).format(new Date());

function main(argv) {
  const arg = name => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : null; };
  const secret = process.env.HERODLE_GROUPS_SEED || '';
  if (secret.length < 16) {
    console.error('Nastavi okoljsko spremenljivko HERODLE_GROUPS_SEED (vsaj 16 znakov, naključno, NE v repo).');
    process.exit(2);
  }
  const from = arg('from') || ljToday();
  if (!isValidDate(from)) { console.error('Neveljaven --from'); process.exit(2); }
  const days = Math.max(1, Math.min(1000, +(arg('days') || 365)));
  const payload = importPayload(HEROES, secret, from, days);
  const sql = `-- Herodle Skupine: ${days} dni od ${from} (NE shranjuj v repo — vsebuje rešitve)\n` + importSql(payload, +(arg('chunk') || days));
  const out = arg('out');
  if (out) { writeFileSync(out, sql); console.error(`Zapisano ${sql.length} znakov v ${out}`); } else process.stdout.write(sql);
}

if (/herodle-groups\.mjs$/.test(process.argv[1] || '')) main(process.argv.slice(2));
