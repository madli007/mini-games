/* =====================================================================
   ARKANA — zgodbe kart in rodov iz slovenskega izročila (samo podatki; pravila odklepa: cards/zgodbe-pravila.js).
   { id, naslov, motiv, kraj?, besedilo } — id karte (super, ultra, kampanja, Kurentov plesalec) ali 'rod-…' z rod: ime rodu.
   Besedila so NAŠA, napisana po motivih ljudskega izročila (ne prepis knjig in zbirk); motiv pove, od kod je snov.
   Kjer je lik izmišljen za Arkano, to piše v motivu. Odstavka ločuje prazna vrstica. Zgodba ne omenja pravil igre.
   Slike: art/zgodbe/ (opisi prizorov art/zgodbe.js); brez slike se pokaže povečana ilustracija karte.
   ===================================================================== */
const z = (id, naslov, motiv, kraj, besedilo) => ({ id, naslov, motiv, ...(kraj ? { kraj } : {}), besedilo });
const r = (id, rod, karta, naslov, motiv, besedilo) => ({ id, rod, karta, naslov, motiv, besedilo });

export const ZGODBE_KART = [
  /* ---------------------------------------------------------------- Ogenj */
  z('kurentov-plesalec', 'Kurent in debela zima', 'pustno izročilo o kurentih', 'Ptujsko polje',
    `Nekoč je zima na Ptujskem polju sedla na strehe in se ni hotela več premakniti. Sneg je segal do oken, drv je zmanjkovalo in otroci so pozabili, kakšne barve je trava.

Tedaj je mlad kmet obrnil kožuh navzven, si opasal pet kravjih zvoncev in si nadel masko z dolgim rdečim jezikom. Skakal je od hiše do hiše in zvonil tako divje, da so se tresle sveče. Pridružil se mu je sosed, nato še deset drugih. Zima si je mašila ušesa, a hrupa ni bilo konca, zato je pobrala svoj plašč in odšla čez Dravo. Odtlej kurenti pridejo vsako leto, da je ne bi zamikalo ostati.`),
  z('kresnik', 'Kresnik in ukradeno sonce', 'pripovedi o Kresniku, junaku sonca in kresa', '',
    `Kresnik se je rodil z zlatimi lasmi in že kot deček je znal poklicati oblak. Ko je dorasel, je kača iz globine zemlje ukradla poletje in ga zaklenila v votlo goro.

Polja so posivela in pšenica se ni upala pognati. Kresnik je osedlal belega konja, vzel sulico iz bliska in potrkal na goro. Tri dni sta se borila in tri dni je grmelo, čeprav je bilo nebo prazno. Ko je gora počila, je sonce skočilo ven kot žrebe iz hleva. Ljudje so mu na hribih prižgali ognje, da bi našlo pot. Prižigajo jih še danes, vsako leto na najkrajšo noč.`),
  z('zmaj-smarne-gore', 'Zmaj, ki greje goro', 'pripovedke o zmaju v votli gori', 'Šmarna gora',
    `Pod Šmarno goro spi zmaj, tako velik, da mu gora služi za odejo. Ljudje so to vedeli, ker je na nekem mestu sneg vedno skopnel prvi.

Najbolj so se bali, da bi se obrnil na drugi bok. Tedaj bi se gora razpočila in voda iz njenega trebuha bi zalila vso ravnino do Ljubljane. Zato so na vrhu zvonili tiho in zmerno, da zmaja ne bi zbudili. Nekega dne se je po pobočju vzpenjala deklica in mu skozi razpoko zapela uspavanko. Globoko spodaj je nekaj zadovoljno zabrundalo in trava je tisto pomlad ozelenela teden dni prej.`),
  z('lintvern', 'Lintvernov mladič', 'izročilo o izviru Lintvern in zapis o zmajevem mladiču pri Vrhniki', 'Vrhnika',
    `Pri Vrhniki je izvir, ki ne teče kot drugi. Zdaj je miren, zdaj pa nenadoma bruhne vodo, kot bi kdo globoko v hribu pljusnil z repom.

Domačini so vedeli, kdo je to: Lintvern, stari zmaj, ki se obrača v svoji jami. Po močnem dežju je voda nekoč naplavila drobno bitje, bledo kot sveča in dolgo komaj za ped. »Zmajev mladič!« so zavpili in ga odnesli pokazat učenim gospodom. Šele veliko pozneje so ljudje spoznali, da je bila to človeška ribica. Pri izviru pa še vedno govorijo tiho, kajti mladič je morda res imel mamo.`),
  z('zeleni-lovec', 'Zeleni lovec', 'pripovedka o Zlatorogu, lik skušnjavca', 'Trenta',
    `V gorah nad Trento je hodil lovec v zelenem plašču, ki ni nikoli pustil sledi v snegu. Poznal je vsako stezo in v očeh vsakega človeka je znal prebrati, česa si želi.

Nekega večera je sedel k ognju mladega lovca, ki je izgubil ljubezen zaradi bogatega tujca. »En sam zlati rog odpre vse zaklade Bogatina,« mu je šepnil. »Bela žival gor na polici te že čaka.« Mladenič je vzel puško, čeprav mu je srce govorilo drugače. Ko je v gori odjeknil strel, se je zeleni lovec nasmehnil in ugasnil kot iskra. Od takrat gorski ljudje vedo, da se nasvetu, ki preveč obljublja, reče lahko noč.`),
  z('ognjeni-mejas', 'Kam naj ga dam?', 'pripovedi o ognjenih možeh in premaknjenih mejnikih', '',
    `Živel je kmet, ki je vsako jesen ponoči premaknil mejnik za en sam korak. Sosed ni opazil ničesar, njiva pa je rasla in rasla.

Po smrti kmet ni našel miru. Ponoči je kot plamen hodil ob meji, na rami nosil žareč kamen in tarnal: »Kam naj ga dam?« Ljudje so bežali in zapirali polkna. Nekoč pa je mimo prišel pastirček, ki je bil prezaspan, da bi se bal. »Tja, kjer si ga vzel, kam pa drugam!« je zagodrnjal. Plamen je obstal, se globoko priklonil in odložil kamen na staro mesto. Drugo jutro je bila meja ravna in noč je bila spet samo noč.`),
  z('kresna-noc', 'Praprotno seme', 'verovanja o kresni noči in praprotnem semenu', '',
    `Na kresno noč praprot za en sam trenutek zacveti in takoj odvrže seme. Komur pade v čevelj, ta do jutra razume živali.

Hlapec Jurij o tem ni vedel ničesar, ko je šel po bližnjici čez gozd h kresu. Doma je potem legel v hlev in slišal, kako se pogovarjata vola. »Jutri bo gospodar oral, pa je plug počen,« je rekel prvi. »Dober človek je, škoda bi ga bilo,« je zavzdihnil drugi. Zjutraj je Jurij popravil plug, še preden je kdo opazil razpoko. Vola sta ga pogledala, on pa se je sezul, stresel čevelj in slišal samo še mukanje. Odtlej jima je vsako jutro prvi voščil dober dan.`),
  z('zmajcek-iz-sote', 'Zmajček v šotni peči', 'izmišljeno za Arkano po barjanskih zmajih in rezanju šote', 'Ljubljansko barje',
    `Rezalec šote je na Barju izkopal kepo, ki je bila toplejša od drugih. Odnesel jo je domov in jo položil k peči, da bi se posušila.

Ponoči je kepa kihnila. Iz nje je zlezel zmajček, rjav kot zemlja, se pretegnil in zlezel naravnost v peč. Družina se je najprej prestrašila, potem pa ugotovila, da je v hiši prvič po letih zares toplo. Zmajček je pojedel poleno na dan in spal na žerjavici. Ko je spomladi začel riti po vrtu, ga je rezalec odnesel nazaj na Barje. Vsako zimo pa pred hišo najdejo kup suhe šote, lepo zložene in še malo tople.`),
  z('coprniski-kotel', 'Čez grm in skozi grm', 'pripovedi o radovednežu in čarovniški maži', 'Slivnica',
    `Hlapec je skozi ključavnico opazoval gospodinjo, ki je ponoči kuhala v velikem kotlu. Vrgla je vanj devet zeli, se namazala z mažo in rekla: »Čez grm in čez trn!« Že je sedela na metli in odletela skozi dimnik.

Hlapcu ni dalo miru. Tudi on se je namazal, a besed si ni dobro zapomnil. »Skozi grm in skozi trn!« je zavpil. Metla ga je res ponesla, toda naravnost skozi vsako živo mejo med domom in Slivnico. Na vrh je prišel raztrgan kot strašilo in coprnice so se tako smejale, da so pozabile na jezo. Domov je šel peš in odtlej ni pokukal niti v lonec z juho.`),

  /* ---------------------------------------------------------------- Voda */
  z('povodni-moz', 'Ples pod staro lipo', 'pripovedka o povodnem možu in Urški, znana iz Valvasorja in Prešernove balade', 'Ljubljana',
    `Neke nedelje so na Starem trgu v Ljubljani pod lipo igrali godci. Najlepša med plesalkami je bila Urška, ki je vsakega plesalca zavrnila, ker noben ni bil dovolj imeniten.

Tedaj je k mizi stopil neznanec v zelenem, z biseri na suknji in z mrzlimi rokami. Plesala sta tako hitro, da jima drugi niso mogli slediti. Nihče ni opazil, da njegova suknja ves čas kaplja. Vrtela sta se po trgu, po ulici in po bregu, dokler ju ni objela Ljubljanica. Na gladini je ostalo le nekaj krogov. Ob tihih večerih ribiči še slišijo godbo izpod vode in tedaj raje poberejo mreže.`),
  z('barjanski-zmaj', 'Zmaj in Argonavti', 'mit o Argonavtih, ki ga izročilo povezuje z Ljubljanico in Barjem', 'Ljubljansko barje',
    `Daleč od morja, kjer se reka izgublja v trstičju, je nekoč priplula ladja s petdesetimi junaki. Vodil jih je Jazon, na krovu pa je bilo skrito zlato runo.

Čakali so, da mine zima, in ladjo pripravljali za pot čez hribe. Iz megle se je dvignil zmaj, star kot voda sama. Nekateri pravijo, da ga je Jazon premagal, drugi, da sta se do jutra samo gledala in se nato vsak zase umaknila. Junaki so ladjo razstavili in jo na ramenih odnesli proti morju. Zmaj je ostal. Zdaj stoji na ljubljanskem grbu in se dela, da je bilo vse skupaj njegova zamisel.`),
  z('gospodar-jezera', 'Jezero, ki pride in gre', 'izročilo in stari opisi presihajočega Cerkniškega jezera', 'Cerkniško jezero',
    `Pod Cerkniškim poljem živi gospodar, ki ima ključe vseh požiralnikov. Ko jeseni odklene, se voda dvigne iz lukenj in čez noč je tam jezero.

Kmetje so se nekoč pritožili, da jim je vzel travnik. Ribiči so se pritožili, da jim poleti vzame ribe. Gospodar je poslušal oboje in si gladil brado iz trstja. »Potem naj bo za vsakega pol leta,« je odločil. Odtlej na istem kraju spomladi veslajo, poleti kosijo, jeseni pa včasih oboje v istem tednu. Kdor pozabi čoln na travniku, se nima komu pritožiti.`),
  z('kacja-kraljica', 'Krona na belem prtu', 'pripovedke o kačji kraljici in njeni kroni', '',
    `Ob potoku je živela kačja kraljica z zlato krono, tanko kot prstan. Preden se je šla kopat, jo je vedno odložila na gladek kamen.

Pohlepen graščak je to izvedel in krono ukradel, ko je bila v vodi. Pognal je konja, za njim pa je zašumela vsa trava, kajti kraljica je sklicala svoje ljudstvo. Vrgel je proč klobuk, nato plašč, nazadnje je v strahu odvrgel še krono. Našla jo je dekla, ki je zjutraj šla po vodo, in jo na belem prtu odnesla nazaj na kamen. Kraljica se ji je priklonila. Od tistega dne dekli v vrču ni nikoli zmanjkalo mleka.`),
  z('ledeni-velikan', 'Velikan pod Triglavom', 'izmišljeno za Arkano po motivih gorskih velikanov in triglavskega ledenika', 'Triglav',
    `Ko so bile gore še mlade, je pod Triglavom sedel velikan iz ledu. Bil je tako velik, da je z eno roko grel sonce, z drugo pa hladil doline.

Pastirji so ga prosili za vodo in vsako poletje jim je podaril en prst. Prst se je stopil, potoki so stekli, živina je pila. Pozimi mu je zrasel nov. Leta so tekla in poletja so postajala daljša, velikan pa vse manjši. Danes ga je le še za zaplato snega v senci stene. Če greš mimo, ga pozdravi potiho, saj še vedno daje, čeprav nima več veliko.`),
  z('som-iz-ljubljanice', 'Som, ki zbira lonce', 'izmišljeno za Arkano po ribiških zgodbah in najdbah iz Ljubljanice', 'Ljubljana',
    `V tolmunu pod Špico živi som, starejši od vseh mostov. Ribiči trdijo, da ima brke dolge kot vesla, a ribiči trdijo marsikaj.

Som ima navado, da spravi vse, kar pade v reko. Na njegovem dnu ležijo rimski vrči, bronasti meči, ena svetilka in presenetljivo veliko dežnikov. Nekoč je potapljač iz blata potegnil star lonec in začutil, da ga nekdo drži na drugi strani. Vlekla sta vsak k sebi, dokler se potapljač ni vljudno opravičil in spustil. Naslednje jutro ga je lonec čakal na bregu, opran in brez ene same razpoke.`),
  z('kolisce', 'Vas na nogah', 'prazgodovinska kolišča in njihova odkritja', 'Ig, Ljubljansko barje',
    `Pred več tisoč leti je bilo Barje jezero, ljudje pa so si hiše postavili kar nad vodo. Vsaka je stala na lesenih nogah, zabitih globoko v blato.

Zvečer so umaknili brv in vas je postala otok. Volkovi so tulili na bregu, otroci pa so skozi reže v podu lovili ribe. Neke noči so prišli tuji bojevniki in do jutra hodili ob vodi, a prehoda niso našli. Ko so se lačni obrnili, jim je najstarejša ženska v čolnu poslala hlebec. Čez leta je jezero odšlo in blato je zagrnilo kole. Shranilo jih je tako dobro, da so jih kopači našli, kot bi vaščani odšli šele včeraj.`),

  /* ---------------------------------------------------------------- Zemlja */
  z('speci-kralj', 'Kralj Matjaž pod Peco', 'pripovedka o kralju Matjažu', 'Peca',
    `Kralj Matjaž je bil dober kralj, zato so ga sovražniki sovražili še bolj. Ko mu je ostala le še peščica vojakov, se je pred njim odprla Peca in ga skrila.

V gori sedi za kamnito mizo in spi, njegova vojska pa spi okoli njega. Brada mu počasi raste. Ko bo devetkrat obkrožila mizo, se bo zbudil. Nekoč je v votlino zašel voznik in po nesreči zarožljal z mečem ob steni. Kralj je odprl eno oko in vprašal: »Je že čas?« »Še ne,« je zašepetal voznik in po prstih odšel. Pravijo, da bo pred goro tisto jutro sredi zime zacvetela lipa.`),
  z('ajd', 'Zadnji ajd in orač', 'pripovedke o ajdih, velikanih iz davnih časov', 'Bohinj',
    `Ajdi so bili tako veliki, da so si z vrha na vrh podajali eno samo kladivo. Reke so prestopali, gore pa so jim bile za stole.

Nekega dne je ajdovska deklica v dolini našla drobno bitje, ki je z dvema volkoma risalo črte po zemlji. Dala ga je v predpasnik in ga nesla očetu. »Glej, kakšen hrošček!« »Odnesi ga nazaj,« je rekel oče resno, »to je človek in za nami bo svet njegov.« Zgodilo se je tako in ajdi so drug za drugim odšli. Zadnji sedi na grebenu in ob mirnih večerih potrka s kladivom ob skalo. Dolgo posluša, če bo kdo potrkal nazaj.`),
  z('peter-klepec', 'Peter Klepec', 'pripovedka o Petru Klepcu', 'Osilnica ob Kolpi',
    `Peter je bil najšibkejši pastirček v vsej dolini in drugi so mu nagajali, kadar so le mogli. Nekega vročega dne je v travi našel spečo vilo in ji iz vej spletel senco.

Ko se je zbudila, ga je vprašala, česa si želi. »Moči,« je rekel Peter, »da me ne bodo več tepli.« Dala mu je piti iz studenca in že naslednje drevo, na katero se je oprl, je izruval s koreninami. Nagajivcem ni storil ničesar, le pokazal jim je drevo. Domov je mami prinesel drva za vso zimo, kar cela debla. Ko so v dolino pridrli roparji, je zamahnil s smreko in odtlej je bil tam mir.`),
  z('gorski-velikan', 'Gozd na ramenih', 'pripovedi o velikanih, ki so postali hribi', 'Pohorje',
    `Velikan je bil utrujen od hoje, zato je sedel, da bi si za hip odpočil. Hip je pri velikanih dolg nekaj sto let.

Najprej mu je na ramena padel prah, nato seme, nato je v seme posijalo sonce. Zrasle so smreke in v smrekah so si ptice spletle gnezda. Ko se je zbudil, je hotel vstati, pa je zaslišal čivkanje mladičev. »No, pa še eno pomlad,« je zamrmral. Naslednjo pomlad so bili v gnezdih novi mladiči in naslednjo spet. Še zdaj sedi tam. Če se ti na Pohorju zdi, da hrib diha, hodi rahlo in ne lomi vej.`),
  z('zemeljski-plaz', 'Noč, ko se je odtrgala gora', 'spomin na potres in plaz z Dobrača leta 1348', 'Dobrač, Ziljska dolina',
    `Stari ljudje v Ziljski dolini so pravili, da ima gora dolg spomin. Kdor je sekal njen gozd brez mere, temu je nekega dne vse vrnila.

Pozimi leta 1348 se je zemlja stresla in pol Dobrača je zdrselo v dolino. Skale so zaprle reko in za njimi je zraslo jezero. Pripovedujejo o pastirju, ki je tisti večer opazil, da živali nočejo v hlev. Ubogal jih je in z vso vasjo prenočil na nasprotnem bregu. Zjutraj poti domov ni bilo več, ljudje pa so bili vsi. Odtlej je v tisti vasi veljalo, da se pred spanjem vpraša še krave.`),
  z('pohorska-krona', 'Krona Škratjega kralja', 'pripovedi o škratih in njihovih zakladih, krona je izmišljena za Arkano', 'Pohorje',
    `Pod Pohorjem so škrati kovali krono sto let. Vanjo so vdelali rosno kapljo, iskro iz kresa in smrekovo smolo, trdo kot dragi kamen.

Krona je imela eno lastnost: kdor jo je nosil, je slišal korenine. Prvi kralj je mislil, da mu bodo korenine ubogljivo služile. Namesto tega so mu ves dan tožile, kje je presuho in kje kdo seka premlada drevesa. Od samih skrbi je osivel v enem tednu. Potem pa je vzel vedro in začel zalivati. Odtlej škrati za kralja ne izberejo najmočnejšega, temveč tistega, ki zna najdlje poslušati.`),
  z('jamski-medved', 'Medved iz ledene dobe', 'najdbe ledenodobnih lovcev in jamskih medvedov v Potočki zijalki', 'Olševa',
    `Visoko na Olševi je jama, v kateri so nekoč prezimovali medvedi, večji od vsakega današnjega. Zunaj je bil svet ves bel in led je segal globoko v doline.

V isto jamo so prihajali tudi lovci. Kurili so ogenj pri vhodu in iz kosti delali igle, medvedi pa so spali zadaj v temi. Neke noči je otrok zašel predaleč in se v mraku stisnil h kožuhu, ki je toplo dihal. Zjutraj so ga našli na pragu, celega in naspanega. V snegu so bile velike stopinje, ki so vodile do njega in nazaj. Lovci so tisti dan ogenj prestavili korak bliže k izhodu.`),

  /* ---------------------------------------------------------------- Zrak */
  z('vetrni-zmaj', 'Zmaj, ki je naredil burjo', 'izmišljeno za Arkano po pripovedih o izvoru burje', 'Nanos',
    `Na Nanosu je živel zmaj, ki ni znal bruhati ognja. Drugi zmaji so se mu smejali, zato je od jeze pihnil, kolikor je mogel.

Iz grla mu ni prišel plamen, temveč veter. Odnesel je tri kozolce, en voz sena in vse klobuke od Razdrtega do Vipave. Zmaj je presenečeno pogledal za njimi in pihnil še enkrat. Ljudje v dolini so si na strehe naložili kamne in se naučili hoditi postrani. Pršuti pa so se na tem vetru sušili bolje kot kjerkoli drugje. Ko so mu prvega odnesli v zahvalo na goro, se je zmaj odločil, da ognja pravzaprav nikoli ni hotel.`),
  z('vodja-divje-jage', 'Divja jaga', 'pripovedi o divji jagi v zimskih nočeh', '',
    `V najdaljših nočeh med božičem in tremi kralji po nebu jezdi divja jaga. Najprej slišiš pse, potem rogove, nazadnje kopita, čeprav je nad teboj samo oblak.

Stari so učili, da moraš leči v kolesnico in skriti obraz, dokler ne utihne zadnji lajež. Mlinar Tine je bil prevzeten in je v nebo zavpil: »Pustite še meni kaj!« Zjutraj je na njegovih vratih visela podkev, velika kot krožnik in mrzla kot led. Nihče je ni mogel sneti. Leto dni je Tine vsak večer obljubljal, da bo tiho. Naslednjo zimo je jaga spet šla mimo in vzela podkev s seboj, on pa je ležal v kolesnici in ni niti kihnil.`),
  z('vedomec', 'Vedomčev sen', 'verovanja o vedomcih, ki jim v spanju odide duša', '',
    `V vasi je živel mož, ki je bil podnevi tih in ponoči težko prebudljiv. Kadar je zaspal, mu je iz ust zletel nočni metulj in odšel skozi špranjo.

To je bila njegova duša. Potovala je z vetrom, gledala od zgoraj na strehe in se na razpotjih prerivala z drugimi vedomci. Žena je vedela, da ga tedaj ne sme obrniti, sicer metulj ne bi našel poti nazaj. Neke noči je v sobo zašla mačka in planila za metuljem. Žena jo je ujela v zadnjem hipu in do jutra sedela ob postelji s svečo. Ko se je mož zbudil, je rekel samo: »Sanjal sem, da si mi posvetila domov.«`),
  z('zlati-ptic', 'Zlati ptič in tri jabolka', 'pravljice o zlati ptici, ki krade jabolka', '',
    `Na kraljevem vrtu je rasla jablana, ki je vsako leto rodila tri zlata jabolka. Vsako leto jih je v eni noči nekdo odnesel.

Starejša sinova sta stražila in zaspala, najmlajši pa se je uščipnil v uho in ostal buden. Opolnoči je priletel zlati ptič in vrt se je zasvetil kot podnevi. Mladenič ni segel po loku, ampak ga je vprašal, zakaj krade. »Ne kradem,« je zapel ptič, »nosim jih tja, kjer so ljudje pozabili pesmi.« Kraljevič je šel z njim in videl, da je res. Od takrat so na vrtu obirali samo dve jabolki, tretje pa so pustili na veji.`),
  z('predjamski-grad', 'Češnje sredi obleganja', 'pripovedka o Erazmu Predjamskem', 'Predjama',
    `Vitez Erazem se je zameril cesarju in se zaprl v grad, ki stoji v ustih velike jame. Cesarjeva vojska je tabor postavila spodaj in čakala, da ga zlomi lakota.

Minila je zima, Erazem pa je bil vedno boljše volje. Nekega jutra je oblegovalcem z obzidja vrgel košaro svežih češenj. Vojaki so strmeli, saj na Krasu češnje še niso niti cvetele. Niso vedeli, da za gradom skozi goro vodi skrivni rov in da so češnje prišle iz Vipave. Eno leto in en dan jih je tako vlekel za nos, dokler ga ni izdal lastni služabnik. Ljudje pa si še danes raje zapomnijo češnje kot izdajo.`),
  z('velika-uharica', 'Sova, ki je vedela preveč', 'verovanja o sovi kot znanilki', '',
    `Velika uharica je imela tako dober sluh, da je slišala tudi tisto, kar so ljudje zamolčali. Zato se je vas sove bala in ob njenem klicu zapirala okna.

Nekega večera je na lipi pred županovo hišo zahukala trikrat. »Nesreča bo!« so šepetali. Le dekla Neža je šla pogledat, zakaj sova gleda proti kašči. Tam je tlela slama in še vedro vode je zadostovalo, da ogenj ni ušel. Neža je sovi v zahvalo pustila odprto lino na podstrešju. Od takrat vaščani pravijo, da uharica nesreče ne prinaša, le prva jo opazi.`),
  z('toca', 'Coklja iz oblaka', 'pripovedi o coprnicah, ki delajo točo, in o streljanju v oblake', 'Slovenske gorice',
    `Nad vinograde se je privlekel oblak, siv kot staro železo. Viničarji so zvonili in prosili, a oblak je le zlovoljno renčal.

Stari Franc je nabil možnar, dodal ščepec soli in ustrelil naravnost v sredino. V oblaku je nekaj jeznega zavpilo. Nato je na dvorišče padla lesena coklja, še topla od noge. Toča je potolkla samo Francovo zelje, grozdju pa ni storila ničesar. Naslednjo nedeljo je po vasi šepala neka teta z eno samo cokljo in ni hotela povedati, kje je izgubila drugo. Franc ji jo je molče postavil na prag, očiščeno.`),
  z('vihar-divje-jage', 'Noč pod brano', 'verovanja o zaščiti pred divjo jago', '',
    `Tisto noč veter ni pihal, ampak je lajal. Skodle so letele s streh kot jate ptic, nad njimi pa so se oblaki gnali v podobi konj in psov.

Potujoči krojač je bil daleč od vasi in ni imel kam. Spomnil se je babičinega nasveta, zlezel pod brano na njivi in obrnil njene zobe proti nebu. Vihar je divjal nad njim in vohal, a se zobem ni hotel približati. Zjutraj je bilo vse tiho. Krojač je zlezel ven cel in suh, le klobuka ni imel več. Pravijo, da ga nekje visoko nosi pes, ki je med vsemi najbolj ponosen.`),

  /* ---------------------------------------------------------------- Svetloba */
  z('zlatorog', 'Zlatorog', 'pripovedka o Zlatorogu', 'Trenta in Triglav',
    `Visoko pod Triglavom je živel snežno bel gams z zlatimi rogovi. Varoval je vrt, kjer so se pasle bele koze in kjer so tri dobre žene pomagale ljudem v dolini.

Mlad trentarski lovec je verjel, da mu bo zlati rog odprl zaklad v Bogatinu, zato je ustrelil. Iz vsake kaplje krvi je v skali pognala rdeča roža. Zlatorog jo je pojedel in bil v hipu zdrav. Sonce se je ujelo v njegove rogove, lovca je oslepil blesk in Soča ga je odnesla. Zlatorog je nato v jezi razril svoj vrt in odšel. Ostalo je kamenje, med kamenjem pa še vedno rastejo triglavske rože.`),
  z('krsnik', 'Bitka na razpotju', 'istrska in primorska verovanja o krsnikih', 'Istra',
    `V Istri so vedeli, da bo otrok, rojen v beli srajčki, krsnik. Mati jo je posušila in mu jo všila pod pazduho, da bi ga varovala.

Podnevi je Mate kopal vinograd kot vsi drugi. Ob kvatrnih nočeh pa je globoko zaspal in njegova duša je kot pisan bik odšla na razpotje. Tam so čakali štrigoni, ki so hoteli ukrasti letino. Butali so se do prvega petelina in v vasi so ljudje slišali grmenje brez dežja. Zjutraj je bil Mate ves modrikast in ni hotel povedati, zakaj. Tisto leto pa se je trta šibila od grozdja in sosede so mu na prag molče nosile jajca.`),
  z('rojenice', 'Tri ob zibelki', 'pripovedi o rojenicah in usojenem ženinu', '',
    `Ko se je v bajti rodil deček, je tam ravno prenočeval bogat trgovec. Opolnoči so skozi zaprta vrata vstopile tri bele žene in stopile k zibelki.

Prva mu je namenila zdravje, druga dobro srce, tretja pa je rekla: »Nekoč bo njegovo vse, kar ima ta trgovec.« Trgovec je to slišal in ni več zatisnil očesa. Dečka je vzel s seboj in ga poslal služit na konec sveta, da bi usodo ugnal. Fant se je tam izučil, se vrnil in rešil njegovo zadolženo trgovino, ne da bi vedel, čigava je. Trgovčeva hči ga je vzela rada. Na svatbi so bili trije stoli prazni, čeprav jih ni nihče postavil.`),
  z('zarja', 'Hči, ki budi sonce', 'ljudske pesmi in pripovedi o soncu in zarji', '',
    `Sonce je velik zaspanec, le povedati si tega nihče ne upa. Vsako jutro ga mora zbuditi hči Zarja, ki vstane prva in odgrne rdečo zaveso na vzhodu.

Nekoč se je Zarja zagledala v pastirja in pozabila na delo. Petelini so peli in peli, noč pa se je začela dolgočasiti. Pastir je opazil, da se ovce tresejo od mraza. »Pojdi,« ji je rekel, »jaz te bom čakal vsako jutro.« Zarja je stekla domov in v naglici razlila skledo zlate barve čez vse nebo. Sonce je vstalo dobre volje. Pastirji od takrat vstajajo prvi in trdijo, da se jim je nekdo pravkar nasmehnil.`),
  z('pehtra-baba', 'Pehtra preganja zimo', 'šege in pripovedi o Pehtri na večer pred tremi kralji', 'Bohinj in Koroška',
    `Na večer pred tremi kralji hodi od hiše do hiše Pehtra baba. V eni roki ima metlo, v drugi kravji zvonec, na hrbtu pa koš, o katerem krožijo različne govorice.

Pri prvi hiši je bilo vse pospravljeno in otrokom je na mizo stresla suhe hruške in orehe. Pri drugi je kolovrat še vedno stal poln prediva, čeprav bi moral na praznik počivati. Pehtra je samo dvignila obrv in predivo se je zavozlalo v tako klobko, da so ga razpletali do pusta. Nato je stopila na polje in začela zvoniti. Fantje so z zvonci tekli za njo in sneg se je umikal pred hrupom. Kjer je pometla z metlo, je tisto leto trava zrasla najvišje.`),
  z('bela-kaca', 'Kaj govorijo živali', 'pripovedke o beli kači pod lesko', '',
    `Pod staro lesko, na kateri raste omela, prebiva bela kača s krono. Kdor jo sreča, naj gre lepo mimo in ji želi dober dan.

Lovci so jo hoteli ujeti, ker so slišali, da je v njej vsa modrost živali. Pastirica Mina pa jo je našla ujeto v zanki in jo spustila. Kača se ji je ovila okoli zapestja in ji nekaj zašepetala. Ko je šla Mina domov, je slišala, kako se vrabci prepirajo zaradi drobtin in kako mravlje napovedujejo dež. Seno je pospravila še pravi čas. Nikoli ni povedala, od kod ve, le vsako pomlad je pod lesko nesla skodelico mleka.`),
  z('piscal-iz-jame', 'Prva pesem', 'najdba koščene piščali v jami Divje babe', 'Divje babe pri Cerknem',
    `Pred kakimi šestdeset tisoč leti je zunaj tulil veter, v jami nad Idrijco pa je gorel majhen ogenj. Nekdo je v rokah vrtel votlo medvedjo kost.

Pihnil je vanjo in kost je zavzdihnila. Naredil je luknjico in vzdih je postal ton. Naredil je še eno in ton je dobil brata. Tisto noč otroci niso jokali, čeprav je bilo mraz, in tudi veter je za hip utihnil, kot bi poslušal. Potem so odšli za čredami in piščal je ostala v ilovici. Ko so jo raziskovalci našli, si je vsak najprej zaželel isto: slišati, kaj je takrat zaigrala.`),

  /* ---------------------------------------------------------------- Senca */
  z('trot', 'Trot, ki je hotel vso noč', 'pripovedi o nasprotniku Kresnika, tu svobodno povzete', '',
    `Ko je bil svet razdeljen, je sonce dobilo dan, zmaj Trot pa noč. Kresnik je bil zadovoljen s svojim delom, Trot pa s svojim nikoli.

Vsak večer je odprl gobec in pogoltnil eno zvezdo. Najprej ni tega nihče opazil, saj je zvezd veliko. Potem pa so se začeli izgubljati čolni in kresnice so svetile vse bolj plaho. Kresnik je zmaju stopil nasproti in ga ni premagal z močjo, temveč z jutrom. Vlekel je boj, dokler ni zapel petelin, in Trot je kihnil od svetlobe. Vse zvezde so mu zletele iz gobca in se po nebu raztresle v dolg bel pas, ki mu pravimo Rimska cesta.`),
  z('morana', 'Morana in prva brazda', 'šege slovesa od zime in izročilo o Morani', '',
    `Morana je gospa zime in njen plašč je sešit iz samih tišin. Kamor stopi, se potok ustavi sredi besede.

Ljudje je niso sovražili, saj vedo, da mora zemlja spati. Le kadar je predolgo ostala, so iz slame naredili njeno podobo, jo s pesmijo odnesli k reki in jo spustili po vodi. Nekega leta je Morana stala na bregu in gledala lastno podobo, kako odhaja. »Lepo pojejo,« je rekla vetru. Potem je odložila plašč na najvišji vrh in šla. Tam gori leži še pozno v poletje, spodaj pa kmet zareže prvo brazdo.`),
  z('vrhovna-coprnica', 'Seja na Slivnici', 'izročilo o coprnicah na Slivnici', 'Slivnica nad Cerknico',
    `Kadar se na Slivnico spusti oblak, v Cerknici rečejo, da coprnice kuhajo. Vrhovna sedi na skali, šteje metle in zapiše vse, ki zamujajo.

Neke noči je na goro prišel godec, ki se je izgubil na poti s svatbe. »Igraj,« mu je ukazala vrhovna, in igral je, dokler se mu prsti niso skoraj vneli. Za plačilo je dobil poln klobuk zlatnikov in strog nasvet, naj doma molči. Zdržal je do prve gostilne. Ko je klobuk zmagoslavno stresel na mizo, je bilo v njem suho listje. Na dnu pa je ležal en sam pravi zlatnik, z listkom: za poskočno.`),
  z('mrak', 'Mrak nad Barjem', 'izmišljeno za Arkano po pripovedih o barjanski megli', 'Ljubljansko barje',
    `Mrak je starejši od zmaja, starejši od kolišč in starejši od jezera. Ne hodi, ampak se približuje.

Najprej ti vzame Krim, potem trstje in nazadnje lastno roko pred očmi. Ni hudoben, samo radoveden je, kaj bodo ljudje naredili, ko ne vidijo nikogar več. Nekateri vpijejo, nekateri tečejo in se izgubijo. Stara mlekarica Ančka pa je sredi megle postavila kanglo na tla in začela peti. Z druge strani se je oglasil nekdo drug, potem še tretji. Po glasu so se našli in prijeli za roke, Mrak pa se je zjutraj dvignil nekoliko prej kot običajno.`),
  z('mora', 'Mora za ključavnico', 'verovanja o mori, ki ponoči tlači speče', '',
    `Mora je tanka kot senca niti, zato pride skozi vsako ključavnico. Potem sede spečemu na prsi in mu iz sanj pobere najlepše.

Mizarju Lovrencu je hodila tri tedne zapored. Zjutraj je bil bolj utrujen kot zvečer in hoblal je postrani. Četrti teden je v temi mirno rekel: »Pridi jutri zjutraj, dobila boš kruha in soli.« Zjutraj je na vrata res potrkala neznana, bleda ženska in je bila v zadregi. Dal ji je hlebec in soli, kot je obljubil, in sedla je k mizi, ker je že dolgo ni nihče povabil. Odtlej je spal kot polh, na zibelke svojih otrok pa je vseeno izrezljal zvezdo za varstvo.`),
  z('pesoglavec', 'Pesoglavec na robu sveta', 'pripovedi o pesoglavcih, tujih bojevnikih s pasjo glavo', '',
    `Tam, kjer se konča zadnja pot, prebivajo pesoglavci. Človeka zavohajo tri doline daleč in o njih so pripovedovali tako strašne reči, da so vasi ponoči stražile.

Deklica Barba je pred njimi pobegnila na drevo. Pod drevesom je obstal najmlajši med njimi, vohal in vohal. Barba je videla, da šepa in da ima v šapi trn. Bilo jo je strah, a je vseeno zlezla dol in ga izdrla. Pesoglavec je dolgo molčal, nato je svojim zalajal, da je sled mrzla. Odšli so in nikoli več jih ni bilo. Le ob jasnih nočeh se od daleč sliši, kako nekdo pozdravlja zvezde.`),
  z('hudi-duh-ursljegore', 'Duh v megli Uršlje gore', 'izmišljeno za Arkano po pripovedih o gorskih duhovih in zvonjenju', 'Uršlja gora',
    `Na Uršlji gori je domoval duh, ki je premikal poti. Popotnik je šel navzgor, čez uro pa spet stal pri istem štoru.

Duh se je pri tem neznansko zabaval. Potem pa je v megli srečal slepega harmonikarja, ki je šel mirno naprej in se ni izgubil. »Zakaj ne blodiš?« je jezno vprašal. »Hodim za zvonom,« je odvrnil mož, »poti me ne zanimajo.« Duh je prvič prisluhnil in slišal, kako lepo zveni v dolini. Poti od takrat premika le še ob petkih, kadar zvon zvoni, pa sede na štor in posluša.`),
  z('ledeni-dih', 'Ledeni možje', 'ljudsko vremenoslovje o ledenih možeh in mokri Zofki', '',
    `Sredi maja, ko vsi že pospravijo kožuhe, pridejo čez hribe trije bratje. Pankracij, Servacij in Bonifacij nosijo v žepih zadnji dih zime.

Prvi pihne v okna, drugi v studence, tretji naravnost v cvetje. Vrtnarica Rozalija jih je pričakala z loncem vročega čaja. Sedli so na klop, grelo jih je v dlani in pozabili so pihati. Šele ko je prišla njihova teta Zofka z dežnikom, so se spomnili, po kaj so prišli. Pihnili so samo še na eno gredico, zaradi reda. Zato pametni vrtnarji paradižnik še danes sadijo šele, ko ti gostje odidejo.`),
  z('coprniska-jama', 'Jama, ki kuha vreme', 'stari opisi coprniške jame in neviht na Slivnici', 'Slivnica nad Cerknico',
    `Pod vrhom Slivnice je luknja, iz katere se včasih pokadi. Učeni pravijo, da je to topel zrak iz podzemlja, domačini pa vprašajo, kdo ga greje.

Trije fantje so stavili, da si upajo vanjo vreči kamen. Prvi kamen je padal dolgo in ni udaril ob dno. Drugi je padal še dlje. Tretji je priletel nazaj. Fantje so tekli do Cerknice, za njimi pa se je prikotalil oblak in jih zmočil do kosti, čeprav je drugod sijalo sonce. Od tedaj je kamenje na Slivnici najbolj mirno kamenje daleč naokoli, saj se ga nihče niti dotakne.`),
  z('coprniski-kozel', 'Kozel, ki ni maral besed', 'pripovedi o ježi na kozlu, pri kateri je treba molčati', 'Slivnica',
    `Fant se je zaljubil v dekle iz tretje vasi in noč je bila prekratka za tako pot. Coprnica mu je posodila črnega kozla in mu zabičala: »Med ježo ne smeš reči niti besede.«

Kozel je poletel čez gozdove, da so mu izpod parkljev letele iskre. Fant je tiščal zobe, dokler niso preskočili Cerkniškega jezera v enem samem skoku. »Glej ga, kakšen skok!« mu je ušlo. V istem hipu je sedel sredi mlakuže, kozla pa nikjer. Do dekleta je prišel peš, opoldne in blaten do ušes. Tako se je smejala, da ga je vzela. Na svatbi je na koncu mize sedel črn kozel in ni rekel ničesar.`),
  z('mocvirje-vzame', 'Voz, ki ga je vzelo Barje', 'pripovedi o potopljenih vozovih in blodnih lučeh', 'Ljubljansko barje',
    `Bogat prevoznik se je hvalil, da pozna Barje bolje od čapelj. V megli je zavil s poti, ker se mu je mudilo na sejem.

Pred njim je zaplesala lučka in mislil je, da je okno krčme. Kolesa so se pogreznila do osi, nato do desk. Prevoznik je hotel rešiti blago, hlapec pa je najprej odpel vola. Izvlekli so se vsi štirje, umazani in živi, voz pa je izginil s tihim cmokom. »Barje ne vrača,« je rekel hlapec, »zato mu daj samo tisto, kar lahko pogrešiš.« V suhih letih nekateri pravijo, da iz trave gleda konec ojesa in da kaže nazaj proti cesti.`),

  /* ---------------------------------------------------------------- brez elementa */
  z('trhla-brv', 'Brv nad potokom', 'izmišljeno za Arkano po pripovedih o varuhih mostov', '',
    `Čez potok je vodila brv, stara in zelena od mahu. Nosila je otroke, koze in celo župnika po kosilu, zato nihče ni pomislil, da bi jo popravil.

Pod njo je živel majhen povodni škrat, ki jo je ob vsakem koraku na skrivaj podpiral z ramo. Nekoč je mimo prišel graščak in zahteval, naj se mu brv pokloni, ker je njegova. »Naj se,« je rekel škrat in stopil korak vstran. Graščak je iz potoka zlezel z žabo v žepu in brez perjanice. Vaščani so naslednji dan stesali novo brv. Pod njo so pribili še poličko, da ima škrat kam sesti.`),
];

/** Zgodbe rodov: karta = ilustracija, ki nadomesti sliko prizora, dokler je ni. */
export const ZGODBE_RODOV = [
  r('rod-vila', 'Vila', 'kresna-vila', 'Vile, ki so klicale setev', 'pripovedi o vilah, ki kmetom svetujejo in pomagajo',
    `Vile so živele v skalah nad vasjo in so vedele, kdaj je zemlja pripravljena. Kadar je bil pravi dan, so zaklicale s pečine: »Sejte bob!«

Kmetje so ubogali in bob je rasel do streh. Za zahvalo so jim ob polju puščali beli kruh. Ponoči so vile plesale na travniku in tam je ostal krog temnejše trave, ki ga ni nihče pokosil. Nekega leta je pohlepnež namesto kruha pustil kamen, da bi se pošalil. Tisto pomlad je bilo na pečini tiho. Vas je kruh spet začela nositi, a vile so odtlej klicale tako potiho, da jih sliši le, kdor zares posluša.`),
  r('rod-skrat', 'Škrat', 'perkmandeljc', 'Trkanje v rudniku', 'rudarske pripovedi o škratih in perkmandeljcih',
    `Škrati so stari kot kamen in prav tako trmasti. V Idriji so rudarji vedeli, da v rovih niso sami.

Kdor je škratu na polico odložil košček malice, je včasih zaslišal trkanje. Tok, tok, tok je pomenilo, da je za steno bogata žila. Hitro trkanje pa je pomenilo, da je treba nemudoma ven. Mladi rudar Jaka se je škratom posmehoval, a ko je zatrkalo hitro, je vendarle stekel z drugimi. Za njimi se je rov sesul v prah. Naslednji dan je Jaka na polico prinesel cel hlebec, klobaso in opravičilo.`),
  r('rod-zver', 'Zver', 'volkodlak', 'Noč, ko živali govorijo', 'verovanje, da živali v sveti noči spregovorijo',
    `Eno noč v letu, ko je sneg najbolj tih, živali spregovorijo po človeško. Medved to noč prespi in mu je potem vso pomlad žal.

Lisica, jazbec in volk se zberejo na jasi in povedo, kaj jih je med letom težilo. Volk se pritoži, da ga krivijo za vsako izgubljeno ovco. Lisica prizna, da je bila dvakrat ona. Gozdar Miha je nekoč obstal za smreko in vse slišal. Lahko bi jih izdal, pa je doma rekel samo, da je v gozdu lepo snežilo. Naslednje jutro je na pragu našel tri vrste stopinj, ki so prišle do vrat in se vljudno obrnile.`),
  r('rod-ptica', 'Ptica', 'orel-s-triglava', 'Kdo bo kralj ptic', 'živalska pravljica o orlu in kraljičku',
    `Ptice so sklenile, da bo kralj tista, ki poleti najvišje. Vse so vedele, da bo to orel, in tudi orel je to vedel.

Letel je, dokler niso bile gore pod njim kot drobtine. Ko se je utrudil in ponosno zaklical, da je najvišji, je iz njegovega perja zlezel droben ptiček. Ves čas se je vozil na njegovem hrbtu, zdaj pa je spočit poletel še za ped više. Spodaj je nastal velik prepir. Orel se je nazadnje zasmejal in priznal, da je bilo to pametno. Tako je orel ostal kralj neba, mali pa je dobil ime kraljiček in ga nosi še danes.`),
  r('rod-zmaj', 'Zmaj', 'lintvern', 'Petelinje jajce', 'verovanje, da se zmaj izvali iz petelinjega jajca',
    `Vsi vedo, da petelin ne nese jajc. Stari ljudje pa so vedeli še, kaj se zgodi, če jih vseeno.

Ko petelin dopolni sedem let, znese eno samo črno jajce in se dela, da se to ni zgodilo. Če ostane v toplem gnoju, se iz njega izvali zmaj. Kmetica Jera je tako jajce našla in ga po pomoti dala pod kokljo. Izvalilo se je nekaj z luskami, kar je hodilo za kokljo in poskušalo kokodakati. Ko je zraslo čez hlev, je odletelo v gore, a vsako pomlad je preletelo dvorišče. Koklja je tedaj dvignila glavo in bila neznansko ponosna.`),
  r('rod-duh', 'Duh', 'bela-zena', 'Luč na oknu', 'šege ob dnevu mrtvih, ko se duše vrnejo domov',
    `Na večer pred vernimi dušami so ljudje na mizi pustili kruh, vodo in prižgano luč. Tisto noč se namreč rajni vrnejo pogledat, kako je doma.

Ne strašijo in ne ropotajo, le tiho sedejo na svoje staro mesto. Mala Lenka je hotela ostati budna, da bi videla dedka. Seveda je zaspala za mizo. Ko se je zjutraj zbudila, je bila pokrita z njegovim starim suknjičem, ki je sicer visel v omari na podstrehi. Kruha ni nihče niti načel. Luč pa je gorela mirno in visoko, čeprav bi olja moralo že zdavnaj zmanjkati.`),
  r('rod-velikan', 'Velikan', 'kamniti-moz', 'Predpasnik, poln hribov', 'pripovedi o velikanih, ki so oblikovali pokrajino',
    `Ko je bila dežela še ravna, je po njej hodila velikanka s predpasnikom, polnim skal. Nesla jih je možu, ki je zidal grad.

Pot je bila dolga, predpasnik pa star. Najprej se je strgal v kotu in iz luknje je padel prvi hrib. Pri vsakem koraku je padel še eden. Ko je prišla k možu, je v predpasniku ostal samo kamenček, on pa je pogledal nazaj in obmolknil. »Kaj takega ne bi mogel sezidati nihče,« je rekel nazadnje. Gradu nista nikoli dokončala, ker sta raje sedela in gledala hribe.`),
  r('rod-vodni', 'Vodni', 'bistriski-povodnjak', 'Kdo je kupil moko', 'pripovedi o povodnih ljudeh, ki pridejo med ljudi',
    `V mlinu ob Krki je vsak petek kupoval moko tih mož v dolgi suknji. Plačal je pošteno, le denar je bil vedno moker.

Mlinarjeva hči je opazila, da mu z levega roba suknje kaplja tudi v največji suši. To je bilo znamenje povodnega moža. Ni zakričala, samo vprašala ga je, čemu potrebuje moko pod vodo. »Hčerko imam,« je rekel v zadregi, »in rada bi poskusila potico.« Dekle mu jo je spekla in jo zavila v lapuhov list. Ko je tisto jesen narasla voda in odnesla vse mostove, je mlin obšla v lepem, vljudnem ovinku.`),
  r('rod-junak', 'Junak', 'vitez-svetle-sulice', 'Tri poti', 'pravljični motiv razpotja in treh preizkušenj',
    `Junak je prišel na razpotje, kjer je stal kamen s tremi napisi. Leva pot je obljubljala bogastvo, desna slavo, o srednji pa je pisalo samo, da je dolga.

Izbral je srednjo, ker je na njej nekdo jokal. Našel je starko, ki ni mogla dvigniti butare. Nesel jo je čez tri hribe in pri tem zamudil bitko, zaradi katere je sploh odšel od doma. Starka mu je v zahvalo dala navadno iglo. Ko je pozneje stal pred železnimi vrati, ki jih ni mogel odpreti noben meč, je v ključavnico vtaknil iglo in vrata so se vdala. Pesmi pojejo o vratih, on pa je najraje pripovedoval o butari.`),
  r('rod-mrces', 'Mrčes', 'kranjska-cebela', 'Kaj si pripovedujejo čebele', 'čebelarske šege in poslikane panjske končnice',
    `Najmanjši prebivalci dežele vedo največ, ker jih nihče ne opazi. Stari čebelar je zato čebelam povedal vsako novico: kdo se je rodil, kdo se je ženil in kdo je umrl.

Če bi pozabil, bi bile užaljene in bi odletele. Da bi našle domov, je vsak panj okrasil s sliko. Na enem je lisica brila lovca, na drugem je medved nesel puško. Komarji so jim zavidali in tudi oni hoteli svojo sliko. Čebelar jo je res narisal in jo obesil daleč proč, na drugo stran močvirja. Komarji so se preselili vsi in čebelar je veljal za najmodrejšega moža v okolici.`),
  r('rod-coprnica', 'Coprnica', 'coprnica-z-metlo', 'Stolček iz devetih lesov', 'verovanje o stolčku, s katerega se vidijo coprnice',
    `Kdor hoče videti, katera v vasi je coprnica, mora od sv. Lucije do božiča delati stolček iz devetih vrst lesa. Vsak dan sme zabiti samo en klin.

Čevljar Blaž je to potrpežljivo storil in v sveti noči stopil nanj zadaj v cerkvi. Zagledal je polovico soseščine s hrbtom proti oltarju, med njimi svojo teto, ki mu je zdravila zobobol. Teta mu je pomežiknila. Blaž je doma stolček skrbno razžagal in z njim zakuril. »Kaj si videl?« so ga spraševali. »Gnečo,« je odgovoril, zobje pa ga niso boleli nikoli več.`),
  r('rod-rastje', 'Rastje', 'hrast-starosta', 'Lipa, ki je sodila', 'vaška lipa kot kraj zborov in dogovorov',
    `Sredi vasi je stala lipa, stara toliko, da je pomnila prvo hišo. Pod njo so se možje dogovarjali, prepirali in si nazadnje segli v roke.

Dva brata se nista mogla zediniti, komu pripada studenec. Govorila sta tri dni in sodnik je že zadremal. Tedaj je lipa brez vetra stresla veje in obema na ramena nasula cvetje. Kar oba hkrati sta kihnila in se prvič po dolgem času zasmejala. Studenec sta si razdelila, čez leto pa sta skupaj postavila korito. Lipa ni nikoli rekla besede, a tudi nihče ni nikoli podvomil o njeni razsodbi.`),
];
export const ZGODBE = [...ZGODBE_KART, ...ZGODBE_RODOV];
/** id → zgodba */
export const ZGODBA = Object.fromEntries(ZGODBE.map(x => [x.id, x]));
