/* ALUMINIJADA — skladbe.js: zapis šestih skladb (melodija, akordi, bas, tolkala) in plasti napetosti; compose(id) iz njega naredi seznam not. Vse melodije so izvirne. Čista logika, zvok izriše view/glasba.js.
   Melodija: takti so ločeni z |, nota je IME+OKTAVA/OSMINKE (brez števila = ena osminka), - je pavza. Vsak takt ima 8 osmink. */
const A = {
  meni: 'D5 B4 D5/2 G5/2 D5/2 | B4 C5 D5/2 B4/2 G4/2 | E5 C5 E5/2 G5/2 E5/2 | D5 E5 F#5/2 D5/2 A4/2 | D5 B4 D5/2 G5/2 B5/2 | B5 A5 G5/2 E5/2 B4/2',
  tovarna: 'D4/2 F4 G4 A4/2 F4/2 | - A4 C5 A4 G4/2 F4/2 | E4/2 G4 A4 G4/2 E4/2 | D4/4 -/2 A4 C5 | A4/2 C5 D5 C5/2 A4/2 | G4/2 E4 G4 C5/2 G4/2 | F4/2 Bb4 A4 F4/2 D4/2',
  narava: 'C5/2 F5/2 A5/2 G5 F5 | D5/3 F5 Bb5/4 | G5/2 E5 G5 C5/4 | A5/2 F5/2 C5/4 | D5/2 F5/2 A5/2 D5/2 | Bb5/2 A5 G5 F5/2 D5/2 | E5/2 G5/2 Bb5 G5 E5/2 | F5/6 -/2',
  alcad: 'A4 C5 E5/2 A5/2 E5/2 | F5/3 E5 C5/4 | G4 C5 E5/2 G5/2 E5/2 | D5/3 B4 G4/4 | A4 C5 E5/2 A5/2 C6/2 | A5/3 F5 C5/2 F5/2 | G5 F5 D5/2 B4/2 D5/2 | E5/4 B4/2 -/2',
  podelitev: 'F4 F4 Bb4/2 D5/2 F5/2 | D5/3 Bb4 F4/4 | G4 G4 Eb5/2 G5/2 Eb5/2 | C5/3 D5 C5/4 | F4 F4 Bb4/2 D5/2 F5/2 | Bb5/3 A5 G5/2 D5/2 | Eb5 D5 C5/2 F5 Eb5 C5/2 | Bb4/6 -/2',
};
/** ime, tempo (četrtink na minuto), akordi po taktih (dva v taktu ločuje +), melodija, glasbilo, spremljava in tolkala po osminkah (x = udarec, o = tišji). */
export const SKLADBE = {
  meni: {
    ime: 'Jutranja izmena', kje: 'meni', bpm: 112, solo: 'harmonika', spremljava: 'polka', odmev: 0.1,
    akordi: 'G G C D G Em Am+D G | C G D G C G A D | G G C D G Em Am+D G | Em C Am D',
    melodija: `${A.meni} | C5 D5 E5/2 F#5 E5 D5/2 | G5/3 - D5/2 -/2 | G5/3 E5 C5/2 E5/2 | D5/3 B4 G4/2 B4/2 | A4 B4 C5/2 A4/2 F#4/2 | B4/2 D5/2 G5/2 -/2 | G5/3 E5 C5/2 E5/2 | D5/3 E5 D5/2 B4/2 | C#5 E5 A5/2 G5/2 E5/2 | F#5/2 D5/2 A4/2 -/2 | ${A.meni} | C5 E5 A5/2 F#5 A5 F#5/2 | G5/4 -/4 | G5/2 F#5 E5 B4/4 | E5/2 D5 C5 G4/4 | C5/2 E5 A5 G5/2 E5/2 | F#5/2 A5/2 D5/2 -/2`,
    tolkala: { boben: 'x...x...', plocevina: '..x...x.', cin: 'o.o.o.oo', kljuc: '.......o' },
  },
  tovarna: {
    ime: 'Tekoči trak', kje: 'hale', bpm: 104, solo: 'trobenta', spremljava: 'stroj', odmev: 0.16,
    akordi: 'Dm Dm C Dm F C Bb A | Gm Dm Gm A Gm F Bb A | Dm Dm C Dm F C Bb A | Dm Dm C A',
    melodija: `${A.tovarna} | E4/2 C#5/2 A4/2 -/2 | Bb4/2 D5/2 G5/2 D5/2 | A4/3 D5 F5/2 D5/2 | G5 F5 D5 Bb4 G4/2 Bb4/2 | A4/2 C#5/2 E5/4 | D5/2 Bb4 D5 G5/2 F5/2 | C5/3 A4 F4/2 A4/2 | D5 C5 Bb4/2 F4/2 Bb4/2 | A4/2 E4/2 C#4/2 -/2 | ${A.tovarna} | A4/2 G4 E4 C#4/2 E4/2 | -/8 | -/2 D5 D5 -/4 | -/8 | -/2 E5 C#5 A4/2 -/2`,
    tolkala: { boben: 'x..x..x.', plocevina: '....x...', kljuc: 'x.o.o.xo', cin: '.o.o.o.o' },
  },
  narava: {
    ime: 'Malica na prostem', kje: 'mesta, Pohorje, ozemlja na prostem', bpm: 100, solo: 'zvizg', spremljava: 'polka', odmev: 0.2,
    akordi: 'F Bb C F Dm Bb C F | Bb F Gm C Bb F G C | F Bb C F Dm Bb C F',
    melodija: `${A.narava} | D5/2 F5/2 Bb5/3 A5 | A5/2 C5/2 F5/4 | G5/2 Bb5/2 D5/2 G5/2 | E5/3 G5 C6/4 | Bb5/2 F5/2 D5/2 F5/2 | A5/2 F5 A5 C6/4 | B5/2 G5/2 D5/2 G5/2 | C5/2 E5/2 G5/2 -/2 | ${A.narava}`,
    tolkala: { boben: 'x.......', plocevina: '....o...', cin: '..o...o.', kljuc: '......o.' },
  },
  alcad: {
    ime: 'Nočna izmena strežnikov', kje: 'Alcad', bpm: 116, solo: 'pisk', spremljava: 'arpeggio', odmev: 0.24,
    akordi: 'Am F C G Am F G Em | Dm Am Dm E F C Dm E | Am Am F E | Am F C G Am F G Em',
    melodija: `${A.alcad} | D5/2 - F5 A5/2 F5/2 | E5/2 - C5 A4/4 | D5 E5 F5/2 A5/2 D5/2 | G#5/2 E5/2 B4/4 | C5/2 - F5 A5/2 C6/2 | G5/2 E5/2 C5/4 | F5 E5 D5/2 F5/2 A5/2 | G#5/4 E5/2 -/2 | -/8 | -/4 E5 D5 C5 B4 | -/8 | -/8 | ${A.alcad}`,
    tolkala: { boben: 'x...x...', cin: '..x...x.', kljuc: '...o..o.' },
  },
  rjavci: {
    ime: 'Rja ima noge', kje: 'rjavci in šefi', bpm: 92, solo: 'trobenta', spremljava: 'tezko', odmev: 0.18,
    akordi: 'Em Em F Em Em G F B | Am Em Am B C Em F B | Em Em F B',
    melodija: 'E4/2 - F4 G4/2 E4/2 | B4/2 - A4 G4/2 E4/2 | F4/2 A4 C5 A4/2 F4/2 | E4/4 -/4 | E4/2 - F4 G4/2 B4/2 | D5/2 - C5 B4/2 G4/2 | A4/2 F4 A4 C5/2 A4/2 | B4/2 F#4/2 D#4/2 -/2 | A4/2 C5/2 E5/3 D5 | B4/2 G4/2 E4/4 | C5/2 E5/2 A5/2 E5/2 | D#5/3 B4 F#4/4 | G5/2 E5/2 C5/2 G4/2 | B4/2 E5/2 G5/2 E5/2 | F5/2 C5/2 A4/2 F4/2 | F#4/2 A4/2 B4/2 D#5/2 | -/8 | -/2 E5 F5 E5/2 -/2 | -/8 | -/2 D#5 C5 B4/2 -/2',
    tolkala: { boben: 'x.....x.', plocevina: '..o.x...', kljuc: '.o...o.o' },
  },
  podelitev: {
    ime: 'Pokal na mizi', kje: 'podelitev', bpm: 120, solo: 'trobenta', spremljava: 'polka', odmev: 0.16,
    akordi: 'Bb Bb Eb F Bb Gm Cm+F Bb | Eb Bb F Bb Eb Bb C F | Bb Bb Eb F Bb Gm Cm+F Bb',
    melodija: `${A.podelitev} | G5/2 Eb5/2 Bb4/2 Eb5/2 | F5/3 D5 Bb4/4 | C5 D5 Eb5/2 C5/2 A4/2 | D5/2 F5/2 Bb5/2 -/2 | G5/2 Eb5 G5 Bb5/4 | F5/2 D5/2 Bb4/4 | C5 E5 G5/2 Bb5/2 G5/2 | A5/2 F5/2 C5/2 -/2 | ${A.podelitev}`,
    tolkala: { boben: 'x...x...', plocevina: '..x...xx', cin: 'o.o.o.o.' },
  },
};
export const VRSTNI_RED = Object.keys(SKLADBE);

const TON = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const visina = (c, znak) => TON[c] + (znak === '#' ? 1 : znak === 'b' ? -1 : 0);
/** Ime note z oktavo → MIDI. */
export function midi(ime) { const m = /^([A-G])([#b]?)(\d)$/.exec(ime); if (!m) throw new Error('nota ' + ime); return 12 * (+m[3] + 1) + visina(m[1], m[2]); }
/** Akord → { t: temeljni ton 0–11, toni: [3 tonov 0–11] } */
export function akord(ime) { const m = /^([A-G])([#b]?)(m?)$/.exec(ime); if (!m) throw new Error('akord ' + ime); const t = (visina(m[1], m[2]) + 12) % 12; return { t, toni: [0, m[3] ? 3 : 4, 7].map(x => (t + x) % 12) }; }
/** Takti akordov: [[{ akord, od, do }]] v osminkah. */
export const akordi = s => s.akordi.replace(/\|/g, ' ').trim().split(/\s+/).map(t => { const q = t.split('+').map(akord); return q.map((a, i) => ({ a, od: i * 8 / q.length, do: (i + 1) * 8 / q.length })); });
/** Melodija po taktih: [[{ m, od, n }]]; m = null je pavza. */
export const melodija = s => s.melodija.split('|').map(t => { let od = 0; return t.trim().split(/\s+/).map(x => { const [ime, n = '1'] = x.split('/'), q = { m: ime === '-' ? null : midi(ime), od, n: +n }; od += +n; return q; }); });
/** Ton akorda najbliže višini cilj. */
const blizu = (ton, cilj) => { const m = cilj - ((cilj - ton) % 12 + 12) % 12; return cilj - m > 6 ? m + 12 : m; };

/** Skladba → { trajanje, takt, osnova: [{ i, m, t, d, v }], napetost: [...] } v sekundah. */
export function compose(id) {
  const s = SKLADBE[id]; if (!s) return null;
  const o = 30 / s.bpm, takti = akordi(s), mel = melodija(s), osnova = [], napetost = [], takt = 8 * o;
  const da = (v, i, m, b, k, n, g) => v.push({ i, m, t: (b * 8 + k) * o, d: n * o, v: g });
  mel.forEach((t, b) => { for (const q of t) if (q.m !== null) da(osnova, s.solo, q.m, b, q.od, q.n * 0.92, q.od % 4 ? 0.26 : 0.3); });
  takti.forEach((t, b) => {
    for (const { a, od, do: konec } of t) {
      const r = blizu(a.t, 40), kv = r + 7 > 47 ? r - 5 : r + 7, c = a.toni.map(x => blizu(x, 62));
      for (let k = od; k < konec; k++) {
        const v = k % 4, g = k - od;
        if (s.spremljava === 'polka') { if (k % 4 === 0) da(osnova, 'bas', g % 8 ? kv : r, b, k, 1.6, 0.42); if (v === 2) for (const m of c) da(osnova, 'meh', m, b, k, 0.8, 0.075); if (v === 3 && b % 4 === 3) for (const m of c) da(osnova, 'meh', m, b, k, 0.6, 0.05); }
        if (s.spremljava === 'stroj') { if ('x..x..xx'[k] === 'x') da(osnova, 'bas', k === 6 ? kv : r, b, k, 1.1, 0.42); if (k === 2 || k === 5) for (const m of c) da(osnova, 'meh', m, b, k, 0.7, 0.07); }
        if (s.spremljava === 'arpeggio') { da(osnova, 'arp', blizu(a.toni[[0, 1, 2, 1][v]], v === 2 ? 74 : 67), b, k, 0.9, 0.11); if (k % 2 === 0) da(osnova, 'bas', r, b, k, k % 4 ? 0.7 : 1.4, k % 4 ? 0.26 : 0.4); }
        if (s.spremljava === 'tezko') { if (k === 0 || k === 4 || k === 6) da(osnova, 'bas', k === 4 ? kv - (kv > 43 ? 12 : 0) : r, b, k, 1.5, 0.5); if (k === 0) for (const m of c) da(osnova, 'meh', m - 12, b, k, 7, 0.045); }
      }
      // napetost: utrip basa v osminkah, visok dvoglasen tremolo in ura
      for (let k = od; k < konec; k++) { da(napetost, 'utrip', r, b, k, 0.7, k % 4 ? 0.3 : 0.42); da(napetost, 'arp', blizu(a.toni[k % 2 ? 2 : 0], 79), b, k, 0.5, 0.07); }
    }
    for (const [i, vz] of Object.entries(s.tolkala)) for (let k = 0; k < 8; k++) if (vz[k] !== '.') da(osnova, i, 60, b, k, 0.5, { boben: 0.5, plocevina: 0.2, cin: 0.07, kljuc: 0.1 }[i] * (vz[k] === 'o' ? 0.6 : 1));
    for (let k = 0; k < 8; k += 2) da(napetost, 'kljuc', 60, b, k, 0.5, k % 4 ? 0.09 : 0.14);
    if (b % 2 === 0) da(napetost, 'boben', 60, b, 0, 0.5, 0.45); if (b % 4 === 3) for (const k of [4, 5, 6, 6.5, 7, 7.5]) da(napetost, 'plocevina', 60, b, k, 0.4, 0.05 + (k - 4) * 0.03);
  });
  const red = (a, b) => a.t - b.t;
  return { trajanje: takti.length * takt, takt, odmev: s.odmev, osnova: osnova.sort(red), napetost: napetost.sort(red) };
}
/** Disonance: daljše note na težkih dobah, ki niso v akordu in so pol tona ali tritonus od njegovega tona temelja. */
export function disonance(id) {
  const s = SKLADBE[id], a = akordi(s), out = [];
  melodija(s).forEach((t, b) => { for (const q of t) if (q.m !== null && q.od % 2 === 0 && q.n >= 2) { const k = a[b].find(x => q.od >= x.od && q.od < x.do).a, p = q.m % 12; if (!k.toni.includes(p) && k.toni.some(x => [1, 11].includes((p - x + 12) % 12))) out.push(`${b + 1}. takt, ${q.od}: ${q.m}`); } });
  return out;
}
