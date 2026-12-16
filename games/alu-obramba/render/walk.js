/* =====================================================================
   ALU OBRAMBA — render/walk.js: hoja in grizenje iz ene same AI slike.
   Slika se ob prvi rabi razreže na dele (telo, noga, roki) po mnogokotnikih v RIGS,
   sličice pa se sestavijo iz zavrtenih delov. Vse mere so v točkah slike 512 × 512,
   lik gleda levo. Nov lik = nov vnos v RIGS (brez novih slik); brez vnosa ostane zibanje.
   ===================================================================== */
export const FRAMES = 24;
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

function turned(c, im, [x, y], a) { c.save(); c.translate(x, y); c.rotate(a); c.translate(-x, -y); c.drawImage(im, 0, 0); c.restore(); }

/**
 * Sestavi sličico.
 * @param {string} id lik  @param {HTMLImageElement} img  @param {'hoja'|'grize'} kind  @param {number} i 0…FRAMES−1
 */
export function pose(id, img, kind, i) {
  const R = RIGS[RIG_OF[id]], P = parts(img, R), o = canvas(), c = o.getContext('2d'), w = i / FRAMES * TAU, walk = kind === 'hoja';
  // telo je najvišje, ko je ena noga navpično pod njim
  const up = walk ? -6 * (0.5 - 0.5 * Math.cos(2 * w)) : 0, lean = walk ? Math.sin(w) * 0.035 : -0.05 + Math.sin(w) * 0.04;
  c.lineCap = 'round';
  for (const n of [0, 1]) {
    const u = (i / FRAMES + n * 0.5) % 1, [hx, hy] = R.hips[n];
    let dx = n ? 22 : -22, dy = 0, a = 0;
    if (walk) {
      if (u < 0.5) { dx = R.swing * (4 * u - 1); a = 0.2 * Math.max(0, 1 - u * 10) - 0.16 * Math.max(0, u * 10 - 4); }    // na tleh: nazaj (desno)
      else { const q = (u - 0.5) * 2; dx = R.swing * Math.cos(q * Math.PI); dy = -R.lift * Math.sin(q * Math.PI); a = -0.16 + 0.36 * q - 0.2 * Math.sin(q * Math.PI); }
    }
    const fx = hx + 8 + dx, sx = fx + R.shin[0] - R.sole, sy = R.shin[1] + dy;
    for (const [col, lw] of [[INK, 56], [n ? R.skin : R.dark, 44]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(hx, hy + up); c.lineTo(sx, sy); c.stroke(); }
    c.save(); c.translate(fx, R.ground + dy); c.rotate(a); c.translate(-R.sole, -R.ground); c.drawImage(P.foot[n], 0, 0); c.restore();
  }
  c.save(); c.translate(250, 380 + up); c.rotate(lean); c.translate(-250, -380);
  const back = walk ? Math.sin(w) * 0.32 : 0.35 + Math.sin(w) * 0.5, front = walk ? -Math.sin(w) * 0.2 : 0.2 - Math.sin(w) * 0.3;
  for (const [col, r] of [[INK, 21], [R.dark, 15]]) { c.fillStyle = col; c.beginPath(); c.arc(R.back.at[0] + 6, R.back.at[1], r, 0, TAU); c.fill(); }
  turned(c, P.back, R.back.at, back);
  c.drawImage(P.body, 0, 0);
  turned(c, P.front, R.front.at, front);
  c.restore();
  o.aoBox = img.aoBox;
  return o;
}
