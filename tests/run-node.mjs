// Zagon testov brez brskalnika: node tests/run-node.mjs
import { readFile } from 'node:fs/promises';
import { runAll } from './tests.js';
import { planckNode } from './planck-node.mjs';

const root = new URL('../', import.meta.url);
const games = JSON.parse(await readFile(new URL('games.json', root), 'utf8'));
const schema = JSON.parse(await readFile(new URL('games.schema.json', root), 'utf8'));
const schemaSql = await readFile(new URL('supabase/schema.sql', root), 'utf8');
const kIdx = JSON.parse(await readFile(new URL('games/krogla/levels/index.json', root), 'utf8'));
const kroglaLevels = await Promise.all(kIdx.levels.map(async f => JSON.parse(await readFile(new URL('games/krogla/levels/' + f, root), 'utf8'))));

const kroglaCups = JSON.parse(await readFile(new URL('games/krogla/levels/cups.json', root), 'utf8'));

const rIdx = JSON.parse(await readFile(new URL('games/rusilec/arenas/index.json', root), 'utf8'));
const rusilecArenas = await Promise.all(rIdx.arenas.map(async f => JSON.parse(await readFile(new URL('games/rusilec/arenas/' + f, root), 'utf8'))));

const fIdx = JSON.parse(await readFile(new URL('games/frnikole/tracks/index.json', root), 'utf8'));
const frnikoleTracks = await Promise.all(fIdx.tracks.map(async f => JSON.parse(await readFile(new URL('games/frnikole/tracks/' + f, root), 'utf8'))));

const sIdx = JSON.parse(await readFile(new URL('games/skoki/hills/index.json', root), 'utf8'));
const skokiHills = await Promise.all(sIdx.hills.map(async f => JSON.parse(await readFile(new URL('games/skoki/hills/' + f, root), 'utf8'))));
const skokiParams = JSON.parse(await readFile(new URL('games/skoki/physics-params.json', root), 'utf8'));
const skokiSql = await readFile(new URL('supabase/games/skoki.sql', root), 'utf8');
const koloSql = await readFile(new URL('supabase/games/kolo.sql', root), 'utf8');
const skokiRef = JSON.parse(await readFile(new URL('tests/fixtures/skoki-ref.json', root), 'utf8'));
const skokiBotRef = JSON.parse(await readFile(new URL('tests/fixtures/skoki-bot-ref.json', root), 'utf8'));
const skokiCareerOld = JSON.parse(await readFile(new URL('tests/fixtures/skoki-career-old.json', root), 'utf8'));

const herodleFixture = JSON.parse(await readFile(new URL('tests/fixtures/herodle-compare.json', root), 'utf8'));
const herodleHeroesSql = await readFile(new URL('supabase/games/herodle-heroes.sql', root), 'utf8');
const herodleHintsSql = await readFile(new URL('supabase/games/herodle-hints.sql', root), 'utf8');
const herodleOfflineV1 = JSON.parse(await readFile(new URL('tests/fixtures/herodle-offline-v1.json', root), 'utf8'));
const herodleOfflineV2 = JSON.parse(await readFile(new URL('tests/fixtures/herodle-offline-v2.json', root), 'utf8'));
const herodleStages = JSON.parse(await readFile(new URL('tests/fixtures/herodle-stages.json', root), 'utf8'));
const herodleSql = await readFile(new URL('supabase/games/herodle.sql', root), 'utf8');

const gIdx = JSON.parse(await readFile(new URL('games/gneca/levels/index.json', root), 'utf8'));
const gnecaLevels = await Promise.all(gIdx.sets.flatMap(s => s.levels).map(async f => JSON.parse(await readFile(new URL('games/gneca/levels/' + f, root), 'utf8'))));

const advent = JSON.parse(await readFile(new URL('shared/advent.json', root), 'utf8'));

const kazinoGolden = JSON.parse(await readFile(new URL('tests/kazino-golden.json', root), 'utf8'));
const kazinoSql = await readFile(new URL('supabase/games/kazino.sql', root), 'utf8');

const mIdx = JSON.parse(await readFile(new URL('games/motorist/tracks/index.json', root), 'utf8'));
const motoristAll = await Promise.all(mIdx.sets.flatMap(s => s.tracks).map(async f => JSON.parse(await readFile(new URL('games/motorist/tracks/' + f, root), 'utf8'))));
const motoristTracks = motoristAll.filter(t => t.set <= 2);
const motoristDaily = JSON.parse(await readFile(new URL('games/motorist/tracks/daily.json', root), 'utf8'));
const motoristCups = JSON.parse(await readFile(new URL('games/motorist/tracks/cups.json', root), 'utf8'));
const motoristSql = await readFile(new URL('supabase/games/motorist.sql', root), 'utf8');
const planck = await planckNode();

const t0 = Date.now();
const { fails } = await runAll(console.log, { games, schema, schemaSql, kroglaLevels, kroglaCups, rusilecArenas, herodleFixture, herodleHeroesSql, herodleHintsSql, herodleOfflineV1, herodleOfflineV2, herodleStages, herodleSql, frnikoleTracks, skokiHills, skokiParams, skokiSql, skokiRef, skokiBotRef, skokiCareerOld, gnecaLevels, advent, kazinoGolden, kazinoSql, motoristTracks, motoristAll, motoristDaily, motoristCups, motoristSql, planck, motoristExact: true, svetisceSeeds: 200, patruljaSeeds: 200, koloSeeds: 100, koloFull: true, koloSql });
console.log(`(${((Date.now() - t0) / 1000).toFixed(1)} s)`);
process.exit(fails ? 1 : 0);
