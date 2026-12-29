/* =====================================================================
   GNEČA — autopilot.js: preprost igralec za teste in ?demo=1.
   Ves čas strelja, velikana izstreli takoj, ko je merilec poln, top pa
   postavi na x, pri katerem bi namišljena skupina tekačev skozi vsa
   vrata pred sabo zrasla največ (upošteva premična vrata ob prihodu,
   ograje, ki odrivajo, in smrtne ovire).
   ===================================================================== */
import { B } from './balance.js';
import { beltPush, pressAt, ballAt, gateOpen, swapIndex } from './elements.js';

/**
 * Oceni, koliko tekačev ostane od 10 izstreljenih na x.
 * @param {any} st stanje simulacije
 * @param {number} x0
 */
export function pathValue(st, x0) {
  const p = st.p, L = st.L;
  let x = x0, c = 10;
  const t0 = st.step * B.dt;
  const items = [];
  for (const g of st.gates) if (!g.spent) items.push({ z: g.z, g });
  for (const o of st.obstacles) items.push({ z: o.z, o });
  items.sort((a, b) => a.z - b.z);
  for (const it of items) {
    const arrive = t0 + (it.z - B.cannon.z) / p.runSpeed;
    if (it.g) {
      const g = it.g;
      const gx = g.move ? g.x0 + g.move.amp * Math.sin(g.move.phase + arrive * g.move.speed) : g.x;
      if (Math.abs(x - gx) > g.w / 2 - 0.25) continue;
      if (g.cycle && !gateOpen(g, arrive)) continue;
      let { op, v, left } = g;
      if (g.swap) { const k = swapIndex(g, arrive); if (k !== g.si) { ({ op, v } = g.swap.list[k]); left = v; } }
      const c0 = c;
      if (op === 'x') c *= v;
      else if (op === '+') c += Math.min(left, c);
      else if (op === '-') c -= Math.min(left, c);
      else if (op === '/') c /= v;
      if (g.frozen > 0) c = Math.max(c0, c0 + (c - c0) * 0.6);     // odtajati se jih splača, a manj kot odprta
    } else {
      const o = it.o;
      if (o.type === 'fence') {
        if (Math.abs(x - o.x) < o.w / 2 + 0.3) x = o.x + (x >= o.x ? o.w / 2 + 0.4 : -o.w / 2 - 0.4);
        continue;
      }
      if (o.type === 'ice') continue;
      if (o.type === 'belt') {
        const m = L.width / 2 - 0.3;
        if (Math.abs(x - o.x) < o.w / 2) x = Math.max(-m, Math.min(m, x + beltPush(o, arrive) * o.d / p.runSpeed));
        continue;
      }
      if (o.type === 'press') {
        if (Math.abs(x - o.x) < o.w / 2 + 0.3 && [-0.5, 0, 0.5].some(k => pressAt(o, arrive + k * o.d / p.runSpeed).down)) c *= 0.35;
        continue;
      }
      if (o.type === 'snowball') { if (meetsBall(o, x, t0, p.runSpeed)) c *= 0.35; continue; }
      const ox = o.amp ? o.x0 + o.amp * Math.sin(o.phase + arrive * o.speed) : o.x;
      const half = o.type === 'saw' ? o.r : o.w / 2;
      if (Math.abs(x - ox) < half + 0.5) c *= 0.35;
    }
    if (c < 0) c = 0;
  }
  // stolpiči ob stezi: manjša kazen blizu njih
  for (const tu of st.turrets) if (tu.alive && Math.abs(x - tu.x) < 2.5) c *= 0.85;
  return c;
}

/** Ali tekač, izstreljen ob t0 na x, sreča kepo (v tem ali naslednjem ciklu). */
function meetsBall(o, x, t0, v) {
  const n0 = Math.floor((t0 + o.phase) / o.every);
  for (let n = Math.max(0, n0); n <= n0 + 1; n++) {
    if (n === o.broken) continue;
    const ts = n * o.every - o.phase, t = (o.z - B.cannon.z + v * t0 + o.speed * ts) / (v + o.speed);
    if (t < t0 || t < ts || o.z - o.speed * (t - ts) < o.to) continue;
    const bx = o.amp ? o.x0 + o.amp * Math.sin((t + o.phase) * 0.9) : o.x;
    if (Math.abs(x - bx) < ballAt(o, t).r + 0.4) return true;
  }
  return false;
}

/** Deterministični »šum« v [-1, 1] iz celega števila. */
function noise(n) {
  let h = (n * 2654435761) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 2147483647.5 - 1;
}

/**
 * Ustvari autopilot. Vrne funkcijo st → vnos za step.
 * `human: true` igra kot povprečen človek: odzove se le vsake pol sekunde, cilja ±0,9 enote mimo,
 * strelja ~85 % časa in velikana izstreli šele sekundo po tem, ko je merilec poln (za uglaševanje težavnosti).
 */
export function createAutopilot({ every = 6, samples = 31, human = false } = {}) {
  if (human) every = 30;
  let tx = 0, last = -999, fullAt = -1;
  return st => {
    if (st.step - last >= every) {
      last = st.step;
      const hw = st.L.width / 2 - 0.45;
      let best = -1, bx = 0;
      for (let k = 0; k < samples; k++) {
        const x = -hw + (2 * hw * k) / (samples - 1);
        // množica se razleze: oceni tudi sosednje x (raje sredina dobrih vrat kot rob)
        const v = (pathValue(st, x - 0.9) + 2 * pathValue(st, x) + pathValue(st, x + 0.9)) / 4 - Math.abs(x - st.cannon.x) * 0.02;
        if (v > best + 1e-6) { best = v; bx = x; }
      }
      tx = human ? bx + 0.9 * noise(st.step) : bx;
    }
    const full = st.cannon.meter >= st.p.giantCharge;
    if (!human) return { tx, fire: true, giant: full };
    if (!full) fullAt = -1; else if (fullAt < 0) fullAt = st.step;
    return { tx, fire: (st.step % 120) < 102, giant: full && st.step - fullAt >= 60 };
  };
}

/**
 * Odigraj cel nivo z autopilotom.
 * @param {Function} createState
 * @param {Function} step
 * @param {any} level
 * @param {{seed?:string, params?:Object}} opt
 */
export function playOut(createState, step, level, opt = {}) {
  const st = createState(level, opt);
  const ap = createAutopilot();
  while (!st.over) { step(st, ap(st)); st.events.length = 0; }
  return st;
}
