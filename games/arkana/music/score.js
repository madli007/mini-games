/* =====================================================================
   ARKANA — music/score.js: skladbe kot podatki (podlaga na element, meni, kampanja, jingla) in čista logika, ki iz njih naredi note.
   Brez zvoka in DOM-a; note zaigra music.js. Vse je deterministično (test tests/arkana-zvok.js).
   Melodija: stopnje lestvice »stopnja:dobe«, 1 = osnovni ton, 8 = oktava višje, r = premor, | = taktnica.
   chords: stopnja akorda za vsak takt. Vsaka podlaga ima še plast napetosti (tense): tolkala in višjo oktavo.
   ===================================================================== */
const DOR = [0, 2, 3, 5, 7, 9, 10], AEOL = [0, 2, 3, 5, 7, 8, 10], MIXO = [0, 2, 4, 5, 7, 9, 10], DUR = [0, 2, 4, 5, 7, 9, 11], HARM = [0, 2, 3, 5, 7, 8, 11];

/** root = MIDI osnovnega tona melodije; bpm šteje dobe (beats na takt). */
export const TRACKS = {
  Ogenj: {
    bpm: 126, beats: 4, root: 62, scale: DOR, lead: 'pluck', style: 'kres', echo: 0.12,
    chords: [1, 1, 7, 1, 1, 4, 7, 1, 3, 3, 7, 7, 1, 4, 7, 1],
    melody: `5:1.5 6:.5 5 4 | 3 4 5:2 | 4:1.5 5:.5 4 2 | 1:3 r | 5:1.5 6:.5 8 5 | 6 4 6:2 | 4 5 4 2 | 1:3 r |
      3 5 5 3 | 5:1.5 6:.5 5:2 | 2 4 4 2 | 4:1.5 5:.5 4:2 | 5:1.5 6:.5 8 5 | 6 4 6:2 | 4 5 4 2 | 1:3 r`,
  },
  Voda: {
    bpm: 150, beats: 6, root: 69, scale: AEOL, lead: 'flute', style: 'reka', echo: 0.3,
    chords: [1, 6, 3, 7, 1, 6, 4, 5, 6, 7, 1, 1, 4, 6, 5, 1],
    melody: `5:4 3:2 | 1:6 | 5:4 7:2 | 7:3 4:3 | 5:4 3:2 | 3:3 1:3 | 4:4 6:2 | 5:6 |
      8:4 6:2 | 7:4 4:2 | 5:6 | r:6 | 6:3 4:3 | 3:4 1:2 | 2:3 5:3 | 1:6`,
  },
  Zemlja: {
    bpm: 80, beats: 4, root: 55, scale: MIXO, lead: 'pluck', style: 'bordun', echo: 0.15,
    chords: [1, 1, 7, 1, 4, 4, 1, 1, 7, 4, 1, 1],
    melody: `1 2 3 5 | 5:1.5 4:.5 3:2 | 4 2 2 4 | 3:3 r | 6 6 5 4 | 6:1.5 8:.5 6:2 | 5 3 2 3 | 5:3 r |
      4:1.5 5:.5 4 2 | 4 6 4:2 | 3 2 1 2 | 1:3 r`,
  },
  Zrak: {
    bpm: 92, beats: 3, root: 64, scale: AEOL, lead: 'flute', style: 'veter', echo: 0.4,
    chords: [1, 1, 7, 7, 6, 6, 7, 1, 3, 7, 6, 6, 4, 7, 1, 1],
    melody: `5:2 4 | 3:3 | 4:2 5 | 7:3 | 8:2 7 | 6 3:2 | 4:2 2 | 1:3 | 5 7 5 | 4:2 2 | 3:2 1 | 3:3 | 4 6 4 | 7:2 4 | 5:1.5 4:.5 3 | 1:3`,
  },
  Svetloba: {
    bpm: 100, beats: 3, root: 67, scale: DUR, lead: 'bell', style: 'valcek', echo: 0.25,
    chords: [1, 4, 5, 1, 6, 4, 5, 5, 1, 3, 4, 1, 4, 5, 1, 1],
    melody: `5 3 5 | 6:2 4 | 5 4 2 | 3:3 | 3 5 8 | 8:2 6 | 7 5 2 | 5:3 | 8 7 5 | 5:2 3 | 4 6 4 | 3:3 | 6 4 6 | 5 7 5 | 8:3 | r:3`,
  },
  Senca: {
    bpm: 63, beats: 4, root: 60, scale: HARM, lead: 'flute', style: 'mrak', echo: 0.4,
    chords: [1, 1, 6, 5, 1, 4, 5, 1],
    melody: '1:2 3 2 | 1:3 r | 6:2 3:2 | 5 4 2:2 | 3:2 5:2 | 6:2 4:2 | 7 5 2:2 | 1:3 r',
  },
  meni: {
    bpm: 88, beats: 3, root: 62, scale: DUR, lead: 'pluck', style: 'valcek', echo: 0.25,
    chords: [1, 5, 6, 3, 4, 1, 2, 5, 1, 5, 6, 3, 4, 5, 1, 1],
    melody: `5:2 3 | 2:3 | 1 2 3 | 5:3 | 6:2 4 | 5 3:2 | 4:2 2 | 2:3 | 5:2 3 | 7:2 5 | 8:2 6 | 7 5:2 | 6 8 6 | 5 4 2 | 1:3 | r:3`,
  },
  kampanja: {
    bpm: 104, beats: 4, root: 67, scale: DOR, lead: 'flute', style: 'pot', echo: 0.2,
    chords: [1, 1, 7, 7, 3, 7, 1, 1, 4, 4, 1, 1, 3, 7, 1, 1],
    melody: `1 3 5 5 | 5:1.5 4:.5 3:2 | 4 2 4 5 | 4:3 r | 5 3 5 7 | 7:1.5 5:.5 4:2 | 5 4 3 2 | 1:3 r |
      6 8 6 4 | 6:1.5 5:.5 4:2 | 3 5 5 3 | 5:3 r | 5:1.5 6:.5 7 5 | 4 2 4 2 | 3 2 1 2 | 1:3 r`,
  },
};
export const TABLE_TRACKS = ['Ogenj', 'Voda', 'Zemlja', 'Zrak', 'Svetloba', 'Senca'];

/** MIDI višina stopnje (1 = osnovni ton, 8 = oktava, 0 in manj = pod njim). */
export const pitch = (T, deg, oct = 0) => { const i = deg - 1, o = Math.floor(i / 7); return T.root + T.scale[i - o * 7] + 12 * (o + oct); };

/** »5:1.5 6:.5 | r« → takti [[{ deg|null, len }]]. */
export const parseMelody = s => s.split('|').map(b => b.trim().split(/\s+/).map(x => { const [d, l] = x.split(':'); return { deg: d === 'r' ? null : +d, len: l ? +l : 1 }; }));

/* Spremljave: (b = takt, c = stopnja akorda, add(doba, stopnja, trajanje v dobah, glasnost, glasbilo, oktava), hit(doba, glasnost, tolkalo)) */
const STYLES = {
  kres: ({ c, add, hit }) => {
    for (let i = 0; i < 8; i++) add(i / 2, i % 2 ? c + 4 : c, 0.45, i % 4 ? 0.3 : 0.42, 'pluck', -2);
    hit(0, 0.7, 'drum'); hit(1.5, 0.4, 'drum'); hit(2, 0.55, 'drum');
    for (const t of [1, 3, 3.5]) hit(t, 0.2, 'tick');
  },
  reka: ({ c, add }) => { [0, 4, 7, 9, 7, 4].forEach((d, i) => add(i, c + d, 2.4, i ? 0.26 : 0.36, 'pluck', -2)); add(0, c, 6, 0.3, 'pad', -2); },
  bordun: ({ b, c, add, hit }) => {
    if (b % 2 === 0) { add(0, 1, 8, 0.42, 'drone', -1); add(0, 5, 8, 0.24, 'drone', -1); }
    add(0, c, 1.6, 0.4, 'pluck', -1); add(2, c + 4, 1.6, 0.28, 'pluck', -1);
    hit(0, 0.45, 'drum'); hit(2.5, 0.25, 'drum'); if (b % 2) hit(3.5, 0.14, 'tick');
  },
  veter: ({ b, c, add }) => { add(0, c, 3, 0.26, 'pad', -1); add(0, c + 4, 3, 0.18, 'pad', -1); add(0, c, 2, 0.24, 'pluck', -2); if (b % 4 === 0) add(0, 1, 12, 0.16, 'wind'); },
  valcek: ({ c, add }) => { add(0, c, 1.6, 0.4, 'pluck', -2); for (const t of [1, 2]) { add(t, c + 2, 0.9, 0.15, 'pluck', -1); add(t, c + 4, 0.9, 0.15, 'pluck', -1); } add(0, c, 3, 0.16, 'pad', -1); },
  mrak: ({ b, c, add, hit }) => {
    if (b % 2 === 0) { add(0, 1, 8, 0.45, 'drone', -2); add(0, 5, 8, 0.22, 'drone', -2); }
    add(0, c, 4, 0.2, 'pad', -1); add(0, c + 2, 4, 0.14, 'pad', -1);
    if (b % 2) add(3, c + 4, 1, 0.12, 'bell', 1);
    hit(0, 0.3, 'drum');
  },
  pot: ({ c, add, hit }) => { [0, 4, 7, 4].forEach((d, i) => add(i, c + d, 0.9, i ? 0.24 : 0.38, 'pluck', -2)); add(0, c, 4, 0.18, 'pad', -1); hit(0, 0.4, 'drum'); hit(2, 0.28, 'drum'); hit(3.5, 0.12, 'tick'); },
};

/** Podlaga → { dur (s), base: [nota], tense: [nota] }; nota = { t, d (s), m (MIDI ali null za tolkala), v, i (glasbilo), deg }. */
export function compose(key) {
  const T = TRACKS[key];
  if (!T) return null;
  const sec = 60 / T.bpm, base = [], tense = [], bars = parseMelody(T.melody);
  T.chords.forEach((c, b) => {
    const t0 = b * T.beats;
    const adder = out => (at, deg, len, v, i, oct = 0) => out.push({ t: (t0 + at) * sec, d: len * sec, m: pitch(T, deg, oct), v, i, deg });
    const hitter = out => (at, v, i) => out.push({ t: (t0 + at) * sec, d: 0.2, m: null, v, i });
    const add = adder(base), up = adder(tense), beat = hitter(tense);
    let at = 0;
    for (const n of bars[b] || []) { if (n.deg != null) add(at, n.deg, n.len * 0.95, T.lead === 'bell' ? 0.42 : 0.5, T.lead); at += n.len; }
    STYLES[T.style]({ b, c, add, hit: hitter(base) });
    // napetost: srčni utrip in razložen akord v višji oktavi
    const step = T.bpm < 90 ? 0.5 : 1, tones = [0, 2, 4, 7];
    for (let i = 0, x = 0; x < T.beats - 1e-6; i++, x += step) up(x, c + tones[(i + b) % 4], step * 0.8, 0.22, 'pluck', T.root >= 66 ? 0 : 1);
    beat(0, 0.8, 'drum'); beat(0.4, 0.45, 'drum');
    beat(T.beats / 2, 0.6, 'drum');
    for (let x = 0.5; x < T.beats; x += 1) beat(x, 0.16, 'tick');
  });
  return { dur: T.chords.length * T.beats * sec, echo: T.echo, base, tense };
}

const JINGLES = {
  zmaga: { bpm: 150, root: 67, scale: DUR, i: 'bell', melody: '1:.5 3:.5 5:.5 3:.5 5:.5 6:.5 5:.5 7:.5 8:4', end: [1, 3, 5] },
  poraz: { bpm: 84, root: 60, scale: AEOL, i: 'flute', melody: '5 4 3:1.5 2:.5 1:3', end: [1, 3, 5] },
};
/** Kratek zaključek dvoboja: 'zmaga' ali 'poraz'. */
export function composeJingle(key) {
  const J = JINGLES[key];
  if (!J) return null;
  const sec = 60 / J.bpm, base = [], line = parseMelody(J.melody)[0];
  let at = 0;
  line.forEach((n, k) => {
    base.push({ t: at * sec, d: n.len * sec, m: pitch(J, n.deg), v: 0.5, i: J.i, deg: n.deg });
    if (k === line.length - 1) for (const c of J.end) base.push({ t: at * sec, d: n.len * sec, m: pitch(J, c, -1), v: 0.35, i: 'pluck', deg: c }, { t: at * sec, d: n.len * sec, m: pitch(J, c, -1), v: 0.2, i: 'pad', deg: c });
    at += n.len;
  });
  return { dur: at * sec, echo: 0.25, base, tense: [] };
}
export const scaleOf = key => { const T = TRACKS[key] || JINGLES[key]; return T.scale.map(x => (x + T.root) % 12); };

/**
 * Napet trenutek: vitalnost pod 1000 (moja; na TV-ju katerega koli igralca) ali odkrito bitje ravni 7+ na mizi.
 * s = pogled igralca ali TV (viewFor/publicView), me = sedež ali null, levelOf(uid) → raven (skrita karta 0).
 */
export function isTense(s, me, levelOf) {
  if (!s || s.winner != null || s.phase === 'mulligan') return false;
  return s.players.some((P, p) => ((me == null || p === me) && P.vit < 1000) || (P.field || []).some(x => x && !x.down && levelOf(x.uid) >= 7));
}
