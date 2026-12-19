/* =====================================================================
   JAMAR — dodatni sovražniki 2. kroga (»DRUGI LOV«): entitete z "round2": true v levels/<id>.json.
   node tools/jamar-round2.mjs   izračuna jih znova za vse nivoje (deterministično; jamar-build*.mjs jih dodata sama)
   Na hash nivoja ne vplivajo, zato stari posnetki in ghosti 1. kroga ostanejo veljavni.
   ===================================================================== */
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { ORDER, writeJson } from './jamar-lev.mjs';
import { prepLevel } from '../games/jamar/levels.js';
import { fairness } from '../games/jamar/nav.js';
import { FOOD, EN } from '../games/jamar/balance.js';
import { rng } from '../shared/util.js';

const KINDS = { 1: ['skakavcek', 'zaletavec'], 2: ['oklepnik', 'sluzavec'], 3: ['volk', 'kosmatincek'], 4: ['zerjavcek', 'kamenjak'], 5: ['volk', 'kamenjak', 'zaletavec'] };
const FLOOR = '#%Li';
export function round2(j) {
  if (j.bonus) return [];
  const base = j.entities.filter(e => !e.round2), at = (x, y) => j.tiles[y]?.[x] ?? '#', boss = base.find(e => e.type === 'sef'), lov = base.find(e => e.type === 'lov');
  const far = (x, y, list, dx) => list.every(e => Math.abs(e.x - x) >= dx || Math.abs(e.y - y) >= 5);
  const foes = base.filter(e => EN[e.type] || e.type === 'kapnik' || e.type === 'gejzir' || e.type === 'sveca'), marks = base.filter(e => ['kt', 'izhod', 'napis', 'mount', 'pristanek', 'skala', 'skrivnost'].includes(e.type)), start = base.filter(e => e.type === 'start');
  const r = rng('jamar-2krog:' + j.id), out = [], want = Math.min(8, Math.max(4, Math.round((j.w * Math.max(1, j.h / 40)) / 40))), kinds = KINDS[j.world];
  // drugi poskus (ožja ravnica, manjši razmiki) le, če prvi da premalo sovražnikov
  for (const [R, DF, DM, DO] of [[3, 7, 5, 14], [2, 4, 3, 9]]) {
  const free = [];
  for (let y = 4; y < j.h - 1; y++) for (let x = 5; x < j.w - 5; x++) {
    let ok = true;
    for (let d = -R; d <= R && ok; d++) ok = FLOOR.includes(at(x + d, y + 1)) && '.'.includes(at(x + d, y)) && at(x + d, y - 1) === '.' && at(x + d, y - 2) === '.';
    if (!ok || !far(x, y, foes, DF) || !far(x, y, marks, DM) || !far(x, y, start, 14)) continue;
    if (boss && x >= boss.arena[0] - 6 && x <= boss.arena[2] + 2 && y >= boss.arena[1] - 2 && y <= boss.arena[3]) continue;
    if (lov && x >= lov.from - 4 && x <= lov.to + 4) continue;
    free.push({ x, y });
  }
  r.shuffle(free).forEach(q => {
    if (out.length >= want || !far(q.x, q.y, out, DO)) return;
    const e = { type: kinds[out.length % kinds.length], x: q.x, y: q.y, round2: true };
    if (!fairness(prepLevel({ ...j, entities: [...base, ...out, e] }, 2), { FOOD, EN }).errors.length) out.push(e);
  });
  }
  return out.sort((a, b) => a.x - b.x || a.y - b.y);
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) for (const id of ORDER) {
  const f = new URL(`../games/jamar/levels/${id}.json`, import.meta.url), j = JSON.parse(readFileSync(f, 'utf8')), add = round2(j);
  j.entities = [...j.entities.filter(e => !e.round2), ...add];
  writeJson(f, j);
  console.log(`${id}: ${add.map(e => `${e.type} ${e.x},${e.y}`).join(' · ') || '—'}`);
}
