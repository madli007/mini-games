/* =====================================================================
   MOTORIST — generate.js: generator naključnih prog. Čista logika brez DOM-a (testi: tests/motorist4.js).
   generateTrack(opts) → { T, hints, seed }: isto seme in iste nastavitve dajo isto progo na vsaki napravi.
   Prevoznost preveri bot (gen-verify.js), v brskalniku v Web Workerju (gen-worker.js).
   Vsaka sprememba odsekov ali pravil sestave MORA povečati GEN_VERSION (stare povezave se ne smejo tiho spremeniti).
   Dnevna proga (daily.js) ima svoje odseke in se s tem ne spreminja.
   ===================================================================== */
import { rng, hashString } from '../../shared/util.js';
import { Builder } from './builder.js';
import { THEMES } from './track.js';

export const GEN_VERSION = 1;
export const DIFFS = { 1: 'Lahka', 2: 'Srednja', 3: 'Težka', 4: 'Zelo težka', 5: 'Nemogoča' };
export const LENGTHS = { kratka: 150, srednja: 300, dolga: 500 };
export const LENGTH_NAME = { kratka: 'kratka', srednja: 'srednja', dolga: 'dolga' };
/** Razmik kontrolnih točk: pred težkim odsekom (hard) najmanj, sicer največ (max) metrov. */
export const CPS = { pogosto: { hard: 20, max: 40, name: 'pogosto' }, obicajno: { hard: 32, max: 70, name: 'običajno' }, redko: { hard: 60, max: 120, name: 'redko' } };
export const FOCUS = { mesano: 'mešano', skoki: 'več skokov', plezanje: 'več plezanja' };
export const SEED_ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
/** Težek odsek: pred njim je kontrolna točka, med dvema je ravnina za zalet. */
export const HARD = 3;
const MAX_CPS = 30;

const h1 = v => Math.round(v * 10) / 10;
const F = ['gradbisce', 'tovarna'], M = ['gradbisce', 'tovarna', 'neon'], B = ['tovarna', 'neon'];

/**
 * Odseki: id, ime, težavnost d (1–5), približna dolžina len (m), teme (brez = vse), oznaka tag ('skok' | 'plezanje').
 * Mere so iz uradnih prog 1–20 (sklop 1 ≈ d 1–2, sklop 2 ≈ d 3, sklop 3 ≈ d 4, sklop 4 ≈ d 5).
 */
export const GPARTS = [
  // 1 — lahki
  { id: 'hribi', name: 'Hribi', d: 1, len: 20, fn: (b, r) => b.hill(h1(r.range(12, 16)), h1(r.range(1.2, 1.8))).flat(6) },
  { id: 'valovi', name: 'Valovi', d: 1, len: 24, fn: (b, r) => b.waves(3, 6, h1(r.range(0.5, 0.6))).flat(6) },
  { id: 'stopnica', name: 'Nizka stopnica', d: 1, len: 10, tag: 'plezanje', fn: (b, r) => b.step(h1(r.range(0.3, 0.4))).flat(10) },
  { id: 'hlod', name: 'Hlod', d: 1, len: 9, fn: (b, r) => b.log(Math.round(r.range(0.2, 0.26) * 100) / 100, true).flat(9) },
  { id: 'podest', name: 'Podest', d: 1, len: 12, fn: (b, r) => b.block(h1(r.range(2.4, 3)), h1(r.range(0.25, 0.35))).flat(12) },
  { id: 'spust', name: 'Spust', d: 1, len: 18, fn: (b, r) => b.ease(10, -h1(r.range(1, 1.6))).flat(8) },
  { id: 'zaboj', name: 'Lahek zaboj', d: 1, len: 10, themes: F, fn: b => b.crate(0.6, 0.35, 15).flat(10) },
  { id: 'led', name: 'Led', d: 1, len: 18, themes: ['zima'], fn: (b, r) => b.ice(r.int(8, 12)).flat(8) },
  { id: 'trak', name: 'Trak naprej', d: 1, len: 20, themes: B, fn: (b, r) => b.belt(r.int(10, 14), 3).flat(8) },
  // 2 — srednji
  { id: 'doskok', name: 'Doskok', d: 2, len: 29, fn: (b, r) => b.ease(10, h1(r.range(1.4, 2))).flat(7).step(-h1(r.range(0.7, 1))).flat(12) },
  { id: 'skok', name: 'Skok', d: 2, len: 30, tag: 'skok', fn: (b, r) => b.flat(4).jump(6, h1(r.range(1.2, 1.4)), h1(r.range(3.5, 4.5)), h1(r.range(0, 0.3)), 10).flat(14) },
  { id: 'gugalnica', name: 'Gugalnica', d: 2, len: 22, fn: (b, r) => b.flat(4).seesaw(r.int(6, 7), h1(r.range(0.8, 0.9))).flat(12) },
  { id: 'most', name: 'Most', d: 2, len: 21, fn: (b, r) => b.flat(4).bridge(r.int(6, 8)).flat(10) },
  { id: 'klanec', name: 'Klanec', d: 2, len: 33, tag: 'plezanje', fn: (b, r) => b.ramp(8, r.int(16, 22)).flat(7).ease(10, -h1(r.range(1, 2))).flat(8) },
  { id: 'otok', name: 'Otok', d: 2, len: 28, tag: 'skok', fn: b => b.flat(4).leap(1.5).island(9, 0.8).leap(1.5, 0.1).flat(12) },
  { id: 'stopnici', name: 'Dve stopnici', d: 2, len: 20, tag: 'plezanje', fn: (b, r) => b.step(h1(r.range(0.5, 0.6))).flat(10).step(h1(r.range(0.4, 0.5))).flat(10) },
  { id: 'hlodi', name: 'Hlodi', d: 2, len: 17, fn: (b, r) => b.log(0.3, true).flat(8).log(Math.round(r.range(0.28, 0.32) * 100) / 100, true).flat(9) },
  { id: 'dvigalo', name: 'Dvigalo', d: 2, len: 17, themes: M, fn: (b, r) => b.lift(5, h1(r.range(2, 2.6)), 9).flat(12) },
  // 3 — težki
  { id: 'visoka', name: 'Visoka stopnica', d: 3, len: 10, tag: 'plezanje', fn: (b, r) => b.step(h1(r.range(0.6, 0.7))).flat(10) },
  { id: 'otoki', name: 'Otoki', d: 3, len: 38, tag: 'skok', fn: b => b.leap(2).island(8).leap(1.8, 0.15).island(8).leap(1.8, 0.15).flat(10) },
  { id: 'strmina', name: 'Strmina', d: 3, len: 28, tag: 'plezanje', fn: (b, r) => b.ramp(8, r.int(26, 30)).flat(8).step(-h1(r.range(1, 1.3))).flat(12) },
  { id: 'velik-skok', name: 'Velik skok', d: 3, len: 32, tag: 'skok', fn: (b, r) => b.jump(6, 1.5, h1(r.range(5, 5.5)), h1(r.range(0.2, 0.4)), 10).flat(14) },
  { id: 'trhel-most', name: 'Trhel most', d: 3, len: 18, fn: b => b.bridge(8, { delay: 0.45 }).flat(10) },
  { id: 'velik-hlod', name: 'Velik hlod', d: 3, len: 10, tag: 'plezanje', fn: (b, r) => b.log(Math.round(r.range(0.34, 0.38) * 100) / 100, true).flat(10) },
  { id: 'gugalnici', name: 'Dve gugalnici', d: 3, len: 26, fn: b => b.seesaw(6, 0.9).flat(8).seesaw(6, 0.9).flat(12) },
  { id: 'jama', name: 'Jama s sodi', d: 3, len: 25, tag: 'skok', themes: F, fn: (b, r) => b.jump(5, 1.1, 0.01).pit(h1(r.range(3.4, 4)), 1.8, 2).flat(14) },
  { id: 'ledni-klanec', name: 'Led na klancu', d: 3, len: 25, tag: 'plezanje', themes: ['zima'], fn: b => { b.ramp(8, 18); b.cover(b.x - 4, 'ice').flat(6).ice(6).flat(5); } },
  { id: 'trak-nazaj', name: 'Trak nazaj', d: 3, len: 18, themes: B, fn: (b, r) => b.belt(r.int(10, 12), -4).flat(6) },
  { id: 'plosca', name: 'Premična plošča', d: 3, len: 21, themes: M, fn: b => b.ferry(9, 4.5, 10).flat(12) },
  // 4 — zelo težki
  { id: 'gugalnice', name: 'Zaporedje gugalnic', d: 4, len: 37, fn: b => b.seesaw(6, 0.9).flat(6).seesaw(7, 1.1).flat(6).seesaw(6, 0.9).flat(12) },
  { id: 'streha', name: 'Stopnica pod streho', d: 4, len: 26, tag: 'plezanje', fn: (b, r) => b.flat(8).roof(8, 2.6).flat(6).step(h1(r.range(0.7, 0.8))).flat(12) },
  { id: 'meter', name: 'Meterska stopnica', d: 4, len: 12, tag: 'plezanje', fn: (b, r) => b.step(h1(r.range(0.8, 0.9))).flat(12) },
  { id: 'dolg-skok', name: 'Dolg skok', d: 4, len: 37, tag: 'skok', fn: (b, r) => b.jump(6, 1.8, h1(r.range(6.5, 7.5)), h1(r.range(0, 0.2)), 11).flat(16) },
  { id: 'ozki-otoki', name: 'Ozki otoki', d: 4, len: 39, tag: 'skok', fn: b => b.leap(2.1, 0.15).island(7, 0.5).leap(2, 0.2).island(7, 0.5).leap(2, 0.2).island(7, 0.5).leap(2, -0.4).flat(10) },
  { id: 'trhli-mostovi', name: 'Trhli mostovi', d: 4, len: 34, fn: b => b.bridge(8, { delay: 0.4 }).flat(8).bridge(8, { delay: 0.4 }).flat(10) },
  { id: 'previs', name: 'Previs', d: 4, len: 28, tag: 'plezanje', fn: b => b.waves(4, 5, 0.6).roof(14, 2.8).flat(8) },
  { id: 'velika-jama', name: 'Velika jama', d: 4, len: 31, tag: 'skok', themes: F, fn: b => b.jump(6, 1.5, 0.01, 0, 10).pit(5, 2, 3).flat(14) },
  { id: 'ledena-strmina', name: 'Ledena strmina', d: 4, len: 22, tag: 'plezanje', themes: ['zima'], fn: b => { b.flat(6).ramp(8, 24); b.cover(b.x - 3, 'ice').flat(8); } },
  { id: 'mocan-trak', name: 'Močan trak nazaj', d: 4, len: 20, themes: B, fn: b => b.belt(14, -5).flat(6) },
  // 5 — nemogoči
  { id: 'globina', name: 'Skok v globino', d: 5, len: 40, tag: 'skok', fn: (b, r) => { const [h, w, dy] = r.pick([[1.8, 8, -0.6], [1.4, 8.5, -2.5], [1.6, 7, -0.4]]); b.jump(6, h, w, dy, 12).flat(18); } },
  { id: 'stena', name: 'Stena', d: 5, len: 27, tag: 'plezanje', fn: (b, r) => b.ramp(r.int(6, 7), r.int(33, 35)).flat(8).step(-h1(r.range(1.5, 1.7))).flat(12) },
  { id: 'stopnica-xl', name: 'Previsoka stopnica', d: 5, len: 14, tag: 'plezanje', fn: b => b.step(1).flat(14) },
  { id: 'most-gugalnica', name: 'Most in gugalnica', d: 5, len: 33, fn: b => b.bridge(8, { delay: 0.3 }).flat(8).seesaw(7, 1).flat(10) },
  { id: 'greben', name: 'Greben z brvjo', d: 5, len: 50, fn: b => b.ease(12, 3).flat(10).bridge(8, { n: 8, delay: 0.45 }).flat(8).seesaw(6, 1).flat(6).seesaw(6, 1).flat(12) },
  { id: 'pekel', name: 'Peklenska jama', d: 5, len: 46, tag: 'skok', themes: ['tovarna'], fn: b => b.belt(12, 5).jump(6, 1.6, 0.01, 0, 11).pit(6.5, 2.4, 5).flat(16) },
  { id: 'ledeni-skok', name: 'Ledeni skok', d: 5, len: 36, tag: 'skok', themes: ['zima'], fn: b => b.ice(8).flat(5).jump(6, 1.2, 7.5, -2.5, 10).flat(18) },
];
const PART = Object.fromEntries(GPARTS.map(p => [p.id, p]));

/** Privzete nastavitve. parts: null = vsi odseki. */
export const DEFAULT_OPTS = { diff: 2, len: 'kratka', theme: 'nakljucno', seed: '', parts: null, cps: 'obicajno', focus: 'mesano' };

/** Seme: velike črke in številke (brez zamenljivih), 1–12 znakov; prazno = ''. */
export const cleanSeed = s => String(s ?? '').toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 12);
/** Naključno seme iz 4 znakov. rand() → [0, 1). */
export const randomSeed = (rand = Math.random) => Array.from({ length: 4 }, () => SEED_ABC[Math.floor(rand() * SEED_ABC.length)]).join('');
/** Novo seme za k-ti ponovni poskus (determinirano). */
export const nextSeed = (seed, k) => randomSeed(rng(`motorist:nakljucna:znova:${seed}:${k}`));

/** Nastavitve v dovoljenih mejah (tudi iz shrambe ali povezave). */
export function normOpts(o = {}) {
  const n = { ...DEFAULT_OPTS };
  const d = Math.round(+o.diff);
  if (d >= 1 && d <= 5) n.diff = d;
  if (LENGTHS[o.len]) n.len = o.len;
  if (o.theme === 'nakljucno' || THEMES.includes(o.theme)) n.theme = o.theme;
  n.seed = cleanSeed(o.seed);
  if (Array.isArray(o.parts)) {
    const ids = [...new Set(o.parts.filter(id => PART[id]))].sort();
    n.parts = ids.length === GPARTS.length ? null : ids;
  }
  if (CPS[o.cps]) n.cps = o.cps;
  if (FOCUS[o.focus]) n.focus = o.focus;
  return n;
}
/** Ali je odsek dovoljen. */
const allowed = (o, p) => !o.parts || o.parts.includes(p.id);
/** Ali so napredne nastavitve spremenjene. */
export const isCustom = o => !!o.parts || o.cps !== 'obicajno' || o.focus !== 'mesano';

export const trackName = seed => 'Naključna ' + seed;
/** Opis proge: seme in nastavitve. */
export function descOf(o, theme) {
  const a = [`Seme ${o.seed}`, DIFFS[o.diff], `${LENGTH_NAME[o.len]} (${LENGTHS[o.len]} m)`, o.theme === 'nakljucno' ? `naključna tema (${theme})` : `tema ${theme}`];
  if (o.cps !== 'obicajno') a.push('kontrolne točke ' + CPS[o.cps].name);
  if (o.focus !== 'mesano') a.push(FOCUS[o.focus]);
  if (o.parts) a.push(`${o.parts.length} vrst odsekov`);
  return (a.join(' · ') + ` · generator v${GEN_VERSION}`).slice(0, 200);
}

/** Uteženo naključje. */
function pickW(r, list, w) {
  const ws = list.map(w), sum = ws.reduce((a, b) => a + b, 0);
  let x = r() * sum;
  for (let i = 0; i < list.length; i++) { x -= ws[i]; if (x < 0) return list[i]; }
  return list[list.length - 1];
}

/**
 * Proga iz nastavitev (brez bota). opts.seed je obvezen (prazno → naključno seme).
 * @returns {{ T, hints, seed, opts, parts: string[], layout: {id, d, x0, x1}[] }}
 */
export function generateTrack(opts) {
  const o = normOpts(opts);
  if (!o.seed) o.seed = randomSeed();
  const r = rng(`motorist:nakljucna:v${GEN_VERSION}:${o.seed}:${o.diff}:${o.len}:${o.theme}:${o.cps}:${o.focus}:${(o.parts || []).join(',')}`);
  const theme = o.theme === 'nakljucno' ? r.pick(THEMES) : o.theme;
  const D = o.diff, L = LENGTHS[o.len], cp = CPS[o.cps];
  let pool = GPARTS.filter(p => p.d <= D && allowed(o, p) && (!p.themes || p.themes.includes(theme)));
  if (!pool.length) pool = GPARTS.filter(p => p.d === 1 && !p.themes);
  const top = Math.max(...pool.map(p => p.d));
  const b = new Builder({ id: 'nakljucna', name: trackName(o.seed), set: 0, theme, desc: descOf(o, theme) });
  b.flat(12);
  let lastCp = b.T.start.x, prev = null, prevHard = false, topDone = false;
  const used = [], layout = [];
  for (let guard = 0; guard < 200; guard++) {
    if (b.x >= L - 8) break;
    const p = b.x / L;
    // začne se lažje; najtežji odseki šele v zadnji tretjini
    const cap = p < 0.2 ? Math.min(top, Math.max(1, D - 2)) : p < 2 / 3 ? Math.min(top, Math.max(1, D - 1)) : top;
    let cand = pool.filter(q => q.d <= cap && q.id !== prev?.id);
    if (p >= 2 / 3 && !topDone && cand.some(q => q.d === top)) cand = cand.filter(q => q.d === top);
    if (!cand.length) cand = pool.filter(q => q.id !== prev?.id);
    if (!cand.length) cand = pool;
    const q = pickW(r, cand, x => (x.d === cap ? 6 : x.d === cap - 1 ? 3 : x.d === cap - 2 ? 1 : 0.3) * (o.focus !== 'mesano' && x.tag === (o.focus === 'skoki' ? 'skok' : 'plezanje') ? 3 : 1));
    if (b.x + q.len > L + 25 && b.x > L * 0.8) break;
    const hard = q.d >= HARD;
    if (hard && prevHard) b.flat(r.int(8, 12));                       // ravnina za zalet med težkima
    const since = b.x - lastCp;
    if (b.T.checkpoints.length < MAX_CPS && b.x < L - (hard ? 2 : 12) && ((hard && since >= cp.hard) || since >= cp.max)) {
      b.cp(); lastCp = b.x;
      b.flat(hard ? 8 : 2);                                           // kontrolna točka na ravnem, nato zalet
    } else if (hard && !prevHard) b.flat(6);
    const x0 = b.x;
    q.fn(b, r);
    used.push(q.id); layout.push({ id: q.id, d: q.d, x0, x1: b.x });
    if (p >= 2 / 3 && q.d === top) topDone = true;
    // proga ne zaide previsoko ali pregloboko
    if (b.y > 24) b.ease(14, -h1(r.range(2, 3))).flat(4);
    else if (b.y < -24) b.ease(14, h1(r.range(2, 3))).flat(4);
    prev = q; prevHard = hard;
  }
  b.finish();
  return { T: b.T, hints: b.hints, seed: o.seed, opts: o, parts: used, layout };
}

/* ------------------------------------------------------------ povezava ?seme=… */

const CODE = { kratka: 'k', srednja: 's', dolga: 'd' };
/** Nastavitve (+ čas bota) → parametri povezave. */
export function linkParams(o, dev) {
  const q = new URLSearchParams();
  q.set('seme', o.seed); q.set('gv', GEN_VERSION); q.set('tez', o.diff); q.set('dol', CODE[o.len]); q.set('tema', o.theme);
  if (o.cps !== 'obicajno') q.set('kt', o.cps);
  if (o.focus !== 'mesano') q.set('pou', o.focus);
  if (o.parts) q.set('brez', GPARTS.filter(p => !o.parts.includes(p.id)).map(p => p.id).join('.'));
  if (dev > 0) q.set('bot', Math.round(dev));
  return q;
}
/**
 * Parametri povezave → { opts, dev }. Vrže Error s slovenskim sporočilom (stara različica, pokvarjena povezava).
 * @param {URLSearchParams} q
 */
export function parseLink(q) {
  const seed = cleanSeed(q.get('seme'));
  if (!seed) throw new Error('V povezavi ni semena proge.');
  const v = parseInt(q.get('gv') || '0', 10);
  if (v !== GEN_VERSION) throw new Error(v > GEN_VERSION ? 'Povezava je iz novejše različice generatorja. Osveži stran.' : `Povezava je iz starejše različice generatorja (v${v || 0}). Ta proga se v različici v${GEN_VERSION} ne da več ustvariti enako. Prosi prijatelja, naj jo shrani kot osnutek in deli kot progo.`);
  const len = Object.keys(CODE).find(k => CODE[k] === q.get('dol')) || 'kratka';
  const brez = (q.get('brez') || '').split('.').filter(Boolean);
  const o = normOpts({ seed, diff: q.get('tez'), len, theme: q.get('tema'), cps: q.get('kt') || 'obicajno', focus: q.get('pou') || 'mesano', parts: brez.length ? GPARTS.map(p => p.id).filter(id => !brez.includes(id)) : null });
  const dev = parseInt(q.get('bot') || '0', 10);
  return { opts: o, dev: dev >= 3000 && dev < 1800e3 ? dev : 0 };
}
/** Kratka oznaka nastavitev za seznam prog. */
export const optsLabel = o => `${DIFFS[o.diff]} · ${LENGTH_NAME[o.len]}`;
/** Ključ za dosežek »Kockar«: oblika proge. */
export const randomKey = T => hashString(JSON.stringify([T.terrain, T.objects])).toString(36);
