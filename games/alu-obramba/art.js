/* =====================================================================
   ALU OBRAMBA — art.js: AI slike (art/) z rezervno grafiko iz kode.
   sprite(id) vrne { img } ali { draw } — renderer in UI ne vesta, kaj rišeta.
   Nastavitev »Grafika: ilustracije / klasična« → setStyle('slike' | 'klasicna').
   ===================================================================== */
import { UNIT_ART } from './art/enote/img/index.js';
import { HALL_ART } from './art/hale/img/index.js';
import { MACHINES, forklift } from './render/machines.js';
import { RUSTERS, GEAR, joze, oksid } from './render/rusters.js';
import { MACHINES2 } from './render/machines2.js';
import { CORROSION } from './render/corrosion.js';
import { BOSS_ART } from './art/sef/img/index.js';
import { STORY_ART } from './art/zgodba/img/index.js';
import { SKINS } from './progress.js';

let style = 'slike';
const imgs = new Map();
let onLoad = () => {};

function image(key, url) {
  let i = imgs.get(key);
  if (!i) {
    i = { el: new Image(), ok: false };
    imgs.set(key, i);
    i.el.onload = () => { i.ok = true; if (!key.startsWith('hala:')) i.el.aoBox = visibleBox(i.el); onLoad(key); };
    i.el.onerror = () => { i.bad = true; };
    i.el.src = url;
  }
  return i.ok ? i.el : null;
}
/** Vidni del prozorne slike (deleži 0–1), da vsi stojijo na tleh in so enako veliki. */
function visibleBox(el) {
  const n = 96, cv = document.createElement('canvas'); cv.width = cv.height = n;
  const c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(el, 0, 0, n, n);
  const p = c.getImageData(0, 0, n, n).data;
  let x0 = n, y0 = n, x1 = 0, y1 = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (p[(y * n + x) * 4 + 3] > 60) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  return x1 > x0 ? { x: x0 / n, y: y0 / n, w: (x1 - x0) / n, h: (y1 - y0) / n } : { x: 0, y: 0, w: 1, h: 1 };
}
const bossUrl = id => (BOSS_ART[id] ? new URL(`art/sef/img/${BOSS_ART[id].f}?v=${BOSS_ART[id].v}`, import.meta.url).href : null);
/** Diapozitiv konca kampanje ali null (rezervna risba: ui-game.js). */
export const storyUrl = id => (style === 'slike' && STORY_ART[id] ? new URL(`art/zgodba/img/${STORY_ART[id].f}?v=${STORY_ART[id].v}`, import.meta.url).href : null);
const HALLS = { 1: 'livarna', 2: 'nocna', 3: 'kanal', 4: 'dimna', 5: 'streha' };
const unitUrl = id => (UNIT_ART[id] ? new URL(`art/enote/img/${UNIT_ART[id].f}?v=${UNIT_ART[id].v}`, import.meta.url).href : null);
const hallUrl = id => (HALL_ART[id] ? new URL(`art/hale/img/${HALL_ART[id].f}?v=${HALL_ART[id].v}`, import.meta.url).href : null);

export const setStyle = s => { style = s === 'klasicna' ? 'klasicna' : 'slike'; };
export const hasArt = () => Object.keys(UNIT_ART).length > 0;
/** Ob vsaki naloženi sliki (renderer počisti predpomnilnik risb). */
export const whenLoaded = fn => { onLoad = fn; };
/** Začni nalagati slike vnaprej. */
export function preload(world) {
  if (style !== 'slike') return;
  for (const id of Object.keys(UNIT_ART)) image(id, unitUrl(id));
  const h = HALLS[world];
  if (HALL_ART[h]) image('hala:' + h, hallUrl(h));
  if (world === 5 && BOSS_ART.kolos) image('kolos', bossUrl('kolos'));
}

/** Barva viličarja: ključ iz skladišča (SKINS) ali neposredno »#rrggbb« (predmet iz trgovine). */
const skinColor = s => SKINS[s]?.color || (/^#[0-9a-f]{6}$/i.test(s) ? s : null);
/** Slika stroja/rjavca/opreme. → { img } | { draw: ctx => … (okvir 100 × 100) } */
export function sprite(id, skin = 'rumen') {
  if (id.startsWith('gear:')) return { draw: GEAR[id.slice(5)] };
  const art = id === 'mali' ? 'rjavec' : id;
  if (style === 'slike' && UNIT_ART[art]) {
    const el = image(art, unitUrl(art));
    if (el) return { img: id === 'vilicar' && skin !== 'rumen' && skinColor(skin) ? recolor(el, skin) : el };
  }
  if (id === 'kolos' && style === 'slike' && BOSS_ART.kolos) { const el = image('kolos', bossUrl('kolos')); if (el) return { img: el }; }
  if (id === 'vilicar') return { draw: c => forklift(c, skinColor(skin) || SKINS.rumen.color) };
  if (id === 'joze') return { draw: joze };
  if (id === 'oksid') return { draw: oksid };
  return { draw: MACHINES[id] || MACHINES2[id] || RUSTERS[id] || CORROSION[id] };
}
/** Barvni viličar: rumene točke slike dobijo odtenek kupljene barve (svetlost ostane). */
const tinted = {};
function recolor(el, skin) {
  if (tinted[skin]) return tinted[skin];
  const cv = document.createElement('canvas'); cv.width = el.naturalWidth; cv.height = el.naturalHeight;
  const c = cv.getContext('2d'); c.drawImage(el, 0, 0);
  const d = c.getImageData(0, 0, cv.width, cv.height), p = d.data, hex = skinColor(skin);
  const t = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i], g = p[i + 1], b = p[i + 2], max = Math.max(r, g, b);
    if (!p[i + 3] || max - b < 70 || g < r * 0.55 || g > r * 1.1) continue;      // le rumena in oranžno rumena
    const w = (r - Math.max(b, 0)) / Math.max(1, r), l = r / 235;
    for (let k = 0; k < 3; k++) p[i + k] = Math.min(255, t[k] * l * w + r * (1 - w));
  }
  c.putImageData(d, 0, 0);
  cv.aoBox = el.aoBox;
  return (tinted[skin] = cv);
}

export function hall(world) {
  const h = HALLS[world];
  return style === 'slike' && HALL_ART[h] ? image('hala:' + h, hallUrl(h)) : null;
}

/** Majhna slika za kartice, Priročnik in izbiro (canvas element; sama se osveži, ko se slika naloži). */
const thumbs = new Set();
export function thumb(id, size = 64, { shadow = false, skin } = {}) {
  const cv = document.createElement('canvas');
  const k = Math.min(2, window.devicePixelRatio || 1);
  cv.width = cv.height = Math.round(size * k);
  cv.style.width = cv.style.height = size + 'px';
  cv.className = 'ao-thumb';
  const paint = () => {
    const c = cv.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    paintSprite(c, sprite(id, skin), 0, 0, cv.width);
    if (shadow) { c.globalCompositeOperation = 'source-in'; c.fillStyle = '#0d1226'; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'source-over'; }
  };
  paint();
  thumbs.add(new WeakRef(Object.assign(cv, { aoPaint: paint })));
  return cv;
}
export function repaintThumbs() {
  for (const r of thumbs) { const cv = r.deref(); if (!cv) thumbs.delete(r); else cv.aoPaint(); }
}
/** Nariši risbo v kvadrat s stranico s. */
export function paintSprite(c, sp, x, y, s) {
  if (sp.img) {
    const b = sp.img.aoBox || { x: 0, y: 0, w: 1, h: 1 }, k = Math.min(0.97 / b.w, 0.93 / b.h) * s;      // dno na 95 % okvira
    c.imageSmoothingQuality = 'high';
    c.drawImage(sp.img, x + s / 2 - (b.x + b.w / 2) * k, y + s * 0.95 - (b.y + b.h) * k, k, k);
    return;
  }
  if (!sp.draw) return;
  c.save(); c.translate(x, y); c.scale(s / 100, s / 100); sp.draw(c); c.restore();
}
