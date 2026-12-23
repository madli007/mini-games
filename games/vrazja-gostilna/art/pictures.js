/* VRAŽJA GOSTILNA — art/pictures.js: AI slike v igri (vrag, predmeti, ozadja) in njihova rezerva: brez slike ali ob napaki nalaganja ostane risba SVG oziroma emoji. */
import { VRAG_IMAGES } from './vrag/img/index.js';
import { OZADJA_IMAGES } from './ozadja/img/index.js';
import { PREDMETI_IMAGES } from './predmeti/img/index.js';

const SETS = { vrag: VRAG_IMAGES, ozadja: OZADJA_IMAGES, predmeti: PREDMETI_IMAGES };
const dead = new Set(), back = new Map(), kept = [];
/** Naslov slike ali '' (ni narisana ali se ni naložila). */
export function picUrl(set, id) {
  const list = SETS[set], key = `${set}/${id}`;
  return Object.hasOwn(list, id) && !dead.has(key) ? `${new URL(`./${set}/img/${list[id].f}`, import.meta.url).href}?v=${list[id].v}` : '';
}
/** HTML slike ali rezerva (html); ob napaki se slika zamenja z rezervo. */
export function picHTML(set, id, spare, cls = '') {
  const url = picUrl(set, id), key = `${set}/${id}`;
  if (!url) return spare;
  back.set(key, spare);
  return `<img class="pic ${cls}" data-pic="${key}" src="${url}" alt="" draggable="false">`;
}
/** Predmet: slika ali emoji. */
export const itemHTML = (id, item) => picHTML('predmeti', id, item.icon, 'it');

/** Enkrat ob zagonu: rezerva ob napaki, izrazi vraga vnaprej (zamenjava izraza ne sme utripniti), ozadja šele, ko se prikažejo (game.css). */
export function wirePictures() {
  document.addEventListener('error', e => {
    const key = e.target?.dataset?.pic;
    if (!key) return;
    dead.add(key);
    const t = document.createElement('template');
    t.innerHTML = back.get(key) ?? '';
    e.target.replaceWith(t.content);
  }, true);
  for (const id of Object.keys(VRAG_IMAGES)) { const img = new Image(); img.onerror = () => dead.add(`vrag/${id}`); img.src = picUrl('vrag', id); kept.push(img); }
  for (const id of Object.keys(OZADJA_IMAGES)) document.body.style.setProperty(`--bg-${id}`, `url("${picUrl('ozadja', id)}")`);
}
