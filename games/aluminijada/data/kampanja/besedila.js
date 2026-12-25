/* ALUMINIJADA — besedila.js: kampanja z besedami — cilji, pogoji za zvezdici, razlogi za neuspeh in govorci v pogovorih. */
import { ENOTE } from './enote.js';

const mn = (n, a, b, c, d) => `${n} ${n % 100 === 1 ? a : n % 100 === 2 ? b : n % 100 === 3 || n % 100 === 4 ? c : d}`;
export const potez = n => mn(n, 'poteza', 'potezi', 'poteze', 'potez');
const strelov = n => mn(n, 'strelom', 'streloma', 'streli', 'streli'), kovinarjev = n => (n === 1 ? 'enega kovinarja' : `${n} kovinarja`);
const ime = (d, kdo) => { for (const t of [...(d.drugi || []), ...(d.skripte || []).flatMap(q => q.naredi).filter(a => a.k === 'okrepitev')]) for (const e of t.enote) if (e.oz === kdo) return e.ime || ENOTE[e.vr || 'kovinar'].ime; return 'enota'; };
const velika = t => t[0].toUpperCase() + t.slice(1);
const zaboji = (d, n) => (d.id === '2-3' ? mn(n, 'kokilo', 'kokili', 'kokile', 'kokil') : mn(n, 'zaboj', 'zaboja', 'zaboje', 'zabojev'));
const tarce = d => (d.drugi || []).some(t => t.stran && t.miruje), roboti = d => (d.drugi || []).some(t => t.obrat === 'roboti');

/** Cilj s celim stavkom (kartica misije). */
export function cilj(d, c) {
  if (c.txt) return c.txt;
  switch (c.k) {
    case 'izloci': return c.kdo ? `${d.vrsta === 'sef' ? 'Premagaj' : 'Izloči'}: ${ime(d, c.kdo)}` : d.vrsta === 'sef' ? 'Premagaj šefa' : tarce(d) ? 'Podri vse tarče' : roboti(d) ? 'Izloči vse robote' : 'Izloči vse nasprotnike';
    case 'poberi': return `Poberi ${zaboji(d, c.n)}`;
    case 'pridi': return 'Pridi do izhoda';
    case 'resi': return 'Reši ujeta sodelavca (dotakni se ju)';
    case 'zgoraj': return 'Pridi do vrha';
    case 'varuj': return `${velika(ime(d, c.kdo))} mora preživeti ${c.n} krogov`;
    case 'prezivi': return `Preživi ${c.n} krogov`;
    default: return '';
  }
}
/** Vsi cilji misije v eni vrstici; enaki cilji (npr. tri posamezne tarče) se združijo. */
export const cilji = d => (d.cilj.length > 1 && d.vrsta !== 'sef' && d.cilj.every(c => c.k === 'izloci' && !c.txt) ? `Podri ${mn(d.cilj.length, 'tarčo', 'tarči', 'tarče', 'tarč')}` : d.cilj.map(c => cilj(d, c)).join(' · '));
/** Kratko ime cilja za vrstico med igro. */
export const kratko = (d, c) => (c.kr ? c.kr : c.k === 'izloci' ? (d.vrsta === 'sef' ? 'Šef' : tarce(d) ? 'Tarče' : 'Izločeni') : c.k === 'poberi' ? (d.id === '2-3' ? 'Kokile' : 'Zaboji') : c.k === 'pridi' ? 'Do izhoda' : c.k === 'zgoraj' ? 'Na vrhu' : c.k === 'resi' ? 'Rešena' : 'Krogi');
export function pogojBesedilo(d, q) {
  if (q.txt) return q.txt;
  switch (q.k) {
    case 'brez-izgub': return 'Brez izgubljenega kovinarja';
    case 'izgub': return `Izgubi največ ${kovinarjev(q.n)}`;
    case 'potez': return q.strel ? `Z največ ${strelov(q.n)}` : `Porabi največ ${mn(q.n, 'potezo', 'potezi', 'poteze', 'potez')}`;
    case 'krog': return `Končaj do ${q.n}. kroga`;
    case 'cas': return `Največ ${q.n} s hoje in vrvi`;
    case 'brez-padca': return 'Brez škode ob padcu';
    case 'tekocina': return `V talino spravi vsaj ${q.n}`;
    case 'zdravje': return `${velika(ime(d, q.kdo))} naj ima vsaj ${q.n} zdravja`;
    case 'zaboji': return q.n === 2 ? 'Poberi oba zaboja' : `Poberi ${zaboji(d, q.n)}`;
    case 'izlocen': return `Izloči: ${ime(d, q.kdo)}`;
    case 'izloceni': return 'Izloči vse nasprotnike';
    case 'sodi': return q.n === 3 ? 'Počijo vsi trije sodi' : `Poči ${mn(q.n, 'sod', 'soda', 'sodi', 'sodov')}`;
    case 'reseni': return `Reši vse ${q.n === 3 ? 'tri' : 'štiri'}`;
    case 'zgoraj': return `Na vrh naj prideta vsaj ${q.n}`;
    case 'sam': return `Sam izloči vsaj ${q.n}`;
    case 'brez-skode': return 'Sodelavcema se nič ne zgodi';
    default: return '';
  }
}
/** Razlog za neuspeh (engine/misija.js). */
export function razlog(d, r) {
  if (d.razlogi?.[r]) return d.razlogi[r];                       // misija ima lahko svoje besedilo
  switch (r) {
    case 'ekipa': return d.jaz.enote.length > 1 ? 'Tvoja ekipa je izločena.' : 'Tvoj kovinar je izločen.';
    case 'varovan': return d.id === '2-5' ? 'Peč je ugasnila.' : 'Tega nismo ubranili.';
    case 'ujet': return 'Sodelavca nismo rešili.';
    case 'zaboj': return d.id === '2-3' ? 'Talina je vzela kokilo.' : 'Zaboj je izgubljen.';
    case 'skripta': return 'Čas je potekel.';
    case 'poteze': return d.pravila.najPotez === 1 ? 'To ni bil pravi strel.' : 'Zmanjkalo je potez.';
    default: return 'Tokrat ni šlo.';
  }
}
export const VRSTE = { pot: ['🚶', 'Pot'], streljanje: ['🎯', 'Streljanje'], boj: ['⚔️', 'Boj'], sef: ['👷', 'Šef'], uganka: ['🧩', 'Uganka'], zbiranje: ['📦', 'Zbiranje'], resevanje: ['🆘', 'Reševanje'], obramba: ['🛡️', 'Obramba'] };
/** Govorci v pogovorih; »jaz« in »nasprotnik« dobita obrat iz misije. */
export const GOVORCI = { joze: 'Mojster Jože', livar: 'Livar', tlm: 'Ekipa TLM', sef: 'Delovodja korozije', alcad: 'Ekipa Alcada', velikan: 'Oksidni velikan', oksid: 'Mojster Oksid', kovac: 'Kovač', ujeti: 'Ujeti', jaz: '', nasprotnik: '' };
