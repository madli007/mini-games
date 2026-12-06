// Herodle: iz games/herodle/heroes.js + logic.js ustvari
//   supabase/games/herodle-heroes.sql      — upsert atributov v public.herodle_heroes (poženi za herodle.sql)
//   tests/fixtures/herodle-compare.json    — ~200 parov 1. faze (ROSTER_V1) + pari novih likov + pari Samo MCU (mcu: true)
//   supabase/games/herodle-hints.sql       — upsert namigov (Emoji/Kostum/Dosje) iz hints.js v public.herodle_hints
//                                            (2. faza; poženi PO herodle-heroes.sql)
// Uporaba: node tools/herodle-sql.mjs   (vsakič, ko dodaš ali spremeniš like)
// Test »herodle: SQL in fikstura sta sveža« preveri, da se datoteki ujemata s podatki.
import { HEROES } from '../games/herodle/heroes.js';
import { compare, cmpOpts, attrKey, colorName } from '../games/herodle/logic.js';
import { ROSTER_V1 } from '../games/herodle/roster.js';
import { HINTS } from '../games/herodle/hints.js';
import { rng } from '../shared/util.js';

const q = s => `'${String(s).replace(/'/g, "''")}'`;
const arr = a => (a.length ? `array[${a.map(q).join(', ')}]::text[]` : `'{}'::text[]`);

export function heroesSql(heroes = HEROES) {
  const rows = heroes.map(h => `  (${q(h.id)}, ${q(h.universe)}, ${arr(h.teams)}, ${q(h.species)}, ${arr(h.origins)}, ${q(h.gender)}, ${h.firstComic}, ${q(h.alignment)}, ${h.inMcu}, ${h.fame}, ${h.mcuDebut ?? 'null'}, ${h.medium ? q(h.medium) : 'null'}, ${h.firstFilm ?? 'null'})`);
  return `-- =====================================================================
--  HERODLE — atributi likov za primerjavo (GENERIRANO, ne urejaj ročno)
--  Ustvari: node tools/herodle-sql.mjs  ·  Poženi PO supabase/games/herodle.sql.
--  ${heroes.length} likov. Razpored (herodle_daily) se ob dodajanju likov za pretekle dni ne spremeni.
-- =====================================================================
insert into public.herodle_heroes (id, universe, teams, species, origins, gender, first_comic, alignment, in_mcu, fame, mcu_debut, medium, first_film) values
${rows.join(',\n')}
on conflict (id) do update set universe = excluded.universe, teams = excluded.teams, species = excluded.species,
  origins = excluded.origins, gender = excluded.gender, first_comic = excluded.first_comic,
  alignment = excluded.alignment, in_mcu = excluded.in_mcu, fame = excluded.fame,
  mcu_debut = excluded.mcu_debut, medium = excluded.medium, first_film = excluded.first_film;

-- Razpored: pretekli in DANAŠNJI dnevi ostanejo; prihodnji se izbrišejo in znova napolnijo, da pridejo
-- novi liki in težavnost tedna (polnjenje je deterministično: isti liki + ista sol = isti razpored).
delete from public.herodle_daily where date > private.herodle_today();
select private.herodle_fill(private.herodle_today(), 400);
`;
}

/** SQL namigov (dominant = colorName(palette[0]), izračunano tu, ne ročno). */
export function hintsSql(heroes = HEROES, hints = HINTS) {
  const rows = heroes.map(h => {
    const x = hints[h.id];
    return `  (${q(h.id)}, ${arr(x.emoji)}, ${arr(x.palette)}, ${x.symbol == null ? 'null' : q(x.symbol)}, ${q(colorName(x.palette[0]))}, ${arr(x.dossier)})`;
  });
  return `-- =====================================================================
--  HERODLE — namigi za načine Emoji, Kostum, Dosje (GENERIRANO, ne urejaj ročno)
--  Ustvari: node tools/herodle-sql.mjs  ·  Poženi PO herodle.sql in herodle-heroes.sql.
--  ${heroes.length} likov. Tabela ni berljiva za anon/authenticated (namige vrača herodle_check/herodle_hint).
-- =====================================================================
insert into public.herodle_hints (hero_id, emoji, palette, symbol, dominant, dossier) values
${rows.join(',\n')}
on conflict (hero_id) do update set emoji = excluded.emoji, palette = excluded.palette, symbol = excluded.symbol,
  dominant = excluded.dominant, dossier = excluded.dossier;
`;
}

/** ~200 parov: robni primeri (letnica ±10/±11, delne ekipe/izvori, isti lik) + naključni. */
export function fixturePairs(heroes = HEROES, n = 200) {
  const pairs = [];
  const seen = new Set();
  const add = (a, b) => {
    const k = a.id + '>' + b.id;
    if (seen.has(k)) return;
    seen.add(k);
    pairs.push({ guess: a.id, target: b.id, result: compare(a, b) });
  };
  const want = [
    (a, b) => a.id === b.id,
    (a, b) => b.firstComic - a.firstComic === 10,
    (a, b) => b.firstComic - a.firstComic === -10,
    (a, b) => b.firstComic - a.firstComic === 11,
    (a, b) => b.firstComic - a.firstComic === -11,
    (a, b) => a.id !== b.id && a.firstComic === b.firstComic,
    (a, b) => (a.teams[0] || '') !== (b.teams[0] || '') && a.teams.some(t => b.teams.includes(t)),
    (a, b) => !a.teams.length && !b.teams.length && a.id !== b.id,
    (a, b) => a.origins.length !== b.origins.length && a.origins.some(o => b.origins.includes(o)),
    (a, b) => a.origins.length > 1 && b.origins.length > 1 && attrKey(a) !== attrKey(b) && [...a.origins].sort().join() === [...b.origins].sort().join(),
  ];
  for (const f of want) {
    let c = 0;
    for (const a of heroes) for (const b of heroes) if (c < 4 && f(a, b) && !seen.has(a.id + '>' + b.id)) { add(a, b); c++; }
  }
  const r = rng('herodle-fixture');
  while (pairs.length < n) add(r.pick(heroes), r.pick(heroes));
  return pairs;
}

/** Pari novih likov (prompt 41) z vsemi liki (izmenično ugibani in skriti). */
export function newHeroPairs(heroes = HEROES, n = 80) {
  const old = new Set(ROSTER_V1.klasika);
  const fresh = heroes.filter(h => !old.has(h.id));
  const out = [];
  if (!fresh.length) return out;
  const seen = new Set();
  const r = rng('herodle-fixture-41');
  while (out.length < n) {
    const a = r.pick(fresh), b = r.pick(heroes);
    const [g, t] = out.length % 2 ? [b, a] : [a, b];
    const k = g.id + '>' + t.id;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push({ guess: g.id, target: t.id, result: compare(g, t) });
  }
  return out;
}

/** Pari Samo MCU (mcu: true, z »Debi v MCU«): robni primeri 0 / ±1 / ±2 / ±3 leta + isti lik + naključni. */
export function mcuPairs(heroes = HEROES, n = 80) {
  const mcu = heroes.filter(h => h.inMcu);
  const out = [];
  const seen = new Set();
  const add = (a, b) => {
    const k = a.id + '>' + b.id;
    if (seen.has(k)) return;
    seen.add(k);
    out.push({ guess: a.id, target: b.id, mcu: true, result: compare(a, b, { mcu: true }) });
  };
  for (const d of [0, 1, 2, -2, 3, -3]) {
    let c = 0;
    for (const a of mcu) for (const b of mcu) if (c < 4 && a.id !== b.id && b.mcuDebut - a.mcuDebut === d && !seen.has(a.id + '>' + b.id)) { add(a, b); c++; }
  }
  add(mcu[0], mcu[0]);
  const r = rng('herodle-fixture-mcu');
  while (out.length < n) add(r.pick(mcu), r.pick(mcu));
  return out;
}

/** Pari Samo DC (dc: true, s »Prvi film«): 0 / ±2 / ±3 leta, oba brez filma, eden brez + naključni. */
export function dcPairs(heroes = HEROES, n = 60) {
  const dc = heroes.filter(h => h.universe === 'DC');
  const out = [];
  const seen = new Set();
  const add = (a, b) => {
    const k = a.id + '>' + b.id;
    if (seen.has(k)) return;
    seen.add(k);
    out.push({ guess: a.id, target: b.id, dc: true, result: compare(a, b, cmpOpts('klasika-dc')) });
  };
  const F = h => h.firstFilm ?? null;
  const want = [
    (a, b) => F(a) != null && F(b) != null && F(b) - F(a) === 0,
    (a, b) => F(a) != null && F(b) != null && Math.abs(F(b) - F(a)) === 2,
    (a, b) => F(a) != null && F(b) != null && Math.abs(F(b) - F(a)) === 3,
    (a, b) => F(a) == null && F(b) == null,
    (a, b) => (F(a) == null) !== (F(b) == null),
  ];
  for (const f of want) {
    let c = 0;
    for (const a of dc) for (const b of dc) if (c < 4 && a.id !== b.id && f(a, b) && !seen.has(a.id + '>' + b.id)) { add(a, b); c++; }
  }
  const r = rng('herodle-fixture-dc');
  while (out.length < n) add(r.pick(dc), r.pick(dc));
  return out;
}

/**
 * Fikstura: pari 1. faze (izračunani na 180 likih iz ROSTER_V1, kot prej) + pari novih likov + pari Samo MCU.
 * Razširi se, ne zamenja.
 */
export function fixtureJson(heroes = HEROES) {
  const note = JSON.stringify('GENERIRANO z node tools/herodle-sql.mjs — rezultati iz games/herodle/logic.js');
  const old = new Set(ROSTER_V1.klasika);
  const pairs = [...fixturePairs(heroes.filter(h => old.has(h.id))), ...newHeroPairs(heroes), ...mcuPairs(heroes), ...dcPairs(heroes)];
  return `{"note": ${note},\n"pairs": [\n${pairs.map(p => JSON.stringify(p)).join(',\n')}\n]}\n`;
}

if (typeof process !== 'undefined' && /herodle-sql\.mjs$/.test(process.argv?.[1] || '')) {
  const { writeFile, mkdir } = await import('node:fs/promises');
  const root = new URL('../', import.meta.url);
  await writeFile(new URL('supabase/games/herodle-heroes.sql', root), heroesSql());
  await mkdir(new URL('tests/fixtures/', root), { recursive: true });
  await writeFile(new URL('tests/fixtures/herodle-compare.json', root), fixtureJson());
  await writeFile(new URL('supabase/games/herodle-hints.sql', root), hintsSql());
  console.log(`herodle-heroes.sql: ${HEROES.length} likov · herodle-compare.json: ${JSON.parse(fixtureJson()).pairs.length} parov · herodle-hints.sql: ${Object.keys(HINTS).length} likov`);
}
