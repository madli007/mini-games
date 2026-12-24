/* ALUMINIJADA — komentarji.js: kratka obvestila po ozvočenju tovarne ob dogodkih; izbor je iz semena, brez ponavljanja. Imen podjetij v njih ni. */
import { WEAPON } from '../data/weapons.js';
import { int, seedOf, shuffle } from '../engine/rng.js';

export const KOMENTARJI = {
  zacetek: ['Dober dan. Današnji šiht se začenja.', 'Prosimo, zapnite čelade.', 'Igre so odprte. Srečno vsem ekipam!', 'Vodja izmene želi mirno popoldne.'],
  velik: ['Hrup je bil v mejah dovoljenega. Skoraj.', 'To se je slišalo do vratarnice.', 'Vzdrževanje je že na poti.', 'Kdo je naročil prezračevanje?', 'Meritev tresljajev uspešna.', 'Tega v navodilih ni bilo.'],
  dvojni: ['Dva na en mah. Lepa produktivnost.', 'Skupinski popust je bil izkoriščen.', 'Norma presežena.', 'Ena poteza, več prejemnikov.'],
  sebi: ['Lasten izdelek, lastna uporaba.', 'Varnost pri delu prosi za pogovor.', 'Povratna zanka deluje.', 'Prosimo, stojte za črto.', 'Prijava nezgode je v prvem predalu.'],
  soigralec: ['To je bil naš.', 'Sodelovanje si predstavljamo drugače.', 'Opravičilo pri malici, prosimo.', 'Notranja dostava je prispela.'],
  mimo: ['Zrak je bil zadet.', 'Naslednjič z merilom.', 'Veter ima vedno zadnjo besedo.', 'Zabeleženo kot preizkus.', 'Skoraj. Kje pa.', 'Tla so to občutila.', 'Strel je šel na teren.'],
  voda: ['Hlajenje deluje.', 'Kopanje je dovoljeno samo ob petkih.', 'Nekdo je preveril gladino.', 'Prosimo, ne plavajte v delovni obleki.', 'Rezervna obleka je v omarici.'],
  padec: ['Stopnice so na drugi strani.', 'Pozor, višinska razlika.', 'Pot navzdol je bila krajša.', 'Gravitacija je danes v službi.'],
  izlocen: ['Malica je na mizi.', 'Žerjav je prost, hvala.', 'Zasluženo na kavo.', 'Šiht končan malo prej.', 'V jedilnici je en stol manj prost.', 'Kartico odtisni pri izhodu.'],
  zaboj: ['Dostava je na poti.', 'Paket brez povratnice.', 'Skladišče pošilja pozdrave.', 'Pošiljka z neba, prevzem osebno.', 'Pazite na glave, dostava.'],
  mina: ['Nekaj piska. Predlagamo korak nazaj.', 'Tega ni pustila čistilka.', 'Tri, dve …', 'Prosimo, ne hodite po oznakah.'],
  sod: ['Skladiščenje sodov bomo še uredili.', 'Sod je bil po evidenci prazen.', 'Verižna reakcija po načrtu.'],
  vpn: ['Prijava z nove lokacije.', 'Delo na daljavo odobreno.', 'Povezava vzpostavljena.'],
  nosilec: ['Gradbeno dovoljenje sledi.', 'Novo delovišče je odprto.', 'Statika potrjena na pogled.'],
  ctrlz: ['Sprememba je razveljavljena.', 'Obnovljeno iz zgodovine.', 'Kot da se ni nič zgodilo.'],
  zid: ['Promet je blokiran.', 'Pravilo požarnega zidu je dodano.', 'Prehod samo z dovoljenjem.'],
  folija: ['Zavito za transport.', 'Sveže ostane dlje.', 'Embalaža je del izdelka.'],
  virus: ['Prosimo, ne odpirajte priponk.', 'Umijte si roke. In tipkovnico.', 'Bolniška je v pripravi.', 'Malica pomaga. Preverjeno.'],
  posodobitev: ['Še 1 % in bo.', 'Ne ugašajte kovinarja.', 'Posodobitev ob najboljšem času.', 'Preostali čas: neznan.'],
  kopija: ['Shranjeno. Dvakrat.', 'Kopija je na varnem.', 'Dober kovinar ima rezervo.'],
  obnovljen: ['Obnovljen iz varnostne kopije.', 'Nazaj na delu, kot da ni bilo nič.', 'Zato delamo kopije.'],
  propadla: ['Kopije nihče ni preizkusil.', 'Mesto shranjevanja ne obstaja več.', 'Kopija je bila na istem disku.'],
  kava: ['Dvojna, brez sladkorja.', 'Avtomat danes celo vrača drobiž.', 'Tempo se dviguje.'],
  droptable: ['Kdo je to pognal na produkciji?', 'Tabele tla ni več.', 'Brez pogoja WHERE. Pogumno.'],
  mainframe: ['Dostava strojne opreme, z viška.', 'Omara gre v klet.', 'Stari strežnik ima še težo.'],
  vilicar: ['Pozor, notranji transport.', 'Izpit za viličar je v omarici.', 'Vozite počasi. Prosimo.'],
  dron: ['Zračni prostor nad halo je odprt.', 'Inventura z zraka.', 'Prosimo, ne mahajte dronu.'],
  neba: ['Pazite na glave, dostava.', 'Pošiljka je v obdelavi. Še malo.', 'Dvignite pogled, prosimo.'],
  opozorilo: ['Še en krog, potem se šiht konča in voda začne naraščati.'],
  konecsihta: ['Konec šihta! Voda narašča po vsaki potezi.'],
  talina: ['Temperatura ustreza tehnologiji.', 'Zlitina ima novo sestavino.', 'Prosimo, rokavice so obvezne.', 'Taljenje poteka po načrtu.', 'Obleka je bila ognjevarna. Do danes.'],
  opozoriloTalina: ['Še en krog, potem se šiht konča in talina začne naraščati.'],
  konecsihtaTalina: ['Konec šihta! Talina narašča po vsaki potezi.'],
};
const TEZA = { talina: 5, opozoriloTalina: 9, konecsihtaTalina: 9, opozorilo: 9, konecsihta: 9, zacetek: 8, soigralec: 7, sebi: 6, dvojni: 6, voda: 5, izlocen: 4, velik: 4, sod: 3, padec: 3, mina: 3, vpn: 2, nosilec: 2, ctrlz: 2, zid: 2, folija: 2, neba: 3, zaboj: 2, mimo: 1, virus: 5, posodobitev: 4, kopija: 2, obnovljen: 6, propadla: 6, kava: 2, droptable: 7, mainframe: 5, vilicar: 3, dron: 3 };

export class Komentator {
  constructor(seme) { this.r = { rng: seedOf('komentar' + seme) }; this.vrece = {}; this.zadnji = {}; this.odstrel = false; }
  /** Naslednje obvestilo vrste k; vse se zvrstijo, preden se katero ponovi. */
  izberi(k) {
    if (!this.vrece[k]?.length) { const v = shuffle(this.r, KOMENTARJI[k]); if (v.length > 1 && v[v.length - 1] === this.zadnji[k]) v.unshift(v.pop()); this.vrece[k] = v; }
    return (this.zadnji[k] = this.vrece[k].pop());
  }
  /** Dogodki koraka → { txt, teza } ali null. Vsa naprave z istim semenom povedo isto. */
  dogodki(s, ev) {
    let best = null; const kand = k => { if (!best || TEZA[k] > TEZA[best]) best = k; };
    const a = s.units[s.active], stran = u => s.teams[s.units[u].team].stran, skode = ev.filter(e => e.e === 'skoda');
    for (const e of ev) switch (e.e) {
      case 'strel': case 'odlozeno': case 'zarek': case 'zamah': this.odstrel = true; if (e.hits?.length) this.zadel = true; break;
      case 'uporaba': if (KOMENTARJI[e.w] && !WEAPON[e.w].nadaljuj) { if (WEAPON[e.w].kind !== 'stanje') this.odstrel = true; kand(e.w); } else if (WEAPON[e.w].cilj === 'nebo') { this.odstrel = true; kand('neba'); } else if (KOMENTARJI[e.w]) kand(e.w); break;
      case 'zadetek': this.zadel = true; if (e.w === 'posodobitev') kand('posodobitev'); break;
      case 'okuzba': if (e.kdo.length) { this.zadel = true; kand('virus'); } break;
      case 'izbris': this.zadel = true; break;
      case 'obnovljen': case 'propadla': kand(e.e); break;
      case 'eksplozija': if (e.hits.length) this.zadel = true; if (e.w === 'sod') kand('sod'); break;
      case 'poteza': if (s.turn === 1) kand('zacetek'); this.odstrel = this.zadel = false; break;
      case 'voda': this.zadel = true; kand(s.karta?.tekocina === 'talina' ? 'talina' : 'voda'); break;
      case 'padec': if (e.n >= 15) kand('padec'); break;
      case 'mina': kand('mina'); break;
      case 'zaboj': if (int(this.r, 0, 1)) kand('zaboj'); break;
      case 'skokvpn': kand('vpn'); break;
      case 'zgrajeno': if (int(this.r, 0, 1)) kand('nosilec'); break;
      case 'izlocen': kand('izlocen'); break;
      case 'opozorilo': case 'konecsihta': kand(e.e + (s.karta?.tekocina === 'talina' ? 'Talina' : '')); break;
      default:
    }
    if (a && skode.length) {
      const tuji = skode.filter(e => stran(e.u) !== stran(a.id));
      if (skode.some(e => e.u === a.id && e.n >= 10)) kand('sebi'); else if (skode.some(e => s.units[e.u].team !== a.team && stran(e.u) === stran(a.id))) kand('soigralec');
      if (tuji.length > 1) kand('dvojni'); else if (tuji.some(e => e.n >= 40)) kand('velik');
    }
    if (s.stage === 'obracun' && this.odstrel && !this.zadel) { this.odstrel = false; if (int(this.r, 0, 2)) kand('mimo'); }
    return best ? { txt: this.izberi(best), teza: TEZA[best], vrsta: best } : null;
  }
}
