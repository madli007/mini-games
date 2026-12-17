/* =====================================================================
   HERODLE — holo karte (prompt 70).

   - lik na 🥇 ima v Herodexu in na kartici »Dosje razkrit« holo različico (CSS v game.css:
     .hd-holo, sijaj sledi kazalcu / dotiku / nagibu naprave; ob prefers-reduced-motion miruje)
   - »🖼️ Deli karto« nariše karto 600 × 840 v <canvas> (drawCard) in jo deli kot PNG
     (navigator.share({ files }), sicer prenos + kopija v odložišče)
   - BREZ uradnih slik, logotipov in citatov: portret je abstrakten motiv iz palete kostuma
     (+ naša SVG silhueta, če jo lik ima), simbol je beseda in emoji iz hints.js
   - deliti se da SAMO lik na 🥇 (že rešen), zato karta ne more izdati današnje nerešene uganke
   ===================================================================== */
import { rarityOf, RARITY_LABEL, rarityStars, entryLine, isHolo } from './collection.js';
import { storyOf } from './teams.js';
import { reduced } from './share.js';

export const CARD_W = 600, CARD_H = 840;
const FRAME = { 1: ['#cfd8dc', '#78909c'], 2: ['#4dd0e1', '#1e88e5'], 3: ['#ffe082', '#ff8f00'] };
const SANS = '"Segoe UI", Roboto, "Noto Sans", system-ui, -apple-system, sans-serif';
const EMOJI = '"Segoe UI Emoji", "Noto Color Emoji", "Apple Color Emoji", sans-serif';

/* ------------------------------------------------------------------ podatki karte (čisto) */

/**
 * Podatki za karto (čisto, za teste in risanje).
 * @param {object} h lik iz heroes.js
 * @param {object|null} hint vnos iz hints.js (palette, symbol, emoji)
 * @param {object|null} entry vnos zbirke (t, d, m, n, src)
 * @param {{emblem?:string|null, hubName?:string}} o
 */
export function cardData(h, hint, entry, { emblem = null, hubName = 'MINI GAMES' } = {}) {
  const r = rarityOf(h);
  const st = emblem ? storyOf(emblem) : null;
  return {
    id: h.id, name: h.name, alterEgo: h.alterEgo || '', universe: h.universe,
    teams: h.teams.length ? h.teams.join(', ') : 'brez ekipe',
    firstComic: h.firstComic,
    palette: (hint?.palette?.length ? hint.palette : [h.color]).slice(0, 5),
    symbol: hint?.symbol || null,
    emoji: hint?.emoji?.[hint.emoji.length - 1] || null,
    rarity: r, rarityText: `${rarityStars(r)} ${RARITY_LABEL[r]}`,
    when: entry ? entryLine(entry).replace(/^[^:]+:\s*/, '') : '',
    gold: isHolo(entry),
    emblem: st ? { team: st.team, emoji: st.emoji, color: st.color } : null,
    hubName,
  };
}

/* ------------------------------------------------------------------ risanje */

const hash = s => { let x = 2166136261; for (const c of String(s)) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; };

function rrect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

/** Besedilo, ki se skrči, da gre v širino. */
function fitText(c, text, x, y, maxW, size, weight = 800, family = SANS, min = 14) {
  let s = size;
  do { c.font = `${weight} ${s}px ${family}`; s -= 2; } while (s > min && c.measureText(text).width > maxW);
  c.fillText(text, x, y, maxW);
}

/** Besedilo v več vrsticah (največ `lines`). */
function wrapText(c, text, x, y, maxW, lh, lines = 2) {
  const words = String(text).split(/\s+/);
  let line = '', n = 0;
  for (let i = 0; i < words.length; i++) {
    const t = line ? `${line} ${words[i]}` : words[i];
    if (c.measureText(t).width > maxW && line) {
      if (n === lines - 1) { c.fillText(line + ' …', x, y + n * lh, maxW); return; }
      c.fillText(line, x, y + n * lh, maxW); n++; line = words[i];
    } else line = t;
  }
  if (line) c.fillText(line, x, y + n * lh, maxW);
}

/** Abstrakten portret iz palete: žarki, krogi, rastrske pike (stabilno po id-ju lika). */
function motif(c, d, x, y, w, h) {
  const p = d.palette, seed = hash(d.id);
  c.save();
  rrect(c, x, y, w, h, 22); c.clip();
  const bg = c.createLinearGradient(x, y, x + w, y + h);
  bg.addColorStop(0, p[0]); bg.addColorStop(1, '#0b0716');
  c.fillStyle = bg; c.fillRect(x, y, w, h);
  const cx = x + w / 2, cy = y + h * 0.55, R = Math.hypot(w, h);
  const rays = 10 + (seed % 8);
  for (let i = 0; i < rays; i++) {
    const a0 = (i / rays) * Math.PI * 2 + (seed % 360) * Math.PI / 180, a1 = a0 + Math.PI / rays;
    c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R, a0, a1); c.closePath();
    c.globalAlpha = 0.28; c.fillStyle = p[(i % (p.length - 1 || 1)) + (p.length > 1 ? 1 : 0)] || p[0]; c.fill();
  }
  c.globalAlpha = 1;
  for (let k = 4; k >= 1; k--) {
    c.beginPath(); c.arc(cx, cy, k * 46 + (seed % 17), 0, Math.PI * 2);
    c.lineWidth = 6; c.strokeStyle = p[k % p.length]; c.globalAlpha = 0.35; c.stroke();
  }
  c.globalAlpha = 0.22; c.fillStyle = '#000';
  for (let yy = y + 6; yy < y + h; yy += 12) for (let xx = x + ((yy / 12) % 2) * 6; xx < x + w; xx += 12) { c.beginPath(); c.arc(xx, yy, 2, 0, Math.PI * 2); c.fill(); }
  c.restore();
}

/** Sijaj čez karto (holo). */
function sheen(c, d) {
  const p = d.palette;
  c.save();
  c.globalCompositeOperation = 'overlay';
  let g;
  if (typeof c.createConicGradient === 'function') {
    g = c.createConicGradient(hash(d.id) % 6, CARD_W * 0.62, CARD_H * 0.38);
    [...p, '#ffffff', ...p.slice().reverse(), p[0]].forEach((col, i, a) => g.addColorStop(i / (a.length - 1), col));
  } else {
    g = c.createLinearGradient(0, 0, CARD_W, CARD_H);
    [...p, '#ffffff', p[0]].forEach((col, i, a) => g.addColorStop(i / (a.length - 1), col));
  }
  c.globalAlpha = 0.38; c.fillStyle = g; c.fillRect(0, 0, CARD_W, CARD_H);
  c.globalCompositeOperation = 'source-over';
  const s = c.createLinearGradient(0, CARD_H * 0.15, CARD_W, CARD_H * 0.6);
  s.addColorStop(0, 'rgba(255,255,255,0)'); s.addColorStop(0.48, 'rgba(255,255,255,0.20)'); s.addColorStop(0.52, 'rgba(255,255,255,0.32)'); s.addColorStop(0.56, 'rgba(255,255,255,0)');
  c.globalAlpha = 1; c.fillStyle = s; c.fillRect(0, 0, CARD_W, CARD_H);
  c.restore();
}

/**
 * Nariši karto (sinhrono). Silhueta je že naložena slika (ali null).
 * @param {HTMLCanvasElement|OffscreenCanvas} canvas
 * @param {ReturnType<typeof cardData>} d
 * @param {{sil?:CanvasImageSource|null}} o
 */
export function drawCard(canvas, d, { sil = null } = {}) {
  canvas.width = CARD_W; canvas.height = CARD_H;
  const c = canvas.getContext('2d');
  const [f1, f2] = FRAME[d.rarity] || FRAME[1];
  c.clearRect(0, 0, CARD_W, CARD_H);
  // okvir (redkost)
  const fg = c.createLinearGradient(0, 0, CARD_W, CARD_H);
  fg.addColorStop(0, f1); fg.addColorStop(0.5, f2); fg.addColorStop(1, f1);
  rrect(c, 0, 0, CARD_W, CARD_H, 40); c.fillStyle = fg; c.fill();
  rrect(c, 16, 16, CARD_W - 32, CARD_H - 32, 28);
  const inner = c.createLinearGradient(0, 0, 0, CARD_H);
  inner.addColorStop(0, '#1c1233'); inner.addColorStop(1, '#0b0716');
  c.fillStyle = inner; c.fill();
  c.save(); rrect(c, 16, 16, CARD_W - 32, CARD_H - 32, 28); c.clip();
  // glava: univerzum, redkost
  c.textBaseline = 'middle';
  c.fillStyle = d.universe === 'DC' ? '#0476f2' : '#e23636';
  rrect(c, 40, 38, d.universe === 'DC' ? 64 : 110, 36, 18); c.fill();
  c.fillStyle = '#fff'; c.font = `800 20px ${SANS}`; c.textAlign = 'center';
  c.fillText(d.universe.toUpperCase(), 40 + (d.universe === 'DC' ? 32 : 55), 57);
  c.textAlign = 'right'; c.fillStyle = f1; c.font = `800 26px ${SANS}`;
  c.fillText(d.rarityText, CARD_W - 40, 57);
  // portret
  motif(c, d, 40, 92, CARD_W - 80, 380);
  if (sil) {
    try { c.drawImage(sil, CARD_W / 2 - 120, 104, 240, 360); } catch { /* ignore */ }
  } else if (d.emoji) {
    c.textAlign = 'center'; c.font = `150px ${EMOJI}`; c.fillText(d.emoji, CARD_W / 2, 290);
  }
  // ime in alter ego
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fillStyle = '#ffffff';
  c.shadowColor = '#000'; c.shadowOffsetX = 3; c.shadowOffsetY = 3; c.shadowBlur = 0;
  fitText(c, d.name.toUpperCase(), 40, 532, CARD_W - 80, 50, 900);
  c.shadowColor = 'transparent';
  c.fillStyle = '#c9bfe6';
  fitText(c, d.alterEgo || ' ', 40, 566, CARD_W - 80, 24, 600);
  // vrstice
  const row = (label, value, y) => {
    c.fillStyle = '#9d92c2'; c.font = `700 16px ${SANS}`; c.fillText(label.toUpperCase(), 40, y);
    c.fillStyle = '#ffffff'; c.font = `700 21px ${SANS}`; wrapText(c, value, 170, y, CARD_W - 210, 24, 2);
  };
  row('Ekipe', d.teams, 608);
  row('Prvi strip', String(d.firstComic), 660);
  // paleta + simbol
  c.fillStyle = '#9d92c2'; c.font = `700 16px ${SANS}`; c.fillText('PALETA', 40, 702);
  const sw = 42;
  d.palette.forEach((col, i) => { rrect(c, 170 + i * (sw + 8), 682, sw, 28, 6); c.fillStyle = col; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.5)'; c.stroke(); });
  if (d.symbol || d.emoji) {
    const sx = 170 + d.palette.length * (sw + 8) + 12;
    c.fillStyle = '#ffffff'; c.font = `700 20px ${SANS}`;
    const txt = d.symbol ? `simbol: ${d.symbol}` : '';
    c.fillText(txt, sx, 703, CARD_W - 40 - sx - 34);
    if (d.emoji) { c.font = `26px ${EMOJI}`; c.textAlign = 'right'; c.fillText(d.emoji, CARD_W - 40, 706); c.textAlign = 'left'; }
  }
  // noga: datum in način, grb igralca, Herodle
  c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 2; c.beginPath(); c.moveTo(40, 732); c.lineTo(CARD_W - 40, 732); c.stroke();
  c.fillStyle = '#ffd23f'; c.font = `800 19px ${SANS}`;
  c.fillText(`ZLATO · ${d.when || 'uganjen'}`, 40, 762, CARD_W - 80);
  if (d.emblem) {
    c.beginPath(); c.arc(62, 796, 20, 0, Math.PI * 2); c.fillStyle = '#120b22'; c.fill();
    c.lineWidth = 4; c.strokeStyle = d.emblem.color; c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `22px ${EMOJI}`; c.fillStyle = '#fff'; c.fillText(d.emblem.emoji, 62, 797);
    c.textAlign = 'left'; c.font = `700 17px ${SANS}`; c.fillStyle = '#c9bfe6'; c.fillText(d.emblem.team, 92, 797, 220);
    c.textBaseline = 'alphabetic';
  }
  c.textAlign = 'right'; c.fillStyle = '#ffffff'; c.font = `900 24px ${SANS}`;
  c.fillText('HERODLE', CARD_W - 40, 795);
  c.fillStyle = '#9d92c2'; c.font = `700 14px ${SANS}`;
  c.fillText(`${d.hubName} · neuradna fan igra`, CARD_W - 40, 815);
  c.textAlign = 'left';
  c.restore();
  if (d.gold) sheen(c, d);
  return canvas;
}

/* ------------------------------------------------------------------ silhueta, PNG, deljenje */

/** Naloži našo SVG silhueto lika kot sliko (ali null; nikoli ne vrže). */
export async function loadSilhouette(id, hint) {
  try {
    const [{ SIL }, { svgFor }, L] = await Promise.all([import('./silhouettes.js'), import('./silhouette-svg.js'), import('./logic.js')]);
    if (!SIL[id] || !L.silhouettePool(Object.keys(SIL).map(x => ({ id: x })), SIL).includes(id)) return null;
    const svg = svgFor(SIL[id], hint?.palette, L.SIL_CARD_STAGE, { symbol: hint?.symbol, id: 'share-' + id, label: 'Silhueta' })
      .replace('<svg ', '<svg width="400" height="600" ');
    const img = new Image();
    img.decoding = 'async';
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
    return img;
  } catch { return null; }
}

/** Karta kot PNG (Blob). */
export async function cardBlob(h, entry, o = {}) {
  const { HINTS } = await import('./hints.js');
  const hint = HINTS[h.id] || null;
  const d = cardData(h, hint, entry, o);
  const sil = await loadSilhouette(h.id, hint);
  const cv = document.createElement('canvas');
  drawCard(cv, d, { sil });
  return { blob: await new Promise(r => cv.toBlob(r, 'image/png')), canvas: cv, data: d };
}

const fileName = h => `herodle-${h.id}.png`;

/**
 * Deli karto lika na 🥇: navigator.share({ files }), kjer gre; sicer prenos PNG in kopija v odložišče.
 * @returns {Promise<'share'|'download'|'none'>}
 */
export async function shareCard(ui, h, entry, o = {}) {
  if (!isHolo(entry)) { ui.toast('Karto lahko deliš, ko je lik v Herodexu na 🥇.', { icon: '🥇' }); return 'none'; }
  let res;
  try { res = await cardBlob(h, entry, o); } catch (e) { console.warn('[herodle] karta', e); ui.toast('Karte ni bilo mogoče narisati.', { icon: '⚠️' }); return 'none'; }
  const { blob } = res;
  if (!blob) { ui.toast('Karte ni bilo mogoče narisati.', { icon: '⚠️' }); return 'none'; }
  const file = new File([blob], fileName(h), { type: 'image/png' });
  const text = `${h.name} · holo karta ${rarityStars(rarityOf(h))} · Herodle`;
  try {
    if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ files: [file], title: 'Herodle — holo karta', text });
      return 'share';
    }
  } catch (e) { if (e?.name === 'AbortError') return 'none'; }
  // prenos
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = fileName(h); document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  let copied = false;
  try {
    if (window.ClipboardItem && navigator.clipboard?.write) { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); copied = true; }
  } catch { /* odložišče ni na voljo */ }
  ui.toast(copied ? 'Karta je prenesena in v odložišču.' : 'Karta je prenesena (PNG).', { icon: '🖼️' });
  return 'download';
}

/* ------------------------------------------------------------------ holo v DOM-u */

let tiltOn = false;
/** Sijaj sledi kazalcu in dotiku (in nagibu naprave, kjer to gre brez dovoljenja). Ob reduced-motion nič. */
export function bindHolo(root) {
  if (!root || root.dataset.holoBound || reduced()) return;
  root.dataset.holoBound = '1';
  const move = e => {
    const el = e.target.closest?.('.hd-holo');
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${Math.round(100 * (e.clientX - r.left) / r.width)}%`);
    el.style.setProperty('--my', `${Math.round(100 * (e.clientY - r.top) / r.height)}%`);
  };
  root.addEventListener('pointermove', move, { passive: true });
  root.addEventListener('pointerdown', move, { passive: true });
  if (!tiltOn && typeof window !== 'undefined' && 'DeviceOrientationEvent' in window && typeof DeviceOrientationEvent.requestPermission !== 'function') {
    tiltOn = true;
    window.addEventListener('deviceorientation', e => {
      if (e.gamma == null) return;
      const x = Math.max(0, Math.min(100, 50 + e.gamma * 1.4)), y = Math.max(0, Math.min(100, 50 + ((e.beta || 45) - 45) * 1.4));
      document.querySelectorAll('.hd-holo').forEach(el => { el.style.setProperty('--mx', `${x}%`); el.style.setProperty('--my', `${y}%`); });
    }, { passive: true });
  }
}

/** CSS spremenljivke palete za holo sijaj (style="…"). */
export const holoStyle = palette => (palette || []).slice(0, 4).map((c, i) => `--p${i}:${c}`).join(';');
