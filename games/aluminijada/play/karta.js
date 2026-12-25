/* ALUMINIJADA — karta.js: izbira karte (samodejno, vrsta ozemlja, ročna karta ali koda), novo seme, HTML izbirnika s predogledom in koda karte za kopiranje. Skupno za meni, sobo, premor in podelitev. */
import { ui } from '../../../shared/hub.js';
import { VRSTE } from '../engine/ozemlja.js';
import { beri, karta, jeKarta, MAPS, primerna, register } from '../data/maps/index.js';
import { novoSeme } from './nastavitve.js';
import { predogled, vSpominu } from './predogled.js';

const { esc } = ui;
/** Izbire karte v treh skupinah: [skupina, [[vrednost, napis]]]. */
export const SKUPINE_KART = [['', [['auto', 'Samodejno']]], ['Prizorišča', Object.values(MAPS).map(m => [m.id, `${m.ime} (${m.vel}, ${ekipe(m)})`])], ['Naključna ozemlja', VRSTE.map(v => ['o:' + v.id, v.ime])]];
function ekipe(m) { return `${m.ekipe[0]}–${m.ekipe[1]} ${m.ekipe[1] < 5 ? 'ekipe' : 'ekip'}`; }
/** Opozorilo, ko je ročna karta premajhna ali prevelika za število ekip. */
export function opozoriloKarte(id, ekip) { const m = karta(id); return !ekip || nakljucna(id) || primerna(m, ekip) ? '' : `Karta je ${ekip > m.ekipe[1] ? 'majhna' : 'velika'} za ${ekip} ${ekip < 5 ? 'ekipe' : 'ekip'} (priporočeno ${ekipe(m)}). Igraš jo lahko vseeno.`; }
/** Prilepljena koda: presledki in velike črke ne motijo; neveljavna vrne null. */
export function kodaIz(t) { const q = String(t ?? '').trim().toLowerCase(); return q.length < 40 && jeKarta(q) ? q : null; }
/** Drugo ozemlje iste izbire; prilepljena koda se spremeni v svojo vrsto. r = { map, seme } */
export function drugo(r) { r.seme = novoSeme(); const q = beri(r.map); if (q) r.map = 'o:' + q.vrsta; return r; }
/** Vzdevek avtorja karte igralca, če je znan. */
export const avtorKarte = id => register.meta(id).avtorIme || '';
export const nakljucna = id => !!beri(id);
/** Izbira, pri kateri je vsaka nova tekma lahko drugje. */
export const spremenljiva = izbira => izbira === 'auto' || nakljucna(izbira) || String(izbira).startsWith('o:');

/** Predogled karte z imenom, kodo in gumbi; platno nariše narisiPredoglede. */
export function predogledHTML(id, gumb = true, { izbira = id, ekip = 0 } = {}) {
  const m = karta(id), o = spremenljiva(izbira), op = opozoriloKarte(id, ekip);
  return `<div class="al-ozemlje"><canvas width="640" height="288" data-karta="${id}" role="img" aria-label="Predogled karte ${esc(m.ime)}"></canvas>
    <div class="al-ozemlje__o"><div><b>${esc(m.ime)} <small>${m.vel}</small></b><span>${m.posebnost ? `<em class="al-posebnost">${esc(m.posebnost)}.</em> ` : ''}${esc(m.lastna && avtorKarte(id) ? 'Avtor: ' + avtorKarte(id) : m.opis)}</span></div>${o && gumb ? '<button type="button" class="mg-btn mg-btn--cyan" data-a="drugo">🎲 Drugo ozemlje</button>' : ''}${op ? `<p class="al-kartaop">⚠️ ${op}</p>` : ''}</div></div>`;
}
const narisi = c => predogled(c, karta(c.dataset.karta));
let opazovalec = null;
/** Majhni predogledi v izbirniku se prvič narišejo šele, ko pridejo v bližino zaslona: petnajst kart naenkrat bi zadržalo odprtje menija. */
export function narisiPredoglede(el) {
  if (!opazovalec && 'IntersectionObserver' in globalThis) opazovalec = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { opazovalec.unobserve(e.target); narisi(e.target); } }, { rootMargin: '160px' });
  for (const c of el.querySelectorAll('canvas[data-karta]')) if (!opazovalec || c.width > 300 || vSpominu(karta(c.dataset.karta), c.width)) narisi(c); else opazovalec.observe(c);
}
/** Cel izbirnik za meni: predogled, vrste in koda. izbira = shranjena vrednost, id = karta, ki se bo igrala, ekip = za opozorilo o velikosti, igralcev = prostor za play/skupnost.js. */
export function izbirnikHTML(izbira, id, ekip = 0, igralcev = false) {
  const fiksna = nakljucna(izbira);
  const zavihek = ([v, t]) => `<button type="button" class="mg-tab" aria-selected="${izbira === v || (fiksna && v === 'o:' + beri(izbira).vrsta)}" data-a="karta" data-v="${v}">${t}</button>`;
  return `${predogledHTML(id, true, { izbira, ekip })}
    <div class="mg-tabs al-vrste">${zavihek(['auto', '🎲 Samodejno'])}<small class="mg-muted">naključno ozemlje, včasih prizorišče</small></div>
    <h3 class="al-kartnaslov">Prizorišča</h3><div class="al-prizorisca">${Object.values(MAPS).map(m => `<button type="button" class="al-prizorisce ${ekip && !primerna(m, ekip) ? 'is-tesna' : ''}" aria-pressed="${izbira === m.id}" data-a="karta" data-v="${m.id}"><canvas width="200" height="90" data-karta="${m.id}" aria-hidden="true"></canvas><b>${esc(m.ime)}</b><span>${esc(m.posebnost || m.opis.split('.')[0])}</span><small>${m.vel} · ${ekipe(m)}</small></button>`).join('')}</div>
    ${igralcev ? '<h3 class="al-kartnaslov">Karte igralcev</h3><div data-skupnost></div>' : ''}
    <h3 class="al-kartnaslov">Naključna ozemlja</h3><div class="mg-tabs al-vrste">${VRSTE.map(v => zavihek(['o:' + v.id, v.ime])).join('')}</div>
    <form class="al-kodavrsta" onsubmit="return false"><label class="mg-label" for="kodaKarte">Koda ozemlja</label><input class="mg-input" id="kodaKarte" value="${nakljucna(id) ? id : ''}" placeholder="prilepi kodo" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false">
      <button type="submit" class="mg-btn mg-btn--small" data-a="koda">Uporabi</button>${nakljucna(id) ? '<button type="button" class="mg-btn mg-btn--small mg-btn--ghost" data-a="kopiraj">Kopiraj</button>' : ''}</form>`;
}
/** Drsnik glasnosti za meni in premor. */
export const glasnostHTML = (n, g) => `<div><label class="mg-label" for="glasnost">Glasnost</label><div class="al-glas"><input type="range" id="glasnost" data-glasnost min="0" max="100" step="5" value="${n}"><output for="glasnost">${n} %</output></div></div><div><label class="mg-label" for="glasba">Glasba</label><div class="al-glas"><input type="range" id="glasba" data-glasba min="0" max="100" step="5" value="${g}"><output for="glasba">${g} %</output></div></div>`;
/** Nastavitvi dostopnosti za meni (atribut a) in premor (atribut do): vrednost gumba je ključ-0 ali ključ-1. */
export const dostopnostHTML = ({ veliki, dva }, atr = 'a') => [['veliki', 'Napisi v igri', 'Običajni', 'Večji', veliki], ['dva', 'Ogenj in vožnja', 'Drži in spusti', 'Z dvema dotikoma', dva]].map(([k, ime, ne, da, v]) => `<div><span class="mg-label">${ime}</span><div class="mg-tabs">${[ne, da].map((t, i) => `<button type="button" class="mg-tab" aria-selected="${!!v === !!i}" data-${atr}="${k}-${i}">${t}</button>`).join('')}</div></div>`).join('');
/** Vrstica s kodo za premor in podelitev. */
export const kodaHTML = id => (nakljucna(id) ? `<p class="al-kodakarte"><span>${esc(karta(id).ime)} <code>${id}</code></span><button type="button" class="mg-btn mg-btn--small mg-btn--ghost" data-do="koda">Kopiraj</button></p>` : '');
export async function kopiraj(id) {
  try { await navigator.clipboard.writeText(id); ui.toast('Koda ozemlja kopirana.', { icon: '📋' }); } catch { ui.toast('Kopiranje ni uspelo. Kodo označi in kopiraj ročno.'); }
}
