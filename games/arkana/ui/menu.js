/* =====================================================================
   Arkana — ui/menu.js: glavni meni (vhod v deželo): pokrajina dneva, gumb »Igraj«, ploščice načinov in zbirke, pomoč in nastavitve.
   Samo HTML iz podanih podatkov; klike (data-go) obravnava game.js → menu(). Slike so iste kot na kartah in v kampanji;
   brez njih (napaka nalaganja, »Ilustracije: klasične«) ostane SVG karte oziroma barvni preliv.
   ===================================================================== */
import { plural } from '../../../shared/util.js';
import { igrajHtml } from '../../../shared/meni.js';
import { REGIONS } from '../campaign/data.js';
import { artImgHTML, cardHTML, esc, CARD } from './card.js';
import { regionUrl } from './campaign.js';

/** Glavna dejanja in zbirka: ključ (data-go) → naslov in karta za ozadje ploščice. */
export const PLAY = [
  { go: 'puzzle', icon: '📅', name: 'Dnevni izziv', art: 'speci-kralj' },
  { go: 'camp', icon: '🗺️', name: 'Kampanja', art: 'zmaj-smarne-gore' },
  { go: 'online', icon: '🤝', name: 'S prijatelji', art: 'kresna-noc' },
  { go: 'train', icon: '💪', name: 'Trening', art: 'pesoglavec' },
];
export const COLLECT = [
  { go: 'packs', icon: '🎴', name: 'Paketki', art: 'skratov-zaklad', y: 85 },
  { go: 'album', icon: '📖', name: 'Album', art: 'zrcalo-resnice' },
  { go: 'decks', icon: '🃏', name: 'Decki', art: 'vrhovna-coprnica', y: 12 },
  { go: 'market', icon: '🏪', name: 'Tržnica', art: 'kupcija-na-razpotju' },
];
const HERO_CARDS = ['zlatorog', 'zmaj-smarne-gore', 'povodni-moz'];

/** Pokrajina na vrhu menija: vsak dan druga (dan = 'YYYY-MM-DD'). */
export function regionOfDay(day) {
  const n = Math.floor(Date.parse(day + 'T00:00:00Z') / 864e5);
  return REGIONS[Number.isFinite(n) ? ((n % REGIONS.length) + REGIONS.length) % REGIONS.length : 0];
}

function tile(t, m, cls) {
  const off = m.off.includes(t.go), n = m.badge?.[t.go] | 0;
  const art = CARD[t.art] ? `<svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice"><use href="#ak-art-${t.art}"/></svg>${artImgHTML(t.art)}` : '';
  return `<button type="button" class="ak-tile ${cls}${off ? ' is-off' : ''}" data-go="${t.go}">
    <span class="ak-tile__art" aria-hidden="true"${t.y == null ? '' : ` style="--py:${t.y}%"`}>${art}</span>
    <span class="ak-tile__txt"><b><i aria-hidden="true">${t.icon}</i> ${t.name}${n ? ` <span class="ak-mbadge">${n}</span>` : ''}</b><small>${esc(m.sub[t.go] || '')}</small></span></button>`;
}

export const duelsWins = (d, w) => `${plural(d, 'dvoboj', 'dvoboja', 'dvoboji', 'dvobojev')} · ${plural(w, 'zmaga', 'zmagi', 'zmage', 'zmag')}`;

/**
 * m: { day, sub: { <go>: podnapis }, off: [go … (samo s povezavo)], badge: { <go>: število },
 *      saved: opis nedokončanega dvoboja ali '', settings: [{ go, label, title?, pressed? }] }
 */
export function menuHTML(m) {
  const R = regionOfDay(m.day), src = regionUrl(R.id);
  return `<section class="ak-screen ak-menu mg-container">
    <header class="ak-land ak-land--${R.id}">
      ${src ? `<img class="ak-artimg" src="${esc(src)}" alt="" decoding="async" draggable="false" onerror="this.remove()">` : ''}
      <div class="ak-land__txt"><h1>Arkana</h1><p>Karte iz slovenskih pripovedk. Prikliči bitja, nastavi zanke in premagaj nasprotnika.</p><small>${R.icon} ${esc(R.name)}</small></div>
      <div class="ak-land__cards" aria-hidden="true">${HERO_CARDS.filter(id => CARD[id]).map(id => `<div>${cardHTML(CARD[id], { size: 'm' })}</div>`).join('')}</div>
    </header>
    ${m.saved ? igrajHtml({ ime: 'Nadaljuj', opis: `Nedokončan dvoboj: ${m.saved}`, podatki: { go: 'resume' } }) + '<div class="ak-predaja"><button class="mg-btn mg-btn--ghost mg-btn--small" data-go="drop">Predaj ta dvoboj</button></div>'
      : m.off.includes('camp') ? igrajHtml({ opis: 'Dvoboj proti računalniku', podatki: { go: 'train' } }) : igrajHtml({ opis: 'Kampanja: premagaj nasprotnike in zbiraj karte', podatki: { go: 'camp' } })}
    <h2 class="ak-sec">Drugi načini</h2>
    <div class="ak-tiles ak-tiles--play">${PLAY.map(t => tile(t, m, 'ak-tile--big')).join('')}</div>
    <h2 class="ak-sec">Zbirka</h2>
    <div class="ak-tiles">${COLLECT.map(t => tile(t, m, '')).join('')}</div>
    <div class="ak-foot">
      <div class="ak-foot__help">
        <button type="button" class="ak-plain" data-go="rules"><b>📜 Pravila</b><small>${esc(m.sub.rules || '')}</small></button>
        <button type="button" class="ak-plain" data-go="stats"><b>📊 Statistika</b><small>${esc(m.sub.stats || '')}</small></button>
      </div>
      <div class="ak-foot__set" role="group" aria-label="Nastavitve">${m.settings.map(s => `<button type="button" class="ak-set" data-go="${s.go}"${s.title ? ` title="${esc(s.title)}"` : ''}${s.pressed == null ? '' : ` aria-pressed="${!!s.pressed}"`}>${esc(s.label)}</button>`).join('')}</div>
    </div>
  </section>`;
}
