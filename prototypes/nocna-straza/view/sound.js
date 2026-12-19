/* Nočna straža (prototip) — zvok: Kenney Impact Sounds (CC0) za trke, ostalo sinteza; sinteza je tudi rezerva brez datotek. */
const FILES = {
  punch: ['udarec1', 'udarec2'], bump: ['trk1', 'trk2'], rock: ['skala'], logs: ['hlodi1', 'hlodi2'],
};
let ctx = null, master = null, muted = false;
const buf = {};

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return true; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createDynamicsCompressor();
  const g = ctx.createGain();
  g.gain.value = 0.7;
  master.connect(g).connect(ctx.destination);
  for (const f of Object.values(FILES).flat()) {
    fetch(new URL(`../sounds/${f}.ogg`, import.meta.url)).then(r => (r.ok ? r.arrayBuffer() : Promise.reject())).then(b => ctx.decodeAudioData(b)).then(b => { buf[f] = b; }).catch(() => {});
  }
  return true;
}

function tone(f, dur, { type = 'triangle', gain = 0.2, at = 0, to = null } = {}) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}
let noiseBuf = null;
function noise(dur, { from = 1200, to = 100, gain = 0.5, type = 'lowpass', at = 0, attack = 0.005 } = {}) {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true;
  f.type = type;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(master);
  s.start(t); s.stop(t + dur + 0.02);
}

const SYNTH = {
  punch: r => { tone(190 * r, 0.13, { type: 'square', gain: 0.22, to: 50 }); noise(0.07, { from: 2500, to: 400, gain: 0.3 }); },
  bump: r => { tone(260 * r, 0.12, { gain: 0.35, to: 110 * r }); noise(0.05, { from: 3000, to: 600, gain: 0.25 }); },
  rock: r => { tone(140 * r, 0.16, { type: 'square', gain: 0.2, to: 60 }); noise(0.12, { from: 1800, to: 200, gain: 0.35 }); },
  logs: () => [0, 1, 2, 3].forEach(i => tone(210 - i * 20, 0.1, { gain: 0.25, at: i * 0.06, to: 90 })),
  boom: () => { noise(0.75, { from: 1500, to: 45, gain: 1 }); tone(95, 0.55, { type: 'sine', gain: 0.8, to: 28 }); },
  wind: () => noise(0.42, { from: 400, to: 1900, type: 'bandpass', gain: 0.55, attack: 0.16 }),
  call: () => [784, 988, 1175].forEach((f, i) => tone(f, 0.22, { type: 'sine', gain: 0.12, at: i * 0.07 })),
  splash: () => { tone(900, 0.4, { type: 'sine', gain: 0.16, to: 170 }); noise(0.4, { from: 900, to: 260, gain: 0.5, at: 0.34, attack: 0.02 }); tone(120, 0.25, { type: 'sine', gain: 0.4, at: 0.34, to: 55 }); },
  poof: () => noise(0.22, { from: 1400, to: 300, gain: 0.2, attack: 0.02 }),
  star: () => [1175, 1568].forEach((f, i) => tone(f, 0.12, { type: 'sine', gain: 0.1, at: i * 0.06 })),
  step: () => tone(150, 0.05, { gain: 0.1, to: 80 }),
  whoosh: () => noise(0.16, { from: 700, to: 2600, type: 'bandpass', gain: 0.35, attack: 0.06 }),
  shot: () => tone(1250, 0.18, { type: 'sawtooth', gain: 0.1, to: 260 }),
  claw: () => noise(0.12, { from: 5200, to: 1400, type: 'highpass', gain: 0.28 }),
  growl: () => tone(105, 0.3, { type: 'sawtooth', gain: 0.22, to: 62 }),
  heal: () => [523, 784, 1047].forEach((f, i) => tone(f, 0.2, { type: 'sine', gain: 0.12, at: i * 0.07 })),
  salt: () => noise(0.2, { from: 6500, to: 3500, type: 'highpass', gain: 0.2 }),
  swap: () => { tone(440, 0.2, { type: 'sine', gain: 0.14, to: 880 }); tone(880, 0.2, { type: 'sine', gain: 0.14, to: 440 }); },
  card: () => noise(0.05, { from: 3800, to: 1800, type: 'bandpass', gain: 0.25 }),
  click: () => tone(660, 0.04, { gain: 0.09 }),
  error: () => tone(190, 0.12, { type: 'square', gain: 0.07, to: 140 }),
  spawn: () => tone(90, 0.35, { type: 'sawtooth', gain: 0.1, to: 190 }),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, { gain: 0.2, at: i * 0.12 })),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, { type: 'sine', gain: 0.22, at: i * 0.17 })),
};

/** rate: višina tona (domino jo dviguje). */
export function play(name, { rate = 1, gain = 1 } = {}) {
  if (muted || !ensure() || ctx.state !== 'running') return;
  try {
    const f = FILES[name], b = f && buf[f[Math.floor(Math.random() * f.length)]];
    if (!b) return void SYNTH[name]?.(rate);
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain;
    s.connect(g).connect(master);
    s.start();
  } catch { /* zvok ni nujen */ }
}
export const isMuted = () => muted;
export const setMuted = v => { muted = !!v; };
/** Brskalnik dovoli zvok šele po dotiku. */
export const unlock = () => { if (!muted) ensure(); };
