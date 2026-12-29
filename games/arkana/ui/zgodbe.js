/* =====================================================================
   ARKANA — ui/zgodbe.js: zgodbe kart in rodov — stanje (lokalno + cloud.js), obvestila ob odklepu, mreža v albumu, branje.
   initZgodbe({ ui, uid }) po hub.init; zgodbePoDvoboju() kliče DuelView ob koncu dvoboja; odkleniZgodbe() kampanja in paketki.
   Gumb »📖 Zgodba« (zgodbaGumb) deluje povsod: klik na [data-zgodba] ujame en poslušalec na dokumentu.
   Slika prizora: art/zgodbe/img; brez nje (ali ob napaki) povečana ilustracija karte. Pravila: cards/zgodbe-pravila.js.
   ===================================================================== */
import * as S from '../../../shared/storage.js';
import { plural } from '../../../shared/util.js';
import { CARD } from '../cards/index.js';
import { ZGODBE, ZGODBE_KART, ZGODBE_RODOV, ZGODBA } from '../cards/zgodbe.js';
import * as P from '../cards/zgodbe-pravila.js';
import { STORY_IMAGES } from '../art/zgodbe/img/index.js';
import { keys } from '../cloud.js';
import { artImgHTML, cardHTML, esc } from './card.js';
import * as SND from '../sound.js';

const IMG_BASE = new URL('../art/zgodbe/img/', import.meta.url).href;
let A = null;         // { ui, uid }
let cakajo = [];      // odklenjene med obredom paketka, obvestilo pride po njem

const load = () => P.checkZgodbe(S.load(keys.stories(A?.uid || 'anon'), null)) || P.prazno();
const save = st => S.save(keys.stories(A.uid), st);
const slikaKarte = z => z.karta || z.id;

export function initZgodbe(o) {
  A = o;
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-zgodba]');
    if (b) { SND.play('page'); preberi(b.dataset.zgodba); }
  });
}
/** [odklenjenih, vseh] */
export const zgodbeStevec = () => [P.odklenjene(load()).length, ZGODBE.length];

/** Gumb za zgodbo karte ali '' (ni zgodbe, zaklenjena). */
export const zgodbaGumb = id => (A && ZGODBA[id] && P.odklenjena(load(), id) ? `<button type="button" class="mg-btn mg-btn--ghost mg-btn--small ak-zgbtn" data-zgodba="${id}">📖 Zgodba</button>` : '');

/* ------------------------------------------------------------ odklep */
/** Obvestilo o novih zgodbah: do dve posamično, več skupaj. */
function obvesti(nove) {
  if (!nove.length) return;
  const toast = (text, id) => A.ui.toast(text, { icon: '📖', duration: 8000, action: { label: 'Preberi', onClick: () => { SND.play('page'); preberi(id, nove); } } });
  if (nove.length > 2) toast(plural(nove.length, 'nova zgodba', 'novi zgodbi', 'nove zgodbe', 'novih zgodb') + ' v albumu', nove[0]);
  else for (const id of nove) toast('Nova zgodba: ' + ZGODBA[id].naslov, id);
}
/** Odkleni po id-jih kart; tiho: obvestilo počaka na obvestiZgodbe(). */
export function odkleniZgodbe(ids, { tiho = false } = {}) {
  if (!A) return;
  const { st, nove } = P.odkleni(load(), ids);
  if (!nove.length) return;
  save(st);
  if (tiho) cakajo.push(...nove); else obvesti(nove);
}
export function obvestiZgodbe() { const n = cakajo; cakajo = []; obvesti(n); }

/** Konec dvoboja (DuelView.finish): šteje moje odigrane karte in zmago z rodom. */
export function zgodbePoDvoboju({ state, actions, me, won, deck }) {
  if (!A) return;
  const { st, nove } = P.poDvoboju(load(), { igrane: P.odigrane(state, actions, me), won, deck });
  save(st);
  setTimeout(() => obvesti(nove), 1300);   // po napisu »Zmaga!«
}

/* ------------------------------------------------------------ izris */
function slikaHTML(z, lazy = true) {
  const id = slikaKarte(z), im = STORY_IMAGES[z.id];
  const img = im && /^[a-z0-9-]+\.webp$/.test(im.f) ? `<img class="ak-artimg" data-zgimg="${id}" src="${IMG_BASE}${im.f}?v=${encodeURIComponent(im.v || '')}" alt=""${lazy ? ' loading="lazy"' : ''} decoding="async" draggable="false">` : artImgHTML(id);
  return `<svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="#ak-art-${id}"/></svg>${img}`;
}
/** Slika prizora se ni naložila → ilustracija karte. */
function rezerva(el) {
  el.addEventListener('error', e => {
    const id = e.target.dataset?.zgimg;
    if (id) e.target.outerHTML = artImgHTML(id);
  }, true);
}
/** Kako se odklene (namig na zaklenjeni zgodbi). */
function namig(st, z) {
  const o = P.odklepOf(z.id);
  if (o.tip === 'rod') return `Zmagaj z deckom, v katerem je vsaj ${P.ROD_MIN} kart rodu ${o.rod}.`;
  if (o.tip === 'sef') return `Premagaj šefa kampanje: ${o.sef.name}.`;
  return `Odigraj karto ${CARD[z.id].name} (${st.n[z.id] | 0}/${P.NEED}) ali jo dobi v paketku.`;
}

/** Mreža zgodb v albumu. */
export function zgodbeMreza(el) {
  const st = load(), [a, b] = zgodbeStevec();
  const cell = z => (P.odklenjena(st, z.id)
    ? `<button type="button" class="ak-zg" data-zgodba="${z.id}"><span class="ak-zg__pic">${slikaHTML(z)}</span><b>${esc(z.naslov)}</b><small>${esc(z.rod ? 'Rod: ' + z.rod : CARD[z.id].name)}</small></button>`
    : `<div class="ak-zg is-locked"><span class="ak-zg__pic"><svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="#ak-art-${slikaKarte(z)}"/></svg><i aria-hidden="true">🔒</i></span><b>${esc(z.rod ? 'Rod: ' + z.rod : CARD[z.id].name)}</b><small>${esc(namig(st, z))}</small></div>`);
  const del = (ime, list) => `<h3 class="ak-h3">${ime} <small class="mg-muted">${list.filter(z => P.odklenjena(st, z.id)).length}/${list.length}</small></h3><div class="ak-zgs">${list.map(cell).join('')}</div>`;
  el.innerHTML = `<div class="mg-card mg-stack" style="gap:8px"><b>Zgodbe iz slovenskega izročila: ${a}/${b}</b><div class="ak-pbar"><i style="width:${Math.round(100 * a / b)}%"></i></div>
      <span class="mg-small mg-muted">Zgodbe odklepaš z igranjem v katerem koli dvoboju.</span></div>
    ${del('Karte', ZGODBE_KART)}${del('Rodovi', ZGODBE_RODOV)}`;
  rezerva(el);
}

/** Branje v knjižnem pogledu; puščici listata po seznamu (privzeto vse odklenjene). */
export function preberi(id, seznam = null) {
  const list = (seznam || P.odklenjene(load())).filter(x => ZGODBA[x]);
  if (!list.includes(id)) return Promise.resolve();
  let i = list.indexOf(id), onKey;
  const stran = () => {
    const z = ZGODBA[list[i]], c = CARD[slikaKarte(z)];
    return `<div class="ak-zgp__pic">${slikaHTML(z, false)}</div>
      <h2 class="ak-zgp__t">${esc(z.naslov)}</h2>
      <div class="ak-zgp__body"><div class="ak-zgp__txt">${z.besedilo.split('\n\n').map(p => `<p>${esc(p)}</p>`).join('')}
        <p class="ak-zgp__src">${z.kraj ? `📍 ${esc(z.kraj)} · ` : ''}Po motivu: ${esc(z.motiv)}</p></div>
        <div class="ak-zgp__card">${cardHTML(c, { size: 'm' })}${z.rod ? `<small class="mg-muted">Rod: ${esc(z.rod)}</small>` : ''}</div></div>
      ${list.length > 1 ? `<div class="ak-zgp__nav"><button type="button" class="mg-btn mg-btn--ghost" data-zgnav="-1" aria-label="Prejšnja zgodba">←</button><span>${i + 1} / ${list.length}</span><button type="button" class="mg-btn mg-btn--ghost" data-zgnav="1" aria-label="Naslednja zgodba">→</button></div>` : ''}`;
  };
  return A.ui.modal({
    title: '', wide: true, html: `<article class="ak-zgp">${stran()}</article>`, actions: [{ label: 'Zapri', value: null }],
    onOpen: box => {
      const el = box.querySelector('.ak-zgp');
      rezerva(el);
      const list2 = d => {
        i = (i + d + list.length) % list.length;
        SND.play('page');
        el.innerHTML = stran();
        for (let p = el; p && p !== document.body; p = p.parentElement) p.scrollTop = 0;
        el.querySelector(`[data-zgnav="${d}"]`)?.focus({ preventScroll: true });
      };
      el.addEventListener('click', e => { const b = e.target.closest('[data-zgnav]'); if (b) list2(+b.dataset.zgnav); });
      onKey = e => { if (list.length > 1 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); list2(e.key === 'ArrowLeft' ? -1 : 1); } };
      document.addEventListener('keydown', onKey);
    },
  }).finally(() => document.removeEventListener('keydown', onKey));
}
