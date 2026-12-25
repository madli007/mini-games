/* ALUMINIJADA — oprema.js: dodatki na čeladi in pokali iz trgovine (samo videz) — risbe delov za atlas, izbira iz opreme profila in predogled za trgovino. Barva in znak obrata ostaneta vidna, neznan predmet se izriše kot nič.
   Izhodišče dodatka je isto kot pri čeladi (deli.js), vrh je največ 6 enot nad njo; pokal stoji na (0, 0). Oprema nikoli ne gre v stanje tekme. */
import { gameItemOf } from '../../../shared/cosmetics.js';
import { EKIPNI, SKUPNI } from './deli.js';
import { OBRAT } from '../data/obrati.js';

const IGRA = 'aluminijada', TAU = Math.PI * 2, INK = '#141829';
const kos = (g, fill, path, w = 0.7) => { g.beginPath(); path(g); g.fillStyle = fill; g.fill(); if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); } };
const box = (x, y, w, h, r) => g => g.roundRect(x, y, w, h, r), krog = (x, y, r) => g => g.arc(x, y, r, 0, TAU), poli = (...t) => g => { t.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
const lin = (g, x0, y0, x1, y1, ...s) => { const q = g.createLinearGradient(x0, y0, x1, y1); s.forEach((c, i) => q.addColorStop(i / (s.length - 1), c)); return q; };
const crta = (g, c, w, ...t) => { const p = () => { g.beginPath(); g.moveTo(t[0], t[1]); if (t.length === 6) g.quadraticCurveTo(t[2], t[3], t[4], t[5]); else g.lineTo(t[2], t[3]); g.stroke(); }; g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = w + 1; p(); g.strokeStyle = c; g.lineWidth = w; p(); };
const zlato = (g, x0, x1) => lin(g, x0, 0, x1, 0, '#fff0b0', '#f3c23c', '#a86d12'), srebro = (g, x0, x1) => lin(g, x0, 0, x1, 0, '#f4f8fd', '#aebbce', '#62708a');
const zvezda = (x, y, r, k = 0.45) => g => { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i & 1 ? r * k : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
const sij = (g, x, y, r, c) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };

/* ---------- dodatki na čeladi: [okvir, risar] ---------- */
const OKVIR = [-9, -12.6, 12, 6];
export const CELADE = {
  nausniki: g => { crta(g, '#39445e', 1.1, -4.4, 0.6, -5.6, -8, 0.6, -7.2); crta(g, '#39445e', 1.1, 0.6, -7.2, 4.4, -6.6, 5, -3.6); kos(g, lin(g, -5, 0, -1, 0, '#ffb27a', '#ff7a2f', '#a83c10'), p => p.ellipse(-3.4, 2.2, 2, 2.7, 0, 0, TAU)); kos(g, '#2a344c', p => p.ellipse(-3.1, 2.2, 1, 1.6, 0, 0, TAU), 0.4); },
  svetilka: g => { crta(g, '#2a344c', 1, -5, -3.4, -2.6, -8.4, 3.6, -5.2); sij(g, 8, -5, 4, 'rgba(255,244,170,.75)'); kos(g, srebro(g, 2.6, 6.4), box(2.8, -7, 3.6, 3.6, 1.1)); kos(g, '#fff6bf', p => p.ellipse(6.5, -5.2, 0.9, 1.6, 0, 0, TAU)); },
  svincnik: g => { g.translate(-3.4, 1.5); g.rotate(0.24); kos(g, '#ffd23f', box(-5, -0.75, 8.4, 1.5, 0.2)); kos(g, '#f2c9a0', poli([3.4, -0.75], [5.4, 0], [3.4, 0.75]), 0.5); g.fillStyle = INK; g.beginPath(); g.arc(5, 0, 0.4, 0, TAU); g.fill(); kos(g, '#ff8aa8', box(-6.2, -0.75, 1.4, 1.5, 0.4), 0.5); },
  ocala: g => { crta(g, '#39445e', 1, -5.3, -2.6, -4.6, -7, 0.6, -6.6); for (const [x, y, r] of [[5.7, -4.6, 1.7], [2.4, -6.7, 2]]) { kos(g, '#39445e', krog(x, y, r + 0.5)); kos(g, lin(g, x - r, y - r, x + r, y + r, '#e6fbff', '#5fd0f2', '#1f7fb0'), krog(x, y, r - 0.2), 0.4); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(x - 0.6, y - 0.7, 0.6, 0.35, -0.7, 0, TAU); g.fill(); } },
  maska: g => { kos(g, lin(g, 0, -12, 0, -5, '#6b7791', '#414c66', '#262f45'), p => { p.moveTo(-3.6, -6); p.quadraticCurveTo(-3.4, -11.6, 1, -12); p.lineTo(6.6, -11.4); p.quadraticCurveTo(8.2, -8.4, 7, -5.2); p.quadraticCurveTo(2, -7.2, -3.6, -6); p.closePath(); }); kos(g, lin(g, 1, 0, 6, 0, '#3df0a0', '#0e6b4c'), box(1.4, -10.6, 4.8, 2.2, 0.5), 0.5); kos(g, '#ffcb3a', krog(-3.4, -5, 1), 0.5); },
  zimska: g => { kos(g, lin(g, -5, 0, 5, 0, '#6fb7ff', '#2f6fd0', '#17417f'), p => { p.moveTo(-5.2, -4.8); p.bezierCurveTo(-4.8, -11.6, 4.8, -11.6, 5.2, -4.8); p.closePath(); }); g.strokeStyle = '#fff'; g.lineWidth = 0.7; g.beginPath(); for (let x = -3.9; x < 4; x += 1.3) { g.moveTo(x, -7.6); g.lineTo(x + 0.65, -8.5); g.lineTo(x + 1.3, -7.6); } g.stroke(); kos(g, '#f4f8ff', box(-5.9, -6.4, 11.8, 2, 1)); kos(g, '#ffffff', krog(0, -10.5, 1.7), 0.5); },
  propeler: g => { crta(g, '#aebbce', 0.9, 0, -6, 0, -9.4); kos(g, '#ff5a4a', p => p.ellipse(0, -6.2, 2.4, 1, 0, 0, TAU)); },
  kuharska: g => { for (const [x, y, r] of [[-3.2, -9, 2.5], [3.2, -9, 2.5], [0, -9.7, 2.7]]) kos(g, '#ffffff', krog(x, y, r)); g.fillStyle = '#ffffff'; g.fillRect(-3.6, -9.6, 7.2, 3); kos(g, lin(g, -4, 0, 4, 0, '#ffffff', '#e9eef6', '#b9c4d6'), box(-4.4, -8, 8.8, 3.2, 0.8)); g.strokeStyle = '#c3cddd'; g.lineWidth = 0.4; g.beginPath(); for (const x of [-2, 0, 2]) { g.moveTo(x, -7.4); g.lineTo(x, -5.4); } g.stroke(); },
  trnek: g => { crta(g, '#b98a55', 0.9, -2, -6, 3.6, -12.6, 9.2, -10.8); g.strokeStyle = '#eef3fa'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(9.2, -10.8); g.lineTo(9.2, -6.6); g.stroke(); g.save(); g.translate(9.2, -5); g.scale(0.62, 0.62); SKUPNI.sendvic[1](g); g.restore(); },
  talina: g => { sij(g, 0, -10, 5, 'rgba(255,170,60,.8)'); kos(g, lin(g, -4, 0, 4, 0, '#7d8aa3', '#4a556d', '#252d42'), poli([-4, -10.2], [4, -10.2], [2.8, -5.6], [-2.8, -5.6])); kos(g, lin(g, 0, -11, 0, -9, '#fff0a0', '#ff8a1f'), p => p.ellipse(0, -10.2, 4, 1.1, 0, 0, TAU), 0.5); kos(g, '#ff8a1f', p => { p.moveTo(2.2, -10); p.quadraticCurveTo(2, -7.6, 2.8, -7.2); p.quadraticCurveTo(3.7, -7.8, 3.5, -10); p.closePath(); }, 0.4); },
  antena: g => { crta(g, '#aebbce', 0.7, -1.4, -6, -2.6, -11); kos(g, '#39445e', box(-3, -6.9, 3.4, 1.6, 0.5), 0.5); kos(g, '#ff5a4a', krog(-2.6, -11.2, 1), 0.5); g.strokeStyle = '#7fe0ff'; g.lineWidth = 0.6; for (const r of [2.4, 3.9]) { g.beginPath(); g.arc(-2.6, -10.2, r, -0.75, 0.35); g.stroke(); } },
  venec: g => { for (const d of [-1, 1]) for (let i = 0; i < 5; i++) { const a = -0.12 - i * 0.3, x = d * 5.9 * Math.cos(a) + 0.2, y = 6.6 * Math.sin(a) - 0.4; g.save(); g.translate(x, y); g.rotate(d * (1.05 - i * 0.28) - Math.PI / 2 + (d < 0 ? Math.PI : 0)); kos(g, i & 1 ? '#5cc46a' : '#2f9a4a', p => p.ellipse(0.6, 0, 2, 0.95, 0, 0, TAU), 0.45); g.restore(); } kos(g, '#ffd23f', krog(0.2, -7.3, 1), 0.45); },
};
/* ---------- pokali: stojijo na (0, 0), visoki do 18 enot ---------- */
const stojalo = (g, c = '#ffd23f') => { kos(g, lin(g, -5, 0, 5, 0, '#8a5a34', '#5c3820', '#33200f'), box(-5, -3, 10, 3, 0.7)); g.fillStyle = c; g.fillRect(-2.4, -2.1, 4.8, 1.2); };
export const POKALI = {
  skodelica: g => { stojalo(g, '#cfd8e6'); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(4.6, -8, 2.5, -1.4, 1.4); g.stroke(); g.strokeStyle = '#cbd5e4'; g.lineWidth = 1; g.stroke(); kos(g, srebro(g, -4.6, 4.6), box(-4.6, -13, 9.2, 10, 1.4)); kos(g, '#5a3a22', p => p.ellipse(0, -12.8, 4.2, 1, 0, 0, TAU), 0.5); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 0.7; for (const x of [-1.6, 1.6]) { g.beginPath(); g.moveTo(x, -14.4); g.quadraticCurveTo(x + 1.4, -15.8, x, -17.2); g.stroke(); } },
  matica: g => { stojalo(g); const h = r => p => { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, -9.8 + Math.sin(a) * r); } p.closePath(); }; kos(g, zlato(g, -7, 7), h(7)); kos(g, '#5a3a0c', krog(0, -9.8, 3.4)); g.strokeStyle = '#ffe9a0'; g.lineWidth = 0.5; for (const r of [2.6, 1.8]) { g.beginPath(); g.arc(0, -9.8, r, 0.4, 3); g.stroke(); } },
  ingot: g => { stojalo(g, '#9fe8ff'); sij(g, 0, -8.5, 9, 'rgba(130,230,255,.45)'); kos(g, lin(g, 0, -12, 0, -3, '#d9f8ff', '#6fd0f2', '#2a7fb8'), poli([-7.4, -3.4], [-5, -9.4], [5, -9.4], [7.4, -3.4])); kos(g, '#eefcff', poli([-5, -9.4], [-3, -12.2], [6.4, -12.2], [5, -9.4])); kos(g, '#4aa8d8', poli([5, -9.4], [6.4, -12.2], [8.6, -6.4], [7.4, -3.4])); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.moveTo(-4.4, -8.4); g.lineTo(-1.8, -8.4); g.lineTo(-4, -4.4); g.lineTo(-5.9, -4.4); g.fill(); },
  kovicnik: g => { stojalo(g); crta(g, '#c98d1e', 1.4, 0, -3, 0, -7); g.save(); g.translate(-1.6, -10); g.rotate(-0.5); kos(g, lin(g, 0, -2.4, 0, 2.4, '#fff0b0', '#f3c23c', '#a86d12'), box(-6.4, -2.2, 14, 4.4, 1.1)); kos(g, '#ffe28a', box(6, -2.9, 3, 5.8, 0.9)); kos(g, '#c98d1e', box(-7.4, -2.7, 2.4, 5.4, 0.8)); g.fillStyle = '#5a3a0c'; g.beginPath(); g.ellipse(9, 0, 0.6, 1.8, 0, 0, TAU); g.fill(); g.restore(); },
  lonec: g => { stojalo(g); sij(g, 0, -14, 7, 'rgba(255,170,60,.75)'); for (const d of [-1, 1]) { g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(d * 6, -9.6, 2.1, 0, TAU); g.stroke(); g.strokeStyle = '#f3c23c'; g.lineWidth = 1; g.stroke(); } kos(g, zlato(g, -6, 6), p => { p.moveTo(-6.4, -13.2); p.lineTo(6.4, -13.2); p.quadraticCurveTo(6, -3.6, 2.8, -3); p.lineTo(-2.8, -3); p.quadraticCurveTo(-6, -3.6, -6.4, -13.2); }); kos(g, lin(g, 0, -15, 0, -12, '#fff3b0', '#ff8a1f'), p => p.ellipse(0, -13.2, 6.4, 1.6, 0, 0, TAU), 0.5); },
  rondela: g => { stojalo(g, '#dfe7f2'); crta(g, '#8b99b0', 1.2, 0, -3, 0, -9); },
  vabilo: g => { stojalo(g, '#d24a2c'); g.save(); g.translate(0, -9.4); g.rotate(-0.1); kos(g, '#fff4d6', box(-7, -5, 14, 9.6, 0.8)); g.strokeStyle = '#b99a62'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-6.6, -4.6); g.lineTo(0, 0.6); g.lineTo(6.6, -4.6); g.stroke(); kos(g, '#d24a2c', krog(0, 0.8, 2.1), 0.5); g.fillStyle = '#ffd9a0'; g.beginPath(); zvezda(0, 0.8, 1.2)(g); g.fill(); g.restore(); },
  zvezdni: g => { stojalo(g); sij(g, 0, -11, 9, 'rgba(255,225,120,.7)'); crta(g, '#c98d1e', 1.4, 0, -3, 0, -6); kos(g, zlato(g, -7, 7), zvezda(0, -10.8, 7.2)); kos(g, '#fff6cf', zvezda(0, -10.8, 3.4), 0); for (const [x, y] of [[-6.6, -16], [6.8, -15.4], [-7, -5.6]]) { g.fillStyle = '#fff'; g.beginPath(); zvezda(x, y, 1.2, 0.3)(g); g.fill(); } },
  puscice: g => { stojalo(g); for (const [r, c] of [[6.8, '#f4f6fb'], [5.2, '#e0452f'], [3.5, '#f4f6fb'], [1.8, '#e0452f']]) kos(g, c, krog(0, -10, r), r > 6 ? 0.8 : 0.3); for (const [x, y] of [[0, -10], [2.6, -12], [-2.4, -11.6], [1.8, -7.6], [-2.2, -7.8]]) { g.strokeStyle = INK; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3.6, y - 3); g.stroke(); kos(g, '#ffd23f', poli([x + 3, y - 2.5], [x + 5.4, y - 3], [x + 3.8, y - 4.6]), 0.35); } },
};
/* ---------- gibljivi deli ---------- */
const krak = g => { for (const d of [-1, 1]) kos(g, d < 0 ? '#ffd23f' : '#4fc3ff', p => p.ellipse(d * 3.1, 0, 3, 1, 0, 0, TAU), 0.5); kos(g, '#e8eef8', krog(0, 0, 0.9), 0.45); };
const disk = g => { kos(g, lin(g, -7, -7, 7, 7, '#ffffff', '#a9b6c9', '#e6edf7', '#6d7a93'), krog(0, 0, 7)); kos(g, '#39445e', krog(0, 0, 2.2)); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 0.6; for (const r of [3.6, 5.2]) { g.beginPath(); g.arc(0, 0, r, 3.5, 5.2); g.stroke(); } };
const GIB = { 'kapa:propeler': ['kapa:krak', [[-7, -2, 7, 2], krak], 0, -9.6, 9], 'pokal:rondela': ['pokal:disk', [[-8, -8, 8, 8], disk], 0, -10.6, 2.2] };

/** Oprema profila: { kapa, pokal } s ključi risb ali null; neznan ključ (novejša ali umaknjena stvar) ni nič. */
export function opremaOd(equipped) {
  const k = (mesto, risbe) => { const v = gameItemOf(equipped, IGRA, mesto)?.value?.key; return v && Object.hasOwn(risbe, v) ? v : null; }, kapa = k('helmet', CELADE), pokal = k('trophy', POKALI);
  return kapa || pokal ? { kapa, pokal } : null;
}
/** Deli za atlas: samo dodatki, ki jih kdo v tej tekmi nosi. */
export function deliOpreme(oprema) {
  const out = {};
  for (const o of oprema || []) for (const [vrsta, risbe, okvir] of [['kapa', CELADE, OKVIR], ['pokal', POKALI, [-9.5, -19, 9.5, 0.8]]]) {
    const ime = vrsta + ':' + o?.[vrsta]; if (!o?.[vrsta] || !Object.hasOwn(risbe, o[vrsta]) || out[ime]) continue;
    out[ime] = [okvir, risbe[o[vrsta]]]; if (GIB[ime]) out[GIB[ime][0]] = GIB[ime][1];
  }
  return out;
}
const mul = (m, a, b, c, d, e, f) => [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]];
/** Doda del in njegov gibljivi kos v sveženj; t = čas (0 pri umirjenem gibanju). */
export function narisi(S, vrsta, kljuc, m, c, t = 0) {
  const ime = vrsta + ':' + kljuc, q = GIB[ime]; S.del(ime, m, c); if (q) { const k = Math.cos(t * q[4]); S.del(q[0], mul(m, Math.abs(k) < 0.12 ? 0.12 : k, 0, 0, 1, q[2], q[3]), c); }
}

/* ---------- platno 2D: trgovina, podelitev, lestvica ---------- */
const naPlatno = (g, ime, risar, t) => { g.save(); risar(g); g.restore(); const q = GIB[ime]; if (q) { const k = Math.cos(t * q[4]); g.save(); g.translate(q[2], q[3]); g.scale(Math.abs(k) < 0.12 ? 0.12 : k, 1); q[1][1](g); g.restore(); } };
export const kapaNaPlatno = (g, kljuc, t = 0) => { if (kljuc && Object.hasOwn(CELADE, kljuc)) naPlatno(g, 'kapa:' + kljuc, CELADE[kljuc], t); };
/** Pokal čez celo platno; obrat doda barvni krog z znakom ob strani. */
export function pokalNaPlatno(cv, kljuc, { obrat = null, t = 0 } = {}) {
  if (!Object.hasOwn(POKALI, kljuc || '')) return false; const g = cv.getContext('2d'), n = Math.min(cv.width, cv.height) / 22; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.save(); g.scale(n, n); g.translate(cv.width / n / 2, 20.4); naPlatno(g, 'pokal:' + kljuc, POKALI[kljuc], t);
  if (obrat && OBRAT[obrat]) { const o = OBRAT[obrat]; kos(g, o.barva, krog(6.6, -2.6, 3.4)); g.font = '800 4.4px "Segoe UI Symbol", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillText(o.znak + '\uFE0E', 6.6, -2.4); }
  g.restore(); return true;
}
/** Predogled v trgovini: doprsni kovinar z dodatkom ali pokal. it = predmet, oprema = kar igralec že nosi. */
export function predogled(cv, it, equipped, t = 0) {
  const k = it.value?.key; if (it.slot === 'trophy') return pokalNaPlatno(cv, k, { t });
  const g = cv.getContext('2d'), n = cv.height / 26, o = OBRAT.llt; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.save(); g.scale(n, n); g.translate(cv.width / n / 2 - 0.8, 24); g.lineCap = 'round';
  const del = (d, x, y, r = 0) => { g.save(); g.translate(x, y); g.rotate(r); d[1](g, o); g.restore(); }; del(EKIPNI.telo, 0, -1); del(SKUPNI.obraz_vesel, 0.4, -7.6); del(EKIPNI.celada, 0.3, -9.3, -0.05);
  g.translate(0.3, -9.3); g.rotate(-0.05); kapaNaPlatno(g, k, t); g.restore(); return true;
}
