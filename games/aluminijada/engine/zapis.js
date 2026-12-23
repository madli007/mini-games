/* ALUMINIJADA — zapis.js: zapis poteze — vnosi stisnjeni v [tipke, število korakov] in ukazi s korakom; isti za ponovitev, teste, bote in mrežo. */
export function createZapis() { return { n: 0, m: [], c: [] }; }
/** Doda en korak. */
export function zapisi(z, input) {
  const m = input?.m | 0, last = z.m[z.m.length - 1];
  if (last && last[0] === m) last[1]++; else z.m.push([m, 1]);
  if (input?.c) z.c.push([z.n, input.c]);
  z.n++;
}
/** Zaporedje vnosov iz zapisa. */
export function* vnosi(z) {
  let i = 0, q = 0;
  for (const [m, n] of z.m) for (let k = 0; k < n; k++, i++) {
    let c = null;
    if (q < z.c.length && z.c[q][0] === i) c = z.c[q++][1];
    yield { m, c };
  }
}
