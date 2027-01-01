# Optikova hiša

Escape room v 3D maketi: štiri stekla (toplota, UV, rentgen, preteklost) pokažejo isto sobo vsako drugače. Načrt serije in pravila ugank:
[`prompts/optikova-hisa/NACRT.md`](../../prompts/optikova-hisa/NACRT.md).
Stanje: objavljena (»live«, 23. 12. 2026). Igralni sta 1. poglavje (Trgovina, Delavnica, Otroška soba, Jedilnica), 2. poglavje (Temnica, Kurilnica, Vinska klet, Arhiv stekel) in 3. poglavje (Trgovina 1974, Zimski vrt, Observatorij, Soba, ki je ni na načrtu), sam ali v skupini 2–4, po koncu tudi s premešanimi šiframi, in dnevna soba na podstrešju: kampanja je igralna od začetka do konca in ima več koncev; po prvem se lahko vrneš v sobe 1–8 (»Obisk in drobci«). Preizkusna (`?soba=preizkus`) in vzorčna soba
(`?soba=vzorec`) sta dosegljivi samo prek naslova.

Naslov: `?soba=<id>` odpre ali nadaljuje preizkusno sobo, `&seme=…` jo začne z drugimi šiframi, `?offline=1&datum=LLLL-MM-DD` izbere dan dnevne sobe, `&meri=1` pokaže sličice na sekundo in pomnilnik.
`__optik()` v konzoli vrne igro v teku (`state`, `room`, `stage`).
Skupna igra: `?room=KODA` pridružitev, `&zamik=120&izguba=5` umetna zakasnitev (ms) in izguba sporočil (%), `__skupaj()` vozlišče protokola
(`base` potrjeno stanje, `all` delitev leč, `lead`, `term`, `seq`, `waiting`).

## Skupna igra (2–4)

- **Vsi delajo hkrati.** Naprava dejanje najprej pokaže pri sebi in ga pošlje; host ga potrdi in pošlje vsem **celo stanje**. Potez in vrstnega reda ni.
- **Sporočila** (`net/protocol.js`): `dejanje` (prošnja, ponavlja se do potrditve), `korak` (stanje, dogodki, delitev leč, zadnja potrjena številka vsake naprave),
  `daj` (manjka mi stanje), `utrip` (na 2 s), `poglej` (obroč »poglej sem«), `kje` (pri katerem mestu sem in katero steklo imam vklopljeno), `grem` (odhajam). Vsako dejanje se izvede natanko enkrat;
  premiki (`d`) se seštejejo. Ob odhodu hosta novi host nadaljuje od zadnjega stanja z višjim mandatom `term`, nepotrjena dejanja se pošljejo znova.
- **Leče** (`net/lenses.js`): `deal` razdeli, `swap` zamenja (predlog velja 15 s), `share` da dodatno skupno lečo igralcu, ki z razdeljenimi zdaj ne bi imel kaj početi.
  Kdor manjka več kot 20 s, leče odda; ob vrnitvi se razdelijo znova. Zadnji igralec ima vse.
- **Podatki sobe so v stanju, ki ga dobijo vsi.** Radoveden igralec bi jih lahko prebral v konzoli; to je sprejeto, ker je igra sodelovalna in brez lestvice.
- **Vrstni red ključev** v prejetih predmetih ni zagotovljen (Supabase jih razvrsti po abecedi). Stanj ne primerjaj z `JSON.stringify`.
- Skupna igra zapiše rešeno sobo vsem prisotnim; solo sobe v teku in njene beležke se ne dotakne. Naprava TV samo gleda.
- **Nova soba:** poženi `node tools/optikova-hisa-delitev.mjs`. Za 2, 3 in 4 igralce izpiše, kaj je kdaj odprto, katere leče so potrebne in kaj ima kdo (v oklepaju dodatna skupna leča).
  Test v `tests/optikova-hisa-net.js` pade, če kdo nima česa početi.

## Izbira konca (`exit.choice`)

- `exit.choice: [{ id, label, short, icon, name, text, sound }, …]` v podatkih sobe da namesto enega izhoda gumb za vsako izbiro. Dejanje je `{ t: 'exit', choice }`; brez veljavne izbire se soba ne konča. Stanje takih sob ima `end`, prizor ga dobi v `leave({ end, … })`.
- Videni konci so v `progress.ends` (`withEnd` v `cloud.js`); začetni zaslon pokaže znak le za tiste, ki jih je igralec že videl, o drugih ne pove nič.
- **»Zadnja izbira«** odpre sobo tik pred izhodom (`beforeExit` v `engine/solver.js`). Ne shranjuje se in ne spremeni zvezdic, časa ali druge sobe v teku; zapiše samo videni konec.
- **V družbi** `votes` potuje v vsakem koraku. Soba se konča šele, ko vsi prisotni izberejo isto; izbiro lahko vsak spremeni, vsi jo vidijo na gumbu in ob imenu. Kdor manjka več kot 20 s, ne šteje, po vrnitvi izbira znova. Ob zamenjavi hosta izbire ostanejo.
- **Pogojna izbira:** `needs: 'glass'` pri izbiri pomeni, da obstaja šele, ko je v stanju `glass: true` (`choicesOf`, `choiceOf(room, id, state)`). Dejanje `{ t: 'glass' }` velja samo v sobi s tako izbiro (`takesGlass`) in ko je izhod dosegljiv; do takrat je izbira za vse, kot da je ni.
- Prizori koncev so v `view/rooms/soba12.js`, `endings`.

## Obisk in drobci

⚠️ `rooms/shards.js` in prompt 10 vsebujeta rešitve.

- **Obisk** odpre rešeno sobo tik pred izhodom z vsemi štirimi stekli in šestimi pari (`visit` v `game.js`). Način igre je `mode`: `'igra'`, `'izbira'` (Zadnja izbira) ali `'obisk'`; zadnja dva ne shranita sobe, časa, zvezdic ali beležke. Kartica »Prazen okvir« se pokaže šele po prvem koncu in ne pove, kaj sledi. V družbi obiskov ni.
- **Pravila** (`rooms/shards.js`): `SHARDS` ima za vsako sobo mesto, število izbir, podatke iz semena, namige z lečami in tri besedilne namige. `options(shard, data, lenses)` vrne izbire, ki ustrezajo vidnim namigom; z vsemi lečami mora ostati natanko ena. `pick` vodi napačne dotike in premor.
- **Postavitev** (`view/shards.js`): `BUILD[soba]` doda predmete v že zgrajeno sobo in vrne sredine dotikov; `addShard` skrije skupine iz `visit.clear`, ki jih soba izpostavi. V običajni igri se nič od tega ne zgradi.
- **Zapis:** `progress.shards` (`withShard` v `cloud.js`) takoj ob dotiku; dve napravi se združita z unijo.
- **Peta leča:** `S.fifth = { mesh, cam, on, live, fresh }` v sobi pove `view/lenses.js`, kam naj izriše sliko skozi vsa štiri stekla (`FIFTH`).
- **V družbi** lečo vstavi igralec, ki jo ima (`hooks.fifth`); `glass` je del skupnega stanja, zato izbiro vidijo vsi. Drobci se med igralci ne delijo.

## Dve leči hkrati (od 5. sobe)

- Igralec zloži dve stekli z dolgim pritiskom (0,42 s) ali Shift + številko; »🔗 Razdruži« ju loči. Deluje v sobah s `pairs` in šele, ko je dvojno držalo pobrano; soba brez predmeta s `pair: true` predpostavi, da ga igralec že ima.
- `pairs: [['uv', 'rentgen'], …]` v podatkih sobe pove, kateri pari imajo svojo podobo. Ime para je `uv+rentgen`, vedno v vrstnem redu `LENSES` (`pairKey`).
- Namig z več lečami je viden skozi vsako od njih, namig s `pair: true` pa samo skozi zložen par.
- V družbi se stekli zložita, kadar igralca gledata isto mesto in ima vsak vklopljeno svojo lečo; na sponi piše, čigavo je drugo steklo.

## Premešane sobe

- Rešena soba na začetnem zaslonu se pred prvim videnim koncem ponovi s stalnim semenom, po njem pa ponudi »Znova« (stalno seme) in »Premešaj« (novo seme, `shuffled` v `game.js`). Različica podatkov (`v`) in pravila sob ostanejo enaka.
- **Zapis:** `isMixed(state)` je res za vsako seme, ki ni `room.seed`. Tak rezultat gre v `progress.mixed[soba] = { n, ms, stars }` (`withMixed` v `cloud.js`), nikoli v `progress.rooms`; enako v družbi in pri `?seme=`. Preizkusni sobi se ne zapišeta.
- **`fair(data)`** (neobvezno, v podatkih sobe) pove, ali je postavitev dobro berljiva. `fairSeed(room, base)` v `rooms/index.js` preizkuša naslednja semena, dokler `fair` ne vrne `true`. Zdaj ga nima nobena soba: generatorji slabe postavitve zavržejo že sami. Pri novi sobi preglej vsa mesta z namigi pri šestih semenih in širini 375 px.
- **V družbi** ima host po prvem videnem koncu polje »Premešaj šifre« v lobbyju (`net/table.js`); seme potuje v nastavitvah igre, vsi dobijo isto sobo.

## Dnevna soba

⚠️ `daily/` in prompt 11 vsebujeta pravila ugank.

- Šest kratkih sob na podstrešju, odprto po rešeni 1. sobi. `daily/index.js` iz datuma `hub.today()` izbere sobo in seme `dnevna:<datum>`; za vse je enaka. V `?offline=1` datum premakne `&datum=`.
- **Pravila** so v `daily/<soba>.js`, enako zapisana kot sobe kampanje (`rooms/`), skupni deli v `daily/common.js`; prikaz je v `view/daily/<soba>.js` na skupni lupini `view/daily/attic.js`.
- **Poskus** (`daily/attempt.js`): šteje prvi, zapis je v `game_saves`, slot `dnevna` (`checkDaily`, `mergeDaily` v `cloud.js`), ločeno od kampanje. Čas teče le ob vidni strani, vsak namig doda 60 s, zvezdic ni. Hranimo zadnjih 60 dni. Po polnoči lahko začeto sobo dokončaš za dan, ko si jo začel; nedokončana se naslednji dan umakne.
- **»Še enkrat«** je način `'vaja'`: ne zapiše ničesar. Gost ima dnevno sobo samo na svoji napravi.
- **Oddaja rezultata:** `onDaily({ day, room, ms, hints })` v `game.js` se pokliče enkrat, ob prvem rešenem poskusu. Kliče `rewards.js`.

## Nagrade, glasba, slike

- **`rewards.js`** je edino mesto, ki govori s hubom: `rewardOf(…)` je čista tabela (XP, `reportGame`, lestvica, dogodki nalog), `marks(napredek, dnevne)` pove zaslužene dosežke, `createRewards` vse odda. Kliče se iz zapisa rešitve v `game.js`, nikoli iz prikaza.
  Vsaka oddaja ima ključ (`gid` skupne igre, `soba:seme:rev` ali dan) v `sessionStorage` (`optikova-hisa:nagrade`); korak se prečrta pred klicem, zato ga osvežitev, prevzem hosta ali drugi `end` ne ponovijo. Naprava TV in gledalec ne oddata ničesar.
- **Stikalo je status igre v `games.json`:** dokler ni `"live"`, se ne odda nič. Kdor je kaj rešil prej, dobi dosežke ob prvem zagonu po objavi.
- **Lestvica** ima samo dnevna soba (`seed` = datum, sekunde z minuto na namig, manj je bolje).
- **Trgovina:** slot `drzalo` (`shared/cosmetics.js`) spremeni barvo okvirja gumbov s stekli in roba zaslona (`dress()` v `game.js`, spremenljivke `--rim*`).
- **Glasba** (`view/music.js`) je sinteza brez datotek: tri podlage po poglavjih, svoje stikalo in glasnost, v skupni igri privzeto izklopljena; med zvoki, ki jih je treba poslušati, se utiša.
- **Ambient** (AI posnetki v `sounds/index.js`, seznam `zvok/zvok.config.js`, `tools/zvok.mjs`): hiša, klet, zimski vrt; teče pod glasbo na istem stikalu in se utiša z njo. `ambientOf` ga izbere po poglavju, `SOBE` so izjeme.
  Ne sme vsebovati zvoncev, ur, klikov ali korakov, ker bi jih igralec imel za namig. Brez posnetka v kleti teče voda iz kode.
- **Slike** (`art/`, `node tools/art.mjs … optikova-hisa`): tri poglavja in trije konci. Brez slike ostane okno brez nje. ⚠️ `art.config.js` in slike `zadnja-*` izdajo konce.
- **Nedosegljiv CDN:** `index.html` naloži `game.js` dinamično in ob napaki pokaže sporočilo z gumbom »Poskusi znova«.

Trgovina (šest predmetov `optikova-hisa-drzalo-*`) je vpisana v pravo bazo; naloge veljajo od 24. 12. 2026.

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (99 modulov, 9400 vrstic). Preberi to, nato samo module, ki jih spreminjaš
(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs optikova-hisa`.

| Modul | Vrstic | Vloga | Glavni izvozi |
|---|---|---|---|
| `cloud.js` | 65 | napredek in soba v teku na strežniku (shared/progress.js → game_saves). | `progressKey`, `roomKey`, `dailyKey`, `EMPTY`, `checkProgress`, `mergeProgress` … (+8) |
| `daily/attempt.js` | 46 | dnevni poskus: šteje prvi, traja čez osvežitev, drugo napravo in polnoč; zadnjih 60 dni in niz. | `HINT_MS`, `NONE`, `checkDaily`, `mergeDaily`, `attemptOf`, `resultOf` … (+4) |
| `daily/common.js` | 21 | kar je skupno vsem dnevnim sobam na podstrešju: obe polovici ključa, izhod in drobni pomočniki. | `list`, `on`, `same`, `range`, `sorted`, `rising` … (+1) |
| `daily/index.js` | 28 | seznam dnevnih sob na podstrešju in izbira dneva: v vsakih šestih dneh je vsaka na vrsti natanko enkrat. | `DAILY`, `dayNumber`, `roomOfDay` |
| `daily/kovcek.js` | 39 | dnevna soba »Kovček«: nalepke na kovčku in zaponke na zaboju. | `STICKERS` |
| `daily/lutke.js` | 41 | dnevna soba »Lutke«: vrvice lutkovnega odra in valji s kulisami. | `DOLLS` |
| `daily/popotna.js` | 58 | dnevna soba »Popotnikov kot«: poti po zemljevidu in kompas s svečo. | `PLACES`, `COLS`, `WINDS`, `drawn` |
| `daily/radio.js` | 36 | dnevna soba »Radio«: dve postaji na lestvici in elektronke. | `STATIONS` |
| `daily/skrinja.js` | 35 | dnevna soba »Skrinja«: gumbi s plašča in škatle s čevlji. | `BUTTONS`, `SHOES`, `RACK` |
| `daily/tehtnica.js` | 45 | dnevna soba »Tehtnica«: škatlice z utežmi in lekarniške stekleničke. | `FLASKS`, `BOXES` |
| `engine/locks.js` | 142 | pet vrst ključavnic (kolesca, stikala, vrstni red, mesta, pretakanje): vse vrednosti, premiki in začetna lega. | `LOCK_TYPES`, `lockSize`, `lockValues`, `lockStart`, `lockFull`, `lockOk` … (+2) |
| `engine/rng.js` | 3 | PRNG iz semena (isti kot v Arkani); drugega naključja v engine/ in rooms/ ni. | `rngFrom`, `rnd`, `rint`, `shuffle` |
| `engine/room.js` | 222 | stanje sobe in dejanja za katerokoli sobo; applyAction(soba, stanje, dejanje) → { state, events }. Pravilna je vrednost, ki ustreza vsem namigom … | `V`, `LENSES`, `clueAfter`, `puzzleOf`, `itemOf`, `sourceOf` … (+27) |
| `engine/solver.js` | 37 | splošni reševalnik: možne vrednosti ključavnice z danimi lečami in pot od začetka sobe do izhoda (pri izbiri konca vzame prvo). | `candidates`, `solve`, `beforeExit` |
| `game.js` | 293 | zagon, začetni zaslon, odpiranje in nadaljevanje sob, shranjevanje, dnevna soba na podstrešju. | — |
| `net/lenses.js` | 49 | delitev leč med igralce: { leča: [igralci] }. Osnovna delitev (deal), odhod igralca (release), menjava (swap) in skupna leča za tistega, ki bi … | `lensesOf`, `deal`, `release`, `canSwap`, `swap`, `useful` … (+1) |
| `net/protocol.js` | 286 | ena soba na več napravah. | `NET`, `between`, `createNode` |
| `net/table.js` | 181 | skupna igra na tej napravi: soba huba, lobby z izbiro sobe, vozlišče (protocol.js) ↔ prikaz sobe, vrnitev po osvežitvi in konec. | `createCoop` |
| `rewards.js` | 101 | XP, oddaja igre, lestvica dnevne sobe, dogodki nalog in dosežki: čista tabela pravil in tanek klic huba (vsaka oddaja natanko enkrat). | `BIG`, `XP`, `FULL_CREW`, `rewardOf`, `longestStreak`, `marks` … (+3) |
| `rooms/arhiv.js` | 76 | 8. soba kampanje (velika, konec 2. poglavja): kartoteka s stekli, optična klop in projektor, v katerega gredo vsa štiri stekla. | `PICTURES`, `MARKS`, `GLASSES` |
| `rooms/delavnica.js` | 80 | 2. soba kampanje (še rentgen): zobniki v zaprti omarici, žice v steni in brus. | `gearTurn` |
| `rooms/index.js` | 46 | register sob, vrstni red kampanje in pravilo, katera soba je odprta. | `ROOMS`, `CAMPAIGN`, `CHAPTERS`, `chapterOf`, `unlocked`, `nextRoom` … (+2) |
| `rooms/jedilnica.js` | 60 | 4. soba kampanje (vse štiri leče, večja): pogrnjena miza, ura in sef; izhod je dvigalo v klet. | `GUESTS` |
| `rooms/klet.js` | 121 | 7. soba kampanje (sprememba, ki jo vidiš samo skozi lečo): kozarci s pravili, pretakanje med sodi in vrata z grozdi. | `MARKS`, `CAPS`, `BUNCHES`, `RULES`, `barrelText` |
| `rooms/kurilnica.js` | 78 | 6. soba kampanje (toplota se ohlaja, zato pove vrstni red): ročaji, razdelilniki na ceveh in kotel. | `SIGNS`, `PLATES`, `WAYS` |
| `rooms/observatorij.js` | 172 | 11. soba kampanje (leto 1974): zaprta kupola z zvezdno karto, svetlobna miza z zrcali in teleskop. | `SKIES`, `HOURS`, `SIDE`, `MIRRORS`, `FLAT`, `trace` … (+3) |
| `rooms/otroska.js` | 78 | 3. soba kampanje (še preteklost): zavite igrače, merilo za višino in vlakec. | `TOYS`, `KIDS`, `CARGO` |
| `rooms/preizkus.js` | 29 | preizkusna soba s tremi ugankami iz prototipa (predal, ura, sef); sestavljena iz skupnih ugank. | — |
| `rooms/sef.js` | 35 | uganka s tipkami sefa (preizkusna soba in Jedilnica): prsti, zvonec, živali in njihov vrstni red na steni. | `ANIMALS`, `safeData`, `safePuzzle` |
| `rooms/shards.js` | 115 | osem drobcev pete leče: po ena majhna izbira v vsaki od sob 1–8, vidna samo ob obisku rešene sobe. | `SIGNS`, `PICTURES`, `SKY`, `HOOKS`, `PLATES`, `RACK` … (+13) |
| `rooms/soba12.js` | 123 | 12. soba kampanje (velika, zunaj časa): maketa hiše, plošča z dlanjo, okvir s štirimi pari stekel in izbira konca. | `ROOMS6`, `COLS`, `ROWS`, `FINGERS`, `PAIRS`, `GLYPHS` … (+2) |
| `rooms/tablica.js` | 42 | uganka s tablico za preverjanje vida (preizkusna soba in Trgovina): podatki, namigi in rešitev. | `chartData`, `chartPuzzle` |
| `rooms/temnica.js` | 90 | 5. soba kampanje (dve leči hkrati, dvojno držalo): stekleni negativi, kadi s števčniki in zazidana odprtina. | `SEGMENTS`, `BATHS` |
| `rooms/trgovina.js` | 74 | 1. soba kampanje (toplota in UV): omara s predalčki, tablica za vid in recept za očala. | `FRAMES`, `SYMBOLS` |
| `rooms/trgovina74.js` | 79 | 9. soba kampanje: ista trgovina leta 1974 z istimi podatki kot 1. soba; rumeno steklo kaže prihodnost. | `THINGS`, `PINS`, `DRAWERS` |
| `rooms/ura.js` | 37 | uganka z uro na treh mestih in žico v steni (preizkusna soba in Jedilnica): podatki, namigi in rešitev. | `clockText`, `clockData`, `clockPuzzle` |
| `rooms/vrt.js` | 84 | 10. soba kampanje (leto 1974, dejanje v preteklosti spremeni sedanjost): sončna ura, cvetovi in tri semena v sedmih gredah. | `MONTHS`, `SEEDS` |
| `rooms/vzorec.js` | 44 | najmanjša soba za preizkus motorja: stikala in mesta, dve uganki hkrati, leča kot predmet v sobi. | — |
| `ui/crew.js` | 68 | co-op vmesnik: soigralci in pri čem so, kratka obvestila, predlog menjave leč. | `COLORS`, `createCrew` |
| `ui/hud.js` | 97 | vmesnik med igro: izbirnik leč, gumbi ključavnic, inventar, sporočila, beležka, namigi. | `createHud` |
| `ui/menu.js` | 152 | začetni zaslon (nadaljuj, sobe, pravila, nastavitve) in okno ob koncu sobe. | `mmss`, `hhmm`, `starsHTML`, `totals`, `lensIntro`, `dailyModal` … (+2) |
| `ui/notes.js` | 66 | beležka s slikami pogledov (največ 8), odpre se tudi ob ključavnici. | `loadNotes`, `saveNotes`, `createNotes` |
| `view/animals.js` | 91 | silhuete živali na 100 × 100. Ista risba je na tipkah sefa (UV) in na slikah (preteklost). | `animalCanvas` |
| `view/camera.js` | 93 | vrtenje makete, približevanje in prelet k pogledu od blizu. | `createCamera` |
| `view/chart.js` | 18 | tablica za preverjanje vida na steni: črke, UV številke in topla vrstica (uganka iz rooms/tablica.js). | `eyeChart` |
| `view/clocks.js` | 29 | stena s tremi mesti za uro (uganka iz rooms/ura.js): današnja ura, ure leta 1974 in žica v steni. | `clockWall` |
| `view/daily/attic.js` | 82 | podstrešje, skupno vsem dnevnim sobam: poševna streha, okroglo okno, vrata s ključavnico za dve polovici ključa, predalčki zanju, listki in obroči … | `INK`, `MARK`, `attic` |
| `view/daily/kovcek.js` | 55 | postavitev dnevne sobe »Kovček«: kovček z nalepkami in kolesci, zaboj z zaponkami. | `build` |
| `view/daily/lutke.js` | 69 | postavitev dnevne sobe »Lutke«: lutkovni oder z osmimi vrvicami in trije valji s kulisami. | `build` |
| `view/daily/popotna.js` | 66 | postavitev dnevne sobe »Popotnikov kot«: zemljevid s kraji, kompas s pokrovom in stojalo za svečo z urami. | `build` |
| `view/daily/radio.js` | 68 | postavitev dnevne sobe »Radio«: radio z lestvico in dvema kazalcema, spored na steni in plošča z elektronkami. | `build` |
| `view/daily/skrinja.js` | 72 | postavitev dnevne sobe »Skrinja«: obešalnik, škatla z gumbi in polica s škatlami za čevlje. | `build` |
| `view/daily/tehtnica.js` | 60 | postavitev dnevne sobe »Tehtnica«: tehtnica z desetimi škatlicami, polica s stekleničkami in mizica. | `build` |
| `view/guests.js` | 68 | gostje Jedilnice: isti predmet v roki leta 1974 (3D) in na portretu na steni (risba), barva obleke je obakrat ista. | `guest`, `portrait` |
| `view/house.js` | 51 | maketa hiše v 12. sobi: slike šestih sob (vsaka po enem znanem predmetu), cevi in prehodi na njihovih robovih in polovična znamenja okvirja. | `drawRoom`, `drawPipes`, `drawDoors`, `drawGlyph` |
| `view/input.js` | 88 | dotik in miška: v sobi vrti maketo in odpira poglede, v pogledu od blizu poteg in dotik preda prijemu (stage.grab). | `createInput` |
| `view/kit.js` | 249 | gradniki sob (stene, tla, luč, omara, predal, slika, vrata, okno, napis, drobnarije); vsak ima podobo za vse leče. | `cyl`, `disc`, `glow`, `WALL`, `PALETTE`, `createKit` … (+5) |
| `view/lenses.js` | 262 | leče kot svetovi: materiali za vsako lečo in končni senčilnik, ki leči doda teksturo in ob menjavi čez zaslon potegne steklo z lomom in odsevom. | `MODES`, `LENS`, `lensOf`, `split`, `thermal`, `uvFace` … (+6) |
| `view/locks/frame.js` | 54 | ključavnica wheels kot poskusni okvir za očala: oblika okvirja na sredini, levo in desno steklo iz šestih oštevilčenih škatlic. | `trialFrame` |
| `view/locks/gears.js` | 57 | ključavnica wheels kot omarica z gumbi: vsak gumb (8 leg) vrti svoj zobnik za vratci naprej in naslednjega nazaj. | `gearBox` |
| `view/locks/knobs.js` | 30 | ključavnica wheels kot vrsta vrtljivih gumbov; vsak premik javi tudi prizoru, da zavrti, kar gumb nastavlja. | `knobs` |
| `view/locks/mirrors.js` | 59 | ključavnica wheels kot svetlobna miza: dotik zrcala ga obrne ( / , \ , zloženo), žarek se sproti izriše po poti iz rooms/observatorij.js. | `cellAt`, `portAt`, `mirrors` |
| `view/locks/order.js` | 45 | ključavnica order: tipkovnica z lučkami, ki štejejo pritisnjene tipke; zadnja tipka sama sproži poskus. | `keypad` |
| `view/locks/pipes.js` | 31 | ključavnica wheels kot razdelilniki na ceveh: vsak ima štiri izhode in ročico po 90°; pravi kanal v njem pokaže šele rentgen. | `manifolds` |
| `view/locks/place.js` | 46 | ključavnica place: dotakni se stvari, nato mesta; stvar na mestu se z izbrano zamenja, izbrana se ob drugem dotiku vrne na polico. | `placer` |
| `view/locks/pour.js` | 62 | ključavnica pour: zaprti sodi s pipami; dotik izbere, iz katerega, drugi dotik, v katerega. | `barrels` |
| `view/locks/rail.js` | 43 | ključavnica wheels kot tirnica: nosilca drsita po merilu, vsak ima svoj pas za prst (prvi spodaj, drugi zgoraj). | `rail` |
| `view/locks/skychart.js` | 50 | ključavnica wheels z dvema obročema: plošča z ozvezdji se vrti pod kazalcem na vrhu, medeninasti kazalec gre po urah na kamnitem robu. | `onRing`, `skychart` |
| `view/locks/stations.js` | 39 | ključavnica order kot postaje ob progi: dotik postaje dvigne njen signal, zadnja sama požene vlak. | `stations` |
| `view/locks/switches.js` | 43 | ključavnica switches: vrsta vzvodov ali drugih delov z dvema legama (make), npr. | `levers` |
| `view/locks/touch.js` | 33 | ključavnica order kot stvari, razporejene po ploskvi: dotakneš se jih po vrsti, na vsaki dotaknjeni ostane topel odtis. | `touch` |
| `view/locks/wheels.js` | 150 | ključavnica wheels: kolesca z znaki (drums) in številčnica s kazalcema (dial, eno kolo s 144 legami). | `spinner`, `arrows`, `picker`, `drums`, `handAngles`, `clockFace` … (+2) |
| `view/music.js` | 89 | tiha glasbena podlaga za vsako poglavje, sinteza v zanki (1 tiktakanje in godala, 2 voda v kleti, 3 kot prvo, a toplejše), pod njo ambient sobe … | `THEMES`, `ambientOf`, `play`, `synthOnly`, `set`, `status` |
| `view/play.js` | 378 | ena odigrana soba: dejanja gredo v motor, dogodki v prikaz in zvok; vodi čas, pogled, leče in zanko izrisa. | `modalOpen`, `createPlayer` |
| `view/prints.js` | 27 | dlan in prstna odtisa (vrtinec, zanka); isti risbi sta na ročajih, na listku in na igralčevi roki. | `hand`, `TIPS`, `fingerprint` |
| `view/props.js` | 134 | predmeti za vzdušje, ki niso del ugank, so pa v lečah zanimivi (peč, miš, mačka, sledi, lobanja, pajčevina), in ljudje iz leta 1974. | `createProps` |
| `view/rings.js` | 32 | obroč »poglej sem« v barvi igralca nad mestom v sobi (co-op). | `createRings` |
| `view/rooms/arhiv.js` | 202 | postavitev 8. sobe (velika): kartoteka z arhivarjem, optična klop s tirnico in stojalom stekel, projektor in platno pred prehodom; za platnom je … | `build` |
| `view/rooms/delavnica.js` | 153 | postavitev 2. sobe (delavnica): omarica z gumbi, stroji s stikali, brus in vrata z okroglim okencem. | `build` |
| `view/rooms/jedilnica.js` | 161 | postavitev 4. sobe (jedilnica, večja): pogrnjena miza, portreti, ura, sef za ogledalom in jedilno dvigalo. | `build` |
| `view/rooms/klet.js` | 159 | postavitev 7. sobe (vinska klet): oboki s steklenicami, štirje sodi na klopi, miza s kozarci in podstavki, vrata z vencem trte za velikim sodom. | `build` |
| `view/rooms/kurilnica.js` | 149 | postavitev 6. sobe (kurilnica): kotel s tipkami, razdelilniki in tri plošče, ročaji z omarico in železna vrata. | `build` |
| `view/rooms/observatorij.js` | 155 | postavitev 11. sobe (observatorij leta 1974): loputa kupole, zvezdna karta, svetlobna miza z zrcali, teleskop in omara pred ozkimi vrati. | `build` |
| `view/rooms/otroska.js` | 204 | postavitev 3. sobe (otroška soba): polica z igračami, merilo ob vratih, skrinjica in vlakec na tleh. | `build` |
| `view/rooms/preizkus.js` | 124 | postavitev preizkusne sobe (optikova trgovina iz prototipa). | `build` |
| `view/rooms/soba12.js` | 238 | postavitev 12. sobe, ki je zunaj časa (zahodna polovica leto 1974, vzhodna danes): maketa hiše, plošča z dlanjo, prazen okvir (s peto lečo), … | `build` |
| `view/rooms/temnica.js` | 187 | postavitev 5. sobe (temnica v kleti): povečevalnik s tremi negativi, kadi z razpredelnico, vrv s fotografijami in stena za zastorom. | `build` |
| `view/rooms/trgovina.js` | 109 | postavitev 1. sobe (optikova trgovina). | `build` |
| `view/rooms/trgovina74.js` | 169 | postavitev 9. sobe: ista trgovina leta 1974 (razpored iz 1. sobe), skozi rumeno steklo taka, kot jo igralec pozna. | `build` |
| `view/rooms/vrt.js` | 182 | postavitev 10. sobe (zimski vrt leta 1974): sončna ura s koledarjem, cvetovi ob čebeljem hotelu, sedem gred in loputa; skozi rumeno steklo to, kar … | `build` |
| `view/rooms/vzorec.js` | 59 | postavitev vzorčne sobe (stikala, škatle na polici, leča na mizi); najkrajši primer nove sobe. | `build` |
| `view/safe.js` | 33 | sef v steni (uganka iz rooms/sef.js): vrata s tipkami, živali v UV, topli odtisi in žica do zvonca. | `wallSafe` |
| `view/shards.js` | 135 | drobci pete leče v že zgrajeni sobi, samo ob obisku: stvari za izbiro, mesto za pogled od blizu, drobec v roki in prizor, v katerem se kosi … | `addShard` |
| `view/shop.js` | 43 | deli optikove trgovine, ki so skupni 1. sobi in isti trgovini leta 1974 (9. soba): omara s predalčki, stojalo za steklo, recept. | `shopCabinet`, `glassStand`, `recipePaper` |
| `view/snovi.js` | 166 | videz snovi za prosto oko in preteklost: letnice in drobne lise na barvanih ploskvah, odsev v medenini, risani les, omet, tapete in preproga, sij … | `lam`, `letnice`, `shiny`, `deske`, `robovi`, `opaz` … (+7) |
| `view/sound.js` | 144 | Kenney Interface Sounds, Impact Sounds in Music Jingles (CC0), ostalo sinteza WebAudio; sinteza je tudi rezerva. | `onPlay`, `context`, `play`, `lensSound`, `isMuted`, `setMuted` … (+1) |
| `view/stage.js` | 119 | prizor ene sobe: register predmetov z materialom za vsako lečo, vidnost namigov in predmetov po stanju, mesta za pogled od blizu, prijemi in … | `V`, `box`, `createStage` |
| `view/symbols.js` | 58 | znaki in oblike na 100 × 100: stekla in okvirji (Trgovina), predmeti otrok in tovori vlakca (Otroška soba), posode (Temnica), znaki kotla … | `drawSymbol`, `drawFrame` |
| `view/toys.js` | 54 | igrače iz delov (v škatli jih pokaže rentgen, na polici leto 1974) in lesena lokomotiva z vagoni. | `toy`, `engine`, `wagon`, `windKey` |

**Podatki:** `zvok/` (3 JSON).
**Testi:** `tests/optikova-hisa-net.js`, `tests/optikova-hisa-zvok.js`, `tests/optikova-hisa.js` (`node tests/run-node.mjs optikova-hisa`).
**Orodja:** `tools/optikova-hisa-delitev.mjs`.
<!-- ZEMLJEVID-MODULOV:END -->

## Kako dodaš sobo

1. **`rooms/<id>.js`** (čista logika): `{ id, name, v, seed, lenses, vary(seed), items, puzzles, exit }`. Uganka je
   `{ id, name, needs, uses, lock, clues, hints }`. Rešitve ne zapišeš: to je vrednost, ki ustreza vsem `clues[].ok(vrednost, data)`.
   - `lock`: `wheels` (`n` koles po `m` leg), `switches` (`n`), `order` (`k` od `n`), `place` (`things` na `spots`), `pour` (posode `caps`, začetek `start`; premik `{ i, value }` pretoči iz `i` v `value`, `{}` brez `i` vrne začetek,
     vrednosti so vsa dosegljiva stanja); vsaj 100 vrednosti. `sees: [leče]` na ključavnici pove, brez česa igralec vrednosti ne vidi: šteje v `uses`, ni pa namig. Prikaz je brez te leče ne sme izdati, tudi v besedilu ne.
   - `needs`: id-ji ugank ali predmetov; predmet je treba na mestu tudi uporabiti. Predmet z `lens` je steklo, ki ga igralec najde.
   - `clues[].lenses` so stekla, ki jih namig zahteva **skupaj**; `from: 'start'`, id uganke, po kateri je viden, ali seznam ugank (viden po vseh).
   - `seed` je stalno seme sobe v kampanji; izberi takega, da so namigi dobro berljivi. Predmet ima lahko `say` (stavek, ko ga igralec vzame).
   - Lege pohištva, ki jih potrebuje še druga soba, naj bodo v podatkih (`layout` v `rooms/trgovina.js`; soba 9 je ista trgovina leta 1974).
   - Različica `v` se poveča ob vsaki spremembi ugank: začeta igra stare različice se začne znova.
2. Sobo vpiši v **`rooms/index.js`** (`ROOMS`; sobe kampanje so v `CAMPAIGN`). Test jo odslej sam preveri z 200 semeni.
3. **`view/rooms/<id>.js`**: `build(room, data)` naredi `createKit(room, paleta)`, postavi stene in predmete ter vrne kit z dodatki:
   - ključavnica: `drums`, `dial` (`view/locks/wheels.js`), `levers`, `keypad`, `placer`, `trialFrame` (`frame.js`), `gearBox` (`gears.js`), `manifolds` (`pipes.js`, razdelilniki), `stations` (`stations.js`, vrstni red na tleh), `barrels` (`pour.js`, sodi), `rail` (`rail.js`, drsnika na merilu), `knobs` (`knobs.js`, gumbi, ki z `turn` vrtijo kaj v prizoru), `mirrors` (`mirrors.js`, zrcala z živo sledjo žarka), `skychart` (`skychart.js`, vrtljiva karta z urami). `keypad` z `at(k)` postavi tipke kamorkoli. `placer` z `flat: true` je za ploskev, ki jo gledaš od zgoraj. `drums` s številkami dobi `count: true` (gor = naprej); nova oblika mora imeti isti vmesnik (opis na vrhu `wheels.js`);
   - `spot(id, ime, …)` je mesto, ki se odpre od blizu, `grab(…)` prijem v njem, `clue(id namiga, predmet)` pa skrije podobo, dokler ni na vrsti;
   - `poses[id uganke] = { ms, f(k), look, sound, say, sayAt }` je gib ob odprtju (ob nadaljevanju se postavi v končno lego); besedila mesta in `say` so lahko
     funkcija stanja. Neobvezno še `raw` (gib brez pojemanja), `cues: [[ms, zvok]]` in `film: { view, follow(k, view) }` (kamera sledi gibu, nato pokaže mesto `look`);
   - neobvezni `leave({ lens, look, glass, wait, anim, sound, calm })` je prizor pred odhodom iz sobe; igralec ga lahko preskoči (gumb, Esc, Enter). `room.chapter = { title, text, sound }` da zadnji sobi
     poglavja drugačno okno in melodijo;
   - večja soba: `K.shell({ half })` in `size: half / 2.3` v vrnjenem predmetu; ljudje iz leta 1974 so `K.person(…)` (brez obrazov). Uri in sef sta skupna: `rooms/ura.js` + `view/clocks.js`, `rooms/sef.js` + `view/safe.js`;
   - naslanjač je `K.armchair(g, blago, o, seat, back)`, pod rjuho `K.sheeted(g, o)`, zaobljena škatla `mehka(w, h, d, r)`. Les in blago imata risane letnice in lise (`view/snovi.js`); grče so samo v tleh, da na plošči uganke ne delujejo kot namig;
   - drobnarije brez namiga (peč, miška, pajčevina, mačka, čaj …) so v `view/props.js`. Ne smejo biti videti kot namig.
4. Vsaka stvar potrebuje podobo za vseh pet pogledov (oko in štiri stekla). `kit.js` jo da za običajne predmete samodejno; preglej jih v igri.

### Soba leta 1974 (`era: 1974`) in posledice

- Id stekla ostane `preteklost`, igralec pa vidi ime »Prihodnost« (`lensOf(leča, era)` v `view/lenses.js`; ime v kodi vmesnika vedno beri od tam). Vse se zamenja na enem mestu, v `view/stage.js`.
- `solid(…, { era: 'past' })` je stvar, ki obstaja leta 1974 (vidijo jo oko, toplota, UV in rentgen), `era: 'now'` samo v prihodnosti (vidi jo le rumeno steklo), brez `era` stoji v obeh časih; `past:` je njen material leta 1974.
- Podobe v `decal` in `label` so vedno po **lečah** (`oko`, `preteklost` …), ne po letih. `K.NOW` in `K.THEN` povesta, katera leča kaže današnji čas in katera leto 1974; `K.only(podoba, era)` pusti samo pravi čas.
- **Posledice:** `K.refresh(state)` ob vsaki spremembi (tudi po osvežitvi) nastavi, kaj se v prihodnosti vidi, samo iz `state.solved` in `state.items`. Po rešeni uganki rumeno steklo na kratko utripne.
  Pred rešitvijo prihodnost ne sme povedati, ali je postavitev prava.
- `exit.through: '<leča>'` zahteva, da ima igralec ob odhodu to steklo vklopljeno; mesto izhoda dobi še besedilo `shut` (kaj piše brez njega). `exit.open` je naslov okna ob koncu, `intro` stavek ob prvem vstopu.
- Skupna risba obeh Trgovin je v `view/shop.js`; podatki 9. sobe so `trgovina.vary(seme)` in test pade, če se razideta. `touch` (`view/locks/touch.js`) je vrstni red stvari na ploskvi, na katerih ostane topel odtis.

Motorja, vnosa in shranjevanja zaradi nove sobe ni treba spreminjati.

## Shranjevanje

`cloud.js`, dva slota prek `shared/progress.js`: `napredek` (po sobah ostane boljši rezultat) in `soba` (soba v teku ali nagrobnik `{ rev, gone }`).
Beležka s slikami je v IndexedDB in ostane na napravi. Lokalni nastavitvi sta zvok in manj gibanja.
