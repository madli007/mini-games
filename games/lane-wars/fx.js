// LANE WARS — fx.js: vizualni učinki na stezi (izstrelki po orožjih, eksplozije, dim, iskre, prah, številke, padci); samo prikaz, naključje je tu dovoljeno.
import { createPen, INK } from './sprites.js';
import { narisiDobo, DOBE, TRAJANJE } from './oprema.js';

/** Orožje enote ali stolpa → videz izstrelka in zvok. Kar ni našteto, se bije od blizu. */
export const STYLE = {
  pracar: 'kamen', lokostrelec: 'puscica', musketir: 'krogla', top: 'bomba', grenadir: 'granata', pesak: 'sled', ostrostrelec: 'sled', vozilo: 'sled', tank: 'bomba', laser: 'zarek', mech: 'zarek',
  plug: 'sled', ribic: 'mreza', harpunar: 'harpuna', ladijski: 'bomba', potapljac: 'mreza', ionar: 'zarek', motorist: 'sled',
  kamnomet: 'kamen', skalomet: 'skala', strelnica: 'puscica', katapult: 'skala', musketni: 'krogla', moznar: 'granata', strojnica: 'sled', havbica: 'bomba', laserski: 'zarek', ionski: 'zarek',
};
const SHOT = { kamen: [240, 24], skala: [300, 46], puscica: [240, 20], krogla: [120, 0], bomba: [190, 10], granata: [260, 44], sled: [90, 0], zarek: [170, 0], mreza: [240, 30], harpuna: [160, 4] };   // trajanje, lok
const MAX = 260;
const rand = (a, b) => a + Math.random() * (b - a);

export function createFx({ calm = false } = {}) {
  const t = { c: null }, { line, ball, oval, at } = createPen(t);
  let list = [], k = 1, tla = [1e9];
  const add = (p) => { if (list.length >= MAX && p.k === 'dot') return; list.push(p); };
  /** Delček: vx, vy v px/s, g = težnost, grow = končni faktor velikosti. */
  const dot = (now, x, y, r, col, d, o = {}) => add({ gy: tla.find((g) => y <= g + 8 * k) ?? tla[tla.length - 1], k: 'dot', x, y, r, col, t: now, d, vx: 0, vy: 0, g: 0, grow: 1, a: 1, ...o });

  const api = {
    set scale(v) { k = v; },
    /** Višine tal vseh stez od zgoraj navzdol: delček pade na tla svoje steze. */
    set tla(v) { tla = v; },
    get size() { return list.length; },
    clear() { list = []; },
    dust(now, x, y, n = 3) { if (calm) n = 1; for (let i = 0; i < n; i++) dot(now, x + rand(-10, 10) * k, y, rand(3, 6) * k, '#e8dcc0', 420, { vx: rand(-25, 25), vy: rand(-22, -6), grow: 1.8, a: 0.5 }); },
    smoke(now, x, y, r, col = '#4a4d55', d = 1100) { dot(now, x, y, r, col, d, { vx: rand(-8, 14), vy: rand(-48, -26), grow: 2.2, a: 0.5 }); },
    flame(now, x, y, r) { dot(now, x, y, r, Math.random() < 0.5 ? '#ff8a2a' : '#ffd04a', 420, { vx: rand(-8, 8), vy: rand(-60, -30), grow: 0.2, a: 0.9 }); },
    spark(now, x, y, col, n = 5) { if (calm) n = 2; for (let i = 0; i < n; i++) dot(now, x, y, rand(1.6, 3) * k, col, rand(180, 340), { vx: rand(-130, 130) * k, vy: rand(-150, 20) * k, g: 420 * k, grow: 0.3 }); },
    slash(now, x, y, dir) { add({ k: 'slash', x, y, dir, t: now, d: 150 }); },
    /** trajanje: kadar mora izstrelek prileteti ob točno določenem času. */
    shot(now, a, b, style, trajanje) {
      const [d0, arc] = SHOT[style], d = trajanje ?? d0; add({ k: 'shot', a, b, s: style, t: now, d, arc: arc * k });
      if (style === 'krogla' || style === 'bomba') { for (let i = 0; i < (calm ? 1 : 3); i++) api.smoke(now, a[0] + Math.sign(b[0] - a[0]) * rand(4, 14) * k, a[1], rand(3, 6) * k, '#e6e2da', 600); }
      if (style !== 'kamen' && style !== 'skala' && !['puscica', 'granata', 'mreza', 'harpuna'].includes(style)) add({ k: 'muzzle', x: a[0], y: a[1], col: style === 'zarek' ? '#8ff3ff' : '#ffd65a', t: now, d: 90 });
    },
    boom(now, x, y, r, big) {
      add({ k: 'boom', x, y, r, t: now, d: big ? 460 : 300 });
      const n = calm ? 2 : big ? 11 : 5;
      for (let i = 0; i < n; i++) { dot(now, x, y, rand(2, 4.5) * k, i % 2 ? '#5a4a3a' : '#ffb03a', rand(350, 650), { vx: rand(-190, 190) * k, vy: rand(-260, -60) * k, g: 620 * k }); if (i % 2) api.smoke(now, x + rand(-r, r) * 0.5, y - rand(0, 16) * k, rand(6, 11) * k); }
    },
    text(now, x, y, s, col, size = 13) { if (size < 14 && list.reduce((n, p) => n + (p.k === 'txt'), 0) > 12) return; add({ k: 'txt', x, y, s, col, f: `${size > 13 ? 'bold ' : '600 '}${Math.round(size * Math.min(1.25, k))}px system-ui`, t: now, d: 850 }); },
    fall(now, x, y, img, side, vehicle) { add({ k: 'fall', x, y, img, side, vehicle, t: now, d: vehicle ? 900 : 750 }); },
    /** Padec lika iz delov: slika(ms) vrne sličico, zadnjih 350 ms izgine. */
    padec(now, x, y, slika, side, d) { add({ k: 'padec', x, y, slika, side, t: now, d }); },
    pillar(now, x, w, col) { add({ k: 'pillar', x, w, col, t: now, d: 1300 }); },
    ring(now, x, y, r, col, d = 700) { add({ k: 'ring', x, y, r, col, t: now, d }); },

    /** Kupljeni učinek nove dobe ob bazi na x (0 ali desni rob); za enotami, da jih ne prekrije. */
    doba(now, x, y, kljuc, side) { if (DOBE[kljuc]) add({ k: 'doba', x, y, kljuc, side, t: now, d: TRAJANJE }); },

    /** back = plast za enotami (padli), sicer vse ostalo. */
    draw(c, now, gy, back) {
      t.c = c;
      if (back) list = list.filter((p) => now - p.t < p.d);
      for (const p of list) {
        if ((p.k === 'fall' || p.k === 'padec' || p.k === 'pillar' || p.k === 'doba') !== back) continue;
        const q = Math.min(1, Math.max(0, (now - p.t) / p.d)), s = q * p.d / 1000;
        if (p.k === 'dot') { c.globalAlpha = p.a * (1 - q * q); ball(p.x + p.vx * s, Math.min(p.gy + 8 * k, p.y + p.vy * s + p.g * s * s / 2), Math.max(0.4, p.r * (1 + (p.grow - 1) * q)), p.col); }
        else if (p.k === 'shot') shot(p, q);
        else if (p.k === 'muzzle') { c.globalAlpha = 1 - q; ball(p.x, p.y, 9 * k * (0.6 + q), p.col); ball(p.x, p.y, 4 * k, '#fff'); }
        else if (p.k === 'slash') { c.globalAlpha = 1 - q; c.strokeStyle = '#fff'; c.lineWidth = 4 * k * (1 - q) + 1; c.lineCap = 'round'; c.beginPath(); const a = p.dir > 0 ? -1.2 : Math.PI + 1.2; c.arc(p.x - p.dir * 14 * k, p.y, 22 * k, a, a + p.dir * (0.5 + 1.7 * q), p.dir < 0); c.stroke(); }
        else if (p.k === 'boom') { c.globalAlpha = 0.85 * (1 - q); const r = p.r * (0.35 + 0.65 * Math.sqrt(q)); oval(p.x, p.y, r, Math.min(r, 60 * k) * 0.75, '#ff8a2a'); oval(p.x, p.y, r * 0.62, Math.min(r, 60 * k) * 0.5, '#ffe28a'); if (q < 0.25 && !calm) oval(p.x, p.y, r * 0.5, r * 0.4, '#fff'); }
        else if (p.k === 'ring') { c.globalAlpha = 1 - q; c.strokeStyle = p.col; c.lineWidth = 6 * k * (1 - q) + 1; c.beginPath(); c.ellipse(p.x, p.y, p.r * q, p.r * q * 0.4, 0, 0, 7); c.stroke(); }
        else if (p.k === 'pillar') { c.globalAlpha = (1 - q) * 0.75; const g = c.createLinearGradient(p.x - p.w, 0, p.x + p.w, 0); g.addColorStop(0, p.col + '00'); g.addColorStop(0.5, '#fffbe0'); g.addColorStop(1, p.col + '00'); c.fillStyle = g; c.fillRect(p.x - p.w, 0, p.w * 2, gy); }
        else if (p.k === 'doba') { c.save(); c.translate(p.x, p.y); c.scale(p.side ? -k : k, k); narisiDobo(c, p.kljuc, q, p.side, calm); c.restore(); t.c = c; }
        else if (p.k === 'txt') { c.globalAlpha = 1 - q * q * q; c.textAlign = 'center'; c.font = p.f; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = INK; const y = p.y - 30 * k * Math.sqrt(q); c.strokeText(p.s, p.x, y); c.fillStyle = p.col; c.fillText(p.s, p.x, y); }
        else if (p.k === 'padec') { const e = p.slika(now - p.t); c.save(); c.globalAlpha = Math.min(1, (1 - q) * p.d / 350); c.translate(p.x, p.y); c.scale(p.side ? -k : k, k); c.drawImage(e.img, e.x, e.y, e.w, e.h); c.restore(); }
        else if (p.k === 'fall') { c.save(); c.globalAlpha = q < 0.6 ? 1 : (1 - q) / 0.4; c.translate(p.x, p.y); c.scale(p.side ? -k : k, k); if (p.vehicle) c.translate(0, 8 * q); else { c.translate(-10 * q, -14 * Math.sin(Math.min(1, q * 2) * Math.PI)); c.rotate(-1.5 * Math.min(1, q * 1.9)); } const e = p.img; c.drawImage(e.img, e.x, e.y, e.w, e.h); c.restore(); }
        c.globalAlpha = 1;
      }
      t.c = null;
    },
  };

  function shot(p, q) {
    const [x0, y0] = p.a, [x1, y1] = p.b, P = (v) => [x0 + (x1 - x0) * v, y0 + (y1 - y0) * v - Math.sin(v * Math.PI) * p.arc], [x, y] = P(q), c = t.c;
    if (p.s === 'zarek') { c.globalAlpha = 1 - q; line(x0, y0, x1, y1, 7 * k * (1 - q) + 1, '#46c9e8'); line(x0, y0, x1, y1, 2.5 * k, '#fff'); c.globalAlpha = 1; return; }
    const [a, b] = P(Math.max(0, q - 0.12));
    if (p.s === 'puscica') { const g = Math.atan2(y - b, x - a); at(x, y, g, () => { line(-14 * k, 0, 6 * k, 0, 4 * k, INK); line(-14 * k, 0, 6 * k, 0, 2 * k, '#f3e6c0'); }); return; }
    if (p.s === 'harpuna') { const g = Math.atan2(y - b, x - a); at(x, y, g, () => { line(-24 * k, 0, 6 * k, 0, 5.5 * k, INK); line(-24 * k, 0, 4 * k, 0, 3 * k, '#c9ccd2'); line(0, -5 * k, 9 * k, 0, 4 * k, INK); line(0, 5 * k, 9 * k, 0, 4 * k, INK); line(0, -5 * k, 9 * k, 0, 2 * k, '#fff'); line(0, 5 * k, 9 * k, 0, 2 * k, '#fff'); }); return; }
    if (p.s === 'mreza') { const r = (4 + 9 * q) * k; at(x, y, q * 5, () => { for (const [w, col] of [[3.4, INK], [1.5, '#f1e3bf']]) { for (let n = 0; n < 6; n++) { const e = n * Math.PI / 3; line(0, 0, r * Math.cos(e), r * Math.sin(e), w, col); line(r * 0.75 * Math.cos(e), r * 0.75 * Math.sin(e), r * 0.75 * Math.cos(e + Math.PI / 3), r * 0.75 * Math.sin(e + Math.PI / 3), w, col); } } }); return; }
    if (p.s === 'sled' || p.s === 'krogla') { const [d, e] = P(Math.max(0, q - 0.35)); line(d, e, x, y, 3 * k, '#ffe28a'); ball(x, y, 2.6 * k, '#fff'); return; }
    const r = { kamen: 4, skala: 8, bomba: 6, granata: 5.5 }[p.s] * k; ball(x, y, r + 1.5, INK); ball(x, y, r, p.s === 'kamen' || p.s === 'skala' ? '#c5cad2' : '#3a3f4a'); ball(x - r * 0.3, y - r * 0.3, r * 0.35, '#fff9');
  }
  return api;
}
