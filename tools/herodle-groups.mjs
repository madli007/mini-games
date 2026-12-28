// =====================================================================
//  HERODLE — uganke Skupin (prompt 43) in nedeljskega Mega 5×5 (prompt 69) za Supabase.
//
//  Generator iz games/herodle/groups.js s SKRIVNIM seedom iz okolja (nikoli v repo!) sestavi uganke
//  za naslednjih N dni (--mega: N nedelj) in izpiše SQL, ki ga poženeš na Supabase (SQL editor ali psql) kot lastnik baze:
//      select private.herodle_groups_import('<kompakten JSON>'::jsonb);
//  Uvoz je idempotenten: pretekli in današnji dnevi se ne prepišejo, prihodnji se posodobijo.
//
//  Uporaba (PowerShell):
//      $env:HERODLE_GROUPS_SEED = '<vsaj 24 naključnih znakov>'
//      node tools/herodle-groups.mjs --days 365 --out $env:TEMP\herodle-groups.sql
//      node tools/herodle-groups.mjs --mega --days 52 --out $env:TEMP\herodle-mega.sql
//  Možnosti: --from YYYY-MM-DD (privzeto danes po Ljubljani; Mega začne s prvo nedeljo), --days N (privzeto 365, Mega 52),
//            --chunk N (dni na en stavek select; privzeto vsi v enem), --out pot (privzeto stdout).
//  Po popravku groups-curated.js ali heroes.js:
//      node tools/herodle-groups.mjs --revalidate --dry-run          preveri prihodnje dni obeh tabel (od jutri)
//      node tools/herodle-groups.mjs --revalidate --out <pot.sql>    neveljavne na novo sestavi (nov naključen seed) in zapiše SQL
//    Uganke prebere s SUPABASE_SERVICE_ROLE_KEY iz okolja ali iz datoteke --in <pot.json> = { skupine: [{ date, tiles, groups }], 'skupine-mega': […] }.
//  --fixture: tests/fixtures/herodle-groups-rules.json in supabase/games/herodle-groups-check.sql (pravila JS = SQL).
//  SQL ugank NE shranjuj v repo (vsebuje rešitve).
// =====================================================================
import { readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { HEROES } from '../games/herodle/heroes.js';
import * as G from '../games/herodle/groups.js';
import { addDays, daysToSunday, isValidDate } from '../games/herodle/logic.js';

const { generate, buildCategories, MODE_ID, MEGA_ID } = G;
/** Seed uganke: Mega ima ločen niz seeda. */
const seedFor = (secret, mode) => (mode === MEGA_ID ? `${secret}|mega` : secret);

/** Kompakten JSON za private.herodle_groups_import iz seznama ugank { date, tiles, groups }. */
export function packPuzzles(heroes, puzzles, mode = MODE_ID) {
  const hIdx = new Map(heroes.map((h, i) => [h.id, i]));
  const label = new Map(buildCategories(heroes).map(c => [c.id, c.label]));
  const usedCats = new Map();
  const days = puzzles.map(p => {
    const gOf = new Map(p.groups.flatMap((g, k) => g.ids.map(id => [id, k])));
    const cs = p.groups.map(g => {
      if (!usedCats.has(g.id)) usedCats.set(g.id, usedCats.size);
      return usedCats.get(g.id);
    });
    return [p.date, p.tiles.map(id => hIdx.get(id)), p.tiles.map(id => gOf.get(id)).join(''), cs];
  });
  return { ...(mode === MODE_ID ? {} : { mode }), heroes: heroes.map(h => h.id), cats: [...usedCats.keys()].map(id => [id, label.get(id)]), days };
}

/** Uganke za `days` dni (Mega: nedelj) od `from` naprej (čisto, za teste). */
export function importPayload(heroes, secret, from, days, mode = MODE_ID) {
  const mega = mode === MEGA_ID, first = mega ? addDays(from, daysToSunday(from)) : from;
  return packPuzzles(heroes, Array.from({ length: days }, (_, i) => generate(heroes, seedFor(secret, mode), addDays(first, i * (mega ? 7 : 1)), mode)), mode);
}

/**
 * Preveri prihodnje uganke (po `today`) in neveljavne na novo sestavi (čisto). Spremenjeno ime kategorije šteje kot neveljavno.
 * @returns {{checked:number, bad:{date:string, errors:string[]}[], fixed:object[]}}
 */
export function revalidate(heroes, rows, mode, today, secret) {
  const label = new Map(buildCategories(heroes).map(c => [c.id, c.label]));
  const future = rows.filter(p => p.date > today);
  const bad = [];
  for (const p of future) {
    const errors = G.validatePuzzle(p, heroes, mode);
    for (const g of p.groups) if (label.has(g.id) && label.get(g.id) !== g.label) errors.push(`staro ime skupine ${g.id}`);
    if (errors.length) bad.push({ date: p.date, errors });
  }
  return { checked: future.length, bad, fixed: bad.map(b => generate(heroes, seedFor(secret, mode), b.date, mode)) };
}

/** Prihodnje uganke iz baze (REST s service ključem; ključ ostane v okolju). */
async function fetchPuzzles(table, today) {
  const { restGet } = await import('./lib/supabase-rest.mjs');
  return restGet(`${table}?select=date,tiles,groups&date=gt.${today}&order=date`);
}

/* ------------------------------------------------------------------ fikstura pravil (JS = SQL) */

/** Zaporedja poskusov in namigov s pričakovanim stanjem (poimenovano kot v private.herodle_groups_step). */
export function rulesFixture(heroes) {
  const out = [];
  const idx = (p, list) => list.map(g => g.level - 1);
  for (const mode of [MODE_ID, MEGA_ID]) {
    const { size } = G.formatOf(mode);
    for (let c = 0; c < 6; c++) {
      const p = generate(heroes, `pravila-${c}`, addDays('2027-01-03', 7 * c), mode);
      const g = p.groups, mix = (a, b, n) => [...g[a].ids.slice(0, n), ...g[b].ids.slice(0, size - n)];
      const ops = [
        // pravilno, že najdeno, ena manjka, ponovljeno, 2 + ostalo, napačno število, neznan lik, do konca, po koncu
        [g[0].ids, g[0].ids, mix(1, 2, size - 1), mix(1, 2, size - 1).reverse(), mix(1, 3, 2), g[1].ids.slice(1), [...g[1].ids.slice(1), 'ni-lika'], ...g.slice(1).map(x => x.ids), g[0].ids],
        // namig pred prvim poskusom, drugi (Mega da, sicer no_hint), tretji, najdena razkrita skupina, konec
        ['hint', 'hint', 'hint', g[0].ids, 'hint', ...g.slice(1).map(x => x.ids), 'hint'],
        // namig preskoči najdeno najlažjo skupino
        [g[0].ids, 'hint', g[2].ids, 'hint', mix(1, 3, 2)],
        // napake do zadnjega življenja: namig pri 1 življenju ni dovoljen, nato poraz
        [...Array.from({ length: size - 1 }, (_, i) => [g[0].ids[i], ...g[1].ids.slice(0, size - 1)]), 'hint', mix(2, 3, 2), 'hint', g[0].ids],
        // namig med napakami do poraza
        [mix(0, 1, 2), 'hint', mix(0, 2, 2), mix(0, 3, 2), 'hint', mix(1, 2, 2), mix(1, 3, 2), mix(2, 3, 2)],
        [...g].reverse().map(x => [...x.ids].reverse()),
      ][c];
      let st = G.freshGame();
      const steps = ops.map(op => {
        const r = op === 'hint' ? G.hintStep(p, st) : G.step(p, st, op);
        st = r.state;
        const arg = op === 'hint' ? op : op.join(',');
        if (['finished', 'invalid', 'no_hint'].includes(r.kind)) return [arg, { error: r.kind === 'invalid' ? 'invalid_tiles' : r.kind }];
        const hit = r.group ? r.group.level - 1 : r.hint ? r.hint.level - 1 : null;
        return [arg, { kind: r.kind, one_away: !!r.oneAway, hit, found: idx(p, st.found), tries: st.tries, hints: st.hints.map(h => ({ g: h.level - 1, at: h.at })), wrong: st.mistakes }];
      });
      out.push({ mode, groups: p.groups.map(({ id, label, level, ids }) => ({ id, label, level, ids })), steps });
    }
  }
  return out;
}

/** SQL, ki isto fiksturo požene skozi private.herodle_groups_step in vrne razlike (pričakovano 0 vrstic). */
export function rulesCheckSql(fixture) {
  return `-- Ustvari: node tools/herodle-groups.mjs --fixture (ne popravljaj ročno). Pravila Skupin in Mega: JS = SQL, pričakovano razlik = 0.
with recursive fx as (
  select c.o as n, c.v from jsonb_array_elements($hf$${JSON.stringify(fixture)}$hf$::jsonb) with ordinality c(v, o)
), run as (
  select n, v, 0 as i, '{"found":[],"tries":[],"hints":[],"wrong":0}'::jsonb as st, null::jsonb as got from fx
  union all
  select r.n, r.v, r.i + 1, case when x.res ? 'error' then r.st else x.res end, x.res
  from run r cross join lateral (select private.herodle_groups_step(r.v -> 'groups', r.st -> 'found', r.st -> 'tries', r.st -> 'hints', (r.st ->> 'wrong')::int, r.v -> 'steps' -> r.i ->> 0) as res) x
  where r.i < jsonb_array_length(r.v -> 'steps')
)
select count(*) as korakov, count(*) filter (where got is distinct from v -> 'steps' -> (i - 1) -> 1) as razlik,
  jsonb_agg(jsonb_build_array(n, i, got, v -> 'steps' -> (i - 1) -> 1)) filter (where got is distinct from v -> 'steps' -> (i - 1) -> 1) as katere
from run where i > 0;
`;
}

/** SQL stavki (po chunk dni). */
export function importSql(payload, chunk = payload.days.length) {
  const parts = [];
  for (let i = 0; i < payload.days.length; i += chunk) {
    const body = JSON.stringify({ ...payload, days: payload.days.slice(i, i + chunk) });
    if (body.includes('$hg$')) throw new Error('nepričakovan znak v podatkih');
    parts.push(`select private.herodle_groups_import($hg$${body}$hg$::jsonb);`);
  }
  return parts.join('\n') + '\n';
}

const ljToday = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Ljubljana' }).format(new Date());

async function main(argv) {
  const arg = name => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : null; };
  const flag = name => argv.includes('--' + name);
  const write = (sql, out) => { if (out) { writeFileSync(out, sql); console.error(`Zapisano ${sql.length} znakov v ${out}`); } else process.stdout.write(sql); };
  if (flag('fixture')) {
    const fx = rulesFixture(HEROES), root = new URL('../', import.meta.url);
    writeFileSync(new URL('tests/fixtures/herodle-groups-rules.json', root), '[\n' + fx.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
    writeFileSync(new URL('supabase/games/herodle-groups-check.sql', root), rulesCheckSql(fx));
    console.error(`Fikstura: ${fx.length} iger, ${fx.reduce((a, x) => a + x.steps.length, 0)} korakov`);
    return;
  }
  if (flag('revalidate')) {
    const today = ljToday(), secret = randomBytes(24).toString('hex');
    const file = arg('in') ? JSON.parse(readFileSync(arg('in'), 'utf8')) : null;
    let sql = '', total = 0;
    for (const [mode, table] of [[MODE_ID, 'herodle_groups'], [MEGA_ID, 'herodle_groups_mega']]) {
      const rows = file ? file[mode] || [] : await fetchPuzzles(table, today);
      const r = revalidate(HEROES, rows, mode, today, secret);
      total += r.bad.length;
      console.error(`${mode}: preverjenih ${r.checked} prihodnjih dni, neveljavnih ${r.bad.length}`);
      for (const b of r.bad) console.error(`  ${b.date}: ${b.errors.slice(0, 3).join('; ')}`);
      if (r.fixed.length) sql += importSql(packPuzzles(HEROES, r.fixed, mode));
    }
    if (flag('dry-run')) { console.error('Poskusni zagon: nič ni zamenjano.'); return; }
    if (!total) { console.error('Vse prihodnje uganke so veljavne, SQL ni potreben.'); return; }
    write(`-- Herodle Skupine: ${total} zamenjanih dni (NE shranjuj v repo — vsebuje rešitve)\n` + sql, arg('out'));
    console.error(`Zamenjanih bo ${total} dni, ko SQL poženeš v SQL editorju.`);
    return;
  }
  const secret = process.env.HERODLE_GROUPS_SEED || '', mode = flag('mega') ? MEGA_ID : MODE_ID;
  if (secret.length < 16) {
    console.error('Nastavi okoljsko spremenljivko HERODLE_GROUPS_SEED (vsaj 16 znakov, naključno, NE v repo).');
    process.exit(2);
  }
  const from = arg('from') || ljToday();
  if (!isValidDate(from)) { console.error('Neveljaven --from'); process.exit(2); }
  const days = Math.max(1, Math.min(1000, +(arg('days') || (mode === MEGA_ID ? 52 : 365))));
  const payload = importPayload(HEROES, secret, from, days, mode);
  write(`-- Herodle ${mode}: ${days} ugank od ${payload.days[0][0]} (NE shranjuj v repo — vsebuje rešitve)\n` + importSql(payload, +(arg('chunk') || days)), arg('out'));
}

if (/herodle-groups\.mjs$/.test(process.argv[1] || '')) main(process.argv.slice(2)).catch(e => { console.error(e.message); process.exit(1); });
