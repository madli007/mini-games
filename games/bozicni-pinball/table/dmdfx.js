/* =====================================================================
   BOŽIČNA MIZA — DMD animacije (128 × 32) in zasloni med igro
   Kliče jih motor (engine/render/dmd.js): anims[ime](dmd, sporočilo, igra) za say(..., { anim }),
   score(dmd, povzetek, igra) za stalni prikaz (izbira načina v nabiralniku, odštevanje do Polnoči).
   Kratke (0,6–2,4 s) in vedno z besedilom, ki pove, kaj se je zgodilo.
   ===================================================================== */
import { fmt } from '../../pinball/src/engine/config.js';
import { PAL, MOZJE } from './config.js';

export const DW = 128, DH = 32;
const hex = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const WHITE = [1, 1, 1], GOLD = hex(PAL.gold), RED = hex(PAL.red), GREEN = hex(PAL.green), SNOW = [0.9, 0.95, 1];
const SKIN = [0.95, 0.78, 0.62], BROWN = [0.5, 0.3, 0.15];
const FW = [PAL.gold, PAL.red, PAL.green, PAL.ice, PAL.violet, PAL.white].map(hex);

/* ---------------- sličice ---------------- */
/** dober mož (9 × 16): Miklavž z mitro in palico, Božiček s kapo, Dedek Mraz s kučmo */
export function man(d, x, y, kind, a = 1) {
  const coat = kind === 'miklavz' ? [0.8, 0.1, 0.2] : kind === 'bozicek' ? [0.9, 0.12, 0.16] : [0.18, 0.38, 0.88];
  const trim = kind === 'miklavz' ? GOLD : kind === 'bozicek' ? WHITE : [0.85, 0.9, 0.96];
  d.rect(x - 4, y + 6, 9, 10, coat, a);
  d.rect(x - 4, y + 14, 9, 2, trim, a);
  d.rect(x, y + 6, 1, 8, trim, a);
  d.rect(x - 2, y + 2, 5, 3, SKIN, a);
  d.rect(x - 3, y + 4, 7, 4, WHITE, a);            // brada
  if (kind === 'miklavz') {
    d.rect(x - 2, y - 4, 5, 6, coat, a); d.rect(x, y - 4, 1, 6, GOLD, a); d.rect(x - 2, y - 1, 5, 1, GOLD, a);
    d.rect(x + 6, y - 3, 1, 19, GOLD, a); d.rect(x + 6, y - 4, 2, 2, GOLD, a);
  } else if (kind === 'bozicek') {
    d.rect(x - 3, y - 2, 7, 3, coat, a); d.rect(x + 3, y - 1, 2, 2, coat, a); d.rect(x - 3, y + 1, 7, 1, WHITE, a); d.rect(x + 5, y, 2, 2, WHITE, a);
  } else {
    d.rect(x - 3, y - 3, 7, 4, coat, a); d.rect(x - 3, y, 7, 1, trim, a);
  }
}
function sleigh(d, x, y, a = 1) {
  // jelena in sani (sani desno, jelena spredaj levo … premikajo se v desno)
  for (const dx of [16, 26]) {
    d.rect(x + dx, y + 2, 7, 3, BROWN, a);
    d.px(x + dx + 7, y + 1, BROWN, a); d.px(x + dx + 8, y, [0.85, 0.7, 0.5], a); d.px(x + dx + 6, y, [0.85, 0.7, 0.5], a);
    d.px(x + dx + 1, y + 5, BROWN, a); d.px(x + dx + 5, y + 5, BROWN, a);
  }
  d.px(x + 34, y + 1, RED, a);                       // rdeči nos
  for (let i = 9; i < 16; i++) d.px(x + i, y + 3, GOLD, a * 0.8);
  d.rect(x, y, 9, 5, RED, a); d.rect(x - 1, y + 5, 11, 1, GOLD, a); d.rect(x + 2, y - 3, 3, 3, [0.9, 0.12, 0.16], a);
}
function tree(d, x, y, lit, t, a = 1) {
  const green = [0.1, 0.55, 0.25];
  for (let r = 0; r < 20; r++) { const w = 2 + Math.floor(r * 0.65); d.rect(x - w, y + r, w * 2 + 1, 1, green, a); }
  d.rect(x - 1, y + 20, 3, 3, BROWN, a);
  const L = [[-6, 17], [0, 18], [6, 17], [-4, 12], [3, 12], [-2, 7], [2, 8], [0, 4], [-8, 19]];
  L.forEach(([dx, dy], i) => { if (i < lit) d.px(x + dx, y + dy, FW[i % 5], a); else d.px(x + dx, y + dy, [0.15, 0.1, 0.1], a); });
  const sv = lit >= 9 ? (0.6 + 0.4 * Math.sin(t * 12)) : 0.25;
  d.px(x, y - 2, GOLD, sv); d.px(x - 1, y - 1, GOLD, sv); d.px(x + 1, y - 1, GOLD, sv); d.px(x, y - 1, WHITE, sv); d.px(x, y, GOLD, sv);
}
function burst(d, cx, cy, r, c, a = 1) {
  for (let i = 0; i < 12; i++) {
    const an = i / 12 * Math.PI * 2;
    for (let k = Math.max(0, r - 4); k <= r; k++) d.px(cx + Math.cos(an) * k * 1.4, cy + Math.sin(an) * k * 0.8, c, a * (k / Math.max(1, r)));
  }
  d.px(cx, cy, WHITE, a);
}
function boot(d, x, y, c, a = 1) {
  d.rect(x, y, 5, 9, c, a); d.rect(x, y + 9, 9, 4, c, a); d.rect(x - 1, y - 1, 7, 2, WHITE, a);
  d.rect(x + 1, y - 5, 2, 4, GOLD, a); d.rect(x + 4, y - 4, 3, 3, GREEN, a);   // darila v škornju
}
function gift(d, x, y, w, c, lid = 0, a = 1) {
  d.rect(x, y, w, w - 2, c, a); d.rect(x + (w >> 1) - 1, y, 2, w - 2, GOLD, a);
  d.rect(x - 1, y - 3 - lid, w + 2, 3, c, a); d.rect(x + (w >> 1) - 1, y - 3 - lid, 2, 3, GOLD, a);
  d.px(x + (w >> 1) - 2, y - 4 - lid, GOLD, a); d.px(x + (w >> 1) + 1, y - 4 - lid, GOLD, a);
}
function snowfall(d, t, n = 14) {
  for (let i = 0; i < n; i++) d.px((i * 37 + t * 9 * (1 + i % 3)) % DW, (i * 11 + t * 12 * (1 + i % 2)) % DH, SNOW, 0.6);
}
/** desna stran z naslovom in podnaslovom (od x do roba) */
function side(d, m, x, cc) {
  const w = DW - x;
  const cx = x + w / 2;
  const tt = String(m.text).toUpperCase();
  const s = tt.length * 6 * 2 - 2 <= w ? 2 : 1;
  d.text(tt, cx, s === 2 ? 3 : 6, { scale: s, color: cc || m.col, align: 'center' });
  if (m.sub) band(d, m.sub, x, 23, WHITE, m.t);
}
const fade = m => Math.min(1, m.t * 8, (m.dur - m.t) * 6);
/** besedilo v pasu x0 … rob: sredinsko, predolgo drsi; levo od x0 se pobriše */
function band(d, str, x0, y, c, t) {
  str = String(str || '').toUpperCase();
  const w = str.length * 6 - 1, room = DW - x0;
  if (w <= room) { d.text(str, x0 + room / 2, y, { color: c, align: 'center' }); return; }
  const span = w - room + 4, cyc = span / 30 + 1.8, ph = Math.max(0, t - 0.4) % cyc, off = Math.min(span, Math.max(0, ph - 0.8) * 30);
  // drsenje z obrezom: rišemo le cele znake v pasu (ikone levo ostanejo)
  let x = x0 + 2 - Math.round(off);
  for (const ch of str) { if (x >= x0 && x + 5 <= DW) d.glyph(ch, x, y, 1, c, 1); x += 6; }
}

/* ---------------- animacije ---------------- */
export const anims = {
  /** pismo v nabiralniku: kuverta se odpre, pismo zleze ven */
  pismo(d, m) {
    const t = m.t, k = Math.min(1, t / 0.8), x = 3, y = 12, w = 30, h = 17;
    const paper = [0.95, 0.93, 0.85], env = [0.75, 0.8, 0.9];
    band(d, m.text, 36, 3, hex(PAL.silver), t);
    if (t > 0.5 && m.sub) band(d, m.sub, 36, 18, WHITE, t - 0.5);
    const rise = Math.round(k * 9);
    d.rect(x + 3, y + 1 - rise, w - 6, 12, paper);
    for (let i = 0; i < 3; i++) d.rect(x + 6, y + 3 - rise + i * 3, w - 12, 1, [0.4, 0.4, 0.55]);
    d.rect(x, y + 6, w, h - 6, env);
    for (let i = 0; i < w / 2; i++) { d.px(x + i, y + 6 + i * 0.4, [0.55, 0.6, 0.72]); d.px(x + w - 1 - i, y + 6 + i * 0.4, [0.55, 0.6, 0.72]); }
    d.rect(x + w / 2 - 2, y + 10, 4, 3, RED);       // pečat
  },
  /** začetek načina: dober mož levo, ime in opis desno */
  nacin(d, m) {
    const a = fade(m), mc = hex(MOZJE[m.man] ? MOZJE[m.man].barva : PAL.white);
    const bob = Math.round(Math.sin(m.t * 6));
    man(d, 10, 9 + bob, m.man, a);
    for (let x = 0; x < DW; x++) if ((x + Math.floor(m.t * 30)) % 6 < 3) { d.px(x, 0, mc, 0.6 * a); d.px(x, DH - 1, mc, 0.6 * a); }
    const name = MOZJE[m.man] ? MOZJE[m.man].ime : '';
    if (m.t < 0.9) { d.text(name, 72, 4, { color: mc, align: 'center', alpha: a }); d.text('NAČIN', 72, 15, { color: WHITE, align: 'center', alpha: a }); }
    else side(d, { text: m.text, sub: m.sub, col: mc, t: m.t - 0.9 }, 22, mc);
    snowfall(d, m.t, 6);
  },
  mini(d, m) {
    const mc = hex(MOZJE[m.man] ? MOZJE[m.man].barva : PAL.gold);
    for (let x = 0; x < DW; x++) { const c = FW[Math.floor(x / 8 + m.t * 10) % FW.length]; d.px(x, 0, c); d.px(x, DH - 1, FW[(Math.floor(x / 8 + m.t * 10) + 3) % FW.length]); }
    man(d, 10, 9, m.man); man(d, 117, 9, m.man);
    d.text('MINI-WIZARD', DW / 2, 2, { color: GOLD, align: 'center', alpha: Math.floor(m.t * 6) % 2 ? 1 : 0.6 });
    d.fit(m.text, 12, { color: mc });
    if (m.t > 1) d.fit(m.sub, 22, { color: WHITE });
    d.spark(GOLD, 2);
  },
  /** sani čez zaslon (Vožnja s sanmi) */
  sani(d, m) {
    const x = Math.round(-40 + (DW + 50) * Math.min(1, m.t / m.dur));
    for (let i = 0; i < DW; i += 3) d.px(i, 31, SNOW, 0.5);
    sleigh(d, x, 22 + Math.round(Math.sin(m.t * 10)));
    for (let i = 0; i < 6; i++) d.px(x - 4 - i * 4, 24 + (i % 2), GOLD, 0.6 - i * 0.08);   // iskrice za sanmi
    d.fit(m.text, 1, { color: m.col }); if (m.sub) d.fit(m.sub, 11, { color: WHITE });
  },
  /** parkelj z verigo */
  parkelj(d, m) {
    const a = fade(m), sh = Math.round(Math.sin(m.t * 20) * 1.5), dark = [0.35, 0.12, 0.1], horn = [0.9, 0.85, 0.7];
    d.rect(6 + sh, 8, 11, 12, dark, a);
    d.px(5 + sh, 6, horn, a); d.px(4 + sh, 5, horn, a); d.px(17 + sh, 6, horn, a); d.px(18 + sh, 5, horn, a);
    d.px(9 + sh, 12, RED, a); d.px(14 + sh, 12, RED, a);
    d.rect(9 + sh, 16, 6, 1, WHITE, a);
    d.rect(6 + sh, 20, 11, 10, dark, a);
    for (let i = 0; i < 7; i++) {                      // veriga (navpično ob parklju)
      const cx = 20 + Math.round(Math.sin(m.t * 10 + i) * 1.5), cy = 2 + i * 4;
      d.frame(cx, cy, 3, 3, [0.7, 0.72, 0.78], a);
    }
    side(d, m, 26, m.col);
  },
  /** škorenj se napolni */
  skorenj(d, m) {
    boot(d, 8, 10 + Math.round(Math.max(0, 0.3 - m.t) * 20), hex(PAL.miklavz));
    side(d, m, 24);
  },
  /** jelka se prižiga (m.k = lučke 0–9) */
  jelka(d, m) {
    const lit = Math.min(m.k ?? 9, Math.floor(m.t * 12));
    tree(d, 13, 6, lit, m.t);
    if ((m.k ?? 0) >= 9) d.spark(GOLD, 2);
    side(d, m, 28);
  },
  /** ognjemet */
  ognjemet(d, m) {
    for (let i = 0; i < 4; i++) {
      const ph = (m.t * 1.6 + i * 0.27) % 1, cx = 12 + ((i * 41) % 104), cy = 6 + ((i * 13) % 12);
      if (ph < 0.35) d.px(cx, DH - 1 - (DH - cy) * ph / 0.35, WHITE, 0.8);
      else burst(d, cx, cy, Math.round((ph - 0.35) * 14), FW[i % FW.length], 1 - (ph - 0.35) / 0.65);
    }
    d.fit(m.text, 9, { scale: String(m.text).length <= 10 ? 2 : 1, color: m.col });
    if (m.sub) d.fit(m.sub, 24, { color: WHITE });
  },
  /** odštevanje do Polnoči: ura levo, velika številka */
  polnoc(d, m) {
    const n = m.n ?? 10, cx = 12, cy = 11;
    d.circle(cx, cy, 9, GOLD);
    for (let i = 0; i < 12; i++) { const an = i / 12 * Math.PI * 2; d.px(cx + Math.cos(an) * 7, cy + Math.sin(an) * 7, WHITE, 0.7); }
    const mm = -Math.PI / 2 + (1 - n / 10) * Math.PI * 2 * 0.1667 - 0.0001;
    for (let r = 0; r < 7; r++) d.px(cx + Math.cos(mm) * r, cy + Math.sin(mm) * r, WHITE);
    for (let r = 0; r < 5; r++) d.px(cx, cy - r, GOLD);
    const big = String(m.text);
    if (/^\d+$/.test(big)) {
      d.text(big, 64, 1, { scale: 3, color: n <= 3 && Math.floor(m.t * 6) % 2 ? RED : GOLD, align: 'center' });
      for (let i = 0; i < 10; i++) d.rect(92 + i * 3, 8, 2, 6, i < n ? GOLD : [0.2, 0.15, 0.05]);
      if (m.sub) d.fit(m.sub, 24, { color: WHITE });
    } else side(d, m, 28, GOLD);
  },
  /** SREČNO! — ogromen ognjemet */
  srecno(d, m) {
    for (let i = 0; i < 7; i++) {
      const ph = (m.t * 1.3 + i * 0.19) % 1, cx = 8 + ((i * 29) % 112), cy = 5 + ((i * 7) % 20);
      burst(d, cx, cy, Math.round(ph * 14), FW[i % FW.length], 1 - ph);
    }
    const on = Math.floor(m.t * 5) % 2;
    d.text('SREČNO!', DW / 2, 1, { scale: 3, color: on ? GOLD : WHITE, align: 'center' });
    if (m.t > 1.2 && m.sub) d.fit(m.sub, 25, { color: WHITE });
    d.spark(GOLD, 4);
  },
  /** vratca adventnega koledarja */
  vratca(d, m) {
    const x = 5, y = 3, w = 22, h = 26, k = Math.min(1, Math.max(0, (m.t - 0.4) / 0.6));
    const vio = hex(PAL.violet), parts = String(m.sub || '').split(' · ');
    band(d, m.text, 32, 1, vio, m.t);
    if (m.t > 0.8) { band(d, parts[0], 32, 12, GOLD, m.t - 0.8); band(d, parts.slice(1).join(' · '), 32, 23, WHITE, m.t - 0.8); }
    // za vratci: darilo (ali šiba)
    if (m.prize === 'siba') for (let i = 0; i < 5; i++) d.rect(x + 7 + i * 2, y + 6 + (i % 2), 1, 16, BROWN);
    else gift(d, x + 5, y + 10, 12, FW[(m.n || 1) % FW.length]);
    const dw = Math.round(w * (1 - k));
    if (dw > 0) {
      d.rect(x, y, dw, h, [0.35, 0.12, 0.45]);
      d.frame(x, y, dw, h, vio);
      if (dw > 14) d.text(String(m.n || ''), x + dw / 2, y + 9, { color: GOLD, align: 'center' });
    }
    d.frame(x - 1, y - 1, w + 2, h + 2, GOLD);
  },
  /** Snežna veriga (combo ×5 / ×10) */
  veriga(d, m) {
    const n = m.n || 5;
    for (let i = 0; i < n; i++) {
      const cx = 8 + i * (112 / Math.max(1, n - 1)), cy = 24 + Math.round(Math.sin(m.t * 8 + i) * 2);
      if (m.t * 10 > i) { d.px(cx, cy, WHITE); d.px(cx - 1, cy, SNOW); d.px(cx + 1, cy, SNOW); d.px(cx, cy - 1, SNOW); d.px(cx, cy + 1, SNOW); d.px(cx - 2, cy - 2, SNOW, 0.6); d.px(cx + 2, cy + 2, SNOW, 0.6); d.px(cx + 2, cy - 2, SNOW, 0.6); d.px(cx - 2, cy + 2, SNOW, 0.6); }
    }
    d.fit(m.text, 2, { color: WHITE }); if (m.sub) d.fit(m.sub, 12, { color: GOLD });
  },
  /** kepanje: kepe letijo */
  kepa(d, m) {
    for (let i = 0; i < 5; i++) {
      const ph = (m.t * 1.4 + i * 0.21) % 1, x = ph * DW, y = 26 - Math.sin(ph * Math.PI) * 18 + i;
      d.circle(Math.round(x), Math.round(y), 1, SNOW, 1, true);
    }
    d.fit(m.text, 3, { scale: String(m.text).length <= 10 ? 2 : 1, color: SNOW });
    if (m.sub) d.fit(m.sub, 23, { color: GOLD });
  },
  /** extra ball: darilo se odpre */
  darilo(d, m) {
    const lid = Math.round(Math.min(6, Math.max(0, (m.t - 0.3) * 14)));
    gift(d, 8, 14, 14, RED, lid);
    if (lid > 4) { d.circle(15, 9 - lid, 2, [0.85, 0.9, 1], 1, true); d.spark(GOLD, 1); }
    side(d, m, 28, hex(PAL.orange));
  },
  /** Zvonček (množitelj mize) */
  zvoncek(d, m) {
    const sw = Math.sin(m.t * 12) * 3, x = 14 + Math.round(sw);
    for (let r = 0; r < 10; r++) { const w = 2 + Math.floor(r * 0.55); d.rect(x - w, 8 + r, w * 2 + 1, 1, GOLD); }
    d.rect(x - 8, 18, 17, 2, GOLD); d.px(x, 21, WHITE); d.rect(13, 5, 3, 3, GOLD);
    side(d, m, 30, GOLD);
  },
  /** match na koncu igre: darila s številkami */
  match(d, m) {
    const t = m.t, spin = t < 1.6, n = spin ? Math.floor(t * 20) % 10 * 10 : m.num;
    for (let i = 0; i < 4; i++) gift(d, 4 + i * 12, 22, 8, FW[i], 0, 0.7);
    d.text('MATCH', 26, 2, { color: GOLD, align: 'center' });
    d.text(String(n).padStart(2, '0'), 96, 4, { scale: 2, color: WHITE, align: 'center' });
    d.text('TVOJE ' + String(m.last).padStart(2, '0'), 96, 23, { color: [0.75, 0.75, 0.75], align: 'center' });
    if (!spin && m.hit) { d.text('ŠE ENA!', 26, 10, { color: RED, align: 'center', alpha: Math.floor(t * 4) % 2 ? 1 : 0.4 }); d.spark(GOLD, 2); }
  },
};

/* ---------------- stalni zasloni med igro ---------------- */
/** izbira načina v nabiralniku in odštevanje do Polnoči; vrne true, če je zaslon narisan */
export function score(d, s) {
  const t = d.t;
  if (s.select && !s.select.intro) {
    const S = s.select, o = S.opts[S.idx], mc = hex(o.color);
    man(d, 8, 9 + Math.round(Math.sin(t * 5)), o.man);
    d.text(o.kind === 'mini' ? 'MINI-WIZARD' : 'IZBERI NAČIN', 72, 0, { color: o.kind === 'mini' ? GOLD : hex(PAL.silver), align: 'center' });
    d.fit(o.name, 10, { color: mc }, t);
    // pike: koliko možnosti in katera je izbrana
    const n = S.opts.length, x0 = 72 - (n * 5) / 2;
    for (let i = 0; i < n; i++) d.rect(Math.round(x0 + i * 5), 19, 3, 2, hex(S.opts[i].color), i === S.idx ? 1 : 0.25);
    d.text('< >', 30, 25, { color: WHITE });
    d.text('OBA = DA', 76, 25, { color: [0.7, 0.75, 0.85], align: 'center' });
    d.text(Math.ceil(S.t) + 'S', DW - 2, 25, { color: S.t < 2 && Math.floor(t * 4) % 2 ? RED : WHITE, align: 'right' });
    return true;
  }
  if (s.polnoc != null) {
    const n = s.polnoc;
    d.text('POLNOČ', 2, 1, { color: GOLD });
    d.text(fmt(d.dispScore), DW - 2, 1, { color: hex(PAL.melt), align: 'right' });
    d.text(String(n), 64, 9, { scale: 2, color: n <= 3 && Math.floor(t * 4) % 2 ? RED : GOLD, align: 'center' });
    d.text('JACKPOT ' + fmt(s.polnocJp), DW / 2, 25, { color: WHITE, align: 'center' });
    for (let i = 0; i < 10; i++) d.rect(4 + i * 3, 12, 2, 4, i < n ? GOLD : [0.2, 0.15, 0.05]);
    for (let i = 0; i < 10; i++) d.rect(94 + i * 3, 12, 2, 4, i < n ? GOLD : [0.2, 0.15, 0.05]);
    return true;
  }
  return false;
}
