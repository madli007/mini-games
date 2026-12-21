/* =====================================================================
   ARKANA — music.js: predvajalnik glasbe. Skladbo (music/score.js) enkrat izriše v kratek zvočni posnetek (OfflineAudioContext, izven
   glavne niti) in ga nato ponavlja: med igro tečeta največ dva vira (podlaga + plast napetosti), brez časovnikov in sproti ustvarjenih not.
   scene(ključ, lastnik) → želena podlaga; tense(da/ne) → plast napetosti; finish(zmaga) → jingel; release(lastnik) → tišina.
   Igra teče samo po prvem dotiku, ob vidnem zavihku in vklopljeni glasbi; sicer ni nobenega vozlišča. Brez WebAudio ne naredi nič.
   ===================================================================== */
import { compose, composeJingle } from './music/score.js';
import * as SND from './sound.js';

const RATE = 24000, TAIL = 2.5, KEEP = 4;   // Hz, odmev čez rob zanke (s), koliko posnetkov ostane v pomnilniku
const LOUD = { base: 0.085, tense: 0.05, jingle: 0.12 }, PEAK = 0.7;   // enaka povprečna glasnost vseh podlag
let want = null, owner = null, tenseOn = false;
let cur = null, layer = null, jingle = null, bus = null, busCtx = null;
let hold = 0, timer = null, live = 0;
const cache = new Map();   // ključ → Promise<AudioBuffer|null>

const hidden = () => typeof document !== 'undefined' && document.visibilityState === 'hidden';
const active = () => SND.musicGain() > 0 && !hidden() && SND.running();

/* ------------------------------------------------------------ izris not v posnetek */
let noise = null;
function noiseBuf() {
  if (noise) return noise;
  noise = new AudioBuffer({ length: RATE, sampleRate: RATE, numberOfChannels: 1 });
  const d = noise.getChannelData(0);
  let x = 1;
  for (let i = 0; i < d.length; i++) { x = (x * 48271) % 2147483647; d[i] = x / 1073741823.5 - 1; }
  return noise;
}
const hz = m => 440 * 2 ** ((m - 69) / 12);

function note(c, n, out, wet) {
  const t = n.t + 0.01, g = c.createGain(), G = g.gain;
  const osc = (type, f, to = g, amp = 1, stop = 0) => {
    const o = c.createOscillator();
    o.type = type; o.frequency.value = f;
    if (amp === 1) o.connect(to); else { const a = c.createGain(); a.gain.value = amp; o.connect(a).connect(to); }
    o.start(t); o.stop(t + stop);
    return o;
  };
  const hiss = (type, f, q, stop) => {
    const s = c.createBufferSource(), b = c.createBiquadFilter();
    s.buffer = noiseBuf(); s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q;
    s.connect(b).connect(g); s.start(t); s.stop(t + stop);
    return b;
  };
  const fade = (at, end) => { G.setValueAtTime(0.0001, t); G.linearRampToValueAtTime(n.v, t + at); G.setValueAtTime(n.v, Math.max(t + at, t + n.d - 0.05)); G.linearRampToValueAtTime(0.0001, end); };
  const ring = len => { G.setValueAtTime(0.0001, t); G.linearRampToValueAtTime(n.v, t + 0.006); G.exponentialRampToValueAtTime(0.0008, t + len); };
  let send = wet;
  if (n.i === 'pluck') { const L = Math.min(2, 0.5 + n.d); osc('triangle', hz(n.m), g, 1, L); osc('sine', hz(n.m) * 2, g, 0.3, L * 0.5); ring(L); }
  else if (n.i === 'bell') { const L = Math.min(2.4, 1.2 + n.d); osc('sine', hz(n.m), g, 1, L); osc('sine', hz(n.m) * 2.756, g, 0.22, L * 0.4); ring(L); }
  else if (n.i === 'flute') {
    const end = t + n.d + 0.18, o = osc('triangle', hz(n.m), g, 1, n.d + 0.2);
    osc('sine', hz(n.m) * 2, g, 0.12, n.d + 0.2);
    if (n.d > 0.5) { const v = c.createOscillator(), a = c.createGain(); v.frequency.value = 5; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(hz(n.m) * 0.006, t + 0.5); v.connect(a).connect(o.frequency); v.start(t); v.stop(end); }
    fade(0.06, end);
  } else if (n.i === 'pad') { const end = t + n.d + 0.5; osc('triangle', hz(n.m), g, 1, n.d + 0.5); osc('triangle', hz(n.m) * 1.004, g, 0.6, n.d + 0.5); fade(Math.min(0.5, n.d / 3), end); }
  else if (n.i === 'drone') {
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; f.connect(g);
    osc('sawtooth', hz(n.m), f, 0.6, n.d + 0.8); osc('sawtooth', hz(n.m) * 1.005, f, 0.5, n.d + 0.8);
    fade(0.8, t + n.d + 0.8); send = null;
  } else if (n.i === 'wind') { const f = hiss('bandpass', 420, 1.6, n.d); f.frequency.linearRampToValueAtTime(900, t + n.d * 0.5); f.frequency.linearRampToValueAtTime(420, t + n.d); G.setValueAtTime(0.0001, t); G.linearRampToValueAtTime(n.v, t + n.d * 0.5); G.linearRampToValueAtTime(0.0001, t + n.d); send = null; }
  else if (n.i === 'drum') { const o = osc('sine', 130, g, 1, 0.32); o.frequency.exponentialRampToValueAtTime(48, t + 0.14); ring(0.3); send = null; }
  else if (n.i === 'tick') { hiss('bandpass', 3200, 1.2, 0.07); ring(0.06); send = null; }
  g.connect(out);
  if (send) g.connect(send);
}

/** Note → posnetek; zanka ima rep odmeva prištet na začetek, zato se stik ne sliši. */
async function render(notes, dur, echo, loud, loop) {
  const OC = globalThis.OfflineAudioContext;
  if (!OC || !notes.length) return null;
  const len = Math.round(dur * RATE), c = new OC(1, len + Math.round(TAIL * RATE), RATE);
  const wet = c.createGain(), dl = c.createDelay(1), fb = c.createGain(), lp = c.createBiquadFilter();
  wet.gain.value = echo; dl.delayTime.value = 0.31; fb.gain.value = 0.38; lp.type = 'lowpass'; lp.frequency.value = 2400;
  wet.connect(dl).connect(lp).connect(c.destination); lp.connect(fb).connect(dl);
  for (const n of notes) note(c, n, c.destination, wet);
  const raw = (await c.startRendering()).getChannelData(0);
  const N = loop ? len : raw.length, buf = new AudioBuffer({ length: N, sampleRate: RATE, numberOfChannels: 1 }), d = buf.getChannelData(0);
  d.set(raw.subarray(0, N));
  if (loop) for (let i = len; i < raw.length; i++) d[i - len] += raw[i];
  let sum = 0, peak = 0;
  for (let i = 0; i < N; i++) { const x = Math.abs(d[i]); sum += x * x; if (x > peak) peak = x; }
  const k = Math.min(loud / (Math.sqrt(sum / N) || 1), PEAK / (peak || 1));
  for (let i = 0; i < N; i++) d[i] *= k;
  return buf;
}
function buffer(key, part) {
  const id = `${key}:${part}`;
  let p = cache.get(id);
  if (p) cache.delete(id);   // znova na konec (najnovejši)
  else {
    const S = part === 'jingle' ? composeJingle(key) : compose(key);
    p = S ? render(part === 'tense' ? S.tense : S.base, S.dur, S.echo, LOUD[part], part !== 'jingle').catch(e => { console.warn('[arkana] glasba', e?.message); return null; }) : Promise.resolve(null);
  }
  cache.set(id, p);
  for (const k of cache.keys()) { if (cache.size <= KEEP) break; cache.delete(k); }
  return p;
}

/* ------------------------------------------------------------ predvajanje */
function out() {
  const ctx = SND.context();
  if (!bus || busCtx !== ctx) { bus = ctx.createGain(); busCtx = ctx; bus.connect(ctx.destination); bus.gain.value = SND.musicGain(); }
  return bus;
}
function begin(buf, { loop = true, offset = 0, fade = 1 } = {}) {
  const ctx = SND.context(), src = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime;
  src.buffer = buf; src.loop = loop;
  if (fade) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + fade); }
  src.connect(g).connect(out());
  live++;
  src.onended = () => { src.disconnect(); g.disconnect(); src.onended = null; live--; if (!live && !cur) { bus?.disconnect(); bus = null; } };
  src.start(t, offset);
  return { src, g, t0: t - offset, dur: buf.duration };
}
function stop(n, fade = 0.8) {
  if (!n?.src) return;
  const t = SND.context().currentTime;
  try { n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0, t, fade / 4); n.src.stop(t + fade); } catch { /* že ustavljen */ }
}

function sync() {
  clearTimeout(timer); timer = null;
  const on = active();
  if (bus) bus.gain.setTargetAtTime(SND.musicGain(), busCtx.currentTime, 0.05);
  if (jingle && !on) { stop(jingle, 0.1); jingle = null; hold = 0; }
  const wait = hold - Date.now();
  if (on && want && wait > 0) { timer = setTimeout(sync, wait); return; }
  const key = on ? want : null;
  if (cur && cur.key !== key) { stop(cur, on ? 1.2 : 0.15); stop(layer, on ? 1.2 : 0.15); cur = layer = null; }
  if (key && !cur) {
    const me = cur = { key };
    buffer(key, 'base').then(b => {
      if (cur !== me) return;
      if (!b || !active()) { cur = null; return; }
      Object.assign(me, begin(b));
      sync();
    });
    return;
  }
  if (!cur?.src) return;
  if (tenseOn && !layer) {
    const me = layer = {}, base = cur;
    buffer(cur.key, 'tense').then(b => {
      if (layer !== me || cur !== base) return;
      if (!b || !tenseOn || !active()) { layer = null; return; }
      Object.assign(me, begin(b, { offset: (SND.context().currentTime - base.t0) % base.dur, fade: 1.5 }));
    });
  } else if (!tenseOn && layer) { stop(layer, 2); layer = null; }
}
const later = () => { clearTimeout(timer); timer = setTimeout(sync, Math.max(150, hold - Date.now())); };

/** Želena podlaga: element mize, 'meni' ali 'kampanja'. Hitre zamenjave (zaslon → miza) se združijo. */
export function scene(key, who = null) {
  owner = who;
  if (key === want) return;
  want = key; tenseOn = false;
  later();
}
/** Plast napetosti za zdajšnjo podlago. */
export function tense(on, who = null) {
  if (who !== owner || !!on === tenseOn) return;
  tenseOn = !!on;
  if (!timer) sync();
}
/** Miza se je zaprla: utihni in sprosti vire (če podlage ni že prevzel drug zaslon). */
export function release(who) {
  if (who !== owner) return;
  owner = null; want = null; tenseOn = false;
  sync();
}
/** Konec dvoboja: podlaga se umakne jinglu. Vrne false, če glasba ne igra (takrat igraj navaden zvok). */
export function finish(won, who = null) {
  if (who !== owner) return false;
  want = null; tenseOn = false;
  const S = composeJingle(won ? 'zmaga' : 'poraz');
  if (!active()) { sync(); return false; }
  hold = Date.now() + (S.dur + 1.2) * 1000;
  sync();
  stop(jingle, 0.2);
  const me = jingle = {};
  buffer(won ? 'zmaga' : 'poraz', 'jingle').then(b => { if (jingle === me && b && active()) Object.assign(me, begin(b, { loop: false, fade: 0 })); });
  return true;
}
/** Ali še igra zaključni jingel. */
export const inJingle = () => hold > Date.now();
/** Stanje za preverjanje (tudi v konzoli). */
export const info = () => ({ want, playing: cur?.src ? cur.key : null, tense: !!layer?.src, live, buffers: cache.size, jingle: inJingle() });

SND.onAudio(sync);
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => sync());
