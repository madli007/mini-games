/* =====================================================================
   HERODLE — izris silhuete (prompt 67). Čista funkcija, brez DOM-a:

     svgFor(sil, palette, stage, { symbol, label }) → niz '<svg …>'

   sil      oblika (build, head, cape, wings, tail, prop, hair, extras) — silhouettes.js ali odgovor strežnika
   palette  barve kostuma iz hints.js (uporabijo se šele od stopnje 1)
   stage    0 obris (enotna temna barva) · 1 barve kostuma · 2 + simbol na prsih · 3 (enako kot 2; besedilo izriše način)
   symbol   besedilo simbola iz hints.js (npr. 'strela', 'črka X') ali null

   Stil: piktogram — zaobljeni robovi, mehka senca, ena poza za vse. viewBox 0 0 200 300, brez zunanjih slik,
   deterministično (isti vhod = isti niz). Na stopnji 0 ni nobene barve iz palete (test).
   ===================================================================== */

const INK = '#262a36';      // obris
const INK2 = '#353a4a';     // rahlo svetlejši deli obrisa (plašč, krila), da se oblika bere
const LIGHT = '#fbf7ee';    // oči, leče (nevtralno)
const SKIN = '#d9a982';
const HAIR = '#3a2c22';
const METAL = '#9aa3ad';
const GLOW = '#ffe27a';
const FIRE = '#ff8a2a';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r1 = n => Math.round(n * 10) / 10;

/** Razmerja telesa (normal = osnova). */
const BUILD = {
  slim: { sw: 52, hw: 36, arm: 12, leg: 15, hr: 21, s: 1 },
  normal: { sw: 62, hw: 42, arm: 14, leg: 17, hr: 22, s: 1 },
  bulky: { sw: 80, hw: 54, arm: 19, leg: 22, hr: 22, s: 1 },
  giant: { sw: 94, hw: 62, arm: 24, leg: 27, hr: 21, s: 1.07 },
  small: { sw: 48, hw: 34, arm: 12, leg: 14, hr: 23, s: 0.8 },
};
const ARM_LEN = 74, ARM_ROT = 14;
const SIN = Math.sin(ARM_ROT * Math.PI / 180), COS = Math.cos(ARM_ROT * Math.PI / 180);

function geometry(build) {
  const b = BUILD[build] || BUILD.normal;
  const cx = 100, hy = 58, shy = 90, wy = 162, fy = 268;
  const sl = cx - b.sw / 2 + b.arm / 2 - 1, sr = cx + b.sw / 2 - b.arm / 2 + 1;   // ramena (središče roke)
  return {
    ...b, cx, hy, shy, wy, fy,
    sl, sr,
    hl: { x: r1(sl - ARM_LEN * SIN), y: r1(shy + ARM_LEN * COS) },   // leva dlan
    hrt: { x: r1(sr + ARM_LEN * SIN), y: r1(shy + ARM_LEN * COS) },  // desna dlan
    chest: { x: cx, y: shy + 26 },
  };
}

/** Barve za stopnjo. Na stopnji 0 vse temno (brez palete). */
/** Svetla, nenasičena barva (siva, bela)? */
function pale(hex) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  return mx > 130 && mx - mn < 40;
}

function colors(palette, stage) {
  if (!stage || !palette?.length) {
    return { main: INK, sec: INK, cape: INK2, wing: INK2, skin: INK, hair: INK, metal: INK, glow: LIGHT, eye: LIGHT, fire: INK2, detail: INK2, ink: true };
  }
  const p0 = palette[0], p1 = palette[1] || p0, p2 = palette[2] || p1;
  // ogrinjalo: druga barva (tretja je skoraj vedno okrasna — rumen simbol); svetlo siva druga barva je oklep → glavna
  const cape = pale(p1) ? p0 : p1;
  return { main: p0, sec: p1, cape, wing: p2, skin: SKIN, hair: HAIR, metal: METAL, glow: GLOW, eye: LIGHT, fire: FIRE, detail: p1, ink: false };
}

/* ------------------------------------------------------------------ deli */

function capeSvg(kind, g, c) {
  if (kind === 'none') return '';
  const top = g.shy - 2, l = g.cx - g.sw / 2 - 2, r = g.cx + g.sw / 2 + 2;
  const bottom = kind === 'short' ? g.wy + 8 : g.fy - 6;
  const spread = kind === 'short' ? 10 : 30;
  let hem;
  if (kind === 'tattered') {
    const L = l - spread, R = r + spread, n = 6, w = (R - L) / n;
    hem = Array.from({ length: n }, (_, i) => `L${r1(R - (i + 0.5) * w)} ${bottom - 16} L${r1(R - (i + 1) * w)} ${bottom}`).join(' ');
    return `<path d="M${l} ${top} Q${g.cx} ${top - 8} ${r} ${top} L${r + spread} ${bottom} ${hem} Z" fill="${c.cape}" stroke="${c.cape}" stroke-width="4" stroke-linejoin="round"/>`;
  }
  return `<path d="M${l} ${top} Q${g.cx} ${top - 8} ${r} ${top} L${r + spread} ${bottom} Q${g.cx} ${bottom + 10} ${l - spread} ${bottom} Z" fill="${c.cape}" stroke="${c.cape}" stroke-width="4" stroke-linejoin="round"/>`;
}

function wingsSvg(kind, g, c) {
  if (kind === 'none') return '';
  const y = g.shy + 6, L = g.cx - g.sw / 2 + 4, R = g.cx + g.sw / 2 - 4;
  const side = (s) => {   // s = -1 levo, 1 desno
    const x0 = s < 0 ? L : R, f = v => r1(g.cx + s * (Math.abs(v - g.cx)));
    const X = d => r1(x0 + s * d);
    if (kind === 'feathered') {
      return `<path d="M${x0} ${y} Q${X(40)} ${y - 60} ${X(92)} ${y - 46} Q${X(80)} ${y - 20} ${X(88)} ${y - 6} Q${X(70)} ${y + 6} ${X(78)} ${y + 22} Q${X(56)} ${y + 28} ${X(60)} ${y + 46} Q${X(30)} ${y + 40} ${x0} ${y + 30} Z" fill="${c.wing}" stroke="${c.wing}" stroke-width="3" stroke-linejoin="round"/>`;
    }
    if (kind === 'bat') {
      return `<path d="M${x0} ${y} L${X(30)} ${y - 40} L${X(90)} ${y - 30} Q${X(78)} ${y + 2} ${X(84)} ${y + 22} Q${X(64)} ${y + 12} ${X(56)} ${y + 34} Q${X(40)} ${y + 20} ${X(28)} ${y + 40} Q${X(16)} ${y + 24} ${x0} ${y + 30} Z" fill="${c.wing}" stroke="${c.wing}" stroke-width="3" stroke-linejoin="round"/>`;
    }
    if (kind === 'mech') {
      return `<path d="M${x0} ${y} L${X(80)} ${y - 34} L${X(86)} ${y - 24} L${X(30)} ${y + 6} Z M${x0} ${y + 10} L${X(84)} ${y - 8} L${X(88)} ${y + 2} L${X(30)} ${y + 18} Z M${x0} ${y + 20} L${X(78)} ${y + 18} L${X(80)} ${y + 28} L${X(28)} ${y + 30} Z" fill="${c.wing}" stroke="${c.wing}" stroke-width="3" stroke-linejoin="round"/>`;
    }
    if (kind === 'insect') {
      return `<ellipse cx="${X(32)}" cy="${y - 14}" rx="30" ry="14" transform="rotate(${-s * 28} ${X(32)} ${y - 14})" fill="${c.wing}" opacity="${c.ink ? 1 : 0.75}"/>`
        + `<ellipse cx="${X(26)}" cy="${y + 14}" rx="22" ry="10" transform="rotate(${s * 18} ${X(26)} ${y + 14})" fill="${c.wing}" opacity="${c.ink ? 1 : 0.75}"/>`;
    }
    // flame: ognjena ptica
    return `<path d="M${x0} ${y} Q${X(30)} ${y - 70} ${X(96)} ${y - 60} Q${X(70)} ${y - 40} ${X(92)} ${y - 26} Q${X(62)} ${y - 18} ${X(84)} ${y + 4} Q${X(52)} ${y + 6} ${X(66)} ${y + 30} Q${X(30)} ${y + 24} ${x0} ${y + 30} Z" fill="${c.ink ? INK2 : FIRE}" stroke="${c.ink ? INK2 : FIRE}" stroke-width="3" stroke-linejoin="round"/>`;
  };
  return side(-1) + side(1);
}

function tailSvg(kind, g, c) {
  if (kind === 'none') return '';
  const x = g.cx + g.hw / 2 - 4, y = g.wy + 6;
  if (kind === 'thin') {
    return `<path d="M${x} ${y} Q${x + 46} ${y + 10} ${x + 40} ${y + 50} Q${x + 36} ${y + 76} ${x + 62} ${y + 72}" fill="none" stroke="${c.main}" stroke-width="5" stroke-linecap="round"/>`
      + `<path d="M${x + 58} ${y + 64} L${x + 72} ${y + 70} L${x + 60} ${y + 80} Z" fill="${c.main}"/>`;
  }
  return `<path d="M${x - 8} ${y - 6} Q${x + 40} ${y + 20} ${x + 58} ${y + 96} Q${x + 30} ${y + 60} ${x - 10} ${y + 18} Z" fill="${c.main}" stroke="${c.main}" stroke-width="4" stroke-linejoin="round"/>`;
}

function hairBack(kind, head, g, c) {
  if (kind === 'long' && !['hood', 'helmet', 'bucket', 'bowl', 'bird-skull'].includes(head)) {
    return `<path d="M${g.cx - g.hr - 3} ${g.hy - 4} Q${g.cx - g.hr - 8} ${g.hy + 40} ${g.cx - g.hr + 2} ${g.shy + 18} L${g.cx + g.hr - 2} ${g.shy + 18} Q${g.cx + g.hr + 8} ${g.hy + 40} ${g.cx + g.hr + 3} ${g.hy - 4} Z" fill="${c.hair}"/>`;
  }
  if (kind === 'pigtails') {
    return [-1, 1].map(s => `<path d="M${g.cx + s * (g.hr - 2)} ${g.hy - 6} Q${g.cx + s * (g.hr + 22)} ${g.hy} ${g.cx + s * (g.hr + 14)} ${g.hy + 34} Q${g.cx + s * (g.hr + 4)} ${g.hy + 14} ${g.cx + s * (g.hr - 4)} ${g.hy + 4} Z" fill="${c.hair}"/>`).join('');
  }
  return '';
}

function hairFront(kind, head, g, c) {
  if (!['bare', 'mask', 'crown', 'witch-hat', 'hat', 'top-hat'].includes(head) || kind === 'none' || kind === 'pigtails') {
    if (kind === 'pigtails' && head === 'bare') return `<path d="M${g.cx - g.hr} ${g.hy - 4} Q${g.cx} ${g.hy - g.hr - 14} ${g.cx + g.hr} ${g.hy - 4} Q${g.cx} ${g.hy - g.hr + 2} ${g.cx - g.hr} ${g.hy - 4} Z" fill="${c.hair}"/>`;
    return '';
  }
  if (['hat', 'top-hat', 'witch-hat'].includes(head)) return '';
  const top = g.hy - g.hr;
  if (kind === 'short' || kind === 'long') {
    return `<path d="M${g.cx - g.hr - 1} ${g.hy - 2} Q${g.cx - g.hr} ${top - 6} ${g.cx} ${top - 5} Q${g.cx + g.hr} ${top - 6} ${g.cx + g.hr + 1} ${g.hy - 2} Q${g.cx + 6} ${top + 6} ${g.cx - g.hr - 1} ${g.hy - 2} Z" fill="${c.hair}"/>`;
  }
  if (kind === 'wild') {
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI + (i / 8) * Math.PI, rr = g.hr + (i % 2 ? 11 : 3);
      pts.push(`${r1(g.cx + rr * Math.cos(a))} ${r1(g.hy - 2 + rr * Math.sin(a))}`);
    }
    return `<path d="M${pts.join(' L')} Z" fill="${c.hair}" stroke="${c.hair}" stroke-width="3" stroke-linejoin="round"/>`;
  }
  // flame
  const f = c.ink ? INK2 : FIRE;
  return `<path d="M${g.cx - g.hr} ${g.hy} Q${g.cx - g.hr - 10} ${top - 14} ${g.cx - 8} ${top - 30} Q${g.cx - 4} ${top - 10} ${g.cx + 4} ${top - 36} Q${g.cx + 10} ${top - 12} ${g.cx + g.hr + 6} ${top - 18} Q${g.cx + g.hr + 6} ${g.hy - 10} ${g.cx + g.hr} ${g.hy} Z" fill="${f}"/>`;
}

function headSvg(kind, g, c, eyesBig) {
  const { cx, hy, hr } = g;
  const face = kind === 'bare' ? c.skin : c.main;
  const base = `<rect x="${cx - 7}" y="${hy + hr - 6}" width="14" height="14" rx="4" fill="${c.skin}"/><circle cx="${cx}" cy="${hy}" r="${hr}" fill="${face}"/>`;
  const slits = `<path d="M${cx - 13} ${hy - 2} Q${cx - 7} ${hy - 6} ${cx - 3} ${hy - 1} Q${cx - 8} ${hy + 1} ${cx - 13} ${hy - 2} Z M${cx + 13} ${hy - 2} Q${cx + 7} ${hy - 6} ${cx + 3} ${hy - 1} Q${cx + 8} ${hy + 1} ${cx + 13} ${hy - 2} Z" fill="${c.eye}"/>`;
  const mask = eyesBig ? '' : slits;
  switch (kind) {
    case 'bare': return base;
    case 'mask': return base + mask;
    case 'cowl-ears': return `<path d="M${cx - hr + 3} ${hy - 10} L${cx - hr + 4} ${hy - hr - 18} L${cx - 7} ${hy - hr + 2} Z M${cx + hr - 3} ${hy - 10} L${cx + hr - 4} ${hy - hr - 18} L${cx + 7} ${hy - hr + 2} Z" fill="${c.main}" stroke="${c.main}" stroke-width="3" stroke-linejoin="round"/>` + base + mask
      + `<path d="M${cx - 10} ${hy + 8} Q${cx} ${hy + 14} ${cx + 10} ${hy + 8} L${cx + 10} ${hy + hr} L${cx - 10} ${hy + hr} Z" fill="${c.skin}"/>`;
    case 'horns': return base + `<path d="M${cx - 12} ${hy - hr + 6} Q${cx - 30} ${hy - hr - 4} ${cx - 26} ${hy - hr - 36} Q${cx - 18} ${hy - hr - 12} ${cx - 4} ${hy - hr + 4} Z M${cx + 12} ${hy - hr + 6} Q${cx + 30} ${hy - hr - 4} ${cx + 26} ${hy - hr - 36} Q${cx + 18} ${hy - hr - 12} ${cx + 4} ${hy - hr + 4} Z" fill="${c.detail}" stroke="${c.detail}" stroke-width="2" stroke-linejoin="round"/>`;
    case 'horn': return base + `<path d="M${cx - 7} ${hy - 6} Q${cx} ${hy - hr - 34} ${cx + 4} ${hy - hr - 30} Q${cx + 6} ${hy - 20} ${cx + 8} ${hy - 6} Z" fill="${c.ink ? INK : '#e8e2d2'}"/>`
      + `<circle cx="${cx}" cy="${hy}" r="${hr}" fill="none"/>`;
    case 'helmet': return base + `<path d="M${cx - hr - 2} ${hy + 6} Q${cx - hr - 2} ${hy - hr - 4} ${cx} ${hy - hr - 4} Q${cx + hr + 2} ${hy - hr - 4} ${cx + hr + 2} ${hy + 6} L${cx + hr - 2} ${hy + hr - 2} L${cx - hr + 2} ${hy + hr - 2} Z" fill="${c.main}" stroke="${c.main}" stroke-width="3" stroke-linejoin="round"/>`
      + `<path d="M${cx - 13} ${hy - 1} L${cx - 3} ${hy + 1} M${cx + 13} ${hy - 1} L${cx + 3} ${hy + 1}" stroke="${c.eye}" stroke-width="3" stroke-linecap="round"/>`;
    case 'helmet-fin': return `<path d="M${cx - hr + 2} ${hy - 4} L${cx - hr - 16} ${hy - hr - 20} L${cx - 6} ${hy - hr + 2} Z M${cx + hr - 2} ${hy - 4} L${cx + hr + 16} ${hy - hr - 20} L${cx + 6} ${hy - hr + 2} Z" fill="${c.detail}" stroke="${c.detail}" stroke-width="3" stroke-linejoin="round"/>` + base + mask;
    case 'hood': return `<path d="M${cx - hr - 8} ${hy + hr + 6} Q${cx - hr - 12} ${hy - hr - 6} ${cx} ${hy - hr - 14} Q${cx + hr + 12} ${hy - hr - 6} ${cx + hr + 8} ${hy + hr + 6} Z" fill="${c.cape}" stroke="${c.cape}" stroke-width="3" stroke-linejoin="round"/>`
      + `<circle cx="${cx}" cy="${hy + 2}" r="${hr - 4}" fill="${c.ink ? INK2 : '#2a2733'}"/>` + `<path d="M${cx - 10} ${hy} L${cx - 3} ${hy + 1} M${cx + 10} ${hy} L${cx + 3} ${hy + 1}" stroke="${c.eye}" stroke-width="3" stroke-linecap="round" opacity="0.9"/>`;
    case 'crown': return base + `<path d="M${cx - 16} ${hy - hr + 4} L${cx - 14} ${hy - hr - 12} L${cx - 6} ${hy - hr - 2} L${cx} ${hy - hr - 16} L${cx + 6} ${hy - hr - 2} L${cx + 14} ${hy - hr - 12} L${cx + 16} ${hy - hr + 4} Z" fill="${c.detail}" stroke="${c.detail}" stroke-width="2" stroke-linejoin="round"/>`;
    case 'bucket': return `<rect x="${cx - hr - 6}" y="${hy - hr - 8}" width="${2 * hr + 12}" height="${2 * hr + 10}" rx="12" fill="${c.main}"/>`
      + `<rect x="${cx - 12}" y="${hy - 4}" width="24" height="10" rx="4" fill="${c.ink ? INK2 : '#1d1f25'}"/>`;
    case 'bowl': return base + `<circle cx="${cx}" cy="${hy - 2}" r="${hr + 10}" fill="${c.ink ? INK2 : '#cfe9ff'}" opacity="${c.ink ? 1 : 0.55}"/>`
      + `<path d="M${cx - 12} ${hy - hr - 2} Q${cx - 4} ${hy - hr - 8} ${cx + 4} ${hy - hr - 6}" stroke="${c.eye}" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.8"/>`;
    case 'top-hat': return base + `<rect x="${cx - hr - 8}" y="${hy - hr + 2}" width="${2 * hr + 16}" height="7" rx="3" fill="${c.ink ? INK : '#1e1e24'}"/><rect x="${cx - hr + 4}" y="${hy - hr - 30}" width="${2 * hr - 8}" height="34" rx="4" fill="${c.ink ? INK : '#1e1e24'}"/>`;
    case 'hat': return base + `<ellipse cx="${cx}" cy="${hy - hr + 6}" rx="${hr + 14}" ry="6" fill="${c.ink ? INK : c.detail}"/><path d="M${cx - hr + 4} ${hy - hr + 6} Q${cx - hr + 2} ${hy - hr - 18} ${cx} ${hy - hr - 18} Q${cx + hr - 2} ${hy - hr - 18} ${cx + hr - 4} ${hy - hr + 6} Z" fill="${c.ink ? INK : c.detail}"/>`;
    case 'witch-hat': return base + `<ellipse cx="${cx}" cy="${hy - hr + 6}" rx="${hr + 16}" ry="6" fill="${c.ink ? INK : '#2b2236'}"/><path d="M${cx - hr + 2} ${hy - hr + 6} L${cx + 10} ${hy - hr - 44} Q${cx + 18} ${hy - hr - 40} ${cx + 22} ${hy - hr - 30} L${cx + hr - 2} ${hy - hr + 6} Z" fill="${c.ink ? INK : '#2b2236'}"/>`;
    case 'bird-skull': return `<rect x="${cx - 7}" y="${hy + hr - 6}" width="14" height="14" rx="4" fill="${c.main}"/>`
      + `<path d="M${cx - hr} ${hy - 4} Q${cx - hr} ${hy - hr - 6} ${cx + 4} ${hy - hr - 4} Q${cx + hr + 4} ${hy - hr} ${cx + hr + 26} ${hy + 6} Q${cx + hr} ${hy + 6} ${cx + 8} ${hy + hr - 2} Q${cx - hr} ${hy + hr} ${cx - hr} ${hy - 4} Z" fill="${c.ink ? INK : '#efe9dc'}"/>`
      + `<circle cx="${cx + 2}" cy="${hy - 4}" r="5" fill="${c.ink ? LIGHT : '#1b1b22'}"/>`;
    default: return base;
  }
}

function torsoSvg(g, c) {
  const { cx, sw, hw, shy, wy } = g;
  const L = cx - sw / 2, R = cx + sw / 2;
  return `<path d="M${L} ${shy + 8} Q${L} ${shy - 2} ${L + 12} ${shy - 2} L${R - 12} ${shy - 2} Q${R} ${shy - 2} ${R} ${shy + 8} L${cx + hw / 2} ${wy + 6} L${cx - hw / 2} ${wy + 6} Z" fill="${c.main}" stroke="${c.main}" stroke-width="6" stroke-linejoin="round"/>`
    + (c.ink ? '' : `<rect x="${cx - hw / 2 - 1}" y="${wy - 4}" width="${hw + 2}" height="8" rx="3" fill="${c.sec}"/>`);
}

function legsSvg(g, c) {
  const { cx, hw, leg, wy, fy } = g;
  const xl = cx - hw / 2 + 1, xr = cx + hw / 2 - 1 - leg;
  const one = x => `<rect x="${x}" y="${wy - 2}" width="${leg}" height="${fy - wy - 2}" rx="${leg / 2}" fill="${c.main}"/>`
    + `<rect x="${x}" y="${fy - 34}" width="${leg}" height="32" rx="${leg / 2}" fill="${c.sec}"/>`
    + `<ellipse cx="${x + leg / 2 + (x < cx ? -3 : 3)}" cy="${fy - 2}" rx="${leg * 0.72}" ry="6" fill="${c.sec}"/>`;
  return one(xl) + one(xr);
}

function armSvg(g, c, side, opts = {}) {
  const x = side < 0 ? g.sl : g.sr, rot = side < 0 ? ARM_ROT : -ARM_ROT;
  const a = g.arm;
  const len = opts.stretch ? ARM_LEN + 40 : ARM_LEN;
  const hand = opts.mech ? c.metal : c.sec;
  return `<g transform="translate(${x} ${g.shy}) rotate(${rot})"><rect x="${-a / 2}" y="-4" width="${a}" height="${len + 4}" rx="${a / 2}" fill="${opts.mech ? c.metal : c.main}"/>`
    + `<rect x="${-a / 2}" y="${len - 26}" width="${a}" height="26" rx="${a / 2}" fill="${hand}"/><circle cx="0" cy="${len}" r="${r1(a * 0.62)}" fill="${hand}"/></g>`;
}

/* ------------------------------------------------------------------ rekviziti */

function propSvg(kind, g, c) {
  const R = g.hrt, L = g.hl;
  const P = c.ink ? INK : c.detail;
  const M = c.ink ? INK : METAL;
  const W = c.ink ? INK : '#7a5534';
  switch (kind) {
    case 'none': return '';
    case 'shield': return `<circle cx="${L.x - 8}" cy="${L.y - 22}" r="27" fill="${P}"/>` + (c.ink ? '' : `<circle cx="${L.x - 8}" cy="${L.y - 22}" r="18" fill="${c.main}"/><circle cx="${L.x - 8}" cy="${L.y - 22}" r="9" fill="${c.sec}"/>`);
    case 'hammer': return `<rect x="${R.x - 3}" y="${R.y - 30}" width="6" height="48" rx="3" fill="${W}"/><rect x="${R.x - 14}" y="${R.y - 44}" width="28" height="20" rx="4" fill="${M}"/>`;
    case 'club': return `<path d="M${R.x - 3} ${R.y + 12} L${R.x - 8} ${R.y - 46} Q${R.x} ${R.y - 60} ${R.x + 8} ${R.y - 46} L${R.x + 3} ${R.y + 12} Z" fill="${W}"/>`;
    case 'bow': return `<path d="M${L.x - 6} ${L.y - 50} Q${L.x - 34} ${L.y} ${L.x - 6} ${L.y + 50}" fill="none" stroke="${W}" stroke-width="5" stroke-linecap="round"/><line x1="${L.x - 6}" y1="${L.y - 50}" x2="${L.x - 6}" y2="${L.y + 50}" stroke="${c.ink ? INK2 : '#ddd'}" stroke-width="1.5"/>`;
    case 'sword': return `<path d="M${R.x - 3} ${R.y + 4} L${R.x + 26} ${R.y - 62} L${R.x + 32} ${R.y - 58} L${R.x + 5} ${R.y + 6} Z" fill="${M}"/><rect x="${R.x - 9}" y="${R.y - 4}" width="18" height="6" rx="3" fill="${P}" transform="rotate(24 ${R.x} ${R.y})"/>`;
    case 'dual-swords': return [-1, 1].map(s => `<path d="M${g.cx - s * 26} ${g.wy - 10} L${g.cx + s * 30} ${g.shy - 44}" stroke="${M}" stroke-width="5" stroke-linecap="round"/><path d="M${g.cx + s * 22} ${g.shy - 30} L${g.cx + s * 34} ${g.shy - 48}" stroke="${P}" stroke-width="7" stroke-linecap="round"/>`).join('');
    case 'claws': return [L, R].map((h, k) => { const s = k ? 1 : -1; return [-5, 0, 5].map(d => `<path d="M${h.x + d} ${h.y + 4} L${h.x + d + s * 6} ${h.y + 30}" stroke="${M}" stroke-width="2.6" stroke-linecap="round"/>`).join(''); }).join('');
    case 'staff': return `<rect x="${R.x - 3}" y="${R.y - 100}" width="6" height="140" rx="3" fill="${W}"/>`;
    case 'spear': return `<rect x="${R.x - 2.5}" y="${R.y - 100}" width="5" height="140" rx="2.5" fill="${W}"/><path d="M${R.x - 7} ${R.y - 98} L${R.x} ${R.y - 124} L${R.x + 7} ${R.y - 98} Z" fill="${M}"/>`;
    case 'trident': return `<rect x="${R.x - 2.5}" y="${R.y - 96}" width="5" height="136" rx="2.5" fill="${c.ink ? INK : '#d8b24a'}"/><path d="M${R.x - 14} ${R.y - 96} L${R.x - 14} ${R.y - 118} M${R.x} ${R.y - 96} L${R.x} ${R.y - 124} M${R.x + 14} ${R.y - 96} L${R.x + 14} ${R.y - 118} M${R.x - 14} ${R.y - 96} L${R.x + 14} ${R.y - 96}" stroke="${c.ink ? INK : '#d8b24a'}" stroke-width="5" stroke-linecap="round"/>`;
    case 'axe': return `<rect x="${R.x - 3}" y="${R.y - 60}" width="6" height="84" rx="3" fill="${W}"/><path d="M${R.x + 2} ${R.y - 60} Q${R.x + 34} ${R.y - 58} ${R.x + 30} ${R.y - 26} Q${R.x + 16} ${R.y - 36} ${R.x + 2} ${R.y - 34} Z" fill="${M}"/>`;
    case 'gun': return `<rect x="${R.x - 4}" y="${R.y - 2}" width="10" height="14" rx="2" fill="${c.ink ? INK : '#30333a'}"/><rect x="${R.x - 2}" y="${R.y - 6}" width="30" height="9" rx="3" fill="${c.ink ? INK : '#30333a'}"/>`;
    case 'whip': return `<path d="M${R.x} ${R.y} Q${R.x + 40} ${R.y + 10} ${R.x + 20} ${R.y + 40} Q${R.x} ${R.y + 64} ${R.x + 34} ${R.y + 80}" fill="none" stroke="${c.ink ? INK : '#5b3a26'}" stroke-width="3.5" stroke-linecap="round"/>`;
    case 'lasso': return `<ellipse cx="${R.x + 12}" cy="${R.y + 16}" rx="16" ry="11" fill="none" stroke="${c.ink ? INK : '#f2c94c'}" stroke-width="4"/><path d="M${R.x} ${R.y} Q${R.x + 30} ${R.y - 20} ${R.x + 26} ${R.y + 8}" fill="none" stroke="${c.ink ? INK : '#f2c94c'}" stroke-width="4" stroke-linecap="round"/>`;
    case 'knives': return [L, R].map((h, k) => { const s = k ? 1 : -1; return `<path d="M${h.x} ${h.y} L${h.x + s * 8} ${h.y - 30} L${h.x + s * 12} ${h.y - 28} L${h.x + s * 4} ${h.y + 2} Z" fill="${M}"/>`; }).join('');
    case 'cane': return `<path d="M${R.x + 2} ${g.fy} L${R.x + 2} ${R.y - 6} Q${R.x + 2} ${R.y - 18} ${R.x - 8} ${R.y - 16}" fill="none" stroke="${c.ink ? INK : '#2b2b33'}" stroke-width="5" stroke-linecap="round"/><circle cx="${R.x + 2}" cy="${R.y - 8}" r="5" fill="${c.ink ? INK : '#d8b24a'}"/>`;
    case 'umbrella': return `<path d="M${R.x + 2} ${g.fy - 4} L${R.x + 2} ${R.y - 40}" stroke="${c.ink ? INK : '#1e1e24'}" stroke-width="4" stroke-linecap="round"/><path d="M${R.x - 6} ${R.y - 4} L${R.x + 2} ${R.y - 46} L${R.x + 10} ${R.y - 4} Z" fill="${c.ink ? INK : '#1e1e24'}"/><path d="M${R.x + 2} ${R.y - 40} Q${R.x + 2} ${R.y - 54} ${R.x - 8} ${R.y - 50}" fill="none" stroke="${c.ink ? INK : '#1e1e24'}" stroke-width="4" stroke-linecap="round"/>`;
    case 'bomb': return `<circle cx="${R.x + 6}" cy="${R.y - 10}" r="13" fill="${c.ink ? INK : '#f08a24'}"/><path d="M${R.x + 6} ${R.y - 23} Q${R.x + 10} ${R.y - 32} ${R.x + 16} ${R.y - 30}" stroke="${c.ink ? INK : '#3a6b2a'}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    case 'chain': return Array.from({ length: 6 }, (_, i) => `<ellipse cx="${R.x + 8 + i * 9}" cy="${R.y + 6 + i * 7}" rx="6" ry="4" transform="rotate(38 ${R.x + 8 + i * 9} ${R.y + 6 + i * 7})" fill="none" stroke="${M}" stroke-width="3"/>`).join('');
    case 'board': return `<ellipse cx="${g.cx}" cy="${g.fy + 8}" rx="74" ry="9" fill="${c.ink ? INK2 : '#c9d3dc'}"/>`;
    case 'boomerang': return `<path d="M${R.x - 6} ${R.y - 4} L${R.x + 18} ${R.y - 26} L${R.x + 24} ${R.y - 20} L${R.x + 6} ${R.y - 2} L${R.x + 30} ${R.y + 6} L${R.x + 26} ${R.y + 14} Z" fill="${c.ink ? INK : '#c7863c'}"/>`;
    default: return '';
  }
}

/* ------------------------------------------------------------------ dodatki */

function extraSvg(kind, g, c, head) {
  const { cx, hy, hr, shy, wy } = g;
  const glow = c.ink ? LIGHT : GLOW;
  switch (kind) {
    case 'antennae': return `<path d="M${cx - 8} ${hy - hr + 2} Q${cx - 14} ${hy - hr - 22} ${cx - 24} ${hy - hr - 26} M${cx + 8} ${hy - hr + 2} Q${cx + 14} ${hy - hr - 22} ${cx + 24} ${hy - hr - 26}" stroke="${c.detail}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    case 'tuning-fork': return `<path d="M${cx} ${hy - hr + 4} L${cx} ${hy - hr - 10} M${cx - 8} ${hy - hr - 22} L${cx - 8} ${hy - hr - 10} L${cx + 8} ${hy - hr - 10} L${cx + 8} ${hy - hr - 22}" stroke="${c.detail}" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    case 'glowing-eyes': return `<circle cx="${cx - 8}" cy="${hy - 1}" r="3.4" fill="${glow}"/><circle cx="${cx + 8}" cy="${hy - 1}" r="3.4" fill="${glow}"/>`;
    case 'big-eyes': return `<path d="M${cx - 17} ${hy - 8} Q${cx - 6} ${hy - 10} ${cx - 3} ${hy + 4} Q${cx - 14} ${hy + 6} ${cx - 17} ${hy - 8} Z M${cx + 17} ${hy - 8} Q${cx + 6} ${hy - 10} ${cx + 3} ${hy + 4} Q${cx + 14} ${hy + 6} ${cx + 17} ${hy - 8} Z" fill="${c.eye}"/>`;
    case 'visor': return `<rect x="${cx - hr + 2}" y="${hy - 6}" width="${2 * hr - 4}" height="9" rx="4" fill="${c.ink ? LIGHT : '#e0443a'}"/>`;
    case 'goggles': return `<circle cx="${cx - 8}" cy="${hy - 3}" r="6" fill="${c.ink ? INK2 : '#ffd166'}" stroke="${c.ink ? LIGHT : '#333'}" stroke-width="2"/><circle cx="${cx + 8}" cy="${hy - 3}" r="6" fill="${c.ink ? INK2 : '#ffd166'}" stroke="${c.ink ? LIGHT : '#333'}" stroke-width="2"/>`;
    case 'glasses': return `<rect x="${cx - 15}" y="${hy - 5}" width="12" height="8" rx="3" fill="${c.ink ? LIGHT : '#1e1e24'}"/><rect x="${cx + 3}" y="${hy - 5}" width="12" height="8" rx="3" fill="${c.ink ? LIGHT : '#1e1e24'}"/><line x1="${cx - 3}" y1="${hy - 2}" x2="${cx + 3}" y2="${hy - 2}" stroke="${c.ink ? LIGHT : '#1e1e24'}" stroke-width="2"/>`;
    case 'monocle': return `<circle cx="${cx + 8}" cy="${hy - 2}" r="6" fill="none" stroke="${c.ink ? LIGHT : '#d8b24a'}" stroke-width="2.4"/>`;
    case 'eyepatch': return `<path d="M${cx - hr} ${hy - 8} L${cx + hr} ${hy - 12}" stroke="${c.ink ? INK2 : '#111'}" stroke-width="2.5"/><ellipse cx="${cx - 8}" cy="${hy - 2}" rx="6.5" ry="5.5" fill="${c.ink ? LIGHT : '#111'}"/>`;
    case 'scope': return `<circle cx="${cx + 8}" cy="${hy - 2}" r="5.5" fill="${c.ink ? LIGHT : '#e0443a'}"/><path d="M${cx + 13} ${hy - 2} L${cx + hr + 6} ${hy - 6}" stroke="${c.ink ? LIGHT : '#888'}" stroke-width="3"/>`;
    case 'beard': return `<path d="M${cx - hr + 4} ${hy + 4} Q${cx} ${hy + hr + 14} ${cx + hr - 4} ${hy + 4} Q${cx} ${hy + 12} ${cx - hr + 4} ${hy + 4} Z" fill="${c.hair}"/>`;
    case 'pointy-ears': return `<path d="M${cx - hr + 2} ${hy - 4} L${cx - hr - 10} ${hy - 16} L${cx - hr + 4} ${hy + 4} Z M${cx + hr - 2} ${hy - 4} L${cx + hr + 10} ${hy - 16} L${cx + hr - 4} ${hy + 4} Z" fill="${head === 'bare' ? c.skin : c.main}"/>`;
    case 'fins': return `<path d="M${cx} ${hy - hr - 2} L${cx + 8} ${hy - hr - 22} L${cx + 14} ${hy - hr + 2} Z M${g.sr + 6} ${shy + 20} L${g.sr + 26} ${shy + 6} L${g.sr + 14} ${shy + 32} Z" fill="${c.main}"/>`;
    case 'forehead-gem': return `<path d="M${cx} ${hy - 16} L${cx + 5} ${hy - 11} L${cx} ${hy - 6} L${cx - 5} ${hy - 11} Z" fill="${c.ink ? LIGHT : GLOW}"/>`;
    case 'tiara': return `<path d="M${cx - 14} ${hy - 12} Q${cx} ${hy - 18} ${cx + 14} ${hy - 12} L${cx} ${hy - 22} Z" fill="${c.ink ? LIGHT : '#e8c045'}"/>`;
    case 'skull-face': return `<circle cx="${cx - 7}" cy="${hy - 2}" r="4.5" fill="${c.ink ? LIGHT : '#151515'}"/><circle cx="${cx + 7}" cy="${hy - 2}" r="4.5" fill="${c.ink ? LIGHT : '#151515'}"/><path d="M${cx - 6} ${hy + 10} L${cx + 6} ${hy + 10}" stroke="${c.ink ? LIGHT : '#151515'}" stroke-width="2" stroke-dasharray="2 2"/>`;
    case 'metal-face': return `<path d="M${cx - 13} ${hy - 10} L${cx + 13} ${hy - 10} L${cx + 11} ${hy + 14} Q${cx} ${hy + 20} ${cx - 11} ${hy + 14} Z" fill="${c.ink ? INK2 : METAL}"/>`;
    case 'half-face': return `<path d="M${cx} ${hy - hr} A${hr} ${hr} 0 0 1 ${cx} ${hy + hr} Z" fill="${c.ink ? INK2 : '#8f3d3d'}"/>`;
    case 'screen-face': return `<rect x="${cx - 14}" y="${shy + 10}" width="28" height="22" rx="4" fill="${c.ink ? LIGHT : '#bfe8ff'}"/><circle cx="${cx - 5}" cy="${shy + 19}" r="2" fill="${c.ink ? INK : '#1e1e24'}"/><circle cx="${cx + 5}" cy="${shy + 19}" r="2" fill="${c.ink ? INK : '#1e1e24'}"/>`;
    case 'big-head': return `<circle cx="${cx}" cy="${hy - 10}" r="${hr + 10}" fill="${c.skin}"/>`;
    case 'big-grin': return `<path d="M${cx - 13} ${hy + 6} Q${cx} ${hy + 20} ${cx + 13} ${hy + 6} Z" fill="${c.ink ? LIGHT : '#fff'}"/>`;
    case 'tongue': return `<path d="M${cx - 15} ${hy + 6} Q${cx} ${hy + 22} ${cx + 15} ${hy + 6} Z" fill="${c.ink ? LIGHT : '#fff'}"/><path d="M${cx - 2} ${hy + 12} Q${cx + 4} ${hy + 40} ${cx + 16} ${hy + 34}" stroke="${c.ink ? INK2 : '#d94b6a'}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    case 'beak': return `<path d="M${cx + 8} ${hy + 2} L${cx + hr + 14} ${hy + 6} L${cx + 8} ${hy + 12} Z" fill="${c.ink ? INK : '#f2a93b'}"/>`;
    case 'streak': return `<path d="M${cx - 6} ${hy - hr - 2} Q${cx - 2} ${hy - 8} ${cx - 14} ${hy + 2}" stroke="${c.ink ? LIGHT : '#f6f3ea'}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    case 'markings': return `<path d="M${cx - 18} ${shy + 14} Q${cx - 6} ${shy + 24} ${cx - 16} ${shy + 40} M${cx + 18} ${shy + 14} Q${cx + 6} ${shy + 24} ${cx + 16} ${shy + 40}" stroke="${c.ink ? INK2 : '#9b2d2d'}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    case 'cloak-collar': return `<path d="M${cx - g.sw / 2 - 2} ${shy + 2} L${cx - g.sw / 2 + 4} ${hy - 4} L${cx - 12} ${shy - 2} Z M${cx + g.sw / 2 + 2} ${shy + 2} L${cx + g.sw / 2 - 4} ${hy - 4} L${cx + 12} ${shy - 2} Z" fill="${c.cape}"/>`;
    case 'scarf': return `<path d="M${cx - 16} ${shy - 4} Q${cx} ${shy + 6} ${cx + 16} ${shy - 4} L${cx + 18} ${shy + 4} Q${cx} ${shy + 14} ${cx - 18} ${shy + 4} Z M${cx + 8} ${shy + 6} L${cx + 14} ${shy + 34} L${cx + 4} ${shy + 32} Z" fill="${c.detail}"/>`;
    case 'belt-pouches': return [-1, 1].map(s => `<rect x="${cx + s * (g.hw / 2 - 6) - 5}" y="${wy - 8}" width="10" height="12" rx="3" fill="${c.ink ? INK2 : '#c9a227'}"/>`).join('');
    case 'chest-light': return `<circle cx="${cx}" cy="${shy + 22}" r="7" fill="${c.ink ? LIGHT : '#bff3ff'}"/>`;
    case 'skull-chest': return `<path d="M${cx - 12} ${shy + 14} Q${cx} ${shy + 2} ${cx + 12} ${shy + 14} L${cx + 9} ${shy + 30} L${cx - 9} ${shy + 30} Z" fill="${c.ink ? LIGHT : '#f2f2f2'}"/><circle cx="${cx - 5}" cy="${shy + 17}" r="3" fill="${c.ink ? INK : c.main}"/><circle cx="${cx + 5}" cy="${shy + 17}" r="3" fill="${c.ink ? INK : c.main}"/>`;
    case 'jetpack': return [-1, 1].map(s => `<rect x="${cx + s * (g.sw / 2 + 2) - 6}" y="${shy + 10}" width="12" height="28" rx="5" fill="${c.ink ? INK2 : METAL}"/><path d="M${cx + s * (g.sw / 2 + 2) - 5} ${shy + 40} L${cx + s * (g.sw / 2 + 2)} ${shy + 56} L${cx + s * (g.sw / 2 + 2) + 5} ${shy + 40} Z" fill="${c.ink ? INK2 : FIRE}"/>`).join('');
    case 'shoulder-cannon': return `<rect x="${g.sr - 2}" y="${shy - 24}" width="12" height="16" rx="3" fill="${c.ink ? INK : METAL}"/><rect x="${g.sr - 4}" y="${shy - 34}" width="34" height="10" rx="4" fill="${c.ink ? INK : METAL}"/>`;
    case 'mech-arm': return '';   // izriše roka (opts.mech)
    case 'stretch-arm': return '';   // izriše roka (opts.stretch)
    case 'gauntlet': return `<circle cx="${g.hl.x}" cy="${g.hl.y}" r="${g.arm * 0.8}" fill="${c.ink ? INK : '#e3b341'}"/>` + (c.ink ? '' : [0, 1, 2, 3, 4].map(i => `<circle cx="${r1(g.hl.x - 8 + i * 4)}" cy="${g.hl.y - 4}" r="1.8" fill="${['#e23d3d', '#3d7ee2', '#f2d43d', '#45c45a', '#a34ee2'][i]}"/>`).join(''));
    case 'energy-hands': return [g.hl, g.hrt].map(h => `<circle cx="${h.x}" cy="${h.y}" r="${g.arm * 0.95 + 4}" fill="${c.ink ? INK2 : GLOW}" opacity="${c.ink ? 1 : 0.7}"/>`).join('');
    case 'bracelets': return [g.hl, g.hrt].map((h, k) => `<rect x="${h.x - g.arm / 2 - 1}" y="${h.y - 20}" width="${g.arm + 2}" height="6" rx="2" fill="${c.ink ? INK2 : '#e3c04f'}" transform="rotate(${k ? -ARM_ROT : ARM_ROT} ${h.x} ${h.y - 17})"/>`).join('');
    case 'quiver': return `<rect x="${g.cx + 10}" y="${shy - 18}" width="12" height="44" rx="4" fill="${c.ink ? INK2 : '#6b4a2b'}" transform="rotate(24 ${g.cx + 16} ${shy + 4})"/><path d="M${g.cx + 18} ${shy - 18} L${g.cx + 24} ${shy - 30} M${g.cx + 24} ${shy - 16} L${g.cx + 31} ${shy - 27}" stroke="${c.ink ? INK2 : '#ddd'}" stroke-width="2.5" stroke-linecap="round"/>`;
    case 'sparks': return `<path d="M${g.cx - g.sw / 2 - 18} ${shy + 10} L${g.cx - g.sw / 2 - 8} ${shy + 22} L${g.cx - g.sw / 2 - 16} ${shy + 26} L${g.cx - g.sw / 2 - 4} ${shy + 40} M${g.cx + g.sw / 2 + 18} ${shy + 50} L${g.cx + g.sw / 2 + 8} ${shy + 62} L${g.cx + g.sw / 2 + 16} ${shy + 66} L${g.cx + g.sw / 2 + 4} ${shy + 80}" stroke="${c.ink ? INK2 : GLOW}" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    case 'flames': return [g.hl, g.hrt].map(h => `<path d="M${h.x - 8} ${h.y + 4} Q${h.x - 10} ${h.y - 16} ${h.x} ${h.y - 26} Q${h.x + 2} ${h.y - 12} ${h.x + 8} ${h.y - 18} Q${h.x + 12} ${h.y - 2} ${h.x + 8} ${h.y + 4} Z" fill="${c.ink ? INK2 : FIRE}"/>`).join('');
    case 'rocks': return [[-14, 108], [10, 120], [-4, 140], [16, 150], [-16, 158]].map(([dx, y]) => `<path d="M${cx + dx - 6} ${y} L${cx + dx} ${y - 6} L${cx + dx + 7} ${y - 1} L${cx + dx + 4} ${y + 6} L${cx + dx - 4} ${y + 6} Z" fill="${c.ink ? INK2 : 'rgba(0,0,0,.22)'}"/>`).join('');
    case 'branches': return `<path d="M${cx - 10} ${hy - hr} Q${cx - 18} ${hy - hr - 20} ${cx - 30} ${hy - hr - 24} M${cx + 8} ${hy - hr} Q${cx + 14} ${hy - hr - 22} ${cx + 28} ${hy - hr - 28} M${cx + 18} ${hy - hr - 14} L${cx + 30} ${hy - hr - 10}" stroke="${c.ink ? INK : '#6b4a2b'}" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="${cx - 30}" cy="${hy - hr - 24}" r="5" fill="${c.ink ? INK : '#5aa05a'}"/><circle cx="${cx + 28}" cy="${hy - hr - 28}" r="5" fill="${c.ink ? INK : '#5aa05a'}"/>`;
    case 'robe': return `<path d="M${cx - g.hw / 2 - 2} ${wy - 6} L${cx + g.hw / 2 + 2} ${wy - 6} L${cx + g.hw / 2 + 18} ${g.fy - 8} L${cx - g.hw / 2 - 18} ${g.fy - 8} Z" fill="${c.ink ? INK : c.main}" stroke="${c.ink ? INK : c.main}" stroke-width="4" stroke-linejoin="round"/>`;
    case 'trench-coat': return `<path d="M${cx - g.hw / 2 - 2} ${wy - 10} L${cx + g.hw / 2 + 2} ${wy - 10} L${cx + g.hw / 2 + 14} ${wy + 66} L${cx + 4} ${wy + 66} L${cx} ${wy + 10} L${cx - 4} ${wy + 66} L${cx - g.hw / 2 - 14} ${wy + 66} Z" fill="${c.ink ? INK : '#6a5440'}" stroke="${c.ink ? INK : '#6a5440'}" stroke-width="4" stroke-linejoin="round"/>`;
    case 'skirt': return `<path d="M${cx - g.hw / 2 - 1} ${wy - 4} L${cx + g.hw / 2 + 1} ${wy - 4} L${cx + g.hw / 2 + 12} ${wy + 28} L${cx - g.hw / 2 - 12} ${wy + 28} Z" fill="${c.ink ? INK : c.sec}" stroke="${c.ink ? INK : c.sec}" stroke-width="4" stroke-linejoin="round"/>`;
    case 'wheelchair': return `<circle cx="${cx + 4}" cy="${g.fy - 26}" r="30" fill="none" stroke="${c.ink ? INK2 : '#5b6270'}" stroke-width="6"/><path d="M${cx - 40} ${g.fy - 70} L${cx - 34} ${g.fy - 10}" stroke="${c.ink ? INK2 : '#5b6270'}" stroke-width="6" stroke-linecap="round"/>`;
    case 'tentacles': return [-1, 1].map(s => `<path d="M${cx + s * 10} ${wy - 4} Q${cx + s * 70} ${wy - 30} ${cx + s * 62} ${wy - 90} M${cx + s * 12} ${wy} Q${cx + s * 80} ${wy + 20} ${cx + s * 86} ${wy + 70}" stroke="${c.ink ? INK : METAL}" stroke-width="8" fill="none" stroke-linecap="round"/>`).join('');
    case 'cables': return `<path d="M${cx - 10} ${hy + 10} Q${cx - 26} ${shy + 10} ${cx - 16} ${shy + 30} M${cx + 10} ${hy + 10} Q${cx + 26} ${shy + 10} ${cx + 16} ${shy + 30}" stroke="${c.ink ? INK2 : '#5b6270'}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    case 'spikes': return Array.from({ length: 5 }, (_, i) => { const x = cx - g.sw / 2 + 6 + i * (g.sw - 12) / 4; return `<path d="M${r1(x - 5)} ${shy} L${r1(x)} ${shy - 16} L${r1(x + 5)} ${shy} Z" fill="${c.ink ? INK : '#e8e2d2'}"/>`; }).join('');
    case 'sand': return `<path d="M${cx - g.hw / 2 - 12} ${g.fy} Q${cx} ${g.fy - 26} ${cx + g.hw / 2 + 12} ${g.fy} Z" fill="${c.ink ? INK2 : '#d9b77a'}"/>`;
    case 'drips': return [-14, 4, 18].map(dx => `<path d="M${cx + dx - 4} ${wy} Q${cx + dx} ${wy + 26} ${cx + dx + 4} ${wy}" fill="${c.ink ? INK : c.main}"/>`).join('');
    case 'glider': return `<path d="M${cx - 60} ${g.fy + 6} L${cx + 60} ${g.fy + 6} L${cx + 40} ${g.fy + 16} L${cx - 40} ${g.fy + 16} Z" fill="${c.ink ? INK2 : '#4a5a3a'}"/>`;
    case 'ankle-wings': return [-1, 1].map(s => `<path d="M${cx + s * g.hw / 2} ${g.fy - 14} L${cx + s * (g.hw / 2 + 16)} ${g.fy - 26} L${cx + s * (g.hw / 2 + 12)} ${g.fy - 12} Z" fill="${c.ink ? INK : '#f2f2f2'}"/>`).join('');
    case 'bubble': return `<circle cx="${cx}" cy="150" r="124" fill="${c.ink ? INK2 : '#9ad0ff'}" opacity="${c.ink ? 0.35 : 0.22}"/>`;
    case 'glitch': return `<rect x="${cx - g.sw / 2 - 16}" y="${shy + 20}" width="22" height="6" fill="${c.ink ? INK2 : '#cfd6e0'}" opacity="0.8"/><rect x="${cx + g.sw / 2 - 2}" y="${shy + 54}" width="24" height="6" fill="${c.ink ? INK2 : '#cfd6e0'}" opacity="0.8"/><rect x="${cx - g.hw / 2 - 20}" y="${wy + 30}" width="16" height="5" fill="${c.ink ? INK2 : '#cfd6e0'}" opacity="0.8"/>`;
    case 'cards': return `<rect x="${g.hrt.x + 4}" y="${g.hrt.y - 20}" width="12" height="17" rx="2" fill="${c.ink ? LIGHT : '#ff5fa2'}" transform="rotate(20 ${g.hrt.x + 10} ${g.hrt.y - 12})"/>`;
    case 'robot': return `<path d="M${cx - 10} ${shy + 8} L${cx - 10} ${shy + 44} M${cx + 10} ${shy + 8} L${cx + 10} ${shy + 44} M${cx - g.sw / 2 + 6} ${shy + 30} L${cx + g.sw / 2 - 6} ${shy + 30}" stroke="${c.ink ? INK2 : 'rgba(0,0,0,.25)'}" stroke-width="2.5"/>`;
    default: return '';
  }
}

/* ------------------------------------------------------------------ simbol */

/** Preprosta oblika za znane simbole iz hints.js; sicer kratka oznaka (do 2 znaka) v krogu. */
function symbolSvg(text, x, y, col) {
  const t = String(text || '').toLowerCase();
  const fg = col;
  const shape = {
    strela: `<path d="M${x + 2} ${y - 10} L${x - 6} ${y + 1} L${x} ${y + 1} L${x - 3} ${y + 10} L${x + 6} ${y - 2} L${x} ${y - 2} Z" fill="${fg}"/>`,
    zvezda: star(x, y, 10, 4.2, fg),
    'rdeča zvezda': star(x, y, 10, 4.2, fg),
    lobanja: `<path d="M${x - 8} ${y - 1} Q${x - 8} ${y - 11} ${x} ${y - 11} Q${x + 8} ${y - 11} ${x + 8} ${y - 1} L${x + 5} ${y + 3} L${x + 5} ${y + 8} L${x - 5} ${y + 8} L${x - 5} ${y + 3} Z" fill="${fg}"/>`,
    pajek: `<ellipse cx="${x}" cy="${y}" rx="3.5" ry="6" fill="${fg}"/><path d="M${x - 3} ${y - 3} L${x - 10} ${y - 9} M${x - 3} ${y} L${x - 11} ${y - 1} M${x - 3} ${y + 2} L${x - 10} ${y + 7} M${x + 3} ${y - 3} L${x + 10} ${y - 9} M${x + 3} ${y} L${x + 11} ${y - 1} M${x + 3} ${y + 2} L${x + 10} ${y + 7}" stroke="${fg}" stroke-width="1.6" stroke-linecap="round"/>`,
    ptica: `<path d="M${x - 11} ${y - 3} Q${x - 5} ${y - 7} ${x} ${y + 2} Q${x + 5} ${y - 7} ${x + 11} ${y - 3} Q${x + 4} ${y - 2} ${x} ${y + 7} Q${x - 4} ${y - 2} ${x - 11} ${y - 3} Z" fill="${fg}"/>`,
    netopir: `<path d="M${x - 12} ${y - 3} Q${x - 6} ${y - 5} ${x - 3} ${y - 7} L${x - 2} ${y - 3} L${x + 2} ${y - 3} L${x + 3} ${y - 7} Q${x + 6} ${y - 5} ${x + 12} ${y - 3} Q${x + 8} ${y + 1} ${x + 8} ${y + 5} Q${x + 4} ${y + 2} ${x} ${y + 7} Q${x - 4} ${y + 2} ${x - 8} ${y + 5} Q${x - 8} ${y + 1} ${x - 12} ${y - 3} Z" fill="${fg}"/>`,
    'tarča': `<circle cx="${x}" cy="${y}" r="9" fill="none" stroke="${fg}" stroke-width="2.4"/><circle cx="${x}" cy="${y}" r="4" fill="${fg}"/>`,
    polmesec: `<path d="M${x + 4} ${y - 9} A9 9 0 1 0 ${x + 4} ${y + 9} A7 7 0 1 1 ${x + 4} ${y - 9} Z" fill="${fg}"/>`,
    oko: `<path d="M${x - 10} ${y} Q${x} ${y - 9} ${x + 10} ${y} Q${x} ${y + 9} ${x - 10} ${y} Z" fill="none" stroke="${fg}" stroke-width="2"/><circle cx="${x}" cy="${y}" r="3.2" fill="${fg}"/>`,
    krog: `<circle cx="${x}" cy="${y}" r="8" fill="none" stroke="${fg}" stroke-width="3"/>`,
    reaktor: `<circle cx="${x}" cy="${y}" r="8" fill="${fg}"/><circle cx="${x}" cy="${y}" r="3.5" fill="#ffffff" opacity="0.8"/>`,
    svetilka: `<circle cx="${x}" cy="${y - 1}" r="7" fill="none" stroke="${fg}" stroke-width="3"/><path d="M${x - 9} ${y + 8} L${x + 9} ${y + 8} M${x - 9} ${y - 10} L${x + 9} ${y - 10}" stroke="${fg}" stroke-width="2.5"/>`,
    kladivo: `<rect x="${x - 1.5}" y="${y - 3}" width="3" height="13" fill="${fg}"/><rect x="${x - 8}" y="${y - 10}" width="16" height="8" rx="1.5" fill="${fg}"/>`,
    'peščena ura': `<path d="M${x - 7} ${y - 9} L${x + 7} ${y - 9} L${x} ${y} L${x + 7} ${y + 9} L${x - 7} ${y + 9} L${x} ${y} Z" fill="${fg}"/>`,
    kamen: `<path d="M${x} ${y - 9} L${x + 8} ${y - 1} L${x} ${y + 9} L${x - 8} ${y - 1} Z" fill="${fg}"/>`,
    'rdeč kamen': `<path d="M${x} ${y - 9} L${x + 8} ${y - 1} L${x} ${y + 9} L${x - 8} ${y - 1} Z" fill="${fg}"/>`,
    vprašaj: `<text x="${x}" y="${y + 6}" text-anchor="middle" font-size="18" font-weight="900" fill="${fg}">?</text>`,
    kovanec: `<circle cx="${x}" cy="${y}" r="8" fill="${fg}"/><path d="M${x} ${y - 8} L${x} ${y + 8}" stroke="#000" stroke-width="1.5" opacity="0.5"/>`,
    rogovi: `<path d="M${x - 9} ${y + 6} Q${x - 12} ${y - 6} ${x - 4} ${y - 10} Q${x - 6} ${y - 2} ${x - 2} ${y + 6} Z M${x + 9} ${y + 6} Q${x + 12} ${y - 6} ${x + 4} ${y - 10} Q${x + 6} ${y - 2} ${x + 2} ${y + 6} Z" fill="${fg}"/>`,
    rog: `<path d="M${x - 4} ${y + 8} Q${x - 2} ${y - 6} ${x + 6} ${y - 10} Q${x + 2} ${y} ${x + 4} ${y + 8} Z" fill="${fg}"/>`,
    orel: `<path d="M${x - 12} ${y - 6} L${x - 3} ${y - 2} L${x} ${y - 8} L${x + 3} ${y - 2} L${x + 12} ${y - 6} L${x + 4} ${y + 4} L${x} ${y + 9} L${x - 4} ${y + 4} Z" fill="${fg}"/>`,
    zmaj: `<path d="M${x - 9} ${y + 6} Q${x - 11} ${y - 4} ${x - 2} ${y - 4} Q${x + 6} ${y - 4} ${x + 4} ${y - 10} Q${x + 12} ${y - 4} ${x + 6} ${y + 2} Q${x} ${y + 4} ${x + 2} ${y + 9} Q${x - 4} ${y + 4} ${x - 9} ${y + 6} Z" fill="${fg}"/>`,
    mravlja: `<circle cx="${x - 6}" cy="${y}" r="3.2" fill="${fg}"/><circle cx="${x}" cy="${y}" r="2.6" fill="${fg}"/><ellipse cx="${x + 7}" cy="${y}" rx="4.2" ry="3.4" fill="${fg}"/><path d="M${x - 8} ${y - 3} L${x - 11} ${y - 9} M${x - 4} ${y - 3} L${x - 4} ${y - 9}" stroke="${fg}" stroke-width="1.3"/>`,
    'zlata čelada': `<path d="M${x - 8} ${y + 7} Q${x - 9} ${y - 9} ${x} ${y - 9} Q${x + 9} ${y - 9} ${x + 8} ${y + 7} Z" fill="${fg}"/>`,
    rep: `<path d="M${x - 8} ${y + 6} Q${x + 10} ${y + 6} ${x + 6} ${y - 4} Q${x + 2} ${y - 10} ${x - 4} ${y - 6}" stroke="${fg}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
    zastava: `<path d="M${x - 7} ${y + 9} L${x - 7} ${y - 9} L${x + 8} ${y - 5} L${x - 7} ${y}" stroke="${fg}" stroke-width="2.4" fill="${fg}" stroke-linejoin="round"/>`,
    roka: `<path d="M${x - 6} ${y + 9} L${x - 6} ${y - 2} L${x - 3} ${y - 9} L${x - 1} ${y - 2} L${x + 2} ${y - 10} L${x + 3} ${y - 2} L${x + 6} ${y - 7} L${x + 6} ${y + 9} Z" fill="${fg}"/>`,
  };
  if (shape[t]) return shape[t];
  // črke in številke: 'črka X', 'črki DD', 'številka 4', '4', 'X'
  const label = t.replace(/^(črka|črki|številka)\s+/, '').toUpperCase().slice(0, 2);
  return `<text x="${x}" y="${y + 6}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="${label.length > 1 ? 13 : 17}" font-weight="900" fill="${fg}">${esc(label)}</text>`;
}

function star(x, y, R, r, fill) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R;
    pts.push(`${r1(x + rr * Math.cos(a))},${r1(y + rr * Math.sin(a))}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}"/>`;
}

/* ------------------------------------------------------------------ javno */

/**
 * SVG silhuete. Deterministično: isti vhod → isti niz.
 * @param {{build:string, head:string, cape:string, wings:string, tail:string, prop:string, hair:string, extras:string[]}} sil
 * @param {string[]|null} palette barve kostuma (uporabijo se od stopnje 1)
 * @param {number} stage 0–3
 * @param {{symbol?:string|null, label?:string, id?:string}} [o]
 */
export function svgFor(sil, palette, stage = 0, o = {}) {
  const st = Math.max(0, Math.min(3, stage | 0));
  const g = geometry(sil.build);
  const c = colors(palette, st);
  const ex = new Set(sil.extras || []);
  const uid = String(o.id || 'sil').replace(/[^a-z0-9-]/gi, '');
  const back = [capeSvg(sil.cape, g, c), wingsSvg(sil.wings, g, c), tailSvg(sil.tail, g, c), hairBack(sil.hair, sil.head, g, c)];
  const behindFront = ['dual-swords', 'quiver'].includes(sil.prop) ? propSvg(sil.prop, g, c) : '';
  const lower = ['robe', 'trench-coat', 'skirt'].filter(k => ex.has(k)).map(k => extraSvg(k, g, c, sil.head)).join('');
  const body = [
    ex.has('wheelchair') ? extraSvg('wheelchair', g, c, sil.head) : '',
    ex.has('bubble') ? extraSvg('bubble', g, c, sil.head) : '',
    ex.has('tentacles') ? extraSvg('tentacles', g, c, sil.head) : '',
    ex.has('jetpack') ? extraSvg('jetpack', g, c, sil.head) : '',
    behindFront,
    legsSvg(g, c),
    lower,
    torsoSvg(g, c),
    armSvg(g, c, -1, { stretch: false }),
    armSvg(g, c, 1, { mech: ex.has('mech-arm'), stretch: ex.has('stretch-arm') }),
    sil.prop === 'board' ? propSvg('board', g, c) : '',
  ];
  const headPart = [
    ex.has('big-head') ? extraSvg('big-head', g, c, sil.head) : '',
    headSvg(ex.has('big-head') ? 'bare' : sil.head, g, c, ex.has('big-eyes')),
    hairFront(sil.hair, sil.head, g, c),
  ];
  const skip = new Set(['wheelchair', 'bubble', 'tentacles', 'jetpack', 'robe', 'trench-coat', 'skirt', 'big-head', 'mech-arm', 'stretch-arm']);
  const front = [...ex].filter(k => !skip.has(k)).sort().map(k => extraSvg(k, g, c, sil.head)).join('');
  const prop = ['dual-swords', 'board', 'quiver'].includes(sil.prop) ? '' : propSvg(sil.prop, g, c);
  let sym = '';
  if (st >= 2 && o.symbol) {
    const y = g.chest.y + 6;
    sym = `<circle cx="${g.cx}" cy="${y}" r="15" fill="${palette?.[1] || '#fff'}" stroke="#ffffff" stroke-width="2"/>` + symbolSvg(o.symbol, g.cx, y, palette?.[0] || '#111');
  }
  const scale = g.s !== 1 ? ` transform="translate(100 276) scale(${g.s}) translate(-100 -276)"` : '';
  const label = o.label || `Silhueta neznanega lika (${['obris', 'barve kostuma', 'barve in simbol', 'barve, simbol in univerzum'][st]})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300" role="img" aria-label="${esc(label)}" class="hd-silsvg hd-silsvg--s${st}">`
    + `<defs><filter id="hdsh-${uid}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity="0.28"/></filter></defs>`
    + `<ellipse cx="100" cy="279" rx="62" ry="9" fill="#000" opacity="0.16"/>`
    + `<g filter="url(#hdsh-${uid})" stroke-linecap="round"${scale}>${back.join('')}${body.join('')}${headPart.join('')}${front}${prop}${sym}</g></svg>`;
}

/** Vse barve (#rrggbb, male črke), ki se pojavijo v SVG (test: na stopnji 0 ni barve iz palete). */
export function colorsIn(svg) {
  return [...new Set((svg.match(/#[0-9a-f]{6}\b/gi) || []).map(x => x.toLowerCase()))];
}
