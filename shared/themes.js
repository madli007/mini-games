/* =====================================================================
   MINI GAMES — themes.js: izgled posamezne igre (barve menija) in naslovne slike iger.
     ui.header() pokliče applyTheme(hub.gameId): barvi iz THEMES gresta v --gt (poudarek) in --gt-tint (plošče, ozadje),
     slika igre v --gt-art; pravila so v ui.css (»tema igre«, .mg-cover, .gart).
     Igra brez vnosa (Arkana, Herodle, pinballa) obdrži svoj izgled.
   Slike: games/hub/art (node tools/art.mjs … hub). Brez slike ali ob napaki nalaganja ostane emoji.
   ===================================================================== */

/** id igre → [poudarek (naslovi, zavihki: svetla barva, na njej je temno besedilo), odtenek plošč in ozadja]. */
export const THEMES = {
  reakcija: ['#39ff88', '#1fae4a'],
  ladjice: ['#4de1ff', '#0f7fd0'],
  krogla: ['#ffd23f', '#4358c8'],
  rusilec: ['#ff8fd0', '#c4247f'],
  dirka: ['#6fe9ff', '#1a86c9'],
  zaporedje: ['#c78bff', '#8a35e0'],
  frnikole: ['#ff9bea', '#8d2fc0'],
  skoki: ['#8fd8ff', '#3f7fd0'],
  'ustavi-uro': ['#4dd4ff', '#138a9c'],
  svetisce: ['#ffc861', '#2f8a4a'],
  patrulja: ['#7fd0ff', '#2f76c4'],
  jamar: ['#ffb05c', '#a8551c'],
  kolo: ['#f2b27a', '#96582e'],
  motorist: ['#ff9a4d', '#c2461f'],
  gneca: ['#6cc0ff', '#2a62d8'],
  kazino: ['#ffc531', '#b3261e'],
  minigolf3d: ['#8df06a', '#2f9a45'],
  'alu-obramba': ['#ffb35c', '#4a7fb0'],
  'lane-wars': ['#ffc24d', '#3f7f8f'],
  'optikova-hisa': ['#e2b25a', '#8a4f22'],
  'vrazja-gostilna': ['#ff9a5c', '#8a2a1a'],
  aluminijada: ['#ff9a4d', '#3f66b0'],
};

const ART_DIR = new URL('../games/hub/art/img/', import.meta.url).href;
let manifest = null;
/** Seznam slik (enkrat); brez njega so povsod emoji. */
export function loadArt() {
  manifest ||= import('../games/hub/art/img/index.js').then(m => m.HUB_ART).catch(e => { console.warn('Naslovne slike iger:', e); return {}; });
  return manifest;
}

/** Naslov slike igre ali ''. @param {Object} art rezultat loadArt() */
export const artUrl = (art, id) => (Object.hasOwn(art, id) ? `${ART_DIR}${art[id].f}?v=${art[id].v}` : '');

/** Nastavi temo igre na <body> (brez vnosa v THEMES ne naredi ničesar). */
export async function applyTheme(id) {
  if (typeof document === 'undefined' || !Object.hasOwn(THEMES, id)) return;
  const b = document.body, [accent, tint] = THEMES[id];
  b.classList.add('mg-themed');
  b.style.setProperty('--gt', accent);
  b.style.setProperty('--gt-tint', tint);
  const url = artUrl(await loadArt(), id);
  if (!url) return;
  b.style.setProperty('--gt-art', `url("${url}")`);
  b.classList.add('mg-has-art');
  const img = new Image();
  img.onerror = () => b.classList.remove('mg-has-art');
  img.src = url;
}
