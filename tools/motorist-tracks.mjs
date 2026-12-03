/* =====================================================================
   Generator prog Motorista (brez npm odvisnosti; potrebuje internet za Planck s CDN).
     node tools/motorist-tracks.mjs               → zgradi proge, poišče vožnjo bota, zapiše JSON, index in SQL
     node tools/motorist-tracks.mjs --check       → samo predvaja shranjene posnetke vnosov (route)
     node tools/motorist-tracks.mjs --only=03     → le proge, katerih id se začne s tem
   ===================================================================== */
import { readFile, writeFile } from 'node:fs/promises';
import { planckNode } from '../tests/planck-node.mjs';
import { Builder } from '../games/motorist/builder.js';
import { validateTrack, encodeRoute } from '../games/motorist/track.js';
import { runPilot, replayRoute } from '../games/motorist/autopilot.js';
import { medalsFromDev } from '../games/motorist/rules.js';
import { PHYS_VERSION } from '../games/motorist/config.js';

const ROOT = new URL('../', import.meta.url), OUT = new URL('games/motorist/tracks/', ROOT);
const ONLY = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7);
const CHECK = process.argv.includes('--check');

/* ============================================================ PROGE */
const DEFS = [];
const def = (id, name, set, theme, desc, fn) => DEFS.push({ id, name, set, theme, desc, fn });

def('01-kamnolom', 'Kamnolom', 1, 'kamnolom', 'Široki valovi, prva stopnica in prvi skok.', b => {
  b.flat(14).hill(14, 1.6).flat(10).hill(12, 1.2).flat(6).waves(3, 7, 0.6).cp();
  b.ramp(10, 14).flat(6).ease(10, -2).flat(10).step(0.4).flat(10).step(-0.4).flat(4).cp();
  b.flat(6).jump(6, 1.4, 3.5, 0.4).flat(12).ease(12, 2).flat(6).step(0.4).flat(12).cp();
  b.hill(16, 2.6).flat(6).ramp(8, 18).flat(6).step(-0.8).flat(16);
});
def('02-hlodi', 'Hlodi', 1, 'gozd', 'Gozdna pot čez hlode in mehke grbine.', b => {
  b.flat(12).log(0.22, true).flat(9).log(0.28, true).flat(8).hill(12, 1.4).flat(6).log(0.3).flat(12).cp();
  b.ease(12, 2.4).flat(8).log(0.3, true).flat(7).log(0.3, true).flat(8).ease(10, -1.6).flat(6).cp();
  b.waves(4, 6, 0.7).flat(8).jump(6, 1.3, 4, 0.2).flat(14).log(0.35).flat(12).cp();
  b.ramp(8, 20).flat(8).log(0.32, true).flat(8).step(-0.7).flat(10);
});
def('03-gradbisce', 'Gradbišče', 1, 'gradbisce', 'Palete, cevi in gugalnica pod žerjavom.', b => {
  b.flat(12).crate(0.6, 0.35, 15).flat(8).block(3, 0.3).flat(8).wedge(3, 0.7).flat(10).cp();
  b.seesaw(6, 0.8).flat(12).log(0.3, true).flat(8).step(0.5).flat(10).step(0.4).flat(8).cp();
  b.bridge(7).flat(12).ease(8, 1.5).flat(8).jump(6, 1.2, 4).flat(14).cp();
  b.crate(0.7, 0.4, 18).flat(6).crate(0.7, 0.4, 18).flat(8).step(-1).flat(10).block(2.4, 0.45).flat(12);
});
def('04-zamrznjeno', 'Zamrznjeno jezero', 1, 'zima', 'Led ne odpušča naglih potez.', b => {
  b.flat(10).ice(16).flat(8).hill(12, 1.2).flat(4).ice(14).flat(6).cp();
  b.ease(12, 2.5).flat(5).ice(10).flat(5).ease(12, -2.5).flat(8).jump(6, 1.2, 3.5).flat(14).cp();
  b.flat(4).step(0.4).flat(5).ice(12).flat(5).step(0.4).flat(8).waves(3, 7, 0.6).cp();
  b.ramp(8, 16).flat(4).ice(10).flat(6).step(-1).flat(12);
});
def('05-tovarna', 'Aluminijasta tovarna', 1, 'tovarna', 'Valjarna: tekoči trakovi, profili in žerjav.', b => {
  b.flat(10).belt(14, 3).flat(6).log(0.24, true).flat(3).log(0.24, true).flat(8).belt(12, -3).flat(6).cp();
  b.step(0.4).flat(8).step(0.4).flat(8).lift(5, 2.4, 9).flat(12).cp();
  b.belt(12, 3).flat(4).jump(6, 1.2, 4.5, 0).flat(14).bridge(6).flat(10).cp();
  b.block(3, 0.5).flat(10).belt(14, -3).flat(8).step(-1.2).flat(14);
});
def('06-stara-skala', 'Stara skala', 2, 'kamnolom', 'Stopnice v živi skali in strmina na vrh.', b => {
  b.flat(12).step(0.6).flat(10).step(0.6).flat(10).hill(12, 2).flat(5).cp();
  b.ramp(9, 30).flat(8).step(-1).flat(12).step(0.8).flat(10).waves(3, 5, 0.8).flat(4).cp();
  b.jump(6, 1.6, 5.5, 0.5, 10).flat(14).log(0.4, true).flat(10).step(0.7).flat(12).cp();
  b.ramp(7, 33).flat(8).ease(10, -2).flat(8).jump(5, 1.4, 5, -0.4, 10).flat(14).step(1).flat(14);
});
def('07-viharni-gozd', 'Viharni gozd', 2, 'gozd', 'Podrta drevesa, brvi in kotaleči se hlodi.', b => {
  b.flat(12).log(0.38, true).flat(6).log(0.34).flat(12).bridge(8).flat(10).cp();
  b.ease(12, 3).flat(6).log(0.4).flat(12).step(0.6).flat(9).bridge(9, { n: 9 }).flat(10).cp();
  b.waves(4, 5, 0.8).flat(8).jump(6, 1.5, 5, 0.6, 10).flat(14).log(0.3, true).flat(5).log(0.36, true).flat(8).cp();
  b.seesaw(7, 1).flat(12).ramp(8, 28).flat(8).step(-1.2).flat(10).log(0.42, true).flat(12);
});
def('08-visoka-gradnja', 'Visoka gradnja', 2, 'gradbisce', 'Odri, dvigala in sodi, ki jih ni pametno zbuditi.', b => {
  b.flat(12).block(3, 0.6).flat(12).lift(5, 3, 9).flat(12).cp();
  b.leap(2).island(9).leap(1.5, 0.15).island(9).leap(1.5, 0.15).flat(10).seesaw(6, 0.9).flat(12).cp();
  b.flat(6).crate(0.8, 0.5, 20).flat(8).step(0.7).flat(10).jump(6, 1.4, 5, 0, 10);
  b.barrel(-2.6, -3).flat(14).cp();
  b.bridge(8).flat(18).ferry(9, 4.5, 10).flat(12).step(-1.4).flat(12).step(0.8).flat(14);
});
def('09-ledeni-greben', 'Ledeni greben', 2, 'zima', 'Zaleden greben, previsi in dolg skok v dolino.', b => {
  b.flat(12).ice(8).flat(5).ramp(8, 22).flat(6).ice(8).flat(6).cp();
  b.step(0.6).flat(10).jump(6, 1.4, 5, 0.3, 10).flat(12).ice(10).flat(5).hill(12, 2).flat(5).cp();
  b.leap(1.8).island(8, 1).leap(1.7, 0.15).island(8, 1).leap(1.7, 0.15).flat(10).log(0.36, true).flat(10).cp();
  b.ramp(6, 32).flat(8).ice(6).flat(5).jump(6, 1, 7, -2.5, 10).flat(16).waves(3, 6, 0.7).flat(10);
});
def('10-neonska-noc', 'Neonska noč', 2, 'neon', 'Strehe mesta, trakovi v luči in zadnji veliki skok.', b => {
  b.flat(12).belt(10, 4).flat(4).jump(6, 1.5, 5.5, 0.3, 10).flat(14).step(0.7).flat(10).cp();
  b.leap(2).island(8, 0.5).leap(1.8, 0.15).island(8, 0.5).leap(1.8, -0.4).flat(8).belt(10, -4).flat(6).cp();
  b.lift(5, 3.2, 9).flat(12).seesaw(6, 0.9).flat(12).bridge(8).flat(10).cp();
  b.ramp(7, 34).flat(8).step(-1.5).flat(12).waves(3, 5, 0.8).flat(6).step(0.9).flat(12).jump(6, 1.8, 8, -0.6, 12).flat(16);
});

export function poligon() {
  const b = new Builder({ id: 'poligon', name: 'Poligon', set: 0, theme: 'kamnolom', desc: 'Testna proga za uglaševanje.' });
  b.flat(20).waves(4, 6, 0.6).flat(8).cp();
  b.step(0.5).flat(14).step(1).flat(14).step(1.5).flat(14).cp();
  b.log(0.35).flat(12).jump(6, 1.4, 6, 0).flat(14).cp();
  b.ramp(9, 35).flat(10).step(-2).flat(10).seesaw(6, 0.9).flat(12).barrel(6, 0).flat(8);
  return b;
}

/* ============================================================ ISKANJE VOŽNJE */

let seed = 12345;
const rnd = (a, c) => { seed = (seed * 16807) % 2147483647; return a + (c - a) * seed / 2147483647; };
const q = (v, s = 100) => Math.round(v * s) / s;
/** Naključni parametri namiga. */
function randomP(h) {
  if (h.kind === 'step') return { vx: q(rnd(2.5, 9)), bk: q(rnd(1, 7)), fw: q(rnd(0, 3)), a: q(rnd(0.3, 1)), th: rnd(0, 1) > 0.4 ? 1 : 0, hold: q(rnd(0.15, 1.1)) };
  if (h.kind === 'lift') return { v: q(rnd(2.5, 5)) };
  return { v: q(rnd(2.5, 12)) };
}

/** Plezanje: ob padcu pri x spreminjaj namige pred tem mestom, dokler ni cilja; nato pospešuj. */
function search(T, hints0, pl) {
  let hints = hints0.map(h => ({ ...h })), tries = 0;
  // vsak prazen odsek dobi še svoj namig hitrosti, da ima iskanje kaj spreminjati
  for (let x = 0; x < T.finish.x; x += 12) hints.push({ x0: x, x1: x + 12, soft: 1 });
  const start = hints;
  let best = runPilot(T, pl, hints), idle = 0;
  while (!best.finished && tries < 3000) {
    tries++;
    if (++idle > 220) { hints = start; best = runPilot(T, pl, hints); idle = 0; }   // slepa ulica (npr. skok v prepad, ki seže dlje)
    const near = hints.filter(h => h.x0 < best.x + 1 && h.x1 > best.x - 16);
    const k = rnd(0, 1) < 0.65 ? 1 : 2;
    const next = hints.slice();
    for (let i = 0; i < k; i++) {
      const h = near[Math.min(near.length - 1, Math.floor(rnd(0, near.length)))];
      next[next.indexOf(h) >= 0 ? next.indexOf(h) : hints.indexOf(h)] = { ...h, p: rnd(0, 1) < 0.15 ? undefined : randomP(h) };
    }
    const r = runPilot(T, pl, next);
    if (r.finished || r.x > best.x + 0.05) { best = r; hints = next; idle = 0; }
  }
  if (!best.finished) return { best, tries };
  // izboljšanje časa
  for (let i = 0; i < 160; i++) {
    const j = Math.floor(rnd(0, hints.length)), next = hints.slice();
    next[j] = { ...hints[j], p: randomP(hints[j]) };
    const r = runPilot(T, pl, next);
    if (r.finished && r.t < best.t - 0.02) { best = r; hints = next; }
  }
  return { best, tries };
}

function format(T) {
  const L = v => JSON.stringify(v);
  const out = ['{'];
  const keys = Object.keys(T);
  keys.forEach((k, i) => {
    const end = i < keys.length - 1 ? ',' : '';
    const v = T[k];
    if ((k === 'terrain' || k === 'objects') && v.length) out.push(`  ${L(k)}: [\n${v.map(o => '    ' + L(o)).join(',\n')}\n  ]${end}`);
    else out.push(`  ${L(k)}: ${L(v)}${end}`);
  });
  return out.join('\n') + '\n}\n';
}

/* ============================================================ GLAVNI DEL */
const pl = await planckNode();
if (!pl) { console.error('Planck ni na voljo (brez interneta).'); process.exit(1); }
let bad = 0;
const sql = [];
for (const d of [...DEFS, null]) {
  let b;
  if (d) { if (ONLY && !d.id.startsWith(ONLY)) continue; b = new Builder({ id: d.id, name: d.name, set: d.set, theme: d.theme, desc: d.desc }); d.fn(b); }
  else { if (ONLY && ONLY !== 'poligon') continue; b = poligon(); }
  const file = new URL(b.T.id + '.json', OUT);
  if (CHECK) {
    const T = JSON.parse(await readFile(file, 'utf8'));
    const er = validateTrack(T);
    if (!T.route) { console.log(T.id, er.length ? er.join(' · ') : 'veljavna (brez posnetka)'); continue; }
    const r = replayRoute(T, pl), ok = !er.length && r.finished && !r.faults && Math.round(r.finishTime * 1000) === T.dev;
    if (!ok) bad++;
    console.log(ok ? '✔' : '✘', T.id, (r.finishTime).toFixed(2), 's', er.join(' · '));
    continue;
  }
  const T = b.finish();
  const er = validateTrack(T);
  if (er.length) { console.log('✘', T.id, er.join(' · ')); bad++; continue; }
  if (d) {
    const t0 = Date.now(), { best, tries } = search(T, b.hints, pl);
    if (!best.finished) { console.log('✘', T.id, `bot obtiči pri x=${best.x.toFixed(1)} (${best.why}) po ${tries} poskusih`); bad++; continue; }
    T.dev = Math.round(best.t * 1000); T.medals = medalsFromDev(T.dev); T.phys = PHYS_VERSION; T.route = encodeRoute(best.codes);
    const r = replayRoute(T, pl);
    if (Math.round(r.finishTime * 1000) !== T.dev) { console.log('✘', T.id, 'posnetek se ne ponovi'); bad++; continue; }
    console.log('✔', T.id.padEnd(20), `${(T.finish.x).toFixed(0)} m`, `bot ${best.t.toFixed(2)} s`, `zlato ${T.medals.gold / 1000}`, `poskusov ${tries}`, `posnetek ${T.route.length} B`, `${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  await writeFile(file, format(T));
}
if (!CHECK && !bad) {
  const sets = [{ n: 1, name: 'Lahke' }, { n: 2, name: 'Srednje' }].map(s => ({ ...s, tracks: DEFS.filter(d => d.set === s.n).map(d => d.id + '.json') }));
  await writeFile(new URL('index.json', OUT), JSON.stringify({ sets }, null, 2) + '\n');
  for (const d of DEFS) { try { const T = JSON.parse(await readFile(new URL(d.id + '.json', OUT), 'utf8')); sql.push(`  ('${T.id}', ${T.medals.gold})`); } catch { /* še ni */ } }
  const f = new URL('supabase/games/motorist.sql', ROOT);
  try {
    const s = await readFile(f, 'utf8');
    const block = `-- BEGIN TRACKS (tools/motorist-tracks.mjs)\ninsert into public.motorist_tracks (level, gold_ms) values\n${sql.join(',\n')}\non conflict (level) do update set gold_ms = excluded.gold_ms;\n-- END TRACKS`;
    await writeFile(f, s.replace(/-- BEGIN TRACKS[\s\S]*-- END TRACKS/, () => block));
  } catch { console.log('(motorist.sql še ne obstaja)'); }
}
process.exit(bad ? 1 : 0);
