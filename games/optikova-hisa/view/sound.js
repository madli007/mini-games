/* OPTIKOVA HIŠA — sound.js: Kenney Interface Sounds, Impact Sounds in Music Jingles (CC0), ostalo sinteza WebAudio; sinteza je tudi rezerva. */
const FILES = { lens: ['steklo1', 'steklo2'], wheel: ['kolesce'], key: ['tipka'], bell: ['zvonec'], wood: ['les'], metal: ['kovina'], step: ['korak1', 'korak2'], drawer: ['predalcek'], glass: ['steklo3'], power: ['stikalo'], heavy: ['kovina2'], plate: ['kroznik1', 'kroznik2'], thud: ['zagozda'], cage: ['dvigalo'], chapter: ['poglavje'], point: ['poglej'], swap: ['menjava'], clip: ['spona'], brick: ['opeka'], valve: ['ventil'], pipe: ['cev'], enlarger: ['povecevalnik'], cup: ['kozarec1', 'kozarec2'], barrel: ['sod'], knob: ['gumb'], projector: ['projektor'], rail: ['nosilec'], chapter2: ['poglavje2'], peg: ['zatic'], soil: ['zemlja'], hatch: ['loputa'], mirror: ['zrcalo'], dome: ['kupola'], block: ['soba'], palm: ['dlan'], endLoop: ['konec1'], endBreak: ['konec2'], endOpen: ['konec3'], shard: ['drobec1', 'drobec2'], whole: ['drobec3'] };
let ctx = null, master = null, muted = false, noiseBuf = null;
const buf = {};

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return true; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createDynamicsCompressor();
  const g = ctx.createGain();
  g.gain.value = 0.6;
  master.connect(g).connect(ctx.destination);
  for (const f of Object.values(FILES).flat()) {
    fetch(new URL(`../sounds/${f}.ogg`, import.meta.url)).then(r => (r.ok ? r.arrayBuffer() : Promise.reject())).then(b => ctx.decodeAudioData(b)).then(b => { buf[f] = b; }).catch(() => {});
  }
  return true;
}
function tone(f, dur, { type = 'sine', gain = 0.15, at = 0, to = null } = {}) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, { from = 1200, to = 200, gain = 0.3, type = 'bandpass', at = 0, attack = 0.02 } = {}) {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true; f.type = type;
  f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + dur + 0.02);
}

/* Vsaka leča ima pod steklenim zvokom svoj odtenek. */
const TINT = {
  oko: () => noise(0.16, { from: 2600, to: 700, gain: 0.12 }),
  toplota: () => { noise(0.4, { from: 300, to: 900, gain: 0.3, attack: 0.12 }); tone(110, 0.4, { gain: 0.12, to: 165 }); },
  uv: () => { tone(1320, 0.45, { gain: 0.05 }); tone(1980, 0.35, { gain: 0.03, at: 0.05 }); },
  rentgen: () => { tone(120, 0.35, { type: 'sawtooth', gain: 0.05 }); tone(60, 0.35, { type: 'square', gain: 0.04 }); },
  preteklost: () => [0, 1, 2, 3].forEach(i => noise(0.03, { from: 3200, to: 1800, gain: 0.16, at: i * 0.07, attack: 0.003 })),
};
const SYNTH = {
  lens: () => { tone(2100, 0.35, { gain: 0.08 }); tone(3150, 0.25, { gain: 0.05, at: 0.02 }); },
  wheel: () => noise(0.035, { from: 3000, to: 1500, gain: 0.35, attack: 0.002 }),
  key: () => { noise(0.03, { from: 2400, to: 900, gain: 0.35, attack: 0.002 }); tone(210, 0.06, { gain: 0.12, to: 130 }); },
  bell: () => [880, 1320, 2217].forEach((f, i) => tone(f, 0.9, { gain: 0.12 / (i + 1) })),
  wood: () => tone(150, 0.14, { type: 'triangle', gain: 0.3, to: 70 }),
  metal: () => [420, 633].forEach(f => tone(f, 0.25, { type: 'triangle', gain: 0.12 })),
  step: () => tone(90, 0.12, { gain: 0.3, to: 50 }),
  drawer: () => noise(0.16, { from: 500, to: 260, gain: 0.4 }),
  glass: () => { tone(1700, 0.2, { gain: 0.07 }); tone(2600, 0.14, { gain: 0.04 }); },
  power: () => { noise(0.05, { from: 1800, to: 600, gain: 0.4, attack: 0.002 }); tone(120, 0.12, { gain: 0.2, to: 70 }); },
  heavy: () => [180, 271].forEach(f => tone(f, 0.4, { type: 'triangle', gain: 0.16 })),
  hum: () => [50, 100, 150].forEach((f, i) => tone(f, 1.8, { type: 'sawtooth', gain: 0.05 / (i + 1), to: f * 1.15 })),
  grind: () => { noise(2, { from: 2600, to: 3800, gain: 0.22, attack: 0.3 }); tone(96, 2, { type: 'sawtooth', gain: 0.05, to: 150 }); },
  plate: () => { tone(1250, 0.18, { gain: 0.09 }); tone(2050, 0.12, { gain: 0.05 }); },
  thud: () => { tone(130, 0.2, { type: 'triangle', gain: 0.35, to: 60 }); noise(0.06, { from: 900, to: 300, gain: 0.3, attack: 0.002 }); },
  cage: () => [140, 211].forEach(f => tone(f, 0.5, { type: 'triangle', gain: 0.18 })),
  chapter: () => [262, 330, 392, 523, 494].forEach((f, i) => tone(f, 1.3, { gain: 0.08, at: i * 0.24 })),
  /** Vlakec: puhanje, ki se pospeši, za 6 s. */
  train: () => { for (let i = 0, t = 0; t < 5.9; i++) { noise(0.1, { from: 1500, to: 500, gain: i % 4 ? 0.1 : 0.2, at: t, attack: 0.01 }); t += Math.max(0.13, 0.32 - i * 0.02); } },
  whistle: () => { for (const f of [740, 932]) { tone(f, 0.28, { type: 'triangle', gain: 0.07 }); tone(f, 0.55, { type: 'triangle', gain: 0.07, at: 0.36 }); } },
  wind: () => { for (let i = 0; i < 9; i++) noise(0.03, { from: 2600 + i * 90, to: 1600, gain: 0.2, at: i * 0.075, attack: 0.002 }); },
  lift: () => { tone(52, 3.4, { type: 'sawtooth', gain: 0.1, to: 38 }); noise(3.4, { from: 180, to: 110, gain: 0.35, attack: 0.5 }); for (let i = 0; i < 6; i++) tone(95, 0.12, { type: 'triangle', gain: 0.12, at: 0.4 + i * 0.5, to: 60 }); },
  tick: r => noise(0.025, { from: 3600 * r, to: 2400 * r, gain: 0.3, attack: 0.002 }),
  slide: () => noise(0.8, { from: 240, to: 520, gain: 0.5, attack: 0.15 }),
  take: () => { tone(880, 0.12, { gain: 0.08 }); tone(1320, 0.2, { gain: 0.08, at: 0.07 }); },
  wrong: () => { tone(170, 0.12, { type: 'triangle', gain: 0.2, to: 120 }); tone(140, 0.16, { type: 'triangle', gain: 0.2, at: 0.13, to: 90 }); },
  good: () => [523, 659, 784].forEach((f, i) => tone(f, 0.4, { gain: 0.09, at: i * 0.09 })),
  point: () => { tone(988, 0.14, { gain: 0.1 }); tone(1480, 0.2, { gain: 0.08, at: 0.08 }); },
  swap: () => { tone(1700, 0.18, { gain: 0.07 }); tone(2270, 0.2, { gain: 0.07, at: 0.09 }); },
  clip: () => { noise(0.02, { from: 4200, to: 2600, gain: 0.35, attack: 0.001 }); tone(1500, 0.08, { gain: 0.08, at: 0.03 }); },
  brick: () => { noise(0.09, { from: 700, to: 260, gain: 0.45, attack: 0.003 }); tone(110, 0.1, { type: 'triangle', gain: 0.2, to: 70 }); },
  valve: () => [310, 467].forEach(f => tone(f, 0.18, { type: 'triangle', gain: 0.12 })),
  pipe: () => [205, 330].forEach(f => tone(f, 0.45, { type: 'triangle', gain: 0.13 })),
  enlarger: () => noise(0.05, { from: 2200, to: 900, gain: 0.35, attack: 0.002 }),
  /** Kamen drsi po kamnu. */
  stone: () => noise(1.5, { from: 170, to: 260, gain: 0.7, attack: 0.25 }),
  /** Zastor se navija. */
  blind: () => { for (let i = 0; i < 10; i++) noise(0.05, { from: 900 + i * 60, to: 500, gain: 0.2, at: i * 0.07, attack: 0.005 }); },
  /** Voda steče po ceveh. */
  water: () => { noise(2.6, { from: 420, to: 1300, gain: 0.32, attack: 0.5 }); for (let i = 0; i < 9; i++) tone(260 + (i * 97) % 240, 0.09, { gain: 0.06, at: 0.3 + i * 0.23, to: 520 }); },
  /** Vino steče iz soda v sod (vedno enako dolgo, da zvok količine ne pove). */
  pour: () => { noise(0.9, { from: 520, to: 1100, gain: 0.26, attack: 0.12 }); for (let i = 0; i < 5; i++) tone(300 + (i * 83) % 190, 0.08, { gain: 0.06, at: 0.1 + i * 0.15, to: 560 }); },
  cup: () => { tone(1780, 0.16, { gain: 0.07 }); tone(2660, 0.12, { gain: 0.04 }); },
  barrel: () => { tone(92, 0.26, { type: 'triangle', gain: 0.35, to: 52 }); noise(0.08, { from: 500, to: 200, gain: 0.35, attack: 0.003 }); },
  /** Sod se kotali po kamnitih tleh. */
  roll: () => { noise(1.6, { from: 130, to: 90, gain: 0.8, attack: 0.3 }); for (let i = 0; i < 6; i++) tone(70, 0.1, { type: 'triangle', gain: 0.2, at: 0.1 + i * 0.25, to: 48 }); },
  peg: () => { noise(0.02, { from: 3600, to: 1900, gain: 0.3, attack: 0.001 }); tone(620, 0.1, { type: 'triangle', gain: 0.1, to: 480 }); },
  soil: () => noise(0.14, { from: 700, to: 260, gain: 0.4, attack: 0.01 }),
  hatch: () => { tone(105, 0.22, { type: 'triangle', gain: 0.32, to: 62 }); noise(0.07, { from: 800, to: 300, gain: 0.3, attack: 0.002 }); },
  knob: () => noise(0.03, { from: 3000, to: 1600, gain: 0.35, attack: 0.002 }),
  rail: () => noise(0.05, { from: 2400, to: 3200, gain: 0.2, attack: 0.004 }),
  projector: () => { noise(0.05, { from: 2200, to: 900, gain: 0.35, attack: 0.002 }); tone(100, 1.2, { type: 'sawtooth', gain: 0.04, to: 118 }); },
  chapter2: () => [294, 370, 440, 587, 740, 587].forEach((f, i) => tone(f, 1.3, { gain: 0.08, at: i * 0.22 })),
  /** Ogenj zagori. */
  fire: () => { noise(2.2, { from: 160, to: 420, gain: 0.6, attack: 0.5 }); for (let i = 0; i < 8; i++) noise(0.02, { from: 2600, to: 1500, gain: 0.25, at: 0.5 + ((i * 0.37) % 1.6), attack: 0.001 }); },
  steam: () => noise(1.4, { from: 5200, to: 2400, gain: 0.22, attack: 0.06 }),
  pin: () => { noise(0.05, { from: 4000, to: 1500, gain: 0.3, attack: 0.002 }); tone(300, 0.06, { gain: 0.1, at: 0.05 }); },
  mirror: () => { tone(1450, 0.07, { gain: 0.09 }); noise(0.03, { from: 3200, to: 1500, gain: 0.3, attack: 0.002 }); },
  dome: () => { [98, 147].forEach(f => tone(f, 0.7, { type: 'triangle', gain: 0.2 })); },
  block: () => tone(170, 0.12, { type: 'triangle', gain: 0.3, to: 80 }),
  palm: () => tone(120, 0.12, { gain: 0.3, to: 70 }),
  endLoop: () => [392, 330, 262, 392, 330, 262].forEach((f, i) => tone(f, 1.4, { gain: 0.08, at: i * 0.26 })),
  endBreak: () => [262, 330, 392, 523, 659, 784].forEach((f, i) => tone(f, 1.5, { gain: 0.08, at: i * 0.2 })),
  endOpen: () => [330, 415, 494, 659, 554, 831, 988].forEach((f, i) => tone(f, 1.6, { gain: 0.08, at: i * 0.21 })),
  shard: () => { tone(1880, 0.3, { gain: 0.08 }); tone(2790, 0.4, { gain: 0.05, at: 0.05 }); },
  whole: () => [1320, 1760, 2217, 2637].forEach((f, i) => tone(f, 0.9, { gain: 0.06, at: i * 0.07 })),
  /** Radio: šumenje med postajami in postaja, ki se izostri. */
  static: () => { for (let i = 0; i < 5; i++) noise(0.16, { from: 1200 + (i * 733) % 1900, to: 2600, gain: 0.22, at: i * 0.13, attack: 0.02 }); },
  tuned: () => { noise(0.7, { from: 2600, to: 700, gain: 0.2, attack: 0.05 }); [392, 494, 587, 784].forEach((f, i) => tone(f, 0.34, { type: 'triangle', gain: 0.07, at: 0.45 + i * 0.17 })); },
  /** Lesene lutke zaropotajo. */
  clatter: () => { for (let i = 0; i < 9; i++) tone(300 + (i * 137) % 260, 0.05, { type: 'triangle', gain: 0.2, at: i * 0.055 + (i % 3) * 0.02, to: 180 }); },
  end: () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.9, { gain: 0.08, at: i * 0.16 })),
};

let heard = null;
/** f(ime) ob vsakem predvajanem zvoku (podlaga se med melodijami utiša). */
export const onPlay = f => { heard = f; };
/** AudioContext, ko ga je dotik že odprl, ali null. */
export const context = () => ctx;
export function play(name, { rate = 1, gain = 1 } = {}) {
  if (muted || !ensure() || ctx.state !== 'running') return;
  heard?.(name);
  try {
    const f = FILES[name], b = f && buf[f[Math.floor(Math.random() * f.length)]];
    if (!b) return void SYNTH[name]?.(rate);
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain;
    s.connect(g).connect(master); s.start();
  } catch { /* zvok ni nujen */ }
}
export function lensSound(mode) { play('lens', { gain: 0.5, rate: mode === 'oko' ? 1.15 : 1 }); if (!muted && ctx?.state === 'running') for (const m of mode.split('+')) TINT[m](); }
export const isMuted = () => muted;
export const setMuted = v => { muted = !!v; };
/** Brskalnik dovoli zvok šele po dotiku. */
export const unlock = () => { if (!muted) ensure(); };
