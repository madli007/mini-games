/* Motorist: posneta glasba po temah (games/motorist/glasba.js) ob posnetkih Kenney v isti mapi. Predvajalnik preverja tests/krogla-glasba.js. Registrira jih tests/tests.js. */
import { SKLADBE, skladbaZa } from '../games/motorist/glasba.js';
import { LOOK } from '../games/motorist/themes.js';
import { POSNETKI } from '../games/motorist/sounds/index.js';
import cfg from '../games/motorist/zvok/zvok.config.js';

const KENNEY = ['land', 'crash', 'metal', 'boom', 'crack', 'checkpoint', 'click', 'finish', 'gold'];   // FILES v sound.js

export function motoristGlasbaTests(test, { eq, ok }) {
  test('motorist glasba: vsaka tema ima skladbo s seznama, neznana dobi kamnolom', () => {
    const ids = cfg.items().map((i) => i.id);
    eq(Object.keys(SKLADBE).sort(), Object.keys(LOOK).sort()); eq([...new Set(Object.values(SKLADBE))].sort(), [...ids].sort());
    for (const theme of Object.keys(LOOK)) eq(skladbaZa({ theme }), SKLADBE[theme]);
    eq([skladbaZa(null), skladbaZa({}), skladbaZa({ theme: 'ni' }), skladbaZa({ theme: 'constructor' })], Array(4).fill('kamnolom'));
  });
  test('motorist glasba: manifest je popoln in ne prepiše posnetkov Kenney', () => {
    const ids = cfg.items().map((i) => i.id);
    eq(ids.filter((id) => KENNEY.includes(id)), []); eq(Object.keys(POSNETKI).sort(), [...ids].sort());
    for (const [id, p] of Object.entries(POSNETKI)) ok(p.f === id + '.ogg' && p.zanka[1] > p.zanka[0] + 30 && p.zanka[1] <= p.s, 'manifest: ' + id);
  });
}
