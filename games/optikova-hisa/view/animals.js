/* OPTIKOVA HIŠA — animals.js: silhuete živali na 100 × 100. Ista risba je na tipkah sefa (UV) in na slikah (preteklost). */
const el = (c, x, y, rx, ry, a = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); c.fill(); };
const poly = (c, ...p) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
const path = (c, d) => c.fill(new Path2D(d));
const line = (c, w, d) => { c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D(d)); };
const cut = (c, f) => { c.save(); c.globalCompositeOperation = 'destination-out'; c.shadowBlur = 0; f(); c.restore(); };

const DRAW = {
  macka(c) {
    line(c, 8, 'M68 84 C94 84 92 58 80 52');
    path(c, 'M30 92 C26 66 36 54 50 54 C64 54 76 66 72 92 Z'); el(c, 50, 38, 21, 18);
    poly(c, 30, 34, 31, 8, 48, 24); poly(c, 70, 34, 69, 8, 52, 24);
    cut(c, () => { el(c, 42, 37, 3, 5); el(c, 58, 37, 3, 5); poly(c, 47, 45, 53, 45, 50, 49); });
  },
  riba(c) {
    path(c, 'M6 50 C22 20 58 20 74 50 C58 80 22 80 6 50 Z'); poly(c, 66, 50, 95, 26, 88, 50, 95, 74);
    poly(c, 34, 30, 48, 12, 58, 34);
    cut(c, () => { el(c, 23, 45, 4.5, 4.5); line(c, 3.5, 'M36 34 C43 45 43 56 36 66'); });
  },
  metulj(c) {
    el(c, 27, 34, 21, 24, -0.5); el(c, 73, 34, 21, 24, 0.5); el(c, 32, 70, 15, 18, 0.5); el(c, 68, 70, 15, 18, -0.5);
    cut(c, () => { line(c, 13, 'M50 22 L50 86'); el(c, 25, 33, 7, 8); el(c, 75, 33, 7, 8); el(c, 31, 71, 4.5, 5); el(c, 69, 71, 4.5, 5); });
    el(c, 50, 54, 4, 30); line(c, 3, 'M50 26 C47 14 40 9 34 8 M50 26 C53 14 60 9 66 8');
  },
  polz(c) {
    path(c, 'M6 88 C10 78 22 76 34 76 L70 76 C76 66 74 54 80 48 C90 42 97 52 92 62 C88 76 86 88 74 88 Z');
    line(c, 3.5, 'M82 50 L78 32 M89 50 L95 33'); el(c, 78, 30, 3.5, 3.5); el(c, 95, 31, 3.5, 3.5); el(c, 42, 50, 29, 29);
    cut(c, () => line(c, 4.5, 'M42 50 C42 44 51 44 51 52 C51 63 33 63 32 50 C31 35 53 30 60 45'));
  },
  zelva(c) {
    path(c, 'M14 66 C14 34 34 24 48 24 C62 24 80 36 80 66 Z'); el(c, 88, 52, 10, 8.5); poly(c, 74, 66, 80, 52, 90, 58, 84, 66);
    path(c, 'M18 66 L36 66 L34 84 L20 84 Z M58 66 L76 66 L75 84 L61 84 Z'); poly(c, 14, 60, 3, 70, 16, 68);
    cut(c, () => { line(c, 3.5, 'M14 65 L80 65 M36 63 L30 46 L40 34 L56 34 L66 46 L60 63 M30 46 L18 50 M66 46 L77 50'); el(c, 91, 50, 2, 2); });
  },
  zajec(c) {
    el(c, 38, 24, 7.5, 24, -0.14); el(c, 60, 24, 7.5, 24, 0.2); el(c, 49, 52, 18, 16); el(c, 47, 78, 25, 19); el(c, 75, 80, 8, 8);
    cut(c, () => { el(c, 38, 23, 2.6, 16, -0.14); el(c, 60, 23, 2.6, 16, 0.2); el(c, 42, 50, 2.8, 3.6); el(c, 56, 50, 2.8, 3.6); });
  },
  slon(c) {
    path(c, 'M34 88 L34 44 C44 24 78 26 88 44 C92 54 91 70 91 88 L76 88 L76 70 L52 70 L52 88 Z'); el(c, 32, 40, 21, 20);
    line(c, 9, 'M15 44 C10 60 14 74 8 86'); line(c, 3.5, 'M91 50 C97 56 96 64 95 70'); poly(c, 20, 56, 30, 58, 14, 70);
    cut(c, () => { line(c, 3.5, 'M36 24 C54 26 54 54 40 58 C35 52 33 48 33 42'); el(c, 21, 36, 2.6, 2.6); });
  },
  zirafa(c) {
    path(c, 'M34 94 L36 62 L36 52 L30 20 L42 18 L52 48 L74 54 C82 58 82 66 80 94 L73 94 L71 72 L45 72 L42 94 Z');
    path(c, 'M42 10 L42 26 L20 30 C14 30 13 24 17 21 Z'); line(c, 3, 'M34 14 L32 4 M40 12 L40 3'); line(c, 3, 'M80 58 C88 64 86 72 87 78');
    cut(c, () => { el(c, 40, 34, 3, 4); el(c, 44, 48, 3.4, 3.4); el(c, 55, 58, 4, 4); el(c, 67, 61, 4, 4); el(c, 45, 62, 3, 3); el(c, 33, 19, 2, 2); });
  },
  raca(c) {
    path(c, 'M22 56 C36 52 40 60 54 56 C70 50 84 48 95 38 C96 66 82 84 54 84 C28 84 16 74 22 56 Z'); el(c, 32, 34, 16, 15);
    path(c, 'M24 42 L42 44 L44 62 L22 62 Z'); path(c, 'M20 30 C10 32 2 36 2 41 C8 45 18 43 22 40 Z');
    cut(c, () => { el(c, 28, 30, 3, 3); line(c, 3.5, 'M50 66 C60 74 74 70 80 60'); });
  },
  pajek(c) {
    line(c, 4.5, 'M44 48 L24 32 L12 42 M44 54 L20 52 L6 64 M46 60 L24 68 L16 86 M46 44 L34 20 L20 14 M56 48 L76 32 L88 42 M56 54 L80 52 L94 64 M54 60 L76 68 L84 86 M54 44 L66 20 L80 14');
    el(c, 50, 64, 17, 20); el(c, 50, 40, 11, 10);
    cut(c, () => { el(c, 46, 38, 2.3, 2.3); el(c, 54, 38, 2.3, 2.3); poly(c, 44, 56, 56, 56, 50, 64); poly(c, 50, 64, 56, 73, 44, 73); });
  },
  kaca(c) {
    line(c, 12, 'M14 88 L62 88 C88 88 88 62 62 62 L40 62 C16 62 18 36 40 36 L60 36'); el(c, 68, 30, 16, 12, -0.25);
    line(c, 2.8, 'M83 26 L92 22 M92 22 L97 24 M92 22 L95 16');
    cut(c, () => { el(c, 71, 26, 2.8, 2.8); line(c, 3, 'M26 84 L31 92 M42 84 L47 92 M58 84 L63 92 M48 58 L53 66 M34 41 L42 32'); });
  },
  sova(c) {
    el(c, 50, 56, 28, 36); poly(c, 24, 36, 22, 8, 46, 24); poly(c, 76, 36, 78, 8, 54, 24); line(c, 6, 'M12 92 L88 92'); line(c, 5, 'M42 88 L42 96 M58 88 L58 96');
    cut(c, () => { el(c, 38, 40, 10, 10); el(c, 62, 40, 10, 10); poly(c, 46, 50, 54, 50, 50, 61); line(c, 3, 'M38 70 C42 76 46 76 50 70 C54 76 58 76 62 70 M42 80 C46 85 54 85 58 80'); });
    el(c, 39, 41, 4.5, 4.5); el(c, 61, 41, 4.5, 4.5);
  },
  jez(c) {
    const p = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * (1.02 + i / 12 * 0.86), r = i % 2 ? 46 : 32; p.push(56 + Math.cos(a) * r, 74 + Math.sin(a) * r * 1.28); }
    poly(c, ...p, 88, 82, 26, 82); path(c, 'M34 54 C22 58 14 68 4 76 C10 84 26 84 40 82 Z'); line(c, 7, 'M36 82 L36 90 M54 82 L54 90 M74 82 L74 90');
    cut(c, () => { el(c, 23, 69, 3.4, 3.4); line(c, 3, 'M46 58 L42 46 M60 52 L60 38 M74 60 L80 48 M54 72 L50 62 M70 74 L74 64'); }); el(c, 5, 76, 4, 4);
  },
  rak(c) {
    el(c, 50, 62, 27, 19); line(c, 6, 'M28 56 C14 52 12 42 16 34 M72 56 C86 52 88 42 84 34'); el(c, 17, 24, 13, 15, -0.3); el(c, 83, 24, 13, 15, 0.3);
    line(c, 4.5, 'M28 70 L10 74 M30 76 L14 88 M38 80 L28 95 M72 70 L90 74 M70 76 L86 88 M62 80 L72 95 M42 46 L40 34 M58 46 L60 34'); el(c, 40, 32, 4, 4); el(c, 60, 32, 4, 4);
    cut(c, () => { poly(c, 17, 24, 14, 4, 26, 8); poly(c, 83, 24, 86, 4, 74, 8); line(c, 3, 'M38 66 C44 73 56 73 62 66'); });
  },
};

/** Silhueta na svojem platnu (prozorno ozadje), velikost px. */
export function animalCanvas(id, px, color = '#fff') {
  const cv = document.createElement('canvas');
  cv.width = cv.height = px;
  const c = cv.getContext('2d');
  c.scale(px / 100, px / 100);
  c.fillStyle = c.strokeStyle = color;
  DRAW[id](c);
  return cv;
}
