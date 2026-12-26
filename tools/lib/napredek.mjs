// NAPREDEK — napredek.mjs: orodja sproti zapisujejo, kaj delajo, v .napredek/ (v .gitignore); kaže jih Orodjarna (tools/orodjarna.mjs).
//   import { opravilo } from './lib/napredek.mjs'; const N = opravilo('simulacija', 'Lane wars: ravnovesje');
//   N.stanje({ n, od, zdaj })   kje je delo      N.napaka('…')   neuspeh      N.konec('ok' | 'napaka' | 'ustavljeno', 'povzetek')
// Simulacijam zadošča ena vrstica: zadnja izpisana vrstica je »zdaj«, konec se zapiše ob izhodu procesa. Napaka pri zapisu dela nikoli ne ustavi.
// Zapis je sinhron, ker testi in simulacije ne spustijo zanke dogodkov. Ena datoteka na zagon; podprocesi istega orodja ne pišejo.
import { mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const MAPA = process.env.MG_NAPREDEK_MAPA || fileURLToPath(new URL('../../.napredek/', import.meta.url));
const HRANI = 40, PREKRATKO = 1500;   // toliko zadnjih zagonov ostane; simulacija, krajša od 1,5 s (npr. izpis pomoči), se ne zapiše
const NIC = { stanje() {}, napaka() {}, konec() {}, prej: null };
const beri = f => { try { return JSON.parse(readFileSync(path.join(MAPA, f), 'utf8').replace(/^\uFEFF/, '')); } catch { return null; } };
const zapisi = (f, o) => { try { writeFileSync(path.join(MAPA, f), JSON.stringify(o)); return true; } catch { return false; } };

/** Zapisi vseh zagonov, najnovejši prvi. */
export function zagoni() {
  let l = [];
  try { l = readdirSync(MAPA).filter(f => /^\d+-\d+\.json$/.test(f)); } catch { /* še ni nobenega zagona */ }
  return l.map(beri).filter(o => o?.zacetek).sort((a, b) => b.zacetek - a.zacetek);
}
export const casi = () => beri('casi.json') || {};
export const shraniCase = c => zapisi('casi.json', c);

/** Začne zapis. vrsta: 'testi' | 'slike' | 'godot' | 'simulacija'; polja: dodatna začetna polja. */
export function opravilo(vrsta, ime, polja = {}) {
  if (process.env.MG_NAPREDEK) return NIC;
  process.env.MG_NAPREDEK = String(process.pid);
  try { mkdirSync(MAPA, { recursive: true }); } catch { return NIC; }
  const args = process.argv.slice(2).join(' '), sim = vrsta === 'simulacija';
  const stari = zagoni(), isti = stari.find(o => o.izid === 'ok' && o.vrsta === vrsta && o.ime === ime && (o.args || '') === args);
  const o = { id: `${Date.now()}-${process.pid}`, pid: process.pid, vrsta, ime, args, zacetek: Date.now(), prej: isti ? isti.konec - isti.zacetek : null, ...polja };
  const f = o.id + '.json', shrani = () => zapisi(f, o);
  for (const x of stari.slice(HRANI - 1)) { try { unlinkSync(path.join(MAPA, x.id + '.json')); } catch { /* */ } }
  shrani();
  const N = {
    prej: o.prej,
    stanje(s) { if (o.konec) return; if ('zdaj' in s && s.zdaj !== o.zdaj) o.zdajOd = Date.now(); Object.assign(o, s); shrani(); },
    napaka(t) { if (o.konec) return; (o.napake ||= []).push(String(t).slice(0, 600)); o.napake = o.napake.slice(0, 20); shrani(); },
    konec(izid, povzetek = '') { if (o.konec) return; o.konec = Date.now(); o.izid = izid; o.povzetek = povzetek; shrani() || shrani(); },
  };
  if (sim) {
    for (const k of ['log', 'error']) {
      const prvi = console[k];
      console[k] = (...a) => { prvi.apply(console, a); const v = String(a[0] ?? '').trim().split('\n').pop().trim(); if (v) N.stanje({ zdaj: v.slice(0, 200) }); };
    }
  }
  process.on('exit', koda => {
    if (sim && !o.konec && !koda && Date.now() - o.zacetek < PREKRATKO) { try { unlinkSync(path.join(MAPA, f)); } catch { /* */ } return; }
    N.konec(koda ? 'napaka' : 'ok', koda ? `izhodna koda ${koda}` : '');
  });
  return N;
}
