/* =====================================================================
   ALU OBRAMBA — enemies.js: definicije rjavcev (ime, opis, posebnosti).
   Številke: balance.js (B.enemies), vedenje: sim.js (stepEnemy), risba:
   render/rusters.js. helper = pomožna vrsta (ni v Priročniku).
   gear: oprema, ki jo nosi; vse je jeklena, zato jo magnet sname.
   ===================================================================== */
import { B } from './balance.js';

const E = (id, name, desc, note, props = {}) => ({ id, name, desc, note, ...props, ...B.enemies[id] });

export const ENEMIES = Object.fromEntries([
  E('rjavec', 'Rjavec', 'Navaden in počasen. Grizlja stroj, ki mu stoji na poti.', '»Nekoč je bil lep žebelj.«'),
  E('vodja', 'Vodja vala', 'Nosi rdečo zastavico, hodi malo hitreje in napove velik val.', '»Vedno prvi. Tudi pri porazu.«'),
  E('celada', 'Rjavec s čelado', 'Tovarniška čelada zdrži kar nekaj profilov. Magnet jo sname.', '»Vsaj eden, ki spoštuje varstvo pri delu.«'),
  E('vedro', 'Rjavec z vedrom', 'Jekleno vedro je zelo trd oklep. Magnet ga sname v trenutku.', '»To vedro iščem od ponedeljka!«'),
  E('vrtinec', 'Prašni vrtinec', 'Hiter in krhek. Hladen zrak ga upočasni le pol toliko kot druge.', '»Zato pometamo, fantje. Zato.«'),
  E('scit', 'Rjavec s ščitom', 'Pločevinast ščit vpije strele od spredaj. Plamen, brus in termit ga obidejo.', '»Ščit je od naših vrat. Predrznež.«'),
  E('lestvicar', 'Lestvičar', 'Na pločevinasti blok prisloni lestev, po njej gredo čez tudi drugi. Visoke palete ne zmore.', '»Lestev brez pregleda! Kazen!«'),
  E('skakac', 'Skakač s cevjo', 'S cevjo preskoči prvi stroj v vrsti, potem hodi počasneje. Visoka paleta ga ustavi.', '»Za olimpijado premalo, za nadlogo dovolj.«'),
  E('kislina', 'Kislinski brizgalec', 'Z razdalje dveh polj brizga kislino na stroj pred sabo.', '»Kislo se drži, kislo tudi pljuva.«'),
  E('kopac', 'Kopač iz kanalizacije', 'Koplje pod halo, pride na plano na levi in stroje napade od zadaj. Magnet mu vzame kramp.', '»Vedel sem, da iz tistega jaška nekaj diši.«'),
  E('velikan', 'Oksidni velikan', 'Ogromen. Z enim udarcem zmečka stroj, na polovici moči vrže malega rjavca globoko v halo.', '»Tega pa ne bomo pometli pod preprogo.«', { boss: true }),
  E('mali', 'Mali rjavec', 'Pomočnik oksidnega velikana.', '', { helper: true }),
].map(e => [e.id, e]));

/** Vrste za Priročnik in nabore (brez pomožnih). */
export const ENEMY_IDS = Object.keys(ENEMIES).filter(k => !ENEMIES[k].helper);
