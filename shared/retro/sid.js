/* =====================================================================
   RETRO (shared/retro) — zvok v slogu SID čipa (WebAudio): pulz s spremenljivo širino, trikotnik, žaga,
   šum — z ovojnico ADSR, rahel nizkoprepustni filter. Predvajalnik melodij (osminke, lead/bass/drum).
   Melodije in zvočne učinke ima vsaka igra sama (games/<id>/audio.js) — tu je le sintetizator.
   ===================================================================== */

let ac = null, master = null, muted = false, pulses = {}, noiseBuf = null;
let song = null;     // { timer, name }
let VOL = 0.32;

export const midi = n => 440 * Math.pow(2, (n - 69) / 12);
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** 'A4', 'C#5' → MIDI */
export const nm = s => 12 * (+s[s.length - 1] + 1) + N[s[0]] + (s[1] === '#' ? 1 : 0);

/** Pulzni val s poljubno širino d (0–1); vsaka širina se izračuna enkrat. */
function pulse(d) {
  if (pulses[d]) return pulses[d];
  const n = 48, re = new Float32Array(n), im = new Float32Array(n);
  for (let k = 1; k < n; k++) re[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * d);
  return (pulses[d] = ac.createPeriodicWave(re, im));
}

function ensure() {
  if (ac) return ac;
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return null;
  ac = new AC();
  master = ac.createGain();
  master.gain.value = muted ? 0 : VOL;
  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 5200; lp.Q.value = 0.8;
  master.connect(lp); lp.connect(ac.destination);
  for (const d of [0.125, 0.25, 0.5]) pulse(d);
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
  if (master) master.gain.value = muted ? 0 : VOL;
  if (muted) stopSong();
}
export const isMuted = () => muted;
/** Ali zvok teče (kontekst odklenjen in ni utišan). */
export const ready = () => !muted && !!ac && ac.state === 'running';
export const now = () => (ac ? ac.currentTime : 0);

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
    else src.setPeriodicWave(pulse(o.pw ?? 0.25));
    src.frequency.setValueAtTime(f, t0);
    if (o.to) src.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t0 + dur);
  }
  src.connect(g);
  src.start(t0);
  src.stop(t0 + Math.max(A + D, dur) + R + 0.02);
}

/**
 * Melodija: S = { bpm, loop, quiet, lead: [[nota|null, osminke]…], bass, drum: [[1|0, osminke]…], leadPw, vol }.
 * Vrne dolžino v sekundah.
 */
function schedule(S, startAt) {
  const e = 60 / S.bpm / 2;   // osminka
  let len = 0;
  const vol = S.vol ?? (S.quiet ? 0.18 : 0.42);
  const track = (list, fn) => { let t = 0; for (const [n, d] of list) { if (n != null) fn(n, startAt + t * e, d * e); t += d; } return t; };
  if (S.lead) len = Math.max(len, track(S.lead, (n, at, d) => note({ wave: 'pulse', pw: S.leadPw ?? 0.25, n: nm(n), at, dur: d * 0.8, a: 0.004, d: 0.06, s: 0.6, r: 0.06, vol })));
  if (S.bass) len = Math.max(len, track(S.bass, (n, at, d) => note({ wave: 'tri', n: nm(n), at, dur: d * 0.7, a: 0.003, d: 0.05, s: 0.7, r: 0.04, vol: vol * 1.3 })));
  if (S.drum) len = Math.max(len, track(S.drum, (n, at) => note({ wave: 'noise', f: n ? 6000 : 2500, at, dur: 0.02, a: 0.001, d: 0.03, s: 0, r: 0.02, vol: vol * 0.7 })));
  return len * e;
}

/** Predvajaj melodijo (objekt S) pod imenom `name` (songName()). */
export function playSong(name, S) {
  stopSong();
  if (muted || !S) return;
  const a = ensure();
  if (!a || a.state !== 'running') return;
  let at = a.currentTime + 0.05;
  const run = () => {
    const len = schedule(S, at);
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
