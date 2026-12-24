// Testi: Aluminijada 11 — prizorišča (šest pripravljenih kart), tekoči trakovi, zaboji po etažah, izbirnik karte (games/aluminijada/data/maps, engine/trakovi.js, play/karta.js).
import { MAPS, primerna, PRIZORISCA } from '../games/aluminijada/data/maps/index.js';
import { hashGame, hashMask, hashText } from '../games/aluminijada/engine/hash.js';
import { addItem, dropCrate } from '../games/aluminijada/engine/items.js';
import { preveri, VELIKOSTI } from '../games/aluminijada/engine/ozemlja.js';
import { attach, clone, createGame } from '../games/aluminijada/engine/state.js';
import { step } from '../games/aluminijada/engine/step.js';
import { at, build, JEKLO, TLA } from '../games/aluminijada/engine/terrain.js';
import { TEK } from '../games/aluminijada/engine/trakovi.js';
import { DESNO, free } from '../games/aluminijada/engine/unit.js';
import { spawn } from '../games/aluminijada/engine/shots.js';
import { Komentator } from '../games/aluminijada/play/komentarji.js';
import { OBRATI } from '../games/aluminijada/data/obrati.js';

const ekipe = n => Array.from({ length: n }, (_, i) => ({ obrat: OBRATI[i].id, imena: OBRATI[i].imena }));
/** Zlati odtisi: maska/mesta. Stare tri karte se s fazo 11 niso smele spremeniti. */
const ZLATE = { s1: 'b18c1655/afc7a232', m1: '226ca6e1/462425c9', l1: 'cd30fede/bc7459d1', livarna: 'dac91b2b/ae8c2a96', stiskalnica: '9f95bb8d/75325664', valjarna: 'f6953f8d/9d8f2563', kovacija: '68f96eff/3ab79a7b', skladisce: 'fb15da8/cab22462', alcad: '5fb6f121/17b27a58' };

export function aluminijadaKarteTests(test, { eq, ok }) {
  const T = (name, f) => test('aluminijada karte: ' + name, f);
  const maske = {}, maska = m => (maske[m.id] ||= build(m));

  T('prizorišča prestanejo preverjanje: zapolnjenost, delež jekla, mesta', () => {
    eq(PRIZORISCA.length, 6);
    for (const m of PRIZORISCA) {
      const v = VELIKOSTI[m.vel.toLowerCase()]; eq(preveri(m, { naj: m.mesta.length, ...m.meje, T: maska(m) }), [], m.id); eq(m.W, v.W, m.id); ok(m.mesta.length >= v.naj, m.id + ': mest');
      ok(m.ime && m.opis && m.posebnost && m.posebnost.length < 34 && m.prostor === m.id && m.izgled.length === 3 && m.tla.barva.length === 3, m.id + ': opis');
      ok(m.meje.jeklo <= (m.id === 'kovacija' ? 0.2 : 0.15), m.id + ': jeklo'); ok(!at(maska(m), 1, 1) || m.strop, m.id + ': nebo');
    }
    eq([MAPS.livarna.tekocina, MAPS.alcad.strop, MAPS.alcad.nadstropja, MAPS.valjarna.trakovi.length], ['talina', 1, 1, 6]);
  });
  T('zlati odtisi vseh devetih ročnih kart', () => {
    for (const [id, m] of Object.entries(MAPS)) eq(`${hashMask(maska(m).m).toString(16)}/${hashText(JSON.stringify(m.mesta)).toString(16)}`, ZLATE[id], id);
  });
  T('na vsako prizorišče gre 20 kovinarjev; 50 semen brez napake, vsi stojijo na suhem', () => {
    for (const m of PRIZORISCA) {
      for (let i = 0; i < 50; i++) {
        const n = i ? m.ekipe[0] + i % (m.ekipe[1] - m.ekipe[0] + 1) : 10, s = createGame(m, { seed: 'post' + i, teams: ekipe(n), units: 2 });
        if (!i) eq(s.units.length, 20); for (const u of s.units) ok(!free(s.T, u.x, u.y + 1) && free(s.T, u.x, u.y) && u.y < m.voda - 20, `${m.id} ${i}: ${u.x},${u.y}`);
      }
    }
  });

  /* ---------- trakovi ---------- */
  const TR = MAPS.valjarna.trakovi;
  T('Valjarna: trak se konča nad tlemi ali drugim trakom, nikoli nad vodo; noben kovinar ne začne na njem', () => {
    const m = MAPS.valjarna, t = maska(m);
    for (const q of TR) {
      const x = q.v > 0 ? q.x + q.w + 8 : q.x - 8; let y = q.y; while (y < m.voda && !at(t, x, y)) y++; ok(y < m.voda, `trak ${q.x},${q.y}: konec nad vodo`);
      ok(q.w >= 260 && q.w <= 340 && Math.abs(q.v) === 30, 'mere'); for (let i = q.x + 2; i < q.x + q.w; i += 10) eq(at(t, i, q.y + 5), JEKLO);
      for (const [a, b] of m.mesta) ok(!(a > q.x - 10 && a < q.x + q.w + 10 && Math.abs(b - q.y) < 4), 'mesto na traku');
    }
  });
  const karta = (oblike = [], o = {}) => ({ id: 'x', W: 1200, H: 720, voda: 700, oblike: [{ k: 'prav', m: TLA, x: 0, y: 500, w: 1200, h: 220 }, { k: 'prav', m: JEKLO, x: 300, y: 400, w: 300, h: 12 }, ...oblike], mesta: [[100, 499], [1000, 499], [800, 499], [900, 499]], trakovi: [{ x: 300, y: 400, w: 300, v: 30 }], ...o });
  const nova = (map = karta(), o = {}) => { const s = createGame(map, { seed: 1, teams: ekipe(2), units: 1, zaboji: 0, voda: 0, mine: 0, ...o }); while (s.stage !== 'poteza') step(s, null); s.wind = 0; return s; };
  const me = s => s.units[s.active], put = (s, u, x, y = 380) => { u.x = x; u.y = y; u.m = 'tla'; u.vx = u.vy = 0; while (free(s.T, u.x, u.y + 1) && u.y < s.H) u.y++; };
  /** Strel z žebljalnikom v tla in nato n korakov. */
  const strel = s => { s.teams[me(s).team].w = 'kovicnik'; step(s, { c: { k: 'orozje', id: 'zebljalnik' } }); step(s, { c: { k: 'ogenj', a: 256 } }); for (let i = 0; i < 400 && !s.trak; i++) { if (s.stage === 'poteza') step(s, i % 20 ? null : { c: { k: 'ogenj', a: 256 } }); else step(s, null); } };
  const vsi = (s, n = TEK + 2) => { const ev = []; for (let i = 0; i < n; i++) ev.push(...step(s, null)); return ev; };

  T('po strelu trak premakne kovinarja, granato, mino in zaboj za 120 ± 2; na tleh se nič ne premakne', () => {
    const s = nova(), v = s.units.find(u => u !== me(s)); put(s, v, 340); const st = { x: v.x };
    const mina = addItem(s, 'mina', 370, 399, { mir: 1 }), zaboj = addItem(s, 'zaboj', 400, 399, { v: 'malica', mir: 1 }), sod = addItem(s, 'sod', 430, 399, { mir: 1 }), tla = addItem(s, 'zaboj', 700, 499, { v: 'malica', mir: 1 });
    strel(s); ok(s.trak > 0 && s.trak <= TEK, 'stečejo'); const g = spawn(s, { w: 'sodcek', x: 460, y: 397, vx: 0, vy: 0, t: 1, own: me(s).id, out: 1, hop: 0, fuse: 299, mir: 1 }), gx = g.x, k = s.trak; vsi(s);
    eq(s.trak, 0); for (const [ime, q, x0] of [['kovinar', v, st.x], ['mina', mina, 370], ['zaboj', zaboj, 400], ['sod', sod, 430]]) ok(Math.abs(q.x - x0 - 120) <= 2, `${ime}: ${q.x - x0}`);
    ok(s.shots.includes(g) && Math.abs(g.x - gx - k / 2) <= 2, 'granata: ' + (g.x - gx)); eq(tla.x, 700);
  });
  T('ob steni kovinar obstane, čez rob pade po običajnih pravilih; hoja se sešteje s trakom', () => {
    const a = nova(karta([{ k: 'prav', m: JEKLO, x: 420, y: 340, w: 20, h: 60 }])), u = a.units.find(q => q !== me(a)); put(a, u, 380); strel(a); vsi(a); ok(u.x > 400 && u.x < 416 && u.y > 396, 'stena: ' + u.x); eq(u.m, 'tla');
    const b = nova(), v = b.units.find(q => q !== me(b)); put(b, v, 560); const hp = v.hp; strel(b); vsi(b, 300); ok(v.x > 598 && v.y > 490, `rob: ${v.x},${v.y}`); ok(v.dmg + hp - v.hp > 0 && v.dmg + hp - v.hp <= 40, 'padec 100 enot boli po običajnih pravilih');
    const c = nova(), w = me(c); put(c, w, 330); strel(c); const x = w.x, n = Math.min(c.trak, 60); for (let i = 0; i < n; i++) step(c, { m: DESNO }); const hoja = w.x - x; const d = nova(karta([], { trakovi: undefined })), z = me(d); put(d, z, 330); strel2(d); const x2 = z.x; for (let i = 0; i < n; i++) step(d, { m: DESNO }); ok(Math.abs(hoja - (z.x - x2) - n / 2) <= 2, `hoja ${hoja}, brez ${z.x - x2}`);
  });
  function strel2(s) { step(s, { c: { k: 'orozje', id: 'zebljalnik' } }); for (let i = 0; i < 300 && s.stage === 'poteza'; i++) step(s, i % 20 ? null : { c: { k: 'ogenj', a: 256 } }); }
  T('ob koncu poteze brez strela trak miruje; umiritev počaka na trak; dogodek pride enkrat', () => {
    const s = nova(), v = s.units.find(u => u !== me(s)); put(s, v, 340); const x = v.x; const t0 = s.turn; for (let i = 0; i < 4000 && s.turn === t0; i++) { step(s, null); eq(s.trak, 0); } ok(s.turn > t0, 'ura je iztekla'); eq(v.x, x);
    const b = nova(); strel(b); let n = b.trak === TEK ? 0 : 1, t = b.turn; for (let i = 0; i < 600 && b.turn === t; i++) { for (const e of step(b, i ? null : { c: { k: 'konec' } })) if (e.e === 'trak') n++; if (b.trak) ok(b.stage === 'umik' || b.stage === 'umiritev', b.stage); } eq(n, 1);
    ok(!('trak' in createGame(MAPS.m1, { seed: 1, teams: ekipe(2) })), 'druge karte brez polja');
  });
  T('posnetek sredi teka traku da isti odtis', () => {
    const s = nova(MAPS.valjarna, { ekip: 4, units: 2, mine: 1, zaboji: 60 }); put(s, s.units.find(u => u !== me(s)), TR[0].x + 40, TR[0].y - 2); strel(s); vsi(s, 90); ok(s.trak > 0);
    const a = attach(JSON.parse(JSON.stringify(s)), MAPS.valjarna), b = clone(s); eq(hashGame(a), hashGame(s)); for (let i = 0; i < 700; i++) { step(s, null); step(a, null); step(b, null); } eq([hashGame(a), hashGame(b)], [hashGame(s), hashGame(s)]);
  });

  /* ---------- Alcad ---------- */
  T('Alcad: zaboji v 200 poskusih pristanejo v obeh etažah, vsi pod stropom', () => {
    const m = MAPS.alcad, n = [0, 0]; let vseh = 0;
    for (let i = 0; i < 200; i++) { const s = createGame(m, { seed: 'z' + i, teams: ekipe(2), units: 2, mine: 0 }); if (!dropCrate(s, [])) continue; vseh++; const q = s.items.at(-1); for (let k = 0; k < 900 && !q.mir; k++) step(s, null); ok(q.mir && q.y > 322, `seme ${i}: ${q.y}`); n[q.y > 400 ? 1 : 0]++; }
    ok(vseh > 190, 'pristalo ' + vseh); ok(n[0] > 40 && n[1] > 40, 'etaži: ' + n.join(':')); return `zgoraj ${n[0]}, spodaj ${n[1]}`;
  });

  /* ---------- izbira in besedila ---------- */
  T('talina ima svoja obvestila; velikost karte in število ekip', () => {
    const k = new Komentator('t'), s = createGame(MAPS.livarna, { seed: 1, teams: ekipe(2) }); for (const e of ['opozorilo', 'konecsihta']) { const o = k.dogodki(s, [{ e }]); ok(/alina/.test(o.txt) && !/oda /.test(o.txt), o.txt); }
    const v = k.dogodki(createGame(MAPS.m1, { seed: 1, teams: ekipe(2) }), [{ e: 'opozorilo' }]); ok(/voda/.test(v.txt)); eq([primerna(MAPS.alcad, 4), primerna(MAPS.alcad, 5), primerna(MAPS.valjarna, 3), primerna(MAPS.valjarna, 10)], [true, false, false, true]);
  });
}
