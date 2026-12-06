/* =====================================================================
   KAMNITO KOLO — zvok v slogu SID (sintetizator: shared/retro/sid.js).
   Lastne melodije: naslovna, vesela vozna (tempo rahlo sledi hitrosti), jama (tiha, odmevna), šef,
   konec odseka, konec igre, zmaga. Zvoki: kotaljenje kolesa (ton po hitrosti, tiho), skok, pristanek,
   pljusk, padec, valeči kamen (bobnenje), opozorilo, bonus, sadež, življenje.
   Ne posnema melodij nobene obstoječe igre.
   ===================================================================== */
import * as SID from '../../shared/retro/sid.js';

const { note } = SID;
export const unlock = SID.unlock, setMuted = SID.setMuted, isMuted = SID.isMuted, stopSong = SID.stopSong, songName = SID.songName;

// zapis: [nota ali null, dolžina v osminkah]
const SONGS = {
  title: {
    bpm: 126, loop: true, leadPw: 0.5,
    lead: [['D5', 1], ['F5', 1], ['A5', 2], ['G5', 1], ['F5', 1], ['D5', 2], ['C5', 1], ['D5', 1], ['F5', 2], ['A4', 4],
           ['D5', 1], ['F5', 1], ['A5', 2], ['C6', 1], ['A5', 1], ['G5', 2], ['F5', 1], ['G5', 1], ['A5', 2], ['D5', 4],
           ['A#4', 2], ['D5', 1], ['F5', 1], ['A#5', 2], ['A5', 2], ['G5', 2], ['F5', 1], ['E5', 1], ['C5', 4],
           ['D5', 1], ['E5', 1], ['F5', 1], ['G5', 1], ['A5', 2], ['C5', 2], ['D5', 6], [null, 2]],
    bass: [['D3', 2], ['A2', 2], ['D3', 2], ['A2', 2], ['F2', 2], ['C3', 2], ['F2', 2], ['A2', 2],
           ['D3', 2], ['A2', 2], ['G2', 2], ['A2', 2], ['A#2', 2], ['F2', 2], ['A#2', 2], ['F2', 2],
           ['C3', 2], ['G2', 2], ['A2', 2], ['A2', 2], ['D3', 4]],
    drum: [[1, 2], [0, 1], [0, 1], [1, 1], [0, 1], [0, 2]],
  },
  ride: {
    bpm: 132, loop: true, vol: 0.16, leadPw: 0.25,
    lead: [['G4', 1], [null, 1], ['B4', 1], ['D5', 1], ['G5', 2], ['D5', 1], ['B4', 1], ['C5', 1], [null, 1], ['E5', 1], ['G5', 1], ['E5', 2], ['C5', 2],
           ['A4', 1], [null, 1], ['C5', 1], ['E5', 1], ['A5', 2], ['G5', 1], ['E5', 1], ['D5', 1], ['F#5', 1], ['A5', 1], ['F#5', 1], ['D5', 4]],
    bass: [['G2', 1], ['G3', 1], ['G2', 1], ['G3', 1], ['G2', 1], ['G3', 1], ['D3', 1], ['B2', 1], ['C3', 1], ['C4', 1], ['C3', 1], ['C4', 1], ['C3', 1], ['E3', 1], ['G3', 1], ['C3', 1],
           ['A2', 1], ['A3', 1], ['A2', 1], ['A3', 1], ['E3', 1], ['A2', 1], ['C3', 1], ['E3', 1], ['D3', 1], ['D4', 1], ['D3', 1], ['A2', 1], ['D3', 2], ['F#2', 2]],
    drum: [[1, 1], [0, 1], [1, 1], [0, 1]],
  },
  cave: {
    bpm: 84, loop: true, quiet: true, vol: 0.1, leadPw: 0.125,
    lead: [['E4', 3], [null, 1], ['G4', 2], ['F#4', 2], ['E4', 4], [null, 4], ['B3', 3], [null, 1], ['D4', 2], ['C4', 2], ['B3', 6], [null, 2]],
    bass: [['E2', 8], ['C2', 8], ['B1', 8], ['E2', 8]],
  },
  boss: {
    bpm: 152, loop: true, vol: 0.2, leadPw: 0.125,
    lead: [['E5', 1], ['E5', 1], ['G5', 1], ['E5', 1], ['A#5', 2], ['A5', 2], ['E5', 1], ['E5', 1], ['G5', 1], ['E5', 1], ['D5', 2], ['D#5', 2]],
    bass: [['E2', 1], ['E2', 1], ['E3', 1], ['E2', 1], ['E2', 1], ['E2', 1], ['D#2', 2], ['E2', 1], ['E2', 1], ['E3', 1], ['E2', 1], ['B1', 2], ['C2', 2]],
    drum: [[1, 1], [0, 1], [1, 1], [1, 1]],
  },
  ice: {
    bpm: 112, loop: true, vol: 0.14, leadPw: 0.125,
    lead: [['E5', 1], [null, 1], ['B5', 1], [null, 1], ['A5', 1], ['G5', 1], ['E5', 2], ['D5', 1], [null, 1], ['A5', 1], [null, 1], ['G5', 1], ['F#5', 1], ['D5', 2],
           ['C5', 1], ['E5', 1], ['G5', 1], ['C6', 1], ['B5', 2], ['G5', 2], ['A5', 1], ['F#5', 1], ['D5', 1], ['F#5', 1], ['E5', 4]],
    bass: [['E2', 2], ['B2', 2], ['E2', 2], ['B2', 2], ['D2', 2], ['A2', 2], ['D2', 2], ['A2', 2], ['C2', 2], ['G2', 2], ['C2', 2], ['G2', 2], ['D2', 2], ['A2', 2], ['E2', 4]],
    drum: [[1, 2], [0, 2]],
  },
  jungle: {
    bpm: 138, loop: true, vol: 0.16, leadPw: 0.3,
    lead: [['A4', 1], ['C5', 1], [null, 1], ['A4', 1], ['D5', 1], [null, 1], ['E5', 2], ['G5', 1], ['E5', 1], ['D5', 1], ['C5', 1], ['A4', 2], [null, 2],
           ['A4', 1], ['C5', 1], [null, 1], ['A4', 1], ['D5', 1], [null, 1], ['E5', 2], ['G5', 1], ['A5', 1], ['G5', 1], ['E5', 1], ['D5', 4]],
    bass: [['A2', 1], [null, 1], ['A2', 1], ['E3', 1], ['A2', 1], [null, 1], ['G2', 1], ['A2', 1], ['D3', 1], [null, 1], ['D3', 1], ['A2', 1], ['G2', 2], ['E2', 2]],
    drum: [[1, 1], [0, 1], [0, 1], [1, 1], [0, 1], [1, 1], [0, 2]],
  },
  map: { bpm: 120, lead: [['C5', 1], ['D5', 1], ['E5', 1], ['G5', 1], ['E5', 1], ['G5', 1], ['C6', 4], [null, 2], ['D5', 1], ['E5', 1], ['F#5', 1], ['A5', 1], ['F#5', 1], ['A5', 1], ['D6', 6]], bass: [['C3', 4], ['G2', 4], ['D3', 4], ['A2', 6]] },
  finale: {
    bpm: 104,
    lead: [['G4', 2], ['C5', 2], ['E5', 2], ['G5', 4], ['F5', 2], ['E5', 2], ['D5', 2], ['C5', 4], ['A4', 2], ['C5', 2], ['F5', 2], ['A5', 4], ['G5', 2], ['E5', 2], ['D5', 2], ['G5', 6],
           ['C5', 2], ['E5', 2], ['G5', 2], ['C6', 4], ['B5', 2], ['A5', 2], ['G5', 2], ['E5', 4], ['F5', 2], ['A5', 2], ['G5', 2], ['E5', 2], ['D5', 2], ['C5', 8]],
    bass: [['C3', 8], ['G2', 8], ['F2', 8], ['G2', 8], ['C3', 8], ['E2', 8], ['F2', 4], ['G2', 4], ['C3', 8]],
  },
  tally: { bpm: 156, lead: [['G4', 1], ['B4', 1], ['D5', 1], ['G5', 2], ['D5', 1], ['G5', 1], ['B5', 4], [null, 1], ['A5', 1], ['G5', 4]], bass: [['G2', 3], ['D3', 3], ['B2', 3], ['G2', 6]] },
  over: { bpm: 92, lead: [['A4', 2], ['G4', 2], ['F4', 2], ['D4', 2], ['E4', 2], ['C#4', 2], ['D4', 6]], bass: [['D3', 8], ['A2', 4], ['A2', 4], ['D2', 6]] },
  win: {
    bpm: 132,
    lead: [['C5', 1], ['E5', 1], ['G5', 1], ['C6', 2], ['G5', 1], ['A5', 1], ['C6', 1], ['E6', 4], [null, 1], ['D6', 1], ['C6', 1], ['A5', 1], ['G5', 2], ['E5', 2], ['C6', 6]],
    bass: [['C3', 2], ['G2', 2], ['C3', 2], ['E3', 2], ['F2', 2], ['G2', 2], ['A2', 2], ['G2', 2], ['C3', 6]],
  },
};

export function playSong(name) { SID.playSong(name, SONGS[name]); }
/** Tempo vozne melodije sledi stopnji hitrosti (prebere se ob naslednji ponovitvi). */
export function setGear(g) { SONGS.ride.bpm = 116 + g * 8; SONGS.ice.bpm = 100 + g * 6; SONGS.jungle.bpm = 122 + g * 8; }
/** Melodija vožnje za temo odseka. */
const ICE = ['snezna', 'jezero', 'sveca', 'mamut', 'plaz', 'prelaz'], JUNGLE = ['mocvirje', 'bronto', 'liane', 'para', 'ptero', 'vrh'];
export const rideSong = theme => (theme === 'jama' || theme === 'sveca' ? 'cave' : ICE.includes(theme) ? 'ice' : JUNGLE.includes(theme) ? 'jungle' : 'ride');

let last = {};
export function sfx(name, arg = 0) {
  if (!SID.ready()) return;
  const now = SID.now();
  const gap = name === 'roll' ? 0.05 : 0.04;
  if (last[name] && now - last[name] < gap) return;
  last[name] = now;
  switch (name) {
    case 'roll': note({ wave: 'tri', f: 70 + arg * 18, dur: 0.03, a: 0.002, d: 0.03, s: 0, vol: 0.06 }); break;
    case 'jump': note({ wave: 'pulse', pw: 0.25, f: 260, to: 620, dur: 0.12, a: 0.002, d: 0.1, s: 0.3, vol: 0.22 }); break;
    case 'land': note({ wave: 'noise', f: 900, to: 300, dur: 0.05, a: 0.001, d: 0.05, s: 0, vol: 0.2 }); note({ wave: 'tri', f: 90, dur: 0.05, vol: 0.2 }); break;
    case 'splash': note({ wave: 'noise', f: 4000, to: 600, dur: 0.4, a: 0.002, d: 0.3, s: 0.2, r: 0.15, vol: 0.38 }); break;
    case 'fall': stopSong(); note({ wave: 'pulse', pw: 0.5, f: 700, to: 90, dur: 0.7, a: 0.005, d: 0.2, s: 0.8, r: 0.15, vol: 0.3 }); break;
    case 'crash': stopSong(); note({ wave: 'noise', f: 1600, to: 120, dur: 0.35, a: 0.002, d: 0.3, s: 0.2, vol: 0.4 }); note({ wave: 'tri', f: 160, to: 50, dur: 0.4, vol: 0.35 });
      [0.35, 0.5, 0.65].forEach((d, i) => note({ wave: 'pulse', pw: 0.5, n: 88 - i * 3, dur: 0.05, at: now + d, vol: 0.15 })); break;
    case 'rumble': note({ wave: 'noise', f: 180 + arg * 40, dur: 0.3, a: 0.05, d: 0.1, s: 0.8, r: 0.1, vol: 0.12 + arg * 0.1 }); break;
    case 'warn': [0, 0.14].forEach(d => note({ wave: 'pulse', pw: 0.5, n: 83, dur: 0.07, at: now + d, s: 0.8, vol: 0.25 })); break;
    case 'pass': note({ wave: 'pulse', pw: 0.5, n: 79, dur: 0.04, vol: 0.12 }); break;
    case 'bonus': note({ wave: 'pulse', pw: 0.5, n: 84, dur: 0.04, vol: 0.18 }); note({ wave: 'pulse', pw: 0.5, n: 91, dur: 0.06, at: now + 0.05, vol: 0.18 }); break;
    case 'fruit': [76, 81, 88].forEach((n, i) => note({ wave: 'tri', n, dur: 0.05, at: now + i * 0.05, vol: 0.28 })); break;
    case 'life': [72, 76, 79, 84, 88].forEach((n, i) => note({ wave: 'pulse', pw: 0.25, n, dur: 0.07, at: now + i * 0.07, vol: 0.32 })); break;
    case 'cp': note({ wave: 'tri', n: 88, dur: 0.05, vol: 0.2 }); note({ wave: 'tri', n: 93, dur: 0.08, at: now + 0.06, vol: 0.2 }); break;
    case 'tick': note({ wave: 'pulse', pw: 0.5, n: 96, dur: 0.015, d: 0.015, s: 0, vol: 0.1 }); break;
    case 'go': note({ wave: 'pulse', pw: 0.5, n: 72, dur: 0.08, vol: 0.28 }); note({ wave: 'pulse', pw: 0.5, n: 79, dur: 0.14, at: now + 0.09, vol: 0.28 }); break;
    case 'boss': for (let i = 0; i < 3; i++) note({ wave: 'saw', f: 220, to: 160, dur: 0.18, at: now + i * 0.22, s: 0.9, vol: 0.22 }); break;
    case 'bossHit': note({ wave: 'noise', f: 2400, to: 400, dur: 0.15, vol: 0.3 }); note({ wave: 'pulse', pw: 0.25, n: 67, to: 330, dur: 0.2, vol: 0.25 }); break;
    case 'egg': note({ wave: 'tri', f: 600, to: 200, dur: 0.15, vol: 0.18 }); break;
    case 'crack': note({ wave: 'noise', f: 5000, to: 2000, dur: 0.08, a: 0.001, d: 0.08, s: 0, vol: 0.25 }); note({ wave: 'noise', f: 3000, dur: 0.05, at: now + 0.1, vol: 0.18 }); break;
    case 'slide': note({ wave: 'noise', f: 6000, to: 3500, dur: 0.25, a: 0.02, d: 0.2, s: 0.3, vol: 0.12 }); break;
    case 'lily': note({ wave: 'tri', f: 300, to: 180, dur: 0.12, vol: 0.18 }); break;
    case 'vine': note({ wave: 'tri', f: 200, to: 500, dur: 0.25, a: 0.01, d: 0.2, s: 0.5, vol: 0.22 }); break;
    case 'lift': note({ wave: 'noise', f: 800, to: 5000, dur: 0.45, a: 0.02, d: 0.3, s: 0.4, vol: 0.28 }); break;
    case 'wall': note({ wave: 'saw', f: 140, to: 90, dur: 0.5, s: 0.9, vol: 0.2 }); break;
    case 'wallBreak': note({ wave: 'noise', f: 7000, to: 900, dur: 0.4, a: 0.001, d: 0.3, s: 0.3, vol: 0.4 }); [88, 91, 96].forEach((n, i) => note({ wave: 'tri', n, dur: 0.05, at: now + 0.05 + i * 0.05, vol: 0.2 })); break;
    case 'zalet': note({ wave: 'pulse', pw: 0.5, n: 91, dur: 0.05, vol: 0.18 }); note({ wave: 'pulse', pw: 0.5, n: 96, dur: 0.08, at: now + 0.06, vol: 0.18 }); break;
    case 'click': note({ wave: 'pulse', pw: 0.5, n: 84, dur: 0.02, d: 0.02, s: 0, vol: 0.2 }); break;
  }
}

/** Zvok za dogodek simulacije. */
export function onEvent(ev, s) {
  switch (ev.t) {
    case 'jump': sfx('jump'); break;
    case 'land': sfx('land'); break;
    case 'pass': sfx(ev.nb ? 'bonus' : 'pass'); break;
    case 'fruit': sfx('fruit'); break;
    case 'life': sfx('life'); break;
    case 'cp': sfx('cp'); break;
    case 'warn': sfx('warn'); break;
    case 'bats': sfx('warn'); break;
    case 'egg': case 'cube': sfx('egg'); break;
    case 'kepa': sfx('rumble', 0.2); break;
    case 'crack': sfx('crack'); break;
    case 'lily': sfx('lily'); break;
    case 'slide': sfx('slide'); break;
    case 'vine': sfx('vine'); break;
    case 'release': sfx('jump'); break;
    case 'lift': sfx('lift'); break;
    case 'wall': sfx('wall'); break;
    case 'wallBreak': sfx('wallBreak'); break;
    case 'feint': case 'bossCharge': sfx('warn'); break;
    case 'zarFall': sfx('fruit'); break;
    case 'map': stopSong(); playSong('map'); break;
    case 'ending': stopSong(); playSong('finale'); break;
    case 'die': sfx(ev.why === 'voda' || ev.why === 'lava' ? 'splash' : ev.why === 'luknja' ? 'fall' : 'crash'); if (ev.why === 'voda' || ev.why === 'lava') stopSong(); break;
    case 'go': sfx('go'); playSong(s?.boss ? 'boss' : rideSong(s?.sec?.theme)); break;
    case 'boss': sfx('boss'); playSong('boss'); break;
    case 'bossHit': sfx('bossHit'); break;
    case 'bossDown': case 'bossEscape': stopSong(); sfx('life'); break;
    case 'section': stopSong(); playSong('tally'); break;
    case 'over': stopSong(); if (!s?.quit) playSong(ev.won ? 'win' : 'over'); break;
  }
}
