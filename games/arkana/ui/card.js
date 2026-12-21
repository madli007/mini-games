/* =====================================================================
   Arkana — izris karte (okvir v HTML/CSS, ilustracija iz SVG sprite-a; če ima karta sliko v art/img/index.js,
   je slika čez SVG — ob napaki nalaganja se odstrani in ostane SVG).
   cardHTML(card, { size: 'l'|'m'|'s', atk, def, down, pos, uid, cls, finish, missing, art: 'svg' (brez slike) })
   Redkost (ak-r-*) in različica (ak-f-*: ultimativna, duh) sta le videz (CSS, game.css »redkosti«).
   Velikost določi CSS spremenljivka --w (vse mere so v em).
   ===================================================================== */
import { ALL_CARDS, CARD } from '../cards/index.js';
import { artSymbol } from '../art/art.js';
import { ART_IMAGES } from '../art/img/index.js';
import { describe, typeLine, KW, RARITY_NAME, mechOf } from '../engine/describe.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Simboli elementov (lastni, preprosti). */
export const ELEMENT_ICON = {
  Ogenj: '<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z"/>',
  Voda: '<path d="M12 2c3 5 7 9 7 13a7 7 0 0 1-14 0c0-4 4-8 7-13z"/>',
  Zemlja: '<path d="M2 20 9 7l4 6 2-3 7 10z"/>',
  Zrak: '<path d="M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  Svetloba: '<circle cx="12" cy="12" r="4.5"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M20 4l-3 3M7 17l-3 3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  Senca: '<path d="M15 3a9 9 0 1 0 6 15A8 8 0 0 1 15 3z"/>',
  urok: '<path d="M12 2l2.6 6.4L21 9l-5 4.4L17.5 21 12 17.3 6.5 21 8 13.4 3 9l6.4-.6z"/>',
  zanka: '<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M12 1v6" stroke="currentColor" stroke-width="2.6"/>',
};
export const elIcon = (k, cls = 'ak-ico') => `<svg class="${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ELEMENT_ICON[k] || ELEMENT_ICON.urok}</svg>`;

/** Raven kot lunine mene (polna luna = 2 ravni, polmesec = 1). */
export function levelHTML(level, compact = false) {
  if (!level) return '';
  if (compact) return `<span class="ak-lv ak-lv--c" title="Raven ${level}"><svg viewBox="0 0 24 24" class="ak-moon"><path d="M15 2a10 10 0 1 0 7 17A9 9 0 0 1 15 2z"/></svg>${level}</span>`;
  const full = Math.floor(level / 2), half = level % 2;
  let s = '';
  for (let i = 0; i < full; i++) s += '<svg viewBox="0 0 24 24" class="ak-moon ak-moon--full"><circle cx="12" cy="12" r="9"/></svg>';
  if (half) s += '<svg viewBox="0 0 24 24" class="ak-moon"><path d="M15 3a9 9 0 1 0 6 15A8 8 0 0 1 15 3z"/></svg>';
  return `<span class="ak-lv" title="Raven ${level}">${s}<b>${level}</b></span>`;
}

const IMG_BASE = new URL('../art/img/', import.meta.url).href;

/** Slika ilustracije (ali '', če je karta nima). */
export function artImgHTML(id, images = ART_IMAGES) {
  const im = images[id];
  if (!im || !/^[a-z0-9-]+\.(webp|png|jpe?g)$/.test(im.f || '')) return '';
  return `<img class="ak-artimg" src="${IMG_BASE}${im.f}?v=${encodeURIComponent(im.v || '')}" alt="" loading="lazy" decoding="async" draggable="false" onerror="this.remove()">`;
}

let spriteReady = false;
/** Vstavi sprite z ilustracijami vseh kart (enkrat). */
export function ensureSprite(doc = document) {
  if (spriteReady || doc.getElementById('ak-sprite')) { spriteReady = true; return; }
  const div = doc.createElement('div');
  div.innerHTML = `<svg id="ak-sprite" xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">${ALL_CARDS.map(artSymbol).join('')}</svg>`;
  doc.body.prepend(div.firstChild);
  spriteReady = true;
  autoFit(doc);
}

/** Prilagodi naslov in besedilo karte, da nič ni odrezano (pomanjša pisavo; dolgo ime v dve vrstici, nato skrije
 *  pripoved). Vrne false, če karta še ni izrisana (skrita) — poskusi znova ob naslednji spremembi. */
export function fitCard(card) {
  const name = card.querySelector('.ak-name');
  if (!name || !name.clientWidth) return false;
  name.style.fontSize = '';
  name.classList.remove('ak-name--2');
  let f = 1.05;
  while (name.scrollWidth > name.clientWidth + 1 && f > 0.78) { f -= 0.05; name.style.fontSize = f.toFixed(2) + 'em'; }
  if (name.scrollWidth > name.clientWidth + 1) { name.classList.add('ak-name--2'); name.style.fontSize = '.86em'; }
  const t = card.querySelector('.ak-text');
  if (t && t.clientHeight) {
    t.style.fontSize = '';
    t.classList.remove('ak-text--noflav');
    const over = () => t.scrollHeight > t.clientHeight + 1;
    let g = 0.82;
    while (over() && g > 0.66) { g -= 0.03; t.style.fontSize = g.toFixed(2) + 'em'; }
    if (over() && t.querySelector('.ak-flavor')) t.classList.add('ak-text--noflav');
    while (over() && g > 0.52) { g -= 0.03; t.style.fontSize = g.toFixed(2) + 'em'; }
  }
  return true;
}

let fitObs = null;
/** Samodejno prilagajanje vseh velikih in srednjih kart, ki se pojavijo v dokumentu. */
export function autoFit(doc = document) {
  if (fitObs || typeof MutationObserver !== 'function') return;
  let queued = false;
  const run = () => {
    queued = false;
    doc.querySelectorAll('.ak-card--l:not([data-fit]), .ak-card--m:not([data-fit])').forEach(c => { if (fitCard(c)) c.dataset.fit = '1'; });
  };
  fitObs = new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(run); } });
  fitObs.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'open', 'hidden'] });
  // pisava iz Google Fonts lahko pride kasneje in spremeni širino
  doc.fonts?.ready?.then(() => { doc.querySelectorAll('.ak-card[data-fit]').forEach(c => delete c.dataset.fit); run(); });
  run();
}

const descCache = new Map();
export function textOf(card) {
  if (!descCache.has(card.id)) descCache.set(card.id, describe(card));
  return descCache.get(card.id);
}

const RAR = { navadna: '', redka: '◆', super: '◆◆', ultra: '✦' };
const FIN = { ultimativna: { i: '◈', t: 'Ultimativna različica' }, duh: { i: '✧', t: 'Različica duh' } };

/** Okvir karte. */
export function cardHTML(card, o = {}) {
  const size = o.size || 'm';
  if (!card) return backHTML(o);
  const t = textOf(card);
  const el = card.type === 'bitje' ? card.element : card.type;
  const fin = FIN[o.finish] ? o.finish : null;
  const cls = ['ak-card', `ak-card--${size}`, `ak-t-${card.type}`, card.type === 'bitje' ? `ak-e-${card.element}` : '', `ak-r-${card.rarity}`, fin ? `ak-f-${fin}` : '', o.missing ? 'ak-missing' : '', o.cls || ''].filter(Boolean).join(' ');
  const atk = o.atk ?? card.atk, def = o.def ?? card.def;
  const mod = (v, b) => (v > b ? ' ak-up' : v < b ? ' ak-down' : '');
  const stats = card.type === 'bitje'
    ? `<div class="ak-stats"><span class="ak-atk${mod(atk, card.atk)}${o.pos === 'def' ? ' ak-dim' : ''}"><i>NAP</i>${atk}</span><span class="ak-def${mod(def, card.def)}${o.pos === 'atk' ? ' ak-dim' : ''}"><i>OBR</i>${def}</span></div>`
    : `<div class="ak-stats ak-stats--spell"><span>${card.type === 'urok' ? { navadni: 'Urok', trajni: 'Trajni urok', hitri: 'Hitri urok' }[card.subtype] : 'Zanka'}</span></div>`;
  const kw = t.keywords.length ? `<p class="ak-kw">${t.keywords.map(k => `<b>${esc(k)}</b>`).join(' · ')}</p>` : '';
  const body = size === 'l'
    ? `<div class="ak-text">${kw}${t.lines.map(l => `<p>${esc(l)}</p>`).join('')}${card.flavor ? `<p class="ak-flavor">${esc(card.flavor)}</p>` : ''}</div>`
    : size === 'm' ? `<div class="ak-text ak-text--m">${t.keywords.length ? esc(t.keywords.join(' · ')) : t.lines.length ? esc(t.lines[0]).slice(0, 70) + (t.lines[0].length > 70 ? '…' : '') : `<i>${esc(card.flavor)}</i>`}</div>` : '';
  return `<div class="${cls}"${o.uid ? ` data-uid="${o.uid}"` : ''} data-id="${card.id}">
    <div class="ak-frame">
      <div class="ak-head"><span class="ak-name">${esc(card.name)}</span>${elIcon(el, 'ak-ico ak-el')}</div>
      <div class="ak-meta">${levelHTML(card.level, size === 's')}<span class="ak-rar" title="${RARITY_NAME[card.rarity]}${fin ? ' · ' + FIN[fin].t : ''}">${fin ? `<i class="ak-fin">${FIN[fin].i}</i>` : ''}${RAR[card.rarity]}</span></div>
      ${(() => { const img = o.art === 'svg' ? '' : artImgHTML(card.id); return `<div class="ak-art${img ? ' ak-art--img' : ''}"><svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice"><use href="#ak-art-${card.id}"/></svg>${img}</div>`; })()}
      ${size !== 's' ? `<div class="ak-type">${esc(typeLine(card))}</div>` : ''}
      ${body}
      ${stats}
      <div class="ak-holo" aria-hidden="true"></div>
    </div>${o.extra || ''}
  </div>`;
}

/** Hrbtišča iz trgovine (value.key predmeta slota 'back'): barve in motiv v krogu 100 × 140. */
const BACKS = {
  jezero: { a: '#2b8fa6', b: '#071f2c', line: '#9fe8f5', ink: '#e6fbff', art: c => [52, 64, 76, 88].map((y, i) => `<path d="M${26 + i * 2} ${y}q6-6 12 0t12 0t12 0t${12 - i * 2} 0" fill="none" stroke="${i % 2 ? c.ink : c.line}" stroke-width="2.4" stroke-linecap="round"/>`).join('') + '<circle cx="50" cy="38" r="5" fill="#ffe9a8"/>' },
  lipa: { a: '#4c9a48', b: '#0d2716', line: '#ffd36b', ink: '#f3ffe0', art: () => '<path d="M50 44c16 0 24 12 20 26c-3 10-12 18-20 26c-8-8-17-16-20-26c-4-14 4-26 20-26z" fill="#a8e07a" stroke="#ffd36b" stroke-width="1.6"/><path d="M50 46v58M50 62l12-8M50 62l-12-8M50 76l13-8M50 76l-13-8" fill="none" stroke="#2c6a2a" stroke-width="1.8" stroke-linecap="round"/>' },
  lucke: { a: '#1b5a4c', b: '#050f14', line: '#7dffc0', ink: '#d8ffe9', art: () => '<g class="ak-bk-glow"><circle cx="50" cy="72" r="20" fill="#7dffc0" opacity=".22"/><path d="M50 46c4 12 14 16 14 28a14 14 0 0 1-28 0c0-12 10-16 14-28z" fill="#b6ffcf"/><circle cx="45" cy="74" r="1.8" fill="#07161a"/><circle cx="55" cy="74" r="1.8" fill="#07161a"/></g><circle cx="26" cy="108" r="3" fill="#b6ffcf" opacity=".8"/><circle cx="74" cy="30" r="2.4" fill="#b6ffcf" opacity=".8"/><path d="M14 116q9-5 18 0t18 0t18 0t18 0" fill="none" stroke="#7dffc0" stroke-width="1.6" opacity=".6"/>' },
  mojster: { a: '#7a1a44', b: '#1a0612', line: '#ffd36b', ink: '#ffe9a8', art: () => `<path d="M50 44l7 18h19l-15 12l6 19l-17-11l-17 11l6-19l-15-12h19z" fill="#ffd36b" stroke="#fff1b0" stroke-width="1"/><circle cx="50" cy="71" r="7" fill="#7a1a44"/><path d="M50 66a5 5 0 1 0 4 8a4 4 0 0 1-4-8z" fill="#fff1b0"/>` },
};

/** Hrbtna stran: lunin krog z vozlom (lasten motiv); o.back = ključ hrbtišča iz trgovine. */
export function backHTML(o = {}) {
  const c = BACKS[o.back];
  if (c) {
    return `<div class="ak-card ak-card--${o.size || 'm'} ak-back ${o.cls || ''}"${o.uid ? ` data-uid="${o.uid}"` : ''}>
    <div class="ak-frame"><svg viewBox="0 0 100 140" class="ak-backart" aria-hidden="true">
      <defs><radialGradient id="akbk-${o.back}" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="${c.a}"/><stop offset="1" stop-color="${c.b}"/></radialGradient></defs>
      <rect width="100" height="140" rx="6" fill="url(#akbk-${o.back})"/>
      <rect x="5" y="5" width="90" height="130" rx="4" fill="none" stroke="${c.line}" stroke-width="1.4" opacity=".75"/>
      <circle cx="50" cy="70" r="33" fill="none" stroke="${c.ink}" stroke-width="1.6" opacity=".8"/>
      ${c.art(c)}
      ${[[14, 16], [86, 16], [14, 124], [86, 124]].map(([x, y]) => `<path d="M${x} ${y - 5}l5 5l-5 5l-5-5z" fill="${c.line}" opacity=".85"/>`).join('')}
    </svg></div></div>`;
  }
  return `<div class="ak-card ak-card--${o.size || 'm'} ak-back ${o.cls || ''}"${o.uid ? ` data-uid="${o.uid}"` : ''}>
    <div class="ak-frame"><svg viewBox="0 0 100 140" class="ak-backart" aria-hidden="true">
      <defs><radialGradient id="akbk" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#5a3fa0"/><stop offset="1" stop-color="#1a1030"/></radialGradient></defs>
      <rect x="0" y="0" width="100" height="140" rx="6" fill="url(#akbk)"/>
      <rect x="5" y="5" width="90" height="130" rx="4" fill="none" stroke="#c9a5ff" stroke-width="1" opacity=".6"/>
      <circle cx="50" cy="70" r="28" fill="none" stroke="#e8d8ff" stroke-width="2.2"/>
      <path d="M50 42a28 28 0 0 1 0 56a20 20 0 0 0 0-56z" fill="#e8d8ff" opacity=".85"/>
      <path d="M38 58c8 6 16 6 24 0M38 82c8-6 16-6 24 0M38 58c-6 8-6 16 0 24M62 58c6 8 6 16 0 24" fill="none" stroke="#ffd36b" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="50" cy="70" r="4" fill="#ffd36b"/>
      ${[0, 1, 2, 3].map(i => `<circle cx="${[14, 86, 14, 86][i]}" cy="${[16, 16, 124, 124][i]}" r="3" fill="#c9a5ff" opacity=".7"/>`).join('')}
    </svg></div></div>`;
}

/** Razlaga ključnih besed (za pregled karte). */
export function keywordHelp(card) {
  return [...(card.keywords || []).map(k => KW[k]).filter(Boolean), ...mechOf(card)];
}

export { CARD, esc };
