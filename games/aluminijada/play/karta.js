/* ALUMINIJADA — karta.js: izbira karte (samodejno, vrsta ozemlja, ročna karta ali koda), novo seme, HTML izbirnika s predogledom in koda karte za kopiranje. Skupno za meni, sobo, premor in podelitev. */
import { ui } from '../../../shared/hub.js';
import { VRSTE } from '../engine/ozemlja.js';
import { beri, karta, jeKarta, MAPS } from '../data/maps/index.js';
import { novoSeme } from './nastavitve.js';
import { predogled } from './predogled.js';

const { esc } = ui;
/** Izbire karte za seznam: [vrednost, napis]. */
export const IZBIRE_KART = [['auto', 'Samodejno'], ...VRSTE.map(v => ['o:' + v.id, v.ime]), ...Object.values(MAPS).map(m => [m.id, `${m.ime} (${m.vel})`])];
/** Prilepljena koda: presledki in velike črke ne motijo; neveljavna vrne null. */
export function kodaIz(t) { const q = String(t ?? '').trim().toLowerCase(); return q.length < 40 && jeKarta(q) ? q : null; }
/** Drugo ozemlje iste izbire; prilepljena koda se spremeni v svojo vrsto. r = { map, seme } */
export function drugo(r) { r.seme = novoSeme(); const q = beri(r.map); if (q) r.map = 'o:' + q.vrsta; return r; }
export const nakljucna = id => !!beri(id);

/** Predogled karte z imenom, kodo in gumbi; platno nariše narisiPredoglede. */
export function predogledHTML(id, gumb = true) {
  const m = karta(id), o = nakljucna(id);
  return `<div class="al-ozemlje"><canvas width="640" height="288" data-karta="${id}" role="img" aria-label="Predogled karte ${esc(m.ime)}"></canvas>
    <div class="al-ozemlje__o"><div><b>${esc(m.ime)} <small>${m.vel}</small></b><span>${esc(m.opis)}</span></div>${o && gumb ? '<button type="button" class="mg-btn mg-btn--cyan" data-a="drugo">🎲 Drugo ozemlje</button>' : ''}</div></div>`;
}
export function narisiPredoglede(el) { for (const c of el.querySelectorAll('canvas[data-karta]')) predogled(c, karta(c.dataset.karta)); }
/** Cel izbirnik za meni: predogled, vrste in koda. izbira = shranjena vrednost, id = karta, ki se bo igrala. */
export function izbirnikHTML(izbira, id) {
  const fiksna = nakljucna(izbira);
  return `${predogledHTML(id)}<div class="mg-tabs al-vrste">${IZBIRE_KART.map(([v, t]) => `<button type="button" class="mg-tab" aria-selected="${izbira === v || (fiksna && v === 'o:' + beri(izbira).vrsta)}" data-a="karta" data-v="${v}">${t}</button>`).join('')}</div>
    <form class="al-kodavrsta" onsubmit="return false"><label class="mg-label" for="kodaKarte">Koda ozemlja</label><input class="mg-input" id="kodaKarte" value="${nakljucna(id) ? id : ''}" placeholder="prilepi kodo" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false">
      <button type="submit" class="mg-btn mg-btn--small" data-a="koda">Uporabi</button>${nakljucna(id) ? '<button type="button" class="mg-btn mg-btn--small mg-btn--ghost" data-a="kopiraj">Kopiraj</button>' : ''}</form>`;
}
/** Drsnik glasnosti za meni in premor. */
export const glasnostHTML = n => `<div><label class="mg-label" for="glasnost">Glasnost</label><div class="al-glas"><input type="range" id="glasnost" data-glasnost min="0" max="100" step="5" value="${n}"><output for="glasnost">${n} %</output></div></div>`;
/** Vrstica s kodo za premor in podelitev. */
export const kodaHTML = id => (nakljucna(id) ? `<p class="al-kodakarte"><span>${esc(karta(id).ime)} <code>${id}</code></span><button type="button" class="mg-btn mg-btn--small mg-btn--ghost" data-do="koda">Kopiraj</button></p>` : '');
export async function kopiraj(id) {
  try { await navigator.clipboard.writeText(id); ui.toast('Koda ozemlja kopirana.', { icon: '📋' }); } catch { ui.toast('Kopiranje ni uspelo. Kodo označi in kopiraj ročno.'); }
}
