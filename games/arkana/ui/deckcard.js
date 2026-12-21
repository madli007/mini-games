/* =====================================================================
   Arkana — ui/deckcard.js: kartica decka za vse izbire decka (turnirski večer, dvoboj s prijatelji, trening, začetni deck).
   Ilustracija glavne karte (SVG rezerva + lena slika), element, slog, krivulja ravni, opis; pripravljeni decki še zahtevnost.
   Samo prikaz: klik obravnava klicatelj prek atributa, ki ga sam poda (data-deck, data-k, data-mine …).
   ===================================================================== */
import { deckSummary, CURVE_MAX } from '../decks/summary.js';
import { presetById } from '../decks/presets.js';
import { artImgHTML, elIcon, esc, CARD } from './card.js';

/** Zahtevnost pripravljenih deckov za začetnika (presets.js → diff). */
const DIFF = { 1: 'Za začetnike', 2: 'Srednje težek', 3: 'Za izkušene' };

function curveHTML(curve) {
  const W = 92, H = 24, step = W / CURVE_MAX, max = Math.max(1, ...curve);
  const label = 'Bitja po ravneh: ' + curve.map((n, i) => `${i + 1}${i + 1 === CURVE_MAX ? '+' : ''}: ${n}`).join(', ');
  return `<svg class="ak-dcard__curve" viewBox="0 0 ${W} 36" role="img" aria-label="${label}"><title>${label}</title>${curve.map((n, i) => {
    const h = n ? Math.max(3, n / max * H) : 1, x = i * step;
    return `<rect x="${(x + 1.5).toFixed(1)}" y="${(H - h).toFixed(1)}" width="${(step - 3).toFixed(1)}" height="${h.toFixed(1)}" rx="1.5"${n ? '' : ' class="is-0"'}/><text x="${(x + step / 2).toFixed(1)}" y="34">${i + 1}${i + 1 === CURVE_MAX ? '+' : ''}</text>`;
  }).join('')}</svg>`;
}

const artHTML = id => `<span class="ak-dcard__art">${CARD[id] ? `<svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="#ak-art-${id}"/></svg>${artImgHTML(id)}` : ''}<i class="ak-dcard__on" aria-hidden="true">✓</i></span>`;

/**
 * Kartica decka (gumb). d: { key, name, icon, cards, desc? }
 * o: { attr: 'data-deck', value? (sicer d.key), on, desc? (namesto opisa decka), bad? (razlog, zakaj deck ni dovoljen) }
 */
export function deckCardHTML(d, { attr = 'data-deck', value = d.key, on = false, desc, bad = '' } = {}) {
  const p = String(d.key).startsWith('p:') ? presetById(d.key.slice(2)) : null;
  const s = deckSummary(d.cards), el = p?.element || s.element;
  return `<button type="button" class="ak-dcard ${el ? `ak-dcard--${el}` : ''}${bad ? ' is-bad' : ''}" ${attr}="${esc(value)}"${bad ? ' aria-disabled="true"' : ''} aria-pressed="${!!on}">
    <span class="ak-dcard__pic">${artHTML(s.main)}${curveHTML(s.curve)}</span>
    <span class="ak-dcard__body"><b>${esc(d.icon)} ${esc(d.name)}</b>
      <span class="ak-dcard__tags">${el ? `<i class="ak-dcard__el ak-bg-${el}">${elIcon(el)}${el}</i>` : ''}${s.style.map(t => `<i>${t}</i>`).join('')}${p && DIFF[p.diff] ? `<i class="ak-dcard__diff is-${p.diff}">${DIFF[p.diff]}</i>` : ''}</span>
      <small>${bad ? '⛔ ' : ''}${esc(bad || (desc ?? p?.desc ?? d.desc ?? ''))}</small></span></button>`;
}

/** Mreža kartic; o.on = ključ izbranega decka, o.before = HTML pred prvo kartico. */
export const deckGridHTML = (list, { on = null, attr, before = '' } = {}) => `<div class="ak-dgrid">${before}${list.map(d => deckCardHTML(d, { attr, on: d.key === on })).join('')}</div>`;

/** Strnjen prikaz izbranega decka v eni vrstici (nasprotnik v treningu). */
export function deckRowHTML(d) {
  const s = deckSummary(d.cards);
  return `${artHTML(s.main)}<span><b>${esc(d.icon)} ${esc(d.name)}</b><small>${[s.element, ...s.style].filter(Boolean).join(' · ')}</small></span>`;
}
