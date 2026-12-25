/* ALUMINIJADA — sinteza.js: note skladbe → posnetek (Float32Array) v čistem JS. Vsak različen ton se izračuna enkrat in se nato samo prišteva, zato je minuta glasbe izrisana v delčku sekunde. Brez WebAudio, preverljivo v Node. */
export const RATE = 24000;
const REP = 2, N = 2048, TAU = Math.PI * 2, hz = m => 440 * 2 ** ((m - 69) / 12);

/** Ena perioda iz harmonskih tonov: amp(n, frekvenca) → glasnost n-tega tona; nad 11 kHz jih ni, zato ni popačenja. */
function perioda(f, amp) {
  const t = new Float32Array(N + 1); for (let n = 1; n * f < 11000 && n < 60; n++) { const a = amp(n, n * f); if (Math.abs(a) < 0.0004) continue; const w = TAU * n / N; for (let i = 0; i < N; i++) t[i] += a * Math.sin(w * i); }
  t[N] = t[0]; return t;
}
const zaga = rez => (n, f) => 0.64 / n / (1 + (f / rez) ** 2), kvadrat = rez => (n, f) => (n & 1 ? 0.9 / n / (1 + (f / rez) ** 2) : 0);
const SUM = (() => { const d = new Float32Array(RATE); let x = 7; for (let i = 0; i < d.length; i++) { x = (x * 48271) % 2147483647; d[i] = x / 1073741823.5 - 1; } return d; })();

/** En ton glasnosti 1. */
export function ton(i, m, d) {
  const f = hz(m); let out = null;
  const nov = L => (out = new Float32Array(Math.ceil(L * RATE)));
  const drzi = (nabeg, izzven) => { const a = nabeg * RATE, k = d * RATE, z = izzven * RATE; for (let j = 0; j < out.length; j++) out[j] *= Math.min(1, j / a) * (j > k ? Math.max(0, 1 - (j - k) / z) : 1); };
  const udar = L => { const k = Math.log(0.001) / (L * RATE); for (let j = 0; j < out.length; j++) out[j] *= Math.min(1, j / 60) * Math.exp(k * j) * Math.min(1, (out.length - j) / 60); };
  const val = (t, ff, g, vib = 0) => { let p = 0; for (let j = 0; j < out.length; j++) { const q = p * N, a = q | 0; out[j] += g * (t[a] + (t[a + 1] - t[a]) * (q - a)); p += ff / RATE * (vib && j > RATE * 0.25 ? 1 + vib * Math.min(1, j / RATE - 0.25) * Math.sin(TAU * 5.5 * j / RATE) : 1); p -= p | 0; } };
  const sinus = (ff, g) => { const w = TAU * ff / RATE; for (let j = 0; j < out.length; j++) out[j] += g * Math.sin(w * j); };
  /** Šum skozi pasovno sito (enostavno resonančno). */
  const hrup = (ff, Q, g) => { const s = 2 * Math.sin(Math.PI * Math.min(ff, 3000) / RATE); let l = 0, b = 0; for (let j = 0; j < out.length; j++) { l += s * b; const h = SUM[(j + 977) % RATE] - l - b / Q; b += s * h; out[j] += g * b; } };
  /** Samo najvišji del šuma: razlika sosednjih vzorcev. */
  const sik = g => { for (let j = 0; j < out.length; j++) out[j] += g * (SUM[(j + 2) % RATE] - 2 * SUM[(j + 1) % RATE] + SUM[j % RATE]) / 2.5; };
  switch (i) {
    case 'harmonika': nov(d + 0.07); { const t = perioda(f, zaga(2300)); val(t, f, 0.36); val(t, f * 1.006, 0.32); val(t, f * 0.5, 0.12); } drzi(0.03, 0.06); break;
    case 'trobenta': { nov(d + 0.08); const svetel = perioda(f, zaga(Math.min(3600, f * 4.5))), temen = perioda(f, zaga(Math.min(1500, f * 1.8))); val(svetel, f, 0.75, 0.004); const x = out; nov(d + 0.08); val(temen, f, 0.85, 0.004); for (let j = 0; j < out.length; j++) { const k = j < 1700 ? j / 1700 : Math.max(0.35, 1 - (j - 1700) / RATE * 1.4); out[j] = out[j] * (1 - k) + x[j] * k; } drzi(0.03, 0.07); break; }
    case 'zvizg': nov(d + 0.1); val(perioda(f, n => [0, 1, 0.07, 0.02][n] || 0), f, 0.9, 0.009); drzi(0.05, 0.1); break;
    case 'pisk': nov(d + 0.09); val(perioda(f, kvadrat(1700)), f, 0.45); val(perioda(f, zaga(900)), f * 1.004, 0.4); drzi(0.008, 0.08); break;
    case 'meh': nov(d + 0.06); { const t = perioda(f, zaga(1200)); val(t, f, 0.6); val(t, f * 0.995, 0.5); } drzi(0.02, 0.05); break;
    case 'bas': { const L = Math.max(0.16, d) + 0.14; nov(L); val(perioda(f, n => [0, 1, 0.34, 0.14, 0.06][n] || 0), f, 1); udar(L * 1.4); break; }
    case 'utrip': nov(0.22); val(perioda(f, zaga(420)), f, 1.2); udar(0.24); break;
    case 'arp': nov(0.3); val(perioda(f, n => [0, 1, 0.25, 0.1][n] || 0), f, 1); udar(0.32); break;
    case 'boben': { nov(0.26); let p = 0; for (let j = 0; j < out.length; j++) { p += (46 + 84 * Math.exp(-j / RATE * 26)) / RATE; out[j] = Math.sin(TAU * p); } udar(0.3); break; }
    case 'cin': nov(0.06); sik(0.8); udar(0.06); break;
    case 'plocevina': nov(0.17); hrup(2300, 1.2, 0.8); sinus(317, 0.35); sinus(523, 0.25); sinus(871, 0.18); udar(0.17); break;      // udarec po pločevini
    case 'kljuc': nov(0.3); sinus(1870, 0.6); sinus(2990, 0.35); sinus(4710, 0.2); udar(0.3); break;                              // ključ ob cev: neubrani delni toni
    default: throw new Error('glasbilo ' + i);
  }
  return out;
}

/** Note → { d, vrh, rms }. Odmev in izzven čez konec se prištejeta na začetek, zato zanka nima šiva. oddih() se kliče med deli, da glavna nit diha. */
export async function sestavi(note, trajanje, odmev, { rms = 0.06, vrh = 0.5, oddih = null } = {}) {
  const n = Math.round(trajanje * RATE), suho = new Float32Array(n + REP * RATE), mokro = new Float32Array(n + REP * RATE), toni = new Map(), BREZ = new Set(['bas', 'utrip', 'boben', 'cin']); let ob = performance.now();
  const dihaj = async () => { if (oddih && performance.now() - ob > 6) { await oddih(); ob = performance.now(); } };
  for (const q of note) {
    const k = `${q.i}/${q.m}/${q.d.toFixed(3)}`; let t = toni.get(k); if (!t) { toni.set(k, t = ton(q.i, q.m, q.d)); }
    const od = Math.round(q.t * RATE), kam = BREZ.has(q.i) ? null : mokro; for (let j = 0; j < t.length; j++) { const x = t[j] * q.v; suho[od + j] += x; if (kam) kam[od + j] += x; }
    await dihaj();
  }
  // odmev: povratna zakasnitev 0,23 s z mehkejšimi visokimi toni
  const z = Math.round(0.23 * RATE), o = new Float32Array(suho.length); let l = 0; for (let j = z; j < o.length; j++) { l += 0.42 * (mokro[j - z] + 0.34 * o[j - z] - l); o[j] = l; } await dihaj();
  const d = new Float32Array(n); for (let j = 0; j < suho.length; j++) d[j < n ? j : j - n] += suho[j] + odmev * o[j]; await dihaj();
  let v = 0, r = 0; for (let j = 0; j < n; j++) { const x = Math.abs(d[j]); r += x * x; if (x > v) v = x; }
  const e = Math.sqrt(r / n), k = Math.min(rms / (e || 1), vrh / (v || 1)); for (let j = 0; j < n; j++) d[j] *= k;
  return { d, vrh: v * k, rms: e * k };
}
