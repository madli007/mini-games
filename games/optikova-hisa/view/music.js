/* OPTIKOVA HIŠA — music.js: tiha glasbena podlaga za vsako poglavje, sinteza v zanki (1 tiktakanje in godala, 2 voda v kleti, 3 kot prvo, a toplejše),
   pod njo ambient sobe (AI posnetki iz sounds/); če posnetka ni, v kleti teče voda iz kode.
   Teče skozi isti AudioContext kot zvoki (sound.js), z lastno glasnostjo; med zvonci in melodijami se utiša. */
import * as sound from './sound.js';
import { createSkladbe } from '../../../shared/glasba.js';
import { POSNETKI } from '../sounds/index.js';

const hz = m => 440 * 2 ** ((m - 69) / 12), AHEAD = 1.2, FADE = 1.6;
/** Akordi kot številke MIDI, `bar` sekund vsak; tick: razmik tiktakanja, water: voda namesto ure. */
export const THEMES = {
  1: { bar: 8, tick: 1, cut: 900, gain: 0.05, chords: [[45, 57, 60, 64], [41, 53, 57, 60], [38, 53, 57, 62], [40, 52, 56, 59]] },
  2: { bar: 10, water: true, cut: 520, gain: 0.06, chords: [[38, 50, 57], [36, 48, 55], [34, 50, 53], [33, 45, 52]] },
  3: { bar: 8, tick: 1.25, cut: 1300, gain: 0.05, chords: [[48, 55, 64, 67], [45, 57, 60, 67], [41, 57, 60, 65], [43, 55, 59, 65]] },
};
/** Ambient po poglavjih in izjeme po sobah; glasnost glede na podlago. */
const AMBIENT = { 1: 'hisa', 2: 'klet', 3: 'hisa' }, SOBE = { vrt: 'vrt', observatorij: 'vrt' }, GLASNOST = { hisa: 0.45, klet: 0.4, vrt: 0.65 };
export const ambientOf = (chapter, room) => SOBE[room] || AMBIENT[chapter] || null;
/** Zvoki, med katerimi mora biti tišina (sekunde). */
const HUSH = { bell: 1.6, static: 1.2, tuned: 2, whistle: 1.2, chapter: 6, chapter2: 6, endLoop: 7, endBreak: 7, endOpen: 7, end: 2.5, good: 0.8, whole: 2 };

let ctx = null, out = null, duckG = null, theme = null, T = null, next = 0, step = 0, tickAt = 0, tock = false, timer = 0, water = null, noise = null, on = false, volume = 0.6;
let room = null, tape = null, tapeG = null, recorded = true;
const level = () => (volume * volume * 1.6);

function ready() {
  ctx = sound.context();
  if (!ctx) return false;
  if (!out) { out = ctx.createGain(); duckG = ctx.createGain(); out.gain.value = 0; out.connect(duckG).connect(ctx.destination); }
  return ctx.state === 'running';
}
function chord(notes, t) {
  const f = ctx.createBiquadFilter(), g = ctx.createGain(), d = T.bar;
  f.type = 'lowpass'; f.frequency.setValueAtTime(T.cut * 0.7, t); f.frequency.linearRampToValueAtTime(T.cut, t + d / 2); f.frequency.linearRampToValueAtTime(T.cut * 0.7, t + d + 1.5);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(T.gain, t + 2.4); g.gain.setValueAtTime(T.gain, t + d - 1.2); g.gain.linearRampToValueAtTime(0.0001, t + d + 1.8);
  f.connect(g).connect(out);
  for (const [i, m] of notes.entries()) for (const cents of [-5, 5]) { const o = ctx.createOscillator(); o.type = i ? 'sawtooth' : 'triangle'; o.frequency.value = hz(m); o.detune.value = cents; o.connect(f); o.start(t); o.stop(t + d + 2); }
}
function tick(t) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  tock = !tock; o.type = 'triangle'; o.frequency.setValueAtTime(tock ? 1500 : 1150, t); o.frequency.exponentialRampToValueAtTime(tock ? 700 : 520, t + 0.03);
  g.gain.setValueAtTime(0.045, t); g.gain.exponentialRampToValueAtTime(0.0004, t + 0.05); o.connect(g).connect(out); o.start(t); o.stop(t + 0.06);
}
function drop(t) {
  const f = 500 + Math.random() * 700, o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.9, t + 0.09); g.gain.setValueAtTime(0.035, t); g.gain.exponentialRampToValueAtTime(0.0004, t + 0.16); o.connect(g).connect(out); o.start(t); o.stop(t + 0.18);
}
function flow() {
  if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0, v = 0; i < d.length; i++) { v = v * 0.96 + (Math.random() * 2 - 1) * 0.04; d[i] = v * 3; } for (let i = 0, n = 4000; i < n; i++) d[i] = d[i] * (i / n) + d[d.length - n + i] * (1 - i / n); }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
  s.buffer = noise; s.loop = true; s.loopEnd = 4 - 4000 / ctx.sampleRate; f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = 0.6; g.gain.value = 0.16; l.frequency.value = 0.13; lg.gain.value = 180; l.connect(lg).connect(f.frequency);
  s.connect(f).connect(g).connect(out); s.start(); l.start(); return { stop() { s.stop(); l.stop(); s.disconnect(); g.disconnect(); } };
}
function pump() {
  if (!T || !ready()) return;
  if (!tape && recorded) { tapeG = ctx.createGain(); tapeG.connect(ctx.destination); tape = createSkladbe({ ac: ctx, izhod: tapeG, seznam: POSNETKI, mapa: new URL('../sounds/', import.meta.url), preliv: 2 }); }
  const amb = ambientOf(theme, room), real = !!tape && !tape.manjka(amb);
  if (real) tape.igraj(amb, { glasnost: Math.min(1, level() * GLASNOST[amb]) }); else tape?.ustavi();
  if (T.water && !real && !water) water = flow();
  const now = ctx.currentTime;
  if (next < now - 1) { next = now + 0.1; tickAt = next; }                       // po premoru (skrita stran) se zanka začne sveže
  while (next < now + AHEAD) { chord(T.chords[step++ % T.chords.length], next); next += T.bar; }
  while (tickAt < now + AHEAD) { if (T.tick) tick(tickAt); else if (!real) drop(tickAt); tickAt += T.tick || 1.5 + Math.random() * 3.5; }
}
const fade = (to, s = FADE) => { if (!out) return; const p = out.gain, t = ctx.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(to, t, s / 4); };
function halt() { clearInterval(timer); timer = 0; tape?.ustavi(); if (out) { const old = out, w = water; fade(0, 1); setTimeout(() => { w?.stop(); old.disconnect(); }, 1500); } out = null; water = null; T = null; }
function update() {
  const want = on && theme && !globalThis.document?.hidden && !sound.isMuted() ? THEMES[theme] : null;
  if (want === T) { if (T) fade(level()); return; }
  if (T) halt();
  if (!want) return;
  T = want; step = 0; next = tickAt = 0; tock = false;
  const beat = () => { pump(); if (out) fade(level()); };                          // zvok se odklene šele z dotikom, zato vsakič znova
  timer = setInterval(beat, 400); beat();
}
globalThis.document?.addEventListener('visibilitychange', update);
sound.onPlay(name => {
  const s = HUSH[name];
  if (!s || !duckG) return;
  for (const g of [duckG, tapeG]) if (g) { const p = g.gain, t = ctx.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(0.06, t, 0.05); p.setTargetAtTime(1, t + s, 0.5); }
});

/** Podlaga poglavja 1–3 ali null (tišina); soba izbere ambient. */
export function play(id, soba = null) { theme = id; room = soba; update(); }
/** Samo podlaga iz kode (Orodjarna). */
export const synthOnly = () => { recorded = false; };
export function set({ enabled, vol }) { on = !!enabled; volume = Math.min(1, Math.max(0, vol)); update(); }
/** Za preizkus: kaj zdaj teče. */
export const status = () => ({ theme: T ? theme : null, level: out ? +out.gain.value.toFixed(4) : 0, duck: duckG ? +duckG.gain.value.toFixed(2) : 1, ambient: tape?.igra || null });
