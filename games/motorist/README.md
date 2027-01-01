# Motorist

Fizikalni trial s strani: sam, v turnirjih, v mesečni sezoni ali v dirki v živo do 10 igralcev. Cilj: prevoziti progo čim hitreje in brez padca. Vsak padec doda 5 sekund.
27 uradnih prog v 5 sklopih; v sklopu »Razcepi« se proga razcepi na 2–3 poti (A zgoraj, C spodaj).

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (41 modulov, 7433 vrstic). Preberi to, nato samo module, ki jih spreminjaš
(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs motorist`.

| Modul | Vrstic | Vloga | Glavni izvozi |
|---|---|---|---|
| `autopilot.js` | 106 | preprost voznik za preverjanje prog in predvajanje posnetka vnosov. | `pilot`, `runPilot`, `replayRoute` |
| `bike.js` | 211 | šasija, kolesi na WheelJoint, voznik (trup z glavo na zglobu) in ragdoll. | `buildBike`, `driveBike`, `torsoAngle`, `poseFrom`, `riderPose`, `makeRagdoll` |
| `bikeview.js` | 100 | model motorja in voznika: sestavi oblike iz motor.js in voznik.js, materiale in vzmetenje. | `BikeView`, `DEFAULT_COLORS` |
| `builder.js` | 168 | gradnja proge iz odsekov (»ravno 20, stopnica 1, hlod …«). | `Builder` |
| `cloud.js` | 72 | napredek online (shared/progress.js → game_saves, slot »napredek«) motorist:u:<uid>:best { <proga>: ms } najboljši rezultat (čas + kazen) → manjši … | `mergeXp`, `mergeCupBest`, `routeList`, `RULES`, `startCloud` |
| `config.js` | 47 | privzeti parametri fizike. | `PLANCK_VERSION`, `PLANCK_URL`, `PHYS_VERSION`, `MAX_STEPS`, `REVERSE`, `PARAMS` … (+2) |
| `cups.js` | 258 | turnirji (pokali, tracks/cups.json). | `DIFFS`, `DIFF_IDS`, `XP`, `validateCups`, `cupDiffs`, `cupSets` … (+30) |
| `daily.js` | 104 | dnevna proga iz semena in proga tedna. | `buildFromSeed`, `trackSum`, `dailyTrack`, `dailySeedOf`, `dailyStreak`, `trimDays` … (+5) |
| `debug.js` | 45 | drsniki fizike in diagnostika. | `Debug` |
| `editor/drafts.js` | 30 | osnutki lastnih prog (localStorage prek shared/storage.js) in rekordi lastnih prog. | `MAX_DRAFTS`, `listDrafts`, `getDraft`, `newKey`, `saveDraft`, `removeDraft` … (+3) |
| `editor/drive.js` | 99 | preizkusna vožnja v plasti nad urejevalnikom (isti physics.js, view.js, input.js in sound.js). | `isOpen`, `state`, `open`, `close` |
| `editor/model.js` | 293 | model urejevalnika. | `MAX_LEN`, `clone`, `r2`, `PROPS`, `NAMES`, `newTrack` … (+32) |
| `editor/share.js` | 59 | deljenje proge s povezavo ?custom=… (pristop kot Krogla). | `MAX_LINK`, `encodeTrack`, `decodeTrack`, `parseTrack` |
| `editor/view2d.js` | 148 | platno urejevalnika (pan/zoom, mreža, ravnilo, teren, objekti, oznake). | `STEEP`, `View2D`, `hitObject` |
| `editor.js` | 459 | urejevalnik prog (platno, orodja, lastnosti, osnutki, deljenje, objava). | — |
| `forks.js` | 51 | katero pot razcepa vozi motor (igra, bot, orodje). | `ForkTracker`, `routeLabel`, `routeArrow`, `routeKey`, `allRouteKeys`, `allRoutesDone` |
| `game.js` | 1302 | meni, vožnja (zanka, HUD, pavza), rezultat, ghosti, lestvice in hub. | — |
| `gear.js` | 39 | oprema iz trgovine (»Za igre«) → barve motorja in voznika ter sled. | `GAME`, `SLOTS`, `DEFAULT_COLORS`, `PALETTE`, `TRAILS`, `gearOf` … (+5) |
| `gen-verify.js` | 130 | ali je naključna proga prevozna. | `MAX_TRIES`, `weakCfg`, `SEG_TRIES`, `segments`, `trackErrors`, `verifySteps` … (+3) |
| `gen-worker.js` | 24 | generator naključnih prog in bot v Web Workerju (slika se med preverjanjem ne zatika). | — |
| `generate.js` | 215 | generator naključnih prog. | `GEN_VERSION`, `DIFFS`, `LENGTHS`, `LENGTH_NAME`, `CPS`, `FOCUS` … (+16) |
| `genui.js` | 161 | nastavitve generatorja naključnih prog (obrazec), zagon v Web Workerju z napredkom in preklicem, povezava ?seme=… in shranjevanje v osnutek. | `loadOpts`, `saveOpts`, `formHtml`, `bindForm`, `runGenerator`, `generateWithUi` … (+4) |
| `ghost.js` | 48 | posnetek položajev (20/s) nad ../krogla/ghost.js (Krogla ostane nespremenjena). | `MAX_DATA`, `BikeRecorder`, `pack`, `unpack`, `player` |
| `glasba.js` | 7 | katera posneta skladba igra na progi (tudi v urejevalniku). | `SKLADBE`, `skladbaZa` |
| `input.js` | 82 | tipkovnica, dotik (multitouch), gamepad in neobvezen nagib telefona. | `Input` |
| `live.js` | 688 | dirka v živo do 10 igralcev (lobby, ura sobe, ghosti v živo, host, prenos hosta, ponovna povezava, TV pogled, rezultati in serija treh prog). | `init`, `fromUrl`, `inRoom`, `menuView`, `joinRoom`, `showLobby` … (+7) |
| `motor.js` | 128 | oblike motorja iz kode (plastika, sedež, agregat, okvir, izpuh, krmilo, kolesa), združene po materialih, in risba plastike. | `spoji`, `ploskev`, `loft`, `risbaPlastike`, `sasija`, `kolo` … (+1) |
| `net.js` | 144 | protokol dirke v živo (čista logika, brez DOM-a; testi: tests/motorist6.js). | `NET`, `batchFor`, `sampleRun`, `encodePos`, `decodePos`, `msgSize` … (+3) |
| `objects.js` | 110 | objekti proge v svetu Planck (zaboji, hlodi, gugalnice, mostovi, sodi, dvigala). | `buildObject`, `liftPos`, `updateObjects` |
| `okolica.js` | 317 | vse za progo (samo videz): tla s teksturo in zapečenimi sencami, drevesa in predmeti, drobir, gore ali mesto v dveh plasteh, meglice in dim. | `buildBackground` |
| `physics.js` | 203 | svet iz proge, korak 120 Hz, padec, kontrolne točke, cilj. | `RESPAWN`, `loadPlanck`, `createRun`, `resumeAt`, `crash`, `reset` … (+3) |
| `race.js` | 133 | stanje dirke v živo, kot ga vodi host (čista logika, brez DOM-a; testi: tests/motorist6.js). | `RACE`, `DEFAULT_CFG`, `cleanCfg`, `createRace`, `onProgress`, `onFinish` … (+10) |
| `rules.js` | 140 | — | `PENALTY_MS`, `UNLOCK_NEED`, `MEDALS`, `MEDAL_NAME`, `MEDAL_ICON`, `SILVER_FAULTS` … (+22) |
| `scenery.js` | 244 | teren proge (ekstrudiran profil), objekti, zastavice in table. | `buildTerrain`, `buildObjectViews`, `buildMarkers`, `buildForkSigns` |
| `search.js` | 66 | iskanje namigov za bota (plezanje po parametrih namigov). | `lcg`, `randomP`, `searchSteps`, `search` |
| `season.js` | 127 | mesečna sezona (čista logika, brez DOM-a; testi: tests/motorist6.js). | `FIRST_SEASON`, `PER_WEEK`, `MIN_PLAYERS`, `stationSeed`, `weeksOf`, `calendar` … (+11) |
| `sound.js` | 87 | sintetiziran motor in drsanje, vzorci Kenney (CC0, sounds/) in posneta glasba po temah (glasba.js). | `Sound` |
| `themes.js` | 74 | videz tem. Oblika je enaka kot LOOKS v ../krogla/render/looks.js (nebo, luč, megla, bloom, barvna korekcija), zato delujejo sky.js, post.js in … | `LOOK`, `lookOf` |
| `track.js` | 290 | format proge, validator, višina tal, vnosi posnetka. | `THEMES`, `SURFACES`, `OBJECT_TYPES`, `partsOf`, `smooth`, `linePoints` … (+17) |
| `view.js` | 301 | izris 2,5D (Three.js 0.187.0). | `emitTrail`, `View` |
| `voznik.js` | 123 | voznik iz gladkih cevi (shared/gfx/cevi.js) v risani opremi, čelada z očali in senčnikom, škornji in rokavice. | `Voznik` |

**Podatki:** `tracks/` (31 JSON), `zvok/` (3 JSON).
**Testi:** `tests/motorist-glasba.js`, `tests/motorist.js`, `tests/motorist2.js`, `tests/motorist3.js`, `tests/motorist4.js`, `tests/motorist5.js`, `tests/motorist6.js` (`node tests/run-node.mjs motorist`).
**Orodja:** `tools/motorist-tracks.mjs`.
<!-- ZEMLJEVID-MODULOV:END -->

## Glasba
Šest posnetih zank, po ena na temo prog (`glasba.js`), igra med vožnjo in v preizkusni vožnji urejevalnika; v pavzi je tišja, v meniju je tišina.
Stikalo: 🎵 med vožnjo ali Nastavitve → »Glasba med vožnjo« (lokalno, `motorist:settings`, polje `music`). Brez posnetka ostane tišina.
Posnetki so ustvarjeni z AI (OpenAI Sound prek Codexa): seznam `zvok/zvok.config.js`, orodje `node tools/zvok.mjs … motorist`, predvajalnik `shared/glasba.js`.
V `sounds/` so tudi učinki Kenney (CC0); skladba ne sme imeti enakega imena.

## Kontrole

| | Tipkovnica | Telefon | Igralni plošček |
|---|---|---|---|
| Plin | ↑ / W | ▲ (desni palec) | desni sprožilec ali A |
| Zavora (ko stojiš, jo pritisni še enkrat za vzvratno) | ↓ / S | ■ (desni palec) | levi sprožilec ali X |
| Nagib nazaj / naprej | ← → / A D | ⟲ ⟳ (levi palec) ali nagibanje telefona | leva palica |
| Nazaj na kontrolno točko (napaka) | R | ↺ | B |
| Proga od začetka | Enter / Backspace | pavza → Od začetka | Y |
| Pavza | Esc / P | ⏸ | Start |

Čas začne teči ob prvem pritisku. Hiter prehod iz nagiba nazaj v nagib naprej da majhen odriv.

## Moduli

| Datoteka | Naloga | DOM |
|---|---|---|
| `config.js` | parametri fizike (`PARAMS`), mere motorja (`BIKE`), različica Plancka, `PHYS_VERSION` | ne |
| `track.js` | format proge, gladka črta, `groundY`, `validateTrack`, zapis vnosov, `loadTracks` | ne |
| `objects.js` | ovire: telesa in posodabljanje | ne |
| `bike.js` | motor, voznik, ragdoll, poza voznika | ne |
| `physics.js` | `createRun`, `step`, `reset`, `crash`, `telemetry`, `loadPlanck` | ne |
| `rules.js` | kazen, medalje, odklepanje, XP, dosežki, imena lestvic; vrstni red dirke, točke serije, pošteni pregledi | ne |
| `forks.js` | razcepi: sledenje poti (`ForkTracker`), ključi prevoženih poti | ne |
| `builder.js`, `autopilot.js` | gradnja prog iz odsekov in bot (`tools/motorist-tracks.mjs`) | ne |
| `search.js` | iskanje namigov za bota (orodje in generator), vbrizgano naključje | ne |
| `generate.js`, `gen-verify.js` | generator naključnih prog, preverjanje z botom po odsekih | ne |
| `gen-worker.js`, `genui.js` | generator v Web Workerju; obrazec, napredek, povezava `?seme=`, osnutek | worker / da |
| `ghost.js` | snemanje in predvajanje ghosta nad `../krogla/ghost.js` | ne |
| `cloud.js` | napredek online (`shared/progress.js`) | ne |
| `themes.js`, `scenery.js`, `okolica.js`, `bikeview.js`, `motor.js`, `voznik.js`, `view.js` | izris (Three.js 0.187.0, deli iz `../krogla/render/`) | da |
| `daily.js` | dnevna proga iz semena, niz dni, proga tedna | ne |
| `cups.js` | turnirji: potek, napake, vsota, medalje, odklepi, tedenski izbor, shranjevanje, `validateCups` | ne |
| `race.js` | dirka v živo pri hostu: nastavitve, napredek, cilj, DNF, odsotnost, posnetek/obnova, serija | ne |
| `net.js` | protokol položajev (kvantizacija, paketi), `PosSender`, `LiveGhost` (interpolacija), `ClockSync` | ne |
| `season.js` | mesečna sezona: koledar postaj, odprte postaje, točke, tabela, prvak | ne |
| `gear.js` | oprema iz trgovine → barve motorja, voznika in sled | ne |
| `live.js` | dirka v živo: soba, lobby, host, tekmeci, TV pogled, rezultati | da |
| `editor/model.js`, `editor/share.js`, `editor/drafts.js` | model urejevalnika, povezave, osnutki | ne |
| `editor.js`, `editor/view2d.js`, `editor/drive.js` | urejevalnik, 2D izris, preizkusna vožnja | da |
| `input.js`, `sound.js`, `debug.js`, `game.js` | vnosi, zvok, drsniki, meni in zanka | da |

## Fizika

- Planck **1.5.1** s CDN (`dist/planck.min.mjs`), korak 1/120 s, največ 8 korakov na sličico (nato se igra upočasni).
- Kolesi sta na `WheelJoint` (vzmet in motor). Trup z glavo je na zglobu; ob padcu se sprosti v ragdoll.
- Padec: glava ali trup se dotakne česarkoli, motor je predolgo prevrnjen ali pade v prepad. Po 1,2 s nov svet na zadnji
  kontrolni točki (ovire so spet cele, dvigala tečejo po času proge).
- **Vzvratno** (`withReverse`, `REVERSE` v `config.js`): nov pritisk zavore, ko motor stoji z zadnjim kolesom na tleh; največ 2,6 m/s.
  Držanje zavore od prej ga samo ustavi in drži. V zapisu vnosov je koda + 36, zato se stari posnetki ne spremenijo (`PHYS_VERSION` ostane 1).
- **Drsniki:** `?debug=1` (tudi proga Poligon; neposredno `?track=poligon`). Nastavitve se shranijo samo v brskalniku in
  gredo ven z »Izvoz JSON«. Z drugačnimi vrednostmi se rezultat ne shrani. Brez `?debug=1` vedno veljajo vrednosti iz `config.js`.
- Sprememba fizike: povečaj `PHYS_VERSION` in poženi `node tools/motorist-tracks.mjs` (nove vožnje, medalje, SQL).
- **Node:** testi in orodje Planck prenesejo s CDN v pomnilnik (`tests/planck-node.mjs`). V repoju ni kopije knjižnice. Brez
  interneta se testi fizike preskočijo.
- **Ponovljivost:** isti vnosi dajo isti rezultat le v istem JS pogonu. Node in brskalnik sinus zaokrožita malo drugače, zato
  se polje `route` v brskalniku ne ponovi vedno. Ghost zato hrani **položaje**, ne vnosov.

## Format proge (`tracks/NN-ime.json`)

```json
{ "id": "02-hlodi", "name": "Hlodi", "set": 1, "theme": "gozd", "desc": "…",
  "terrain": [ { "points": [[0,0],[12,0]], "curve": false, "thick": 0.7,
                 "zones": [ { "from": 4, "to": 9, "surface": "ice" }, { "from": 10, "to": 12, "surface": "belt", "speed": 4 } ] } ],
  "objects": [ { "type": "log", "x": 12, "y": 0.22, "r": 0.22, "fixed": true } ],
  "start": { "x": 0 }, "checkpoints": [ { "x": 60 } ], "finish": { "x": 240 },
  "medals": { "gold": 34300, "silver": 45700, "bronze": 68500 }, "dev": 28517, "phys": 1, "route": "h.42 …" }
```

- `terrain`: deli z naraščajočim x; luknja med deloma je prepad. `curve: true` zgladi točke. `thick` = lebdeč otok.
- Teme: kamnolom, gozd, gradbisce, tovarna, zima, neon. Površini: `ice` (led), `belt` (tekoči trak).
- Objekti (x, y = sredina): `block` (w, h, angle), `ramp` (w, h, dir; y = dno), `crate` (w, h, mass), `log` (r, fixed, mass),
  `seesaw` (len, tilt), `bridge` (len, n), `barrel` (r; eksplodira), `lift` (w, h, path [dx, dy], period, phase).
- `start` in kontrolne točke imajo lahko `y` (kadar je nad njimi drug del terena); tla pod njimi morajo biti skoraj ravna.
- `medals`, `dev`, `phys`, `route` zapiše orodje. Validator ob napaki vrne seznam razumljivih sporočil.

### Razcepi (`forks`)

```json
"forks": [ { "x0": 41, "x1": 140.3, "routes": [
  { "id": "A", "name": "Po odrih",   "xs": 56,    "y0": -0.4, "dev": 22100 },
  { "id": "B", "name": "Med zaboji", "xs": 87.3,  "y0": -5.8, "dev": 25800 },
  { "id": "C", "name": "Gugalnici",  "xs": 88.3,  "y0": -9.5, "dev": 26375 } ] } ]
```

- Razcep je odsek `x0`–`x1` z 2 ali 3 potmi, poimenovanimi **od zgoraj navzdol** (A, B, C). Pot se začne v točki
  (`xs`, `y0`) in teče po terenu. Zgornje poti so lebdeči otoki (`thick`), ker je nelebdeč del poln stolpec do dna.
- Pot iz terena izračuna `forkPaths` (`track.js`, mreža 2 m, zvezno ±1,5 m, preskoči luknje do 8 m). Pot, na kateri je
  motor, vrne `routeAt` (najvišja pot pod motorjem). Kdo je šel po kateri poti, beleži `ForkTracker` (`forks.js`). Če se
  pot konča in motor pade na pot spodaj, to šteje kot združitev, ne kot padec.
- Validator (`validateForks`): največ 6 razcepov, urejeni in znotraj starta/cilja, 2–3 poti z imeni do 24 znakov,
  vstop (tla pod `xs`) in izhod (tla na koncu). Poti se ne smejo sekati in morajo biti najmanj 2,9 m narazen. Pod otokom
  mora biti vsaj 2,4 m prostora (`FORK_CLEAR`). Kontrolna točka ne sme biti sredi razcepa. Isti validator velja za proge
  skupnosti in urejevalnik.
- `routes[].dev` zapiše orodje: najboljši čas bota po tej poti. Medalje proge so po najhitrejši poti, ena lestvica za progo.
- Builder: `b.fork({ A: b => …, B: b => …, C: b => … }, { kick, klen, gap, run, v })`. Za vsako odločitev zgradi
  odskočno desko in otok, nato spust na naslednjo pot, na koncu pa združitev v kaskadi (zgornja pot konča nad repom
  spodnje). Namigi bota dobijo `route` ali višinski pas `y0`/`y1`. Orodje (`searchForks`) preizkusi vse kombinacije
  poti in vsako pot tudi v šibkejši fiziki.
- V igri: tabla »RAZCEP« pred razcepom (A ↑ / B → / C ↓ z imeni), kamera se ob razcepu odmakne, pod zgornjimi potmi je
  senca. Sporočilo »Pot A · ime« med vožnjo, na koncu »Tvoj čas po poti X · bot po A … · po B …«. Prevožene poti
  (`motorist:u:<uid>:routes`) gredo prek `cloud.js` v `game_saves`. Dosežki v kategoriji »Razcepi«: Vsaka pot,
  Raziskovalec, Bližnjica, Vedno zgoraj, Zlati razcepi.
- Urejevalnik: »🔀 Razcep A/B« in »A/B/C« vstavita predlogo na sredini pogleda (na navaden teren). Teren za njo se zamakne.
  Desno so imena poti in »Odstrani opis razcepa«, na platnu pas razcepa in poti s črtkano črto (⚠, če poti ni).

## Nova uradna proga

1. Opiši jo v `tools/motorist-tracks.mjs` (`Builder`: flat, hill, step, gap, log, seesaw, bridge, lift …).
2. `node tools/motorist-tracks.mjs --only=NN` poišče vožnjo brez padca ter zapiše JSON, kazalo in zlati čas v `supabase/games/motorist.sql`.
3. `node tools/motorist-tracks.mjs --check` preveri vse proge. Nato SQL poženi na strežniku.

Lahko jo prevoziš tudi sam: `?record=1&track=<id>` na cilju izpiše posnetek vnosov. Za polje `route` ga mora potrditi Node.
Bot v igri: `?bot=1&track=<id>` (rezultat se ne shrani).

## Urejevalnik (`editor.html`)

- Levo so orodja, desno lastnosti, spodaj stanje proge. Kolesce ali gumba +/− povečata pogled, preslednica in vlečenje ga premakneta.
- Tipke: V izberi, P točka, G mreža, T preizkus, Shift+T preizkus s kontrolne točke levo od miške, Ctrl+Z / Ctrl+Y, Delete, Home.
- Osnutki (največ 30) se shranjujejo samodejno v brskalnik. »Deli« naredi povezavo `?custom=`, izvoz in uvoz pa datoteko JSON.
- Objaviš lahko šele, ko progo sam prevoziš od starta do cilja. Tvoj čas določi medalje. Največ 20 objav na igralca.
- Za preverjanje v konzoli: `window.motoristEditor`; v igri `?dev=1` → `window.motorist`.

## Proge skupnosti, proga tedna, dnevna proga

- Proge skupnosti: lestvica `custom:<id>`, ghost `custom:<id>`. Podatke vedno preveri `sanitizeTrack`.
- Tedenski izziv: lestvica `week:<leto>-<teden>`; izbere jo strežnik (vsaj 3 igralci), sicer velja uradna proga.
- Dnevni izziv: lestvica `daily:<dan>`; šteje prvi poskus, potem je trening. Nabor semen: `node tools/motorist-tracks.mjs --daily`.

## Naključne proge (generator)

»🎲 Naključna proga« v meniju (kartica) ali v urejevalniku (📁 Proge → 🎲 Naključna proga). Generator sestavi progo iz odsekov,
bot v brskalniku preveri, da je prevozna, in proga se takoj odpre (v urejevalniku kot **nov osnutek**, obstoječi ostanejo).
Po cilju: »🎲 Še ena«, »✏️ Uredi« (nov osnutek; tvoj čas od starta do cilja velja kot preizkus za objavo), »🔗 Deli«.

- **Gradnja** (`generate.js`, `generateTrack(opts) → { T, hints, seed, layout }`): 46 odsekov (`GPARTS`: 9 + 9 + 11 + 10 + 7 po težavnostih) s težavnostjo 1–5,
  dolžino, temami in oznako (skok / plezanje); mere so iz uradnih prog 1–20 (sklop 1 ≈ 1–2, sklop 2 ≈ 3, sklop 3 ≈ 4, sklop 4 ≈ 5).
  Pravila: prvih 20 % največ težavnost − 2, do dveh tretjin − 1, najtežji odseki šele v zadnji tretjini (vsaj eden); isti odsek nikoli
  dvakrat zapored; pred težkim odsekom (≥ 3) je kontrolna točka na ravnem (če je od prejšnje vsaj 32 m) ali vsaj 6 m zaleta, med
  dvema težkima 8–12 m ravnine; proga ne zaide nad ±24 m. Dnevni izziv (`daily.js`) ima svoje odseke in ostane enaka.
- **Nastavitve** (`motorist:gen:opts`, lokalno): težavnost (Lahka · Srednja · Težka · Zelo težka · Nemogoča), dolžina (kratka 150,
  srednja 300, dolga 500 m), tema ali naključna, seme (prazno = naključno). Napredno: dovoljeni odseki, kontrolne točke
  (pogosto / običajno / redko), poudarek (več skokov / več plezanja).
- **Prevoznost** (`gen-verify.js`): proga se razreže na odseke med kontrolnimi točkami; bot začne na točki stoje (kot po padcu) in
  mora priti do naslednje — z osnovnimi namigi, sicer z iskanjem (`search.js`, največ 70 voženj na odsek), nato še v malo slabši
  fiziki (motor −6 %, oprijem −5 %, teža +3 %; največ 35 voženj). Ne gre → novo seme (`nextSeed`, največ 20). Čas bota = vsota
  odsekov → medalje (`medalsFromDev`). Teče v Web Workerju (`gen-worker.js`, brez njega v kosih po 12 ms), z napredkom in
  »Prekliči«. Če ne uspe, okno ponudi lažjo progo. Bot le dokaže prevoznost; **za objavo jo mora igralec prevoziti sam**.
- **Ime** »Naključna 7F3K«, opis ima seme, nastavitve in različico generatorja.
- **Deljenje:** `index.html?seme=7F3K&gv=1&tez=3&dol=k&tema=nakljucno[&kt=…&pou=…&brez=…]&bot=<ms>`. Prijatelj iz semena in nastavitev
  zgradi isto progo (bot se ne ponovi; `bot` = čas za medalje). **`GEN_VERSION`** se poveča ob vsaki spremembi odsekov ali pravil;
  povezava druge različice pokaže sporočilo, ne druge proge. Osnutki in objave hranijo celo progo, zato se ne spremenijo.
- **Rezultati:** brez lestvice, XP, kovancev in medalj v karieri (kot lastne proge: `hub.reportGame` se ne kliče). Rekord gre v
  `best` pod `own:<hash>`. Dosežka **Kockar** (10 različnih naključnih prog do cilja; seznam `rnd` v `game_saves`) in
  **Nemogoče** (proga težavnosti 5 do cilja). Zadnja proga (nastavitve s semenom) je lokalno v `motorist:gen:last`.
- **Meritve:** `node tools/motorist-tracks.mjs --random=200 [--len=srednja] [--diff=N] [--v]` (N na težavnost): uspeh z ≤ 20
  semeni, povprečno/največ semen, čas generiranja, padci bota z »nemirno roko« (`shakyFalls`: namigi preverjanja + naključen
  odklon nagiba ±0,9 in plina, 4 vožnje na odsek) in čas bota. Rezultati so spodaj.

Uspeh z največ 20 semeni je **100 % pri vseh težavnostih in dolžinah** (cilj: ≥ 95 % pri 1–3, ≥ 80 % pri 4–5). Node na namizju,
tri meritve hkrati (zato časi malo daljši); telefon je po oceni 3–5× počasnejši.

| Dolžina (vzorec) | Težavnost | Uspeh | Semen povp. / največ | Čas generiranja povp. / največ | Padci »nemirne roke« (odsekov) | Čas bota |
|---|---|---|---|---|---|---|
| kratka (200) | 1 Lahka | 100 % | 1,1 / 3 | 1,1 s / 7,6 s | 0,30 (2,0) | 23,1 s |
| | 2 Srednja | 100 % | 1,1 / 3 | 1,0 s / 10,6 s | 0,41 (2,0) | 23,4 s |
| | 3 Težka | 100 % | 1,1 / 3 | 0,8 s / 7,5 s | 0,53 (2,4) | 24,6 s |
| | 4 Zelo težka | 100 % | 1,1 / 3 | 1,0 s / 8,7 s | 0,71 (3,1) | 26,1 s |
| | 5 Nemogoča | 100 % | 1,2 / 3 | 1,6 s / 11,1 s | 0,73 (3,1) | 25,6 s |
| srednja (40) | 1 Lahka | 100 % | 1,3 / 2 | 3,4 s / 8,9 s | 0,72 (4,0) | 45,2 s |
| | 2 Srednja | 100 % | 1,3 / 4 | 3,1 s / 15,6 s | 0,86 (4,0) | 46,0 s |
| | 3 Težka | 100 % | 1,2 / 3 | 2,6 s / 10,3 s | 1,15 (4,6) | 48,7 s |
| | 4 Zelo težka | 100 % | 1,1 / 2 | 1,9 s / 7,5 s | 1,24 (5,3) | 47,5 s |
| | 5 Nemogoča | 100 % | 1,1 / 2 | 2,3 s / 9,5 s | 1,48 (5,9) | 46,8 s |
| dolga (40) | 1 Lahka | 100 % | 1,6 / 4 | 7,2 s / 20,3 s | 1,10 (6,2) | 74,8 s |
| | 2 Srednja | 100 % | 1,3 / 4 | 5,5 s / 23,7 s | 1,47 (6,2) | 75,5 s |
| | 3 Težka | 100 % | 1,1 / 2 | 5,4 s / 15,2 s | 1,95 (7,0) | 79,0 s |
| | 4 Zelo težka | 100 % | 1,3 / 3 | 7,8 s / 31,0 s | 2,32 (8,4) | 79,2 s |
| | 5 Nemogoča | 100 % | 1,6 / 5 | 6,4 s / 25,3 s | 2,41 (8,9) | 74,9 s |

Padci bota z nemirno roko z višjo težavnostjo naraščajo (pri kratki progi sta 4 in 5 skoraj enaki, ker ima le en odsek težavnosti 5).
Čas bota se s težavnostjo skoraj ne spremeni (skoki so hitri), medalje pa so vedno relativne na bota.

## Turnirji (pokali, `tracks/cups.json`)

Več prog zapored, en skupni rezultat: **vsota (čas + 5 s na napako)**, manj je bolje. Med progami je vmesni zaslon (rezultat proge,
skupni rezultat, razlika do tvojega najboljšega turnirja, preostale napake, naslednja proga). Proge ni mogoče začeti znova; R šteje kot
napaka. Odhod sredi turnirja (pavza → Končaj turnir, s potrditvijo) ga konča. Tudi osvežitev ali zaprtje strani ga konča (lokalni ključ
`cuplive`; ob naslednjem zagonu sporočilo). Nedokončan turnir ne gre na lestvico. V turnirju lahko vidiš ghost posamezne proge.

| Težavnost | Napake v celem turnirju | Odklene |
|---|---|---|
| Lahka | brez omejitve | ne |
| Normalna | 3 na progo (Sprint 2) | da |
| Brez napake | 0, prva napaka konča turnir | da |

Skupni čas bota je vsota `dev` prog (vožnja brez napake); zlato = 1,2 × ta čas.

| Turnir | Proge | Bot | Zlato | Napake (Normalna) | Odklep |
|---|---|---|---|---|---|
| 🌱 Začetni pokal | 03, 01, 04, 02 | 1:47,6 | 2:09,2 | 12 | takoj; samo Lahka in Normalna |
| ⚡ Sprint | 03, 01, 04, 02, 09 | 2:16,6 | 2:44,0 | 10 | Začetni pokal (in sklop 2) |
| 🏭 Pokal tovarne | 03, 05, 08, 14, 13 | 3:55,2 | 4:42,2 | 15 | bron na 4 progah sklopa 2 |
| ❄️ Zimski pokal | 04, 09, 15, 18 | 2:18,2 | 2:45,8 | 12 | Sprint (in sklop 4) |
| 🏁 Velika nagrada | 02, 05, 07, 10, 11, 12, 20, 16 | 5:11,3 | 6:13,6 | 24 | Pokal tovarne ali Zimski pokal, sklop 4 |
| 🏃 Maraton | 01, 04, 09, 06, 08, 11, 15, 14, 19, 18 | 6:07,3 | 7:20,8 | 30 | Velika nagrada; »💾 Shrani in nadaljuj kasneje« |
| 🔥 Peklenski pokal | 19, 18, 20, 16, 17 | 3:52,0 | 4:38,5 | 15 | Velika nagrada; samo Normalna in Brez napake |
| 📅 Tedenski pokal | 4 iz sklopov 1–2 | ≈ 2–3 min | | 12 | vedno; samo Normalna |

- Proge gredo po sklopih od lažjih k težjim (validator to preveri), znotraj sklopa večinoma po času bota. Turnir je dostopen le, če so
  odklenjeni vsi njegovi sklopi. »Končan« pomeni konec na Normalni ali Brez napake (`cupdone`); Lahka nič ne odklene.
- **Tedenski pokal:** seme `motorist:pokal:<leto>-W<nn>`, 4 proge iz sklopov 1–2, razvrščene po sklopu in času bota. Izbor je veriga od
  tedna `WEEK_EPOCH` (2026-W49), zato nobena proga ni v pokalu dva tedna zapored in je izbor za vse enak. Proge zaklenjenega sklopa v
  njem ne odklenejo sklopa in ne spremenijo rekorda proge. Šteje najboljši poskus tedna.
- **Maraton:** shranjen napredek gre v `game_saves` (`cupsave:maraton`, novejši zmaga, ob nadaljevanju nagrobnik). Nadaljevan turnir
  ima oznako »prekinjeno« in ne gre na lestvico (konec, odklep in bonus XP še veljajo).
- Vožnja v turnirju izboljša rekord, medaljo in ghost proge (če je sklop odklenjen) in gre na lestvico proge, ne da pa XP proge.
- **Lestvice:** `pokal:<id>:<lahka|normalna|brez>` in `pokal-teden:<leto>-<teden>` (kot `week:`). Rezultat gre na lestvico ob koncu;
  `hub.reportGame` enkrat na turnir (tudi izgubljen ali zapuščen).
- **Medalje turnirja:** zlato brez napake in ≤ 1,2 × vsota `dev`, srebro ≤ 1,6 × in največ 2 napaki na 4 proge, bron ≤ 2,4 × (samo čas).
- **XP:** 10 na končano progo (največ 80 na pokal na dan) in enkraten bonus ob prvem koncu na Normalni ali Brez napake (`xp`, 30–150).
- **Dosežki:** Prvi pokal, Velika nagrada, Iz pekla, Brez napake, Redni gost (tedenski pokal v 3 tednih), Zlati pokal.
- **Naloge:** »Končaj turnir v Motoristu« (težja dnevna) in »Končaj 2 turnirja« (tedenska), dogodek `motorist:pokal`, od 7. 12. 2026.
- **Nov pokal:** vnos v `tracks/cups.json` (`id`, `name`, `icon`, `desc`, `tracks` ali `weekly: { n, sets }`, `diffs`, `faults`, `save`,
  `xp`, `unlock`: `null`, `{cup}`, `{set}`, `{bronze, set}`, `{any:[…]}` ali `{all:[…]}`). `node tests/run-node.mjs` ga preveri.

## Točkovanje in lestvice

- Rezultat = čas + 5 s na napako, v ms, manj je bolje. Medalje: zlato 1,2 × čas bota brez napake, srebro 1,6 × in največ 2 napaki,
  bron 2,4 × (samo čas).
- Lestvici `track:<id>` in `set:<n>` (vsota, ko so prevožene vse proge sklopa). Sklop 2 odklene bron (ali več) na 4 progah sklopa 1. Vsak naslednji sklop odklene bron na 4 progah prejšnjega, razen sklopa 5 »Razcepi« (proge 21–27, `after: 2` v `tracks/index.json`), ki ga odklene bron na 4 progah sklopa 2.
- XP: 10 + 5/10/20 za medaljo, največ 60 na progo na dan.
- Razlika do ghosta na kontrolni točki primerja čas vožnje brez kazni. »Najboljši« ghost je tisti z najmanjšim rezultatom.

## Strežnik

`supabase/games/motorist.sql`: `motorist_tracks`, `motorist_ghosts`, `motorist_custom_levels`, `motorist_custom_plays`,
`motorist_custom_likes`, `motorist_weekly`; RPC `motorist_publish_level`, `motorist_level_played`, `motorist_level_like`,
`motorist_weekly_level`, `motorist_save_ghost` (samo boljši rezultat, pod 40 %
zlatega časa zavrne, največ 60 000 znakov). Napredek (rekordi, medalje, XP dneva, turnirji, shranjen Maraton) je v skupni tabeli `game_saves`, slot `napredek`.

## Dirka v živo (do 10 igralcev)

Meni → **Dirka v živo** → *Ustvari sobo* (ali koda / QR / povezava `?room=KODA`). Lobby je `ui.lobby` huba; host izbere:

- **Dirka:** ena proga ali **serija treh prog** (točke 10-8-6-5-4-3-2-1 za uvrstitve v cilju, DNF 0 točk).
- **Proga:** uradna (ali naključna uradna), dnevna, proga tedna ali proga skupnosti (seznam priljubljenih). Proga
  skupnosti potuje v sporočilu `mgo` (koda proge), vsak odjemalec jo dekodira in preveri z `ED.check`.
- **Največ napak** (brez omejitve, 10, 5, 3: dovoljeno je toliko napak, ena več je DNF) in **čas po prvem v cilju**
  (1, 3, 5 min ali brez).
- **Ghost rekorderja** kot tekmec brez točk (bot iz najboljšega ghosta proge, `__bot`).

Vsak igralec simulira **svoj** motor (fizika je za vse enaka, kozmetika ne vpliva nanjo); drugi so prosojni motorji
v barvah svoje opreme z imenom (`ui.who`), brez trkov. Host vodi odštevanje po skupni uri, vrstni red, DNF,
časovno omejitev in pošilja stanje (`mst`) ob vsaki spremembi in vsaj vsako sekundo.

- **Vrstni red** (`rules.js` → `raceOrder`): rezultat = čas + 5 s na napako (kot sicer); enako → manj napak → kdo je
  host prej sprejel v cilju → id. Kdor še vozi ali je DNF, je razvrščen po napredku (kontrolna točka, x).
- **Pošteni pregledi** (`checkRaceFinish`): host zavrne cilj, če je čas pod 0,8 × zlati čas, če manjka kontrolna
  točka ali če točke niso po vrsti. Ponovnega igranja vnosov ni (Planck se med JS pogoni razlikuje).
- **Prenos hosta:** novi host nadaljuje iz zadnjega posnetka (`RC.restore`) in obdrži uro sobe (`ClockSync`).
- **Ponovna povezava / osvežitev:** igralec se vrne na zadnjo kontrolno točko z istim časom in napakami
  (`physics.resumeAt`). Kdor je odsoten več kot 20 s, je DNF »odšel«; če se vrne, vozi naprej.
- **Pridružitev med dirko:** gleda in vozi od naslednje proge serije naprej.
- **TV / zaslon:** `?tv=1` ali gumb »Samo zaslon (TV)« v lobbyju. Kamera sledi vodilnemu, celotni skupini ali
  izbranemu (gumbi spodaj); stolpec z vrstnim redom, napakami in preostalim časom.
- **Telefon:** pri več kot 4 tekmecih (ali nizki kakovosti) so motorji drugih poenostavljeni (`lite`).
- **Nagrade:** enkrat po dirki (ali seriji) `hub.reportGame({ won, players, score, daily:false })`, XP 15 (+25 za zmago).
  Dosežki: `zmaga-v-zivo`, `polna-soba` (10 v sobi), `foto-finis` (zmaga za < 0,1 s), `brez-padca-v-zivo`.
- Pavza v dirki ne ustavi ure (meni: Nadaljuj, Odstopi (DNF), Zapusti sobo).

### Protokol (`net.js`, `room.send`)

| Sporočilo | Kdo | Vsebina |
|---|---|---|
| `mh` | vsi | pozdrav (`tv`, `req` = prosim stanje) |
| `mping` / `mpong` | odjemalec / host | usklajevanje ure (najmanjši RTT od 8 meritev) |
| `mgo` | host | začetek dirke ali sinhronizacija: `gid`, `idx`, proga (`ref`), `startAt`, `cfg`, `roster`, serija `S`, `snap` |
| `mp` | voznik | položaji: `{g, f, c, x, ct, p:{t, d}}` — napake, kontrolna točka, napredek, čas točke, paket vzorcev |
| `mfin` | voznik | cilj: čas, napake, časi kontrolnih točk (ponavlja, dokler ga host ne sprejme) |
| `mdnf` | voznik | odstop (`odstop`, `napake`, `odsel`) |
| `mst` | host | stanje dirke (`RC.snapshot`) in serije |
| `mlobby` | host | nazaj v lobby |

Položaji so kvantizirani v Int16 (x, y ×32; kot ×5000; nagib in vzmeti ×10⁴; kot kolesa) in zapisani v base64.
En vzorec je 16 bajtov. Frekvenca je 20 vzorcev/s, sporočil pa je 20/s do 3 igralcev, 10/s do 6 in ~7/s nad tem
(`batchFor`), da 10 igralcev ne preseže omejitev kanala. Drugi so izrisani z zamikom 120 ms in interpolirani
(`LiveGhost`), največ 0,25 s ekstrapolacije; brez sporočil 4 s → ghost zbledi.

## Sezona (mesečni pokal)

Meni → **Sezona**. Sezona je koledarski mesec (Europe/Ljubljana, `shared/sport/season.js`), razdeljen na tedne (pon–ned).
Vsak teden ima **3 postaje**: dve uradni progi iz sklopov 1–2 (izbrani iz semena meseca, brez ponavljanja) in progo tedna.
Koledar se izračuna (`season.js` → `calendar`), zato je enak za vse in ga ni treba hraniti.

- **Rezultat postaje** = najboljša vožnja tega tedna na tej progi (navadna vožnja proge ali proge tedna, ko je postaja odprta).
- **Lestvica:** `game_scores` s semenom `season:<mesec>:<postaja>` (npr. `season:2026-12:t2a`). Lastne tabele ni, ker
  hub že hrani najboljši rezultat na igralca za vsako seme (tabela sezone = eno branje na postajo).
- **Točke:** 100-80-60-50-45 … (`CUP_POINTS`), izenačeni si delijo mesto; sezona = vsota.
- **Prvak:** po koncu meseca, če sta sodelovala vsaj 2 igralca in prvo mesto ni izenačeno. Prvak dobi dosežek
  `prvak-sezone` (in z njim naslov »Prvak Motorista« in čelado »Prvakova«).

## Oprema (trgovina)

`shared/cosmetics.js` → `GAME_ITEMS.motorist`, reže `bike`, `helmet`, `suit`, `trail` (27 predmetov; vsaka reža ima
brezplačen privzeti predmet in enega za dosežek). Barve in učinke prebere `gear.js` (`colorsOf`, `trailOf`), izriše
`bikeview.js` (kovina, žarenje) in `view.js` (sled). Oprema se vidi na lastnem motorju, na ghostih (shranjena oprema
lastnika ghosta) in na tekmecih v dirki (oprema iz sobe). Fizika je za vse enaka.

| Reža | Predmeti (cena) |
|---|---|
| Motorji | Tovarniški (0), Polnočni 120, Gozdar 150, Ledeni 260, Neonski 320, Kromirani 700, Zlati zmagovalec (dosežek »Zmaga v živo«) |
| Čelada | Roza (0), Bela 60, Mat črna 90, Plamen 220, Kromirana 650, Prvakova (»Prvak sezone«) |
| Dres | Modri (0), Rdeča puščica 100, Gozdni 120, Neonski 250, Retro 80-ih 300, Usnjeni 700, Brez padca (»Brez padca v živo«) |
| Sled | Brez sledi (0), Dim 100, Iskre 150, Sneg 240, Mavrica 320, Ogenj 600, Konfeti (»Polna soba«) |
