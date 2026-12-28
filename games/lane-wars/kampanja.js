// LANE WARS — kampanja.js: zasloni kampanje: zemljevid poti čez dobe, list bitke, vrstica s ciljem in zvezdicami med bojem, vsebina konca bitke.
import { TPS } from './balance.js';
import { PERSONAS } from './ai.js';
import { FACTIONS } from './factions.js';
import { MAPS } from './maps.js';
import { CHAPTERS, MISSIONS, chapterOf, isBoss, goalText, banText, mmss } from './missions.js';
import { ZVEZDICE, starText, starState, maskOf, count, unlocked, easyOffered, current, stars } from './campaign.js';
import { OZADJA_IMAGES } from './art/ozadja/img/index.js';
import { KLJUCAVNICA, KRONA, ZVEZDA, znakLjudstva } from './znaki.js';

const html = (el, s) => { if (el._h !== s) { el._h = s; el.innerHTML = s; } };
export const zvezde = (mask, big = '') => `<span class="zvezde ${big}">${[1, 2, 4].map((b) => `<i class="${mask & b ? 'on' : ''}">${ZVEZDA}</i>`).join('')}</span>`;
const slika = (doba, plast) => { const o = OZADJA_IMAGES[`doba${doba + 1}-${plast}`]; return o ? `url('${new URL(`art/ozadja/img/${o.f}?v=${o.v}`, import.meta.url).href}')` : 'none'; };

// Vozlišča poti v odstotkih polja poglavja: na telefonu navzdol v ovinkih, na širokem zaslonu z leve na desno.
const OZKO = [[24, 20], [70, 34], [30, 50], [72, 66], [42, 82]], SIROKO = [[9, 62], [29, 34], [49, 64], [69, 36], [89, 56]];
const pot = (t, cls) => `<svg class="pot ${cls}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${['a', 'b'].map((c) => `<path class="${c}" d="M${t[0].join(' ')}${t.slice(1).map(([x, y], i) => { const [px, py] = t[i]; return cls === 'ozka' ? `C${px} ${(py + y) / 2} ${x} ${(py + y) / 2} ${x} ${y}` : `C${(px + x) / 2} ${py} ${(px + x) / 2} ${y} ${x} ${y}`; }).join('')}"/>`).join('')}</svg>`;

/** Vrstica za gumb v glavnem meniju. */
export const povzetekKampanje = (p) => { if (!p) return 'Nalagam …'; const m = current(p); return `${m ? `${CHAPTERS[chapterOf(m)].name} · ${m.name}` : 'vse bitke dobljene'} · ${stars(p)} od ${MISSIONS.length * 3} zvezdic`; };

/** Zemljevid: vsako poglavje, ki že ima bitke, je pas z ozadjem svoje dobe. vse = odklenjeno za preizkušanje, drevo = HTML gumba do drevesa znanja. */
export function zemljevid(p, vse = false, drevo = '') {
  const now = current(p);
  return `<div class="kamp"><div class="kamp-glava"><button data-meni="1" class="nazaj">‹ Meni</button><h1>Skozi dobe</h1><span>${ZVEZDA}<b>${stars(p)}</b> / ${MISSIONS.length * 3}</span></div>${drevo}
    ${CHAPTERS.map((c, i) => { const list = MISSIONS.filter((m) => chapterOf(m) === i); if (!list.length) return '';
      return `<section style="--neb:${slika(i, 'daljava')};--bliz:${slika(i, 'blizina')}" data-doba="${i}"><h2>${c.name}<small>${c.sub}</small></h2><div class="polje">${pot(OZKO, 'ozka')}${pot(SIROKO, 'siroka')}
        ${list.map((m, n) => { const open = vse || unlocked(p, m.id), mask = maskOf(p, m.id);
          return `<button class="voz ${isBoss(m) ? 'sef' : ''} ${mask ? 'done' : ''} ${now === m ? 'zdaj' : ''}" style="--x:${OZKO[n][0]}%;--y:${OZKO[n][1]}%;--sx:${SIROKO[n][0]}%;--sy:${SIROKO[n][1]}%" data-bitka="${m.id}" ${open ? '' : 'disabled'} aria-label="${m.name}${isBoss(m) ? ', šef' : ''}, ${open ? `${count(mask)} od 3 zvezdic` : 'zaprto'}"><span class="krog">${isBoss(m) ? KRONA : ''}${open ? n + 1 : KLJUCAVNICA}</span><b>${m.name}</b>${open ? zvezde(mask) : ''}</button>`; }).join('')}</div></section>`; }).join('')}</div>`;
}

/** List bitke: zgodba, cilj, zvezdici, omejitve, izbira ljudstva in začetek. izbira = HTML izbire ljudstva iz menija, drevo = stavek o drevesu znanja. */
export function listBitke(m, p, izbira, drevo = '') {
  const [mask, time] = p[m.id] || [0, 0], F = FACTIONS[m.foe.faction], ban = banText(m), easy = easyOffered(p, m.id);
  return `<div class="set bitka"><button data-zemljevid="1" class="nazaj">‹ Zemljevid</button><small class="nad">${CHAPTERS[chapterOf(m)].name}${isBoss(m) ? ' · šef' : ''}</small><h1>${m.name}</h1>
    ${m.text.map((t) => `<p>${t}</p>`).join('')}
    <p class="cilj"><b>Cilj</b>${goalText(m)}</p>
    <ul class="pogoji">${['zmagaj', ...m.stars.map(starText)].map((t, i) => `<li class="${mask & 1 << i ? 'on' : ''}">${ZVEZDA}<span>${t}</span></li>`).join('')}</ul>
    <p class="hint">${F ? `${znakLjudstva(m.foe.faction)} Nasprotnik: ${F.name}${m.foe.persona ? `, ${PERSONAS[m.foe.persona].name.toLowerCase()}` : ''}. ` : ''}Zemljevid: ${MAPS[m.map].name}.${ban ? ` <b class="ban">Zaprto: ${ban}.</b>` : ''}${m.evolve ? ' Na voljo je ena nova doba.' : ''}${time ? ` Najboljši čas: ${mmss(time / TPS)}.` : ''}${drevo}</p>
    <button class="go" data-boj="1">V boj</button>${easy ? `<button class="go lazje" data-boj="2">Lažje: več zlata in ${m.goal.t === 'pod-casom' ? 'minuta več' : 'trdnejša baza'}</button><p class="hint">Zmaga odpre naslednjo bitko in prinese prvo zvezdico. Ostali dve osvojiš brez pomoči.</p>` : ''}
    <h2>Tvoje ljudstvo</h2>${izbira}</div>`;
}

/** Vrstica s ciljem med bojem; el je prazen in skrit, kadar ne teče bitka kampanje. */
export function createCilj(el) {
  const left = (st, t) => mmss(Math.max(0, Math.ceil((t - st.t) / TPS)));
  const bar = (s, as, name, extra) => { const u = s.units.find((a) => a.as === as), max = s.posebne[as].hp; return `<div class="zdravje ${as}"><u style="transform:scaleX(${u ? (Math.ceil(100 * u.hp / max) / 100).toFixed(2) : 0})"></u><span>${as === 'sef' ? KRONA : ''}${name}${extra || ''}</span></div>`; };
  return {
    show(on) { el.classList.toggle('on', on); document.body.classList.toggle('lw-bitka', on); if (!on) html(el, ''); },
    update(m, st, tally, easy) {
      const g = m.goal, end = st.goals[0].until, own = st.waves?.find((w) => w.as), next = st.waves?.filter((w) => !w.as && w.t > st.t).sort((a, b) => a.t - b.t)[0];
      const S = st.sides[g.t === 'karavana' ? 0 : 1], here = own && st.t >= own.t && S.units.find((a) => a.as === own.as);
      const head = here ? bar(S, own.as, (m.sef || m.karavana).name, own.as === 'karavana' ? ` · ${Math.floor(100 * here.x / st.lanes[here.lane].len)} % poti` : '')
        : `<b>${{ baza: () => 'Podri nasprotnikovo bazo', prezivi: () => `Zdrži še ${left(st, end)}`, 'pod-casom': () => `Podri bazo, še ${left(st, end)}`, ubij: () => (st.t < own.t ? `${m.sef.name} pride čez ${left(st, own.t)}` : `${m.sef.name} je premagan`), karavana: () => (st.t < own.t ? `${m.karavana.name} krene čez ${left(st, own.t)}` : m.karavana.name) }[g.t]()}</b>`;
      const val = next && next.t - st.t <= 15 * TPS ? `<i class="val">val čez ${left(st, next.t)}</i>` : '', state = starState(m, st, tally);
      html(el, `${head}<div class="pogoji">${easy ? '<span>Lažje: samo prva zvezdica</span>' : m.stars.map((s, i) => `<span class="${state[i]}">${ZVEZDA}${ZVEZDICE[s.t].short(s)}</span>`).join('')}${val}</div>`);
    },
  };
}

/** Zgornji del zaslona ob koncu bitke. mask = zvezdice tega poskusa, all = vse dosedanje, novo = na novo osvojene (Znanje). */
export function konecBitke(m, st, mask, all, easy, novo = 0) {
  const lost = { baza: 'Tvoja baza je padla.', ubij: `${m.sef?.name} je zdržal do konca.`, karavana: `${m.karavana?.name} ni prišel na cilj.`, 'pod-casom': 'Čas je potekel.', cas: 'Čas je potekel.' };
  return `<div class="konec">${zvezde(mask, 'velike')}<p>${mask ? m.after : lost[st.reason] || 'Tokrat ni šlo.'}</p>${novo ? `<p class="znanje">${ZVEZDA}+${novo} Znanje</p>` : ''}</div>
    <ul class="pogoji">${['zmaga', ...m.stars.map(starText)].map((t, i) => `<li class="${mask & 1 << i ? 'on' : ''}">${ZVEZDA}<span>${t}${!(mask & 1 << i) && all & 1 << i ? ' (že osvojeno)' : ''}</span></li>`).join('')}</ul>${easy && mask ? '<p class="hint">Z »Lažje« šteje samo prva zvezdica.</p>' : ''}`;
}
