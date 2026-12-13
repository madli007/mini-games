/* =====================================================================
   KAZINO — AI slike avtomatov (simboli, razširjeni wild, ozadja).
   Opisi: art/opisi.js · manifesti: art/<simboli|visoki|ozadja>/img/index.js.
   Rezerva je vedno tu: SVG simboli (themes.js) in CSS prelivi (game.css).
   Slika se uporabi šele, ko se res naloži; ob napaki ostane rezerva.
   Igralec lahko izbere »klasično« grafiko (lokalna nastavitev kazino:art).
   ===================================================================== */
import * as S from '../../../shared/storage.js';
import { SYMBOL_IMAGES } from '../art/simboli/img/index.js';
import { TALL_IMAGES } from '../art/visoki/img/index.js';
import { BACKGROUND_IMAGES } from '../art/ozadja/img/index.js';

/** Kompleti slik po temah (theme.art). Nov avtomat: svoje podmape v art/ in vnos tukaj. */
const SETS = {
  zlatorog: { symbols: SYMBOL_IMAGES, tall: TALL_IMAGES, bg: BACKGROUND_IMAGES },
};

const KEY = 'kazino:art';
export const artOn = () => S.load(KEY, true) !== false;
export const setArtOn = on => S.save(KEY, !!on);
/** Ali ima tema sploh kakšno sliko (sicer stikala ne kažemo). */
export const hasArt = theme => {
  const s = SETS[theme?.art];
  return !!s && Object.keys(s.symbols).length + Object.keys(s.tall).length + Object.keys(s.bg).length > 0;
};

const url = (sub, e) => new URL(`../art/${sub}/img/${e.f}?v=${e.v}`, import.meta.url).href;
const cache = new Map();
/** Naloži sliko: obljuba z URL-jem ali null (ni slike, napaka nalaganja). */
function load(u) {
  if (!u) return Promise.resolve(null);
  if (!cache.has(u)) cache.set(u, new Promise(r => { const i = new Image(); i.onload = () => r(u); i.onerror = () => r(null); i.src = u; }));
  return cache.get(u);
}

/** URL slike (ali null): kind = 'symbols' | 'tall' | 'bg', id = ime simbola ali način ozadja. */
export function artUrl(theme, kind, id) {
  const s = SETS[theme?.art];
  const e = s?.[kind]?.[id];
  return e && artOn() ? url({ symbols: 'simboli', tall: 'visoki', bg: 'ozadja' }[kind], e) : null;
}

/** Vsebina <symbol> (viewBox 100 × 100) s sliko in napisom. */
export const symbolArt = (u, over = '') => `<image href="${u}" x="0" y="0" width="100" height="100" preserveAspectRatio="xMidYMid meet"/>${over}`;

/**
 * Simbole v <defs> zamenja s slikami (ali vrne SVG rezervo, če je art izklopljen).
 * Vse celice uporabljajo <use href="#kzs-i">, zato se spremenijo same.
 * @param {Element} defs  @param {Object} theme  @param {string[]} names cfg.symbols
 */
export function applySymbols(defs, theme, names) {
  names.forEach(async (n, i) => {
    const sym = defs.querySelector(`#kzs-${i}`);
    if (!sym) return;
    const u = await load(artUrl(theme, 'symbols', n));
    sym.innerHTML = u ? symbolArt(u, theme.artOver?.[n]) : theme.symbols[i];
  });
}

/** Razširjeni wild: URL slike (že naložene) ali null. */
export const tallArt = async (theme, name) => load(artUrl(theme, 'tall', name));

/**
 * Ozadja na plošči avtomata: CSS spremenljivke --kz-bg-<način> in razredi has-bg-<način>.
 * @param {HTMLElement} board  @param {Object} theme
 */
export function applyBackgrounds(board, theme) {
  for (const mode of ['osnovna', 'brezplacni', 'bonus']) {
    board.classList.remove('has-bg-' + mode);
    board.style.removeProperty('--kz-bg-' + mode);
    load(artUrl(theme, 'bg', mode)).then(u => {
      if (!u || !artOn()) return;
      board.style.setProperty('--kz-bg-' + mode, `url("${u}")`);
      board.classList.add('has-bg-' + mode);
    });
  }
}

/** Ikona simbola zunaj kolutov (kartica v predsobi): SVG rezerva, slika jo zamenja, ko se naloži. */
export function upgradeIcon(svg, theme, name) {
  load(artUrl(theme, 'symbols', name)).then(u => { if (u) svg.innerHTML = symbolArt(u, theme.artOver?.[name]); });
}
