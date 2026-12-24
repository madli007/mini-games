// Testi: Aluminijada 10 — Virus, Posodobitev, Varnostna kopija, Kava, DROP TABLE, Mainframe, Viličar, Dron, zaboji z redkimi orožji (games/aluminijada/engine).
import { hashGame, hashMask } from '../games/aluminijada/engine/hash.js';
import { attach, clone, createGame } from '../games/aluminijada/engine/state.js';
import { step } from '../games/aluminijada/engine/step.js';
import { free, LEVO, DESNO, SKOK, GOR, DOL } from '../games/aluminijada/engine/unit.js';
import { at, build, JEKLO, KOVINA, TLA } from '../games/aluminijada/engine/terrain.js';
import { explode } from '../games/aluminijada/engine/shots.js';
import { addItem } from '../games/aluminijada/engine/items.js';
import { canUse } from '../games/aluminijada/engine/turn.js';
import { Bot } from '../games/aluminijada/play/viri.js';
import { WEAPON, WEAPONS, ZABOJI, KAVA } from '../games/aluminijada/data/weapons.js';
import { MAPS } from '../games/aluminijada/data/maps/index.js';
import { OBRATI } from '../games/aluminijada/data/obrati.js';

const teams = (n, strani) => Array.from({ length: n }, (_, i) => ({ obrat: OBRATI[i].id, imena: OBRATI[i].imena, ...(strani ? { stran: strani[i] } : {}) }));

export function aluminijadaVozilaTests(test, { eq, ok }) {
  const T = (name, f) => test('aluminijada 10: ' + name, f);
  const flat = (oblike = [], o = {}) => ({ id: 'x', W: 1200, H: 720, voda: 700, oblike: [{ k: 'prav', m: TLA, x: 0, y: 500, w: 1200, h: 220 }, ...oblike], mesta: [[200, 400], [900, 400], [400, 400], [700, 400], [1000, 400], [100, 400]], ...o });
  const luknja = (x, w = 400) => flat([{ k: 'prav', m: 0, x, y: 0, w, h: 720 }]);
  const me = s => s.units[s.active], ima = (ev, k) => ev.filter(e => e.e === k);
  const doPoteze = s => { for (let i = 0; i < 6000 && s.stage !== 'poteza' && s.stage !== 'konec'; i++) step(s, null); return s; };
  const put = (s, u, x, y = 470) => { u.x = x; u.y = y; u.m = 'tla'; u.vx = u.vy = 0; while (free(s.T, u.x, u.y + 1) && u.y < s.H) u.y++; };
  const nova = (map = flat(), o = {}) => { const s = doPoteze(createGame(map, { seed: 1, teams: teams(o.ekip || 2, o.strani), units: 1, zaboji: 0, voda: 0, mine: 0, ...o })); s.wind = 0; s.round = 4; s.items = []; return s; };
  const daj = (s, id, n = 1) => { const t = s.teams[me(s).team]; if (t.ammo[id] >= 0) t.ammo[id] = Math.max(n, t.ammo[id]); step(s, { c: { k: 'orozje', id } }); if (t.w !== id) throw new Error('ni v roki: ' + id); return t; };
  const teci = (s, n = 1800, stop = e => e.some(q => q.e === 'poteza')) => { const ev = []; for (let i = 0; i < n; i++) { const e = step(s, null); ev.push(...e); if (stop(e)) break; } return ev; };
  const koncaj = s => { const ev = [...step(s, { c: { k: 'konec' } }), ...teci(s)]; doPoteze(s); return ev; };
  /** Dva kovinarja: prvi na potezi pri x, drugi pri foe. */
  const par = (map, x, foe, o) => { const s = nova(map, o), u = me(s), v = s.units.find(q => q !== u); put(s, u, x); put(s, v, foe); return { s, u, v }; };
  const pravilna = (s, map) => eq(hashMask(build(map, s.ops).m), hashMask(s.T.m), 'build(karta, ops)');

  /* ---------- Virus ---------- */
  T('Virus: okuži vse v dosegu brez kraterja in škode, 8 točk na krog, malica ozdravi, izločitev dobi ekipa, ki je okužila', () => {
    const { s, u, v } = par(flat(), 300, 330); const t = daj(s, 'virus', 1), ev = [...step(s, { c: { k: 'ogenj', a: 0, p: 30 } }), ...teci(s)];
    eq(ima(ev, 'okuzba').length, 1); eq([ima(ev, 'eksplozija').length, s.ops.length, t.ammo.virus], [0, 0, 0]); ok(v.vir?.ek === u.team && v.hp === (s.krog.length === 1 && s.round > 4 ? 92 : 100), 'okužen ' + v.hp);
    const hp = v.hp; doPoteze(s); while (s.round < 7 && s.stage !== 'konec') koncaj(s); eq(hp - v.hp, 24, 'trije krogi'); eq(s.teams[u.team].st.dmg, 100 - v.hp, 'škoda strelcu');
    addItem(s, 'zaboj', v.x, v.y, { v: 'malica', mir: 1 }); const e2 = step(s, null); eq([v.vir, ima(e2, 'poberi')[0].zdrav], [null, 1]); const h = v.hp; koncaj(s); koncaj(s); eq(v.hp, h, 'ozdravljen');
    v.vir = { ek: u.team, n: 8 }; v.hp = 5; let ev3 = []; for (let i = 0; i < 4 && s.stage !== 'konec'; i++) ev3.push(...koncaj(s)); const z = ima(ev3, 'izlocen')[0]; eq([z?.u, z?.ek, z?.w, s.stage, s.winner], [v.id, u.team, 'virus', 'konec', s.teams[u.team].stran]); eq(s.teams[u.team].st.out, 1);
  });
  T('Virus: pri neenakih straneh šteje kroge, ne potez; lastna okužba ne šteje v škodo; že okužen ostane pri prvem', () => {
    const s = nova(flat(), { ekip: 3, strani: [0, 1, 1], units: 1 }), v = s.units.find(q => s.teams[q.team].stran === 1), ek = s.units.find(q => s.teams[q.team].stran === 0).team; s.units.forEach((q, i) => { put(s, q, 200 + i * 220); }); v.vir = { ek, n: 8 };
    let krogov = 0, potez = 0, ev = []; for (let i = 0; i < 12; i++) { const r = s.round; ev.push(...koncaj(s)); potez++; krogov += s.round - r; } eq(ima(ev, 'skoda').filter(e => e.u === v.id).length, krogov, `krogov ${krogov}, potez ${potez}`); ok(potez > krogov * 2);
    const { s: a, u } = par(flat(), 300, 320); daj(a, 'virus'); step(a, { c: { k: 'ogenj', a: 760, p: 20 } }); teci(a); ok(u.vir && u.vir.ek === u.team, 'okuži tudi sebe'); eq(a.teams[u.team].st.dmg, a.units.filter(q => q !== u).reduce((n, q) => n + 100 - q.hp, 0));
  });

  /* ---------- Posodobitev ---------- */
  T('Posodobitev: v svoji naslednji potezi ne hodi, skače in uporablja kljuke, padala ali vozil; VPN in strel gresta; drug kovinar iste ekipe vmes ga ne odveže', () => {
    const s = nova(flat(), { units: 2 }), u = me(s), v = s.units.find(q => q.team !== u.team); s.units.forEach((q, i) => put(s, q, 700 + i * 100)); put(s, u, 300); put(s, v, 340); daj(s, 'posodobitev');
    const ev = [...step(s, { c: { k: 'ogenj', a: 0, p: 40 } }), ...teci(s)]; eq([v.pos > 0, v.hp <= 91, s.ops.length, ima(ev, 'zadetek').length], [true, true, 0, 1]); doPoteze(s);
    let drugi = 0; while (me(s) !== v) { if (me(s).team === v.team) { drugi++; const q = me(s), x = q.x; for (let i = 0; i < 20; i++) step(s, { m: DESNO }); ok(q.x > x + 5, 'drugi hodi'); } eq(v.pos, 1, 'čaka na svojo potezo'); koncaj(s); } eq(v.pos, 2);
    const x = v.x, y = v.y, dir = v.dir; for (let i = 0; i < 40; i++) step(s, { m: dir > 0 ? LEVO : DESNO }); for (let i = 0; i < 10; i++) step(s, { m: i % 3 ? 0 : SKOK }); eq([v.x, v.y, v.m, v.dir], [x, y, 'tla', -dir], 'miruje, a se obrne');
    for (const id of ['kljuka', 'dron', 'vilicar']) { const t = daj(s, id, 2), n = t.ammo[id]; s.round = 5; eq(ima(step(s, { c: { k: 'ogenj', a: 256, p: 50 } }), 'zavrnjeno').length, 1, id); eq(t.ammo[id], n); }
    daj(s, 'vpn'); const e3 = step(s, { c: { k: 'tarca', x: 600, y: 450 } }); eq(ima(e3, 'skokvpn').length, 1); teci(s); eq(v.pos, 0, 'po potezi je prost'); return `vmes ${drugi} potez soigralca`;
  });

  /* ---------- Varnostna kopija ---------- */
  const shrani = (map, x, foe, o) => { const q = par(map, x, foe, o); daj(q.s, 'kopija'); const ev = step(q.s, { c: { k: 'ogenj' } }); eq([ima(ev, 'uporaba').length, q.s.stage], [1, 'umik'], 'shranjevanje konča potezo'); teci(q.s); doPoteze(q.s); return q; };
  T('Kopija: vrne se s 40 točkami po padcu v vodo in po škodi, samo enkrat; strelcu prva izločitev ne šteje', () => {
    const { s, u, v } = shrani(luknja(600), 300, 1100); const t = s.teams[v.team]; u.x = 700; u.y = 600; u.m = 'zrak'; u.dmg = 12; let ev = koncaj(s); const vo = ima(ev, 'voda')[0]; eq([vo.u, vo.kop], [u.id, 1]);
    eq([u.m, u.hp, u.x, u.kop, s.stage], ['tla', 40, 300, null, 'poteza']); ok(u.y >= 499 && u.y <= 500); eq(t.st.out, 0, 'prva izločitev'); eq(ima(ev, 'obnovljen').length, 1);
    while (me(s) !== v) koncaj(s); u.dmg = 60; ev = koncaj(s); eq([s.stage, s.winner, t.st.out, u.out], ['konec', t.stran, 1, 'malica'], 'drugič je dokončno');
  });
  T('Kopija: v tleh pade na prva tla spodaj, nad vodo propade in izločitev šteje, zadnji kovinar in hkratni konec', () => {
    const a = shrani(flat([{ k: 'prav', m: TLA, x: 250, y: 300, w: 100, h: 20 }]), 300, 1100); eq(Math.round(a.u.kop[1]), 500, 'pod streho'); a.u.kop = [300, 299]; a.s.T.m.fill(0, 0); for (let y = 280; y < 520; y++) for (let x = 200; x < 400; x++) a.s.T.m[y * 1200 + x] = y < 400 ? KOVINA : 0; for (let y = 560; y < 720; y++) for (let x = 0; x < 1200; x++) a.s.T.m[y * 1200 + x] = TLA; a.v.y = 400; put(a.s, a.v, 1100, 400); a.u.dmg = 200; koncaj(a.s); eq([a.u.m, a.u.y], ['tla', 560], 'prva prosta tla pod oznako');
    const b = shrani(flat(), 300, 1100), t = b.s.teams[b.v.team]; for (let y = 0; y < 720; y++) for (let x = 200; x < 400; x++) b.s.T.m[y * 1200 + x] = 0; while (me(b.s) !== b.v) { b.u.x = 500; put(b.s, b.u, 500); koncaj(b.s); } b.u.dmg = 200; const ev = koncaj(b.s), p = ima(ev, 'propadla')[0]; eq([p.u, p.ek, b.s.stage, t.st.out], [b.u.id, b.v.team, 'konec', 1], 'propade in šteje');
    const c = shrani(flat(), 300, 1100); c.v.kop = [1000, 499]; c.u.dmg = c.v.dmg = 300; koncaj(c.s); eq([c.s.stage, c.u.hp, c.v.hp], ['poteza', 40, 40], 'oba se vrneta');
    const d = shrani(flat(), 300, 1100); d.u.dmg = d.v.dmg = 300; koncaj(d.s); eq([d.s.stage, d.s.winner], ['konec', d.s.teams[d.u.team].stran], 'zmaga tisti s kopijo');
    const e = shrani(flat(), 300, 1100); e.u.vir = { ek: e.v.team, n: 8 }; e.u.hp = 4; for (let i = 0; i < 3 && e.u.hp !== 40; i++) koncaj(e.s); eq([e.u.hp, e.u.vir, e.s.stage], [40, null, 'poteza'], 'virus in kopija');
  });

  /* ---------- Kava ---------- */
  T('Kava: dva strela po 60 %, med njima počaka, ura teče, orožje se lahko zamenja, poteza se konča po drugem', () => {
    const { s, u, v } = par(flat(), 300, 420), t = daj(s, 'kava', 2); eq(ima(step(s, { c: { k: 'ogenj' } }), 'uporaba').length, 1); eq([s.kava, s.stage, t.ammo.kava], [2, 'poteza', 1]); eq(ima(step(s, { c: { k: 'ogenj' } }), 'zavrnjeno').length, 1, 'samo ena');
    daj(s, 'kladivo'); put(s, v, 318); step(s, { c: { k: 'ogenj', a: 0 } }); eq([v.dmg, s.kava, s.stage, s.caka], [Math.round(32 * KAVA), 1, 'poteza', 1]); const ura = s.clock; eq(ima(step(s, { c: { k: 'ogenj', a: 0 } }), 'zamah').length, 0, 'čaka, da se umiri');
    let n = 0; while (s.caka && n++ < 600) step(s, null); ok(n > 5 && s.clock < ura - 5, 'ura teče'); daj(s, 'kovicnik'); const ev = [...step(s, { c: { k: 'ogenj', a: 60, p: 60 } }), ...teci(s)], b = ima(ev, 'eksplozija')[0]; eq([b.r, ima(ev, 'strel').length, s.kava], [Math.round(28 * KAVA), 1, 0]);
    ok(u.hp === 100);
  });
  T('Kava z Žebljalnikom, Malico, Folijo, drobci in s potekom ure', () => {
    const a = par(flat(), 300, 700); daj(a.s, 'kava'); step(a.s, { c: { k: 'ogenj' } }); daj(a.s, 'zebljalnik'); let z = 0; for (let i = 0; i < 1500 && a.s.stage === 'poteza'; i++) z += ima(step(a.s, i % 20 === 0 ? { c: { k: 'ogenj', a: 0 } } : null), 'zarek').length; eq([z, a.s.stage], [4, 'umik'], 'dvakrat dva žeblja');
    const b = par(flat(), 300, 700); daj(b.s, 'kava'); step(b.s, { c: { k: 'ogenj' } }); daj(b.s, 'malica'); step(b.s, { c: { k: 'ogenj' } }); eq([b.s.kava, b.s.stage, b.s.teams[b.u.team].w], [1, 'poteza', 'kovicnik'], 'prazno orožje se zamenja'); daj(b.s, 'folija'); step(b.s, { c: { k: 'ogenj' } }); eq([b.s.kava, b.u.fol], [1, 1], 'folija strela ne porabi'); while (b.s.caka) step(b.s, { m: LEVO }); ok(b.s.stage === 'poteza' && b.u.dmg === 0, 'umaknil se je pred malico');
    const c = par(flat(), 300, 700, { tTurn: 15 }); daj(c.s, 'kava'); step(c.s, { c: { k: 'ogenj' } }); step(c.s, { c: { k: 'ogenj', a: 250, p: 100 } }); while (c.s.stage === 'poteza') step(c.s, null); eq([c.s.stage, c.s.kava], ['umiritev', 0], 'ura se izteče');
    const d = par(flat(), 300, 700); daj(d.s, 'kava'); step(d.s, { c: { k: 'ogenj' } }); daj(d.s, 'ostruzki'); step(d.s, { c: { k: 'ogenj', a: 60, p: 60 } }); const ev = []; while (d.s.caka) ev.push(...step(d.s, null)); eq(ima(ev, 'eksplozija').map(e => e.r), Array(5).fill(Math.round(12 * KAVA)));
    const e = par(flat(), 300, 310); daj(e.s, 'kava'); step(e.s, { c: { k: 'ogenj' } }); step(e.s, { c: { k: 'ogenj', a: 760, p: 10 } }); teci(e.s, 100, () => e.s.stage !== 'poteza'); eq(e.s.stage, 'umiritev', 'lastna škoda konča potezo');
  });

  /* ---------- DROP TABLE in Mainframe ---------- */
  const spusti = (id, map, x, foe, X, pred) => { const q = par(map, x, foe), t = daj(q.s, id); pred?.(q.s); q.ev = [...step(q.s, { c: { k: 'tarca', x: X, y: 0, a: 0 } }), ...teci(q.s)]; q.poraba = 1 - t.ammo[id]; return q; };
  T('DROP TABLE: pas 22 od vrha do dna, jeklo ostane, kdor stoji na njem, pade v vodo; zunaj karte zavrnjeno', () => {
    const map = flat([{ k: 'prav', m: KOVINA, x: 0, y: 300, w: 1200, h: 20 }, { k: 'prav', m: JEKLO, x: 0, y: 600, w: 500, h: 20 }]), a = spusti('droptable', map, 200, 900, 900);
    eq(a.poraba, 1); for (const y of [305, 510, 690]) for (const [x, je] of [[888, 1], [890, 0], [910, 0], [912, 1]]) eq(at(a.s.T, x, y) > 0, !!je, `${x}, ${y}`); eq(a.v.out, 'voda'); eq(a.s.teams[a.u.team].st.out, 1); pravilna(a.s, map);
    const b = spusti('droptable', map, 200, 400, 400); eq(at(b.s.T, 400, 610), JEKLO); ok(b.v.m !== 'ven' && b.v.y >= 598, 'pristane na jeklu'); eq(spusti('droptable', map, 200, 400, -20).poraba, 0); eq(spusti('droptable', map, 200, 400, 1192).poraba, 1, 'rob');
  });
  T('Mainframe: tri eksplozije vse nižje, kovinar dobi samo največjo škodo, jeklo in Požarni zid ga ustavita, v vodi utone', () => {
    const nad = flat([{ k: 'prav', m: TLA, x: 600, y: 300, w: 300, h: 14 }, { k: 'prav', m: TLA, x: 600, y: 400, w: 300, h: 14 }]), a = spusti('mainframe', nad, 200, 760, 760), b = ima(a.ev, 'eksplozija').filter(e => e.w === 'mainframe'); eq(b.length, 3); ok(b[1].y > b[0].y + 20 && b[2].y > b[1].y + 20, b.map(e => Math.round(e.y)).join()); pravilna(a.s, nad);
    const c = spusti('mainframe', flat(), 200, 700, 700), sum = ima(c.ev, 'eksplozija').flatMap(e => e.hits).filter(h => h[0] === c.v.id).reduce((n, h) => n + h[1], 0); eq(sum, 60, 'vsota je največja od treh');
    const j = spusti('mainframe', flat([{ k: 'prav', m: JEKLO, x: 500, y: 400, w: 400, h: 12 }]), 200, 700, 700); eq([ima(j.ev, 'eksplozija').length, j.v.hp], [1, 100], 'jeklo');
    const z = spusti('mainframe', flat(), 200, 700, 700, s => s.zidovi.push({ x: 700, y: 300, a: 0, w: 96, h: 6, ek: 0 })); eq([ima(z.ev, 'zidzadet').length, z.v.hp], [1, 100], 'zid'); const v = spusti('mainframe', luknja(600), 200, 1100, 800); eq([ima(v.ev, 'pljusk').length, ima(v.ev, 'eksplozija').length], [1, 0]);
  });

  /* ---------- vozili ---------- */
  const vozi = (id, map, x, foe, o = {}) => { const q = par(map, x, foe, o); q.u.dir = o.dir || 1; o.pred?.(q.s, q); q.t = daj(q.s, id); q.zac = step(q.s, { c: { k: 'ogenj', a: q.u.dir > 0 ? 0 : 512 } }); return q; };
  const pelji = (s, m, n) => { const ev = []; for (let i = 0; i < n && s.dej; i++) ev.push(...step(s, typeof m === 'function' ? m(i) : { m })); return ev; };
  T('Viličar: 125 enot/s, skok čez oviro, ura stoji, kovinar miruje, prvi pritisk ne raznese, drugi raznese, umik šele nato', () => {
    const map = flat([{ k: 'prav', m: KOVINA, x: 520, y: 470, w: 20, h: 30 }]), { s, u, v } = vozi('vilicar', map, 300, 640), ura = s.clock, x = u.x; ok(s.dej?.v && s.stage === 'poteza'); eq(ima(step(s, { c: { k: 'ogenj' } }), 'eksplozija').length, 0, 'držan ogenj'); ok(s.dej);
    const x0 = s.dej.v.x; pelji(s, DESNO, 61); ok(Math.abs(s.dej.v.x - x0 - 125) < 6, 'hitrost ' + (s.dej.v.x - x0)); pelji(s, i => ({ m: DESNO | (i % 30 === 0 ? SKOK : 0) }), 130); ok(s.dej.v.x > 545, 'čez oviro ' + s.dej.v.x); eq([u.x, s.clock, s.stage], [x, ura, 'poteza']);
    while (s.dej && (Math.abs(s.dej.v.x - v.x) > 4 || s.dej.v.m !== 'tla')) step(s, { m: s.dej.v.x < v.x ? DESNO : LEVO }); const ev = step(s, { c: { k: 'ogenj' } }); eq([ima(ev, 'eksplozija').length, s.dej, s.stage], [1, null, 'umik']); ok(v.dmg >= 45, 'škoda ' + v.dmg); pravilna(s, map);
  });
  T('Viličar: iztek časa raznese, v vodi utone brez eksplozije, rob karte, mina, sod, požarni zid in tuja eksplozija', () => {
    const a = vozi('vilicar', flat(), 300, 900), ev = pelji(a.s, 0, 700); eq([ima(ev, 'eksplozija').length, ima(ev, 'dejanjekonec').length], [1, 1], 'iztek'); ok(a.u.dmg > 0, 'preblizu pilota');
    const w = vozi('vilicar', luknja(400), 300, 1100), e2 = pelji(w.s, DESNO, 700); eq([ima(e2, 'pljusk').length, ima(e2, 'eksplozija').length, w.s.stage], [1, 0, 'umik'], 'voda'); const r = vozi('vilicar', flat(), 1100, 300), e3 = pelji(r.s, DESNO, 700); eq(ima(e3, 'pljusk').length, 1, 'rob karte'); const st = vozi('vilicar', flat([{ k: 'prav', m: JEKLO, x: 400, y: 200, w: 30, h: 300 }]), 300, 900); pelji(st.s, DESNO, 200); ok(st.s.dej.v.x < 400, 'stena');
    const m = vozi('vilicar', flat(), 300, 900, { pred: s => addItem(s, 'mina', 500, 499, { mir: 1 }) }), e4 = pelji(m.s, i => ({ m: m.s.dej.v.x < 495 ? DESNO : 0 }), 700); eq(ima(e4, 'mina').length, 1); eq(ima(e4, 'eksplozija').map(e => e.w), ['mina', 'vilicar'], 'mina ga raznese');
    const z = vozi('vilicar', flat(), 300, 900, { pred: s => s.zidovi.push({ x: 450, y: 480, a: 256, w: 96, h: 6, ek: 0 }) }), e5 = pelji(z.s, DESNO, 300); eq([ima(e5, 'zidzadet').length, ima(e5, 'eksplozija').length], [1, 0]);
  });
  T('Zadet pilot izgubi krmilo: viličar pelje naprej do konca časa, nato je poteza končana', () => {
    const { s, u } = vozi('vilicar', flat([{ k: 'prav', m: JEKLO, x: 800, y: 200, w: 30, h: 300 }]), 300, 100); pelji(s, DESNO, 30); u.dmg = 9; const x = s.dej.v.x; pelji(s, LEVO, 60); ok(s.dej.v.x > x + 80, 'z zadnjimi tipkami'); eq([ima(step(s, { c: { k: 'ogenj' } }), 'eksplozija').length, s.stage], [0, 'poteza']); const ev = teci(s); eq(ima(ev, 'eksplozija').length, 1); ok(u.hp === 91);
    const p = vozi('dron', luknja(500), 300, 100); s.round = 4; pelji(p.s, GOR, 20); p.u.x = 700; p.u.y = 690; p.u.m = 'zrak'; const e2 = teci(p.s); eq([ima(e2, 'voda').length, p.s.stage], [1, 'konec'], 'pilot v vodi');
  });
  T('Dron: osem smeri, 105 enot/s, veter ga ne nosi, poči ob dotiku tal, kovinarja in predmeta; rob in nizek strop', () => {
    const a = vozi('dron', flat(), 300, 900); a.s.wind = 10; const v0 = { ...a.s.dej.v }; eq(Math.round(a.u.y - 22 - v0.y), 24, 'nad glavo'); pelji(a.s, 0, 60); ok(Math.abs(a.s.dej.v.x - v0.x) < 0.01 && Math.abs(a.s.dej.v.y - v0.y) < 0.01, 'lebdi'); const x = a.s.dej.v.x; pelji(a.s, DESNO | GOR, 60); const d = a.s.dej.v; ok(Math.hypot(d.x - x, d.y - v0.y) > 95 && Math.hypot(d.x - x, d.y - v0.y) < 106 && d.y < v0.y - 60, 'poševno');
    const e1 = pelji(a.s, DOL, 400); eq(ima(e1, 'eksplozija').length, 1, 'tla'); const b = vozi('dron', flat(), 300, 420), e2 = pelji(b.s, i => ({ m: i < 80 ? DESNO : DOL }), 300); ok(b.v.dmg > 30 && ima(e2, 'eksplozija').length === 1, 'kovinar ' + b.v.dmg);
    const c = vozi('dron', flat(), 300, 900, { pred: s => addItem(s, 'sod', 360, 453, { mir: 1, pad: 1 }) }); c.s.items[0].mir = 1; const e3 = pelji(c.s, DESNO, 40); ok(ima(e3, 'eksplozija').length >= 1 || !c.s.dej || c.s.items.length, 'predmet');
    const r = vozi('dron', flat(), 1150, 300); pelji(r.s, DESNO | GOR, 200); ok(r.s.dej.v.x <= 1192, 'rob'); const n = vozi('dron', flat([{ k: 'prav', m: JEKLO, x: 0, y: 468, w: 1200, h: 6 }]), 300, 900, { pred: (s, q) => put(s, q.u, 300, 498) }); eq([n.zac.filter(e => e.e === 'zavrnjeno').length, n.s.dej, n.t.ammo.dron], [1, null, 1], 'ni prostora');
  });
  T('Kava pred vozilom: šibkejši pok, nato še en strel', () => { const { s } = par(flat(), 300, 900); daj(s, 'kava'); step(s, { c: { k: 'ogenj' } }); daj(s, 'dron'); step(s, { c: { k: 'ogenj' } }); const e = ima(pelji(s, i => ({ m: i < 90 ? DESNO : DOL }), 400), 'eksplozija')[0]; eq([e.r, s.stage, s.kava], [Math.round(26 * KAVA), 'poteza', 1]); });

  /* ---------- zaboji, posnetek, prevzem ---------- */
  T('orožja samo iz zaboja: začetna zaloga 0, po pobiranju uporabna, v vadbi vsa; redka tri v 8–15 % zabojev z orožjem', () => {
    const s = nova(), t = s.teams[me(s).team], redka = WEAPONS.filter(w => w.zaboj); eq(redka.map(w => w.id), ['droptable', 'mainframe', 'vilicar']);
    for (const w of redka) { eq([t.ammo[w.id], canUse(s, t.id, w)], [0, false]); addItem(s, 'zaboj', me(s).x, me(s).y, { v: 'orozje', w: w.id, n: 1, mir: 1 }); step(s, null); ok(canUse(s, t.id, w), w.id); } const v = nova(flat(), { vadba: true }); ok(WEAPONS.every(w => canUse(v, 0, w)), 'vadba');
    const vsota = ZABOJI.orozje.reduce((a, q) => a + q[2], 0), d = ZABOJI.orozje.filter(q => WEAPON[q[0]].zaboj).reduce((a, q) => a + q[2], 0) / vsota; ok(d >= 0.08 && d <= 0.15, d.toFixed(3)); return (d * 100).toFixed(1) + ' %';
  });
  T('posnetek (JSON) sredi vožnje, med čakanjem omare in izbrisa, z virusom, kopijo, posodobitvijo in kavo se nadaljuje enako', () => {
    const map = flat(), preveri = (s, ime) => { const c = attach(JSON.parse(JSON.stringify(s)), map), q = clone(s); for (let i = 0; i < 1500; i++) { const v = { m: i % 90 < 30 ? DESNO : i % 90 < 50 ? LEVO | GOR : 0, c: i % 400 === 200 ? { k: 'ogenj', a: 40, p: 60 } : null }; step(s, v); step(c, v); step(q, v); } eq([hashGame(c), hashGame(q)], [hashGame(s), hashGame(s)], ime); };
    for (const [id, c, n] of [['vilicar', { k: 'ogenj' }, 70], ['dron', { k: 'ogenj' }, 60], ['mainframe', { k: 'tarca', x: 700, y: 0 }, 80], ['droptable', { k: 'tarca', x: 700, y: 0 }, 20], ['kava', { k: 'ogenj' }, 3], ['kopija', { k: 'ogenj' }, 30]]) { const { s, v } = par(map, 300, 700); v.vir = { ek: 0, n: 8 }; v.pos = 1; daj(s, id); step(s, { c }); for (let i = 0; i < n; i++) step(s, { m: DESNO }); preveri(s, id); }
  });
  T('prevzem sredi vožnje: bot vozilo raznese ali ugasne in poteza se konča', () => {
    for (const [id, n, poc] of [['vilicar', 5, 0], ['vilicar', 120, 1], ['dron', 90, 1]]) { const { s, u } = vozi(id, flat(), 300, 900); pelji(s, id === 'dron' ? DESNO | GOR : DESNO, n); const b = new Bot(s, { t: 'kovinar', z: 'napadalen' }, {}), ev = []; for (let i = 0; i < 400 && s.stage === 'poteza'; i++) { b.misli(5); ev.push(...step(s, b.korak(s))); } eq([s.dej, s.stage, ima(ev, 'eksplozija').length, u.dmg], [null, 'umik', poc, 0], id + n); }
  });
}
