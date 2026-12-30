/* ALUMINIJADA — okras.js: drobno življenje na tleh (trava, rože, grmički, sneg ali ostružki in vijaki v dvoranah). Samo videz: stoji na prvotnih tleh in izgine, ko jih kdo odstreli. */
import { Serija } from './serija.js';

const TAU = Math.PI * 2, rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
/** Šop bilk od tal navzgor; b = barve od zadaj naprej. */
const sop = (n, v, sir, b, seme) => g => { const r = rnd(seme); for (let i = 0; i < n; i++) { const x = (r() - 0.5) * sir * 0.6, h = v * (0.55 + r() * 0.45), dx = (x / sir * 1.7 + (r() - 0.5) * 0.4) * h * 0.55; g.fillStyle = b[Math.floor(i / n * b.length)]; g.beginPath(); g.moveTo(x - 0.55, 1.5); g.quadraticCurveTo(x - 0.35, -h * 0.55, x + dx, -h); g.quadraticCurveTo(x + 0.5, -h * 0.5, x + 0.55, 1.5); g.fill(); } };
const cvet = (barva, sredina, seme) => g => { sop(4, 5, 4, ['#2f6a2c', '#4c8f35'], seme)(g); for (const [x, y, q] of [[-1.7, -6.4, 1], [1.5, -8, 1.15]]) { g.strokeStyle = '#3d7a30'; g.lineWidth = 0.45; g.beginPath(); g.moveTo(x * 0.3, 1); g.quadraticCurveTo(x * 0.4, y * 0.5, x, y); g.stroke(); g.fillStyle = barva; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - 0.3; g.beginPath(); g.arc(x + Math.cos(a) * 1.05 * q, y + Math.sin(a) * 1.05 * q, 0.8 * q, 0, TAU); g.fill(); } g.fillStyle = sredina; g.beginPath(); g.arc(x, y, 0.65 * q, 0, TAU); g.fill(); } };
const grm = (temna, srednja, svetla, seme) => g => { const r = rnd(seme), listi = Array.from({ length: 34 }, () => { const a = Math.PI * (1 + r()), d = Math.sqrt(r()); return [Math.cos(a) * d * 6.6, Math.sin(a) * d * 6.8, 1.3 + r() * 1.1]; }); for (const [dx, dy, c, k] of [[0, 0.5, temna, 1.25], [-0.3, -0.2, srednja, 1], [-0.8, -0.9, svetla, 0.55]]) { g.fillStyle = c; for (const [x, y, q] of listi) { if (k < 1 && (y > -2.4 || x > 2.5)) continue; g.beginPath(); g.ellipse(x + dx, y + dy, q * k, q * k * 0.72, x * 0.4, 0, TAU); g.fill(); } } };
const kamen = (temna, srednja, svetla, vrh) => g => { const p = (c, ...t) => { g.fillStyle = c; g.beginPath(); t.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); }; p(temna, [-4.4, 1.5], [-3.9, -1.6], [-1.5, -4], [1.7, -3.7], [4, -1.2], [4.5, 1.5]); p(srednja, [-4.4, 1.5], [-3.9, -1.6], [-1.5, -4], [0.9, -1.7], [0.3, 1.5]); p(svetla, [-3.9, -1.6], [-1.5, -4], [1.7, -3.7], [0.9, -1.7]); if (vrh) p(vrh, [-4, -1.7], [-1.5, -4.7], [1.8, -4.3], [2.6, -2.8], [0.8, -2.5], [-1, -3], [-2.4, -1.5]); };
/** Kup zvitih kovinskih ostružkov. */
const ostruzki = seme => g => { const r = rnd(seme); g.lineCap = 'round'; for (let i = 0; i < 15; i++) { const x = (r() - 0.5) * 8, y = -r() * 2.6 * (1 - Math.abs(x) / 5), q = 0.7 + r() * 0.8, a = r() * TAU; for (const [c, w, o] of [['#2b2f3d', 0.75, 0.25], [i % 3 ? '#8d95a6' : '#c3cad6', 0.42, 0]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x + o, y + o, q, a, a + 3.9); g.stroke(); } } };
const vijaki = g => { for (const [x, y, a] of [[-2.2, 0.1, 0.25], [2, 0.3, -0.5]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#2a2d38'; g.fillRect(-2.2, -1, 4.6, 1.7); g.fillStyle = '#7f8797'; g.fillRect(-0.9, -0.6, 3, 0.95); g.fillStyle = '#a9b1bf'; g.fillRect(-2, -0.9, 1.2, 1.5); g.fillStyle = '#4b5160'; for (let i = 0; i < 4; i++) g.fillRect(-0.4 + i * 0.65, -0.6, 0.2, 0.95); g.restore(); } };

/** Deli za atlas: ime → [okvir, risba]. */
export const OKRAS = {
  k_trava1: [[-6, -10, 6, 2], sop(11, 9, 6, ['#24552a', '#3b7d30', '#6fae3c'], 11)], k_trava2: [[-6, -8, 6, 2], sop(8, 6.5, 7, ['#2b6330', '#4c9135', '#86bd46'], 29)],
  k_cvet1: [[-6, -11, 6, 2], cvet('#f4eedd', '#e9b53a', 5)], k_cvet2: [[-6, -11, 6, 2], cvet('#e2793f', '#6d2b1c', 8)], k_grm: [[-9, -10, 9, 3], grm('#1d4427', '#33702f', '#6aa53d', 41)],
  k_kamen: [[-5, -5.5, 5, 2], kamen('#4d4746', '#6b6461', '#99908a')], k_skamen: [[-5, -5.5, 5, 2], kamen('#4a5166', '#69728a', '#98a3ba', '#eef5ff')], k_strava: [[-6, -10, 6, 2], sop(9, 8, 6, ['#5b6c80', '#8fa3b8', '#dfeaf6'], 17)], k_sgrm: [[-9, -10, 9, 3], grm('#1b3431', '#36564d', '#eef6ff', 23)],
  k_ostruzki1: [[-6, -5, 6, 2], ostruzki(3)], k_ostruzki2: [[-6, -5, 6, 2], ostruzki(19)], k_vijaki: [[-5, -2.5, 5.5, 2], vijaki],
};
const NABORI = { trava: ['k_trava1', 'k_trava2', 'k_trava1', 'k_cvet1', 'k_trava2', 'k_cvet2', 'k_grm', 'k_trava1', 'k_kamen'], sneg: ['k_strava', 'k_skamen', 'k_sgrm', 'k_strava'], hala: ['k_ostruzki1', 'k_vijaki', 'k_ostruzki2'] };

export class Okras {
  constructor(scena) { this.S = new Serija(260, 9); this.scena = scena; scena.add(this.S.mesh); this.list = []; }
  /** Mesta iz prvotne maske: položna tla iz zemlje, nad katerimi je prostor. */
  nalozi(m, W, H, { sneg = 0, tla } = {}, gladina = H) {
    const hala = tla?.trava === 0, nabor = NABORI[sneg ? 'sneg' : hala ? 'hala' : 'trava'], r = rnd(4177 + W), list = this.list = [];
    const vrh = (x, y) => { for (let d = -7; d <= 7; d++) if (m[(y + d) * W + x] && !m[(y + d - 1) * W + x]) return y + d; return -99; };
    for (let x = 12; x < W - 12; x += hala ? 34 + r() * 90 : 7 + r() * 26) {
      const X = x | 0;
      for (let y = 30, zrak = 0; y < Math.min(H - 10, gladina - 4); y++) {
        if (!m[y * W + X]) { zrak++; continue; }
        if (zrak > 26 && m[y * W + X] === 1) { const a = vrh(X - 5, y), b = vrh(X + 5, y); if (a > 0 && b > 0 && Math.abs(a - b) < 9) list.push({ x: X, y: y + 0.6, k: nabor[r() * nabor.length | 0], q: 0.7 + r() * 0.5, s: r() < 0.5 ? -1 : 1, n: (b - a) / 10, g: r(), t: 0.82 + r() * 0.26 }); }
        zrak = 0;
      }
    }
  }
  risi(v, P, cas, veter, gostota) {
    const S = this.S; S.zacni();
    for (const o of this.list) {
      if (o.g > gostota || o.x < v.x0 - 10 || o.x > v.x1 + 10 || o.y < v.y0 - 4 || o.y > v.y1 + 12 || !P.snov(o.x, o.y + 1) || P.snov(o.x, o.y - 4)) continue;
      const trdo = o.k === 'k_kamen' || o.k === 'k_skamen' || o.k.startsWith('k_o') || o.k === 'k_vijaki', nagib = trdo ? 0 : Math.sin(cas * 1.7 + o.x * 0.05) * (0.05 + Math.min(0.12, Math.abs(veter) * 0.012)) + veter * 0.02;
      S.del(o.k, [o.q * o.s, trdo ? o.n * o.q * o.s : 0, -nagib * o.q, o.q, o.x, o.y], [o.t, o.t, o.t, 1], 1);
    }
    S.konec();
  }
  dispose() { this.S.mesh.removeFromParent(); this.S.dispose(); }
}
