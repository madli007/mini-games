// LANE WARS — missions.js: bitke kampanje »Skozi dobe« kot podatki, preverjanje podatkov (validateMission) in pretvorba v opts za createState.
import { RULES, UNITS, TOWERS, ERAS, BEATS, sec } from './balance.js';
import { PERSONAS, LEVELS } from './ai.js';
import { MAPS, mapOpts, laneName } from './maps.js';
import { FACTIONS } from './factions.js';
import { unitsOf, resolveMods } from './mods.js';

const rule = (stat, change) => ({ target: 'pravila', stat, ...change });
const VSE = ['stolpi', 'elita', 'nalozbe', 'napad'];

/* Poglavje = doba. V igri so vidna samo poglavja, ki imajo svoje bitke v MISSIONS.
   Bitka: id »poglavje-bitka« (peta je šef) · map · era [moja, njegova] · evolve: true dovoli en prehod naprej · foe { persona, level, faction, ai: opts za createAi } ali foe.persona null (samo valovi)
   gold [dodatek k začetnemu zlatu] · mods [[moje], [njegove]] · ban [[…], […]] ('stolpi', 'elita', 'nalozbe', 'napad' ali razred) · units, towers [[moje], [njegove]]
   waves [{ at: sekunda, u, n, lane }] nasprotnikovi valovi · sef { at, u, name, hp %, dmg %, cost, traits } · karavana { at, u, name, hp %, speed, lane }
   goal { t: 'baza' | 'prezivi' | 'pod-casom' | 'ubij' | 'karavana', s: sekund } · stars: dva dodatna pogoja (vrste v ZVEZDICE, campaign.js) · text pred bitko, after po zmagi. Časi so v sekundah.
   Osnovnih številk (balance.js) tu ne spreminjaj; bitko uglasi s temi podatki in ponovi `node tools/lane-wars-tune.mjs --samo kampanja`. */
export const CHAPTERS = [
  { name: 'Kamena doba', sub: 'Stepnjaki prihajajo po sledeh črede.' },
  { name: 'Srednji vek', sub: 'Brodarji pristajajo na vseh bregovih.' },
  { name: 'Doba smodnika', sub: 'Gorjani zapirajo prelaze.' },
  { name: 'Moderna doba', sub: 'Stepnjaki se vračajo na kolesih in gosenicah.' },
  { name: 'Vesoljska doba', sub: 'Vsa tri ljudstva hočejo isto jedro.' },
];

export const MISSIONS = [
  { id: '1-1', name: 'Prva sled', map: 'ena', era: [0, 0], foe: { persona: 'napadalec', level: 'lahko', faction: 'stepnjaki' }, ban: [VSE, VSE],
    mods: [[], [rule('baseHp', { add: 900 }), rule('killGold', { add: 2 })]], goal: { t: 'baza' }, stars: [{ t: 'baza', n: 70 }, { t: 'cas', s: 180 }],
    text: ['Izvidniki Stepnjakov so našli tvojo dolino.', 'Samo tri enote, brez stolpov: pehota premaga oklep, oklep strelca, strelec pa pehoto.'], after: 'Sled vodi proti severu. Tam jih je več.' },
  { id: '1-2', name: 'Želvji zid', map: 'ena', era: [0, 0], foe: { persona: 'zbiralec', level: 'lahko', faction: 'stepnjaki', ai: { only: ['oklep', 'oklep', 'strelec'] } }, ban: [VSE, VSE], mods: [[], [rule('income', { add: -1 }), rule('killGold', { add: 8 })]],
    goal: { t: 'baza' }, stars: [{ t: 'izgube', n: 25 }, { t: 'cas', s: 240 }],
    text: ['Nasprotnik se skriva za želvjimi oklepi, za njimi stoji nekaj pračarjev.', 'Poglej, kaj prihaja, in pošlji protiukrep.'], after: 'Zid je padel, ker si izbral pravo orožje.' },
  { id: '1-3', name: 'Volčja noč', map: 'ena', era: [0, 0], foe: { persona: 'zbiralec', level: 'lahko', faction: 'stepnjaki' }, ban: [['elita', 'nalozbe', 'napad'], VSE], gold: [0, -150], mods: [[], [rule('baseHp', { add: 1500 }), rule('income', { add: -6 })]], towers: [[], ['kamnomet']],
    waves: [{ at: 15, u: 'lovec', n: 2 }, { at: 40, u: 'lovec', n: 3 }, { at: 65, u: 'pracar', n: 3 }, { at: 90, u: 'lovec', n: 5 }, { at: 115, u: 'zelvar', n: 3 }, { at: 121, u: 'pracar', n: 2 }, { at: 142, u: 'lovec', n: 5 }, { at: 148, u: 'pracar', n: 2 }, { at: 174, u: 'zelvar', n: 2 }, { at: 182, u: 'lovec', n: 6 }, { at: 188, u: 'pracar', n: 3 }],
    goal: { t: 'prezivi', s: 210 }, stars: [{ t: 'baza', n: 40 }, { t: 'uboji', n: 32 }],
    text: ['Ponoči pridejo v valovih. Zdrži do zore.', 'Stolp na bazi strelja sam. Prvo mesto je odprto, drugo dokupiš.'], after: 'Zora. V snegu so samo še sledi.' },
  { id: '1-4', name: 'Pot soli', map: 'ena', era: [0, 0], foe: { persona: 'napadalec', level: 'lahko', faction: 'stepnjaki' }, ban: [['nalozbe', 'napad'], ['nalozbe', 'napad', 'elita']], gold: [150, 0], mods: [[], [rule('baseHp', { add: 1500 }), rule('income', { add: 1 })]],
    karavana: { at: 75, u: 'zelvar', name: 'Voz s soljo', hp: 300, speed: 4 },
    goal: { t: 'karavana' }, stars: [{ t: 'elita' }, { t: 'baza', n: 80 }],
    text: ['Ob 1:15 krene voz s soljo. Pripelji ga do nasprotnikove baze.', 'Voz se ne bori in ne ovira tvojih enot. Vedno naj bo nekdo pred njim, na primer mamutji jezdec.'], after: 'Sol je na varnem, vas bo preživela zimo.' },
  { id: '1-5', name: 'Beli mamut', map: 'ena', era: [0, 0], evolve: true, foe: { persona: 'napadalec', level: 'lahko', faction: 'stepnjaki' }, ban: [['nalozbe'], ['nalozbe', 'elita']], mods: [[], [rule('baseHp', { add: 1000 })]],
    sef: { at: 150, u: 'mamut', name: 'Beli mamut', hp: 720, dmg: 185, cost: 300 }, waves: [{ at: 70, u: 'lovec', n: 4 }, { at: 156, u: 'lovec', n: 4 }, { at: 164, u: 'pracar', n: 2 }, { at: 200, u: 'lovec', n: 4 }, { at: 240, u: 'zelvar', n: 3 }],
    goal: { t: 'ubij' }, stars: [{ t: 'baza', n: 40 }, { t: 'cas', s: 200 }],
    text: ['Poglavar Stepnjakov jaha belega mamuta. Pride ob 2:30.', 'Posebni napad je brezplačen, izkušnje pa ti odprejo srednji vek. Prihrani oboje za pravi trenutek.'], after: 'Beli mamut je padel. Stepnjaki se umikajo, začenja se nova doba.' },

  { id: '2-1', name: 'Dva bregova', map: 'dolini', era: [1, 1], foe: { persona: 'napadalec', level: 'lahko', faction: 'brodarji' }, ban: [['nalozbe'], ['nalozbe', 'elita']], gold: [50, 250],
    mods: [[], [rule('baseHp', { add: -500 })]], goal: { t: 'baza' }, stars: [{ t: 'baza', n: 60 }, { t: 'cas', s: 400 }],
    text: ['Brodarji so pristali na obeh bregovih reke. Zdaj braniš dve stezi.', 'Stezo izbereš s tapom nanjo. Ne pošlji vsega na eno stran.'], after: 'Bregova sta tvoja, ladje se umikajo na odprto morje.' },
  { id: '2-2', name: 'Pred plimo', map: 'ena', era: [1, 1], foe: { persona: 'stolpar', level: 'lahko', faction: 'brodarji' }, ban: [['stolpi'], ['napad']], gold: [150, 0], towers: [[], ['strelnica']],
    mods: [[], [rule('baseHp', { add: 1500 }), rule('income', { add: -2 })]], goal: { t: 'pod-casom', s: 270 }, stars: [{ t: 'brez-elite' }, { t: 'izgube', n: 15 }],
    text: ['Utrdba na čeri je dosegljiva samo ob oseki. Voda se vrne ob 4:30.', 'Stolpi streljajo na vse, kar pride blizu. Napadi v skupini, ne posamič.'], after: 'Plima je zalila prazno utrdbo.' },
  { id: '2-3', name: 'Kraljeva skrinja', map: 'bliznjica', era: [1, 1], foe: { persona: 'zbiralec', level: 'lahko', faction: 'brodarji' }, ban: [['nalozbe'], ['nalozbe', 'elita']], gold: [150, 0],
    mods: [[rule('baseHp', { add: 300 })], [rule('baseHp', { add: 15000 }), rule('income', { add: -2 })]], karavana: { at: 90, u: 'scitonosa', name: 'Kraljeva skrinja', hp: 300, speed: 5, lane: 1 },
    goal: { t: 'karavana' }, stars: [{ t: 'izgube', n: 25 }, { t: 'elita' }],
    text: ['Ob 1:30 krene skrinja po spodnji, daljši stezi.', 'Zgornja bližnjica vodi naravnost do tvoje baze. Ne pusti je prazne.'], after: 'Skrinja je na varnem. Kralj ti pošilja zahvalo in dva sodčka medu.' },
  { id: '2-4', name: 'Dolga noč na obzidju', map: 'ena', era: [1, 1], foe: { persona: null, faction: 'brodarji' }, ban: [['nalozbe']], gold: [50, 0],
    mods: [[], [rule('baseHp', { add: 20000 })]], waves: [{ at: 15, u: 'mecevalec', n: 3 }, { at: 40, u: 'harpunar', n: 3 }, { at: 65, u: 'scitonosa', n: 3 }, { at: 90, u: 'mecevalec', n: 6 }, { at: 96, u: 'harpunar', n: 3 }, { at: 125, u: 'vitez', n: 2 }, { at: 155, u: 'scitonosa', n: 6 }, { at: 162, u: 'harpunar', n: 4 }, { at: 195, u: 'mecevalec', n: 10 }, { at: 225, u: 'vitez', n: 4 }, { at: 231, u: 'harpunar', n: 5 }],
    goal: { t: 'prezivi', s: 260 }, stars: [{ t: 'baza', n: 50 }, { t: 'uboji', n: 44 }],
    text: ['Brodarji napadajo v valovih, vsak je sestavljen drugače.', 'Med valovi je mir. Porabi ga za stolp in pravi protiukrep.'], after: 'Obzidje stoji. V jarku plava kup polomljenih vesel.' },
  { id: '2-5', name: 'Železni kapitan', map: 'ena', era: [1, 1], evolve: true, foe: { persona: 'napadalec', level: 'lahko', faction: 'brodarji' }, ban: [['nalozbe'], ['nalozbe', 'elita']], gold: [100, 0],
    mods: [[rule('baseHp', { add: 500 })], [rule('baseHp', { add: 15000 }), rule('income', { add: -1 })]], sef: { at: 150, u: 'vitez', name: 'Železni kapitan', hp: 640, dmg: 180, cost: 320 }, waves: [{ at: 80, u: 'mecevalec', n: 4 }, { at: 156, u: 'harpunar', n: 3 }, { at: 200, u: 'mecevalec', n: 4 }, { at: 240, u: 'scitonosa', n: 3 }],
    goal: { t: 'ubij' }, stars: [{ t: 'baza', n: 50 }, { t: 'cas', s: 210 }],
    text: ['Kapitan Brodarjev prijezdi ob 2:30, ves v železu.', 'Dohiti ga s pehoto in vrelim oljem ali pa do takrat odpri dobo smodnika.'], after: 'Železni kapitan je padel s konja. Na obzorju se kadi iz prvih topov.' },

  { id: '3-1', name: 'Rudarska straža', map: 'ena', era: [2, 2], foe: { persona: 'zbiralec', level: 'lahko', faction: 'gorjani', ai: { only: ['oklep', 'strelec', 'oklep'] } }, ban: [['stolpi', 'nalozbe'], ['stolpi', 'nalozbe', 'elita']], gold: [50, 0],
    mods: [[rule('baseHp', { add: 800 })], [rule('baseHp', { add: 500 }), rule('income', { add: 2 })]], goal: { t: 'baza' }, stars: [{ t: 'izgube', n: 36 }, { t: 'cas', s: 330 }],
    text: ['Gorjani branijo vhod v rudnik. Rudarji zdravijo vsakega, ki stoji ob njih.', 'Rane se jim celijo, zato udari močno in na eno mesto.'], after: 'Rudnik je odprt. V njem je dovolj solitra za celo vojsko.' },
  { id: '3-2', name: 'Baterija na griču', map: 'ena', era: [2, 2], foe: { persona: 'stolpar', level: 'lahko', faction: 'gorjani' }, ban: [['stolpi', 'nalozbe'], ['nalozbe', 'elita']], gold: [550, 0], towers: [[], ['musketni']],
    mods: [[rule('baseHp', { add: 800 })], [rule('baseHp', { add: 2100 }), rule('income', { add: -4 })]], goal: { t: 'pod-casom', s: 300 }, stars: [{ t: 'elita' }, { t: 'izgube', n: 14 }],
    text: ['Podri utrdbo na griču pred 5:00.', 'Zlata imaš dovolj za poljski top. Strelja daleč, a potrebuje nekoga pred sabo.'], after: 'Grič je utihnil. Top ostane na njem, obrnjen na drugo stran.' },
  { id: '3-3', name: 'Vozovi s smodnikom', map: 'dolini', era: [2, 2], foe: { persona: 'napadalec', level: 'lahko', faction: 'gorjani' }, ban: [['nalozbe'], ['nalozbe', 'elita']], gold: [200, 0],
    mods: [[rule('baseHp', { add: 1000 })], [rule('baseHp', { add: 15000 }), rule('income', { add: -1 })]], karavana: { at: 75, u: 'grenadir', name: 'Voz s smodnikom', hp: 260, speed: 5, lane: 0 },
    goal: { t: 'karavana' }, stars: [{ t: 'izgube', n: 18 }, { t: 'elita' }],
    text: ['Voz krene ob 1:15 po zgornji stezi.', 'Kdor pazi samo na voz, izgubi bazo po spodnji.'], after: 'Voz je prispel cel. Nihče ob njem ni smel kaditi.' },
  { id: '3-4', name: 'Trije prelazi', map: 'prelazi', era: [2, 2], foe: { persona: 'napadalec', level: 'lahko', faction: 'gorjani' }, ban: [[], ['elita']], gold: [50, 250],
    mods: [[rule('baseHp', { add: 1500 })], [rule('baseHp', { add: 1000 }), rule('income', { add: -1 })]], goal: { t: 'baza' }, stars: [{ t: 'baza', n: 60 }, { t: 'cas', s: 400 }],
    text: ['Čez gore vodijo tri poti, na srednji zastava prinaša zlato.', 'Vseh treh ne moreš držati enako močno. Izberi, kje boš prebil.'], after: 'Prelazi so odprti in pot v dolino je prosta.' },
  { id: '3-5', name: 'Gromovnik', map: 'ena', era: [2, 2], evolve: true, foe: { persona: 'napadalec', level: 'lahko', faction: 'gorjani' }, ban: [['nalozbe'], ['nalozbe', 'elita']], gold: [100, 0],
    mods: [[rule('baseHp', { add: 1000 })], [rule('baseHp', { add: 15000 })]], sef: { at: 150, u: 'top', name: 'Gromovnik', hp: 700, dmg: 160, cost: 400 }, waves: [{ at: 80, u: 'sabljac', n: 4 }, { at: 144, u: 'rudar', n: 2 }, { at: 200, u: 'sabljac', n: 4 }, { at: 240, u: 'rudar', n: 3 }],
    goal: { t: 'ubij' }, stars: [{ t: 'baza', n: 50 }, { t: 'cas', s: 210 }],
    text: ['Največji top Gorjanov pride ob 2:30 in strelja od daleč, vsak strel zadene celo skupino.', 'Oklep prenese največ in premaga strelce. Približaj se mu, preden te razstreli.'], after: 'Gromovnik je utihnil. Iz njegovega brona bodo zvonovi.' },

  { id: '4-1', name: 'Cestna zapora', map: 'ena', era: [3, 3], foe: { persona: null, faction: 'stepnjaki' }, ban: [['nalozbe', 'elita']],
    mods: [[rule('baseHp', { add: 1000 })], [rule('baseHp', { add: 30000 })]], waves: [{ at: 15, u: 'motorist', n: 3 }, { at: 40, u: 'motorist', n: 4 }, { at: 65, u: 'ostrostrelec', n: 3 }, { at: 90, u: 'vozilo', n: 4 }, { at: 120, u: 'motorist', n: 7 }, { at: 126, u: 'ostrostrelec', n: 3 }, { at: 160, u: 'vozilo', n: 5 }, { at: 190, u: 'motorist', n: 10 }, { at: 220, u: 'tank', n: 3 }, { at: 226, u: 'ostrostrelec', n: 4 }],
    goal: { t: 'prezivi', s: 250 }, stars: [{ t: 'baza', n: 50 }, { t: 'uboji', n: 40 }],
    text: ['Motoristi Stepnjakov pridejo hitro in v tropih. Zdrži do prihoda okrepitev.', 'Ostrostrelci ustavijo trop, a proti vozilom ne pomagajo.'], after: 'Okrepitve so tu. Cesta je polna praznih čelad.' },
  { id: '4-2', name: 'Jeklena pest', map: 'ena', era: [3, 3], foe: { persona: 'zbiralec', level: 'lahko', faction: 'stepnjaki' }, ban: [['stolpi', 'nalozbe'], ['nalozbe', 'elita']], gold: [600, 0],
    mods: [[rule('baseHp', { add: 1500 })], [rule('baseHp', { add: 9000 }), rule('income', { add: 4 })]], goal: { t: 'baza' }, stars: [{ t: 'elita' }, { t: 'izgube', n: 12 }],
    text: ['Nasprotnik šele zbira vojsko, ti pa imaš poln zakladnik.', 'Pošlji tank na čelo kolone in za njim vse drugo.'], after: 'Pest je udarila skozi. Za njo ostane samo ravna cesta.' },
  { id: '4-3', name: 'Radijski molk', map: 'dolini', era: [3, 3], foe: { persona: 'napadalec', level: 'lahko', faction: 'stepnjaki' }, ban: [['stolpi', 'napad'], ['stolpi', 'napad', 'elita']], gold: [150, 150],
    mods: [[rule('baseHp', { add: 2500 })], [rule('baseHp', { add: 7000 }), rule('income', { add: 1 })]], goal: { t: 'baza' }, stars: [{ t: 'brez-elite' }, { t: 'izgube', n: 16 }],
    text: ['Zveze so pretrgane: brez topništva in brez stolpov, na dveh stezah.', 'Tu odloča samo, koga pošlješ kam.'], after: 'Zveza je spet vzpostavljena. Prvo sporočilo: zmaga.' },
  { id: '4-4', name: 'Sanitetni konvoj', map: 'bliznjica', era: [3, 3], foe: { persona: 'zbiralec', level: 'lahko', faction: 'stepnjaki' }, ban: [['nalozbe'], ['nalozbe', 'elita']], gold: [200, 0],
    mods: [[rule('baseHp', { add: 2000 })], [rule('baseHp', { add: 20000 })]], karavana: { at: 100, u: 'vozilo', name: 'Sanitetno vozilo', hp: 250, speed: 4, lane: 0 },
    goal: { t: 'karavana' }, stars: [{ t: 'izgube', n: 18 }, { t: 'elita' }],
    text: ['Sanitetno vozilo krene ob 1:40 po zgornji bližnjici.', 'Do takrat jo očisti. Pred nasprotnikom se vozilo ustavi in postane tarča.'], after: 'Vsi ranjenci so na varnem.' },
  { id: '4-5', name: 'Jekleni kan', map: 'ena', era: [3, 3], evolve: true, foe: { persona: 'napadalec', level: 'lahko', faction: 'stepnjaki' }, ban: [['nalozbe'], ['nalozbe', 'elita']], gold: [150, 0],
    mods: [[rule('baseHp', { add: 2000 })], [rule('baseHp', { add: 20000 })]], sef: { at: 150, u: 'tank', name: 'Jekleni kan', hp: 600, dmg: 135, cost: 450 }, waves: [{ at: 80, u: 'motorist', n: 4 }, { at: 156, u: 'ostrostrelec', n: 3 }, { at: 200, u: 'motorist', n: 4 }, { at: 240, u: 'vozilo', n: 3 }],
    goal: { t: 'ubij' }, stars: [{ t: 'baza', n: 50 }, { t: 'cas', s: 210 }],
    text: ['Vodja Stepnjakov je mamuta zamenjal za tank. Pride ob 2:30.', 'Pehota ga premaga, če je dovolj številčna. Topniški napad prihrani za njegovo spremstvo.'], after: 'Kan je izstopil in odšel peš. Nebo nad stepo žari v čudni barvi.' },

  { id: '5-1', name: 'Prestrezanje', map: 'bliznjica', era: [4, 4], foe: { persona: 'zbiralec', level: 'lahko', faction: 'brodarji' }, ban: [['nalozbe'], ['nalozbe', 'elita']], gold: [250, 0],
    mods: [[rule('baseHp', { add: 3000 })], [rule('baseHp', { add: 14000 }), rule('income', { add: 2 })]], goal: { t: 'pod-casom', s: 240 }, stars: [{ t: 'izgube', n: 10 }, { t: 'elita' }],
    text: ['Brodarji polnijo motorje. Ob 4:00 vzletijo z ukradenim jedrom.', 'Po bližnjici si prej pri njih, zastava spodaj pa te plača.'], after: 'Ladja je ostala na ploščadi, jedro je tvoje.' },
  { id: '5-2', name: 'Kristalni zid', map: 'ena', era: [4, 4], foe: { persona: 'zbiralec', level: 'lahko', faction: 'gorjani', ai: { only: ['oklep', 'strelec'] } }, ban: [['stolpi', 'nalozbe'], ['nalozbe', 'elita']], gold: [300, 0],
    mods: [[rule('baseHp', { add: 3000 })], [rule('baseHp', { add: 6300 })]], goal: { t: 'baza' }, stars: [{ t: 'izgube', n: 9 }, { t: 'elita' }],
    text: ['Kristalni golemi Gorjanov se med bojem popravljajo.', 'Droidi jih razbijejo, laserski strelci za njimi pa razbijejo droide. Kaj pošlješ prvo?'], after: 'Zid je razpadel v lesketajoč prah.' },
  { id: '5-3', name: 'Zadnja karantena', map: 'dolini', era: [4, 4], foe: { persona: null, faction: 'stepnjaki' }, ban: [['nalozbe']], gold: [100, 0],
    mods: [[rule('baseHp', { add: 2500 }), rule('income', { add: 1 })], [rule('baseHp', { add: 60000 })]], waves: [{ at: 15, u: 'kiborg', n: 3 }, { at: 35, u: 'kiborg', n: 3, lane: 1 }, { at: 60, u: 'laser', n: 3 }, { at: 80, u: 'plazma', n: 3, lane: 1 }, { at: 105, u: 'kiborg', n: 5 }, { at: 111, u: 'laser', n: 3, lane: 1 }, { at: 140, u: 'plazma', n: 3 }, { at: 150, u: 'kiborg', n: 6, lane: 1 }, { at: 185, u: 'mech', n: 2 }, { at: 195, u: 'laser', n: 4, lane: 1 }, { at: 220, u: 'kiborg', n: 9 }, { at: 226, u: 'plazma', n: 4, lane: 1 }],
    goal: { t: 'prezivi', s: 255 }, stars: [{ t: 'baza', n: 40 }, { t: 'uboji', n: 43 }],
    text: ['Kiborgi Stepnjakov prihajajo po obeh stezah. Ranjeni so še nevarnejši.', 'Val napove pasica. Poglej, po kateri stezi pride.'], after: 'Karantena je zdržala. Ostal je samo še izvor motnje.' },
  { id: '5-4', name: 'Jedro časa', map: 'prelazi', era: [4, 4], foe: { persona: 'napadalec', level: 'lahko', faction: 'brodarji' }, ban: [['nalozbe'], ['nalozbe', 'elita']], gold: [250, 0],
    mods: [[rule('baseHp', { add: 3000 })], [rule('baseHp', { add: 30000 }), rule('income', { add: 3 })]], karavana: { at: 90, u: 'plazma', name: 'Jedro časa', hp: 260, speed: 5, lane: 1 },
    goal: { t: 'karavana' }, stars: [{ t: 'izgube', n: 16 }, { t: 'elita' }],
    text: ['Jedro mora čez srednji prelaz. Krene ob 1:30.', 'Tri steze, en tovor: srednjo očisti, stranski samo zadržuj.'], after: 'Jedro je na mestu. Vrata skozi dobe se odpirajo.' },
  { id: '5-5', name: 'Varuh dob', map: 'ena', era: [4, 4], foe: { persona: 'napadalec', level: 'lahko', faction: 'gorjani' }, ban: [['nalozbe'], ['nalozbe', 'elita']], gold: [250, 0],
    mods: [[rule('baseHp', { add: 4000 })], [rule('baseHp', { add: 30000 })]], sef: { at: 150, u: 'mech', name: 'Varuh dob', hp: 600, dmg: 150, cost: 500 }, waves: [{ at: 80, u: 'droid', n: 5 }, { at: 156, u: 'laser', n: 3 }, { at: 200, u: 'droid', n: 6 }, { at: 240, u: 'golem', n: 2 }],
    goal: { t: 'ubij' }, stars: [{ t: 'baza', n: 50 }, { t: 'cas', s: 215 }],
    text: ['Gorjani so zbudili stroj, ki čuva prehod med dobami. Pride ob 2:30.', 'Vse, kar si se naučil: beri vojsko, drži čelo in žarek prihrani zanj.'], after: 'Varuh je sklonil glavo. Tvoja sled zdaj vodi skozi vse dobe.' },
];
export const missionOf = (id) => MISSIONS.find((m) => m.id === id) || null;
export const chapterOf = (m) => +m.id[0] - 1;
export const isBoss = (m) => m.id.endsWith('-5');

/** Pomoč »Lažje«: več zlata ob začetku in med bojem ter trdnejša baza. */
export const EASY = [rule('startGold', { add: 250 }), rule('income', { add: 2 }), rule('baseHp', { mul: 250 })];
/** Pri cilju »pod časom« trdnejša baza ne pomaga, zato »Lažje« doda še čas (sekund). */
export const EASY_TIME = 60;

/** opts za createState. faction = ljudstvo igralca ali null, easy = pomoč »Lažje«, tech = spremembe drevesa igralca (tech.js → modsOf). */
export function missionOpts(m, { seed = 1, faction = null, easy = false, tech = [] } = {}) {
  const extra = [0, 1].map((i) => [...(m.gold?.[i] ? [rule('startGold', { add: m.gold[i] })] : []), ...(m.mods?.[i] || []), ...(easy && !i ? EASY : [])]);
  const pair = [faction, m.foe.faction || null], lane = (o) => ({ ...o, lane: o.lane || 0 });
  const own = ({ at, ...o }, side) => ({ ...lane(o), t: sec(at), side });
  return mapOpts(m.map, {
    seed, eras: m.era, maxEra: m.era.map((e) => e + (m.evolve ? 1 : 0)), mods: extra, ban: m.ban, units: m.units, towers: m.towers,
    ...(pair.some(Boolean) && { factions: pair }), ...(tech.length && { tech: [tech, []] }), ...(m.waves && { waves: m.waves.map((w) => own(w, 1)) }),
    ...(m.sef && { sef: own(m.sef, 1) }), ...(m.karavana && { karavana: own(m.karavana, 0) }),
    goals: [{ t: m.goal.t, ...(m.goal.s && { until: sec(m.goal.s + (easy && m.goal.t === 'pod-casom' ? EASY_TIME : 0)) }) }],
  });
}

const GOALS = { baza: 0, prezivi: 1, 'pod-casom': 1, ubij: 0, karavana: 0 }, STARS = { baza: 'n', cas: 's', izgube: 'n', uboji: 'n', elita: '', 'brez-stolpa': '', 'brez-elite': '', 'brez-napada': '', 'brez-nalozb': '' };
const BANS = [...VSE, ...Object.keys(BEATS)];
/** Napake v podatkih bitke (prazen seznam = v redu). */
export function validateMission(m) {
  const bad = [], need = (c, s) => { if (!c) bad.push(`${m.id}: ${s}`); };
  need(/^[1-5]-[1-5]$/.test(m.id), 'id'); need(m.name && m.text?.length >= 2 && m.text.length <= 3 && m.after, 'besedilo'); need(MAPS[m.map], 'zemljevid');
  if (bad.length) return bad;
  const n = MAPS[m.map].lanes.length, onLane = (o) => Number.isInteger(o.lane || 0) && (o.lane || 0) >= 0 && (o.lane || 0) < n, max = m.era.map((e) => e + (m.evolve ? 1 : 0)), end = RULES.end / sec(1);
  need(m.era.length === 2 && m.era.every((e, i) => ERAS[e] && ERAS[max[i]]) && m.era[0] === chapterOf(m), 'doba');
  need(m.foe && (m.foe.persona === null || (PERSONAS[m.foe.persona] && LEVELS[m.foe.level])) && (!m.foe.faction || FACTIONS[m.foe.faction]), 'nasprotnik'); need(m.foe.persona || m.waves?.length, 'nasprotnik brez AI potrebuje valove');
  need(m.goal && m.goal.t in GOALS && (!GOALS[m.goal.t] || (m.goal.s > 0 && m.goal.s <= end)), 'cilj'); need((m.goal.t === 'ubij') === !!m.sef, 'šef samo pri cilju ubij'); need((m.goal.t === 'karavana') === !!m.karavana, 'karavana samo pri svojem cilju');
  need(m.stars?.length === 2 && m.stars[0].t !== m.stars[1].t && m.stars.every((s) => s.t in STARS && (!STARS[s.t] || s[STARS[s.t]] > 0)), 'zvezdici');
  const has = (t) => m.stars.some((s) => s.t === t); need(!(has('cas') && m.goal.t === 'prezivi'), 'čas pri preživetju nima pomena');
  for (const [i, b] of (m.ban || []).entries()) need(b.every((x) => BANS.includes(x)), 'prepoved ' + i);
  need(!(has('elita') && m.ban?.[0].includes('elita')), 'zvezdica za prepovedano elito'); need(!(has('brez-stolpa') && m.ban?.[0].includes('stolpi')) && !(has('brez-elite') && m.ban?.[0].includes('elita')) && !(has('brez-napada') && m.ban?.[0].includes('napad')) && !(has('brez-nalozb') && m.ban?.[0].includes('nalozbe')), 'zvezdica je zastonj');
  const known = (u, side) => UNITS[u] && (!UNITS[u].faction || (side ? UNITS[u].faction === m.foe.faction : false));
  for (const w of m.waves || []) need(known(w.u, 1) && w.at >= 0 && w.at < end && w.n >= 1 && w.n <= 12 && onLane(w), 'val ' + w.u + ' ' + w.at);
  if (m.foe.faction) for (const w of m.waves || []) if (UNITS[w.u]) need(unitsOf({ faction: m.foe.faction }, UNITS[w.u].era).includes(w.u), `val ${w.u}: ljudstvo ima na tem mestu svojo enoto`);
  for (const [o, side] of [[m.sef, 1], [m.karavana, 0]]) if (o) need(known(o.u, side) && o.at >= 0 && o.at < end && o.name && onLane(o), side ? 'šef' : 'karavana');
  for (const i of [0, 1]) { for (const a of m.units?.[i] || []) need(known(a.u, i) && onLane(a) && (a.x || 0) >= 0 && (a.x || 0) < MAPS[m.map].lanes[a.lane || 0], 'začetna enota ' + a.u); need((m.towers?.[i] || []).length <= RULES.slotCost.length && (m.towers?.[i] || []).every((k) => TOWERS[k]), 'začetni stolpi'); }
  try { for (const i of [0, 1]) resolveMods(m.mods?.[i] || [], i ? m.foe.faction || null : null); } catch (e) { need(false, e.message); }
  return bad;
}

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** Cilj bitke v enem stavku. */
export const goalText = (m) => ({ baza: () => 'Podri nasprotnikovo bazo.', prezivi: () => `Baza naj stoji do ${mmss(m.goal.s)}.`, 'pod-casom': () => `Podri nasprotnikovo bazo pred ${mmss(m.goal.s)}.`, ubij: () => `Premagaj: ${m.sef.name} (pride ob ${mmss(m.sef.at)}).`, karavana: () => `Pripelji čez stezo: ${m.karavana.name.toLowerCase()} (krene ob ${mmss(m.karavana.at)}).` })[m.goal.t]();
const WHAT = { stolpi: 'stolpi', elita: 'elita', nalozbe: 'naložbe', napad: 'posebni napad', pehota: 'pehota', strelec: 'strelci', oklep: 'oklep' };
/** Kaj je igralcu v tej bitki zaprto. */
export const banText = (m) => (m.ban?.[0] || []).map((b) => WHAT[b]).join(', ');
export { mmss, laneName };
