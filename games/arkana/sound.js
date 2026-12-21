/* Zvok Arkane: Kenney (CC0, sounds/ + ponovna raba iz kazina in motorista) + sinteza WebAudio (rezerva brez datotek). */
import * as S from '../../shared/storage.js';

const FILES = {
  shuffle: './sounds/shuffle.ogg', draw: './sounds/draw.ogg', place: './sounds/place.ogg', set: './sounds/set.ogg', fan: './sounds/fan.ogg',
  attack: './sounds/attack.ogg', hit: './sounds/hit.ogg', destroy: './sounds/destroy.ogg', select: './sounds/select.ogg',
  spell: './sounds/spell.ogg', error: './sounds/error.ogg', win: './sounds/win.ogg',
  tear: './sounds/tear.ogg', flip: './sounds/flip.ogg', dust: './sounds/dust.ogg', craft: './sounds/craft.ogg', page: './sounds/page.ogg', tick: './sounds/tick.ogg', emote: './sounds/emote.ogg',
  'reveal-super': './sounds/reveal-super.ogg', 'reveal-ultra': './sounds/reveal-ultra.ogg', 'reveal-duh': './sounds/reveal-duh.ogg',
  trap: '../motorist/sounds/metal.ogg', click: '../kazino/sounds/click.ogg',
};
let ctx = null, master = null, muted = !!S.load('arkana:mute', false);
const buf = {};

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return true; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5 * level;
  master.connect(ctx.destination);
  for (const [k, f] of Object.entries(FILES)) {
    fetch(new URL(f, import.meta.url)).then(r => (r.ok ? r.arrayBuffer() : Promise.reject())).then(b => ctx.decodeAudioData(b)).then(b => { buf[k] = b; }).catch(() => {});
  }
  return true;
}

function tone(freq, dur = 0.12, { type = 'triangle', gain = 0.2, at = 0, to = null } = {}) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

const SYNTH = {
  shuffle: () => [0, 1, 2, 3].forEach(i => tone(900 - i * 60, 0.04, { type: 'square', gain: 0.05, at: i * 0.05 })),
  draw: () => tone(500, 0.06, { to: 700 }),
  place: () => tone(180, 0.1, { type: 'square', gain: 0.12, to: 90 }),
  set: () => tone(240, 0.08, { type: 'square', gain: 0.1, to: 120 }),
  fan: () => tone(600, 0.1, { to: 900, gain: 0.08 }),
  attack: () => tone(160, 0.18, { type: 'sawtooth', gain: 0.16, to: 60 }),
  hit: () => tone(120, 0.15, { type: 'square', gain: 0.15, to: 50 }),
  destroy: () => [300, 220, 150].forEach((f, i) => tone(f, 0.12, { type: 'sawtooth', gain: 0.1, at: i * 0.05 })),
  select: () => tone(880, 0.05),
  tick: () => tone(1200, 0.03, { type: 'square', gain: 0.05 }),
  emote: () => tone(660, 0.08, { type: 'sine', to: 990, gain: 0.08 }),
  click: () => tone(700, 0.04),
  spell: () => [660, 990, 1320].forEach((f, i) => tone(f, 0.16, { type: 'sine', at: i * 0.06, gain: 0.12 })),
  trap: () => tone(220, 0.25, { type: 'square', gain: 0.12, to: 440 }),
  error: () => tone(200, 0.15, { type: 'square', gain: 0.1, to: 140 }),
  heal: () => [523, 784].forEach((f, i) => tone(f, 0.18, { type: 'sine', at: i * 0.08, gain: 0.12 })),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, { at: i * 0.12 })),
  tear: () => [0, 1, 2, 3, 4].forEach(i => tone(1400 - i * 180, 0.05, { type: 'sawtooth', gain: 0.04, at: i * 0.03 })),
  flip: () => tone(700, 0.05, { to: 1100, gain: 0.07 }),
  dust: () => [1200, 1500, 1800].forEach((f, i) => tone(f, 0.12, { type: 'sine', at: i * 0.04, gain: 0.06 })),
  craft: () => [523, 659, 784].forEach((f, i) => tone(f, 0.14, { type: 'sine', at: i * 0.07, gain: 0.1 })),
  page: () => tone(320, 0.06, { gain: 0.06 }),
  'reveal-redka': () => [880, 1175].forEach((f, i) => tone(f, 0.14, { type: 'sine', at: i * 0.06, gain: 0.09 })),
  'reveal-super': () => [659, 880, 1175].forEach((f, i) => tone(f, 0.2, { type: 'sine', at: i * 0.08, gain: 0.12 })),
  'reveal-ultra': () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, { at: i * 0.09, gain: 0.12 })),
  'reveal-duh': () => [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.5, { type: 'sine', at: i * 0.14, gain: 0.1 })),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, { at: i * 0.16, type: 'sine' })),
};

/** Predvajaj zvok (datoteka ali sinteza). */
export function play(name, { rate = 1, gain = 1 } = {}) {
  if (muted || !ensure()) return;
  try {
    const b = buf[name];
    if (b) {
      const src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = b; src.playbackRate.value = rate; g.gain.value = gain;
      src.connect(g).connect(master); src.start();
    } else SYNTH[name]?.();
  } catch { /* zvok ni nujen */ }
}
export const isMuted = () => muted;
let level = 1;
/** Glasnost glede na napravo (TV 1,4, telefon pred TV-jem 0,6, sicer 1); nastavitev »zvok« ostane ločena. */
export function setLevel(k) { level = Math.max(0, Math.min(2, +k || 1)); if (master) master.gain.value = 0.5 * level; }
export function setMuted(v) { muted = !!v; S.save('arkana:mute', muted); }
/** Odkleni zvok ob prvem dotiku (brskalniki zahtevajo gesto). */
export function unlock() { if (!muted) ensure(); }
