/* Smučarski skoki: AI posnetki (games/skoki/sounds), zanke s hitrostjo in rezervna sinteza (audio.js) na lažnem AudioContext. Registrira jih tests/tests.js. */
import { Audio, ZANKE, DB, hitrostZanke } from '../games/skoki/audio.js';
import { POSNETKI } from '../games/skoki/sounds/index.js';
import cfg from '../games/skoki/zvok/zvok.config.js';

/** Lažni AudioContext: šteje vire in oscilatorje, parametri si zapomnijo zadnji cilj. */
function lazni() {
  const viri = [], osc = [], param = () => ({ value: 1, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime(v) { this.cilj = v; }, exponentialRampToValueAtTime(v) { this.cilj = v; }, setTargetAtTime(v) { this.cilj = v; }, cancelScheduledValues() {} });
  const node = (o = {}) => ({ connect: (x) => x, disconnect() {}, start() { this.tece = true; }, stop(t) { if (!this.tece) throw new Error('stop pred start'); this.konec = t ?? 0; }, gain: param(), frequency: param(), Q: param(), playbackRate: param(), ...o });
  const vir = (l) => () => { const n = node(); l.push(n); return n; };
  return { viri, osc, ac: { currentTime: 0, sampleRate: 100, state: 'running', destination: node(), createGain: () => node(), createBiquadFilter: () => node(), createOscillator: vir(osc), createBufferSource: vir(viri), createBuffer: (c, n) => ({ duration: n / 100, getChannelData: () => new Float32Array(n) }) } };
}
/** Audio z že ustvarjenim kontekstom in naloženimi posnetki, brez brskalnika in omrežja. */
function pripravi(nalozeni) {
  const l = lazni(), a = new Audio({ posnetki: POSNETKI });
  a.ctx = l.ac; a.master = l.ac.createGain(); a.loopBus = l.ac.createGain(); a.noise = l.ac.createBuffer(1, 200); a._loops();
  for (const id of nalozeni) a.buf.set(id, { duration: 4 });
  l.viri.length = l.osc.length = 0;
  return { a, ...l };
}

export function skokiZvokTests(test, { eq, ok }) {
  test('skoki zvok: vsak posnetek s seznama ima mesto v igri in obratno', () => {
    const items = cfg.items(), ids = items.map((i) => i.id), zanke = Object.values(ZANKE).map((z) => z.id);
    eq([...ids].sort(), ['meni', ...zanke, ...Object.keys(DB)].sort());
    eq(items.filter((i) => i.vrsta === 'glasba').map((i) => i.id).sort(), ['meni', ...zanke].sort());
    eq(Object.keys(POSNETKI).sort(), [...ids].sort());
    for (const [id, p] of Object.entries(POSNETKI)) { ok(p.f === id + '.ogg' && /^[0-9a-f]{8}$/.test(p.v), id); eq(!!p.zanka, id === 'meni' || zanke.includes(id), 'zanka: ' + id); if (p.zanka) ok(p.zanka[1] > p.zanka[0] + 5 && p.zanka[1] <= p.s, 'meje: ' + id); }
  });
  test('skoki zvok: hitrost zanke raste s hitrostjo skakalca in ostane v mejah', () => {
    for (const k of ['ski', 'wind']) { eq(hitrostZanke(k, 0), ZANKE[k].od); eq(hitrostZanke(k, 1), ZANKE[k].do); eq(hitrostZanke(k, 5), ZANKE[k].do); ok(hitrostZanke(k, 0.7) > hitrostZanke(k, 0.3)); }
  });
  test('skoki zvok: posneta zanka prevzame sintetično, silence utiša obe', () => {
    const { a, viri } = pripravi([]), v = { ski: 1, wind: 0.5, crowd: 0.1, speed: 1 };
    a.update(v); ok(a.loops.ski.g.gain.cilj > 0, 'brez posnetka sinteza');
    a._zanka('ski', { duration: 20 }); eq(a.loops.ski.g.gain.cilj, 0); a.update(v);
    eq([a.loops.ski.g.gain.cilj, viri[0].playbackRate.cilj], [0, ZANKE.ski.do]); ok(a.zanke.ski.g.gain.cilj > 0 && a.loops.wind.g.gain.cilj > 0);
    a.silence(); eq([a.zanke.ski.g.gain.cilj, a.loops.wind.g.gain.cilj], [0, 0]);
  });
  test('skoki zvok: naložen učinek zaigra posnetek, sicer sinteza; isti učinek se ne podvaja', () => {
    const { a, viri, osc } = pripravi(['fanfara', 'zvonci']);
    a.fanfare(); a.fanfare(); eq([viri.length, osc.length], [2, 0]); ok(viri[0].konec > 0, 'prejšnja izzveni');
    a.bells(2); ok(viri[2].konec <= 2, 'kratki zvonci se prej ustavijo'); a.land(0.5); ok(osc.length > 0, 'pristanek brez posnetka je sinteza');
    const n = viri.length; a.groan(); ok(viri.length > n, 'razočaranje ima rezervo');
  });
}
