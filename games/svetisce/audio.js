/* =====================================================================
   POT V SVETIŠČE — zvok: lastne melodije (pentatonika) in zvočni učinki. Sintetizator SID je v
   shared/retro/sid.js (pulz, trikotnik, šum, ADSR). Ne posnema nobene igre.
   ===================================================================== */
import * as SID from '../../shared/retro/sid.js';

const { note } = SID;
export const unlock = SID.unlock, setMuted = SID.setMuted, isMuted = SID.isMuted, stopSong = SID.stopSong, songName = SID.songName;

/* ------------------------------------------------------------ melodije (lastne) */
// zapis: [nota ali null, dolžina v osminkah]
const SONGS = {
  title: {
    bpm: 128, loop: true,
    lead: [['E5', 2], ['D5', 1], ['C5', 1], ['A4', 2], ['G4', 2], ['A4', 1], ['C5', 1], ['D5', 2], ['E5', 4],
           ['G5', 2], ['E5', 1], ['D5', 1], ['C5', 2], ['D5', 2], ['A4', 6], [null, 2],
           ['C5', 2], ['D5', 1], ['E5', 1], ['G5', 2], ['A5', 2], ['G5', 1], ['E5', 1], ['D5', 2], ['C5', 4],
           ['D5', 2], ['C5', 1], ['A4', 1], ['G4', 2], ['A4', 2], ['A4', 8]],
    bass: [['A2', 2], ['A2', 2], ['E3', 2], ['A2', 2], ['G2', 2], ['G2', 2], ['D3', 2], ['G2', 2],
           ['F2', 2], ['F2', 2], ['C3', 2], ['F2', 2], ['E2', 2], ['E2', 2], ['B2', 2], ['E2', 2]],
  },
  trial: {
    bpm: 112, loop: true, quiet: true,
    bass: [['A2', 2], [null, 1], ['A2', 1], ['E3', 2], [null, 2], ['G2', 2], [null, 1], ['G2', 1], ['D3', 2], [null, 2]],
    drum: [[1, 2], [0, 2], [1, 2], [0, 1], [1, 1]],
  },
  fanfare: { bpm: 160, lead: [['C5', 1], ['E5', 1], ['G5', 1], ['C6', 3], ['A5', 1], ['C6', 4]], bass: [['C3', 3], ['G3', 3], ['C3', 4]] },
  over: { bpm: 90, lead: [['A4', 2], ['G4', 2], ['E4', 2], ['D4', 2], ['C4', 2], ['D4', 1], ['C4', 1], ['A3', 6]], bass: [['A2', 8], ['F2', 4], ['E2', 4], ['A2', 6]] },
  round: { bpm: 140, lead: [['A4', 1], ['C5', 1], ['E5', 1], ['A5', 2], ['G5', 1], ['E5', 1], ['G5', 2], ['A5', 6]], bass: [['A2', 4], ['E3', 4], ['A2', 6]] },
};

export function playSong(name) { SID.playSong(name, SONGS[name]); }

/* ------------------------------------------------------------ zvočni učinki */
let lastSfx = {};
export function sfx(name) {
  if (!SID.ready()) return;
  const now = SID.now();
  if (lastSfx[name] && now - lastSfx[name] < 0.05) return;
  lastSfx[name] = now;
  switch (name) {
    case 'jump': note({ wave: 'pulse', pw: 0.125, f: 260, to: 720, dur: 0.12, d: 0.1, s: 0.3, vol: 0.35 }); break;
    case 'step': note({ wave: 'noise', f: 3500, dur: 0.01, a: 0.001, d: 0.02, s: 0, r: 0.01, vol: 0.12 }); break;
    case 'land': note({ wave: 'noise', f: 1200, dur: 0.02, a: 0.001, d: 0.04, s: 0, vol: 0.2 }); break;
    case 'climb': note({ wave: 'tri', f: 330, to: 440, dur: 0.06, vol: 0.2 }); break;
    case 'throw': note({ wave: 'noise', f: 4000, to: 900, dur: 0.25, a: 0.02, d: 0.2, s: 0.2, vol: 0.25 }); break;
    case 'dodge': note({ wave: 'pulse', pw: 0.5, n: 88, dur: 0.04, d: 0.03, s: 0.2, vol: 0.15 }); break;
    case 'pebble': note({ wave: 'noise', f: 1800, dur: 0.08, d: 0.06, s: 0.1, vol: 0.25 }); break;
    case 'boulder': case 'thud': case 'rumble': note({ wave: 'noise', f: 400, to: 120, dur: 0.35, a: 0.01, d: 0.3, s: 0.2, vol: 0.5 }); note({ wave: 'tri', f: 70, to: 40, dur: 0.3, vol: 0.4 }); break;
    case 'grab': note({ wave: 'tri', f: 240, to: 420, dur: 0.08, vol: 0.35 }); note({ wave: 'noise', f: 2600, dur: 0.04, vol: 0.12 }); break;
    case 'fray': note({ wave: 'noise', f: 5200, to: 2600, dur: 0.12, vol: 0.25 }); note({ wave: 'pulse', pw: 0.25, f: 520, to: 380, dur: 0.12, vol: 0.2 }); break;
    case 'bat': [0, 0.07, 0.13].forEach((d, i) => note({ wave: 'pulse', pw: 0.125, f: 2900 - i * 250, to: 3500, dur: 0.035, at: SID.now() + d, vol: 0.13 })); break;
    case 'gaze': note({ wave: 'pulse', pw: 0.5, f: 150, to: 95, dur: 0.22, s: 0.5, vol: 0.25 }); break;
    case 'crack': note({ wave: 'noise', f: 5000, to: 800, dur: 0.18, a: 0.001, d: 0.15, s: 0.1, vol: 0.4 }); break;
    case 'bird': note({ wave: 'pulse', pw: 0.125, f: 1800, to: 2600, dur: 0.07, vol: 0.18 }); note({ wave: 'pulse', pw: 0.125, f: 2000, to: 2900, dur: 0.07, at: SID.now() + 0.1, vol: 0.18 }); break;
    case 'splash': case 'stone': note({ wave: 'noise', f: name === 'stone' ? 2200 : 900, to: 300, dur: 0.3, a: 0.005, d: 0.25, s: 0.2, vol: name === 'stone' ? 0.15 : 0.4 }); break;
    case 'spikes': case 'blade': note({ wave: 'pulse', pw: 0.125, f: 900, to: 1500, dur: 0.05, vol: 0.2 }); note({ wave: 'noise', f: 7000, dur: 0.04, vol: 0.15 }); break;
    case 'swoosh': note({ wave: 'noise', f: 600, to: 2400, dur: 0.3, a: 0.1, d: 0.2, s: 0.2, vol: 0.18 }); break;
    case 'plate-ok': note({ wave: 'tri', n: 81, dur: 0.1, vol: 0.4 }); note({ wave: 'tri', n: 88, dur: 0.12, at: SID.now() + 0.08, vol: 0.4 }); break;
    case 'plate-bad': note({ wave: 'pulse', pw: 0.5, f: 110, dur: 0.3, s: 0.8, vol: 0.4 }); break;
    case 'open': note({ wave: 'noise', f: 300, to: 150, dur: 0.6, a: 0.05, s: 0.5, vol: 0.3 }); break;
    case 'die': stopSong(); note({ wave: 'pulse', pw: 0.25, f: 660, to: 70, dur: 0.8, a: 0.005, d: 0.2, s: 0.7, r: 0.2, vol: 0.4 }); note({ wave: 'noise', f: 800, to: 100, dur: 0.6, vol: 0.2 }); break;
    case 'life': [72, 76, 79, 84].forEach((n, i) => note({ wave: 'pulse', pw: 0.25, n, dur: 0.07, at: SID.now() + i * 0.07, vol: 0.35 })); break;
    case 'go': note({ wave: 'pulse', pw: 0.5, n: 76, dur: 0.08, vol: 0.3 }); note({ wave: 'pulse', pw: 0.5, n: 83, dur: 0.12, at: SID.now() + 0.09, vol: 0.3 }); break;
    case 'click': note({ wave: 'pulse', pw: 0.5, n: 84, dur: 0.02, d: 0.02, s: 0, vol: 0.2 }); break;
    case 'tick': note({ wave: 'tri', n: 96, dur: 0.02, vol: 0.15 }); break;
  }
}

/** Zvok za dogodek teka/preizkušnje. */
export function onEvent(ev) {
  switch (ev.t) {
    case 'plate': sfx(ev.ok ? 'plate-ok' : 'plate-bad'); break;
    case 'clear': stopSong(); playSong('fanfare'); break;
    case 'round': stopSong(); playSong('round'); break;
    case 'over': stopSong(); playSong(ev.won ? 'fanfare' : 'over'); break;
    case 'go': sfx('go'); playSong('trial'); break;
    case 'die': sfx('die'); break;
    default: sfx(ev.t);
  }
}
