// =====================================================================
//  HERODLE — uganke načinov Vsiljivec in Časovni trak za Supabase (prompt 68).
//
//  Generatorja games/herodle/oddone.js in timeline.js s SKRIVNIM seedom iz okolja (nikoli v repo!) sestavita uganke za
//  naslednjih N dni; izpisani SQL poženi na Supabase (SQL editor) kot lastnik baze:
//      select private.herodle_oddone_import(…);  select private.herodle_timeline_import(…);
//  Uvoz je idempotenten: pretekli in današnji dnevi se ne prepišejo, prihodnji se posodobijo. Kontrolna vsota v stavku
//  zavrne napačno prilepljene podatke in podatke za drug seznam likov (najprej uvozi herodle-heroes.sql).
//
//  Uporaba (PowerShell):
//      $env:HERODLE_PUZZLES_SEED = '<vsaj 24 naključnih znakov>'
//      node tools/herodle-oddone.mjs --days 365 --out $env:TEMP\herodle-oddone.sql
//  Možnosti: --from YYYY-MM-DD (privzeto danes po Ljubljani, ne pred MODES_V4_FROM), --days N (privzeto 365),
//            --chunk N (dni na stavek; privzeto vsi v enem), --out pot (privzeto stdout).
//  Izhoda NE shranjuj v repo (vsebuje rešitve).
// =====================================================================
import { writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { HEROES } from '../games/herodle/heroes.js';
import * as O from '../games/herodle/oddone.js';
import * as T from '../games/herodle/timeline.js';
import { addDays, isValidDate, MODES_V4_FROM } from '../games/herodle/logic.js';

const md5 = s => createHash('md5').update(s, 'utf8').digest('hex');
const b36 = n => n.toString(36).padStart(2, '0');
const sortedIds = heroes => heroes.map(h => h.id).sort();
/** Različice Traka na dan: uvoz vzame prvo brez današnjih likov Klasike (razpored pozna samo baza). */
export const VARIANTS = 3;
export const ODDONE_DAY = 75, TIMELINE_DAY = 31;

/** Tri uganke Traka za dan, brez skupnih likov. */
export function timelineVariants(heroes, secret, date) {
  const out = [];
  for (let v = 0; v < VARIANTS; v++) out.push(T.generate(heroes, `${secret}|v${v}`, date, { exclude: out.flatMap(p => p.ids) }));
  return out;
}

/** Podatki za private.herodle_oddone_import (zapis opisan v SQL). */
export function oddonePayload(heroes, secret, from, days) {
  const idx = new Map(sortedIds(heroes).map((id, i) => [id, i]));
  const label = new Map(O.allCategories(heroes).list.map(c => [c.id, c.label]));
  const used = new Map();
  const code = id => { if (!used.has(id)) used.set(id, used.size); return b36(used.get(id)); };
  let data = '';
  for (let i = 0; i < days; i++) {
    for (const r of O.generate(heroes, secret, addDays(from, i)).rounds) {
      data += r.ids.map(id => b36(idx.get(id))).join('') + r.ids.indexOf(r.odd) + code(r.cat)
        + (r.decoy === null ? 'zz' : r.decoy === 'universe' ? 'zu' : code(r.decoy));
    }
  }
  return { from, labels: [...used.keys()].map(id => label.get(id)), data };
}

/** Podatki za private.herodle_timeline_import. */
export function timelinePayload(heroes, secret, from, days) {
  const idx = new Map(sortedIds(heroes).map((id, i) => [id, i]));
  let data = '';
  for (let i = 0; i < days; i++) {
    const vs = timelineVariants(heroes, secret, addDays(from, i));
    data += (vs[0].key === 'mcu' ? 'm' : 'c') + vs.map(p => p.ids.map(id => b36(idx.get(id))).join('')).join('');
  }
  return { from, data };
}

/** Razširi podatke Vsiljivca nazaj v runde (isto kot SQL; za teste). */
export function expandOddone(p, heroes) {
  const ids = sortedIds(heroes), byId = new Map(heroes.map(h => [h.id, h]));
  const out = [];
  for (let i = 0; i < p.data.length; i += 15) {
    const s = p.data.slice(i, i + 15), x = s.slice(13);
    const r = Array.from({ length: 5 }, (_, j) => ids[parseInt(s.slice(j * 2, j * 2 + 2), 36)]);
    const odd = r[+s[10]], lab = p.labels[parseInt(s.slice(11, 13), 36)];
    const reason = O.reasonText(lab, x === 'zu' || x === 'zz' ? null : p.labels[parseInt(x, 36)], x === 'zu' ? byId.get(odd).universe : null);
    out.push({ ids: r, odd, label: lab, reason });
  }
  return Array.from({ length: out.length / O.ROUNDS }, (_, d) => ({ date: addDays(p.from, d), rounds: out.slice(d * 5, d * 5 + 5) }));
}

const q = s => `'${s.replace(/'/g, "''")}'`;
export const heroesHash = heroes => md5(sortedIds(heroes).join(','));
export const oddoneSql = (p, heroes) => `select private.herodle_oddone_import('${p.from}', ${q(JSON.stringify(p.labels))}::jsonb, '${p.data}', '${heroesHash(heroes)}', '${md5(p.data)}');`;
export const timelineSql = (p, heroes) => `select private.herodle_timeline_import('${p.from}', '${p.data}', '${heroesHash(heroes)}', '${md5(p.data)}');`;
/** Kontrolna vsota vsebine Vsiljivca (primerjaj z bazo: glej games/herodle/README.md). */
export const oddoneDigest = days => md5(days.map(d => d.rounds.map(r => [...r.ids, r.odd, r.label, r.reason].join('|')).join('|')).join('\n'));

function main(argv) {
  const arg = name => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : null; };
  const secret = process.env.HERODLE_PUZZLES_SEED || '';
  if (secret.length < 16) {
    console.error('Nastavi okoljsko spremenljivko HERODLE_PUZZLES_SEED (vsaj 16 znakov, naključno, NE v repo).');
    process.exit(2);
  }
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Ljubljana' }).format(new Date());
  const from = arg('from') || (today < MODES_V4_FROM ? MODES_V4_FROM : today);
  if (!isValidDate(from)) { console.error('Neveljaven --from'); process.exit(2); }
  const days = Math.max(1, Math.min(1000, +(arg('days') || 365)));
  const chunk = Math.max(1, +(arg('chunk') || days));
  const odd = [], tl = [], all = [];
  for (let i = 0; i < days; i += chunk) {
    const f = addDays(from, i), n = Math.min(chunk, days - i);
    const p = oddonePayload(HEROES, secret, f, n);
    all.push(...expandOddone(p, HEROES));
    odd.push(oddoneSql(p, HEROES));
    tl.push(timelineSql(timelinePayload(HEROES, secret, f, n), HEROES));
  }
  const sql = [`-- Herodle Vsiljivec in Trak: ${days} dni od ${from} (NE shranjuj v repo — vsebuje rešitve)`, ...odd, ...tl].join('\n') + '\n';
  const out = arg('out');
  if (out) writeFileSync(out, sql); else process.stdout.write(sql);
  console.error(`${days} dni od ${from}, ${sql.length} znakov${out ? ` v ${out}` : ''}; kontrolna vsota Vsiljivca ${oddoneDigest(all)}`);
}

if (/herodle-oddone\.mjs$/.test(process.argv[1] || '')) main(process.argv.slice(2));
