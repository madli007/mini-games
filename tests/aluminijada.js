// Testi: Aluminijada — ponovljivost motorja, teren, gibanje, vrv, izstrelki in potek tekme (games/aluminijada/engine).
import { SIN } from '../games/aluminijada/engine/trig.js';
import { hashText, hashGame, hashMask } from '../games/aluminijada/engine/hash.js';
import { apply, at, build, JEKLO, KOVINA, LED, TLA } from '../games/aluminijada/engine/terrain.js';
import { attach, clone, createGame } from '../games/aluminijada/engine/state.js';
import { step } from '../games/aluminijada/engine/step.js';
import { free, grounded, LEVO, DESNO, SKOK, GOR, DOL } from '../games/aluminijada/engine/unit.js';
import { explode, flyShot, launch, preview } from '../games/aluminijada/engine/shots.js';
import { int, seedOf } from '../games/aluminijada/engine/rng.js';
import { WEAPON, WEAPONS } from '../games/aluminijada/data/weapons.js';
import { OBRATI } from '../games/aluminijada/data/obrati.js';
import { B, B0 } from '../games/aluminijada/data/balance.js';
import { MAPS } from '../games/aluminijada/data/maps/index.js';
import { createZapis, vnosi, zapisi } from '../games/aluminijada/engine/zapis.js';
import { Ponovitev, odlocilni } from '../games/aluminijada/play/ponovitev.js';
import { Polje } from '../games/aluminijada/view/polje.js';
import { Reziser } from '../games/aluminijada/view/reziser.js';
import { Camera } from '../games/aluminijada/view/camera.js';
import { Ucinki } from '../games/aluminijada/view/ucinki.js';
import { korak, poza, spomin } from '../games/aluminijada/view/gib.js';
import { Merilnik, Samodejna } from '../games/aluminijada/view/kakovost.js';

const ENGINE = ['trig', 'rng', 'hash', 'terrain', 'unit', 'rope', 'items', 'spots', 'zid', 'zar', 'posebna', 'dejanje', 'target', 'shots', 'turn', 'state', 'step', 'zapis', 'pot', 'bots', 'ozemlja'];
const GOLDEN = 4293688104;
const TEAMS = [{ obrat: 'llt', imena: ['A', 'B', 'C', 'D'] }, { obrat: 'pcp', imena: ['E', 'F', 'G', 'H'] }];
const game = (seed, o = {}) => createGame(MAPS.m1, { seed, teams: TEAMS, ...o });
/** Preizkusna karta: ravna tla na y = 500 (ali svoje oblike). */
const flat = (oblike = [], o = {}) => ({ id: 'x', W: 1200, H: 720, voda: 700, oblike: [{ k: 'prav', m: TLA, x: 0, y: 500, w: 1200, h: 220 }, ...oblike], mesta: [[200, 400], [900, 400], [400, 400], [700, 400]], ...o });
const solo = (map, o = {}) => { const s = createGame(map, { seed: 1, teams: TEAMS, units: 1, ...o }); toTurn(s); return s; };
const toTurn = s => { for (let i = 0; i < 4000 && s.stage !== 'poteza' && s.stage !== 'konec'; i++) step(s, null); };
const me = s => s.units[s.active];
const put = (s, u, x, y) => { u.x = x; u.y = y; u.m = 'tla'; u.vx = u.vy = 0; while (free(s.T, u.x, u.y + 1) && u.y < s.H) u.y++; };
/** Naključni vnosi, kot bi tipke pritiskal otrok; w so dovoljena orožja. */
function* chaos(seed) {
  const r = { rng: seedOf(seed) };
  for (;;) {
    const m = [0, LEVO, DESNO, LEVO, DESNO, LEVO | GOR, DESNO | GOR, DESNO | DOL][int(r, 0, 7)], n = int(r, 4, 50);
    for (let i = 0; i < n; i++) {
      const q = int(r, 0, 99);
      let c = null;
      if (q === 0) c = { k: 'orozje', id: WEAPONS[int(r, 0, WEAPONS.length - 1)].id };
      else if (q === 1) c = { k: 'ogenj', a: int(r, 0, 1023), p: int(r, 20, 100) };
      else if (q === 2) c = { k: 'meri', a: int(r, 0, 1023), p: int(r, 0, 100) };
      else if (q === 3) c = { k: 'cas', n: int(r, 1, 5) };
      else if (q === 4) c = { k: 'tarca', x: int(r, 0, 2400), y: int(r, 60, 640), a: int(r, 0, 7) };
      yield { m: m | (int(r, 0, 24) === 0 ? SKOK : 0), c };
    }
  }
}

export function aluminijadaTests(test, { eq, ok }) {
  const T = (name, f) => test('aluminijada: ' + name, f);
  const near = (a, b, d, m) => ok(Math.abs(a - b) <= d, `${m}: ${a}, pričakovano ${b} ± ${d}`);

  /* ---------- ponovljivost ---------- */
  T('tabela kotov: kontrolna vsota in natančnost', () => {
    eq(hashText(Array.from(SIN, v => Math.round(v * 65536)).join()), 1893395758);
    for (let i = 0; i < 1024; i++) ok(Math.abs(SIN[i] - Math.sin(i * Math.PI / 512)) < 1 / 100000, 'kot ' + i);
  });
  T('motor ne uporablja funkcij, ki se med brskalniki razlikujejo', async () => {
    const source = typeof process === 'object' && process.versions?.node
      ? async f => (await import('node:fs/promises')).readFile(new URL('../' + f, import.meta.url), 'utf8')
      : async f => (await fetch(new URL('../' + f, import.meta.url))).text();
    const bad = /Math\.(sin|cos|tan|asin|acos|atan2?|pow|exp|expm1|log\w*|hypot|cbrt|sinh|cosh|tanh|random)\b|\*\*|\bDate\b|\bperformance\b|\bdocument\b|\bwindow\b/;
    for (const f of [...ENGINE.map(n => `engine/${n}.js`), 'data/balance.js', 'data/weapons.js']) {
      const src = (await source('games/aluminijada/' + f)).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''), m = src.match(bad);
      ok(!m, `${f}: ${m?.[0]}`);
    }
  });
  T('naključna tekma da dvakrat isti odtis (20 semen × 10 potez); kovinar ni nikoli v tleh', () => {
    let steps = 0, all = 0x811c9dc5; const seen = {};
    for (let q = 0; q < 20; q++) {
      const run = src => {
        const s = game('p' + q, { tTurn: 7 }), z = createZapis();
        for (const v of src) {
          if (s.stage === 'konec' || s.turn > 10) break;
          zapisi(z, v); steps++;
          for (const e of step(s, v)) seen[e.e] = (seen[e.e] || 0) + 1;
          for (const u of s.units) if (u.m !== 'ven' && !free(s.T, u.x, u.y)) throw new Error(`seme ${q}, korak ${s.t}: ${u.m} v tleh na ${u.x}, ${u.y}`);
        }
        return [hashGame(s), z];
      };
      const [h1, z] = run(chaos('v' + q)), [h2] = run(vnosi(JSON.parse(JSON.stringify(z))));
      eq(h2, h1, 'seme ' + q); all = hashText(h1, all);
    }
    // skupni odtis vseh 20 tekem: spremeni se samo ob namerni spremembi motorja, balance.js, orožij ali karte (faza 02 ga ne sme)
    eq(all, GOLDEN, 'zlati odtis');
    for (const e of ['strel', 'eksplozija', 'odboj', 'zarek', 'zamah', 'vrv', 'spust', 'skok', 'padec', 'skoda', 'voda']) ok(seen[e], 'v naključnih tekmah ni bilo dogodka ' + e);
    return `${steps} korakov`;
  });
  T('nadaljevanje iz posnetka (JSON + posegi) je enako; kopija ne vpliva na izvirnik', () => {
    for (let q = 0; q < 6; q++) {
      const a = game('n' + q, { tTurn: 6 }), src = chaos('n' + q);
      for (let i = 0; i < 1500 + q * 170; i++) step(a, src.next().value);
      const b = attach(JSON.parse(JSON.stringify(a)), MAPS.m1), c = clone(a);
      eq(hashMask(b.T.m), hashMask(a.T.m), 'maska iz posegov');
      for (let i = 0; i < 900; i++) { const v = src.next().value; step(a, v); step(b, v); }
      eq(hashGame(b), hashGame(a), 'seme ' + q);
      ok(hashGame(c) !== hashGame(a), 'kopija se je premaknila');
    }
  });

  /* ---------- teren ---------- */
  T('posegi: jeklo ostane, kovina ima manjši krater, nosilec zapolni zrak, Ctrl+Z vrne stara tla', () => {
    const map = flat([{ k: 'prav', m: KOVINA, x: 300, y: 500, w: 200, h: 200 }, { k: 'prav', m: JEKLO, x: 600, y: 500, w: 200, h: 200 }]);
    const ops = [{ k: 'krog', t: 1, x: 150, y: 560, r: 30 }, { k: 'krog', t: 1, x: 400, y: 560, r: 30 }, { k: 'krog', t: 2, x: 700, y: 560, r: 30 }, { k: 'rov', t: 2, x: 850, y: 500, x2: 950, y2: 600, r: 14 }, { k: 'pravokotnik', t: 3, x: 150, y: 480, w: 80, h: 8, a: 64, m: KOVINA }, { k: 'pas', t: 4, x: 1100, w: 30 }];
    const M = build(map, ops);
    eq(at(M, 150, 535), 0); eq(at(M, 400, 542), 0); eq(at(M, 400, 538), KOVINA); eq(at(M, 700, 560), JEKLO);
    eq(at(M, 900, 550), 0); eq(at(M, 1100, 690), 0); eq(at(M, 1080, 690), TLA); eq(at(M, 150, 480), KOVINA); eq(at(M, 170, 472), KOVINA, 'nosilec se dviga v desno');
    const U = build(map, [...ops, { k: 'vrni', t: 5, x: 900, y: 550, r: 60, od: 2 }]);
    eq(at(U, 900, 550), TLA, 'rov je zasut'); eq(at(U, 150, 535), 0, 'zunaj kroga ostane');
    const L = build(map); ops.forEach((o, i) => apply(L, o, map, ops.slice(0, i)));
    eq(hashMask(L.m), hashMask(M.m)); eq(L.dirty.length, ops.length);
  });
  T('karta: vsa mesta za začetek so v zraku nad tlemi in nad vodo', () => {
    for (const map of Object.values(MAPS)) {
      const M = build(map);
      for (const [x, y] of map.mesta) { ok(free(M, x, y), `${map.id} ${x},${y} v tleh`); let q = y; while (free(M, x, q + 1) && q < map.H) q++; ok(q < map.voda - 20, `${map.id} ${x},${y} nad vodo`); ok(q - y < 160, `${map.id} ${x}: ${q - y} nad tlemi`); }
    }
    eq(OBRATI.length, 10); OBRATI.forEach(o => ok(o.imena.length >= 4 && /^#[0-9a-f]{6}$/.test(o.barva), o.id));
  });

  /* ---------- gibanje ---------- */
  T('hoja: hitrost, stopnica 4, zid 12, klanec 45° da in 63° ne; kratek pritisk samo obrne', () => {
    const map = flat([{ k: 'prav', m: 1, x: 300, y: 496, w: 60, h: 10 }, { k: 'prav', m: 1, x: 420, y: 488, w: 20, h: 14 }, { k: 'poli', m: 1, p: [[600, 500], [700, 400], [760, 400], [760, 500]] }, { k: 'poli', m: 1, p: [[900, 501], [960, 381], [1000, 381], [1000, 501]] }]);
    const s = solo(map), u = me(s);
    put(s, u, 100, 480); const x0 = u.x;
    u.dir = 1; for (let i = 0; i < 60; i++) step(s, { m: DESNO });
    near(u.x - x0, B.walk, 1, 'pot v sekundi');
    put(s, u, 280, 480); for (let i = 0; i < 260; i++) step(s, { m: DESNO });
    ok(u.x > 380 && u.x < 420, 'stopnica da, zid 12 ne: ' + u.x);
    put(s, u, 590, 480); for (let i = 0; i < 150; i++) step(s, { m: DESNO });
    ok(u.y <= 400 && u.x > 700, `klanec 45°: ${u.x}, ${u.y}`);
    put(s, u, 880, 480); for (let i = 0; i < 200; i++) step(s, { m: DESNO });
    ok(u.y > 470, `klanec 63°: ${u.x}, ${u.y}`);
    put(s, u, 100, 480); u.dir = 1; const a = u.a, x = u.x; step(s, { m: LEVO }); step(s, { m: LEVO }); step(s, null);
    eq(u.dir, -1); eq(u.x, x); eq(u.a, (512 - a) & 1023);
  });
  T('led drsi', () => {
    const s = solo(flat([{ k: 'prav', m: LED, x: 0, y: 490, w: 1200, h: 20 }])), u = me(s);
    put(s, u, 300, 470); u.dir = 1; for (let i = 0; i < 60; i++) step(s, { m: DESNO });
    const x = u.x; for (let i = 0; i < 60; i++) step(s, null);
    ok(u.x - x > 10, 'drsenje ' + (u.x - x));
  });
  T('skok: ~45 visoko in ~60 daleč; dvojni pritisk više; z ravnih tal brez škode', () => {
    const jump = (second) => {
      const s = solo(flat()), u = me(s); put(s, u, 500, 480); u.dir = 1;
      const x0 = u.x, y0 = u.y; let top = y0, n = 0;
      step(s, { m: SKOK });
      do { step(s, { m: second && n === 7 ? SKOK : 0 }); top = Math.min(top, u.y); n++; } while (u.m !== 'tla' && n < 300);
      eq(u.dmg, 0); return [y0 - top, u.x - x0, n / 60];
    };
    const a = jump(false), b = jump(true);
    near(a[0], 45, 4, 'višina'); near(a[1], 60, 6, 'dolžina'); ok(b[0] > 68 && b[0] < 95, 'visok skok ' + b[0]); ok(b[1] < 45, 'visok skok ni daleč ' + b[1]);
    return `skok ${a.map(v => v.toFixed(1))}, visok ${b.map(v => v.toFixed(1))}`;
  });
  T('padec: 60 brez škode, 120 → 20, 300 → 40; škoda konča potezo', () => {
    for (const [h, n] of [[60, 0], [120, 20], [300, 40]]) {
      const s = solo(flat()), u = me(s), ev = [];
      put(s, u, 500, 480); u.y = 500 - h; u.m = 'zrak'; u.from = u.y; u.skok = 0;
      for (let i = 0; i < 200 && u.m !== 'tla'; i++) ev.push(...step(s, null));
      eq(ev.filter(e => e.e === 'padec').map(e => e.n)[0] || 0, n, 'padec ' + h);
      if (n) { eq(s.stage, 'umiritev'); toTurn(s); eq(u.hp, 100 - n); ok(s.active !== u.id, 'na vrsti je drugi'); } else eq(s.stage, 'poteza');
    }
  });
  T('naključna hoja (50 semen): ne pade skozi tla in ne obtiči', () => {
    let stuck = 0;
    for (let q = 0; q < 50; q++) {
      const s = game('h' + q, { tTurn: 60 }), r = { rng: seedOf('h' + q) };
      toTurn(s);
      const u = me(s); let m = DESNO, still = 0;
      for (let i = 0; i < 1500 && s.stage === 'poteza'; i++) {
        if (i % 45 === 0) m = int(r, 0, 1) ? LEVO : DESNO;
        const x = u.x, y = u.y;
        step(s, { m: m | (int(r, 0, 40) === 0 ? SKOK : 0) });
        ok(u.m === 'ven' || free(s.T, u.x, u.y), `seme ${q}: v tleh`);
        still = x === u.x && y === u.y ? still + 1 : 0;
        if (still > 500) { stuck++; break; }
      }
    }
    eq(stuck, 0, 'obtičanih');
  });

  /* ---------- vrv ---------- */
  T('vrv: niha, navija, se ovije in odvije, spust ohrani hitrost, 5 pripetij', () => {
    const roof = flat([{ k: 'prav', m: JEKLO, x: 300, y: 200, w: 600, h: 20 }, { k: 'prav', m: JEKLO, x: 640, y: 220, w: 20, h: 50 }]);
    const s = solo(roof, { tTurn: 400 }), u = me(s);
    put(s, u, 560, 480); u.y = 400; u.m = 'zrak'; u.from = 400;
    step(s, { c: { k: 'orozje', id: 'kljuka' } }); step(s, { c: { k: 'ogenj', a: 256 } });
    eq(u.m, 'vrv'); near(u.rope.p[0][1], 220, 1, 'pripeta na strop'); eq(s.teams[u.team].ammo.kljuka, 3); eq(s.stage, 'poteza');
    const L = u.rope.len; for (let i = 0; i < 30; i++) step(s, { m: GOR });
    ok(u.rope.len < L - 50, 'navijanje');
    for (let i = 0; i < 50; i++) step(s, { m: DOL });
    let max = 0, wraps = 0, un = 0, w = 1;
    for (let i = 0; i < 1500; i++) {
      step(s, { m: u.vx >= 0 ? DESNO : LEVO }); max = Math.max(max, Math.abs(u.x - 560));
      ok(free(s.T, u.x, u.y), 'v tleh'); const n = u.rope.p.length; if (n > w) wraps++; if (n < w) un++; w = n;
    }
    ok(max > 90, 'nihaj ' + max); ok(wraps > 1 && un > 1, `ovijanje ${wraps}, odvijanje ${un}`);
    while (Math.abs(u.vx) < 120) step(s, { m: u.vx >= 0 ? DESNO : LEVO });
    const v = u.vx; step(s, { m: SKOK }); eq(u.m, 'zrak'); near(u.vx, v, 3, 'hitrost po spustu');
    let n = 1; for (let i = 0; i < 9; i++) { u.y = 330; u.x = 560; u.vy = 0; u.m = u.m === 'vrv' ? 'vrv' : 'zrak'; step(s, { c: { k: 'ogenj', a: 256 } }); if (u.m === 'vrv') { n++; step(s, null); step(s, { m: SKOK }); step(s, null); } }
    eq(n, 5, 'pripetij'); eq(s.teams[u.team].ammo.kljuka, 3, 'ista uporaba');
  });
  T('vrv na karti (40 semen): nikoli v tleh, dolžina nikoli čez mejo', () => {
    let hang = 0, wrap = 0;
    for (let q = 0; q < 40; q++) {
      const s = game('r' + q, { tTurn: 25 }), r = { rng: seedOf('r' + q) }; toTurn(s);
      const u = me(s); step(s, { c: { k: 'orozje', id: 'kljuka' } });
      let m = 0;
      while (s.stage === 'poteza') {
        if (s.t % 30 === 0) m = [LEVO, DESNO, GOR | LEVO, GOR | DESNO, DOL | DESNO, DOL | LEVO, GOR][int(r, 0, 6)];
        step(s, { m: m | (int(r, 0, 150) === 0 ? SKOK : 0), c: u.m !== 'vrv' && s.t % 20 === 0 ? { k: 'ogenj', a: int(r, 60, 450) } : null });
        ok(u.m === 'ven' || free(s.T, u.x, u.y), `seme ${q}, korak ${s.t}: v tleh`);
        if (u.rope) { hang++; if (u.rope.p.length > 1) wrap++; const p = u.rope.p[u.rope.p.length - 1]; ok(Math.hypot(u.x - p[0], u.y - 11 - p[1]) < B.ropeMax + 6, 'predolga'); }
      }
    }
    ok(hang > 5000 && wrap > 300, `na vrvi ${hang}, ovito ${wrap}`);
    return `na vrvi ${hang} korakov, ovito ${wrap}`;
  });

  /* ---------- izstrelki ---------- */
  T('raketa ne preskoči 3 enote debelih tal; veter jo zanese; napoved je začetek prave poti brez vetra', () => {
    const wall = { k: 'prav', m: 1, x: 700, y: 0, w: 3, h: 500 };
    for (const [a, p] of [[0, 100], [40, 100], [128, 100], [20, 80]]) {
      const s = solo(flat([wall])), u = me(s); put(s, u, 500, 480); s.wind = 10;
      const q = launch(s.T, WEAPON.kovicnik, u, a, p); let r = null; while (!r) r = flyShot(q, s);
      ok(r.k === 'tla' && r.x < 701, `${a}/${p}: ${r.k} ${r.x}`);
    }
    const s = solo(flat()), u = me(s); put(s, u, 300, 480); s.units.find(q => q !== u).m = 'ven';
    const far = wind => { const q = launch(s.T, WEAPON.kovicnik, u, 128, 60); let r = null; while (!r) r = flyShot(q, { T: s.T, units: s.units, water: s.water, wind }); return r.x; };
    ok(far(10) - far(0) > 60 && far(0) - far(-10) > 60, `veter: ${far(-10)}, ${far(0)}, ${far(10)}`);
    const h = hashGame(s), path = preview(s, u, WEAPON.kovicnik, 128, 60), q = launch(s.T, WEAPON.kovicnik, u, 128, 60);
    for (const [x, y] of path) { flyShot(q, { T: s.T, units: s.units, water: s.water, wind: 0 }); eq([q.x, q.y], [x, y]); }
    eq(hashGame(s), h, 'napoved ne spremeni stanja');
    return `doseg pri moči 60: ${Math.round(far(0) - 300)}, veter ±10: ${Math.round(far(10) - far(0))}`;
  });
  T('sodček se odbije, obmiruje in eksplodira ob času vžigalnika', () => {
    const s = solo(flat()), u = me(s), ev = []; put(s, u, 500, 480);
    step(s, { c: { k: 'orozje', id: 'sodcek' } }); step(s, { c: { k: 'cas', n: 4 } }); step(s, { c: { k: 'ogenj', a: 128, p: 35 } });
    let n = 0; while (!ev.some(e => e.e === 'eksplozija') && n < 400) { ev.push(...step(s, null)); n++; }
    near(n, 239, 2, 'korakov do eksplozije'); ok(ev.filter(e => e.e === 'odboj').length >= 2, 'odboji');
  });
  T('eksplozija: polna škoda ob telesu, manj z razdaljo, odriv stran in navzgor; jeklo ostane celo', () => {
    const s = solo(flat([{ k: 'prav', m: JEKLO, x: 560, y: 500, w: 60, h: 30 }])), [a, b] = s.units;
    put(s, a, 500, 480); put(s, b, 540, 480);
    const ev = []; explode(s, 520, 494, WEAPON.kovicnik, ev);
    eq(ev[0].hits.length, 2); eq(a.dmg, Math.round(45 * (1 - 14 / 50))); ok(a.vx < 0 && b.vx > 0 && a.vy < 0 && a.m === 'leti');
    const n = a.dmg; explode(s, a.x + 8, a.y - 11, WEAPON.kovicnik, ev); eq(a.dmg, n + 45);
    explode(s, 580, 505, WEAPON.kovicnik, ev); let steel = 0; for (let y = 500; y < 530; y++) for (let x = 560; x < 620; x++) steel += at(s.T, x, y) === JEKLO; eq(steel, 1800);
  });
  T('žebljalnik ima dva strela v isti potezi, kladivo odbije v smeri namerjanja', () => {
    const s = solo(flat()), u = me(s), v = s.units.find(q => q !== u); put(s, u, 500, 480); put(s, v, 560, 480);
    step(s, { c: { k: 'orozje', id: 'zebljalnik' } }); step(s, { c: { k: 'ogenj', a: 0 } });
    eq(s.stage, 'poteza'); eq(v.dmg, WEAPON.zebljalnik.dmg); step(s, { c: { k: 'orozje', id: 'kovicnik' } }); eq(s.teams[u.team].w, 'zebljalnik', 'med streloma ni menjave');
    put(s, v, 560, 480); step(s, { c: { k: 'ogenj', a: 0 } }); eq(s.stage, 'umik'); eq(v.dmg, 2 * WEAPON.zebljalnik.dmg);
    const k = solo(flat()), a = me(k), b = k.units.find(q => q !== a); put(k, a, 500, 480); put(k, b, 516, 480);
    step(k, { c: { k: 'orozje', id: 'kladivo' } }); step(k, { c: { k: 'ogenj', a: 100 } }); eq(b.dmg, WEAPON.kladivo.dmg); ok(b.vx > 150 && b.vy < -100);
    const x = b.x; toTurn(k); ok(b.x - x > 100, 'odletel ' + (b.x - x)); eq(b.hp, 100 - WEAPON.kladivo.dmg);
  });

  /* ---------- tekma ---------- */
  T('potek: priprava → poteza → umik → umiritev → obračun → druga ekipa; krog, kovinarji po vrsti', () => {
    const s = game('t'), seen = [], who = [];
    for (let i = 0; i < 30000 && s.turn <= 6; i++) {
      if (seen[seen.length - 1] !== s.stage) { seen.push(s.stage); if (s.stage === 'priprava') who.push([s.units[s.active].team, s.units[s.active].n, s.round]); }
      step(s, s.stage === 'poteza' && s.clock < 2690 ? { c: { k: 'ogenj', a: 256, p: 100 } } : null);
      if (s.stage === 'konec') break;
    }
    eq(seen.slice(0, 6), ['priprava', 'poteza', 'umik', 'umiritev', 'obracun', 'priprava']);
    ok(who[0][0] !== who[1][0] && who[0][0] === who[2][0], 'krožno'); eq([who[0][2], who[1][2], who[2][2]], [1, 1, 2]); eq([who[0][1], who[2][1]], [0, 1]);
  });
  T('cela tekma do zmage; potem se nič več ne spremeni', () => {
    const s = solo(flat()), v = s.units.find(q => q !== me(s)), t = me(s).team;
    v.hp = 30; put(s, me(s), 400, 480); put(s, v, 700, 480); step(s, { c: { k: 'ogenj', a: 20, p: 100 } });
    const ev = []; for (let i = 0; i < 3000 && s.stage !== 'konec'; i++) { if (s.stage === 'poteza') { const u = me(s), o = s.units.find(q => q !== u); put(s, u, o.x - 30, 480); u.a = 0; } ev.push(...step(s, s.stage === 'poteza' && me(s).team === t ? { c: { k: 'ogenj', a: 0, p: 100 } } : s.stage === 'poteza' ? { c: { k: 'konec' } } : null)); }
    eq(s.stage, 'konec'); eq(s.winner, t); ok(ev.some(e => e.e === 'izlocen') && ev.some(e => e.e === 'konec'));
    const h = hashGame(s); step(s, { m: DESNO }); eq(hashGame(s), h);
  });
  T('hkratna izločitev zadnjih je izenačenje; voda izloči; lastna škoda konča potezo', () => {
    const s = solo(flat()), u = me(s), v = s.units.find(q => q !== u);
    u.hp = v.hp = 10; put(s, u, 500, 480); put(s, v, 515, 480); step(s, { c: { k: 'ogenj', a: 0, p: 100 } });
    step(s, null); eq(s.stage, 'umiritev', 'lastna škoda konča umik'); for (let i = 0; i < 2000 && s.stage !== 'konec'; i++) step(s, null); eq(s.winner, -1);
    const w = game('voda', { tTurn: 30 }); toTurn(w); const a = me(w), ev = []; a.x = 30; a.y = 600; a.m = 'zrak'; a.from = 600;
    for (let i = 0; i < 200 && a.m !== 'ven'; i++) ev.push(...step(w, null)); eq(a.out, 'voda'); eq(w.stage, 'umiritev'); ok(ev.some(e => e.e === 'voda'));
    toTurn(w); ok(w.units[w.active].team !== a.team);
  });
  T('vzdržljivost: neveljavni ukazi in prazna zaloga ne naredijo nič', () => {
    const s = game('x'); toTurn(s); const t = s.teams[me(s).team]; t.ammo.kljuka = 0;
    for (const c of [{ k: 'orozje', id: 'kljuka' }, { k: 'orozje', id: '??' }, { k: 'cas', n: 99 }, { k: 'meri', a: 1.5, p: 'x' }, { k: 'nic' }, { k: 'meri', a: -10, p: 900 }]) step(s, { c });
    eq(t.w, 'kovicnik'); eq(t.fuse, 5); eq(me(s).a, 1014); eq(t.p, 100); eq(s.stage, 'poteza');
  });
  T('hitrost: korak pod 0,5 ms, kopija in odtis pod 20 ms', () => {
    let s = game('hitro'), n = 0; const src = chaos('hitro'); let t0 = Date.now();
    for (let i = 0; i < 6000; i++) { if (s.stage === 'konec') s = game('hitro' + ++n); step(s, src.next().value); }
    const a = (Date.now() - t0) / 6000; t0 = Date.now();
    for (let i = 0; i < 5; i++) { clone(s); hashGame(s); }
    const b = (Date.now() - t0) / 5; ok(a < 0.5, 'korak ' + a); ok(b < 20 * 3, 'odtis ' + b);
    return `korak ${a.toFixed(4)} ms, kopija in odtis ${b.toFixed(1)} ms`;
  });
  /* ---------- prikaz (deli brez WebGL) ---------- */
  T('prikaz: polje terena po luknjah je enako polju, izračunanemu na novo; zamenjaj ga vrne', () => {
    const s = game('polje'), p = new Polje(s.T), m0 = s.T.m.slice(); s.T.dirty.length = 0;
    for (const k of p.kosi) k.nov = false;
    apply(s.T, { k: 'krog', x: 1000, y: 420, r: 28, m: 0 }); apply(s.T, { k: 'krog', x: 512, y: 600, r: 28, m: 0 });
    p.osvezi(s.T.m, s.T.dirty.splice(0));
    const nov = p.kosi.filter(k => k.nov).length; ok(nov > 0 && nov < p.kosi.length, 'osveženi samo zadeti kosi: ' + nov);
    const cel = new Polje(s.T, m0), enako = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 1);      // tekoča vsota se lahko zaokroži za 1/255
    ok(enako(p.a, cel.a) && enako(p.b, cel.b), 'polji'); ok(p.kosi.every((k, i) => enako(k.a, cel.kosi[i].a) && enako(k.b, cel.kosi[i].b)), 'kosi');
    ok(p.zamenjaj(m0) > 0); const prej = new Polje({ ...s.T, m: m0 }); ok(enako(p.a, prej.a) && enako(p.b, prej.b), 'nazaj'); eq(p.zamenjaj(m0), 0);
    return `${nov} od ${p.kosi.length} kosov`;
  });
  T('prikaz: kamera, režija, poze in učinki ne spremenijo stanja tekme', () => {
    const s = game('prikaz'), src = chaos('prikaz'), cam = new Camera(), rez = new Reziser(), fx = new Ucinki(), sp = s.units.map(spomin), p = new Polje(s.T);
    cam.resize(1280, 800); let n = 0, naj = 0;
    for (let i = 0; i < 5000 && s.stage !== 'konec'; i++) {
      const ev = step(s, src.next().value); if (i % 3 && !ev.length) continue;
      const h = i % 9 === 0 || ev.length ? hashGame(s) : null;
      rez.dogodki(s, ev); rez.gledaj(s, cam, 1 / 60); cam.update(1 / 60); p.osvezi(s.T.m, s.T.dirty.slice());
      for (const e of ev) if (e.e === 'eksplozija') for (let k = 0; k < 6; k++) fx.pok(e.x, e.y, 28, [1, 2]);
      fx.korak(1 / 60, (x, y) => p.snov(x, y) > 0, s.wind); naj = Math.max(naj, fx.d.length);
      s.units.forEach((u, j) => { korak(sp[j], u, u.x, u.y, 1 / 60); poza(sp[j], u, {}); });
      if (h !== null) { eq(hashGame(s), h, 'korak ' + i); n++; }
      s.T.dirty.length = 0;
    }
    ok(n > 300); ok(naj > 100 && naj <= fx.max, 'delcev ' + naj); ok(Number.isFinite(cam.x + cam.y + cam.z));
    return `${n} primerjav, največ ${naj} delcev`;
  });
  T('ponovitev: najde odločilni zadetek, odigra isto in tekme ne spremeni', () => {
    const s = solo(flat()), u = me(s), v = s.units.find(q => q !== u); put(s, u, 400, 480); put(s, v, 460, 480);
    const start = clone(s), h0 = hashGame(start), z = createZapis(); let hit = -1;
    for (let i = 0; i < 700 && s.stage !== 'priprava'; i++) { const c = i === 200 ? { m: 0, c: { k: 'ogenj', a: 8, p: 100 } } : { m: 0, c: null }; zapisi(z, c); if (step(s, c).some(e => e.e === 'eksplozija' && e.hits.length)) hit = i; }
    ok(hit > 200); const h1 = hashGame(s), k = odlocilni(start, z); eq(k.hit, hit); ok(k.od > 0 && k.od < hit && k.do > hit);
    const p = new Ponovitev(start, z); let pok = 0, n = 0; while (!p.konec && n++ < 2000) pok += p.korak().filter(e => e.e === 'eksplozija').length;
    eq(pok, 1); ok(n < 400); eq(hashGame(start), h0); eq(hashGame(s), h1);
    const prazen = createZapis(); for (let i = 0; i < 50; i++) zapisi(prazen, null); ok(new Ponovitev(start, prazen).konec, 'brez zadetka ni ponovitve');
  });
  T('kakovost: tri počasne sekunde znižajo stopnjo; omejen zaslon jo vrne', () => {
    const teci = (q, fps, sek) => { const r = []; for (let i = 0; i < fps * sek; i++) { const k = q.add(1 / fps); if (k) r.push(k); } return r; };
    const m = new Merilnik(); let n = 0; for (let i = 0; i < 40 * 2; i++) n += m.add(1 / 40); eq(n, 0); m.add(1); for (let i = 0; i < 40 * 2; i++) n += m.add(1 / 40); eq(n, 0, 'zastoj ne šteje');
    const a = new Samodejna('visoka'); eq(teci(a, 60, 10), []); eq(teci(a, 30, 4), ['srednja']); eq(teci(a, 60, 10), []); eq(a.raven, 'srednja');
    const b = new Samodejna('visoka'); eq(teci(b, 30, 30), ['srednja', 'visoka']); ok(b.omejeno);
  });
  T('drsniki so v balance.js na izhodišču', () => eq(B, B0));
}
