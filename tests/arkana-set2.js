/* =====================================================================
   Testi 2. kompleta Arkane »Mrak nad Barjem« (prompts/77): validator in razmerja, gradnika Zveza in Prebujenje,
   risbe, paketki drugega kompleta, dekorativni dodatki. Registrira jih tests/tests.js.
   ===================================================================== */
import { SET1 } from '../games/arkana/cards/set1.js';
import { SET2 } from '../games/arkana/cards/set2.js';
import { CARD } from '../games/arkana/cards/index.js';
import { packConfig, rollPack, PACKS } from '../games/arkana/cards/packs.js';
import { MARKET, tradable, priceBounds } from '../games/arkana/market/logic.js';
import { validateSet, validateCard } from '../games/arkana/engine/vocab.js';
import { describe } from '../games/arkana/engine/describe.js';
import { applyAction, legalActions, stats, viewFor } from '../games/arkana/engine/game.js';
import { cardArt } from '../games/arkana/art/art.js';
import { cardHTML } from '../games/arkana/ui/card.js';
import { scene } from './arkana.js';

const act = (s, a) => applyAction(s, a);
const MAIN = { active: 0, turn: 3 };

export function arkanaSet2Tests(test, { eq, ok }) {
  test('arkana 2. komplet: 80 kart, validator, razmerja vrst, redkosti in elementov, brez ponovljenih imen', () => {
    eq(validateSet(SET2), []);
    eq(SET2.length, 80);
    ok(SET2.every(c => c.set === 'mrak'));
    const n = (k, v) => SET2.filter(c => c[k] === v).length;
    eq([n('type', 'bitje'), n('type', 'urok'), n('type', 'zanka')], [46, 20, 14]);
    eq([n('rarity', 'navadna'), n('rarity', 'redka'), n('rarity', 'super'), n('rarity', 'ultra')], [40, 20, 13, 7]);
    for (const el of ['Ogenj', 'Voda', 'Zemlja', 'Zrak', 'Svetloba', 'Senca']) ok(n('element', el) >= 11, el);
    const names = new Set(SET1.map(c => c.name));
    ok(SET2.every(c => !names.has(c.name)), 'ime iz 1. kompleta');
    for (const rod of ['Coprnica', 'Mrčes', 'Rastje']) ok(n('rod', rod) >= 4, rod);
    ok(SET2.filter(c => c.effects.some(e => e.trigger === 'onWake')).length >= 12, 'Prebujenje');
    ok(SET2.filter(c => c.effects.some(e => e.condition?.zveza)).length >= 10, 'Zveza');
  });
  test('arkana 2. komplet: Zveza — učinek samo z drugim odkritim bitjem istega rodu', () => {
    const play = field => {
      const { s, u } = scene({ ...MAIN, p0: { hand: ['coprniska-vajenka'], field }, p1: {} });
      const h = s.players[0].hand.length;
      const a = legalActions(s, 0).find(x => x.type === 'summon' && x.uid === u['p0:hand:0'] && x.pos === 'atk');
      return act(s, a).state.players[0].hand.length - (h - 1);
    };
    eq(play([]), 0, 'sama ne velja');
    eq(play(['medved-s-sneznika']), 0, 'drug rod');
    eq(play(['zeliscarka']), 1, 'druga Coprnica');
    eq(play([{ id: 'zeliscarka', pos: 'def', down: true }]), 0, 'obrnjena ne šteje');
    const broom = field => {
      const { s, u } = scene({ ...MAIN, p0: { hand: ['coprnica-z-metlo'], field }, p1: {} });
      const r = act(s, legalActions(s, 0).find(x => x.type === 'summon' && x.uid === u['p0:hand:0'] && x.pos === 'atk'));
      return [s.players[1].vit - r.state.players[1].vit, r.events.filter(e => e.t === 'noeffect').map(e => e.zveza)];
    };
    eq(broom(['torklja']), [500, []], 'metla z zvezo');
    eq(broom([]), [0, ['Coprnica']], 'brez zveze igra pove razlog');
    const a = scene({ ...MAIN, p0: { field: ['kacji-pastir', 'kresnicka'] } }), b = scene({ ...MAIN, p0: { field: ['kacji-pastir'] }, p1: { field: ['kresnicka'] } });
    eq(stats(a.s, a.u['p0:field:0']).atk, CARD['kacji-pastir'].atk + 400, 'trajni učinek');
    eq(stats(b.s, b.u['p0:field:0']).atk, CARD['kacji-pastir'].atk, 'nasprotnikovo bitje ne šteje');
    ok(describe(CARD['coprniska-vajenka']).text.includes('Zveza (Coprnica)'));
  });
  test('arkana 2. komplet: Prebujenje — na začetku tvoje naslednje poteze, enkrat, ne za obrnjena bitja', () => {
    const { s, u } = scene({ active: 1, turn: 4, p0: { field: ['polh', { id: 'sotni-duh', pos: 'def', down: true }] }, p1: {} });
    const r = act(s, { type: 'end', p: 1 });
    const x = u['p0:field:0'];
    eq(r.events.filter(e => e.t === 'wake').map(e => e.uid), [x]);
    eq(stats(r.state, x).atk, CARD.polh.atk + 800);
    // še en krog: ne prebudi se znova
    let t = act(r.state, { type: 'end', p: 0 }).state;
    const again = act(t, { type: 'end', p: t.active });
    ok(!again.events.some(e => e.t === 'wake' && e.uid === x), 'samo enkrat');
    eq(stats(again.state, x).atk, CARD.polh.atk + 800);
    // nasprotnikova poteza ne prebudi mojega bitja
    const o = scene({ active: 0, turn: 3, p0: { field: ['polh'] }, p1: {} });
    ok(!act(o.s, { type: 'end', p: 0 }).events.some(e => e.t === 'wake'), 'nasprotnikova poteza');
    ok(describe(CARD.polh).text.includes('Prebujenje'));
    ok(!JSON.stringify(viewFor(r.state, 1).cards).includes('sotni-duh'), 'obrnjeno bitje ostane skrito');
  });
  test('arkana 2. komplet: validator zavrne neveljavno Zvezo in Prebujenje pri urokih', () => {
    const b = { ...CARD.polh };
    ok(validateCard({ ...b, effects: [{ trigger: 'onSummon', action: 'draw', target: 'self', amount: 1, condition: { zveza: 'Robot' } }] }).length > 0, 'neznan rod');
    ok(validateCard({ ...CARD.deblak, effects: [{ trigger: 'onWake', action: 'draw', target: 'self', amount: 1 }] }).length > 0, 'onWake pri uroku');
  });
  test('arkana 2. komplet: vsaka karta ima svojo risbo in motiv barja; »klasične« ilustracije delujejo', () => {
    const seen = new Set();
    for (const c of SET2) {
      const svg = cardArt(c, 't');
      ok(!/NaN|undefined/.test(svg), c.id);
      ok(svg.length > 2500, c.id + ' prazna risba');
      const own = svg.replaceAll(c.id, 'X');
      ok(!seen.has(own), c.id + ' enaka risba');
      seen.add(own);
      ok(!cardHTML(c, { art: 'svg' }).includes('<img'), c.id + ' klasična');
    }
    const uroki = SET2.filter(c => c.type !== 'bitje').map(c => c.art.obj);
    eq(new Set(uroki).size, uroki.length, 'vsak urok in zanka ima svoj predmet');
  });
  test('arkana 2. komplet: paketki — enaka pravila redkosti, svoja varovalka, samo karte kompleta; tržnica z istimi mejami', () => {
    const z = packConfig('zora'), m = packConfig('mrak');
    for (const k of ['price', 'slots', 'pity', 'finish']) eq(m[k], z[k], k);
    ok(PACKS.mrak.name === 'Mrak nad Barjem');
    for (let s = 1; s < 60; s++) {
      const r = rollPack(m, s * 7919, 9);
      ok(r.cards.every(c => CARD[c.id].set === 'mrak' && CARD[c.id].rarity === c.r));
      ok(r.cards.some(c => c.r === 'ultra') && r.pity === 0, 'varovalka');
      eq(new Set(r.cards.map(c => c.id)).size, 9);
    }
    ok(SET2.every(tradable) && MARKET.sets.includes('mrak'));
    for (const c of SET2) ok(priceBounds(c.rarity)[0] > 0);
  });
}
