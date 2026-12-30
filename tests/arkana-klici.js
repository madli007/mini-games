/* Arkana: klici legendarnih bitij (sounds/index.js, zvok/zvok.config.js, sound.js). Registrira jih tests/tests.js. */
import { ALL_CARDS } from '../games/arkana/cards/index.js';
import { isLegend } from '../games/arkana/ui/fx.js';
import { call, callsLoaded } from '../games/arkana/sound.js';
import { POSNETKI } from '../games/arkana/sounds/index.js';
import cfg from '../games/arkana/zvok/zvok.config.js';

export function arkanaKliciTests(test, { eq, ok }) {
  test('arkana klici: vsako legendarno bitje ima svoj posnetek', () => {
    const legende = ALL_CARDS.filter(isLegend), items = cfg.items();
    eq(items.map((i) => i.id).sort(), legende.map((c) => c.id).sort(), 'nova ultra karta → vnos v zvok.config.js');
    for (const c of legende) eq(items.find((i) => i.id === c.id).name, c.name, 'ime');
    eq(Object.keys(POSNETKI).sort(), items.map((i) => i.id).sort(), 'manifest');
    for (const [id, p] of Object.entries(POSNETKI)) ok(p.f === id + '.ogg' && /^[0-9a-f]{8}$/.test(p.v) && p.s > 0.5 && p.s <= 2.5 && !p.zanka, id);
  });
  test('arkana klici: pred prvim dotikom ali brez zvoka vrne false', () => { eq(call('trot'), false); eq(callsLoaded(), 0); });
}
