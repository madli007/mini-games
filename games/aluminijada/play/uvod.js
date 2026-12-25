/* ALUMINIJADA — uvod.js: prvi obisk — štirje koraki v pravi igri (premik, namerjanje, veter, umik), besedila za dotik in tipkovnico, list z gumbi in kratka pojasnila orožij. Čista logika, okvir nariše view/uvodbar.js. */
import { veljavne } from './nastavitve.js';
import { WEAPON } from '../data/weapons.js';

export const KORAKI = ['premik', 'meri', 'veter', 'umik'];
/** Vadba z mirno tarčo. Seme je izbrano tako, da igralec začne na desnem griču, tarča je ~250 enot levo za vrhom, veter pa je 5 (tests/aluminijada-nagrade.js). */
export const uvodnaTekma = obrat => ({
  map: 'm1', seed: 'uvod62', units: 1, vadba: true, uvod: true, voda: 0, zaboji: 0, mine: 0,
  teams: [{ obrat, ime: '', imena: ['Ti'] }, { obrat: obrat === 'pcp' ? 'llt' : 'pcp', ime: 'Tarča', imena: ['Tarča'], bot: { t: 'mirna' } }],
});
/** Prva prava tekma: ti proti enemu Vajencu. */
export const prvaTekma = seme => veljavne({ v: 5, postavitev: 'vsi', seme, ekipe: [{}, { bot: 'vajenec' }] }, true);

const STRELI = ['strel', 'zarek', 'zamah', 'odlozeno'], MIRNO = 40, jeStrel = e => STRELI.includes(e.e) || (e.e === 'uporaba' && !WEAPON[e.w].nadaljuj);
/** Po vsakem koraku motorja pokliči po(s, dogodki); i je trenutni korak, konec ko so vsi narejeni, padel ko je igralčev kovinar izločen. */
export class Uvod {
  constructor(s) { this.i = 0; this.znova = false; this.padel = false; this.zacni(s); }
  get konec() { return this.i >= KORAKI.length; }
  get korak() { return KORAKI[this.i] || null; }
  zacni(s) { const u = s.units[0]; this.x = u.x; this.a = u.a; this.dir = u.dir; this.p = s.teams[0].p; this.mir = 0; this.sprem = false; }
  naprej(s) { this.i++; this.znova = false; this.zacni(s); }
  /** Vrne true, ko se besedilo spremeni. */
  po(s, ev) {
    if (this.konec || this.padel) return false;
    const u = s.units[0], t = s.units[1], moja = s.active === 0, k = this.korak;
    if (u.m === 'ven') { this.padel = true; return true; }
    const strel = moja && ev.some(e => jeStrel(e) && e.u === 0);
    if (strel && k !== 'umik') { this.i = 3; this.znova = false; this.zacni(s); return true; }          // kdor že zna, preskoči naprej
    if (k === 'premik') { if (moja && s.stage !== 'umiritev' && u.m !== 'leti' && Math.abs(u.x - this.x) >= 14) { this.naprej(s); return true; } return false; }
    if (k === 'meri' && moja && s.stage === 'poteza') {
      if (u.dir !== this.dir) { this.dir = u.dir; this.a = (512 - this.a) & 1023; }            // obrat kovinarja sam po sebi ni namerjanje
      if (u.a !== this.b || s.teams[0].p !== this.q) { this.b = u.a; this.q = s.teams[0].p; this.mir = 0; } else this.mir++;
      const visina = u.dir > 0 ? (u.a > 512 ? u.a - 1024 : u.a) : 512 - u.a, prav = (t.x > u.x) === (u.dir > 0) && visina > 20 && visina < 236;
      if (Math.abs(u.a - this.a) >= 8 || Math.abs(s.teams[0].p - this.p) >= 5) this.sprem = true;
      if (this.sprem && prav && this.mir >= MIRNO) { this.naprej(s); return true; }
    }
    if (k === 'umik') {
      if (moja && s.stage === 'umik' && (u.m === 'tla' || u.m === 'zrak') && Math.abs(u.x - this.x) >= 10) { this.naprej(s); return true; }
      if (moja && s.stage === 'poteza' && !this.znova) { this.znova = true; return true; }
    }
    return false;
  }
}

/** Besedilo koraka; dotik = telefon, s = stanje (veter in smer tarče). */
export function besedilo(u, s, dotik, dva = false) {
  const veter = () => {
    const n = Math.abs(s.wind); if (!n) return 'Vetra zdaj ni, zato raketa leti brez zanašanja.';
    const proti = (s.units[1].x > s.units[0].x) === (s.wind > 0);
    return `Veter (zgoraj) piha v ${s.wind < 0 ? 'levo' : 'desno'}, moč ${n}. Raketo nese ${proti ? 'proti tarči, zato vzemi malo manj moči' : 'stran od tarče, zato vzemi malo več moči'}.`;
  };
  switch (u.korak) {
    case 'premik': return dotik ? 'Premakni se z gumboma ◀︎ ▶︎ levo spodaj. Gumb ⤒ je skok.' : 'Premakni se s tipkama ← → ali A D. Skočiš z Enter.';
    case 'meri': return dotik ? 'Nameri v tarčo: potegni s prstom po zaslonu proti njej in malo navzgor.' : 'Nameri v tarčo: premakni miško ali uporabi ↑ ↓. Cev naj gleda proti njej in malo navzgor.';
    case 'veter': return `${veter()} ${dva ? (dotik ? 'Pritisni »Ogenj«, počakaj na moč in pritisni še enkrat, nato se hitro premakni.' : 'Pritisni preslednico, počakaj na moč in jo pritisni še enkrat, nato se hitro premakni.') : dotik ? 'Drži »Ogenj« za moč in spusti, nato se hitro premakni.' : 'Drži preslednico za moč in spusti, nato se hitro premakni.'}`;
    case 'umik': return u.znova ? `Zdaj še umik: ustreli in se takoj po strelu premakni z ${dotik ? 'gumboma ◀︎ ▶︎' : 'tipkama ← →'}.` : `Umakni se! Po strelu imaš nekaj sekund za premik (${dotik ? '◀︎ ▶︎' : '← →'}).`;
    default: return '';
  }
}

/** Kratko pojasnilo ob prvi uporabi. */
const POJASNILA = {
  kljuka: d => (d ? 'Kljuka: nameri navzgor in pritisni »Kljuka«. Na vrvi ◀︎ ▶︎ nihaš, ▲︎ ▼︎ jo krajšaš in daljšaš, »Spusti« te odvrže. Poteze ne konča.' : 'Kljuka: nameri navzgor in pritisni preslednico. Na vrvi ← → nihaš, ↑ ↓ jo krajšaš in daljšaš, Enter te spusti. Poteze ne konča.'),
  nosilec: d => (d ? 'Nosilec: s prstom izberi mesto (zeleno gre, rdeče ne), ▲︎ ▼︎ ga zavrti, nato »Postavi«. To je tvoj strel v tej potezi.' : 'Nosilec: z miško izberi mesto (zeleno gre, rdeče ne), ↑ ↓ ga zavrti, klik ga postavi. To je tvoj strel v tej potezi.'),
  vpn: d => (d ? 'VPN: s prstom izberi prosto mesto na karti, nato »Prijava«. Prestaviš se tja in poteza se konča.' : 'VPN: klikni prosto mesto na karti. Prestaviš se tja in poteza se konča.'),
  ctrlz: d => (d ? 'Ctrl+Z: s prstom izberi krog, nato »Razveljavi«. Tla v krogu bodo spet taka kot pred prejšnjo potezo. Poteze ne konča.' : 'Ctrl+Z: klikni krog na karti. Tla v njem bodo spet taka kot pred prejšnjo potezo. Poteze ne konča.'),
  zid: d => (d ? 'Požarni zid: s prstom izberi mesto, ▲︎ ▼︎ ga zavrti, nato »Postavi«. Do tvoje naslednje poteze ustavi vse strele, tudi tvoje.' : 'Požarni zid: z miško izberi mesto, ↑ ↓ ga zavrti, klik ga postavi. Do tvoje naslednje poteze ustavi vse strele, tudi tvoje.'),
  padalo: d => (d ? 'Padalo: skoči z roba in v zraku pritisni »Odpri«. ◀︎ ▶︎ te krmilita, skok ga odpne. Poteze ne konča.' : 'Padalo: skoči z roba in v zraku pritisni preslednico. ← → te krmilita, Enter ga odpne. Poteze ne konča.'),
  gorilnik: d => (d ? 'Gorilnik: nameri in pritisni »Vari«. Do 4 sekunde koplješ rov in greš z njim, »Ustavi« ga konča prej.' : 'Gorilnik: nameri in pritisni preslednico. Do 4 sekunde koplješ rov in greš z njim, še en pritisk ga konča prej.'),
  vilicar: d => (d ? 'Viličar: pritisni »Vozi«. ◀︎ ▶︎ ga peljeta, ⤒ skoči, »Raznesi« sproži tovor. Voziš 10 s, ti ostaneš na mestu.' : 'Viličar: preslednica ga zažene, ← → ga peljeta, Enter skoči, še ena preslednica sproži tovor. Voziš 10 s, ti ostaneš na mestu.'),
  dron: d => (d ? 'Dron: pritisni »Vzleti«. Vodiš ga s ◀︎ ▶︎ ▲︎ ▼︎ ali s potegom prsta po polju, »Raznesi« ga sproži. Letiš 8 s, dotik ga raznese.' : 'Dron: preslednica ga dvigne, vodiš ga s puščicami ali z držanjem miške, še ena preslednica ali klik ga sproži. Letiš 8 s, dotik ga raznese.'),
  kopija: d => `Varnostna kopija: ${d ? 'pritisni »Shrani«' : 'pritisni preslednico'}. Ko bo ta kovinar izločen, se enkrat vrne sem s 40 točkami. To je tvoj strel v tej potezi.`,
  kava: d => `Kava: ${d ? 'pritisni »Popij«' : 'pritisni preslednico'}, nato ustreliš dvakrat, vsakič s 60 % škode. Med streloma lahko zamenjaš orožje in se premakneš, ura pa teče naprej.`,
  folija: d => `Folija: ${d ? 'pritisni »Zavij«' : 'pritisni preslednico'}. Naslednja škoda bo polovična, nato se strga. Poteze ne konča, zato lahko še ustreliš.`,
};
export const ZA_POJASNILO = Object.keys(POJASNILA);
/** Besedilo ali '', če orožje pojasnila nima ali je že bilo pokazano (videna = seznam id-jev). */
export const pojasnilo = (id, videna, dotik) => (Object.hasOwn(POJASNILA, id) && !videna.includes(id) ? POJASNILA[id](dotik) : '');

/** List z gumbi za tistega, ki pride v sobo prek povezave in uvoda še ni videl. */
export const listHTML = dotik => `<h2 class="mg-title">Kako igraš</h2><ul class="al-list">${(dotik ? [['◀︎ ▶︎', 'hoja'], ['⤒', 'skok, dvakrat visok skok'], ['👆', 'potegni po zaslonu: smer strela'], ['Ogenj', 'drži za moč in spusti, nato se umakni'], ['🚀', 'gumb z orožjem odpre omarico']] : [['← →', 'hoja (tudi A D)'], ['Enter', 'skok, dvakrat visok skok'], ['miška, ↑ ↓', 'namerjanje'], ['preslednica', 'drži za moč in spusti, nato se umakni'], ['Q', 'omarica z orožji']]).map(([a, b]) => `<li><kbd>${a}</kbd><span>${b}</span></li>`).join('')}</ul><p class="mg-muted">Kdor pade v vodo, je izločen. Zmaga zadnja ekipa z živim kovinarjem.</p><button type="button" class="mg-btn mg-btn--primary" data-razumem>Razumem</button>`;
