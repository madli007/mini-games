/* ALUMINIJADA — dnevni izziv: rešljivost po dnevih in razpon točk.
   node tools/aluminijada-dnevni.mjs [--dni 400] [--od 2026-12-25] [--tocke] [--vrsta jama]   (--tocke: Mojstrova roka in naključni streli) */
import { karta } from '../games/aluminijada/data/maps/index.js';
import { nastavitveMisije } from '../games/aluminijada/data/kampanja/index.js';
import { dnevni, stevec } from '../games/aluminijada/engine/dnevni.js';
import { createGame } from '../games/aluminijada/engine/state.js';
import { doPoteze, najdi, ustreli, zadetki } from './lib/aluminijada-okno.mjs';
import { opravilo } from './lib/napredek.mjs';

opravilo('simulacija', 'Aluminijada: dnevni izzivi');   // napredek v Orodjarni

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, je = k => process.argv.includes('--' + k);
const n = +arg('dni', 400), od = Date.parse(arg('od', new Date().toISOString().slice(0, 10)) + 'T00:00:00Z'), dan = i => new Date(od + i * 864e5).toISOString().slice(0, 10);
const igra = d => { const q = dnevni(d); return createGame(karta('d:' + d), nastavitveMisije(q.d)); };
const zvon = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) * 1.73;
const slabi = [], po = {}, moj = [], nak = [], naj = [];
for (let i = 0; i < n; i++) {
  if (arg('vrsta') && dnevni(dan(i)).map.vrsta !== arg('vrsta')) continue;
  const d = dan(i), q = dnevni(d), s = igra(d), st = stevec(), m = [];
  if (je('tocke')) { const t = igra(d), sm = stevec(), r = igra(d), sr = stevec();
    for (let k = 0; k < 5; k++) { doPoteze(t, sm); const z = zadetki(t), c = z.length ? z.reduce((a, b) => { const f = v => z.filter(w => Math.abs(w.a - v.a) <= 6 && Math.abs(w.p - v.p) <= 4).length * 20 - v.d; return f(b) > f(a) ? b : a; }) : { a: 60, p: 60 }; ustreli(t, Math.round(c.a + zvon() * 5), Math.max(1, Math.min(100, Math.round(c.p * (1 + zvon() * 0.055)))), sm); ustreli(r, Math.floor(Math.random() * 256), Math.floor(20 + Math.random() * 81), sr); }
    moj.push(sm.tock); nak.push(sr.tock);
  }
  for (let k = 0; k < 5; k++) {
    doPoteze(s, st); const v = najdi(s), o = q.streli[k], kl = q.map.vrsta + ' ' + o.w; (po[kl] ||= [0, 0])[1]++;
    if (!v) { slabi.push(`${d} ${kl} t${k + 1} x${o.x} y${o.y} veter ${o.veter} (zadetkov ${zadetki(s).length})`); po[kl][0]++; m.push(0); ustreli(s, 480, 100, st); } else { m.push(1); ustreli(s, v.a, v.p, st); if (!st.streli.at(-1)?.zadeta) slabi.push(`${d} ${kl} t${k + 1}: motor ne potrdi ${v.a}/${v.p}`); }
  }
  naj.push(st.tock);
}
const pov = a => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : '–'), kv = (a, q) => [...a].sort((x, y) => x - y)[Math.floor(a.length * q)];
console.log(slabi.slice(0, 60).join('\n')); console.log(`dni ${n}, dni z napako ${new Set(slabi.map(q => q.slice(0, 10))).size}, tarč z napako ${slabi.length}/${n * 5}`);
console.log(Object.entries(po).filter(([, v]) => v[0]).map(([k, v]) => `${k} ${v[0]}/${v[1]}`).join(' · ') || 'vse tarče imajo okno ±6/±4'); console.log('točke rešitev (sredina okna):', pov(naj));
if (je('tocke')) console.log(`Mojster ${pov(moj)} (10 % ${kv(moj, 0.1)}, 90 % ${kv(moj, 0.9)}) · naključno ${pov(nak)} (90 % ${kv(nak, 0.9)})`);
