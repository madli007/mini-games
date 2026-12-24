// Testi: Aluminijada 09 — varovalo prvih 12 orožij, Ctrl+Z, orožja 13–22, žar, zid, folija, padalo, trajno dejanje in statistika (games/aluminijada/engine).
import { hashGame, hashMask, hashText } from '../games/aluminijada/engine/hash.js';
import { attach, createGame } from '../games/aluminijada/engine/state.js';
import { step } from '../games/aluminijada/engine/step.js';
import { free, LEVO, DESNO, SKOK, GOR, DOL } from '../games/aluminijada/engine/unit.js';
import { at, build, JEKLO, KOVINA, TLA } from '../games/aluminijada/engine/terrain.js';
import { dig } from '../games/aluminijada/engine/shots.js';
import { addItem } from '../games/aluminijada/engine/items.js';
import { targetError } from '../games/aluminijada/engine/target.js';
import { WEAPON, WEAPONS } from '../games/aluminijada/data/weapons.js';
import { int, seedOf } from '../games/aluminijada/engine/rng.js';
import { MAPS } from '../games/aluminijada/data/maps/index.js';
import { OBRATI } from '../games/aluminijada/data/obrati.js';

const teams = (n, strani) => Array.from({ length: n }, (_, i) => ({ obrat: OBRATI[i].id, imena: OBRATI[i].imena, ...(strani ? { stran: strani[i] } : {}) }));
/** Prvih 12 orožij: seznam je stalen, da novo orožje tega testa ne spremeni. */
const PRVIH = ['kovicnik', 'sodcek', 'zebljalnik', 'kladivo', 'kljuka', 'rondela', 'nosilec', 'malica', 'kolut', 'ostruzki', 'hrosc', 'vpn'];
/** Naključni vnosi z orožji s seznama. */
function* chaos(seed, orozja, W = 1600) {
  const r = { rng: seedOf(seed) };
  for (;;) {
    const m = [0, LEVO, DESNO, LEVO, DESNO, LEVO | GOR, DESNO | GOR, DESNO | DOL][int(r, 0, 7)], n = int(r, 4, 50);
    for (let i = 0; i < n; i++) {
      const q = int(r, 0, 99);
      const c = q < 3 ? { k: 'orozje', id: orozja[int(r, 0, orozja.length - 1)] } : q < 5 ? { k: 'ogenj', a: int(r, 0, 1023), p: int(r, 20, 100) } : q === 5 ? { k: 'cas', n: int(r, 1, 5) } : q < 8 ? { k: 'tarca', x: int(r, 0, W), y: int(r, 60, 640), a: int(r, 0, 7) } : null;
      yield { m: m | (int(r, 0, 24) === 0 ? SKOK : 0), c };
    }
  }
}

export function aluminijadaOrozjaTests(test, { eq, ok }) {
  const T = (name, f) => test('aluminijada 9: ' + name, f);

  T('varovalo: 20 naključnih tekem samo s prvimi 12 orožji da isti teren, položaje in zdravje kot pred fazo 09', () => {
    let all = 0x811c9dc5; const seen = {};
    for (let q = 0; q < 20; q++) {
      const s = createGame(MAPS[['m1', 's1', 'l1'][q % 3]], { seed: 'varovalo' + q, teams: teams(2 + q % 3), units: 2, tTurn: 8, zaboji: 0 }), src = chaos('varovalo' + q, PRVIH, s.W);
      while (s.stage !== 'konec' && s.turn <= 16) for (const e of step(s, src.next().value)) if (e.w) seen[e.w] = 1;
      all = hashText(JSON.stringify([s.turn, s.t, s.stage, s.wind, s.units.map(u => [u.x, u.y, u.vx, u.vy, u.hp, u.m, u.a, u.out]), hashMask(s.T.m)]), all);
    }
    for (const id of PRVIH) if (id !== 'kljuka') ok(seen[id], 'orožje ni bilo uporabljeno: ' + id);
    eq(all, 1988712839, 'odtis');
  });

  /* ---------- pomožno ---------- */
  const flat = (oblike = [], o = {}) => ({ id: 'x', W: 1200, H: 720, voda: 700, oblike: [{ k: 'prav', m: TLA, x: 0, y: 500, w: 1200, h: 220 }, ...oblike], mesta: [[200, 400], [900, 400], [400, 400], [700, 400], [1000, 400], [100, 400]], ...o });
  const doPoteze = s => { for (let i = 0; i < 6000 && s.stage !== 'poteza' && s.stage !== 'konec'; i++) step(s, null); return s; };
  const me = s => s.units[s.active];
  const put = (s, u, x, y = 470) => { u.x = x; u.y = y; u.m = 'tla'; u.vx = u.vy = 0; while (free(s.T, u.x, u.y + 1) && u.y < s.H) u.y++; };
  /** Tekma 2 ekip po n kovinarjev na začetku poteze; vsi razen naštetih [x, …] so izločeni iz poti (daleč desno). */
  const nova = (map = flat(), o = {}) => { const s = doPoteze(createGame(map, { seed: 1, teams: teams(o.ekip || 2, o.strani), units: 1, zaboji: 0, voda: 0, mine: 0, ...o })); s.wind = 0; s.round = 4; s.items = []; return s; };
  const daj = (s, id, n = 1) => { const t = s.teams[me(s).team]; t.ammo[id] = Math.max(n, t.ammo[id] || 0); step(s, { c: { k: 'orozje', id } }); if (t.w !== id) throw new Error('ni v roki: ' + id); return t; };
  const teci = (s, n = 1600, stop = e => e.some(q => q.e === 'poteza')) => { const ev = []; for (let i = 0; i < n; i++) { const e = step(s, null); ev.push(...e); if (stop(e)) break; } return ev; };
  const ima = (ev, k) => ev.filter(e => e.e === k);
  const pravilna = (s, map) => eq(hashMask(build(map, s.ops).m), hashMask(s.T.m), 'build(karta, ops)');
  /** Uporabi orožje: c = { a, p } ali { x, y, l }. Vrne { s, u, v, ev, poraba }. */
  const uporabi = (id, map, x, foe, c, o = {}) => {
    const s = nova(map, o), u = me(s), v = s.units.find(q => q !== u); put(s, u, x); put(s, v, foe); u.hp = v.hp = 100; const t = daj(s, id, 2), n = t.ammo[id]; o.pred?.(s, u, v);
    const ev = [...step(s, { c: WEAPON[id].cilj ? { k: 'tarca', x: c.x, y: c.y, a: c.l || 0 } : { k: 'ogenj', a: c.a ?? 0, p: c.p ?? 60 } }), ...teci(s)];
    if (!o.brez) pravilna(s, map); return { s, u, v, ev, poraba: n - t.ammo[id] };
  };
  const JEKLENA = flat([{ k: 'prav', m: JEKLO, x: 0, y: 540, w: 1200, h: 180 }]), KOVINSKA = flat([{ k: 'prav', m: KOVINA, x: 0, y: 500, w: 1200, h: 220 }]);

  /* ---------- posegi ---------- */
  T('build z 10 Ctrl+Z je pod 40 ms in da isto masko kot igra', () => {
    const s = nova(MAPS.m1), r = { rng: 5 };
    for (let i = 0; i < 40; i++) { s.turn = 2 + i; dig(s, { k: 'krog', x: int(r, 200, 1300), y: int(r, 200, 600), r: 28 }); if (i % 4 === 3) { s.turn++; dig(s, { k: 'vrni', x: s.ops.at(-1).x, y: s.ops.at(-1).y, r: 60, od: s.turn - 1 }); } }
    eq(s.ops.filter(o => o.k === 'vrni').length, 10); let naj = 1e9, m;
    for (let i = 0; i < 5; i++) { const t = performance.now(); m = build(MAPS.m1, s.ops).m; naj = Math.min(naj, performance.now() - t); }
    eq(hashMask(m), hashMask(s.T.m)); ok(naj < 40, `${naj.toFixed(1)} ms`); return `${naj.toFixed(1)} ms`;
  });

  /* ---------- Termit ---------- */
  T('Termit: rov do 130, tudi skozi kovino; jeklo in voda ga ustavita; škoda enkrat', () => {
    for (const [map, dno] of [[flat(), 625], [KOVINSKA, 625], [JEKLENA, 538]]) {
      const q = uporabi('termit', map, 300, 700, { a: 90, p: 45 }), z = ima(q.ev, 'vname')[0]; ok(z && q.poraba === 1);
      ok(!at(q.s.T, z.x, dno - 6) && at(q.s.T, z.x, dno + 10), `dno rova ${map === JEKLENA ? 'na jeklu' : ''}`); ok(!at(q.s.T, z.x + 12, 520), 'polni premer');
    }
    const m = flat(), q = uporabi('termit', m, 300, 330, { a: 0, p: 30 }); eq(ima(q.ev, 'zadetek').flatMap(e => e.hits).filter(h => h[0] === q.v.id).length, 1, 'enkrat'); ok(q.v.hp <= 70 && q.v.hp > 25, 'škoda ' + q.v.hp);
    const voda = uporabi('termit', { ...m, voda: 560 }, 300, 700, { a: 90, p: 45 }); ok(ima(voda.ev, 'pljusk').length === 1, 'ugasne v vodi');
    const rob = uporabi('termit', m, 1180, 300, { a: 100, p: 60 }); ok(rob.poraba === 1 && !ima(rob.ev, 'vname').length, 'čez rob karte');
  });

  /* ---------- z neba ---------- */
  T('Dostava in Lonec: padeta na mesto, streha ju ustavi, veter ne vpliva', () => {
    for (const [id, k] of [['dostava', 'paket'], ['lonec', 'kaplja']]) {
      const w = WEAPON[id], q = uporabi(id, flat(), 200, 700, { x: 700, y: 0 }, { pred: s => { s.wind = 10; } }), b = ima(q.ev, 'eksplozija'); eq(b.length, w.nebo.n, id); ok(b.every(e => e.w === k && Math.abs(e.x - 700) <= w.nebo.n * w.nebo.raz / 2), 'kraj');
      ok(q.v.hp < 100 && q.poraba === 1, `${id}: ${q.v.hp}`);
      const st = uporabi(id, flat([{ k: 'prav', m: JEKLO, x: 560, y: 380, w: 280, h: 12 }]), 200, 700, { x: 700, y: 0 }); eq(st.v.hp, 100, id + ': streha'); eq(st.s.zar.length > 0, id === 'lonec' && st.s.zar.length > 0);
      const rob = uporabi(id, flat(), 200, 700, { x: 8, y: 0 }); eq(rob.poraba, 1); const ven = uporabi(id, flat(), 200, 700, { x: -20, y: 0 }); eq(ven.poraba, 0, 'zunaj karte'); ok(ima(ven.ev, 'zavrnjeno').length === 1);
      const morje = uporabi(id, flat([{ k: 'prav', m: 0, x: 500, y: 0, w: 700, h: 720 }]), 200, 100, { x: 800, y: 0 }); eq(ima(morje.ev, 'pljusk').length, w.nebo.n, 'v vodo'); eq(morje.s.zar.length, 0);
    }
  });
  T('žar: opeče ob dveh obračunih, enkrat na obračun, in se pripiše ekipi, ki je izlila Lonec', () => {
    const q = uporabi('lonec', flat(), 200, 1000, { x: 700, y: 0 }, { ekip: 3 }), s = q.s; ok(s.zar.length >= 6 && s.zar.every(z => z.n === 1 && z.ek === q.u.team), 'žar po prvem obračunu');
    const zrtev = s.units.find(v => v.team !== q.u.team && v !== me(s)), t = s.teams[q.u.team], tuja = s.teams[me(s).team], pred = [t.st.dmg, tuja.st.dmg]; doPoteze(s); put(s, zrtev, s.zar[3].x, s.zar[3].y - 20); zrtev.hp = 5;
    const ev = [...step(s, { c: { k: 'konec' } }), ...teci(s)], iz = ima(ev, 'izlocen')[0];
    eq([iz?.u, iz?.ek, iz?.w], [zrtev.id, q.u.team, 'lonec']); eq(t.st.dmg - pred[0], 5); eq(tuja.st.dmg, pred[1], 'ekipa na potezi ne dobi nič'); eq([t.st.out, tuja.st.out], [1, 0]); eq(s.zar.length, 0, 'ugasne');
  });

  /* ---------- Stiskalnica in Gasilnik ---------- */
  T('Stiskalnica: odrine vse na poti, trdna snov jo ustavi, škoda strela v vodo se prišteje', () => {
    const q = uporabi('stiskalnica', flat(), 300, 370, { a: 0 }); ok(q.v.x > 420 && q.v.hp <= 75, `${q.v.x}, ${q.v.hp}`); eq(q.poraba, 1);
    for (const m of [JEKLO, KOVINA]) { const z = uporabi('stiskalnica', flat([{ k: 'prav', m, x: 330, y: 300, w: 12, h: 200 }]), 300, 370, { a: 0 }); eq(z.v.hp, 100, 'za steno'); ok(ima(z.ev, 'zamah')[0].l < 32); }
    const v = uporabi('stiskalnica', flat([{ k: 'prav', m: 0, x: 400, y: 0, w: 800, h: 720 }]), 300, 370, { a: 0 }); eq(v.v.out, 'voda'); eq(v.s.teams[v.u.team].st.dmg, 25, 'škoda ob izločitvi v vodo');
    eq(uporabi('stiskalnica', flat(), 1185, 300, { a: 0 }).poraba, 1, 'ob robu karte');
  });
  T('Gasilnik: odrine kovinarja, mino in zaboj ter pogasi žar in prižgan sod', () => {
    const q = uporabi('gasilnik', flat(), 300, 340, { a: 0 }, { pred: s => { addItem(s, 'sod', 330, 499); s.items.find(i => i.k === 'sod').t = 30; s.zar.push({ x: 300, y: 500, n: 2, ek: 1, w: 'lonec' }, { x: 340, y: 500, n: 2, ek: 1, w: 'lonec' }, { x: 600, y: 500, n: 2, ek: 1, w: 'lonec' }); } });
    ok(q.v.x > 385 && q.v.hp < 100, `${q.v.x}`); const mi = uporabi('gasilnik', flat(), 300, 900, { a: 0 }, { pred: s => addItem(s, 'mina', 350, 499) }); ok(mi.s.items[0].x > 380, 'mina'); eq(q.s.items.find(i => i.k === 'sod').t, -1, 'sod'); eq(ima(q.ev, 'zamah')[0].zar, 2); eq(q.s.zar.length, 1);
    eq(uporabi('gasilnik', flat([{ k: 'prav', m: JEKLO, x: 318, y: 300, w: 8, h: 200 }]), 300, 345, { a: 0 }).v.hp, 100, 'stena');
    const v = uporabi('gasilnik', flat([{ k: 'prav', m: 0, x: 380, y: 0, w: 800, h: 720 }]), 300, 350, { a: 0 }); eq(v.v.out, 'voda');
  });

  /* ---------- Gorilnik ---------- */
  T('Gorilnik: rov do 192 v zemlji in kovini, jeklo ga ustavi, ura stoji, ogenj ga konča', () => {
    const hrib = m => flat([{ k: 'prav', m, x: 320, y: 300, w: 500, h: 200 }]);
    for (const m of [TLA, KOVINA]) {
      const s = nova(hrib(m)), u = me(s); put(s, u, 300); daj(s, 'gorilnik'); step(s, { c: { k: 'ogenj', a: 0 } }); const ura = s.clock; ok(s.dej && s.stage === 'poteza'); let n = 0; while (s.dej && n++ < 400) step(s, { m: LEVO });
      eq(ura - s.clock > 0 && s.stage === 'poteza', false); ok(Math.abs(u.x - 492) < 6, 'pot ' + u.x); eq(s.stage, 'umik'); ok(s.ops.length <= 10, s.ops.length + ' posegov'); ok(free(s.T, u.x, u.y)); pravilna(s, hrib(m));
    }
    const j = nova(hrib(JEKLO)), u = me(j); put(j, u, 300); daj(j, 'gorilnik'); step(j, { c: { k: 'ogenj', a: 0 } }); for (let i = 0; i < 100 && j.dej; i++) step(j, null); ok(!j.dej && u.x < 320, 'jeklo ' + u.x);
    const p = nova(hrib(TLA)), w = me(p); put(p, w, 300); daj(p, 'gorilnik'); step(p, { c: { k: 'ogenj', a: 0 } }); for (let i = 0; i < 60; i++) step(p, null); step(p, { c: { k: 'ogenj' } }); eq([p.dej, p.stage], [null, 'umik']); ok(w.x < 352);
    const e = nova(flat()), a = me(e), v = e.units.find(q => q !== a); put(e, a, 300); put(e, v, 340); daj(e, 'gorilnik'); step(e, { c: { k: 'ogenj', a: 0 } }); const ev = teci(e); eq(ima(ev, 'zadetek').length, 1, 'zadene enkrat'); ok(v.hp <= 85 && v.x > 345);
    const r = uporabi('gorilnik', flat(), 1185, 300, { a: 0 }); eq(r.poraba, 1, 'rob karte');
  });
  T('Gorilnik: škoda med dejanjem ga prekine in konča potezo', () => {
    const s = nova(flat([{ k: 'prav', m: TLA, x: 320, y: 300, w: 500, h: 200 }])), u = me(s); put(s, u, 300); daj(s, 'gorilnik'); step(s, { c: { k: 'ogenj', a: 0 } }); for (let i = 0; i < 40; i++) step(s, null); u.dmg = 7; step(s, null); eq(s.dej, null); teci(s, 3); ok(s.stage === 'umiritev' || s.stage === 'obracun', s.stage);
  });

  /* ---------- Folija ---------- */
  T('Folija: ne konča poteze, prepolovi vsoto enega obračuna in se strga enkrat; vode ne ustavi', () => {
    const s = nova(), u = me(s); put(s, u, 300); daj(s, 'folija', 2); const t = s.teams[u.team]; step(s, { c: { k: 'ogenj' } }); eq([u.fol, s.stage, t.ammo.folija], [1, 'poteza', 1]);
    const ev = step(s, { c: { k: 'ogenj' } }); eq(ima(ev, 'zavrnjeno').length, 1, 'samo ena naenkrat'); eq(t.ammo.folija, 1);
    step(s, { c: { k: 'konec' } }); u.dmg = 41; const e2 = teci(s); eq(ima(e2, 'strgana').length, 1); eq([u.hp, u.fol], [79, 0]); doPoteze(s); u.dmg = 10; step(s, { c: { k: 'konec' } }); teci(s); eq(u.hp, 69, 'druga škoda je cela');
    const v = nova(flat([{ k: 'prav', m: 0, x: 380, y: 0, w: 800, h: 720 }])), a = me(v), b = v.units.find(q => q !== a); put(v, a, 300); put(v, b, 350); b.hp = 100; b.fol = 1; daj(v, 'stiskalnica'); step(v, { c: { k: 'ogenj', a: 0 } }); teci(v); eq(b.out, 'voda');
  });

  /* ---------- Požarni zid ---------- */
  T('Požarni zid ustavi vsako vrsto izstrelka, žarek, pakete in kapljice; stoji do naslednje poteze svoje ekipe', () => {
    const zid = (x, y, a = 256) => s => s.zidovi.push({ x, y, a, w: 96, h: 6, ek: s.units[s.active].team });
    for (const [id, c] of [['kovicnik', { a: 0, p: 100 }], ['sodcek', { a: 0, p: 100 }], ['rondela', { a: 0, p: 100 }], ['ostruzki', { a: 0, p: 100 }], ['termit', { a: 0, p: 100 }], ['kolut', { a: 0, p: 100 }], ['hrosc', { a: 0 }]]) {
      const q = uporabi(id, flat(), 300, 420, c, { pred: zid(360, 470) }); eq(ima(q.ev, 'zidzadet').length, 1, id); eq([q.v.hp, ima(q.ev, 'eksplozija').length], [100, 0], id);
    }
    const z = uporabi('zebljalnik', flat(), 300, 420, { a: 0 }, { pred: zid(360, 470) }); eq(z.v.hp, 100); eq(ima(z.ev, 'zarek')[0].k, 'zid');
    for (const id of ['dostava', 'lonec']) { const q = uporabi(id, flat(), 200, 700, { x: 700, y: 0 }, { pred: s => { for (const x of [620, 700, 780]) zid(x, 400, 0)(s); } }); eq(ima(q.ev, 'zidzadet').length, WEAPON[id].nebo.n, id); eq(q.v.hp, 100); }
    const s = nova(), u = me(s); put(s, u, 300); daj(s, 'zid'); eq(targetError(s, u, WEAPON.zid, 500, 400), 'predaleč'); step(s, { c: { k: 'tarca', x: 360, y: 460, a: 4 } }); eq([s.zidovi.length, s.stage, s.ops.length], [1, 'umik', 0]); teci(s); eq(s.zidovi.length, 1, 'v tuji potezi stoji'); doPoteze(s); step(s, { c: { k: 'konec' } }); teci(s); eq(s.zidovi.length, 0, 'ob svoji izgine');
  });

  /* ---------- Ctrl+Z ---------- */
  T('Ctrl+Z: vrne tla izpred prejšnje poteze, dvigne kovinarja, zavrne nespremenjena tla, dvakrat zapored, prva poteza', () => {
    const map = flat(), s = nova(map), u = me(s); put(s, u, 300); eq(targetError(s, u, WEAPON.ctrlz, 600, 500), 'tu se tla niso spremenila');
    const cela = hashMask(s.T.m), t = daj(s, 'ctrlz'); let ev = step(s, { c: { k: 'tarca', x: 600, y: 500 } }); eq([ima(ev, 'zavrnjeno').length, t.ammo.ctrlz], [1, 1], 'zaloga ostane');
    dig(s, { k: 'krog', x: 600, y: 500, r: 28 }); step(s, { c: { k: 'konec' } }); teci(s); doPoteze(s); const v = me(s); put(s, v, 600); ok(v.y > 520); const u2 = daj(s, 'ctrlz', 2), y = v.y;
    ev = step(s, { c: { k: 'tarca', x: 600, y: 510 } }); eq([ima(ev, 'uporaba').length, u2.ammo.ctrlz, s.stage], [1, 1, 'poteza']); eq(hashMask(s.T.m), cela, 'tla so cela'); ok(v.y < y && free(s.T, v.x, v.y), 'kovinar je dvignjen'); pravilna(s, map);
    ev = step(s, { c: { k: 'tarca', x: 600, y: 510 } }); eq([ima(ev, 'zavrnjeno').length, u2.ammo.ctrlz], [1, 1], 'drugič ni kaj vrniti'); teci(s, 20, () => false); step(s, { c: { k: 'konec' } }); teci(s); pravilna(s, map);
    const g = nova(map), a = me(g); g.turn = 1; put(g, a, 300); dig(g, { k: 'krog', x: 600, y: 500, r: 28 }); daj(g, 'ctrlz'); step(g, { c: { k: 'tarca', x: 600, y: 500 } }); eq(hashMask(g.T.m), cela, 'prva poteza'); pravilna(g, map);
    const j = nova(flat([{ k: 'prav', m: TLA, x: 500, y: 300, w: 200, h: 200 }])), b = me(j); dig(j, { k: 'krog', x: 600, y: 420, r: 40 }); put(j, b, 600, 430); eq(targetError(j, b, WEAPON.ctrlz, 600, 420), 'nekdo bi ostal v tleh');
  });

  /* ---------- Padalo ---------- */
  T('Padalo: samo v zraku, brez škode, veter in krmiljenje, samodejno ob hitrem padcu, skok ga odpne', () => {
    const stolp = o => flat([{ k: 'prav', m: TLA, x: 200, y: 200, w: 100, h: 300 }], o);
    const skoci = (o = {}) => { const s = nova(stolp(o.map)), u = me(s); s.wind = o.veter || 0; put(s, u, 290, 180); if (o.brez !== true) { daj(s, 'padalo', 1); s.teams[u.team].ammo.padalo = 1; } u.dir = 1; let ev = o.brez === true ? [] : step(s, { c: { k: 'ogenj' } }); eq(ima(ev, 'zavrnjeno').length, o.brez === true ? 0 : 1, 'na tleh'); ev = [];
      for (let i = 0; i < 900 && !(i > 60 && u.m === 'tla') && u.m !== 'ven'; i++) ev.push(...step(s, { m: i < 40 || o.m ? (o.m && i >= 40 ? o.m : DESNO) : o.odpni === i ? SKOK : 0, c: i === o.odpri ? { k: 'ogenj' } : null })); return { s, u, ev }; };
    const a = skoci({ odpri: 45 }); eq([a.u.dmg, a.s.stage, a.s.teams[a.u.team].ammo.padalo, a.s.teams[a.u.team].w], [0, 'poteza', 0, 'kovicnik']);
    const b = skoci(); eq(b.u.dmg, 0, 'samodejno'); eq(ima(b.ev, 'uporaba').length, 1); ok(skoci({ brez: true }).ev.some(e => e.e === 'padec'), 'brez padala boli');
    const v = skoci({ odpri: 45, veter: 10 }), l = skoci({ odpri: 45, veter: -10 }); ok(v.u.x > a.u.x + 80 && l.u.x < a.u.x, `veter ${l.u.x} ${a.u.x} ${v.u.x}`); ok(skoci({ odpri: 45, m: DESNO }).u.x > a.u.x + 50, 'krmiljenje');
    const o = skoci({ odpri: 45, odpni: 70 }); eq(ima(o.ev, 'odpeto').length, 1); const vv = skoci({ odpri: 45, map: { oblike: [{ k: 'prav', m: TLA, x: 200, y: 200, w: 100, h: 520 }] } }); eq(vv.u.out, 'voda');
  });

  /* ---------- ponovljivost ---------- */
  T('posnetek (JSON) sredi gorilnika, padala, gorenja termita, padanja paketov, z zidom in žarom se nadaljuje enako', () => {
    const preveri = (s, map, ime) => { const c = attach(JSON.parse(JSON.stringify(s)), map); eq(hashGame(c), hashGame(s), ime); for (let i = 0; i < 700; i++) { const v = { m: i % 90 < 30 ? DESNO : 0, c: i === 200 ? { k: 'konec' } : null }; step(s, v); step(c, v); } eq(hashGame(c), hashGame(s), ime + ' po 700 korakih'); };
    const hrib = flat([{ k: 'prav', m: TLA, x: 320, y: 300, w: 500, h: 200 }]);
    for (const [id, c, n] of [['gorilnik', { k: 'ogenj', a: 0 }, 70], ['termit', { k: 'ogenj', a: 60, p: 30 }, 90], ['dostava', { k: 'tarca', x: 600, y: 0 }, 50], ['lonec', { k: 'tarca', x: 600, y: 0 }, 160], ['zid', { k: 'tarca', x: 300, y: 400, a: 2 }, 5]]) { const s = nova(hrib), u = me(s); put(s, u, 300); daj(s, id); step(s, { c }); teci(s, n, () => false); preveri(s, hrib, id); }
    const m = flat([{ k: 'prav', m: TLA, x: 200, y: 200, w: 100, h: 300 }]), s = nova(m), u = me(s); put(s, u, 290, 180); daj(s, 'padalo'); for (let i = 0; i < 60; i++) step(s, { m: DESNO }); step(s, { c: { k: 'ogenj' } }); teci(s, 20, () => false); eq(u.m, 'pada'); preveri(s, m, 'padalo');
  });
  T('posnetek z 10 ekipami po dolgi tekmi je manjši od 25 kB', () => {
    const s = createGame(MAPS.l1, { seed: 'velik', teams: teams(10), units: 2, tTurn: 8, zaboji: 60 }), src = chaos('velik', [...PRVIH, ...WEAPONS.slice(12).map(w => w.id)], s.W); let naj = 0;
    for (let i = 0; i < 60000 && s.stage !== 'konec'; i++) { step(s, src.next().value); if (i % 200 === 0) naj = Math.max(naj, JSON.stringify(s).length); } ok(naj < 25000, naj + ' B'); return `${s.ops.length} posegov, ${naj} B`;
  });
}
