/* =====================================================================
   ARKANA — sound.js: zvoki dogodkov (Kenney CC0, sounds/ + ponovna raba iz kazina in motorista; rezerva je sinteza WebAudio), klici legend (AI posnetki), glasnosti
   »Zvoki« in »Glasba« (samo na napravi, arkana:zvok), mrmranje nasprotnikov. Glasbo predvaja music.js v istem zvočnem kontekstu.
   ===================================================================== */
import * as S from '../../shared/storage.js';
import { ROLE } from '../../shared/role.js';
import { createUcinki } from '../../shared/glasba.js';
import { POSNETKI } from './sounds/index.js';

const FILES = {
  shuffle: './sounds/shuffle.ogg', draw: './sounds/draw.ogg', place: './sounds/place.ogg', set: './sounds/set.ogg', fan: './sounds/fan.ogg',
  attack: './sounds/attack.ogg', hit: './sounds/hit.ogg', destroy: './sounds/destroy.ogg', select: './sounds/select.ogg',
  spell: './sounds/spell.ogg', error: './sounds/error.ogg', win: './sounds/win.ogg',
  tear: './sounds/tear.ogg', flip: './sounds/flip.ogg', dust: './sounds/dust.ogg', craft: './sounds/craft.ogg', page: './sounds/page.ogg', tick: './sounds/tick.ogg', emote: './sounds/emote.ogg',
  'reveal-super': './sounds/reveal-super.ogg', 'reveal-ultra': './sounds/reveal-ultra.ogg', 'reveal-duh': './sounds/reveal-duh.ogg',
  guard: './sounds/guard.ogg', stun: './sounds/stun.ogg', grave: './sounds/grave.ogg',
  trap: '../motorist/sounds/metal.ogg', click: '../kazino/sounds/click.ogg',
};
let level = 1, touched = false;
let ctx = null, master = null, muted = !!S.load('arkana:mute', false);
const buf = {};

/* ------------------------------------------------------------ nastavitve (lokalno na napravo) */
export const PREF_KEY = 'arkana:zvok';
const pct = (v, fb) => (Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : fb);
/** { sfx 0–100, music 0–100 ali null (= privzeto za napravo), speech } */
export const cleanPrefs = v => ({ sfx: pct(v?.sfx, 100), music: pct(v?.music, null), speech: v?.speech === true });
/** Privzeta glasba (O6): TV in računalnik da, telefon in naprave ob TV-ju ne. */
export const defaultMusic = ({ tv = false, phone = false, nearTv = false } = {}) => (tv ? 50 : phone || nearTv ? 0 : 50);
/** Telefon ali tablica (glavni kazalec je prst). */
export const isPhone = w => /Mobi|Android|iPhone|iPad/i.test(w.navigator?.userAgent || '') || !!w.matchMedia?.('(pointer: coarse)').matches;

let set = cleanPrefs(S.load(PREF_KEY, null)), nearTv = false;
const phone = typeof window !== 'undefined' && isPhone(window);
const subs = new Set();
const vol = p => (p / 100) ** 1.5;   // drsnik po občutku glasnosti
function changed() { if (master) master.gain.value = 0.5 * level * vol(set.sfx); for (const f of subs) f(); }
export const prefs = () => ({ ...set, music: set.music ?? defaultMusic({ tv: ROLE === 'naprava', phone, nearTv }) });
export function setPref(k, v) { set = cleanPrefs({ ...set, [k]: v }); S.save(PREF_KEY, set); if (touched && !muted) ensure(); changed(); }
/** V sobi je TV, ki že igra glasbo: ta naprava privzeto nima glasbe (ročna izbira ostane). */
export function setNearTv(v) { v = !!v && ROLE !== 'naprava'; if (v !== nearTv) { nearTv = v; changed(); } }
/** Ali se ne sliši nič (za ikono gumba). */
export const isSilent = () => muted || (!set.sfx && !prefs().music);

/* ------------------------------------------------------------ zvočni kontekst */
export const context = () => ctx;
/** Zvok sme igrati: igralec se je že dotaknil strani in brskalnik ga je dovolil. */
export const running = () => touched && ctx?.state === 'running';
export const musicGain = () => (muted ? 0 : vol(prefs().music) * Math.min(1.4, level));
/** Pokliči f ob spremembi glasnosti ali ko brskalnik dovoli zvok. */
export const onAudio = f => { subs.add(f); };

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return true; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  try { ctx = new AC(); } catch { return false; }
  ctx.onstatechange = changed;
  master = ctx.createGain();
  master.gain.value = 0.5 * level * vol(set.sfx);
  master.connect(ctx.destination);
  for (const [k, f] of Object.entries(FILES)) {
    fetch(new URL(f, import.meta.url)).then(r => (r.ok ? r.arrayBuffer() : Promise.reject())).then(b => ctx.decodeAudioData(b)).then(b => { buf[k] = b; }).catch(() => {});
  }
  return true;
}

let G0 = 1;   // glasnost klica play() za sintezo
function tone(freq, dur = 0.12, { type = 'triangle', gain = 0.2, at = 0, to = null } = {}) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(gain * G0, t);
  g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
  o.onended = () => { o.disconnect(); g.disconnect(); };
}
/** »Zbor«: nekaj glasov skozi en filter (velik priklic). */
function choir(freqs, dur) {
  const t = ctx.currentTime, f = ctx.createBiquadFilter(), g = ctx.createGain();
  f.type = 'bandpass'; f.Q.value = 0.8;
  f.frequency.setValueAtTime(450, t); f.frequency.linearRampToValueAtTime(900, t + dur * 0.6);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.1 * G0, t + dur * 0.35); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  f.connect(g).connect(master);
  let left = freqs.length;
  for (const x of freqs) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth'; o.frequency.value = x; o.connect(f); o.start(t); o.stop(t + dur + 0.02);
    o.onended = () => { o.disconnect(); if (!--left) { f.disconnect(); g.disconnect(); } };
  }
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
  buff: () => [587, 880].forEach((f, i) => tone(f, 0.16, { type: 'sine', at: i * 0.07, gain: 0.1 })),
  debuff: () => [440, 311].forEach((f, i) => tone(f, 0.18, { type: 'sine', at: i * 0.08, gain: 0.1 })),
  guard: () => { tone(330, 0.16, { type: 'square', gain: 0.07, to: 260 }); tone(990, 0.25, { type: 'sine', gain: 0.06 }); },
  stun: () => [784, 740, 784, 740].forEach((f, i) => tone(f, 0.14, { type: 'sine', at: i * 0.09, gain: 0.08 })),
  grave: () => tone(150, 0.3, { type: 'sine', gain: 0.2, to: 60 }),
  exile: () => { tone(900, 0.45, { type: 'sine', gain: 0.09, to: 120 }); tone(1350, 0.35, { type: 'sine', gain: 0.04, to: 180 }); },
  bounce: () => tone(260, 0.2, { gain: 0.12, to: 780 }),
  negate: () => [622, 440].forEach((f, i) => tone(f, 0.16, { type: 'square', at: i * 0.08, gain: 0.06 })),
  respond: () => [784, 1175, 784].forEach((f, i) => tone(f, 0.12, { type: 'sine', at: i * 0.1, gain: 0.13 })),
  turn: () => [523, 784].forEach((f, i) => tone(f, 0.3, { type: 'sine', at: i * 0.1, gain: 0.07 })),
  big: land => { choir([147, 220, 294, 370], 1.3 + land); tone(95, 0.55, { type: 'sine', gain: 0.6, at: land, to: 34 }); tone(190, 0.12, { gain: 0.2, at: land, to: 60 }); },
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, { at: i * 0.16, type: 'sine' })),
};

/**
 * Zvoki dogodkov ene poteze, ki jih board.js ne igra sam: [[ime, možnosti]], vsak največ enkrat. Čista funkcija.
 * stage 'polje' = karte zapuščajo mizo, 'po' = po izrisu. o: { mine(p) → moj igralec, tv }
 */
export function eventSounds(events, stage, { mine = () => false, tv = false } = {}) {
  const out = new Map(), add = (n, o = {}) => { if (!out.has(n)) out.set(n, o); };
  for (const e of events) {
    if (stage === 'polje') {
      if (!['field', 'spells'].includes(e.from)) continue;
      if (e.t === 'tribute') add('grave', { gain: 0.8 });
      if (e.t === 'bounce') add('bounce');
      if (e.t === 'exile') add('exile');
      continue;
    }
    if (e.t === 'draw' && (tv || !mine(e.p))) add('draw', { gain: tv ? 0.5 : 0.25, rate: 0.9 });
    if (e.t === 'discard' || e.t === 'mill') add('grave', { gain: 0.6 });
    if (e.t === 'stun') add('stun', { gain: 0.8 });
    if (e.t === 'negate') add('negate');
    if (e.t === 'reveal') add('flip', { gain: 0.8 });
    if (e.t === 'buff') add((e.atk | 0) + (e.def | 0) < 0 ? 'debuff' : 'buff', { gain: 0.7 });
    if (e.t === 'turn' && e.turn > 1 && !tv && mine(e.p)) add('turn');
  }
  return [...out];
}

/** Predvajaj zvok (datoteka ali sinteza). land = pristanek (s) pri 'big'. */
export function play(name, { rate = 1, gain = 1, land = 0 } = {}) {
  if (muted || !set.sfx || !ensure()) return;
  try {
    const b = buf[name];
    if (b) {
      const src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = b; src.playbackRate.value = rate; g.gain.value = gain;
      src.connect(g).connect(master); src.start();
      src.onended = () => { src.disconnect(); g.disconnect(); };
    } else { G0 = gain; SYNTH[name]?.(land); }
  } catch { /* zvok ni nujen */ } finally { G0 = 1; }
}

/* ------------------------------------------------------------ klici legendarnih bitij */
/** Glasnost klicev v dB (v datotekah so izenačeni): malo pod udarcem pristanka 'big'. */
const CALL_DB = 5;
let calls = null;
/** Naloži klice (~0,5 MB) šele v dvoboju; brez zvočnega konteksta ali ob izklopu ne naredi nič. */
export function loadCalls() {
  if (muted || !set.sfx || !touched || !ensure()) return;
  calls ??= createUcinki({ ac: ctx, izhod: master, seznam: POSNETKI, mapa: new URL('./sounds/', import.meta.url), db: Object.fromEntries(Object.keys(POSNETKI).map(k => [k, CALL_DB])) });
  calls.nalozi();
}
/** Klic bitja ob priklicu; id karte, at = zamik (s). Brez posnetka vrne false: ostane zvok 'big'. */
export function call(id, { gain = 1, at = 0 } = {}) {
  if (muted || !set.sfx || !touched || !ensure()) return false;
  loadCalls();
  return !!calls?.predvajaj(id, { glasnost: gain, zamik: at });
}
/** Koliko klicev je naloženih (preverjanje v brskalniku). */
export const callsLoaded = () => calls?.stevilo || 0;

/* ------------------------------------------------------------ glas nasprotnika */
/** Višine zlogov za mrmranje: en samoglasnik = en zlog (največ 10), vprašaj ali klicaj dvigne konec. Čista funkcija. */
export function syllables(text, base = 180) {
  const v = [...String(text).toLowerCase()].filter(c => 'aeiou'.includes(c)).slice(0, 10), up = /[?!]\s*$/.test(text);
  return v.map((c, i) => Math.round(base * [1, 1.12, 1.26, 0.94, 0.86]['aeiou'.indexOf(c)] * (up && i === v.length - 1 ? 1.2 : 1)));
}
/** »Glas« brez besed: en oscilator skozi filter, zlog za zlogom. voice: { f (Hz), type, form (Hz), rate (zlogov/s) } */
function mumble(text, { f: base = 180, type = 'sawtooth', form = 800, rate = 7 } = {}) {
  const V = syllables(text, base), st = 1 / rate;
  if (!V.length || !ensure()) return;
  try {
    const t = ctx.currentTime + 0.02, end = t + V.length * st + 0.05;
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = type; f.type = 'bandpass'; f.Q.value = 1.4;
    g.gain.setValueAtTime(0.0001, t);
    V.forEach((x, i) => {
      const a = t + i * st;
      o.frequency.setValueAtTime(x, a); o.frequency.linearRampToValueAtTime(x * 0.93, a + st * 0.9);
      f.frequency.setValueAtTime(form * (i % 2 ? 1.3 : 0.9), a);
      g.gain.linearRampToValueAtTime(0.32, a + st * 0.25); g.gain.linearRampToValueAtTime(0.02, a + st * 0.9);
    });
    g.gain.linearRampToValueAtTime(0.0001, end);
    o.connect(f).connect(g).connect(master);
    o.start(t); o.stop(end + 0.02);
    o.onended = () => { o.disconnect(); f.disconnect(); g.disconnect(); };
  } catch { /* zvok ni nujen */ }
}
/** Oznaka jezika za slovenščino: sl, sl-SI, na Androidu tudi sl_SI ali slv_SVN. */
export const isSl = lang => /^(sl|slv)([-_]|$)/i.test(lang || '');
/** Slovenski glas naprave ali null. */
export function slVoice() { try { return globalThis.speechSynthesis?.getVoices().find(v => isSl(v.lang)) || null; } catch { return null; } }
slVoice();   // brskalnik seznam glasov naloži ob prvem klicu
/** Nasprotnik govori: na glas (nastavitev in slovenski glas naprave), sicer mrmranje. */
export function speak(text, voice = {}) {
  if (muted || !set.sfx) return;
  const v = set.speech ? slVoice() : null;
  if (!v) { mumble(text, voice); return; }
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.voice = v; u.lang = 'sl-SI'; u.volume = Math.min(1, vol(set.sfx) * level); u.pitch = Math.max(0.5, Math.min(1.6, (voice.f || 180) / 180));
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch { mumble(text, voice); }
}
export function hush() { try { globalThis.speechSynthesis?.cancel(); } catch { /* */ } }

/* ------------------------------------------------------------ izklop, glasnost naprave, prvi dotik */
export const isMuted = () => muted;
/** Glasnost glede na napravo (TV 1,4, telefon pred TV-jem 0,6, sicer 1); nastavitvi »Zvoki« in »Glasba« ostaneta ločeni. */
export function setLevel(k) { level = Math.max(0, Math.min(2, +k || 1)); changed(); }
export function setMuted(v) { muted = !!v; S.save('arkana:mute', muted); if (muted) hush(); else if (touched) ensure(); changed(); }
/** Odkleni zvok ob dotiku (brskalniki zahtevajo gesto). */
export function unlock() { const first = !touched; touched = true; if (!muted && ensure() && first) changed(); }
/** Ob vsakem dotiku poskusi znova, dokler brskalnik zvoka ne dovoli. */
export function unlockOnTouch() {
  const E = ['pointerdown', 'pointerup', 'keydown'];
  const f = () => { unlock(); if (ctx?.state === 'running') E.forEach(e => window.removeEventListener(e, f)); };
  E.forEach(e => window.addEventListener(e, f));
}
