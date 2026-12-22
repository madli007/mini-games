/* =====================================================================
   Testi 3D odpiranja paketkov Arkane (games/arkana/ui/pack3d.js): izbira načina, področja potega, napredek trganja.
   Registrira jih tests/tests.js (brez node: modulov — teče tudi v tests.html).
   ===================================================================== */
import { wants3d, zoneOf, newTear, tearStart, tearMove, tearFront, tearDone, createPack3d } from '../games/arkana/ui/pack3d.js';
import { demoPack } from '../games/arkana/ui/pack-demo.js';
import { TEAR_V } from '../games/arkana/ui/pack3d-glsl.js';

const pull = (t, ...us) => us.slice(1).reduce(tearMove, tearStart(t, us[0]));
const path = (a, b, n = 20) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

export function arkanaPaketekTests(test, { eq, ok }) {
  test('arkana paketek: 3D po nastavitvi »Učinki«, zmanjšano gibanje in samodejni izklop dajo CSS', () => {
    for (const mode of ['auto', 'polni', 'manj']) { ok(wants3d({ mode }), mode); ok(!wants3d({ mode }, true), mode + ' in zmanjšano gibanje'); }
    ok(!wants3d({ mode: 'off' }) && !wants3d({ mode: 'auto', low: 'off' }), 'izklopljeno');
    ok(wants3d({ mode: 'auto', low: 'manj' }) && wants3d(null), 'privzeto in znižano');
    eq(createPack3d({ mode: 'off' }, false), null);
    eq(createPack3d({ mode: 'polni' }, true), null);
  });
  test('arkana paketek: zgornji rob trga, ostalo obrača; črta trganja je v območju trganja', () => {
    eq(zoneOf(-0.1), 'trgaj'); eq(zoneOf(1 - TEAR_V), 'trgaj'); eq(zoneOf(0.5), 'obrni'); eq(zoneOf(1), 'obrni');
  });
  test('arkana paketek: folija se trga tam, kjer je prst, v obe smeri', () => {
    let t = pull(newTear(), ...path(0, 0.5));
    ok(Math.abs(t.l - 0.5) < 1e-9 && t.r === 0, 'z leve do prsta');
    t = pull(newTear(), ...path(1.05, 0.6));
    ok(Math.abs(t.r - 0.4) < 1e-9 && t.l === 0, 'z desne do prsta');
    t = pull(newTear(), 0.5, 0.51);
    eq(tearFront(t), 0, 'tresenje prsta ne trga');
    t = pull(newTear(), 0.5, 0.6);
    ok(tearFront(t) < 0.3, 'začetek na sredini ne skoči do prsta');
    t = pull(newTear(), ...path(0, 0.5), 0.2);
    ok(Math.abs(t.l - 0.5) < 1e-9, 'pot nazaj ne zašije folije');
    eq(tearMove(newTear(), 0.7).l, 0, 'brez prijema ni trganja');
  });
  test('arkana paketek: odpre se po celem potegu, po spustu dovolj daleč ali v več potegih', () => {
    ok(tearDone(pull(newTear(), ...path(0, 0.95))) && tearDone(pull(newTear(), ...path(1, 0.05))), 'cel poteg');
    ok(!tearDone(pull(newTear(), ...path(0, 0.65))) && tearDone(pull(newTear(), ...path(0, 0.65)), true), 'spust pri 65 %');
    ok(!tearDone(pull(newTear(), ...path(0, 0.4)), true), 'spust pri 40 % ga pusti načetega');
    ok(!tearDone(pull(newTear(), 0.9, 0.96, 1.0), true), 'kratek gib ob robu ga ne odpre');
    let t = pull(newTear(), ...path(0, 0.45));
    t = pull(t, ...path(1, 0.5));
    ok(tearDone(t) && tearFront(t) <= 1, 'z obeh strani do sredine');
  });
  test('arkana paketek: testni paketek ima 9 kart, zagotovljeno ultra redko ali »duha«', () => {
    for (const set of ['zora', 'mrak']) for (let s = 1; s <= 50; s++) {
      eq(demoPack(set, '', s).cards.length, 9);
      ok(demoPack(set, 'ultra', s).cards.some(c => c.r === 'ultra'), set + ' ultra ' + s);
      eq(demoPack(set, 'duh', s).cards.at(-1).f, 'duh');
    }
  });
}
