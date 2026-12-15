/* =====================================================================
   ALU OBRAMBA — enemies.js: definicije rjavcev (ime, opis, posebnosti).
   Številke: balance.js (B.enemies), vedenje: sim.js (stepEnemy), risba:
   render/rusters.js. helper = pomožna vrsta (ni v Priročniku).
   gear: oprema, ki jo nosi; jekleno magnet sname (balona ne).
   water: samo v kanalu · land: samo na suhem · fly: leti nad stroji · boss: velik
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
  E('kopac', 'Kopač iz kanalizacije', 'Koplje pod halo, pride na plano na levi in stroje napade od zadaj. Magnet mu vzame kramp.', '»Vedel sem, da iz tistega jaška nekaj diši.«', { land: true }),
  E('velikan', 'Oksidni velikan', 'Ogromen. Z enim udarcem zmečka stroj, na polovici moči vrže malega rjavca globoko v halo.', '»Tega pa ne bomo pometli pod preprogo.«', { boss: true }),
  E('mali', 'Mali rjavec', 'Pomočnik velikana in delovodje.', '', { helper: true }),
  E('plavalec', 'Plavalec', 'Plava po kanalu. Pod vodo ga nič ne zadene, na vsake toliko pa pride po zrak. Med grizenjem je na gladini.', '»Kravl ima lep. Namene pa grde.«', { water: true }),
  E('potapljac', 'Potapljač z masko', 'V kanalu se prvemu stroju potopi pod palete in pride ven za njim.', '»Maska, plavutke, nobene vstopnice.«', { water: true }),
  E('vreca', 'Leteča vreča smeti', 'Leti nad vsemi stroji. Ustavita jo hladilni zrak in odsesovalnik.', '»Ločeno zbiranje odpadkov. Ločeno od tal.«', { fly: true }),
  E('valjar', 'Rjasti valjar', 'Zmečka vsak stroj pred sabo in pusti sled rje, na kateri se 30 sekund ne da graditi. Kalup, termit in bodičasti valj ga ustavijo.', '»Cesto bi ravnal, ne moje hale!«', { land: true }),
  E('skrivac', 'Skrivač v dimu', 'Neviden in nedotakljiv, dokler ne pride blizu stroja. Reflektor ga razkrije prej.', '»Vidim te. No, zdaj te ne več.«'),
  E('balon', 'Rjavec z balonom', 'Preleti stroje, dokler mu kaj ne poči balona: hladen zrak, iskra ali kovica. Potem hodi kot vsi.', '»Rojstni dan ima pa menda šele maja.«', { fly: true }),
  E('delovodja', 'Delovodja korozije', 'Na vsakih 15 sekund zapiska in v sosednje vrste pokliče tri male rjavce. Ustavi ga prvega.', '»Piščalko ima, izpita pa ne.«'),
  E('deznik', 'Rjavec z dežnikom', 'Pod dežnikom so na varnem tudi sosednja polja: kar prileti v loku, se odbije. Magnet ga sname.', '»Napovedali so občasne žerjave.«'),
  E('plezalec', 'Plezalec po žlebu', 'Spleza po žlebu sredi strehe, tudi za prvo obrambno črto. Najprej zaropota.', '»Žleb je za vodo. Za vodo!«'),
  E('vzmetnik', 'Rjasti skakač na vzmeti', 'Preskoči vsak stroj posebej. Ustavi ga le visoka paleta.', '»Vzmet je iz mojega stola. Zato torej.«'),
  E('kolos', 'Rjasti kolos', 'Robot Mojstra Oksida iz starih strojnih delov. Pošilja rjavce, meče sode, kotali kislino in kliče strele. Ko se preobremeni, dobi dvojno škodo.', '»Oksid je bil moj vajenec. Že takrat ni pospravljal za sabo.«', { boss: true, final: true }),
].map(e => [e.id, e]));

/** Vrste za Priročnik in nabore (brez pomožnih). */
export const ENEMY_IDS = Object.keys(ENEMIES).filter(k => !ENEMIES[k].helper);
