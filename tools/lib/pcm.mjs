// PCM — pcm.mjs: obdelava AI zvoka kot čista logika (branje in pisanje WAV, obrez tišine, glasnost po BS.1770, omejevalnik vrhov, sklenjena zanka, meritve); kliče jo tools/zvok.mjs.
// Zvok je { sr, ch: [Float32Array, …] }. Brez uvozov node:, da jo testi poženejo tudi v brskalniku.

export const db = (x) => 20 * Math.log10(Math.max(1e-9, x));
const lin = (d) => 10 ** (d / 20);
const imeKosa = (v, i) => String.fromCharCode(v.getUint8(i), v.getUint8(i + 1), v.getUint8(i + 2), v.getUint8(i + 3));

/** WAV (PCM 16/24/32 bit ali float 32) iz ArrayBuffer ali Buffer. */
export function beriWav(b) {
  const v = b.buffer ? new DataView(b.buffer, b.byteOffset, b.byteLength) : new DataView(b);
  if (v.byteLength < 44 || imeKosa(v, 0) !== 'RIFF' || imeKosa(v, 8) !== 'WAVE') throw new Error('ni datoteka WAV');
  let f = null, od = 0, n = 0;
  for (let i = 12; i + 8 <= v.byteLength;) {
    const k = imeKosa(v, i), len = v.getUint32(i + 4, true);
    if (k === 'fmt ') { let t = v.getUint16(i + 8, true); if (t === 0xfffe) t = v.getUint16(i + 32, true); f = { t, c: v.getUint16(i + 10, true), sr: v.getUint32(i + 12, true), bit: v.getUint16(i + 22, true) }; }
    if (k === 'data') { od = i + 8; n = Math.min(len, v.byteLength - od); break; }      // pretočni zapis ima lahko dolžino 0xffffffff
    i += 8 + len + (len & 1);
  }
  if (!f || !od) throw new Error('WAV brez podatkov');
  const w = f.bit / 8, beri = f.t === 3 && f.bit === 32 ? (i) => v.getFloat32(i, true) : f.t === 1 && f.bit === 16 ? (i) => v.getInt16(i, true) / 32768 : f.t === 1 && f.bit === 24 ? (i) => (v.getInt8(i + 2) * 65536 + v.getUint16(i, true)) / 8388608 : f.t === 1 && f.bit === 32 ? (i) => v.getInt32(i, true) / 2147483648 : null;
  if (!beri) throw new Error(`zapis WAV ni podprt (vrsta ${f.t}, ${f.bit} bit)`);
  const len = Math.floor(n / w / f.c), ch = Array.from({ length: f.c }, () => new Float32Array(len));
  for (let i = 0, p = od; i < len; i++) for (let c = 0; c < f.c; c++, p += w) ch[c][i] = beri(p);
  return { sr: f.sr, ch };
}

/** 16-bitni WAV kot Uint8Array. */
export function pisiWav({ sr, ch }) {
  const c = ch.length, n = ch[0].length, b = new Uint8Array(44 + n * c * 2), v = new DataView(b.buffer), s = (i, t) => { for (let k = 0; k < 4; k++) b[i + k] = t.charCodeAt(k); };
  s(0, 'RIFF'); v.setUint32(4, 36 + n * c * 2, true); s(8, 'WAVE'); s(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, c, true); v.setUint32(24, sr, true); v.setUint32(28, sr * c * 2, true); v.setUint16(32, c * 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * c * 2, true);
  for (let i = 0, p = 44; i < n; i++) for (let k = 0; k < c; k++, p += 2) v.setInt16(p, Math.max(-32768, Math.min(32767, Math.round(ch[k][i] * 32767))), true);
  return b;
}

export const vrh = ({ ch }) => ch.reduce((m, x) => { for (const s of x) { const a = Math.abs(s); if (a > m) m = a; } return m; }, 0);
export const rezi = ({ sr, ch }, a, b) => ({ sr, ch: ch.map((x) => x.slice(a, b)) });
export const mono = ({ sr, ch }) => (ch.length < 2 ? { sr, ch } : { sr, ch: [ch[0].map((_, i) => ch.reduce((s, x) => s + x[i], 0) / ch.length)] });
export const okrepi = ({ sr, ch }, d) => ({ sr, ch: ch.map((x) => x.map((s) => s * lin(d))) });

/** Ovojnica RMS v oknih po ms. */
function ovojnica({ sr, ch }, ms = 5) {
  const w = Math.max(1, Math.round(sr * ms / 1000)), out = new Float32Array(Math.floor(ch[0].length / w));
  for (let i = 0; i < out.length; i++) { let s = 0; for (const x of ch) for (let k = i * w; k < (i + 1) * w; k++) s += x[k] * x[k]; out[i] = Math.sqrt(s / w / ch.length); }
  return { w, o: out };
}

/** Prvi vzorec, glasnejši od praga (dB pod vrhom). */
export function zacetek(z, prag = -36) {
  const m = vrh(z) * lin(prag); let best = z.ch[0].length;
  if (!m) return best;
  for (const x of z.ch) { const i = x.findIndex((s) => Math.abs(s) >= m); if (i >= 0 && i < best) best = i; }
  return best;
}
/** Tišina na začetku v ms. */
export const tisina = (z, prag = -36) => 1000 * zacetek(z, prag) / z.sr;

/** Obreže tišino na začetku (pusti 2 ms in kratek vzpon) in na koncu; najvec = najdaljši dovoljeni posnetek v s, bledi = iztek v s. */
export function obrezi(z, { najvec = 0, bledi = 0.03, prag = -36, konec = -52 } = {}) {
  const { sr } = z, a = Math.max(0, zacetek(z, prag) - Math.round(sr * 0.002)), { w, o } = ovojnica(z), top = o.reduce((m, x) => Math.max(m, x), 0) * lin(konec);
  let e = o.length; while (e > 0 && o[e - 1] < top) e--;
  let b = Math.min(z.ch[0].length, e * w + Math.round(sr * 0.02)); if (najvec) b = Math.min(b, a + Math.round(sr * najvec));
  const out = rezi(z, a, Math.max(a + 1, b)), n = out.ch[0].length, up = Math.min(n, Math.round(sr * 0.001)), dn = Math.min(n, Math.round(sr * bledi));
  for (const x of out.ch) { for (let i = 0; i < up; i++) x[i] *= i / up; for (let i = 0; i < dn; i++) x[n - 1 - i] *= (i / dn) ** 2; }
  return out;
}

/** Filter K iz BS.1770, preračunan na poljubno frekvenco vzorčenja. */
function filterK(x, sr) {
  const biq = (d, b0, b1, b2, a1, a2) => { const y = new Float32Array(d.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < d.length; i++) { const s = b0 * d[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = d[i]; y2 = y1; y1 = s; y[i] = s; } return y; };
  let K = Math.tan(Math.PI * 1681.974450955533 / sr), Q = 0.7071752369554196; const Vh = 10 ** (3.999843853973347 / 20), Vb = Vh ** 0.4996667741545416; let a0 = 1 + K / Q + K * K;
  const y = biq(x, (Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0);
  K = Math.tan(Math.PI * 38.13547087602444 / sr); Q = 0.5003270373238773; a0 = 1 + K / Q + K * K;
  return biq(y, 1, -2, 1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0);
}
/** Glasnost blokov po ms (moč), s 75 % prekrivanjem. Mono šteje kot dva enaka kanala, ker ga slišimo iz obeh zvočnikov. */
function bloki({ sr, ch }, ms) {
  const w = Math.round(sr * ms / 1000), h = Math.max(1, w >> 2), n = ch[0].length, k = ch.map((x) => filterK(x, sr)), out = [], dva = ch.length === 1 ? 2 : 1;
  for (let i = 0; i === 0 || i + w <= n; i += h) { let s = 0; for (const x of k) for (let j = i; j < Math.min(n, i + w); j++) s += x[j] * x[j]; out.push(dva * s / w); }
  return out;
}
const lufs = (p) => -0.691 + 10 * Math.log10(Math.max(1e-12, p)), povp = (l) => l.reduce((a, b) => a + b, 0) / (l.length || 1);
/** Povprečna glasnost skladbe (LUFS, z vrati). */
export function glasnost(z) { let l = bloki(z, 400).filter((p) => lufs(p) > -70); const m = lufs(povp(l)) - 10; l = l.filter((p) => lufs(p) > m); return lufs(povp(l)); }
/** Glasnost učinka: najglasnejših 100 ms (LUFS). */
export const glasnostUcinka = (z) => lufs(bloki(z, 100).reduce((a, b) => Math.max(a, b), 0));

/** Omejevalnik: pred vrhom gladko zniža glasnost, da nič ne preseže meje (dB). */
export function omeji({ sr, ch }, meja = -1.5) {
  const top = lin(meja), n = ch[0].length, w = Math.round(sr * 0.002), g = new Float32Array(n).fill(1); let kaj = false;
  for (let i = 0; i < n; i++) { let a = 0; for (const x of ch) a = Math.max(a, Math.abs(x[i])); if (a > top) { kaj = true; const q = top / a; for (let j = Math.max(0, i - w); j <= Math.min(n - 1, i + w); j++) if (g[j] > q) g[j] = q; } }
  if (!kaj) return { sr, ch };
  const c = new Float64Array(n + 1), f = new Float32Array(n);     // drseče povprečje čez okno, v katerem je minimum že razširjen, zato meja drži
  for (let i = 0; i < n; i++) c[i + 1] = c[i] + g[i];
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - w), b = Math.min(n, i + w + 1); f[i] = (c[b] - c[a]) / (b - a); }
  return { sr, ch: ch.map((x) => x.map((v, i) => Math.max(-top, Math.min(top, v * f[i])))) };
}
/** Izenači na cilj (LUFS); kako = glasnost ali glasnostUcinka. Omejevalnik glasnost malo zniža, zato v nekaj krogih popravi. */
export function izenaci(z, cilj, kako, meja = -1.5) {
  let d = cilj - kako(z), out = z;
  for (let i = 0; i < 4; i++) { out = omeji(okrepi(z, d), meja); const r = cilj - kako(out); if (Math.abs(r) < 0.2) break; d += r; }
  return out;
}

/** Podobnost ritma: korelacija prirastkov ovojnice med začetkom in odsekom od l. */
function podobnost(o, l, n) { let ab = 0, aa = 0, bb = 0; for (let i = 1; i < n; i++) { const a = Math.max(0, o[i] - o[i - 1]), b = Math.max(0, o[l + i] - o[l + i - 1]); ab += a * b; aa += a * a; bb += b * b; } return ab / (Math.sqrt(aa * bb) || 1); }

/**
 * Sklene skladbo v zanko: poišče dolžino, pri kateri se rep ritmično ujema z začetkom, rep s prelivom enake moči vgradi v začetek
 * in izbere mesto spoja z najmanjšim skokom. Rob (s) doda pred zanko njen konec in za njo njen začetek, da stiskanje spoja ne pokvari.
 * Vrne { z, od, do, ritem }: v predvajalniku loopStart = od, loopEnd = do (sekunde).
 */
export function zanka(vhod, { preliv = 2, isci = 8, rob = 0.05 } = {}) {
  const a = zacetek(vhod, -40), { w: w0, o: o0 } = ovojnica(vhod, 20), sred = [...o0].sort((x, y) => x - y)[o0.length >> 1] * lin(-14);
  let e = o0.length; while (e > 1 && o0[e - 1] < sred) e--;                                      // izzvenel konec ne sodi v zanko
  const z = rezi(vhod, a, Math.min(vhod.ch[0].length, e * w0)), { sr } = z, n = z.ch[0].length, F = Math.round(sr * preliv);
  if (n < F * 3) throw new Error('skladba je prekratka za zanko');
  const { w, o } = ovojnica(z, 5), f = Math.floor(F / w), max = o.length - f - 1, min = Math.max(f * 2, max - Math.round(isci * sr / w));
  let L = max, best = -2; for (let l = max; l >= min; l--) { const p = podobnost(o, l, f); if (p > best + 1e-6) { best = p; L = l; } }
  const len = L * w, krog = z.ch.map((x) => { const y = x.slice(0, len); for (let i = 0; i < F; i++) { const q = i / F * Math.PI / 2; y[i] = x[i] * Math.sin(q) + x[len + i] * Math.cos(q); } return y; });
  let r = 0, skok = 9; for (let i = 0; i < Math.round(sr * 0.02); i++) { const s = Math.max(...krog.map((x) => Math.abs(x[i] - x[(i + len - 1) % len]))); if (s < skok) { skok = s; r = i; } }
  const R = Math.round(sr * rob), ch = krog.map((x) => { const y = new Float32Array(len + 2 * R); for (let i = 0; i < y.length; i++) y[i] = x[(((i - R + r) % len) + len) % len]; return y; });
  return { z: { sr, ch }, od: R / sr, do: (R + len) / sr, ritem: best };
}
/** Stiskanje spoj malo spremeni: ker rob ponovi konec in začetek, lahko obe meji zanke enako premaknemo tja, kjer je skok najmanjši. */
export function premakniSpoj({ sr, ch }, od, konec, okno = 0.02) {
  const a = Math.round(od * sr), b = Math.round(konec * sr); let r = 0, skok = 9;
  for (let i = -Math.min(a, Math.round(okno * sr)); i <= okno * sr && b + i <= ch[0].length; i++) { const s = Math.max(...ch.map((x) => Math.abs(x[a + i] - x[b + i - 1]))); if (s < skok) { skok = s; r = i; } }
  return [(a + r) / sr, (b + r) / sr];
}
/** Spoj zanke: skok med zadnjim in prvim vzorcem ter glasnost 50 ms okoli spoja glede na celoto (dB). */
export function spoj(z, od, konec) {
  const a = Math.round(od * z.sr), b = Math.round(konec * z.sr), h = Math.round(z.sr * 0.025), rms = (l) => Math.sqrt(l.reduce((s, [i, j]) => s + z.ch.reduce((q, x) => { for (let k = i; k < j; k++) q += x[k] * x[k]; return q; }, 0), 0) / z.ch.length / l.reduce((s, [i, j]) => s + j - i, 0));
  return { skok: Math.max(...z.ch.map((x) => Math.abs(x[a] - x[b - 1]))), nivo: db(rms([[b - h, b], [a, a + h]])) - db(rms([[a, b]])) };
}
