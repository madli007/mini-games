/* =====================================================================
   Testi pregleda assetov (tools/orodjarna/popis.mjs — čisti del brez node: uvozov) in seznama glasbe iz kode.
   Registrira jih tests/tests.js.
   ===================================================================== */
import { igra, vir, omenjena, navedene, seznamZvokov } from '../tools/orodjarna/popis.mjs';
import { GLASBA } from '../tools/orodjarna/skladbe.js';
import { delo, dodaj, dogodek, koren, poDogodku, povzetek, projekt, vnos } from '../tools/orodjarna/claude.mjs';
import { deloBesedilo, izid, kdaj, odstotek, ostaneBesedilo, preostane, trajanje, zetoni } from '../tools/orodjarna/napredek.js';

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
  test('orodjarna: poraba Clauda — vsak odgovor enkrat, okna, projekti, brez besedila pogovora', () => {
    const zdaj = +new Date(2026, 5, 10, 12), ura = 36e5;
    const l = (id, h, out, cwd = 'C:\\\\D\\\\igre', seja = 's1') => JSON.stringify({ type: 'assistant', timestamp: new Date(zdaj - h * ura).toISOString(), cwd: cwd.replace(/\\\\/g, '\\'), sessionId: seja, message: { id, content: 'skrivnost', usage: { input_tokens: 10, cache_creation_input_tokens: 90, cache_read_input_tokens: 1000, output_tokens: out } } });
    const m = new Map();
    for (const x of [l('a', 1, 5), l('a', 1, 50), l('b', 8, 100), l('c', 30, 200, 'C:/D/igre/.claude/worktrees/x', 's2'), l('d', 200, 999), '{"type":"user","message":{"usage":1}}', '{"usage"', 'x']) { const v = vnos(x); if (v) dodaj(m, v); }
    ok(!JSON.stringify([...m.values()]).includes('skrivnost'), 'besedila ne hrani');
    const p = povzetek(m.values(), zdaj), vsota = o => [o.novi, o.izhod, o.pred];
    eq([p.ur5, p.danes, p.dni7].map(vsota), [[100, 50, 1000], [200, 150, 2000], [300, 350, 3000]]);
    eq(p.projekti.map(x => x.ime), ['igre']); eq(p.seje.length, 2);
    eq([koren('C:\\D\\mini-games\\games\\kolo', 'C--D-mini-games'), koren('C:\\X', 'C--D')], ['C:\\D\\mini-games', 'C:\\X']);
    eq([projekt('/home/a/b/'), projekt('')], ['b', 'neznano']);
    eq([950, 12345, 999900, 3400000, 25000000].map(zetoni), ['950', '12 tisoč', '1,0 mio', '3,4 mio', '25 mio']);
  });
  test('orodjarna: kaj Claude dela — koraki, konec, sporočilo med delom, brez ukazov in datotek', () => {
    const T = +new Date(2026, 5, 10, 12), l = (s, type, content, x = {}) => JSON.stringify({ type, timestamp: new Date(T + s * 1000).toISOString(), cwd: 'C:/D/igre', ...x, message: { content, stop_reason: x.stop || 'tool_use' } });
    const orodje = (s, name, input) => l(s, 'assistant', [{ type: 'tool_use', name, input }]), plan = 'mcp__ccd_turn__update_plan';
    let s = null; const daj = (...v) => { for (const x of v) { const d = dogodek(x); if (d) s = poDogodku(s, d); } return delo([s], T + 100000)[0]; };
    let p = daj(l(0, 'user', 'skrivnost'), orodje(5, plan, { items: [{ content: 'Prvi', status: 'in_progress' }, { content: 'Drugi', status: 'pending' }] }), orodje(9, 'Bash', { command: 'tajni-ukaz' }));
    eq([p.projekt, p.n, p.vseh, p.korak, p.tece], ['igre', 0, 2, 'Prvi', true]);
    ok(!/skrivnost|tajni/.test(JSON.stringify(s)), 'besedila in ukazov ne hrani');
    p = daj(orodje(20, plan, { advance: true }), l(25, 'user', 'še to'), l(26, 'user', [{ type: 'tool_result', content: 'x' }]));
    eq([p.n, p.korak, p.od], [1, 'Drugi', T]); eq(deloBesedilo(p, T + 65000), ['Claude dela: igre', 'že 1:05', 'Korak 2 od 2: Drugi']);
    p = daj(l(40, 'assistant', [{ type: 'text', text: 'Konec' }], { stop: 'end_turn' })); eq([p.tece, deloBesedilo(p, T + 65000)[2]], [false, 'čaka nate ali na opravilo v ozadju']);
    p = daj(l(50, 'user', 'novo')); eq([p.tece, p.od, p.vseh], [true, T + 50000, 0]);
    p = daj(orodje(55, 'AskUserQuestion', {})); eq(deloBesedilo(p, T + 60000)[2], 'čaka na tvoj odgovor');
    p = daj(l(60, 'user', [{ type: 'text', text: '[Request interrupted by user]' }])); eq(p.tece, false);
    eq(delo([s], T + 9e6), []);
  });
  test('orodjarna: glasba iz kode — vsaka igra ima skladbe z enoličnimi id-ji', async () => {
    for (const [g, x] of Object.entries(GLASBA)) {
      const l = await x.seznam();
      ok(l.length && l.every(s => s.id && s.ime), g);
      eq(new Set(l.map(s => s.id)).size, l.length, g);
    }
  });
}
