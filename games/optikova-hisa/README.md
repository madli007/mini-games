# Optikova hiša

Escape room v 3D maketi: štiri stekla (toplota, UV, rentgen, preteklost) pokažejo isto sobo vsako drugače. Načrt serije in pravila ugank:
[`prompts/optikova-hisa/NACRT.md`](../../prompts/optikova-hisa/NACRT.md).
Stanje: »kmalu«. Igralni sta prvi sobi kampanje, Trgovina in Delavnica (faza 03); sobi 3 in 4 sta v pripravi. Preizkusna (`?soba=preizkus`) in vzorčna soba
(`?soba=vzorec`) sta dosegljivi samo prek naslova.

Naslov: `?soba=<id>` odpre ali nadaljuje preizkusno sobo, `&seme=…` jo začne z drugimi šiframi, `&meri=1` pokaže sličice na sekundo in pomnilnik.
`__optik()` v konzoli vrne igro v teku (`state`, `room`, `stage`).

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (36 modulov, 3107 vrstic). Preberi to, nato samo module, ki jih spreminjaš
(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs optikova-hisa`.

| Modul | Vrstic | Vloga | Glavni izvozi |
|---|---|---|---|
| `cloud.js` | 53 | napredek in soba v teku na strežniku (shared/progress.js → game_saves). | `progressKey`, `roomKey`, `EMPTY`, `checkProgress`, `mergeProgress`, `withResult` … (+4) |
| `engine/locks.js` | 95 | štiri vrste ključavnic (kolesca, stikala, vrstni red, mesta): vse vrednosti, premiki in začetna lega. | `LOCK_TYPES`, `lockSize`, `lockValues`, `lockStart`, `lockFull`, `lockOk` … (+2) |
| `engine/rng.js` | 3 | PRNG iz semena (isti kot v Arkani); drugega naključja v engine/ in rooms/ ni. | `rngFrom`, `rnd`, `rint`, `shuffle` |
| `engine/room.js` | 177 | stanje sobe in dejanja za katerokoli sobo; applyAction(soba, stanje, dejanje) → { state, events }. Pravilna je vrednost, ki ustreza vsem namigom … | `V`, `LENSES`, `clueAfter`, `puzzleOf`, `itemOf`, `sourceOf` … (+19) |
| `engine/solver.js` | 31 | splošni reševalnik: možne vrednosti ključavnice z danimi lečami in pot od začetka sobe do izhoda. | `candidates`, `solve` |
| `game.js` | 143 | zagon, začetni zaslon, odpiranje in nadaljevanje sob, shranjevanje. | — |
| `rooms/delavnica.js` | 80 | 2. soba kampanje (še rentgen): zobniki v zaprti omarici, žice v steni in brus. | `gearTurn` |
| `rooms/index.js` | 20 | register sob, vrstni red kampanje in pravilo, katera soba je odprta. | `ROOMS`, `CAMPAIGN`, `unlocked`, `nextRoom` |
| `rooms/preizkus.js` | 84 | preizkusna soba s tremi ugankami iz prototipa (predal, ura, sef); podatki, namigi in pogoji. | `clockText` |
| `rooms/tablica.js` | 41 | uganka s tablico za preverjanje vida (preizkusna soba in Trgovina): podatki, namigi in rešitev. | `chartData`, `chartPuzzle` |
| `rooms/trgovina.js` | 74 | 1. soba kampanje (toplota in UV): omara s predalčki, tablica za vid in recept za očala. | `FRAMES`, `SYMBOLS` |
| `rooms/vzorec.js` | 44 | najmanjša soba za preizkus motorja: stikala in mesta, dve uganki hkrati, leča kot predmet v sobi. | — |
| `ui/hud.js` | 66 | vmesnik med igro: izbirnik leč, gumbi ključavnic, inventar, sporočila, beležka, namigi. | `createHud` |
| `ui/menu.js` | 58 | začetni zaslon (nadaljuj, sobe, pravila, nastavitve) in okno ob koncu sobe. | `mmss`, `starsHTML`, `drawMenu`, `finishModal` |
| `ui/notes.js` | 65 | beležka s slikami pogledov (največ 8), odpre se tudi ob ključavnici. | `loadNotes`, `saveNotes`, `createNotes` |
| `view/animals.js` | 76 | silhuete živali na 100 × 100. Ista risba je na tipkah sefa (UV) in na slikah (preteklost). | `animalCanvas` |
| `view/camera.js` | 90 | vrtenje makete, približevanje in prelet k pogledu od blizu. | `createCamera` |
| `view/chart.js` | 17 | tablica za preverjanje vida na steni: črke, UV številke in topla vrstica (uganka iz rooms/tablica.js). | `eyeChart` |
| `view/input.js` | 65 | dotik in miška: v sobi vrti maketo in odpira poglede, v pogledu od blizu poteg in dotik preda prijemu (stage.grab). | `createInput` |
| `view/kit.js` | 238 | gradniki sob (stene, tla, luč, omara, predal, slika, vrata, okno, napis, drobnarije); vsak ima podobo za vse leče. | `cyl`, `disc`, `lam`, `shiny`, `glow`, `WALL` … (+4) |
| `view/lenses.js` | 162 | leče kot svetovi: materiali za vsako lečo in končni senčilnik, ki leči doda teksturo in ob menjavi čez zaslon potegne steklo z lomom in odsevom. | `MODES`, `LENS`, `thermal`, `uvFace`, `XRAY`, `uvLine` … (+3) |
| `view/locks/frame.js` | 54 | ključavnica wheels kot poskusni okvir za očala: oblika okvirja na sredini, levo in desno steklo iz šestih oštevilčenih škatlic. | `trialFrame` |
| `view/locks/gears.js` | 57 | ključavnica wheels kot omarica z gumbi: vsak gumb (8 leg) vrti svoj zobnik za vratci naprej in naslednjega nazaj. | `gearBox` |
| `view/locks/order.js` | 43 | ključavnica order: tipkovnica z lučkami, ki štejejo pritisnjene tipke; zadnja tipka sama sproži poskus. | `keypad` |
| `view/locks/place.js` | 44 | ključavnica place: dotakni se stvari, nato mesta; stvar na mestu se z izbrano zamenja, izbrana se ob drugem dotiku vrne na polico. | `placer` |
| `view/locks/switches.js` | 43 | ključavnica switches: vrsta vzvodov ali drugih delov z dvema legama (make), npr. | `levers` |
| `view/locks/wheels.js` | 148 | ključavnica wheels: kolesca z znaki (drums) in številčnica s kazalcema (dial, eno kolo s 144 legami). | `spinner`, `arrows`, `picker`, `drums`, `handAngles`, `clockFace` … (+2) |
| `view/play.js` | 243 | ena odigrana soba: dejanja gredo v motor, dogodki v prikaz in zvok; vodi čas, pogled, leče in zanko izrisa. | `modalOpen`, `createPlayer` |
| `view/props.js` | 81 | predmeti za vzdušje, ki niso del ugank, so pa v lečah zanimivi (peč, miš, mačka, sledi, lobanja, pajčevina), in ljudje iz leta 1974. | `createProps` |
| `view/rooms/delavnica.js` | 152 | postavitev 2. sobe (delavnica): omarica z gumbi, stroji s stikali, brus in vrata z okroglim okencem. | `build` |
| `view/rooms/preizkus.js` | 158 | postavitev preizkusne sobe (optikova trgovina iz prototipa). | `build` |
| `view/rooms/trgovina.js` | 126 | postavitev 1. sobe (optikova trgovina). | `build` |
| `view/rooms/vzorec.js` | 59 | postavitev vzorčne sobe (stikala, škatle na polici, leča na mizi); najkrajši primer nove sobe. | `build` |
| `view/sound.js` | 86 | Kenney Interface in Impact Sounds (CC0), ostalo sinteza WebAudio; sinteza je tudi rezerva. | `play`, `lensSound`, `isMuted`, `setMuted`, `unlock` |
| `view/stage.js` | 110 | prizor ene sobe: register predmetov z materialom za vsako lečo, vidnost namigov in predmetov po stanju, mesta za pogled od blizu, prijemi in … | `V`, `box`, `createStage` |
| `view/symbols.js` | 21 | znaki na steklih in oblike okvirjev na 100 × 100 (recepti in poskusni okvir v Trgovini). | `drawSymbol`, `drawFrame` |

**Testi:** `tests/optikova-hisa.js` (`node tests/run-node.mjs optikova-hisa`).
<!-- ZEMLJEVID-MODULOV:END -->

## Kako dodaš sobo

1. **`rooms/<id>.js`** (čista logika): `{ id, name, v, seed, lenses, vary(seed), items, puzzles, exit }`. Uganka je
   `{ id, name, needs, uses, lock, clues, hints }`. Rešitve ne zapišeš: to je vrednost, ki ustreza vsem `clues[].ok(vrednost, data)`.
   - `lock`: `wheels` (`n` koles po `m` leg), `switches` (`n`), `order` (`k` od `n`), `place` (`things` na `spots`); vsaj 100 vrednosti.
   - `needs`: id-ji ugank ali predmetov; predmet je treba na mestu tudi uporabiti. Predmet z `lens` je steklo, ki ga igralec najde.
   - `clues[].lenses` so stekla, ki jih namig zahteva **skupaj**; `from: 'start'`, id uganke, po kateri je viden, ali seznam ugank (viden po vseh).
   - `seed` je stalno seme sobe v kampanji; izberi takega, da so namigi dobro berljivi. Predmet ima lahko `say` (stavek, ko ga igralec vzame).
   - Lege pohištva, ki jih potrebuje še druga soba, naj bodo v podatkih (`layout` v `rooms/trgovina.js`; soba 9 je ista trgovina leta 1974).
   - Različica `v` se poveča ob vsaki spremembi ugank: začeta igra stare različice se začne znova.
2. Sobo vpiši v **`rooms/index.js`** (`ROOMS`; sobe kampanje so v `CAMPAIGN`). Test jo odslej sam preveri z 200 semeni.
3. **`view/rooms/<id>.js`**: `build(room, data)` naredi `createKit(room, paleta)`, postavi stene in predmete ter vrne kit z dodatki:
   - ključavnica: `drums`, `dial` (`view/locks/wheels.js`), `levers`, `keypad`, `placer`, `trialFrame` (`frame.js`), `gearBox` (`gears.js`). `drums` s številkami dobi `count: true` (gor = naprej); nova oblika mora imeti isti vmesnik (opis na vrhu `wheels.js`);
   - `spot(id, ime, …)` je mesto, ki se odpre od blizu, `grab(…)` prijem v njem, `clue(id namiga, predmet)` pa skrije podobo, dokler ni na vrsti;
   - `poses[id uganke] = { ms, f(k), look, sound, say, sayAt }` je gib ob odprtju (ob nadaljevanju se postavi v končno lego); besedila mesta in `say` so lahko
     funkcija stanja; neobvezni `leave({ lens, look, glass, wait })` je prizor pred odhodom iz sobe;
   - drobnarije brez namiga (peč, miška, pajčevina, mačka, čaj …) so v `view/props.js`. Ne smejo biti videti kot namig.
4. Vsaka stvar potrebuje podobo za vseh pet pogledov (oko in štiri stekla). `kit.js` jo da za običajne predmete samodejno; preglej jih v igri.

Motorja, vnosa in shranjevanja zaradi nove sobe ni treba spreminjati.

## Shranjevanje

`cloud.js`, dva slota prek `shared/progress.js`: `napredek` (po sobah ostane boljši rezultat) in `soba` (soba v teku ali nagrobnik `{ rev, gone }`).
Beležka s slikami je v IndexedDB in ostane na napravi. Lokalni nastavitvi sta zvok in manj gibanja.

<!-- ZEMLJEVID-MODULOV:BEGIN -->
<!-- ZEMLJEVID-MODULOV:END -->
