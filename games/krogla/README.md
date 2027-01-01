# Hrčkova krogla (`games/krogla/`)

Singleplayer 3D arkada: hrčka v stekleni krogli kotališ po progah, ki visijo v zraku, do zlatega obroča (cilja).
Navdih je Hamsterball (Raptisoft, 2004), imena, proge, grafika in zvok pa so naši.

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (37 modulov, 12222 vrstic). Preberi to, nato samo module, ki jih spreminjaš
(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs krogla`.

| Modul | Vrstic | Vloga | Glavni izvozi |
|---|---|---|---|
| `audio.js` | 165 | WebAudio sintetizirani učinki in glasba v zanki (posnetek iz sounds/ po temi proge; brez njega sinteza). | `Audio` |
| `autopilot.js` | 94 | preprost »voznik« po točkah poti (route). | `pilot`, `runAutopilot`, `replayInputs`, `STEP` |
| `balance.js` | 144 | merjenje težavnosti prog in rezerve ure pokalov (čista logika, brez DOM-a). | `NOISE`, `noisyRun`, `HAZ`, `hazards`, `measureLevel`, `scoreOf` … (+6) |
| `cloud.js` | 45 | napredek online (shared/progress.js → game_saves, slot »napredek«) krogla:u:<uid>:best { <proga>[:m]: ms } najboljši časi → manjši čas … | `checkTimes`, `checkCupSave`, `RULES`, `startCloud` |
| `editor/drafts.js` | 61 | osnutki in »Moje proge« v localStorage (prek shared/storage.js). | `DRAFTS_KEY`, `CURRENT_KEY`, `MAX_DRAFTS`, `listDrafts`, `getDraft`, `newKey` … (+8) |
| `editor/gen-worker.js` | 19 | generator naključnih prog v Web Workerju (UI ne zmrzne). | — |
| `editor/generate.js` | 806 | generator naključnih prog (čista logika, brez DOM-a). | `DIFF_NAMES`, `LENGTHS`, `LENGTH_IDS`, `SEG_MIN`, `ENEMIES`, `OBSTACLES` … (+14) |
| `editor/genui.js` | 320 | okno »🎲 Naključna proga« (preprosto + napredne nastavitve) in zagon generatorja v Web Workerju. | `OPTS_KEY`, `deviceLimits`, `runGenerator`, `draftFromResult`, `loadOpts`, `reportHtml` … (+1) |
| `editor/model.js` | 702 | čista logika urejevalnika prog (brez DOM-a). | `MAX_W`, `TILES`, `tileInfo`, `slugify`, `makeId`, `newLevel` … (+42) |
| `editor/preview3d.js` | 228 | 3D predogled proge (obstoječi Renderer, orbit kamera prek renderer.debugCam) in testna vožnja s pravo fiziko in vhodom. | `Preview` |
| `editor/share.js` | 100 | deljenje proge s povezavo brez strežnika. | `MAX_LINK`, `encodeLevel`, `decodeLevel`, `sanitizeLevel` |
| `editor/track.js` | 144 | »želvica« za gradnjo prog (brez DOM-a in Node odvisnosti). | `D4`, `RAMP_UP`, `RAMP_DOWN`, `CONV`, `BACK`, `Track` … (+1) |
| `editor/view2d.js` | 445 | 2D tloris proge (canvas). | `heightColor`, `View2D`, `drawThumb` |
| `editor.js` | 1286 | urejevalnik prog. 2D tloris s plastmi (ploščice, višine, objekti, pot autopilota, lastnosti), 3D predogled, testna vožnja, autopilot, osnutki, … | — |
| `game.js` | 1650 | meni, načini (turnirji/pokali iz levels/cups.json, na čas, zrcalni turnir, tedenski pokal, dnevni izziv), stanja igre (odštevanje, igra, pavza, … | — |
| `ghost.js` | 118 | zapis, stiskanje in predvajanje voženj. | `RATE`, `VERSION`, `Recorder`, `quantize`, `encode`, `decode` … (+2) |
| `glasba.js` | 10 | katera skladba igra na progi (velja tudi za Hrčkovo dirko in Rušilca). | `SKLADBE`, `skladbaZa` |
| `input.js` | 150 | tipkovnica, miška (palica proti kazalcu), virtualna palica na dotik in nagib telefona. | `Input` |
| `level.js` | 190 | format prog, validacija, zrcaljenje. | `TILE_CHARS`, `DIRS`, `heightOf`, `heightChar`, `validateLevel`, `mirrorLevel` … (+2) |
| `physics.js` | 801 | čista, deterministična fizika. | `STEP`, `P`, `TILE`, `pathAt`, `createWorld`, `tileTop` … (+13) |
| `render/ball.js` | 274 | steklena krogla in hrček. | `glassMaterial`, `makeHamster`, `makeBall`, `animateRider` |
| `render/decor.js` | 243 | okras okolice (ne vpliva na fiziko in ne zakriva poti): lebdeči otočki, oblaki, ptice/metulji, kresnice, sneg, para, iskre, neonska mreža, … | `buildDecor` |
| `render/fx.js` | 252 | delci in sledi. Bazeni (brez ustvarjanja objektov med igro): iskre (aditivno, HDR za bloom), prah/kapljice/kristalčki (mehke lise), konfeti … | `Trail`, `ambient`, `FX` |
| `render/looks.js` | 124 | »lokacije« (svetloba, nebo, megla, materiali podlag, okras) za vsako progo. | `LOOKS`, `lookFor` |
| `render/materials.js` | 87 | PBR materiali in razširitve shaderjev (dither prosojnost ovir med kamero in kroglo, plapolanje blaga). | `FADE`, `withFade`, `surfaceMaterial`, `WAVE`, `withWave`, `glow` … (+1) |
| `render/models.js` | 102 | zunanji modeli (Kenney, CC0) za okolico. | `hasKit`, `kitNow`, `loadKit`, `flatNormals`, `gardenGroups`, `loadGardenGroups` |
| `render/objects.js` | 595 | objekti, ovire in sovražniki. | `buildObjects` |
| `render/post.js` | 151 | post-processing. RenderPass → GTAO (ultra) → UnrealBloom (prag nad 1,0 v HDR) → barvna korekcija + vinjeta + rahla kromatska aberacija + … | `Post` |
| `render/props.js` | 705 | okolica proge. Samo videz, brez trkov. rim predmeti na majhni polici tik ob zunanjem robu ploščic (nizki) pillar nosilci pod robnimi ploščicami … | `surroundings`, `buildProps` |
| `render/sky.js` | 180 | proceduralno nebo (gradient, sonce, FBM oblaki, morje oblakov pod progami, zvezde, posebnosti teme) in okolje za odseve (IBL) iz istega neba prek … | `skyMaterial`, `sunDirection`, `makeSky`, `pripniOkolje`, `envFor`, `hasEnv` … (+1) |
| `render/terrain.js` | 320 | teren proge. Ploščice iz višinskega polja fizike (rob na zaslonu = rob v fiziki), ločene mreže po vrsti podlage (PBR), vnaprej izračunan AO v … | `tintFor`, `buildTerrain` |
| `render/textures.js` | 490 | proceduralne PBR teksture na canvasu. | `fbm`, `surface`, `hasSurface`, `softDot`, `contactShadow`, `glassScratches` … (+14) |
| `render/tla.js` | 263 | tla pod progo in skupni material okolice. | `SUM`, `RELIEF`, `talniMaterial`, `predmetniMaterial`, `zatemniSpodaj`, `senceTal` |
| `render.js` | 501 | izris s Three.js 0.187.0 (CDN, importmap). | `DEFAULT_SKIN`, `QUALITY`, `QUALITY_ORDER`, `detectQuality`, `Renderer` |
| `rules.js` | 400 | — | `DIFFS`, `DIFF_IDS`, `PTS`, `XP`, `CLOCK_BONUS`, `RESET_COST` … (+48) |
| `secrets.js` | 27 | skrite ključavnice (odklenejo skrivne arene v Rušilcu). | `SECRETS`, `lockKey`, `secretsFor`, `touches` |
| `themes.js` | 30 | barvne teme prog (theme v JSON). | `THEME_NAMES`, `THEMES`, `themeId` |

**Podatki:** `levels/` (30 JSON), `zvok/` (3 JSON).
**Testi:** `tests/krogla-glasba.js`, `tests/krogla2.js` (`node tests/run-node.mjs krogla`).
**Orodja:** `tools/krogla-levels.mjs`, `tools/krogla-models.mjs`.
<!-- ZEMLJEVID-MODULOV:END -->

## Kontrole

| Naprava | Upravljanje |
|---|---|
| Tipkovnica | puščice ali **WASD** |
| Miška | (vklop: Nastavitve → »Tipkovnica in miška«; privzeto izklopljena) krogla se kotali proti kazalcu (dlje je kazalec od krogle, hitreje gre; mrtva cona okoli krogle) |
| Telefon | **virtualna palica** levo spodaj (privzeto) ali **nagib telefona** (Nastavitve → »Vklopi nagib«, na iOS ob tapu vpraša za dovoljenje; »Kalibriraj« = trenutni položaj je ravno) |
| `Esc` / `P` / ⏸ | pavza (igra se sama ustavi, ko zavihek ni viden) |
| `R` / ↺ | Na čas: začni znova · turnir in dnevni izziv: na zadnjo kontrolno točko (−2 s) |

Vhod je vedno relativen na kamero (gor = stran od kamere). Kamera se rahlo zasuka v smeri gibanja (Nastavitve → izklop).

## Načini

- **🏆 Turnirji (pokali)** — proge zapored, ura s prenosom časa. Lahka ×1,4 časa / ×0,5 točk (nič ne odklene), Normalna ×1,
  Noro ×0,75 / ×1,5. Točke (`levelPoints`): 1000 na progo + 20 na preostalo sekundo ob cilju + 100 na zvezdico, × težavnost.
  Pokali so podatki v `levels/cups.json`; vsak ima svojo lestvico `pokal:<id>:<težavnost>` (točk med pokali ne primerjamo).
  XP: 20 na progo (največ 12 na pokal) + enkraten bonus ob prvem koncu pokala na Normalni/Noro (`xp`); Klasični kot prej +100 ob vsakem koncu.

  | Pokal | Proge | Skupaj (autopilot) | Ura | Odklep | Posebnost |
  |---|---|---|---|---|---|
  | 🏆 Klasični turnir | 01–12 | 5:11 | ×1 | takoj | nespremenjen; lestvica `turnir:<težavnost>`, zrcalni turnir, dosežki sklopov |
  | 🌱 Hrčkov pokal | 13, 17, 01, 18, 24 | 2:16 | ×1,06 | takoj | za začetnike, le Lahka/Normalna, »priporočeno«, dokler ni končan noben pokal |
  | ⚡ Sprint | 13, 15, 03, 09, 14, 16 | 1:27 | ×0,85 | Hrčkov pokal ali `sklop-1` | kratke proge; dodatna lestvica skupnega časa `pokal:sprint:<težavnost>:cas` |
  | 🧭 Svetovna turneja | 17, 22, 19, 10, 06, 21, 20, 11 | 4:19 | ×1 | `sklop-2` ali Sprint | srednje proge iz novih in klasičnih lokacij |
  | 🏃 Maraton | 24, 25, 26, 27 | 5:04 | ×1,05 | Svetovna turneja | »💾 Shrani in nadaljuj kasneje« med progami; nadaljevan = »prekinjeno«, ne šteje za lestvico |
  | 🔥 Peklenski pokal | 15, 16, 14, 23, 27, 28 | 5:06 | ×0,9 | `turnir` in Svetovna turneja | le Normalna/Noro |
  | 📅 Tedenski pokal | 5 prog tedna | ≈ 2–4 min | ×1 | takoj | glej spodaj; samo Normalna |

  **Tedenski pokal:** isti za vse cel ISO teden (`rules.js` → `isoWeek`, `weeklyPick`; seme `krogla:teden:<leto>-W<nn>`).
  Iz uradnih prog z `diff ≤ 4`: 1 kratka, 3 srednje, 1 dolga, povprečna težavnost 2,5–3,5, od lažje k težji; nobena proga ni dva
  tedna zapored (izbor je veriga od tedna `WEEKLY.epoch` = 2026-W01, zato je za vse enak). Lestvica `teden:<leto>-W<nn>` — šteje
  najboljši poskus tedna. Dosežek »Vsak teden« za 3 različne tedne (`krogla:u:<id>:weeks`).
- **Na čas** — posamezna proga brez ure, medalje, ghosti (moj najboljši, razvijalčev = autopilot, ali klik na vrstico lestvice
  za ghost drugega igralca). Proga se odklene, ko jo dosežeš v **kateremkoli** turnirju na Normalni/Noro; dosežek `turnir` odklene
  vse klasične proge, končan pokal pa vse svoje proge. Filtri **Vse · Kratke · Srednje · Dolge** in razvrščanje po številki,
  težavnosti ali dolžini (`krogla:u:<id>:trialView`). Lestvica `lvl:<id>` (`lvl-m:<id>` zrcaljeno), čas v ms.
- **Zrcalni turnir** — pri Klasičnem turnirju, po njegovem koncu (Normalna/Noro; dosežek `turnir`). Lestvica `zrcalo:<težavnost>`.
- **Dnevni izziv** — `hub.rng(hub.dailySeed() + ':krogla')` izbere 3 proge iz bazena `DAILY_POOL` (`rules.js`: klasične 01–08 in
  nove z `diff ≤ 3`, ki niso dolge — od 26. 11. 2026; prej prvih 8 prog) in dodatek dneva (`DAILY_MODS`). Prvi začeti poskus
  dneva šteje za lestvico (`seed = hub.dailySeed()`), ostali so trening.

Razvojna parametra `?bot=1` (proge vozi autopilot skozi pravo zanko igre) in `?bot=1&fast=N` (simulacija N-krat hitrejša, do 8).

## Moduli

| Datoteka | Vsebina |
|---|---|
| `physics.js` | čista fizika: krogla, trenje (led, lepilo), naklon, trki s ploščicami in kvadri, premične/vrtljive plošče, sile (ventilatorji, sesalci, magneti), sovražniki; fiksni korak 120 Hz, podkoraki proti tuneliranju |
| `level.js` | format, validator (`validateLevel`), zrcaljenje (`mirrorLevel`), nalaganje |
| `rules.js` | ura, točke, težavnosti, medalje, odklepi, dnevni izbor in dodatki, dosežki, oblikovanje časov |
| `ghost.js` | zapis (20 vzorcev/s), stiskanje (delta-delta + varint + base64; ~12 KB za 2 min), predvajanje |
| `autopilot.js` | »voznik« po točkah poti (`route`) — test rešljivosti in razvijalčev ghost |
| `render.js` + `render/` | Three.js `0.187.0` (CDN, importmap): `looks.js` (lokacije po progah), `textures.js` (proceduralne PBR teksture), `sky.js` (nebo + IBL/PMREM), `materials.js` (dither prosojnost, plapolanje), `terrain.js` (teren, vertex AO, robovi), `objects.js` (ovire in sovražniki), `ball.js` (steklo, hrček s shell krznom), `fx.js` (delci, sled), `decor.js` (otoki in drug okras), `props.js` (okolica prog: predmeti ob robu, nosilci, predmeti v daljavi, drobir po tleh, kulise – po lokaciji), `tla.js` (videz tal po lokaciji v shaderju, zapečene mehke sence, skupni material okolice), `models.js` (modeli Kenney po lokacijah, gl. `CREDITS.md`; pripravi jih `tools/krogla-models.mjs`), `post.js` (bloom, AO, SMAA/FXAA, barvna korekcija, tilt-shift) |
| `input.js`, `audio.js` | vhod (tipke, miška, palica, nagib) · WebAudio učinki in glasba |
| `glasba.js`, `zvok/`, `sounds/` | katera skladba igra pri kateri temi · seznam in prompti AI skladb · šest skladb (igrajo tudi v Hrčkovi dirki in Rušilcu); brez datoteke igra sinteza |
| `balance.js` | merjenje težavnosti (zašumljen autopilot, gostota nevarnosti) in rezerve ure pokalov |
| `levels/cups.json` | turnirji (pokali) — format v »Kako dodati turnir« |
| `secrets.js` | skrite ključavnice (Neon, Nebo), ki odklenejo skrivni areni v Rušilcu (`../rusilec/`); zunaj fizike in JSON-a prog |
| `game.js` | meni, načini, stanja (odštevanje, igra, pavza, povzetek, konec), hub |

**Videz krogle** je parameter (`DEFAULT_SKIN` v `render.js`: `glass`, `opacity`, `rim`, `rider` = `'hamster'` ali emoji, `fur`, `trail`; nova polja `tint` (barva globine stekla), `roughness` (0–0,3), `pattern` (`none|stripes|dots|stars|hex`)).
Igra ga prebere iz `localStorage` (`krogla:skin`). Fizika je za vse skine enaka.

**Kakovost** (`QUALITY`): Ultra (GTAO, SMAA, globinska ostrina, prava transmisija stekla, 16 lupin krzna, senčna mapa 4096), Visoka (2048, brez AO), Srednja (FXAA, bloom, lažno Fresnel steklo, 6 lupin), Nizka (brez post-processinga, strojni MSAA, kontaktna senca, 3 lupine). Samodejna izbira (`detectQuality`) po zaslonu na dotik, jedrih in GPU; ob FPS < 45 se kakovost samodejno zniža. Ob izgubi WebGL konteksta igra preklopi na Nizko. Ob prvem obisku meni pokaže izbirnik kakovosti in 3D ozadje menija se zažene šele po izbiri; kakovost je tudi v glavnem meniju (»Grafika«). Nastavitve: kakovost, ozadje menija (animirano/statično/izklopljeno), **okolica proge** (polna/zmanjšana/izklopljena; velja tudi v Rušilcu in Frnikolah), post-processing, globinska ostrina, tresenje kamere.
Razvojni parametri: `?lvl=N` (takoj odpri progo), `?q=ultra|high|medium|low`, `?dev=1` (`window.__kr` za meritve).

## Format proge (`levels/NN-ime.json`)

Proge so podatki. Vrstni red je v `levels/index.json`. Koordinate: `x` vzhod, `z` jug (vrstica 0 = sever, daleč od kamere),
ploščica (stolpec c, vrstica r) pokriva `x ∈ [c, c+1]`, `z ∈ [r, r+1]` (središče `c + 0,5`).

```jsonc
{
  "id": "01-ogrevanje", "name": "Ogrevanje", "set": 1, "desc": "…",
  "size": [W, D],
  "timeBonus": 28,                       // sekunde, ki se prištejejo uri (× težavnost)
  "medals": { "gold": 17, "silver": 22, "bronze": 29 },
  "theme": { "sky": ["#zgoraj", "#spodaj"], "fog": "#…", "floor": "#…", "side": "#…", "edge": "#…", "accent": "#…", "wall": "#…" },
  "map":  ["  ...  ", …],                // D vrstic po W znakov (ploščice)
  "hmap": ["0001112", …],                // višine: '0'–'9' = 0–4,5, 'a'–'z' = 5–17,5 (korak 0,5)
  "start": [x, z], "goal": [x, z], "checkpoints": [[x, z], …],
  "pickups": [{ "t": "star" | "clock", "x": …, "z": …, "y"?: … }],    // točno 5 zvezdic
  "movers":   [{ "path": [[x, y, z], …], "size": [w, d], "speed": 1.6, "pause": 2, "phase": 0, "loop": false }],
  "spinners": [{ "x", "z", "r", "y", "speed" }],                       // rad/s
  "springs":  [{ "x", "z", "dir": [dx, dz], "power": 8, "up": 7 }],
  "fans":     [{ "x", "z", "dir": [dx, dz], "len", "width", "force", "y"? }],
  "bumpers":  [{ "x", "z", "r", "power" }],
  "bowls":    [{ "x", "z", "r", "depth" }],                            // sklede/lijaki v terenu
  "hammers":  [{ "x", "z", "w", "d", "period", "phase", "dir": [dx, dz] }],
  "switches": [{ "x", "z", "id" }], "doors": [{ "x", "z", "w", "d", "y", "h", "id" }],
  "blocks":   [{ "x", "z", "w", "d", "y0", "y1" }],                    // poljubni trdni kvadri (tudi tanke stene)
  "enemies": [
    { "t": "bully", "x", "z", "zone": 5, "accel"?: 7.5 },              // nasilnež: lovi v območju, izriva čez rob
    { "t": "saw", "path": [[x, z], …], "speed", "phase", "loop": false },
    { "t": "wasp", "path": [[x, z], …], "speed", "loop": true },
    { "t": "vacuum", "x", "z", "dir": [dx, dz], "range", "angle", "force" },
    { "t": "magnet", "x", "z", "mode": "pull" | "push", "period", "duty", "phase", "range", "force" }
  ],
  "route": [{ "x", "z", "speed"?, "r"?, "stop"?, "wait"?, "until"?: [perioda, od, do], "mover"?: i }],   // autopilot
  "routes": { "alt": [ … ] },            // neobvezno: druge poti (npr. bližnjica razcepa) — preverijo jih testi, igra jih ne uporablja
  "shortcuts": [{ "x", "z", "w", "d" }], // neobvezno: pravokotnik bližnjice (dosežek »Bližnjica« na 18)
  "look": "mine",                        // neobvezno: lokacija iz render/looks.js (proge 13+ jo imajo vedno)
  "diff": 3,                             // prikazana težavnost 1–5 (vse uradne proge; ročna ocena, preverjena z --balance)
  "len": "srednja",                      // kratka | srednja | dolga — izračuna generator iz dev.time (proge 13+; klasičnim se izračuna sproti)
  "tags": ["led", "odbijači"],           // oznake za opise in filtre (proge 13+)
  "scoring": { "sharp": true },          // neobvezno: ostre medalje na desetinko (kratke proge); "timeMul" popravi uro proge
  "dev": { "time": 17.2, "falls": 0 }                                  // vožnja autopilota (izpolni generator)
}
```

Dolžina (`rules.js` → `lenFromTime`): **kratka** < 17 s autopilota, **srednja** < 50 s, sicer **dolga**. Ventilator ima lahko
neobvezna polja `period`, `duty`, `phase` (piha v ritmu; `physics.fanState`, pred sunkom tok utripa).

Znaki ploščic: `' '` praznina · `.` tla · `#` zid · `^ v < >` klančina, ki se dvigne za 0,5 proti severu/jugu/zahodu/vzhodu
(višina v `hmap` je nižji konec) · `i` led · `g` lepilo · `~` valovita tla · `x` padajoča ploščica · `N S E W` tekoči trak v to smer.

Vsi sovražniki so deterministični (poti in časovniki iz časa proge, nasilneži iz stanja), zato so časi in ghosti pošteni.

## Kako dodati progo

1. V `tools/krogla-levels.mjs` dodaj `def({ id: '29-ime', name, set, theme, look, diff, tags, desc }, () => { const T = new OT(); … return T; })`.
   `OT` je želvica z vzorci ovir (`hammers`, `moverSide`, `cart`, `lift`, `spinner`, `rampJump`, `springGap`, `bumpers`, `fans`,
   `bowl`, `door`, `bully`, `saws`, `wasps`, `vacuum`, `magnets`, `fallBridge`, `fork` = razcep z bližnjico) in sproti opozori,
   če se proga dotakne ali prekrije svoj starejši del. `safeWindow` izračuna okno `until` za krožne ose.
   »Želvica« (`editor/track.js`: `T.go(n, { w, ch, up, down, conv })`, `T.turn('E')`, `T.gap(n, dh)`, `T.mark('star' | 'clock' | 'cp' | 'goal')`,
   `T.pocket(...)`, `T.add('movers', {...})`, `T.wp({...})`) sproti zapiše tudi pot za autopilota.
2. `node tools/krogla-levels.mjs --dump=13` izriše progo s potjo autopilota in mesti padcev; popravljaj, dokler ne pride do cilja.
3. `node tools/krogla-levels.mjs` zapiše JSON-e, `index.json` in zlate čase v `supabase/games/krogla.sql` (blok `BEGIN LEVELS`).
   Medalje in `timeBonus` se izračunajo iz vožnje autopilota (zlato ≈ 0,97 ×, srebro 1,28 ×, bron 1,65 ×, ura 1,25 × + 6 s).
4. `node tests/run-node.mjs` — validator in test rešljivosti (autopilot pod časom proge na Normalni) poženeta vse proge.
   `node tools/krogla-levels.mjs --check` primerja generirane proge z datotekami (izpiše polja, ki se razlikujejo).
   `node tools/krogla-levels.mjs --balance` izmeri težavnost in rezerve ure (spodaj).
5. Na Supabase ponovno poženi `supabase/games/krogla.sql` (doda progo v `krogla_levels`, sicer RPC zavrne ghost).

Proge lahko pišeš tudi ročno v JSON (brez generatorja) — `route` je potreben le za test rešljivosti.

## Kako dodati turnir (pokal)

1. Dodaj vnos v `levels/cups.json`:
   ```jsonc
   { "id": "moj", "name": "Moj pokal", "icon": "🎯", "desc": "…",
     "levels": ["13-tobogan", "…"],          // id-ji prog v vrstnem redu (tedenski: "weekly": true brez levels)
     "clock": 1,                             // množilnik ure celega pokala (0,5–2)
     "diffs": ["normalna", "noro"],          // dovoljene težavnosti (privzeto vse)
     "unlock": { "any": [{ "cup": "hrcek" }, { "ach": "sklop-1" }] },   // null | {cup} | {ach} | {any:[…]} | {all:[…]}
     "ach": "pokal-moj", "xp": 80,           // dosežek ob koncu na Normalni/Noro (dodaj ga v rules.js ACH) in enkratni XP (≤ 150)
     "board": "pokal:moj",                   // predpona lestvice (privzeto pokal:<id>) · "mirror": true = zrcalna različica
     "timeBoard": false, "save": false }     // lestvica skupnega časa · shranjevanje napredka med progami
   ```
   `{ "cup": id }` pomeni »pokal končan« (njegov dosežek), zato mora imeti ciljni pokal `ach`.
2. Pravila balansa: začni z lažjo progo, najtežja je zadnja ali predzadnja, med dvema najtežjima je vsaj ena lažja.
3. `node tools/krogla-levels.mjs --balance` — uglasi `clock`, da ima autopilot na Normalni 20–40 % rezerve, na Lahki ≥ 50 %,
   na Noro 0–15 % (ali brez pobranih ur ne konča). `node tests/run-node.mjs` preveri `cups.json` (`validateCups`: proge obstajajo,
   odklepi kažejo na obstoječe pokale/dosežke, brez krogov) in ista pravila.

## Merjenje balansa (`--balance`)

`games/krogla/balance.js` (čista logika): za vsako progo 30 deterministično zašumljenih voženj autopilota (seme `krogla:balance:<id>:<k>`;
napaka smeri ±13°, hitrosti ±15 % na 0,5 s, zakasnitev odziva 50–120 ms, okna `until` zamaknjena ±0,35 s) → delež voženj pod uro
Normalne, povprečni padci in gostota nevarnosti na 10 s (`HAZ`: uteži po smrtnosti). Ocena `scoreOf` → težavnost 1–5 (`SCORE_CUTS`).
Kriterij: izmerjena težavnost ±1 od `diff`, Spearman ≥ 0,7. Za pokale: skupni čas, rezerva ure na Lahki/Normalni/Noro (z urami in brez),
krivulja težavnosti; za Tedenski pokal simulacija 52 tednov. Rezultat se izpiše in zapiše v `PROGRESS.md` (blok `BEGIN KROGLA BALANCE`).
Generator naključnih prog lahko `diff`/`len` kasneje uporabi kot ciljne vrednosti (možnost, ni narejeno).

## Urejevalnik prog (`editor.html`)

Odpre se iz menija igre (kartica »Moje proge« → ✏️ Urejevalnik); ni ločena igra v `games.json`. Dela neposredno na formatu
proge (isti JSON kot `levels/*.json`). Moduli: `editor.js` (UI), `editor/model.js` (čista logika: resize, ploščice, zapolni,
klančine, opozorila višin, objekti, razveljavi/uveljavi — testi v `tests/tests.js`), `editor/view2d.js` (tloris),
`editor/preview3d.js` (3D predogled z obstoječim `Renderer` + orbit kamera prek `renderer.debugCam`, testna vožnja, 🌳 okolica da/ne),
`editor/drafts.js` (osnutki in lokalni rekordi), `editor/share.js` (povezava za deljenje). Barvne teme so v `themes.js`
(skupne z generatorjem), formula medalj v `rules.js` (`medalsFromTime`, `timeBonusFromTime`, `scoringFromRun`).

**Plasti** (tipke `1`–`5`): **Ploščice** (paleta vseh znakov; čopič 1–5, pravokotnik, zapolni, pipeta) ·
**Višine** (barvni prikaz + številke; nastavi, dvigni/spusti ±0,5, *klančina*: povleci od ene višine do druge v isti
vrstici/stolpcu in vmes se postavijo pravi znaki klančin; rdeče črte = stopnica > 0,22, ki je krogla ne prevozi) ·
**Objekti** (start, cilj, kontrolne točke, zvezdice/ure, premične plošče, vrtiljaki, vzmeti, ventilatorji, odbijači,
sklede, kladiva, stikala + vrata, kvadri, vsi sovražniki; ikona, smer in območje delovanja na tlorisu; plošča lastnosti
desno; poti žag/os/plošč: »✏️ Urejaj točke poti«) · **Pot autopilota** (`route`: točke s `speed`, `r`, `stop`, `wait`,
`until`, `mover`; »Iz zadnje vožnje« naredi pot iz tvoje testne vožnje) · **Lastnosti** (ime, opis, id, sklop, lokacija
`look`, barvna tema, `camYaw`, medalje in čas, velikost mreže na vsaki strani, »Obreži prazne robove«).

| Bližnjica | |
|---|---|
| kolešček · srednji gumb / presledek + vleka · `Home` | zoom · premik pogleda · cela proga (telefon: dva prsta, tap = postavi, dolg pritisk = meni) |
| `B` `R` `F` `K` (Alt + klik) · `U` `J` `L` · `[` `]` | čopič/nastavi, pravokotnik, zapolni, pipeta · dvigni, spusti, klančina · velikost čopiča |
| `Del` · `Ctrl+D` · puščice · `Esc` | izbriši · podvoji · premakni izbrani objekt (Shift = 0,1) · prekliči |
| `Ctrl+Z` · `Ctrl+Y` / `Ctrl+Shift+Z` · `Ctrl+S` | razveljavi · uveljavi (poteza čopiča = ena operacija) · shrani |
| `T` · desni klik → »Začni tukaj« · `Tab` · `?` | testna vožnja (`R` znova, `Esc` nazaj na isto mesto) · od izbrane točke · 3D da/ne · pomoč |

**Preverjanje in objava.** Statusna vrstica kaže zvezdice (mora jih biti 5), napake validatorja (klik → skok na mesto) in
rešljivost. »🤖 Preveri rešljivost« požene `runAutopilot` s sledjo (na tlorisu: sled in ✕ na mestih padcev); ko pride do
cilja, ponudi »Izračunaj medalje in časovni bonus« (ista formula kot generator, zapiše tudi `dev`). Rešljivost potrdi tudi
lastna testna vožnja od starta do cilja. Sprememba mreže ali objektov preverjanje razveljavi (ime, opis, tema in medalje
ne). Brez preverjene rešljivosti proge ni mogoče označiti »✅ Pripravljeno« ali deliti.

**Osnutki** so v `localStorage` (`krogla:editor:drafts`, največ 30; samodejno shranjevanje). »📁 Proge«: nova proga,
osnutki s sličico, kopija uradne proge (spremeni se le `id` → `…-kopija`), uvoz datoteke ali prilepljenega JSON-a.
»⬇ Izvozi«: datoteka `NN-ime.json` v enaki obliki kot uradne proge (`formatLevelJson`) ali odložišče.

**Moje proge v igri.** Pripravljene proge so v meniju »Moje proge«: način Na čas **brez uradne lestvice, ghostov na
strežniku, odklepov, turnirja, dnevnega izziva in dosežkov**; lokalni rekord (`krogla:custom-best`) in ghost
(`krogla:custom-ghost:<hash>`, hash proge brez imena/teme/medalj). `hub.reportGame` kot pri Na čas (največ 1× na minuto).

**Deljenje brez strežnika.** »🔗 Deli« ustvari `games/krogla/?custom=<podatki>`: JSON → `CompressionStream('deflate')`
(če ga brskalnik ima, predpona `z`, sicer `j`) → base64url. Nad ~8000 znaki urejevalnik predlaga izvoz datoteke. Igra ob
taki povezavi progo razširi (omejena velikost), obdrži le znana polja, jo validira (`validateLevel`) in ponudi »Igraj« /
»Shrani med moje proge«; ime in opis sta vedno besedilo (`textContent`). Pokvarjena povezava → prijazno sporočilo.

**Proge skupnosti.** »🌍 Objavi« v urejevalniku (le preverjeno rešljiva proga brez napak; ob prvi objavi prijava/vzdevek prek huba)
objavi progo za vse igralce: `hub.publishLevel` → tabela `krogla_custom_levels` (RPC `krogla_publish_level`, `supabase/games/krogla.sql`;
ime 2–40 znakov, ≤ 60 KB, največ 20 na igralca; ista oblika proge istega avtorja = posodobitev, spremenjena = nova različica, ki nadomesti
staro). V igri je razdelek **»🌍 Proge skupnosti«** (Najnovejše / Najbolj igrane / Moje objave; `?community=<id>` odpre progo): avtor,
velikost, število igralcev, lestvica proge (`game_scores`, seed `custom:<id>`, čas v ms, »na časten način«; časi pod 30 % autopilota se ne
pošljejo), »Shrani med moje proge«, avtor jo lahko umakne. Proga iz baze se pred igranjem preveri (`sanitizeLevel` → `validateLevel`).
Proge skupnosti ne vplivajo na turnir, odklepe, dnevni izziv in dosežke; ghost ostane lokalen. Offline adapter dela enako v `localStorage`
(vidne so le objave iz tega brskalnika).

**Nova uradna proga iz urejevalnika** (za razvijalce):
1. Uredi progo v urejevalniku (id `NN-ime`, `NN` = naslednja številka; lokacija po številki, za 13+ izberi `look`),
   preveri rešljivost in »Izračunaj medalje«.
2. »⬇ Izvozi« → shrani datoteko v `games/krogla/levels/` in jo dodaj v `levels/index.json`.
3. `node tools/krogla-levels.mjs` — generator ročno dodanih prog ne prepiše in jih ne odstrani iz `index.json`
   (ostanejo na svojem mestu), validira jih in njihove zlate čase doda v SQL blok `BEGIN LEVELS`.
4. `node tests/run-node.mjs` (validator + rešljivost vseh prog v `index.json`), nato na Supabase ponovno poženi
   `supabase/games/krogla.sql` (proga v `krogla_levels`, sicer RPC zavrne ghost).

## Naključne proge (generator)

»🎲 Naključna proga« v urejevalniku (📁 Proge ali okno v praznem urejevalniku) ustvari novo, **zagotovo rešljivo**
progo, ki se shrani kot nov osnutek (ime »Naključna 7F3K«, `desc` s semenom in nastavitvami, `verified` z `levelHash`).
Takoj jo lahko označiš »✅ Pripravljeno«, deliš ali objaviš; nadaljnje urejanje deluje kot pri ročni progi (sprememba
mreže razveljavi preverjanje). »🎲 Znova« naredi novo različico z novim semenom (prejšnji osnutek ostane), »▶ Ustvari in
igraj« jo odpre v igri (`?play=<osnutek>`). V meniju igre je pri »Moje proge« še **»🎲 Hitra naključna proga«**
(težavnost + dolžina → takoj igraj; po cilju »💾 Shrani med moje proge«) — kot Moje proge: brez uradne lestvice,
odklepov in dosežkov.

Moduli: `editor/track.js` (želvica `Track` + `finish`, skupna z `tools/krogla-levels.mjs`), `editor/generate.js` (čista
logika, testi v `tests/tests.js`), `editor/gen-worker.js` (Web Worker; brez modulnih workerjev teče generator v kosih na
glavni niti), `editor/genui.js` (okno, povzetek, zagon). Široki progi Dirke frnikol in Hrčkove dirke
imata svojo skupno želvico (`tools/lib/track-turtle.mjs`, drug format prog) — združitev s to je možna kasneje.

**Gradnja.** `generateLevel(opts) → { L, seed, tries, ok, report }`. Proga je zaporedje odsekov: polnila (ravnina,
zavoj, klanec gor/dol, ozek most — tudi cikcak ali s padajočimi/ledenimi ploščicami, led/lepilo/valovi, tekoči trak
naprej/nazaj, padajoče ploščice) in posebni gradniki, ki so kopije preverjenih vzorcev iz uradnih prog: skok z rampe
(vedno s spustom pred njim — na ravnem krogla doseže le ~7 m/s) ali z vzmetjo, premična plošča vstran čez prepad
(`movers` + `wp({ mover, until })`), vrtiljak, kladiva na časovnik, slalom med odbijači, ventilatorji, skleda, stikalo
v stranskem žepu + vrata, arena z nasilnežem (pot autopilota obide območje lova), žage in ose s pravim časovnim oknom
(`until`), sesalec in magneti ob ozkem mostu. Vsak gradnik doda tudi točke poti za autopilota. Proga nikoli ne gre proti
kameri (jug); proti severu gre le en gradnik, nato zavoj vzhod/zahod (stopnice, ob robu mreže nazaj). Pred vsakim
gradnikom se na kopiji želvice preveri, da se proga ne seka sama s sabo (tudi prostor nad prepadi in pot plošč) in da
ostane v `MAX_W × MAX_D`; če ne gre, poskusi z drugim zavojem, ravnino ali prenese gradnik naprej. Obvezno: start, cilj,
točno 5 zvezdic (žepi, posebna mesta, nato enakomerno po poti), kontrolne točke na koncu odsekov, ure, tema in `look`.

**Preverjanje.** `validateLevel` + `runAutopilot`; brez padca → konec, sicer novo pod-seme `seed + ':' + k` (največ
`maxTries`, privzeto 20, na šibkih napravah 8 in manjša mreža 90 × 120). Uspešna proga dobi `medals`, `timeBonus` in
`dev` iz `scoringFromRun` (ista formula kot uradne proge). Če autopilot v nobenem poskusu ne pride do cilja, se vrne
najboljši poskus z opozorilom (osnutek ni označen kot rešljiv). `report`: odseki, ploščice, velikost, postavljeno/želeno
po vrstah, podlage, žepi, kontrolne točke, ure, čas autopilota, padci, poskusi, opozorila (npr. »Žage: 2 ni bilo mogoče
postaviti«, če zmanjka prostora).

**Nastavitve** (`krogla:gen:opts`): *preprosto* — težavnost 1–5 (Lahka · Srednja · Težka · Zelo težka · Nemogoča),
dolžina (Kratka/Srednja/Dolga ≈ 20/40/70 s autopilota), lokacija/tema ali naključno, seme. *Napredno* (`<details>`;
ob spremembi težavnosti ali dolžine se nastavijo na privzete, ročna sprememba → »Po meri«): odseki 6–40, širina poti
min/max, delež ozkih mostov, višinske razlike, število vsakega sovražnika in ovire (0 = izklop), delež podlag, skoki čez
prepad, zidovi ob strani, kontrolne točke (pogosto/redko/brez), ure 0–5, delež zvezdic v žepih. Privzete količine
izhajajo iz časovnega proračuna (`presetOpts`: delež ciljnega časa za ovire × razmerje vrst, ocena sekund na kos
`COST`; preostanek zapolnijo navadni odseki, `estimateTime`).

**Seme.** Isti `opts` + isto seme → ista proga (mulberry32 iz `shared/util.js`, `rng(seed)`, poskusi `seed:k`, tema
`seed:tema`), zato se seme da deliti. Zaradi zaokroževanja Math funkcij se lahko na drugem brskalniku (zelo redko) izbere
drug poskus; deljena povezava (🔗 Deli) vedno prenese točno progo.

## Napredek online
Najboljši časi, odklepi turnirjev, zrcalni turnir, tedenski pokali, shranjen turnir (Maraton), dnevni poskus, ključavnice
Rušilca in časi na deljenih progah so lokalno **in** na strežniku (`cloud.js` → `shared/progress.js` → tabela
`game_saves`, slot `napredek`). Ob konfliktu: boljši čas, unija odklepov, novejši shranjen turnir. Ghosti, osnutki
urejevalnika, skin in nastavitve ostanejo lokalni (uradni ghosti so že na strežniku).
