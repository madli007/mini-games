# Lane wars skozi dobe — načrt serije

> **Stanje:** načrt predelan 26. 12. 2026, narejeno **14/14, serija je končana** (28. 12. 2026), igra je objavljena v registru (`"live"`). Igra proti AI čez pet dob je v `games/lane-wars/` (kovačnica, rudnik in dnevni izziv narejeni); prototip ostane v `prototypes/lane-wars/`. Grafika (04b), ravnovesje (04c), vmesnik (04d), zemljevidi z več stezami (05), ljudstva (06), kampanja s 25 bitkami (07), drevo znanja (08), dvoboj s posnetki in ligo (09), glasba in posnetki zvokov (10) ter vodič, priročnik in kozmetika (10b) so narejeni, osnovne številke so zamrznjene.
> Napisani so prompti za faze 01–04d (izvedeni) in sklop 3 (05–08, uporabnik je 27. 12. 2026 potrdil celoten obseg). Sklop 4 (09, 10, 10b) je napisan in izveden 28. 12. 2026.
>
> Ta načrt nadomešča prvo različico (prompti 26 in 92–98). Stari prompti so samo še gradivo za poznejše faze (»Gradivo«); **ne izvajaj jih**.
> Pravila za serije: [`prompts/README.md`](../README.md), »Velike serije«. Pravila repoja: [`CLAUDE.md`](../../CLAUDE.md).

## Igra v treh stavkih

Dve bazi stojita na koncih steze, igralca pošiljata enote, ki same korakajo in se bijejo. Izbiraš enote in stolpe, varčuješ za pravi trenutek,
sprožiš posebni napad in z izkušnjami odpiraš nove dobe. Od kamene dobe do vesolja, v 5–8 minutah.

- **id / mapa:** `lane-wars` → `games/lane-wars/` (prototip: `prototypes/lane-wars/`)
- **Igralci:** 1 proti AI, od faze 09 tudi 1v1 online. **2v2 ne bo** (odločitev uporabnika).
- **Partija:** 5–8 minut, trda meja 10 minut.
- **Ime, enote, ljudstva, grafika, zvok in sposobnosti so naši.** Način igranja se zgleduje po Age of War (želja uporabnika), ne povzemamo pa njegove vsebine (imena, videz, napisi, vrstni red enot, zvoki, zemljevidi).

## Sprejete odločitve

| # | Odločitev | Kdo | Zakaj |
|---|---|---|---|
| O1 | Najprej prototip, nato odločitev uporabnika | načrt | tehnika ni vprašljiva, vprašljivo je, ali je boj zabaven |
| O2 | **Brez 2v2** in brez priprave nanj (ni ekip in skupne baze) | uporabnik | enostavnejša simulacija, AI in omrežje |
| O3 | Partija 5–8 min namesto 8–15 | načrt | telefon, ponavljanje, dnevni izziv |
| O4 | Boj poteka v **eni koloni**, pogled je **od strani** (prej tri vrste) | uporabnik | čim bližje Age of War; strelci streljajo izza prve enote |
| O5 | **Brez ukaza Naprej / Drži**, enote vedno napadajo | uporabnik | v prototipu je bilo zbiranje vala skoraj vedno najboljše |
| O6 | Izkušnje so **samo za novo dobo**, posebni napad je brezplačen s čakanjem | uporabnik | čim bližje Age of War |
| O7 | Vsaka doba prinese **eno novo pravilo** | načrt | sicer so dobe samo večje številke |
| O8 | Stolpi stojijo **na bazi**, ne dajo se poškodovati; mesta se dokupijo, stolp se lahko proda | uporabnik, načrt | preprosto pravilo, manj zastojev |
| O9 | Steze in ljudstva pridejo **pred kampanjo** | načrt | vsaka od teh faz spremeni ravnovesje, bitke uglasimo enkrat |
| O10 | Brez goljufanja: AI uporablja iste ukaze in vidi isto kot igralec | načrt | težavnost je hitrost in kakovost odločitev |
| O11 | **Osnovna grafika in animacije pred objavo** (faza 04b); liki so sestavljeni iz delov, ki jih premika koda | uporabnik (kdaj), načrt (kako) | igra naj bo ob objavi videti dobro; AI ne riše zanesljivo zaporednih sličic |
| O12 | Steze so **ena nad drugo tudi na telefonu v portretu**, vse vidne hkrati | uporabnik | pregled nad bojem; navpični stolpci odpadejo, ker so liki naslikani od strani |
| O13 | **Zastavo prevzame stran, ki pride do nje**, in jo obdrži do nasprotnikovega prevzema | načrt | enote se nikoli ne ustavijo (O5), zato ob njej ne more nihče stati |
| O14 | Zemljevidi: ena steza, Dve dolini, Bližnjica, Trije prelazi; brez ozke točke in združenih stez | načrt | v eni koloni je vsa steza ozka točka, združevanje bi zahtevalo drugačno gibanje |
| O15 | **15 unikatnih enot z naslikanimi liki** (ena na dobo in ljudstvo); vsaka obdrži razred zamenjane enote; vse so odklenjene od začetka | uporabnik (koliko), načrt (kako) | razlika med ljudstvi je vidna, trikotnik ostane |
| O16 | **Ravnovesje in tempo ostaneta, kot sta** (»Dobro je, kot je«, 27. 12. 2026) | uporabnik | odprte točke se rešijo samo, kjer jih nova faza premakne; po 06 so osnovne številke zamrznjene |
| O17 | Kampanja ima **eno težavnost na bitko** in pomoč »Lažje« (samo prva zvezdica) | načrt | trikrat manj uglaševanja kot tri težavnosti |
| O18 | **Znanje = število zvezdic**, brez posebne valute in zaslužka proti AI | načrt | nič ponavljanja lahkih partij, manj shranjevanja |
| O19 | **Meni proti AI:** na vrhu samo težavnost, zemljevid in »Začni«; tip nasprotnika je privzeto naključen in ga pokaže kartica pred bojem; ročna izbira tipa (in v 06 ljudstev) je pod »Več možnosti« | uporabnik, 27. 12. 2026 | pet izbir pred partijo bi bilo za telefon preveč |
| O20 | Dvoboj: igralec strani 1 vidi **zrcaljen pogled** (`pogled.js`), vsi moduli prikaza ostanejo pri »stran 0 sem jaz«; omrežje je svoj modul po vzorcu Alu obrambe, brez posega vanjo | načrt | ena čista funkcija namesto sprememb v sedmih modulih; Alu obramba je v živo |
| O21 | Kjer par ljudstev v dvoboju ni pošten (zunaj 40–60 %), se na tistem zemljevidu igra **brez ljudstev**; številke ostanejo zamrznjene | uporabnik, potrjeno 28. 12. 2026 | bonusi razmerja na Treh prelazih v fazi 06 niso premaknili |
| O22 | Posnetki partij so **samo na napravi** (zadnjih 10) in v deljeni kodi; liga šteje prvih 10 dvobojev v tednu | uporabnik, potrjeno 28. 12. 2026 | posnetek je ogled, ne napredek; meja, da lige ne odloča število partij |
| O23 | Faza 10 je razdeljena na **10 zvok** in **10b vodič, priročnik, kozmetika** | načrt | zvok dvakrat čaka na uporabnika (kodirnik in pogoji, poslušanje) in naredi skupno orodje; vodič s tem nima skupnega dela, zato naj ne čaka |
| O24 | Prva doba za potrditev zvoka je **srednji vek** | uporabnik, potrjeno 28. 12. 2026 | meči, loki in olje pokažejo največ različnih zvokov |
| O25 | Dodatnih slik (portreti ljudstev, pokrajine kampanje) v sklopu 4 **ni** | uporabnik, potrjeno 28. 12. 2026 | enote ljudstev že imajo slike, kampanja ima svoj zemljevid; ostane med zamislimi |

## Pravila igre

Številke so izhodišče. Prototip jih uglasi in izmerjene vrednosti zapiše v dnevnik; od takrat veljajo tiste.

### Steza in boj
- Steza ima položaje 0–10000 in **eno kolono** na stran. Enote se ne prehitevajo, razmik je 350; spredaj se bije prva.
- Vsaka enota koraka do stika z nasprotnikom (300) in napade **najbližjega nasprotnika v dosegu**; če ga ni, bazo. Izjeme določajo lastnosti enot (ostrostrelec meri najprej na strelce v dosegu).
- **Strelec** strelja med hojo in čez enoto pred sabo; doseg 700 pokrije eno enoto pred njim. Če strelci prevladajo, najprej zmanjšaj doseg, šele nato škodo.
- **Razredi:** pehota premaga oklep, oklep premaga strelca, strelec premaga pehoto. Izhodišče je škoda ×1,5.
  Množitelj sam ni dovolj: trikotnik se preverja s simulacijo pri **enako porabljenem zlatu**.
- Največ 20 živih enot na stran. Enota višje dobe naredi +10 % škode na razliko dobe.

### Zlato, izkušnje in dobe
- **Zlato:** dohodek 8 / 9 / 10 / 12 / 14 na sekundo po dobah (sicer dražje enote izpraznijo stezo) in 10 % cene ubite enote. Višja nagrada je v simulacijah podaljšala igre.
- **Izkušnje (XP v igri):** za uboje, škodo bazi, nekaj malega s časom in 20 % vrednosti **lastne izgubljene** enote, da ima zaostajajoči pot nazaj.
- **Poraba XP:** samo za novo dobo. **Posebni napad** je brezplačen, polni se 60 s in na začetku igre še ni pripravljen.
- **Nova doba** zamenja celotno ponudbo enot in stolpov z novo, dražjo. Stare enote na stezi, v vrsti in postavljeni stolpi ostanejo. Baza dobi +200 / 300 / 400 / 500 HP.
- **Vrsta proizvodnje:** do 5 enot, izdeluje se ena naenkrat; preklic vrne polno ceno.
- **Kovačnica:** tri stopnje za vsak razred, +8 % HP in škode, 100 / 150 / 210 zlata; velja takoj tudi za enote na stezi in ostane v novi dobi.
- **Rudnik:** tri stopnje po +1 zlata na sekundo, vsaka 90 zlata. Ob zaostritvi (5:00) se izčrpa; ko se nakup do takrat ne bi več povrnil, ga igra zavrne.
- **Stolpi:** stojijo na bazi, 3 mesta (prvo odprto, drugi dve za zlato), doseg največ 3000 od svoje baze, prodaja vrne 50 %.

### Dobe

| Doba | Pehota · strelec · oklep · **elitna** | Novo pravilo | Sposobnost |
|---|---|---|---|
| Kamena | kijaš · pračar · želvar · **mamutji jezdec** | **Zalet:** po dovolj dolgem teku je prvi udarec dvojen | čreda zdrvi po stezi |
| Srednji vek | mečevalec · lokostrelec · ščitonoša · **oklepni vitez** | **Ščit:** nosilec prestreže del strelov na enote ob sebi (do 500, tudi pred sabo) | vrelo olje pred lastno bazo |
| Smodnik | sabljač · mušketir · grenadir · **poljski top** | **Eksplozija:** škoda na območju kaznuje gnečo | topovska salva, trije udarci |
| Moderna | pešak · ostrostrelec · oklepno vozilo · **tank** | **Kritje:** enota, ki stoji, dobi manj škode od strelcev | topniški napad z dimom |
| Vesolje | droid · laserski strelec · plazma ščitnik · **mech** | **Polje:** ščit se obnovi, če enota 3 s ni zadeta | orbitalni žarek drsi po stezi |

Pravila so splošni mehanizmi v simulaciji (`traits` v `balance.js`), ne posebna koda za posamezno enoto. Novo pravilo nosita ena ali dve enoti
dobe, ne vse. Vsaka doba ima dva stolpa: hiter in šibek ter počasen z območjem.

### Konec igre in zaostritev
- Igra se konča, ko baza (500 HP, z dobami do 1900) pade ali ko je izpolnjen cilj misije.
- **Zaostritev od 5:00:** vsakih 30 s stolpi izgubijo 20 % škode, škoda enot bazam zraste za 60 %. **Dohodka ne zvišuj**, ker več zlata zastoj podaljša.
- **Pri 10:00** zmaga stran z večjim deležem HP baze; pri izenačenju tista z več narejene škode bazi, sicer je neodločeno.

## Arhitektura

| Modul v `games/lane-wars/` | Vloga | Nastane | Razširijo |
|---|---|---|---|
| `balance.js` | vse številke in lastnosti enot | 02 | vsi |
| `sim.js` | čista deterministična simulacija: `createState(opts)`, `step(st, ukazi)`, `hashState(st)` | 02 | 04, 05, 06, 07 |
| `commands.js` | preverjanje ukazov, vrne `''` ali razlog | 02 | 04, 05 |
| `mods.js` | spremembe pravil `{ target, stat, mul \| add }` ob `createState`, za vsako stran posebej | 02 | 04, 06, 07, 08 |
| `ai.js` | AI kot generator ukazov; osebnost ločena od težavnosti | 02 | vsi |
| `render.js`, `sprites.js`, `ui-bar.js`, `game.js` | izris, gumbi, zanka, vstop | 02 (osnovno) | 03, 04b, 10 |
| `scene.js`, `buildings.js`, `fx.js` | ozadja, baze in stolpi, učinki | 03 | 04b, 10 |
| `moments.js`, `hints.js`, `stats.js` | pasice in zvoki dogodkov, namigi, števci partije | 03 | 04, 10 |
| `audio.js`, `glasba.js` | posnetki z rezervo iz sinteze; zanke glasbe po dobah | 03, 10 | — |
| `daily.js`, `cloud.js` | dnevni izziv; napredek online prek `shared/progress.js` | 04 | 05–08 |
| `maps.js` | zemljevidi s stezami in zastavo | 05 | 07 |
| `factions.js` | ljudstva: bonusi (`mods`) in unikatne enote | 06 | 07 |
| `campaign.js`, `missions.js` | kampanja; bitke so podatki v modulu JS, da delujejo brez nalaganja in v testih | 07 | |
| `tech.js`, `drevo.js` | drevo znanja: podatki in pravila; zaslon | 08 | |
| `net.js`, `session.js`, `pogled.js` | lockstep, partija v sobi (odhod, pavza, prenos hosta), zrcaljen pogled strani 1 | 09 | |
| `dvoboj.js`, `pari.js`, `liga.js` | zasloni in soba, pošteni pari in niz, liga tedna | 09 | |
| `replay.js`, `predvajalnik.js` | posnetek in tuja koda; seznam in predvajanje | 09 | |
| `vodic.js`, `prirocnik.js` | vodena prva partija; podatki o enotah in pravilih iz `balance.js` | 10b | ✅ (še `oprema.js`: praporji in učinki nove dobe) |

- **Determinizem:** 20 korakov na sekundo, celoštevilska aritmetika, naključje samo iz semena v stanju. Stanje je čist JSON. Simulacija med igro ne bere ničesar zunaj stanja.
- **Ukazi** `{ t, side, … }`: `train(unitId, lane)`, `cancel(slot)`, `tower(slot, towerId)`, `sell(slot)`, `buySlot`, `evolve`, `special(lane)`,
  `smith(cls)` in `mine`. Vrstni red v koraku je vrstni red seznama; nobena stran nima prednosti (test z zamenjavo strani).
- **Pripravljeno že v 02, brez vmesnika:** `st.sides[0|1]` (vsaka ima svojo bazo), `st.lanes[]` z eno stezo in `unit.lane`, `side.faction = null`, `goals`
  s privzetim `[{ t: 'baza' }]`, `mods`. Simulacija nikjer ne predpostavlja, da je stran 0 človek.
- **Kaj od priprave res deluje** (pregled kode 27. 12. 2026, brez zagona): steze delujejo povsod (od faze 05 tudi v AI, izrisu, namigih in pasicah). `mods` delujejo in jih kovačnica ohrani.
  `side.faction` je prazen podatek, ki ga nihče ne bere. `goals` pozna samo `baza`; brez nje se igra ob padcu baze ne konča. `opts.era` velja za obe strani hkrati.
- **Referenca:** `games/alu-obramba/` (`sim.js`, `balance.js`, `cloud.js`, `net.js`, `mp.js`, `versus.js`, `session.js`).

## Faze

Podroben prompt obstaja samo za napisane faze. Ostale vrstice so smer in se popravijo po vsakem sklopu.

| # | Faza | Cilj | Predpogoj | Na koncu mora delovati | Stanje | Commit |
|---|---|---|---|---|---|---|
| **Sklop 1: prototip** | | | | | | |
| 01 | [prototip](01-prototip.md) | boj z dvema dobama (po predelavi: ena kolona, pogled od strani) | — | cela partija proti AI na telefonu in namizju | ✅ | `8375847`, `9e34c2c` |
| | **Odločitev A** | nadaljuj / popravi / opusti | 01 | | ✅ nadaljuj | |
| **Sklop 2: igra proti AI** | | | | | | |
| 02 | [motor](02-motor.md) | prava simulacija, 5 dob, 3 težavnosti AI, orodje za ravnovesje | A = nadaljuj | cela partija čez 5 dob s preprosto grafiko, `"soon"` | ✅ | `8800797` – `6a3734e` |
| 03 | [videz in občutek](03-videz.md) | izris dob, animacije, zvok, vmesnik, namigi | 02 | igra je videti in zveni dokončana, še `"soon"` | ✅ | `c12afaf`, `ed48dfc` in zaključni popravki |
| 04 | [ekonomija in dnevni izziv](04-ekonomija-objava.md) | kovačnica, rudnik, dnevni izziv, hub pripravljen | 03 | pogoj objave razen grafike | ✅ | `5a951d4`, `5d05d5c` in zaključni popravki |
| 04b | [osnovna grafika in animacije](04b-grafika.md) | AI slike likov, ozadij, baz in stolpov; tekoči gibi iz delov, z rezervo | 04 | vseh 5 dob v novi grafiki, klasična na izbiro | ✅ | `1e36754`, `a7ebed2`, `4bd8c13`, `139c2cb`, `df62308`, `2252b3d`, `fec488d` |
| | **⏸ Odločitev C** | sredi 04b: slog in gib na štirih likih | 04b, 1. del | | ✅ potrjena 26. 12. 2026 | |
| 04c | [ravnovesje in preverjanje pred objavo](04c-ravnovesje.md) | zgrešeni cilji iz 04, pozne elite, pripombe uporabnika | 04b | cilji držijo ali so utemeljeno spremenjeni | ✅ | `fa488cf`, `eaf4e09` |
| | **Odločitev B** | objava; obseg faz 05–10 potrdi pred sklopom 3 | 04c | | ✅ objavi | |
| 04d | [prenova vmesnika med igro](04d-vmesnik.md) | vrh z zdravjem baz, gumbi, karte enot v slogu igre | B | uporabnik potrdi videz, nič odrezano | ✅ | `3d3f27e`, `57ae6d6` |
| **Sklop 3: vsebina** | | | | | | |
| 05 | [steze](05-steze.md) | zemljevidi z 2–3 stezami, zastava, AI na več stezah | B | 4 zemljevidi, ena steza nespremenjena | ✅ | `3c9fd57`, `d83df81` in zaključni commit |
| 06 | [ljudstva](06-ljudstva.md) | 3 ljudstva, 15 unikatnih enot s slikami, zaključno ravnovesje | 05 | vsak par 45–55 %, osnovne številke zamrznjene | ✅ | `20a6d87` in zaključni commit |
| 07 | [kampanja](07-kampanja.md) | 5 poglavij, 20 bitk + 5 šefov, zvezdice | 06 | kampanja prehodna, napredek online | ✅ | `eb65576` in zaključni commit |
| 08 | [drevo](08-drevo.md) | Znanje iz zvezdic, 3 veje, samo kampanja in igra proti AI | 07 | kampanja zmagljiva tudi brez drevesa | ✅ | `612eb23` |
| **Sklop 4: družba in dokončanje** | | | | | | |
| 09 | [dvoboj 1v1](09-dvoboj.md) | lockstep, gledalci, pošteni pari ljudstev, posnetki, liga tedna | 06 | dvoboj v dveh oknih, 0 razhajanj | ✅ | `7e3549f`, `23a964a`, `3e76f16`, zaključni commit |
| 10 | [zvok](10-zvok.md) | skupno orodje za AI zvok ([pregled](../../PREGLED-ZVOKA.md)), glasba za meni in dobe, 28 učinkov | 07 | igra s posnetki in brez njih enako igralna | ✅ | commit »… faza 10« |
| 10b | [vodič, priročnik, kozmetika](10b-vodic-kozmetika.md) | vodena prva partija, podatki o enotah, praporji in učinki dob v trgovini | 07 (kozmetika bolje po 09) | nov igralec odigra vodič brez pomoči | ✅ | commit »… faza 10b« |

Faze 05–08 posegajo v iste datoteke, zato tečejo po vrsti. Faze 09, 10 in 10b so po vsebini neodvisne, vse pa spreminjajo `game.js`, zato tečejo ena za drugo; vrstni red izbere uporabnik.

### Priporočen effort

Uporabnik ima omejeno porabo, zato je privzeto `medium`; `high` je samo tam, kjer se napaka pozneje drago popravlja. `xhigh` in `max` nista predvidena.
To je ocena, ne meritev; če je bil prenizek ali previsok, zapiši v dnevnik.

| Faza | Effort | Kje lahko varno prekineš (vmesni commit) |
|---|---|---|
| 01 prototip | `medium` | simulacija s testi · igralna partija · uglaševanje |
| 02 motor | `high` za simulacijo, nato `medium` | simulacija s testi · AI · orodje in ravnovesje |
| 03 videz | `medium` | izris dob · vmesnik · zvok in namigi |
| 04 ekonomija in dnevni izziv | `medium` | kovačnica in rudnik · dnevni izziv · hub |
| 04b grafika in animacije | `medium` | poskus s štirimi liki · po ena doba · ikone |
| 04c ravnovesje | `medium` | po vsakem krogu uglaševanja |
| 04d vmesnik | `medium` | vrh in karte enot (uporabnik potrdi) · ostalo |
| 05 steze | `medium` | simulacija z AI · izris (uporabnik potrdi) · meni, dnevni izziv in hub |
| 06 ljudstva | `medium` | lastnosti in bonusi · slike po enem ljudstvu (uporabnik potrdi prvo) · meni · zaključno ravnovesje |
| 07 kampanja | `medium`, dodajanje bitk po vzorcu `low` | po enem poglavju (uporabnik potrdi prvo) |
| 08 drevo | `medium` | pravila · zaslon |
| 09 dvoboj | `high` za omrežje, nato `medium` | lockstep s testi · soba in pošteni pari (dvoboj igralen) · posnetki · liga |
| 10 zvok | — | orodje · predvajalnik in nastavitve · prva doba (uporabnik potrdi) · ostalo |
| 10b vodič, priročnik, kozmetika | — | vodič · priročnik · kozmetika |
| pisanje promptov za naslednji sklop | `medium` | |

**Varčevanje s porabo (velja za vse faze):**
- Vsaka faza v novi seji; beri samo načrt, prompt in module, ki jih spreminjaš.
- Ko porabe zmanjka, commitaj zadnji zaključen del z zelenimi testi in v dnevnik napiši, kaj je naslednje. Nova seja nadaljuje od tam.
- Uglašuje simulacija z največ tremi krogi; izpis samo povzetek. Posnetki zaslona na koncu, ne po vsakem popravku.
- Raven dvigni šele, ko se ista napaka po dveh poskusih vrne, in samo za ta popravek.

**Pogoj objave (konec faze 04c):** ravnovesje pregledano, grafika in gibi potrjeni, cela partija od prve do zadnje dobe, 3 težavnosti, dnevni izziv, telefon in namizje, `?offline=1`, konzola brez napak,
cilji ravnovesja iz 02 držijo tudi s kovačnico in rudnikom, uporabnik potrdi. Do takrat je `"soon"` in **ne oddaja** v hub.

**Če serijo ustaviš prej:** po 04 je igra cela, največ ji potem dodata 05 in 07.

## Odločitev A (po prototipu)

**Vprašanje:** ali je zanimivo izbirati, **kaj** poslati, **kdaj** varčevati ali napasti in **kdaj** sprožiti posebni napad?

| Odločitev | Kdaj |
|---|---|
| **Nadaljuj** | po partiji sam začneš še eno in se spomniš trenutka, ko je tvoja odločitev obrnila igro |
| **Popravi** (največ 2 kroga) | zamisel je dobra, motijo pa tempo, zastoji, nepreglednost ali ena prevladujoča enota |
| **Opusti** | vedno pošiljaš isto in čakaš |

Ob odločitvi povej še: ali si varčeval za skupino ali stolpe, ali je partija prekratka ali predolga in katera enota je odveč.
**Odločitev in razlog:** **nadaljuj** (uporabnik, 26. 12. 2026: »vse je ok«), po predelavi prototipa po vzoru Age of War. O trajanju in odvečnih enotah ni povedal nič, zato to določi simulacija v 02.

## Odprte točke ravnovesja (iz 04c)

Uporabnik je z ravnovesjem in tempom zadovoljen (O16), zato nobena točka ne dobi svoje faze. Kje se rešijo:

| Točka | Izmerjeno v 04c | Kje in kako |
|---|---|---|
| Oklep + strelec proti Srednje | 94 % | **sprejeto**, dober prvi recept za začetnika; ni več cilj, samo podatek. Srednje okrepi šele, če bo uporabniku prelahko |
| Isto proti Težko | 52 % (meja 50) | 06, zaključno ravnovesje: ne sme zrasti; enako velja za unikatne enote |
| Poljski top in tank sta redko dosegljiva | 0 in 0,1 × na partijo | 07: bitki, kjer sta res dosegljiva. Cene v 06 ne nižaj, ker je to že vrnilo prevlado elite (86–90 %) |
| Naložbe na Težko | 70 % (meja 65) | 05 izmerila: na več stezah 46–62 % (Srednje 68–74 %); **06 odloči in po potrebi popravi**, preden se številke zamrznejo |
| Najprej poln rudnik, stolpar | 71 % (meja 55) | skupaj z naložbami v 06; 08 rudnika in kovačnice ne sme okrepiti čez svoje meje |

**Zamrznitev:** po 06 fazi 07 in 08 spreminjata samo podatke bitk in vozlišča. Če se pokaže, da je osnovna številka res napačna, jo popravi z razlogom v dnevniku in ponovi meritve bitk.

## Enaki pogoji
- **Dnevni izziv, dvoboj in liga:** brez drevesa. Kovačnica, rudnik in vsa ljudstva so vsem na voljo.
- **Kampanja in igra proti AI:** drevo velja, z nastavitvijo »Brez drevesa«.

## Shranjevanje
- Zvezdice, izbrana vozlišča drevesa in dnevni poskus (Znanje se izračuna iz zvezdic, enot ni treba odklepati): `hub.loadSave` / `hub.writeSave` prek `shared/progress.js`. Lokalne so samo nastavitve.
- En zapis v `game_saves` ima največ 60 kB; posnetki (09) vanj ne gredo, ostanejo na napravi (O22).
- Lastne tabele niso predvidene.

## Hub: pravila za vse faze
- **Ključi dosežkov** samo `a–z`, `0–9`, `_`, `-` (baza druge zavrne), brez šumnikov.
- **Štetje v nalogah:** en klic `hub.reportEvent` pomeni +1. Uboje pošlji z `{ times: Math.min(100, uboji) }`. Za »doseži dobo« uporabi `"cmp": "gte", "goal": 5` in `"target": 1`.
- `value` je število; različna ljudstva imajo zato vsako svoje ime dogodka.

## Tveganja

| Tveganje | Preveri v fazi | Ukrep |
|---|---|---|
| Pošiljaš vedno isto | 01, 02 | mešana vojska mora premagati enovrstno; najprej doseg in število vrst, nato množitelj |
| Zastoj na sredini ali pred bazo | 01, 02, 04 | delež iger do 10:00; nagrada za uboj, stolpi, zaostritev |
| Varčevanje za skupino je vedno prav | 01, 02 | bot, ki varčuje, proti botu, ki pošilja sproti |
| Steza je širša od telefona | 01, 03 | kamera sledi boju, zemljevidek pokaže celo stezo |
| Številni sistemi podrejo ravnovesje | 04–08 | isto orodje in isti cilji po vsaki fazi |
| Razhajanje simulacije | 02, 09 | isti hash po 5000 korakih, kopija stanja sredi igre |
| Animacije so toge ali se deli ne ujemajo | 04b, poskus | odločitev C pred ostalimi dobami; rezerva so boljši gibi likov iz kode |
| Zmogljivost telefona | 03, 04b, 05 | ≥ 40 sličic pri 2×20 enotah |

Boti ne povedo, ali je igra zabavna. To povesta samo odločitvi A in B. Simulacije poganjaj **v enem procesu**, običajen zagon naj traja do ene minute.

## Gradivo za poznejše faze

Ko pišeš prompt za fazo, vzemi zamisli iz starega prompta, a **velja ta načrt**. Popravki, ki jih upoštevaj:

| Faza | Staro gradivo | Popravi |
|---|---|---|
| 05 | [96](../96-lane-wars-steze.md) | ✅ uporabljeno; ne čaka na dvoboj, brez priprave na 4 strani, stolpi ostanejo na bazi (O8), navpični stolpci in Most odpadejo (O12, O14) |
| 06 | [94](../94-lane-wars-ljudstva.md) | ✅ uporabljeno; ščit in zalet sta že pravili dob, unikatne enote potrebujejo druge posebnosti; `reportEvent` z ljudstvom kot vrednostjo ne deluje |
| 07 | [92](../92-lane-wars-kampanja.md) | ✅ uporabljeno; cilj »stolpi ne smejo pasti« odpade (O8), ostane karavana; bitke 3–7 min; najprej poglavje 1, nato ostala |
| 08 | [93, del B](../93-lane-wars-nadgradnje.md) | ✅ uporabljeno; del A je v fazi 04, posebne valute ni (O18) |
| 09 | [95](../95-lane-wars-dvoboj.md) | ✅ uporabljeno; zamenjava strani ni potrebna, posnetka dnevnega izziva v oblaku ni; Gneča dvoboja nima; vzorec je samo Alu obramba; »padec stolpa« na časovnici odpade |
| 04b, 10, 10b | [97](../97-lane-wars-grafika.md) | ✅ uporabljeno; tudi enote na stezi so slike (04b), slike ljudstev so v 06; zipi so v `kenney/` v korenu repoja (26. 12. 2026 je tam vseh pet naštetih) |
| — | [26](../26-lane-wars.md) | nadomeščajo ga faze 01–04 |
| — | [98](../98-lane-wars-2v2.md) | opuščeno, 2v2 ne bo |

### Zvok za fazo 10 (AI, Codex)

Pravila: `CLAUDE.md`, »Zvok z AI (Codex)«; meritve in navodilo: [`PREGLED-ZVOKA.md`](../../PREGLED-ZVOKA.md). Seznam je izhodišče, prompt faze ga je 28. 12. 2026 uskladil s kodo.
Imena učinkov so ključi v `audio.js`: posnetek zamenja istoimenski zvok, sintetizirani ostane rezerva.

**Glasba (6 zank po ~60 s, brez petja), ob novi dobi preliv v naslednjo:**

| Skladba | Smer |
|---|---|
| meni | miren junaški motiv: rogovi, harfa, nežna tolkala |
| kamena doba | kožni bobni, kosti, piščal |
| srednji vek | vojni bobni, nizka trobila, godala |
| smodnik | koračnica: mali boben, piščali, trobila |
| moderna | napeta tolkala, nizka godala, kovinski udarci |
| vesolje | analogni sintetizatorji, elektronska tolkala |

Zaostritev (od 5:00) ne dobi svoje skladbe; pokaže jo zvok `zaostritev`, po želji hitrejša ali glasnejša glasba.

**Učinki (26 imen, 28 posnetkov), po pomembnosti:**
1. **Orožja:** `udarec` (tri različice: les in kamen, kovina, moderno), `mocno`, `kamen`, `skala`, `puscica`, `krogla`, `bomba`, `granata`, `sled`, `zarek`, `mreza`, `harpuna`, `boom`.
2. **Posebni napadi:** `creda`, `olje`, `salva`, `topnistvo`, `orbita`.
3. **Dogodki:** `elita`, `doba`, `baza`, `padec`, `zaostritev`, `zrusi`, `zmaga`, `poraz`.

Vmesniški zvoki (`klik`, `nakup`, `ne`, `stolp`, `prodaja`, `alarm`) ostanejo iz kode, ker morajo biti takojšnji in kratki.
Pogosti zvoki orožij naj bodo kratki in ne predolgo odmevajo; omejitev hkratnih glasov (`GAP`, `VOICES`) ostane.
Predvidena poraba Codexa: 3–6 % 5-urnega okna. Uporabnik najprej potrdi eno dobo (skladba in njeni učinki), šele nato se naročijo ostale.

**Zamisli za pozneje (brez faz):** portreti ljudstev in pokrajine kampanje (O25), heroji, formacije, vreme in nevtralne pošasti na stezi, četrto ljudstvo, mutator tedna, turnir v sobi, urejevalnik misij.

## Dnevnik sprememb

- 21. 12. 2026 — prva različica: prompti 26 in 92–97; dvoboj prestavljen iz 26 v 95, 2v2 ločen v 98.
- **26. 12. 2026 — načrt predelan** (po pregledu, brez izvedbe). Dodan prototip z odločitvijo, serija prestavljena v to mapo, 2v2 opuščen, steze in ljudstva pred kampanjo,
  26 razdeljen na faze 02–04, partija skrajšana na 5–8 minut.
  - Razlog za O4, O8 in zaostritev je groba simulacija pravil iz 26 z **izmišljenimi številkami enot** in preprostimi boti. Pri strelcih z dolgim dosegom in polno močjo je oklep
    proti njim izgubil vse igre pri ×1,25 in pri ×1,75; pri kratkem dosegu je večinoma zmagal. Naključna bota sta v 98–100 % iger s stolpi ostala brez zmagovalca v 10 minutah.
    To kaže tveganja, ne ravnovesja. Pravila treh vrst, Naprej / Drži, skupnih izkušenj in zaostritve **še niso preizkušena**.
- **26. 12. 2026 — faza 01, prototip** (`8375847`, `prototypes/lane-wars/`). Igra se do konca, tri vrste AI, dve dobi. Čaka odločitev A.
  - **Uglašene številke** (veljajo namesto izhodišč zgoraj; vir je `balance.js`):

    | Enota | Cena | Izdelava | HP | Škoda / udarec (odmor) | Doseg | Hitrost / s |
    |---|---|---|---|---|---|---|
    | kijaš · mečevalec | 50 · 65 | 2,5 s | 90 · 153 | 14 · 24 (1 s) | 300 | 760 |
    | pračar · lokostrelec | 60 · 80 | 3 s | 60 · 100 | 15 · 25 (1,5 s) | 1000 | 700 |
    | želvar · ščitonoša | 100 · 130 | 4 s | 200 · 337 | 17 · 29 (1,25 s) | 300 | 580 |
    | mamutji jezdec · oklepni vitez | 220 · 285 | 8 s | 420 · 700 | 45 · 76 (1,5 s) | 350 | 640 |

    Stolpa 80 / 110 zlata, 5 / 8 škode na sekundo, doseg 3000. Nova doba 800 XP (+200 HP bazi), čreda 320 XP in 40 škode, olje 450 XP. XP: 2 na sekundo, 40 % cene uboja,
    35 % cene lastne izgube, 50 % škode bazi. Uboj vrne 25 % zlata. Zbirališče 3000 (prej 2500). Zaostritev na 30 s: stolpi −20 %, škoda bazam +60 %.
  - **Cilji** (`--sim`, polni zagon, ~6 s; trije krogi uglaševanja, nato samo še ta meritev):

    | Cilj | Meja | Izmerjeno | |
    |---|---|---|---|
    | Mešana vojska (stalen vrstni red) proti enovrstni | ≥ 65 % | oklep 100, pehota 70, strelec 100 | ✅ |
    | Prilagodljivi AI proti enovrstni | ≥ 65 % | oklep 100, **pehota 53**, strelec 100 | ❌ |
    | Trikotnik, 1. in 2. doba | ≥ 60 % | 98 / 100 / 98 in 80 / 100 / 98 | ✅ |
    | Baza pade pred 10:00 | ≥ 90 % | **76 %** | ❌ |
    | Srednje trajanje | 5–8 min | 7:04, a zelo razpršeno (10–90 %: 1:34–10:00) | ✅ |
    | Kdor vodi pri 3:00, zmaga | 55–75 % | 64 % | ✅ |
    | »Najprej doba« proti »najprej sposobnost« | ≤ 60 % | 54 % v povprečju, po tipih AI pa 78 / 45 / 38 | ✅ povprečje |
    | Zbiranje valov proti nenehnemu napadu | 45–65 % | **86 %** | ❌ |

    Nova doba pride srednje pri 1:42 (želeno okoli 2:30).
  - **Kaj to pomeni za 02:** zbiranje vala je skoraj vedno boljše od pošiljanja sproti (v vseh 13 preizkušenih naborih številk 81–100 %), ker posamič prihajajoče enote umirajo ena za drugo.
    Same številke tega niso popravile. Partije so dvojne: ali prvi izgubljeni spopad odloči v dveh minutah ali pa se zavleče do 10:00.
  - **Odstopanja od pravil:** Ščit varuje soborce do 500 od nosilca v vseh vrstah, ne »za sabo«: ker vsi streljajo na sprednjo enoto, zapisano pravilo ne bi nikoli delovalo (popravi v 02).
    Zbirališče je na meji dosega stolpov, ne znotraj njega. Mesto s starim stolpom se lahko nadomesti z novim po polni ceni, ker prodaje ni.
    »Kdo vodi« pri 3:00 je ocena iz deleža baze, vrednosti vojske, stolpov in dobe.
  - **Preverjeno:** testi pravil, isti hash po 5000 korakih s kopijo stanja, zrcalni izid ob zamenjavi strani; v brskalniku 375×812 in 1280×800, konzola brez napak, cela partija prek gumbov
    (klikal jih je skript, izgubil proti Zbiralcu v 2:09), nekaj klikov in tipk ročno.
  - **Ni preverjeno:** ali je igra zabavna (nihče je še ni igral zares), pravi telefon, zvok na posluh, sličice na sekundo (okno je bilo v ozadju, zato je sličice poganjal časovnik).
  - Effort `medium` je zadoščal.
- **26. 12. 2026 — faza 01, 1. krog popravkov** (`9e34c2c`): uporabnik želi igro čim bližje Age of War. Primerjava je bila narejena po spominu, brez pregleda izvirnika.
  Spremenjene odločitve O4, O5, O6 in O8; pravila zgoraj so že popravljena, **številke prejšnjega vnosa ne veljajo več** (vir je `balance.js`).
  - **Glavne številke:** baza 500 HP (+200 z dobo), nova doba 1100 XP, uboj vrne 10 % zlata, strelci doseg 700, mesti za stolp 100 in 200, stolpa 80 / 110, posebni napad na 60 s, čreda 40 škode.

    | Cilj | Meja | Izmerjeno | |
    |---|---|---|---|
    | Mešana vojska (stalen vrstni red) proti enovrstni | ≥ 65 % | oklep 84, pehota 100, strelec 100 | ✅ |
    | Prilagodljivi AI proti enovrstni | ≥ 65 % | 100 / 100 / 100 | ✅ |
    | Trikotnik, 1. in 2. doba | ≥ 60 % | 100 / 100 / 100 in 60 / 100 / 100 (pehota proti ščitonoši je na meji) | ✅ |
    | Baza pade pred 10:00 | ≥ 90 % | 100 % | ✅ |
    | Srednje trajanje | 5–8 min | 5:40 (10–90 %: 3:49–7:27) | ✅ |
    | Kdor vodi pri 3:00, zmaga | 55–75 % | 60 % | ✅ |
    | Varčevanje za skupino proti sprotnemu pošiljanju (brez stolpov) | 35–65 % | **68 %** | ❌ |
    | Vsak tip AI proti drugemu | 30–70 % | napadalec : zbiralec 42, napadalec : stolpar 56, **stolpar : zbiralec 79** | ❌ |

    Zadnja cilja sta nova: nadomeščata »doba proti sposobnosti« in »valovi proti napadu«, ki brez skupnih izkušenj in Drži nimata pomena. Nova doba pride srednje pri 2:19.
  - Pri 5 % zlata za uboj bi tudi tipi AI ostali v mejah (56 / 63 / 67), a bi ubijanje skoraj nič ne prineslo; zato je ostalo 10 %.
  - **Preverjeno:** testi, hash in zrcalni izid; brskalnik 375×812, 812×375 in 1280×800, konzola brez napak. Cela partija prek gumbov (klikal jih je skript, zmaga proti Napadalcu v 1:37);
    druga doba, prodaja stolpa in vlečenje kamere posebej. **Ni preverjeno:** pravi telefon, zvok na posluh, sličice na sekundo, zabavnost.
  - Po odločitvi A so prompti 02, 03 in 04 usklajeni z eno kolono, brez Naprej / Drži in z brezplačnim posebnim napadom.
- **26. 12. 2026 — faza 02, motor** (`8800797` simulacija, `8e242e0` AI, `a9a71a5` orodje, `6a3734e` vmesnik). Cela partija čez pet dob proti AI, 3 težavnosti × 3 osebnosti. Vir številk je `games/lane-wars/balance.js`.
  - **Najpomembnejša najdba:** ponavljanje **same elite** je s številkami iz prototipa premagalo tudi Težko v **100 %** partij (vzorec 18–30), v dobri minuti. Matrika AI tega ni pokazala, ker AI-ji tako ne igrajo;
    opaženo je bilo šele v brskalniku. Popravek: elita vseh dob stane 20 % več in ima 20 % manj HP in škode (mamut 265 zlata, 336 HP, 36 škode; vitez 340 / 560 / 61). Zdaj proti Težko zmaga v 2 %.
    **To je edina sprememba enot prvih dveh dob**; uporabnik naj pove, ali mamut še deluje dovolj močno. Orodje ima za to nov sklop `vzorci`, testi varovalo.
  - **Cilji** (`node tools/lane-wars-tune.mjs`, seme 1, 7680 partij, 69 s; trije krogi uglaševanja in dodaten popravek elite):

    | Cilj | Meja | Izmerjeno | |
    |---|---|---|---|
    | Mešana vojska (šest stalnih vrstnih redov) proti enovrstni, 1. doba | ≥ 65 % | 100 / 100 / 100 | ✅ |
    | Enako čez vse dobe | ≥ 65 % | oklep 68, **pehota 10**, strelec 100 | ❌ |
    | Prilagodljivi AI proti enovrstni, 1. doba in vse dobe | ≥ 65 % | 100 / 100 / 100 in 95 / 98 / 100 | ✅ |
    | Trikotnik, vseh pet dob | ≥ 60 % | 60–100 (najnižje sabljač proti grenadirju 60) | ✅ |
    | Baza pade pred 10:00 | ≥ 90 % | 100 % na vseh težavnostih | ✅ |
    | Srednje trajanje (Lahko · Srednje · Težko) | 5–8 min | **4:57** · 5:18 · 5:34 | Lahko ❌ |
    | Kdor vodi pri 3:00, zmaga | 55–75 % | 65 · 62 · 64 | ✅ |
    | Varčevanje za skupino proti sprotnemu pošiljanju | 35–65 % | 38 % | ✅ |
    | Osebnosti (napadalec : zbiralec · napadalec : stolpar · stolpar : zbiralec) | 30–70 % | Lahko 63 · **75** · 43, Srednje 38 · 58 · 44, Težko 66 · 39 · 56 | Lahko ❌ |
    | Srednje proti Lahko, Težko proti Srednje | 70–90 % | **92**, 85 | prvi ❌ |
    | Dosežena doba v povprečju (Lahko · Srednje · Težko) | ≥ 4 | **3,2** · 4,2 · 4,6 | Lahko ❌ |
    | Vsaka enota se izplača (zmage Težko brez nje) | ≤ 53 % | **za elito ni veljalo, glej naslednji vnos**; ostalo v meji razen: **ostrostrelec 56, droid 56, laserski strelec 55** (200 partij, šum ± 3,5) | ❌ |
    | Novo: ponavljanje istega vrstnega reda proti Srednje | ≤ 75 % | **oklep + strelec 93, oklep + 2 strelca 83**, ostalo ≤ 73 | ❌ |
    | Novo: isto proti Težko | ≤ 50 % | **elita + strelec 55**, ostalo ≤ 42 | ❌ |

    Čas ene partije v Node: 8,6 ms (1,5 µs na korak). Nova doba pride pri 2:14, 3:20, 4:15 in 5:05 (Težko).
  - **Pomen zgrešenih:** sama pehota čez vse dobe premaga vojsko, ki se ne prilagaja, prilagodljivemu AI pa ne. Srednje premaga preprosto »oklep spredaj, strelec zadaj«, kar je tudi smiselna taktika človeka.
    Ob kovačnici in rudniku (04) meritev ponovi.
  - **Druge izbire:** izkušnje s časom rastejo po dobah (2, 10, 13, 16 na sekundo), pragovi 1100 / 1100 / 1100 / 1200; dohodek je ves čas 8. Vsaka doba ima dva stolpa (hiter, območni), zato mesto za stolp odpre izbiro;
    prodaja je v istem oknu (prej dva pritiska). Kritje zmanjša škodo strelcev stoječi enoti za 25 % (pešak, oklepno vozilo). Poljski top je elitni strelec, ostala elita je oklep.
    Skrit zavihek: igra nadoknadi do 10 s, nato počaka na pavzi.
  - **Preverjeno:** 22 testov igre; vsi testi repoja 1478 od 1479 (padla je časovna meritev karte Aluminijade, 194 ms; ponovljena sama uspe, 57 ms). Brskalnik 375×812 in 1280×800; cela partija do 5. dobe v 6:38
    (igral jo je skript prek gumbov pri ×4, poraz proti Težko); čisto nalaganje brez napak v konzoli. Okno brskalnika je bilo skrito, zato je sličice poganjal časovnik.
    **Ni preverjeno:** pravi telefon, ležeče, dotik s prstom, zvok na posluh, sličice na sekundo, tipkovnica v brskalniku, zabavnost poznih dob.
  - Hash vzorčne partije: `2bbc7579` (`node tools/lane-wars-tune.mjs --samo hash`); **zamenjan v naslednjem vnosu**.
- **26. 12. 2026 — faza 02, popravek po prvih partijah uporabnika** (`92c7844`). Uporabnik je dvakrat zmagal, obakrat večinoma s pehoto: Zbiralec · lahko v 4:40, Napadalec · srednje v 5:50 (do 5. dobe). O eliti: »malo predrago je ja, vmes me že oni napada, pa ni cajta«.
  - **Napaka v prejšnjem vnosu:** AI je elito načrtoval, po 8 s varčevanja pa opustil. Težko je v 90 partijah ni kupil niti enkrat, zato meritev »vsaka enota se izplača« za elito ni veljala. Zdaj varčuje do 40 s, v nevarnosti pa pošlje navadno enoto.
  - **Manjša elita:** cena, HP in škoda vseh petih × 0,755 (mamut 200 / 254 / 27, vitez 255 / 423 / 46, top 315 / 483 / 79, tank 380 / 997 / 100, mech 435 / 1208 / 166, polje mecha 360). Samo nižja cena ne gre: že pri 250 zlata je elita + strelec premagala Težko v 88 %.
  - **Meritev** (seme 1, 7680 partij, 63 s). Drži tudi, kar je bilo prej zgrešeno: osebnosti na vseh težavnostih 41–63 %, Srednje proti Lahko 89 %, ponavljanje istega proti Težko ≤ 47 % (elita + strelec 8 %). Težko proti Srednje 85 %, trajanje Srednje 5:16 in Težko 5:23, doba 4,2 in 4,4.
  - **Še zgrešeno:** sama pehota proti stalni mešanici čez vse dobe (10 %), oklep + strelec proti Srednje 90 % in oklep + 2 strelca 80 % (meja 75), Lahko traja 4:10 in pride do dobe 2,9, Težko brez kijaša 57 % (meja 53).
    **Ni merljivo:** vitez, top, tank in mech, ker jih Težko skoraj ne kupi (≤ 0,08 na partijo); orodje jih zdaj izpiše posebej. Poznim elitam se posveti v 04, ko rudnik poveča dohodek.
  - Preverjeno s 23 testi igre in orodjem; vsi testi repoja in brskalnik po tem popravku **niso** bili ponovljeni (spremenjene so samo številke in izbira enot AI).
  - Hash vzorčne partije: `6d37e677`; **zamenjan v naslednjem vnosu**.
- **26. 12. 2026 — faza 02, obramba AI** (`65bd550`). Uporabnik je tretjič zmagal (Napadalec · srednje, 4:37, spet večinoma pehota): »na koncu je malo pozabo se branit«.
  - **Vzrok:** AI je nevarnost prepoznal šele pri dveh enotah pred bazo, pred eno pa je varčeval za dražjo enoto, skupino, stolp ali novo dobo. V 48 od 90 partij na Srednje in 55 na Težko je bila ena stran vsaj 3 s zapored brez obrambe, čeprav je imela zlato.
  - **Popravek:** že ena enota pred bazo, ki je vredna več od njegove vojske, pomeni »pošlji takoj, kar si lahko privoščiš«. Zdaj 0 od 90 na Srednje in Težko, 2 na Lahko. Lahko se odziva malo hitreje (premor 35–80 korakov namesto 50–110, slaba izbira 30 % namesto 35 %).
  - **Meritev** (seme 1, 7680 partij): trajanje 5:56 · 6:42 · 7:00, doba 4,3 · 4,9 · 4,9 (Lahko · Srednje · Težko); Težko proti Srednje 77 %; ponavljanje istega proti Srednje ≤ 60 % in proti Težko ≤ 30 % (prej oklep + strelec 90 in 47).
  - **Še zgrešeno:** sama pehota proti stalni mešanici čez vse dobe (8 %); stolpar proti zbiralcu 26 % na Lahko in 28 % na Težko, napadalec proti stolparju 73 % na Lahko; Srednje proti Lahko 92 %; kdor vodi pri 3:00 na Težko, zmaga v 52 %;
    Težko brez enote (meja 53): **laserski strelec 77, plazma ščitnik 64**, grenadir 57, lokostrelec, ostrostrelec in vozilo 54. Peta doba je zdaj del skoraj vsake partije, zato jo v 04 uglasi (tudi elite, ki jih AI še ne kupuje).
  - Preverjeno s 24 testi igre in orodjem; brskalnik in vsi testi repoja niso bili ponovljeni. Hash vzorčne partije: `640c2ece`; faza 03 ga ne sme spremeniti.
- **26. 12. 2026 — faza 03, videz, zvok in vmesnik** (`c12afaf`, `ed48dfc` in zaključni popravki). Simulacija, številke in AI so nedotaknjeni; hash je še vedno `640c2ece`.
  - **Izris:** vsaka doba ima svoje nebo, dve plasti s paralakso, tla, bazo in dva stolpa. Razred pove oblika (pehota ozka, strelec trikoten plašč in dolgo orožje, oklep oglat s ščitom, elita velika z zastavo), stran pa
    svetlost, smer in znak (moj poln in svetel, njegov temen z obrobo). Sličice se narišejo enkrat in shranijo, zato je izris poceni.
  - **Občutek:** izstrelki po orožjih, eksplozije, prah, padci, razpoke in ogenj na poškodovani bazi, stresljaj, zaustavitev 45–70 ms ob velikem udarcu (največ enkrat na 0,9 s). Pasice za novo dobo, posebni napad, elito, bazo pod četrtino, zaostritev in konec.
  - **Vmesnik:** gumbi s sličico, ceno in razlogom (»še 🪙 41«, »steza polna«), podatki o enoti na dolg pritisk ali desni klik, zemljevidek s tehtnico moči, pet namigov v prvi partiji, konec z `ui.results` in najkoristnejšo enoto
    (cena uničenih enot + škoda bazi). Kartici s stolpi in podatki sta zgoraj, da ne prekrijeta boja.
  - **Izmerjeno** (brezglavi Edge, 2×20 enot z učinki in posebnim napadom, dobe 1, 3 in 5): 1280×800 in 375×812 vsaj 230 sličic na sekundo, enako pri štirikrat upočasnjenem procesorju; najdaljša sličica 48 ms (cilj 60 in 40).
    Upočasnjen je samo procesor, ne grafični čip, zato to ni meritev telefona. Glasnost zvokov je izmerjena (vrhovi 0,08–0,54), ne poslušana.
  - **Preverjeno:** partija samo z dotikom (zmaga v 5:34, obe strani v 5. dobi) in ena samo s tipkovnico (2:58), obe je igral skript s pravimi dogodki dotika oziroma tipk pri ×4; »Še enkrat« z enim dotikom oziroma Enter; posnetki vseh dob pri 375×812,
    812×375 in 1280×800 z 2×20 enotami, tudi v sivinah; `prefers-reduced-motion`; konzola brez napak. Vsi testi repoja 1484 od 1484 v enem procesu, po zadnjih drobnih popravkih napisov še testi igre 27 od 27.
  - **Ni preverjeno:** zvok na posluh, pravi telefon, cel zaslon ob obratu na napravi, ali uporabniku tempo pasic in stresljaj ustrezata.
  - V vgrajenem brskalniku skrito okno vsako risano stran upočasni na okoli 12 sličic, zato tam zmogljivosti ne meri.
- **26. 12. 2026 — dodana faza 04b** (uporabnik): osnovna grafika in animacije pridejo takoj za 04 in pred objavo, ne več v fazi 10. Številke poznejših faz ostanejo. Gib iz sestavljenih delov še ni preizkušen, zato je v 04b najprej poskus s štirimi liki in odločitev C.
- **26. 12. 2026 — faza 04, kovačnica, rudnik, dnevni izziv in priprava huba** (`5a951d4`, `5d05d5c` in zaključni popravki). Igra ostane `"soon"`, oddaja je izklopljena (`LIVE = false` v `report.js`).
  - **Rudnik se ob 5:00 izčrpa** (odstopanje od prompta). S trajnim dohodkom je bil premočan: +2 zlata na sekundo je AI z naložbami dal 79 % zmag, +1 pa 87 %; tudi za polovico dražji rudnik ni pomagal, ker v zrcalni partiji že +10 % dohodka odloči skoraj vse.
  - **Številke zunaj naložb:** pozna elita stane manj (vitez 215, top 265, tank 320, mech 370; prej 255 / 315 / 380 / 435), laserski strelec 125 (prej 140). HP in škoda so nespremenjeni.
  - **Cilji** (`node tools/lane-wars-tune.mjs`, seme 1, faktor 0,7–0,8; trije krogi in popravek elite):

    | Cilj | Meja | Izmerjeno | |
    |---|---|---|---|
    | AI z naložbami proti AI brez njih (Lahko · Srednje · Težko) | 50–65 % | **48** · 61 · 62 | Lahko malo pod |
    | Najprej poln rudnik proti zgodnjemu napadu | ≤ 55 % | 6 · 15 · 14 | ✅ |
    | Mešana proti enovrstni, 1. doba · vse dobe (brez naložb) | ≥ 65 % | 100 / 100 / 100 · oklep 69, **pehota 10**, strelec 100 | ❌ kot prej |
    | Prilagodljivi AI proti enovrstni | ≥ 65 % | 100 povsod | ✅ |
    | Trikotnik, vseh pet dob | ≥ 60 % | 60–100 | ✅ |
    | Baza pade pred 10:00 | ≥ 90 % | 100 % | ✅ |
    | Srednje trajanje (Lahko · Srednje · Težko) | 5–8 min | 5:50 · 6:33 · 6:47 | ✅ |
    | Kdor vodi pri 3:00, zmaga | 55–75 % | 71 · 55 · **54** | Težko tik pod |
    | Osebnosti med seboj | 30–70 % | Lahko 42–59, Srednje 36–63, Težko **stolpar proti zbiralcu 23**, ostalo 59 in 67 | ❌ Težko |
    | Srednje proti Lahko · Težko proti Srednje | 70–90 % | **95** · 77 | prvi ❌ |
    | Dosežena doba | ≥ 4 | 4,2 · 4,9 · 4,9 | ✅ |
    | Ponavljanje istega proti Srednje · Težko (tudi s kovačnico v enem razredu) | ≤ 75 · ≤ 50 % | največ 69 · 33 | ✅ |
    | Težko brez enote | ≤ 53 % | laserski strelec 49 (prej 77), plazma 51 (prej 64); **ostrostrelec 66** (en krog prej 57), grenadir 55 | ❌ |
    | Dnevni izziv, 200 dni, Težko namesto igralca | 60–95 % | 77 %, noben dan brez poti do zmage | ✅ |

  - **Pozne elite ostajajo nedosegljive za AI:** vitez 0,06 na partijo, top 0,01, tank in mech 0. Tudi trikrat večja želja po eliti tega ne spremeni: AI ima redko dovolj miru, da bi zanje privarčeval. Ali se igralcu splačajo, ni izmerjeno.
    Možnosti za pozneje: krajša izdelava, še nižja cena ali daljše varčevanje AI ob prednosti.
  - **Spremembe pravil:** `SIDE_RULES` v `mods.js` našteva pravila, ki delujejo za vsako stran posebej (prej jih je simulacija več tiho prezrla). Skupna pravila (dolžina, razmik, čas zaostritve in konca) in neznane lastnosti javijo napako.
    Test za vsako dovoljeno pravilo preveri, da spremeni partijo in da velja samo za svojo stran.
  - **Dnevni izziv:** dan določi osebnost, začetno dobo (1.–3.), seme in enega od desetih modifikatorjev, ki velja za obe strani; nasprotnik je vedno Srednje. Zmaga 1000–2000 točk, brez zmage največ 900. Poskus se porabi ob začetku; pri dveh napravah velja prej začeti.
  - **Za objavo** (korak 2): `LIVE = true`, stanje v `games.json`, `ACH` v `shared/achievements.js` in `QUESTS` v `games.json` (oba seznama čakata v `report.js`, nalogam dodaj `from`). Dosežki v katalogu še niso, da profil ne kaže nedosegljivih. Test pade, če se `LIVE` in stanje ne ujemata.
  - **Preverjeno:** 35 testov igre; vsi testi repoja 1499 od 1500 (padla je časovna meritev karte Aluminijade, 192 ms; ponovljena sama uspe, 135 ms). Brskalnik v `?offline=1`: 375×812, 812×375, 1280×800; cel dnevni izziv (igral ga je skript prek gumbov, poraz s 438 točkami, vpisan kot poskus, ki šteje), porabljen poskus po osvežitvi, nakupi s klikom in tipkami Z / X / C / M; konzola brez napak, tudi na nadzorni plošči.
  - **Ni preverjeno:** shranjevanje dnevnega poskusa v pravo bazo, zmaga v brskalniku, pravi telefon, sličice na sekundo (okno je bilo skrito, zanko je poganjal časovnik), ali so naložbe zabavne.
  - Hash vzorčne partije: `39e771c9`; faza 04b ga ne sme spremeniti.
- **26. 12. 2026 — faza 04b, 1. del: poskus z deli** (`1e36754` in zaključni popravki). Simulacija nedotaknjena, hash `39e771c9`. Odločitev C: potrjena isti dan.
  - **Deli iz AI slik se sestavijo.** Codex nariše en list 1024×1024 z ločenimi deli lika (telo brez udov, roka z orožjem, druga roka, nogi); izrezi in sklepi so v `art/liki.js`. Nogo koda sama razreže na stegno, golen in stopalo. Barva strani je na sliki živa magenta, ki jo `lutke.js` prebarva.
  - **Gibi** (`gibi.js`, čista logika): faza hoje sledi prevoženi poti, zato stopalo ne drsi; hitrejši lik dela daljše korake. Udarec je ob času 0, priprava se začne prej po napovedi iz stanja (`doUdarca`); pračarjev kamen odleti 240 ms prej in prileti ob zadetku. Prehode meša `gibalec.js`. Tudi klasični liki imajo zdaj vrh zamaha ob zadetku.
  - **Slike:** 4 liki, 3 plasti ozadja, baza; skupaj 601 KB (meja dobe 1,2 MB). Niso commitane: manifesti v repoju so prazni, zato commitana igra riše klasično. Po potrditvi commitaj `art/*/img`, `STATUS.md`, `runs.json`, `review.json` in dodaj vir v `CREDITS.md`.
  - **Poraba Codexa:** okoli 9 % peturnega okna in 1 % tedna za 8 slik.
  - **Izmerjeno** (brezglavi Edge, 2×20 enot, procesor 4× upočasnjen, slike / klasična): 1280×800 46 / 57, 375×812 55 / 73, 812×375 47 / 53 sličic na sekundo. Upočasnjen je samo procesor, ne grafični čip; meritev med krogi niha za okoli 10.
  - **Še ni dobro:** sličice na gumbih in stolpi so še klasični; ob stiku z mamutom se pehota malo prekriva; tretji stolp pred naslikano bazo skoraj visi v zraku; med dobama se sloga mešata, dokler druge dobe niso narisane. Gibov v vidnem oknu v živo nisem ocenjeval, pregledani so po zaporednih sličicah.
  - **Naslednje:** po »potrjena« commit slik in 2. del (ostale štiri dobe, stolpi, ikone); po »popravi« največ dva kroga; po »ostane zdajšnja« ostanejo novi gibi v kodi, manifesti prazni.
- **26. 12. 2026 — faza 04b, 2. del: vseh pet dob** (`1e36754`, `a7ebed2`, `4bd8c13`, `139c2cb`, `df62308`, `2252b3d`, `fec488d`). Odločitev C: potrjena. Simulacija nedotaknjena, hash `39e771c9`.
  - **Narejeno:** 20 enot, 5 ozadij po tri plasti, 5 baz, 10 stolpov z nosilci, ikone gumbov iz istih slik. Nastavitev »Grafika« preklopi na klasično; ta je tudi rezerva, če se slika ne naloži.
  - **Gibi po tipih** (`TIP` v `gibi.js`): sekač, prača, ščit, jezdec, lok, puška, met, top, vozilo, mech. Kolesa in gosenice se vrtijo po prevoženi poti, top in tank suneta nazaj, mech med pripravo nabira žar.
  - **Prekrivanje pehote z elitami** je popravljeno samo v izrisu (`razmakni` v `render.js`). Slike naslednje dobe se naložijo vnaprej (`vnaprej`).
  - **Izmerjeno** (brezglavi Edge, 2×20 enot, procesor 4× upočasnjen, vse dobe, tri velikosti): 161–229 sličic na sekundo. V 1. delu je bilo 46–55; takrat je bil računalnik verjetno obremenjen, zato tisti in ti rezultati niso primerljivi. Upočasnitev je preverjena s kontrolno zanko (34 → 149 ms).
  - **Velikost slik:** skupaj 3002 KB (meja 6 MB). **Poraba Codexa** ob koncu: 47 % peturnega okna, 9 % tedna.
  - **Testi:** Vsi testi repoja 1504 od 1504.
  - **Še ni dobro:** v gneči pri topu in tanku se pehota še malo prekriva; ko sta strani v različnih dobah, stojijo skupaj liki iz različnih dob (tako je tudi v pravilih); gibi so pregledani po zaporednih sličicah, v živo v vidnem oknu jih še ni ocenil nihče; pravi telefon ni preizkušen.
  - **Naslednje:** 04c (ravnovesje in preverjanje), šele nato objava.

- **26. 12. 2026 — faza 04c, ravnovesje in preverjanje pred objavo** (`fa488cf` ravnovesje, `eaf4e09` vmesnik). Trije krogi uglaševanja. Igra ostane `"soon"`, `LIVE = false`.
  - **Sama pehota je res prevladovala, a tega prejšnje meritve niso pokazale.** Nov »smiseln igralec« (`tools/lib/lane-wars-igralec.mjs`: nova doba takoj, posebni napad na skupino, dva stolpa, rudnik, kovačnica, obramba) je s pehoto
    v skupinah po štiri premagal Težko v 99 % in smiselno mešano vojsko v 85–100 %. Slepo ponavljanje pehote proti Težko pri tem zmaga v 0 %. To pojasni uporabnikove zmage s pehoto po fazi 02.
  - **Pozne elite niso bile predrage, steza je bila prazna.** Enote se do 5. dobe podražijo za dvakrat, dohodek pa je ostal 8, zato je bilo na stezi povprečno 0,7 enote na stran. Niti 35 % nižja cena ni pomagala, ker nihče ni mogel varčevati.
  - **Spremembe:** dohodek po dobah 8 / 9 / 10 / 12 / 14; pehota se izdeluje 3 s (prej 2,5) in ima 5 % manj HP, droid udari 92 (prej 87); strelci +10 % HP in +4 % škode; oklep okoli 5 % dražji, grenadir 485 HP (prej 500); elita se izdeluje 5 s (prej 8) in stane
    210 / 220 / 265 / 300 / 340; kovačnica 100 / 150 / 210. AI si zapomni, kaj je nasprotnik pošiljal zadnjih 30 s (prej je ob prazni stezi pozabil), Težko močneje odgovarja na sestavo, Lahko se malo hitreje odziva.
  - **Cilji** (seme 1, faktor 0,8–1; proti pehoti in vzorci ponovljeni s semenom 2, enaka slika):

    | Cilj | Meja | Prej | Zdaj | |
    |---|---|---|---|---|
    | Srednje proti Lahko · Težko proti Srednje | 70–90 % | 93 · 79 | 88 · 85 | ✅ |
    | Stolpar proti zbiralcu, Težko (ostali pari vseh težavnosti) | 30–70 % | 16 | 41 (41–63) | ✅ |
    | Trajanje (Lahko · Srednje · Težko) | 5–8 min | 5:57 · 6:33 · 6:48 | 5:51 · 6:43 · 6:47 | ✅ |
    | Kdor vodi pri 3:00, zmaga | 55–75 % | 66 · 57 · 52 | 70 · 58 · 58 | ✅ |
    | Trikotnik, vseh pet dob | ≥ 60 % | 60–100 | 63–100 | ✅ |
    | **Novo:** smiselna mešana vojska proti smiselni pehoti (posamič · v skupinah) | ≥ 60 % | 100 · 0–15 | 99 · 96 | ✅ |
    | **Novo:** smiselna pehota v skupinah proti Težko | ≤ 50 % | 99 | 34 | ✅ |
    | Dnevni izziv, 200 dni | 60–95 %, vsak dan rešljiv | 77 % | 75 %, vsi rešljivi | ✅ |
    | Težko brez ene enote | ≤ 53 % | ostrostrelec 58, grenadir 54 | ostrostrelec 48; kijaš 56, ostalo ≤ 54 | šum ± 3,5 |
    | Igralec z elito ene dobe proti sebi brez nje | 45–65 %, ≥ 0,5 × na partijo | ni bilo merjeno | mamut 44 (0,9 ×), vitez 58 (0,4 ×), top 48 (0), tank 56 (0,1 ×), mech 55 (0,5 ×) | ❌ top, tank |
    | Ponavljanje istega proti Težko | ≤ 50 % | ≤ 33 | oklep + strelec 52 (s kovačnico tudi 52), elita + strelec 50, sama elita 0 | na meji |
    | Ponavljanje istega proti Srednje | ≤ 75 % | ≤ 69 | **oklep + strelec 94**, elita + strelec 73 | ❌ |
    | Z naložbami proti brez (Lahko · Srednje · Težko) | 50–65 % | 48 · 61 · 62 | 51 · 61 · **70** | ❌ Težko |
    | Najprej poln rudnik proti zgodnjemu napadu | ≤ 55 % | ≤ 15 | 33 · 51 · **71 (stolpar)** | ❌ stolpar |

  - **Spremenjena cilja:** »stalna mešanica proti sami pehoti, vse dobe« (43 %, prej 10) ni več cilj, ker takšne vojske ne pošilja ne igralec ne AI; nadomeščata ga novi vrstici s smiselnim igralcem. Proti Srednje pehota nima več zgornje meje
    (v skupinah zmaga v 99 %, mešana v 92 %): Srednje premaga vsak igralec, ki smiselno varčuje in kupuje stolpe.
  - **Zgrešeno in zakaj ostane:** top in tank igralec še vedno redko privarčuje, Težko jih kupi 0,03–0,04 × na partijo (vitez 0,2 ×, mech dovolj za meritev). Še nižja cena je takoj vrnila past iz faze 02: pri 200 / 200 / 245 / 290 je elita + strelec premagala Težko v 86–90 %.
    Oklep + strelec proti Srednje je smiselna taktika in dober prvi recept za začetnika; če bo uporabniku prelahko, okrepi Srednje, ne slabi enot.
  - **Vmesnik:** pri 375 px so vsa besedila na gumbih cela v vseh petih dobah (izmerjeno); pehota se ob topu in tanku ne riše več čez cev (samo izris).
  - **Preverjeno:** zmaga proti Zbiralcu na Srednje v 6:06 (skript, enote prek gumbov, ostali ukazi neposredno), prej dva poraza preprostejših skriptov (7:16 in 6:43); konzola brez napak; posnetki 375×812, 812×375, 1280×800. Brezglavi Edge, 2×20 enot z elito, brez upočasnitve procesorja:
    okoli 150 sličic na sekundo v vseh treh velikostih, posamezen zastoj do 112 ms. Vsi testi repoja 1507 od 1507 (42 testov igre).
  - **Ni preverjeno:** sličice v vidnem oknu (okno aplikacije je bilo med meritvijo skrito), shranjevanje dnevnega poskusa v pravo bazo (čaka uporabnikovo dovoljenje), pravi telefon, zvok na posluh, občutek novega tempa.
  - Hash vzorčne partije: `cd640501`. **Naslednje:** uporabnik preizkusi, nato odločitev B in objava po koncu [04](04-ekonomija-objava.md).
- **26. 12. 2026 — objava (odločitev B)**, uporabnik: »objavi ono zaj ja«. `LIVE = true`, `"live"`, 8 dosežkov v katalogu, 5 nalog (od 27. 12. 2026), oznaka `daily`. Potrditve obsega faz 05–10 še ni.
  - **Nasvet ob porazu** (`advice` v `stats.js`): po partiji uporabnika (Napadalec · srednje, poraz 3:04, 26 od 30 enot pehota, 19 jih podrli strelci) zaslon pove, kateri razred je podrl največ enot in kaj poslati proti njemu.
  - **Popravljeno:** zaslon ob koncu je kazal vse XP igralca namesto XP te partije.
  - **Preverjeno** v `?offline=1`: kartica na nadzorni plošči, poraz na namizju in 375×812, dnevni izziv z oddajo (+20 XP, lestvica, porabljen poskus), konzola čista. **Ni preverjeno:** oddaja v pravo bazo.
  - **Testi:** v celotnem zagonu 1505 od 1508; tri uskladitve ob objavi (naslovna slika, adventni koledar, zapis dosežkov) so popravljene in prizadeti testi uspejo, celoten zagon po popravku ni bil ponovljen.
  - Uporabnik želi sodobnejši vmesnik (zgornji gumbi, zdravje baz, izbira enot): nova faza 04d.
- **26. 12. 2026 — faza 04d (prenova vmesnika)**, commita `3d3f27e` in `57ae6d6`.
  - **Slog:** prvi predlog (žive karte, okrogli gumbi) je uporabnik zavrnil: »da ne zgleda kot mobile game, daj bolj profi grafiko«. Potrjena smer: temna kovina z odtenkom dobe, tanek medeninast rob, umirjene barve, Barlow Condensed (Google Fonts, s sistemsko rezervo). **Tega sloga se držijo tudi naslednje faze.**
  - **Vrh** stoji na nebu (steza ima več prostora): grba z znakom dobe, vrstici zdravja s sledjo škode, ura, sklop gumbov, nasprotnikova sestava. **Karte** so portreti pred naslikanim ozadjem dobe; zastor se umika z zlatom. Vrsta ima pet mest s sličicami.
  - **Dejanja:** stolpi in naložbe manjši, nova doba in posebni napad velika. Isti slog imajo kartice, namigi, pasice, meni in konec igre. Ikone so v novem `znaki.js`; emojijev v vmesniku ni več (ostajajo avatarji in rezervna ikona menija).
  - **Odstopanji od prompta:** lik ne gleda čez rob karte; na telefonu karta ne kaže lastnosti enote (je v podatkih na dolg pritisk).
  - **Preverjeno** v brezglavem Edgu: 375×812, 812×375, 1280×800, vseh pet dob brez odrezanih besedil; vse tipke razen številk v oknu naložb, dotik, preklic, dolg pritisk, razlog zavrnitve; vsi gumbi imajo ime; klasična grafika; konzola čista. 2×20 enot pri 4× počasnejšem procesorju: 158 sličic na sekundo. Hash `cd640501`, testi igre 43 od 43.
  - **Ni doseženo:** mesta v vrsti izdelave so na ležečem telefonu 38×44 px (prej 32×34). **Ni preverjeno:** pravi telefon, `prefers-reduced-motion` v brskalniku.
- **27. 12. 2026 — napisan sklop 3** (prompti 05–08), samo dokumenti, brez zagona testov in meritev.
  - **Uporabnik:** celoten sklop 05–08; steze na telefonu ena nad drugo; 15 unikatnih enot s slikami; o igranju »Dobro je, kot je«.
  - **Najdeno v kodi:** glej »Kaj od priprave res deluje«. Pravilo zastave iz starega prompta (»drži jo, kdor stoji ob njej«) v tej igri ne more delovati, karavana pa bi v eni koloni zaprla stezo svojim; obe pravili sta v promptih zamenjani.
  - **Tri potrditve uporabnika sredi faz:** izris treh stez (05), slike prvega ljudstva (06), prvo poglavje (07).
  - Meje in številke v promptih so izhodišča, niso izmerjene. **Naslednje:** faza 05.
- **27. 12. 2026 — faza 05, steze in zastava** (`3c9fd57` simulacija in AI, `d83df81` izris, zaključni commit). Izris treh stez je uporabnik potrdil brez popravkov. Ena steza je nespremenjena: hash `cd640501`, enak izid v 162 od 162 partij stare in nove kode.
  - **Zemljevidi** (`maps.js`): brez sprememb pravil so se partije končale v 1–3 minutah. Zadeva prazne steze: izdelava traja 3 s, preboj do baze pa skoraj enako. Pomagalo je troje: AI na več stezah vidi nevarnost že na 80 % steze, vsak postavi prvi stolp takoj (strelja na vse steze),
    zemljevid pa da obema stranema +100 začetnega zlata, +400 HP baze in +3 (dve stezi) ali +5 (tri) zlata na sekundo.
  - **Zastava:** enota mora priti do 200 od nje, nasprotnikove pa ne sme biti v 700. +1 zlata na sekundo do 5:00. Lastnika menja 25–30-krat na partijo, zato je sporočilo samo vrstica ob strani, brez pasice.
  - **Cilji** (`--samo zemljevidi`, seme 1, faktor 0,7; Srednje · Težko):

    | Cilj | Meja | Dve dolini | Bližnjica | Trije prelazi | |
    |---|---|---|---|---|---|
    | Baza pade pred 10:00 | ≥ 90 % | 100 · 100 | 100 · 100 | 100 · 100 | ✅ |
    | Srednje trajanje | 5–8 min | 6:27 · 6:25 | 6:19 · 6:07 | 6:23 · 6:02 | ✅ |
    | Težko proti Srednje | 70–90 % | 79 | 79 | **69** (seme 2: 75) | na meji, šum ± 4 |
    | Prvi prevzem zastave zmaga | ≤ 65 % | — | 48 · 50 | 50 · 41 | ✅ |
    | Igralec, ki stezo izbira, proti istemu na eni | ≥ 60 % | 100 | 100 | 100 | ✅ |
    | Najmanjši delež enot na stezi | ≥ 20 / 12 % | 49 · 48 | 45 · 48 | 25 · 28 | ✅ |
    | Dnevni izziv, 200 dni od 28. 12. | 60–95 %, rešljivi | 74 | 79 | 68 | ✅ skupaj 74 %, vsi rešljivi |

  - **Za fazo 06:** AI z naložbami proti AI brez njih (Lahko · Srednje · Težko): Dve dolini 52 · 74 · 62, Bližnjica 50 · 68 · 59, Trije prelazi 70 · 72 · 46. Smiseln mešani igralec proti Srednje · Težko: 84 · 30, 87 · 43, 83 · 43. Enot na stezah je v povprečju 1,6–1,9 na stran.
    Desetina partij na Težko se na Dveh dolinah še vedno konča pred 2:00.
  - **Izris:** ena baza na sredini, obzidje jo poveže s stezami; na ležečem telefonu se polje navpično premakne k izbrani stezi, zgornja je takrat delno za vrstico z bazama. Vrstica zemljevidka je tam visoka 12 px, steze se izbirajo tudi z dotikom bojišča.
  - **Dnevni izziv:** zemljevid od 28. 12. 2026 (`DAILY_MAPS_FROM`). Dosežka `dve-fronti` in `zastavonosa`, na koncu partije čas z zastavo.
  - **Preverjeno** v brezglavem Edgu (vnos je pošiljal skript s pravimi dogodki, ×4): cele partije na Treh prelazih z dotikom 375×812 (zmaga, Lahko) in 812×375 (zmaga, Lahko, 5. doba) ter samo s tipkami 1280×800 (poraz, Srednje, 6:48); dnevni izziv na treh stezah z zamaknjeno uro, porabljen poskus po osvežitvi; konzola čista.
  - **Zmogljivost** (2×20 enot, procesor 4× upočasnjen): slike 107–165 sličic na sekundo. Klasična je v prvem krogu dala 38–175, v ponovitvi pa 26–198 tudi pri istem prizoru in na eni stezi, torej meritev moti obremenjen računalnik. Čas samega izrisa (mediana) je na treh stezah 1–4 ms, na eni 3–10 ms; za 40 sličic je na voljo 25 ms.
  - **Ni preverjeno:** pravi telefon, oddaja v pravo bazo, ali je izbiranje steze zabavno, `prefers-reduced-motion` v brskalniku.
  - Effort `medium` je zadoščal. **Naslednje:** faza 06.
- **27. 12. 2026 — poenostavljen meni** (O19, dodatek k fazi 05). Naključni tip se izžreba ob »Začni« in ni nikoli enak prejšnjemu v isti seji; »Še enkrat« obdrži istega nasprotnika, »Drug nasprotnik« vrne v meni. Kartica pred bojem ima sliko, slog in gumb »V boj«, sicer se zapre sama po 4,5 s (dnevni izziv 7 s, ker pokaže tudi pravilo dneva); do takrat ura stoji, v skritem zavihku počaka na gumb.
  Pod »Več možnosti« so tip, namigi in grafika. Stara shranjena izbira tipa se ne upošteva, da vsi začnejo z naključnim. `?ai=` začne takoj, brez kartice. Preverjeno v 375×812, 812×375 in 1280×800, testi igre 50 od 50, hash `cd640501`; vsi testi repoja niso bili ponovljeni.
- **27. 12. 2026 — faza 06, ljudstva in zaključno ravnovesje** (`20a6d87` in zaključni commit). Gorjani, Brodarji in Stepnjaki, 15 svojih enot (ena na dobo), šest posebnosti (odboj, popravilo, mreža, prebod, plen, bes), izbira za obe strani pod »Več možnosti«, znak na bazi in kartah, ljudstvi v dnevnem izzivu od 28. 12. 2026 (`DAILY_FACTIONS_FROM`), trije dosežki in tedenska naloga. Enote ljudstev niso v `s.def` partije brez ljudstev, zato je ta nespremenjena.
  - **Osnovne številke so zamrznjene.** Nov hash ene steze: **`93bf01db`** (prej `cd640501`). Edini razlog je rudnik: stopnja stane 120 zlata, prej 90.
  - **Odločitve za odprte točke:**
    | Točka | Prej | Zdaj | Odločitev |
    |---|---|---|---|
    | Naložbe na Težki | 69–70 % (meja 65) | 63 % (Lahko 52, Srednje 58) | rešeno z rudnikom 120 |
    | Najprej poln rudnik | stolpar 71 % (meja 55) | napadalec 20 · zbiralec 54 · stolpar 24 | rešeno; pri ceni 100 je bil zbiralec še 75–80 %, zato 120 |
    | Oklep + strelec proti Težko | 52 % | 50 % (elita + strelec 50) | ni zrasla |
    | Oklep + strelec proti Srednje | 94 % | 93 % | sprejeto kot dober prvi recept |
    | Poljski top in tank redko dosegljiva | 0 in 0,1 × | tank 0,1 × | ostane za 07, cene niso znižane |
  - **Pari** (AI Srednje in Težko skupaj, 414 partij na par, šum ± 2,5): ena steza G:B 47 · G:S 46 · B:S 54, proti »brez« 50 · 56 · 51; Trije prelazi 54 · 54 · 45, proti »brez« 55 · 46 · 53. Čez mejo je samo Brodarji proti »brez« na eni stezi (56).
  - **Smiseln igralec:** ena steza 45–55 v vseh šestih primerih. **Na Treh prelazih cilj ne drži:** G:S 70, B:S 21, B:brez 30. To je ena stalna taktika na obeh straneh; bonusi je v nobeni preizkušeni različici niso premaknili, AI proti AI pa je tam izenačen. V 07 zato na zemljevidih z več stezami ne sklepaj samo po njej.
  - **Enote:** vseh 15 se kupuje (0,9–17,7 × na partijo), zmage proti navadni na istem mestu 40–55 (igralec) in 45–56 (AI); najslabši je ribič pri igralcu (40). Ponavljanje ene svoje enote proti Težko 0–3 %, s strelcem ali oklepom največ 52 (Gorjani + strelec, meja 50, v šumu).
  - **Težavnost:** Srednje proti Lahko 87 %, Težko proti Srednje 81 %.
  - **Več stez:** vsi cilji sklopa `zemljevidi` držijo, Težko proti Srednje 79 · 79 · 70 %. Naložbe na Težki se na Treh prelazih ne izplačajo več (41 %, na Dveh dolinah 51, na Bližnjici 55); to je meja, čez katero rudnika ne draži več.
  - **Dnevni izziv:** 200 dni od 28. 12. z ljudstvi: 74 % zmag, vsak dan rešljiv (5 dni šele z drugim semenom).
  - **Zgrešeno in sprejeto:** elita pri igralcu: vitez 40 %, mech 68 % (cilj 45–65), mamut 0,4 × in tank 0,1 × na partijo; Težko brez kijaša 59, brez mečevalca in droida 55, brez grenadirja 54 (meja 53, šum ± 3,5); smiseln igralec proti Srednje z oklepom in pehoto 3 : 1 zmaga v 95 %, mešano 82–87 %. Številk zaradi tega ne spreminjam: popravek ene enote je v fazah 04 in 04c vsakič premaknil druge.
  - **Slike:** 15 likov (Codex ImageGen, en poskus na sliko), Gorjane je potrdil uporabnik. Na sliki konjenika je zadnja noga razrezana, zato `liki.js` za obe uporabi sprednjo. Vse slike igre skupaj 4,4 MB. Brez slik ostane rezervna risba iz `sprites.js`.
  - **Preverjeno** v brezglavem Edgu s kliki na karte (×4): cele partije Gorjani 375×812 (zmaga 2:16), Brodarji 812×375 (5:05, 5. doba), Stepnjaki 1280×800 na Treh prelazih (4:11, 5. doba) in Stepnjaki s klasično grafiko (2:09), vse proti Zbiralcu na Lahko; boj z vsako svojo enoto na 1280×800; meni, kartica nasprotnika in dnevni izziv z zamaknjeno uro (Gorjani proti Brodarjem). Konzola čista.
  - **Ni preverjeno:** pravi telefon, oddaja nalog in dosežkov v pravo bazo, ali so ljudstva zabavna in dovolj različna, ter partija do konca v dnevnem izzivu z ljudstvi.
  - **Naslednje:** faza 07, kampanja.
- **28. 12. 2026 — faza 07, prvi del: mehanika bitk in 1. poglavje.** Zemljevid kampanje, list bitke s ciljem in tremi zvezdicami, trak s ciljem med bojem, valovi, šef, karavana, prepovedi, »Lažje« po drugem porazu, napredek v `game_saves` (reža `napredek`). **Čaka potrditev uporabnika**, poglavja 2–5 še niso narejena.
  - **Osnovne številke nespremenjene**, hash ene steze je še `93bf01db`; nova polja stanja nastanejo samo, če jih bitka zahteva.
  - **Pravili:** v vsaki bitki je padec svoje baze poraz in padec nasprotnikove zmaga, ne glede na cilj. »Lažje« da 250 zlata več ob začetku in bazo × 2,5, prinese pa samo prvo zvezdico in XP kot Lahko.
  - **Meritve** (`node tools/lane-wars-tune.mjs --samo kampanja`, 24 partij, brez ljudstva; cilj: najboljša taktika 60–95 %, šef 45–85 %):
    | Bitka | Cilj | igralec | v skupinah | Težko napadalec | zbiralec | stolpar | Mediana |
    |---|---|---|---|---|---|---|---|
    | 1-1 Prva sled | podri bazo | 96 | 79 | 71 | 71 | 71 | 2:26 |
    | 1-2 Želvji zid | podri bazo | 79 | 71 | 79 | 54 | 79 | 4:23 |
    | 1-3 Volčja noč | preživi 3:30 | 33 | 71 | 0 | 63 | 17 | 3:30 |
    | 1-4 Pot soli | ustavi karavano | 92 | 13 | 75 | 25 | 63 | 3:11 |
    | 1-5 Beli mamut | ubij šefa | 63 | 67 | 42 | 54 | 75 | 3:23 |
  - **Ne drži povsem:** 1-1 je s 96 % tik nad mejo (v šumu, prva bitka naj bo lahka). Z ljudstvi (samo 12 partij na taktiko) najboljša taktika v 1-1, 1-2 in 1-4 večkrat doseže 100 %; najlažja je 1-2 s Stepnjaki (83–100 % z vsako taktiko). Prehodno je povsod.
  - **Preverjeno v brskalniku** (`?offline=1`): celo poglavje odigrano s kliki na gumbe pri 375×812 v pospešenem času (1-5 trikrat izgubljena, nato dobljena), zvezdice ostanejo po osvežitvi, zemljevid in list bitke tudi pri 1280×800, boj tudi pri 812×375; konzola brez napak.
  - **Ni preverjeno:** igranje v običajnem tempu, »Lažje« v brskalniku do konca (začetek z gumbom je pregledan), shranjevanje v pravo bazo, cilj »pod časom« v brskalniku (v 1. poglavju ga ni), pravi telefon.
  - **Naprej po potrditvi:** poglavja 2–5, dosežka `kampanja` in `vse-zvezdice`, bitki za poljski top in tank, v vsakem poglavju vsaj ena bitka na več stezah.
- **28. 12. 2026 — faza 07, drugi del: poglavja 2–5.** Prvo poglavje je potrdil uporabnik. Dodanih 20 bitk: 2. proti Brodarjem, 3. proti Gorjanom, 4. proti Stepnjakom, 5. proti vsem trem. Dosežka `kampanja` in `vse-zvezdice`.
  - **Osnovne številke nespremenjene**, hash še `93bf01db`. Poznejše dobe imajo na bitko trdnejše baze, ker škoda enot raste hitreje od HP baz in je naskok sicer odločil v eni minuti; pri karavani, šefu in preživetju je nasprotnikova baza tako trdna, da se bitka praviloma konča s ciljem.
  - **»Lažje«** da zdaj še 2 zlata na sekundo in pri cilju »pod časom« minuto več. Prej je v 3-2, 5-1 in 5-2 enemu od načinov igranja škodilo, ker trdnejša baza tam ne pomaga. Velja tudi za 1. poglavje.
  - **Meritve** (24 partij na taktiko, brez ljudstva; cilj: najboljša 60–95 %, šef 45–85 %):
    | Bitka | Cilj | igralec | v skupinah | Težko napadalec | zbiralec | stolpar | Mediana |
    |---|---|---|---|---|---|---|---|
    | 2-1 Dva bregova | podri bazo | 79 | 79 | 79 | 92 | 79 | 6:57 |
    | 2-2 Pred plimo | podri pred iztekom | 25 | 21 | 88 | 54 | 96 | 3:04 |
    | 2-3 Kraljeva skrinja | karavana | 71 | 63 | 63 | 33 | 63 | 3:17 |
    | 2-4 Dolga noč na obzidju | preživi | 25 | 42 | 96 | 92 | 92 | 4:20 |
    | 2-5 Železni kapitan | šef | 29 | 46 | 13 | 50 | 8 | 3:20 |
    | 3-1 Rudarska straža | podri bazo | 33 | 17 | 83 | 75 | 83 | 6:17 |
    | 3-2 Baterija na griču | podri pred iztekom | 58 | 83 | 46 | 50 | 46 | 2:17 |
    | 3-3 Vozovi s smodnikom | karavana | 83 | 58 | 4 | 17 | 4 | 2:53 |
    | 3-4 Trije prelazi | podri bazo | 75 | 46 | 92 | 63 | 50 | 7:36 |
    | 3-5 Gromovnik | šef | 46 | 71 | 46 | 54 | 58 | 3:21 |
    | 4-1 Cestna zapora | preživi | 8 | 71 | 13 | 92 | 33 | 4:10 |
    | 4-2 Jeklena pest | podri bazo | 75 | 17 | 63 | 42 | 63 | 2:21 |
    | 4-3 Radijski molk | podri bazo | 75 | 17 | 38 | 17 | 38 | 2:53 |
    | 4-4 Sanitetni konvoj | karavana | 88 | 25 | 21 | 4 | 21 | 3:09 |
    | 4-5 Jekleni kan | šef | 46 | 67 | 21 | 58 | 46 | 3:20 |
    | 5-1 Prestrezanje | podri pred iztekom | 83 | 79 | 46 | 33 | 46 | 2:30 |
    | 5-2 Kristalni zid | podri bazo | 38 | 96 | 42 | 29 | 42 | 2:39 |
    | 5-3 Zadnja karantena | preživi | 88 | 46 | 58 | 58 | 58 | 4:15 |
    | 5-4 Jedro časa | karavana | 75 | 50 | 29 | 25 | 29 | 3:06 |
    | 5-5 Varuh dob | šef | 63 | 33 | 4 | 46 | 46 | 3:41 |
  - **Tik nad mejo (96 %, v šumu):** 1-1, 2-2, 2-4 in 5-2. Vsaka zvezdica je bila dosežena, »Lažje« je povsod lažje, ponavljanje enega vrstnega reda pri šefih ≤ 50 %.
  - **Elita:** zvezdica »pošlji elitno enoto« je v vsakem poglavju; poljski top v 3-2 pri 79 % zmag, tank v 4-2 pri približno 70 %.
  - **Z ljudstvi** (6 partij na taktiko, zato grobo) je prehodna vsaka bitka. Najlažje so s Stepnjaki in v 1. poglavju; najtežji sta 5-4 z Gorjani (najboljša taktika 54 %) in 2-2 z Brodarji (63 %), obe ponovno izmerjeni s 24 partijami.
  - **Odstopanja od prompta:** 3-4 traja 7:36 (cilj 3–7 min), 2-1 pa 6:57; več stez pomeni daljši boj. Pod 3 minutami so 3-2, 3-3, 4-2, 4-3, 5-1 in 5-2 (mediana zmag 2:17–2:53), ker tam odloča prvi dober naval. V 3-1 je možna tudi ena sama enota (pehota 100 %), ker bitka uči prav protiukrep.
  - **Preverjeno v brskalniku** (`?offline=1&debug=1`, pospešeno, s kliki na karte in dodanim zlatom): vseh 20 novih bitk do konca z vsemi petimi cilji, od tega 2-5 in 3-5 izgubljeni; zemljevid petih poglavij in odklepanje pri 375×812 in 1280×800; konzola brez napak.
  - **Ni preverjeno:** igranje v običajnem tempu brez dodanega zlata, shranjevanje v pravo bazo, pravi telefon, ali so bitke zabavne.
  - **Naslednje:** faza 08, drevo znanja (zvezdice so shranjene tako, da se Znanje izračuna iz njih: `stars()` v `campaign.js`).
- **28. 12. 2026 — faza 08, drevo znanja** (`612eb23`). Tri veje po pet stopenj (18 vozlišč, cene 2–6, celota 60 od 75 Znanja), tretja stopnja je A ali B, zaslon iz menija in z zemljevida, »+N Znanje« po bitki, »Igraj brez drevesa« pod »Več možnosti« in na zaslonu drevesa, dosežek `ucenjak`.
  - **Nujen popravek faze 07:** v `kampanja.js` (`4517727`) je bila v gumbu »Lažje« sintaktična napaka, zato se igra sploh ni naložila. Testi je niso ujeli, ker zaslonskih modulov ni nalagal nihče; zdaj jih nalaga `tests/lane-wars-drevo.js`. Popravljena je tudi glava zemljevida, ki ob drsenju ni ostala pripeta (`overflow`).
  - **Osnovne številke in podatki bitk nespremenjeni**, hash `93bf01db`. 115 partij (vse bitke s tremi načini, 40 dnevnih izzivov) poteka korak za korakom enako kot pred fazo; tudi tabela bitk iz 07 je brez drevesa enaka.
  - **Vrstni red:** `createState({ tech })` doda drevo za bitko in ljudstvom, kovačnica množi za njim. Prej je bilo ljudstvo vedno zadnje, zato je bilo potrebno svoje polje.
  - **Zapis** `{ rev, v: [id] }`, novejši zmaga. Cena glede na zvezdice se preveri ob branju, ne ob združevanju, da počasnejši prenos zvezdic ne izbriše izbire. Zamenjava A in B je mogoča neposredno in brezplačno (enak učinek kot ponastavitev).
  - **Meritve** (`node tools/lane-wars-tune.mjs --samo drevo`, 420 partij na vrednost, semeni 1 · 2):
    | Cilj | Meja | Izmerjeno |
    |---|---|---|
    | Polno drevo proti brez (izbire A · izbire B) | 65–85 | 77 · 80, 76 · 79 |
    | Polovica Znanja (37) proti brez | 55–70 | 61, 61 |
    | Veja proti veji (V:G · V:O · G:O) | 40–60 | 51 · 46 · 48, 44 · 45 · 50 |
    | A proti B (V · G · O) | 40–60 | 48 · 50 · 48, 44 · 50 · 52 |
    | Naložbe z vejo gospodarstvo proti brez veje | ne več kot 5 več | 62 proti 64 (900 partij) |
  - **Uglaševanje:** prompt je dovolil tri kroge, bilo jih je sedem. Vozlišče »izkušnje s časom +4 %« se je zaokrožilo v nič (ujel ga je test), zamenjavi z več izkušnjami za uboj ali izgubo pa sta bili že pri +2 premočni, ker prej odpreta novo dobo. Cenejša pehota (−3 %) je bila sama vredna okoli 11 točk, zato sta pri veji Vojska izbiri zdaj hitrejša izdelava pehote ali strelcev (8 %).
  - **Kampanja s polnim drevesom** (24 partij na taktiko, najboljša taktika, brez → z drevesom):
    | 1-1 | 1-2 | 1-3 | 1-4 | 1-5 | 2-1 | 2-2 | 2-3 | 2-4 | 2-5 | 3-1 | 3-2 | 3-3 |
    |---|---|---|---|---|---|---|---|---|---|---|---|---|
    | 96 → 100 | 79 → 92 | 71 → 96 | 92 → 88 | 75 → 71 | 92 → 100 | 96 → 96 | 71 → 92 | 96 → 100 | 50 → 88 | 83 → 100 | 83 → 92 | 83 → 88 |

    | 3-4 | 3-5 | 4-1 | 4-2 | 4-3 | 4-4 | 4-5 | 5-1 | 5-2 | 5-3 | 5-4 | 5-5 |
    |---|---|---|---|---|---|---|---|---|---|---|---|
    | 92 → 100 | 71 → 88 | 92 → 92 | 75 → 92 | 75 → 92 | 88 → 96 | 67 → 71 | 83 → 96 | 96 → 100 | 88 → 92 | 75 → 88 | 63 → 75 |
    Šefa zadnjih dveh poglavij ostaneta izziv (71 in 75 %, meja 95). Bitke 1-1, 2-1, 2-4, 3-1, 3-4 in 5-2 so z najboljšo taktiko dobljene vedno; 2-1 je trivialna (96–100 % z vsako taktiko), v ostalih druge taktike še izgubljajo (npr. 5-2: 46–71 %). Šefa 2-5 in 3-5 sta z 88 % malo nad mejo za šefe brez drevesa (85). Polno drevo zahteva 60 zvezdic, torej vsaj 20 bitk s tremi, zato se to pozna šele pri ponavljanju.
  - **Šibko:** v bitkah s prepovedanimi naložbami vozlišči za kovačnico in rudnik nimata učinka.
  - **Preverjeno v brskalniku** (`?offline=1`): nakup, premalo Znanja, zaprto, A/B, ponastavitev, »Brez drevesa« v meniju, na zemljevidu, na listu bitke in v boju, gumb »Drevo« po zmagi, osvežitev, dosežek, dnevni izziv brez drevesa; 375×812, 812×375 in 1280×800, konzola brez napak. Konec bitke je bil izzvan z `?debug=1`.
  - **Ni preverjeno:** shranjevanje in dosežek v pravi bazi, pravi telefon, učinek drevesa z ljudstvi na težavnost posamezne bitke, ali so prednosti zanimive.
  - **Naslednje:** sklop 3 je končan; »napiši sklop 4 (09 dvoboj, 10 zvok, vodič, kozmetika)«.
- **28. 12. 2026 — napisan sklop 4** (prompti 09, 10 in 10b), samo dokumenti, brez testov in meritev ravnovesja.
  - **Preverjeno v kodi:** stanje partije je veliko do 10 kB, ukazi cele partije dveh AI 7–8 kB, hash traja 0,1 ms; kopija stanja sredi partije z ljudstvi da isti hash v vsakem koraku (ena partija na eni stezi, ena na Treh prelazih).
  - **Najdeno:** vmesnik povsod predpostavlja, da je igralec stran 0 (O20). Zaustavitev ob udarcu in skrit zavihek ustavita zanko, kar v dvoboju ne sme veljati. Pari ljudstev na Dveh dolinah in Bližnjici niso bili nikoli izmerjeni, zato jih izmeri 09.
  - **Merila vseh treh faz** vključujejo nalaganje vseh modulov v testih in odprtje igre v brskalniku tik pred commitom (nauk iz 07). Vsi moduli razen `game.js` se že zdaj uvozijo v Node, `game.js` preveri `node --check`.
  - Meje v promptih so izhodišča, niso izmerjene. **Čakajo na uporabnika:** O21, O22, O24, O25, namestitev ffmpeg in pogoji uporabe zvoka (zadnja dva šele v fazi 10). **Naslednje:** faza 09.
- **28. 12. 2026 — faza 09, dvoboj 1 na 1** (`7e3549f` (omrežje), `23a964a` (soba in pari), `3e76f16` (posnetki), zaključni commit (liga)). Vse štiri varne točke iz prompta so narejene. Osnovne številke (`balance.js`), hash `93bf01db` in dnevni izzivi so nespremenjeni; tabel v bazi ni treba dodati.
  - **Omrežje:** vzorec Alu obrambe, v svojih modulih zaprte tri luknje: izgubljen ukaz se pošlje znova, številčenje ukazov se po osvežitvi ne začne od začetka (host bi jih zavrgel kot dvojnike), potrjen ukaz se ob prenosu hosta ne izgubi. Vsak nov host poveča epoho in vsem pošlje posnetek.
  - **Ura:** zavihek v ozadju lahko javlja, da je viden, a se ne izrisuje. Uro zato poganja delavec, kadar od zadnjega koraka mine več kot 120 ms, ne glede na `document.hidden`.
  - **Pošteni pari** (`--samo dvoboj`): pet taktik na vsaki strani, vrednost matrike (najboljša mešanica enega proti najboljšemu odgovoru drugega), delež zmag prvega v paru, ± 2–5:
    | Zemljevid | G : B | G : S | G : brez | B : S | B : brez | S : brez |
    |---|---|---|---|---|---|---|
    | Ena steza | 51 | 57 | 54 | 52 | 57 | 48 |
    | Dve dolini | 56 | 51 | 62, ponovno 56 | 54 | 55 | 57 |
    | Bližnjica | **62, 65** | **67** | **62, 69** | **37, 40** | 49 | 43, 46 |
    | Trije prelazi | **75** | 59, 58 | **71** | **17** | **30** | 53 |
    Krepki pari se na tistem zemljevidu igrajo brez ljudstev (O21, `NEPOSTENI` v `pari.js`). Mejna sta G : brez na Dveh dolinah (povprečje dveh meritev 59, ostane) in B : S na Bližnjici (povprečje 38,5, izpade). Isto ljudstvo na obeh straneh je dovoljeno povsod.
  - **Merila:** 28 kombinacij zemljevida in para z 10 % izgube in zakasnitvijo 0–400 ms brez razhajanja; pokvarjeno stanje pri gostu se popravi iz posnetka; prenos hosta in osvežitev brez izgubljenega ali podvojenega ukaza; tuji ukazi in neznana polja se zavržejo; posnetek vseh štirih vrst partije se po kodiranju konča z istim hashom.
  - **Posnetki:** koda cele partije dveh AI je dolga 600–800 znakov, zato skoraj vedno zadošča povezava. Posnetek se shrani samo, če se ob takojšnjem ponovnem odigranju konča enako. Predvajalnik ima še drsnik po času; vsak premik odigra partijo od začetka (nekaj ms).
  - **Odstopanja:** lobby pri nepoštenem paru ne skrije izbire (izdala bi nasprotnikovo ljudstvo), temveč razloži, kateri pari odpadejo, in partijo začne brez ljudstev. Niz ima največ pet iger, da ga neodločene ne podaljšujejo v nedogled. Kdor sredi niza odide, niz izgubi. V ligi šteje niz kot en dvoboj; če igralec odide brez vrnitve, se mu dvoboj ne vpiše (0 točk, mesto med desetimi ostane prosto).
  - **Preverjeno v brskalniku** (`?offline=1`, trije zavihki): soba s kodo in prek `?room=`, partija do padca baze z istim hashom `7fd3d37f` pri obeh igralcih in gledalcu po osvežitvi gosta, osvežitvi hosta in odhodu hosta s prenosom in vrnitvijo; niz na dve zmagi, predaja, preobrat, odhod brez vrnitve (30 s), odhod med igrama niza, TV kot host, pavza, emoti, host v ozadju, gledalec in TV pri 1920×1080, liga, posnetek na drugi napravi s kodo, zavrnjena koda. 375×812 in 1280×800, konzola brez napak. Igra proti AI, dnevni izziv in bitka 1-1 so se začeli in končali kot prej.
  - **Poraba omrežja** (izračun, ne meritev): host pošlje 10 paketov na sekundo, dvoboj s `self: true` torej okrog 30 sporočil na sekundo, vsak gledalec še okrog 10. Trije sočasni dvoboji so že blizu skupne meje 100/s; ukrepi so v `POPRAVKI.md`, »Portal«.
  - **Ni preverjeno:** dvoboj prek pravega Supabasea in med dvema napravama, oddaja v ligo in shranjevanje na strežniku, pravi telefon, ali je dvoboj zabaven in pošten med ljudmi (razmerja so izmerjena s skriptnimi taktikami).
  - **Naslednje:** faza 10 (zvok) ali 10b (vodič in kozmetika), ne hkrati.
- **28. 12. 2026 — faza 10, glasba in posnetki zvokov.** Simulacija, številke in AI so nedotaknjeni; hash je še vedno `93bf01db`.
  - **Orodje** `tools/zvok.mjs` (ukazi kot pri slikah, dodatno `obdelaj` in `poskus`), obdelava PCM v `tools/lib/pcm.mjs`, skupni zagon Codexa in branje porabe v `tools/lib/codex.mjs` (uporablja ga tudi `art.mjs`), poslušanje na `tools/zvok/pregled.html`.
  - **Posnetki:** 6 skladb in 28 učinkov, 4,2 MB, največja skladba 686 KB. Pet zagonov Codexa, ~6 % 5-urnega okna. Uporabnik je najprej potrdil srednji vek, nato ostalo.
  - **Merila (izmerjeno po stiskanju):** tišina na začetku največ 3,8 ms; glasnost skladb v 0,1 dB, učinkov v 0,8 dB; skok na spoju največ 0,0006; zanke so dolge celo število taktov (22–29). Brez glasbe nobene zahteve za skladbo; v pomnilniku največ dve skladbi; manjkajoča datoteka da sintezo.
  - **V igri** je glasnost posnetkov po imenih (`DB` v `audio.js`) nastavljena blizu izmerjene glasnosti sinteze, zato razmerja med zvoki ostanejo podobna.
  - **Odstopanja:** nastavitev se imenuje »Zvok učinkov: posnetki / klasični« in glasbe ne izklopi, ker ima ta svoje stikalo in drsnik. Nastavitve so v »Več možnosti«, med partijo ostane samo gumb za utišanje. »Topovska salva« je en posnetek, ki ga igra ponovi trikrat, kot sinteza. Ob glasbi v pavzi ostane četrtina glasnosti.
  - **Preverjeno v brskalniku** (375×812 in 1280×800): vseh pet dob in meni, pavza, izklop in vklop glasbe, »klasični«, bitka 2-1, dnevni izziv, dvoboj v dveh okvirih s pavzo. Okno je bilo skrito, zato je sličice poganjal časovnik.
  - **Ni preverjeno:** pravi telefon, iPhone (če ogg ne odpre, igra sinteza), glasnost v dolgi gneči na posluh, posnetek partije z zvokom v brskalniku.
  - **Naslednje:** faza 10b (vodič, priročnik in kozmetika).
- **28. 12. 2026 — faza 10b, vodič, priročnik in kozmetika. Serija je končana.** Simulacija, številke in AI so nedotaknjeni; hash je še vedno `93bf01db`.
  - **Vodič** (`vodic.js`): sedem korakov (enota, protiukrep, stolp, nova doba, posebni napad, kovačnica, baza), čas med čakanjem stoji. Ponudi se samo novemu igralcu, gumb »Vodič« ostane v meniju. Ob koncu so tri poti: meni, kampanja, igra proti AI.
  - **Izmerjeno s štirimi vrstami navideznih igralcev** (s štirimi sekundami branja na korak): 2–4 minute, zmaga vedno, baza nikoli pod 1200 od 1500 HP. Kdor med koraki ne naredi ničesar, potrebuje do 4,5 minute, ne more pa izgubiti.
  - **Priročnik** (`prirocnik.js`): vseh 35 enot, 10 stolpov, 5 napadov, 3 ljudstva in pravila, vse iz podatkov igre. Odpre se v meniju, na pavzi in v dvoboju prek »•••« (tam se partija ne ustavi). Razlage lastnosti so se iz `ui-bar.js` preselile sem, da obstajajo samo enkrat.
  - **Kozmetika** (`oprema.js`): 6 praporjev in 4 učinki nove dobe, od tega po eden brezplačen in po eden za dosežek kampanje. Cene od 60 do 650 kovancev. Nasprotnik in gledalec opremo vidita v dvoboju, AI ima vedno privzeto.
  - **Odstopanja:** prvi osnutek vodiča je dovolil porabiti vse zlato pred kovačnico, zato korak zdaj prihrani zlato zase in dejanj ne ponudi pred njihovim korakom. Kupljeni praporji stojijo bliže stezi kot brezplačna zastavica, ker je bil drog ob robu zaslona odrezan.
  - **Preverjeno v brskalniku** (`?offline=1`, 375×812 in 1280×800): vodič do konca, preskok in osvežitev, priročnik iz menija, s pavze in v dvoboju, nakup, oprema in garderoba, vsi praporji in učinki v slikah in klasični grafiki, dvoboj treh zavihkov z gledalcem, igra proti AI, dnevni izziv in bitka 1-1.
  - **Ni preverjeno:** nov igralec iz mesa in krvi, pravi telefon, nakup na pravi Supabase. **Predmeti še niso v pravi bazi**: pred objavo je treba vpisati blok GAME_ITEMS iz `schema.sql` (deset vrstic `lane-wars-…`), sicer nakup na strežniku ne uspe.
