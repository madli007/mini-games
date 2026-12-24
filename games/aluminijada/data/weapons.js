/* ALUMINIJADA — weapons.js: orožja kot podatki; vrsta (kind) pove, katero obnašanje jih izvede (engine/step.js).
   Vrste: izstrelek (leti; neobvezno odboji, drobci, kotali, vrta = ob dotiku pregori rov), odlozeno (pusti pri nogah; neobvezno leze), zarek, blizina (neobvezno profil ali oblak), vrv,
   gradnja (neobvezno zid = ni teren), tarca (mesto na karti), dejanje (traja, engine/dejanje.js), vozilo (vodi ga igralec, engine/vozila.js), stanje (velja za kovinarja), padalo.
   cilj = orožje potrebuje mesto: lega (točka in zasuk v dosegu), mesto (prosto mesto za kovinarja), nebo (šteje samo x; nebo = kaj pade, pas = širina izbrisa, prebija = kolikokrat prebije tla), krog (polmer r) · gumb = napis na gumbu · nadaljuj = uporaba ne konča poteze.
   okuzi = doseg okužbe (dmg je škoda na krog) · posodobi = zadeti v svoji naslednji potezi miruje · zaboj = samo iz zaboja (začetna zaloga 0)
   ammo −1 = neomejeno · od = od katerega kroga · neprvi = ne v prvi potezi tekme · moc = nastavljiva moč · v = hitrost na točko moči (pri odloženem v enotah/s)
   odriv = hitrost pri polnem zadetku · zivi = največ sekund · umik = sekunde za umik · dolgo = opis v pravilih. */
export const SKUPINE = [['osnovna', 'Osnovna'], ['impol', 'Impol'], ['alcad', 'Alcad'], ['pot', 'Gibanje']];
export const WEAPONS = [
  { id: 'kovicnik', name: 'Kovičnik', icon: '🚀', sk: 'osnovna', kind: 'izstrelek', dmg: 45, crater: 28, reach: 50, odriv: 250, ammo: -1, od: 1, moc: true, v: 6.2, wind: true, impact: true, opis: 'Raketa. Veter jo zanaša, ob dotiku eksplodira.' },
  { id: 'sodcek', name: 'Sodček', icon: '🛢️', sk: 'osnovna', kind: 'izstrelek', dmg: 45, crater: 28, reach: 50, odriv: 250, ammo: -1, od: 1, moc: true, v: 5.4, fuse: [1, 5], bounce: 0.5, opis: 'Odbija se in eksplodira, ko poteče vžigalnik (1–5 s).' },
  { id: 'zebljalnik', name: 'Žebljalnik', icon: '🔩', sk: 'osnovna', kind: 'zarek', dmg: 24, crater: 5, odriv: 90, ammo: -1, od: 1, salvo: 2, range: 900, opis: 'Dva ravna strela, vsak vzame 24.' },
  { id: 'kladivo', name: 'Kovaško kladivo', icon: '🔨', sk: 'osnovna', kind: 'blizina', gumb: 'Udari', dmg: 32, reach: 22, odriv: 330, ammo: -1, od: 1, opis: 'Od blizu odbije v smeri namerjanja.' },
  { id: 'kljuka', name: 'Žerjavna kljuka', icon: '🪝', sk: 'pot', kind: 'vrv', gumb: 'Kljuka', nadaljuj: true, ammo: 4, od: 1, opis: 'Vrv: ← → niha, ↑ ↓ krajša in daljša, skok spusti. Poteze ne konča.' },
  { id: 'rondela', name: 'Rondela', icon: '💿', sk: 'osnovna', kind: 'izstrelek', dmg: 40, crater: 18, reach: 38, odriv: 210, ammo: -1, od: 1, moc: true, v: 6.6, impact: true, odboji: 3, bounce: 0.82, opis: 'Od kovine in jekla se odbije do trikrat, v zemlji eksplodira.' },
  { id: 'nosilec', name: 'Nosilec', icon: '🧱', sk: 'pot', kind: 'gradnja', cilj: 'lega', gumb: 'Postavi', ammo: 3, od: 1, doseg: 220, w: 84, h: 8, opis: 'Most ali zid iz kovine, do 220 enot daleč. ↑ ↓ ga zavrti.' },
  { id: 'malica', name: 'Pozabljena malica', icon: '🧨', sk: 'impol', kind: 'odlozeno', gumb: 'Pusti', dmg: 65, crater: 45, reach: 72, odriv: 290, ammo: 1, od: 3, v: 22, bounce: 0.12, zivi: 5, umik: 5, opis: 'Pustiš jo pri nogah in imaš 5 s za umik.' },
  { id: 'kolut', name: 'Kolut', icon: '🧻', sk: 'impol', kind: 'izstrelek', dmg: 48, dmgMin: 15, polna: 300, crater: 24, reach: 42, odriv: 170, ammo: 2, od: 2, moc: true, v: 3.6, impact: true, kotali: true, zivi: 10, opis: 'Kotali se po klancu. Hitrejši udari močneje (15–48).' },
  { id: 'ostruzki', name: 'Ostružki', icon: '✨', sk: 'impol', kind: 'izstrelek', dmg: 18, crater: 12, reach: 30, odriv: 150, ammo: 2, od: 2, moc: true, v: 5.8, impact: true, drobci: { n: 5, w: 'ostruzek', sir: 44, v: [120, 185] }, opis: 'Ob dotiku se razleti na 5 drobcev, vsak vzame do 18.' },
  { id: 'hrosc', name: 'Hrošč', icon: '🪲', sk: 'alcad', kind: 'odlozeno', gumb: 'Pusti', dmg: 48, crater: 24, reach: 48, odriv: 260, ammo: 2, od: 2, v: 40, leze: 85, bliz: 14, zivi: 8, opis: 'Leze po tleh, stenah in stropu do prvega kovinarja, največ 8 s.' },
  { id: 'vpn', name: 'VPN', icon: '🌐', sk: 'alcad', kind: 'tarca', cilj: 'mesto', gumb: 'Prijava', ammo: 1, od: 1, neprvi: true, opis: 'Prijaviš se z druge lokacije: izberi prosto mesto na karti.' },
  { id: 'termit', name: 'Termit', icon: '🌋', sk: 'impol', kind: 'izstrelek', dmg: 35, reach: 22, odriv: 60, ammo: 2, od: 1, moc: true, v: 5.6, impact: true, vrta: { r: 14, g: 130, v: 65 }, opis: 'Ob dotiku pregori navpičen rov, do 130 globoko, tudi skozi kovino. Kdor je ob njem, dobi 35.' },
  { id: 'lonec', name: 'Livarski lonec', icon: '🍲', sk: 'impol', kind: 'tarca', cilj: 'nebo', gumb: 'Izlij', dmg: 8, ammo: 1, od: 3, nebo: { w: 'kaplja', n: 9, raz: 14, prej: 36, cak: 0, v: 200 }, opis: 'Z neba pade 9 vročih kapljic. Tla žarijo še dva obračuna: ne stoj na njih. Streha jih ustavi.' },
  { id: 'stiskalnica', name: 'Stiskalnica', icon: '🏗️', sk: 'impol', kind: 'blizina', gumb: 'Iztisni', dmg: 25, odriv: 240, ammo: 3, od: 1, profil: { l: 90, w: 12 }, opis: 'V smeri namerjanja iztisne profil in odrine vse do 90 enot daleč.' },
  { id: 'gorilnik', name: 'Varilni gorilnik', icon: '🔥', sk: 'impol', kind: 'dejanje', gumb: 'Vari', dmg: 30, odriv: 120, ammo: 4, od: 1, rov: { r: 14, v: 48, t: 4, kot: 128 }, opis: 'Do 4 sekunde koplješ rov naprej in greš z njim, tudi skozi kovino. Še en pritisk ga ustavi.' },
  { id: 'gasilnik', name: 'Gasilni aparat', icon: '🧯', sk: 'impol', kind: 'blizina', gumb: 'Pogasi', dmg: 12, odriv: 260, ammo: 3, od: 1, oblak: { l: 92 }, opis: 'Oblak odrine vse pred teboj, tudi mine in zaboje, ter pogasi žar.' },
  { id: 'folija', name: 'Folija', icon: '🛡️', sk: 'impol', kind: 'stanje', gumb: 'Zavij', nadaljuj: true, ammo: 2, od: 1, opis: 'Zaviješ se: naslednja škoda je polovična, nato se folija strga. Vode ne ustavi. Poteze ne konča.' },
  { id: 'dostava', name: 'Dostava iz oblaka', icon: '📦', sk: 'alcad', kind: 'tarca', cilj: 'nebo', gumb: 'Dostavi', dmg: 15, ammo: 1, od: 3, nebo: { w: 'paket', n: 5, raz: 32, prej: 36, cak: 7, v: 160 }, opis: 'Z neba zaporedoma pade 5 paketov. Veter jih ne nosi, streha jih ustavi.' },
  { id: 'zid', name: 'Požarni zid', icon: '🚧', sk: 'alcad', kind: 'gradnja', cilj: 'lega', gumb: 'Postavi', ammo: 2, od: 1, doseg: 140, w: 96, h: 6, zid: true, opis: 'Do tvoje naslednje poteze ustavi vse izstrelke in žarke, tudi tvoje. Kovinarji in eksplozije gredo skozi.' },
  { id: 'ctrlz', name: 'Ctrl+Z', icon: '↩️', sk: 'alcad', kind: 'tarca', cilj: 'krog', gumb: 'Razveljavi', nadaljuj: true, ammo: 1, od: 2, r: 60, dvig: 40, opis: 'V izbranem krogu so tla spet taka kot pred prejšnjo potezo. Poteze ne konča.' },
  { id: 'padalo', name: 'Padalo', icon: '🪂', sk: 'pot', kind: 'padalo', gumb: 'Odpri', nadaljuj: true, ammo: 2, od: 1, opis: 'Odpreš ga v zraku in pristaneš brez škode; ob hitrem padcu se v roki odpre samo. Veter te nosi, ← → popravlja, skok ga odpne. Poteze ne konča.' },
  { id: 'virus', name: 'Virus', icon: '🦠', sk: 'alcad', kind: 'izstrelek', dmg: 8, okuzi: 26, ammo: 1, od: 2, moc: true, v: 5.8, wind: true, impact: true, opis: 'Okuži vse blizu pristanka, tudi tvoje. Okuženi izgubi 8 točk ob koncu vsakega kroga, dokler ne pobere zaboja z malico. Lahko tudi izloči.' },
  { id: 'posodobitev', name: 'Posodobitev sistema', icon: '⏳', sk: 'alcad', kind: 'izstrelek', dmg: 16, crater: 0, reach: 32, odriv: 60, ammo: 1, od: 2, moc: true, v: 5.8, wind: true, impact: true, posodobi: true, opis: 'Zadeti v svoji naslednji potezi ne hodi, ne skače in ne uporablja kljuke, padala ali vozil. Strelja in se prijavi v VPN lahko.' },
  { id: 'kopija', name: 'Varnostna kopija', icon: '💾', sk: 'alcad', kind: 'stanje', gumb: 'Shrani', ammo: 1, od: 1, vrne: 40, opis: 'Shrani kovinarja na tem mestu. Ko je izločen, tudi v vodi, se enkrat vrne sem s 40 točkami. Če je pod oznako samo še voda, kopija propade.' },
  { id: 'kava', name: 'Kava iz avtomata', icon: '☕', sk: 'impol', kind: 'stanje', gumb: 'Popij', nadaljuj: true, ammo: 1, od: 2, opis: 'V tej potezi imaš dva strela, vsak s 60 % škode, odriva in kraterja. Med njima lahko zamenjaš orožje, ura pa teče naprej.' },
  { id: 'droptable', name: 'DROP TABLE', icon: '🗑️', sk: 'alcad', kind: 'tarca', cilj: 'nebo', gumb: 'Izbriši', zaboj: true, ammo: 0, od: 4, pas: 22, opis: 'Izbriše navpičen pas tal od vrha do dna. Ostane samo jeklo. Škodo naredita padec in voda.' },
  { id: 'mainframe', name: 'Mainframe', icon: '🗄️', sk: 'alcad', kind: 'tarca', cilj: 'nebo', gumb: 'Spusti', zaboj: true, dmg: 60, crater: 34, reach: 56, odriv: 260, ammo: 0, od: 1, impact: true, prebija: 3, opis: 'Omara pade z neba, prebije tla in eksplodira še dvakrat nižje. Kovinar dobi samo največjo od treh škod. Jeklo jo ustavi.' },
  { id: 'vilicar', name: 'Viličar', icon: '🚜', sk: 'impol', kind: 'vozilo', gumb: 'Vozi', zaboj: true, dmg: 60, crater: 32, reach: 56, odriv: 300, ammo: 0, od: 1, voz: { t: 10, v: 125, skok: 230 }, opis: 'Na daljinca ga voziš 10 s, skače čez ovire in ob drugem pritisku raznese tovor. V vodi utone brez eksplozije.' },
  { id: 'dron', name: 'Dron', icon: '🛸', sk: 'alcad', kind: 'vozilo', gumb: 'Vzleti', dmg: 45, crater: 26, reach: 46, odriv: 250, ammo: 1, od: 3, voz: { t: 8, v: 105, leti: true }, opis: 'Letiš z njim 8 s v osmih smereh, veter ga ne nosi. Eksplodira ob dotiku ali ob drugem pritisku.' },
];
/** Eksplozije, ki jih igralec ne izbira: drobec, kapljica, paket, mina in sod. zar = koliko obračunov po zadetku žarijo tla. */
export const DRUGO = [
  { id: 'ostruzek', name: 'Drobec', kind: 'izstrelek', dmg: 18, crater: 12, reach: 30, odriv: 130, impact: true },
  { id: 'kaplja', name: 'Kapljica', kind: 'izstrelek', dmg: 8, crater: 8, reach: 14, odriv: 40, impact: true, zar: 2 },
  { id: 'paket', name: 'Paket', kind: 'izstrelek', dmg: 15, crater: 16, reach: 32, odriv: 150, impact: true },
  { id: 'mina', name: 'Mina', dmg: 40, crater: 24, reach: 46, odriv: 260 },
  { id: 'sod', name: 'Sod', dmg: 45, crater: 32, reach: 58, odriv: 280 },
];
/** Orožje, ki mu pripada učinek: drobec Ostružkom, kapljica Livarskemu loncu, paket Dostavi. */
export const jeOd = (w, id) => id === w || WEAPON[w]?.drobci?.w === id || WEAPON[w]?.nebo?.w === id;
export const WEAPON = Object.fromEntries([...WEAPONS, ...DRUGO].map(w => [w.id, w]));
/** Strel po kavi: delež škode, odriva in kraterja. */
export const KAVA = 0.6;
const sibka = new Map();
/** Orožje izstrelka ali dejanja q; po kavi (q.sib) oslabljeno. */
export function orozje(q, id = q.w) {
  const w = WEAPON[id]; if (!q.sib) return w;
  let v = sibka.get(id); if (!v) { v = { ...w }; for (const k of ['dmg', 'dmgMin', 'odriv', 'crater']) if (w[k]) v[k] = Math.max(1, Math.round(w[k] * KAVA)); sibka.set(id, v); }
  return v;
}
/** Vsebina zabojev: [orožje, količina, utež]. */
export const ZABOJI = {
  orozje: [['ostruzki', 1, 3], ['kolut', 1, 3], ['hrosc', 1, 3], ['malica', 1, 2], ['termit', 1, 2], ['stiskalnica', 1, 2], ['dostava', 1, 1], ['lonec', 1, 1], ['virus', 1, 2], ['posodobitev', 2, 2], ['dron', 1, 2], ['vilicar', 1, 1], ['mainframe', 1, 1], ['droptable', 1, 1]],
  pripomocki: [['kljuka', 2, 3], ['nosilec', 2, 3], ['vpn', 1, 2], ['folija', 1, 2], ['zid', 1, 2], ['gorilnik', 1, 2], ['padalo', 1, 2], ['ctrlz', 1, 1], ['kopija', 1, 2], ['kava', 2, 2]],
};
/** Vrste zabojev z utežmi. */
export const VRSTE_ZABOJEV = [['orozje', 45], ['malica', 30], ['pripomocki', 25]];
