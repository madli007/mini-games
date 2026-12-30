/* Hrčkova krogla, Hrčkova dirka, Rušilec: posneta glasba po temah (games/krogla/glasba.js) in predvajalnik s svojo uro (shared/glasba.js). Registrira jih tests/tests.js. */
import { createSkladbe } from '../shared/glasba.js';
import { SKLADBE, skladbaZa } from '../games/krogla/glasba.js';
import { THEMES, themeId } from '../games/krogla/themes.js';
import { POSNETKI } from '../games/krogla/sounds/index.js';
import cfg from '../games/krogla/zvok/zvok.config.js';

/** Lažni AudioContext; čas premikamo ročno. */
function lazni() {
  const viri = [], param = () => ({ value: 1, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime(v) { this.cilj = v; }, setTargetAtTime(v) { this.cilj = v; }, cancelScheduledValues() {} }), node = (o = {}) => ({ connect: (x) => x, disconnect() {}, ...o });
  const ac = { currentTime: 0, destination: node(), createGain: () => node({ gain: param() }), createBufferSource() { const s = node({ playbackRate: param(), start() {}, stop() { this.ustavljen = true; } }); viri.push(s); return s; } };
  return { ac, viri };
}
const tik = () => new Promise((r) => setTimeout(r, 0));

export function kroglaGlasbaTests(test, { eq, ok }) {
  test('krogla glasba: vsaka tema ima skladbo s seznama, tudi prebarvana in neznana', () => {
    const ids = cfg.items().map((i) => i.id); eq(Object.keys(SKLADBE).sort(), Object.keys(THEMES).sort()); eq([...new Set(Object.values(SKLADBE))].sort(), [...ids].sort());
    for (const k of Object.keys(THEMES)) { eq(themeId(THEMES[k]), k); eq(themeId({ ...THEMES[k], floor: '#123456' }), k); }
    eq([themeId(null), themeId('constructor'), themeId({ sky: ['#1', '#2'] })], [null, null, null]); eq([1, 2, 3, undefined].map((s) => skladbaZa(null, s)), ['vrt', 'tovarna', 'arena', 'vrt']);
    for (const [id, p] of Object.entries(POSNETKI)) ok(ids.includes(id) && p.f === id + '.ogg' && p.zanka[1] > p.zanka[0] + 30 && p.zanka[1] <= p.s, 'manifest: ' + id);
  });
  test('skupna glasba: igraj, preliv, hitrost, izklop, slaba datoteka javi napako', async () => {
    const { ac, viri } = lazni(), klici = [], napake = [], seznam = { a: { zanka: [0, 60] }, b: { zanka: [0, 60] }, x: { zanka: [0, 60] } };
    const p = createSkladbe({ ac, izhod: ac.destination, seznam, preliv: 1, obNapaki: (id) => napake.push(id), nalozi: async (id) => { klici.push(id); if (id === 'x') throw new Error('404'); return { duration: 60 }; } });
    const tece = async (s) => { for (let i = 0; i < s * 4; i++) { p.nastavi({}); await tik(); ac.currentTime += 0.25; } };
    eq([p.manjka('a'), p.manjka('ni')], [false, true]); eq(klici, [], 'brez predvajanja ne nalaga');
    p.igraj('a'); await tece(1); eq(p.igra, 'a'); p.nastavi({ hitrost: 1.08 }); eq(viri[0].playbackRate.cilj, 1.08);
    p.igraj('b'); await tece(3); eq(p.igra, 'b'); ok(viri[0].ustavljen); ok(p.vPomnilniku <= 2);
    p.vklopi(false); eq([p.igra, p.vPomnilniku], [null, 0]); p.igraj('a'); await tece(1); eq(klici.join(), 'a,b', 'izklopljena ne nalaga'); p.vklopi(true); await tece(1); eq(p.igra, 'a');
    p.igraj('x'); await tece(3); eq([p.igra, napake.join()], [null, 'x']); ok(p.manjka('x')); p.ustavi(); await tece(2);
  });
}
