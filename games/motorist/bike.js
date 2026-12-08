/* =====================================================================
   MOTORIST — bike.js: šasija, kolesi na WheelJoint, voznik (trup z glavo na zglobu) in ragdoll. Brez DOM-a.
   ===================================================================== */
import { BIKE as B, REVERSE } from './config.js';

const GROUP = -1;   // deli motorja in voznika med seboj ne trčijo
const rot = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];

/** Sestavi motor; (x, y) = tla pod sredino, angle = naklon tal. */
export function buildBike(W, x, y, angle = 0) {
  const { pl, world, P } = W;
  const origin = add([x, y], rot([0, B.wheelR - B.rear[1]], angle));
  const at = p => { const q = add(origin, rot(p, angle)); return pl.Vec2(q[0], q[1]); };
  const mk = (p, part, a = angle) => world.createBody({ type: 'dynamic', position: at(p), angle: a, userData: { kind: 'bike', part }, allowSleep: false, bullet: true });
  const chassis = mk([0, 0], 'chassis');
  let area = 0;
  B.chassis.forEach((p, i) => { const q = B.chassis[(i + 1) % B.chassis.length]; area += (p[0] * q[1] - q[0] * p[1]) / 2; });
  chassis.createFixture(pl.Polygon(B.chassis.map(p => pl.Vec2(p[0], p[1]))), { density: P.chassisMass / area, friction: 0.35, filterGroupIndex: GROUP });
  // nizko težišče (motor je spodaj): središče mase pod sredino lika
  const md = { mass: 0, center: pl.Vec2(0, 0), I: 0 };
  chassis.getMassData(md);
  chassis.setMassData({ mass: md.mass, center: pl.Vec2(0.03, -0.12), I: md.I + md.mass * 0.03 });

  const wheel = (local, part, axis, hz, damp) => {
    const body = mk(local, part);
    body.createFixture(pl.Circle(B.wheelR), { density: B.wheelMass / (Math.PI * B.wheelR ** 2), friction: P.grip, restitution: 0.02, filterGroupIndex: GROUP });
    const ax = rot(axis, angle), l = Math.hypot(ax[0], ax[1]);
    const joint = world.createJoint(pl.WheelJoint({ enableMotor: part === 'rear', motorSpeed: 0, maxMotorTorque: 0, frequencyHz: hz, dampingRatio: damp }, chassis, body, body.getPosition(), pl.Vec2(ax[0] / l, ax[1] / l)));
    const l0 = Math.hypot(axis[0], axis[1]);
    return { body, joint, axis: [axis[0] / l0, axis[1] / l0], ground: false, hit: 0, comp: 0 };
  };
  const rear = wheel(B.rear, 'rear', B.axisRear, P.springRear, P.dampRear);
  const front = wheel(B.front, 'front', B.axisFront, P.springFront, P.dampFront);

  const rider = mk(B.hip, 'rider', angle + B.leanBase);
  const d = P.riderMass / (Math.PI * B.headR ** 2 + 0.26 * B.torso);
  rider.createFixture(pl.Box(0.13, B.torso / 2, pl.Vec2(0, B.torso / 2 + 0.03)), { density: d, friction: 0.5, filterGroupIndex: GROUP });
  rider.createFixture(pl.Circle(pl.Vec2(0, B.headY), B.headR), { density: d, friction: 0.5, filterGroupIndex: GROUP, userData: 'head' });
  const hip = world.createJoint(pl.RevoluteJoint({ enableMotor: true, motorSpeed: 0, maxMotorTorque: 900, enableLimit: true, referenceAngle: 0, lowerAngle: B.leanFwd - 0.1, upperAngle: B.leanBack + 0.1, localAnchorA: pl.Vec2(B.hip[0], B.hip[1]), localAnchorB: pl.Vec2(0, 0) }, chassis, rider));
  return { chassis, rear, front, rider, hip, lean: 0, ragdoll: null, loaded: 0, hopCd: 0, rpm: 0, scrape: 0 };
}

/** Sile enega koraka (pred world.step). */
export function driveBike(W, inp, dt) {
  const { pl, P } = W, b = W.bike;
  const rs = b.rear.joint, w = b.rear.body.getAngularVelocity() - b.chassis.getAngularVelocity();
  const wMax = P.maxSpeed / B.wheelR;
  const lean = Math.max(-1, Math.min(1, inp.lean || 0));
  // motor in zavori
  b.front.joint.enableMotor(!!inp.brake);
  if (inp.brake) {
    rs.setMotorSpeed(0); rs.setMaxMotorTorque(P.brakeRear);
    b.front.joint.setMotorSpeed(0); b.front.joint.setMaxMotorTorque(P.brakeFront);
  } else if (inp.rev) {
    rs.setMotorSpeed(REVERSE.speed / B.wheelR); rs.setMaxMotorTorque(REVERSE.torque);
  } else if (inp.throttle) {
    const k = Math.max(0, -w / wMax);
    rs.setMotorSpeed(-wMax); rs.setMaxMotorTorque(P.engine * (k < 0.5 ? 1 : Math.max(0.3, 1 - (k - 0.5) * 1.3)));
  } else { rs.setMotorSpeed(0); rs.setMaxMotorTorque(9); }
  b.rpm = Math.min(1.1, Math.abs(w) / wMax);

  // trup sledi nagibu
  b.lean += Math.max(-dt * 7, Math.min(dt * 7, lean - b.lean));
  b.hip.setMotorSpeed(Math.max(-9, Math.min(9, (torsoAngle(b.lean) - b.hip.getJointAngle()) * 14)));

  // navor nagiba (+ = dvig sprednjega kolesa = nagib nazaj)
  const om = b.chassis.getAngularVelocity();
  if (b.rear.ground || b.front.ground) {
    const k = -lean, run = Math.max(0, 1 - Math.max(0, om * Math.sign(k || 1)) / 2.6);
    b.chassis.applyTorque((k > 0 ? leanBack(W, k, run) : k * P.leanGround * run) - om * P.pitchDamp, true);
  } else {
    const diff = -lean * P.airSpin - om;
    b.chassis.applyTorque(Math.max(-1, Math.min(1, diff * (lean ? 0.9 : 0.35))) * P.leanAir * (lean ? 1 : 0.55), true);
  }

  // odriv: hiter prehod iz nagiba nazaj v nagib naprej z zadnjim kolesom na tleh
  b.hopCd = Math.max(0, b.hopCd - dt);
  b.loaded = lean <= -0.5 ? Math.min(0.5, b.loaded + dt) : Math.max(0, b.loaded - dt * 3);
  if (lean >= 0.5 && b.loaded > 0.1 && b.rear.ground && !b.hopCd && P.hop > 0) {
    b.hopCd = 0.6; b.loaded = 0;
    for (const q of [b.chassis, b.rider, b.rear.body, b.front.body]) q.applyLinearImpulse(pl.Vec2(0, P.hop * q.getMass()), q.getWorldCenter(), true);
    W.events.push({ type: 'hop' });
  }

  // omejevalo hoda vzmeti (WheelJoint meje nima)
  const a = b.chassis.getAngle();
  for (const s of [b.rear, b.front]) {
    const t = s.comp = s.joint.getJointTranslation(), over = Math.abs(t) - B.travel;
    if (over <= 0) continue;
    const ax = rot(s.axis, a), c = s.body.getWorldCenter();
    const va = b.chassis.getLinearVelocityFromWorldPoint(c), vb = s.body.getLinearVelocity();
    const v = (vb.x - va.x) * ax[0] + (vb.y - va.y) * ax[1];
    const f = -Math.sign(t) * Math.min(14000, over * 42000) - v * 260;
    s.body.applyForce(pl.Vec2(ax[0] * f, ax[1] * f), c, true);
    b.chassis.applyForce(pl.Vec2(-ax[0] * f, -ax[1] * f), c, true);
  }
}

/** Naklon podlage pod telesom (rad) iz normale prvega stika, ali null. */
function contactSlope(body) {
  for (let ce = body.getContactList(); ce; ce = ce.next) {
    const c = ce.contact;
    if (!c.isTouching() || ce.other.getUserData()?.kind === 'bike') continue;
    const n = c.getWorldManifold(null)?.normal;
    if (!n) continue;
    const s = c.getFixtureA().getBody() === body ? -1 : 1;   // normala kaže od A proti B → obrni jo navzgor od tal
    return Math.atan2(-n.x * s, n.y * s);
  }
  return null;
}

/**
 * Navor nagiba nazaj na tleh (k > 0). Sam P.leanGround ne premaga teže, zato je sprednje kolo prej dvigoval le motor
 * ob pospeševanju: po spustu plina (in pri polni hitrosti) nagib nazaj na tleh ni naredil skoraj nič. Pomoč nosi težo
 * okoli zadnjega kolesa in se izteče pri kotu P.leanLift·k nad podlago; nad njim navor nagiba pojema, da se motor
 * brez plina sam ne prevrne nazaj (tudi po klancu navzdol). P.leanLift = 0 → staro obnašanje.
 */
function leanBack(W, k, run) {
  const { P } = W, b = W.bike, base = k * P.leanGround * run;
  if (!b.rear.ground || !P.leanLift) return base;
  const slope = contactSlope(b.rear.body);
  if (slope === null) return base;
  const rel = b.chassis.getAngle() - slope, top = P.leanLift * k;
  if (rel >= top) return base * Math.max(0, 1 - (rel - top) / 0.4);
  const v = b.chassis.getLinearVelocity(), x0 = b.rear.body.getWorldCenter().x;
  let g = 0;
  for (const q of [b.chassis, b.rider, b.front.body]) g += q.getMass() * (q.getWorldCenter().x - x0);
  // počasen, nadzorovan dvig (do ~1 rad/s): hitro vrtenje bi motor na grbini odneslo v salto nazaj
  const slow = Math.max(0, 1 - b.chassis.getAngularVelocity() / 1.1);
  const lift = Math.max(0, g * P.gravity) * Math.min(1.25, (top - rel) / top * 2.5) * Math.min(1, Math.hypot(v.x, v.y) / 2) * slow;
  return base + lift * run;
}

/* ------------------------------------------------------------- poza voznika */

/** Kot trupa glede na šasijo pri nagibu −1…1. */
export const torsoAngle = l => (l > 0 ? B.leanBase + (B.leanFwd - B.leanBase) * l : B.leanBase - (B.leanBack - B.leanBase) * l);

/** Vmesni sklep dveh kosti dolžin l1, l2 med a in c (side = smer pregiba). */
function ik(a, c, l1, l2, side) {
  let dx = c[0] - a[0], dy = c[1] - a[1];
  const d = Math.hypot(dx, dy) || 1e-4, dd = Math.min(d, (l1 + l2) * 0.999);
  const x = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  dx /= d; dy /= d;
  return [a[0] + dx * x - dy * h * side, a[1] + dy * x + dx * h * side];
}

/** Točke voznika (sedeč) iz položaja šasije in kota trupa glede nanjo. */
export function poseFrom(x, y, angle, torsoRel) {
  const g = p => add([x, y], rot(p, angle)), up = angle + torsoRel;
  const hip = g(B.hip), shoulder = add(hip, rot([0, B.torso], up)), hand = g(B.bar), foot = g(B.peg);
  return {
    hip, shoulder, head: add(hip, rot([0, B.headY], up)), headAngle: up, hand, foot,
    elbow: ik(shoulder, hand, B.upperArm, B.foreArm, -1), knee: ik(hip, foot, B.thigh, B.shin, 1),
  };
}

export function riderPose(b) {
  if (!b.ragdoll) {
    const p = b.chassis.getPosition(), a = b.chassis.getAngle();
    return poseFrom(p.x, p.y, a, b.rider.getAngle() - a);
  }
  const R = b.ragdoll, hp = b.rider.getPosition(), a = b.rider.getAngle(), hd = R.head.b.getPosition();
  const up = p => add([hp.x, hp.y], rot(p, a));
  const end = q => { const c = q.b.getPosition(); return add([c.x, c.y], rot([0, -q.l / 2], q.b.getAngle())); };
  return {
    hip: up([0, 0]), shoulder: up([0, B.torso]), head: [hd.x, hd.y], headAngle: R.head.b.getAngle(),
    elbow: end(R.upperArm), hand: end(R.foreArm), knee: end(R.thigh), foot: end(R.shin),
  };
}

/** Padec: sprosti voznika in ga spremeni v ragdoll. */
export function makeRagdoll(W) {
  const { pl, world } = W, b = W.bike;
  if (b.ragdoll) return;
  const pose = riderPose(b), t = b.rider, V = p => pl.Vec2(p[0], p[1]);
  world.destroyJoint(b.hip); b.hip = null;
  // glava postane svoje telo
  for (let f = t.getFixtureList(); f;) { const n = f.getNext(); if (f.getUserData() === 'head') t.destroyFixture(f); f = n; }
  const vel = t.getLinearVelocity(), om = t.getAngularVelocity(), ra = t.getAngle();
  const mk = (shape, pos, ang, density) => {
    const q = world.createBody({ type: 'dynamic', position: V(pos), angle: ang, userData: { kind: 'bike', part: 'limb' }, angularDamping: 1.2, bullet: true });
    q.createFixture(shape, { density, friction: 0.6, restitution: 0.1, filterGroupIndex: GROUP });
    q.setLinearVelocity(vel); q.setAngularVelocity(om);
    return q;
  };
  // kost od a (vrh, +y) do c (dno, −y)
  const bone = (a, c, r, m) => {
    const l = Math.hypot(a[0] - c[0], a[1] - c[1]) || 0.1, ang = Math.atan2(c[0] - a[0], a[1] - c[1]);
    return { l, b: mk(pl.Box(r, l / 2), [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], ang, m / (2 * r * l)) };
  };
  // meje kotov glede na iztegnjeno telo (0 = ud v smeri −y prejšnjega dela); trenutni kot je vedno v mejah
  const joint = (p, q, at, lo = -0.6, hi = 0.6) => {
    const d = q.getAngle() - p.getAngle(), r = Math.atan2(Math.sin(d), Math.cos(d));
    world.createJoint(pl.RevoluteJoint({ enableLimit: true, lowerAngle: Math.min(0, lo - r), upperAngle: Math.max(0, hi - r), enableMotor: true, maxMotorTorque: 5, motorSpeed: 0 }, p, q, V(at)));
  };
  const R = b.ragdoll = {};
  R.head = { b: mk(pl.Circle(B.headR), pose.head, ra, 5 / (Math.PI * B.headR ** 2)) };
  R.upperArm = bone(pose.shoulder, pose.elbow, 0.05, 4);
  R.foreArm = bone(pose.elbow, pose.hand, 0.045, 3);
  R.thigh = bone(pose.hip, pose.knee, 0.07, 9);
  R.shin = bone(pose.knee, pose.foot, 0.055, 6);
  joint(t, R.head.b, add(pose.shoulder, rot([0, 0.05], ra)));
  joint(t, R.upperArm.b, pose.shoulder, -1, 2.9);
  joint(R.upperArm.b, R.foreArm.b, pose.elbow, 0, 2.5);
  joint(t, R.thigh.b, pose.hip, -0.4, 2.2);
  joint(R.thigh.b, R.shin.b, pose.knee, -2.4, 0);
  t.applyLinearImpulse(pl.Vec2(vel.x * 0.1 * t.getMass(), 1.2 * t.getMass()), t.getWorldCenter(), true);
}
