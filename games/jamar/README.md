# Jamar

Platformer s kijem v slogu 16-bitnih klasik: premlati živali in dinozavre, naberi dovolj hrane za vas in odpri izhod.
1. del (prompt `85-jamar.md`): motor ploščic, Pravi gozd in Mračne jame. 2. del (`86-jamar-svetova.md`): Ledena doba, Vulkan, Požeruhov brlog,
DRUGI LOV (2. krog), vaški menjalec, dnevni nivo, ghosti prijateljev, kozmetika. Skupaj 13 nivojev, bonus soba in 5 šefov. Igra je končana; 3. del
(`87-jamar-urejevalnik-dirka.md`: urejevalnik, dirka v živo) je opuščen. Vsi liki, imena, nivoji in glasba so naši.

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (44 modulov, 5306 vrstic). Preberi to, nato samo module, ki jih spreminjaš
(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs jamar`.

| Modul | Vrstic | Vloga | Glavni izvozi |
|---|---|---|---|
| `audio.js` | 134 | lastne melodije in zvočni učinki (FM sintetizator shared/retro/fm.js). | `SONGS`, `playSong`, `ensureSong`, `sfx`, `FX_NAMES`, `onEvent` |
| `balance.js` | 140 | vse številke igre na enem mestu (podenote: SUB = 64 na piksel, 60 korakov na sekundo). | `FPS`, `W`, `DEFAULTS`, `B`, `resetBalance`, `BODY` … (+32) |
| `bosses/godrnjac.draw.js` | 32 | izris šefa Godrnjača (jamski medved): 0/1 hoja, 2 dviguje (met, udarec), 3 vzravnan, 4 rjove (svetel trebuh = ranljiv), 5 zadet. | `drawBoss` |
| `bosses/godrnjac.js` | 58 | šef GODRNJAČ (jamski medved), konec nivoja 2-3. Krog: hodi → meče skale v loku → udari v tla (s stropa padajo kapniki) → se postavi na zadnje noge … | `make`, `vulnerable`, `touchHurts`, `step`, `hit` |
| `bosses/index.js` | 12 | šefi: registracija po imenu (entiteta »sef« → kind). | `BOSSES`, `BOSS_NAMES` |
| `bosses/ognjerog.draw.js` | 24 | izris šefa Ognjeroga (ognjeni trirožec): 0/1 tek, 2 koplje, 3 zataknjen (utripa rep), 4 vzpet, 5 pljuva. | `drawBoss` |
| `bosses/ognjerog.js` | 63 | šef OGNJEROG (ognjeni trirožec), konec nivoja 4-3. 1. faza: koplje (opozorilo) → zalet čez areno → rogovi se zataknejo v steno: ranljiv je REP … | `make`, `vulnerable`, `touchHurts`, `step`, `hit` |
| `bosses/pozeruh.draw.js` | 28 | izris Požeruha: 0/1 hoja, 2 dvignjen (topot), 3 zeha (pred ugrizom), 4 gobec v tleh, 5 pobesnel tek, 6 zadet. | `drawBoss`, `drawChase` |
| `bosses/pozeruh.js` | 74 | zadnji šef POŽERUH (nivo 5-1). | `make`, `vulnerable`, `touchHurts`, `step`, `hit` |
| `bosses/rilec.draw.js` | 23 | izris šefa Rilca (velik merjasec): telo, glava z okloma, noge; sličice: 0/1 hoja, 2 koplje, 3 omamljen. | `drawBoss` |
| `bosses/rilec.js` | 54 | šef RILEC (velik merjasec), konec nivoja 1-3. čaka → koplje s parkljem (opozorilo) → zalet čez areno → trk v drevo: omamljen in ranljiv, s krošnje … | `make`, `vulnerable`, `touchHurts`, `step`, `hit` |
| `bosses/sablozob.draw.js` | 26 | izris šefa Sabloza (sabljezobi tiger): 0/1 stoji in hodi, 2 prežanje, 3 skok, 4 zdrs, 5 omamljen. | `drawBoss` |
| `bosses/sablozob.js` | 64 | šef SABLOZOB (sabljezobi tiger), konec nivoja 3-3. Krog: čaka → skok na ledeno polico → senca na tleh (cilj skoka, opozorilo) → skok v loku → dolg … | `make`, `vulnerable`, `touchHurts`, `step`, `hit` |
| `bot.js` | 283 | reševalnik in ukazi rešitev (čista logika, Node in brskalnik). | `compileCmd`, `toCmd`, `solve` |
| `cloud.js` | 79 | napredek online (shared/progress.js → game_saves; slot »napredek«, posnetki v »duhovi1« … »duhovi5«) jamar:reach:<uid> 1..N najvišji dosežen nivo … | `checkReach`, `checkBest`, `checkLevels`, `mergeLevels`, `checkFood`, `checkStats` … (+14) |
| `daily.js` | 95 | dnevni nivo iz kosov (čista logika, brez DOM-a). | `THEMES`, `THEME_NAMES`, `DAILY`, `dailyTheme`, `dailyId`, `mirrorChunk` … (+3) |
| `draw.js` | 390 | izris polja 320 × 200 in HUD-a 320 × 24 (brskalnik). | `createView`, `stepView`, `say`, `jamarPose`, `drawFrame`, `drawHud` |
| `enemies.js` | 213 | sovražniki (deterministično, brez naključja). | `makeEnemy`, `stepEnemy`, `hurts`, `hitEnemy` |
| `engine/camera.js` | 33 | MOTOR PLOŠČIC (splošen) — kamera: mrtva cona, pogled naprej v smeri teka, navpično sledenje le ob pristanku, plezanju ali hitrem padcu, meje … | `createCamera`, `stepCamera`, `resetCamera` |
| `engine/physics.js` | 115 | MOTOR PLOŠČIC (splošen) — celoštevilska fizika: AABB proti mreži, ločeno po oseh. | `SUB`, `slopeUnder`, `snapGround`, `moveX`, `moveY`, `hitsSolid` … (+5) |
| `engine/tiles.js` | 72 | MOTOR PLOŠČIC (splošen — brez česar koli iz Jamarja) — mreža, legenda znakov, lastnosti ploščic. | `SOLID`, `LEGEND`, `CODE`, `FLAGS`, `SLOPES`, `parseTiles` … (+4) |
| `food.js` | 64 | hrana: pobiranje (točke, kvota, niz), hrana iz premaganih živali (parabola, izgine po 6 s). | `FOOD_BOX`, `addScore`, `collect`, `spawnFood`, `stepFood` |
| `game.js` | 525 | vstop: hub, meni, načini (Pot z 2. krogom, Nadaljuj od nivoja, Izbira nivoja, Trening, Dnevni izziv), zgodba, menjalec, ghosti (moj / prijatelj / … | — |
| `ghost.js` | 20 | ghost: vzporedna simulacija iz posnetka; izriše se samo prosojen Jamar (draw.js). | `makeGhost` |
| `input.js` | 76 | vnos → maska (LEFT 1, RIGHT 2, UP 4, DOWN 8, JUMP 16, ATTACK 32): tipkovnica, dotik, igralni plošček. | `createInput` |
| `items.js` | 121 | bonus predmeti (sekira, vreča kamenčkov, želvji oklep, srček, peščena ura, zlati zob), črke J-A-M-A-R, premične / padajoče / skrite ploščadi in … | `give`, `stepItems`, `stepPlats`, `stepObjects`, `throwStone` |
| `levels.js` | 126 | nivoji: validacija JSON-a in priprava za simulacijo (brez DOM-a). | `ENEMY_TYPES`, `TYPES`, `levelHash`, `validateLevel`, `prepLevel` |
| `looks.js` | 23 | kozmetika iz trgovine (shared/cosmetics.js): krzno (outfit), kij (club), sled pri skoku (trail). | `TRAILS`, `lookFrom`, `MARKS` |
| `menjalec.js` | 23 | vaški menjalec (čista logika): zaloga hrane → trajne nadgradnje (balance.js → UPGRADES). | `has`, `spent`, `balance`, `buy`, `upFor`, `ranked` |
| `nature.draw.js` | 122 | izris mehanik 2. dela: voda, lava, zameti, gejzirji, sveče, ploščadi, pterozaver, Požeruhov lov (brskalnik). | `drawFluid`, `drawRisingLava`, `drawNatureObj`, `drawNaturePlat`, `drawMount`, `drawNatureTop` … (+2) |
| `nature.js` | 123 | narava dežel 2. dela (čista logika): sapa pod vodo, jahanje (mount), dvigajoča se lava, Požeruhov lov (avtoscroll), gejzirji, ledene sveče, … | `airMax`, `stepRide`, `stepWater`, `breakIce`, `lavaKills`, `stepZones` … (+1) |
| `nav.js` | 258 | navigacijski graf nivoja (čista logika): kam Jamar res pride. | `navGrid`, `buildNav`, `fairness`, `minFrames` |
| `overlay.js` | 179 | napisi čez polje (table, sporočila, šef, uvod v nivo, seštevanje, konec) in slike zgodbe (uvod, nadaljevanje). | `box`, `overlay`, `STORY`, `STORY_BEFORE`, `BOOT`, `drawBoot` … (+1) |
| `palette.js` | 21 | lastna paleta 32 barv (slog 16-bitnih DOS/Amiga iger). | `P`, `R` |
| `play.js` | 99 | zanka igre za en nivo: play(opts) → { promise, sim, pause, resume, quit, setSpeed, … }. Fiksen korak 60 Hz (akumulator), izris, zvok, snemanje … | `play` |
| `player.js` | 226 | gibanje junaka in kij (čista logika). | `IN`, `makePlayer`, `movePlayer`, `clubBox`, `pogoBounce` |
| `replay.js` | 76 | posnetek vnosov (RLE po korakih) in predvajanje (čista logika). | `VERSION`, `MAX_BYTES`, `recorder`, `encodeRle`, `decodeRle`, `player` … (+9) |
| `score.js` | 32 | XP, časi, pravila za napredek (čista logika). | `XP`, `xpFor`, `GHOST_BEAT_DAY`, `countBeats`, `dailyBoard`, `dailyBoardPoints` … (+6) |
| `sim.js` | 366 | simulacija enega nivoja (čista logika, 60 korakov/s, brez DOM-a in Math.random). | `MODES`, `simInit`, `simClone`, `damage`, `die`, `bits` … (+8) |
| `sprites.js` | 318 | pikselni sprite-i, narisani v kodi (brskalnik). | `Px`, `FURS`, `CLUBS`, `lookOf`, `addSprite`, `addMob` … (+6) |
| `sprites2.js` | 94 | sprite-i 2. dela: živali Ledene dobe in Vulkana, pterozaver, sveče, skale, izstrelki, smreke (glej sprites.js). | — |
| `tilesets.js` | 254 | ploščice 16 × 16 in plasti ozadja (paralaksa), narisane v kodi po svetovih (brskalnik). | `themeOf`, `tileCanvas`, `createChunks`, `drawBackdrop` |
| `ui-game.js` | 85 | deli menija in rezultatov (HTML): kartice nivojev, dosežki, tabela teka, ?debug=1. | `ACH`, `fmt`, `renderAch`, `renderLevels`, `ghostTable`, `resultsHtml` … (+1) |
| `ui-menjalec.js` | 63 | okno vaškega menjalca: retro prizor (menjalec za pultom, Jamar s kupljenim), kratek dialog, nadgradnje. | `openTrader` |

**Podatki:** `chunks/` (4 JSON), `levels/` (15 JSON).
**Testi:** `tests/jamar.js`, `tests/jamar2.js` (`node tests/run-node.mjs jamar`).
**Orodja:** `tools/jamar-build.mjs`, `tools/jamar-build2.mjs`, `tools/jamar-chunks.mjs`, `tools/jamar-daily.mjs`, `tools/jamar-lev.mjs`, `tools/jamar-levels.mjs`, `tools/jamar-round2.mjs`.
<!-- ZEMLJEVID-MODULOV:END -->

## Načini
- **Pot** — vsi nivoji po vrsti (`levels/index.json`), 3 življenja, dodatno pri 20.000 točkah, nato pri vsakih 50.000
  in za vseh pet črk. Lestvica `seed = 'pot'`. Po Požeruhu: konec zgodbe, špica in 2. krog. **Nadaljuj od nivoja** (tudi v 2. krogu): 0 točk, brez lestvice Poti.
- **Dnevni izziv** — vsak dan nov, za vse enak, 3 življenja, brez nadgradenj. Šteje prvi poskus (poskus je porabljen ob začetku); naslednji so trening.
- **Izberi nivo** — neskončno življenj, medalje po času, lestvici `nivo:<id>` (čas, manj je bolje) in `tocke:<id>`, do 3 ghosti hkrati.
- **Trening** — hitrost ×0,75 in nesmrtnost, brez lestvic, dosežkov in kovancev.
- URL: `?replay=zadnji | dnevni | <nivo> | <koda>`, `?demo=<nivo>` (skriptna rešitev), `?debug=1` (izbira mesta, šefa, drsniki, mreža in
  hitboxi; v konzoli `window.__jm`), `?debug=1&dotik=1` (gumbi za dotik na namizju), `?offline=1`.

## Kontrole
| | Tipke | Dotik | Plošček |
|---|---|---|---|
| hoja, počep, plezanje | smerne tipke / WASD | križ (prst lahko drsi med smermi) | D-pad / palica |
| skok | preslednica, Z, Y, K | SKOK | A / B |
| udarec | X, J, Ctrl | UDAREC | X / Y / RB / RT |
| udarec navzdol | ↓ + udarec v zraku | ↓ + UDAREC | enako |
| spust skozi vejo | ↓ + skok | ↓ + SKOK | enako |
| met kamenčka | ↑ + udarec | ↑ + UDAREC | enako |
| plavanje | smeri; skok na gladini | križ + SKOK | enako |
| let (pterozaver) | ↑ ↓, udarec; naprej gre sam | enako | enako |
| premor | Esc, P | ⏸ | |

Vnos je maska 6 bitov: `LEFT 1, RIGHT 2, UP 4, DOWN 8, JUMP 16, ATTACK 32` (`IN` v `player.js`).

## Gibanje (`balance.js`, `player.js`)
Celoštevilska fizika: **64 podenot na piksel** (`SUB`), ploščica 16 px = 1024 (`T`), **60 korakov na sekundo**. Telo 10 × 26 px, počep 15 px.

| | Vrednost | Izmerjeno |
|---|---|---|
| tek | `runMax` 112 (1,75 px/sličico), `runAcc` 8 | do najvišje hitrosti 14 sličic |
| drsenje, obrat | `runFric` 16, `runTurn` 20 | 7 oziroma 6 sličic |
| skok | `jumpV` 350, `jumpCut` 205, `gravUp` 14, `gravDown` 19 | 27 px (dotik tipke) do 66 px (držanje), ~4 ploščice |
| coyote, buffer | 6 in 6 sličic | 0,1 s |
| kij | zagon 4, aktivno 6, povratek 7 sličic; 18 × 14 px | sekira +8 px, 20 s |
| odboj od udarca navzdol | 320, z držanjem skoka 395 | |
| poškodba | 3 srčki, 60 sličic neranljivosti | |
| led | `iceAcc` 4, `iceFric` 1, `iceTurn` 6, `iceMax` 136 | drsenje 143 px namesto 5 px |
| globok sneg | `snowMax` 58, `snowJump` 300 | pol hitrosti, nižji skok |
| plavanje | `swimMax` 72, `swimUp` 84, `swimDown` 88, `air` 720 | sapa 12 s, opozorilo 3 s prej |
| let | `rideV` 96 naprej, `rideVy` 92 | |

**Vrednosti 1. dela se od 85 niso spremenile** (uporabnikova odločitev), zato stari posnetki in ghosti veljajo. Hash nivoja ne vključuje `balance.js`:
kdor spremeni gibanje ali sovražnike, mora dvigniti `VERSION` v `replay.js`.

## Hrana, kvota, točke
- Vsaka hrana ima točke in vrednost za kvoto (`FOOD`). Dosežena **kvota** odpre izhod; presežek gre v **zalogo vasi** (valuta menjalca).
- Premagana žival odvrže hrano, ki izgine po 6 s. Zaporedno pobiranje (do 100 sličic narazen) množi točke ×2 … ×8.
- Ob smrti se svet, hrana in točke vrnejo na stanje ob kontrolni točki (`s.snap`), zato se točk ne da nabirati s smrtmi.
- Seštevanje: hrana nad kvoto, preostali čas, skrivnosti. Medalja: zlato/srebro po `par` nivoja, sicer bron.
- Bonusi: kamnita sekira, vreča kamenčkov (5), želvji oklep, srček, peščena ura (+30 s), zlati zob (10.000).

## Sovražniki (`enemies.js`) in šefi (`bosses/`)
| | Vedenje | Kako ga premagaš |
|---|---|---|
| rilček | hodi, steče, ko te vidi | 1 udarec |
| skakavček | skače proti tebi, v prepad ne skoči | 1 udarec |
| zaletavec | opozori 28 sličic, nato zalet | spredaj neranljiv; omamljen po trku v steno ali od zgoraj |
| pajek | se spušča po niti | 1 udarec |
| ptiček | spušča kamne, ko letiš pod njim | 1 udarec |
| netopir | spi, nato napade v loku | 1 udarec |
| oklepnik | hodi | kij se odbije; udarec navzdol ali kamenček |
| sluzavec | pušča drseč sled | 1 udarec |
| kosmatinček | mali mamut, opozori in se zaleti | 2 udarca |
| kuščar | pingvinski: na trebuhu zdrsi proti tebi | 1 udarec |
| volk | opozori, nato skoči | 1 udarec |
| snetopir | leti v osmici | 1 udarec |
| žerjavček | opozori, nato pljune žarečo kroglico | 1 udarec; kroglico preskoči ali počepni |
| kamenjak | hodi, za kij neranljiv | udarec navzdol ga prevrne, nato kij |
| plamenjak | kroži okoli točke | 1 udarec |
| lavoskok | skače v loku iz lave, pred skokom mehurčki | 1 udarec na vrhu skoka |

- **Rilec** (1-3): koplje → zalet čez areno → trk v drevo → omamljen in ranljiv; padajo storži. Od polovice energije dva zaleta zapored.
- **Godrnjač** (2-3): meče skale → udari v tla (kapniki) → zarjovi s tal vzravnan: ranljiv trebuh. Od polovice energije hitrejši.
- **Sablozob** (3-3): skoči na polico → senca na tleh → skok in dolg zdrs po ledu → omamljen. Od polovice energije padajo ledene sveče.
- **Ognjerog** (4-3): zalet, rogovi se zataknejo v steno → ranljiv je rep. Nato vala lave po tleh in ognjene krogle.
- **Požeruh** (5-1): lov skozi brlog → topot in ugriz, gobec se zatakne → ranljiv. Na koncu pobesni: kij se odbije, nanj zbijaš skale s trt.
- Rilec in Godrnjač imata 6 energije, drugi 8; v 2. krogu vsi +2, v dnevnem nivoju 4. Modul šefa: `make(A)`, `step(s, b, A)`, `hit(s, b)`, `vulnerable(b)`, `touchHurts(b)`; register `bosses/index.js`, izris `<id>.draw.js`.

## Format nivoja (`levels/<id>.json`, vrstni red v `levels/index.json`)
`id, name, world, n, quota, time (s), par {silver, gold} (s), music, bg, dark?, bonus?, w, h, tiles[h] (niz dolžine w), entities[], decor[]`.

**Ploščice** (`engine/tiles.js`, `LEGEND`): `.` prazno · `#` tla · `%` klesan kamen · `L` deblo · `=` enosmerna veja · `|` lijana · `H` lestev ·
`Y` vrh lijane (nanj lahko stopiš) · `~` voda (smrtna) · `^` trnje · `f` lažna stena · `@` razbijna skala (postavi jo entiteta) · `X` nevidna stena (vrata arene) ·
`i` led · `/` `\` klanec 45° · `1` `2` klanec 1:2 navzgor v desno · `3` `4` klanec 1:2 navzdol · `s` globok sneg (nad tlemi) · `w` globoka voda (plavanje) ·
`-` tanek led (udarec navzdol naredi luknjo) · `&` lava. Pod klancem je vedno trdna ploščica; če je led (`i`), klanec drsi.

**Entitete** `{ type, x, y, … }`: koordinate so ploščice, stopala so na spodnjem robu ploščice. `s: true` = skrivno (ne šteje v poštenost kvote).
- `start (dir)`, `izhod`, `kt` (kontrolna točka), `napis (text)`, `kremen`, `odboj` (namig za odboj)
- `hrana (kind)`, `bonus (kind)`, `crka (i 0–4)`, `skrivnost (w, h)` — območje, ki šteje kot skrita soba
- `splav (w, dx, dy, period, phase, mode: 'niha' | 'tok', skin)`, `padajoca (w)`, `skrita (w)`, `skala (w, h, hp)`
- `panj`, `kristal`, `kapnik`, `ribe (h, period, phase, vx)`
- 2. del (`nature.js`): `krhka (w)`, `tone (w)` (skala na lavi), `gejzir (h, period, phase)`, `mehurcki (h)`, `sveca`, `mount` in `pristanek` (pterozaver),
  `dviga (w, h, from, to, v)` (območje sproži dvigajočo se lavo od vrstice `from` do `to`), `lov (w, h, from, to, v)` (Požeruh lovi od stolpca `from` do `to`;
  `from` mora biti > 0), `pepel (w, h, period)`, `dez (w, h)`, `visi` (skala na trti)
- sovražniki: `type` = ključ iz `EN`; neobvezno `dir, range, len, phase`. `round2: true` = samo v 2. krogu (ne vpliva na hash nivoja)
- `sef (kind, arena: [x0, y0, x1, y1])`

`validateLevel(j)` vrne seznam napak, `prepLevel(j)` pa nespremenljivi nivo `L` za simulacijo.

## Orodja in skriptne rešitve
```
node tools/jamar-build.mjs                      nivoji 1. dela iz kode → levels/*.json (PREPIŠE ročne spremembe)
node tools/jamar-build2.mjs                     nivoji 2. dela (enako)
node tools/jamar-round2.mjs                     dodatni sovražniki 2. kroga v vse nivoje (zaženeta ga tudi gradnji)
node tools/jamar-chunks.mjs [--ascii]           kosi za dnevni nivo → chunks/*.json
node tools/jamar-levels.mjs --daily 300 [--bot 100] [--od DATUM]   pošteni dnevni nivoji, delež, ki ga bot konča
node tools/jamar-levels.mjs --solve --round2 [id]   rešitev 2. kroga → solutions/r2-<id>.js
node tools/jamar-levels.mjs --check [id …]      format, dosegljivost, hrana ≥ 1,4 × kvota, obtičala mesta, rešitve (oba kroga)
node tools/jamar-levels.mjs --stats             preglednica
node tools/jamar-levels.mjs --ascii <id>        nivo v terminalu
node tools/jamar-levels.mjs --solve [id] --par --verbose   nova rešitev in cilja medalj
```
- `nav.js` (`buildNav`, `fairness`) zgradi graf dosegljivih ploščic s **pravo** fiziko (`movePlayer`) pri 90 % hitrosti, zato dosegljivo ni na meji možnega.
- `bot.js` `solve()` išče po klonih prave simulacije. Rešitev (`solutions/<id>.js`) so ukazi tipk: `RJ18` = desno in skok 18 sličic, `.12` = nič
  (`compileCmd` → maske). Hrani hash nivoja, sličice, točke in hash končnega stanja; test jo predvaja 1:1.
- Rešitve igrajo namenoma v **človeškem tempu** (premori po ciljih), da trajajo 2–4 min. Hitre rešitve, iz katerih so izračunane medalje, trajajo 67–111 s.
- **Po vsaki spremembi nivoja ali `balance.js`:** `--solve --par`, nato `--check` in testi. Posnetki igralcev za spremenjen nivo prenehajo veljati (hash).

## Dnevni izziv (`daily.js`, `chunks/`)
`buildDaily(dan, lib)` iz semena `jamar-tema:<dan>` izbere temo, nato 8–10 kosov z naraščajočo težavnostjo, totem na 3 kose, mirno sobo in konec
(mala arena s šefom ali zadnji vzpon). Kvota je 70 % hrane. Kosov je 48 (12 na temo) in 8 koncev.

Kos: `{ id, d (1–5), w, h, entry {y, k}, exit {y, k}, food, mech[], mir, tiles, entities, decor }`. `y` je vrstica tal v prvem oziroma zadnjem stolpcu, `k` vrsta
stika; kosi se po višini poravnajo, pri različnem stiku pride vmes most. `mir: 1` = kos se sme zrcaliti.

**Izmerjeno** (`--daily 300 --bot 100`, dnevi od 1. 12. 2026): 300/300 poštenih, najmanj hrane 1,43 × kvota. Bot (3 življenja, brez nesmrtnosti) konča 99/100:
gozd 24/24 (povprečno 78 s), jame 30/30 (97 s), led 29/30 (85 s), vulkan 16/16 (83 s).

Lestvica hrani `dailyBoard` = točke, ob izenačenju krajši čas (`score.js`); igralec vidi samo točke.

## DRUGI LOV (2. krog)
Isti nivoji, dodatni sovražniki (`round2: true`), čas × 0,8, šefi +2 energije, točke × 1,5. Zapis `reach2` odklene »Nadaljuj« v 2. krogu.
Ghosti in časovne lestvice veljajo samo za 1. krog.

## Vaški menjalec (`menjalec.js`, `ui-menjalec.js`)
Zaloga vasi → 6 trajnih nadgradenj (`UPGRADES`, skupaj 1400 🍖), bitna maska `s.up`. Veljajo na Poti, v vadbi in po izbiri pri izbiri nivoja.
Lestvica Poti je skupna. Časovne lestvice, medalje, ghosti in dnevni nivo so **brez nadgradenj**. Zaloga je par števcev `{in, out}`, zato se napravi združita brez izgube.

## Simulacija, posnetek, ghost
- `sim.js`: `simInit({ level, mode: 'pot' | 'nivo' | 'vadba' | 'dnevni', carry, god, up, round })`, `simStep(s, maska)`, `simClone`, `stateHash`, `summary`, `carryOf`.
  Dogodki koraka so v `s.events` (zvok, izris, dosežki). Faze: `intro → play → (dying) → tally | over`. Mreža je copy-on-write, zato je klon poceni.
- `replay.js`: `{ v: 1, id, h, mode, carry?, up?, round?, inputs, frames, score }`; `inputs` je RLE (znak maske + dolžina base36, ločeno s piko).
  Rešitve so do 2,7 kB, meja je 12 kB. `toCode` / `fromCode` za povezavo, `toB64` / `fromB64` za bazo, `asGhost` naredi iz teka s Poti ghosta nivoja
  (le brez nadgradenj in v 1. krogu).
- **Ghosti igralcev:** tabela `jamar_ghosts` (`supabase/games/jamar.sql`): `nivo:<id>` hrani najkrajši čas, `dnevni:<datum>` najvišje točke. Zapis gre samo prek
  `jamar_save_ghost`, ki zavrne čas, krajši od `nav.minFrames`. Ob spremembi nivojev popravi blok `BEGIN LEVELS` (test to preveri) in poženi SQL.
  V igri: moj, najboljši prijatelj in izbrani z lestvice; klik na vrstico lestvice ponudi predvajanje.
- `ghost.js`: `makeGhost(rep, L)` teče kot vzporedna simulacija; drugačen hash nivoja → `null`.
- `cloud.js`: napredek v `game_saves` (sloti `napredek`, `duhovi1`, `duhovi2`) prek `shared/progress.js`. Lokalne so samo nastavitve in zadnji posnetek.

## Kaj je splošno
`engine/tiles.js` (mreža, legenda, zastavice), `engine/physics.js` (AABB proti mreži, premične ploščadi, `wave`, `rnd`) in `engine/camera.js` ne vedo ničesar o
Jamarju; led, sneg, klanci, voda in lava so v njiju kot zastavice ploščic. `player.js` je Jamarjev, a `movePlayer(st, maska)` ne potrebuje cele simulacije.

## Izris in zvok
320 × 200 + HUD 320 × 24 px, celoštevilsko povečanje. `sprites.js` (liki iz kode), `tilesets.js` (ploščice v kosih, paralaksa), `draw.js` (svet, HUD, tema),
`overlay.js` (naslov, zagon KAMEN-DOS, zgodba, seštevanje), `play.js` (zanka, ghost, predvajanje), `ui-game.js` (meni), `audio.js` (skladbe in učinki na
`shared/retro/fm.js`). 2. del: `sprites2.js`, `nature.draw.js`, `looks.js` (kozmetika iz trgovine: krzna, kiji, sledi). Testi: `tests/jamar.js`, `tests/jamar2.js`.
