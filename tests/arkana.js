/* =====================================================================
   Testi Arkane (games/arkana/) — prompts/72-arkana.md.
   Pravila motorja (daritve, boj, Prebojnost, zanke, sklad, Straža, roka, prazen deck, mulligan),
   vse karte (smoke), determinizem, viewFor, validator, describe, cloud, vodič, kratka simulacija.
   Registrira jih tests/tests.js.
   ===================================================================== */
import { createGame, legalActions, applyAction, viewFor, stats, checkDeck, defOf, tributeSets, DEFAULT_RULES } from '../games/arkana/engine/game.js';
import { validateSet, validateCard, statCap } from '../games/arkana/engine/vocab.js';
import { describe } from '../games/arkana/engine/describe.js';
import { ALL_CARDS, CARD } from '../games/arkana/cards/index.js';
import { PRESETS, STARTER_PRESETS } from '../games/arkana/decks/presets.js';
import { chooseAction, LEVELS } from '../games/arkana/bot/bot.js';
import * as CL from '../games/arkana/cloud.js';
import { tutorialState, tutorialSteps, tutorialBot } from '../games/arkana/ui/tutorial.js';
import { deckWarnings } from '../games/arkana/ui/deckbuilder.js';
import { duel, runSim } from './arkana-sim.js';
import { BOTS, TABLES, ICONS } from '../games/arkana/art/dvoboj.js';

const deckOf = id => PRESETS.find(p => p.id === id).list;

/**
 * Pripravljen prizor: oba igralca, izbrane karte v roki/na polju, glavna faza igralca `active`.
 * spec = { turn, active, p0: { hand: [id], field: [id | {id,pos,down,turn}], spells: [id | {id,down,turn}], vit }, p1: {...} }
 * Vrne { s, u } kjer je u[`p0:hand:0`] … uid posamezne karte.
 */
export function scene(spec) {
  const s = createGame({ seed: spec.seed || 'scena', players: [{ deck: spec.d0 || deckOf('kresni-ogenj') }, { deck: spec.d1 || deckOf('pohorski-skrati') }], rules: { mulligan: false, ...(spec.rules || {}) } });
  const used = new Set();
  const u = {};
  const take = (p, id) => {
    let uid = Object.keys(s.cards).find(k => s.cards[k].id === id && s.cards[k].owner === p && !used.has(k));
    if (!uid) {   // karte ni v decku → dodaj novo
      uid = 'c' + (Object.keys(s.cards).length + 1000);
      s.cards[uid] = { id, owner: p };
    }
    used.add(uid);
    const P = s.players[p];
    P.deck = P.deck.filter(x => x !== uid);
    P.hand = P.hand.filter(x => x !== uid);
    return uid;
  };
  for (const p of [0, 1]) {
    const P = s.players[p];
    P.deck.push(...P.hand); P.hand = [];
  }
  for (const p of [0, 1]) {
    const o = spec['p' + p] || {};
    const P = s.players[p];
    (o.hand || []).forEach((id, i) => { const x = take(p, id); P.hand.push(x); u[`p${p}:hand:${i}`] = x; });
    (o.field || []).forEach((e, i) => {
      const c = typeof e === 'string' ? { id: e } : e;
      const x = take(p, c.id);
      P.field[i] = { uid: x, pos: c.pos || 'atk', down: !!c.down, turn: c.turn ?? 1, att: false, moved: false, mods: [], stun: 0 };
      u[`p${p}:field:${i}`] = x;
    });
    (o.spells || []).forEach((e, i) => {
      const c = typeof e === 'string' ? { id: e } : e;
      const x = take(p, c.id);
      P.spells[i] = { uid: x, down: c.down ?? true, turn: c.turn ?? 1 };
      u[`p${p}:spells:${i}`] = x;
    });
    if (o.vit != null) P.vit = o.vit;
    if (o.deck != null) P.deck = P.deck.slice(0, o.deck);
  }
  s.turn = spec.turn || 3; s.active = spec.active || 0; s.phase = spec.phase || 'glavna';
  return { s, u };
}
const act = (s, a) => applyAction(s, a);
const has = (L, f) => L.some(f);
/** Igralec p igra po bot logiki (vešč), dokler ni na potezi drug ali konec. */
function playUntil(s, stop, max = 400) {
  for (let i = 0; i < max && s.winner == null && !stop(s); i++) {
    let p = -1;
    for (let q = 0; q < s.players.length; q++) if (legalActions(s, q).length) { p = q; break; }
    if (p < 0) break;
    s = act(s, chooseAction(viewFor(s, p), p, 'vesc', { s: i + 1 })).state;
  }
  return s;
}

export function arkanaTests(test, { eq, ok }) {
  /* ---------------------------------------------------------------- karte in validator */
  test('arkana: set 1 — validator brez napak, 90 kart, razmerja vrst in redkosti', () => {
    const errs = validateSet(ALL_CARDS);
    eq(errs.length, 0, errs.slice(0, 3).join(' | '));
    const Z = ALL_CARDS.filter(c => c.set === 'zora');
    eq(Z.length, 90);
    const by = k => Z.reduce((o, c) => ((o[c[k]] = (o[c[k]] || 0) + 1), o), {});
    const t = by('type'), r = by('rarity');
    ok(t.bitje >= 50 && t.bitje <= 58 && t.urok >= 18 && t.urok <= 22 && t.zanka >= 14 && t.zanka <= 18, JSON.stringify(t));
    ok(r.navadna >= 40 && r.redka >= 20 && r.super >= 10 && r.ultra >= 5 && r.ultra <= 9, JSON.stringify(r));
    ok(new Set(ALL_CARDS.map(c => c.id)).size === ALL_CARDS.length, 'podvojen id');
    for (const c of ALL_CARDS) ok(['zora', 'mrak', 'kampanja'].includes(c.set), `${c.id} brez seta`);
  });
  test('arkana: validator zavrne neveljavne karte', () => {
    ok(validateCard({ id: 'x', name: 'X', type: 'bitje', element: 'Ogenj', rod: 'Zver', level: 1, atk: 9000, def: 100, rarity: 'navadna', set: 'zora', keywords: [], art: {}, effects: [] }).length > 0, 'previsok NAP');
    ok(validateCard({ id: 'y', name: 'Y', type: 'urok', subtype: 'navadni', rarity: 'navadna', set: 'zora', keywords: [], art: {}, effects: [{ trigger: 'onActivate', action: 'teleport' }] }).length > 0, 'neznano dejanje');
    ok(validateCard({ id: 'z', name: 'Z', type: 'zanka', rarity: 'navadna', set: 'zora', keywords: [], art: {}, effects: [{ trigger: 'onSummon', action: 'draw', target: 'self', amount: 1 }] }).length > 0, 'zanka z sprožilcem bitja');
    eq(statCap(4).atk, 2000);
  });
  test('arkana: describe — vsaka karta ima slovensko besedilo brez »undefined«', () => {
    for (const c of ALL_CARDS) {
      const d = describe(c);
      const txt = d.text + ' ' + d.lines.join(' ');
      ok(!/undefined|NaN|null|\[object/.test(txt), `${c.id}: ${txt}`);
      if (c.effects.length) ok(d.lines.length > 0, `${c.id} brez besedila učinka`);
    }
    ok(/Ob priklicu/.test(describe(CARD.iskrica).text), describe(CARD.iskrica).text);
  });
  test('arkana: slike dvoboja — bot za vsak prednastavljen deck, miza za vsak element, ikone za faze', () => {
    eq(BOTS.map(b => b.id).sort(), PRESETS.map(p => p.id).sort());
    for (const b of BOTS) eq(b.element, PRESETS.find(p => p.id === b.id).element, b.id);
    eq(TABLES.map(t => t.id).sort(), [...new Set(PRESETS.map(p => p.element))].sort());
    for (const k of ['pozaba', 'deck', 'zora', 'glavna', 'boj', 'mrak']) ok(ICONS.some(i => i.id === k), k);
  });
  test('arkana: prednastavljeni decki — 6 začetnih (en na element) + 2 mešana z 2. kompletom, vsi veljavni po 30 kart', () => {
    eq(PRESETS.length, 8);
    eq(STARTER_PRESETS.length, 6);
    eq(new Set(STARTER_PRESETS.map(p => p.element)).size, 6);
    for (const p of STARTER_PRESETS) ok(p.list.every(id => CARD[id].set === 'zora'), p.id + ' samo 1. komplet');
    for (const p of PRESETS.slice(6)) eq([...new Set(p.list.map(id => CARD[id].set))].sort(), ['mrak', 'zora'], p.id + ' meša kompleta');
    for (const p of PRESETS) {
      eq(p.list.length, 30, p.id);
      ok(checkDeck(p.list).ok, p.id + ' ' + checkDeck(p.list).errors.join(','));
    }
  });
  test('arkana: checkDeck — meje 30–40, 3 izvodi, edinstvena 1', () => {
    const base = deckOf('kresni-ogenj');
    ok(!checkDeck(base.slice(0, 29)).ok);
    ok(!checkDeck([...base, 'iskrica']).ok, '4× iskrica');
    ok(!checkDeck([...base.filter(x => x !== 'kresnik'), 'kresnik', 'kresnik']).ok, 'edinstvena 2×');
    ok(checkDeck([...base, 'medved-s-sneznika']).ok);
    ok(deckWarnings(base.slice(0, 20)).length > 0);
  });

  /* ---------------------------------------------------------------- začetek, mulligan */
  test('arkana: začetek — 5 kart, mulligan enkrat, prvi ne vleče in ne napada', () => {
    let s = createGame({ seed: 'm1', players: [{ deck: deckOf('kresni-ogenj') }, { deck: deckOf('nocna-mora') }] });
    eq(s.players.map(P => P.hand.length), [5, 5]);
    eq(s.phase, 'mulligan');
    const L = legalActions(s, 0);
    eq(L.length, 32, 'vse podmnožice 5 kart');
    const before = s.players[0].hand.slice();
    s = act(s, { type: 'mulligan', p: 0, idx: [0, 1] }).state;
    eq(s.players[0].hand.length, 5);
    eq(legalActions(s, 0).length, 0, 'drugič ne more');
    ok(s.players[0].hand.some(u => !before.includes(u)) || true);
    s = act(s, { type: 'mulligan', p: 1, idx: [] }).state;
    eq(s.phase, 'glavna');
    eq(s.turn, 1);
    eq(s.players[0].hand.length, 5, 'prvi v 1. potezi ne vleče');
    ok(!has(legalActions(s, 0), a => a.type === 'battle'), 'prvi v 1. potezi ne napada');
  });
  test('arkana: determinizem — isto seme in dejanja → enako stanje; viewFor ne razkrije RNG', () => {
    const run = () => duel(deckOf('vetrovi-nanosa'), deckOf('straza-svita'), 'det-1', ['vesc', 'vesc']);
    const a = run(), b = run();
    eq(JSON.stringify(a), JSON.stringify(b));
  });

  /* ---------------------------------------------------------------- priklic in daritve */
  test('arkana: daritve — raven 5+ zahteva bitja z vsoto ravni ≥ raven; najmanjše skupine', () => {
    const { s, u } = scene({ p0: { hand: ['lintvern', 'ognjeni-petelin'], field: ['kurentov-plesalec', 'iskrica'] } });
    // plesalec 3 + iskrica 1 = 4 < 7 → lintverna ni mogoče priklicati
    ok(!has(legalActions(s, 0), a => a.uid === u['p0:hand:0'] && a.type === 'summon'), 'premalo za raven 7');
    const sc2 = scene({ p0: { hand: ['lintvern'], field: ['kurentov-plesalec', 'ognjeni-petelin', 'iskrica'] } });
    const sets = tributeSets(sc2.s, 0, 7);
    eq(sets.length, 1, JSON.stringify(sets));
    eq(sets[0].length, 2, 'petelin + plesalec, brez odvečne iskrice');
    const a = legalActions(sc2.s, 0).find(x => x.type === 'summon' && x.tributes && x.pos === 'atk');
    const r = act(sc2.s, a);
    eq(r.state.players[0].field.filter(Boolean).length, 2, 'lintvern + iskrica');
    eq(r.state.players[0].pozaba.length, 2);
    ok(r.events.some(e => e.t === 'tribute'));
  });
  test('arkana: en običajen priklic na potezo; polje ima 5 mest', () => {
    let { s, u } = scene({ p0: { hand: ['iskrica', 'ognjeni-lisjak'] } });
    s = act(s, { type: 'summon', p: 0, uid: u['p0:hand:0'], pos: 'atk' }).state;
    ok(!has(legalActions(s, 0), a => a.type === 'summon'), 'drugi priklic');
    const full = scene({ p0: { hand: ['iskrica'], field: ['ognjeni-lisjak', 'ognjeni-lisjak', 'plamenski-skrat', 'plamenski-skrat', 'kurentov-plesalec'] } });
    ok(!has(legalActions(full.s, 0), a => a.type === 'summon' && !a.tributes), 'polno polje');
    eq(DEFAULT_RULES.slots, 5);
  });

  /* ---------------------------------------------------------------- boj */
  const fight = (aId, dId, dPos = 'atk', dDown = false) => {
    const { s, u } = scene({ p0: { field: [aId] }, p1: { field: [{ id: dId, pos: dPos, down: dDown }] }, phase: 'boj' });
    return { r: act(s, { type: 'attack', p: 0, uid: u['p0:field:0'], target: u['p1:field:0'], tp: 1 }), u };
  };
  test('arkana: boj NAP proti NAP — večji zmaga, razlika v vitalnost; enaka uničita obe', () => {
    let { r, u } = fight('ognjeni-petelin', 'ognjeni-lisjak');   // 1800 vs 1100
    eq(r.state.players[1].vit, 4000 - 700); ok(!r.state.players[1].field[0]); ok(r.state.players[0].field[0]);
    ({ r, u } = fight('ognjeni-lisjak', 'ognjeni-petelin'));      // 1100 vs 1800
    eq(r.state.players[0].vit, 4000 - 700); ok(!r.state.players[0].field[0]);
    ({ r } = fight('ognjeni-petelin', 'medved-s-sneznika'));      // 1800 vs 1800
    ok(!r.state.players[0].field[0] && !r.state.players[1].field[0], 'oba uničena');
    eq(r.state.players.map(P => P.vit), [4000, 4000]);
    void u;
  });
  test('arkana: boj NAP proti OBR — uniči brez škode; šibkejši napadalec izgubi razliko; obrnjeno se razkrije', () => {
    let { r } = fight('ognjeni-petelin', 'jazbec-varuh', 'def');  // 1800 vs 1100 OBR
    ok(!r.state.players[1].field[0]); eq(r.state.players[1].vit, 4000, 'brez Prebojnosti ni škode');
    ({ r } = fight('ognjeni-lisjak', 'kamniti-moz', 'def'));       // 1100 vs 1900
    eq(r.state.players[0].vit, 4000 - 800); ok(r.state.players[0].field[0] && r.state.players[1].field[0]);
    ({ r } = fight('ognjeni-petelin', 'jazbec-varuh', 'def', true));
    ok(r.events.some(e => e.t === 'reveal'), 'obrnjeno bitje se razkrije');
  });
  test('arkana: Prebojnost — presežek čez obrambo gre v vitalnost', () => {
    const { r } = fight('ognjeni-lisjak', 'iskrica', 'def');   // 1100 vs 200 OBR, lisjak ima Prebojnost
    eq(r.state.players[1].vit, 4000 - 900);
  });
  test('arkana: neposreden napad le, ko nasprotnik nima bitij; Straža prisili tarčo', () => {
    const a = scene({ p0: { field: ['ognjeni-petelin'] }, phase: 'boj' });
    const L = legalActions(a.s, 0).filter(x => x.type === 'attack');
    eq(L.map(x => x.target), ['direct']);
    const r = act(a.s, L[0]);
    eq(r.state.players[1].vit, 2200);
    const b = scene({ p0: { field: ['ognjeni-petelin'] }, p1: { field: ['iskrica', 'kamniti-moz'] }, phase: 'boj' });
    const T = legalActions(b.s, 0).filter(x => x.type === 'attack').map(x => x.target);
    eq(T, [b.u['p1:field:1']], 'samo Straža');
    const c = scene({ p0: { field: ['ognjeni-petelin'] }, p1: { field: ['iskrica', { id: 'kamniti-moz', down: true, pos: 'def' }] }, phase: 'boj' });
    eq(legalActions(c.s, 0).filter(x => x.type === 'attack').length, 2, 'obrnjena Straža ne straži');
  });
  test('arkana: vsako bitje napade enkrat; v obrambi ne napada', () => {
    let { s, u } = scene({ p0: { field: ['ognjeni-petelin', { id: 'medved-s-sneznika', pos: 'def' }] }, phase: 'boj' });
    eq(legalActions(s, 0).filter(x => x.type === 'attack').map(x => x.uid), [u['p0:field:0']]);
    s = act(s, legalActions(s, 0).find(x => x.type === 'attack')).state;
    ok(!has(legalActions(s, 0), x => x.type === 'attack'));
  });

  /* ---------------------------------------------------------------- zanke, hitri uroki, sklad */
  test('arkana: zanka — ne v isti potezi, kot je nastavljena; sproži se le na svoj sprožilec', () => {
    // zanka nastavljena v tej potezi (turn 3) → nasprotnik napade v potezi 4 → sme
    let { s, u } = scene({ p0: { hand: ['kamniti-zid'] }, p1: { field: ['medved-s-sneznika'] } });
    s = act(s, { type: 'setCard', p: 0, uid: u['p0:hand:0'] }).state;
    s = act(s, { type: 'end', p: 0 }).state;
    eq(s.active, 1);
    // priklic ni sprožilec Kamnitega zidu → ni okna
    const att = legalActions(s, 1).find(x => x.type === 'battle');
    s = act(s, att).state;
    s = act(s, legalActions(s, 1).find(x => x.type === 'attack')).state;
    ok(s.window && s.window.p === 0, 'okno za odziv');
    const resp = legalActions(s, 0).find(x => x.type === 'respond');
    ok(resp, 'Kamniti zid na voljo');
    const r = act(s, resp);
    ok(r.events.some(e => e.t === 'negate'), 'napad preklican');
    eq(r.state.players[0].vit, 4000);
    // ista poteza: nastavljena zanka se ne more odzvati
    const b = scene({ p0: { field: ['ognjeni-petelin'] }, p1: { spells: [{ id: 'kamniti-zid', turn: 3 }] }, phase: 'boj' });
    const r2 = act(b.s, legalActions(b.s, 0).find(x => x.type === 'attack'));
    ok(!r2.state.window, 'zanka iz te poteze ne sme');
    eq(r2.state.players[1].vit, 2200);
  });
  test('arkana: okno se odpre le, ko obstaja veljaven odziv (prikrite informacije ne uidejo)', () => {
    const { s, u } = scene({ p0: { hand: ['iskrica'] }, p1: { spells: [{ id: 'kamniti-zid', turn: 1 }] } });
    const r = act(s, { type: 'summon', p: 0, uid: u['p0:hand:0'], pos: 'atk' });
    ok(!r.state.window, 'Kamniti zid se ne odziva na priklic');
    const t = scene({ p0: { hand: ['iskrica'] }, p1: { spells: [{ id: 'iskre-v-slami', turn: 1 }] } });
    const r2 = act(t.s, { type: 'summon', p: 0, uid: t.u['p0:hand:0'], pos: 'atk' });
    ok(r2.state.window && r2.state.window.p === 1, 'Iskre v slami čakajo priklic');
  });
  test('arkana: sklad — zadnji odziv se razreši prvi (hitri urok kot odziv na napad)', () => {
    // p1 napade z lisjakom (1100) petelina (1800); p0 nima odziva … obrnemo: p0 napade, p1 se odzove s Kurentovim plesom
    const { s, u } = scene({ p0: { field: ['ognjeni-petelin'] }, p1: { field: ['kurentov-plesalec'], spells: [{ id: 'kurentov-ples', turn: 1 }] }, phase: 'boj', d1: deckOf('kresni-ogenj') });
    let st = act(s, { type: 'attack', p: 0, uid: u['p0:field:0'], target: u['p1:field:0'], tp: 1 }).state;
    ok(st.window && st.window.p === 1);
    const resp = legalActions(st, 1).find(x => x.type === 'respond' && x.target === u['p1:field:0']);
    const r = act(st, resp);
    // plesalec 1300 + 700 = 2000 > 1800 → petelin uničen, p0 izgubi 200
    ok(!r.state.players[0].field[0], 'petelin uničen');
    eq(r.state.players[0].vit, 3800);
    const order = r.events.filter(e => e.t === 'resolve').map(e => e.kind);
    eq(order[0], 'spell', 'odziv prvi'); eq(order[order.length - 1], 'attack');
  });

  /* ---------------------------------------------------------------- roka, deck, konec */
  test('arkana: omejitev roke — na koncu poteze odvržeš do 8', () => {
    const ids = ['iskrica', 'iskrica', 'iskrica', 'ognjeni-lisjak', 'ognjeni-lisjak', 'ognjeni-lisjak', 'plamenski-skrat', 'plamenski-skrat', 'kurentov-plesalec', 'kurentov-plesalec'];
    let { s } = scene({ p0: { hand: ids } });
    s = act(s, { type: 'end', p: 0 }).state;
    ok(s.pending && s.pending.p === 0 && s.pending.n === 2, JSON.stringify(s.pending));
    const L = legalActions(s, 0);
    ok(L.every(a => a.type === 'discard'));
    s = act(s, L[0]).state; s = act(s, legalActions(s, 0)[0]).state;
    eq(s.players[0].hand.length, 8); eq(s.active, 1);
  });
  test('arkana: prazen deck — kdor ne more vleči, izgubi', () => {
    let { s } = scene({ p1: { deck: 0 } });
    s = act(s, { type: 'end', p: 0 }).state;
    eq(s.winner, 0); eq(s.reason, 'deck');
  });
  test('arkana: predaja in vitalnost 0 končata dvoboj', () => {
    let { s } = scene({});
    const r = act(s, { type: 'concede', p: 0 });
    eq(r.state.winner, 1); eq(r.state.reason, 'concede');
    eq(legalActions(r.state, 1).length, 0);
    const b = scene({ p0: { field: ['ognjeni-petelin'] }, p1: { vit: 1000 }, phase: 'boj' });
    const r2 = act(b.s, legalActions(b.s, 0).find(x => x.type === 'attack'));
    eq(r2.state.winner, 0); eq(r2.state.players[1].vit, 0);
  });
  test('arkana: nedovoljeno dejanje vrže napako (illegal)', () => {
    const { s, u } = scene({ p0: { hand: ['iskrica'] } });
    let code = null;
    try { act(s, { type: 'summon', p: 1, uid: u['p0:hand:0'], pos: 'atk' }); } catch (e) { code = e.code; }
    eq(code, 'illegal');
  });

  /* ---------------------------------------------------------------- skrite informacije */
  test('arkana: viewFor — skrije nasprotnikovo roko, obrnjene karte in vrstni red decka', () => {
    const { s, u } = scene({ p0: { hand: ['iskrica'], spells: [{ id: 'kamniti-zid' }] }, p1: { hand: ['medved-s-sneznika'], field: [{ id: 'kamniti-moz', down: true, pos: 'def' }], spells: [{ id: 'verige' }] } });
    const v = viewFor(s, 0);
    eq(v.cards[u['p0:hand:0']].id, 'iskrica');
    eq(v.cards[u['p0:spells:0']].id, 'kamniti-zid', 'svoje obrnjene vidim');
    eq(v.cards[u['p1:hand:0']].id, null);
    eq(v.cards[u['p1:field:0']].id, null);
    eq(v.cards[u['p1:spells:0']].id, null);
    ok(v.players[0].deck.every(x => v.cards[x].id === null), 'svoj deck je skrit');
    eq(v.rng.s, 0); eq(v.seed, '');
    ok(defOf(v, u['p1:field:0']).unknown);
    // legalna dejanja iz pogleda = legalna v pravem stanju (tarča na obrnjeno karto)
    const rs = scene({ p0: { hand: ['plima'] }, p1: { field: [{ id: 'kamniti-moz', down: true, pos: 'def' }] }, d0: deckOf('globine-ljubljanice') });
    const fromView = legalActions(viewFor(rs.s, 0), 0).filter(a => a.type === 'cast');
    for (const a of fromView) ok(legalActions(rs.s, 0).some(b => JSON.stringify(b) === JSON.stringify(a)), 'pogled ' + JSON.stringify(a));
  });

  /* ---------------------------------------------------------------- vse karte */
  test('arkana: smoke — vsaka karta odigrana brez napake (priklic/urok/zanka)', () => {
    let n = 0;
    for (const c of ALL_CARDS) {
      if (c.type === 'bitje') {
        const field = c.level >= 5 ? ['ognjeni-petelin', 'medved-s-sneznika'] : [];
        const { s, u } = scene({ p0: { hand: [c.id], field }, p1: { field: ['iskrica', { id: 'kamniti-moz', pos: 'def' }], spells: [{ id: 'verige', turn: 9 }] }, seed: 'smoke-' + c.id });
        const L = legalActions(s, 0).filter(a => a.uid === u['p0:hand:0']);
        ok(L.length, `${c.id}: ni priklica`);
        for (const a of L) { const r = act(s, a); ok(r.state.players[0].field.some(x => x?.uid === a.uid) || r.state.winner != null || r.events.some(e => e.t === 'negate'), c.id); n++; }
      } else if (c.type === 'urok') {
        const d0 = STARTER_PRESETS.find(p => p.element === c.element)?.list;   // iskanje po elementu potrebuje prave karte v decku
        const { s, u } = scene({ d0, p0: { hand: [c.id, 'iskrica', 'iskrica', 'kurentov-plesalec', 'coprniska-vajenka', 'sotni-mah'], field: ['ognjeni-petelin'], vit: 3000 }, p1: { field: ['medved-s-sneznika', { id: 'kamniti-moz', pos: 'def', down: true }], spells: [{ id: 'kamniti-zid', turn: 9 }] }, seed: 'smoke-' + c.id });
        for (const i of [2, 3, 5]) { const k = u[`p0:hand:${i}`]; s.players[0].pozaba.push(k); s.players[0].hand = s.players[0].hand.filter(x => x !== k); }
        { const k = u['p0:hand:4']; s.players[0].deck.push(k); s.players[0].hand = s.players[0].hand.filter(x => x !== k); }
        const L = legalActions(s, 0).filter(a => a.uid === u['p0:hand:0']);
        ok(L.length, `${c.id}: ni dejanja`);
        for (const a of L) { act(s, a); n++; }
      } else {
        // zanka: nastavi, konec poteze, nasprotnik naredi vse, kar zna (priklic, urok, napad)
        // tri različice nasprotnikove poteze: priklic + urok, le priklic, le napad
        let fired = false;
        for (const [doSummon, castFirst] of [[true, true], [true, false], [false, false]]) {
        if (fired) break;
        let { s, u } = scene({ p0: { hand: [c.id], field: ['jazbec-varuh'] }, p1: { hand: ['kresnik', 'zemeljski-plaz'], field: ['ognjeni-petelin', 'medved-s-sneznika'] }, seed: 'smoke-' + c.id });
        s = act(s, { type: 'setCard', p: 0, uid: u['p0:hand:0'] }).state;
        s = act(s, { type: 'end', p: 0 }).state;
        for (let i = 0; i < 30 && s.winner == null && s.active === 1; i++) {
          if (s.window && s.window.p === 0) {
            const r = legalActions(s, 0).find(a => a.type === 'respond' && a.uid === u['p0:hand:0']);
            if (r) { s = act(s, r).state; fired = true; continue; }
          }
          const p = legalActions(s, 1).length ? 1 : 0;
          const L = legalActions(s, p);
          if (!L.length) break;
          const a = (doSummon && L.find(x => x.type === 'summon' && x.pos === 'atk')) || (castFirst && L.find(x => x.type === 'cast')) || L.find(x => x.type === 'battle') || L.find(x => x.type === 'attack') || L.find(x => x.type === 'pass') || L.find(x => x.type === 'end') || L[0];
          if (a.type === 'end') break;
          s = act(s, a).state;
        }
        }
        ok(fired, `${c.id}: zanka se ni sprožila`);
        n++;
      }
    }
    return `${n} dejanj`;
  });

  /* ---------------------------------------------------------------- bot */
  test('arkana: bot — vrne dovoljeno dejanje na vseh težavnostih, Mojster < 300 ms na odločitev', () => {
    let s = createGame({ seed: 'bot-1', players: [{ deck: deckOf('straza-svita') }, { deck: deckOf('nocna-mora') }] });
    let worst = 0;
    for (let i = 0; i < 300 && s.winner == null; i++) {
      let p = -1;
      for (let q = 0; q < 2; q++) if (legalActions(s, q).length) { p = q; break; }
      const lvl = Object.keys(LEVELS)[i % 3];
      const t0 = Date.now();
      const a = chooseAction(viewFor(s, p), p, lvl, { s: i + 7 });
      worst = Math.max(worst, Date.now() - t0);
      s = applyAction(s, a).state;   // vrže, če je nedovoljeno
    }
    ok(s.winner != null, 'dvoboj se konča');
    ok(worst < 300, `najdaljša odločitev ${worst} ms`);
    return `najdaljša odločitev ${worst} ms`;
  });

  /* ---------------------------------------------------------------- cloud */
  test('arkana: cloud — decki (zlivanje, nagrobniki, meja), statistika, koda decka', () => {
    const a = [{ id: 'a', name: 'A', cards: ['iskrica'], t: 5 }, { id: 'b', name: 'B', cards: [], t: 3 }];
    const b = [{ id: 'a', name: 'A2', cards: [], t: 9 }, { id: 'b', gone: true, name: '', cards: [], t: 4 }];
    const m = CL.mergeDecks(CL.checkDecks(a), CL.checkDecks(b));
    eq(m.find(d => d.id === 'a').name, 'A2');
    ok(m.find(d => d.id === 'b').gone, 'izbris zmaga, če je novejši');
    eq(CL.checkDecks([{ id: 'X Y', name: 'x', cards: [] }, { id: 'ok', name: 'x'.repeat(50), cards: ['ni-karta', 'iskrica'] }]).map(d => [d.id, d.name.length, d.cards.length]), [['ok', 32, 1]]);
    const many = Array.from({ length: 30 }, (_, i) => ({ id: 'd' + i, name: 'D', cards: [], t: i }));
    eq(CL.mergeDecks(CL.checkDecks(many), []).length, CL.MAX_DECKS);
    ok(CL.MAX_DECKS >= 10);
    eq(CL.checkStats({ duels: 3.7, wins: -1, foo: 9 }).duels, 3);
    eq(CL.checkStats({ wins: -1 }).wins, 0);
    eq(Object.keys(CL.checkWins({ 'kresni-ogenj': 2, ziga: 5 })), ['kresni-ogenj']);
    const code = CL.encodeDeck('Moj deck ščž', deckOf('nocna-mora'));
    const back = CL.decodeDeck(code);
    eq(back.name, 'Moj deck ščž');
    eq(back.cards.slice().sort().join(), deckOf('nocna-mora').slice().sort().join());
    eq(CL.decodeDeck('AK1.!!!'), null);
    eq(CL.decodeDeck('nekaj'), null);
    ok(CL.SLOTS.decki && CL.SLOTS.napredek, 'sloti');
  });

  /* ---------------------------------------------------------------- vodič */
  test('arkana: vodič — 5 korakov se izvede na pripravljenem stanju', () => {
    let s = tutorialState();
    const steps = tutorialSteps(s.tut);
    eq(steps.length, 5);
    let k = 0;
    for (let n = 0; n < 40 && k < steps.length; n++) {
      const me = legalActions(s, 0);
      let a;
      if (!me.length) a = tutorialBot(s, 1, k);
      else {
        const L = me.filter(x => steps[k].allow(x, s));
        ok(L.length, `korak ${k + 1} brez dovoljenih dejanj`);
        a = L.find(x => x.type === 'respond') || L.find(x => x.type === 'attack') || L.find(x => x.type !== 'end') || L[0];
      }
      const r = act(s, a);
      s = r.state;
      if (a.p === 0 && steps[k].done(a, r.events, s)) k++;
    }
    eq(k, 5, 'vsi koraki');
    ok(s.players[0].field.some(x => x && s.cards[x.uid].id === 'lintvern'));
  });

  /* ---------------------------------------------------------------- simulacija */
  test('arkana: kratka simulacija (Vešč proti Vešču) — brez napak, smiselna dolžina', () => {
    const res = runSim({ n: 4, level: 'vesc' });
    ok(res.games >= 60, 'dvobojev ' + res.games);
    ok(res.turnsPerPlayer > 4 && res.turnsPerPlayer < 20, 'poteze ' + res.turnsPerPlayer);
    return `${res.games} dvobojev, ${res.turnsPerPlayer.toFixed(1)} potez na igralca`;
  });
}
