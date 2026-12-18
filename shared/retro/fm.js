/* =====================================================================
   RETRO (shared/retro) — FM zvok v slogu zvočnih kartic AdLib (WebAudio): dvooperatorska FM sinteza z ovojnico ADSR
   za glasnost in za barvo (indeks modulacije), bobni iz šuma, neobvezen odmev. API je kot pri sid.js.
   Melodije in zvočne učinke ima vsaka igra sama (games/<id>/audio.js) — tu je le sintetizator.
   Brez AudioContext (Node, star brskalnik) vse funkcije tiho ne naredijo nič.
   ===================================================================== */

let ac = null, master = null, echo = null, muted = false, noiseBuf = null;
let song = null;               // { name, timer, bus }
const VOL = 0.3;

export const midi = n => 440 * Math.pow(2, (n - 69) / 12);
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** 'A4', 'C#5', 'Eb3' → MIDI */
export const nm = s => 12 * (+s[s.length - 1] + 1) + N[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0);

/**
 * Instrumenti: ratio = razmerje modulator : nosilec, idx = moč modulacije (barva), iS = delež barve po upadu,
 * a/d/s/r = ovojnica glasnosti (s), id = upad barve (s), vib = vibrato (Hz odmika), wave = oblika nosilca.
 */
export const INSTRUMENTS = {
  bas: { ratio: 1, idx: 3.2, iS: 0.25, id: 0.12, a: 0.004, d: 0.16, s: 0.45, r: 0.06 },
  pihala: { ratio: 2, idx: 1.3, iS: 0.7, id: 0.1, a: 0.03, d: 0.08, s: 0.8, r: 0.08, vib: 4 },
  zvoncek: { ratio: 3.5, idx: 2.6, iS: 0.05, id: 0.35, a: 0.002, d: 0.5, s: 0.05, r: 0.25 },
  godala: { ratio: 1, idx: 1.1, iS: 0.8, id: 0.2, a: 0.09, d: 0.1, s: 0.85, r: 0.18, vib: 3 },
  marimba: { ratio: 4, idx: 1.6, iS: 0.02, id: 0.06, a: 0.002, d: 0.22, s: 0.02, r: 0.08 },
  trobenta: { ratio: 1, idx: 2.4, iS: 0.8, id: 0.06, a: 0.02, d: 0.07, s: 0.75, r: 0.07, vib: 3 },
};

function ensure() {
  if (ac) return ac;
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return null;
  ac = new AC();
  master = ac.createGain();
  master.gain.value = muted ? 0 : VOL;
  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 7500;
  const comp = ac.createDynamicsCompressor();
  master.connect(lp); lp.connect(comp); comp.connect(ac.destination);
  // odmev (jame): zakasnitev s povratno zanko
  echo = ac.createDelay(1);
  echo.delayTime.value = 0.23;
  const fb = ac.createGain(), wet = ac.createGain();
  fb.gain.value = 0.38; wet.gain.value = 0.5;
  echo.connect(fb); fb.connect(echo); echo.connect(wet); wet.connect(master);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const ch = noiseBuf.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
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
export const ready = () => !muted && !!ac && ac.state === 'running';
export const now = () => (ac ? ac.currentTime : 0);

function env(g, t0, vol, A, D, S, R, dur) {
  const hold = t0 + Math.max(A + D, dur);
  g.setValueAtTime(0, t0);
  g.linearRampToValueAtTime(vol, t0 + A);
  g.linearRampToValueAtTime(vol * S, t0 + A + D);
  g.setValueAtTime(vol * S, hold);
  g.linearRampToValueAtTime(0, hold + R);
  return hold + R + 0.02;
}

/**
 * Ena nota. o: { ins: ime ali objekt instrumenta, n (MIDI) ali f (Hz), to (drsenje do Hz), dur, vol, at, echo: 0–1, out, + prepis
 * polj instrumenta (idx, ratio, a, d, s, r …) } ali šum: { noise: true, f (Hz filtra), to, dur, vol, at }.
 */
export function note(o) {
  if (muted) return;
  const a = ensure();
  if (!a || a.state !== 'running') return;
  const t0 = Math.max(a.currentTime, o.at ?? a.currentTime), g = a.createGain(), dur = o.dur ?? 0.15, vol = o.vol ?? 0.5;
  g.connect(o.out || master);
  if (o.echo) { const e = a.createGain(); e.gain.value = o.echo; g.connect(e); e.connect(echo); }
  if (o.noise) {
    const src = a.createBufferSource(), bp = a.createBiquadFilter();
    src.buffer = noiseBuf; src.loop = true;
    bp.type = o.type || 'bandpass'; bp.Q.value = o.q ?? 0.8;
    bp.frequency.setValueAtTime(o.f ?? 2000, t0);
    if (o.to) bp.frequency.exponentialRampToValueAtTime(Math.max(30, o.to), t0 + dur);
    const end = env(g.gain, t0, vol, o.a ?? 0.002, o.d ?? dur, o.s ?? 0, o.r ?? 0.03, dur);
    src.connect(bp); bp.connect(g);
    src.start(t0, Math.random() * 0.8); src.stop(end);
    return;
  }
  const i = { ...(typeof o.ins === 'object' ? o.ins : INSTRUMENTS[o.ins] || INSTRUMENTS.pihala), ...o };
  const f = o.f ?? midi(o.n ?? 69), car = a.createOscillator(), mod = a.createOscillator(), mg = a.createGain();
  car.type = i.wave || 'sine';
  car.frequency.setValueAtTime(f, t0);
  mod.frequency.setValueAtTime(f * i.ratio, t0);
  if (o.to) { const t = Math.max(20, o.to); car.frequency.exponentialRampToValueAtTime(t, t0 + dur); mod.frequency.exponentialRampToValueAtTime(t * i.ratio, t0 + dur); }
  const dev = i.idx * f * i.ratio;
  mg.gain.setValueAtTime(dev, t0);
  mg.gain.linearRampToValueAtTime(dev * i.iS, t0 + i.id);
  mod.connect(mg); mg.connect(car.frequency);
  const end = env(g.gain, t0, vol, i.a, i.d, i.s, i.r, dur);
  if (i.vib && dur > 0.22) {
    const l = a.createOscillator(), lg = a.createGain();
    l.frequency.value = 5.5; lg.gain.setValueAtTime(0, t0); lg.gain.linearRampToValueAtTime(i.vib, t0 + dur);
    l.connect(lg); lg.connect(car.frequency); l.start(t0); l.stop(end);
  }
  car.connect(g);
  car.start(t0); mod.start(t0); car.stop(end); mod.stop(end);
}

/** Boben: 'K' velik, 'S' mali, 'H' činela, 'T' tom (jamski boben). */
export function drum(k, at, vol = 0.4, out) {
  if (k === 'K') note({ ins: 'bas', f: 130, to: 42, dur: 0.09, vol, at, out, d: 0.09, s: 0, r: 0.02, idx: 1.2 });
  else if (k === 'T') note({ ins: 'bas', f: 210, to: 96, dur: 0.11, vol: vol * 0.8, at, out, d: 0.11, s: 0, r: 0.03, idx: 0.8 });
  else if (k === 'S') note({ noise: true, f: 1900, dur: 0.09, vol: vol * 0.7, at, out });
  else if (k === 'H') note({ noise: true, f: 8200, dur: 0.03, vol: vol * 0.3, at, out, type: 'highpass' });
}

const beats = list => list.reduce((a, x) => a + x[1], 0);
/** Dolžina pesmi v osminkah (najdaljši glas); preizkus, da so glasovi enako dolgi. */
export const songLength = S => Math.max(0, ...(S.tracks || []).map(t => beats(t.notes)), ...(S.drums ? [S.drums.length] : []));

/**
 * Pesem: S = { bpm, loop, vol, echo, tracks: [{ ins, vol, notes: [[nota | [note] | null, osminke], …] }], drums: 'K.H.S.H.' }
 * (drums: en znak = osminka, ponavlja se čez vso dolžino).
 */
function schedule(S, at0, tempo, out) {
  const e = 30 / (S.bpm * tempo), len = songLength(S), vol = S.vol ?? 0.3;
  for (const tr of S.tracks || []) {
    let t = 0;
    for (const [n, d] of tr.notes) {
      if (n != null) for (const x of Array.isArray(n) ? n : [n]) note({ ins: tr.ins, n: nm(x), at: at0 + t * e, dur: d * e * (tr.gate ?? 0.82), vol: vol * (tr.vol ?? 1), echo: S.echo || 0, out });
      t += d;
    }
  }
  if (S.drums) for (let t = 0; t < len; t++) { const k = S.drums[t % S.drums.length]; if (k !== '.') drum(k, at0 + t * e, vol * (S.drumVol ?? 1.1), out); }
  return len * e;
}

/** Predvajaj pesem S pod imenom `name`; tempo: množitelj hitrosti (npr. 1.25 = mudi se). */
export function playSong(name, S, { tempo = 1 } = {}) {
  stopSong();
  if (muted || !S) return;
  const a = ensure();
  if (!a || a.state !== 'running') return;
  const bus = a.createGain();
  bus.connect(master);
  let at = a.currentTime + 0.06;
  const me = song = { name, timer: 0, bus };
  const run = () => {
    if (song !== me) return;
    at = Math.max(at, a.currentTime + 0.05);
    at += schedule(S, at, tempo, bus);
    if (S.loop) me.timer = setTimeout(run, Math.max(50, (at - a.currentTime - 0.4) * 1000));
  };
  run();
}
export function stopSong() {
  if (!song) return;
  clearTimeout(song.timer);
  const b = song.bus;
  try { b.gain.linearRampToValueAtTime(0, ac.currentTime + 0.05); setTimeout(() => b.disconnect(), 120); } catch { /* */ }
  song = null;
}
export const songName = () => song?.name || null;
