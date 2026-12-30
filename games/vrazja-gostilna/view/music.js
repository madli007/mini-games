/* VRAŽJA GOSTILNA — view/music.js: glasba plošče in mini iger ter žamor gostilne z ognjem (AI posnetki iz sounds/); v zadnjem krogu je plošča hitrejša in za ton višja.
   Rezerva brez posnetkov je tiha sinteza v zanki (valček v d-molu: bas, brenkanje, harmonika), žamora takrat ni. Teče samo na TV-ju ali v solo igri, skozi isti AudioContext kot učinki (sound.js), s svojim stikalom in glasnostjo. */
import * as sound from './sound.js';
import { createSkladbe } from '../../../shared/glasba.js';
import { POSNETKI } from '../sounds/index.js';

const hz = m => 440 * 2 ** ((m - 69) / 12), AHEAD = 0.9;
/** Takti: [bas, akord, melodija po dobah (0 = premor)], številke MIDI. */
export const BARS = [
  [38, [62, 65, 69], [74, 0, 77]], [45, [61, 64, 69], [76, 0, 73]], [38, [62, 65, 69], [74, 0, 69]], [41, [60, 65, 69], [72, 0, 0]],
  [43, [62, 67, 70], [70, 0, 74]], [38, [62, 65, 69], [69, 0, 65]], [45, [61, 64, 67], [67, 64, 61]], [38, [62, 65, 69], [62, 0, 0]],
];
/** Trajanje dobe v sekundah in premik v poltonih. */
export const PACE = { mirno: { beat: 0.46, up: 0 }, zadnji: { beat: 0.34, up: 2 } };

/** Posnetek za način: [id, hitrost, glasnost glede na drsnik]; 'tiho' = samo žamor (mini igre, v katerih šteje posluh). */
const TRACKS = { mirno: ['plosca', 1, 1], zadnji: ['plosca', 1.12, 1], mini: ['mini', 1, 0.9] };
/** Glasnost žamora ob učinkih na 100 %: med mini igrami tišji. */
const MURMUR = { mirno: 0.16, zadnji: 0.16, mini: 0.08, tiho: 0.05 };

let out = null, mode = null, wanted = null, on = true, volume = 0.5, next = 0, beat = 0, timer = 0, tape = null, murmur = null, recorded = true;
const level = () => volume * volume * 0.5;

function note(m, t, dur, type, gain, { cut = 1800, soft = 0.01 } = {}) {
  const ac = sound.context(), o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
  o.type = type; o.frequency.value = hz(m); f.type = 'lowpass'; f.frequency.value = cut;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + soft); g.gain.exponentialRampToValueAtTime(0.0004, t + dur);
  o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
}
/** Utihne sinteza (posnetek jo zamenja ali je glasbe konec). */
function hush() { if (!out) return; const old = out; out = null; old.gain.setTargetAtTime(0, sound.context().currentTime, 0.12); setTimeout(() => old.disconnect(), 900); }
/** Vsake četrt sekunde: žamor, nato posnetek ali (če ga ni) sinteza. */
function pump() {
  const ac = sound.context();
  if (!mode || ac?.state !== 'running') return;                 // zvok se odklene šele z dotikom, zato poskusi ob vsakem tiku
  if (!tape && recorded) { const o = { ac, izhod: ac.destination, seznam: POSNETKI, mapa: sound.MAPA }; tape = createSkladbe(o); murmur = createSkladbe(o); }
  const fx = sound.isOn() ? sound.volume() : 0, music = on && volume > 0, [id, hitrost, gain] = TRACKS[mode] || [];
  if (tape) {
    murmur.vklopi(fx > 0); murmur.igraj('gostilna', { glasnost: MURMUR[mode] * fx });
    tape.vklopi(music);
    if (id && !tape.manjka(id)) { hush(); tape.igraj(id, { glasnost: level() * gain, hitrost }); return; }
    tape.ustavi();
  }
  if (id && music) synth(ac, PACE[mode] || PACE.mirno); else hush();
}
function synth(ac, { beat: d, up }) {
  if (!out) { out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination); }
  out.gain.setTargetAtTime(level(), ac.currentTime, 0.4);
  if (next < ac.currentTime) next = ac.currentTime + 0.08;
  for (; next < ac.currentTime + AHEAD; next += d, beat++) {
    const [bass, chord, tune] = BARS[Math.floor(beat / 3) % BARS.length], k = beat % 3;
    if (!k) note(bass + up, next, d * 1.6, 'triangle', 0.5, { cut: 500 });
    else for (const m of chord) note(m + up, next, d * 0.55, 'triangle', 0.11);
    if (tune[k]) for (const cents of [0, 0.09]) note(tune[k] + up + cents, next, d * (k ? 0.95 : 1.8), 'sawtooth', 0.055, { cut: 1300, soft: 0.06 });
  }
}
function update() {
  const want = globalThis.document?.hidden ? null : wanted;
  if (want === mode) return;
  if (want && !mode) { beat = 0; next = 0; }
  mode = want;
  clearInterval(timer); timer = 0;
  if (mode) { timer = setInterval(pump, 250); pump(); return; }
  hush(); tape?.ustavi(); murmur?.ustavi();
}
globalThis.document?.addEventListener('visibilitychange', update);

/** 'mirno' | 'zadnji' (zadnji krog) | 'mini' | 'tiho' (samo žamor) | null (tišina). */
export function play(m) { wanted = m; update(); }
export function set({ enabled, vol }) { on = !!enabled; volume = Math.max(0, Math.min(1, vol)); pump(); }
/** Samo glasba iz kode (Orodjarna). */
export const synthOnly = () => { recorded = false; };
/** Mini igri, v katerih šteje posluh ali ritem: tam ni glasbe. */
const HUSH = ['zdravje', 'klop'];
/** Način za stanje partije (čista funkcija, zaradi testov). */
export const modeOf = s => (!s || s.phase === 'end' ? null : s.phase === 'mini' ? miniMode(s.minis[s.round - 1]) : s.round === s.rounds ? 'zadnji' : 'mirno');
const miniMode = id => (HUSH.includes(id) ? 'tiho' : 'mini');
/** Vaja ene mini igre. */
export const mini = id => play(miniMode(id));
/** Podlaga za stanje partije; s = null pomeni tišino. */
export const follow = s => play(modeOf(s));
/** Za preizkus: kaj zdaj teče. */
export const status = () => ({ mode, beat, level: out ? +out.gain.value.toFixed(3) : 0, posnetek: tape?.igra || null, zamor: murmur?.igra || null });
