/* Lane wars: posnetki in glasba (audio.js, glasba.js) ter skupno orodje za AI zvok (tools/zvok.mjs, tools/lib/pcm.mjs) na umetnem signalu. Registrira jih tests/tests.js. */
import { createGlasba, skladba, DOBE } from '../games/lane-wars/glasba.js';
import { createAudio, posnetekZa } from '../games/lane-wars/audio.js';
import { POSNETKI } from '../games/lane-wars/sounds/index.js';
import cfg from '../games/lane-wars/zvok/zvok.config.js';
import { beriWav, pisiWav, obrezi, tisina, izenaci, omeji, okrepi, glasnost, glasnostUcinka, vrh, zanka, spoj, premakniSpoj, db } from '../tools/lib/pcm.mjs';
import { navodilo, stanje, naslednji, manifestJs, opozorila, statusMd, obdelaj, izmeri } from '../tools/zvok.mjs';

const IMENA = createAudio().imena, SR = 48000, sig = (s, f, c = 2) => { const x = Float32Array.from({ length: Math.round(s * SR) }, (_, i) => f(i / SR, i)); return { sr: SR, ch: Array.from({ length: c }, () => x.slice()) }; };
const sin = (hz, a) => (t) => a * Math.sin(2 * Math.PI * hz * t), blizu = (a, b, d) => Math.abs(a - b) <= d;
/** Udarec na vsake pol sekunde, vmes tih ton: ritem, ki ga mora zanka ohraniti. */
const ritem = (t) => 0.5 * Math.exp(-((t % 0.5) * 30)) * Math.sin(2 * Math.PI * 180 * t) + 0.05 * Math.sin(2 * Math.PI * 330 * t);

/** Lažni AudioContext: čas premikamo ročno. */
function lazni() {
  const viri = [], param = (value = 1) => ({ value, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime(v) { this.cilj = v; }, setTargetAtTime(v) { this.cilj = v; }, cancelScheduledValues() {} }), node = (o = {}) => ({ connect: (x) => x, disconnect() {}, ...o });
  const ac = { currentTime: 0, state: 'running', destination: node(), gaini: [], createGain() { const g = node({ gain: param() }); ac.gaini.push(g); return g; }, createBufferSource() { const s = node({ playbackRate: param(), start(...a) { this.start_ = a; }, stop() { this.ustavljen = true; } }); viri.push(s); return s; } };
  return { ac, viri };
}
const tik = () => new Promise((r) => setTimeout(r, 0));

export function laneWarsZvokTests(test, { eq, ok }) {
  test('lane-wars zvok: vsak učinek s seznama ima sintezo v audio.js, vsaka doba svojo skladbo', () => {
    const items = cfg.items(), ids = items.map((i) => i.id), glasba = items.filter((i) => i.vrsta === 'glasba').map((i) => i.id), uc = items.filter((i) => i.vrsta === 'ucinek').map((i) => i.id);
    eq(new Set(ids).size, ids.length); eq([...glasba].sort(), ['meni', ...DOBE].sort()); eq(uc.length, 28);
    for (const id of uc) ok(IMENA.includes(id.split('-')[0]), id);
    for (const e of [0, 1, 2, 3, 4]) ok(uc.includes(posnetekZa('udarec', e)), 'udarec ' + e);
    for (const n of IMENA) if (!uc.includes(posnetekZa(n))) ok(['nakup', 'ne', 'klik', 'stolp', 'prodaja', 'alarm'].includes(n), 'brez posnetka: ' + n);
    for (const [id, p] of Object.entries(POSNETKI)) { ok(ids.includes(id) && /^[0-9a-f]{8}$/.test(p.v) && p.f === id + '.ogg' && p.s > 0, 'manifest: ' + id); eq(!!p.zanka, glasba.includes(id), 'zanka: ' + id); if (p.zanka) ok(p.zanka[1] > p.zanka[0] + 30 && p.zanka[1] <= p.s); }
    for (const it of items) ok(it.prompt.length > 40 && it.trajanje <= 180 && (it.vrsta === 'glasba' || it.najvec <= it.trajanje), it.id);
  });
  test('lane-wars zvok: meni ima svojo skladbo, partija skladbo dobe', () => {
    eq(skladba(true, 3).id, 'meni'); eq(skladba(false, 1), { id: 'srednji', naslednja: 'smodnik' }); eq(skladba(false, 4), { id: 'vesolje', naslednja: null });
  });
  test('lane-wars zvok: brez posnetkov igra sinteza in nič ne zahteva omrežja', () => {
    const a = createAudio(); a.nastavi({ ucinki: 0.5, vklop: false }); a.glasba('meni'); eq(a.play('udarec'), false, 'pred prvim dotikom tiho'); eq(a.stanje, { glasba: null, skladb: 0, posnetkov: 0 });
  });
  test('lane-wars glasba: naloži ob predvajanju, preliv, naslednja vnaprej, največ dve v pomnilniku, slaba datoteka ne moti', async () => {
    const { ac, viri } = lazni(), klici = [], seznam = Object.fromEntries(['meni', ...DOBE].map((k) => [k, { zanka: [0.05, 60.05] }])); let najvec = 0;
    const g = createGlasba({ ac, izhod: ac.destination, seznam, nalozi: async (id) => { klici.push(id); if (id === 'moderna') throw new Error('404'); return { duration: 60.1 }; } });
    const tece = async (id, o, s) => { for (let i = 0; i < s * 4; i++) { g.osvezi(id, o); await tik(); najvec = Math.max(najvec, g.vPomnilniku); ac.currentTime += 0.25; } };
    g.osvezi(null); eq(klici, []); await tece('meni', {}, 5); eq([klici.join(), g.igra], ['meni', 'meni']); eq([viri[0].loop, viri[0].loopStart, viri[0].loopEnd], [true, 0.05, 60.05]);
    await tece('srednji', { naslednja: 'smodnik' }, 10); eq(g.igra, 'srednji'); ok(viri[0].ustavljen); eq(klici.length, 2, 'naslednja še ne');
    await tece('srednji', { naslednja: 'smodnik' }, 10); eq(klici.join(), 'meni,srednji,smodnik'); await tece('smodnik', {}, 1); eq(g.igra, 'smodnik'); eq(klici.length, 3, 'že naložena');
    await tece('moderna', {}, 8); await tece('moderna', {}, 3); eq(g.igra, null, 'brez datoteke tišina'); eq(klici.filter((k) => k === 'moderna').length, 1);
    await tece('kamena', {}, 1); await tece('vesolje', {}, 1); await tece('meni', {}, 6); eq(g.igra, 'meni'); ok(najvec <= 2, 'v pomnilniku ' + najvec);
    g.osvezi('meni', { skrito: true }); eq(ac.gaini[0].gain.cilj, 0); g.osvezi('meni', { glasnost: 0.5, tiho: true }); ok(ac.gaini[0].gain.cilj < 0.2); g.izklopi(); eq([g.igra, g.vPomnilniku], [null, 0]);
  });
  test('zvok: WAV tja in nazaj, tudi 24-bitni in s pretočno dolžino', () => {
    const z = sig(0.1, sin(440, 0.5)), b = pisiWav(z), r = beriWav(b); eq([r.sr, r.ch.length, r.ch[0].length], [SR, 2, 4800]); ok(r.ch[1].every((v, i) => blizu(v, z.ch[1][i], 1e-4)));
    new DataView(b.buffer).setUint32(40, 0xffffffff, true); eq(beriWav(b).ch[0].length, 4800); let e = ''; try { beriWav(new Uint8Array(60)); } catch (x) { e = x.message; } ok(e);
  });
  test('zvok: obrez tišine, največja dolžina in iztek', () => {
    const z = sig(1.5, (t) => (t < 0.2 || t > 0.9 ? 0 : 0.5 * Math.sin(2 * Math.PI * 300 * t))); ok(blizu(tisina(z), 200, 2)); const r = obrezi(z);
    ok(tisina(r) <= 10); ok(blizu(r.ch[0].length / SR, 0.72, 0.03), 'dolžina ' + r.ch[0].length / SR); const k = obrezi(z, { najvec: 0.3 }); ok(k.ch[0].length <= 0.3 * SR + 1); ok(Math.abs(k.ch[0].at(-1)) < 1e-3);
  });
  test('zvok: glasnost po BS.1770, izenačitev in omejevalnik vrhov', () => {
    ok(blizu(glasnost(sig(3, sin(997, 1), 2)), -0.01, 0.1), 'sinus 0 dBFS v obeh kanalih'); ok(blizu(glasnost(okrepi(sig(3, sin(997, 1), 2), -20)), -20, 0.1));
    const hrup = sig(1, (t, i) => 0.02 * Math.sin(i * i * 0.37) + (i % 9600 < 40 ? 0.7 : 0)), r = izenaci(hrup, -14, glasnostUcinka); ok(vrh(r) <= 10 ** (-1.5 / 20) + 1e-6, 'vrh ' + vrh(r)); ok(blizu(glasnostUcinka(r), -14, 0.6), 'glasnost ' + glasnostUcinka(r));
    const t = sig(0.2, sin(200, 0.3)); ok(omeji(t).ch[0] === t.ch[0], 'tihega ne spreminja');
  });
  test('zvok: zanka ujame ritem, na spoju ni skoka in ne tišine, izzvenel konec odpade', () => {
    const z = sig(20.3, (t) => (t < 0.1 ? 0 : ritem(t - 0.1) * Math.min(1, Math.max(0, (20.2 - t) / 0.8)))), l = zanka(z, { preliv: 1, isci: 4 }), dolga = l.do - l.od, p = spoj(l.z, l.od, l.do);
    ok(blizu((dolga / 0.5) % 1, 0, 0.03) || blizu((dolga / 0.5) % 1, 1, 0.03), 'dolžina ' + dolga); ok(dolga > 14); ok(p.skok <= 0.02, 'skok ' + p.skok); ok(p.nivo > -12, 'nivo ' + p.nivo);
    const kvarjen = { sr: SR, ch: l.z.ch.map((x) => x.map((v, i) => v + 0.004 * Math.sin(i * 1.7))) }, [od, konec] = premakniSpoj(kvarjen, l.od, l.do); ok(spoj(kvarjen, od, konec).skok <= spoj(kvarjen, l.od, l.do).skok && blizu(konec - od, dolga, 1e-9) && blizu(od, l.od, 0.021), 'premik spoja');
    const a = Math.round((l.od - 0.03) * SR), b = Math.round((l.do - 0.03) * SR); ok(l.z.ch[0].slice(a, a + 2400).every((v, i) => blizu(v, l.z.ch[0][b + i], 1e-6)), 'rob ponovi konec in začetek');
  });
  test('zvok: navodilo, stanja, vrstni red, manifest in opozorila', () => {
    const c = { title: 'T', game: 't', slog: { glasba: 'SG.', ucinek: 'SU.' }, cilj: { glasba: -20, ucinek: -16 }, najvecKB: { glasba: 900, ucinek: 90 } }, items = [{ id: 'a', name: 'A', group: 'G', vrsta: 'glasba', trajanje: 60, prompt: 'pa' }, { id: 'b', name: 'B', group: 'U', vrsta: 'ucinek', trajanje: 1, najvec: 0.5, prompt: 'pb' }, { id: 'c', name: 'C', group: 'U', vrsta: 'ucinek', trajanje: 1, prompt: 'pc' }];
    const n = navodilo(c, items, { b: { s: 'popravi', note: 'too long' } }); ok(/NEVER print or read audio as base64/.test(n) && n.includes('1. a.wav, duration 60 seconds. SG. pa') && n.includes('rejected: too long'));
    const pos = { a: { f: 'a.ogg', v: '1', s: 60, zanka: [0.05, 60.05] }, b: { f: 'b.ogg', v: '2', s: 0.4 } }, rev = { a: { s: 'ok', v: '1' }, b: { s: 'popravi', v: '2' } };
    eq(['a', 'b', 'c'].map((id) => stanje(id, pos, new Set(), rev)), ['ok', 'popravi', 'manjka']); eq(stanje('c', pos, new Set(['c']), rev), 'surov'); eq(stanje('a', { a: { v: '9' } }, new Set(), rev), 'pregled'); eq(naslednji(items, pos, new Set(), rev).map((i) => i.id), ['b', 'c']);
    const js = manifestJs(pos, c); ok(js.includes("'a': { f: 'a.ogg', v: '1', s: 60, zanka: [0.05, 60.05] }")); ok(statusMd(c, items, pos, new Set(), rev).includes('✅ ok 1'));
    const w = opozorila(items, { a: { lufs: -20, skok: 0.1, spoj: -20 }, b: { lufs: -16, tisina: 30 }, c: { lufs: -10, tisina: 0, surov: -52 } }, { a: 1000, b: 5 }, c); eq(w.length, 6, w.join(' | '));
  });
  test('zvok: učinek od surovega posnetka do meritev ustreza merilom', () => {
    const it = { id: 'x', vrsta: 'ucinek', najvec: 0.4 }, r = obdelaj(it, sig(1, (t) => (t < 0.12 ? 0 : 0.2 * Math.exp(-(t - 0.12) * 6) * Math.sin(2 * Math.PI * 500 * t))), cfg), m = izmeri(it, r.z); eq(r.z.ch.length, 1, 'mono'); ok(m.tisina <= 10 && m.s <= 0.41 && blizu(m.lufs, cfg.cilj.ucinek, 0.5) && db(m.vrh) <= -1.3, JSON.stringify(m));
  });
}
