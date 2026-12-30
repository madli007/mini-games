/* Kazino: AI podlaga in fanfare (sounds/index.js, zvok/zvok.config.js) ter stikalo zvoka (sound.js). Registrira jih tests/tests.js. */
import { sound } from '../games/kazino/sound.js';
import { winTier } from '../games/kazino/engine/core.js';
import { POSNETKI } from '../games/kazino/sounds/index.js';
import cfg from '../games/kazino/zvok/zvok.config.js';

export function kazinoZvokTests(test, { eq, ok }) {
  test('kazino zvok: manifest se ujema s seznamom, fanfare so le za največje dobitke', () => {
    const items = cfg.items(); eq(Object.keys(POSNETKI).sort(), items.map((i) => i.id).sort());
    for (const it of items) { const p = POSNETKI[it.id]; ok(p.f === it.id + '.ogg' && /^[0-9a-f]{8}$/.test(p.v), it.id); eq(!!p.zanka, it.vrsta === 'glasba', it.id); if (!p.zanka) ok(p.s <= it.najvec + 0.1, it.id); }
    ok(POSNETKI.podlaga.zanka[1] - POSNETKI.podlaga.zanka[0] > 25);
    eq([10, 15, 40, 100].map((x) => !!POSNETKI['fanfara-' + winTier(x)?.id]), [false, false, true, true]); ok(POSNETKI['fanfara-jackpot'].s > POSNETKI['fanfara-epic'].s);
  });
  test('kazino zvok: stikalo vse → brez glasbe → nič → vse', () => {
    const prej = sound.mode, vrsta = ['vse', 'ucinki', 'nic']; for (let i = 0; i < 3; i++) { const m = sound.mode; eq(sound.next(), vrsta[(vrsta.indexOf(m) + 1) % 3]); } eq(sound.mode, prej);
    eq(sound.status.igra, null);
  });
}
