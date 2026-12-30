/* KAZINO — sound.js: Kenney (CC0, sounds/) + sinteza WebAudio (vrtenje, napetost, skok, rezerva brez datotek), AI podlaga in fanfare (sounds/index.js). */
import * as S from '../../shared/storage.js';
import { createSkladbe, createUcinki } from '../../shared/glasba.js';
import { POSNETKI } from './sounds/index.js';

const FILES = ['bet', 'coins', 'win', 'click', 'stop', 'big', 'mega', 'epic', 'free', 'pick', 'jackpot'];
let ctx = null, master = null, muted = !!S.load('kazino:mute', false), music = S.load('kazino:glasba', true) !== false;
const buf = {};
/** Podlaga po prizorih: glasnost in hitrost (brezplačni vrtljaji so živahnejši). */
const SCENES = { predsoba: { glasnost: 0.2, hitrost: 1 }, igra: { glasnost: 0.3, hitrost: 1 }, prosti: { glasnost: 0.34, hitrost: 1.08 } };
/** Glasnost fanfar v dB: rastejo z dobitkom, najtišja je v rangu zvoka 'big'. */
const DB = { 'fanfara-mega': 8, 'fanfara-epic': 12, 'fanfara-jackpot': 9 };
let tape = null, fanfare = null, scene = null, quiet = false, quietId = 0;
function playScene() {
  if (!tape) return;
  tape.vklopi(music && !muted);
  if (scene) tape.igraj('podlaga', { ...SCENES[scene], tiho: quiet }); else tape.ustavi();
}

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return true; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  const o = { ac: ctx, izhod: master, seznam: POSNETKI, mapa: new URL('./sounds/', import.meta.url) };
  tape = createSkladbe(o); fanfare = createUcinki({ ...o, db: DB }); fanfare.nalozi(); playScene();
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
  /** 'vse' | 'ucinki' (brez glasbe) | 'nic' */
  get mode() { return muted ? 'nic' : music ? 'vse' : 'ucinki'; },
  /** Naslednja izbira: vse → brez glasbe → nič → vse. */
  next() {
    if (muted) { muted = false; music = true; } else if (music) music = false; else muted = true;
    S.save('kazino:mute', muted); S.save('kazino:glasba', music); playScene();
    return this.mode;
  },
  /** Prizor za podlago: 'predsoba' | 'igra' | 'prosti' | null (tišina). */
  scene(s) { if (s !== scene) { scene = s; playScene(); } },
  /** Fanfara za največje dobitke ('mega', 'epic', 'jackpot'), podlaga se medtem utiša; brez posnetka ali pri drugih imenih običajen zvok. */
  fanfare(name) {
    const id = 'fanfara-' + name;
    if (muted || !ensure() || !fanfare.predvajaj(id)) return this.play(name);
    const n = ++quietId; quiet = true; playScene();
    setTimeout(() => { if (n === quietId) { quiet = false; playScene(); } }, POSNETKI[id].s * 1000);
  },
  /** Za preizkus: kaj zdaj teče. */
  get status() { return { mode: this.mode, scene, igra: tape?.igra || null, tiho: quiet, fanfar: fanfare?.stevilo || 0 }; },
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
