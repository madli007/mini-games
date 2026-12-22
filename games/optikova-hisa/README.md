# Optikova hiša

Escape room v 3D maketi: štiri stekla (toplota, UV, rentgen, preteklost) pokažejo isto sobo vsako drugače. Načrt serije in pravila ugank:
[`prompts/optikova-hisa/NACRT.md`](../../prompts/optikova-hisa/NACRT.md).
Stanje: »kmalu«. Motor je narejen (faza 02), sob kampanje še ni; igralni sta preizkusna (`?soba=preizkus`) in vzorčna soba (`?soba=vzorec`).

Naslov: `?soba=<id>` odpre ali nadaljuje preizkusno sobo, `&seme=…` jo začne z drugimi šiframi, `&meri=1` pokaže sličice na sekundo in pomnilnik.
`__optik()` v konzoli vrne igro v teku (`state`, `room`, `stage`).

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (26 modulov, 2359 vrstic). Preberi to, nato samo module, ki jih spreminjaš
(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs optikova-hisa`.

| Modul | Vrstic | Vloga | Glavni izvozi |
|---|---|---|---|
| `cloud.js` | 53 | napredek in soba v teku na strežniku (shared/progress.js → game_saves). | `progressKey`, `roomKey`, `EMPTY`, `checkProgress`, `mergeProgress`, `withResult` … (+4) |
| `engine/locks.js` | 95 | štiri vrste ključavnic (kolesca, stikala, vrstni red, mesta): vse vrednosti, premiki in začetna lega. | `LOCK_TYPES`, `lockSize`, `lockValues`, `lockStart`, `lockFull`, `lockOk` … (+2) |
| `engine/rng.js` | 3 | PRNG iz semena (isti kot v Arkani); drugega naključja v engine/ in rooms/ ni. | `rngFrom`, `rnd`, `rint`, `shuffle` |
| `engine/room.js` | 175 | stanje sobe in dejanja za katerokoli sobo; applyAction(soba, stanje, dejanje) → { state, events }. Pravilna je vrednost, ki ustreza vsem namigom … | `V`, `LENSES`, `puzzleOf`, `itemOf`, `sourceOf`, `needsOf` … (+18) |
| `engine/solver.js` | 31 | splošni reševalnik: možne vrednosti ključavnice z danimi lečami in pot od začetka sobe do izhoda. | `candidates`, `solve` |
| `game.js` | 143 | zagon, začetni zaslon, odpiranje in nadaljevanje sob, shranjevanje. | — |
| `rooms/index.js` | 18 | register sob, vrstni red kampanje in pravilo, katera soba je odprta. | `ROOMS`, `CAMPAIGN`, `unlocked`, `nextRoom` |
| `rooms/preizkus.js` | 111 | preizkusna soba s tremi ugankami iz prototipa (predal, ura, sef); podatki, namigi in pogoji. | `clockText` |
| `rooms/vzorec.js` | 44 | najmanjša soba za preizkus motorja: stikala in mesta, dve uganki hkrati, leča kot predmet v sobi. | — |
| `ui/hud.js` | 64 | vmesnik med igro: izbirnik leč, gumbi ključavnic, inventar, sporočila, beležka, namigi. | `createHud` |
| `ui/menu.js` | 42 | začetni zaslon (nadaljuj, sobe, pravila, nastavitve) in okno ob koncu sobe. | `mmss`, `starsHTML`, `drawMenu`, `finishModal` |
| `ui/notes.js` | 65 | beležka s slikami pogledov (največ 8), odpre se tudi ob ključavnici. | `loadNotes`, `saveNotes`, `createNotes` |
| `view/animals.js` | 76 | silhuete živali na 100 × 100. Ista risba je na tipkah sefa (UV) in na slikah (preteklost). | `animalCanvas` |
| `view/camera.js` | 90 | vrtenje makete, približevanje in prelet k pogledu od blizu. | `createCamera` |
| `view/input.js` | 65 | dotik in miška: v sobi vrti maketo in odpira poglede, v pogledu od blizu poteg in dotik preda prijemu (stage.grab). | `createInput` |
| `view/kit.js` | 223 | gradniki sob (stene, tla, luč, omara, predal, slika, vrata, okno, napis, drobnarije); vsak ima podobo za vse leče. | `cyl`, `disc`, `lam`, `shiny`, `glow`, `WALL` … (+4) |
| `view/lenses.js` | 162 | leče kot svetovi: materiali za vsako lečo in končni senčilnik, ki leči doda teksturo in ob menjavi čez zaslon potegne steklo z lomom in odsevom. | `MODES`, `LENS`, `thermal`, `uvFace`, `XRAY`, `uvLine` … (+3) |
| `view/locks/order.js` | 43 | ključavnica order: tipkovnica z lučkami, ki štejejo pritisnjene tipke; zadnja tipka sama sproži poskus. | `keypad` |
| `view/locks/place.js` | 44 | ključavnica place: dotakni se stvari, nato mesta; stvar na mestu se z izbrano zamenja, izbrana se ob drugem dotiku vrne na polico. | `placer` |
| `view/locks/switches.js` | 38 | ključavnica switches: vrsta vzvodov, vsak je gor (vklopljen) ali dol. | `levers` |
| `view/locks/wheels.js` | 136 | ključavnica wheels: kolesca z znaki (drums) in številčnica s kazalcema (dial, eno kolo s 144 legami). | `drums`, `handAngles`, `clockFace`, `hands`, `dial` |
| `view/play.js` | 224 | ena odigrana soba: dejanja gredo v motor, dogodki v prikaz in zvok; vodi čas, pogled, leče in zanko izrisa. | `modalOpen`, `createPlayer` |
| `view/rooms/preizkus.js` | 165 | postavitev preizkusne sobe (optikova trgovina iz prototipa). | `build` |
| `view/rooms/vzorec.js` | 59 | postavitev vzorčne sobe (stikala, škatle na polici, leča na mizi); najkrajši primer nove sobe. | `build` |
| `view/sound.js` | 80 | Kenney Interface in Impact Sounds (CC0), ostalo sinteza WebAudio; sinteza je tudi rezerva. | `play`, `lensSound`, `isMuted`, `setMuted`, `unlock` |
| `view/stage.js` | 110 | prizor ene sobe: register predmetov z materialom za vsako lečo, vidnost namigov in predmetov po stanju, mesta za pogled od blizu, prijemi in … | `V`, `box`, `createStage` |

**Testi:** `tests/optikova-hisa.js` (`node tests/run-node.mjs optikova-hisa`).
<!-- ZEMLJEVID-MODULOV:END -->

## Kako dodaš sobo

1. **`rooms/<id>.js`** (čista logika): `{ id, name, v, seed, lenses, vary(seed), items, puzzles, exit }`. Uganka je
   `{ id, name, needs, uses, lock, clues, hints }`. Rešitve ne zapišeš: to je vrednost, ki ustreza vsem `clues[].ok(vrednost, data)`.
   - `lock`: `wheels` (`n` koles po `m` leg), `switches` (`n`), `order` (`k` od `n`), `place` (`things` na `spots`); vsaj 100 vrednosti.
   - `needs`: id-ji ugank ali predmetov; predmet je treba na mestu tudi uporabiti. Predmet z `lens` je steklo, ki ga igralec najde.
   - `clues[].lenses` so stekla, ki jih namig zahteva **skupaj**; `from: 'start'` ali id uganke, po kateri je viden.
   - Različica `v` se poveča ob vsaki spremembi ugank: začeta igra stare različice se začne znova.
2. Sobo vpiši v **`rooms/index.js`** (`ROOMS`; sobe kampanje so v `CAMPAIGN`). Test jo odslej sam preveri z 200 semeni.
3. **`view/rooms/<id>.js`**: `build(room, data)` naredi `createKit(room, paleta)`, postavi stene in predmete ter vrne kit z dodatki:
   - ključavnica: `drums`, `dial` (`view/locks/wheels.js`), `levers`, `keypad`, `placer`; nova oblika mora imeti isti vmesnik (opis na vrhu `wheels.js`);
   - `spot(id, ime, …)` je mesto, ki se odpre od blizu, `grab(…)` prijem v njem, `clue(id namiga, predmet)` pa skrije podobo, dokler ni na vrsti;
   - `poses[id uganke] = { ms, f(k), look, sound }` je gib ob odprtju (ob nadaljevanju se postavi v končno lego).
4. Vsaka stvar potrebuje podobo za vseh pet pogledov (oko in štiri stekla). `kit.js` jo da za običajne predmete samodejno; preglej jih v igri.

Motorja, vnosa in shranjevanja zaradi nove sobe ni treba spreminjati.

## Shranjevanje

`cloud.js`, dva slota prek `shared/progress.js`: `napredek` (po sobah ostane boljši rezultat) in `soba` (soba v teku ali nagrobnik `{ rev, gone }`).
Beležka s slikami je v IndexedDB in ostane na napravi. Lokalni nastavitvi sta zvok in manj gibanja.

<!-- ZEMLJEVID-MODULOV:BEGIN -->
<!-- ZEMLJEVID-MODULOV:END -->
