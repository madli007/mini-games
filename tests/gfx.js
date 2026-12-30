/* Testi skupne grafične osnove: čista logika kakovosti (shared/gfx/kakovost.js). */
import { STOPNJE, IMENA, izberi, nizja, merilec } from '../shared/gfx/kakovost.js';

/** n sekund pri danem FPS; vrne, kolikokrat je merilec predlagal nižjo stopnjo. */
const teci = (m, fps, sekund) => { let k = 0; for (let i = 0; i < Math.round(fps * sekund); i++) if (m.slicica(1 / fps + 1e-9)) k++; return k; };

export function gfxTests(test, { eq, ok }) {
  test('gfx: začetna kakovost po napravi', () => {
    eq(izberi({ dotik: true, jedra: 16 }), 'medium', 'telefon nikoli nad srednjo');
    eq(izberi({ dotik: true, jedra: 4 }), 'low');
    eq([16, 8, 4].map(jedra => izberi({ dotik: false, jedra })).join(), 'ultra,high,medium');
    eq(izberi({ dotik: false, jedra: 16, gpu: 'ANGLE (Intel, Intel(R) UHD Graphics 770 Direct3D11)' }), 'medium', 'vgrajena grafika');
    eq(izberi({ dotik: false, jedra: 16, gpu: 'ANGLE (Google, SwiftShader)' }), 'low', 'programski izris');
    eq(izberi({ dotik: false, jedra: 16, gpu: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 5080)' }), 'ultra', 'samostojna kartica');
    ok(STOPNJE.every(k => IMENA[k]), 'vsaka stopnja ima ime');
  });
  test('gfx: nižja stopnja gre po vrsti in se ustavi pri nizki', () => {
    eq(nizja('ultra'), 'high'); eq(nizja('medium'), 'low'); eq(nizja('low'), null); eq(nizja('neznana'), null);
  });
  test('gfx: merilec predlaga nižjo po dveh slabih sekundah zapored', () => {
    eq(teci(merilec(), 60, 10), 0, '60 FPS je dovolj');
    eq(teci(merilec(), 30, 2), 1, '30 FPS dve sekundi');
    const m = merilec(); eq(teci(m, 30, 1), 0); eq(teci(m, 60, 1), 0, 'dobra sekunda vmes ponastavi'); eq(teci(m, 30, 1), 0);
    ok(Math.abs(m.fps - 30) < 1, 'zadnji FPS ' + m.fps);
  });
  test('gfx: pavza (dt = 0) se ne šteje', () => {
    const m = merilec(); for (let i = 0; i < 500; i++) eq(m.slicica(0), false);
    teci(m, 60, 1); ok(m.fps < 61, 'pavza ne napihne FPS: ' + m.fps);
  });
}
