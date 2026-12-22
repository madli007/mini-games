# Vražja gostilna

Namizna igra z mini igrami za 2–8: v sobi vsak na svoji napravi, prazna mesta vodijo boti, ali solo z 1–7 boti. Načrt in pravila: [`prompts/vrazja-gostilna/NACRT.md`](../../prompts/vrazja-gostilna/NACRT.md).
Stanje: »kmalu« — igra je dosegljiva samo na svojem naslovu, brez nagrad huba (faza 08).

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (20 modulov, 1855 vrstic). Preberi to, nato samo module, ki jih spreminjaš
(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs vrazja-gostilna`.

| Modul | Vrstic | Vloga | Glavni izvozi |
|---|---|---|---|
| `engine/auto.js` | 43 | samodejne mini igre in cela partija z boti (testi, simulacija, preizkus). | `autoTray`, `autoScores`, `miniSeed`, `autoGame` |
| `engine/board.js` | 51 | plošča kot graf (20 polj, razcepa, premični most, sod), izhodi in razdalje. | `NODES`, `BRIDGES`, `KEY_NODES`, `edges`, `exits`, `barrelSpots` … (+1) |
| `engine/bots.js` | 57 | računalniški gostje in njihove odločitve na plošči. | `STYLES`, `NEUTRAL`, `GUESTS`, `guests`, `choose` |
| `engine/game.js` | 241 | potek partije za 2–8 igralcev kot stroj stanj: act(s, akcija) → { state, events }. Brez DOM in brez ure; stanje je čist JSON. | `ROUNDS`, `MIN_PLAYERS`, `PRIZES`, `prizes`, `AWARDS`, `LOAN` … (+13) |
| `engine/skill.js` | 45 | vsebina iz semena, točkovanje in boti za »Na zdravje!« (refleks) in »Toči do črte« (občutek). | `POURS`, `makePour`, `level`, `timeTo`, `pourScore`, `botPour` … (+14) |
| `engine/tempo.js` | 35 | trajanja vseh dogodkov, premisleka in mini iger (ms) v eni tabeli ter ocena dolžine partije. | `TIMES`, `duration`, `total`, `THINK`, `ANNOUNCE`, `ROOM` … (+3) |
| `engine/tray.js` | 74 | fizika mini igre »S pladnja!« za 2–8 vrčkov (drsijo po krčečem se pladnju) in boti. | `DT`, `createTray`, `shove`, `stepTray`, `trayDone`, `trayScores` … (+3) |
| `game.js` | 174 | meni, potek solo partije (človek in 1–7 botov), vstop v sobo, vaja mini iger, pravila in konec. | — |
| `mini/frame.js` | 69 | okvir mini iger (razlaga, odštevanje, igra, vrstni red). | `GAMES`, `scoresHTML`, `headHTML`, `showPlaces`, `runMini` |
| `mini/pivo.js` | 68 | »Toči do črte« — drži za točenje, spusti pri črti; čez rob je nič točk. | — |
| `mini/pladenj.js` | 82 | »S pladnja!« — potegni in spusti, da se vrček zapodi; pladenj se manjša, zadnji zmaga. | — |
| `mini/zdravje.js` | 66 | »Na zdravje!« — tapni samo ob pravem vzkliku, lažni te stane točko. | — |
| `net/protocol.js` | 185 | miza v sobi (ena naprava): namere, koraki hosta, ura potez, boti na praznih sedežih in prevzem hosta. | `EMOTES`, `busy`, `createNode` |
| `net/table.js` | 240 | igra v sobi: lobby, miza na tej napravi (vrsta korakov, izbire, čakanje, vzkliki, ura) in vrnitev po osvežitvi. | `createOnline` |
| `view/board.js` | 106 | plošča v SVG (miza, sveče, poti s smerjo, klet, most, sod, ključ, vrčki do 8 gostov) in animacije na njej. | `mugSVG`, `drawBoard`, `drawLinks`, `slots`, `placeKey`, `hop` … (+7) |
| `view/choose.js` | 81 | izbira igralca na potezi (gumbi, oznake na plošči, tipke 1–9 in presledek) za vse faze pravil. | `choosing`, `ask`, `wireChoices`, `distances`, `choose` |
| `view/devil.js` | 38 | narisan vrag (SVG z izrazi) in njegove zbadljivke. | `devilSVG`, `line` |
| `view/play.js` | 124 | predvajalnik dogodkov (besedila, zvoki, animacije) in stanje na zaslonu; pravil ne računa. | `createPlayer` |
| `view/sound.js` | 41 | zvoki (Kenney CC0 v sounds/) in sintetizirani vragov smeh, točenje in piski. | `isOn`, `toggle`, `unlock`, `play`, `tone`, `laugh` … (+1) |
| `view/util.js` | 35 | barve sedežev, slovenske oblike, čakanje, ki ga prekine izhod iz igre, in zanka sličic. | `esc`, `COLORS`, `letter`, `plural`, `coin`, `Quit` … (+3) |

**Testi:** `tests/vrazja-gostilna-net.js`, `tests/vrazja-gostilna.js` (`node tests/run-node.mjs vrazja-gostilna`).
**Orodja:** `tools/vrazja-gostilna-sim.mjs`.
<!-- ZEMLJEVID-MODULOV:END -->

## Kako teče
- `engine/` so čista pravila: `act(stanje, akcija) → { state, events }`. Stanje je čist JSON, naključje pride iz semena in števca `n`.
- `game.js` izbere akcijo (človek `view/choose.js`, bot `engine/bots.js`, mini igra `mini/frame.js`), pokliče `act` in dogodke da v `view/play.js`.
- `view/play.js` samo predvaja; koliko traja dogodek, pove `engine/tempo.js` (v sobi host po njem čaka med potezami).
- Človek je na sedežu `me` (−1 = sami boti). Nikjer ne predpostavljaj, da je to 0.
- Mini igra izvozi `{ id, kind, title, how, show, run(ctx) → točke }`; opis `ctx` je na vrhu `mini/frame.js`. Vsebina mora priti iz `ctx.seed`,
  poslušalci in čakanja pa uporabljajo `ctx.signal`, `ctx.wait` in `ctx.loop`, da jih izhod ustavi.

## Kako teče v sobi
- `net/protocol.js` je ena miza na eni napravi, brez DOM: čas, prisotne in pošiljanje dobi od zunaj, zato jo testi vrtijo na navideznem omrežju. Sporočila so
  opisana na vrhu datoteke. `act` kliče samo host; vsak `korak` nosi celotno stanje (največ 4 kB), zato lahko partijo nadaljuje kdorkoli.
- **Mandat (`term`)** zraste ob vsakem prevzemu in višji vedno velja. Tako se podredi tudi host, ki je izgubil povezavo in ne ve, da ga je kdo zamenjal.
- Host teče na `setInterval` in čaka po `tempo.js` (`ROOM` = vsi roki), ne po svoji animaciji. Po 20 s izbere namesto igralca, ki ne igra; odsotnemu da po 20 s bota.
- `net/table.js` predvaja korake iz vrste; kdor zaostane za več kot dva, skoči na zadnje stanje. Zadnji korak je v `sessionStorage`, zato osvežitev preživi tudi host brez drugih ljudi.
- **Mini igre so začasne** (oznaka `ZAČASNO` v obeh modulih): vsak igra zase proti botom, host zbere točke. Zamenja jih faza 04.
- **Na časten način:** seme je v stanju, ki ga dobijo vsi, zato bi kdo z orodji brskalnika lahko poznal prihodnje mete ali poslal lažne točke. To sprejmemo.

## Preizkus
Soba: `?offline=1&igralec=1` in v drugem oknu `?offline=1&igralec=2&room=KODA` (dodaj `&krogi=1` hostu za kratko partijo). V konzoli `__gostilna().node` pove `seq`, `term`, `lead`.
`?seed=…` ista partija · `?igralcev=8` · `?sedez=3` · `?krogi=2` · `?mini=zdravje|pivo|pladenj` · `?boti=1` igra sama in hitro.
Testi: `node tests/run-node.mjs vrazja-gostilna` (mreža: `tests/vrazja-gostilna-net.js`). Ravnovesje: `node tools/vrazja-gostilna-sim.mjs --n 500 --igralcev 2,4,6,8`.
