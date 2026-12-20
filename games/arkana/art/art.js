/* =====================================================================
   ARKANA — proceduralne ilustracije kart (SVG, ploski »gvaš« z omejeno paleto)
   cardArt(card) → '<svg …>' · artSymbol(card) → '<symbol id="ak-art-<id>">'
   Bitja: telo po rodu + dodatki iz card.art.x, barve iz card.art.c / .a, seme iz id.
   Uroki in zanke: simbolna kompozicija predmeta card.art.obj.
   Brez DOM-a (testi v Node).
   ===================================================================== */
import { hashString } from '../../../shared/util.js';
import { makeSet2 } from './art2.js';

/* ------------------------------------------------------------ barve */
function hex(c) {
  const m = /^#?([0-9a-f]{6})$/i.exec(c || '');
  const n = m ? parseInt(m[1], 16) : 0x888888;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = ([r, g, b]) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
const dark = (c, t = 0.45) => mix(c, '#140c1e', t);
const light = (c, t = 0.4) => mix(c, '#fffaf0', t);

/** PRNG iz semena (mulberry32). */
function rng(seed) {
  let s = hashString(String(seed)) >>> 0;
  const r = () => {
    let t = (s = (s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (a, b) => a + r() * (b - a);
  r.pick = a => a[Math.floor(r() * a.length)];
  return r;
}

export const ELEMENT_COLORS = {
  Ogenj: { bg1: '#4a1414', bg2: '#d2552a', glow: '#ffb347', ink: '#b8321f' },
  Voda: { bg1: '#0d2a4a', bg2: '#2f8fb8', glow: '#9be8ff', ink: '#2470b0' },
  Zemlja: { bg1: '#2e2416', bg2: '#8a7448', glow: '#e6cf8a', ink: '#7a5a2c' },
  Zrak: { bg1: '#3c6f8f', bg2: '#bfe3ee', glow: '#ffffff', ink: '#4f9fb8' },
  Svetloba: { bg1: '#8a6a3a', bg2: '#fff0c8', glow: '#fffbe8', ink: '#c9a24a' },
  Senca: { bg1: '#0e0a1a', bg2: '#3d2c5e', glow: '#b28cff', ink: '#5b3f8c' },
};
const NEUTRAL = { bg1: '#2a2a35', bg2: '#77788a', glow: '#e8e8f4', ink: '#6c6c80' };

const f1 = n => Math.round(n * 10) / 10;

/* ------------------------------------------------------------ gradovni deli */
class Pen {
  constructor(id, c, a) {
    this.id = id; this.c = c; this.a = a; this.out = [];
    this.ol = dark(c, 0.62);
    this.defs = `<linearGradient id="${id}-m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${light(c, 0.35)}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${dark(c, 0.35)}"/></linearGradient>`
      + `<linearGradient id="${id}-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${light(a, 0.35)}"/><stop offset=".55" stop-color="${a}"/><stop offset="1" stop-color="${dark(a, 0.3)}"/></linearGradient>`;
  }
  get M() { return `url(#${this.id}-m)`; }
  get A() { return `url(#${this.id}-a)`; }
  st(w = 2) { return `stroke="${this.ol}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`; }
  e(cx, cy, rx, ry, fill, o = '') { this.out.push(`<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${fill}" ${o === false ? '' : o || this.st()}/>`); return this; }
  p(d, fill, o = '') { this.out.push(`<path d="${d}" fill="${fill}" ${o === false ? '' : o || this.st()}/>`); return this; }
  raw(s) { this.out.push(s); return this; }
  /** oči: velike, prijazne (slog ilustracij) */
  eyes(x, y, gap, r, { col = '#1a1424', glow = null, slit = false } = {}) {
    for (const dx of [-gap / 2, gap / 2]) {
      this.e(x + dx, y, r, r * 1.1, glow || '#fffdf6', this.st(1.2));
      if (slit) this.e(x + dx, y + 0.3, r * 0.28, r * 0.85, col, false);
      else this.e(x + dx + r * 0.12, y + r * 0.15, r * 0.55, r * 0.62, col, false);
      this.e(x + dx - r * 0.2, y - r * 0.3, r * 0.22, r * 0.22, '#ffffff', false);
    }
    return this;
  }
  shadow(cx, cy, rx) { this.out.unshift(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${f1(rx * 0.16)}" fill="#000" opacity=".28"/>`); return this; }
}

/* ------------------------------------------------------------ ozadja */
function background(id, el, r, kind) {
  const C = ELEMENT_COLORS[el] || NEUTRAL;
  let bg1 = C.bg1, bg2 = C.bg2, glow = C.glow;
  if (kind === 'urok') { bg1 = mix('#13294d', C.bg1, 0.35); bg2 = mix('#8fb3d9', C.bg2, 0.25); glow = '#e8f4ff'; }
  if (kind === 'zanka') { bg1 = mix('#2a120c', C.bg1, 0.3); bg2 = mix('#a0583a', C.bg2, 0.25); glow = '#ffd8b8'; }
  const g = `<linearGradient id="${id}-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient>`
    + `<radialGradient id="${id}-gl" cx=".5" cy=".55" r=".55"><stop offset="0" stop-color="${glow}" stop-opacity=".55"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>`;
  const o = [`<rect width="200" height="150" fill="url(#${id}-bg)"/>`];
  const dk = dark(bg1, 0.3), lt = light(bg2, 0.25);
  switch (el) {
    case 'Ogenj':
      for (let i = 0; i < 5; i++) {
        const x = 10 + i * 45 + r.range(-8, 8), h = r.range(40, 75);
        o.push(`<path d="M${x - 16} 150 Q${x - 18} ${150 - h * 0.6} ${x} ${150 - h} Q${x + 4} ${150 - h * 0.55} ${x + 16} 150Z" fill="${mix(bg2, '#ffcf6a', 0.35)}" opacity=".35"/>`);
      }
      break;
    case 'Voda':
      for (let i = 0; i < 4; i++) {
        const y = 92 + i * 16;
        o.push(`<path d="M-10 ${y} q 25 -10 50 0 t 50 0 t 50 0 t 50 0 t 50 0" fill="none" stroke="${lt}" stroke-width="3" opacity="${0.18 + i * 0.07}"/>`);
      }
      break;
    case 'Zemlja':
      o.push(`<path d="M0 105 L30 62 L52 88 L82 48 L118 92 L146 58 L178 84 L200 70 L200 150 L0 150Z" fill="${dk}" opacity=".55"/>`);
      o.push(`<path d="M0 122 L40 98 L80 114 L130 96 L200 116 L200 150 L0 150Z" fill="${mix(bg2, '#3a2a18', 0.4)}" opacity=".7"/>`);
      break;
    case 'Zrak':
      for (let i = 0; i < 3; i++) {
        const cx = r.range(20, 180), cy = r.range(20, 70);
        o.push(`<path d="M${cx - 30} ${cy} a 14 10 0 0 1 22 -8 a 16 12 0 0 1 30 4 a 10 8 0 0 1 8 12 z" fill="#ffffff" opacity=".35"/>`);
      }
      o.push(`<path d="M10 40 q40 -20 70 4 t60 -6" fill="none" stroke="#fff" stroke-width="2" opacity=".35"/>`);
      break;
    case 'Svetloba':
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        o.push(`<path d="M100 70 L${f1(100 + Math.cos(a - 0.08) * 160)} ${f1(70 + Math.sin(a - 0.08) * 160)} L${f1(100 + Math.cos(a + 0.08) * 160)} ${f1(70 + Math.sin(a + 0.08) * 160)}Z" fill="#fff8dc" opacity=".22"/>`);
      }
      break;
    case 'Senca':
      o.push(`<circle cx="${f1(r.range(140, 175))}" cy="30" r="15" fill="#e8e0ff" opacity=".75"/><circle cx="${f1(r.range(146, 181))}" cy="26" r="13" fill="${bg1}" opacity=".9"/>`);
      for (let i = 0; i < 3; i++) o.push(`<rect x="-10" y="${100 + i * 15}" width="220" height="9" rx="4.5" fill="${lt}" opacity="${0.1 + i * 0.05}"/>`);
      for (let i = 0; i < 6; i++) o.push(`<circle cx="${f1(r.range(5, 195))}" cy="${f1(r.range(5, 60))}" r="${f1(r.range(0.6, 1.4))}" fill="#fff" opacity=".7"/>`);
      break;
    default:
      for (let i = 0; i < 5; i++) o.push(`<circle cx="${f1(r.range(0, 200))}" cy="${f1(r.range(0, 150))}" r="${f1(r.range(10, 30))}" fill="${lt}" opacity=".08"/>`);
  }
  o.push(`<rect width="200" height="150" fill="url(#${id}-gl)"/>`);
  return { defs: g, body: o.join('') };
}

/* ------------------------------------------------------------ dodatki */
function wings(P, x, y, s, col, r, { bat = false, fairy = false } = {}) {
  for (const sg of [-1, 1]) {
    if (fairy) {
      P.e(x + sg * 22 * s, y - 6 * s, 20 * s, 12 * s, col, `opacity=".55" stroke="${P.ol}" stroke-width="1.2" transform="rotate(${sg * -25} ${f1(x + sg * 22 * s)} ${f1(y - 6 * s)})"`);
      P.e(x + sg * 18 * s, y + 12 * s, 13 * s, 8 * s, col, `opacity=".5" stroke="${P.ol}" stroke-width="1.2" transform="rotate(${sg * 20} ${f1(x + sg * 18 * s)} ${f1(y + 12 * s)})"`);
    } else if (bat) {
      const d = `M${x} ${y} L${f1(x + sg * 50 * s)} ${f1(y - 34 * s)} L${f1(x + sg * 46 * s)} ${f1(y - 8 * s)} L${f1(x + sg * 36 * s)} ${f1(y - 14 * s)} L${f1(x + sg * 32 * s)} ${f1(y + 4 * s)} L${f1(x + sg * 20 * s)} ${f1(y - 2 * s)} Z`;
      P.p(d, col);
    } else {
      const d = `M${x} ${y} Q${f1(x + sg * 30 * s)} ${f1(y - 34 * s)} ${f1(x + sg * 46 * s)} ${f1(y - 22 * s)} Q${f1(x + sg * 38 * s)} ${f1(y - 6 * s)} ${f1(x + sg * 42 * s)} ${f1(y + 4 * s)} Q${f1(x + sg * 26 * s)} ${f1(y + 2 * s)} ${x} ${f1(y + 10 * s)}Z`;
      P.p(d, col);
      for (let k = 1; k < 4; k++) P.p(`M${f1(x + sg * 10 * s * k)} ${f1(y + (4 - k * 6) * s)} q ${f1(sg * 8 * s)} ${f1(-4 * s)} ${f1(sg * 12 * s)} ${f1(-2 * s)}`, 'none', `stroke="${P.ol}" stroke-width="1" opacity=".5"`);
    }
  }
}
function horns(P, x, y, s, col, gold = false) {
  const c = gold ? '#ffd23a' : col;
  for (const sg of [-1, 1]) P.p(`M${f1(x + sg * 6 * s)} ${f1(y)} Q${f1(x + sg * 14 * s)} ${f1(y - 14 * s)} ${f1(x + sg * 8 * s)} ${f1(y - 26 * s)} Q${f1(x + sg * 20 * s)} ${f1(y - 14 * s)} ${f1(x + sg * 13 * s)} ${f1(y + 1 * s)}Z`, c);
}
function crown(P, x, y, s) {
  P.p(`M${f1(x - 11 * s)} ${f1(y)} L${f1(x - 12 * s)} ${f1(y - 11 * s)} L${f1(x - 5 * s)} ${f1(y - 5 * s)} L${f1(x)} ${f1(y - 14 * s)} L${f1(x + 5 * s)} ${f1(y - 5 * s)} L${f1(x + 12 * s)} ${f1(y - 11 * s)} L${f1(x + 11 * s)} ${f1(y)}Z`, '#ffd23a', `stroke="#8a5a10" stroke-width="1.4" stroke-linejoin="round"`);
  P.e(x, y - 4 * s, 1.8 * s, 1.8 * s, '#e8364a', false);
}
function hat(P, x, y, s, col) {
  P.p(`M${f1(x - 15 * s)} ${f1(y + 2 * s)} Q${f1(x - 4 * s)} ${f1(y - 30 * s)} ${f1(x + 10 * s)} ${f1(y - 34 * s)} Q${f1(x + 4 * s)} ${f1(y - 16 * s)} ${f1(x + 15 * s)} ${f1(y + 2 * s)}Z`, col);
  P.e(x, y + 2 * s, 16 * s, 4 * s, dark(col, 0.2));
}
function flames(P, x, y, s, r) {
  for (let i = 0; i < 4; i++) {
    const fx = x + r.range(-30, 30) * s, fy = y + r.range(-25, 15) * s, h = r.range(10, 18) * s;
    P.p(`M${f1(fx - h * 0.4)} ${f1(fy)} Q${f1(fx - h * 0.5)} ${f1(fy - h * 0.7)} ${f1(fx)} ${f1(fy - h * 1.3)} Q${f1(fx + h * 0.5)} ${f1(fy - h * 0.6)} ${f1(fx + h * 0.4)} ${f1(fy)}Z`, '#ffb02e', `opacity=".85" stroke="#d2441e" stroke-width="1.2"`);
  }
}
function halo(P, x, y, s) {
  P.out.unshift(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(30 * s)}" fill="#fff3b0" opacity=".45"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(20 * s)}" fill="#fffbe0" opacity=".5"/>`);
}
function spear(P, x, y, s) {
  P.p(`M${f1(x)} ${f1(y + 50 * s)} L${f1(x)} ${f1(y - 30 * s)}`, 'none', `stroke="#6b4a2a" stroke-width="${f1(3 * s)}" stroke-linecap="round"`);
  P.p(`M${f1(x - 5 * s)} ${f1(y - 28 * s)} L${f1(x)} ${f1(y - 44 * s)} L${f1(x + 5 * s)} ${f1(y - 28 * s)}Z`, '#e8eef5', `stroke="#5a6070" stroke-width="1.2"`);
}
function sword(P, x, y, s) {
  P.p(`M${f1(x)} ${f1(y + 20 * s)} L${f1(x)} ${f1(y - 30 * s)}`, 'none', `stroke="#dfe6ee" stroke-width="${f1(4 * s)}" stroke-linecap="round"`);
  P.p(`M${f1(x - 8 * s)} ${f1(y + 12 * s)} L${f1(x + 8 * s)} ${f1(y + 12 * s)}`, 'none', `stroke="#b08a2a" stroke-width="${f1(3 * s)}" stroke-linecap="round"`);
}
function shield(P, x, y, s, col) {
  P.p(`M${f1(x - 12 * s)} ${f1(y - 14 * s)} L${f1(x + 12 * s)} ${f1(y - 14 * s)} L${f1(x + 12 * s)} ${f1(y)} Q${f1(x + 10 * s)} ${f1(y + 14 * s)} ${f1(x)} ${f1(y + 18 * s)} Q${f1(x - 10 * s)} ${f1(y + 14 * s)} ${f1(x - 12 * s)} ${f1(y)}Z`, col);
  P.e(x, y, 4 * s, 4 * s, '#ffd23a', `stroke="#8a5a10" stroke-width="1"`);
}
function lantern(P, x, y, s) {
  P.out.unshift(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(16 * s)}" fill="#ffe680" opacity=".45"/>`);
  P.p(`M${f1(x)} ${f1(y - 14 * s)} L${f1(x)} ${f1(y - 8 * s)}`, 'none', `stroke="#3a2a1a" stroke-width="1.4"`);
  P.p(`M${f1(x - 5 * s)} ${f1(y - 8 * s)} L${f1(x + 5 * s)} ${f1(y - 8 * s)} L${f1(x + 6 * s)} ${f1(y + 6 * s)} L${f1(x - 6 * s)} ${f1(y + 6 * s)}Z`, '#ffd85a', `stroke="#3a2a1a" stroke-width="1.4"`);
}
function crystals(P, x, y, s, col) {
  for (const [dx, h, w] of [[-40, 26, 7], [-30, 16, 5], [34, 30, 8], [44, 18, 5]]) {
    P.p(`M${f1(x + dx * s - w * s)} ${f1(y)} L${f1(x + dx * s - w * s * 0.6)} ${f1(y - h * s)} L${f1(x + dx * s)} ${f1(y - h * s - 6 * s)} L${f1(x + dx * s + w * s * 0.6)} ${f1(y - h * s)} L${f1(x + dx * s + w * s)} ${f1(y)}Z`, light(col, 0.3), `opacity=".9" stroke="${dark(col, 0.4)}" stroke-width="1.2"`);
  }
}
function bells(P, x, y, s) {
  for (const dx of [-10, 0, 10]) P.e(x + dx * s, y, 3.5 * s, 3.5 * s, '#ffd23a', `stroke="#8a5a10" stroke-width="1"`);
}
function beard(P, x, y, s, col = '#f0ece4') {
  P.p(`M${f1(x - 12 * s)} ${f1(y)} Q${f1(x - 10 * s)} ${f1(y + 22 * s)} ${f1(x)} ${f1(y + 26 * s)} Q${f1(x + 10 * s)} ${f1(y + 22 * s)} ${f1(x + 12 * s)} ${f1(y)} Q${f1(x)} ${f1(y + 6 * s)} ${f1(x - 12 * s)} ${f1(y)}Z`, col, `stroke="${dark(col, 0.5)}" stroke-width="1.4" stroke-linejoin="round"`);
}
function trees(P, x, y, s) {
  for (const dx of [-22, -8, 8]) {
    P.p(`M${f1(x + dx * s)} ${f1(y - 18 * s)} L${f1(x + dx * s - 6 * s)} ${f1(y)} L${f1(x + dx * s + 6 * s)} ${f1(y)}Z`, '#2f6b3a', `stroke="#1c3a20" stroke-width="1"`);
  }
}

/* ------------------------------------------------------------ telesa po rodu */
const BODIES = {
  Vila(P, r, x) {
    const s = r.range(0.95, 1.05), hx = 100, hy = 52;
    if (x.includes('krila')) wings(P, hx, 82, s, P.A, r, { fairy: true });
    P.p(`M${hx - 8} 70 Q${hx - 26} 104 ${hx - 30} 130 Q${hx} 136 ${hx + 30} 130 Q${hx + 26} 104 ${hx + 8} 70Z`, P.M);
    P.p(`M${hx - 30} 130 Q${hx - 14} 124 ${hx} 130 Q${hx + 14} 124 ${hx + 30} 130`, 'none', `stroke="${light(P.c, 0.5)}" stroke-width="2" opacity=".8"`);
    P.p(`M${hx - 8} 76 Q${hx - 22} 88 ${hx - 26} 100`, 'none', `stroke="${P.ol}" stroke-width="4" stroke-linecap="round"`);
    P.p(`M${hx + 8} 76 Q${hx + 22} 86 ${hx + 28} 76`, 'none', `stroke="${P.ol}" stroke-width="4" stroke-linecap="round"`);
    // lasje
    P.p(`M${hx - 18} ${hy} Q${hx - 22} ${hy + 30} ${hx - 12} ${hy + 34} L${hx + 12} ${hy + 34} Q${hx + 22} ${hy + 30} ${hx + 18} ${hy} Q${hx} ${hy - 26} ${hx - 18} ${hy}Z`, P.A);
    P.e(hx, hy + 2, 14, 15, '#f6dcc4', P.st(1.6));
    P.p(`M${hx - 15} ${hy - 2} Q${hx - 4} ${hy - 20} ${hx + 15} ${hy - 2} Q${hx + 4} ${hy - 10} ${hx - 15} ${hy - 2}Z`, P.A, P.st(1.2));
    P.eyes(hx, hy + 3, 10, 3.4);
    P.p(`M${hx - 3} ${hy + 10} Q${hx} ${hy + 12} ${hx + 3} ${hy + 10}`, 'none', `stroke="#8a3a3a" stroke-width="1.2"`);
    P.e(hx - 9, hy + 8, 2.6, 1.6, '#ff9a9a', 'opacity=".6"');
    P.e(hx + 9, hy + 8, 2.6, 1.6, '#ff9a9a', 'opacity=".6"');
    P.shadow(100, 132, 34);
    return { head: [hx, hy - 12], hand: [hx + 28, 76] };
  },
  'Škrat'(P, r, x) {
    const hx = 100, hy = 74;
    P.e(100, 112, 24, 22, P.M);
    P.e(88, 130, 9, 5, dark(P.c, 0.5));
    P.e(112, 130, 9, 5, dark(P.c, 0.5));
    P.p('M76 104 Q70 116 74 124', 'none', `stroke="${P.ol}" stroke-width="6" stroke-linecap="round"`);
    P.p('M124 104 Q132 112 132 120', 'none', `stroke="${P.ol}" stroke-width="6" stroke-linecap="round"`);
    P.e(hx, hy, 20, 18, '#f0c8a8', P.st(1.8));
    P.e(hx, hy + 6, 4.5, 4, '#e8a080', P.st(1.2));
    P.eyes(hx, hy - 2, 13, 3.6);
    if (x.includes('brada')) beard(P, hx, hy + 8, 1.1);
    else P.p(`M${hx - 6} ${hy + 12} Q${hx} ${hy + 16} ${hx + 6} ${hy + 12}`, 'none', `stroke="#6a2a2a" stroke-width="1.4"`);
    hat(P, hx, hy - 14, 1.15, P.A);
    P.shadow(100, 133, 30);
    return { head: [hx, hy - 50], hand: [132, 118] };
  },
  Zver(P, r, x) {
    const fl = r() < 0.5 ? 1 : -1;   // smer glave
    const bx = 100, by = 100;
    if (x.includes('rep')) P.p(`M${bx - fl * 30} ${by - 4} Q${bx - fl * 58} ${by - 10} ${bx - fl * 54} ${by - 34} Q${bx - fl * 48} ${by - 14} ${bx - fl * 28} ${by + 6}Z`, P.A);
    for (const lx of [-20, -8, 10, 22]) P.p(`M${bx + lx - 4} ${by + 8} L${bx + lx - 4} ${by + 30} L${bx + lx + 4} ${by + 30} L${bx + lx + 4} ${by + 8}Z`, P.M, P.st(1.6));
    P.e(bx, by, 36, 20, P.M);
    if (x.includes('proga')) P.p(`M${bx - 30} ${by - 6} Q${bx} ${by - 16} ${bx + 30} ${by - 6}`, 'none', `stroke="${P.a}" stroke-width="5" stroke-linecap="round" opacity=".9"`);
    if (x.includes('griva')) P.e(bx + fl * 26, by - 14, 12, 16, P.A);
    const hx = bx + fl * 34, hy = by - 18;
    if (x.includes('rogovi') || x.includes('zlati-rogovi')) horns(P, hx, hy - 10, 1, P.A, x.includes('zlati-rogovi'));
    for (const sg of [-1, 1]) P.p(`M${hx + sg * 8} ${hy - 10} L${hx + sg * 14} ${hy - 24} L${hx + sg * 2} ${hy - 14}Z`, P.M, P.st(1.6));
    P.e(hx, hy, 17, 15, P.M);
    P.e(hx + fl * 10, hy + 6, 9, 7, light(P.c, 0.45), P.st(1.4));
    P.e(hx + fl * 15, hy + 4, 2.6, 2.2, '#1a1424', false);
    P.eyes(hx + fl * 2, hy - 3, 11, 3.2);
    if (x.includes('klesce')) for (const sg of [-1, 1]) P.p(`M${bx + sg * 30} ${by - 10} q ${sg * 14} -14 ${sg * 6} -24 q ${sg * -2} 8 ${sg * -8} 6 q ${sg * 6} 8 ${sg * 2} 18Z`, P.A);
    P.shadow(100, 132, 40);
    return { head: [hx, hy - 20], hand: [hx, hy + 18] };
  },
  Ptica(P, r, x) {
    const bx = 100, by = 92;
    wings(P, bx, by - 4, 0.95, P.M, r);
    P.p(`M${bx - 8} ${by + 22} L${bx - 22} ${by + 42} L${bx} ${by + 30} L${bx + 22} ${by + 42} L${bx + 8} ${by + 22}Z`, P.A);
    P.e(bx, by + 4, 20, 26, P.M);
    P.e(bx, by + 12, 12, 16, light(P.a, 0.35), P.st(1.2));
    const hx = bx, hy = by - 26;
    if (x.includes('greben')) P.p(`M${hx - 6} ${hy - 12} q 3 -10 6 -2 q 3 -10 6 -2 q 4 -8 5 2Z`, '#e8302a');
    if (x.includes('krona')) crown(P, hx, hy - 12, 0.8);
    P.e(hx, hy, 15, 14, P.M);
    P.p(`M${hx - 5} ${hy + 4} L${hx} ${hy + 15} L${hx + 5} ${hy + 4}Z`, '#ffb02e', `stroke="#8a4a10" stroke-width="1.2" stroke-linejoin="round"`);
    P.eyes(hx, hy - 1, 12, 3.2);
    for (const sg of [-1, 1]) P.p(`M${bx + sg * 6} ${by + 28} L${bx + sg * 7} ${by + 38}`, 'none', `stroke="#8a4a10" stroke-width="2.4" stroke-linecap="round"`);
    if (x.includes('prstan')) P.e(bx + 22, by + 6, 4, 4, 'none', `stroke="#ffd23a" stroke-width="2"`);
    P.shadow(100, 134, 26);
    return { head: [hx, hy - 14], hand: [bx + 30, by] };
  },
  Zmaj(P, r, x) {
    const fl = r() < 0.5 ? 1 : -1;
    if (x.includes('krila')) wings(P, 100, 74, 1.05, P.A, r, { bat: true });
    // telo kot S
    P.p(`M${100 - fl * 50} 128 Q${100 - fl * 64} 96 ${100 - fl * 26} 104 Q${100 + fl * 6} 112 ${100 + fl * 8} 88 Q${100 + fl * 10} 64 ${100 + fl * 24} 56 L${100 + fl * 36} 66 Q${100 + fl * 26} 78 ${100 + fl * 26} 94 Q${100 + fl * 24} 126 ${100 - fl * 22} 122 Q${100 - fl * 46} 118 ${100 - fl * 40} 130Z`, P.M);
    for (let k = 0; k < 5; k++) P.e(100 - fl * 30 + fl * k * 12, 112 - k * 8, 3, 2.4, light(P.a, 0.2), 'opacity=".8"');
    const hx = 100 + fl * 34, hy = 52;
    if (x.includes('rogovi')) horns(P, hx, hy - 8, 0.9, '#f0e6d0');
    P.p(`M${hx - fl * 14} ${hy - 6} Q${hx} ${hy - 16} ${hx + fl * 16} ${hy - 4} L${hx + fl * 26} ${hy + 4} Q${hx + fl * 14} ${hy + 14} ${hx - fl * 12} ${hy + 10}Z`, P.M);
    P.e(hx + fl * 22, hy + 1, 1.6, 1.4, '#1a1424', false);
    P.eyes(hx, hy - 3, 9, 3, { glow: '#ffe680', slit: true });
    if (x.includes('krona')) crown(P, hx - fl * 2, hy - 10, 0.75);
    if (x.includes('plamen')) P.p(`M${hx + fl * 26} ${hy + 4} Q${hx + fl * 44} ${hy - 6} ${hx + fl * 58} ${hy + 8} Q${hx + fl * 44} ${hy + 10} ${hx + fl * 54} ${hy + 22} Q${hx + fl * 38} ${hy + 12} ${hx + fl * 26} ${hy + 8}Z`, '#ffb02e', `stroke="#d2441e" stroke-width="1.2" opacity=".9"`);
    P.shadow(100, 132, 46);
    return { head: [hx, hy - 16], hand: [hx, hy + 20] };
  },
  Duh(P, r, x) {
    const bx = 100, by = 80;
    const tail = `M${bx - 28} ${by} Q${bx - 30} ${by + 40} ${bx - 22} ${by + 48} Q${bx - 14} ${by + 40} ${bx - 8} ${by + 50} Q${bx} ${by + 40} ${bx + 8} ${by + 50} Q${bx + 14} ${by + 40} ${bx + 22} ${by + 48} Q${bx + 30} ${by + 40} ${bx + 28} ${by}`;
    P.raw(`<circle cx="${bx}" cy="${by}" r="44" fill="${light(P.a, 0.3)}" opacity=".25"/>`);
    P.p(`${tail} Q${bx + 30} ${by - 36} ${bx} ${by - 38} Q${bx - 30} ${by - 36} ${bx - 28} ${by}Z`, P.M, `opacity=".92" ${P.st(1.8)}`);
    if (x.includes('tancica')) P.p(`M${bx - 30} ${by - 4} Q${bx} ${by - 50} ${bx + 30} ${by - 4} Q${bx + 34} ${by + 20} ${bx + 26} ${by + 30} Q${bx} ${by - 30} ${bx - 26} ${by + 30} Q${bx - 34} ${by + 20} ${bx - 30} ${by - 4}Z`, '#ffffff', 'opacity=".35"');
    if (x.includes('rogovi')) horns(P, bx, by - 30, 1, P.A);
    if (x.includes('plamen')) flames(P, bx, by - 30, 0.7, r);
    P.eyes(bx, by - 10, 16, 5, { glow: light(P.a, 0.5) });
    P.e(bx, by + 6, 5, 4, dark(P.c, 0.6), false);
    P.p(`M${bx - 26} ${by + 4} Q${bx - 40} ${by + 10} ${bx - 42} ${by + 22}`, 'none', `stroke="${P.ol}" stroke-width="5" stroke-linecap="round" opacity=".8"`);
    P.p(`M${bx + 26} ${by + 4} Q${bx + 40} ${by - 4} ${bx + 44} ${by - 14}`, 'none', `stroke="${P.ol}" stroke-width="5" stroke-linecap="round" opacity=".8"`);
    P.shadow(100, 136, 22);
    return { head: [bx, by - 40], hand: [bx + 44, by - 14] };
  },
  Velikan(P, r, x) {
    const bx = 100;
    P.p('M72 132 L76 112 L92 112 L92 132Z', dark(P.c, 0.2));
    P.p('M108 132 L108 112 L124 112 L128 132Z', dark(P.c, 0.2));
    P.p('M66 112 Q62 70 82 60 L118 60 Q138 70 134 112Z', P.M);
    P.p('M66 70 Q46 88 50 118', 'none', `stroke="${P.ol}" stroke-width="13" stroke-linecap="round"`);
    P.p('M66 70 Q46 88 50 118', 'none', `stroke="${P.c}" stroke-width="9" stroke-linecap="round"`);
    P.p('M134 70 Q154 88 150 118', 'none', `stroke="${P.ol}" stroke-width="13" stroke-linecap="round"`);
    P.p('M134 70 Q154 88 150 118', 'none', `stroke="${P.c}" stroke-width="9" stroke-linecap="round"`);
    P.e(50, 120, 8, 7, P.M);
    P.e(150, 120, 8, 7, P.M);
    if (x.includes('kamni')) for (const [cx, cy] of [[84, 80], [112, 92], [96, 100], [120, 74]]) P.e(cx, cy, 6, 4, light(P.a, 0.1), P.st(1));
    if (x.includes('kristali')) for (const [cx, cy] of [[78, 62], [122, 62]]) P.p(`M${cx - 5} ${cy} L${cx} ${cy - 16} L${cx + 5} ${cy}Z`, '#e8fbff', `stroke="${P.ol}" stroke-width="1.2"`);
    if (x.includes('ovratnica')) P.p('M84 62 Q100 72 116 62', 'none', `stroke="#c4302a" stroke-width="5"`);
    const hx = bx, hy = 48;
    P.e(hx, hy, 14, 13, P.M);
    P.eyes(hx, hy - 1, 10, 2.8);
    P.p(`M${hx - 5} ${hy + 7} L${hx + 5} ${hy + 7}`, 'none', `stroke="${P.ol}" stroke-width="1.6"`);
    if (x.includes('smreke')) trees(P, 82, 62, 0.7);
    P.shadow(100, 133, 44);
    return { head: [hx, hy - 14], hand: [150, 116] };
  },
  Vodni(P, r, x) {
    const bx = 100;
    P.p('M82 132 Q76 96 86 74 L114 74 Q124 96 118 132Z', P.M);
    for (let k = 0; k < 4; k++) P.p(`M${88 + (k % 2) * 6} ${86 + k * 10} q 6 5 12 0`, 'none', `stroke="${light(P.a, 0.2)}" stroke-width="1.6" opacity=".8"`);
    P.p('M86 82 Q64 92 58 110', 'none', `stroke="${P.ol}" stroke-width="6" stroke-linecap="round"`);
    P.p('M114 82 Q138 90 146 74', 'none', `stroke="${P.ol}" stroke-width="6" stroke-linecap="round"`);
    // trizob
    P.p('M146 130 L146 46', 'none', `stroke="#c8d2dc" stroke-width="3" stroke-linecap="round"`);
    P.p('M138 54 L138 42 M146 50 L146 36 M154 54 L154 42 M138 54 Q146 60 154 54', 'none', `stroke="#c8d2dc" stroke-width="3" stroke-linecap="round" fill="none"`);
    const hx = bx, hy = 58;
    if (x.includes('plavuti')) for (const sg of [-1, 1]) P.p(`M${hx + sg * 14} ${hy - 4} L${hx + sg * 28} ${hy - 14} L${hx + sg * 24} ${hy + 6}Z`, P.A);
    P.e(hx, hy, 16, 17, P.M);
    P.eyes(hx, hy - 2, 12, 3.8);
    P.p(`M${hx - 7} ${hy + 9} Q${hx} ${hy + 13} ${hx + 7} ${hy + 9}`, 'none', `stroke="${P.ol}" stroke-width="1.4"`);
    if (x.includes('krona')) crown(P, hx, hy - 14, 0.9);
    P.shadow(100, 134, 30);
    return { head: [hx, hy - 18], hand: [146, 74] };
  },
  Junak(P, r, x) {
    const bx = 100;
    P.p('M76 132 Q78 96 88 76 L112 76 Q122 96 124 132Z', P.M);
    P.p('M88 76 L100 96 L112 76', 'none', `stroke="${light(P.a, 0.2)}" stroke-width="3"`);
    P.p('M100 98 L100 132', 'none', `stroke="${P.ol}" stroke-width="1.4" opacity=".6"`);
    P.p('M88 80 Q70 92 66 108', 'none', `stroke="${P.ol}" stroke-width="7" stroke-linecap="round"`);
    P.p('M112 80 Q128 88 134 98', 'none', `stroke="${P.ol}" stroke-width="7" stroke-linecap="round"`);
    if (x.includes('sulica')) spear(P, 136, 92, 1);
    if (x.includes('mec')) sword(P, 136, 92, 1);
    if (x.includes('scit')) shield(P, 66, 104, 1, P.A);
    if (x.includes('drevo')) {
      P.p('M140 132 L140 60', 'none', `stroke="#6b4a2a" stroke-width="6" stroke-linecap="round"`);
      P.e(140, 54, 18, 16, '#3f7f3a', `stroke="#1c3a20" stroke-width="1.4"`);
    }
    const hx = bx, hy = 60;
    if (x.includes('soncni-sij')) halo(P, hx, hy, 1);
    P.e(hx, hy, 14, 15, '#f0c8a8', P.st(1.6));
    P.p(`M${hx - 14} ${hy - 2} Q${hx - 10} ${hy - 20} ${hx} ${hy - 18} Q${hx + 12} ${hy - 20} ${hx + 14} ${hy - 2} Q${hx + 4} ${hy - 10} ${hx - 14} ${hy - 2}Z`, P.A, P.st(1.4));
    P.eyes(hx, hy + 1, 10, 3.1);
    if (x.includes('brada')) beard(P, hx, hy + 7, 0.95, '#dcdcdc');
    else P.p(`M${hx - 4} ${hy + 9} Q${hx} ${hy + 11} ${hx + 4} ${hy + 9}`, 'none', `stroke="#6a2a2a" stroke-width="1.2"`);
    if (x.includes('rogovi')) {
      // kurentova maska: kožuh, rogovi, rdeč jezik
      P.p(`M${hx - 16} ${hy + 4} Q${hx - 20} ${hy - 24} ${hx} ${hy - 26} Q${hx + 20} ${hy - 24} ${hx + 16} ${hy + 4} Q${hx} ${hy - 4} ${hx - 16} ${hy + 4}Z`, '#3a2a20', 'opacity=".9"');
      horns(P, hx, hy - 20, 0.9, '#e6d6b8');
      P.p(`M${hx - 2} ${hy + 10} L${hx} ${hy + 22} L${hx + 2} ${hy + 10}Z`, '#e8302a', false);
    }
    if (x.includes('zvonec')) bells(P, 100, 116, 1);
    if (x.includes('krona')) crown(P, hx, hy - 15, 0.95);
    P.shadow(100, 134, 30);
    return { head: [hx, hy - 18], hand: [134, 98] };
  },
};

/* ------------------------------------------------------------ predmeti urokov in zank */
const OBJECTS = {
  kres(P) { for (let i = 0; i < 5; i++) P.p(`M${70 + i * 15} 126 L${88 + i * 6} 96`, 'none', `stroke="#6b4a2a" stroke-width="5" stroke-linecap="round"`); flamesBig(P, 100, 100, 1.3); },
  plamen(P) { flamesBig(P, 100, 110, 1.6); },
  zvonec(P) { P.p('M80 108 Q80 64 100 60 Q120 64 120 108 L126 114 L74 114Z', '#ffd23a', `stroke="#8a5a10" stroke-width="2"`); P.e(100, 118, 6, 6, '#b08a2a', `stroke="#8a5a10" stroke-width="1.5"`); P.p('M100 60 L100 50', 'none', `stroke="#8a5a10" stroke-width="3"`); sparkle(P, 140, 60); sparkle(P, 62, 76); },
  val(P) { P.p('M30 130 Q40 70 100 64 Q150 62 160 96 Q132 80 120 100 Q150 104 150 130Z', P.M); P.p('M60 120 Q70 90 100 86', 'none', `stroke="#ffffff" stroke-width="3" opacity=".6"`); foam(P, 100, 66); },
  'vrtinec-vode'(P) { spiral(P, 100, 92, 40, P.c); foam(P, 100, 130); },
  megla(P) { for (let i = 0; i < 5; i++) P.raw(`<rect x="${20 + (i % 2) * 20}" y="${60 + i * 14}" width="${140 - (i % 2) * 30}" height="10" rx="5" fill="#ffffff" opacity="${0.25 + i * 0.08}"/>`); },
  skala(P) { P.p('M50 130 L64 78 L96 62 L134 74 L152 130Z', '#8d8a80'); P.p('M64 78 L96 92 L134 74 M96 92 L100 130', 'none', `stroke="#4a463c" stroke-width="2"`); dust(P); },
  skrinja(P) { P.p('M60 92 L140 92 L140 128 L60 128Z', '#8a5a32'); P.p('M60 92 Q100 60 140 92Z', '#a06a3a'); P.p('M60 104 L140 104', 'none', `stroke="#ffd23a" stroke-width="4"`); P.e(100, 104, 6, 7, '#ffd23a', `stroke="#8a5a10" stroke-width="1.5"`); P.raw('<ellipse cx="100" cy="86" rx="34" ry="10" fill="#ffe680" opacity=".6"/>'); sparkle(P, 128, 70); sparkle(P, 76, 74); },
  kamen(P) { P.e(100, 104, 40, 30, '#8d8a80'); P.p('M70 98 Q100 86 130 100', 'none', `stroke="#c9c4b0" stroke-width="3" opacity=".7"`); P.e(86, 112, 6, 4, '#6d6a60', false); },
  vrtinec(P) { spiral(P, 100, 90, 44, '#e8f4ff'); for (let i = 0; i < 4; i++) P.p(`M${40 + i * 30} ${50 + (i % 2) * 70} q 10 -6 20 0`, 'none', `stroke="#ffffff" stroke-width="2" opacity=".6"`); },
  pero(P) { P.p('M60 130 Q90 90 140 46 Q126 96 70 126Z', '#f4f0ff'); P.p('M60 130 Q100 88 140 46', 'none', `stroke="#6a6a8a" stroke-width="1.6"`); for (let i = 0; i < 6; i++) P.p(`M${72 + i * 11} ${118 - i * 12} l ${8} ${4}`, 'none', `stroke="#9a9ab8" stroke-width="1"`); },
  krilo(P) { wings(P, 100, 92, 1.2, '#f4f8ff', null); },
  vrc(P) { P.p('M78 76 Q70 112 84 128 L116 128 Q130 112 122 76Z', '#c86a3a'); P.e(100, 76, 22, 6, '#8a4a20'); P.p('M122 84 Q140 90 124 110', 'none', `stroke="#8a4a20" stroke-width="4"`); P.raw('<path d="M100 70 Q96 50 104 40" fill="none" stroke="#9be8ff" stroke-width="5" stroke-linecap="round" opacity=".8"/>'); sparkle(P, 120, 50); },
  roza(P) { P.p('M100 130 L100 92', 'none', `stroke="#3f7f3a" stroke-width="4"`); P.e(88, 112, 10, 5, '#3f7f3a', false); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; P.e(100 + Math.cos(a) * 12, 80 + Math.sin(a) * 12, 10, 10, '#ff8ab0'); } P.e(100, 80, 7, 7, '#ffd23a', false); },
  scit(P) { shield(P, 100, 90, 2.6, P.M); },
  svitek(P) { P.p('M58 70 L142 70 L142 118 L58 118Z', '#f0e0b8'); P.e(58, 94, 8, 26, '#d8c090'); P.e(142, 94, 8, 26, '#d8c090'); for (let i = 0; i < 4; i++) P.p(`M72 ${82 + i * 9} L128 ${82 + i * 9}`, 'none', `stroke="#6a4a2a" stroke-width="2" opacity=".6"`); P.raw('<circle cx="100" cy="94" r="30" fill="#b28cff" opacity=".2"/>'); },
  sveca(P) { P.p('M90 128 L90 80 L110 80 L110 128Z', '#efe6d8'); P.p('M90 84 Q100 90 110 84', 'none', `stroke="#d8cbb8" stroke-width="2"`); P.raw('<circle cx="100" cy="66" r="22" fill="#ffd27a" opacity=".35"/>'); P.p('M100 80 Q92 70 100 56 Q108 70 100 80Z', '#ffb02e', `stroke="#d2441e" stroke-width="1"`); },
  oko(P) { P.p('M40 94 Q100 44 160 94 Q100 144 40 94Z', '#f0e8ff'); P.e(100, 94, 22, 22, '#7a3acc', false); P.e(100, 94, 9, 12, '#140c1e', false); P.e(94, 87, 4, 4, '#fff', false); },
  rog(P) { P.p('M50 112 Q70 60 130 52 Q150 50 156 62 Q150 70 138 68 Q90 72 70 120Z', '#ffd23a', `stroke="#8a5a10" stroke-width="2"`); for (let i = 0; i < 4; i++) P.p(`M${76 + i * 16} ${92 - i * 10} l 6 10`, 'none', `stroke="#b08a2a" stroke-width="2"`); sparkle(P, 156, 48); sparkle(P, 130, 36); },
  napoj(P) { P.e(100, 108, 26, 24, '#7fd6a0', P.st(2)); P.p('M92 84 L92 70 L108 70 L108 84', P.A); P.p('M90 68 L110 68', 'none', `stroke="#8a5a32" stroke-width="5" stroke-linecap="round"`); P.e(92, 100, 5, 7, '#ffffff', 'opacity=".5"'); for (const [x, y] of [[80, 60], [118, 54], [100, 46]]) P.e(x, y, 3, 3, '#cfffe0', 'opacity=".8"'); },
  razpoka(P) { P.raw('<rect x="0" y="100" width="200" height="50" fill="#3a2a18" opacity=".6"/>'); P.p('M40 130 L70 112 L84 122 L104 100 L120 116 L150 98 L170 110', 'none', `stroke="#140c08" stroke-width="5" stroke-linejoin="round"`); dust(P); },
  'zid-ognja'(P) { wall(P, '#7a3a2a'); flamesBig(P, 70, 92, 0.9); flamesBig(P, 130, 92, 0.9); flamesBig(P, 100, 88, 1.1); },
  slama(P) { P.p('M50 130 Q100 70 150 130Z', '#e6c85a'); for (let i = 0; i < 8; i++) P.p(`M${70 + i * 8} 128 L${84 + i * 5} 96`, 'none', `stroke="#b8963a" stroke-width="1.5"`); for (const [x, y] of [[90, 90], [116, 100], [104, 80]]) P.e(x, y, 2.4, 2.4, '#ff8a2a', false); },
  jama(P) { P.p('M30 130 Q40 70 100 64 Q160 70 170 130Z', '#5a4a3a'); P.p('M62 130 Q66 92 100 88 Q134 92 138 130Z', '#140c08', false); P.e(86, 112, 3, 3, '#ffd25a', false); P.e(108, 112, 3, 3, '#ffd25a', false); },
  zid(P) { wall(P, '#8d8a80'); },
  sonce(P) { P.raw('<circle cx="100" cy="88" r="44" fill="#fff6c0" opacity=".5"/>'); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; P.p(`M${100 + Math.cos(a) * 30} ${88 + Math.sin(a) * 30} L${100 + Math.cos(a) * 48} ${88 + Math.sin(a) * 48}`, 'none', `stroke="#ffd23a" stroke-width="4" stroke-linecap="round"`); } P.e(100, 88, 24, 24, '#ffd23a', `stroke="#c98a10" stroke-width="2"`); },
  zanka(P) { P.p('M100 30 L100 70', 'none', `stroke="#c8a878" stroke-width="5"`); P.e(100, 94, 24, 26, 'none', `stroke="#c8a878" stroke-width="6"`); P.raw('<ellipse cx="100" cy="94" rx="30" ry="32" fill="#b28cff" opacity=".18"/>'); },
  mreza(P) { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; P.p(`M100 90 L${100 + Math.cos(a) * 70} ${90 + Math.sin(a) * 60}`, 'none', `stroke="#e8e8f4" stroke-width="1.5" opacity=".8"`); } for (let k = 1; k < 5; k++) P.e(100, 90, k * 15, k * 13, 'none', `stroke="#e8e8f4" stroke-width="1.3" opacity=".7"`); P.e(100, 90, 8, 7, '#1a1424', false); for (const sg of [-1, 1]) for (const k of [-3, 0, 3]) P.p(`M${100 + sg * 6} ${90 + k} l ${sg * 10} ${k * 2}`, 'none', `stroke="#1a1424" stroke-width="2"`); },
  ogledalo(P) { P.e(100, 84, 32, 40, '#c8b07a', `stroke="#8a5a10" stroke-width="3"`); P.e(100, 84, 25, 33, '#dfefff', `stroke="#8a5a10" stroke-width="1.5"`); P.p('M84 64 L112 100', 'none', `stroke="#ffffff" stroke-width="4" opacity=".8"`); P.p('M100 124 L100 136', 'none', `stroke="#8a5a10" stroke-width="6"`); },
  verige(P) { for (let i = 0; i < 6; i++) P.e(44 + i * 22, 70 + i * 10, 12, 7, 'none', `stroke="#9aa0aa" stroke-width="5" transform="rotate(${i % 2 ? 60 : 20} ${44 + i * 22} ${70 + i * 10})"`); },
  sod(P) { P.p('M72 70 Q64 100 72 130 L128 130 Q136 100 128 70Z', '#8a5a32'); for (const y of [78, 100, 122]) P.p(`M${70} ${y} Q100 ${y + 4} 130 ${y}`, 'none', `stroke="#4a4a50" stroke-width="4"`); P.e(100, 70, 28, 6, '#6b4422'); },
};
function flamesBig(P, x, y, s) {
  P.p(`M${x - 22 * s} ${y + 26 * s} Q${x - 30 * s} ${y - 6 * s} ${x - 6 * s} ${y - 40 * s} Q${x - 4 * s} ${y - 14 * s} ${x + 8 * s} ${y - 22 * s} Q${x + 30 * s} ${y} ${x + 22 * s} ${y + 26 * s}Z`, '#ff7a2a', `stroke="#b8321f" stroke-width="2" stroke-linejoin="round"`);
  P.p(`M${x - 12 * s} ${y + 24 * s} Q${x - 14 * s} ${y + 2 * s} ${x} ${y - 16 * s} Q${x + 16 * s} ${y + 4 * s} ${x + 12 * s} ${y + 24 * s}Z`, '#ffd25a', false);
}
function spiral(P, x, y, R, col) {
  let d = `M${x} ${y}`;
  for (let t = 0; t < 14; t += 0.25) d += ` L${f1(x + Math.cos(t) * t * R / 14)} ${f1(y + Math.sin(t) * t * R / 14 * 0.8)}`;
  P.p(d, 'none', `stroke="${col}" stroke-width="5" stroke-linecap="round" opacity=".9"`);
}
function foam(P, x, y) { for (let i = 0; i < 5; i++) P.e(x - 30 + i * 15, y, 6, 4, '#ffffff', 'opacity=".7"'); }
function sparkle(P, x, y) { P.p(`M${x} ${y - 7} L${x + 2} ${y - 2} L${x + 7} ${y} L${x + 2} ${y + 2} L${x} ${y + 7} L${x - 2} ${y + 2} L${x - 7} ${y} L${x - 2} ${y - 2}Z`, '#fffbe0', false); }
function dust(P) { for (let i = 0; i < 6; i++) P.e(40 + i * 24, 132 - (i % 2) * 6, 8, 4, '#c9b89a', 'opacity=".5"'); }
function wall(P, col) {
  for (let row = 0; row < 4; row++) for (let k = 0; k < 5; k++) {
    const x = 36 + k * 26 + (row % 2) * 13, y = 128 - (row + 1) * 16;
    if (x > 156) continue;
    P.p(`M${x} ${y} L${x + 24} ${y} L${x + 24} ${y + 14} L${x} ${y + 14}Z`, col, `stroke="${dark(col, 0.5)}" stroke-width="1.5"`);
  }
}

/* ------------------------------------------------------------ sestava */

/** Notranjost SVG ilustracije (brez ovoja), z enoličnimi id-ji. */
// 2. komplet: nova telesa, predmeti, dodatki in motiv ozadja (art2.js)
const SET2 = makeSet2({ f1, dark, light, mix, wings, horns, crown, hat, flames, beard });
Object.assign(BODIES, SET2.bodies);
Object.assign(OBJECTS, SET2.objects);

export function artInner(card, prefix = 'ak') {
  const id = `${prefix}-${card.id}`;
  const r = rng('art:' + card.id);
  const art = card.art || {};
  const C = ELEMENT_COLORS[card.element] || NEUTRAL;
  const c = art.c || (card.type === 'bitje' ? C.ink : card.type === 'urok' ? '#7fa8d8' : '#c07a4a');
  const a = art.a || C.glow;
  const bg = background(id, card.type === 'bitje' ? card.element : card.element, r, card.type);
  const P = new Pen(id, c, a);
  const x = art.x || [];
  if (card.type === 'bitje') {
    const body = BODIES[art.b] || BODIES[card.rod] || BODIES.Duh;
    const at = body(P, r, x);
    if (x.includes('krona') && !['Ptica', 'Zmaj', 'Vodni', 'Junak'].includes(card.rod) && art.b !== 'Kaca') crown(P, at.head[0], at.head[1] + 6, 0.9);
    if (card.set === 'mrak') SET2.extra(P, r, x, at, card);
    if (x.includes('plamen') && card.rod !== 'Zmaj' && art.b !== 'Snop') flames(P, 100, 84, 0.9, r);
    if (x.includes('luc')) lantern(P, at.hand[0], at.hand[1] + 6, 1);
    if (x.includes('kramp')) P.p(`M${at.hand[0]} ${at.hand[1] + 14} L${at.hand[0] + 6} ${at.hand[1] - 18} M${at.hand[0] - 8} ${at.hand[1] - 14} Q${at.hand[0] + 6} ${at.hand[1] - 26} ${at.hand[0] + 20} ${at.hand[1] - 14}`, 'none', `stroke="#6a6a70" stroke-width="3.4" stroke-linecap="round"`);
    if (x.includes('kristali') && card.rod !== 'Velikan') crystals(P, 100, 132, 1, c);
    if (x.includes('soncni-sij') && card.rod !== 'Junak') halo(P, at.head[0], at.head[1] + 14, 1);
    if (x.includes('zvezda')) sparkle(P, at.head[0] + 18, at.head[1] - 2);
    if (x.includes('nit')) P.p(`M${at.hand[0]} ${at.hand[1]} Q 150 40 180 60`, 'none', `stroke="#ffd23a" stroke-width="1.5"`);
  } else {
    (OBJECTS[art.obj] || OBJECTS.svitek)(P, r);
    if (card.type === 'zanka') P.raw('<rect x="6" y="6" width="188" height="138" rx="6" fill="none" stroke="#000" stroke-width="10" opacity=".18"/>');
  }
  const vignette = `<radialGradient id="${id}-vg" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>`;
  return `<defs>${bg.defs}${P.defs}${vignette}</defs>${bg.body}${card.set === 'mrak' ? SET2.backdrop(card, rng('bg:' + card.id)) : ''}${P.out.join('')}<rect width="200" height="150" fill="url(#${id}-vg)"/>`;
}

/** Cel SVG (za ločen prikaz). */
export const cardArt = (card, prefix) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice">${artInner(card, prefix)}</svg>`;
/** <symbol> za skupni sprite (nariše se enkrat, karte uporabijo <use>). */
export const artSymbol = card => `<symbol id="ak-art-${card.id}" viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice">${artInner(card, 's')}</symbol>`;
