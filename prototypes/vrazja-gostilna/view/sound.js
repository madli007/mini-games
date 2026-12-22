/* VRAŽJA GOSTILNA — view/sound.js: zvoki (Kenney CC0 v sounds/) in sintetizirani vragov smeh, točenje in piski. */
import * as storage from '../../../shared/storage.js';
const KEY = 'vrazja-gostilna-proto:zvok', FILES = ['kocka1', 'kocka2', 'korak', 'cekini', 'trk', 'cin', 'les', 'zvon', 'kljuc', 'zmaga'];
let ac = null, on = storage.load(KEY, true) !== false, buf = {};
export const isOn = () => on;
export function toggle() { on = !on; storage.save(KEY, on); return on; }
export function unlock() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      for (const f of FILES) fetch(new URL(`../sounds/${f}.ogg`, import.meta.url)).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { buf[f] = b; }).catch(() => {});
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  } catch { /* brez zvoka */ }
}
export function play(name, gain = 0.6, rate = 1) {
  if (!on || !ac || !buf[name]) return;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf[name]; s.playbackRate.value = rate; g.gain.value = gain;
  s.connect(g).connect(ac.destination); s.start();
}
export function tone(freq, dur = 0.12, { type = 'triangle', gain = 0.16, to = freq, at = 0 } = {}) {
  if (!on || !ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
}
/** »He-he-he«: padajoči zlogi z žagastim valom. */
export const laugh = () => { for (let i = 0; i < 5; i++) tone(230 - i * 17, 0.11, { type: 'sawtooth', gain: 0.1, to: 150 - i * 12, at: i * 0.14 }); };
/** Točenje: šum, ki se viša s polnjenjem. Vrne { level(0–1), stop() }. */
export function pour() {
  if (!on || !ac) return { level() {}, stop() {} };
  const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; s.loop = true; f.type = 'bandpass'; f.Q.value = 2.5; f.frequency.value = 400; g.gain.value = 0.22;
  s.connect(f).connect(g).connect(ac.destination); s.start();
  return { level(v) { f.frequency.value = 400 + v * 1500; }, stop() { try { s.stop(); } catch { /* že ustavljen */ } } };
}
