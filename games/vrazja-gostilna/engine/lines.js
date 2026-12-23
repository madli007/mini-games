/* VRAŽJA GOSTILNA — engine/lines.js: vragove zbadljivke in njihov izbor iz semena (na vseh napravah enak, brez ponavljanja, dokler so še druge). Brez DOM. */
import { rng } from '../../../shared/util.js';

/** Zbadajo dejanje v igri, nikoli videza ali človeka. */
export const LINES = {
  /* --- pred izbiro (izbor po krogu in potezi) --- */
  start: ['Dobrodošli! Vrata so zaklenjena. Pijača je na račun … vaš račun.', 'Sedite, sedite. Ven tako ali tako ne morete.', 'Lep večer za majhno igro. Vložek so vrata.'],
  roll: ['Vrzi, vrzi. Kocka je poštena. Skoraj.', 'No, bo kaj? Meni se nikamor ne mudi. Večnost imam.', 'Tvoja poteza. Jaz samo gledam in si zapisujem.', 'Kocka te čaka. Jaz tudi.', 'Šest možnosti in vsaj pet slabih.', 'Premisli dobro. Potem vseeno vrzi.', 'Če kocka pade pod mizo, je moja.', 'Pot je dolga, večer še daljši.', 'Danes si nekaj obetaš, kajne?', 'Načrt imaš? Lepo. Kocka ga še ne pozna.', 'Samo majhen met. Kaj bi lahko šlo narobe?', 'Vsak korak te pripelje bližje nečemu.', 'Pihni vanjo, če misliš, da pomaga.'],
  mini: ['Dovolj sprehajanja. Mini igra!', 'Vrčke dol, roke gor. Mini igra!', 'Čas je, da nekdo izgubi. Mini igra!', 'Zdaj pa zares. No, skoraj. Mini igra!', 'Plošča počiva, vi pa ne. Mini igra!', 'Zadnji preuredi ploščo. Mini igra!', 'Poglejmo, kdo je še buden. Mini igra!'],
  power: ['zato imaš pri meni posebno pravico: prestavi nekaj na plošči.', 'tolažilna nagrada pa je tale: plošča je za trenutek tvoja.', 'zdaj pa se maščuj. Jaz nisem nič videl.', 'poraz ima tudi svoje čare: nekaj lahko premakneš.', 'drugi naj plačajo za to. Kaj prestaviva?', 'pri meni zadnji ne plača, ampak preureja.', 'izvoli, pokvari jim načrte.'],
  /* --- ob dogodkih (izbor po številu že povedanih) --- */
  plus: ['Trije cekini. Ne razvadi se.', 'Drobiž pod mizo! Čigav je bil, ne sprašuj.', 'Napitnina. Tokrat zate.', 'Vzemi, preden si premislim.', 'Nekdo je pozabil drobiž. Zdaj je tvoj.'],
  minus: ['Razbit kozarec. Trije cekini, prosim.', 'To gre na tvoj račun.', 'Pristojbina za sedenje. Pravkar uvedena.', 'Kdo je naročil rundo? Aha, ti.', 'Trije cekini za praznjenje pepelnika.'],
  pivo: ['Na zdravje! Naslednji met +3. Koraki bodo daljši, ne pa ravnejši.', 'Vrček zate. Noge bodo hitrejše od glave.', 'Pivo zmaga nad previdnostjo. +3!'],
  key: ['Ključ?! Prav. Ampak naslednjega skrijem bolje.', 'En ključ. Vrata imajo več ključavnic, kot misliš.', 'Pff. Ta je bil najbolj zarjavel.', 'Uživaj v njem, dokler je tvoj.', 'Ta je odpiral samo klet. Verjetno.', 'Zapisano. V rdečem.'],
  poor: ['Ključ si lahko ogledaš. Za nakup pa rabiš cekine.', 'Tako blizu, pa tako prazen mošnjiček!', 'Na up ne dajem. Vprašaj koga drugega.', 'Ogled je zastonj, ključ pa ne.'],
  six: ['Šestica! Pet cekinov zame. Pravila so pravila.', 'Najlepše število. Zame.', 'Šest pik, pet cekinov. Računstvo po moje.'],
  won: ['Prekleto. Dvakrat. To se ti ne bo ponovilo.', 'Začetniška sreča.', 'Vzemi in tiho bodi.', 'Kovanec me je izdal!'],
  lost: ['Hvala za prispevek!', 'Hiša vedno zmaga. Hiša sem jaz.', 'Skoraj. Kar je vredno natanko nič.', 'Lepo si to zapravil!'],
  loan: ['Podpiši tukaj. In tukaj. Drobnega tiska ne beri.', 'Osem zdaj, dvanajst potem. Prijateljska cena.', 'Dolgovi so kot jaz: vedno se vrnejo.'],
  no: ['Previdnost. Dolgočasno, ampak pametno.', 'Prav. Vprašam še enkrat, po naslednjem pivu.', 'Ponudba ne velja dolgo. Nova pride kmalu.'],
  guess: ['Stava na drugega? Zaupanje je drago.', 'Zdaj moraš navijati. Naglas, prosim.', 'Prerokovanje stane tri cekine. Resnica več.'],
  pawn: ['Ključ za cekine. Moj najljubši posel!', 'Lepo te je srečati v zastavljalnici.', 'Ta ključ poznam. Dobrodošel doma.'],
  blind: ['Zapri oči. Odpri. Presenečenje!', 'Vsi stoli so enaki. Nekateri malo bolj daleč.', 'Tvoj stol, njihov stol … moja gostilna.'],
  bet: ['Psst. Imam ponudbo, ki je ne moreš … no, lahko jo zavrneš.', 'Mala stava med prijatelji? Saj sva prijatelja.', 'Tri ponudbe, vse poštene. Po mojih merilih.', 'Približaj se. To ni za vsaka ušesa.', 'Imaš trenutek? In kakšen cekin?'],
  shop: ['Gostilničar ima nekaj pod pultom.', 'Danes v ponudbi: slabe zamisli po ugodni ceni.', 'Kupi kaj. Prostor pod pultom rabim zase.', 'Vračil ne sprejemamo.', 'Vse rabljeno, nič preizkušeno.'],
  buy: ['Dobra izbira. Za nekoga že.', 'Računa ne izdam.', 'Garancija velja do vrat.', 'To boš še obžaloval ti ali pa kdo drug.', 'Zavijem? Ne? Še bolje.'],
  item: ['O, to bo zanimivo!', 'Kupljeno pošteno, uporabljeno pa … no.', 'To sem čakal ves večer.', 'V hišnem redu tega nisem prepovedal.', 'Prijateljstvo je precenjeno.'],
  block: ['Česen! Fuj! Kdo ga je spustil noter?', 'Česen drži. Tudi jaz grem raje korak nazaj.', 'Napad odbit. Vonj ostane.'],
  done: ['Tako. Zdaj pa je bolj zabavno.', 'Kdor zadnji pride, plošče ureja!', 'Nekomu se je ravno podrl načrt.', 'Lepše je. Predvsem zame.', 'Pritožbe sprejemam nikoli.'],
  award: ['Red mora biti. Tudi v peklu.', 'Tega nisem hotel povedati prej.', 'Drobni tisk, zadnja stran.'],
  end: ['Pipa je zaprta. Obračun!', 'Zadnja runda je mimo. Ključe na mizo!'],
  /* --- položaj v igri --- */
  poraz3: ['Trikrat zapored zadnje mesto. To je že slog.', 'Tretji poraz zapored! Plošča je že skoraj tvoja.', 'Še en tak rezultat in ti dam ključ od omare s krpami.'],
  vodstvo: ['Vodstvo je zamenjalo lastnika. Kako neprijetno!', 'Prehitevanje po notranji strani! Nekdo je pravkar nehal žvižgati.', 'Na vrhu je nov obraz. Prejšnjemu prinesite robček.'],
  krog: ['Zadnji krog! Kdor še nima načrta, naj ga hitro najde.', 'Še en krog, potem zaklenem še pipo.', 'Zadnji krog. Krpe za posodo so že pripravljene.'],
  prazen: ['Mošnjiček je prazen. Slišim samo še vezalko.', 'Nič cekinov! Zrak je pri meni še zastonj.', 'Prazno. Še molj je odšel k sosedu.'],
  ne3: ['Tretja zavrnjena stava! Jemljem osebno.', 'Trikrat ne? Še davkarija ima več uspeha.', 'Tri ponudbe, trije ne. Naslednjo podtaknem v juho.'],
};
const KIND = Object.keys(LINES);
const nth = (seed, kind, i) => { const l = LINES[kind].length; return rng(`${seed}:vrag:${kind}`).shuffle(LINES[kind].map((_, k) => k))[(i % l + l) % l]; };
const said = (s, kind) => parseInt(s.said[KIND.indexOf(kind)], 36);

/** Začetni števec povedanega: ena števka na vrsto. */
export const SILENT = '0'.repeat(KIND.length);
/** Naslednja zbadljivka te vrste (spremeni s.said); vrne oznako »vrsta:številka« za dogodek. */
export function pick(s, kind) {
  const i = KIND.indexOf(kind), d = said(s, kind);
  s.said = s.said.slice(0, i) + ((d + 1) % LINES[kind].length).toString(36) + s.said.slice(i + 1);
  return `${kind}:${nth(s.seed, kind, d)}`;
}
/** Besedilo oznake iz dogodka. */
export const quote = l => { const [k, i] = String(l || '').split(':'); return LINES[k]?.[i] || ''; };
/** Zadnja povedana te vrste (izbira ponovi, kar je vrag rekel ob prihodu). */
export const again = (s, kind) => LINES[kind][nth(s.seed, kind, said(s, kind) - 1)];
/** Besedilo pred izbiro: vsaka poteza (ali krog) v partiji ima svojo številko. */
export const prompt = (s, kind) => LINES[kind][nth(s.seed, kind, kind === 'roll' ? (s.round - 1) * s.players.length + s.turn : s.round - 1)];
