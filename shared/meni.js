// SHARED — meni.js: enoten začetni zaslon iger — en glavni gumb »Igraj« in pod njim ostali načini z enakimi imeni, ikonami in razlago v vseh igrah.
import { esc } from './util.js';

/** Skupni slovar načinov: isti način ima v vsaki igri isto ime, ikono in mesto (vrstni red je vrstni red v meniju). `opis` je privzeta razlaga v enem stavku. */
export const NACINI = {
  dnevni: { ikona: '📅', ime: 'Dnevni izziv', opis: 'Vsak dan nov, enak za vse.' },
  tedenski: { ikona: '🗓️', ime: 'Tedenski izziv', opis: 'Nov vsak ponedeljek, enak za vse.' },
  nadaljuj: { ikona: '⏩', ime: 'Nadaljuj od nivoja', opis: 'Od odklenjenega nivoja naprej, ne šteje na lestvico.' },
  kampanja: { ikona: '🗺️', ime: 'Kampanja', opis: 'Nivoji po vrsti, napredek se shrani.' },
  kariera: { ikona: '🎯', ime: 'Kariera', opis: 'Več sezon, napredek se shrani.' },
  turnir: { ikona: '🏆', ime: 'Turnir', opis: 'Več prog zapored, šteje seštevek.' },
  pokal: { ikona: '🌍', ime: 'Pokal', opis: 'Sezona proti drugim igralcem, vsak igra, ko ima čas.' },
  nivoji: { ikona: '🧩', ime: 'Izberi nivo', opis: 'Posamezen odklenjen nivo.' },
  poseben: { ikona: '✨', ime: '', opis: '' },          // način, ki ga ima samo ena igra: ikono, ime in opis poda igra
  boti: { ikona: '🤖', ime: 'Proti botom', opis: 'Igra proti računalniku.' },
  prijatelji: { ikona: '🤝', ime: 'S prijatelji', opis: 'Soba s kodo, vsak na svoji napravi.' },
  naprava: { ikona: '🖥️', ime: 'Na eni napravi', opis: 'Igrate izmenično na isti napravi.' },
  skupnost: { ikona: '🌐', ime: 'Proge igralcev', opis: 'Proge, ki so jih objavili drugi.' },
  urejevalnik: { ikona: '✏️', ime: 'Urejevalnik', opis: 'Naredi svojo progo in jo objavi.' },
  trening: { ikona: '💪', ime: 'Trening', opis: 'Poljubno poskusov, ne šteje na lestvico.' },
};
const VRSTNI_RED = Object.keys(NACINI);

/** Glavni gumb igre (na zaslonu natanko eden). opis = kaj se zgodi ob kliku; podatki = atributi data-* za igre z enim skupnim poslušalcem. */
export const igrajHtml = ({ id = 'mgIgraj', ime = 'Igraj', opis = '', podatki = {} } = {}) =>
  `<button type="button" class="mg-btn mg-btn--primary mg-igraj" id="${esc(id)}"${Object.entries(podatki).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('')}><span class="mg-igraj__ime">▶\uFE0E ${esc(ime)}</span><span class="mg-igraj__opis">${esc(opis)}</span></button>`;

/** Načini z izpolnjenimi privzetki v stalnem vrstnem redu; neznan način je napaka v kodi igre. */
export function uredi(nacini) {
  return nacini.filter(Boolean).map(n => {
    if (!Object.hasOwn(NACINI, n.nacin)) throw new Error('Neznan način menija: ' + n.nacin);
    return { id: 'nacin-' + n.nacin, ...NACINI[n.nacin], ...n };
  }).sort((a, b) => VRSTNI_RED.indexOf(a.nacin) - VRSTNI_RED.indexOf(b.nacin));
}

/**
 * Ostali načini. nacini: [{ nacin: 'dnevni', id?, ime?, opis?, stanje?, novo? }] — `stanje` je kratek podatek igralca (»še 3 poskusi«),
 * `novo` ga poudari (nekaj čaka nanj), `id` je id gumba, na katerega igra pripne klik. Prazne vrednosti (false, null) preskoči.
 */
export const naciniHtml = nacini => `<section class="mg-nacini"><h2>Drugi načini</h2><div class="mg-nacini__mreza">${uredi(nacini).map(n =>
  `<button type="button" class="mg-nacin" id="${esc(n.id)}"><span class="mg-nacin__ikona" aria-hidden="true">${n.ikona}</span>
    <span class="mg-nacin__txt"><b>${esc(n.ime)}</b><small>${esc(n.opis)}</small><em class="mg-nacin__stanje${n.novo ? ' mg-nacin__stanje--novo' : ''}" data-stanje>${esc(n.stanje || '')}</em></span></button>`).join('')}</div></section>`;

/** Naknadno vpiši stanje (npr. po branju s strežnika). */
export function nastaviStanje(gumb, stanje, novo = false) {
  const el = gumb?.querySelector('[data-stanje]'); if (!el) return;
  el.textContent = stanje || ''; el.classList.toggle('mg-nacin__stanje--novo', !!novo);
}

let odprtPanel = '';                                   // ob ponovnem izrisu menija ostane odprt isti način

/**
 * Začetni zaslon v DOM-u, z dogodki. igraj: { id?, ime?, opis?, klik, pod?, nastavitve? } — pod = element ali selektor tik pod gumbom;
 * nastavitve = { ime, panel }: zložene izbire glavne igre (težavnost, kapitan), ki si jih igra zapomni, zato »Igraj« deluje takoj.
 * nacini: kot naciniHtml, dodatno `klik` (način se začne takoj) ali `panel` (element ali selektor: obstoječa kartica z nastavitvami načina in
 * njegovim gumbom; odpre se pod kartico načina, odprt je največ eden). igraj lahko manjka, če glavni gumb postavi igra sama (igrajHtml).
 * Vrne { igraj({ ime, opis }), stanje(id | način, besedilo, novo), odpri(id | način) }.
 */
export function postaviMeni(koren, { igraj = null, nacini }) {
  const $ = x => (typeof x === 'string' ? document.querySelector(x) : x), vsi = uredi(nacini);
  const pod = igraj?.pod && $(igraj.pod), nast = igraj?.nastavitve && $(igraj.nastavitve.panel), paneli = vsi.map(n => n.panel && $(n.panel));
  koren.classList.add('mg-zacetek');
  koren.innerHTML = (igraj ? igrajHtml(igraj) : '') + naciniHtml(vsi);
  const glavni = koren.querySelector('.mg-igraj'), gumb = id => koren.querySelector('#' + CSS.escape(id)) || koren.querySelector('#' + CSS.escape('nacin-' + id));
  if (igraj?.klik) glavni.addEventListener('click', igraj.klik);
  if (pod) glavni.after(pod);
  if (igraj?.nastavitve) {
    const d = document.createElement('details'), p = nast; d.className = 'mg-igraj__nast';
    d.innerHTML = `<summary>${esc(igraj.nastavitve.ime)}</summary>`; p.hidden = false; d.append(p); glavni.after(d);
  }
  const odpri = (id, ano = true, tiho = false) => { odprtPanel = ano ? id : ''; vsi.forEach((n, i) => {
    const p = paneli[i]; if (!p) return;
    const da = ano && (n.id === id || n.id === 'nacin-' + id); p.hidden = !da; gumb(n.id).setAttribute('aria-expanded', String(da));
    if (da && !tiho) p.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }); };
  vsi.forEach((n, i) => {
    const g = gumb(n.id), p = paneli[i];
    if (!p) { g.addEventListener('click', n.klik); return; }
    p.id ||= n.id + '-panel'; p.classList.add('mg-nacin__panel'); p.classList.remove('mg-hidden'); p.hidden = true; g.after(p);
    g.setAttribute('aria-controls', p.id); g.setAttribute('aria-expanded', 'false');
    g.addEventListener('click', () => odpri(n.id, p.hidden));
  });
  if (odprtPanel) odpri(odprtPanel, true, true);
  return {
    odpri: id => odpri(id),
    stanje: (id, besedilo, novo) => nastaviStanje(gumb(id), besedilo, novo),
    igraj({ ime, opis }) {
      if (ime != null) glavni.querySelector('.mg-igraj__ime').textContent = '▶\uFE0E ' + ime;
      if (opis != null) glavni.querySelector('.mg-igraj__opis').textContent = opis;
    },
  };
}
