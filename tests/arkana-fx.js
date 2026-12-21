/* =====================================================================
   Testi plasti učinkov Arkane (games/arkana/ui/fx.js): element, vzrok uničenja, skrite karte, kakovost, rezerva brez WebGL.
   Registrira jih tests/tests.js (brez node: modulov — teče tudi v tests.html).
   ===================================================================== */
import { elementOf, isLegend, causes, quality, nextLevel, LEVELS_FX, NEUTRAL, FX_ELEMENTS, createFx, fxInfo } from '../games/arkana/ui/fx.js';
import * as GLSL from '../games/arkana/ui/fx-glsl.js';
import { ALL_CARDS } from '../games/arkana/cards/index.js';
import { ELEMENTS } from '../games/arkana/engine/vocab.js';
import { PRESETS } from '../games/arkana/decks/presets.js';
import { createGame, legalActions, applyAction, defOf, viewFor } from '../games/arkana/engine/game.js';
import { publicView } from '../games/arkana/engine/hidden.js';
import { chooseAction } from '../games/arkana/bot/bot.js';
import { DuelClient, newMatch } from '../games/arkana/online/duel-client.js';
import { rngFrom } from '../games/arkana/engine/rng.js';

export function arkanaFxTests(test, { eq, ok }) {
  test('arkana učinki: vsak element svoj učinek, skrita karta in karta brez elementa nevtralno', () => {
    eq(FX_ELEMENTS.join(), ELEMENTS.join(), 'isti elementi kot v motorju');
    for (const c of ALL_CARDS) { const e = elementOf(c); ok(c.element ? ELEMENTS[e] === c.element : e === NEUTRAL, c.id); }
    eq(elementOf(null), NEUTRAL);
    eq(elementOf({ unknown: true, element: 'Ogenj' }), NEUTRAL, 'skrita karta');
    ok(!isLegend({ unknown: true, type: 'bitje', rarity: 'ultra' }), 'skrita ni legenda');
    const n = ALL_CARDS.filter(isLegend);
    ok(n.length >= 6 && n.every(c => c.type === 'bitje' && c.rarity === 'ultra'), 'legende');
    return `${n.length} legendarnih bitij`;
  });
  test('arkana učinki: razpad ima element tistega, ki je uničil (boj, urok, brez vira)', () => {
    const el = { a: 0, b: 1, z: 5, x: NEUTRAL }, f = u => el[u] ?? NEUTRAL;
    let w = causes([{ t: 'battle', a: 'a', d: 'b' }, { t: 'destroy', uid: 'b' }, { t: 'destroy', uid: 'a' }, { t: 'damage', p: 1 }], f);
    eq([w[1], w[2], w[3]].join(), '0,1,0');
    w = causes([{ t: 'cast', uid: 'z' }, { t: 'resolve', uid: 'z', kind: 'spell' }, { t: 'effect', uid: 'z' }, { t: 'destroy', uid: 'b' }], f);
    eq(w[3], 5);
    eq(causes([{ t: 'resolve', uid: 'x' }, { t: 'destroy', uid: 'b' }], f)[1], 1, 'brez elementa vira: element žrtve');
    eq(causes([], f).length, 0);
  });
  test('arkana učinki: v pravih dvobojih TV pozna le element javno znanih kart, vsak razpad ima veljaven element', () => {
    let seen = 0, hidden = 0;
    for (let g = 0; g < 6; g++) {
      let s = createGame({ seed: 'fx' + g, players: [0, 1].map(i => { const p = PRESETS[(g + i * 3) % PRESETS.length]; return { deck: p.list, name: 'B' + i }; }) });
      const rng = rngFrom('fxb' + g);
      for (let n = 0; n < 400 && s.winner == null; n++) {
        const p = [0, 1].find(q => legalActions(s, q).length);
        if (p == null) break;
        const r = applyAction(s, chooseAction(viewFor(s, p), p, 'vajenec', rng));
        const pv = publicView(s), nv = publicView(r.state);
        const elOf = u => elementOf(typeof u !== 'string' || u === 'direct' ? null : defOf(nv.cards[u]?.id ? nv : pv, u));
        const w = causes(r.events, elOf);
        r.events.forEach((e, i) => {
          if (e.t === 'destroy') { seen++; ok(w[i] >= 0 && w[i] <= NEUTRAL, 'element razpada'); }
          if ((e.t === 'summon' && e.down) || e.t === 'set') { hidden++; eq(elOf(e.uid), NEUTRAL, 'obrnjena karta je za TV brez elementa'); }
        });
        s = r.state;
      }
    }
    ok(seen > 5 && hidden > 5, `premalo primerov: ${seen}, ${hidden}`);
    return `${seen} razpadov, ${hidden} skritih kart`;
  });
  test('arkana učinki: telefon riše manj pik in delcev, prepočasna naprava stopnjo niže in nato izklop', () => {
    const ph = quality({ w: 375, h: 812, dpr: 3 }), pc = quality({ w: 1440, h: 900, dpr: 1 }), tv = quality({ w: 3840, h: 2160, dpr: 1 });
    ok(ph.phone && !pc.phone && ph.scale <= 1.5 && ph.parts < pc.parts && ph.grid[0] < pc.grid[0], 'telefon');
    eq(pc.scale, 1);
    ok(3840 * 2160 * tv.scale ** 2 <= 2.61e6, '4K omejen');
    for (let l = 1; l < LEVELS_FX.length; l++) ok(quality({ w: 375, h: 812, dpr: 3, level: l }).scale <= quality({ w: 375, h: 812, dpr: 3, level: l - 1 }).scale, 'stopnja ' + l);
    eq(nextLevel(0, 16.7), 0); eq(nextLevel(0, 33), 1);
    let l = 0; for (let i = 0; i < 9 && l >= 0; i++) l = nextLevel(l, 90);
    eq(l, -1, 'izklop'); eq(nextLevel(LEVELS_FX.length - 1, 34), LEVELS_FX.length - 1, '30 sličic na sekundo ostane');
    eq(nextLevel(3, 33, 33), 1, 'omejen zaslon: nižja stopnja ne pomaga → 1'); eq(nextLevel(3, 26, 50), 3, 'nižja stopnja pomaga → ostane');
  });
  test('arkana učinki: spletni dvoboj in TV sta po prvem stanju »v živo« tudi z ingest() (brez start() ni bilo animacij)', async () => {
    const M = newMatch({ id: 'fx', seats: ['a', 'b'], names: ['A', 'B'], cfg: { mode: 'preset', time: 90, vit: 4000, bo: 1 } });
    const c = new DuelClient({ transport: { get: async () => ({ state: { M }, version: 1 }), set: async () => { throw new Error('gledalec ne piše'); } }, me: -1, store: { load: () => null, save() {} }, select: r => r?.M, assign: (r, m) => ({ ...r, M: m }), hooks: {} });
    eq(c.live, false, 'med dohitevanjem brez animacij');
    c.ingest({ M }, 1, true); await c.idle();
    eq(c.live, true);
  });
  test('arkana učinki: brez WebGL2 createFx vrne null (rezerva), senčilniki so popolni', () => {
    if (typeof document === 'undefined') { const w = console.warn; console.warn = () => {}; try { eq(createFx(), null); } finally { console.warn = w; } eq(fxInfo().live, 0); }
    for (const [k, v] of Object.entries(GLSL)) ok(v.startsWith('#version 300 es') && v.includes('void main()') && !v.includes('undefined') && !v.includes('${'), k);
  });
}
