/* =====================================================================
   ALU OBRAMBA — units.js: definicije strojev (ime, opis, lastnosti).
   Številke so v balance.js (B.units); tu je, KAJ stroj je. Nov stroj:
   vrstica tukaj + številke v balance.js + vedenje v sim.js (stepUnit) +
   risba v render/machines.js (+ neobvezno AI slika v art/opisi.js).
   Lastnosti: shoot (strelja po vrsti) · wall · tall (čez ne gre ne skok ne lestev)
   · ground (rjavci ga ne grizejo) · once (se porabi) · make (proizvaja) · night (le nočne hale)
   · base (podloga: 'voda' | 'streha') · wet (stoji v vodi brez podloge) · over (postavi se NA ta stroj)
   · lob (meče po loku) · up (zadene tudi leteče) · flat (ravni strel, na strehi neuporaben) · up2 (nadgradnja iz skladišča)
   · helper (pomožni, ni v Priročniku)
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
  U('ventilator', 'Hladilni ventilator', '❄️', { shoot: 'zrak', up: true }, 'Piha leden zrak: škoduje in rjavca za 8 sekund upočasni na pol hitrosti. Zadene tudi leteče.',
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
  U('robot', 'Varilni robot', '🤖', { flat: true }, 'Plamen seže tri polja predse in zadene vse v dosegu, tudi za ščitom.',
    '»Vari brez maske. Nima oči, ki bi jih pokvaril.«'),
  U('magnet', 'Magnetni dvigalnik', '🧲', {}, 'Rjavcu v bližini (tudi v sosednji vrsti) sname vedro, čelado, ščit, lestev ali kramp. Ko ni dela, trga kupe odpadkov.',
    '»Aluminija ne prime, zato je pri nas varno.«'),
  U('paleta', 'Visoka paleta', '📦', { wall: true, tall: true }, 'Višji in trši zid. Skakač čezenj ne preskoči in lestev je prekratka.',
    '»Zložena po predpisih. Prvič letos.«'),
  U('kondenzator', 'Kondenzatorska celica', '🔋', { make: true, night: true }, 'Nočna, zastonj: vsakih 15 sekund da majhen ingot (15). Po dveh minutah se izprazni.',
    '»Baterija od viličarja. Samo sposodil sem si jo.«'),
  U('mala', 'Mala stiskalnica', '🔧', { night: true }, 'Nočna varčna različica na baterije: zastonj, a strelja le tri polja daleč.',
    '»Majhna, glasna in vedno pravočasna. Kot moja teta.«'),
  // svet 3 Hladilni kanal
  U('splav', 'Plavajoča paleta', '🛟', { base: 'voda' }, 'Podloga za kanal. Postavi jo na vodo, nanjo pa stroj. Rjavci najprej pojedo stroj, potem paleto.',
    '»Štirje sodi, ena paleta, nič dovoljenj.«'),
  U('crpalka', 'Vodna črpalka', '🌀', { once: true, wet: true }, 'Stoji kar v vodi. Prvega rjavca, ki priplava do nje, potegne pod gladino. Enkratna.',
    '»Slišiš srk? To je bil vodja vala.«'),
  U('trojna', 'Trojna stiskalnica', '🔱', { shoot: 'profil', fan: true }, 'Hkrati strelja v svojo in obe sosednji vrsti.',
    '»Trije profili, trije naslovi, ena poštnina.«'),
  U('stolp', 'Hladilni stolp', '🧊', { once: true }, 'Za 4 sekunde zamrzne vse rjavce v hali in pogasi kislinsko kroglo. Enkraten.',
    '»Kdor pusti odprta vrata hladilnice, dela nadure.«'),
  U('odsesovalnik', 'Odsesovalnik', '🌪️', { once: true }, 'Odpihne vse, kar leti, in za 15 sekund razkadi dim. Enkraten.',
    '»Kar gre gor, gre tudi ven.«'),
  // svet 4 Dimna hala
  U('reflektor', 'Reflektor', '🔦', {}, 'Razkrije dim na sosednjih poljih in osvetli skrivače. Ne strelja, samo gleda.',
    '»Vidi vse. Povedal pa ne bo nič.«'),
  U('iskrilnik', 'Iskrilnik', '🌩️', { flat: true, up: true, spark: true }, 'Iskra skoči na rjavca in od njega še na tri sosednje, tudi v drugo vrsto in v zrak.',
    '»Ne dotikaj se. Tudi če prosi.«'),
  U('valj', 'Bodičasti brusni valj', '🦔', { ground: true, over: 'trak' }, 'Postavi ga na brusni trak. Brusi dvakrat močneje in prebode rjasti valjar.',
    '»Trak z manikuro.«'),
  // svet 5 Streha hale
  U('nosilec', 'Nosilec', '🔳', { base: 'streha' }, 'Podloga za streho. Na poševni pločevini stroj brez nosilca ne stoji.',
    '»Štirje vijaki. Trije držijo, četrti je za dušo.«'),
  U('zerjav', 'Mostni žerjav', '🏗️', { lob: 'kos' }, 'Meče kose pločevine v loku. Leti čez grebene in zadene tudi za ščit.',
    '»Meri na oko. Na tvoje oko, stopi stran.«'),
  U('zajemalka', 'Livarska zajemalka', '🥄', { lob: 'talina' }, 'V loku meče staljen aluminij, ki poškropi vse na sosednjih poljih.',
    '»Juha dneva: vroča.«'),
  U('kovicar', 'Kovičar', '📌', { lob: 'kovica', up: true }, 'Meče kovice v loku. Vsaka tretja rjavca za hip pribije na mesto. Poči tudi balon.',
    '»Pok, pok, stoj.«'),
  U('strelovod', 'Strelovod', '⚡', { storm: true }, 'Ujame strele na poljih okoli sebe (3 × 3), da ne zadenejo strojev.',
    '»Služba z najvišjo napetostjo.«'),
  // nadgradnje (skladišče)
  U('stirikratna', 'Štirikratna stiskalnica', '💠', { shoot: 'profil', over: 'dvojna', up2: true }, 'Postavi jo na dvojno stiskalnico. Vsak takt izstreli štiri profile.',
    '»Štiri šobe. Sosedje so že pisali.«'),
  U('velika', 'Velika elektrolizna celica', '🔆', { make: true, over: 'celica', up2: true }, 'Postavi jo na elektrolizno celico. Skuha dvakrat toliko ingotov.',
    '»Dvojni kavni avtomat. Sanje.«'),
  U('ojacan', 'Ojačan blok', '🛡️', { wall: true, over: 'blok', up2: true }, 'Postavi ga na pločevinasti blok, tudi načet. Blok popravi in več kot podvoji, kar zdrži.',
    '»Obliž iz jekla.«'),
  U('krozni', 'Krožni ventilator', '🎡', { shoot: 'zrak', up: true, over: 'ventilator', ring: true, up2: true }, 'Postavi ga na hladilni ventilator. Piha v štiri smeri: naprej, nazaj in v sosednje vrste.',
    '»Prepih na vse strani neba.«'),
  U('ekstruder', 'Ekstruder', '🚀', { shoot: 'palica', pierce: true, over: 'stiskalnica', up2: true }, 'Postavi ga na stiskalnico profilov. Vroča palica prebije vse rjavce v vrsti.',
    '»Ražnjiči po tovarniško.«'),
  U('avtokalup', 'Avtomatski kalup', '♻️', { over: 'kalup', up2: true }, 'Postavi ga na kalup. Po vsaki eksploziji se sam napolni v 30 sekundah.',
    '»Luknja, ki se uči na napakah drugih.«'),
  // koluti (mini-igra Kegljanje)
  U('kolut', 'Aluminijast kolut', '🛞', { helper: true, roll: true }, 'Zakotali se po vrsti in se odbija od rjavcev.', '»Keglji so danes sami prišli.«'),
  U('velkolut', 'Velik kolut', '⚙️', { helper: true, roll: true }, 'Povozi vse v vrsti in se ne odbije.', '»Dve toni. Ne ustavljaj z nogo.«'),
  U('termkolut', 'Termitni kolut', '🧨', { helper: true, roll: true }, 'Ob prvem rjavcu poči na 3 × 3 poljih.', '»Kotali se, dokler se ne.«'),
].map(u => [u.id, u]));

/** Vsi stroji za igralca (brez kolutov iz mini-igre). */
export const UNIT_IDS = Object.keys(UNITS).filter(k => !UNITS[k].helper);
/** Nadgrajeni stroji: odklenejo se z vijaki v skladišču. */
export const UP_IDS = UNIT_IDS.filter(k => UNITS[k].up2);
export const CAMP_IDS = UNIT_IDS.filter(k => !UNITS[k].up2);
/** Stroj, ki strelja ali žge (šteje kot obramba vrste). */
export const isAttacker = id => !!UNITS[id].shoot || !!UNITS[id].lob || !!UNITS[id].spark || id === 'robot' || id === 'mala';
UNITS.mala.shoot = 'profil';
/** Ravni strelci: na strehi zadenejo prvi greben. */
export const isFlat = id => !!UNITS[id].shoot || !!UNITS[id].flat;
