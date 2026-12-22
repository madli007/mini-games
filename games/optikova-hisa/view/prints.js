/* OPTIKOVA HIŠA — prints.js: dlan in prstna odtisa (vrtinec, zanka); isti risbi sta na ročajih, na listku in na igralčevi roki. */

/** Dlan s prsti na 200 × 260; ista risba je topel odtis in igralčeva roka (arm = še podlaket do y = 800). */
export function hand(c, arm = false) {
  c.fillStyle = c.strokeStyle = '#fff'; c.lineCap = 'round';
  c.beginPath(); c.ellipse(100, 160, 44, 48, 0, 0, 7); c.fill(); c.lineWidth = 23;
  for (const [x, y, a, b] of [[66, 140, 46, 62], [88, 130, 80, 36], [111, 130, 114, 32], [133, 138, 146, 56]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(a, b); c.stroke(); }
  c.lineWidth = 26; c.beginPath(); c.moveTo(134, 176); c.lineTo(178, 128); c.stroke();
  if (arm) { c.beginPath(); c.moveTo(66, 180); c.lineTo(134, 180); c.lineTo(156, 800); c.lineTo(44, 800); c.fill(); }
}
/** Konice prstov z risbe hand (za vzorec na njih). */
export const TIPS = [[46, 62], [80, 36], [114, 32], [146, 56], [178, 128]];

/** Prstni odtis s sredino v (x, y), visok s; loop = zanka (loki, ki se vrnejo na isto stran), sicer vrtinec (sklenjeni krogi). */
export function fingerprint(c, x, y, s, loop) {
  c.save(); c.translate(x, y); c.scale(s / 100, s / 100); c.lineWidth = 6.5; c.lineCap = 'round';
  c.beginPath(); c.ellipse(0, 0, 39, 49, 0, 0, 7); c.clip();
  if (loop) {
    c.rotate(0.35);
    for (let r = 5; r < 50; r += 11) { c.beginPath(); c.moveTo(-r, 70); c.lineTo(-r, -8); c.arc(0, -8, r, Math.PI, 0); c.lineTo(r, 70); c.stroke(); }
  } else {
    c.beginPath(); c.arc(0, 0, 4, 0, 7); c.fill();
    for (let r = 14; r < 62; r += 11) { c.beginPath(); c.ellipse(0, 0, r * 0.86, r, 0, 0, 7); c.stroke(); }
  }
  c.restore();
}
