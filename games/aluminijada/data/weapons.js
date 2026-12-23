/* ALUMINIJADA — weapons.js: orožja kot podatki; vrsta (kind) pove, katero obnašanje jih izvede (engine/shots.js, rope.js).
   ammo −1 = neomejeno · od = od katerega kroga · moc = nastavljiva moč · v = hitrost na točko moči · odriv = hitrost pri polnem zadetku. */
export const WEAPONS = [
  { id: 'kovicnik', name: 'Kovičnik', icon: '🚀', kind: 'izstrelek', dmg: 45, crater: 28, reach: 50, odriv: 250, ammo: -1, od: 1, moc: true, v: 6.2, wind: true, impact: true, opis: 'Raketa. Veter jo zanaša, ob dotiku eksplodira.' },
  { id: 'sodcek', name: 'Sodček', icon: '🛢️', kind: 'izstrelek', dmg: 45, crater: 28, reach: 50, odriv: 250, ammo: -1, od: 1, moc: true, v: 5.4, fuse: [1, 5], bounce: 0.5, opis: 'Odbija se in eksplodira, ko poteče vžigalnik (1–5 s).' },
  { id: 'zebljalnik', name: 'Žebljalnik', icon: '🔩', kind: 'zarek', dmg: 20, crater: 5, odriv: 90, ammo: -1, od: 1, salvo: 2, range: 900, opis: 'Dva ravna strela, vsak vzame 20.' },
  { id: 'kladivo', name: 'Kovaško kladivo', icon: '🔨', kind: 'blizina', dmg: 25, reach: 22, odriv: 330, ammo: -1, od: 1, opis: 'Od blizu odbije v smeri namerjanja.' },
  { id: 'kljuka', name: 'Žerjavna kljuka', icon: '🪝', kind: 'vrv', ammo: 4, od: 1, opis: 'Vrv: ← → niha, ↑ ↓ krajša in daljša, skok spusti. Poteze ne konča.' },
];
export const WEAPON = Object.fromEntries(WEAPONS.map(w => [w.id, w]));
