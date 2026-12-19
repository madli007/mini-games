/* =====================================================================
   JAMAR — lastne melodije in zvočni učinki (FM sintetizator shared/retro/fm.js).
   Zapis not: 'A4.2 C5 -.3' = nota.osminke (1 se izpusti), '-' premor.
   ===================================================================== */
import * as FM from '../../shared/retro/fm.js';

export const { unlock, setMuted, stopSong, songName, ready } = FM;
const L = (...parts) => parts.join(' ').trim().split(/\s+/).map(w => { const m = /^(-|[A-G][#b]?\d)(?:\.(\d+))?$/.exec(w); if (!m) throw new Error('nota ' + w); return [m[1] === '-' ? null : m[1], +(m[2] || 1)]; });
const x = (s, n) => Array(n).fill(s).join(' ');
/** Bas: korenski toni, vsak po 8 osmink v vzorcu 1-.-5-1 … */
const walk = list => list.map(([a, b]) => `${a}.2 ${a} ${b}.2 ${a} ${b}.2`).join(' ');

export const SONGS = {
  naslov: { bpm: 112, loop: true, vol: 0.26, tracks: [
    { ins: 'trobenta', vol: 0.8, notes: L('D4.2 F4 G4.2 A4.3 G4.2 F4 D4.5', 'D4.2 F4 G4.2 A4.3 C5.2 A4 G4.5', 'F4.2 G4 A4.2 C5.3 D5.2 C5 A4.5', 'G4.2 F4 D4.2 C4.3 D4.8') },
    { ins: 'bas', notes: L(walk([['D2', 'A2'], ['D2', 'A2'], ['D2', 'A2'], ['G2', 'D2'], ['F2', 'C2'], ['F2', 'C2'], ['G2', 'D2'], ['D2', 'A2']])) },
    { ins: 'marimba', vol: 0.5, notes: L(x('- D5 - F5 - A5 - F5', 4), x('- C5 - F5 - A5 - F5', 2), '- D5 - G5 - B5 - G5', '- D5 - F5 - A5 - F5') },
  ], drums: 'T..TK.T.T..TS.T.' },
  gozd: { bpm: 138, loop: true, vol: 0.24, tracks: [
    { ins: 'pihala', vol: 0.75, notes: L('G4 A4 B4.2 D5.2 B4.2', 'A4 B4 A4 G4 E4.4', 'G4 A4 B4.2 E5.2 D5.2', 'B4 D5 A4.2 -.4', 'C5.2 B4 A4 B4.2 G4.2', 'E4 G4 A4.2 B4.4', 'C5 B4 A4 G4 A4.2 E4.2', 'G4.4 -.4',
      'D5.2 E5 D5 B4.2 G4.2', 'A4 B4 D5.2 B4.4', 'E5.2 D5 B4 A4.2 G4.2', 'A4.6 -.2', 'C5 C5 B4 A4 G4.2 E4.2', 'D4 E4 G4.2 A4.4', 'B4 A4 G4 E4 D4.2 F#4.2', 'G4.4 -.4') },
    { ins: 'bas', notes: L(walk([['G2', 'D3'], ['E2', 'B2'], ['G2', 'D3'], ['D2', 'A2'], ['C2', 'G2'], ['E2', 'B2'], ['A2', 'E2'], ['G2', 'D3'], ['G2', 'D3'], ['G2', 'D3'], ['C2', 'G2'], ['D2', 'A2'], ['C2', 'G2'], ['E2', 'B2'], ['D2', 'A2'], ['G2', 'D3']])) },
    { ins: 'marimba', vol: 0.42, notes: L(x('- B4 - D5 - B4 - D5', 1), '- B4 - E5 - B4 - E5', '- B4 - D5 - B4 - D5', '- A4 - D5 - A4 - D5', '- C5 - E5 - C5 - E5', '- B4 - E5 - B4 - E5', '- C5 - E5 - C5 - E5', '- B4 - D5 - B4 - D5',
      '- B4 - D5 - B4 - D5', '- B4 - D5 - B4 - D5', '- C5 - E5 - C5 - E5', '- A4 - D5 - A4 - D5', '- C5 - E5 - C5 - E5', '- B4 - E5 - B4 - E5', '- A4 - D5 - A4 - D5', '- B4 - D5 - B4 - D5') },
  ], drums: 'K.H.S.HH' },
  jama: { bpm: 96, loop: true, vol: 0.24, echo: 0.55, tracks: [
    { ins: 'zvoncek', vol: 0.7, notes: L('E5.2 -.2 B4.2 C5.2', 'A4.4 -.4', 'E5.2 F#5.2 G5.2 B4.2', 'C5.4 B4.4', 'D5.2 -.2 A4.2 B4.2', 'G4.4 -.4', 'F#4.2 A4.2 C5.2 B4.2', 'E4.6 -.2') },
    { ins: 'godala', vol: 0.4, notes: L('E3.8 A3.8 E3.8 C4.8 D4.8 G3.8 B3.8 E3.8') },
    { ins: 'bas', vol: 0.9, notes: L(['E2', 'A1', 'E2', 'C2', 'D2', 'G1', 'B1', 'E2'].map(n => `${n}.3 - ${n}.2 -.2`).join(' ')) },
  ], drums: 'T.....T...H.....' },
  sef: { bpm: 152, loop: true, vol: 0.26, tracks: [
    { ins: 'trobenta', vol: 0.72, notes: L('A4.2 A4 C5 B4.2 G#4.2', 'A4 - E4 - A4 B4 C5.2', 'D5.2 D5 F5 E5.2 C5.2', 'B4 C5 B4 G#4 E4.4', 'F4.2 A4 C5 F5.2 E5.2', 'D5 C5 B4 A4 G#4.4', 'A4 C5 E5 A5 G#5.2 E5.2', 'A4.4 -.4') },
    { ins: 'bas', notes: L(['A1', 'A1', 'D2', 'E2', 'F2', 'E2', 'E2', 'A1'].map(n => x(`${n} ${n}`, 4)).join(' ')) },
    { ins: 'godala', vol: 0.3, notes: L('A3.8 A3.8 D4.8 G#3.8 F3.8 G#3.8 E3.8 A3.8') },
  ], drums: 'K.KHS.KH' },
  led: { bpm: 120, loop: true, vol: 0.24, echo: 0.4, tracks: [
    { ins: 'zvoncek', vol: 0.75, notes: L('A5.2 E5 A5 B5.2 C6.2', 'B5 A5 G5 E5 D5.4', 'F5.2 A5 G5 E5.2 C5.2', 'D5 E5 G5.2 A5.4', 'A5.2 C6 B5 G5.2 E5.2', 'F5 G5 A5 F5 E5.4', 'D5 F5 A5 G5 E5 D5 C5 B4', 'A4.4 -.4') },
    { ins: 'pihala', vol: 0.4, notes: L('-.4 C5.2 E5.2', 'G4.8', '-.4 A4.2 C5.2', 'B4.8', '-.4 E5.2 C5.2', 'A4.8', 'F4.4 G4.4', 'A4.8') },
    { ins: 'bas', vol: 0.85, notes: L(walk([['A2', 'E2'], ['G2', 'D2'], ['F2', 'C2'], ['G2', 'D2'], ['A2', 'E2'], ['F2', 'C2'], ['D2', 'A2'], ['A2', 'E2']])) },
  ], drums: 'K.H.S.H.' },
  vulkan: { bpm: 144, loop: true, vol: 0.25, tracks: [
    { ins: 'trobenta', vol: 0.68, notes: L('D4.3 D4 F4.2 E4.2', 'D4 C4 D4.2 A3.4', 'F4.3 F4 G4.2 A4.2', 'A#4 A4 G4 F4 E4.4', 'D5.3 C5 A#4.2 A4.2', 'G4 A4 A#4.2 A4.4', 'F4 E4 D4 F4 E4.2 C4.2', 'D4.6 -.2') },
    { ins: 'bas', notes: L(['D2', 'D2', 'F2', 'E2', 'A#1', 'G1', 'A1', 'D2'].map(n => x(`${n} ${n}`, 4)).join(' ')) },
    { ins: 'marimba', vol: 0.42, notes: L(x('- A4 D5 - A4 - F4 A4', 2), '- A4 C5 - A4 - F4 A4', '- G4 A#4 - E5 - A#4 G4', '- F4 A#4 - D5 - A#4 F4', '- D5 G4 - A#4 - G4 D5', '- E5 C#5 - A4 - C#5 E5', '- A4 D5 - F5 - D5 A4') },
  ], drums: 'K.TKS.TT' },
  brlog: { bpm: 108, loop: true, vol: 0.25, echo: 0.45, tracks: [
    { ins: 'godala', vol: 0.45, notes: L('C3.8 C3.8 G#2.8 G2.8 C3.8 F3.8 G#2.4 G2.4 C3.8') },
    { ins: 'trobenta', vol: 0.6, notes: L('-.4 C4 D#4 F#4.2', 'G4.6 -.2', '-.4 C4 D#4 G#4.2', 'G4.4 F#4.2 D#4.2', 'C5.3 B4 G4.2 D#4.2', 'F4 G4 F4 D#4 C4.4', 'G#4.2 F4.2 G4.2 B3.2', 'C4.6 -.2') },
    { ins: 'bas', vol: 0.95, notes: L(['C2', 'C2', 'G#1', 'G1', 'C2', 'F1', 'G1', 'C2'].map(n => `${n}.3 ${n} - ${n} -.2`).join(' ')) },
  ], drums: 'K..T..K.T.K.S...' },
  finale: { bpm: 132, loop: true, vol: 0.27, tracks: [
    { ins: 'trobenta', vol: 0.75, notes: L('G4.2 C5.2 E5.2 G5.2', 'F5 E5 D5 C5 D5.4', 'E5.2 G5.2 C6.2 B5 A5', 'G5.6 -.2', 'A5.2 G5 F5 E5.2 C5.2', 'D5 E5 F5 D5 G5.4', 'E5 D5 C5 B4 C5.2 D5.2', 'C5.6 -.2') },
    { ins: 'marimba', vol: 0.5, notes: L('- E5 - G5 - E5 - G5', '- F5 - A5 - F5 - A5', '- E5 - G5 - E5 - G5', '- D5 - G5 - D5 - G5', '- F5 - A5 - F5 - A5', '- D5 - F5 - G5 - B5', '- E5 - A5 - F5 - B5', '- E5 - G5 - C6 -.2') },
    { ins: 'bas', notes: L(walk([['C2', 'G2'], ['F2', 'C2'], ['C2', 'G2'], ['G2', 'D2'], ['F2', 'C2'], ['G2', 'D2'], ['A2', 'G2'], ['C2', 'G2']])) },
  ], drums: 'K.H.S.HH' },
  bonus: { bpm: 168, loop: true, vol: 0.24, tracks: [
    { ins: 'marimba', vol: 1, notes: L('C5 E5 G5 E5 C6 G5 E5 G5', 'D5 F5 A5 F5 D6 A5 F5 A5', 'E5 G5 B5 G5 E6 B5 G5 B5', 'F5 A5 G5 E5 D5 G4 A4 B4') },
    { ins: 'bas', notes: L('C2 - G2 - C2 - G2 -', 'D2 - A2 - D2 - A2 -', 'E2 - B2 - E2 - B2 -', 'F2 - C2 - G2 - G2 -') },
  ], drums: 'K.S.KKS.' },
  stetje: { bpm: 132, loop: false, vol: 0.26, tracks: [
    { ins: 'trobenta', vol: 0.8, notes: L('G4 C5 E5 G5.2 E5 G5.4 -.2 A5.2 G5.2 E5.2 C5.2 D5.2 E5 D5 C5.6') },
    { ins: 'bas', notes: L('C2.4 E2.4 G2.4 F2.4 A2.2 G2.4 G2 - C2.6') },
  ], drums: 'K.S.' },
  konec: { bpm: 84, loop: false, vol: 0.28, tracks: [
    { ins: 'pihala', notes: L('A4.2 G4.2 E4.3 D4 C4.2 D4.2 A3.6') },
    { ins: 'bas', notes: L('A2.4 E2.4 F2.4 A1.6') },
  ] },
};
export function playSong(name, o) { if (SONGS[name]) FM.playSong(name, SONGS[name], o); }
/** Nadaljuj melodijo le, če še ne teče. */
export function ensureSong(name, o) { if (songName() !== name) playSong(name, o); }

const n = FM.note, t = d => FM.now() + d;
const seq = (ins, list, step, o = {}) => list.forEach((k, i) => n({ ins, n: FM.nm(k), at: t(i * step), dur: step * 0.9, vol: 0.35, ...o }));
const FX = {
  click: () => n({ ins: 'marimba', f: 700, dur: 0.05, vol: 0.3 }),
  jump: () => n({ ins: 'pihala', f: 240, to: 520, dur: 0.12, vol: 0.2, a: 0.005, idx: 0.6 }),
  land: () => FM.drum('T', t(0), 0.16),
  swing: () => n({ noise: true, f: 700, to: 2600, dur: 0.1, vol: 0.22 }),
  hit: () => { FM.drum('K', t(0), 0.45); n({ noise: true, f: 900, dur: 0.06, vol: 0.4 }); n({ ins: 'marimba', f: 190, dur: 0.08, vol: 0.4, ratio: 1.4 }); },
  puff: () => { n({ noise: true, f: 1800, to: 300, dur: 0.22, vol: 0.3 }); n({ ins: 'marimba', f: 420, to: 900, dur: 0.14, vol: 0.22, at: t(0.04) }); },
  food: (c = 1) => { const b = 72 + [0, 2, 4, 5, 7, 9, 11, 12][Math.min(8, c) - 1]; n({ ins: 'zvoncek', n: b, dur: 0.07, vol: 0.28, d: 0.1 }); n({ ins: 'zvoncek', n: b + 7, dur: 0.09, vol: 0.24, at: t(0.05), d: 0.12 }); },
  quota: () => { seq('trobenta', ['C5', 'E5', 'G5', 'C6'], 0.09); n({ ins: 'trobenta', n: 79, at: t(0.36), dur: 0.4, vol: 0.3 }); },
  secret: () => seq('zvoncek', ['E5', 'G5', 'B5', 'D6', 'G6'], 0.08, { echo: 0.5 }),
  letter: () => seq('zvoncek', ['A5', 'C#6', 'E6'], 0.06),
  letters: () => seq('trobenta', ['A4', 'C#5', 'E5', 'A5', 'E5', 'A5'], 0.1),
  life: () => seq('marimba', ['G5', 'E5', 'G5', 'C6', 'E6'], 0.08),
  item: () => seq('pihala', ['D5', 'F#5', 'A5'], 0.07, { vol: 0.28 }),
  cp: () => seq('marimba', ['G4', 'D5', 'G5'], 0.09, { echo: 0.4 }),
  hurt: () => { n({ ins: 'trobenta', f: 420, to: 140, dur: 0.24, vol: 0.4, idx: 4 }); n({ noise: true, f: 600, dur: 0.1, vol: 0.3 }); },
  die: () => { n({ ins: 'trobenta', f: 500, to: 70, dur: 0.8, vol: 0.4, idx: 3, vib: 14 }); FM.drum('K', t(0.75), 0.5); },
  clank: () => n({ ins: 'zvoncek', f: 1250, dur: 0.08, vol: 0.32, ratio: 2.76, idx: 4 }),
  crack: () => { n({ noise: true, f: 1200, dur: 0.1, vol: 0.45 }); FM.drum('T', t(0), 0.4); },
  smash: () => { n({ noise: true, f: 900, to: 160, dur: 0.4, vol: 0.55 }); FM.drum('K', t(0), 0.6); FM.drum('K', t(0.09), 0.4); },
  quake: () => { n({ noise: true, f: 220, to: 60, dur: 0.6, vol: 0.8 }); FM.drum('K', t(0), 0.7); },
  snort: () => n({ ins: 'bas', f: 120, to: 84, dur: 0.16, vol: 0.3, idx: 5 }),
  warn: () => n({ ins: 'trobenta', f: 170, to: 240, dur: 0.22, vol: 0.28, idx: 4 }),
  roar: () => { n({ ins: 'bas', f: 92, to: 60, dur: 0.75, vol: 0.6, idx: 7, vib: 18 }); n({ noise: true, f: 420, dur: 0.6, vol: 0.4 }); },
  squeak: () => n({ ins: 'pihala', f: 1600, to: 2300, dur: 0.07, vol: 0.13 }),
  splash: () => n({ noise: true, f: 1500, to: 400, dur: 0.28, vol: 0.28 }),
  crystal: () => seq('zvoncek', ['E6', 'B6', 'E7'], 0.07, { echo: 0.6, vol: 0.22 }),
  throw: () => n({ noise: true, f: 1500, to: 3000, dur: 0.07, vol: 0.2 }),
  shake: () => n({ noise: true, f: 420, dur: 0.14, vol: 0.2 }),
  locked: () => n({ ins: 'bas', f: 110, dur: 0.18, vol: 0.35 }),
  pogo: (k = 1) => n({ ins: 'marimba', f: 260 + Math.min(8, k) * 60, to: 560 + Math.min(8, k) * 80, dur: 0.1, vol: 0.35 }),
  buzz: () => n({ ins: 'trobenta', f: 230, dur: 0.5, vol: 0.12, vib: 30, idx: 5 }),
  tick: () => n({ ins: 'marimba', f: 880, dur: 0.03, vol: 0.15 }),
  boss: () => { FM.drum('K', t(0), 0.6); FM.drum('K', t(0.2), 0.6); n({ ins: 'trobenta', n: 45, at: t(0.4), dur: 0.5, vol: 0.45, idx: 4 }); },
  bossHit: () => { FM.drum('K', t(0), 0.6); n({ ins: 'trobenta', f: 320, to: 120, dur: 0.22, vol: 0.4, idx: 5 }); },
  ice: () => { seq('zvoncek', ['E7', 'C7', 'A6', 'F6'], 0.035, { vol: 0.26, echo: 0.3 }); n({ noise: true, f: 4200, to: 1200, dur: 0.16, vol: 0.3 }); },
  bubble: () => n({ ins: 'pihala', f: 320, to: 760, dur: 0.07, vol: 0.14 }),
  geyser: () => n({ noise: true, f: 500, to: 2600, dur: 0.5, vol: 0.34 }),
  rumble: () => { n({ noise: true, f: 120, to: 220, dur: 1.1, vol: 0.7 }); n({ ins: 'bas', f: 55, to: 82, dur: 1, vol: 0.5, idx: 5 }); },
  growl: () => n({ ins: 'bas', f: 130, to: 74, dur: 0.35, vol: 0.4, idx: 6, vib: 20 }),
  spit: () => { n({ noise: true, f: 2200, to: 500, dur: 0.16, vol: 0.28 }); n({ ins: 'trobenta', f: 300, to: 160, dur: 0.12, vol: 0.2, idx: 3 }); },
  flap: () => { n({ noise: true, f: 500, to: 260, dur: 0.12, vol: 0.3 }); n({ noise: true, f: 600, to: 300, dur: 0.12, vol: 0.3, at: t(0.16) }); },
  breath: () => seq('marimba', ['C6', 'G5', 'C6', 'G5'], 0.11, { vol: 0.3 }),
  buy: () => seq('marimba', ['E5', 'G5', 'B5', 'E6'], 0.07),
  win: () => seq('trobenta', ['C5', 'C5', 'C5', 'E5', 'G5', 'E5', 'G5', 'C6'], 0.1),
};
export function sfx(name, a) { if (ready()) FX[name]?.(a); }
export const FX_NAMES = Object.keys(FX);

const MAP = {
  jump: 'jump', grab: 'tick', swing: 'swing', swingDown: 'swing', throw: 'throw', hit: 'hit', clank: 'clank', quota: 'quota', item: 'item', letter: 'letter', letters: 'letters', life: 'life', secret: 'secret', cp: 'cp',
  hurt: 'hurt', shell: 'clank', die: 'die', locked: 'locked', boss: 'boss', bossWarn: 'warn', charge: 'snort', bossHop: 'jump', quake: 'quake', bossThrow: 'throw', roar: 'roar', bossHit: 'bossHit', bossDown: 'win', snort: 'snort',
  dive: 'splash', slam: 'land', mount: 'flap', dismount: 'flap', crash: 'smash', breath: 'breath', ice: 'ice', lavaRise: 'rumble', chase: 'roar', step: 'land', bubble: 'bubble', geyser: 'geyser', rain: 'secret', growl: 'growl',
  throwSnow: 'throw', spit: 'spit', bite: 'smash', rage: 'roar', crumble: 'crack', warn: 'warn', thud: 'crack', aim: 'squeak', squeak: 'squeak', splash: 'splash', plop: 'splash', shake: 'shake', crack: 'crack', smash: 'smash', hive: 'buzz', crystal: 'crystal', reveal: 'letter', slip: 'splash', break: 'crack', bump: 'land',
};
/** Zvok dogodka simulacije. */
export function onEvent(e) {
  if (e.t === 'kill') { sfx('hit'); sfx('puff'); } else if (e.t === 'food') sfx('food', e.combo); else if (e.t === 'pogo') sfx('pogo', e.n); else if (e.t === 'land') { if (e.v > 200) sfx('land'); } else if (MAP[e.t]) sfx(MAP[e.t]);
}
