/* =====================================================================
   Testi igre Alu obramba, 2. del (prompts/82-alu-obramba-svetovi.md): novi tereni, šef, nadgradnje,
   Nadurno delo, Preživetje, mini-igre, uganke, ekonomija. Registrira jih tests/tests.js.
   ===================================================================== */
import { B, steps } from '../games/alu-obramba/balance.js';
import { UNITS, UNIT_IDS, CAMP_IDS, UP_IDS } from '../games/alu-obramba/units.js';
import { createState, step, hashState, addUnit, addEnemy, addDrop, unitAt, baseAt, canPlaceAt, survived, nextRound, fogEdge, fogged, bossPhase } from '../games/alu-obramba/sim.js';
import { validateLevel, allowedUnits } from '../games/alu-obramba/level.js';
import { resultOf, starsOf } from '../games/alu-obramba/score.js';
import { dailyLevel, MODS, MOD_FROM } from '../games/alu-obramba/daily.js';
import { createAutopilot } from '../games/alu-obramba/autopilot.js';
import { overtimeLevel, survivalLevel, miniLevel, MINIS, MINI_IDS, SURV_WORLDS, packRun, unpackRun, cleanRun } from '../games/alu-obramba/modes.js';
import { CRATES, REVERSE, solveCrates, solveReverse, crateEndless, reverseEndless } from '../games/alu-obramba/puzzles.js';
import { makeView } from '../games/alu-obramba/render/view.js';
import { hintFor } from '../games/alu-obramba/hints.js';
import * as P from '../games/alu-obramba/progress.js';

const lab = (extra = {}) => ({ id: 'lab', name: 'Lab', world: 1, sky: false, start: 9000, waves: [{ t: 9000, e: ['rjavec'] }], ...extra });
const mk = (extra, o = {}) => createState(lab(extra), { cards: UNIT_IDS, ...o });
const canal = (extra = {}) => mk({ world: 3, water: [2, 3], ...extra });       // v JSON vrstice od 1: vodni sta r = 1 in 2
const roof = (extra = {}) => mk({ world: 5, ...extra });
function run(st, n) { const ev = []; for (let i = 0; i < n && !st.over; i++) { step(st); ev.push(...st.events); } return ev; }
const has = (ev, t) => ev.some(e => e.t === t);
/** Nadure in Preživetje: igralec ima po kampanji kupljeni vsaj dve reži (glej test ekonomije). */
const SLOTS = 8;
const ready = st => { for (const c of st.cards) c.cd = 0; };
const put = (st, u, r, c) => { ready(st); step(st, [{ t: 'postavi', u, r, c }]); return st.events.find(e => e.t === 'napaka')?.why || ''; };
function auto(L, o) { const st = createState(L, o), ap = createAutopilot(); for (let i = 0; i < 60000 && !st.over; i++) step(st, ap(st)); return st; }

export function aluObramba2Tests(test, { eq, ok }) {
  test('alu 2: podloge — voda in streha, vrstni red, odstranjevanje, rjavec najprej poje stroj', () => {
    const st = canal(); eq(put(st, 'stiskalnica', 1, 0), 'splav'); eq(put(st, 'splav', 0, 0), 'polje'); eq(put(st, 'splav', 1, 0), ''); eq(put(st, 'stiskalnica', 1, 0), ''); eq(put(st, 'splav', 1, 0), 'polje');
    eq(unitAt(st, 1, 0).u, 'stiskalnica'); eq(baseAt(st, 1, 0).u, 'splav'); ok(!canPlaceAt(st, 1, 1, 'kalup')); ok(put(st, 'kalup', 1, 0));
    step(st, [{ t: 'odstrani', r: 1, c: 0 }]); eq(unitAt(st, 1, 0).u, 'splav', 'najprej stroj');
    addUnit(st, 'celica', 1, 0); const e = addEnemy(st, 'rjavec', 1, 1.2); run(st, steps(4)); eq(unitAt(st, 1, 0)?.u, 'splav'); run(st, steps(4)); eq(unitAt(st, 1, 0), null, 'potem paleta'); ok(e.hp > 0);
    const s2 = roof(); eq(put(s2, 'zerjav', 0, 0), 'nosilec'); eq(put(s2, 'nosilec', 0, 0), ''); eq(put(s2, 'zerjav', 0, 0), '');
  });

  test('alu 2: voda — črpalka, plavalec pod vodo, potapljač pod paleto, vreča leti', () => {
    const st = canal(); eq(put(st, 'crpalka', 1, 4), ''); addEnemy(st, 'vreca', 1, 5.1); run(st, 10); ok(unitAt(st, 1, 4), 'letečega ne'); addEnemy(st, 'plavalec', 1, 5.2); const ev = run(st, 10); ok(has(ev, 'srk')); eq(unitAt(st, 1, 4), null);
    const s2 = canal(); addUnit(s2, 'splav', 1, 0); addUnit(s2, 'stiskalnica', 1, 0); const p = addEnemy(s2, 'plavalec', 1, 8); run(s2, steps(2.5)); ok(p.under); eq(p.hp, p.max, 'pod vodo varen'); run(s2, steps(3)); ok(p.hp < p.max, 'na gladini ne');
    const s3 = canal(); addUnit(s3, 'splav', 1, 4); addUnit(s3, 'blok', 1, 4); const d = addEnemy(s3, 'potapljac', 1, 6); const e3 = run(s3, steps(6)); ok(has(e3, 'potop')); ok(d.x < 4.2); eq(unitAt(s3, 1, 4).hp, UNITS.blok.hp);
    const s4 = mk(); addUnit(s4, 'stiskalnica', 0, 0); const v = addEnemy(s4, 'vreca', 0, 6); run(s4, 90); eq(v.hp, v.max, 'stiskalnica ne doseže'); addUnit(s4, 'ventilator', 0, 1); run(s4, 90); ok(v.hp < v.max); addUnit(s4, 'odsesovalnik', 3, 3); run(s4, 30); ok(!s4.enemies.includes(v), 'odpihne');
    const s5 = mk(); addUnit(s5, 'stolp', 2, 2); const f = addEnemy(s5, 'rjavec', 0, 5); run(s5, 25); const x = f.x; run(s5, 60); eq(f.x, x, 'zmrznjen'); ok(f.slow > 0);
    const s6 = mk(); addUnit(s6, 'trojna', 2, 0); const three = [1, 2, 3].map(r => addEnemy(s6, 'rjavec', r, 5)), far = addEnemy(s6, 'rjavec', 0, 5); run(s6, 60); ok(three.every(e => e.hp < e.max)); eq(far.hp, far.max);
  });

  test('alu 2: rjasti valjar — zmečka stroje, sled rje, na njej se ne gradi, ustavi ga bodičasti valj', () => {
    const st = mk(); addUnit(st, 'paleta', 0, 5); const e = addEnemy(st, 'valjar', 0, 6.4); run(st, steps(8)); eq(unitAt(st, 0, 5), null, 'en udarec'); ok(st.rust.length >= 1 && e.x < 5.6);
    const h = st.rust[0]; eq(put(st, 'celica', h.r, h.c), 'polje'); e.hp = 0; run(st, steps(B.enemies.valjar.rust + 1)); eq(st.rust.length, 0); eq(put(st, 'celica', h.r, h.c), '');
    const s2 = mk(); addUnit(s2, 'trak', 0, 4); eq(put(s2, 'valj', 0, 5), 'nadgradnja'); eq(put(s2, 'valj', 0, 4), ''); const q = addEnemy(s2, 'valjar', 0, 5.4); ok(has(run(s2, steps(4)), 'preboden')); ok(q.hp <= 0 && unitAt(s2, 0, 4), 'valj preživi prvega');
  });

  test('alu 2: dim — niha, reflektor in odsesovalnik ga razkrijeta, skrivač je do takrat nedotakljiv', () => {
    const st = mk({ world: 4, fog: 4 }); const edges = []; for (let i = 0; i < 900; i++) { step(st); edges.push(fogEdge(st)); } ok(Math.max(...edges) - Math.min(...edges) > 1); ok(fogged(st, 2, 8)); ok(!fogged(st, 2, 0));
    addUnit(st, 'reflektor', 2, 7); ok(!fogged(st, 2, 8) && !fogged(st, 1, 7)); ok(fogged(st, 4, 8)); addUnit(st, 'odsesovalnik', 0, 0); run(st, 25); ok(!fogged(st, 4, 8)); run(st, steps(B.units.odsesovalnik.clear) + 2); ok(fogged(st, 4, 8), 'dim se vrne');
    const s2 = mk({ world: 4, fog: 4 }); addUnit(s2, 'stiskalnica', 0, 0); const e = addEnemy(s2, 'skrivac', 0, 8); run(s2, 90); eq(e.hp, e.max); ok(!e.seen); addUnit(s2, 'reflektor', 1, 7); ok(has(run(s2, 5), 'razkrit')); run(s2, 90); ok(e.hp < e.max);
  });

  test('alu 2: balon, delovodja, iskrilnik z verigo v druge vrste', () => {
    const st = mk(); addUnit(st, 'stiskalnica', 0, 0); addUnit(st, 'blok', 0, 5); const b = addEnemy(st, 'balon', 0, 7); run(st, steps(6)); ok(b.gear === 'balon' && b.x < 6 && b.hp === b.max, 'preleti'); addUnit(st, 'ventilator', 0, 1); ok(has(run(st, 90), 'balon')); eq(b.gear, ''); run(st, 60); ok(b.hp < b.max, 'na tleh ga zadenejo vsi');
    const s2 = mk(); addEnemy(s2, 'delovodja', 2, 7); ok(has(run(s2, steps(3)), 'pisk')); eq(s2.enemies.filter(e => e.k === 'mali').map(e => e.r).sort(), [1, 2, 3]);
    const s3 = mk(); addUnit(s3, 'iskrilnik', 2, 0); const a = addEnemy(s3, 'rjavec', 2, 5), o = addEnemy(s3, 'rjavec', 1, 5.4), f = addEnemy(s3, 'balon', 0, 5.2), far = addEnemy(s3, 'rjavec', 0, 1.2); run(s3, 16); ok(a.hp < a.max && o.hp < o.max); eq(f.gear, ''); eq(far.hp, far.max);
  });

  test('alu 2: streha — ravni strel do grebena, loki čez ščit, dežnik odbije, strelovod', () => {
    const st = roof(); addUnit(st, 'nosilec', 0, 0); addUnit(st, 'stiskalnica', 0, 0); const e = addEnemy(st, 'rjavec', 0, 7.5); run(st, 60); eq(e.hp, e.max, 'predaleč'); e.x = 2.5; run(st, 60); ok(e.hp < e.max);
    const s2 = roof(); addUnit(s2, 'nosilec', 0, 0); addUnit(s2, 'zerjav', 0, 0); const sc = addEnemy(s2, 'scit', 0, 7.5); ok(has(run(s2, 60), 'pristal')); ok(sc.hp < sc.max && sc.armor === sc.amax, 'za ščit');
    const s3 = roof(); addUnit(s3, 'zerjav', 0, 0); const d = addEnemy(s3, 'deznik', 0, 7), r = addEnemy(s3, 'rjavec', 0, 6.4); ok(has(run(s3, 60), 'odbit')); eq(r.hp, r.max); addUnit(s3, 'magnet', 1, 4); run(s3, 5); eq(d.gear, ''); run(s3, 120); ok(r.hp < r.max, 'brez dežnika');
    const s4 = roof(); addUnit(s4, 'zajemalka', 2, 0); const z = [addEnemy(s4, 'rjavec', 2, 6), addEnemy(s4, 'rjavec', 1, 6.1), addEnemy(s4, 'rjavec', 3, 5.9)]; run(s4, 45); ok(z.every(q => q.hp < q.max), 'poškropi sosede');
    const s5 = roof(); addUnit(s5, 'kovicar', 0, 0); const k = addEnemy(s5, 'vedro', 0, 7); ok(has(run(s5, steps(9)), 'pribit')); ok(k.hp > 0);
    const hit = rod => { const s = roof(); const u = addUnit(s, 'zerjav', 2, 2); if (rod) addUnit(s, 'strelovod', 1, 1); s.haz.push({ id: 1, k: 'strela', r: 2, c: 2, t: 3, T: 3 }); run(s, 5); return u.hp > 0; }; ok(hit(true)); ok(!hit(false));
    const s6 = roof(); ok(has(run(Object.assign(s6, {}), 1), 'x') === false); const p = addEnemy(s6, 'plezalec', 1); ok(p.x >= 4.5 && p.x < 8); ok(has(run(s6, steps(4)), 'splezal'));
    const s7 = mk(); addUnit(s7, 'celica', 0, 5); addUnit(s7, 'celica', 0, 3); addUnit(s7, 'paleta', 0, 1); const v = addEnemy(s7, 'vzmetnik', 0, 7); run(s7, steps(14)); ok(v.x < 3 && v.x > 1.8, 'dva skoka, visoka paleta ga ustavi'); eq(s7.units.filter(u => u.u === 'celica').length, 2);
  });

  test('alu 2: šef — faze, napadi, preobremenitev (dvojna škoda), hladilni stolp pogasi kislino, z njim pade vse', () => {
    const st = mk({ world: 5, boss: true, waves: [{ t: 1, e: ['kolos:3'] }] }); for (let r = 0; r < 5; r++) for (const c of [0, 1, 2]) { addUnit(st, 'nosilec', r, c); addUnit(st, 'ojacan', r, c); }
    run(st, steps(1) + 3); const k = st.enemies.find(e => e.k === 'kolos'); ok(k); ok(!canPlaceAt(st, 0, 7, 'nosilec'), 'pod šefom se ne gradi'); eq(bossPhase(k), 0);
    const seen = new Set(); let open = 0; for (let i = 0; i < steps(300); i++) { for (const e of st.enemies) if (e.k !== 'kolos') e.hp = 0; step(st); for (const e of st.events) if (e.t === 'napad') seen.add(e.a); else if (e.t === 'preobremenjen') open++; if (i === steps(30)) { k.hp = k.max * 0.5; eq(bossPhase(k), 1); } }
    ok(open >= 1); ok(['poslji', 'sod', 'krogla', 'strela'].every(a => seen.has(a)), [...seen].join(' ')); k.hp = k.max * 0.2; eq(bossPhase(k), 2);
    k.open = 0; const h0 = k.hp; st.shots.push({ id: 1, k: 'profil', r: 0, x: k.x - 0.2, dmg: 20, slow: 0, end: 9 }); k.t = 99; step(st); const one = h0 - k.hp; k.open = 99; const h1 = k.hp; st.shots.push({ id: 2, k: 'profil', r: 4, x: k.x - 0.2, dmg: 20, slow: 0, end: 9 }); step(st); eq(one, 20, 'zadet iz vsake vrste'); eq(h1 - k.hp, 40);
    st.balls = [{ id: 9, r: 1, x: 6, n: 3 }]; addUnit(st, 'stolp', 1, 4); run(st, 25); eq(st.balls.length, 0);
    addEnemy(st, 'velikan', 0, 5); k.hp = 0; run(st, 3); ok(st.over?.won); eq(st.enemies.length, 0);
  });

  test('alu 2: nadgradnje — samo na osnovni stroj, zamenjajo ga in delajo več', () => {
    const st = mk({ sky: false }); for (const u of UP_IDS) { eq(put(st, u, 0, 0), 'nadgradnja', u); addUnit(st, UNITS[u].over, 0, 0); eq(put(st, u, 0, 0), '', u); eq(st.units.length, 1); eq(st.units[0].u, u); eq(st.units[0].hp, UNITS[u].hp); st.units = []; }
    const dmg = (u, r = 0) => { const s = mk(); addUnit(s, u, 2, 2); const e = addEnemy(s, 'velikan', 2 + r, 6); run(s, steps(6)); return e.max - e.hp; }; ok(dmg('stirikratna') > dmg('dvojna') * 1.7);
    const s2 = mk(); addUnit(s2, 'ekstruder', 0, 0); const q = [4, 5, 6].map(x => addEnemy(s2, 'celada', 0, x)); run(s2, 45); ok(q.every(e => e.armor < e.amax), 'prebije vse');
    const s3 = mk(); addUnit(s3, 'krozni', 2, 4); const w = [addEnemy(s3, 'velikan', 2, 7), addEnemy(s3, 'velikan', 2, 2), addEnemy(s3, 'velikan', 1, 4.5), addEnemy(s3, 'velikan', 3, 4.5)]; run(s3, steps(3)); ok(w.every(e => e.hp < e.max), 'štiri smeri');
    const s4 = mk({ start: 0 }); addUnit(s4, 'velika', 0, 0); run(s4, steps(B.units.velika.first) + 1); eq(s4.drops[0].v, 50);
    const s5 = mk(); const m = addUnit(s5, 'avtokalup', 0, 4); m.t = 1; addEnemy(s5, 'rjavec', 0, 5.3); ok(has(run(s5, 60), 'kalup')); ok(unitAt(s5, 0, 4) && !m.arm, 'se znova polni'); run(s5, steps(B.units.avtokalup.refill) + 1); ok(m.arm);
  });

  test('alu 2: Nadurno delo — vsi nivoji veljavni, dva vsiljena stroja, avtopilot jih zmaga', ctx => {
    if (!ctx?.aluLevels) return 'preskočeno (brez nivojev)';
    const lost = []; let stars = 0;
    for (const L of ctx.aluLevels) { const O = overtimeLevel(L); eq(validateLevel(O), [], O.id); ok(O.hpMul > (L.hpMul || 1)); if (!L.given && !L.belt) eq(O.locked.length, 2, O.id); const st = auto(O, { seed: O.id, allowed: allowedUnits(O, CAMP_IDS), slots: SLOTS }); ok((O.locked || []).every(u => st.cards.some(c => c.u === u)), O.id); if (!st.over?.won) lost.push(O.id); stars += starsOf(st).n; }
    eq(lost, []); return `${stars}/150 zvezdic`;
  });

  test('alu 2: Preživetje — krogi po pet valov, premor, shranjevanje, avtopilot ≥ 15 valov na vsakem terenu', () => {
    const out = [];
    for (const w of SURV_WORLDS) {
      const L = survivalLevel(w, 0, 't'); eq(validateLevel(L), []); eq(L.waves.length, B.surv.chunk); eq(L, survivalLevel(w, 0, 't'));
      const o = { seed: 'a', allowed: allowedUnits(L, CAMP_IDS), slots: SLOTS }; let st = createState(L, o), ap = createAutopilot();
      while (!st.over && st.round < 12) {
        step(st, ap(st));
        if (st.phase !== 'premor') continue;
        eq(survived(st), st.round * B.surv.chunk);
        // shranjen zapis (tudi po JSON poti) vrne iste stroje, ingote in viličarje
        const pack = packRun(st, w, 't'), back = unpackRun(cleanRun(JSON.parse(JSON.stringify(pack))), o); ok(JSON.stringify(pack).length < 6000, 'majhen zapis'); eq(packRun(back, w, 't'), pack);
        const n = survivalLevel(w, st.round, 't'); if (st.round === 1) st = back; nextRound(st, n, 'r' + st.round); eq(st.phase, 'izbira'); ap = createAutopilot();
      }
      const n = survived(st); out.push(`${L.id.slice(11)} ${n}`); ok(n >= 15, `${L.id}: ${n}`);
    }
    eq(cleanRun({ w: 9 }), null); eq(cleanRun(null), null); return out.join(', ');
  });

  test('alu 2: mini-igre — osem, avtopilot vse zmaga, posebna pravila držijo', () => {
    eq(MINIS.length, 8); const out = [];
    for (const id of MINI_IDS) { const L = miniLevel(id); eq(validateLevel(L), [], id); const st = auto(L, { seed: L.id, allowed: allowedUnits(L, CAMP_IDS), slots: B.slots0 }); ok(st.over?.won, id); out.push(resultOf(st).stars); }
    const bowl = createState(miniLevel('kegljanje'), { seed: 'x' }); run(bowl, 60); ok(bowl.belt.length); step(bowl, [{ t: 'postavi', i: 0, r: 2, c: 5 }]); ok(has(bowl.events, 'napaka'), 'le prvi stolpci'); bowl.belt = ['kolut']; const a = addEnemy(bowl, 'rjavec', 2, 5), b = [addEnemy(bowl, 'rjavec', 1, 6.2), addEnemy(bowl, 'rjavec', 3, 6.2)]; step(bowl, [{ t: 'postavi', i: 0, r: 2, c: 0 }]); ok(has(run(bowl, 90), 'kegelj')); ok(a.hp <= 0 && b.some(e => e.hp <= 0), 'odboj v sosednjo vrsto');
    const rep = createState(miniLevel('popravilo'), { seed: 'x' }), u = rep.units.find(x => x.hp < UNITS[x.u].hp); ok(u, 'načeti stroji'); const n = rep.repairs; step(rep, [{ t: 'popravi', r: u.r, c: u.c }]); eq(u.hp, UNITS[u.u].hp); eq(rep.repairs, n - 1); rep.repairs = 0; u.hp = 5; step(rep, [{ t: 'popravi', r: u.r, c: u.c }]); eq(rep.events.find(e => e.t === 'napaka').why, 'popravila');
    const last = createState(miniLevel('zadnja'), { seed: 'x' }); eq(last.phase, 'priprava'); run(last, 60); eq(last.step, 0); const c0 = last.ingots; step(last, [{ t: 'postavi', u: 'stiskalnica', r: 0, c: 0 }]); ok(last.ingots < c0); step(last, [{ t: 'odstrani', r: 0, c: 0 }]); eq(last.ingots, c0, 'v pripravi z vračilom'); step(last, [{ t: 'zacni' }]); eq(last.phase, 'igra');
    const hunt = createState(miniLevel('ingoti'), { seed: 'x', cards: ['stiskalnica'] }); run(hunt, steps(9)); ok(hunt.drops.length >= 1, 'ingoti dežujejo'); hunt.drops = []; const d = addDrop(hunt, 2, 5, 25); addEnemy(hunt, 'rjavec', 2, 5.4); run(hunt, steps(4)); ok(!hunt.drops.includes(d) && hunt.stats.stolen > 0, 'rjavec ukrade');
    return out.join(' ') + ' zvezdic';
  });

  test('alu 2: uganke — vseh 18 ročnih rešljivih, začetna rja zadošča', () => {
    eq(CRATES.length, 9); eq(REVERSE.length, 9); for (const L of [...CRATES, ...REVERSE]) eq(validateLevel(L), [], L.id);
    eq(CRATES.filter(L => !solveCrates(L)).map(L => L.id), []);
    for (const L of REVERSE) { const s = solveReverse(L); ok(s, L.id); ok(s.cost <= L.reverse.rja, `${L.id}: ${s.cost} > ${L.reverse.rja}`); ok(s.cost * 1.6 > L.reverse.rja, `${L.id}: prelahka`); }
  });

  test('alu 2: generator ugank — 200 semen, vse rešljive in enake ob istem semenu', () => {
    const T = Date.now(); let i = 0;
    for (; i < 200; i++) { const n = 1 + i % 20, L = crateEndless(n, 's' + i); if (i % 20 === 0) { eq(validateLevel(L), []); eq(L, crateEndless(n, 's' + i)); } ok(solveCrates(L), `zaboji ${n} s${i}`); }
    for (i = 0; i < 200; i++) { const n = 1 + i % 20, L = reverseEndless(n, 's' + i); if (i % 20 === 0) { eq(validateLevel(L), []); eq(L, reverseEndless(n, 's' + i)); const s = solveReverse(L); ok(s && s.cost <= L.reverse.rja, `obrat ${n} s${i}`); } }
    return `${((Date.now() - T) / 1000).toFixed(1)} s`;
  });

  test('alu 2: Obrnjena izmena — pošiljanje, cena, prebite vrste, zmaga in poraz', () => {
    const L = { ...REVERSE[0], reverse: { cards: ['rjavec', 'celada'], rja: 130 } }, st = createState(L, { seed: 'x' });
    step(st, [{ t: 'poslji', r: 0, k: 'velikan' }]); eq(st.events.find(e => e.t === 'napaka').why, 'kartica'); step(st, [{ t: 'poslji', r: 0, k: 'celada' }]); eq(st.rja, 55); step(st, [{ t: 'poslji', r: 1, k: 'rjavec' }]); eq(st.events.find(e => e.t === 'napaka').why, 'hladi'); run(st, steps(B.reverse.cd)); step(st, [{ t: 'poslji', r: 1, k: 'celada' }]); eq(st.events.find(e => e.t === 'napaka').why, 'rja');
    for (const r of st.L.rows) { const e = addEnemy(st, 'rjavec', r, 0.1); st.units = st.units.filter(u => u.r !== r || u.c); e.hp = 1e6; } ok(has(run(st, 120), 'prebito')); ok(st.over?.won); eq(st.goals.length, 5);
    const s2 = createState({ ...L, reverse: { ...L.reverse, rja: 25 } }, { seed: 'x' }); run(s2, 200); eq(s2.over?.won, false, 'brez rje in rjavcev je konec'); eq(s2.over.reason, 'rja');
  });

  test('alu 2: dnevni modifikator — od dneva uvedbe, vsak ima ime in opis, pred njim nespremenjeno', () => {
    const seen = new Set(), worlds = new Set(); for (let i = 0; i < 120; i++) { const d = new Date(Date.parse(MOD_FROM) + i * 864e5).toISOString().slice(0, 10), L = dailyLevel(d); ok(MODS[L.mod], d); seen.add(L.mod); worlds.add(L.world); } eq([...seen].sort(), Object.keys(MODS).sort()); eq([...worlds].sort(), [1, 2, 3, 4, 5]);
    for (const m of Object.values(MODS)) ok(m.name && m.icon && m.desc.length > 10); ok(!dailyLevel('2026-12-15').mod);
  });

  test('alu 2: napredek iz 1. dela se naloži (v 1 → v 2), združevanje novih polj', () => {
    const old = { v: 1, levels: { '1-1': { s: 3, b: 1800, w: 2 }, '2-10': { s: 1, b: 900, w: 1 } }, daily: { '2026-12-15': { f: 700, s: 2, b: 1500 } }, buy: { slots: 1, helper: true, skins: ['moder'] }, skin: 'moder', pick: ['celica'], seenE: ['rjavec'], tips: ['celica'], extra: 12, stats: { kills: 321, games: 9 } };
    const p = P.sanitize(old); eq(p.v, P.VERSION); eq(p.levels, old.levels); eq(p.daily, old.daily); eq(p.extra, 12); eq([p.stats.kills, p.stats.games], [321, 9]); eq(p.buy, { slots: 1, helper: true, skins: ['moder'], ups: [], start: false, fast: false, cards: [] }); eq([p.over, p.minis, p.puz, p.surv, p.run], [{}, {}, {}, {}, { n: 0, st: null }]); eq(p.card, 'navadna');
    const run1 = { w: 3, round: 2, seed: 'a', ingots: 50, units: [['splav', 1, 0, 300, 0, 0]], mow: [[0, 0]], kills: 10, lost: 1 };
    const a = P.saveRun(P.recordLevel(p, '1-1', { won: true, stars: 2, score: 10, by: { rjavec: 3 }, placed: { celica: 2 } }, 'over'), run1), b = P.recordDeep(p, 'zaboji', 4, { won: true }), m = P.mergeProgress(a, b); eq(m, P.mergeProgress(b, a)); eq(m.over['1-1'].s, 2); eq(m.deep.zaboji, 4); eq(m.run.st, run1); eq(m.stats.by, { rjavec: 3 });
    const done = P.recordSurvival(m, 3, 12, { won: false, kills: 5 }); eq(done.surv, { kanal: 12 }); eq(done.run.st, null); eq(P.mergeProgress(done, m).run.st, null, 'končana izmena se ne vrne z druge naprave'); eq(P.recordSurvival(done, 3, 5, {}).surv.kanal, 12, 'rekord ostane');
    ok(JSON.stringify(P.sanitize({ ...done, over: Object.fromEntries(Array.from({ length: 50 }, (_, i) => [`${1 + (i / 10 | 0)}-${1 + i % 10}`, { s: 3, b: 2000, w: 9 }])) })).length < 20000, 'v meji game_saves');
  });

  test('alu 2: ekonomija — vse nadgradnje in trajne izboljšave okoli konca Nadurnega dela, brez grindanja', ctx => {
    if (!ctx?.aluLevels) return 'preskočeno (brez nivojev)';
    const L = ctx.aluLevels, up = [...UP_IDS, 'start', 'fast', 'helper', 'slot', 'slot', 'slot', 'slot'], want = [...up]; let p = P.newProgress(), n = 0, first = 0, all = 0;
    const shop = () => { for (let go = true; go;) { go = false; want.sort((a, b) => (P.priceOf(p, a) ?? 1e9) - (P.priceOf(p, b) ?? 1e9)); for (const id of want) { try { p = P.buy(p, L, id); } catch { continue; } if (!first && UP_IDS.includes(id)) first = n; want.splice(want.indexOf(id), 1); go = true; break; } } if (!want.length && !all) all = n; };
    for (const key of ['levels', 'over']) for (const l of L) { n++; p = P.recordLevel(p, l.id, { won: true, stars: n % 3 ? 2 : 3, score: 1500, bolts: n % 2 }, key); shop(); }
    ok(first > 0 && first <= 25, `prva nadgradnja po ${first}`); ok(all >= 45 && all <= 100, `vse po ${all}, manjka ${want.join(' ')}`); return `prva nadgradnja po ${first}, vse po ${all} nivojih`;
  });

  test('alu 2: ukazi in stanje novih terenov so deterministični in čist JSON', ctx => {
    if (!ctx?.aluLevels) return 'preskočeno (brez nivojev)';
    for (const id of ['3-7', '4-7', '5-9', '5-10']) { const L = ctx.aluLevels.find(l => l.id === id), o = { seed: id, allowed: allowedUnits(L, CAMP_IDS) }, a = createState(L, o), ap = createAutopilot(), log = []; for (let i = 0; i < 3000 && !a.over; i++) { const c = ap(a); log.push(c); step(a, c); } let b = createState(L, o); log.forEach((c, i) => { if (i === 1500) b = JSON.parse(JSON.stringify(b)); step(b, c); }); eq(hashState(b), hashState(a), id); }
  });

  test('alu 2: pogled — nagnjena streha, klik najde isto polje, cilji dovolj veliki', () => {
    for (const [w, h] of [[375, 812], [812, 375], [1280, 800], [1920, 1080]]) { const v = makeView(w, h, { top: w < h ? 170 : h < 480 ? 82 : 110, bottom: h < 480 ? 20 : 34, left: 6, right: 6 }, 0.085); for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) { const q = v.cell(r, c), p = v.pos(c + 0.5, r); eq(v.pick(p.x, p.y), { r, c }, `${w}×${h} ${r},${c}`); ok(Math.min(q.w, q.h) >= 44, `${w}×${h}: ${q.w}×${q.h}`); } }
  });

  test('alu 2: namigi novih hal pridejo enkrat in ob pravem nivoju', () => {
    eq(hintFor({ t: 'start' }, [], 20)?.id, 'voda'); eq(hintFor({ t: 'start' }, [], 30)?.id, 'megla'); eq(hintFor({ t: 'start' }, [], 40)?.id, 'streha'); ok(hintFor({ t: 'start' }, [], 21)?.id !== 'voda'); eq(hintFor({ t: 'prihod', k: 'balon' }, [])?.id, 'balon'); eq(hintFor({ t: 'prihod', k: 'rjavec' }, []), null); eq(hintFor({ t: 'prihod', k: 'balon' }, ['balon']), null);
  });
}
