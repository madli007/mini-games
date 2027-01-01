# Vražja gostilna

Namizna igra z mini igrami za 2–8: v sobi vsak na svoji napravi ali s ploščo na TV-ju in telefoni kot upravljalniki, prazna mesta vodijo boti, ali solo z 1–7 boti. Načrt in pravila: [`prompts/vrazja-gostilna/NACRT.md`](../../prompts/vrazja-gostilna/NACRT.md).
Stanje: v živo, dvanajst mini iger (faza 10), v partiji se nobena ne ponovi; sledijo plošča Klet, gostje in boti z značajem (faze 11–17).

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (56 modulov, 5036 vrstic). Preberi to, nato samo module, ki jih spreminjaš
(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs vrazja-gostilna`.

| Modul | Vrstic | Vloga | Glavni izvozi |
|---|---|---|---|
| `engine/auto.js` | 44 | samodejne mini igre in cela partija z boti (testi, simulacija, preizkus). | `autoWorld`, `autoTray`, `freeSides`, `autoScores`, `miniSeed`, `autoGame` |
| `engine/board.js` | 51 | plošča kot graf (20 polj, razcepa, premični most, sod), izhodi in razdalje. | `NODES`, `BRIDGES`, `KEY_NODES`, `edges`, `exits`, `barrelSpots` … (+1) |
| `engine/bots.js` | 92 | računalniški gostje in njihove odločitve na plošči. | `STYLES`, `NEUTRAL`, `GUESTS`, `guests`, `choose` |
| `engine/cekin.js` | 148 | fizika mini igre »Cekin na tarčo« (trije valovi, vsak zadrsa svoj cekin proti sredini okrogle mize), točke, boti in posnetki. | `DT`, `THROW`, `createCekin`, `now`, `toss`, `stepCekin` … (+11) |
| `engine/game.js` | 339 | potek partije za 2–8 igralcev kot stroj stanj: act(s, akcija) → { state, events }. Brez DOM in brez ure; stanje je čist JSON. | `ROUNDS`, `roundsFor`, `MIN_PLAYERS`, `PRIZES`, `prizes`, `AWARDS` … (+16) |
| `engine/items.js` | 27 | podatki o predmetih gostilničarja in vragovih stavah (cene, opisi) ter ponudba kroga. | `MAX_ITEMS`, `ITEMS`, `shopOf`, `LOAN`, `BETS` |
| `engine/izbor.js` | 29 | katere mini igre pridejo v partijo in v kakšnem vrstnem redu. | `sidedRange`, `pickMinis` |
| `engine/klop.js` | 30 | »Potegni klop!« (ekipi): udarci iz semena, moč potega po točnosti, povprečje ekipe in boti. | `PULLS`, `beatsOf`, `hitPower`, `beatAt`, `pullPower`, `botPull` … (+2) |
| `engine/lines.js` | 58 | vragove zbadljivke in njihov izbor iz semena (na vseh napravah enak, brez ponavljanja, dokler so še druge). | `LINES`, `SILENT`, `pick`, `quote`, `again`, `prompt` |
| `engine/marks.js` | 12 | črke izbir na plošči (razcep, moč zadnjega, rezervni sod); iste na telefonu in na TV-ju. | `KINDS`, `marks` |
| `engine/minis.js` | 124 | logika vseh mini iger v eni obliki, ki jo poznajo sodnik (net/mini.js), boti in testi. | `FASTEST`, `LOGIC`, `minisFor`, `revealOf`, `roundPoints`, `tally` |
| `engine/misi.js` | 159 | fizika mini igre »Mačka v kleti« (ena mačka, 2–7 miši, sir, sodi, luknje), boti in posnetki. | `DT`, `RAD`, `CORNERS`, `LEVELS`, `cellar`, `createMisi` … (+13) |
| `engine/moments.js` | 47 | najboljši trenutki partije iz dogodkov, za podelitev na TV-ju. | `momentsOf`, `best` |
| `engine/narocilo.js` | 32 | »Naročilo!« (spomin): zaporedja iz semena, točkovanje in boti. | `FOOD`, `LENGTHS`, `ORDERS`, `typeTime`, `TAP`, `ordersOf` … (+5) |
| `engine/runda.js` | 41 | »Še eno rundo?« (tveganje): kdaj vrag zaloputne vrata in znaki pred tem iz semena, rast računa, točkovanje in boti. | `NIGHTS`, `SHUT`, `nightOf`, `billAt`, `nightTimes`, `nightPoints` … (+2) |
| `engine/sides.js` | 34 | strani v mini igrah z ekipami ali enim proti vsem: kdo je s kom in koliko dobi vsaka stran. | `members`, `pickSides`, `soloOf`, `sidePlaces`, `payouts` |
| `engine/skill.js` | 49 | vsebina iz semena, točkovanje in boti za »Na zdravje!« (refleks) in »Toči do črte« (občutek). | `POURS`, `OVER`, `makePour`, `level`, `timeTo`, `pourScore` … (+16) |
| `engine/sodi.js` | 155 | fizika mini igre »Kotaljenje sodov« (vodilni z vrha hodnika kotali sode, 2–7 gostov se umika), boti in posnetki. | `W`, `TILT`, `LEVELS`, `createSodi`, `endOf`, `aimOf` … (+15) |
| `engine/tempo.js` | 50 | trajanja vseh dogodkov, premisleka in mini iger (ms) v eni tabeli ter ocena dolžine partije. | `TIMES`, `duration`, `total`, `THINK`, `ANNOUNCE`, `ROOM` … (+9) |
| `engine/tray.js` | 115 | fizika mini igre »S pladnja!« za 2–8 vrčkov (drsijo po krčečem se pladnju) in boti. | `DT`, `createTray`, `bump`, `shove`, `radiusAt`, `stepTray` … (+10) |
| `engine/version.js` | 4 | različica igre v sobi. | `VERSION` |
| `engine/vrata.js` | 37 | »Kdo je še notri?« (štetje): prihodi in odhodi iz semena, točkovanje in boti. | `LEVELS`, `DOORS`, `visitsOf`, `countPoints`, `botCount` |
| `engine/vrc.js` | 44 | »Grabi vrč!« (blef): vsak na skrivaj izbere vrč, kdor je edini, dobi njegovo vrednost. | `GRABS`, `mugsFor`, `grabTimes`, `grabPoints`, `grabMix`, `botGrab` |
| `engine/zamasek.js` | 146 | fizika mini igre »Zamašek v gol« (ekipi vrčkov zbijata velik zamašek v gol na drugi strani mize), boti in posnetki. | `H`, `HELP`, `createZamasek`, `powerOf`, `kick`, `stepZamasek` … (+14) |
| `game.js` | 246 | meni, potek solo partije (človek in 1–7 botov), vstop v sobo, vaja mini iger, pravila in konec. | — |
| `mini/cekin.js` | 66 | »Cekin na tarčo« — trikrat zadrsaj cekin proti sredini mize; štejejo vsi, ki na koncu ležijo na tarči. | — |
| `mini/frame.js` | 165 | okvir mini iger: razlaga in »Pripravljen«, igra, mesta; sledi stopnjam iz net/mini.js. | `GAMES`, `scoresHTML`, `headHTML`, `miniNote`, `showMini`, `runMini` |
| `mini/klop.js` | 79 | »Potegni klop!« — ekipi vlečeta klop; tapni, ko se krog zapre. | — |
| `mini/misi.js` | 92 | »Mačka v kleti« — ena mačka lovi, miši kradejo sir in ga nosijo v luknji. | — |
| `mini/narocilo.js` | 66 | »Naročilo!« — zapomni si, kaj omizje naroča, in natipkaj v istem vrstnem redu. | — |
| `mini/pivo.js` | 75 | »Toči do črte« — drži za točenje, spusti pri črti; čez rob je nič točk. | — |
| `mini/pladenj.js` | 66 | »S pladnja!« — potegni in spusti, da se vrček zapodi; pladenj se manjša, zadnji zmaga. | — |
| `mini/poteg.js` | 68 | skupen oder iger na poteg (»S pladnja!«, »Mačka v kleti«, »Cekin na tarčo«, »Zamašek v gol«, »Kotaljenje sodov«): platno, vnos povleci in spusti … | `pullStage` |
| `mini/prizor.js` | 29 | skupen potek iger »najprej glej, nato odgovori« (»Naročilo!«, »Kdo je še notri?«): prizor, zamik zaradi TV-ja, rok za odgovor. | `sceneRound` |
| `mini/runda.js` | 83 | »Še eno rundo?« — račun na hišo raste, vrag pa lahko vsak hip zaloputne vrata; pravočasno tapni »Grem domov«. | — |
| `mini/sodi.js` | 90 | »Kotaljenje sodov« — vodilni z vrha hodnika kotali sode, drugi se umikajo; vse na poteg in spust. | — |
| `mini/vrata.js` | 94 | »Kdo je še notri?« — preštej, koliko gostov je po vseh prihodih in odhodih ostalo v gostilni. | — |
| `mini/vrc.js` | 62 | »Grabi vrč!« — vsak na skrivaj izbere vrč, vsi se razkrijejo hkrati; enaka izbira se polije. | — |
| `mini/zamasek.js` | 82 | »Zamašek v gol« — ekipi vrčkov s potegom in spustom zbijata zamašek v gol na drugi strani mize. | — |
| `mini/zdravje.js` | 79 | »Na zdravje!« — tapni samo ob pravem vzkliku, lažni te stane točko. | — |
| `net/clock.js` | 34 | ura, ki teče tudi v skritem zavihku (Web Worker; brez njega setInterval), in umetna zakasnitev z izgubo za preizkus. | `ticker`, `badNet`, `slow`, `wrapRoom` |
| `net/mini.js` | 233 | sodnik in udeleženec mini igre na eni napravi: stopnje, vzporedni krogi, skupna simulacija s posnetki, napoved, izpadli in prevzem hosta. | `createMini` |
| `net/protocol.js` | 210 | miza v sobi (ena naprava): namere, koraki hosta, ura potez, boti na praznih sedežih in prevzem hosta. | `EMOTES`, `createNode` |
| `net/roles.js` | 21 | kdo sedi za mizo, kaj kaže zaslon naprave (TV, krmilnik ali oboje) in ocena zamika slike na TV-ju. | `seatList`, `screenOf`, `TV_LIMIT`, `tvDelay` |
| `net/table.js` | 332 | igra v sobi: lobby, vloga zaslona (TV, krmilnik, oboje), miza na tej napravi (vrsta korakov, izbire, čakanje, vzkliki, ura) in vrnitev po osvežitvi. | `createOnline` |
| `net/update.js` | 17 | okno »Igra je bila posodobljena« in osvežitev strani s svežo kodo, ki ohrani sobo. | `updatedHTML`, `reloadFresh` |
| `rewards.js` | 112 | nagrade huba (XP, oddaja igre, dogodki nalog, dosežki) in lastna statistika iz končnega stanja partije; vsaka partija natanko enkrat. | `MANY`, `DOZEN`, `NICK`, `XP`, `paidKey`, `xpOf` … (+8) |
| `view/board.js` | 122 | plošča v SVG (miza, sveče, poti s smerjo, klet, most, sod, ključ, vrčki do 8 gostov) in animacije na njej. | `mugSVG`, `drawBoard`, `drawLinks`, `slots`, `placeKey`, `hop` … (+8) |
| `view/choose.js` | 110 | izbira igralca na potezi (gumbi, oznake na plošči, tipke 1–9 in presledek) za vse faze pravil. | `choosing`, `ask`, `wireChoices`, `distances`, `choose` |
| `view/devil.js` | 25 | vrag z izrazi: AI slika (art/vrag) ali narisan SVG kot rezerva. | `FACE`, `devilHTML`, `devilSVG` |
| `view/info.js` | 68 | okna in kartice ob igri: razlaga ob prvem obisku, zvok (učinki in glasba) ter moja statistika z dosežki. | `STEPS`, `intro`, `closeIntro`, `soundPanel`, `statsCard` |
| `view/music.js` | 84 | glasba plošče in mini iger ter žamor gostilne z ognjem (AI posnetki iz sounds/); v zadnjem krogu je plošča hitrejša in za ton višja. | `BARS`, `PACE`, `play`, `set`, `synthOnly`, `modeOf` … (+3) |
| `view/play.js` | 162 | predvajalnik dogodkov (besedila, zvoki, animacije) in stanje na zaslonu; pravil ne računa. | `createPlayer` |
| `view/sound.js` | 98 | zvoki (Kenney CC0 v sounds/), vragov smeh in vrata (AI posnetka, brez njih sinteza) ter sintetizirani točenje, piski, predmeti in pravila; ena … | `MAPA`, `setQuiet`, `state`, `isOn`, `setOn`, `setPad` … (+15) |
| `view/tv.js` | 52 | samo za TV: besedilo ob potezi, podelitev od zadnjega do prvega z najboljšimi trenutki, gumbi le ob premiku miške. | `turnText`, `podium`, `mouseButtons` |
| `view/util.js` | 47 | barve sedežev, slovenske oblike, čakanje, ki ga prekine izhod iz igre, in zanka sličic. | `esc`, `COLORS`, `letter`, `plural`, `coin`, `Quit` … (+4) |

**Podatki:** `zvok/` (3 JSON).
**Testi:** `tests/vrazja-gostilna-igre.js`, `tests/vrazja-gostilna-igre2.js`, `tests/vrazja-gostilna-igre3.js`, `tests/vrazja-gostilna-mini.js`, `tests/vrazja-gostilna-nagrade.js`, `tests/vrazja-gostilna-net.js`, `tests/vrazja-gostilna-pult.js`, `tests/vrazja-gostilna-tv.js`, `tests/vrazja-gostilna-zvok.js`, `tests/vrazja-gostilna.js` (`node tests/run-node.mjs vrazja-gostilna`).
**Orodja:** `tools/vrazja-gostilna-ping.mjs`, `tools/vrazja-gostilna-sim.mjs`.
<!-- ZEMLJEVID-MODULOV:END -->

## Kako teče
- `engine/` so čista pravila: `act(stanje, akcija) → { state, events }`. Stanje je čist JSON, naključje pride iz semena in števca `n`.
- `game.js` izbere akcijo (človek `view/choose.js`, bot `engine/bots.js`, mini igra `mini/frame.js`), pokliče `act` in dogodke da v `view/play.js`.
- `view/play.js` samo predvaja; koliko traja dogodek, pove `engine/tempo.js` (v sobi host po njem čaka med potezami).
- Človek je na sedežu `me` (−1 = sami boti). Nikjer ne predpostavljaj, da je to 0.
- Mini igro vodi sodnik `net/mini.js`, isti v solo igri in v sobi; `mini/frame.js` samo prikazuje njegove stopnje (`uvod` → `igra` → `izid`).

## Kako teče v sobi
- `net/protocol.js` je ena miza na eni napravi, brez DOM: čas, prisotne in pošiljanje dobi od zunaj, zato jo testi vrtijo na navideznem omrežju. Sporočila so
  opisana na vrhu datoteke. `act` kliče samo host; vsak `korak` nosi celotno stanje (največ 4 kB), zato lahko partijo nadaljuje kdorkoli.
  Izjema: ob prevzemu sredi »Naročila« pri 8 igralcih nosi še zbrane odgovore in ima ~4,3 kB (test dovoli 4,5).
- **Mandat (`term`)** zraste ob vsakem prevzemu in višji vedno velja. Tako se podredi tudi host, ki je izgubil povezavo in ne ve, da ga je kdo zamenjal.
- **Različica (`engine/version.js`):** `VERSION` je v nastavitvah sobe, v `koraku`, utripu in zapisu v `sessionStorage`. Naprava z drugo (ali brez) partije ne odpre in nikoli ne prevzame vodenja:
  pokaže »Igra je bila posodobljena« (`net/update.js`; gumb prenese svežo kodo in se vrne v isto sobo), s sporočilom `star` pa drugim pove, da njen stol vodi bot.
  **Povečaj jo ob vsaki novi mini igri, plošči ali polju v stanju.** Koda izpred faze 09 preverjanja ne pozna.
- Host teče na `setInterval` in čaka po `tempo.js` (`ROOM` = vsi roki), ne po svoji animaciji. Po 20 s izbere namesto igralca, ki ne igra; odsotnemu da po 20 s bota.
- `net/table.js` predvaja korake iz vrste; kdor zaostane za več kot dva, skoči na zadnje stanje. Zadnji korak je v `sessionStorage`, zato osvežitev preživi tudi host brez drugih ljudi.
- **Mini igre v živo** (`net/mini.js`, sporočila na vrhu datoteke): *vzporedna* — vsak meri pri sebi, host zbere surove rezultate kroga in izračuna točke, zato zakasnitev ne šteje;
  *skupna* — host simulira in 15× na sekundo pošlje posnetek, drugi vrčki so interpolirani (100 ms), lasten je napovedan. Tudi host gleda svoje posnetke, njegovi sunki pa počakajo pol povprečnega pinga.
- Ko host odide: vzporedna se nadaljuje (naprave rezultate pošljejo znova), skupna se enkrat ponovi z novim `mid`, drugič odločijo mesta zadnjega posnetka. Izpadli so zadnji, kdor se vrne, gleda.
- Ura sobe teče v Web Workerju (`net/clock.js`), zato skrit zavihek hosta igre ne ustavi.
- **Na časten način:** seme je v stanju, ki ga dobijo vsi, zato bi kdo z orodji brskalnika lahko poznal prihodnje mete ali poslal lažne točke. To sprejmemo.

## TV in telefoni
- Vlogo zaslona določi `screenOf` (`net/roles.js`) iz `hub.tvView()` in `room.watchers()`: `'tv'`, `'krmilnik'` (telefon, ko je v sobi TV) ali `'oboje'` (brez TV-ja, solo).
  `net/table.js` jo preveri ob vsakem tiku, zato TV lahko pride in odide med partijo; telefon po 3 s brez TV-ja spet kaže ploščo. Na `<body>` sta razreda `vg-tv` in `vg-pad`.
- TV nima sedeža (`node.seat` = −1), lahko pa je host. Navaden profil postane TV s stikalom v lobbyju (`setTvView` in `setWatching`), naprava (`?tv=1`) je TV vedno. Soba ima `settings.watch`.
- Črke izbir so iz `engine/marks.js` in se med vrstami ne ponovijo: TV pokaže vse možnosti hkrati, telefon pa po vrsti, ne da bi moral TV vedeti, kaj je igralec že izbral.
- TV predvaja 12 % počasneje (`TV_PACE`). Telefon izid partije pokaže šele, ko ga TV razglasi (`podiumTime`). Trenutki za podelitev: `engine/moments.js`.
- Mere na TV-ju so v `--u` (1 px pri 1280×720). Besedilo naj bo vsaj `calc(24 * var(--u))`. Gumbi so vidni samo ob premiku miške.
- Zvok igra TV, telefon le svoj odziv (`sound.own`); gumb na telefonu preklaplja svoj → vse → nič.
- **Zamik v skupni igri** (poteg → premik na TV-ju, navidezno omrežje, ping 20 / 80 ms): TV vodi 33 / 59 ms, vodi telefon 136 / 200 ms. Nad ocenjenimi 200 ms (`tvDelay`) je pladenj tudi na telefonu.
  Najbolje je, da sobo ustvari TV.

## Kako dodam mini igro
1. **Logika** v `engine/` (brez DOM, vsebina samo iz `seed`) in vnos v `LOGIC` v `engine/minis.js`; oblika obeh vrst je opisana na vrhu datoteke.
2. **Prikaz** `mini/<id>.js`: `{ id, title, how, show(točke), run(ctx) }`, vpis v `GAMES` v `mini/frame.js`. Opis `ctx` je tam na vrhu. Poslušalci dobijo `ctx.signal`, čakanja `ctx.wait` in `ctx.loop`.
   Upoštevaj **`ctx.screen`** (preveri ga sproti, ker se med igro lahko spremeni): `'tv'` pokaže vse igralce brez vnosa in nikoli znaka, na katerega se je treba hitro odzvati (TV zamuja);
   `'krmilnik'` pokaže samo vnos in lasten lik, odziv igralca gre prek `ctx.sound.own`; `'oboje'` pokaže vse. `ctx.delay()` je ocena zamika na TV-ju, `pad` v opisu igre je namig za telefon.
3. Povečaj `VERSION` (`engine/version.js`) in vpiši igro v `MINI` (`engine/tempo.js`, izmerjeno trajanje). V izbor partije pride sama iz `LOGIC` (`min` = najmanj igralcev; pravila spodaj). Omrežja (`net/mini.js`) ni treba dopolniti.
4. **Strani:** `sides: 'ekipi'` ali `'sam'` v `LOGIC` in `teams` (ime, znak, barva, `win`, `role`) v prikazu; kdo je s kom, pove `ctx.sides`. Člani iste strani morajo dobiti enake točke, nagrade nato razdeli motor.
   Stran naj bo vedno vidna z barvo in znakom ali besedo.
5. Igra na poteg uporabi `mini/poteg.js` (vnos, puščica, ploščad na telefonu; `goal` nariše smer cilja). Igra »prizor, nato odgovor« uporabi `sceneRound` (`mini/prizor.js`):
   prizor gleda telefon na TV-ju, gumbi se odprejo šele, ko ga zagotovo konča tudi TV (`sceneEnd`, `TV_WAIT`).

| Vzporedna | Skupna |
|---|---|
| krogi od `ctx.from`, vsak prek `ctx.round(i, play)`; `play` vrne surov rezultat ali `null` (gledalec) | vsako sličico `ctx.view()` (lahko `null`), vnos samo prek `ctx.push(x, y)` |
| `clean` zavrne neveljavne in nemogoče vrednosti | `pack`/`unpack` z vrstnim redom izpadlih; posnetek največ ~300 B |
| `length` = najdaljši običajni krog (rok je +4 s), `reveal` = koliko časa se kaže izid kroga | `step` s stalnim korakom, `done` se vedno zgodi (časovna meja) |
|  | `bodies` (liki po sedežih, vsak ima x in y), `ready` (ali lik lahko dobi vnos), `event`/`readEvent` (dogodki v posnetku) |
| rezultatov drugih ljudi pred koncem kroga ni: pokaži jih ob izidu; `ctx.got()` pove, kdo je že oddal | `input` vrne `null`, če sunek še ne more veljati (host ga zadrži 0,25 s) |

**Izbor** (`engine/izbor.js`, `pickMinis`): čista funkcija semena, velikosti mize, števila krogov in prejšnjega izbora (`prev`). V partiji se nobena igra ne ponovi, igri s stranmi nista nikoli zapored;
pri 4+ igralcih jih je 1–3, v kratki partiji natanko ena, pri treh največ dve. Prednost imajo igre, ki jih v prejšnji partiji iste sobe (ali prejšnji solo partiji na napravi) ni bilo. `?seed=` prejšnjega izbora ne upošteva.

Preveri: solo; `?mini=<id>&zamik=120&izguba=5` (vaja, kot da je host drugje); soba s 4 okni in `&soba=1&mini=<id>`; odhod hosta sredi igre; osvežitev; `ctx.playing` = false. Testi v
`tests/vrazja-gostilna-mini.js` gredo sami čez vse vnose v `LOGIC`, le navidezni človek v `tests/vrazja-gostilna-net.js` (`human`) mora znati igrati novo igro.

## Pult, predmeti in stave
- `engine/items.js`: `ITEMS` (cena, ikona, `short` za gumb, `text` za pravila) in `BETS`; tabele v meniju se rišejo iz teh podatkov in iz `RULES`. `shopOf(s)` da tri predmete kroga iz semena.
- Faza `shop` se odpre, ko igralec pride na ⌂ ali gre mimo in ima za kaj plačati; preostali koraki so v stanju, zato nakup preživi menjavo hosta. Akciji sta `{ type: 'shop', item | 'ne' }` in `{ type: 'item', item, target }` (faza `roll`).
- Nov predmet: vnos v `ITEMS`, učinek v `game.js` (`uses` našteje dovoljene cilje, tudi za bote), `useValue` in `WISH` v `bots.js`, trajanje v `tempo.js`, izbira cilja v `view/choose.js`. Testi v `tests/vrazja-gostilna-pult.js` preverijo vse pare s pravili.
- Zbadljivke so v `engine/lines.js`. Izbere jih motor in v dogodek zapiše `l` (»vrsta:številka«); prikaz kliče samo `quote`. Ne kliči `Math.random`.
- Privzeto število krogov pove `roundsFor(n)`: 7, pri 7 in 8 igralcih 6.
- Po spremembi gumbov ali pasu gostov preveri 8 igralcev s predmeti in dolgovi na 375×812 in 812×375: izbire ne smejo zahtevati pomikanja.

## Strani (ekipe in eden proti vsem)
- Ko partija pride v fazo `mini`, `act` zapiše `s.sides` (stran vsakega sedeža ali `null`; `engine/sides.js`), sodnik jih nosi v `m.sides`. Izračun je iz stanja in semena, zato ga ima tudi nov host.
- *Ekipi* sta čim bolj izenačeni po premoženju (ključ = 10 cekinov), *sam* je trenutno vodilni; ob izenačenju odloči seme.
- Člani strani dobijo povprečje nagrad mest, ki jih zasedejo, zaokroženo navzdol. Izpadli je zadnji sam, ekipa igra naprej. Moč zadnjega dobi najrevnejši poraženec. Za Kralja mize zmaga množice nad enim ne šteje.
- »Grabi vrč« pri dveh ima dodatno pravilo (eden manj izpije oba), ker najvišji vrč sicer nikoli ne izgubi. »Mačka v kleti«: hitrost mačke in število sirov sta v `LEVELS` (`engine/misi.js`) po številu miši; po spremembi poženi `node tools/vrazja-gostilna-sim.mjs --mini --igralcev 3,4,6,8`.
- »Zamašek v gol«: manjši ekipi pomaga `HELP` (`engine/zamasek.js`): suva močneje in pogosteje. Trk vrčkov in zamaška je `bump` iz `engine/tray.js`.
- »Kotaljenje sodov«: `LEVELS` (`engine/sodi.js`) po številu gostov. Po prvem zadetku ima sodar le še `AFTER` sekund, zato nihče ne čaka več kot 20 s.
- `ctx.view().lead` pove, za koliko sekund je moj napovedani lik pred ostalo sliko. »Sodi« zanj premaknejo še sode (gibljejo se enakomerno), da se igralec umika temu, kar res pride.

## Nagrade, slike in glasba
- **Nagrade** (`rewards.js`): ob koncu partije vsaka naprava enkrat pokliče `hub.reportGame`, XP, dosežke in statistiko (`statistika` v `game_saves`). TV, gost, vaja, zapuščena partija in partija
  z manj kot 4 krogi (`SHORT_GAME`) ne dobijo nič. Oznaka oddane partije je v `localStorage` po uporabniku, zato osvežitev in menjava hosta ne plačata dvakrat.
- Nagrade so vezane na `"live"` v `games.json`; `?nagrade=1` jih vklopi tudi brez tega. Preizkušaj z `?offline=1`, sicer se zapišejo v pravo bazo.
- Dosežke izračuna `marks` v `rewards.js` iz stanja in polj `tops`, `buys`, `loan` igralca; nov dosežek dodaj tja in v `shared/achievements.js`.
- **Slike** (`art/`): seznami `vrag` in `predmeti` (1:1, prozorno) ter `ozadja` (16:9), opisi v `art/opisi.js`, pregled `art/pregled.html`. V igro pridejo samo prek `art/pictures.js`;
  brez slike ali ob napaki ostanejo SVG in emoji. Plošča, poti, oznake in številke so vedno SVG. Ukaz: `node tools/art.mjs run vrazja-gostilna/vrag --next 5`.
- **Glasba** (`view/music.js`): AI posnetka za ploščo in mini igre, igra samo na TV-ju, v solo igri in v vaji; v zadnjem krogu je plošča hitrejša, v igrah na sluh (`HUSH`) glasbe ni. Glasnosti zvokov in glasbe sta ločeni.
  Žamor z ognjem teče na istih napravah, a spada k učinkom. Brez posnetka igra valček iz kode, žamora ni.
- **AI posnetki** (`zvok/zvok.config.js`, `tools/zvok.mjs`): glasba, žamor, trije vragovi smehi in vrata; ostali učinki so Kenney in sinteza (`view/sound.js`). Obe vrsti datotek sta v `sounds/`, v `index.js` so le AI.
- Uvod v štirih korakih, plošča za zvok in statistika v meniju so v `view/info.js`.

## Preizkus
Soba: `?offline=1&igralec=1` in v drugem oknu `?offline=1&igralec=2&room=KODA` (dodaj `&krogi=1` hostu za kratko partijo). TV: `?offline=1&tv=1`. V konzoli `__gostilna().node` pove `seq`, `term`, `lead`.
`?seed=…` ista partija · `?igralcev=8` · `?sedez=3` · `?krogi=2` · `?mini=zdravje|pivo|pladenj|vrc|klop|misi|narocilo|vrata|cekin|runda|zamasek|sodi` (vaja; `&stran=0|1` izbere stran, pri `misi` je 1 mačka, pri `sodi` 1 sodar; s `&soba=1` vedno ta igra v sobi, če je igralcev dovolj) · `?zamik=120&izguba=5` slabo omrežje (ms v eno smer, %) · `?boti=1` igra sama in hitro.
Testi: `node tests/run-node.mjs vrazja-gostilna` (mreža: `tests/vrazja-gostilna-net.js`, mini igre v živo: `tests/vrazja-gostilna-mini.js`). TV: `tests/vrazja-gostilna-tv.js`. Strani in mini igre 4–6: `tests/vrazja-gostilna-igre.js`. Mini igre 7–9 in različica: `tests/vrazja-gostilna-igre2.js`. Mini igre 10–12 in izbor: `tests/vrazja-gostilna-igre3.js`. Predmeti, pravila in stave: `tests/vrazja-gostilna-pult.js`. Prednost hosta: `node tools/vrazja-gostilna-ping.mjs 150 pladenj|zamasek`. Ravnovesje: `node tools/vrazja-gostilna-sim.mjs --n 500 --igralcev 2,4,6,8` (`--mini`: mačka, sodar, manjša ekipa, vrči in stalen čas pri rundi, `--moc`: ali se poraz splača, `--hitro`: naključne mini igre za hitro iskanje nastavitev).
