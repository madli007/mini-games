/* =====================================================================
   Generator prog za Hrčkovo dirko (brez npm odvisnosti). Želvica je skupna z Dirko frnikol (tools/lib/track-turtle.mjs).
     node tools/dirka-tracks.mjs            → zapiše games/dirka/tracks/*.json in index.json ter izpiše preverjanje
     node tools/dirka-tracks.mjs --check    → samo preverjanje (nič ne zapiše; izhod 1 ob napaki)
     node tools/dirka-tracks.mjs --dump=2   → izriše progo 2 v ASCII (map + pot)
     node tools/dirka-tracks.mjs --sims=40  → število dirk v načinu trkov na progo (privzeto 40)
     node tools/dirka-tracks.mjs --only=3   → samo proga 3 (brez zapisa)
     … -v                                   → mesta padcev
   Proge opišemo v absolutnih koordinatah sredinske črte (to), dolžine so v ploščicah.
   Preverjanje:
     (a) autopilot pride do cilja na vseh kombinacijah razcepov (brez trkov),
     (b) 8 botov z različnimi linijami v načinu trkov: vsi v cilju v razumnem času,
     (c) noben startni slot ne zmaga v več kot 30 % dirk enako dobrih botov,
     (d) čas autopilota je v ciljnem razponu 40–90 s, odseki proge se ne prekrivajo.
   ===================================================================== */
import { writeFile, mkdir } from 'node:fs/promises';
import { Track, build, dump, RAMP_UP } from './lib/track-turtle.mjs';
import { validateRaceTrack, geometry, raceWorld, raceLength } from '../games/dirka/track.js';
import { createRace, stepRace, STEP, RACE } from '../games/dirka/race.js';
import { botInput } from '../games/dirka/bots.js';
import { rng } from '../shared/util.js';
import { opravilo } from './lib/napredek.mjs';

opravilo('simulacija', 'Dirka: proge');   // napredek v Orodjarni

const ROOT = new URL('../', import.meta.url);
const OUT = new URL('games/dirka/tracks/', ROOT);
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').slice(k.length + 3);
const CHECK = process.argv.includes('--check'), VERB = process.argv.includes('-v');
const DUMP = +arg('dump') || 0, ONLY = +arg('only') || 0, SIMS = +arg('sims') || 40;
const TARGET = [40, 90];

/** Želvica z dodatki za dirkalne proge. */
class Race extends Track {
  /** Naprej do absolutne koordinate sredinske črte (x pri vožnji E/W, z pri N/S). */
  to(v, o = {}) { const n = this.dc ? (v - this.c) * this.dc : (v - this.r) * this.dr; if (n < 0) throw new Error(`to(${v}) je za hrbtom`); return this.go(n, o); }
  /** Zavoj v smeri dir in naprej do v; klančine se začnejo šele za zavojem. */
  bend(dir, v, o = {}) { this.turn(dir); if (o.down || o.up) this.go((this.w + 1) / 2); return this.to(v, o); }
  bump(f, s, power = 5, r = 0.36) { return this.addL('bumpers', f, s, { r, power, y: this.h }); }
  spin(f, s, r, speed) { return this.addL('spinners', f, s, { r, y: this.h + 0.02, speed }); }
  /** Kladivo s središčem (f, s), velikosti w×d v svetu; udari v smeri (df, ds). */
  hammer(f, s, size, dir, period, phase) {
    const [x, z] = this.wpt(f, s);
    (this.obj.hammers ||= []).push({ x: x - size / 2, z: z - size / 2, w: size, d: size, y: this.h, dir: this.ldir(...dir), period, phase });
    return this;
  }
  fan(f, s, dir, len, width, force, rhythm = {}) { return this.addL('fans', f, s, { dir: this.ldir(...dir), len, width, force, y: this.h + 0.4, ...rhythm }); }
  /** Razcep s tveganim skokom: glavna pot 3 ploščice brez ograje, sredi nje luknja z zaletno klančino. */
  jumpSplit(o) {
    const f0 = o.rampAt ?? 4, gap = o.gap ?? 2, up = RAMP_UP[this.dir];
    return this.split({ wMain: 3, wAlt: 3, risk: 'main', ...o, mainCh: f => (f === f0 ? up : f > f0 && f <= f0 + gap ? null : o.mainFill || '.') });
  }
  split(o) { super.split(o); Object.assign(this.splits.at(-1), { risk: o.risk || 'main' }); return this; }
  /** Krožna proga: pot se nadaljuje po začetku kroga (ploščice že obstajajo). */
  close(from) {
    const n = this.path.length;
    for (let k = 0; k <= from + 5; k++) { this.path.push([...this.path[k]]); this.widths.push(this.widths[k]); }
    this.finish = n + from; this.loopFrom = from;
    return this;
  }
}

const TRACKS = [];
const def = (meta, fn) => TRACKS.push({ meta, fn });

/* 1 — Vrtni spust: široka uvodna serpentina z ograjami, en skok-bližnjica */
def({ id: '01-vrtni-spust', name: 'Vrtni spust', look: 'garden', theme: 'vrt', kind: 'uvodna',
  desc: 'Široke serpentine skozi vrt. V tretji ravnini skok čez luknjo prihrani ovinek.' }, () => {
  const T = new Race({ w: 7 });
  T.at(-1, 0, 'E').wall(0).go(5).startGrid().cp();
  T.to(24, { down: 4 }).bump(-6, -2).bump(-6, 2).bump(-2, 0).cp();
  T.to(60).bend('S', 13, { down: 2 }).cp();
  T.bend('W', 46, { down: 2 }).to(36, { w: 5, rail: false }).to(30, { w: 7 }).spin(-2, 0, 2, 0.9).cp();
  T.to(6, { down: 3 }).bend('S', 26).cp();
  T.bend('E', 14).jumpSplit({ len: 13, side: 1, out: 6, bump: 3, bias: 0.6, name: 'skok čez luknjo' });
  T.to(46, { down: 3 }).cp().to(60).bend('S', 44, { down: 2 }).cp();
  T.bend('W', 50).funnel(4, 7, 3).go(6, { w: 3 }).funnel(3, 3, 7).cp();
  T.to(18, { down: 4 }).bump(-5, 1).bump(-8, -2).bump(-11, 2).to(6).goal().go(6).wall(1);
  return T;
});

/* 2 — Velika kuhinja: spirala navznoter, sklede, lepljiv sirup, žlica (vzmet) na razcepu */
def({ id: '02-velika-kuhinja', name: 'Velika kuhinja', look: 'kitchen', theme: 'kuhinja', kind: 'tehnična',
  desc: 'Spirala po kuhinjskem pultu: sklede, polit sirup in žlica, ki te vrže čez prepad.' }, () => {
  const T = new Race({ w: 7 });
  T.at(-1, 0, 'E').wall(0).go(5).startGrid().cp();
  T.to(26, { down: 3 }); T.addL('bowls', -4, 0, { r: 2.6, depth: 0.5 }); T.cp();
  T.to(46, { rail: false, w: 5 }).to(60, { w: 7 }).bend('S', 12, { down: 2 }).cp();
  T.to(26); T.paint(-9, -4, -3, 0, 'g'); T.paint(-3, 0, 0, 3, 'g');
  T.to(42, { down: 2 }).bend('W', 50).cp();
  T.split({ len: 12, side: -1, out: 6, wMain: 3, wAlt: 3, bump: 3, bias: 0.55, risk: 'main', name: 'žlica',
    mainCh: f => (f >= 5 && f <= 7 ? null : '.'),
    onMain: (t, f) => { if (f === 4) for (const s of [-1, 0, 1]) t.addL('springs', 0, s, { dir: t.ldir(1, 0), power: 9, up: 5.5 }); } });
  T.to(24).cp().to(10, { down: 3 }).to(4).bend('N', 28, { down: 1 }).cp();
  T.to(14, { w: 5, rail: false }).to(13, { w: 7 }).bend('E', 22).cp();
  T.spin(-3, 0, 2.2, -1).to(40, { down: 3 }).bend('S', 27).cp();
  T.bend('W', 24, { w: 7 }).goal().go(6).wall(1);
  return T;
});

/* 3 — Valjarna: navpične proge s trakovi, kladivi, stopnicami */
def({ id: '03-nocna-izmena', name: 'Nočna izmena', look: 'factory', theme: 'tovarna', kind: 'hitra',
  themeOver: { floor: '#c8ccd4', side: '#5a6070', edge: '#ffd23f', wall: '#8a92a8' },
  desc: 'Tekoči trakovi v obe smeri, kladiva v ritmu in stopnice valjarne. Izberi pravi pas.' }, () => {
  const T = new Race({ w: 7 });
  T.at(0, -1, 'S').wall(0).go(5).startGrid().cp();
  T.to(16, { down: 3 }).to(36); T.paint(-15, -2, -3, -1, 'S'); T.paint(-15, -2, 1, 3, 'N'); T.cp();
  T.to(52).bend('E', 13, { down: 2 }).cp().turn('N').to(40);
  T.hammer(-1, -2, 2, [0, 1], 3, 0).hammer(-4, 2, 2, [0, -1], 3, 0.5).cp();
  T.to(28, { w: 5, rail: false }).to(14, { w: 7, down: 3 }).to(0).bend('E', 31).cp();
  T.drop(1).turn('S').to(10).cp();
  T.split({ len: 14, side: 1, out: 6, wMain: 1, wAlt: 3, bump: 2, bias: 0.6, risk: 'main', name: 'ozki trak', mainCh: () => 'S' });
  T.to(38, { down: 2 }).cp().drop(1).to(52).bend('E', 45, { down: 2 }).cp();
  T.turn('N').to(40).funnel(4, 7, 3).go(5, { w: 3, ch: 'N' }).funnel(3, 3, 7).cp();
  T.bump(-1, -2).bump(-1, 2).to(8, { down: 3 }).bump(-5, 0).bump(-8, 2).bump(-8, -2).to(0).goal().go(6).wall(1);
  return T;
});

/* 4 — Ledeni greben: stopničasto po grebenu brez ograj, led, bočni veter */
def({ id: '04-ledeni-greben', name: 'Ledeni greben', look: 'ice', theme: 'led', kind: 'spolzka',
  desc: 'Greben brez ograj, led in bočni veter v sunkih. Kdor zavira prepozno, leti.' }, () => {
  const T = new Race({ w: 7 });
  T.at(-1, 0, 'E').wall(0).go(5).startGrid().cp();
  T.to(20, { down: 3 }).cp().to(34, { rail: false }).fan(-6, -4, [0, 1], 7, 4, 9, { period: 4, duty: 0.45, phase: 0 }).to(44).bend('S', 14, { down: 2 }).cp();
  T.to(30); T.paint(-11, -1, -3, 3, 'i'); T.bend('E', 54, { down: 1 }).cp();
  T.to(70, { rail: false, w: 5 }).to(80, { w: 7 }).bend('S', 38, { down: 2 }).cp();
  T.to(48).bend('W', 72).jumpSplit({ len: 13, side: -1, out: 6, bump: 3, bias: 0.5, name: 'ledena razpoka', mainFill: 'i' });
  T.to(46, { down: 2 }).cp().to(30, { rail: false }).fan(-7, 4, [0, -1], 7, 4, 9, { period: 4, duty: 0.45, phase: 0.5 });
  T.to(16).bend('S', 66, { down: 2 }).cp();
  T.bend('E', 28).to(38, { down: 2 }).cp().to(50); T.paint(-10, -5, -1, 1, 'i');
  T.jump(2, 1).go(6).to(74).goal().go(6).wall(1);
  return T;
});

/* 5 — Neonski krog: krožna proga (1 ali 2 kroga) */
def({ id: '05-neonski-krog', name: 'Neonski krog', look: 'neon', theme: 'neon', kind: 'krožna',
  desc: 'Krožna proga za en ali dva kroga: vzpon, dolga spustna ravnina in bližnjica po ozkem mostu.' }, () => {
  const T = new Race({ w: 7 });
  T.at(-1, 0, 'E').go(5).startGrid().go(3).cp();
  const from = T.cps.at(-1);
  T.to(28, { up: 3 }).to(46, { down: 2 }).bump(-5, 2).bump(-9, -2).bend('S', 13).cp();
  T.bend('W', 34, { up: 3 }).cp().to(24, { w: 5, rail: false }).to(22, { w: 7 }).bend('S', 27).cp();
  T.spin(-2, 0, 2, 1.1).bend('E', 34).split({ len: 13, side: 1, out: 6, wMain: 1, wAlt: 3, bump: 3, bias: 0.5, risk: 'main', name: 'ozki most' });
  T.to(62, { down: 4 }).bend('S', 44).cp().bend('W', 50).funnel(3, 7, 5).go(8, { w: 5, ch: 'W' }).funnel(2, 5, 7).cp();
  T.to(20).bump(-4, 1).bump(-7, -2).bump(-10, 2).to(4).cp().to(-10).bend('N', 28).cp();
  T.to(14, { w: 5, rail: false }).to(12, { w: 7 }).to(0).turn('E').to(-1);
  return T.close(from);
});

/* ===================================================================== */
/*  Preverjanje                                                          */
/* ===================================================================== */

/** Deli proge, ki so si preblizu, čeprav so po poti daleč narazen (prekrivanje ploščic ali sten). */
function overlaps(L) {
  const out = [], P = L.path, n = L.loop ? L.finish : P.length;
  const pts = P.slice(0, n).map((p, i) => ({ p, w: L.widths[i], s: i }));
  for (const s of L.splits) s.alt.forEach((p, k) => pts.push({ p, w: s.w, s: s.from + (s.to - s.from) * k / s.alt.length, alt: true }));
  for (let i = 0; i < pts.length; i++) for (let k = i + 1; k < pts.length; k++) {
    const a = pts[i], b = pts[k], gap = Math.abs(a.s - b.s);
    if (gap < 30 || (L.loop && n - gap < 30)) continue;
    const d = Math.max(Math.abs(a.p[0] - b.p[0]), Math.abs(a.p[1] - b.p[1]));
    if (d < (a.w + b.w) / 2 + 2.5) out.push(`${a.s.toFixed(0)}~${b.s.toFixed(0)} (${d})`);
  }
  return out;
}

/** Linije autopilota (bočni zamik); velja najhitrejša brez padca. */
const LANES = [0, 0.35, -0.35];

/** Ena dirka botov do konca. */
function simulate(L, { bots, key = null, lane = 0, collide = true, seed = '', laps = 1, max = 170 }) {
  const R = createRace({ track: L, roster: bots.map((bot, i) => ({ id: 'b' + i, bot, slot: i })), laps, collide, seed });
  const inputs = new Map(), falls = [];
  if (key != null) for (const c of R.cars) { c.key = key; c.lane = lane; }
  while (R.t < max && R.cars.some(c => c.finT == null)) {
    for (const c of R.cars) if (c.st === 'run') inputs.set(c.id, botInput(R, c));
    stepRace(R, inputs);
    for (const e of R.ev) if (e.type === 'fall') falls.push(`${R.G.T.id}@${R.cars[e.p].s.toFixed(0)}(${e.x},${e.z})`);
    R.ev.length = 0;
  }
  return { R, falls };
}

function verify(L) {
  const bad = [];
  const combos = 1 << L.splits.length, times = [];
  for (let k = 0; k < combos; k++) {
    const key = L.splits.map((_, j) => (k >> j) & 1).join('');
    const runs = LANES.map(lane => { const { R, falls } = simulate(L, { bots: [4], key, lane, collide: false }); return { key, lane, t: R.cars[0].finT, falls }; });
    const clean = runs.filter(x => x.t != null && !x.falls.length).sort((a, b) => a.t - b.t)[0];
    if (!clean) bad.push(`autopilot (pot ${key || '—'}) ne pride brez padca do cilja: ${runs.map(x => `${x.t?.toFixed(1) ?? 'obtiči'} ${x.falls.join(' ')}`).join(' | ')}`);
    times.push(clean || { key, lane: 0, t: null });
  }
  const wins = Array(8).fill(0), where = new Map();
  let unfinished = 0, nf = 0, last = 0, firstSum = 0, spread = 0;
  for (let k = 0; k < SIMS; k++) {
    const { R, falls } = simulate(L, { bots: Array(8).fill(1 + (k % 3)), seed: 'v' + k });
    const f = R.cars.filter(c => c.finT != null).sort((a, b) => a.finT - b.finT);
    unfinished += 8 - f.length; nf += falls.length;
    if (f.length) { wins[f[0].slot]++; firstSum += f[0].finT; last = Math.max(last, f.at(-1).finT); spread += f.at(-1).finT - f[0].finT; }
    for (const x of falls) { const q = x.replace(/.*@(\d+).*/, (_, m) => String(Math.round(m / 4) * 4)); where.set(q, (where.get(q) || 0) + 1); }
  }
  if (unfinished) bad.push(`${unfinished} botov ni v cilju`);
  const maxWin = Math.max(...wins) / SIMS;
  if (SIMS >= 40 && maxWin > 0.3) bad.push(`startno mesto ${wins.indexOf(Math.max(...wins)) + 1} zmaga v ${(maxWin * 100).toFixed(0)} %`);
  return { bad, times, unfinished, falls: nf / SIMS, wins, maxWin, last, first: firstSum / SIMS, spread: spread / SIMS, where };
}

const list = [];
for (const [i, { meta, fn }] of TRACKS.entries()) {
  if (ONLY && ONLY !== i + 1) continue;
  const T = fn();
  const L = build(T, { target: TARGET, ...meta });
  if (T.loopFrom != null) L.loop = { from: T.loopFrom };
  L.dev = { time: 1, lap: 1 };
  const fail = m => { console.error(m); process.exitCode = 1; };
  const errs = validateRaceTrack(L);
  if (errs.length) fail(errs.join('\n'));
  const ov = overlaps(L);
  if (ov.length) fail(`${L.id}: odseki se prekrivajo: ${ov.slice(0, 6).join(', ')} … (${ov.length})`);
  if (DUMP === i + 1) { dump(L); process.exit(0); }
  if (DUMP) continue;
  if (errs.length) continue;
  // čas autopilota: najhitrejša kombinacija poti; naslednji krog iz dirke v dveh krogih
  const v = verify(L);
  const best = v.times.filter(x => x.t != null).sort((a, b) => a.t - b.t)[0];
  L.dev.time = L.dev.lap = +(best?.t ?? 99).toFixed(2);
  if (L.loop && best) L.dev.lap = +(simulate(L, { bots: [4], key: best.key, lane: best.lane, collide: false, laps: 2 }).R.cars[0].finT - best.t).toFixed(2);
  if (!(L.dev.time >= TARGET[0] && L.dev.time <= TARGET[1])) v.bad.push(`čas autopilota ${L.dev.time} s ni v ${TARGET.join('–')} s`);
  const G = geometry(L, raceWorld(L));
  console.log(`${L.id}: ${raceLength(G).toFixed(0)} m, ${L.size.join('×')}, autopilot ${v.times.map(x => `${x.key || '—'}: ${x.t?.toFixed(1)} s`).join(', ')}${L.loop ? `, krog ${L.dev.lap} s` : ''}`
    + ` · 8 botov s trki: 1. ${v.first.toFixed(1)} s, razpon ${v.spread.toFixed(1)} s, zadnji ≤ ${v.last.toFixed(1)} s, padcev ${v.falls.toFixed(1)}/dirko, zmage po slotih ${v.wins.join(' ')}`
    + (v.bad.length ? `\n   ✗ ${v.bad.join('\n   ✗ ')}` : ' ✓'));
  if (VERB) console.log('   padci pri m:', [...v.where].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([m, n]) => `${m}:${n}`).join(' '));
  if (v.bad.length) process.exitCode = 1;
  list.push(L);
}

if (!CHECK && !ONLY && !DUMP) {
  if (process.exitCode) console.error('Napake — nič ni zapisano.');
  else {
    await mkdir(OUT, { recursive: true });
    for (const L of list) await writeFile(new URL(L.id + '.json', OUT), JSON.stringify(L, null, 1).replace(/\n\s+(?=[\d\-\]])/g, ' ') + '\n');
    await writeFile(new URL('index.json', OUT), JSON.stringify({ tracks: list.map(L => L.id + '.json') }, null, 1) + '\n');
    console.log(`zapisano: ${list.map(L => L.id).join(', ')}`);
  }
}
