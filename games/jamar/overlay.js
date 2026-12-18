/* =====================================================================
   JAMAR — napisi čez polje (table, sporočila, šef, uvod v nivo, seštevanje, konec) in slike zgodbe (uvod, nadaljevanje).
   ===================================================================== */
import { drawText, textWidth } from '../../shared/retro/font.js';
import { P } from './palette.js';
import { SUB } from './engine/physics.js';
import { W, H } from './balance.js';
import { BOSS_NAMES } from './bosses/index.js';
import { fmtTime, framesToMs } from './score.js';
import { put } from './sprites.js';
import { drawBackdrop, tileCanvas } from './tilesets.js';

export function box(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }
const big = n => String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const mid = (ctx, t, y, c, o) => drawText(ctx, t, W / 2, y, c, { align: 'center', shadow: P.ink, ...o });
const dim = (ctx, a) => { ctx.globalAlpha = a; box(ctx, 0, 0, W, H, P.ink); ctx.globalAlpha = 1; };
function panel(ctx, x, y, w, h) {
  x = Math.round(x); y = Math.round(y);
  ctx.globalAlpha = 0.88; box(ctx, x, y, w, h, P.ink); ctx.globalAlpha = 1;
  box(ctx, x, y, w, 1, P.woodL); box(ctx, x, y + h - 1, w, 1, P.hairL); box(ctx, x, y, 1, h, P.woodL); box(ctx, x + w - 1, y, 1, h, P.hairL);
}

/** o: { label, paused, hints: { besedilo table → besedilo za dotik } } */
export function overlay(ctx, s, v, o, X, Y, f) {
  const L = s.L;
  if (s.phase === 'play') {
    const g = L.signs.find(q => Math.abs(q.x - s.p.x) < 44 * SUB && Math.abs(q.y - s.p.y) < 50 * SUB);
    if (g) { const t = o.hints?.[g.text] || g.text, w = textWidth(t) + 12, x = Math.max(2, Math.min(W - w - 2, X(g.x) - w / 2)), y = Math.max(30, Y(g.y) - 70); panel(ctx, x, y, w, 15); drawText(ctx, t, Math.round(x) + 6, y + 4, P.white); }
    if (s.boss) {
      const b = s.boss, w = Math.floor(120 / b.max);
      panel(ctx, 90, 4, 140, 21);
      drawText(ctx, BOSS_NAMES[b.kind].toUpperCase(), W / 2, 7, P.yellow, { align: 'center' });
      for (let i = 0; i < b.max; i++) box(ctx, 100 + i * w, 17, w - 2, 4, i < b.hp ? P.red : P.shade);
    }
    const m = v.msgs[0];
    if (m) { const two = textWidth(m.s) * 2 < 300; mid(ctx, m.s, (s.boss ? 34 : 14) - Math.max(0, 6 - (m.t0 - m.t)) * 2, m.c, { scale: two ? 2 : 1 }); }
  }
  if (s.phase === 'intro') {
    const k = Math.min(1, s.pt / 12), w = Math.max(220, textWidth(L.name, 2) + 24);
    panel(ctx, W / 2 - w / 2, 62, w, Math.max(2, Math.round(62 * k)));
    if (k === 1) {
      mid(ctx, L.bonus ? 'BONUS SOBA' : `SKLOP ${L.world} · NIVO ${L.n}`, 69, P.orange);
      mid(ctx, L.name, 83, P.yellow, { scale: 2, shadow: P.redD });
      mid(ctx, L.bonus ? 'LOVI, KAR PADA! 30 SEKUND' : `VAS POTREBUJE ${L.quota} HRANE`, 108, P.white);
    }
  }
  if (s.phase === 'tally') tally(ctx, s, f);
  if (s.phase === 'over') { dim(ctx, 0.6); mid(ctx, 'KONEC LOVA', 80, P.red, { scale: 3 }); mid(ctx, big(s.score) + ' TOČK', 114, P.white); }
  if (o.label) drawText(ctx, o.label, W - 4, 4, P.pink, { align: 'right', shadow: P.ink });
  if (o.paused) { dim(ctx, 0.55); mid(ctx, 'PREMOR', 92, P.yellow, { scale: 2 }); }
}

function tally(ctx, s, f) {
  const t = s.tally, k = s.pt, bonus = s.L.bonus;
  const rows = bonus ? [['HRANA', t.food, t.pReserve]] : [
    ['HRANA', `${Math.min(t.food, t.quota)}/${t.quota}`, t.pFood], ['ZALOGA', `+${t.reserve}`, t.pReserve], ['ČAS', `${t.time} S`, t.pTime],
    ['SKRIVNOSTI', `${t.secrets}/${t.secretsAll}`, t.pSecrets], ['ČRKE', `${t.letters}/5`, t.letters === 5 ? 'JAMAR!' : ''],
  ];
  panel(ctx, 40, 16, 240, 166);
  mid(ctx, bonus ? 'BONUS KONČAN' : 'NIVO KONČAN!', 24, P.yellow, { scale: 2, shadow: P.redD });
  rows.forEach(([a, b, c], i) => {
    const from = 12 + i * 14, y = 50 + i * 14;
    if (k < from) return;
    drawText(ctx, a, 54, y, P.cream); drawText(ctx, String(b), 184, y, P.white, { align: 'right' });
    drawText(ctx, typeof c === 'number' ? '+' + big(c * Math.min(1, (k - from) / 18)) : c, 268, y, P.greenL, { align: 'right' });
  });
  if (k > 86) { drawText(ctx, 'SKUPAJ', 54, 126, P.yellow); drawText(ctx, big(s.score), 268, 126, P.yellow, { align: 'right' }); }
  if (k > 96 && t.medal) {
    const c = { bron: P.wood, srebro: P.stoneL, zlato: P.yellow }[t.medal];
    box(ctx, 57, 142, 4, 12, P.red); box(ctx, 64, 142, 4, 12, P.redD);
    ctx.fillStyle = c;
    for (let d = -7; d <= 7; d++) { const w = Math.floor(Math.sqrt(52 - d * d)); ctx.fillRect(62 - w, 160 + d, w * 2 + 1, 1); }
    drawText(ctx, t.medal, 78, 148, c); drawText(ctx, fmtTime(framesToMs(t.frames)), 78, 162, P.white);
    if (t.full) drawText(ctx, '100 %', 268, 148, P.pink, { align: 'right' });
    if (t.clean) drawText(ctx, 'BREZ PRASKE', 268, 162, P.teal, { align: 'right' });
  }
  if (k > 110 && (f >> 4) & 1) mid(ctx, 'SKOK = NAPREJ', 188, P.white);
}

/* ------------------------------------------------------------ zgodba */
/** Požeruh: velika silhueta v daljavi (pokaže se šele v 2. delu). */
function pozeruh(ctx, x, y, c, f) {
  const r = (a, b, w, h) => box(ctx, x + a, y + b, w, h, c), step = (f >> 4) & 1;
  for (let i = 0; i < 44; i++) { const h = 26 + Math.round(Math.sin((i / 44) * Math.PI) * 16); r(i, -h - 8, 1, h); }
  for (let i = 0; i < 46; i++) r(-i, -24 + i * 0.35, 1, Math.max(2, 14 - i * 0.28));
  r(36, -66, 14, 34); r(38, -76, 32, 16); r(50, -62, 18, 6); r(6, -12, 9, 12 + step); r(28, -12, 9, 13 - step); r(44, -42, 8, 3);
  for (let i = 0; i < 7; i++) r(2 + i * 7, -44 - ((i * 5) % 7), 3, 6);
  box(ctx, x + 56, y - 73, 3, 2, P.yellow);
}
const ground = (ctx, theme = 'gozd') => { for (let x = 0; x < W; x += 16) { ctx.drawImage(tileCanvas(theme, '#', 1, (x >> 4) & 7), x, 152); ctx.drawImage(tileCanvas(theme, '#', 0, (x >> 4) & 7), x, 168); } };
const caption = (ctx, rows) => { box(ctx, 0, 168, W, 32, P.ink); rows.forEach((t, i) => drawText(ctx, t, W / 2, 173 + i * 12, i ? P.cream : P.yellow, { align: 'center' })); };
const larder = (ctx, x, y, n) => { for (let i = 0; i < 3; i++) { box(ctx, x, y - 14 - i * 18, 70, 3, P.wood); for (let k = 0; k < 4; k++) if (i * 4 + k < n) put(ctx, ['stegno', 'jabolko', 'rebra', 'goba', 'klobasa', 'jajce', 'riba', 'pecenka', 'oreh', 'satovje', 'jagoda', 'krilo'][i * 4 + k], 0, x + 10 + k * 17, y - 15 - i * 18); } box(ctx, x - 3, y - 60, 3, 60, P.hair); box(ctx, x + 70, y - 60, 3, 60, P.hair); };

/** Prizori: [trajanje, riši(ctx, f od začetka prizora)]. */
export const STORY = {
  uvod: [
    [230, (c, f) => { drawBackdrop(c, 'gozd', 40, 0, 0, f); ground(c); larder(c, 190, 152, 12); put(c, 'stoji', (f >> 4) & 3, 120, 152); if (f > 90) put(c, 'kolo', (f >> 3) & 1, 60 - Math.max(0, 130 - f), 152, {}); caption(c, ['VAS KAMNIŠČE. SHRAMBA JE POLNA,', 'JAMAR IN KREMEN STA ZADOVOLJNA.']); }],
    [240, (c, f) => { drawBackdrop(c, 'reka', 300, 0, 0, f); pozeruh(c, -70 + f * 0.7, 156, '#3c2040', f); ground(c); larder(c, 226, 152, Math.max(0, 12 - Math.floor(f / 18))); caption(c, ['PONOČI PA PRIDE POŽERUH', 'IN POJE VSO HRANO V VASI.']); }],
    [250, (c, f) => { drawBackdrop(c, 'gozd', 400, 0, 0, f); ground(c); larder(c, 226, 152, 0); const go = f > 130; put(c, go ? 'tek' : f > 60 ? 'zmaga' : 'stoji', go ? (f >> 2) % 6 : (f >> 4) & 1, go ? 110 + (f - 130) * 1.7 : 110, 152); if (!go) put(c, 'kolo', 0, 50, 152); caption(c, ['»NABRATI MORAM DOVOLJ ZA VSE,«', 'REČE JAMAR IN VZAME KIJ.']); }],
  ],
  jama: [
    [220, (c, f) => { drawBackdrop(c, 'gozd', 700, 0, 0, f); ground(c); put(c, 'izhodJ', 0, 250, 152); put(c, f < 150 ? 'tek' : 'stoji', f < 150 ? (f >> 2) % 6 : (f >> 4) & 3, Math.min(190, 20 + f * 1.2), 152); caption(c, ['SLEDI VELIKIH ŠAP VODIJO', 'V MRAČNE JAME …']); }],
  ],
  konec: [
    [520, (c, f) => { drawBackdrop(c, 'reka', 120, 0, 0, f); pozeruh(c, 210 + f * 0.08, 150, '#3c2040', f); ground(c); put(c, 'zmaga', (f >> 4) & 1, 90, 152); put(c, 'kolo', (f >> 4) & 1, 46, 152); for (let i = 0; i < 6; i++) put(c, ['stegno', 'pecenka', 'rebra', 'jabolko', 'klobasa', 'riba'][i], 0, 124 + (i % 4) * 13, 152 - (i > 3 ? 11 : 0)); mid(c, 'NADALJEVANJE SLEDI …', 24, P.yellow, { scale: f > 60 ? 1 : 1 }); caption(c, ['VAS IMA SPET KAJ JESTI.', 'A POŽERUH ČAKA ZA OGNJENO GORO.']); }],
  ],
};
/** Zagon iz DOS-a pred naslovnim zaslonom (vrstice se izpisujejo). */
export const BOOT = ['KAMEN-DOS 1.0   640 K KAMENČKOV', '', 'C:\\>CD KAMNISCE', 'C:\\KAMNISCE>JAMAR.EXE', '', 'PRIPRAVLJAM KIJ ......... OK', 'ISKANJE HRANE ........... NI JE', 'ZVOČNA KARTICA .......... FM', 'ZAGANJAM LOV'];
export function drawBoot(ctx, f) {
  box(ctx, 0, 0, W, H, '#000');
  BOOT.forEach((t, i) => { const k = f - i * 9; if (k > 0) drawText(ctx, t.slice(0, k * 3), 8, 12 + i * 12, i === 6 ? P.orange : P.stoneL); });
  if ((f >> 4) & 1) box(ctx, 8, 12 + BOOT.length * 12, 7, 8, P.stoneL);
}
/** Naslovna slika (320 × 120): Jamar na skali, paralaksa, napis. */
export function drawTitle(ctx, f, reduced) {
  const t = reduced ? 0 : f;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, 120); ctx.clip(); ctx.translate(0, -48);
  drawBackdrop(ctx, 'gozd', 60 + t * 0.35, 0, 0, t);
  pozeruh(ctx, 240, 150, '#3c5c74', t);
  for (let x = -16; x < W + 16; x += 16) ctx.drawImage(tileCanvas('gozd', '#', 1, ((x >> 4) + 8) & 7), x, 152);
  put(ctx, 'skala', 0, 62, 153); put(ctx, 'skala', 1, 74, 154); box(ctx, 50, 140, 36, 13, P.stoneD); box(ctx, 52, 138, 32, 4, P.stone); box(ctx, 53, 138, 30, 1, P.stoneL);
  put(ctx, (t >> 6) % 5 === 4 ? 'zmaga' : 'stoji', (t >> 4) & 1, 68, 139);
  ['stegno', 'jabolko', 'pecenka', 'goba'].forEach((k, i) => put(ctx, k, 0, 108 + i * 15, 153));
  ctx.restore();
  drawText(ctx, 'JAMAR', 92, 12, P.yellow, { scale: 4, shadow: P.redD });
  drawText(ctx, 'LOV ZA VAS KAMNIŠČE', 96, 48, P.white, { shadow: P.ink });
}
