/* =====================================================================
   Generator prog za Dirko frnikol (brez npm odvisnosti), po vzoru tools/krogla-levels.mjs.
     node tools/frnikole-tracks.mjs            → zapiše games/frnikole/tracks/*.json in index.json
                                                  ter izpiše preverjanje (tihe simulacije)
     node tools/frnikole-tracks.mjs --check    → samo preverjanje (nič ne zapiše)
     node tools/frnikole-tracks.mjs --dump=2   → izriše progo 2 v ASCII (map + pot)
     node tools/frnikole-tracks.mjs --sims=80  → število simulacij na progo (privzeto 80; polovica z nevtralno formo)

   Proge opišemo z »želvico« (Track) v lokalnem okviru (naprej / desno): ravnina, klančine navzdol,
   zavoji, stopnice (padec), skoki, lijaki (ožanje), razcepi (dve poti), vrtljive plošče, odbijači,
   led, tekoči trakovi, vzmeti. Želvica sproti zapiše sredinsko črto (path), širine in kontrolne točke.
   Preverjanje: (a) vse frnikole brez sunkov pridejo do cilja, (b) noben startni/barvni slot ne zmaga
   v več kot ~35 % simulacij, (c) zmagovalni čas je v ciljnem razponu proge (target).
   ===================================================================== */
import { writeFile, mkdir } from 'node:fs/promises';
import { Track, build, dump } from './lib/track-turtle.mjs';
import { validateTrack, trackLength } from '../games/frnikole/track.js';
import { createRace, runRace } from '../games/frnikole/race.js';
import { rng } from '../shared/util.js';
import { opravilo } from './lib/napredek.mjs';

opravilo('simulacija', 'Dirka frnikol: proge');   // napredek v Orodjarni

const ROOT = new URL('../', import.meta.url);
const OUT = new URL('games/frnikole/tracks/', ROOT);
const CHECK = process.argv.includes('--check');
const DUMP = (process.argv.find(a => a.startsWith('--dump=')) || '').slice(7);
const SIMS = +((process.argv.find(a => a.startsWith('--sims=')) || '').slice(7) || 80);

/* ===================================================================== */
/*  PROGE                                                                */
/* ===================================================================== */

const TRACKS = [];
const def = (meta, fn) => TRACKS.push({ meta, fn });

/* 1 — Kamnolom: široke serpentine, odbijači, stopnice, skok, razcep, lijak */
def({ id: '01-kamnolom', name: 'Kamnolom', look: 'garden', theme: 'vrt', kind: 'serpentine', target: [20, 40],
  themeOver: { floor: '#cdbf9f', side: '#7a6a52', edge: '#fff1c8', wall: '#9a8a6a', accent: '#ffd23f' },
  desc: 'Široke serpentine po stenah kamnoloma: odbijači, stopnice, skok in razcep pred ciljem.' }, () => {
  const T = new Track({ w: 5 });
  T.at(-1, 0, 'E').wall(0).go(3).startGrid().cp();
  T.go(10, { down: 6 }).addL('bumpers', -4, -1, { r: 0.35, power: 5 }).addL('bumpers', -2, 1, { r: 0.35, power: 5 });
  T.go(2).turn('S').go(6, { down: 2 }).cp().go(1).turn('W');
  T.go(4).cp().go(10, { down: 4 }).addL('bumpers', -6, 0, { r: 0.4, power: 5 });
  T.drop(1).go(3).cp().go(1).turn('S').go(6, { down: 2 }).go(1).turn('E');
  T.go(3).cp().funnel(6, 5, 3).go(3, { down: 2 }).jump(1, 1).go(4, { w: 5 }).cp();
  T.go(4, { down: 2 }).go(1).turn('S').go(6, { down: 2 }).go(1).turn('W');
  T.go(3).cp().split({ len: 8, side: -1, out: 4, wMain: 1, wAlt: 3, bump: 1, bias: 0.55, name: 'ozka polica' });
  T.go(3).cp().go(6, { down: 3 }).go(2).goal().go(5).wall(1);
  return T;
});

/* 2 — Kuhinja: žlica (vzmet) čez prepad na razcepu, sklede, vrtljiva plošča, led */
def({ id: '02-kuhinja', name: 'Kuhinja', look: 'kitchen', theme: 'kuhinja', kind: 'tehnična', target: [20, 40],
  desc: 'Po pultu navzdol: žlica-skakalnica nad lijakom, vrtljiva plošča, sklede in polit sirup.' }, () => {
  const T = new Track({ w: 5 });
  T.at(0, -1, 'S').wall(0).go(3).startGrid().cp();
  T.go(8, { down: 5 });
  T.go(5, { w: 7 }).cp();
  const spinF = -2;
  T.addL('spinners', spinF, 0, { r: 1.7, y: T.h + 0.02, speed: 1.1 });
  T.go(3, { w: 5 }).go(1).turn('E').go(3).cp();
  T.split({ len: 7, side: 1, out: 4, wMain: 1, wAlt: 3, bump: 1, bias: 0.5, name: 'žlica',
    mainCh: (f) => (f === 2 || f === 3 ? null : '.'),
    onMain: (t, f) => { if (f === 1) { const [dx, dz] = t.ldir(1, 0); t.addL('springs', 0, 0, { dir: [dx, dz], power: 6.5, up: 5.5 }); } } });
  T.go(3).cp().go(6, { down: 3 }).go(1).turn('N', { w: 5 });
  T.go(6, { w: 7, down: 2 }).cp();
  T.addL('bowls', -3, 0, { r: 2.4, depth: 0.55 });
  T.go(2, { w: 5 }).go(1).turn('E').go(5, { down: 3 }).cp();
  T.go(6, { ch: 'g' });
  T.go(1).cp().funnel(5, 5, 3, { down: 3 }).go(3, { w: 3 }).cp().go(1).turn('S', { w: 3 }).go(3, { w: 5 }).go(5, { down: 3 }).goal().go(5).wall(1);
  T.paint(-9, -4, -1, 1, 'i');
  return T;
});

/* 3 — Alu valjarna: tekoči trakovi, žlebovi iz profilov, stopnice, ozki prehodi */
def({ id: '03-valjarna', name: 'Alu valjarna', look: 'factory', theme: 'tovarna', kind: 'hitra', target: [20, 40],
  themeOver: { floor: '#c8ccd4', side: '#5a6070', edge: '#ffd23f', wall: '#8a92a8' },
  desc: 'Tekoči trakovi, žlebovi iz aluminijastih profilov in stopnice valjarne. Kdor zgreši trak, izgubi.' }, () => {
  const T = new Track({ w: 5 });
  T.at(-1, 0, 'E').wall(0).go(3).startGrid().cp();
  T.go(10, { down: 5 });
  T.go(6, { ch: 'E', w: 3 }).cp();
  T.go(2, { w: 5 }).turn('S').go(4, { down: 2 }).drop(1).go(4).cp().go(4).turn('W');
  T.go(3).cp().split({ len: 9, side: 1, out: 4, wMain: 1, wAlt: 3, bump: 2, bias: 0.5, name: 'žleb', mainCh: () => 'W' });
  T.go(3).cp().go(6, { down: 3 }).go(1).turn('S').go(5, { w: 3, down: 2 }).go(1, { w: 5 }).turn('E');
  T.go(2).cp().go(6, { w: 5, ch: '.' }).paint(-5, 0, -2, -1, 'S').paint(-5, 0, 1, 2, 'N');
  T.go(5, { down: 3 }).cp().go(3).drop(1.5).go(4).cp();
  T.go(1).turn('S').go(4, { down: 2 }).go(1).turn('W').go(4, { ch: 'W', w: 3 }).cp().go(4, { w: 5, down: 2 }).go(2).goal().go(5).wall(1);
  return T;
});

/* ===================================================================== */
/*  Preverjanje                                                          */
/* ===================================================================== */

const FORMS = ['speed', 'grip', 'mass'];
function marblesFor(r, neutral) {
  return Array.from({ length: 8 }, (_, i) => ({ id: 'm' + i, form: neutral ? {} : Object.fromEntries(FORMS.map(k => [k, r.range(-1, 1)])) }));
}

function verify(L, sims) {
  const wins = Array(8).fill(0), gridWins = Array(8).fill(0);
  let unfinished = 0, falls = 0, tMin = Infinity, tMax = 0, tSum = 0, lastMax = 0;
  const r = rng('verify:' + L.id);
  const t0 = Date.now();
  for (let k = 0; k < sims * 2; k++) {
    const neutral = k % 2 === 0;
    const R = createRace({ track: L, marbles: marblesFor(r, neutral), seed: 'v' + k });
    const slotOf = i => R.M[i].b && R.grid0?.[i];
    void slotOf;
    // startni slot = najbližje startno mesto ob startu
    const start = R.M.map(m => { let best = 0, bd = 1e9; L.grid.forEach((g, j) => { const d = (g[0] - m.b.x) ** 2 + (g[1] - m.b.z) ** 2; if (d < bd) { bd = d; best = j; } }); return best; });
    runRace(R);
    const w = R.order[0];
    if (neutral) wins[w]++;
    gridWins[start[w]]++;
    unfinished += R.M.filter(m => !m.finished).length;
    falls += R.M.reduce((s, m) => s + m.falls, 0);
    const t = R.M[w].finishT ?? 999;
    tMin = Math.min(tMin, t); tMax = Math.max(tMax, t); tSum += t;
    lastMax = Math.max(lastMax, ...R.M.map(m => m.finishT ?? 999));
  }
  const ms = (Date.now() - t0) / sims / 2;
  const maxWin = Math.max(...wins) / sims, maxGrid = Math.max(...gridWins) / sims / 2;
  const avg = tSum / sims / 2;
  const okA = unfinished === 0, okB = maxWin <= 0.35 && maxGrid <= 0.35, okC = avg >= L.target[0] && avg <= L.target[1];
  return { okA, okB, okC, unfinished, falls: falls / sims, maxWin, maxGrid, wins, gridWins, tMin, tMax, avg, lastMax, ms };
}

const out = [];
for (const { meta, fn } of TRACKS) {
  const L = build(fn(), meta);
  const errs = validateTrack(L);
  if (errs.length) { console.error(errs.join('\n')); process.exitCode = 1; }
  out.push(L);
}

if (DUMP) { dump(out[+DUMP - 1]); process.exit(0); }

const report = [];
for (const L of out) {
  const v = verify(L, SIMS);
  const line = `${L.id}: ${trackLength(L).toFixed(0)} m, ${L.size.join('×')}, zmagovalec ${v.avg.toFixed(1)} s (${v.tMin.toFixed(1)}–${v.tMax.toFixed(1)}), zadnji ≤ ${v.lastMax.toFixed(1)} s, `
    + `padcev ${v.falls.toFixed(1)}/dirko · (a) vsi v cilju: ${v.okA ? 'da' : 'NE (' + v.unfinished + ')'} · `
    + `(b) največ zmag slota: ${(v.maxWin * 100).toFixed(0)} % (barva), ${(v.maxGrid * 100).toFixed(0)} % (start) ${v.okB ? '✓' : '✗'} · `
    + `(c) ${L.target.join('–')} s ${v.okC ? '✓' : '✗'} · ${v.ms.toFixed(0)} ms/sim`;
  console.log(line);
  report.push({ id: L.id, ...v, line });
  if (process.argv.includes('-v')) console.log('   zmage po barvi', v.wins.join(' '), '· po startu', v.gridWins.join(' '));
  if (!v.okA || !v.okB || !v.okC) process.exitCode = 1;
}

if (!CHECK) {
  await mkdir(OUT, { recursive: true });
  const files = [];
  for (const L of out) {
    const f = L.id + '.json';
    await writeFile(new URL(f, OUT), JSON.stringify(L, null, 1).replace(/\n\s+(?=[\d\-\]])/g, ' ') + '\n');
    files.push(f);
  }
  await writeFile(new URL('index.json', OUT), JSON.stringify({ tracks: files }, null, 1) + '\n');
  console.log(`zapisano: ${files.join(', ')} (${SIMS} simulacij na progo)`);
}
