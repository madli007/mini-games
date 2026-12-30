/* =====================================================================
   SMUČARSKI SKOKI — render/telo.js: gladko telo skakalca v enem kosu. Trup, noge in roke so cevi iz obročev, ki sledijo sklepom in se v kolenu
   in komolcu mehko upognejo; med nogami je ohlapen kroj dresa. Dres (stranice, šivi, gube, številka, zastava na rokavu) je narisan na teksturo.
   Cevi: shared/gfx/cevi.js.
   ===================================================================== */
import * as THREE from 'three';
import { cevi } from '../../../shared/gfx/cevi.js';

/* trup: [vzdolž hrbtenice (m), polovica debeline, polovica širine, premik proti hrbtu] */
const TRUP = [
  [-0.17, 0.02, 0.03, 0], [-0.155, 0.085, 0.115, 0], [-0.1, 0.122, 0.158, 0.008], [-0.02, 0.137, 0.175, 0.014], [0.07, 0.127, 0.166, 0.008], [0.16, 0.112, 0.15, 0],
  [0.25, 0.108, 0.15, 0], [0.34, 0.116, 0.165, 0.004], [0.43, 0.124, 0.184, 0.01], [0.51, 0.12, 0.196, 0.014], [0.57, 0.104, 0.184, 0.016], [0.615, 0.08, 0.135, 0.014], [0.645, 0.063, 0.085, 0.008], [0.69, 0.058, 0.063, 0], [0.7, 0.045, 0.05, 0],
];
/* noga od kolka do gležnja in roka od rame do zapestja: polmera (debelina, širina) po obročih */
const NOGA = [[0.02, 0.03], [0.09, 0.085], [0.108, 0.1], [0.107, 0.1], [0.1, 0.096], [0.092, 0.09], [0.085, 0.084], [0.08, 0.08], [0.08, 0.078], [0.08, 0.077], [0.078, 0.075], [0.077, 0.074], [0.08, 0.075], [0.079, 0.073], [0.072, 0.068], [0.066, 0.063], [0.078, 0.067], [0.09, 0.069], [0.05, 0.04]];
const ROKA = [[0.03, 0.03], [0.078, 0.07], [0.08, 0.07], [0.072, 0.064], [0.062, 0.057], [0.057, 0.053], [0.054, 0.05], [0.054, 0.05], [0.053, 0.049], [0.054, 0.05], [0.052, 0.049], [0.047, 0.045], [0.041, 0.041], [0.043, 0.043], [0.03, 0.03]];
/* ohlapno blago med nogama: od medenice proti kolenom */
const KROJ = [[0.02, 0.02], [0.095, 0.15], [0.092, 0.15], [0.08, 0.135], [0.062, 0.115], [0.04, 0.09], [0.012, 0.05]];
/* deli atlasa [u0, v0, u1, v1] */
const A_TRUP = [0, 0, 1, 0.5], A_NOGA = [0, 0.5, 0.5, 1], A_ROKA = [0.5, 0.5, 1, 1];

/** Telo: { mesh, trup(…), okoncina(…), kroj(…), konec() }; podatke dobi od jumper.pose. */
export function telo(mat, { senca = true } = {}) {
  const D = [{ n: TRUP.length, m: 26, uv: A_TRUP }, { n: NOGA.length, m: 16, uv: A_NOGA }, { n: NOGA.length, m: 16, uv: A_NOGA, zrcalo: true }, { n: ROKA.length, m: 12, uv: A_ROKA }, { n: ROKA.length, m: 12, uv: A_ROKA, zrcalo: true }, { n: KROJ.length, m: 16, uv: [0.11, 0.6, 0.13, 0.62] }];
  const C = cevi(mat, D, { senca });
  return {
    mesh: C.mesh, konec: C.konec,
    /** x, y = medenica; kot trupa (rad); krivina = usločen hrbet (m). */
    trup: (x, y, kot, krivina = 0) => C.trup(D[0], TRUP, x, y, kot, krivina),
    /** i: 0/1 noga, 2/3 roka; a, b, c = [x, y, z] kolk–koleno–gleženj ali rama–komolec–zapestje; stran ±1. */
    okoncina: (i, a, b, c, stran) => C.ud(D[1 + i], i < 2 ? NOGA : ROKA, a, b, c, i < 2 ? 0.13 : 0.09, stran),
    /** Blago med nogama: od medenice (x, y) proti sredini med kolenoma; pri razkoraku (0–1) je krajše. */
    kroj: (x, y, kx, ky, razkorak = 0) => C.kroj(D[5], KROJ, x, y, kx, ky, 0.052 * (1 - 0.7 * Math.min(1, razkorak))),
  };
}

/* ---------------- risba dresa ---------------- */
const W = 1024, svetlost = c => { const k = new THREE.Color(c); return k.r * 0.3 + k.g * 0.59 + k.b * 0.11; };
function platno(risi) { const c = document.createElement('canvas'); c.width = c.height = W; risi(c.getContext('2d')); return c; }
/* u = 0 zunanja stran, 0,25 hrbet, 0,5 notranja (pri trupu druga stran), 0,75 prsi */
function gube(g, moc) {   // ponovljivo nabrano blago: ob sklepih in v pasu
  let n = 77; const r = () => ((n = (n * 16807) % 2147483647) / 2147483647);
  const pas = (x0, x1, y, h, kolk) => { for (let i = 0; i < kolk; i++) { const x = x0 + r() * (x1 - x0), yy = y + (r() - 0.5) * h, l = 30 + r() * 90, d = (r() - 0.5) * 26; for (const [o, b] of [[0, '0,0,0'], [4, '255,255,255']]) { g.strokeStyle = `rgba(${b},${moc * (0.4 + r() * 0.6)})`; g.lineWidth = 2.5 + r() * 4; g.beginPath(); g.moveTo(x - l / 2, yy + o); g.quadraticCurveTo(x, yy + d + o, x + l / 2, yy + o + d * 0.4); g.stroke(); } } };
  g.save(); g.beginPath(); g.rect(0, 0, W, W / 2); g.clip(); pas(0, W, 190, 110, 34); pas(0, W, 400, 60, 16); g.restore();
  g.save(); g.beginPath(); g.rect(0, W / 2, W / 2, W / 2); g.clip(); pas(0, W / 2, 570, 60, 14); pas(0, W / 2, 768, 90, 26); pas(0, W / 2, 985, 50, 18); g.restore();
  g.save(); g.beginPath(); g.rect(W / 2, W / 2, W / 2, W / 2); g.clip(); pas(W / 2, W, 575, 50, 12); pas(W / 2, W, 765, 80, 20); pas(W / 2, W, 975, 50, 10); g.restore();
}
/** Teksturi dresa { map, bumpMap }: suit = osnova, suit2 = vložki, flag = barve zastave na rokavu. */
export function dres({ suit, suit2, flag }, stevilka = 7) {
  const siv = svetlost(suit) > 0.35 ? 'rgba(0,0,0,.34)' : 'rgba(255,255,255,.22)';
  const c = platno(g => {
    g.fillStyle = suit; g.fillRect(0, 0, W, W);
    const lik = (barva, t) => { g.fillStyle = barva; g.beginPath(); t.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); g.strokeStyle = siv; g.lineWidth = 3; g.stroke(); };
    // trup: zgoraj medenica, spodaj vrat; stranska vložka in rama v drugi barvi
    for (const u of [0, 512, 1024]) lik(suit2, [[u - 30, 0], [u + 30, 0], [u + 52, 200], [u + 34, 300], [u + 96, 372], [u + 96, 400], [u, 380], [u - 96, 400], [u - 96, 372], [u - 34, 300], [u - 52, 200]]);
    g.fillStyle = suit2; g.fillRect(0, 452, W, 60); g.fillStyle = siv; g.fillRect(0, 450, W, 3);
    g.strokeStyle = siv; g.lineWidth = 4; g.beginPath(); g.moveTo(768, 60); g.lineTo(768, 452); g.stroke(); g.fillStyle = '#c9ced4'; g.fillRect(765, 428, 6, 16);   // zadrga
    // številka na prsih in hrbtu (platno je proti vratu obrnjeno navzdol)
    for (const [x, k] of [[256, 1], [768, 1]]) { g.save(); g.translate(x, 336); g.scale(-1 * k, -1); g.fillStyle = '#fbfbf6'; g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.beginPath(); g.roundRect(-74, -58, 148, 116, 10); g.fill(); g.stroke(); g.fillStyle = suit; g.fillRect(-74, -46, 148, 15); g.fillStyle = '#15181d'; g.font = '800 78px system-ui, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(stevilka), 0, 17); g.restore(); }
    // noga: zunanji pas, ki se proti gležnju zoži, in manšeta
    for (const u of [0, 512]) { g.save(); g.beginPath(); g.rect(0, 512, 512, 512); g.clip(); lik(suit2, [[u - 34, 512], [u + 34, 512], [u + 46, 640], [u + 20, 760], [u + 40, 880], [u + 16, 975], [u - 16, 975], [u - 40, 880], [u - 20, 760], [u - 46, 640]]); g.restore(); }
    g.fillStyle = suit2; g.fillRect(0, 976, 512, 48); g.fillStyle = siv; g.fillRect(0, 974, 512, 3); g.fillRect(254, 512, 3, 462);
    // roka: rama, pas in zastava
    g.fillStyle = suit2; g.fillRect(512, 512, 512, 66); g.fillRect(512, 965, 512, 59); g.fillStyle = siv; g.fillRect(512, 577, 512, 3); g.fillRect(512, 963, 512, 3); g.fillRect(766, 580, 3, 384);
    if (flag) for (const u of [512, 1024]) { g.save(); g.beginPath(); g.rect(512, 512, 512, 512); g.clip(); flag.forEach((b, i) => { g.fillStyle = b; g.fillRect(u - 62, 622 + i * 62 / flag.length, 124, 62 / flag.length + 1); }); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2; g.strokeRect(u - 62, 622, 124, 62); g.restore(); }
    gube(g, 0.13);
  });
  const b = platno(g => { g.fillStyle = '#808080'; g.fillRect(0, 0, W, W); gube(g, 0.5); });
  const map = new THREE.CanvasTexture(c), bumpMap = new THREE.CanvasTexture(b); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return { map, bumpMap };
}
