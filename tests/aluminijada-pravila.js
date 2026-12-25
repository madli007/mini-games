// Testi: Aluminijada 03 — nova orožja, zaboji, mine, sodi, dvig vode, strani, karte in potek celih tekem (games/aluminijada/engine).
import { hashGame, hashMask, hashText } from '../games/aluminijada/engine/hash.js';
import { at, build, JEKLO, KOVINA, LED, TLA } from '../games/aluminijada/engine/terrain.js';
import { attach, createGame, unitCounts } from '../games/aluminijada/engine/state.js';
import { step } from '../games/aluminijada/engine/step.js';
import { free, LEVO, DESNO, SKOK, GOR, DOL } from '../games/aluminijada/engine/unit.js';
import { explode, flyShot, launch } from '../games/aluminijada/engine/shots.js';
import { addItem, dropCrate } from '../games/aluminijada/engine/items.js';
import { targetError } from '../games/aluminijada/engine/target.js';
import { landed, surfaces, unitSpots } from '../games/aluminijada/engine/spots.js';
import { canUse } from '../games/aluminijada/engine/turn.js';
import { int, seedOf } from '../games/aluminijada/engine/rng.js';
import { DRUGO, SKUPINE, WEAPON, WEAPONS, ZABOJI } from '../games/aluminijada/data/weapons.js';
import { OBRATI } from '../games/aluminijada/data/obrati.js';
import { B } from '../games/aluminijada/data/balance.js';
import { karta, MAPS } from '../games/aluminijada/data/maps/index.js';
import { createZapis, vnosi, zapisi } from '../games/aluminijada/engine/zapis.js';
import { oceni, POSTAVITVE, privzeto, veljavne } from '../games/aluminijada/play/nastavitve.js';
import { Komentator, KOMENTARJI } from '../games/aluminijada/play/komentarji.js';
import { Vnos } from '../games/aluminijada/play/vnos.js';
import { lestvica, nagrade } from '../games/aluminijada/play/podelitev.js';

const team = (i, stran) => ({ obrat: OBRATI[i].id, imena: OBRATI[i].imena, ...(stran == null ? {} : { stran }) });
const teams = (n, strani) => Array.from({ length: n }, (_, i) => team(i, strani?.[i]));
const flat = (oblike = [], o = {}) => ({ id: 'x', W: 1200, H: 720, voda: 700, oblike: [{ k: 'prav', m: TLA, x: 0, y: 500, w: 1200, h: 220 }, ...oblike], mesta: [[200, 400], [900, 400], [400, 400], [700, 400], [1000, 400], [100, 400]], ...o });
const toTurn = s => { for (let i = 0; i < 6000 && s.stage !== 'poteza' && s.stage !== 'konec'; i++) step(s, null); };
const solo = (map, o = {}) => { const s = createGame(map, { seed: 1, teams: teams(2), units: 1, zaboji: 0, ...o }); toTurn(s); return s; };
const me = s => s.units[s.active], other = s => s.units.find(u => u !== me(s));
const put = (s, u, x, y) => { u.x = x; u.y = y; u.m = 'tla'; u.vx = u.vy = 0; while (free(s.T, u.x, u.y + 1) && u.y < s.H) u.y++; };
const give = (s, id) => { const t = s.teams[me(s).team]; s.round = Math.max(s.round, 3); s.turn = Math.max(2, s.turn); if (!t.ammo[id]) t.ammo[id] = 1; step(s, { c: { k: 'orozje', id } }); if (t.w !== id) throw new Error('orožja ni mogoče izbrati: ' + id); return t; };
const run = (s, n, stop) => { const ev = []; for (let i = 0; i < n; i++) { const e = step(s, null); ev.push(...e); if (stop?.(e)) break; } return ev; };
const has = (ev, k) => ev.filter(e => e.e === k);
/** Naključni vnosi, tudi za orožja z mestom; blizu kovinarja, da nosilec včasih uspe. */
function* chaos(seed, W = 2400) {
  const r = { rng: seedOf(seed) }; let s = null;
  for (;;) {
    const m = [0, LEVO, DESNO, LEVO, DESNO, LEVO | GOR, DESNO | GOR, DESNO | DOL][int(r, 0, 7)], n = int(r, 4, 50);
    for (let i = 0; i < n; i++) {
      const q = int(r, 0, 99);
      const c = q < 2 ? { k: 'orozje', id: WEAPONS[int(r, 0, WEAPONS.length - 1)].id } : q === 2 ? { k: 'ogenj', a: int(r, 0, 1023), p: int(r, 20, 100) } : q === 3 ? { k: 'cas', n: int(r, 1, 5) } : q < 6 ? s?.ops?.length && int(r, 0, 3) === 0 ? { k: 'tarca', x: Math.round(s.ops.at(-1).x), y: Math.round(s.ops.at(-1).y), a: 0 } : s?.active >= 0 && int(r, 0, 1) ? { k: 'tarca', x: Math.round(me(s).x) + int(r, -120, 120), y: Math.max(5, Math.round(me(s).y) - int(r, 0, 120)), a: int(r, 0, 7) } : { k: 'tarca', x: int(r, 0, W), y: int(r, 60, 640), a: int(r, 0, 7) } : null;
      s = yield { m: m | (int(r, 0, 24) === 0 ? SKOK : 0), c };
    }
  }
}

export function aluminijadaPravilaTests(test, { eq, ok }) {
  const T = (name, f) => test('aluminijada 3: ' + name, f);
  const near = (a, b, d, m) => ok(Math.abs(a - b) <= d, `${m}: ${a}, pričakovano ${b} ± ${d}`);
  /** Strel z orožjem na podlagi; vrne [stanje, dogodki]. */
  const shoot = (id, map, x, a, p, foe, o = {}) => {
    const s = solo(map, { voda: 0 }), u = me(s), v = other(s);
    put(s, u, x, o.y || 470); if (foe == null) v.m = 'ven'; else put(s, v, foe, 470);
    if (foe == null) s.cfg.vadba = true;                     // en sam kovinar: tekma se ne konča
    const t = give(s, id); if (o.dir) u.dir = o.dir;
    s.wind = 0;
    const n = t.ammo[id], c = WEAPON[id].kind === 'gradnja' || WEAPON[id].kind === 'tarca' ? { k: 'tarca', ...o.tarca } : { k: 'ogenj', a, p };
    const ev = [...step(s, { c }), ...run(s, 1400, e => e.some(q => q.e === 'poteza'))];
    return { s, ev, u, v, porabljeno: n < 0 ? 0 : n - t.ammo[id] };
  };

  /* ---------- podatki ---------- */
  T('podatki orožij: 30 orožij, skupine, vrste obnašanja, zaboji', () => {
    eq(WEAPONS.length, 30); eq(new Set([...WEAPONS, ...DRUGO].map(w => w.id)).size, 35);
    const kind = ['izstrelek', 'odlozeno', 'zarek', 'blizina', 'vrv', 'gradnja', 'tarca', 'dejanje', 'stanje', 'padalo', 'vozilo'];
    for (const w of WEAPONS) { ok(kind.includes(w.kind), w.id); ok(SKUPINE.some(([k]) => k === w.sk), w.id + ' skupina'); ok(w.opis && w.name && w.icon && (w.ammo !== 0 || w.zaboj) && w.od >= 1, w.id); ok(!w.crater || w.crater < (w.reach || 99), w.id + ' krater < doseg'); }
    for (const list of Object.values(ZABOJI)) for (const [id, n] of list) ok((WEAPON[id].ammo > 0 || WEAPON[id].zaboj) && n > 0, id);
  });

  /* ---------- orožja: ravna tla, rob karte, ob vodi, proti jeklu ---------- */
  T('vsako strelno orožje: ravna tla, tarča, rob karte, ob vodi in proti jeklu', () => {
    const wall = flat([{ k: 'prav', m: JEKLO, x: 560, y: 300, w: 30, h: 260 }]), shore = flat([{ k: 'prav', m: 0, x: 600, y: 0, w: 600, h: 720 }]), out = [];
    for (const id of ['kovicnik', 'sodcek', 'rondela', 'ostruzki', 'kolut', 'malica', 'hrosc']) {
      const w = WEAPON[id], p = { malica: 0, hrosc: 0, kolut: 60 }[id] ?? 45, foe = { malica: 525, hrosc: 620, kolut: 640 }[id];
      const a = shoot(id, flat(), 500, id === 'kolut' ? 20 : 90, p, foe, { dir: 1 });
      const boom = has(a.ev, 'eksplozija'); ok(boom.length === (w.drobci?.n || 1), `${id}: eksplozij ${boom.length}`); ok(hashMask(a.s.T.m) !== hashMask(build(a.s.karta).m), id + ': krater');
      if (foe) ok(a.v.hp < 100 || a.v.m === 'ven', `${id}: tarča ni zadeta`);
      eq(a.porabljeno, w.ammo < 0 ? 0 : 1, id + ': zaloga');
      const edge = shoot(id, flat(), 1185, 60, 100, null, { dir: 1 }); eq(edge.s.shots.length, 0, id + ': rob');
      const water = shoot(id, shore, 570, id === 'malica' ? 0 : 40, 90, null, { dir: 1 }); eq(water.s.shots.length, 0, id + ': voda');
      if (id !== 'malica') ok(has(water.ev, 'pljusk').length, id + ': pljusk');
      const steel = shoot(id, wall, 520, 0, 80, null, { dir: 1 }); let n = 0; for (let y = 300; y < 560; y++) for (let x = 560; x < 590; x++) n += at(steel.s.T, x, y) === JEKLO; eq(n, 260 * 30, id + ': jeklo ostane celo');
      out.push(`${id} ${foe ? 100 - a.v.hp : '—'}`);
    }
    return out.join(', ');
  });
  T('rondela: od kovine in jekla se odbije trikrat, v zemlji in na ledu poči takoj', () => {
    const box = m => flat([{ k: 'prav', m, x: 300, y: 300, w: 400, h: 20 }, { k: 'prav', m, x: 300, y: 480, w: 400, h: 20 }, { k: 'prav', m, x: 680, y: 300, w: 20, h: 200 }, { k: 'prav', m, x: 300, y: 300, w: 20, h: 200 }]);
    for (const [m, n] of [[KOVINA, 3], [JEKLO, 3], [TLA, 0], [LED, 0]]) { const r = shoot('rondela', box(m), 500, 100, 90, null); eq(has(r.ev, 'odboj').length, n, 'snov ' + m); eq(has(r.ev, 'eksplozija').length, 1); }
  });
  T('kolut: po klancu pospeši in udari močneje kot na ravnem', () => {
    const hill = flat([{ k: 'poli', m: TLA, p: [[100, 500], [100, 260], [160, 260], [520, 500]] }]);
    const a = shoot('kolut', hill, 130, 0, 12, 700, { dir: 1, y: 230 }), b = shoot('kolut', flat(), 560, 0, 20, 700, { dir: 1 });
    const da = 100 - a.v.hp, db = 100 - b.v.hp; ok(da > db + 8 && db >= 5, `klanec ${da}, ravno ${db}`); return `klanec ${da}, ravno ${db}`;
  });
  T('hrošč: zleze po steni in stropu, poči pri kovinarju ali po 8 s; lastnika na začetku ne zazna', () => {
    const roof = flat([{ k: 'prav', m: KOVINA, x: 560, y: 380, w: 60, h: 120 }]), s = solo(roof, { voda: 0 }), u = me(s); put(s, u, 500, 470); s.cfg.vadba = true; other(s).m = 'ven';
    give(s, 'hrosc'); u.dir = 1; step(s, { c: { k: 'ogenj' } });
    let top = 999, boom = 0, n = 0; while (!boom && n++ < 700) { for (const q of s.shots) if (q.w === 'hrosc') top = Math.min(top, q.y); boom = has(step(s, null), 'eksplozija').length; }
    ok(top < 381, 'na vrhu bloka: ' + top); near(n, 480, 6, 'poči po 8 s');
    const c = flat([{ k: 'prav', m: JEKLO, x: 0, y: 400, w: 1200, h: 20 }]), q = { w: 'hrosc', x: 500, y: 430, vx: 40, vy: -200, t: 0, fuse: 480, own: -1, out: 1, mir: 0, hop: 0, smer: 1 }, env = { T: build(c), units: [], water: 700, wind: 0 };
    for (let i = 0; i < 200; i++) flyShot(q, env); ok(q.lez && q.y <= 422 && Math.abs(q.x - 500) > 100, `strop: ${q.x}, ${q.y}`);
  });
  T('nosilec: 8 leg, ne prekrije kovinarja, zavrnjeno mesto ne vzame zaloge', () => {
    const map = flat(), base = () => { const s = solo(map, { voda: 0 }), u = me(s); put(s, u, 500, 470); put(s, other(s), 700, 470); return [s, u, give(s, 'nosilec')]; };
    for (const [c, err] of [[{ x: 500, y: 490, a: 0 }, 'na kovinarju'], [{ x: 700, y: 470, a: 4 }, 'na kovinarju'], [{ x: 760, y: 450, a: 0 }, 'predaleč'], [{ x: 560, y: 520, a: 0 }, 'v tleh'], [{ x: 560.5, y: 400 }, 'neveljavno mesto']]) {
      const [s, , t] = base(), h = hashMask(s.T.m), ev = step(s, { c: { k: 'tarca', ...c } }); eq(has(ev, 'zavrnjeno')[0]?.err, err); eq(t.ammo.nosilec, 3); eq(s.stage, 'poteza'); eq(hashMask(s.T.m), h);
    }
    const seen = new Set();
    for (let a = 0; a < 8; a++) { const [s, , t] = base(), ev = step(s, { c: { k: 'tarca', x: 580, y: 420, a } }); eq(has(ev, 'zgrajeno').length, 1, 'lega ' + a); eq(t.ammo.nosilec, 2); eq(s.stage, 'umik'); ok(at(s.T, 580, 420) === KOVINA); eq(hashMask(build(map, s.ops).m), hashMask(s.T.m)); seen.add(hashMask(s.T.m)); }
    eq(seen.size, 8, 'različnih leg');
    const edge = base(); put(edge[0], edge[1], 20, 470); eq(targetError(edge[0], edge[1], WEAPON.nosilec, 2, 420, 0), 'izven karte'); eq(targetError(edge[0], edge[1], WEAPON.nosilec, 60, 420, 0), '');
  });
  T('VPN: prestavi na prosto mesto; v tla, vodo ali ven ne gre in zaloga ostane', () => {
    const map = flat([{ k: 'prav', m: 0, x: 900, y: 0, w: 300, h: 720 }, { k: 'prav', m: JEKLO, x: 300, y: 300, w: 60, h: 60 }]), s = solo(map, { voda: 0 }), u = me(s); put(s, u, 500, 470); put(s, other(s), 100, 470);
    const t = give(s, 'vpn');
    for (const [x, y, err] of [[600, 560, 'v tleh'], [330, 330, 'v tleh'], [1000, 698, 'v vodi'], [-20, 300, 'izven karte'], [1199, 300, 'izven karte']]) { eq(has(step(s, { c: { k: 'tarca', x, y } }), 'zavrnjeno')[0]?.err, err, `${x},${y}`); eq(t.ammo.vpn, 1); eq(u.x, 500); }
    const ev = step(s, { c: { k: 'tarca', x: 640, y: 460 } }); eq(has(ev, 'skokvpn').length, 1); eq(u.x, 640); eq(t.ammo.vpn, 0); eq(s.stage, 'umik'); run(s, 60); eq(u.m, 'tla'); eq(u.dmg, 0);
  });
  T('od kroga in O11: ekipa, ki začne, v prvi potezi nima VPN; zaprto orožje se ne izbere', () => {
    const s = createGame(MAPS.m1, { seed: 5, teams: teams(3), zaboji: 0 }); toTurn(s); const a = me(s).team;
    ok(!canUse(s, a, WEAPON.vpn)); ok(!canUse(s, a, WEAPON.malica) && !canUse(s, a, WEAPON.kolut) && canUse(s, a, WEAPON.nosilec)); ok(!canUse(s, a, WEAPON.ostruzek), 'drobca ni mogoče izbrati');
    step(s, { c: { k: 'orozje', id: 'vpn' } }); eq(s.teams[a].w, 'kovicnik'); step(s, { c: { k: 'orozje', id: 'ostruzek' } }); eq(s.teams[a].w, 'kovicnik');
    step(s, { c: { k: 'konec' } }); toTurn(s); ok(canUse(s, me(s).team, WEAPON.vpn)); while (s.round < 2) { step(s, { c: { k: 'konec' } }); toTurn(s); } ok(canUse(s, a, WEAPON.vpn) && canUse(s, a, WEAPON.kolut) && !canUse(s, a, WEAPON.malica));
  });

  /* ---------- predmeti ---------- */
  T('mina: sproži se ob bližini, poči po 3 s; sod poči ob zadetku in sproži sosednjega', () => {
    const s = solo(flat(), { voda: 0 }), u = me(s); put(s, u, 500, 470); put(s, other(s), 900, 470); addItem(s, 'mina', 560, 499, { mir: 1 });
    run(s, 60); eq(s.items[0].t, -1); let ev = []; for (let i = 0; i < 60; i++) ev.push(...step(s, { m: DESNO })); eq(has(ev, 'mina').length, 1);
    let n = 0; ev = []; while (!has(ev, 'eksplozija').length && n++ < 300) ev = step(s, null); ok(n > 100 && n <= 180, 'korakov ' + n); eq(s.items.length, 0);
    const q = solo(flat(), { voda: 0 }), v = me(q); put(q, v, 300, 470); put(q, other(q), 640, 470); addItem(q, 'sod', 560, 499, { mir: 1 }); addItem(q, 'sod', 600, 499, { mir: 1 });
    step(q, { c: { k: 'orozje', id: 'zebljalnik' } }); step(q, { c: { k: 'ogenj', a: 0 } }); const e = run(q, 30); eq(has(e, 'eksplozija').map(x => x.w), ['sod', 'sod']); ok(other(q).dmg > 10 || other(q).hp < 95);
  });
  T('zaboj: pade s padalom na prosta tla, dotik ga pobere, malica ne gre čez največje zdravje, eksplozija ga uniči', () => {
    for (let q = 0; q < 30; q++) {
      const s = createGame(MAPS[['s1', 'm1', 'l1'][q % 3]], { seed: 'z' + q, teams: teams(2), mine: 0 }), ev = []; ok(dropCrate(s, ev), 'seme ' + q);
      run(s, 500); const i = s.items[0]; ok(!i || (i.mir && !i.pad && i.y < s.water), `seme ${q}: ${JSON.stringify(i)}`);
    }
    const s = solo(flat(), { voda: 0 }), u = me(s); put(s, u, 500, 470); u.hp = 90; addItem(s, 'zaboj', 520, 499, { mir: 1, v: 'malica' }); addItem(s, 'zaboj', 560, 499, { mir: 1, v: 'orozje', w: 'malica', n: 1 });
    const ev = []; for (let i = 0; i < 70; i++) ev.push(...step(s, { m: DESNO })); eq(has(ev, 'poberi').map(e => e.n), [10, 1]); eq(u.hp, 100); eq(s.teams[u.team].ammo.malica, 2); eq(s.teams[u.team].st.zab, 2);
    addItem(s, 'zaboj', 700, 499, { mir: 1, v: 'malica' }); const e = []; explode(s, 720, 495, WEAPON.kovicnik, e); eq(has(e, 'razbit').length, 1); run(s, 2); eq(s.items.length, 0);
  });
  T('zaboji med tekmo: največ 3 na karti, od 2. kroga; ugasnjeni jih ni', () => {
    const play = o => { const s = createGame(MAPS.m1, { seed: 'c', teams: teams(2), units: 2, mine: 0, voda: 0, ...o }); let max = 0, first = null, n = 0; for (let i = 0; i < 60000 && s.round < 14; i++) { for (const e of step(s, s.stage === 'poteza' ? { c: { k: 'konec' } } : null)) if (e.e === 'zaboj') { n++; first ??= s.round; } max = Math.max(max, s.items.length); } return [n, max, first]; };
    const [n, max, first] = play({ zaboji: 100 }); ok(n >= 3 && max === 3 && first === 2, `${n}, ${max}, ${first}`); eq(play({ zaboji: 0 })[0], 0);
  });
  T('konec šihta: opozorilo krog prej, potem voda po vsaki potezi za 12', () => {
    const s = createGame(MAPS.m1, { seed: 'v', teams: teams(3), units: 1, zaboji: 0, mine: 0, voda: 2 }), w0 = s.water, log = [];
    for (let i = 0; i < 20000 && s.turn < 10; i++) for (const e of step(s, s.stage === 'poteza' ? { c: { k: 'konec' } } : null)) { if (e.e === 'opozorilo' || e.e === 'konecsihta') log.push([e.e, s.round]); if (e.e === 'poteza') log.push(w0 - s.water); }
    eq(log, [0, 0, ['opozorilo', 2], 0, 0, 0, ['konecsihta', 3], 0, 12, 24, 36]);
  });

  /* ---------- strani ---------- */
  const order = (strani, n, o = {}) => { const s = createGame(MAPS.m1, { seed: o.seed || 's', teams: teams(strani.length, strani), units: 1, zaboji: 0, mine: 0, voda: 0 }), out = []; for (let i = 0; i < 90000 && out.length < n; i++) for (const e of step(s, s.stage === 'poteza' ? { c: { k: 'konec' } } : null)) if (e.e === 'poteza') out.push([s.teams[e.team].stran, e.team, s.round]); return [out, s]; };
  T('strani: 2:2 in 2:2:2 se izmenjujejo (A1, B1, A2, B2), krog obsega vse ekipe', () => {
    for (const strani of [[0, 1, 0, 1], [0, 0, 1, 1], [0, 1, 2, 0, 1, 2]]) {
      const n = strani.length, k = new Set(strani).size, first = createGame(MAPS.m1, { seed: 's', teams: teams(n, strani), units: 1, mine: 0 }).units[0];
      ok(first); const [o] = order(strani, n * 2); const all = o;
      for (let i = 0; i + k <= all.length; i += k) eq(new Set(all.slice(i, i + k).map(q => q[0])).size, k, 'strani po vrsti');
      for (let i = n - 1; i < all.length; i++) eq(new Set(all.slice(i - n + 1, i + 1).map(q => q[1])).size, n, 'vsaka ekipa enkrat v krogu');
    }
  });
  T('strani 3:1: izravnava kovinarjev in strani izmenično; krog, ko so bile vse', () => {
    eq(unitCounts([0, 0, 0, 1], 2), [2, 2, 2, 6]); eq(unitCounts([0, 0, 0, 1, 1], 1), [1, 1, 1, 2, 1]); eq(unitCounts([0, 1, 2], 3), [3, 3, 3]);
    const s = createGame(MAPS.m1, { seed: 1, teams: teams(4, [0, 0, 0, 1]), units: 2 }); eq([0, 1].map(q => s.units.filter(u => s.teams[u.team].stran === q).length), [6, 6]); eq(new Set(s.units.filter(u => u.team === 3).map(u => u.name)).size, 6, 'različna imena');
    const [o] = order([0, 0, 0, 1], 14); for (let i = 1; i < o.length; i++) ok(o[i][0] !== o[i - 1][0], 'izmenično');
    const one = o.filter(q => q[2] === 2).map(q => q[1]); eq(new Set(one).size, 4, 'v 2. krogu vse ekipe');
  });
  T('strani: izločen igralec zmaga s stranjo; škoda soigralcu ne šteje; hkratni konec je izenačen', () => {
    const start = strani => { const s = createGame(flat(), { seed: 3, teams: teams(4, strani), units: 1, zaboji: 0, voda: 0 }); toTurn(s); return s; };
    const s = start([0, 1, 0, 1]), a = me(s), side = s.teams[a.team].stran, mate = s.units.find(u => u !== a && s.teams[u.team].stran === side), foes = s.units.filter(u => s.teams[u.team].stran !== side);
    put(s, a, 420, 470); put(s, mate, 520, 470); put(s, foes[0], 535, 470); foes[1].m = 'ven'; mate.hp = 20; foes[0].hp = 10;
    step(s, { c: { k: 'ogenj', a: 0, p: 100 } }); for (let i = 0; i < 1500 && s.stage !== 'konec'; i++) step(s, null);
    eq(s.stage, 'konec'); eq(mate.m, 'ven'); eq(s.winner, side); const st = s.teams[a.team].st; eq(st.dmg, 10, 'samo nasprotnik'); eq(st.out, 1); eq(st.self, 0);
    const l = lestvica(s); eq(l[0].stran, side); eq(l[0].mesto, 1); eq(l[0].ekipe.length, 2); eq(l[1].mesto, 2); ok(nagrade(s).length > 0);
    const q = start([0, 0, 1, 1]), u = me(q); for (const v of q.units) { v.hp = 10; if (v !== u) v.m = 'ven'; } const f = q.units.find(v => q.teams[v.team].stran !== q.teams[u.team].stran); f.m = 'tla'; put(q, u, 500, 470); put(q, f, 515, 470);
    step(q, { c: { k: 'ogenj', a: 0, p: 100 } }); for (let i = 0; i < 1500 && q.stage !== 'konec'; i++) step(q, null); eq(q.winner, -1);
  });

  /* ---------- karte in začetek ---------- */
  T('karte: 2–10 ekip in do 20 kovinarjev; razmik 60, nihče ob vodi, ekipe premešane', () => {
    const out = [];
    for (const map of Object.values(MAPS)) {
      const M = build(map); ok(landed(M, map).every(([x, y]) => y < map.voda - 40), map.id); ok(surfaces(M, map).length > 40);
      for (let q = 0; q < 12; q++) {
        const n = q % 3 ? 20 : 8, p = unitSpots({ rng: seedOf(map.id + q) }, M, map, n);
        for (let i = 0; i < n; i++) { ok(free(M, p[i][0], p[i][1]) && !free(M, p[i][0], p[i][1] + 1), 'stoji'); ok(p[i][1] < map.voda - 35, 'nad vodo'); for (let j = 0; j < i; j++) ok(Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]) >= 60, 'razmik'); }
      }
      const s = createGame(map, { seed: 9, teams: teams(10), units: 2 }); eq(s.units.length, 20); ok((s.items.length >= 3 || (map.ekipe?.[1] ?? 10) < 10) && s.items.length <= map.mine + map.sodi + (map.zacetni?.length || 0), 'predmetov ' + s.items.length); eq(createGame(map, { seed: 9, teams: teams(3), units: 2 }).items.length, map.mine + map.sodi + (map.zacetni?.length || 0));
      for (const i of s.items) for (const u of s.units) ok(Math.hypot(i.x - u.x, i.y - u.y) > (i.k === 'zaboj' ? 30 : 50), 'predmet ob kovinarju');
      const two = createGame(map, { seed: 2, teams: teams(2), units: 4 }), order = [...two.units].sort((a, b) => a.x - b.x).map(u => u.team); for (let i = 0; i < 8; i += 2) ok(order[i] !== order[i + 1], 'premešane');
      out.push(`${map.id} ${surfaces(M, map).length}`);
    }
    return 'primernih tal: ' + out.join(', ');
  });

  /* ---------- ponovljivost, trajanje, hitrost ---------- */
  T('30 semen z vsemi 30 orožji: ponovitev zapisa da isti odtis, build(karta, ops) isto masko', () => {
    const used = {}, seen = {}; let all = 0x811c9dc5;
    for (let q = 0; q < 30; q++) {
      const map = MAPS[['s1', 'm1', 'l1'][q % 3]], strani = q % 2 ? [0, 1, 0, 1] : undefined, mk = () => { const s = createGame(map, { seed: 'k' + q, teams: teams(4, strani), units: 2, tTurn: 8, zaboji: 60, voda: 4 }); for (const t of s.teams) for (const w of WEAPONS) if (t.ammo[w.id] >= 0) t.ammo[w.id] = 9; s.round = 3; return s; };
      const s = mk(), z = createZapis(), src = chaos('k' + q, map.W);
      for (let i = 0; i < 9000 && s.stage !== 'konec'; i++) {
        const v = src.next(s).value; zapisi(z, v);
        for (const e of step(s, v)) { seen[e.e] = (seen[e.e] || 0) + 1; if (['uporaba', 'strel', 'odlozeno', 'zarek', 'zamah', 'zgrajeno', 'skokvpn', 'vrv'].includes(e.e)) used[e.w || 'kljuka'] = (used[e.w || 'kljuka'] || 0) + 1; }
        for (const u of s.units) if (u.m !== 'ven' && !free(s.T, u.x, u.y)) throw new Error(`seme ${q}, korak ${s.t}: ${u.m} v tleh na ${u.x}, ${u.y}`);
      }
      const h = hashGame(s), r = mk(); for (const v of vnosi(JSON.parse(JSON.stringify(z)))) step(r, v);
      eq(hashGame(r), h, 'seme ' + q); eq(hashMask(build(map, s.ops).m), hashMask(s.T.m), 'maska ' + q); all = hashText(h, all);
      const c = attach(JSON.parse(JSON.stringify(s)), map); for (let i = 0; i < 300; i++) { const v = src.next().value; step(s, v); step(c, v); } eq(hashGame(c), hashGame(s), 'nadaljevanje ' + q);
    }
    for (const w of WEAPONS) ok(used[w.id], 'ni bilo uporabljeno: ' + w.id);
    for (const e of ['zaboj', 'mina', 'poberi', 'razlet', 'dvig', 'zavrnjeno', 'razbit']) ok(seen[e], 'ni dogodka ' + e);
    return `${Object.entries(used).map(([k, v]) => k + ' ' + v).join(', ')} · odtis ${all}`;
  });
  T('50 tekem z naključnimi vnosi se konča najpozneje, ko voda prekrije karto', () => {
    let steps = 0, max = 0; const sum = {};
    for (let q = 0; q < 50; q++) {
      const map = MAPS[['s1', 'm1', 'l1'][q % 3]], n = 2 + q % 9, s = createGame(map, { seed: 'e' + q, teams: teams(n), units: n > 4 ? 2 : 3, tTurn: 3, voda: 3 }), src = chaos('e' + q, map.W);
      const lim = 3 * n + Math.ceil(map.H / B.waterUp) + n;
      while (s.stage !== 'konec') { step(s, src.next().value); steps++; ok(s.turn <= lim, `seme ${q}: poteza ${s.turn} od ${lim}, voda ${s.water}`); }
      max = Math.max(max, s.turn); sum[s.winner >= 0 ? 'zmaga' : 'izenačeno'] = (sum[s.winner >= 0 ? 'zmaga' : 'izenačeno'] || 0) + 1;
      eq(s.teams.filter(t => t.padla == null).length > 0, s.winner >= 0);
    }
    return `${steps} korakov, največ ${max} potez, ${JSON.stringify(sum)}`;
  });
  T('hitrost: 20 kovinarjev na karti L, korak pod 1 ms', () => {
    const s = createGame(MAPS.l1, { seed: 'h', teams: teams(10), units: 2, tTurn: 10, zaboji: 70 }), src = chaos('h'), t0 = Date.now(); let n = 0, naj = 0;
    while (n < 12000 && s.stage !== 'konec') { const a = performance.now(); step(s, src.next().value); naj = Math.max(naj, performance.now() - a); n++; }
    const a = (Date.now() - t0) / n; ok(a < 1, 'korak ' + a); return `korak ${a.toFixed(4)} ms, najdaljši ${naj.toFixed(1)} ms`;
  });

  /* ---------- nastavitve, ocena, komentarji ---------- */
  T('nastavitve: vse postavitve so veljavne, pokvarjene se popravijo, skupaj največ 20', () => {
    for (const p of POSTAVITVE) for (let n = 2; n <= 10; n++) {
      const c = veljavne({ postavitev: p.id, ekipe: OBRATI.slice(0, n).map(o => ({ obrat: o.id, ime: '' })), units: 4 }), cfg = c.tekma();
      ok(cfg.teams.length >= 2 && cfg.teams.length <= 10, p.id); ok(new Set(cfg.teams.map(t => t.stran)).size >= 2, p.id + ' ' + n); eq(new Set(cfg.teams.map(t => t.obrat)).size, cfg.teams.length);
      const s = createGame(karta(cfg.map), { seed: 1, ...cfg, teams: cfg.teams.map(t => ({ ...t, imena: [] })) }); ok(s.units.length <= 20, `${p.id} ${n}: ${s.units.length}`);
    }
    const bad = veljavne({ ekipe: [{ obrat: 'nic' }, null, { obrat: 'llt', ime: 'x'.repeat(99) }, { obrat: 'llt' }], units: 99, hp: -1, tTurn: 'a', map: '??', postavitev: 7, zaboji: 5, voda: 'x' }); ok(bad.ekipe.length >= 2 && bad.ekipe.every(t => t.ime.length <= 14)); createGame(karta(bad.tekma().map), { seed: 1, ...bad.tekma() });
    eq([2, 3, 4, 5, 10].map(n => privzeto(n).units), [3, 2, 2, 2, 2]); eq([2, 3, 4, 6, 10].map(n => privzeto(n).tTurn), [45, 45, 30, 20, 20]);
  });
  T('počasna prizorišča imajo zgodnejši dvig vode; ročna izbira in več ekip ga ne podaljšata', () => {
    const po = (map, n, o = {}) => veljavne({ map, ekipe: OBRATI.slice(0, n).map(q => ({ obrat: q.id })), ...o }).tekma().voda;
    eq(['livarna', 'stiskalnica', 'newyork', 'razvoj', 'menza', 'kovacija', 'm1', 'o:grici:m:k7f2q9'].map(m => po(m, 2)), [9, 6, 8, 6, 10, 12, 12, 12]); eq([po('razvoj', 2, { voda: 16 }), po('razvoj', 7), po('livarna', 6)], [16, 3, 8]);
    eq(veljavne({ map: 'razvoj', ekipe: [{ obrat: 'llt' }, { obrat: 'ft', bot: 'kovinar' }] }, true).dejansko.voda, 6);
  });
  T('ocena trajanja iz trajanj stopenj', () => {
    const out = []; for (const n of [2, 4, 6, 10]) { const p = privzeto(n), h = privzeto(n, true); out.push(`${n}: ${oceni({ ekip: n, ...p }).min.toFixed(0)} min (hitra ${oceni({ ekip: n, ...h }).min.toFixed(0)})`); ok(oceni({ ekip: n, ...p }).min <= (n <= 4 ? 15 : 20), 'privzeto ' + n); ok(oceni({ ekip: n, ...h }).min < oceni({ ekip: n, ...p }).min, 'hitra ' + n); }
    return out.join(', ');
  });
  T('komentarji: iz semena, brez ponavljanja in brez imen podjetij', () => {
    const a = new Komentator('q'), b = new Komentator('q'), k = Object.keys(KOMENTARJI); eq(Array.from({ length: 30 }, () => a.izberi(k[0])), Array.from({ length: 30 }, () => b.izberi(k[0])));
    for (const [id, list] of Object.entries(KOMENTARJI)) { const c = new Komentator(1), seen = new Set(list.map(() => c.izberi(id))); eq(seen.size, list.length, id); for (const t of list) ok(!OBRATI.some(o => new RegExp(`\\b${o.ime}\\b`, 'i').test(t)) && !/impol/i.test(t), t); }
  });
  T('telefon: moč iz držanja »Ogenj«, poteg da samo smer, hiter dotik in prekinitev ne ustrelita; miška strelja s klikom', () => {
    const imel = 'window' in globalThis; if (!imel) globalThis.window = new EventTarget();
    try {
      const s = solo(flat()), el = new EventTarget(), cv = Object.assign(new EventTarget(), { getBoundingClientRect: () => ({ left: 0, top: 0 }), setPointerCapture() {} }), namigi = [];
      const v = new Vnos(cv, { state: () => s, cam: { w: 800, h: 400 }, active: () => true, onHint: t => namigi.push(t) }); v.fireButton(el, () => false);
      const po = (t, na, o = {}) => na.dispatchEvent(Object.assign(new Event(t, { cancelable: true }), { pointerId: 1, pointerType: 'touch', button: 0, clientX: 0, clientY: 0, ...o }));
      const drzi = (n, konec = 'pointerup', o) => { po('pointerdown', el, o); const c = []; for (let i = 0; i < n; i++) { const q = v.sample().c; if (q?.k === 'meri') step(s, { c: q }); c.push(q); } po(konec, el, o); if (konec === 'pointerup') el.dispatchEvent(new Event('click')); for (let i = 0; i < 5; i++) c.push(v.sample().c); return c.filter(q => q?.k === 'ogenj'); };
      eq(drzi(3), []); eq(namigi.length, 1); eq(drzi(40, 'pointercancel'), []);
      const p0 = v.now.p; v.ptr.set(1, { x: 100, y: 200, x0: 100, y0: 200, mode: 'meri' }); v.move({ pointerId: 1, pointerType: 'touch', clientX: 100, clientY: 60 }); eq([v.now.a, v.now.p], [256, p0]); v.ptr.clear();
      const a = drzi(40); eq(a.length, 1); eq([a[0].a, a[0].p], [256, 50]); eq(drzi(200).map(q => q.p), [100]);
      v.aim = { a: 128, p: 33 }; eq(drzi(20, 'pointerup', { pointerType: 'mouse' }).map(q => q.p), [33]); v.destroy();
    } finally { if (!imel) delete globalThis.window; }
  });
}
