/* =====================================================================
   MOTORIST — objects.js: objekti proge v svetu Planck (zaboji, hlodi, gugalnice, mostovi, sodi, dvigala).
   Vsak vrne zapis { type, def, body | bodies, … }, ki ga bere tudi view.js. x, y = sredina (most: levi zgornji rob,
   klanec: sredina osnovnice).
   ===================================================================== */
export function buildObject(W, def) {
  const { pl, world } = W;
  const o = { type: def.type, def }, ud = { kind: 'object', obj: o };
  const body = (q = {}) => world.createBody({ position: pl.Vec2(def.x, def.y), angle: def.angle || 0, userData: ud, ...q });
  switch (def.type) {
    case 'block':
      o.body = body();
      o.body.createFixture(pl.Box(def.w / 2, def.h / 2), { friction: 0.9 });
      break;
    case 'ramp': {   // trikotnik: dir 1 = vzpon proti desni
      const w = def.w / 2, V = pl.Vec2;
      o.body = body();
      o.body.createFixture(pl.Polygon((def.dir || 1) > 0 ? [V(-w, 0), V(w, 0), V(w, def.h)] : [V(-w, 0), V(w, 0), V(-w, def.h)]), { friction: 0.9 });
      break;
    }
    case 'crate':
      o.body = body({ type: 'dynamic' });
      o.body.createFixture(pl.Box(def.w / 2, def.h / 2), { friction: 0.7, density: (def.mass || 30) / (def.w * def.h) });
      break;
    case 'log':
      o.body = body({ type: def.fixed ? 'static' : 'dynamic', angularDamping: 0.6 });
      o.body.createFixture(pl.Circle(def.r), { friction: 0.9, density: (def.mass || 60) / (Math.PI * def.r * def.r) });
      break;
    case 'seesaw': {
      const max = def.max || 0.35;
      o.body = body({ type: 'dynamic', angularDamping: 0.8, angle: 0 });
      o.body.createFixture(pl.Box(def.len / 2, 0.09), { friction: 0.95, density: (def.mass || 70) / (def.len * 0.18) });
      world.createJoint(pl.RevoluteJoint({ enableLimit: true, lowerAngle: -max, upperAngle: max }, W.ground, o.body, pl.Vec2(def.x, def.y)));
      o.body.setAngle(def.tilt ?? max);      // začetek: levi konec na tleh
      break;
    }
    case 'bridge': {   // deske z zglobi, ki se po obremenitvi zlomijo
      const n = def.n || Math.max(3, Math.round(def.len)), w = def.len / n, y = def.y - 0.08;
      o.bodies = []; o.joints = []; o.touched = []; o.w = w;
      let prev = W.ground;
      for (let i = 0; i < n; i++) {
        const b = world.createBody({ type: 'dynamic', position: pl.Vec2(def.x + w * (i + 0.5), y), userData: { kind: 'object', obj: o, plank: i }, angularDamping: 2, linearDamping: 0.2 });
        b.createFixture(pl.Box(w / 2 - 0.01, 0.08), { friction: 0.95, density: (def.mass || 14) / (w * 0.16) });
        o.joints.push(world.createJoint(pl.RevoluteJoint({ enableLimit: true, lowerAngle: -0.05, upperAngle: 0.05 }, prev, b, pl.Vec2(def.x + w * i, y))));
        o.bodies.push(b); o.touched.push(-1);
        prev = b;
      }
      o.joints.push(world.createJoint(pl.RevoluteJoint({}, prev, W.ground, pl.Vec2(def.x + def.len, y))));
      break;
    }
    case 'barrel':
      o.r = def.r || 0.42;
      o.body = body({ type: 'dynamic', angularDamping: 1 });
      o.body.createFixture(pl.Circle(o.r), { friction: 0.8, density: (def.mass || 25) / (Math.PI * o.r * o.r) });
      break;
    case 'lift': {
      o.h = def.h || 0.4;
      const p = liftPos(def, W.t);
      o.body = body({ type: 'kinematic', position: pl.Vec2(p[0], p[1]) });
      o.body.createFixture(pl.Box(def.w / 2, o.h / 2), { friction: 1 });
      break;
    }
  }
  return o;
}

/** Položaj dvigala iz časa proge (gladko tja in nazaj, na koncih miruje). */
export function liftPos(def, t) {
  const f = ((t / def.period + (def.phase || 0)) % 1 + 1) % 1;
  const k = f < 0.5 ? f * 2 : 2 - f * 2;
  const u = Math.max(0, Math.min(1, (k - 0.25) / 0.5)), s = u * u * (3 - 2 * u);
  return [def.x + def.path[0] * s, def.y + def.path[1] * s];
}

/** Pred korakom: hitrost dvigal, lom mostov, eksplozije. */
export function updateObjects(W, dt) {
  for (const o of W.objects) {
    if (o.type === 'lift') {
      const a = o.body.getPosition(), b = liftPos(o.def, W.t + dt);
      o.body.setLinearVelocity(W.pl.Vec2((b[0] - a.x) / dt, (b[1] - a.y) / dt));
    } else if (o.type === 'bridge') {
      const delay = o.def.delay ?? 0.55;
      o.touched.forEach((t, i) => {
        if (t < 0 || W.t - t <= delay || !o.joints[i + 1]) return;
        W.world.destroyJoint(o.joints[i + 1]); o.joints[i + 1] = null;
        const p = o.bodies[i].getPosition();
        W.events.push({ type: 'crack', x: p.x, y: p.y });
      });
    } else if (o.type === 'barrel' && o.fuse && !o.gone) explode(W, o);
  }
}

function explode(W, o) {
  const { pl } = W, c = pl.Vec2(o.body.getPosition());
  o.gone = true;
  W.world.destroyBody(o.body);
  W.events.push({ type: 'boom', x: c.x, y: c.y });
  for (let b = W.world.getBodyList(); b; b = b.getNext()) {
    if (!b.isDynamic()) continue;
    const p = b.getWorldCenter(), dx = p.x - c.x, dy = p.y - c.y, d = Math.hypot(dx, dy) || 0.01;
    if (d > 4.5) continue;
    const dv = 9 * (1 - d / 4.5), m = b.getMass();
    b.applyLinearImpulse(pl.Vec2(dx / d * dv * m, (dy / d * dv + 2) * m), p, true);
    const other = b.getUserData()?.obj;
    if (other?.type === 'barrel' && d < 3) other.fuse = true;
  }
  const r = W.bike.rider.getWorldCenter();
  if (Math.hypot(r.x - c.x, r.y - c.y) < 2.6) W.wantCrash = 'eksplozija';
}
