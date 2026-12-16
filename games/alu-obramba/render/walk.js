/* =====================================================================
   ALU OBRAMBA — render/walk.js: hoja in grizenje iz ene same AI slike.
   Slika se ob prvi rabi razreže na dele (telo, noga, roki) po mnogokotnikih v RIGS,
   nato se deli rišejo sproti (zvezno gibanje, brez sličic). Vse mere so v točkah slike 512 × 512,
   lik gleda levo. Nov lik = nov vnos v RIGS (brez novih slik); brez vnosa ostane zibanje.
   ===================================================================== */
import { mix } from './paint.js';

const INK = '#1b1526', N = 512, TAU = Math.PI * 2;

const RIGS = {
  rjavec: {
    ground: 440, swing: 46, lift: 30,                        // tla; pol koraka; dvig stopala
    skin: '#a8451c', dark: '#7a2f14',
    /** Stopala, ki se izrežejo iz telesa. */
    feet: [
      [[264, 374], [300, 377], [310, 391], [331, 390], [332, 376], [345, 376], [370, 393], [374, 446], [262, 446]],
      [[98, 356], [150, 356], [157, 367], [188, 381], [200, 375], [211, 381], [210, 400], [194, 410], [186, 446], [98, 446]],
    ],
    /** Za obe nogi se uporabi prvo stopalo: sredina podplata, vrh goleni, kolka (daljna, bližnja noga). */
    sole: 318, shin: [304, 392], hips: [[212, 362], [278, 362]],
    back: { cut: [[70, 260], [124, 265], [138, 269], [150, 272], [158, 282], [167, 284], [165, 310], [142, 316], [136, 338], [70, 338]], at: [162, 290] },
    front: { cut: [[294, 262], [304, 249], [322, 240], [341, 249], [351, 262], [369, 275], [384, 298], [386, 323], [371, 334], [358, 343], [344, 338], [329, 336], [317, 326], [324, 305], [324, 295], [311, 293], [294, 285]], at: [322, 268], clone: 80 },
  },
};
/** Katera okostja pripadajo liku (mali = pomanjšan rjavec). */
const RIG_OF = { rjavec: 'rjavec', mali: 'rjavec' };
export const hasRig = id => id in RIG_OF;
/** Pot celega kroga hoje (dva koraka) v deležu velikosti lika: stopalo na tleh ne drsi. */
export const stride = id => 4 * RIGS[RIG_OF[id]].swing / N * 1.2;

const canvas = () => { const o = document.createElement('canvas'); o.width = o.height = N; return o; };
const trace = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); };
function cut(img, pts) {
  const o = canvas(), c = o.getContext('2d');
  trace(c, pts); c.clip(); c.drawImage(img, 0, 0, N, N);
  return o;
}
function shade(src, a) {
  const o = canvas(), c = o.getContext('2d');
  c.drawImage(src, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(40,12,20,${a})`; c.fillRect(0, 0, N, N);
  return o;
}

const ready = new WeakMap();
function parts(img, R) {
  let p = ready.get(img);
  if (p) return p;
  const body = canvas(), c = body.getContext('2d');
  c.drawImage(img, 0, 0, N, N);
  c.globalCompositeOperation = 'destination-out';
  for (const pts of [...R.feet, R.back.cut]) { trace(c, pts); c.fill(); }
  // nova obroba, kjer so bile noge in roka
  const ink = canvas(), k = ink.getContext('2d');
  k.drawImage(body, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = INK; k.fillRect(0, 0, N, N);
  c.globalCompositeOperation = 'destination-over';
  for (const pts of [...R.feet, R.back.cut]) { c.save(); trace(c, pts); c.clip(); for (let i = 0; i < 16; i++) c.drawImage(ink, Math.cos(i / 16 * TAU) * 5, Math.sin(i / 16 * TAU) * 5); c.restore(); }
  c.globalCompositeOperation = 'source-over';
  // pod sprednjo roko: luske s sosednjega dela telesa
  c.save(); trace(c, R.front.cut); c.clip(); c.fillStyle = R.dark; c.fillRect(0, 0, N, N); c.drawImage(img, R.front.clone, 0, N, N); c.restore();
  const foot = cut(img, R.feet[0]);
  p = { body, foot: [shade(foot, 0.3), foot], back: cut(img, R.back.cut), front: cut(img, R.front.cut) };
  ready.set(img, p);
  return p;
}

/** Barvni preliv čez lik: zadetek, mraz. */
const TINT = { bela: ['#ffffff', 0.72], mraz: ['#5abeff', 0.42] };
/** Deli v velikosti zaslona (n točk na celo sliko) in z barvnim prelivom. */
export function makeParts(id, img, n, mode = '') {
  const R = RIGS[RIG_OF[id]], P = parts(img, R), t = TINT[mode], col = h => (t ? mix(h, t[0], t[1]) : h);
  const q = n / N;
  const fit = (src, x0, y0, x1, y1) => {                     // le zasedeni del slike, sicer vsak del stane kot cela
    const px = Math.floor(x0 * q), py = Math.floor(y0 * q), o = document.createElement('canvas');
    o.width = Math.ceil(x1 * q) - px; o.height = Math.ceil(y1 * q) - py;
    const c = o.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(src, -px, -py, n, n);
    if (t) { c.globalCompositeOperation = 'source-atop'; c.globalAlpha = t[1]; c.fillStyle = t[0]; c.fillRect(0, 0, o.width, o.height); }
    return { im: o, x: px / q, y: py / q, w: o.width / q, h: o.height / q };
  };
  const by = (src, pts) => { const X = pts.map(p => p[0]), Y = pts.map(p => p[1]); return fit(src, Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)); };
  const b = img.aoBox || { x: 0, y: 0, w: 1, h: 1 }, m = 8;
  return {
    R, body: fit(P.body, Math.max(0, b.x * N - m), Math.max(0, b.y * N - m), Math.min(N, (b.x + b.w) * N + m), Math.min(N, (b.y + b.h) * N + m)),
    foot: P.foot.map(f => by(f, R.feet[0])), back: by(P.back, R.back.cut), front: by(P.front, R.front.cut),
    ink: col(INK), leg: [col(R.dark), col(R.skin)],
  };
}

/** Drža: [dx, dy, kot] daljne in bližnje noge, dvig in nagib telesa, kot zadnje in sprednje roke. q = krog giba (1 = cel). */
export function pose(id, kind, q) {
  const R = RIGS[RIG_OF[id]], w = q * TAU, walk = kind === 'hoja', out = [];
  for (const n of [0, 1]) {
    const u = (((q + n * 0.5) % 1) + 1) % 1;
    if (!walk) out.push(n ? 22 : -22, 0, 0);
    else if (u < 0.5) out.push(R.swing * (4 * u - 1), 0, 0.2 * Math.max(0, 1 - u * 10) - 0.16 * Math.max(0, u * 10 - 4));   // na tleh: nazaj (desno)
    else { const k = (u - 0.5) * 2; out.push(R.swing * Math.cos(k * Math.PI), -R.lift * Math.sin(k * Math.PI), -0.16 + 0.36 * k - 0.2 * Math.sin(k * Math.PI)); }
  }
  // telo je najvišje, ko je ena noga navpično pod njim
  if (walk) out.push(-3 + 3 * Math.cos(2 * w), Math.sin(w) * 0.035, Math.sin(w) * 0.32, -Math.sin(w) * 0.2);
  else out.push(0, -0.05 + Math.sin(w) * 0.04, 0.35 + Math.sin(w) * 0.5, 0.2 - Math.sin(w) * 0.3);
  return out;
}

const part = (c, p) => c.drawImage(p.im, p.x, p.y, p.w, p.h);
function turned(c, im, [x, y], a) { c.save(); c.translate(x, y); c.rotate(a); c.translate(-x, -y); part(c, im); c.restore(); }

/** Nariši lik v koordinatah slike 512 × 512. */
export function paintPose(c, P, p) {
  const R = P.R, up = p[6];
  c.lineCap = 'round';
  for (const n of [0, 1]) {
    const [hx, hy] = R.hips[n], dx = p[n * 3], dy = p[n * 3 + 1], fx = hx + 8 + dx;
    for (const [col, lw] of [[P.ink, 56], [P.leg[n], 44]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(hx, hy + up); c.lineTo(fx + R.shin[0] - R.sole, R.shin[1] + dy); c.stroke(); }
    c.save(); c.translate(fx, R.ground + dy); c.rotate(p[n * 3 + 2]); c.translate(-R.sole, -R.ground); part(c, P.foot[n]); c.restore();
  }
  c.save(); c.translate(250, 380 + up); c.rotate(p[7]); c.translate(-250, -380);
  for (const [col, r] of [[P.ink, 21], [P.leg[0], 15]]) { c.fillStyle = col; c.beginPath(); c.arc(R.back.at[0] + 6, R.back.at[1], r, 0, TAU); c.fill(); }
  turned(c, P.back, R.back.at, p[8]);
  part(c, P.body);
  turned(c, P.front, R.front.at, p[9]);
  c.restore();
}
