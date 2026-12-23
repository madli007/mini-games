/* ALUMINIJADA — weapons.js: orožja kot podatki; vrsta (kind) pove, katero obnašanje jih izvede (engine/step.js).
   Vrste: izstrelek (leti; neobvezno odboji, drobci, kotali), odlozeno (pusti pri nogah; neobvezno leze), zarek, blizina, vrv, gradnja in tarca (mesto na karti).
   ammo −1 = neomejeno · od = od katerega kroga · neprvi = ne v prvi potezi tekme · moc = nastavljiva moč · v = hitrost na točko moči (pri odloženem v enotah/s)
   odriv = hitrost pri polnem zadetku · zivi = največ sekund · umik = sekunde za umik · dolgo = opis v pravilih. */
export const SKUPINE = [['osnovna', 'Osnovna'], ['posebna', 'Posebna'], ['pot', 'Gibanje in gradnja']];
export const WEAPONS = [
  { id: 'kovicnik', name: 'Kovičnik', icon: '🚀', sk: 'osnovna', kind: 'izstrelek', dmg: 45, crater: 28, reach: 50, odriv: 250, ammo: -1, od: 1, moc: true, v: 6.2, wind: true, impact: true, opis: 'Raketa. Veter jo zanaša, ob dotiku eksplodira.' },
  { id: 'sodcek', name: 'Sodček', icon: '🛢️', sk: 'osnovna', kind: 'izstrelek', dmg: 45, crater: 28, reach: 50, odriv: 250, ammo: -1, od: 1, moc: true, v: 5.4, fuse: [1, 5], bounce: 0.5, opis: 'Odbija se in eksplodira, ko poteče vžigalnik (1–5 s).' },
  { id: 'zebljalnik', name: 'Žebljalnik', icon: '🔩', sk: 'osnovna', kind: 'zarek', dmg: 20, crater: 5, odriv: 90, ammo: -1, od: 1, salvo: 2, range: 900, opis: 'Dva ravna strela, vsak vzame 20.' },
  { id: 'kladivo', name: 'Kovaško kladivo', icon: '🔨', sk: 'osnovna', kind: 'blizina', dmg: 25, reach: 22, odriv: 330, ammo: -1, od: 1, opis: 'Od blizu odbije v smeri namerjanja.' },
  { id: 'kljuka', name: 'Žerjavna kljuka', icon: '🪝', sk: 'pot', kind: 'vrv', ammo: 4, od: 1, opis: 'Vrv: ← → niha, ↑ ↓ krajša in daljša, skok spusti. Poteze ne konča.' },
  { id: 'rondela', name: 'Rondela', icon: '💿', sk: 'osnovna', kind: 'izstrelek', dmg: 35, crater: 18, reach: 34, odriv: 210, ammo: -1, od: 1, moc: true, v: 6.6, impact: true, odboji: 3, bounce: 0.82, opis: 'Od kovine in jekla se odbije do trikrat, v zemlji eksplodira.' },
  { id: 'nosilec', name: 'Nosilec', icon: '🧱', sk: 'pot', kind: 'gradnja', ammo: 3, od: 1, doseg: 220, w: 84, h: 8, opis: 'Most ali zid iz kovine, do 220 enot daleč. ↑ ↓ ga zavrti.' },
  { id: 'malica', name: 'Pozabljena malica', icon: '🧨', sk: 'posebna', kind: 'odlozeno', dmg: 70, crater: 45, reach: 75, odriv: 340, ammo: 1, od: 3, v: 22, bounce: 0.12, zivi: 5, umik: 5, opis: 'Pustiš jo pri nogah in imaš 5 s za umik.' },
  { id: 'kolut', name: 'Kolut', icon: '🧻', sk: 'posebna', kind: 'izstrelek', dmg: 55, dmgMin: 15, polna: 300, crater: 24, reach: 44, odriv: 250, ammo: 2, od: 2, moc: true, v: 3.6, impact: true, kotali: true, zivi: 10, opis: 'Kotali se po klancu. Hitrejši udari močneje (15–55).' },
  { id: 'ostruzki', name: 'Ostružki', icon: '✨', sk: 'posebna', kind: 'izstrelek', dmg: 13, crater: 12, reach: 26, odriv: 150, ammo: 2, od: 2, moc: true, v: 5.8, impact: true, drobci: { n: 5, w: 'ostruzek', sir: 44, v: [120, 185] }, opis: 'Ob dotiku se razleti na 5 drobcev, vsak vzame do 13.' },
  { id: 'hrosc', name: 'Hrošč', icon: '🪲', sk: 'posebna', kind: 'odlozeno', dmg: 40, crater: 24, reach: 45, odriv: 240, ammo: 2, od: 2, v: 40, leze: 70, bliz: 14, zivi: 8, opis: 'Leze po tleh, stenah in stropu do prvega kovinarja, največ 8 s.' },
  { id: 'vpn', name: 'VPN', icon: '🌐', sk: 'pot', kind: 'tarca', ammo: 1, od: 1, neprvi: true, opis: 'Prijaviš se z druge lokacije: izberi prosto mesto na karti.' },
];
/** Eksplozije, ki jih igralec ne izbira: drobec, mina in sod. */
export const DRUGO = [
  { id: 'ostruzek', name: 'Drobec', kind: 'izstrelek', dmg: 13, crater: 12, reach: 26, odriv: 130, impact: true },
  { id: 'mina', name: 'Mina', dmg: 40, crater: 24, reach: 46, odriv: 260 },
  { id: 'sod', name: 'Sod', dmg: 45, crater: 32, reach: 58, odriv: 280 },
];
export const WEAPON = Object.fromEntries([...WEAPONS, ...DRUGO].map(w => [w.id, w]));
/** Vsebina zabojev: [orožje, količina, utež]. */
export const ZABOJI = {
  orozje: [['ostruzki', 1, 3], ['kolut', 1, 3], ['hrosc', 1, 3], ['malica', 1, 2]],
  pripomocki: [['kljuka', 2, 3], ['nosilec', 2, 3], ['vpn', 1, 2]],
};
/** Vrste zabojev z utežmi. */
export const VRSTE_ZABOJEV = [['orozje', 45], ['malica', 30], ['pripomocki', 25]];
