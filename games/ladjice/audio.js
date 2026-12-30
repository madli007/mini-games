/* =====================================================================
   POTAPLJANJE LADJIC — audio.js: učinki (AI posnetek iz sounds/, brez njega WebAudio sinteza), glasba dvoboja in morje v ozadju, stikali za zvok in glasbo.
   Zvoki gumbov, odštevanja in začetka poteze so vedno iz sinteze. Glasba in morje rezerve nimata: brez datoteke je tišina kot prej.
   ===================================================================== */

import * as S from '../../shared/storage.js';
import { createSkladbe, naloziIz } from '../../shared/glasba.js';
import { POSNETKI } from './sounds/index.js';

const MAPA = new URL('./sounds/', import.meta.url);
/** Glasnost posnetih učinkov v dB (v datotekah so izenačeni), izmerjena proti dosedanji sintezi (največ 4 dB glasneje, torpedo je bil prej skoraj neslišen). */
const DB = { hit: 0, sink: 0, emp: -3, ping: -3, splash: -4, meteor: -4, decoy: -4, win: -6, lose: -8, shot: -6, shield: -7, repair: -7, crate: -8, torpedo: -8, whistle: -12 };
/** Pogosta zvoka se ne ponavljata na las enako. */
const NIHA = new Set(['shot', 'splash', 'hit', 'whistle']);
/** Kaj igra v ozadju po delih igre: glasnost glasbe (0 = brez) in morja. */
const SCENE = { menu: [0, 0.25], place: [0.2, 0.14], play: [0.2, 0.12], konec: [0, 0.25] };   // glasba ~12 dB pod zadetkom, morje še 4 dB nižje

let ac = null, master = null, skladba = null, morje = null, nalagam = false;
let muted = !!S.load('ladjice:mute', false), glasba = !!S.load('ladjice:glasba', true), scena = 'menu';
const buf = new Map();                                // id → AudioBuffer ali null (ni se naložil)

export const isMuted = () => muted;
export const isGlasba = () => glasba;
export function setMuted(v) {
  muted = !!v;
  S.save('ladjice:mute', muted);
  if (master) master.gain.value = muted ? 0 : 0.5;
  ozadje(); naloziUcinke();
}
/** Stikalo glasbe (morje spada k zvoku in ga izklopi setMuted). */
export function setGlasba(v) { glasba = !!v; S.save('ladjice:glasba', glasba); ozadje(); }
/** Del igre: 'menu' | 'place' | 'play' | 'konec'. Velja tudi pred prvim dotikom. */
export function setScena(s) { if (s !== scena && SCENE[s]) { scena = s; ozadje(); } }

function ozadje() {
  if (!skladba) return;
  const [g, m] = SCENE[scena];
  skladba.vklopi(glasba && !muted); morje.vklopi(!muted);
  if (g) skladba.igraj('dvoboj', { glasnost: g }); else skladba.ustavi();
  morje.igraj('morje', { glasnost: m });
}

/** Ustvari AudioContext ob prvi interakciji; zOzadjem: false = brez glasbe, morja in posnetkov (stran za poslušanje). */
export function unlockAudio({ zOzadjem = true } = {}) {
  try {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ac.destination);
      if (zOzadjem) {
        const o = { ac, izhod: ac.destination, seznam: POSNETKI, mapa: MAPA };
        skladba = createSkladbe(o); morje = createSkladbe(o);
        ozadje(); naloziUcinke();
      }
    }
    if (ac.state === 'suspended') ac.resume();
  } catch { /* brez zvoka */ }
}

/** Učinki se naložijo eden za drugim po prvem dotiku; dokler posnetka ni, igra sinteza. */
async function naloziUcinke() {
  if (!ac || muted || nalagam) return;
  nalagam = true;
  const nalozi = naloziIz(ac, POSNETKI, MAPA);
  for (const id of Object.keys(POSNETKI)) if (!POSNETKI[id].zanka && !buf.has(id)) buf.set(id, await nalozi(id).catch(() => null));
  nalagam = false;
}

function posnetek(id, b) {
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = b; g.gain.value = 10 ** ((DB[id] ?? -6) / 20);
  if (NIHA.has(id)) s.playbackRate.value = 0.94 + Math.random() * 0.12;
  s.connect(g).connect(master); s.start(); s.onended = () => g.disconnect();
}

/* ------------------------------------------------------------ sinteza (rezerva) */

function noiseBuffer(sec = 1) {
  const len = Math.floor(ac.sampleRate * sec);
  const b = ac.createBuffer(1, len, ac.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
let NOISE = null;

function env(g, t, a, peak, dur) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}

function tone({ type = 'sine', f0 = 440, f1 = null, dur = 0.2, vol = 0.3, delay = 0, a = 0.005 }) {
  const t = ac.currentTime + delay;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, t, a, vol, dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise({ dur = 0.3, vol = 0.3, type = 'lowpass', f0 = 1000, f1 = null, q = 1, delay = 0, a = 0.005 }) {
  if (!NOISE) NOISE = noiseBuffer(2);
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = NOISE;
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, t, a, vol, dur);
  s.connect(f).connect(g).connect(master);
  s.start(t, Math.random());
  s.stop(t + dur + 0.05);
}

const SOUNDS = {
  shot() { noise({ dur: 0.18, vol: 0.35, type: 'bandpass', f0: 2400, f1: 500, q: 0.8 }); tone({ type: 'triangle', f0: 180, f1: 60, dur: 0.15, vol: 0.25 }); },
  whistle() { tone({ type: 'sine', f0: 1600, f1: 700, dur: 0.38, vol: 0.06 }); },
  splash() { noise({ dur: 0.55, vol: 0.4, type: 'lowpass', f0: 3000, f1: 300, q: 0.6, a: 0.01 }); tone({ type: 'sine', f0: 500, f1: 120, dur: 0.25, vol: 0.08, delay: 0.03 }); },
  hit() { noise({ dur: 0.7, vol: 0.6, type: 'lowpass', f0: 1800, f1: 120, q: 0.9 }); tone({ type: 'sawtooth', f0: 110, f1: 35, dur: 0.5, vol: 0.35 }); },
  sink() {
    noise({ dur: 1.6, vol: 0.55, type: 'lowpass', f0: 900, f1: 60, q: 1.2, a: 0.02 });
    tone({ type: 'sawtooth', f0: 90, f1: 28, dur: 1.4, vol: 0.3 });
    for (let k = 0; k < 7; k++) tone({ type: 'sine', f0: 300 + Math.random() * 500, f1: 900 + Math.random() * 400, dur: 0.07, vol: 0.06, delay: 0.5 + k * 0.13 });
  },
  ping() { tone({ type: 'sine', f0: 1320, dur: 0.9, vol: 0.18, a: 0.002 }); tone({ type: 'sine', f0: 1320, dur: 0.6, vol: 0.05, delay: 0.32 }); },
  emp() {
    const t = ac.currentTime;
    const o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain();
    o.type = 'sawtooth'; o.frequency.value = 70;
    l.frequency.value = 22; lg.gain.value = 40;
    l.connect(lg).connect(o.frequency);
    env(g, t, 0.02, 0.22, 0.9);
    o.connect(g).connect(master);
    o.start(t); l.start(t); o.stop(t + 1); l.stop(t + 1);
    noise({ dur: 0.9, vol: 0.12, type: 'highpass', f0: 4000, q: 0.5 });
  },
  repair() { SOUNDS.shield(); },
  shield() { tone({ type: 'square', f0: 1800, f1: 2600, dur: 0.12, vol: 0.08 }); tone({ type: 'sine', f0: 900, dur: 0.3, vol: 0.12, delay: 0.05 }); },
  crate() { [660, 880, 1100, 1320].forEach((f, i) => tone({ type: 'triangle', f0: f, dur: 0.12, vol: 0.12, delay: i * 0.07 })); },
  decoy() { tone({ type: 'square', f0: 500, f1: 180, dur: 0.35, vol: 0.1 }); noise({ dur: 0.2, vol: 0.2, type: 'highpass', f0: 2500 }); },
  click() { tone({ type: 'square', f0: 700, dur: 0.04, vol: 0.05 }); },
  turn() { tone({ type: 'sine', f0: 880, dur: 0.12, vol: 0.12 }); tone({ type: 'sine', f0: 1320, dur: 0.18, vol: 0.12, delay: 0.1 }); },
  tick() { tone({ type: 'square', f0: 1000, dur: 0.03, vol: 0.04 }); },
  torpedo() { noise({ dur: 0.8, vol: 0.25, type: 'bandpass', f0: 400, f1: 1600, q: 3 }); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone({ type: 'triangle', f0: f, dur: 0.25, vol: 0.14, delay: i * 0.1 })); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone({ type: 'triangle', f0: f, dur: 0.3, vol: 0.12, delay: i * 0.15 })); },
  meteor() { tone({ type: 'sine', f0: 2200, f1: 200, dur: 0.7, vol: 0.12 }); },
  pop() { tone({ type: 'sine', f0: 400, f1: 900, dur: 0.08, vol: 0.12 }); },
};

export const IMENA = Object.keys(SOUNDS);
/** Kaj je naloženo in kaj igra v ozadju (preverjanje v brskalniku). */
export const stanjeZvoka = () => ({ scena, glasba: skladba?.igra || null, morje: morje?.igra || null, ucinkov: [...buf.values()].filter(Boolean).length });

/** Predvajaj zvok (tiho, če ni AudioContexta ali je utišano); sinteza: true vsili zvok iz kode. */
export function sfx(name, { sinteza = false } = {}) {
  if (muted || !ac || ac.state !== 'running') return;
  try { const b = !sinteza && buf.get(name); if (b) posnetek(name, b); else SOUNDS[name]?.(); } catch { /* ignore */ }
}
