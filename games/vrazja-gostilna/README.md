# Vražja gostilna

Namizna igra z mini igrami za 2–8: v sobi vsak na svoji napravi, prazna mesta vodijo boti, ali solo z 1–7 boti. Načrt in pravila: [`prompts/vrazja-gostilna/NACRT.md`](../../prompts/vrazja-gostilna/NACRT.md).
Stanje: »kmalu« — igra je dosegljiva samo na svojem naslovu, brez nagrad huba (faza 08).

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (23 modulov, 2298 vrstic). Preberi to, nato samo module, ki jih spreminjaš
(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs vrazja-gostilna`.

| Modul | Vrstic | Vloga | Glavni izvozi |
|---|---|---|---|
| `engine/auto.js` | 41 | samodejne mini igre in cela partija z boti (testi, simulacija, preizkus). | `autoTray`, `autoScores`, `miniSeed`, `autoGame` |
| `engine/board.js` | 51 | plošča kot graf (20 polj, razcepa, premični most, sod), izhodi in razdalje. | `NODES`, `BRIDGES`, `KEY_NODES`, `edges`, `exits`, `barrelSpots` … (+1) |
| `engine/bots.js` | 57 | računalniški gostje in njihove odločitve na plošči. | `STYLES`, `NEUTRAL`, `GUESTS`, `guests`, `choose` |
| `engine/game.js` | 241 | potek partije za 2–8 igralcev kot stroj stanj: act(s, akcija) → { state, events }. Brez DOM in brez ure; stanje je čist JSON. | `ROUNDS`, `MIN_PLAYERS`, `PRIZES`, `prizes`, `AWARDS`, `LOAN` … (+13) |
| `engine/minis.js` | 38 | logika vseh mini iger v eni obliki, ki jo poznajo sodnik (net/mini.js), boti in testi. | `FASTEST`, `LOGIC`, `roundPoints`, `tally` |
| `engine/skill.js` | 49 | vsebina iz semena, točkovanje in boti za »Na zdravje!« (refleks) in »Toči do črte« (občutek). | `POURS`, `OVER`, `makePour`, `level`, `timeTo`, `pourScore` … (+16) |
| `engine/tempo.js` | 39 | trajanja vseh dogodkov, premisleka in mini iger (ms) v eni tabeli ter ocena dolžine partije. | `TIMES`, `duration`, `total`, `THINK`, `ANNOUNCE`, `ROOM` … (+4) |
| `engine/tray.js` | 110 | fizika mini igre »S pladnja!« za 2–8 vrčkov (drsijo po krčečem se pladnju) in boti. | `DT`, `createTray`, `shove`, `radiusAt`, `stepTray`, `trayDone` … (+9) |
| `game.js` | 178 | meni, potek solo partije (človek in 1–7 botov), vstop v sobo, vaja mini iger, pravila in konec. | — |
| `mini/frame.js` | 133 | okvir mini iger: razlaga in »Pripravljen«, igra, mesta; sledi stopnjam iz net/mini.js. | `GAMES`, `scoresHTML`, `headHTML`, `showMini`, `runMini` |
| `mini/pivo.js` | 75 | »Toči do črte« — drži za točenje, spusti pri črti; čez rob je nič točk. | — |
| `mini/pladenj.js` | 82 | »S pladnja!« — potegni in spusti, da se vrček zapodi; pladenj se manjša, zadnji zmaga. | — |
| `mini/zdravje.js` | 70 | »Na zdravje!« — tapni samo ob pravem vzkliku, lažni te stane točko. | — |
| `net/clock.js` | 34 | ura, ki teče tudi v skritem zavihku (Web Worker; brez njega setInterval), in umetna zakasnitev z izgubo za preizkus. | `ticker`, `badNet`, `slow`, `wrapRoom` |
| `net/mini.js` | 232 | sodnik in udeleženec mini igre na eni napravi: stopnje, vzporedni krogi, skupna simulacija s posnetki, napoved, izpadli in prevzem hosta. | `createMini` |
| `net/protocol.js` | 194 | miza v sobi (ena naprava): namere, koraki hosta, ura potez, boti na praznih sedežih in prevzem hosta. | `EMOTES`, `createNode` |
| `net/table.js` | 237 | igra v sobi: lobby, miza na tej napravi (vrsta korakov, izbire, čakanje, vzkliki, ura) in vrnitev po osvežitvi. | `createOnline` |
| `view/board.js` | 106 | plošča v SVG (miza, sveče, poti s smerjo, klet, most, sod, ključ, vrčki do 8 gostov) in animacije na njej. | `mugSVG`, `drawBoard`, `drawLinks`, `slots`, `placeKey`, `hop` … (+7) |
| `view/choose.js` | 81 | izbira igralca na potezi (gumbi, oznake na plošči, tipke 1–9 in presledek) za vse faze pravil. | `choosing`, `ask`, `wireChoices`, `distances`, `choose` |
| `view/devil.js` | 38 | narisan vrag (SVG z izrazi) in njegove zbadljivke. | `devilSVG`, `line` |
| `view/play.js` | 124 | predvajalnik dogodkov (besedila, zvoki, animacije) in stanje na zaslonu; pravil ne računa. | `createPlayer` |
| `view/sound.js` | 41 | zvoki (Kenney CC0 v sounds/) in sintetizirani vragov smeh, točenje in piski. | `isOn`, `toggle`, `unlock`, `play`, `tone`, `laugh` … (+1) |
| `view/util.js` | 47 | barve sedežev, slovenske oblike, čakanje, ki ga prekine izhod iz igre, in zanka sličic. | `esc`, `COLORS`, `letter`, `plural`, `coin`, `Quit` … (+4) |

**Testi:** `tests/vrazja-gostilna-mini.js`, `tests/vrazja-gostilna-net.js`, `tests/vrazja-gostilna.js` (`node tests/run-node.mjs vrazja-gostilna`).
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
- **Mandat (`term`)** zraste ob vsakem prevzemu in višji vedno velja. Tako se podredi tudi host, ki je izgubil povezavo in ne ve, da ga je kdo zamenjal.
- Host teče na `setInterval` in čaka po `tempo.js` (`ROOM` = vsi roki), ne po svoji animaciji. Po 20 s izbere namesto igralca, ki ne igra; odsotnemu da po 20 s bota.
- `net/table.js` predvaja korake iz vrste; kdor zaostane za več kot dva, skoči na zadnje stanje. Zadnji korak je v `sessionStorage`, zato osvežitev preživi tudi host brez drugih ljudi.
- **Mini igre v živo** (`net/mini.js`, sporočila na vrhu datoteke): *vzporedna* — vsak meri pri sebi, host zbere surove rezultate kroga in izračuna točke, zato zakasnitev ne šteje;
  *skupna* — host simulira in 15× na sekundo pošlje posnetek, drugi vrčki so interpolirani (100 ms), lasten je napovedan. Tudi host gleda svoje posnetke, njegovi sunki pa počakajo pol povprečnega pinga.
- Ko host odide: vzporedna se nadaljuje (naprave rezultate pošljejo znova), skupna se enkrat ponovi z novim `mid`, drugič odločijo mesta zadnjega posnetka. Izpadli so zadnji, kdor se vrne, gleda.
- Ura sobe teče v Web Workerju (`net/clock.js`), zato skrit zavihek hosta igre ne ustavi.
- **Na časten način:** seme je v stanju, ki ga dobijo vsi, zato bi kdo z orodji brskalnika lahko poznal prihodnje mete ali poslal lažne točke. To sprejmemo.

## Kako dodam mini igro
1. **Logika** v `engine/` (brez DOM, vsebina samo iz `seed`) in vnos v `LOGIC` v `engine/minis.js`; oblika obeh vrst je opisana na vrhu datoteke.
2. **Prikaz** `mini/<id>.js`: `{ id, title, how, show(točke), run(ctx) }`, vpis v `GAMES` v `mini/frame.js`. Opis `ctx` je tam na vrhu. Poslušalci dobijo `ctx.signal`, čakanja `ctx.wait` in `ctx.loop`.
3. Vpis v izbor mini iger partije (`engine/game.js`) in v `MINI` (`engine/tempo.js`, ocena trajanja). Omrežja ni treba dopolniti.

| Vzporedna | Skupna |
|---|---|
| krogi od `ctx.from`, vsak prek `ctx.round(i, play)`; `play` vrne surov rezultat ali `null` (gledalec) | vsako sličico `ctx.view()` (lahko `null`), vnos samo prek `ctx.push(x, y)` |
| `clean` zavrne neveljavne in nemogoče vrednosti | `pack`/`unpack` z vrstnim redom izpadlih; posnetek največ ~300 B |
| `length` = najdaljši običajni krog (rok je +4 s) | `step` s stalnim korakom, `done` se vedno zgodi (časovna meja) |
| rezultatov drugih ljudi pred koncem kroga ni: pokaži jih ob izidu | `input` vrne `null`, če sunek še ne more veljati (host ga zadrži 0,25 s) |

Preveri: solo; `?mini=<id>&zamik=120&izguba=5` (vaja, kot da je host drugje); soba s 4 okni in `&soba=1&mini=<id>`; odhod hosta sredi igre; osvežitev; `ctx.playing` = false. Testi v
`tests/vrazja-gostilna-mini.js` gredo sami čez vse vnose v `LOGIC`, le navidezni človek v `tests/vrazja-gostilna-net.js` (`human`) mora znati igrati novo igro.

## Preizkus
Soba: `?offline=1&igralec=1` in v drugem oknu `?offline=1&igralec=2&room=KODA` (dodaj `&krogi=1` hostu za kratko partijo). V konzoli `__gostilna().node` pove `seq`, `term`, `lead`.
`?seed=…` ista partija · `?igralcev=8` · `?sedez=3` · `?krogi=2` · `?mini=zdravje|pivo|pladenj` (vaja; s `&soba=1` vedno ta igra v sobi) · `?zamik=120&izguba=5` slabo omrežje (ms v eno smer, %) · `?boti=1` igra sama in hitro.
Testi: `node tests/run-node.mjs vrazja-gostilna` (mreža: `tests/vrazja-gostilna-net.js`, mini igre v živo: `tests/vrazja-gostilna-mini.js`). Prednost hosta: `node tools/vrazja-gostilna-ping.mjs`. Ravnovesje: `node tools/vrazja-gostilna-sim.mjs --n 500 --igralcev 2,4,6,8`.
