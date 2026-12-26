/* =====================================================================
   Testi pregleda assetov (tools/orodjarna/popis.mjs — čisti del brez node: uvozov) in seznama glasbe iz kode.
   Registrira jih tests/tests.js.
   ===================================================================== */
import { igra, vir, omenjena, navedene, seznamZvokov } from '../tools/orodjarna/popis.mjs';
import { GLASBA } from '../tools/orodjarna/skladbe.js';
import { izid, kdaj, odstotek, ostaneBesedilo, preostane, trajanje } from '../tools/orodjarna/napredek.js';

const CREDITS = `| Vir | Avtor | Licenca | Uporaba |
|---|---|---|---|
| [Impact Sounds 1.0](https://k.nl/a) | Kenney | [CC0 1.0](https://cc) | \`games/x/sounds/\` – pok, udarec |
| [Interface Sounds](https://k.nl/b) | Kenney | [CC0 1.0](https://cc) | \`games/x/sounds/\` – klik |
| Slike | ustvarjeno z OpenAI GPT Image (orodje Codex ImageGen) | [pogoji](https://o) | \`games/x/art/a/img/\` (2), \`b/img/\` (3) |
| Slike 2 | ustvarjeno z OpenAI GPT Image (orodje Codex ImageGen) | [pogoji](https://o) | \`games/y/art/{c,d}/img/\` |
`;

export function orodjarnaTests(test, { eq, ok }) {
  test('orodjarna: igra iz poti in vir iz CREDITS.md (ime datoteke, mapa, skrajšane poti)', () => {
    eq(['games/x/sounds/a.ogg', 'godot/y/models/b.glb', 'shared/icons/c.png'].map(igra), ['x', 'y', 'shared']);
    eq(vir('games/x/sounds/klik.ogg', CREDITS), 'Interface Sounds · CC0 1.0');
    eq(vir('games/x/sounds/udarec.ogg', CREDITS), 'Impact Sounds 1.0 · CC0 1.0');
    eq(vir('games/x/sounds/udar.ogg', CREDITS), null);
    eq(['games/x/art/a/img/k.webp', 'games/x/art/b/img/k.webp', 'games/y/art/d/img/k.webp', 'games/y/art/e/img/k.webp'].map(p => vir(p, CREDITS)?.split(' · ')[1] ?? null), ['Slike', 'Slike', 'Slike 2', null]);
  });
  test('orodjarna: neuporabljena je datoteka, ki je koda ne omenja kot niz ali s končnico', () => {
    ok(omenjena('games/x/sounds/pok.ogg', "const F = ['pok', 'klik'];"), 'niz v seznamu');
    ok(omenjena('games/x/a/logo.png', 'url(a/logo.png)'), 'pot v CSS');
    ok(omenjena('godot/x/models/straight.glb', 'tiles = PackedStringArray("straight 0 -1 0")'), 'prizor Godota');
    ok(!omenjena('games/x/sounds/pok.ogg', "/* pok */ const pokal = 'pokal';"), 'beseda v komentarju ali daljše ime ne šteje');
  });
  test('orodjarna: manjkajoči — poti v kodi in seznam FILES ob predlogi sounds/${ime}.ogg', () => {
    eq(navedene('games/x/view/a.js', "new URL('../img/b.webp', import.meta.url)"), [['games/x/img/b.webp', 'games/img/b.webp']]);
    eq(navedene('godot/x/s/a.gd', 'load("res://models/f.glb"); load("res://audio/%s.ogg")'), [['godot/x/models/f.glb']]);
    eq(navedene('index.html', '<link href="shared/icons/i.png"><img src="https://x.si/a/b.png">'), [['shared/icons/i.png']]);
    eq(seznamZvokov('games/x/view/zvok.js', "const FILES = { bell: ['zvonec'], pok: ['pok', 'pok-2'] }; fetch(new URL(`../sounds/${f}.ogg`, import.meta.url))"), ['games/x/sounds/zvonec.ogg', 'games/x/sounds/pok.ogg', 'games/x/sounds/pok-2.ogg']);
    eq(seznamZvokov('games/x/a.js', "const FILES = ['a'];"), []);
  });
  test('orodjarna: napredek — preostali čas, odstotek, izid in čas zagona', () => {
    eq([41000, 725000, 3729000].map(trajanje), ['0:41', '12:05', '1:02:09']);
    const testi = { vrsta: 'testi', zacetek: 0, n: 5, od: 20, ostane: 60000, zdajOd: 10000 };
    eq([preostane(testi, 30000), preostane(testi, 900000), odstotek(testi, 30000)], [40000, 0, 25]);
    const slike = { vrsta: 'slike', zacetek: 1000, n: 2, od: 8, slike: [{ m: 61000 }, { m: 121000 }, {}] };
    eq(preostane(slike, 121000), 360000, 'povprečje na narejeno sliko');
    eq([preostane({ zacetek: 0, prej: 90000 }, 30000), preostane({ zacetek: 0 }, 5)], [60000, null]);
    eq([odstotek({ zacetek: 0, prej: 1000 }, 9000), odstotek({ zacetek: 0 }, 9000)], [95, null]);
    eq([null, 1000, 30000, 300000].map(ostaneBesedilo), ['preostali čas še ni znan', 'vsak hip', 'še manj kot minuto', 'še približno 5 min']);
    eq([{ tece: true }, {}, { konec: 1, izid: 'ok' }, { konec: 1, izid: 'napaka', povzetek: 'x' }, { konec: 1, izid: 'ustavljeno' }].map(o => izid(o)[1]), ['teče', 'prekinjeno', 'končano', 'x', 'ustavljeno']);
    const z = +new Date(2026, 0, 1, 12, 0);
    eq([+new Date(2026, 0, 1, 9, 5), +new Date(2025, 11, 31, 23, 50), +new Date(2025, 11, 24, 8, 0)].map(t => kdaj(t, z)), ['9:05', 'včeraj 23:50', '24. 12. 8:00']);
  });
  test('orodjarna: glasba iz kode — vsaka igra ima skladbe z enoličnimi id-ji', async () => {
    for (const [g, x] of Object.entries(GLASBA)) {
      const l = await x.seznam();
      ok(l.length && l.every(s => s.id && s.ime), g);
      eq(new Set(l.map(s => s.id)).size, l.length, g);
    }
  });
}
