/* =====================================================================
   MOTORIST — physics.js: svet iz proge, korak 120 Hz, padec, kontrolne točke, cilj. Brez DOM-a.
   Planck je vbrizgan: createRun(track, cfg, planck).
   ===================================================================== */
import { defaults, PLANCK_URL, REVERSE } from './config.js';
import { partsOf, linePoints, groundY, killY } from './track.js';
import { buildObject, updateObjects } from './objects.js';
import { buildBike, driveBike, makeRagdoll } from './bike.js';

export const RESPAWN = 1.2;      // s od padca do vrnitve
const FLIP_ANGLE = 1.9, FLIP_TIME = 0.4;

let lib = null;
/** Planck s CDN (brskalnik; Node: tests/planck-node.mjs). */
export const loadPlanck = () => (lib ||= import(PLANCK_URL).catch(e => { lib = null; throw e; }));

/** Začetek vožnje. Vrne stanje cele vožnje (čas, napake, kontrolne točke); run.W = trenutni svet. */
export function createRun(track, cfg, pl) {
  const P = { ...defaults(), ...(cfg || {}) };
  const run = {
    track, P, pl, dt: 1 / P.stepHz, t: 0, steps: 0, faults: 0, cp: -1, cpTimes: [], finished: false, finishTime: 0,
    crashed: false, crashT: 0, events: [], W: null, kill: killY(track), spawns: 0,
    air: 0, spin: 0, lastAngle: 0, salto: 0, wheelie: 0, bestWheelie: 0, pendingSalto: 0, flip: 0,
  };
  spawn(run);
  return run;
}

/**
 * Dirka v živo, ponovna povezava: vožnja se nadaljuje na kontrolni točki cp z istimi napakami in časom vožnje t (s).
 * Fizika se ne spremeni (isti spawn kot po padcu).
 */
export function resumeAt(run, { cp = -1, faults = 0, t = 0, cpTimes = [] } = {}) {
  run.cp = Math.max(-1, Math.min(run.track.checkpoints.length - 1, cp | 0));
  run.faults = Math.max(0, faults | 0);
  run.steps = Math.max(0, Math.round(t / run.dt)); run.t = run.steps * run.dt;
  run.cpTimes = cpTimes.slice(0, run.cp + 1);
  while (run.cpTimes.length < run.cp + 1) run.cpTimes.push(run.t);
  spawn(run);
}

/** Nov svet z motorjem na startu ali zadnji kontrolni točki (objekti so spet celi; dvigala tečejo po času proge). */
function spawn(run) {
  const { track: T, pl } = run;
  const world = new pl.World(pl.Vec2(0, -run.P.gravity));
  const W = run.W = { pl, world, P: run.P, t: run.t, events: run.events, objects: [], wantCrash: null };
  run.spawns++;
  W.ground = world.createBody({ userData: { kind: 'ground' } });
  const low = run.kill - 4;
  for (const part of partsOf(T)) {
    const pts = linePoints(part), first = pts[0], last = pts[pts.length - 1];
    const line = part.thick ? [...pts, [last[0], last[1] - part.thick], [first[0], first[1] - part.thick]] : [[first[0], low], ...pts, [last[0], low]];
    const b = world.createBody({ userData: { kind: 'terrain', part } });
    b.createFixture(pl.Chain(line.map(p => pl.Vec2(p[0], p[1])), !!part.thick), { friction: 1 });
  }
  for (const def of T.objects || []) W.objects.push(buildObject(W, def));
  const at = run.cp < 0 ? T.start : T.checkpoints[run.cp], my = at.y !== undefined ? at.y + 0.5 : Infinity;
  const hb = groundY(T, at.x - 0.68, my) ?? 0, hf = groundY(T, at.x + 0.68, my) ?? hb;
  W.bike = buildBike(W, at.x, (hb + hf) / 2 + 0.02, Math.atan2(hf - hb, 1.36));
  world.on('begin-contact', c => begin(W, c));
  world.on('pre-solve', c => preSolve(c));
  world.on('post-solve', (c, imp) => postSolve(W, c, imp));
  run.crashed = false; run.flip = 0; run.air = 0; run.spin = 0; run.wheelie = 0; run.pendingSalto = 0; run.lastAngle = W.bike.chassis.getAngle();
}

/** Stik motorja z okolico: { part, fix, uo } ali null. */
function bikeContact(c) {
  const a = c.getFixtureA(), b = c.getFixtureB(), ua = a.getBody().getUserData(), ub = b.getBody().getUserData();
  const A = ua?.kind === 'bike', D = ub?.kind === 'bike';
  if (A === D) return null;
  return A ? { part: ua.part, fix: a, uo: ub } : { part: ub.part, fix: b, uo: ua };
}

function begin(W, c) {
  const e = bikeContact(c);
  if (!e) return;
  if (e.part === 'rider' && !W.bike.ragdoll) W.wantCrash ||= e.fix.getUserData() === 'head' ? 'glava' : 'trup';
  const o = e.uo?.obj;
  if (o?.type === 'barrel' && !W.bike.ragdoll) o.fuse = true;
  if (o?.type === 'bridge' && o.touched[e.uo.plank] < 0 && (e.part === 'rear' || e.part === 'front')) o.touched[e.uo.plank] = W.t;
}

/** Površina terena: trenje in tekoči trak glede na odsek pod stikom. */
function preSolve(c) {
  const a = c.getFixtureA(), b = c.getFixtureB();
  const ua = a.getBody().getUserData(), ub = b.getBody().getUserData();
  const terrA = ua?.kind === 'terrain';
  if (!terrA && ub?.kind !== 'terrain') return;
  const { part } = terrA ? ua : ub, f = terrA ? b : a;
  if (!part.zones?.length) return;
  const x = f.getBody().getWorldCenter().x, z = part.zones.find(q => x >= q.from && x <= q.to);
  c.resetFriction();
  c.setTangentSpeed(0);
  if (z?.surface === 'ice') c.setFriction(f.getFriction() * 0.2);
  else if (z?.surface === 'belt') c.setTangentSpeed((terrA ? 1 : -1) * z.speed);
}

function postSolve(W, c, imp) {
  const e = bikeContact(c);
  if (!e) return;
  const n = imp.normalImpulses[0] || 0;
  if (e.part === 'rear' || e.part === 'front') W.bike[e.part].hit = Math.max(W.bike[e.part].hit, n);
  else if (e.part === 'chassis') W.bike.scrape = Math.max(W.bike.scrape, n);
}

/** Ali se telo dotika česa, kar ni del motorja. */
function grounded(body) {
  for (let ce = body.getContactList(); ce; ce = ce.next) if (ce.contact.isTouching() && ce.other.getUserData()?.kind !== 'bike') return true;
  return false;
}

/** Padec: napaka in ragdoll. */
export function crash(run, why) {
  if (run.crashed || run.finished) return;
  run.crashed = true; run.crashT = run.t; run.faults++;
  run.events.push({ type: 'crash', why });
  makeRagdoll(run.W);
}
function respawn(run) { spawn(run); run.events.push({ type: 'respawn' }); }

/** Tipka R: med vožnjo napaka in takojšnja vrnitev, med padcem le hitrejša vrnitev. */
export function reset(run) {
  if (run.finished) return;
  if (!run.crashed) { run.faults++; run.events.push({ type: 'crash', why: 'R', quiet: true }); }
  respawn(run);
}

/**
 * Vzvratno: nov pritisk zavore, ko motor že stoji. Držanje zavore od prej ga samo ustavi in drži (dvigala, klanci).
 * Kliči enkrat na korak z igralčevimi vnosi; posnetki vnosov že vsebujejo rev.
 */
export function withReverse(run, inp) {
  const on = !!inp.brake && !inp.throttle;
  if (!on || run.crashed || run.finished) run.rev = false;
  else if (!run.braked) {
    const v = run.W.bike.chassis.getLinearVelocity();
    run.rev = run.W.bike.rear.ground && Math.hypot(v.x, v.y) < REVERSE.stop;
  }
  run.braked = !!inp.brake;
  return run.rev ? { ...inp, brake: 0, rev: 1 } : inp;
}

/** En korak. inp: { throttle, brake, lean, rev? }. */
export function step(run, inp) {
  const { W, dt, track: T } = run, b = W.bike;
  W.t = run.t;
  updateObjects(W, dt);
  b.rear.ground = grounded(b.rear.body); b.front.ground = grounded(b.front.body);
  b.rear.hit = b.front.hit = b.scrape = 0;
  if (!run.crashed) driveBike(W, run.finished ? { throttle: 0, brake: 1, lean: 0 } : inp, dt);
  else { b.rear.joint.setMotorSpeed(0); b.rear.joint.setMaxMotorTorque(4); b.front.joint.enableMotor(false); }
  W.world.step(dt, 8, 4);
  run.steps++;
  W.t = run.t = run.steps * dt;
  if (run.finished) return;

  const p = b.chassis.getPosition(), a = b.chassis.getAngle();
  const hit = Math.max(b.rear.hit, b.front.hit);
  if (hit > 90) run.events.push({ type: 'land', v: hit, x: p.x, y: p.y - 0.6 });
  if (!run.crashed) {
    const rg = b.rear.ground, fg = b.front.ground;
    const na = Math.atan2(Math.sin(a), Math.cos(a));
    run.flip = Math.abs(na) > FLIP_ANGLE && (rg || fg || grounded(b.chassis)) ? run.flip + dt : 0;
    // salto (poln obrat v zraku in pristanek na kolesih) in wheelie
    const da = a - run.lastAngle; run.lastAngle = a;
    if (!rg && !fg) { run.air += dt; run.spin += da; }
    else {
      if (run.air > 0.3 && Math.abs(run.spin) > 5.2 && Math.cos(a) > 0.3) run.pendingSalto = run.t;
      run.air = 0; run.spin = 0;
    }
    if (run.pendingSalto && run.t - run.pendingSalto > 0.5) { run.pendingSalto = 0; run.salto++; run.events.push({ type: 'salto' }); }
    run.wheelie = rg && !fg && b.chassis.getLinearVelocity().x > 0.5 ? run.wheelie + dt : 0;
    run.bestWheelie = Math.max(run.bestWheelie, run.wheelie);
    if (W.wantCrash || run.flip > FLIP_TIME) crash(run, W.wantCrash || 'prevrnjen');
    W.wantCrash = null;
  }
  if (!run.crashed) {
    const next = T.checkpoints[run.cp + 1];
    if (next && p.x >= next.x && (next.y === undefined || Math.abs(p.y - next.y) < 6)) {
      run.cp++; run.cpTimes.push(run.t);
      run.events.push({ type: 'checkpoint', i: run.cp });
    }
    if (run.cp === T.checkpoints.length - 1 && p.x >= T.finish.x) {
      run.finished = true; run.finishTime = run.t;
      run.events.push({ type: 'finish' });
      return;
    }
  }
  if (p.y < run.kill || b.rider.getPosition().y < run.kill) {
    crash(run, 'prepad');
    respawn(run);
  } else if (run.crashed && run.t - run.crashT >= RESPAWN) respawn(run);
}

/** Diagnostika za ?debug=1, HUD, zvok in bota. */
export function telemetry(run) {
  const b = run.W.bike, v = b.chassis.getLinearVelocity(), p = b.chassis.getPosition();
  return {
    speed: Math.hypot(v.x, v.y), vx: v.x, vy: v.y, rpm: b.rpm, angle: b.chassis.getAngle(), om: b.chassis.getAngularVelocity(), x: p.x, y: p.y,
    rear: b.rear.comp, front: b.front.comp, rearG: b.rear.ground, frontG: b.front.ground, lean: b.lean, scrape: b.scrape,
  };
}
