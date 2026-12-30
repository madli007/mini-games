/* VRAŽJA GOSTILNA — view/sound.js: zvoki (Kenney CC0 v sounds/), vragov smeh in vrata (AI posnetka, brez njih sinteza) ter sintetizirani točenje, piski, predmeti in pravila; ena glasnost za vse učinke. Telefon ob TV-ju (setQuiet) igra samo svoj odziv (own). */
import * as storage from '../../../shared/storage.js';
import { createUcinki } from '../../../shared/glasba.js';
import { POSNETKI } from '../sounds/index.js';
/** Mapa posnetkov (tudi za glasbo) in glasnost AI učinkov v dB (v datotekah so izenačeni). */
export const MAPA = new URL('../sounds/', import.meta.url);
const DB = { smeh1: -10, smeh2: -10, smeh3: -10, vrata: 3 }, SMEH = ['smeh1', 'smeh2', 'smeh3'];
let ucinki = null, zadnji = -1;
const KEY = 'vrazja-gostilna:zvok', VOL = 'vrazja-gostilna:glasnost', PAD = 'vrazja-gostilna:zvok-krmilnik', FILES = ['kocka1', 'kocka2', 'korak', 'cekini', 'trk', 'cin', 'les', 'zvon', 'kljuc', 'zmaga'];
let master = null, vol = Math.max(0, Math.min(1, +storage.load(VOL, 1) || 0)), ac = null, on = storage.load(KEY, true) !== false, buf = {}, quiet = false, pad = storage.load(PAD, on ? 'svoj' : 'nic');
/** Krmilnik ob TV-ju: privzeto le lasten odziv, v oknu »Zvok« izbere svoj, vse ali nič. */
export const setQuiet = v => { quiet = v; };
const all = () => (quiet ? pad === 'vse' : on), mine = () => (quiet ? pad !== 'nic' : on);
export const state = () => (all() ? { icon: '🔊', label: 'Zvok: vklopljen' } : mine() ? { icon: '🔉', label: 'Zvok: samo moji odzivi, ostalo igra TV' } : { icon: '🔇', label: 'Zvok: izklopljen' });
export const isOn = () => on, padMode = () => pad;
export function setOn(v) { on = !!v; storage.save(KEY, on); }
export function setPad(v) { pad = ['svoj', 'vse', 'nic'].includes(v) ? v : 'svoj'; storage.save(PAD, pad); }
/** Glasnost učinkov 0–1. */
export const volume = () => vol;
export function setVolume(v) { vol = Math.max(0, Math.min(1, v)); storage.save(VOL, vol); if (master) master.gain.value = vol; }
/** Skupni AudioContext (tudi za glasbo) ali null pred prvim dotikom. */
export const context = () => ac;
/** Brskalnik zvoka še ne dovoli (stran je odprta brez klika). */
export const blocked = () => on && (!ac || ac.state === 'suspended');
export function unlock({ posnetki = true } = {}) {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = vol; master.connect(ac.destination);
      if (posnetki) { ucinki = createUcinki({ ac, izhod: master, seznam: POSNETKI, mapa: MAPA, db: DB, niha: SMEH }); ucinki.nalozi(); }
      for (const f of FILES) fetch(new URL(`../sounds/${f}.ogg`, import.meta.url)).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { buf[f] = b; }).catch(() => {});
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  } catch { /* brez zvoka */ }
}
export function play(name, gain = 0.6, rate = 1, ok = all()) {
  if (!ok || !ac || !buf[name]) return;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf[name]; s.playbackRate.value = rate; g.gain.value = gain;
  s.connect(g).connect(master); s.start();
}
export function tone(freq, dur = 0.12, { type = 'triangle', gain = 0.16, to = freq, at = 0, ok = all() } = {}) {
  if (!ok || !ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
}
/** Vragov smeh: eden od treh posnetkov (nikoli dvakrat zapored isti); rezerva »he-he-he« so padajoči zlogi z žagastim valom. */
export function laugh() {
  if (!all() || !ac) return;
  zadnji = (zadnji + 1 + Math.floor(Math.random() * (SMEH.length - 1))) % SMEH.length;
  if (ucinki?.predvajaj(SMEH[zadnji])) return;
  for (let i = 0; i < 5; i++) tone(230 - i * 17, 0.11, { type: 'sawtooth', gain: 0.1, to: 150 - i * 12, at: i * 0.14 });
}
/** Vrag zaloputne vrata (»Še eno rundo?«). */
export function slam() {
  if (!all() || !ac || ucinki?.predvajaj('vrata')) return;
  play('les', 1, 0.55); tone(90, 0.4, { type: 'square', gain: 0.12, to: 40 });
}
/** Koliko AI učinkov je naloženih (preverjanje v brskalniku). */
export const loaded = () => ucinki?.stevilo || 0;
/** Kratek šum (krpa, sod, zalet): od–do Hz. */
function swish(from, to, dur = 0.3, gain = 0.3, at = 0) {
  if (!all() || !ac) return;
  const n = Math.ceil(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0), t = ac.currentTime + at;
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.value = gain;
  s.connect(f).connect(g).connect(master); s.start(t);
}
/** Vsak predmet ima svoj zvok uporabe. */
const ITEM = {
  kocka: () => { play('kocka1', 0.6, 1.3); tone(700, 0.14, { to: 1050, at: 0.18 }); },
  krpa: () => { swish(500, 1800, 0.25, 0.5); swish(1500, 300, 0.3, 0.5, 0.22); },
  menjava: () => { play('cin', 0.5, 1.2); tone(420, 0.2, { to: 760 }); tone(760, 0.2, { to: 420, at: 0.2 }); },
  sod: () => { swish(160, 90, 0.7, 0.9); play('les', 0.7, 0.6); },
  zep: () => { swish(900, 2600, 0.18, 0.35); play('cekini', 0.5, 1.4); },
  cesen: () => { tone(300, 0.12, { type: 'square', gain: 0.06 }); tone(180, 0.35, { type: 'square', gain: 0.06, to: 90, at: 0.12 }); },
};
export const item = id => (ITEM[id] || (() => play('les', 0.5, 1.4)))();
/** Novo pravilo: zvon in padajoči ton, nato smeh. */
export function rule() { play('zvon', 0.35, 0.6); tone(196, 0.5, { type: 'sawtooth', gain: 0.07, to: 98 }); tone(233, 0.5, { type: 'sawtooth', gain: 0.05, to: 117 }); setTimeout(laugh, 450); }
/** Začetek mini igre z ekipami ali enim proti vsem. */
export const sides = () => { tone(330, 0.12, { type: 'square', gain: 0.06 }); tone(440, 0.12, { type: 'square', gain: 0.06, at: 0.13 }); tone(330, 0.2, { type: 'square', gain: 0.06, at: 0.26 }); };
/** Točenje: šum, ki se viša s polnjenjem. Vrne { level(0–1), stop() }. */
export function pour() {
  if (!mine() || !ac) return { level() {}, stop() {} };
  const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; s.loop = true; f.type = 'bandpass'; f.Q.value = 2.5; f.frequency.value = 400; g.gain.value = 0.22;
  s.connect(f).connect(g).connect(master); s.start();
  return { level(v) { f.frequency.value = 400 + v * 1500; }, stop() { try { s.stop(); } catch { /* že ustavljen */ } } };
}
/** Odziv na igralčevo dejanje: na telefonu ob TV-ju se sliši tudi, ko je ostalo tiho. */
export const own = { play: (name, gain, rate) => play(name, gain, rate, mine()), tone: (freq, dur, o) => tone(freq, dur, { ...o, ok: mine() }) };
