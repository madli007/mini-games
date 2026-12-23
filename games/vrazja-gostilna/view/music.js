/* VRAŽJA GOSTILNA — view/music.js: tiha gostilniška podlaga (sinteza v zanki, valček v d-molu: bas, brenkanje, harmonika), v zadnjem krogu hitrejša in za ton višja.
   Teče samo na TV-ju ali v solo igri, skozi isti AudioContext kot učinki (sound.js), s svojim stikalom in glasnostjo. */
import * as sound from './sound.js';

const hz = m => 440 * 2 ** ((m - 69) / 12), AHEAD = 0.9;
/** Takti: [bas, akord, melodija po dobah (0 = premor)], številke MIDI. */
export const BARS = [
  [38, [62, 65, 69], [74, 0, 77]], [45, [61, 64, 69], [76, 0, 73]], [38, [62, 65, 69], [74, 0, 69]], [41, [60, 65, 69], [72, 0, 0]],
  [43, [62, 67, 70], [70, 0, 74]], [38, [62, 65, 69], [69, 0, 65]], [45, [61, 64, 67], [67, 64, 61]], [38, [62, 65, 69], [62, 0, 0]],
];
/** Trajanje dobe v sekundah in premik v poltonih. */
export const PACE = { mirno: { beat: 0.46, up: 0 }, zadnji: { beat: 0.34, up: 2 } };

let out = null, mode = null, wanted = null, on = true, volume = 0.5, next = 0, beat = 0, timer = 0;
const level = () => volume * volume * 0.5;

function note(m, t, dur, type, gain, { cut = 1800, soft = 0.01 } = {}) {
  const ac = sound.context(), o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
  o.type = type; o.frequency.value = hz(m); f.type = 'lowpass'; f.frequency.value = cut;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + soft); g.gain.exponentialRampToValueAtTime(0.0004, t + dur);
  o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
}
function pump() {
  const ac = sound.context();
  if (!mode || ac?.state !== 'running') return;                 // zvok se odklene šele z dotikom, zato poskusi ob vsakem tiku
  if (!out) { out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination); }
  out.gain.setTargetAtTime(level(), ac.currentTime, 0.4);
  if (next < ac.currentTime) next = ac.currentTime + 0.08;
  for (const { beat: d, up } = PACE[mode]; next < ac.currentTime + AHEAD; next += d, beat++) {
    const [bass, chord, tune] = BARS[Math.floor(beat / 3) % BARS.length], k = beat % 3;
    if (!k) note(bass + up, next, d * 1.6, 'triangle', 0.5, { cut: 500 });
    else for (const m of chord) note(m + up, next, d * 0.55, 'triangle', 0.11);
    if (tune[k]) for (const cents of [0, 0.09]) note(tune[k] + up + cents, next, d * (k ? 0.95 : 1.8), 'sawtooth', 0.055, { cut: 1300, soft: 0.06 });
  }
}
function update() {
  const want = on && volume > 0 && !document.hidden ? wanted : null;
  if (want === mode) return;
  if (want && !mode) { beat = 0; next = 0; }
  mode = want;
  clearInterval(timer); timer = 0;
  if (mode) { timer = setInterval(pump, 250); pump(); return; }
  if (out) { const old = out; out = null; old.gain.setTargetAtTime(0, sound.context().currentTime, 0.12); setTimeout(() => old.disconnect(), 900); }
}
document.addEventListener('visibilitychange', update);

/** 'mirno' | 'zadnji' (zadnji krog) | null (tišina). */
export function play(m) { wanted = m; update(); }
export function set({ enabled, vol }) { on = !!enabled; volume = Math.max(0, Math.min(1, vol)); update(); }
/** Mini igri, v katerih šteje posluh ali ritem: tam je tiho. */
const HUSH = ['zdravje', 'klop'];
/** Podlaga za stanje partije; s = null pomeni tišino. */
export const follow = s => play(!s || s.phase === 'end' || (s.phase === 'mini' && HUSH.includes(s.minis[s.round - 1])) ? null : s.round === s.rounds ? 'zadnji' : 'mirno');
/** Za preizkus: kaj zdaj teče. */
export const status = () => ({ mode, beat, level: out ? +out.gain.value.toFixed(3) : 0 });
