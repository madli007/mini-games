/* =====================================================================
   Testi skupnega orodja za AI grafiko (tools/art.mjs — čisti del brez node: uvozov) in konfiguracij iger.
   Registrira jih tests/tests.js.
   ===================================================================== */
import { imageHasAlpha, itemState, nextItems, codexPrompt, statusMarkdown, promptsMarkdown, manifestJs, LIMIT_RE, EXT, parseUsage, usageText } from '../tools/art.mjs';
import arkanaArt from '../games/arkana/art/art.config.js';
import hubArt, { GAMES as HUB_GAMES } from '../games/hub/art/art.config.js';
import { HUB_ART } from '../games/hub/art/img/index.js';
import portretiArt from '../games/arkana/art/portreti/art.config.js';
import pokrajineArt from '../games/arkana/art/pokrajine/art.config.js';
import zgodbeArt from '../games/arkana/art/zgodbe/art.config.js';
import botiArt from '../games/arkana/art/boti/art.config.js';
import mizeArt from '../games/arkana/art/mize/art.config.js';
import ikoneArt from '../games/arkana/art/ikone/art.config.js';
import { PORTRAIT_IMAGES } from '../games/arkana/art/portreti/img/index.js';
import { REGION_IMAGES } from '../games/arkana/art/pokrajine/img/index.js';
import { portraitId, PORTRAITS, LANDSCAPES } from '../games/arkana/art/kampanja.js';
import { NODES, REGIONS } from '../games/arkana/campaign/data.js';
import kzSimboli from '../games/kazino/art/simboli/art.config.js';
import pinballArt from '../games/pinball/art/art.config.js';
import { PINBALL_ART } from '../games/pinball/art/img/index.js';
import { artUrl as pinballArtUrl, stripHeight } from '../games/pinball/src/engine/backglass.js';
import lwLiki from '../games/lane-wars/art/liki/art.config.js';
import lwOzadja from '../games/lane-wars/art/ozadja/art.config.js';
import lwStolpi from '../games/lane-wars/art/stolpi/art.config.js';
import lwZgradbe from '../games/lane-wars/art/zgradbe/art.config.js';
import aluEnote from '../games/alu-obramba/art/enote/art.config.js';
import aluHale from '../games/alu-obramba/art/hale/art.config.js';
import aluSef from '../games/alu-obramba/art/sef/art.config.js';
import aluZgodba from '../games/alu-obramba/art/zgodba/art.config.js';
import optikaArt from '../games/optikova-hisa/art/art.config.js';
import { chapterPic, endIds, endPic } from '../games/optikova-hisa/art/pictures.js';
import { ROOMS as OPTIKA_ROOMS } from '../games/optikova-hisa/rooms/index.js';
import gostilnaVrag from '../games/vrazja-gostilna/art/vrag/art.config.js';
import aluminijadaOzadja from '../games/aluminijada/art/ozadja/art.config.js';
import aluminijadaZgodba from '../games/aluminijada/art/zgodba/art.config.js';
import gostilnaOzadja from '../games/vrazja-gostilna/art/ozadja/art.config.js';
import gostilnaPredmeti from '../games/vrazja-gostilna/art/predmeti/art.config.js';
import kzVisoki from '../games/kazino/art/visoki/art.config.js';
import kzOzadja from '../games/kazino/art/ozadja/art.config.js';
import { CONFIG as ZLATOROG } from '../games/kazino/machines/zlatorog.js';

/** Konfiguracije iger z AI grafiko (nova igra: dodaj sem). */
const CONFIGS = { 'lane-wars/liki': lwLiki, 'lane-wars/ozadja': lwOzadja, 'lane-wars/zgradbe': lwZgradbe, 'lane-wars/stolpi': lwStolpi, arkana: arkanaArt, hub: hubArt, pinball: pinballArt, 'arkana/portreti': portretiArt, 'arkana/pokrajine': pokrajineArt,
  'arkana/zgodbe': zgodbeArt, 'arkana/boti': botiArt, 'arkana/mize': mizeArt, 'arkana/ikone': ikoneArt,
  'kazino/simboli': kzSimboli, 'kazino/visoki': kzVisoki, 'kazino/ozadja': kzOzadja,
  'alu-obramba/enote': aluEnote, 'alu-obramba/hale': aluHale, 'alu-obramba/sef': aluSef, 'alu-obramba/zgodba': aluZgodba, 'optikova-hisa': optikaArt,
  'aluminijada/ozadja': aluminijadaOzadja, 'aluminijada/zgodba': aluminijadaZgodba,
  'vrazja-gostilna/vrag': gostilnaVrag, 'vrazja-gostilna/ozadja': gostilnaOzadja, 'vrazja-gostilna/predmeti': gostilnaPredmeti };
const OPTIKA_ENDS = endIds();

const items = [
  { id: 'a', name: 'A', group: 'G1', prompt: 'pa' },
  { id: 'b', name: 'B', group: 'G1', prompt: 'pb', draft: true },
  { id: 'c', name: 'C', group: 'G2', prompt: 'pc' },
  { id: 'd', name: 'D', group: 'G2', prompt: 'pd' },
];
const cfg = { game: 'test', title: 'Test', imgPath: 'games/test/art/img/', spec: { w: 768, h: 576, aspect: '4:3', maxKB: 150, format: 'webp' } };

export function artToolsTests(test, { eq, ok }) {
  test('art: pinball — naslovnica in backglass obeh miz, brez slike rezerva, pas ne vzame prostora mizi', () => {
    const ids = pinballArt.items().map(i => i.id);
    eq(ids.join(), 'alu-naslovnica,alu-backglass,bozic-naslovnica,bozic-backglass');
    for (const id of Object.keys(PINBALL_ART)) ok(ids.includes(id), 'manifest: ' + id);
    ok(/art\/img\/alu-backglass\.webp\?v=/.test(pinballArtUrl('alu-backglass')), 'url');
    eq([pinballArtUrl('ni-slike'), pinballArtUrl(undefined), pinballArtUrl('toString')], [null, null, null]);
    eq([stripHeight(0, 350), stripHeight(60, 350), stripHeight(90, 350), stripHeight(900, 320)], [0, 0, 82, 180]);
  });
  test('art: kazino — simbol za vsak simbol avtomata, wild čez kolut, alfa v navodilu', () => {
    eq(kzSimboli.items().map(i => i.id).join(), ZLATOROG.symbols.join());
    ok(kzVisoki.items().some(i => i.id === ZLATOROG.symbols[ZLATOROG.wild]), 'visoki wild');
    ok(kzSimboli.spec.alpha && codexPrompt({ ...kzSimboli, imgPath: 'x/' }, kzSimboli.items().slice(0, 1)).includes('PROZORNO'), 'alfa v navodilu');
    ok(!codexPrompt({ ...kzOzadja, imgPath: 'x/' }, kzOzadja.items().slice(0, 1)).includes('PROZORNO'), 'ozadja brez alfe');
  });
  test('art: imageHasAlpha — WebP VP8X/VP8L/VP8 in PNG', () => {
    if (typeof Buffer === 'undefined') return 'preskočeno (brez Buffer)';
    const webp = (kind, body) => Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP' + kind), Buffer.alloc(4), body]);
    const x = flag => { const b = Buffer.alloc(16); b[0] = flag; return webp('VP8X', b); };
    ok(imageHasAlpha(x(0x10)) && !imageHasAlpha(x(0)), 'VP8X');
    const l = a => { const b = Buffer.alloc(16); b[0] = 0x2f; b.writeUInt32LE(a ? 1 << 28 : 0, 1); return webp('VP8L', b); };
    ok(imageHasAlpha(l(true)) && !imageHasAlpha(l(false)), 'VP8L');
    ok(!imageHasAlpha(webp('VP8 ', Buffer.alloc(16))), 'VP8');
    const png = t => { const b = Buffer.alloc(40); b.writeUInt32BE(0x89504e47, 0); b[25] = t; return b; };
    ok(imageHasAlpha(png(6)) && !imageHasAlpha(png(2)), 'PNG');
  });
  test('art: stanje slike — manjka, za pregled, ok, popravi, sprememba po pregledu', () => {
    const images = { a: { v: '11111111' }, b: { v: '22222222' }, c: { v: '33333333' } };
    const review = { a: { s: 'ok', v: '11111111' }, b: { s: 'popravi', v: '22222222' }, c: { s: 'ok', v: 'ffffffff' } };
    eq(itemState('a', images, review), 'ok');
    eq(itemState('b', images, review), 'popravi');
    eq(itemState('c', images, review), 'pregled', 'nova slika po pregledu');
    eq(itemState('d', images, review), 'manjka');
    eq(nextItems(items, images, review, 8).map(i => i.id), ['b', 'd'], 'najprej popravi, nato manjkajoče');
    eq(nextItems(items, {}, {}, 2).map(i => i.id), ['a', 'b'], 'omejitev N in vrstni red');
  });
  test('art: navodilo za Codex — prompti, omejitve, popravek z opombo', () => {
    const p = codexPrompt(cfg, [items[0], items[1]], { b: { s: 'popravi', note: 'okraski na nebu' } });
    ok(p.includes('## a (A)') && p.includes('pa') && p.includes('pb'));
    ok(p.includes('games/test/art/img/<id>.webp') && p.includes('768 x 576') && p.includes('150 KB'));
    ok(/Ne commitaj/.test(p) && /npm/.test(p) && /Ne poganjaj manifesta/.test(p));
    ok(p.includes('Popravek (prejšnja slika ni bila dobra): okraski na nebu'));
  });
  test('art: STATUS.md, PROMPTS.md, manifest, prepoznava omejitve porabe', () => {
    const md = statusMarkdown(cfg, items, { a: { v: '1' } }, { a: { s: 'ok', v: '1' } }, [{ t: '2026-12-13 10:00', asked: ['b'], done: [], missing: ['b'], result: 'ustavljeno' }]);
    ok(md.includes('✅ 1 ok') && md.includes('⬜ 3 manjka') && md.includes('## G1') && md.includes('## G2'));
    ok(md.includes('osnutek opisa') && md.includes('Zadnji zagoni') && md.includes('run test --next 8'));
    ok(promptsMarkdown(cfg, items, '--all').includes('```text\npc\n```'));
    const js = manifestJs({ b: { f: 'b.webp', v: 'abcdef12' } }, { game: 'test' });
    ok(js.includes("export const ART_IMAGES = {\n  'b': { f: 'b.webp', v: 'abcdef12' },\n}"));
    ok(LIMIT_RE.test("You've hit your usage limit. Try again in 2 hours") && LIMIT_RE.test('HTTP 429 Too Many Requests'));
    ok(!LIMIT_RE.test('Obe ilustraciji sta narejeni.'));
    ok(EXT.test('zlatorog.webp') && !EXT.test('../x.webp') && !EXT.test('x.svg'));
    const log = '{"rate_limits":{"limit_id":"codex","primary":{"used_percent":3.0,"window_minutes":300,"resets_at":1797172285},"secondary":{"used_percent":1.0,"window_minutes":10080,"resets_at":1797759085}}}\n{"rate_limits":{"limit_id":"codex","primary":{"used_percent":7.5,"window_minutes":300,"resets_at":1797172285},"secondary":{"used_percent":2.0,"window_minutes":10080,"resets_at":1797759085}}}';
    const u = parseUsage(log);
    eq([u.h5, u.week], [7.5, 2], 'zadnje stanje porabe');
    ok(usageText(u).startsWith('5 h: 7.5 % · teden: 2 %') && parseUsage('nič') === null && usageText(null) === 'poraba ni znana');
  });
  test('art: konfiguracije iger — enolični id-ji, prompt za vsako sliko, veljavna specifikacija', () => {
    for (const [game, c] of Object.entries(CONFIGS)) {
      const list = c.items();
      eq(new Set(list.map(i => i.id)).size, list.length, game + ': enolični id');
      for (const it of list) ok(/^[a-z0-9-]+$/.test(it.id) && it.name && it.prompt && it.prompt.length > 40, game + ': ' + it.id);
      ok(c.spec.w > 0 && c.spec.h > 0 && c.spec.maxKB > 0 && ['webp', 'png', 'jpg'].includes(c.spec.format), game + ': spec');
      ok(c.title, game + ': naslov');
    }
    return Object.keys(CONFIGS).join(', ');
  });
  test('art: hub — naslovna slika za vsako igro iz games.json (live in soon), manifest le z znanimi id-ji', ctx => {
    if (!ctx?.games) return 'preskočeno (brez games.json)';
    const live = ctx.games.filter(g => g.status === 'live').map(g => g.id).sort();
    const soon = ctx.games.filter(g => g.status !== 'live').map(g => g.id).sort();
    eq(HUB_GAMES.live.map(g => g.id).sort(), live, 'live igre');
    eq(HUB_GAMES.soon.map(g => g.id).sort(), soon, 'igre kmalu');
    const ids = new Set(hubArt.items().map(i => i.id));
    for (const [id, a] of Object.entries(HUB_ART)) ok(ids.has(id) && /^[a-z0-9-]+\.(webp|png|jpe?g)$/.test(a.f) && /^[0-9a-f]{8}$/.test(a.v), 'manifest: ' + id);
    ok(hubArt.spec.aspect === '16:9' && /No text/.test(hubArt.avoid) && /trademark/.test(hubArt.avoid), 'slog: 16:9, brez besedila in znamk');
    const her = hubArt.items().find(i => i.id === 'herodle').prompt;
    ok(/no character/i.test(her) && /nothing from Marvel or DC/.test(her), 'Herodle: le nevtralen motiv');
    return `${Object.keys(HUB_ART).length}/${ids.size} slik`;
  });
  test('art: Optikova hiša — vsak konec ima svojo sliko, ime datoteke ga ne izda, brez slike prazno', () => {
    const ids = optikaArt.items().map(i => i.id), ends = OPTIKA_ROOMS.soba12.exit.choice;
    eq([...OPTIKA_ENDS].sort(), ends.map(c => c.id).sort());
    ok(ids.every(id => !ends.some(c => id.includes(c.id))) && ids.length === 3 + ends.length, 'imena');
    eq([endPic('ni-konca'), chapterPic(9)], ['', '']);
    const seen = ends.map(c => endPic(c.id)).filter(Boolean); eq(new Set(seen).size, seen.length, 'različne slike');
  });
  test('art: kampanja Arkane — portret za vsak dvoboj in izziv, ozadje za vsako pokrajino, ročni opisi', () => {
    const pIds = new Set(portretiArt.items().map(i => i.id)), rIds = new Set(pokrajineArt.items().map(i => i.id));
    for (const n of NODES.filter(n => n.kind === 'duel' || n.kind === 'izziv')) ok(pIds.has(portraitId(n)), 'portret: ' + n.id);
    eq(Object.keys(PORTRAITS).sort(), [...pIds].sort(), 'ročni opis za vsak portret (in nič odvečnega)');
    eq(Object.keys(LANDSCAPES).sort(), REGIONS.map(r => r.id).sort(), 'ročni opis za vsako pokrajino');
    eq([...rIds].sort(), REGIONS.map(r => r.id).sort());
    ok(portretiArt.spec.aspect === '1:1' && pokrajineArt.spec.aspect === '4:3', 'razmerji');
    for (const it of [...portretiArt.items(), ...pokrajineArt.items()]) ok(/gouache/.test(it.prompt) && /No text/.test(it.prompt) && !it.draft, 'slog in prepovedi: ' + it.id);
    for (const [id, a] of Object.entries(PORTRAIT_IMAGES)) ok(pIds.has(id) && /^[0-9a-f]{8}$/.test(a.v), 'manifest portretov: ' + id);
    for (const [id, a] of Object.entries(REGION_IMAGES)) ok(rIds.has(id) && /^[0-9a-f]{8}$/.test(a.v), 'manifest pokrajin: ' + id);
    return `portreti ${Object.keys(PORTRAIT_IMAGES).length}/${pIds.size}, pokrajine ${Object.keys(REGION_IMAGES).length}/${rIds.size}`;
  });
}
