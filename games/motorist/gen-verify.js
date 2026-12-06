/* =====================================================================
   MOTORIST — gen-verify.js: ali je naključna proga prevozna. Brez DOM-a (brskalnik: gen-worker.js, Node: orodje in testi).
   Proga se preveri po odsekih med kontrolnimi točkami: bot začne na točki (stoje, kot po padcu) in mora priti do
   naslednje. Tako ve, da progo zmore tudi igralec, ki pade, iskanje pa ne ponavlja že prevoženih delov.
   Vsak odsek mora bot prevoziti tudi v malo slabši fiziki (kot dnevne proge). Čas bota = vsota odsekov → medalje.
   ===================================================================== */
import { hashString } from '../../shared/util.js';
import { defaults } from './config.js';
import { validateTrack, packInput, unpackInput } from './track.js';
import { runPilot, pilot } from './autopilot.js';
import { createRun, step, telemetry } from './physics.js';
import { searchSteps, lcg } from './search.js';
import { check, sanitizeTrack } from './editor/model.js';
import { medalsFromDev } from './rules.js';
import { generateTrack, nextSeed, normOpts, randomSeed } from './generate.js';

export const MAX_TRIES = 20;
/** Malo slabša fizika: motor −6 %, oprijem −5 %, teža +3 %. */
export const weakCfg = () => ({ engine: defaults().engine * 0.94, grip: defaults().grip * 0.95, gravity: defaults().gravity * 1.03 });
/** Koliko vožnj bota sme iskanje porabiti na odsek (običajna fizika, slabša fizika). */
export const SEG_TRIES = { normal: 70, weak: 35 };

/** Odseki proge: start → kontrolne točke → cilj. Vsak je samostojna proga brez kontrolnih točk. */
export function segments(T) {
  const pts = [T.start, ...T.checkpoints, T.finish];
  return pts.slice(0, -1).map((a, i) => ({ ...T, start: { ...a }, checkpoints: [], finish: { x: pts[i + 1].x } }));
}

/** Veljavnost (igra, urejevalnik, sanitizeTrack). @returns {string[]} */
export function trackErrors(T) {
  const e = validateTrack(T);
  if (e.length) return e;
  const c = check(T);
  if (c.length) return c;
  try { sanitizeTrack(T); } catch (er) { return [er.message]; }
  return [];
}

/**
 * Preveri eno progo po odsekih. Generator: vrne { seg, nSeg, tries, phase } po vsaki vožnji bota.
 * @returns {{ ok, dev, segTimes, falls, tries, failSeg }} falls = odseki, kjer bot brez iskanja pade (mera težavnosti)
 */
export function* verifySteps(T, hints, pl, { seed = 'x', segTries = SEG_TRIES } = {}) {
  const segs = segments(T), weak = weakCfg(), times = [], segHints = [];
  let tries = 0, falls = 0;
  for (let i = 0; i < segs.length; i++) {
    const S = segs[i], rnd = lcg(hashString(`${seed}:${i}`) % 2147483646 + 1), maxT = 40 + (S.finish.x - S.start.x) / 2;
    const plain = runPilot(S, pl, hints, { maxT });
    if (!plain.finished) falls++;
    let res = plain.finished ? { best: plain, hints } : null;
    if (!res) {
      const it = searchSteps(S, hints, pl, { max: segTries.normal, polish: 0, rnd, maxT });
      for (;;) { const s = it.next(); if (s.done) { res = s.value; break; } tries++; yield { seg: i, nSeg: segs.length, tries, phase: 'normal' }; }
      tries++;
      if (!res.best.finished) return { ok: false, failSeg: i, tries, falls, dev: 0, segTimes: times };
    }
    yield { seg: i, nSeg: segs.length, tries, phase: 'normal' };
    // slabša fizika: najprej z namigi, ki so delovali, sicer kratko iskanje
    let w = runPilot(S, pl, res.hints, { cfg: weak, maxT });
    tries++;
    if (!w.finished) {
      const it = searchSteps(S, res.hints, pl, { cfg: weak, max: segTries.weak, polish: 0, rnd, soft: false, maxT });
      for (;;) { const s = it.next(); if (s.done) { w = s.value.best; break; } tries++; yield { seg: i, nSeg: segs.length, tries, phase: 'weak' }; }
      if (!w.finished) return { ok: false, failSeg: i, tries, falls, dev: 0, segTimes: times, weak: true };
    }
    times.push(res.best.t); segHints.push(res.hints);
    yield { seg: i + 1, nSeg: segs.length, tries, phase: 'normal' };
  }
  const dev = Math.round(times.reduce((a, b) => a + b, 0) * 1000);
  return { ok: true, dev, segTimes: times, segHints, falls, tries };
}

/**
 * Mera težavnosti: bot z namigi, ki jih je našlo preverjanje, vozi vsak odsek še n-krat z »nemirno roko«
 * (naključno odstopanje nagiba in plina, kot pri človeku). @returns povprečno število padcev na progo
 */
export function shakyFalls(T, segHints, pl, { n = 4, seed = 1, lean = 0.9, flip = 0.2 } = {}) {
  const rnd = lcg(seed);
  let falls = 0;
  segments(T).forEach((S, i) => {
    for (let k = 0; k < n; k++) {
      const run = createRun(S, null, pl), drive = pilot(S, segHints[i]), maxT = 40 + (S.finish.x - S.start.x) / 2;
      let dl = 0, dt = 0, stuckX = -99, stuckT = 0;
      while (run.t < maxT && !run.finished && !run.faults) {
        if (run.steps % 24 === 0) { dl = rnd(-lean, lean); dt = rnd(0, 1) < flip ? 1 : 0; }
        const c = drive(run), m = telemetry(run);
        if (m.x > stuckX + 0.5) { stuckX = m.x; stuckT = run.t; }
        if (run.t - stuckT > 10) break;
        step(run, unpackInput(packInput({ ...c, lean: Math.max(-1, Math.min(1, c.lean + dl)), throttle: dt ? 1 - c.throttle : c.throttle })));
        run.events.length = 0;
      }
      if (!run.finished) falls++;
    }
  });
  return falls / n;
}

/**
 * Ustvari in preveri: seme opts.seed (prazno = naključno), ob neuspehu novo seme (največ maxTries).
 * Generator: { k, seed, seg, nSeg, tries } ; konec: { ok, T, opts, seed, dev, attempts, falls, faults?, tries, first }
 * measure: še vožnje bota z nemirno roko (shakyFalls → faults), samo za orodje.
 * T ima ob uspehu medals in dev. first = prva (neuspela) proga, če ni bilo uspeha.
 */
export function* generateSteps(opts, pl, { maxTries = MAX_TRIES, segTries, measure = false } = {}) {
  const o0 = normOpts(opts), seed0 = o0.seed || randomSeed();
  let tries = 0, first = null;
  for (let k = 0; k < maxTries; k++) {
    const seed = k ? nextSeed(seed0, k) : seed0, g = generateTrack({ ...o0, seed });
    const er = trackErrors(g.T);
    first ||= { T: g.T, opts: g.opts, seed };
    if (er.length) { yield { k, seed, seg: 0, nSeg: 1, tries, error: er[0] }; continue; }
    const it = verifySteps(g.T, g.hints, pl, { seed, segTries });
    let res;
    for (;;) { const s = it.next(); if (s.done) { res = s.value; break; } yield { k, seed, ...s.value, tries: tries + s.value.tries }; }
    tries += res.tries;
    if (res.ok) {
      const T = { ...g.T, dev: res.dev, medals: medalsFromDev(res.dev) };
      const faults = measure ? shakyFalls(g.T, res.segHints, pl, { seed: hashString(seed) % 2147483646 + 1 }) : undefined;
      return { ok: true, T, opts: g.opts, seed, dev: res.dev, attempts: k + 1, falls: res.falls, faults, segs: res.segTimes.length, tries, parts: g.parts };
    }
  }
  return { ok: false, attempts: maxTries, tries, first, opts: o0 };
}

/** Vse v enem kosu (Node). */
export function generateChecked(opts, pl, o) {
  const it = generateSteps(opts, pl, o);
  for (;;) { const s = it.next(); if (s.done) return s.value; }
}
