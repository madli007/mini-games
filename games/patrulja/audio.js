/* =====================================================================
   LETALSKA PATRULJA — zvok v slogu SID (sintetizator: shared/retro/sid.js).
   Lastne melodije: naslovna, tiha koračnica med nivojem, šef, pristanek, konec igre.
   Zvoki: strel, zadetek, eksplozija majhna/velika, salto (vzpenjajoč ton), značka, opozorilo, motor.
   Ne posnema melodij nobene obstoječe igre.
   ===================================================================== */
import * as SID from '../../shared/retro/sid.js';

const { note } = SID;
export const unlock = SID.unlock, setMuted = SID.setMuted, isMuted = SID.isMuted, stopSong = SID.stopSong, songName = SID.songName;

// zapis: [nota ali null, dolžina v osminkah]
const SONGS = {
  title: {
    bpm: 132, loop: true, leadPw: 0.5,
    lead: [['G4', 2], ['C5', 1], ['C5', 1], ['E5', 2], ['G5', 2], ['F5', 1], ['E5', 1], ['D5', 2], ['C5', 4],
           ['A4', 2], ['D5', 1], ['D5', 1], ['F5', 2], ['A5', 2], ['G5', 1], ['F5', 1], ['E5', 2], ['D5', 4],
           ['E5', 2], ['G5', 1], ['E5', 1], ['C5', 2], ['E5', 2], ['D5', 1], ['C5', 1], ['B4', 2], ['G4', 2],
           ['C5', 1], ['D5', 1], ['E5', 1], ['F5', 1], ['G5', 2], ['B4', 2], ['C5', 6], [null, 2]],
    bass: [['C3', 2], ['G2', 2], ['C3', 2], ['G2', 2], ['D3', 2], ['A2', 2], ['D3', 2], ['A2', 2],
           ['C3', 2], ['G2', 2], ['A2', 2], ['E2', 2], ['F2', 2], ['G2', 2], ['C3', 4]],
    drum: [[1, 2], [0, 2], [1, 1], [1, 1], [0, 2]],
  },
  march: {
    bpm: 120, loop: true, quiet: true, vol: 0.12,
    bass: [['C3', 1], [null, 1], ['G2', 1], [null, 1], ['C3', 1], [null, 1], ['G2', 1], ['G2', 1],
           ['A2', 1], [null, 1], ['E2', 1], [null, 1], ['F2', 1], [null, 1], ['G2', 1], [null, 1]],
    drum: [[1, 1], [0, 1], [0, 1], [0, 1], [1, 1], [0, 1], [1, 1], [0, 1]],
  },
  boss: {
    bpm: 150, loop: true, vol: 0.2, leadPw: 0.125,
    lead: [['A4', 1], ['A4', 1], ['C5', 1], ['A4', 1], ['D#5', 2], ['D5', 2], ['A4', 1], ['A4', 1], ['C5', 1], ['A4', 1], ['G4', 2], ['G#4', 2]],
    bass: [['A2', 1], ['A2', 1], ['A3', 1], ['A2', 1], ['A2', 1], ['A2', 1], ['G#2', 2], ['A2', 1], ['A2', 1], ['A3', 1], ['A2', 1], ['E2', 2], ['F2', 2]],
    drum: [[1, 1], [0, 1], [1, 1], [0, 1]],
  },
  landing: { bpm: 150, lead: [['C5', 1], ['E5', 1], ['G5', 1], ['C6', 2], ['G5', 1], ['C6', 1], ['E6', 4], [null, 1], ['D6', 1], ['C6', 4]], bass: [['C3', 3], ['G3', 3], ['E3', 3], ['C3', 6]] },
  over: { bpm: 96, lead: [['E5', 2], ['D5', 2], ['C5', 2], ['A4', 2], ['G4', 2], ['A4', 1], ['G4', 1], ['E4', 6]], bass: [['C3', 8], ['F2', 4], ['G2', 4], ['C3', 6]] },
};

export function playSong(name) { SID.playSong(name, SONGS[name]); }

let last = {};
export function sfx(name) {
  if (!SID.ready()) return;
  const now = SID.now();
  const gap = name === 'shot' ? 0.09 : 0.04;
  if (last[name] && now - last[name] < gap) return;
  last[name] = now;
  switch (name) {
    case 'shot': note({ wave: 'pulse', pw: 0.125, f: 1400, to: 600, dur: 0.04, a: 0.001, d: 0.04, s: 0, r: 0.01, vol: 0.12 }); break;
    case 'dmg': note({ wave: 'noise', f: 5000, dur: 0.02, a: 0.001, d: 0.03, s: 0, vol: 0.18 }); break;
    case 'expl': note({ wave: 'noise', f: 2400, to: 300, dur: 0.22, a: 0.002, d: 0.2, s: 0.1, vol: 0.35 }); break;
    case 'big': note({ wave: 'noise', f: 900, to: 90, dur: 0.6, a: 0.005, d: 0.5, s: 0.3, r: 0.2, vol: 0.5 }); note({ wave: 'tri', f: 90, to: 35, dur: 0.5, vol: 0.4 }); break;
    case 'loop': note({ wave: 'pulse', pw: 0.25, f: 220, to: 880, dur: 0.6, a: 0.01, d: 0.3, s: 0.6, r: 0.2, vol: 0.3 }); note({ wave: 'tri', f: 110, to: 440, dur: 0.6, vol: 0.2 }); break;
    case 'badge': [76, 79, 84, 88].forEach((n, i) => note({ wave: 'pulse', pw: 0.5, n, dur: 0.06, at: now + i * 0.06, vol: 0.3 })); break;
    case 'badgeDrop': note({ wave: 'tri', n: 84, dur: 0.08, vol: 0.25 }); note({ wave: 'tri', n: 91, dur: 0.1, at: now + 0.09, vol: 0.25 }); break;
    case 'warn': [0, 0.16].forEach(d => note({ wave: 'pulse', pw: 0.5, n: 81, dur: 0.08, at: now + d, s: 0.8, vol: 0.28 })); break;
    case 'die': stopSong(); note({ wave: 'pulse', pw: 0.25, f: 880, to: 60, dur: 0.9, a: 0.005, d: 0.3, s: 0.7, r: 0.2, vol: 0.4 }); note({ wave: 'noise', f: 1200, to: 80, dur: 0.9, vol: 0.35 }); break;
    case 'escort': note({ wave: 'noise', f: 3000, to: 500, dur: 0.18, vol: 0.3 }); note({ wave: 'pulse', pw: 0.5, n: 64, dur: 0.1, vol: 0.2 }); break;
    case 'life': [72, 76, 79, 84, 88].forEach((n, i) => note({ wave: 'pulse', pw: 0.25, n, dur: 0.07, at: now + i * 0.07, vol: 0.35 })); break;
    case 'formation': note({ wave: 'tri', n: 88, dur: 0.05, vol: 0.25 }); note({ wave: 'tri', n: 93, dur: 0.08, at: now + 0.06, vol: 0.25 }); break;
    case 'go': note({ wave: 'pulse', pw: 0.5, n: 72, dur: 0.08, vol: 0.3 }); note({ wave: 'pulse', pw: 0.5, n: 79, dur: 0.14, at: now + 0.09, vol: 0.3 }); break;
    case 'alarm': for (let i = 0; i < 3; i++) note({ wave: 'pulse', pw: 0.5, f: 660, to: 440, dur: 0.18, at: now + i * 0.25, s: 0.9, vol: 0.3 }); break;
    case 'engine': note({ wave: 'pulse', pw: 0.125, f: 55, dur: 0.3, a: 0.05, d: 0.1, s: 0.8, r: 0.1, vol: 0.05 }); break;
    case 'click': note({ wave: 'pulse', pw: 0.5, n: 84, dur: 0.02, d: 0.02, s: 0, vol: 0.2 }); break;
  }
}

/** Zvok za dogodek simulacije. */
export function onEvent(ev) {
  switch (ev.t) {
    case 'shot': sfx('shot'); break;
    case 'dmg': sfx('dmg'); break;
    case 'kill': sfx(ev.big ? 'big' : 'expl'); break;
    case 'part': sfx('big'); break;
    case 'bossDown': sfx('big'); break;
    case 'hit': sfx('die'); break;
    case 'respawn': playSong(ev.boss ? 'boss' : 'march'); break;
    case 'loop': case 'badge': case 'badgeDrop': case 'warn': case 'escort': case 'life': case 'formation': sfx(ev.t); break;
    case 'go': sfx('go'); playSong('march'); break;
    case 'boss': sfx('alarm'); playSong('boss'); break;
    case 'bossEnd': stopSong(); break;
    case 'landing': stopSong(); playSong('landing'); break;
    case 'over': stopSong(); playSong(ev.won ? 'landing' : 'over'); break;
    // 2. del
    case 'rescue': case 'round': sfx('life'); break;
    case 'rescueDrop': sfx('badgeDrop'); break;
    case 'boltWarn': sfx('warn'); break;
    case 'bolt': sfx('big'); break;
    case 'spotted': sfx('alarm'); break;
    case 'ending': stopSong(); playSong('landing'); break;
  }
}
