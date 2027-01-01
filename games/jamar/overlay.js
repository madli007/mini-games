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
import { drawChase } from './bosses/pozeruh.draw.js';
import './sprites2.js';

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
      mid(ctx, L.bonus ? 'BONUS SOBA' : L.daily ? 'DNEVNI IZZIV' : `${s.round === 2 ? 'DRUGI LOV · ' : ''}SKLOP ${L.world} · NIVO ${L.n}`, 69, s.round === 2 ? P.red : P.orange);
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
/** Požeruh: velika silhueta v daljavi (od blizu šele v brlogu). */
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
  led: [
    [220, (c, f) => { drawBackdrop(c, 'sneg', 60, 0, 0, f); pozeruh(c, 190 + f * 0.25, 150, '#6080a4', f); ground(c, 'led'); put(c, 'tek', (f >> 2) % 6, Math.min(130, -10 + f * 0.9), 152); snow(c, f, 40); caption(c, ['ZA JAMAMI SE ZAČNE SNEG.', 'SLEDI SO ŠE SVEŽE …']); }],
  ],
  vulkan: [
    [220, (c, f) => { drawBackdrop(c, 'vulkan', 80, 0, 0, f); ground(c, 'vulkan'); put(c, 'tek', (f >> 2) % 6, Math.min(120, -10 + f * 0.9), 152); if (f > 90) put(c, 'ptero3', 0, 240, 152); embers(c, f); caption(c, ['OGNJENA GORA BRUHA PEPEL.', 'NEKDO PRIJAZEN ČAKA NA ROBU.']); }],
  ],
  brlog: [
    [230, (c, f) => { drawBackdrop(c, 'brlog', 40, 0, 0, f); ground(c, 'brlog'); drawChase(c, 240, 152, f > 110 ? f : 0, f > 110); put(c, 'stoji', (f >> 4) & 3, 70, 152); if (f > 110) drawText(c, '!', 70, 96, P.red, { align: 'center', scale: 2, shadow: P.ink }); caption(c, ['POŽERUHOV BRLOG. TU JE VREČA', 'Z VSO HRANO IZ VAŠKE SHRAMBE!']); }],
  ],
  konec: [
    [240, (c, f) => { drawBackdrop(c, 'sneg', 300 - f * 0.6, 0, 0, f); pozeruh(c, 250 + f * 0.9, 150, '#6080a4', f); ground(c, 'led'); cart(c, 190 - f * 0.12, 152, f); put(c, 'tek', (f >> 2) % 6, 238 - f * 0.12, 152, { flip: true }); snow(c, f, 30); caption(c, ['POŽERUH JE ODKREVSAL V DALJAVO.', 'JAMAR PELJE VOZIČEK HRANE DOMOV.']); }],
    [280, (c, f) => { drawBackdrop(c, 'gozd', 400 - f * 0.5, 0, 0, f); ground(c); hut(c, 24, 152); hut(c, 80, 152); const x = Math.max(170, 340 - f * 0.9); cart(c, x, 152, f); put(c, x > 170 ? 'tek' : 'zmaga', x > 170 ? (f >> 2) % 6 : (f >> 4) & 1, x + 48, 152, { flip: true }); folk(c, f, [112, 134]); caption(c, ['»JAMAR JE NAZAJ!« VPIJE VAS.', 'SHRAMBA BO SPET POLNA.']); }],
    [420, (c, f) => { feast(c, f, 1); caption(c, ['KAMNIŠČE PRAZNUJE VSO NOČ.', 'KREMEN PRIPELJE NA ENOKOLESU.']); }],
  ],
  spica: [
    [1300, (c, f) => { feast(c, f + 420, 2); dim(c, 0.55); CREDITS.forEach(([t, col, k], i) => { const y = 200 + i * 17 - f * 0.5; if (y > -24 && y < 200) mid(c, t, Math.round(y), P[col], { scale: k || 1 }); }); if (f > 1120) { dim(c, Math.min(0.8, (f - 1120) / 60)); mid(c, 'HVALA ZA IGRANJE', 92, P.yellow, { scale: 2, shadow: P.redD }); } }],
  ],
  drugi: [
    [300, (c, f) => { drawBackdrop(c, 'sneg', 60, 0, 0, f); pozeruh(c, 60 + f * 0.5, 156, '#4c6490', f); ground(c, 'led'); put(c, 'stoji', (f >> 4) & 3, 60, 152); put(c, 'kolo', 0, 28, 152); snow(c, f, 50); mid(c, 'DRUGI LOV', 30, P.red, { scale: 3, shadow: P.ink }); mid(c, 'TOČKE × 1,5', 60, P.yellow); caption(c, ['NASLEDNJO ZIMO SE ZVERI VRNEJO.', 'VEČ JIH JE, HITREJŠE SO, ČASA JE MANJ.']); }],
  ],
  zmaga2: [
    [360, (c, f) => { feast(c, f + 420, 2); mid(c, 'MOJSTER LOVA', 30, P.yellow, { scale: 2, shadow: P.redD }); caption(c, ['DRUGI LOV JE KONČAN.', 'VAS TI POSTAVI KIP. S KIJEM, SEVEDA.']); }],
  ],
};
/** Zgodba pred prvim nivojem sklopa. */
export const STORY_BEFORE = { '2-1': 'jama', '3-1': 'led', '4-1': 'vulkan', '5-1': 'brlog' };
const CREDITS = [['JAMAR', 'yellow', 3], ['', 'white'], ['', 'white'], ['LOV ZA VAS KAMNIŠČE', 'orange'], ['', 'white'], ['NASTOPILI SO', 'orange'], ['JAMAR — LOVEC S KIJEM', 'white'], ['KREMEN — NA ENOKOLESU', 'white'], ['RILEC, GODRNJAČ, SABLOZOB', 'white'], ['OGNJEROG IN POŽERUH', 'white'], ['PRIJAZNI PTEROZAVER', 'white'], ['', 'white'],
  ['SLIKE, MELODIJE IN NIVOJI', 'orange'], ['IZKLESANI V KODO', 'white'], ['', 'white'], ['HRANA', 'orange'], ['PEČENKA, REBRA IN STEGNA', 'white'], ['JABOLKA ZA OTROKE', 'white'], ['', 'white'], ['V TEJ IGRI NI BIL POJEDEN', 'orange'], ['NOBEN PRAVI DINOZAVER', 'white'], ['', 'white'], ['MINI GAMES · 2026', 'skyL']];
const snow = (c, f, n) => { for (let i = 0; i < n; i++) box(c, (i * 97 + Math.sin((f + i * 30) / 40) * 10 + 320) % W, (i * 61 + f * (0.5 + (i % 3) * 0.25)) % 168, i % 4 ? 1 : 2, i % 4 ? 1 : 2, P.white); };
const embers = (c, f) => { for (let i = 0; i < 24; i++) box(c, (i * 89 + Math.sin((f + i * 23) / 30) * 10 + 320) % W, 168 - ((i * 71 + f * (0.5 + (i % 3) * 0.3)) % 168), 1, 2, i % 3 ? P.orange : P.yellow); };
const CART = ['pecenka', 'stegno', 'rebra', 'jabolko', 'klobasa', 'riba', 'satovje', 'krilo'];
function cart(c, x, y, f) {
  CART.forEach((k, i) => put(c, k, 0, x - 20 + (i % 4) * 13 + (i > 3 ? 6 : 0), y - 18 - (i > 3 ? 11 : 0)));
  box(c, x - 30, y - 20, 58, 12, P.wood); box(c, x - 30, y - 20, 58, 2, P.woodL); box(c, x - 30, y - 9, 58, 2, P.hair); box(c, x + 28, y - 15, 14, 2, P.hairL);
  for (const o of [-18, 16]) for (let d = -8; d <= 8; d++) { const w = Math.floor(Math.sqrt(68 - d * d)); box(c, x + o - w, y - 8 + d, w * 2 + 1, 1, Math.abs(d) < 3 ? P.stone : P.stoneD); }
  const a = (f >> 3) & 3; for (const o of [-18, 16]) box(c, x + o + [-5, 0, 5, 0][a], y - 8 + [0, -5, 0, 5][a], 2, 2, P.stoneL);
}
function hut(c, x, y) {
  for (let i = 0; i < 34; i++) { const w = 8 + i * 0.62; box(c, x - w, y - 46 + i, Math.round(w * 2), 1, i % 6 < 2 ? P.hair : P.hairL); }
  box(c, x - 22, y - 13, 44, 13, P.stoneD); for (let i = 0; i < 5; i++) box(c, x - 21 + i * 9, y - 12 + (i % 2) * 6, 7, 5, P.stone); box(c, x - 7, y - 22, 14, 22, P.ink); box(c, x - 5, y - 18, 10, 18, P.gold); box(c, x - 4, y - 52, 8, 7, P.cream);
}
/** Vaščani: Jamarjev sprite v drugih krznih, kije držijo kot kuhalnice. */
const FOLK = ['@snezno.kost.0', '@leopardje.kost.0', '@mamutovo.grcasti.0', '@rjavo.kost.0', '@ognjeno.grcasti.0'];
const folk = (c, f, xs) => xs.forEach((x, i) => put(c, 'zmaga' + FOLK[i % FOLK.length], ((f + i * 9) >> 4) & 1, x, 152 - (((f + i * 11) >> 3) & 1) * 3, { flip: !!(i & 1) }));
function feast(c, f, k) {
  drawBackdrop(c, 'gozd', 400, 0, 0, f); c.globalAlpha = 0.34; box(c, 0, 0, W, 168, '#101838'); c.globalAlpha = 1; ground(c);
  hut(c, 34, 152); hut(c, 294, 152); larder(c, 202, 152, 12);
  for (let i = 0; i < 12; i++) { const q = (f + i * 7) % 26; box(c, 150 + ((i * 7) % 18) - 9 + Math.sin((f + i * 9) / 7) * 2, 150 - q, 3, 4, q < 9 ? P.yellow : q < 18 ? P.orange : P.red); } box(c, 138, 149, 24, 3, P.hair);
  put(c, 'zmaga', (f >> 4) & 1, 178, 152); folk(c, f, [84, 106, 126]);
  const x = Math.min(62, -30 + Math.max(0, f - 120) * 0.8); put(c, 'kolo', (f >> 3) & 1, x, 152);
  if (f > 180 || k > 1) { snow(c, f, Math.min(60, (f - 150) >> 2)); box(c, 0, 151, W, 1 + Math.min(2, f >> 8), P.white); }
}
/** Zagon iz DOS-a pred naslovnim zaslonom (vrstice se izpisujejo). */
export const BOOT = ['KAMEN-DOS 1.0   640 K KAMENČKOV', '', 'C:\\>CD KAMNISCE', 'C:\\KAMNISCE>JAMAR.EXE', '', 'PRIPRAVLJAM KIJ ......... OK', 'ISKANJE HRANE ........... NI JE', 'ZVOČNA KARTICA .......... FM', 'ZAGANJAM LOV'];
export function drawBoot(ctx, f) {
  box(ctx, 0, 0, W, H, '#000');
  BOOT.forEach((t, i) => { const k = f - i * 9; if (k > 0) drawText(ctx, t.slice(0, k * 3), 8, 12 + i * 12, i === 6 ? P.orange : P.stoneL); });
  if ((f >> 4) & 1) box(ctx, 8, 12 + BOOT.length * 12, 7, 8, P.stoneL);
}
/** Naslovna slika (320 × 120): Jamar na skali, paralaksa, napis. */
export function drawTitle(ctx, f, reduced, look = '') {
  const t = reduced ? 0 : f;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, 120); ctx.clip(); ctx.translate(0, -48);
  drawBackdrop(ctx, 'gozd', 60 + t * 0.35, 0, 0, t);
  pozeruh(ctx, 240, 150, '#3c5c74', t);
  for (let x = -16; x < W + 16; x += 16) ctx.drawImage(tileCanvas('gozd', '#', 1, ((x >> 4) + 8) & 7), x, 152);
  put(ctx, 'skala', 0, 62, 153); put(ctx, 'skala', 1, 74, 154); box(ctx, 50, 140, 36, 13, P.stoneD); box(ctx, 52, 138, 32, 4, P.stone); box(ctx, 53, 138, 30, 1, P.stoneL);
  put(ctx, ((t >> 6) % 5 === 4 ? 'zmaga' : 'stoji') + look, (t >> 4) & 1, 68, 139);
  ['stegno', 'jabolko', 'pecenka', 'goba'].forEach((k, i) => put(ctx, k, 0, 108 + i * 15, 153));
  ctx.restore();
  drawText(ctx, 'JAMAR', 92, 12, P.yellow, { scale: 4, shadow: P.redD });
  drawText(ctx, 'LOV ZA VAS KAMNIŠČE', 96, 48, P.white, { shadow: P.ink });
}
