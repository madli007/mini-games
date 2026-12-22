# Vražja gostilna

Namizna igra z mini igrami za 2–8 (zdaj solo z 1–7 boti). Načrt in pravila: [`prompts/vrazja-gostilna/NACRT.md`](../../prompts/vrazja-gostilna/NACRT.md).
Stanje: »kmalu« — igra je dosegljiva samo na svojem naslovu, brez nagrad huba (faza 08).

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (18 modulov, 1405 vrstic). Preberi to, nato samo module, ki jih spreminjaš
(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs vrazja-gostilna`.

| Modul | Vrstic | Vloga | Glavni izvozi |
|---|---|---|---|
| `engine/auto.js` | 43 | samodejne mini igre in cela partija z boti (testi, simulacija, preizkus). | `autoTray`, `autoScores`, `miniSeed`, `autoGame` |
| `engine/board.js` | 51 | plošča kot graf (20 polj, razcepa, premični most, sod), izhodi in razdalje. | `NODES`, `BRIDGES`, `KEY_NODES`, `edges`, `exits`, `barrelSpots` … (+1) |
| `engine/bots.js` | 57 | računalniški gostje in njihove odločitve na plošči. | `STYLES`, `NEUTRAL`, `GUESTS`, `guests`, `choose` |
| `engine/game.js` | 241 | potek partije za 2–8 igralcev kot stroj stanj: act(s, akcija) → { state, events }. Brez DOM in brez ure; stanje je čist JSON. | `ROUNDS`, `MIN_PLAYERS`, `PRIZES`, `prizes`, `AWARDS`, `LOAN` … (+13) |
| `engine/skill.js` | 45 | vsebina iz semena, točkovanje in boti za »Na zdravje!« (refleks) in »Toči do črte« (občutek). | `POURS`, `makePour`, `level`, `timeTo`, `pourScore`, `botPour` … (+14) |
| `engine/tempo.js` | 33 | trajanja vseh dogodkov, premisleka in mini iger (ms) v eni tabeli ter ocena dolžine partije. | `TIMES`, `duration`, `total`, `THINK`, `ANNOUNCE`, `HUMAN` … (+2) |
| `engine/tray.js` | 74 | fizika mini igre »S pladnja!« za 2–8 vrčkov (drsijo po krčečem se pladnju) in boti. | `DT`, `createTray`, `shove`, `stepTray`, `trayDone`, `trayScores` … (+3) |
| `game.js` | 162 | meni, potek solo partije (človek in 1–7 botov), vaja mini iger, pravila in konec. | — |
| `mini/frame.js` | 58 | okvir mini iger (razlaga, odštevanje, igra, vrstni red). | `GAMES`, `scoresHTML`, `headHTML`, `runMini` |
| `mini/pivo.js` | 68 | »Toči do črte« — drži za točenje, spusti pri črti; čez rob je nič točk. | — |
| `mini/pladenj.js` | 82 | »S pladnja!« — potegni in spusti, da se vrček zapodi; pladenj se manjša, zadnji zmaga. | — |
| `mini/zdravje.js` | 66 | »Na zdravje!« — tapni samo ob pravem vzkliku, lažni te stane točko. | — |
| `view/board.js` | 106 | plošča v SVG (miza, sveče, poti s smerjo, klet, most, sod, ključ, vrčki do 8 gostov) in animacije na njej. | `mugSVG`, `drawBoard`, `drawLinks`, `slots`, `placeKey`, `hop` … (+7) |
| `view/choose.js` | 81 | izbira igralca na potezi (gumbi, oznake na plošči, tipke 1–9 in presledek) za vse faze pravil. | `choosing`, `ask`, `wireChoices`, `choose` |
| `view/devil.js` | 38 | narisan vrag (SVG z izrazi) in njegove zbadljivke. | `devilSVG`, `line` |
| `view/play.js` | 124 | predvajalnik dogodkov (besedila, zvoki, animacije) in stanje na zaslonu; pravil ne računa. | `createPlayer` |
| `view/sound.js` | 41 | zvoki (Kenney CC0 v sounds/) in sintetizirani vragov smeh, točenje in piski. | `isOn`, `toggle`, `unlock`, `play`, `tone`, `laugh` … (+1) |
| `view/util.js` | 35 | barve sedežev, slovenske oblike, čakanje, ki ga prekine izhod iz igre, in zanka sličic. | `esc`, `COLORS`, `letter`, `plural`, `coin`, `Quit` … (+3) |

**Testi:** `tests/vrazja-gostilna.js` (`node tests/run-node.mjs vrazja-gostilna`).
**Orodja:** `tools/vrazja-gostilna-sim.mjs`.
<!-- ZEMLJEVID-MODULOV:END -->

## Kako teče
- `engine/` so čista pravila: `act(stanje, akcija) → { state, events }`. Stanje je čist JSON, naključje pride iz semena in števca `n`.
- `game.js` izbere akcijo (človek `view/choose.js`, bot `engine/bots.js`, mini igra `mini/frame.js`), pokliče `act` in dogodke da v `view/play.js`.
- `view/play.js` samo predvaja; koliko traja dogodek, pove `engine/tempo.js` (v sobah bo host po njem čakal med potezami).
- Človek je na sedežu `me` (−1 = sami boti). Nikjer ne predpostavljaj, da je to 0.
- Mini igra izvozi `{ id, kind, title, how, show, run(ctx) → točke }`; opis `ctx` je na vrhu `mini/frame.js`. Vsebina mora priti iz `ctx.seed`,
  poslušalci in čakanja pa uporabljajo `ctx.signal`, `ctx.wait` in `ctx.loop`, da jih izhod ustavi.

## Preizkus
`?seed=…` ista partija · `?igralcev=8` · `?sedez=3` · `?krogi=2` · `?mini=zdravje|pivo|pladenj` · `?boti=1` igra sama in hitro.
Testi: `node tests/run-node.mjs vrazja-gostilna`. Ravnovesje: `node tools/vrazja-gostilna-sim.mjs --n 500 --igralcev 2,4,6,8`.
