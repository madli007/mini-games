// LANE WARS — drevo.js: zaslon drevesa znanja: tri veje z vozlišči (ikona, ime, učinek, cena, stanje), stikalo »Brez drevesa« in ponastavitev; pravila so v tech.js.
import { VEJE, VOZLISCA, opis, stanje, porabljeno, kajKupiti } from './tech.js';
import { sign } from './sprites.js';
import { ZVEZDA, KOVANEC, IZKUSNJE, KRONA, KLADIVO, KRAMP, STOLP, KLJUCAVNICA, KLJUKICA, BAZA, URA, POSEBNI } from './znaki.js';

const IKONE = { elita: KRONA, ura: URA, napad: POSEBNI.topnistvo, zlato: KOVANEC, plen: KOVANEC, kovacnica: KLADIVO, rudnik: KRAMP, izkusnje: IZKUSNJE, baza: BAZA, stolp: STOLP };
const ikona = (k) => IKONE[k] || sign(k);

/** Vrstica za gumb v meniju in na zemljevidu; ids = null, dokler se napredek nalaga. */
export const povzetekDrevesa = (ids, znanje, brez) => !ids ? 'Nalagam …' : `${brez && ids.length ? 'izklopljeno · ' : ''}${kajKupiti(ids, znanje) ? `prosto Znanje: ${znanje - porabljeno(ids)}` : ids.length ? `izbranih prednosti: ${ids.length}` : 'odpre se z zvezdicami iz kampanje'}`;
export const gumbDrevesa = (ids, znanje, brez) => `<button class="drevo-gumb ${ids && kajKupiti(ids, znanje) ? 'novo' : ''}" data-drevo="1"><b>Drevo znanja</b><span>${povzetekDrevesa(ids, znanje, brez)}</span></button>`;

/** nazaj = napis gumba nazaj, brez = igralec igra brez drevesa. */
export function zaslonDrevesa(ids, znanje, brez, nazaj) {
  const prosto = znanje - porabljeno(ids);
  const vozlisce = (id) => {
    const n = VOZLISCA[id], s = stanje(ids, id, znanje), cena = `${ZVEZDA}${n.cena}`;
    const napis = { ima: `${KLJUKICA}izbrano`, kupi: `${cena} izberi`, zamenjaj: 'zamenjaj', drago: `${cena} · manjka ${n.cena - prosto}`, zaprto: `${KLJUCAVNICA}${cena}` }[s];
    return `<button class="vozlisce ${s}" data-vozlisce="${id}" ${s === 'kupi' || s === 'zamenjaj' ? '' : 'aria-disabled="true"'}><i>${ikona(n.ikona)}</i><span><b>${n.name}</b>${opis(id)}</span><em aria-label="${{ ima: 'izbrano', kupi: `cena ${n.cena}, izberi`, zamenjaj: 'zamenjaj brezplačno', drago: `cena ${n.cena}, premalo Znanja`, zaprto: `cena ${n.cena}, najprej prejšnja stopnja` }[s]}">${napis}</em></button>`;
  };
  return `<div class="kamp drevo ${brez ? 'brez' : ''}"><div class="kamp-glava"><button data-nazaj="1" class="nazaj">‹ ${nazaj}</button><h1>Drevo znanja</h1><span title="Prosto Znanje">${ZVEZDA}<b>${prosto}</b> / ${znanje}</span></div>
    <div class="drevo-uvod"><p>Vsaka zvezdica iz kampanje je eno Znanje. Prednosti veljajo samo zate, v kampanji in proti AI. V dnevnem izzivu drevesa ni.</p>
    <label><input type="checkbox" data-brez="1" ${brez ? 'checked' : ''}> Igraj brez drevesa</label></div>
    <div class="veje">${VEJE.map((v) => `<section data-veja="${v.id}"><h2>${v.name}<small>${v.desc}</small></h2>${v.stopnje.map((s) => (s.length > 1 ? `<div class="ali">${s.map((n) => vozlisce(n.id)).join('<u>ali</u>')}</div>` : vozlisce(s[0].id))).join('')}</section>`).join('')}</div>
    <div class="drevo-noga"><button data-ponastavi="1" ${ids.length ? '' : 'disabled'}>Ponastavi drevo</button><span>Brezplačno, vrne vse Znanje.</span></div></div>`;
}
