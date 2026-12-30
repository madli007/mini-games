/* Potapljanje ladjic: AI posnetki, rezerva iz kode in stikali (games/ladjice/audio.js). Registrira jih tests/tests.js. */
import { IMENA, sfx, setScena, stanjeZvoka } from '../games/ladjice/audio.js';
import { POSNETKI } from '../games/ladjice/sounds/index.js';
import cfg from '../games/ladjice/zvok/zvok.config.js';

/** Zvoki gumbov, odštevanja in začetka poteze ostanejo iz kode. */
const IZ_KODE = ['click', 'turn', 'tick', 'pop'];

export function ladjiceZvokTests(test, { eq, ok }) {
  test('ladjice zvok: vsak naročen učinek ima rezervo v kodi, brez posnetka so samo zvoki gumbov in poteze', () => {
    const items = cfg.items(), ids = items.map((i) => i.id), uc = items.filter((i) => i.vrsta === 'ucinek').map((i) => i.id);
    eq(new Set(ids).size, ids.length); eq(items.filter((i) => i.vrsta === 'glasba').map((i) => i.id).sort(), ['dvoboj', 'morje']);
    eq(IMENA.filter((n) => !uc.includes(n)).sort(), [...IZ_KODE].sort());
    for (const id of uc) ok(IMENA.includes(id), id);
    for (const it of items) ok(it.prompt.length > 40 && it.trajanje <= 180 && (it.vrsta === 'glasba' || it.najvec <= it.trajanje), it.id);
  });
  test('ladjice zvok: manifest se ujema s seznamom, zanki imata meje', () => {
    const items = cfg.items();
    for (const it of items) ok(POSNETKI[it.id], 'manjka ' + it.id);
    for (const [id, p] of Object.entries(POSNETKI)) {
      const it = items.find((i) => i.id === id); ok(it && p.f === id + '.ogg' && /^[0-9a-f]{8}$/.test(p.v) && p.s > 0, id);
      eq(!!p.zanka, it.vrsta === 'glasba', 'zanka: ' + id); if (p.zanka) ok(p.zanka[1] > p.zanka[0] + 25 && p.zanka[1] <= p.s, 'meje: ' + id);
    }
  });
  test('ladjice zvok: pred prvim dotikom tišina brez napak in brez nalaganja', () => {
    sfx('hit'); sfx('ni-ga'); setScena('play'); setScena('neznana');
    eq(stanjeZvoka(), { scena: 'play', glasba: null, morje: null, ucinkov: 0 }); setScena('menu');
  });
}
