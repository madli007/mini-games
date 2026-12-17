/* =====================================================================
   HERODLE — zgodbe ekip (prompt 70). Ena vrstica za vsako ekipo iz logic.TEAMS,
   ki ima v heroes.js vsaj 3 like (test: nobena manj, nobena več).

   { team, emoji, color, story: [2–3 kratki stavki], unsure?: true }
     emoji   grb ekipe (en emoji; ne zastava, ne logotip)
     color   barva grba (obroč in sij; berljiva na temnem in svetlem ozadju)
     story   NAŠE besedilo, skupaj ≤ 280 znakov, v sedanjiku, brez citatov, uradnih sloganov,
             spojlerjev in brez imen članov (test) — zgodba se pokaže šele, ko so odkriti vsi člani
     unsure  besedilo čaka ročni pregled

   Dejstva pod zgodbo (število, univerzum, razpon prvih stripov, MCU, najbolj znan član,
   skupni nasprotnik) se izračunajo iz heroes.js (collection.teamFacts), tu jih ni.
   ===================================================================== */

export const TEAM_STORIES = [
  { team: 'Avengers', emoji: '🛡️', color: '#e53935', story: [
    'Najmočnejši junaki Zemlje se zberejo, ko je nevarnost prevelika za enega samega.',
    'V ekipi so bogovi, vojaki, znanstveniki in nekaj takih, ki še sami ne vedo, kaj so.',
    'Prepirajo se pogosto, v boju pa stojijo z ramo ob rami.'] },
  { team: 'Justice League', emoji: '⚖️', color: '#1e88e5', story: [
    'Zveza največjih junakov sveta DC, ki se sestaja v satelitu nad Zemljo.',
    'Vsak član bi sam rešil mesto, skupaj pa rešujejo cele planete.',
    'Seje so dolge, ker ima skoraj vsak svoje mnenje o tem, kdo je glavni.'] },
  { team: 'X-Men', emoji: '🧬', color: '#5c6bc0', story: [
    'Mutanti, rojeni drugačni, branijo svet, ki se jih pogosto boji.',
    'Učijo se v šoli za nadarjene, trenirajo pa v sobi, ki jih poskuša premagati na vse načine.',
    'Njihova največja moč je, da kljub vsemu ostajajo družina.'] },
  { team: 'Defenders', emoji: '🌃', color: '#ab47bc', story: [
    'Ekipa, ki to v resnici nikoli ni hotela biti.',
    'Zbirajo se samotarji: ulični borci, čarovniki in kozmični potepuhi, ki sodelujejo le, ko res ne gre drugače.',
    'Sestanki so redki, pretepi pa toliko bolj prepričljivi.'] },
  { team: 'Guardians', emoji: '🚀', color: '#fb8c00', story: [
    'Izobčenci, tatovi in plačanci, ki po nesreči postanejo varuhi galaksije.',
    'Imajo vesoljsko ladjo, veliko stare glasbe in še več prepirov.',
    'Kdor dvomi, da so prava družina, naj se najprej pogovori z drevesom.'] },
  { team: 'Thunderbolts', emoji: '⚡', color: '#29b6f6', story: [
    'Nekdanji zlobci, plačanci in vojaki dobijo drugo priložnost — ali vsaj ukaz, naj se lepo obnašajo.',
    'Nihče nikomur zares ne zaupa, delo pa je vseeno treba opraviti.',
    'Odrešitev je mogoča, pot do nje pa zelo vijugasta.'] },
  { team: 'Sinister Six', emoji: '🕸️', color: '#43a047', story: [
    'Zlobci, ki jih druži predvsem en sovražnik: prijazni sosed v pajkovi obleki.',
    'Vsak bi ga najraje premagal sam, zato zavezništvo hitro razpade.',
    'Šteti do šest jim gre veliko bolje kot sodelovanje.'] },
  { team: 'Bratovščina', emoji: '🧲', color: '#e53935', story: [
    'Mutanti, ki menijo, da ljudem ni treba služiti, ampak jih voditi.',
    'Zbira jih vodja z zelo magnetno osebnostjo in še bolj opazno čelado.',
    'Za X-Mene so večni tekmeci, včasih pa nevarno blizu prijateljem.'] },
  { team: 'Suicide Squad', emoji: '💣', color: '#ec407a', story: [
    'Zaporniki dobijo izbiro brez prave izbire: nevarna misija v zameno za krajšo kazen.',
    'Nad njimi bdi neusmiljena šefica z daljincem v roki.',
    'Preživetje ni zagotovljeno, kaos pa vedno.'] },
  { team: 'Eternals', emoji: '🌅', color: '#ffb300', story: [
    'Nesmrtni varuhi, ki jih je na Zemljo davno poslala kozmična sila.',
    'Tisočletja tiho opazujejo človeštvo in se v njegove prepire ne vmešavajo.',
    'Videli so pol zgodovine v živo, povedati pa niso smeli ničesar.'] },
  { team: 'Teen Titans', emoji: '🗼', color: '#7e57c2', story: [
    'Mladi junaki, ki nočejo biti le pomočniki slavnih mentorjev.',
    'Živijo v stolpu v obliki črke T, kjer je hladilnik vedno prazen.',
    'Skupaj se učijo odrasti in hkrati rešiti svet.'] },
  { team: 'Legion of Doom', emoji: '💀', color: '#90a4ae', story: [
    'Zbor največjih zlobcev DC, ki ima sedež sredi mračnega močvirja.',
    'Načrti so veliki, ego še večji, volitve za vodjo pa se vedno končajo s prepirom.',
    'Cilj je preprost: premagati Ligo pravičnosti.'] },
  { team: 'Black Order', emoji: '🪐', color: '#8e24aa', story: [
    'Najzvestejši služabniki norega Titana, ki zanj osvajajo svetove.',
    'Eden bere misli, drugi vihti rezilo, tretja s kopjem nikoli ne zgreši.',
    'Smisla za humor nimajo, smisel za dramatične prihode pa.'] },
  { team: 'Fantastic Four', emoji: '🧪', color: '#1e88e5', story: [
    'Družina raziskovalcev, ki je po poletu v vesolje dobila moči in nikoli več mirnega dne.',
    'Eden se razteza, druga izgine, tretji gori, četrti je iz kamna.',
    'Po vsaki rešitvi sveta se kregajo, kdo bo pospravil laboratorij.'] },
  { team: 'Young Avengers', emoji: '🎒', color: '#26a69a', story: [
    'Najstniki, ki so odraščali ob plakatih velikih junakov, zdaj pa bi bili radi sami na njih.',
    'Nekateri imajo slavne starše, drugi le dober lok ali čarobne besede.',
    'Izkušenj jim manjka, poguma pa ne.'] },
  { team: 'Batova družina', emoji: '🦇', color: '#78909c', story: [
    'Mračni varuh Gothama ne dela sam, čeprav se rad tako pretvarja.',
    'Okrog njega se zbirajo posvojenci, varovanci in učenci, vsak s svojo masko in trmo.',
    'Družinske večerje so redke, v jami pod dvorcem pa je vedno nekdo buden.'] },
  { team: 'Justice Society', emoji: '🎩', color: '#a1887f', story: [
    'Prva prava ekipa junakov, zbrana že v zlati dobi stripov.',
    'Danes v njej skupaj delajo veterani in njihovi nasledniki, ki čuvajo staro izročilo.',
    'Kdor hoče slišati zgodbe iz preteklosti, naj prinese čaj in veliko časa.'] },
  { team: 'Hydra', emoji: '🐙', color: '#e53935', story: [
    'Skrivna organizacija, ki jo je tako težko uničiti kot pošast, po kateri nosi ime.',
    'Desetletja deluje iz senc, v vojskah, vladah in celo v pisarnah zaveznikov.',
    'Njeni načrti so vedno za odtenek preveč veličastni.'] },
  { team: 'X-Force', emoji: '🎯', color: '#f4511e', story: [
    'Udarna enota mutantov, ki opravi delo, za katero so X-Meni preveč vljudni.',
    'Najprej ukrepajo, vprašanja postavljajo kasneje — če sploh.',
    'V ekipi je vedno vsaj en član, ki ne zna utihniti.'] },
  { team: 'Green Lantern Corps', emoji: '💚', color: '#43a047', story: [
    'Medgalaktična policija, ki skrbi za red v vsakem kotičku vesolja.',
    'Člani nosijo prstane, ki iz volje ustvarijo karkoli si zamislijo.',
    'Sprejmejo vsakogar s pravim pogumom, ne glede na to, s katerega planeta prihaja.'] },
];

export const STORY_BY_TEAM = new Map(TEAM_STORIES.map(s => [s.team, s]));
/** Zgodba ekipe ali null. */
export const storyOf = team => STORY_BY_TEAM.get(team) || null;
/** Celotno besedilo zgodbe (en odstavek). */
export const storyText = s => (s?.story || []).join(' ');
