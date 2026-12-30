/* AI zvok za Gnečo, Minigolf 3D in Dirko frnikol ter skupni createUcinki (shared/glasba.js). Registrira jih tests/tests.js. */
import { createUcinki } from '../shared/glasba.js';
import { Audio } from '../games/gneca/audio.js';
import { RaceAudio } from '../games/frnikole/sound.js';
import { odzivZa, createZvok } from '../games/minigolf3d/zvok.js';
import { POSNETKI as gneca } from '../games/gneca/sounds/index.js';
import { POSNETKI as golf } from '../games/minigolf3d/sounds/index.js';
import { POSNETKI as frnikole } from '../games/frnikole/sounds/index.js';
import gnecaCfg from '../games/gneca/zvok/zvok.config.js';
import golfCfg from '../games/minigolf3d/zvok/zvok.config.js';
import frnikoleCfg from '../games/frnikole/zvok/zvok.config.js';

const IGRE = [['gneca', gnecaCfg, gneca, 2], ['minigolf3d', golfCfg, golf, 2], ['frnikole', frnikoleCfg, frnikole, 2]];

export function sklopZvokTests(test, { eq, ok }) {
  for (const [igra, cfg, posnetki, glasbe] of IGRE) test(`${igra} zvok: manifest se ujema s seznamom, zanke imajo meje`, () => {
    const items = cfg.items(), ids = items.map((i) => i.id);
    eq(new Set(ids).size, ids.length); eq(items.filter((i) => i.vrsta === 'glasba').length, glasbe); eq(Object.keys(posnetki).sort(), [...ids].sort());
    for (const it of items) {
      const p = posnetki[it.id]; ok(it.prompt.length > 40 && it.trajanje <= 180 && (it.vrsta === 'glasba' || it.najvec <= it.trajanje), it.id);
      ok(p.f === it.id + '.ogg' && /^[0-9a-f]{8}$/.test(p.v) && p.s > 0, it.id);
      eq(!!p.zanka, it.vrsta === 'glasba', 'zanka: ' + it.id); if (p.zanka) ok(p.zanka[1] > p.zanka[0] + 15 && p.zanka[1] <= p.s, 'meje: ' + it.id);
    }
  });
  test('gneca zvok: vsak naročen učinek ima metodo z rezervo', () => {
    for (const it of gnecaCfg.items()) if (it.vrsta === 'ucinek') eq(typeof Audio.prototype[it.id], 'function', it.id);
  });
  test('gneca in frnikole zvok: pred prvim dotikom tišina brez napak', () => {
    const a = new Audio(); a.setScena('igra'); a.events([{ t: 'egiant' }, { t: 'win' }, { t: 'lose' }]); eq(a.stanje, { scena: 'igra', glasba: null, ucinkov: 0 });
    const f = new RaceAudio(); f.setScena('dirka'); f.setFinale(); f.play('cilj'); f.play('navijanje', 1); eq(f.stanje, { scena: 'dirka', glasba: null, tribuna: null, ucinkov: 0 });
    const g = createZvok(); g.setScena('igra'); g.odziv({ strokes: 1, par: 3, ace: true }); eq(g.stanje, { scena: 'igra', glasba: null, narava: null, ucinkov: 0 });
  });
  test('minigolf3d zvok: odziv publike po izidu luknje', () => {
    eq(odzivZa({ strokes: 1, par: 2, ace: true }), 'navdusenje'); eq(odzivZa({ strokes: 2, par: 3 }), 'aplavz'); eq(odzivZa({ strokes: 3, par: 3 }), null);
    eq(odzivZa({ strokes: 4, par: 3 }), null); eq(odzivZa({ strokes: 5, par: 3 }), 'vzdih'); eq(odzivZa({ strokes: 7, par: 6, capped: true }), 'vzdih');
  });
  test('glasba: createUcinki naloži samo učinke, brez posnetka vrne false', async () => {
    const zagnani = [], nalozeni = [], vozel = () => ({ gain: { value: 1 }, playbackRate: { value: 1 }, connect() {}, disconnect() {}, start(t) { zagnani.push(t); } });
    const u = createUcinki({ ac: { currentTime: 2, createGain: vozel, createBufferSource: vozel }, izhod: {}, seznam: { a: {}, slab: {}, z: { zanka: [0, 1] } },
      nalozi: async (id) => { nalozeni.push(id); if (id === 'slab') throw new Error('404'); return {}; } });
    eq(u.predvajaj('a'), false); await u.nalozi(); await u.nalozi();
    eq(nalozeni, ['a', 'slab']); eq(u.stevilo, 1); eq(u.predvajaj('a', { zamik: 0.5 }), true); eq(u.predvajaj('slab'), false); eq(zagnani, [2.5]);
  });
}
