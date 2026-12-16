/* =====================================================================
   ALU OBRAMBA — render/walk.js: gibanje rjavcev iz ene same AI slike.
   Slika se ob prvi rabi razreže na dele (telo, nogi, proste roke, vzmet, kolo) po mnogokotnikih
   v rigs.js, nato se deli rišejo sproti (zvezno gibanje, brez sličic). Vse mere so v točkah
   slike 512 × 512, lik gleda levo. Nov lik = nov vnos v RIGS (brez novih slik); brez vnosa ostane zibanje.
   ===================================================================== */
import { mix } from './paint.js';
import { RIGS } from './rigs.js';

const INK = '#1b1526', SKIN = '#a8451c', DARK = '#7a2f14', N = 512, TAU = Math.PI * 2;
const pts = s => s.trim().split(/\s+/).map(p => p.split(',').map(Number));

/** Dopolni okostja: mere hoje sledijo iz širine stopala, če niso podane. */
for (const R of Object.values(RIGS)) {
  R.limbs = (R.limbs || []).map(l => ({ ...l, cut: pts(l.cut), out: l.out && pts(l.out) }));
  R.feet = R.near ? [pts(R.near), pts(R.far)] : [];
  if (R.spring) R.spring = pts(R.spring);
  if (R.drum) R.drum = R.drum.map(pts);
  if (R.near) {
    const [a, b] = R.sole, fw = b - a, far = R.feet[1].map(p => p[0]), mid = ((a + b) / 2 + (Math.min(...far) + Math.max(...far)) / 2) / 2;
    R.sole = (a + b) / 2;
    R.swing ||= fw * 0.46; R.lift ||= R.swing * 0.65; R.w ||= fw * 0.46;
    R.hips ||= [-1, 1].map(s => [mid + 10 + s * fw * 0.34, R.shin[1] - fw * 0.32]);
    R.step = 4 * R.swing;
    R.pivot = [mid + 18, R.shin[1] - 10];
  } else R.pivot = R.spring ? [235, R.top] : [280, 400];
  if (R.wheel) R.step = TAU * R.r;
}
/** Mali = pomanjšan rjavec. */
const rigOf = id => RIGS[id === 'mali' ? 'rjavec' : id];
export const hasRig = id => !!rigOf(id);
export const isCart = id => !!rigOf(id)?.wheel;
/** Pot celega kroga gibanja (dva koraka, skok, obrat valja) v točkah slike: stopalo na tleh ne drsi. */
export const stride = id => rigOf(id).step;

const canvas = () => { const o = document.createElement('canvas'); o.width = o.height = N; return o; };
const trace = (c, p) => { c.beginPath(); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); };
function cut(img, p) {
  const o = canvas(), c = o.getContext('2d');
  trace(c, p); c.clip(); c.drawImage(img, 0, 0, N, N);
  return o;
}
function shade(src, a) {
  const o = canvas(), c = o.getContext('2d');
  c.drawImage(src, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(40,12,20,${a})`; c.fillRect(0, 0, N, N);
  return o;
}

/** Otoki neprozornih točk: oznaka vsake točke in velikosti otokov. */
function islands(c) {
  const d = c.getImageData(0, 0, N, N), lab = new Int32Array(N * N), size = [0], stack = new Int32Array(N * N);
  for (let i = 0; i < N * N; i++) {
    if (lab[i] || d.data[i * 4 + 3] < 10) continue;
    const id = size.length; let n = 0, top = 0;
    stack[top++] = i; lab[i] = id;
    while (top) {
      const q = stack[--top], x = q % N; n++;
      for (const t of [x ? q - 1 : -1, x < N - 1 ? q + 1 : -1, q - N, q + N]) if (t >= 0 && t < N * N && !lab[t] && d.data[t * 4 + 3] >= 10) { lab[t] = id; stack[top++] = t; }
    }
    size.push(n);
  }
  return { d, lab, size };
}
/** Pobriši drobce, ki so z rezanjem odpadli od telesa (leteče luske s slike ostanejo). */
function sweep(c, img) {
  const o = document.createElement('canvas'); o.width = o.height = N;
  const oc = o.getContext('2d', { willReadFrequently: true }); oc.drawImage(img, 0, 0, N, N);
  const was = islands(oc), now = islands(c), main = now.size.indexOf(Math.max(...now.size));
  for (let i = 0; i < N * N; i++) { const l = now.lab[i]; if (l !== main && (!l || now.size[l] < was.size[was.lab[i]] * 0.97)) now.d.data[i * 4 + 3] = 0; }
  c.putImageData(now.d, 0, 0);
}

const EDGE = 14;                                              // širina reza: vzame tudi staro obrobo
const ready = new WeakMap();
function parts(img, R) {
  let p = ready.get(img);
  if (p) return p;
  const body = canvas(), c = body.getContext('2d', { willReadFrequently: true });
  c.lineWidth = EDGE; c.lineJoin = 'round';
  c.drawImage(img, 0, 0, N, N);
  const heal = [...R.feet, ...R.limbs.filter(l => !l.out && !l.clone).map(l => l.cut)];
  c.globalCompositeOperation = 'destination-out';
  for (const q of [...heal, ...R.limbs.filter(l => l.out).map(l => l.out), ...(R.spring ? [R.spring] : [])]) { trace(c, q); c.fill(); if (heal.includes(q)) c.stroke(); }
  sweep(c, img);
  // nova obroba, kjer so bile noge in roka
  const ink = canvas(), k = ink.getContext('2d');
  k.drawImage(body, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = INK; k.fillRect(0, 0, N, N);
  if (heal.length) {
    const rim = canvas(), r = rim.getContext('2d');
    for (let i = 0; i < 16; i++) r.drawImage(ink, Math.cos(i / 16 * TAU) * 5, Math.sin(i / 16 * TAU) * 5);
    const zone = canvas(), z = zone.getContext('2d'); z.lineWidth = EDGE + 2; z.lineJoin = 'round';
    for (const q of heal) { trace(z, q); z.fill(); z.stroke(); }
    r.globalCompositeOperation = 'destination-in'; r.drawImage(zone, 0, 0);
    c.globalCompositeOperation = 'destination-over'; c.drawImage(rim, 0, 0);
  }
  c.globalCompositeOperation = 'source-over';
  // pod roko, ki visi pred telesom: luske s sosednjega dela telesa
  for (const l of R.limbs) if (l.clone) { c.save(); trace(c, l.cut); c.clip(); c.fillStyle = DARK; c.fillRect(0, 0, N, N); c.drawImage(img, l.clone, 0, N, N); c.restore(); }
  const foot = R.feet.length ? cut(img, R.feet[0]) : null;
  p = { body, foot: foot ? [shade(foot, 0.3), foot] : [], limbs: R.limbs.map(l => cut(img, l.cut)), spring: R.spring && cut(img, R.spring) };
  ready.set(img, p);
  return p;
}

/** Barvni preliv čez lik: zadetek, mraz. */
const TINT = { bela: ['#ffffff', 0.72], mraz: ['#5abeff', 0.42] };
/** Deli v velikosti zaslona (n točk na celo sliko) in z barvnim prelivom. */
export function makeParts(id, img, n, mode = '') {
  const R = rigOf(id), P = parts(img, R), t = TINT[mode], col = h => (t ? mix(h, t[0], t[1]) : h);
  const q = n / N;
  const fit = (src, x0, y0, x1, y1) => {                     // le zasedeni del slike, sicer vsak del stane kot cela
    const px = Math.floor(x0 * q), py = Math.floor(y0 * q), o = document.createElement('canvas');
    o.width = Math.ceil(x1 * q) - px; o.height = Math.ceil(y1 * q) - py;
    const c = o.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(src, -px, -py, n, n);
    if (t) { c.globalCompositeOperation = 'source-atop'; c.globalAlpha = t[1]; c.fillStyle = t[0]; c.fillRect(0, 0, o.width, o.height); }
    return { im: o, x: px / q, y: py / q, w: o.width / q, h: o.height / q };
  };
  const by = (src, p) => { const X = p.map(a => a[0]), Y = p.map(a => a[1]); return fit(src, Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)); };
  const b = img.aoBox || { x: 0, y: 0, w: 1, h: 1 }, m = 8, w = R.wheel;
  return {
    R, body: fit(P.body, Math.max(0, b.x * N - m), Math.max(0, b.y * N - m), Math.min(N, (b.x + b.w) * N + m), Math.min(N, (b.y + b.h) * N + m)),
    foot: P.foot.map(f => by(f, R.feet[0])), limbs: P.limbs.map((l, i) => by(l, R.limbs[i].cut)), spring: P.spring && by(P.spring, R.spring),
    wheel: w && fit(P.body, w[0] - w[2], w[1] - w[3], w[0] + w[2], w[1] + w[3]),
    ink: col(INK), leg: [col(DARK), col(SKIN)], drum: ['#4d3833', '#8a6a5e', '#3d2b29'].map(col), patch: [col('#d8651c'), col('#8a3512')],
  };
}

/**
 * Drža kot seznam števil (da se dve drži lahko zlijeta): [dx, dy, kot] daljne in bližnje noge, dvig in nagib telesa, koti rok.
 * @param {string} id  @param {'hoja'|'grize'|'zrak'} kind  @param {number} q krog giba (1 = cel)
 */
export function pose(id, kind, q) {
  const R = rigOf(id), w = q * TAU, walk = kind === 'hoja', air = kind === 'zrak', s = Math.sin(w), out = [];
  if (R.wheel) return [q];
  const r = ((q % 1) + 1) % 1;
  if (R.spring) {                                            // na tleh se vzmet stisne, potem odskoči
    let k = 1, up = 0;
    if (air) k = 1.12;
    else if (!walk) k = 0.86 + 0.12 * s;
    else if (r < 0.4) k = 1 - 0.38 * Math.sin(r / 0.4 * Math.PI);
    else { const f = (r - 0.4) / 0.6; up = -62 * Math.sin(f * Math.PI); k = 1 + 0.12 * Math.sin(f * Math.PI); }
    out.push(up, k, 0, 0, 0, 0);
  } else for (const n of [0, 1]) {
    const u = (r + n * 0.5) % 1, S = R.swing || 0, d = n ? 0.48 : -0.48;
    if (air) out.push(S * (d + 0.3 * Math.sin(w + n * 2)), -(R.lift || 0) * 0.3, 0.2 * Math.sin(w + n * 2));
    else if (!walk) out.push(S * d, 0, 0);
    else if (u < 0.5) out.push(S * (4 * u - 1), 0, 0.2 * Math.max(0, 1 - u * 10) - 0.16 * Math.max(0, u * 10 - 4));      // na tleh: nazaj (desno)
    else { const k = (u - 0.5) * 2; out.push(S * Math.cos(k * Math.PI), -(R.lift || 0) * Math.sin(k * Math.PI), -0.16 + 0.36 * k - 0.2 * Math.sin(k * Math.PI)); }
  }
  // telo je najvišje, ko je ena noga navpično pod njim
  if (walk) out.push(-3 + 3 * Math.cos(2 * w), s * (R.spring ? 0.05 : 0.035));
  else if (air) out.push(0, s * 0.03);
  else out.push(0, R.still ? 0 : -0.05 + s * 0.05);
  for (const l of R.limbs) out.push(walk ? s * l.walk : air ? l.air[0] + s * l.air[1] : l.eat[0] + s * l.eat[1]);
  return out;
}

const part = (c, p) => c.drawImage(p.im, p.x, p.y, p.w, p.h);
function turned(c, im, [x, y], a) { c.save(); c.translate(x, y); c.rotate(a); c.translate(-x, -y); part(c, im); c.restore(); }

/** Nariši lik v koordinatah slike 512 × 512. */
export function paintPose(c, P, p) {
  const R = P.R, up = p[6] || 0;
  if (R.wheel) return cart(c, P, p[0]);
  if (R.near) {
    c.lineCap = 'round';
    for (const n of [0, 1]) {
      const [hx, hy] = R.hips[n], dx = p[n * 3], dy = p[n * 3 + 1], fx = hx + 8 + dx;
      for (const [col, lw] of [[P.ink, R.w + 12], [P.leg[n], R.w]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(hx, hy + up); c.lineTo(fx + R.shin[0] - R.sole, R.shin[1] + dy); c.stroke(); }
      c.save(); c.translate(fx, R.ground + dy); c.rotate(p[n * 3 + 2]); c.translate(-R.sole, -R.ground); part(c, P.foot[n]); c.restore();
    }
  }
  c.save();
  if (R.spring) {
    c.translate(0, p[0]);
    c.save(); c.translate(0, R.ground); c.scale(1, p[1]); c.translate(0, -R.ground); part(c, P.spring); c.restore();
    c.translate(0, (R.ground - R.top) * (1 - p[1]));
  }
  const [x, y] = R.pivot;
  c.translate(x, y + up); c.rotate(p[7]); c.translate(-x, -y);
  R.limbs.forEach((l, i) => {
    if (l.out || l.clone) return;
    for (const [col, r] of [[P.ink, 18], [P.leg[0], 12]]) { c.fillStyle = col; c.beginPath(); c.arc(l.at[0] + (l.at[0] < x ? 9 : -9), l.at[1], r, 0, TAU); c.fill(); }
    turned(c, P.limbs[i], l.at, p[8 + i]);
  });
  part(c, P.body);
  R.limbs.forEach((l, i) => { if (l.out || l.clone) turned(c, P.limbs[i], l.at, p[8 + i]); });
  c.restore();
}

/** Krpe rje na valju: [kot, x, širina, višina]. */
const PATCH = [[0.2, 92, 26, 20], [1.1, 140, 22, 15], [1.9, 108, 18, 13], [2.7, 160, 24, 18], [3.5, 84, 20, 16], [4.3, 130, 28, 17], [5.2, 166, 18, 14], [5.7, 100, 22, 15]];
/** Valjar: kolo se vrti, po valju potujejo krpe rje. */
function cart(c, P, q) {
  const R = P.R, [wx, wy, rx, ry] = R.wheel, a = -q * TAU;
  part(c, P.body);
  c.save(); c.beginPath(); c.ellipse(wx, wy, rx, ry, 0, 0, TAU); c.clip();
  c.translate(wx, wy); c.scale(rx / ry, 1); c.rotate(a * R.r / ry); c.scale(ry / rx, 1); c.translate(-wx, -wy); part(c, P.wheel); c.restore();
  const g = c.createLinearGradient(0, R.axis - R.r, 0, R.axis + R.r);
  P.drum.forEach((h, i) => g.addColorStop([0, 0.4, 1][i], h));
  for (const area of R.drum) {
    c.save(); trace(c, area); c.clip(); c.fillStyle = g; c.fillRect(0, 0, N, N);
    for (const [o, x, w, h] of PATCH) {
      const f = o - a, d = Math.cos(f);
      if (d < 0.05) continue;
      const y = R.axis + 4 + Math.sin(f) * R.r;
      c.beginPath();
      for (let i = 0; i < 11; i++) { const t = i / 11 * TAU, k = i % 2 ? 0.72 : 1.05; c.lineTo(x + Math.cos(t) * w * k, y + Math.sin(t) * h * k * d); }
      c.closePath(); c.fillStyle = P.patch[0]; c.fill(); c.lineWidth = 2.5; c.strokeStyle = P.patch[1]; c.stroke();
    }
    c.restore();
  }
}

/** Liki brez nog: slika valovi po vodoravnih pasovih. [odmik zgoraj, spodaj (delež velikosti), hitrost, valov na višino] */
const WAVE = { vrtinec: [0.012, 0.05, 9, 6.5], vreca: [0.016, 0.006, 7, 5] };
export const hasWave = id => id in WAVE;
export function paintWave(c, im, id, s, t) {
  const [a, b, v, k] = WAVE[id], n = 40, h = im.height / n;
  for (let i = 0; i < n; i++) {
    const f = i / n, y0 = Math.floor(i * h), y1 = Math.min(im.height, Math.ceil((i + 1) * h));
    c.drawImage(im, 0, y0, im.width, y1 - y0, -s / 2 + Math.sin(t * v - f * k) * (a + (b - a) * f) * s, -s * 0.94 + y0 / im.height * s, s, (y1 - y0) / im.height * s);
  }
}
