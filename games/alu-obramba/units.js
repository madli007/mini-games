/* =====================================================================
   ALU OBRAMBA — units.js: definicije strojev (ime, opis, lastnosti).
   Številke so v balance.js (B.units); tu je, KAJ stroj je. Nov stroj:
   vrstica tukaj + številke v balance.js + vedenje v sim.js (stepUnit) +
   risba v render/machines.js (+ neobvezno AI slika v art/opisi.js).
   Lastnosti: shoot (strelja po vrsti) · wall · tall (čez ne gre ne skok ne lestev)
   · ground (rjavci ga ne grizejo) · once (se porabi) · make (proizvaja) · night (le nočne hale)
   ===================================================================== */
import { B } from './balance.js';

const U = (id, name, icon, props, desc, note) => ({ id, name, icon, desc, note, ...props, ...B.units[id] });

export const UNITS = Object.fromEntries([
  U('celica', 'Elektrolizna celica', '⚡', { make: true }, 'Vsakih 18 sekund skuha en ingot (25). Brez celic ni strojev, brez strojev ni malice.',
    '»Celica je kot kavni avtomat: dokler brni, smo vsi pri volji.«'),
  U('stiskalnica', 'Stiskalnica profilov', '🔩', { shoot: 'profil' }, 'Strelja aluminijaste profile naravnost po svoji vrsti.',
    '»Profil po meri. Mera je rjavčev nos.«'),
  U('blok', 'Pločevinasti blok', '🧱', { wall: true }, 'Trd zid iz valjane pločevine. Zadrži rjavce, dokler se ne zguba do konca.',
    '»Guba se, joka pa ne. Za zgled mladim.«'),
  U('ventilator', 'Hladilni ventilator', '❄️', { shoot: 'zrak' }, 'Piha leden zrak: škoduje in rjavca za 8 sekund upočasni na pol hitrosti.',
    '»Prepih je nevaren. Tokrat za njih.«'),
  U('dvojna', 'Dvojna stiskalnica', '🔫', { shoot: 'profil' }, 'Na vsak takt iztisne dva profila namesto enega.',
    '»Dvojna norma, enojna plača.«'),
  U('termit', 'Termitni lonec', '💥', { once: true }, 'Sekundo po postavitvi poči in počisti vse na 3 × 3 poljih. Razbije tudi kup odpadkov.',
    '»Ko zažvižga, se umakni. Če ne žvižga, se tudi.«'),
  U('kalup', 'Kalup', '🕳️', { once: true }, 'Zakopan v tla. Po 15 sekundah se strdi in uniči prvega rjavca, ki stopi nanj.',
    '»Potrpljenje. Kalup, ki se mudi, je samo luknja.«'),
  U('trak', 'Brusni trak', '🪚', { ground: true }, 'Leži na tleh in brusi vse, ki gredo čezenj. Rjavci ga ne morejo grizti.',
    '»Granulacija 40. Peeling, ki ga ne pozabiš.«'),
  U('skarje', 'Škarje za pločevino', '✂️', {}, 'Zgrabijo in razrežejo rjavca na sosednjem polju (spredaj ali zadaj), nato 40 sekund počivajo.',
    '»En rez, ena malica, spet en rez.«'),
  U('robot', 'Varilni robot', '🤖', {}, 'Plamen seže tri polja predse in zadene vse v dosegu, tudi za ščitom.',
    '»Vari brez maske. Nima oči, ki bi jih pokvaril.«'),
  U('magnet', 'Magnetni dvigalnik', '🧲', {}, 'Rjavcu v bližini (tudi v sosednji vrsti) sname vedro, čelado, ščit, lestev ali kramp. Ko ni dela, trga kupe odpadkov.',
    '»Aluminija ne prime, zato je pri nas varno.«'),
  U('paleta', 'Visoka paleta', '📦', { wall: true, tall: true }, 'Višji in trši zid. Skakač čezenj ne preskoči in lestev je prekratka.',
    '»Zložena po predpisih. Prvič letos.«'),
  U('kondenzator', 'Kondenzatorska celica', '🔋', { make: true, night: true }, 'Nočna, zastonj: vsakih 15 sekund da majhen ingot (15). Po dveh minutah se izprazni.',
    '»Baterija od viličarja. Samo sposodil sem si jo.«'),
  U('mala', 'Mala stiskalnica', '🔧', { night: true }, 'Nočna varčna različica na baterije: zastonj, a strelja le tri polja daleč.',
    '»Majhna, glasna in vedno pravočasna. Kot moja teta.«'),
].map(u => [u.id, u]));

export const UNIT_IDS = Object.keys(UNITS);
/** Stroj, ki strelja ali žge (šteje kot obramba vrste). */
export const isAttacker = id => !!UNITS[id].shoot || id === 'robot' || id === 'mala';
UNITS.mala.shoot = 'profil';
