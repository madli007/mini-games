/* =====================================================================
   POT V SVETIŠČE — zvok v slogu SID čipa (WebAudio): 3 glasovi — pulz s spremenljivo širino,
   trikotnik, šum — z ovojnico ADSR. Melodije so lastne (pentatonika), ne posnemajo nobene igre.
   ===================================================================== */

let ac = null, master = null, muted = false, pulses = {}, noiseBuf = null;
let song = null;     // { timer, name }

const midi = n => 440 * Math.pow(2, (n - 69) / 12);
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** 'A4', 'C#5' → MIDI */
const nm = s => 12 * (+s[s.length - 1] + 1) + N[s[0]] + (s[1] === '#' ? 1 : 0);

function ensure() {
  if (ac) return ac;
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return null;
  ac = new AC();
  master = ac.createGain();
  master.gain.value = muted ? 0 : 0.32;
  // rahel nizkoprepustni filter kot pri SID-u
  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 5200; lp.Q.value = 0.8;
  master.connect(lp); lp.connect(ac.destination);
  for (const d of [0.125, 0.25, 0.5]) {
    const n = 48, re = new Float32Array(n), im = new Float32Array(n);
    for (let k = 1; k < n; k++) re[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * d);
    pulses[d] = ac.createPeriodicWave(re, im);
  }
  // šum: vzorec in drža (kot SID-ov pseudonaključni generator)
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const ch = noiseBuf.getChannelData(0);
  let v = 0;
  for (let i = 0; i < ch.length; i++) { if (i % 3 === 0) v = Math.random() * 2 - 1; ch[i] = v; }
  return ac;
}

/** Odkleni zvok ob prvi interakciji (brskalniki zahtevajo gesto). */
export function unlock() {
  const a = ensure();
  if (a && a.state === 'suspended') a.resume().catch(() => {});
}
export function setMuted(m) {
  muted = !!m;
  if (master) master.gain.value = muted ? 0 : 0.32;
  if (muted) stopSong();
}
export const isMuted = () => muted;

/**
 * Ena nota. o: { wave: 'pulse'|'tri'|'saw'|'noise', f (Hz) ali n (MIDI), to (drsenje do Hz), pw, a, d, s, r, dur, vol, at }
 */
export function note(o) {
  if (muted) return;
  const a = ensure();
  if (!a || a.state !== 'running') return;
  const t0 = o.at ?? a.currentTime;
  const f = o.f ?? midi(o.n);
  const g = a.createGain();
  const A = o.a ?? 0.005, D = o.d ?? 0.08, S = o.s ?? 0.5, R = o.r ?? 0.08, dur = o.dur ?? 0.15, vol = o.vol ?? 0.5;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + A);
  g.gain.linearRampToValueAtTime(vol * S, t0 + A + D);
  g.gain.setValueAtTime(vol * S, t0 + Math.max(A + D, dur));
  g.gain.linearRampToValueAtTime(0, t0 + Math.max(A + D, dur) + R);
  g.connect(master);
  let src;
  if (o.wave === 'noise') {
    src = a.createBufferSource();
    src.buffer = noiseBuf; src.loop = true;
    src.playbackRate.setValueAtTime(Math.max(0.05, f / 1000), t0);
    if (o.to) src.playbackRate.exponentialRampToValueAtTime(Math.max(0.05, o.to / 1000), t0 + dur);
  } else {
    src = a.createOscillator();
    if (o.wave === 'tri') src.type = 'triangle';
    else if (o.wave === 'saw') src.type = 'sawtooth';
    else src.setPeriodicWave(pulses[o.pw ?? 0.25]);
    src.frequency.setValueAtTime(f, t0);
    if (o.to) src.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t0 + dur);
  }
  src.connect(g);
  src.start(t0);
  src.stop(t0 + Math.max(A + D, dur) + R + 0.02);
}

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

function schedule(name, startAt) {
  const S = SONGS[name], a = ac, e = 60 / S.bpm / 2;   // osminka
  let len = 0;
  const vol = S.quiet ? 0.18 : 0.42;
  const track = (list, fn) => { let t = 0; for (const [n, d] of list) { if (n != null) fn(n, startAt + t * e, d * e); t += d; } return t; };
  if (S.lead) len = Math.max(len, track(S.lead, (n, at, d) => note({ wave: 'pulse', pw: 0.25, n: nm(n), at, dur: d * 0.8, a: 0.004, d: 0.06, s: 0.6, r: 0.06, vol })));
  if (S.bass) {
    const bl = track(S.bass, (n, at, d) => note({ wave: 'tri', n: nm(n), at, dur: d * 0.7, a: 0.003, d: 0.05, s: 0.7, r: 0.04, vol: vol * 1.3 }));
    len = Math.max(len, bl);
  }
  if (S.drum) {
    const dl = track(S.drum, (n, at) => note({ wave: 'noise', f: n ? 6000 : 2500, at, dur: 0.02, a: 0.001, d: 0.03, s: 0, r: 0.02, vol: vol * 0.7 }));
    len = Math.max(len, dl);
  }
  void a;
  return len * e;
}

export function playSong(name) {
  stopSong();
  if (muted) return;
  const a = ensure();
  if (!a || a.state !== 'running') return;
  const S = SONGS[name];
  let at = a.currentTime + 0.05;
  const run = () => {
    const len = schedule(name, at);
    at += len;
    if (S.loop) song.timer = setTimeout(run, Math.max(50, (at - a.currentTime - 0.3) * 1000));
  };
  song = { name, timer: 0 };
  run();
}
export function stopSong() {
  if (song) clearTimeout(song.timer);
  song = null;
}
export const songName = () => song?.name || null;

/* ------------------------------------------------------------ zvočni učinki */
let lastSfx = {};
export function sfx(name) {
  if (muted || !ac || ac.state !== 'running') return;
  const now = ac.currentTime;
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
    case 'crack': note({ wave: 'noise', f: 5000, to: 800, dur: 0.18, a: 0.001, d: 0.15, s: 0.1, vol: 0.4 }); break;
    case 'bird': note({ wave: 'pulse', pw: 0.125, f: 1800, to: 2600, dur: 0.07, vol: 0.18 }); note({ wave: 'pulse', pw: 0.125, f: 2000, to: 2900, dur: 0.07, at: ac.currentTime + 0.1, vol: 0.18 }); break;
    case 'splash': case 'stone': note({ wave: 'noise', f: name === 'stone' ? 2200 : 900, to: 300, dur: 0.3, a: 0.005, d: 0.25, s: 0.2, vol: name === 'stone' ? 0.15 : 0.4 }); break;
    case 'spikes': case 'blade': note({ wave: 'pulse', pw: 0.125, f: 900, to: 1500, dur: 0.05, vol: 0.2 }); note({ wave: 'noise', f: 7000, dur: 0.04, vol: 0.15 }); break;
    case 'swoosh': note({ wave: 'noise', f: 600, to: 2400, dur: 0.3, a: 0.1, d: 0.2, s: 0.2, vol: 0.18 }); break;
    case 'plate-ok': note({ wave: 'tri', n: 81, dur: 0.1, vol: 0.4 }); note({ wave: 'tri', n: 88, dur: 0.12, at: ac.currentTime + 0.08, vol: 0.4 }); break;
    case 'plate-bad': note({ wave: 'pulse', pw: 0.5, f: 110, dur: 0.3, s: 0.8, vol: 0.4 }); break;
    case 'open': note({ wave: 'noise', f: 300, to: 150, dur: 0.6, a: 0.05, s: 0.5, vol: 0.3 }); break;
    case 'die': stopSong(); note({ wave: 'pulse', pw: 0.25, f: 660, to: 70, dur: 0.8, a: 0.005, d: 0.2, s: 0.7, r: 0.2, vol: 0.4 }); note({ wave: 'noise', f: 800, to: 100, dur: 0.6, vol: 0.2 }); break;
    case 'life': [72, 76, 79, 84].forEach((n, i) => note({ wave: 'pulse', pw: 0.25, n, dur: 0.07, at: ac.currentTime + i * 0.07, vol: 0.35 })); break;
    case 'go': note({ wave: 'pulse', pw: 0.5, n: 76, dur: 0.08, vol: 0.3 }); note({ wave: 'pulse', pw: 0.5, n: 83, dur: 0.12, at: ac.currentTime + 0.09, vol: 0.3 }); break;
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
