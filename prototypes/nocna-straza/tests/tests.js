/* Nočna straža (prototip) — testi pravil. Zagon: node prototypes/nocna-straza/tests/run-node.mjs */
import { rngFrom, rint } from '../../../games/arkana/engine/rng.js';
import { playOut, bigHit } from '../bot.js';
import { H, W, at, foes, heroes, unitById } from '../rules/board.js';
import { applyAction, arriving, createBattle, forecast, legalActions, moveActions, preview, LAYOUTS } from '../rules/battle.js';
import { CARDS, cardActions, cardBlock } from '../rules/cards.js';
import { FOES } from '../rules/enemies.js';
import { addStar, context, pushAll, explode } from '../rules/push.js';

const eq = (a, b, m) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error(`${m || 'razlika'}: ${x} ≠ ${y}`); };
const ok = (v, m) => { if (!v) throw new Error(m || 'ni res'); };
const RIGHT = 1, UP = 0, DOWN = 2, LEFT = 3;

/* Prazno bojišče: samo podane enote in predmeti. 'V3' na koncu ni potreben — id je po vrsti a, b, c … */
function field({ foe = [], hero = [], obj = [], late = [] } = {}) {
  const s = createBattle({ seed: 1, layout: 'A' });
  s.units = [
    ...hero.map(([kind, x, y, hp]) => ({ id: kind, side: 'hero', kind, x, y, hp: hp ?? 10, max: 10, down: false })),
    ...foe.map(([kind, x, y, dir], i) => ({ id: 'abcdef'[i], side: 'foe', kind, x, y, hp: FOES[kind].hp, max: FOES[kind].hp, heavy: !!FOES[kind].heavy, intent: dir == null ? null : { dir }, dizzy: false })),
  ];
  s.objs = obj.map(([type, x, y], i) => ({ id: `o${i}`, type, x, y }));
  s.late = late.map(([turn, kind, x, y]) => ({ turn, kind, x, y }));
  return s;
}
function shove(s, id, power, dir = RIGHT) {
  const c = context(s), e = unitById(s, id) || s.objs.find(o => o.id === id);
  pushAll(c, e, dir, power);
  const dmg = {};
  for (const ev of c.ev) if (ev.t === 'dmg') dmg[ev.id] = (dmg[ev.id] || 0) + ev.n;
  const last = u => { let p = null; for (const ev of c.ev) if (ev.t === 'step' && ev.id === u) p = [ev.x, ev.y]; return p; };
  return { s, dmg, ev: c.ev, dead: c.ev.filter(v => v.t === 'die').map(v => v.id), last };
}
const pos = (s, id) => { const u = unitById(s, id); return u ? [u.x, u.y] : null; };
const hand = (s, ...cards) => {
  s.hand = cards; s.deck = Object.keys(CARDS).filter(k => !cards.includes(k)); s.discard = []; s.star = 8;
  return s;
};
const card = (s, id, x, y, dir) => applyAction(s, { t: 'card', card: id, x, y, ...(dir == null ? {} : { dir }) });

const T = {
  '1 prosta pot': () => { const r = shove(field({ foe: [['vedomec', 2, 3]] }), 'a', 2); eq(pos(r.s, 'a'), [4, 3]); eq(r.dmg, {}); },
  '2 rob po enem koraku': () => { const r = shove(field({ foe: [['vedomec', 4, 3]] }), 'a', 2); eq(pos(r.s, 'a'), [5, 3]); eq(r.dmg, { a: 2 }); },
  '3 tik ob robu': () => { const r = shove(field({ foe: [['vedomec', 5, 3]] }), 'a', 2); eq(pos(r.s, 'a'), [5, 3]); eq(r.dmg, { a: 3 }); },
  '3b skala je kot rob': () => { const r = shove(field({ foe: [['vedomec', 2, 3]], obj: [['rock', 3, 3]] }), 'a', 2); eq(pos(r.s, 'a'), [2, 3]); eq(r.dmg, { a: 3 }); eq(r.s.objs.length, 1); },
  '4 trk dveh': () => { const r = shove(field({ foe: [['vedomec', 2, 3], ['vedomec', 3, 3]] }), 'a', 2); eq(r.dmg, { a: 3, b: 3 }); eq(pos(r.s, 'a'), [2, 3]); eq(pos(r.s, 'b'), [4, 3]); },
  '5 domino treh': () => {
    const r = shove(field({ foe: [['vedomec', 2, 3], ['vedomec', 4, 3], ['vedomec', 5, 3]] }), 'a', 3);
    eq(r.dmg, { a: 3, b: 5, c: 2 }); eq(pos(r.s, 'a'), [3, 3]); eq(r.dead, ['b']); eq(r.s.stats.domino, 2); eq(r.s.stats.best, 10);
  },
  '6 vodnjak': () => { const r = shove(field({ foe: [['vedomec', 2, 2]], obj: [['well', 3, 2]] }), 'a', 1); eq(r.dead, ['a']); eq(r.s.stats.env, 1); eq(r.s.objs.length, 1); },
  '7 sod': () => {
    const r = shove(field({ foe: [['vedomec', 2, 3]], hero: [['krpan', 4, 4]], obj: [['barrel', 3, 3]] }), 'a', 2);
    eq(r.dmg, { a: 6, krpan: 3 }); eq(r.s.objs, []);
  },
  '8 hlodi': () => {
    const r = shove(field({ foe: [['vedomec', 2, 3], ['vedomec', 5, 3]], obj: [['logs', 3, 3]] }), 'a', 2);
    eq(r.dmg, { a: 3, b: 3 }); eq(r.s.objs, []); eq(r.ev.find(e => e.t === 'logs').cells, [[4, 3], [5, 3]]);
  },
  '9 težek': () => { const r = shove(field({ foe: [['volkodlak', 2, 3]] }), 'a', 2); eq(pos(r.s, 'a'), [3, 3]); },
  '10 porinjen sod': () => {
    const r = shove(field({ foe: [['vedomec', 4, 3]], obj: [['barrel', 1, 3]] }), 'o0', 3);
    const e = r.ev.find(v => v.t === 'explode'); eq([e.x, e.y], [3, 3]); eq(r.dmg, { a: 5 });
  },
  'sod v vodnjaku izgine brez eksplozije': () => {
    const r = shove(field({ obj: [['barrel', 1, 3], ['well', 2, 3]] }), 'o0', 2);
    ok(!r.ev.some(e => e.t === 'explode')); eq(r.s.objs.map(o => o.type), ['well']);
  },
  'hlodi se ustavijo ob skali in sprožijo sod': () => {
    let r = shove(field({ foe: [['vedomec', 1, 3], ['vedomec', 4, 3]], obj: [['logs', 2, 3], ['rock', 3, 3]] }), 'a', 1);
    eq(r.dmg, { a: 2 });
    r = shove(field({ foe: [['vedomec', 1, 3]], obj: [['logs', 2, 3], ['barrel', 4, 3]] }), 'a', 1);
    ok(r.ev.some(e => e.t === 'explode')); eq(r.s.objs, []);
  },
  'verižna eksplozija, skladovnica ostane': () => {
    const s = field({ foe: [['volkodlak', 4, 3]], obj: [['barrel', 2, 3], ['barrel', 3, 3], ['logs', 1, 3]] }), c = context(s);
    explode(c, s.objs[0]);
    eq(c.ev.filter(e => e.t === 'explode').length, 2); eq(unitById(s, 'a').hp, 4); eq(s.objs.map(o => o.type), ['logs']);
  },
  'enota z 0 zdravja še leti in podre naslednjo': () => {
    const s = hand(field({ hero: [['krpan', 1, 3]], foe: [['vedomec', 2, 3], ['vedomec', 4, 3]] }), 'cokla');
    const r = card(s, 'cokla', 2, 3, RIGHT);   // 4 škode ubijejo takoj, nato let 3 → trk 1 + 2
    eq(r.state.stats, { env: 0, hit: 1, own: 0, domino: 1, best: 6 });
    eq(unitById(r.state, 'b').hp, 1);
    ok(r.events.findIndex(e => e.t === 'die') > r.events.findIndex(e => e.t === 'bump'));
  },
  'trk junaka': () => { const r = shove(field({ hero: [['vila', 5, 3]] }), 'vila', 2); eq(r.dmg, { vila: 3 }); eq(unitById(r.s, 'vila').hp, 7); },
  'junak v vodnjaku obleži': () => { const r = shove(field({ hero: [['vila', 2, 3]], obj: [['well', 3, 3]] }), 'vila', 1); ok(unitById(r.s, 'vila').down); eq(at(r.s, 3, 3).type, 'well'); },
  'premaga okolje: +1 ★': () => {
    const s = hand(field({ hero: [['krpan', 1, 3]], foe: [['mora', 2, 3], ['vedomec', 0, 0]], obj: [['well', 3, 3]] }), 'sunek'); s.star = 2;
    eq(card(s, 'sunek', 2, 3, RIGHT).state.star, 4);
  },

  'premet čez ramo': () => {
    const s = hand(field({ hero: [['klepec', 3, 3]], foe: [['vedomec', 2, 3]] }), 'met');
    const r = card(s, 'met', 2, 3, RIGHT);
    eq(pos(r.state, 'a'), [5, 3]); eq(pos(r.state, 'klepec'), [3, 3]); eq(unitById(r.state, 'a').hp, 3);
  },
  'premet v vodnjak (tudi težek)': () => {
    for (const kind of ['vedomec', 'volkodlak']) {
      const s = hand(field({ hero: [['klepec', 3, 3]], foe: [[kind, 2, 3], ['mora', 0, 0]], obj: [['well', 4, 3]] }), 'met');
      const r = card(s, 'met', 2, 3, RIGHT);
      eq(r.state.units.length, 2); eq(r.state.stats.env, 1);
    }
  },
  'hrast: sredina, levo, desno': () => {
    const s = hand(field({ hero: [['klepec', 1, 3]], foe: [['vedomec', 2, 3], ['vedomec', 2, 2], ['vedomec', 2, 4]] }), 'hrast');
    const r = card(s, 'hrast', 2, 3, RIGHT);
    eq(r.events.filter(e => e.t === 'hit').map(e => e.id), ['a', 'b', 'c']);
    eq(foes(r.state).map(u => [u.x, u.y, u.hp]), [[5, 3, 2], [5, 2, 2], [5, 4, 2]]);
    eq(r.state.star, 5);
  },
  'udarec ob tla: gor, desno, dol, levo; sod šteje, junak ne': () => {
    const s = hand(field({ hero: [['krpan', 3, 3], ['vila', 3, 4]], foe: [['vedomec', 3, 2], ['mora', 2, 3]], obj: [['barrel', 4, 3]] }), 'tla');
    const r = card(s, 'tla', 3, 3);
    eq(r.events.filter(e => e.t === 'hit').map(e => e.id), ['a', 'o0', 'b']);
    eq(pos(r.state, 'vila'), [3, 4]);
  },
  'vabeči klic se ustavi pred Vilo': () => {
    const s = hand(field({ hero: [['vila', 1, 3]], foe: [['vedomec', 3, 3]] }), 'klic');
    const r = card(s, 'klic', 3, 3, LEFT);
    eq(pos(r.state, 'a'), [2, 3]); ok(!r.events.some(e => e.t === 'bump'));
    eq(cardActions(r.state, 'klic'), [], 'sosednje enote ni kam vabiti');
  },
  'vabeči klic potegne v vodnjak na poti': () => {
    const s = hand(field({ hero: [['vila', 1, 3]], foe: [['vedomec', 4, 3], ['mora', 0, 0]], obj: [['well', 3, 3]] }), 'klic');
    eq(card(s, 'klic', 4, 3, LEFT).state.stats.env, 1);
  },
  'vabeči klic po eni osi, tudi ko tarča ni v črti': () => {
    const s = hand(field({ hero: [['vila', 1, 1]], foe: [['vedomec', 3, 3]], obj: [['rock', 3, 2]] }), 'klic');
    eq(cardActions(s, 'klic').map(a => a.dir).sort(), [UP, LEFT]);
    eq(pos(card(s, 'klic', 3, 3, LEFT).state, 'a'), [1, 3]);                       // ustavi se v Vilinem stolpcu
    eq(unitById(card(s, 'klic', 3, 3, UP).state, 'a').hp, 1);                      // skala: 1 + 2
  },
  'zalet: do prve enote, ne čez vodnjak': () => {
    const s = hand(field({ hero: [['klepec', 0, 3]], foe: [['vedomec', 3, 3]] }), 'zalet');
    const r = card(s, 'zalet', 3, 3, RIGHT);
    eq(pos(r.state, 'klepec'), [2, 3]); eq(pos(r.state, 'a'), [5, 3]);
    s.objs = [{ id: 'o', type: 'well', x: 1, y: 3 }];
    eq(cardBlock(s, 'zalet'), 'ni v črti');
  },
  'ples, rosa, sol': () => {
    let s = hand(field({ hero: [['vila', 1, 3], ['krpan', 2, 3, 5]], foe: [['vedomec', 3, 3, RIGHT]] }), 'ples', 'rosa', 'sol');
    s = applyAction(s, { t: 'card', card: 'ples', x: 2, y: 3, x2: 3, y2: 3 }).state;
    eq([pos(s, 'krpan'), pos(s, 'a')], [[3, 3], [2, 3]]);
    s = card(s, 'rosa', 3, 3).state; eq(unitById(s, 'krpan').hp, 8);
    s = card(s, 'sol', 2, 3).state; eq(unitById(s, 'a').intent, null);
  },

  'porinjen sovražnik udari z novega mesta in zadene svojega': () => {
    const s = field({ hero: [['krpan', 0, 6]], foe: [['vedomec', 2, 3, RIGHT], ['mora', 4, 4]] });
    shove(s, 'a', 1, DOWN);                       // zdaj na (2,4), udari v (3,4): prazno
    eq(forecast(s).events.filter(e => e.t === 'dmg'), []);
    shove(s, 'a', 1, RIGHT);                      // na (3,4), desno je mora
    eq(forecast(s).events.filter(e => e.t === 'dmg').map(e => [e.id, e.n, e.src]), [['b', 3, 'napad']]);
  },
  'mora: sod eksplodira, hlodi padejo v smeri strela, vodnjak ne ustavi': () => {
    const s = field({ hero: [['krpan', 5, 5]], foe: [['mora', 0, 0, DOWN]], obj: [['well', 0, 1], ['barrel', 0, 3]] });
    ok(forecast(s).events.some(e => e.t === 'explode'));
    s.objs = [{ id: 'h', type: 'logs', x: 0, y: 2 }];
    eq(forecast(s).events.find(e => e.t === 'logs').cells, [[0, 3], [0, 4]]);
  },
  'volkodlak se zaleti v skalo in ne napove novega napada': () => {
    const s = field({ hero: [['krpan', 0, 6]], foe: [['volkodlak', 1, 3, RIGHT]], obj: [['rock', 3, 3]] });
    const r = applyAction(s, { t: 'end' }), u = unitById(r.state, 'a');
    eq([u.x, u.y, u.hp, u.intent, u.dizzy], [2, 3, 4, null, true]);   // 1 korak, r = 2 → 3 škode
    ok(!applyAction(r.state, { t: 'end' }).events.some(e => e.t === 'dizzy'));
    eq(unitById(applyAction(r.state, { t: 'end' }).state, 'a').dizzy, false);
  },
  'volkodlak zadene prvo enoto in jo porine, sam ostane cel': () => {
    const s = field({ hero: [['krpan', 3, 3]], foe: [['volkodlak', 1, 3, RIGHT]] });
    const f = forecast(s).state;
    eq([pos(f, 'a'), pos(f, 'krpan')], [[2, 3], [5, 3]]); eq([unitById(f, 'a').hp, unitById(f, 'krpan').hp], [7, 6]);
  },
  'volkodlak pade v vodnjak': () => {
    const s = field({ hero: [['krpan', 0, 6]], foe: [['volkodlak', 1, 3, RIGHT]], obj: [['well', 3, 3]] });
    eq(forecast(s).state.stats.env, 1);
  },
  'sovražnik sam ne stopi v vodnjak, izbere najbližjega junaka': () => {
    const s = field({ hero: [['krpan', 4, 3], ['vila', 0, 0]], foe: [['vedomec', 2, 3]], obj: [['well', 3, 3]] });
    const r = applyAction(s, { t: 'end' }).state, u = unitById(r, 'a');
    ok(!(u.x === 3 && u.y === 3)); eq(r.stats.env, 0);
  },
  'napovedi so vidne pred prvo potezo': () => { for (const L of 'ABC') ok(foes(createBattle({ seed: 5, layout: L })).some(u => u.intent), L); },

  'pritek ne gre skozi ovire; nedosegljiva smer ni ponujena': () => {
    const s = hand(field({ hero: [['klepec', 0, 3]], foe: [['vedomec', 2, 3]] }), 'palica');
    eq(cardActions(s, 'palica').map(a => a.dir).sort(), [RIGHT]);      // gor in dol sta 3 korake stran
    s.objs = [{ id: 'r', type: 'rock', x: 1, y: 3 }];
    eq(cardActions(s, 'palica'), []); eq(cardBlock(s, 'palica'), 'predaleč');
    let threw = false; try { card(s, 'palica', 2, 3, RIGHT); } catch { threw = true; } ok(threw);
  },
  '★ med 0 in 8': () => {
    const s = field(), c = context(s);
    s.star = 8; addStar(c, 1); eq(s.star, 8); s.star = 1; addStar(c, -3); eq(s.star, 0);
    const q = hand(field({ hero: [['krpan', 1, 3]], foe: [['vedomec', 2, 3]] }), 'cokla'); q.star = 1;
    eq(cardBlock(q, 'cokla'), 'premalo ★'); ok(!legalActions(q).some(a => a.t === 'card'));
  },
  'največ 3 karte, 2 menjavi, 1 premik': () => {
    let s = hand(field({ hero: [['vila', 0, 0]], foe: [['volkodlak', 2, 0], ['mora', 5, 6]] }), 'veter', 'klic', 'ples', 'rosa');
    for (let i = 0; i < 3; i++) { s.hand = ['veter', 'ples']; s = applyAction(s, legalActions(s).find(a => a.card === 'veter')).state; }
    eq(s.plays, 0); s.hand = ['veter']; eq(cardBlock(s, 'veter'), 'ni več kart');
    s = hand(field({ hero: [['vila', 0, 0]], foe: [['mora', 5, 6]] }), 'veter', 'klic', 'ples');
    for (let i = 0; i < 2; i++) s = applyAction(s, { t: 'swap', card: s.hand[0] }).state;
    ok(!legalActions(s).some(a => a.t === 'swap'));
    s = applyAction(s, { t: 'move', id: 'vila', x: 1, y: 1 }).state;
    eq(moveActions(s, unitById(s, 'vila')), []);
  },
  'menjava ob praznem kupu ne vrne iste karte': () => {
    for (let i = 0; i < 40; i++) {
      const s = hand(field({ hero: [['vila', 0, 0]], foe: [['mora', 5, 6]] }), 'veter', 'klic');
      s.rng = rngFrom(i); s.discard = s.deck; s.deck = [];
      const r = applyAction(s, { t: 'swap', card: 'veter' }).state;
      ok(!r.hand.includes('veter')); eq(r.discard, ['veter']); eq(r.hand.length + r.deck.length + r.discard.length, 12);
    }
  },
  'karte padlega junaka niso igralne, menjava je mogoča': () => {
    const s = hand(field({ hero: [['vila', 1, 3], ['krpan', 0, 0]], foe: [['vedomec', 2, 3]] }), 'veter');
    unitById(s, 'vila').hp = 0; unitById(s, 'vila').down = true;
    eq(cardBlock(s, 'veter'), 'junak je padel'); ok(legalActions(s).some(a => a.t === 'swap'));
  },
  'zasedeno polje okrepitve počaka': () => {
    const s = field({ hero: [['krpan', 0, 0]], foe: [['mora', 5, 6]], late: [[1, 'vedomec', 0, 0]] });
    eq(arriving(s).length, 1);
    let r = applyAction(s, { t: 'end' }).state; eq(r.late.length, 1); eq(arriving(r).length, 1);
    r = applyAction(r, moveActions(r, unitById(r, 'krpan')).at(-1)).state;
    r = applyAction(r, { t: 'end' }).state; eq(r.late.length, 0); eq(foes(r).length, 2);
  },
  'okrepitev čaka le enkrat, nato pride ob polju': () => {
    let r = field({ hero: [['krpan', 0, 0]], foe: [['mora', 5, 6]], late: [[1, 'vedomec', 0, 0]] });
    for (let i = 0; i < 2; i++) r = applyAction(r, { t: 'end' }).state;
    eq(r.late, []); eq(foes(r).length, 2);
  },
  'zmaga šele po zadnji okrepitvi': () => {
    const mk = late => hand(field({ hero: [['krpan', 1, 3]], foe: [['mora', 2, 3]], late }), 'cokla');
    eq(card(mk([[3, 'mora', 0, 0]]), 'cokla', 2, 3, RIGHT).state.phase, 'player');
    const w = card(mk([]), 'cokla', 2, 3, RIGHT); eq(w.state.phase, 'won'); eq(legalActions(w.state), []);
  },
  'poraz': () => {
    const s = field({ hero: [['vila', 1, 3, 2]], foe: [['vedomec', 2, 3, LEFT]] });
    eq(applyAction(s, { t: 'end' }).state.phase, 'lost');
  },
  'postavitve: 5 + 6 sovražnikov, vse na prostih poljih, trk ≥ 3 v 1. potezi': () => {
    for (const L of Object.keys(LAYOUTS)) {
      const s = createBattle({ seed: 1, layout: L }), seen = new Set();
      for (const e of [...s.units, ...s.objs]) { const k = `${e.x},${e.y}`; ok(!seen.has(k), `${L} ${k}`); seen.add(k); ok(e.x >= 0 && e.x < W && e.y >= 0 && e.y < H); }
      for (const l of s.late) ok(!s.objs.some(o => o.x === l.x && o.y === l.y), `${L}: okrepitev na predmetu`);
      eq(foes(s).length + s.late.length, 11);
      // takoj ali po največ dveh premikih in menjavah, ne glede na začetno roko
      const can = (b, depth) => bigHit(b) || (depth > 0 && legalActions(b).some(a => (a.t === 'move' || a.t === 'swap') && can(applyAction(b, a).state, depth - 1)));
      let good = 0;
      for (let i = 0; i < 60; i++) if (can(createBattle({ seed: i, layout: L }), 2)) good++;
      ok(good >= 57, `${L}: trk ≥ 3 le v ${good}/60 začetnih rokah`);
    }
  },

  'preview = applyAction v 50 naključnih stanjih, vhod ostane enak': () => {
    const r = rngFrom('predogled');
    let states = 0;
    for (let i = 0; states < 50; i++) {
      let s = createBattle({ seed: i });
      for (let n = rint(r, 12); n > 0 && s.phase === 'player'; n--) { const a = legalActions(s); s = applyAction(s, a[rint(r, a.length)]).state; }
      if (s.phase !== 'player') continue;
      states++;
      const before = JSON.stringify(s);
      for (const a of legalActions(s)) eq(preview(s, a), applyAction(s, a));
      eq(JSON.stringify(s), before, 'vhodno stanje se je spremenilo');
    }
  },
  'isto seme in dejanja → isto stanje': () => {
    const run = () => { const r = rngFrom(7); let s = createBattle({ seed: 'x' }); for (let i = 0; i < 40 && s.phase === 'player'; i++) { const a = legalActions(s); s = applyAction(s, a[rint(r, a.length)]).state; } return s; };
    eq(run(), run());
  },
  '300 naključnih bitk brez napake': () => {
    const r = rngFrom('naključje');
    for (let i = 0; i < 300; i++) {
      let s = createBattle({ seed: i }), n = 0;
      while (s.phase === 'player') {
        const a = legalActions(s);
        s = applyAction(s, a[rint(r, a.length)]).state;
        ok(++n < 1500, `bitka ${i} se ne konča`);
        const cells = new Set();
        for (const e of [...s.units.filter(u => !u.down), ...s.objs]) {
          const k = e.y * W + e.x; ok(!cells.has(k), `bitka ${i}: dve stvari na polju ${e.x},${e.y}`); cells.add(k);
          ok(e.x >= 0 && e.x < W && e.y >= 0 && e.y < H); if (e.max) ok(e.hp > 0 && e.hp <= e.max);
        }
        eq(s.hand.length + s.deck.length + s.discard.length, 12); ok(s.star >= 0 && s.star <= 8);
      }
    }
  },
  'bot konča bitko': () => { for (const L of 'ABC') ok(playOut(createBattle({ seed: 3, layout: L })).phase !== 'player', L); },
};

/** readText(pot od prototypes/nocna-straza/) → vsebina; za test meje med pravili in prikazom. */
export async function runAll(readText) {
  const res = [];
  for (const [name, fn] of Object.entries(T)) {
    try { fn(); res.push({ name }); } catch (e) { res.push({ name, error: e.message }); }
  }
  const bad = [];
  for (const f of ['rules/board.js', 'rules/push.js', 'rules/cards.js', 'rules/enemies.js', 'rules/battle.js', 'bot.js']) {
    const src = (await readText(f)).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    for (const re of [/\bdocument\b/, /\bwindow\b/, /Math\.random/, /\bDate\b/, /setTimeout|setInterval|requestAnimationFrame/, /from\s+'[^']*view\//]) if (re.test(src)) bad.push(`${f}: ${re}`);
  }
  res.push({ name: 'meja: pravila in bot brez DOM, časa in naključja', ...(bad.length ? { error: bad.join('; ') } : {}) });
  return res;
}

/** Simulacija s požrešnim botom po postavitvah. */
export function simulate(n, careless = false, layouts = Object.keys(LAYOUTS)) {
  return layouts.map(L => {
    const o = { layout: L, n, won: 0, turns: 0, wonTurns: 0, env: 0, hit: 0, own: 0, big: 0, down: 0, stuck: 0, cards: {} };
    for (let i = 0; i < n; i++) {
      const s = playOut(createBattle({ seed: `${L}${i}`, layout: L }), {
        careless,
        onTurn: t => { o.turns++; if (bigHit(t)) o.big++; },
        onAct: (t, a) => { if (a.t === 'card') o.cards[a.card] = (o.cards[a.card] || 0) + 1; },
      });
      if (s.phase === 'won') { o.won++; o.wonTurns += s.turn; } else if (s.phase === 'player') o.stuck++;
      for (const k of ['env', 'hit', 'own']) o[k] += s.stats[k];
      o.down += 3 - heroes(s).length;
    }
    return o;
  });
}
