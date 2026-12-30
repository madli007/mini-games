/* Vražja gostilna: AI posnetki, rezerva iz kode in izbira glasbe po stanju partije (view/sound.js, view/music.js). Registrira jih tests/tests.js. */
import { laugh, loaded, slam } from '../games/vrazja-gostilna/view/sound.js';
import { modeOf, status } from '../games/vrazja-gostilna/view/music.js';
import { POSNETKI } from '../games/vrazja-gostilna/sounds/index.js';
import cfg from '../games/vrazja-gostilna/zvok/zvok.config.js';

export function vrazjaGostilnaZvokTests(test, { eq, ok }) {
  test('vrazja-gostilna zvok: manifest se ujema s seznamom, zanke imajo meje', () => {
    const items = cfg.items(); eq(Object.keys(POSNETKI).sort(), items.map((i) => i.id).sort());
    eq(items.filter((i) => i.vrsta === 'glasba').map((i) => i.id).sort(), ['gostilna', 'mini', 'plosca']);
    for (const it of items) {
      const p = POSNETKI[it.id]; ok(p.f === it.id + '.ogg' && /^[0-9a-f]{8}$/.test(p.v) && p.s > 0, it.id);
      eq(!!p.zanka, it.vrsta === 'glasba', it.id); if (p.zanka) ok(p.zanka[1] > p.zanka[0] + 25 && p.zanka[1] <= p.s, 'meje: ' + it.id);
    }
  });
  test('vrazja-gostilna zvok: glasba po stanju partije', () => {
    const s = { phase: 'roll', round: 1, rounds: 3, minis: ['pivo', 'klop', 'zdravje'] };
    eq(modeOf(null), null); eq(modeOf(s), 'mirno'); eq(modeOf({ ...s, round: 3 }), 'zadnji'); eq(modeOf({ ...s, phase: 'end' }), null);
    eq(modeOf({ ...s, phase: 'mini' }), 'mini'); eq(modeOf({ ...s, phase: 'mini', round: 2 }), 'tiho'); eq(modeOf({ ...s, phase: 'mini', round: 3 }), 'tiho');
  });
  test('vrazja-gostilna zvok: pred prvim dotikom tišina brez napak', () => {
    laugh(); slam(); eq(loaded(), 0); eq(status(), { mode: null, beat: 0, level: 0, posnetek: null, zamor: null });
  });
}
