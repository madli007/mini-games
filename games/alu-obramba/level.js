/* =====================================================================
   ALU OBRAMBA — level.js: nalaganje, dopolnitev in preverjanje nivojev (JSON).
   Format je opisan v README.md (»Format nivoja«).
   ===================================================================== */
import { B } from './balance.js';
import { UNITS, UNIT_IDS, isFlat } from './units.js';
import { ENEMIES } from './enemies.js';
import { parseItem } from './waves.js';

const clock = n => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
export const GOALS = {
  kinds: n => `zmagaj z največ ${n} vrstami strojev`,
  units: n => `postavi največ ${n} strojev`,
  ingots: n => `končaj z vsaj ${n} ingoti`,
  time: n => `zmagaj v času ${clock(n)}`,
  noOnce: () => 'zmagaj brez termitnega lonca in kalupa',
  bounce: n => `podri vsaj ${n} rjavcev z odbojem`,
  repairs: n => `porabi največ ${n} popravil`,
};
export const goalText = g => (g && GOALS[g.type] ? GOALS[g.type](g.n) : '');

/** Tereni: ključ je svet (world), id je tudi seme lestvice Preživetja. */
export const TERRAINS = {
  1: { id: 'livarna', name: 'Livarna' }, 2: { id: 'nocna', name: 'Nočna izmena', night: true },
  3: { id: 'kanal', name: 'Hladilni kanal', water: [2, 3] }, 4: { id: 'dimna', name: 'Dimna hala', night: true, fog: 4 },
  5: { id: 'streha', name: 'Streha hale', roof: true },
};

/** Napake nivoja (prazen seznam = v redu). */
export function validateLevel(l) {
  const err = [];
  const bad = m => err.push(`${l?.id || '?'}: ${m}`);
  if (!l || typeof l !== 'object') return ['ni objekt'];
  if (!/^[a-z0-9-]{1,32}$/.test(l.id || '')) bad('id');
  if (!l.name || typeof l.name !== 'string' || l.name.length > 40) bad('name');
  if (!TERRAINS[l.world]) bad('world');
  const size = l.size ?? B.rows;
  if (!Number.isInteger(size) || size < B.rows || size > B.maxRows) bad('size');
  const rows = l.rows || Array.from({ length: size }, (_, i) => i + 1);
  if (!Array.isArray(rows) || !rows.length || rows.some(r => !Number.isInteger(r) || r < 1 || r > size) || new Set(rows).size !== rows.length) bad('rows');
  const cell = c => Array.isArray(c) && rows.includes(c[0]) && Number.isInteger(c[1]) && c[1] >= 1 && c[1] <= B.cols;
  for (const h of l.heaps || []) if (!cell(h)) bad('heaps ' + JSON.stringify(h));
  for (const k of ['closed', 'rust']) for (const h of l[k] || []) if (!cell(h)) bad(`${k} ${JSON.stringify(h)}`);
  for (const p of l.pre || []) if (!UNITS[p[0]] || !cell(p.slice(1))) bad('pre ' + JSON.stringify(p));
  for (const k of ['given', 'ban']) for (const u of l[k] || []) if (!UNITS[u]) bad(`${k}: ${u}`);
  if (l.belt && !l.belt.hand && (!(l.belt.every > 0) || !Object.keys(l.belt.pool || {}).length || Object.entries(l.belt.pool).some(([u, w]) => !UNITS[u] || !(w > 0)))) bad('belt');
  if (l.start != null && !(l.start >= 0 && l.start <= B.maxIngots)) bad('start');
  if (l.protect != null && !(l.protect >= 1 && l.protect <= (l.pre || []).length)) bad('protect');
  for (const r of l.water || []) if (!rows.includes(r)) bad('water');
  if (l.fog != null && !(l.fog >= 0 && l.fog <= B.cols)) bad('fog');
  for (const p of l.crates || []) if (!cell(p) || !(UNITS[p[2]] || ENEMIES[p[2]])) bad('crates ' + JSON.stringify(p));
  for (const k of l.reverse?.cards || []) if (!B.send[k]) bad('reverse: ' + k);
  if (l.goal && !GOALS[l.goal.type]) bad('goal');
  for (const u of [].concat(l.reward?.unit || [])) if (!UNITS[u]) bad('reward');
  if (l.crates || l.reverse) { if ((l.waves || []).length) bad('waves: uganka nima valov'); }
  else if (!Array.isArray(l.waves) || !l.waves.length) bad('waves');
  else {
    let last = -1;
    for (const w of l.waves) {
      if (!(w.t >= 0) || w.t <= last) bad('waves: čas ' + w.t);
      last = w.t;
      for (const s of w.e || []) { const it = parseItem(s); if (!it) bad('waves: ' + s); else if (it.r >= 0 && !rows.includes(it.r + 1)) bad('waves: vrstica ' + s); }
      if (w.pool && (!(w.pts > 0) || w.pool.some(k => !ENEMIES[k]))) bad('waves: pool');
      if (!(w.e || []).length && !w.pool && !w.big) bad('waves: prazen val ' + w.t);
    }
  }
  return err;
}

/** Dopolni privzete vrednosti; vrstice in stolpci od tu naprej štejejo od 0. */
export function normalizeLevel(l) {
  const T = TERRAINS[l.world] || TERRAINS[1], night = l.night ?? !!T.night, size = Math.max(B.rows, Math.min(B.maxRows, l.size || B.rows));
  return {
    id: l.id, src: l.src || l.id, name: l.name, world: l.world, night, size,
    rows: (l.rows || Array.from({ length: size }, (_, i) => i + 1)).map(r => r - 1).sort((a, b) => a - b),
    sky: l.sky ?? (!night && !l.belt), start: l.start ?? B.startIngots,
    given: l.given || null, ban: l.ban || [], belt: l.belt || null,
    pre: (l.pre || []).map(([u, r, c, f]) => (f == null ? [u, r - 1, c - 1] : [u, r - 1, c - 1, f])), heaps: (l.heaps || []).map(([r, c]) => [r - 1, c - 1]),
    closed: (l.closed || []).map(([r, c]) => [r - 1, c - 1]), rust: (l.rust || []).map(([r, c, s]) => [r - 1, c - 1, s || B.rustStart]),
    protect: l.protect || 0, waves: l.waves || [], goal: l.goal || null, reward: l.reward || null,
    water: (l.water || T.water || []).map(r => r - 1), roof: l.roof ?? !!T.roof, fog: l.fog ?? (T.fog || 0), storm: l.storm || 0, boss: !!l.boss,
    speedMul: l.speedMul || 1, ingotMul: l.ingotMul || 1, wallMul: l.wallMul || 1, locked: l.locked || null, mod: l.mod || '', noMowers: !!l.noMowers, costs: l.costs || null, cds: l.cds || null,
    bowl: !!l.bowl, hunt: l.hunt || null, repairs: l.repairs || 0, prep: !!l.prep, dark: !!l.dark, rate: l.rate || 1, survival: !!l.survival, strict: !!l.strict,
    crates: l.crates ? l.crates.map(([r, c, k, m]) => [r - 1, c - 1, k, !!m]) : null, reverse: l.reverse || null,
    hpMul: l.hpMul || 1, endless: !!l.endless, text: l.text || [], special: l.special || '',
    versus: l.versus ? { zone: l.versus.zone ?? B.vs.zone, limit: l.versus.limit ?? B.vs.limit, need: l.versus.need ?? B.vs.need } : null, coop: l.coop || 0,
  };
}

/** Vrste rjavcev, ki nastopijo v nivoju. */
export function enemiesIn(l) {
  const s = new Set();
  for (const p of l.crates || []) if (ENEMIES[p[2]]) s.add(p[2]);
  for (const w of l.waves || []) {
    if (w.big) s.add('vodja');
    for (const e of w.e || []) s.add(parseItem(e).k);
    for (const k of w.pool || []) s.add(k);
  }
  if ((l.heaps || []).length) s.add('rjavec');
  return Object.keys(ENEMIES).filter(k => s.has(k));
}

/** Stroji, ki jih je na tem nivoju sploh mogoče izbrati. */
export const allowedUnits = (l, unlocked) => {
  const T = TERRAINS[l.world] || {}, night = l.night ?? !!T.night, roof = l.roof ?? !!T.roof, fog = l.fog ?? T.fog;
  const water = (l.water || T.water || []).length > 0;
  const fits = d => (night || !d.night) && (d.base !== 'voda' || water) && (!d.wet || water) && (d.base !== 'streha' || roof)
    && !(roof && (isFlat(d.id) || d.ground || d.id === 'kalup' || d.id === 'avtokalup')) && (d.id !== 'reflektor' || fog) && (!d.storm || l.storm || l.boss);
  return UNIT_IDS.filter(u => unlocked.includes(u) && !(l.ban || []).includes(u) && fits(UNITS[u]));
};

/** Naloži kazalo in vse nivoje. */
export async function loadIndex(base) {
  const get = async f => { const r = await fetch(base + f, { cache: 'no-cache' }); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); };
  const idx = await get('index.json');
  return Promise.all(idx.worlds.map(async w => ({ ...w, levels: await Promise.all(w.levels.map(get)) })));
}
