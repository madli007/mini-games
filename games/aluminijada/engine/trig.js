/* ALUMINIJADA — trig.js: sinus in kosinus iz tabele za kote 0–1023 (polni krog; 0 = desno, 256 = gor).
   Tabela nastane samo s + − × ÷, zato je v vseh brskalnikih enaka; Math.sin tu ni dovoljen. */
const N = 1024, PI = 3.141592653589793;
export const SIN = new Float64Array(N);
for (let i = 0; i <= 256; i++) {
  const x = i * PI / 512;
  let s = x, t = x;
  for (let k = 1; k < 12; k++) { t = -t * x * x / ((2 * k) * (2 * k + 1)); s += t; }
  s = Math.round(s * 65536) / 65536;
  SIN[i] = s; SIN[512 - i] = s;
  if (i) { SIN[512 + i] = -s; SIN[(N - i) & (N - 1)] = -s; }
}
export const sin = a => SIN[a & 1023];
export const cos = a => SIN[(a + 256) & 1023];
/** Isti naklon, obrnjen v drugo smer (levo ↔ desno). */
export const mirror = a => (512 - a) & 1023;
/** Kaže kot v desno polovico? */
export const facesRight = a => { a &= 1023; return a < 256 || a > 768; };
