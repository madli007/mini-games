/* =====================================================================
   MOTORIST — autopilot.js: preprost voznik za preverjanje prog in predvajanje posnetka vnosov. Brez DOM-a.
   Namigi (builder.js): { x0, x1, v } hitrost na odseku, { kind: 'step', x, h, … } skok na stopnico,
   { kind: 'lift', obj, x, w } počakaj na dvigalo. p = parametri, ki jih orodje išče.
   ===================================================================== */
import { groundY, packInput, unpackInput, decodeRoute } from './track.js';
import { liftPos } from './objects.js';
import { createRun, step, telemetry } from './physics.js';

const CRUISE = 9;

/** @returns {(run) => {throttle, brake, lean}} */
export function pilot(track, hints = []) {
  let mem = {};
  return run => {
    const m = telemetry(run);
    if (mem.spawns !== run.spawns) mem = { spawns: run.spawns };
    const G = x => groundY(track, x, m.y + 2.2);
    // namig poti razcepa (y0/y1) velja le na višini svoje poti
    const act = hints.filter(h => m.x >= h.x0 && m.x <= h.x1 && (h.y0 === undefined || (m.y >= h.y0 && m.y <= h.y1)));
    let v = CRUISE, min = 0, lean = null, thr = null;
    for (const h of act) { const p = h.p || {}; if (h.v || p.v) v = Math.min(v === CRUISE ? 99 : v, p.v || h.v); if (h.min) min = h.min; }
    const air = !m.rearG && !m.frontG;

    for (const h of act) {
      const p = h.p || {};
      if (h.kind === 'step') {
        const d = h.x - m.x, bk = p.bk ?? 4, fw = p.fw ?? 1.6, sk = 's' + h.x + (h.route || '');
        if (d > bk) v = p.vx ?? 5;
        else if (d > fw && !mem[sk]) { lean = m.angle < (p.a ?? 0.5) ? -1 : 0.25; thr = m.angle < (p.a ?? 0.5); }
        else {
          const t0 = mem[sk] ??= run.t;
          if (run.t - t0 < (p.hold ?? 0.5)) { lean = 1; thr = !!(p.th ?? 1); }
          else v = Math.max(4, Math.min(v, p.vx ?? 5));
        }
      } else if (h.kind === 'lift') {
        const o = run.W.objects[h.obj];
        if (!o?.body) continue;
        const pos = o.body.getPosition(), vel = o.body.getLinearVelocity(), def = o.def;
        const still = Math.hypot(vel.x, vel.y) < 0.02;
        const at0 = Math.hypot(pos.x - def.x, pos.y - def.y) < 0.1, at1 = Math.hypot(pos.x - def.x - def.path[0], pos.y - def.y - def.path[1]) < 0.1;
        const on = m.x > h.x + 0.6 && m.x < pos.x + def.w / 2;
        if (!on && m.x <= h.x + 0.6) {
          const soon = liftPos(def, run.t + 1.4), ok = at0 && still && Math.hypot(soon[0] - def.x, soon[1] - def.y) < 0.15;   // ostane še vsaj 1,4 s
          if ((ok && m.x > h.x - 3.4) || mem['go' + h.obj]) { mem['go' + h.obj] = true; v = 4; } else v = m.x > h.x - 2.6 ? 0 : 3;
        } else if (on) {
          if (at1) v = 4.5; else v = m.x > pos.x - 0.1 ? 0 : 2.2;
        }
      }
    }
    // ciljni kot: naklon tal pod motorjem oz. na mestu pristanka
    const look = air ? Math.max(0.6, m.vx * 0.35) : 0.5;
    const ga = G(m.x + look - 0.7), gb = G(m.x + look + 0.7);
    let target = ga !== null && gb !== null ? Math.atan2(gb - ga, 1.4) : 0.12;
    target = Math.max(-0.7, Math.min(0.75, target));
    if (!air && target > 0.3) target -= 0.06;
    const e = m.angle + m.om * 0.14 - target;
    if (lean === null) lean = e > 0.12 ? 1 : e < -0.14 ? (air ? -1 : e < -0.3 ? -0.5 : 0) : 0;
    if (!air && target > 0.35 && m.angle > target - 0.1) lean = 1;
    let brake = 0;
    if (thr === null) {
      thr = m.vx < v - 0.2;
      if (m.vx > v + 1.2 || (v === 0 && m.vx > 0.05) || (v === 0)) { brake = 1; thr = false; }
      if (air) thr = false;
      if (min && m.vx < min) thr = true;
      if (e > 0.75 && !air) thr = false;
    }
    return { throttle: thr ? 1 : 0, brake, lean };
  };
}

/**
 * Vožnja bota do cilja ali prve napake. watch(run, m) → false ustavi vožnjo (why 'pot', npr. motor je zapustil pot razcepa).
 * @returns {{finished, t, x, codes, faults, why}}
 */
export function runPilot(track, pl, hints, { maxT = 150, cfg = null, watch = null } = {}) {
  const run = createRun(track, cfg, pl), drive = pilot(track, hints), codes = [];
  let why = '', x = 0, stuckX = -99, stuckT = 0;
  while (run.t < maxT && !run.finished && !run.faults) {
    const c = packInput(drive(run));
    codes.push(c);
    const m = telemetry(run);
    x = m.x;
    if (x > stuckX + 0.5) { stuckX = x; stuckT = run.t; }
    if (run.t - stuckT > 14) { why = 'obtičal'; break; }
    step(run, unpackInput(c));
    for (const e of run.events) if (e.type === 'crash') why = e.why;
    run.events.length = 0;
    if (watch && !run.faults && !run.finished && !watch(run, telemetry(run))) { why = 'pot'; break; }
  }
  if (watch && run.finished && !watch(run, null)) { why = 'pot'; return { finished: false, t: run.t, x, codes, faults: run.faults, why, wheelie: run.bestWheelie, salto: run.salto }; }
  return { finished: run.finished, t: run.t, x, codes, faults: run.faults, why, wheelie: run.bestWheelie, salto: run.salto };
}

/** Predvajaj posnetek vnosov (track.route). @returns run po koncu */
export function replayRoute(track, pl, codes = decodeRoute(track.route), onStep = null) {
  const run = createRun(track, null, pl);
  for (const c of codes) {
    if (run.finished) break;
    step(run, unpackInput(c));
    onStep?.(run);
    run.events.length = 0;
  }
  return run;
}
