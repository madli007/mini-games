/* ALUMINIJADA — prehodnost misij kampanje (preskoka ni, zato mora biti vsaka misija dokazano rešljiva).
   node tools/aluminijada-kampanja.mjs --boji [--n 100] [--misija 1-5,2-1] [--tezavnost kovinar,vajenec,mojster] [--seme x] [--procesov 4]
        igralčevo ekipo vodi bot: uspeh, zvezdice, krogi, trajanje za človeka in čakanje na bote
        --tezavnost sami: igralec vsako potezo takoj konča — koliko opravijo zavezniki brez njega
   … --resitve            predvaja posnete rešitve iz tests/aluminijada-misije/ (dvakrat, isti odtis) in pove, katera ne drži več
   … --posnemi [1-1,…]    znova posname rešitve po navodilih v tools/lib/aluminijada-resitve.mjs (po spremembi motorja, kart ali misij; naloge n-1 … n-12 imajo zahtevano okno strela)
   … --okno               strelske misije: za koliko se smeta spremeniti kot in moč, da strel še uspe */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { setPriority } from 'node:os';
import { fileURLToPath } from 'node:url';
import { MISIJE, misija, nastavitveMisije } from '../games/aluminijada/data/kampanja/index.js';
import { NALOGE, naloga } from '../games/aluminijada/data/naloge.js';
import { karta } from '../games/aluminijada/data/maps/index.js';
import { createGame } from '../games/aluminijada/engine/state.js';
import { odigrajPotezo } from '../games/aluminijada/engine/bots.js';
import { step } from '../games/aluminijada/engine/step.js';
import { vnosi } from '../games/aluminijada/engine/zapis.js';
import { hashGame } from '../games/aluminijada/engine/hash.js';
import { RESITVE, Resevalec, oknoStrela } from './lib/aluminijada-resitve.mjs';
import { opravilo } from './lib/napredek.mjs';

opravilo('simulacija', 'Aluminijada: kampanja');   // napredek v Orodjarni

const arg = (k, d) => { const i = process.argv.indexOf('--' + k), v = process.argv[i + 1]; return i < 0 ? d : v && !v.startsWith('--') ? v : ''; }, has = k => process.argv.includes('--' + k);
const DOM = new URL('../tests/aluminijada-misije/', import.meta.url), pc = v => Math.round(v * 100) + ' %', f1 = v => v.toFixed(1).replace('.', ',');
const BOJNE = ['boj', 'sef', 'obramba'], izbrane = (k, d) => (arg(k) ? arg(k).split(',') : d);

try { setPriority(10); } catch { /* brez pravice ostane običajna prioriteta */ }   // dolgi teki ne smejo ovirati drugega dela

/* ---------- boji ---------- */
/** Ena misija, ki jo namesto igralca igra bot; vrne { z, izid, krog, potez, min, caka }. */
function odigraj(d, t, seme) {
  const c = nastavitveMisije(d), s = createGame(karta(c.map), { ...c, seed: seme }), boti = c.teams.map((q, i) => (i ? q.bot : { t, z: 'napadalen' })), spomin = c.teams.map(() => ({}));
  let clovek = 0, bot = 0, cakanj = 0;
  while (s.stage !== 'konec' && s.turn < 160) { const e = s.units[s.active].team, t0 = s.t; if (!e && t === 'sami') { const p = s.turn; step(s, { m: 0, c: { k: 'konec' } }); for (let i = 0; i < 6000 && s.stage !== 'konec' && (s.turn === p || s.stage !== 'poteza'); i++) step(s, null); } else odigrajPotezo(s, boti[e], spomin[e]); if (e) bot += s.t - t0; else { clovek += (c.tTurn * 0.6 + 6) * 60; cakanj++; } }
  return { z: s.misija.z, izid: s.misija.izid, krog: s.round, potez: s.misija.st.potez, min: (clovek + bot) / 3600, caka: bot / 60 / Math.max(1, cakanj) };
}
async function boji() {
  const n = +arg('n', 100), tez = (arg('tezavnost') || 'kovinar,vajenec,mojster').split(','), ids = izbrane('misija', MISIJE.filter(m => BOJNE.includes(m.vrsta)).map(m => m.id)), seme = arg('seme', 's') || 's', pr = Math.max(1, Math.min(24, +arg('procesov', 4)));
  if (has('kos')) { const [id, t, od, do_] = arg('kos').split(','); const out = []; for (let i = +od; i < +do_; i++) out.push(odigraj(misija(id), t, `${seme}/${id}/${i}`)); process.stdout.write(JSON.stringify(out)); return; }
  const delo = ids.flatMap(id => tez.flatMap(t => Array.from({ length: Math.ceil(n / 10) }, (_, i) => [id, t, i * 10, Math.min(n, i * 10 + 10)]))), R = {};
  const kos = d => new Promise((da, ne) => execFile(process.execPath, [fileURLToPath(import.meta.url), '--boji', '--seme', seme, '--kos', d.join(',')], { maxBuffer: 1 << 26 }, (e, o) => (e ? ne(e) : da(JSON.parse(o)))));
  await Promise.all(Array.from({ length: pr }, async () => { for (let d; (d = delo.shift());) (R[d[0] + d[1]] ||= []).push(...await kos(d)); }));
  const po = (l, k) => l.reduce((a, q) => a + q[k], 0) / Math.max(1, l.length);
  console.log(`misija  igra       uspeh   ★★ in ★★★ od uspehov      vse 3   krog  potez  minut (90 %)  čakanje  neuspehi    n = ${n}`);
  for (const id of ids) for (const t of tez) {
    const l = R[id + t], u = l.filter(q => q.z), d = u.length || 1, raz = {}; for (const q of l) if (!q.z) raz[q.izid] = (raz[q.izid] || 0) + 1; const mm = l.map(q => q.min).sort((a, b) => a - b);
    console.log(`${id.padEnd(7)} ${t.padEnd(9)} ${pc(u.length / l.length).padStart(6)}   ${pc(u.filter(q => q.z & 2).length / d).padStart(5)} / ${pc(u.filter(q => q.z & 4).length / d).padStart(5)}         ${pc(u.filter(q => q.z === 7).length / d).padStart(6)}  ${f1(po(u, 'krog')).padStart(5)}  ${f1(po(u, 'potez')).padStart(5)}  ${f1(po(l, 'min')).padStart(5)} (${f1(mm[Math.floor(mm.length * 0.9)])})   ${f1(po(l, 'caka')).padStart(5)} s   ${JSON.stringify(raz)}`);
  }
}

/* ---------- rešitve ---------- */
const pot = (id, k) => new URL(`${id}-${k}.json`, DOM);
/** Predvaja posnetek; vrne { z, odtis, konec }. */
export function predvajaj(r) { const c = nastavitveMisije(misija(r.misija) || naloga(r.misija)), s = createGame(karta(c.map), c); for (const v of vnosi(r.zapis)) step(s, v); for (let i = 0; i < 3000 && s.stage !== 'konec'; i++) step(s, null); return { z: s.misija.z, odtis: hashGame(s), konec: s.stage === 'konec', potez: s.misija.st.potez }; }
function resitve() {
  let napak = 0;
  for (const m of [...MISIJE.filter(q => !BOJNE.includes(q.vrsta)), ...NALOGE]) for (const k of [1, 3]) {
    if (!existsSync(pot(m.id, k))) { console.log(`✘ ${m.id} za ${k === 1 ? '★' : '★★★'}: ni posnetka`); napak++; continue; }
    const r = JSON.parse(readFileSync(pot(m.id, k), 'utf8')), a = predvajaj(r), b = predvajaj(r), ok = a.konec && a.odtis === b.odtis && a.odtis === r.odtis && (k === 1 ? a.z & 1 : a.z === 7);
    console.log(`${ok ? '✔' : '✘'} ${m.id} za ${k === 1 ? '★  ' : '★★★'}: z ${a.z}, ${a.potez} potez${a.odtis === r.odtis ? '' : ', odtis je drugačen (posnemi znova)'}`); if (!ok) napak++;
  }
  process.exitCode = napak ? 1 : 0;
}
function posnemi() {
  mkdirSync(DOM, { recursive: true });
  for (const id of izbrane('posnemi', Object.keys(RESITVE))) for (const k of [1, 3]) {
    if (arg('za') && +arg('za') !== k) continue;
    const g = new Resevalec(id); let err = ''; try { RESITVE[id][k](g); g.pocakaj(); } catch (e) { err = e.message; if (has('debug')) console.error(e); }
    const z = g.s.misija.z, ok = g.s.stage === 'konec' && (k === 1 ? z & 1 : z === 7);
    console.log(`${ok ? '✔' : '✘'} ${id} za ${k}: z ${z}, izid ${g.s.misija.izid}, potez ${g.s.misija.st.potez}, čas ${f1(g.s.misija.st.cas / 60)} s, x ${Math.round(g.zadnji?.x ?? 0)} y ${Math.round(g.zadnji?.y ?? 0)} ${err}`);
    if (ok) writeFileSync(pot(id, k), JSON.stringify({ misija: id, za: k, z, odtis: hashGame(g.s), zapis: g.zapis }) + '\n');
  }
}
if (has('boji')) await boji();
else if (has('resitve')) resitve();
else if (arg('posnemi') != null) posnemi();
else if (has('okno')) oknoStrela();
else console.log('Uporaba: --boji [--n 100] | --resitve | --posnemi [id,…] | --okno');
