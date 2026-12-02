/* Zvok kazina: Kenney (CC0, sounds/) + sinteza WebAudio (vrtenje, napetost, skok, rezerva brez datotek). */
import * as S from '../../shared/storage.js';

const FILES = ['bet', 'coins', 'win', 'click', 'stop', 'big', 'mega', 'epic', 'free', 'pick', 'jackpot'];
let ctx = null, master = null, muted = !!S.load('kazino:mute', false);
const buf = {};

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return true; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  for (const f of FILES) {
    fetch(new URL(`./sounds/${f}.ogg`, import.meta.url))
      .then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(b => { buf[f] = b; })
      .catch(() => { /* ostane sinteza */ });
  }
  return true;
}

function tone(freq, dur = 0.12, { type = 'triangle', gain = 0.25, at = 0, to = null } = {}) {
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
  bet: () => tone(520, 0.06),
  click: () => tone(700, 0.04),
  stop: () => tone(150, 0.09, { type: 'square', gain: 0.15, to: 70 }),
  win: () => [660, 880].forEach((f, i) => tone(f, 0.15, { at: i * 0.08 })),
  coins: () => [990, 1180, 1320].forEach((f, i) => tone(f, 0.08, { at: i * 0.05, gain: 0.15 })),
  big: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, { at: i * 0.12 })),
  mega: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, { at: i * 0.12 })),
  epic: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.35, { at: i * 0.12 })),
  free: () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.3, { at: i * 0.15, type: 'sawtooth', gain: 0.12 })),
  pick: () => tone(240, 0.12, { type: 'square', gain: 0.12, to: 120 }),
  jackpot: () => [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.4, { at: i * 0.13 })),
  // brez datotek
  spin: () => tone(180, 0.25, { type: 'sawtooth', gain: 0.06, to: 420 }),
  scatter: () => [784, 1175].forEach((f, i) => tone(f, 0.22, { at: i * 0.07, type: 'sine' })),
  tension: () => tone(220, 1.1, { type: 'sawtooth', gain: 0.08, to: 660 }),
  expand: () => { tone(200, 0.35, { to: 900, gain: 0.2 }); tone(90, 0.2, { at: 0.3, type: 'square', gain: 0.2, to: 50 }); },
  count: () => tone(1200, 0.03, { gain: 0.06 }),
};

export const sound = {
  get muted() { return muted; },
  toggle() { muted = !muted; S.save('kazino:mute', muted); return muted; },
  /** Pokliči ob prvem dotiku (pravila brskalnikov). */
  unlock() { if (!muted) ensure(); },
  play(name, vol = 1) {
    if (muted || !ensure()) return;
    try {
      if (buf[name]) {
        const s = ctx.createBufferSource(), g = ctx.createGain();
        s.buffer = buf[name];
        g.gain.value = vol;
        s.connect(g).connect(master);
        s.start();
      } else SYNTH[name]?.();
    } catch { /* zvok ni nujen */ }
  },
};
