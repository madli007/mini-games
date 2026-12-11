# Prompt za AI agenta: Minigolf 3D (Godot, solo + izmenično do 4 na enem telefonu)

> **Stanje:** ✅ narejeno (`b384b0e`, 11. 12. 2026) — meritve in »Ni bilo preverjeno« v `PROGRESS.md`

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/80-minigolf-godot.md in ga v celoti izvedi.«**
>
> Ozadje: to je **prva igra v repoju, narejena v Godotu**, in hkrati primerjava z JS igrami (Three.js). Igra mora
> teči na mini-games (GitHub Pages) kot vse ostale: v hubu, s prijavo, lestvicami, kovanci in napredkom online.
> Prompt 10 (Hrčkov minigolf v JS, `games/minigolf/`) je **ločena igra** in ostane nespremenjen. Teh dveh iger ne
> povezuj in iz Krogle ne uvažaj ničesar.
>
> Izkušnje iz `D:\Git\Brainstorm\multiverse-marble` (Godot 4.8, spletni izvoz, kontrole na dotik, testi brez okna):
> - **Godot:** `D:\Igre\Steam\steamapps\common\Godot Engine\godot.windows.opt.tools.64.exe` (4.8.stable.steam).
>   Predloge za izvoz so že nameščene (`editor_data\export_templates\4.8.stable`).
> - **Klic iz PowerShella:** prek `Start-Process -Wait -PassThru -WindowStyle Hidden` in `--log-file` v `.godot/`. Neposreden
>   klic z `&` se lahko vrne, preden Steamova različica izpiše izhod. Glej `D:\Git\Brainstorm\multiverse-marble\AGENTS.md`.
> - **Izvoz za splet:** prednastavitev `Web` brez niti (`variant/thread_support=false`). Ne potrebuje glav COOP/COEP, zato dela
>   na GitHub Pages. `index.wasm` ima ~30 MB, igra sama (`.pck`) nekaj sto KB.
> - **Zaklep miške:** brskalnik ga dovoli šele po kliku. Dotik ustvari tudi posnemane klike z miško
>   (`event.device == InputEvent.DEVICE_ID_EMULATION`), ti ne smejo zakleniti kazalca.
> - **Testi brez okna:** `Viewport.push_input(event, true)`. Brez `true` se koordinate preračunajo iz majhnega okna brez zaslona.
> - **Celozaslonsko:** `window/stretch/aspect="expand"`, sicer telefon v pokončni legi dobi črne pasove.

---

## Igra

- **Ime:** Minigolf 3D
- **id / mapa:** `minigolf3d` → `games/minigolf3d/` (nov vnos v `games.json`)
- **Kratek opis (za kartico, do 160 znakov):** »3D minigolf s pravo fiziko: mlini, klanci, led in vzmeti na 9 luknjah. Sam, dnevno igrišče ali izmenično do 4 na enem telefonu.«
- **Način:** `single` (izmenična igra je na eni napravi, brez sobe) · **Število igralcev:** 1–4 · **Oznake:** `daily`, `spretnost`, `rekordi`
- **Ikona / barva:** 🏌️ · `#4fc3a1`
- **Rezultat:** skupno število udarcev. **Manj je bolje** (`scoreOrder: 'asc'`, `scoreUnit: 'udarcev'`). V UI prikazuj tudi
  rezultat glede na par (»−2«, »E«, »+3«).

Igra je naš minigolf in ni kopija nobene obstoječe golf igre. Luknje, imena, postavitve, zvok in besedila so naši,
Kenneyjevi modeli so le gradniki.

## Arhitektura (najpomembnejši del)

### Kje je kaj
```
godot/minigolf3d/                 Godot projekt (izvorna koda; ni del strani, a je v repoju)
  project.godot, export_presets.cfg (Web, brez niti, izvoz v ../../games/minigolf3d/engine/)
  scenes/, scripts/, holes/, models/ (le uporabljeni Kenney .glb), tests/
  README.md                       kako odpreti, izvoziti, testirati, dodati luknjo
games/minigolf3d/                 to, kar servira GitHub Pages
  index.html, game.js, game.css   ovojnica: hub, meniji, lestvice, nastavitve (HTML, slovensko)
  logic.js                        čista logika v JS (točkovanje, par, dnevni izbor, izmenična igra) → tests/tests.js
  bridge.js                       most JS ↔ Godot (en modul, dokumentiran)
  engine/                         izvoz Godota (index.js, index.wasm, index.pck, worklet …), commitan
tools/godot-export.ps1            izvoz: poišče Godot, požene teste brez okna, izvozi v games/minigolf3d/engine/
```
- **Brez build koraka za stran velja še naprej.** Izvoz Godota je razvojni korak kot `tools/*.mjs`: njegov izhod (`engine/`)
  je commitan, GitHub Pages ga servira takega, kot je. To izjemo kratko zapiši v `CLAUDE.md` (nova sekcija »Godot igre«:
  kje je projekt, kako izvoziti, da je `engine/` commitan, da se `index.wasm` spremeni le ob novi verziji Godota) in v glavni `README.md`.
- `.gitignore`: `godot/**/.godot/`, `godot/**/build/`. Kenneyjevih zipov ne commitaj.

### Ovojnica (HTML) in Godot: kdo dela kaj
- **HTML/JS (`games/minigolf3d/`):** vse, kar je hub. To so `hub.init`, `ui.header`, meni (Igrišče, Dnevno, Izmenično,
  Vadba), lestvice, `hub.reportGame`, XP, dosežki, naloge, napredek online, nastavitve, kartica rezultatov in `ui.results`. Vsa
  besedila so v slovenščini in uporabljajo razrede `mg-*`. Igra mora delovati z `?offline=1`, ker je za Godot vseeno, kateri adapter teče.
- **Godot:** samo igra na luknji. To so 3D luknja, krogla, fizika, udarec (fračo), kamera, kratek HUD na luknji (številka luknje,
  par, udarci, moč), zvok in efekti. HUD v Godotu je tudi slovenski (»Luknja 3 · Par 3 · Udarec 2«).
- Godot se zažene **enkrat** ob prvem vstopu v igro. Uporabi Godotov JS razred `Engine`
  (`new Engine({ executable: 'engine/index', mainPack: 'engine/index.pck', canvasResizePolicy: … }).startGame()` ali
  ustrezen API v 4.8; preveri ga v izvoženem `index.js`). Uporabi ga v lastnem `<canvas>` znotraj strani, ne v privzeti
  Godotovi lupini. Med nalaganjem kaži slovenski napredek (`onProgress`: »Nalagam igrišče … 45 %«) in velikost prenosa.
  Ob napaki (ni WebGL2, premalo pomnilnika) pokaži prijazno sporočilo z `ui.modal`.
- **Most (`bridge.js` ↔ `JavaScriptBridge`):** JSON sporočila, en vhod v vsako smer, s številko verzije sporočil.
  - JS → Godot: `startHole({ hole, players, mods, seed })`, `pause()`, `resume()`, `setSettings({ quality, sound, aimAssist })`.
    Godot ob zagonu registrira povratni klic prek `JavaScriptBridge.create_callback` in ga preda `window.minigolf3dBridge.register(cb)`.
  - Godot → JS: `ready`, `shot({ player, strokes })`, `holeDone({ player, strokes, penalties, ace, wallBounces })`,
    `ghostFrame` (glej spodaj), `error`. Godot kliče `JavaScriptBridge.get_interface('minigolf3dBridge').emit(json)`.
  - Most mora biti preizkušen v obe smeri. Godot test brez okna preveri, da se sporočila pravilno sestavijo, ko JS-ja ni
    (`OS.has_feature('web')` je false; most takrat le zapisuje). V brskalniku pa preveri celoten krog: meni → luknja → `holeDone` → kartica.
- **Razvojni parametri:** `?hole=N` (takoj odpri luknjo), `?bot=1` (udarja shranjena referenčna rešitev), `?q=low|high`.

### Fizika in determinizem
- Krogla je `RigidBody3D` (Jolt, privzeti v 4.8): kotalni upor, trenje po materialu (trava, pesek, led), odboj od robov,
  `continuous_cd`. Vse vrednosti so v enem viru nastavitev `.tres` (kot `marble_tuning` v Multiverse Marble).
- **Luknja:** krogla pade vanjo, če je njen center znotraj polmera luknje in je hitrost pod mejo. Če je prehitra, zdrsne čez ali
  poskoči z roba (napis »Prehitro!«). To je glavni element spretnosti, zato ga natančno uravnaj in testiraj.
- **Ustavitev:** hitrost je ~0,3 s pod pragom in krogla je na tleh z dovolj ravno normalo. Na klancu ali traku se ne »ustavi«.
  Če se po 12 s še ni ustavila, jo postavi na najbližje varno mesto.
- **Čez rob ali v vodo:** +1 kazenski udarec, krogla se vrne na mesto pred zadnjim udarcem.
- **Največ udarcev na luknjo:** `par + 4`. Ko so porabljeni, luknja šteje `par + 4` in igra gre naprej.
- Fizika v Godotu **ni zagotovljeno enaka med napravami**. Zato ghost ni seznam udarcev, ampak posnetek položajev krogle
  (10 vzorcev/s, stisnjen; preveri velikost). Lestvice so »na časten način« kot povsod v repoju.

### Kontrole
- **Dotik in miška (privzeto): fračo.** Primeš kjerkoli in povlečeš nazaj. Smer je nasprotna vlečenju, moč je dolžina vlečenja
  (največ ~40 % krajše stranice zaslona). Med vlečenjem sta vidni puščica moči in kratka črta smeri do prvega odboja
  (pomoč pri merjenju se izklopi v nastavitvah). Spust pomeni udarec, vleka nazaj na začetek pa preklic.
- **Kamera:** pred udarcem jo zavrtiš z dvema prstoma, desnim klikom ali Q/E. Gumb 🗺️ (ali `Tab`) pokaže celo luknjo od zgoraj.
  Med kotaljenjem kamera mehko sledi krogli.
- **Tipkovnica:** ←/→ smer (Shift = fino), preslednica drži in spusti za moč, Esc prekliče.
- Telefon v pokončni legi (375×812) in ležeči ter namizje. Pri pokončni legi je luknja zgoraj, spodaj pa velika površina
  za fračo. Gumbi ⏸, 🗺️ in ↺ so dovolj veliki.

### Luknje (9, »Kenneyjevo igrišče«)
- Luknje so **scene** v `godot/minigolf3d/holes/hole_01.tscn` … `hole_09.tscn`. Vsaka ima vozlišča `Tee` (Marker3D), `Cup`
  (Area3D + polmer), `par` (izvozna lastnost korena), `OutOfBounds` (Area3D) in neobvezno `Water`. Vrstni red in imena so v
  `holes/index.json`, ki ga bere tudi JS (`logic.js` za par in dnevni izbor).
- Postavitev je iz modularnih kosov Minigolf Kita (ravno, zavoj, klanec, ovira, mlin, zanka, luknja …), če je zip na voljo.
  Sicer jo naredi iz preprostih mrež (CSGBox/CSGCylinder ali MeshInstance3D z lastnimi materiali), tako da je igra
  igralna tudi brez Kenneyja.
- Napredovanje: 1–3 učijo udarec, odboje in luknjo; 4–6 uvedejo klanec, pesek, led in **vrtljivi mlin** (ovira po času);
  7–9 prinesejo vzmet ali skakalnico, vodo, dvojno pot (kratko tvegano in dolgo varno) in finale.
- Vsaka luknja mora biti **rešljiva v paru** in vsaj ena mora imeti realno možnost **luknje v enem**.

### Testi
- **Godot (brez okna, po vzoru Multiverse Marble):** `tests/*_test.gd`, ki jih požene `tools/godot-export.ps1` pred izvozom
  (izvoz se ne zgodi, če test pade):
  - ustavitev krogle (na ravnem se ustavi, na klancu ne), luknja (počasi noter, hitro čez), kazen ob padcu in vrnitev, `par + 4`;
  - **vsaka luknja ima referenčno rešitev** (`holes/solutions.json`: seznam `{ angle, power }`), ki v simulaciji pride v luknjo
    v ≤ par udarcih. Rešitev poišči z mrežnim iskanjem v orodju `tools/solve_holes.gd` (grobo, nato fino). Test jo le preveri;
  - dotik: fračo z `push_input(event, true)` sproži udarec s pričakovano smerjo in močjo, posnemani kliki ne zaklenejo miške;
  - most: oblika sporočil `holeDone` in `shot`.
- **JS (`tests/tests.js`):** točkovanje glede na par in nazivi (»Luknja v enem!«, »Ptiček«, »Par«, »Bogi« …), skupni
  rezultat, izmenična igra (vrstni red, kdo je na vrsti), dnevni izbor in dodatki, pravila za `cloudSync`, branje `holes/index.json`.

## Načini

- **Igrišče (solo):** vseh 9 lukenj. Po vsaki luknji kartica rezultatov (HTML) z luknjami, parom, udarci in barvnimi oznakami.
  Lestvica: `hub.submitScore(udarci, { seed: 'igrisce', meta: { shots } })`.
- **Dnevno igrišče:** `hub.rng(hub.dailySeed() + ':minigolf3d')` izbere **5 lukenj** in **dodatek dneva** (»Led povsod«,
  »Nizka gravitacija«, »Veter« z znano smerjo, »Majhna luknja«, »Hitri mlini«). Dodatek je parameter v `startHole.mods`.
  Prvi začeti poskus dneva šteje za lestvico (`seed = hub.dailySeed()`), ostali so trening.
- **Izmenično (2–4 na eni napravi):** imena igralcev, prvi je prijavljeni igralec (`ui.who`), ostali so gostje z vzdevkom.
  Igrajo po vrsti, na vsaki luknji najprej udari tisti z najmanj udarci na prejšnji luknji. Vsaka krogla ima svojo barvo,
  ostale so na luknji vidne. `hub.reportGame` se pokliče enkrat, za prijavljenega igralca (`players` = število igralcev).
- **Vadba:** katera koli odigrana luknja, neomejeno udarcev in gumb »Ponovi udarec«.
- **Ghost:** v solo igrišču je viden prosojen ghost tvojega najboljšega kroga, shranjen lokalno, in uradnega kroga
  (`?bot=1`, »razvijalčev«). Ghosti drugih igralcev in multiplayer v živo **niso del te naloge**.

## Hub, napredek, XP, dosežki, naloge

- `hub.reportGame({ won, players, score, daily })` po vsakem odigranem igrišču. V solo načinu je `won` = rezultat ≤ par igrišča.
- **Napredek online** (pravilo repoja): odigrane luknje (za vadbo), najboljši rezultat igrišča, dnevni poskus in najboljši
  ghost prek `shared/progress.js` (`cloudSync`, slot `napredek`, vzorec `games/skoki/cloud.js`). Lokalne so samo nastavitve.
- **XP:** 20 za igrišče, +5 za vsako luknjo pod parom (≤ 25).
- **Dogodki:** `minigolf3d:luknja` (× odigrane luknje), `minigolf3d:ace`, `minigolf3d:pod-par`, `daily:minigolf3d`.
- **Dosežki** (v `shared/achievements.js`): `ace` (prva luknja v enem), `pod-par` (igrišče pod parom), `brez-kazni` (igrišče brez
  kazni), `trik` (luknja po odboju od vsaj 3 robov), `mlin` (skozi mlin v prvem poskusu), `druzba` (izmenična igra s 4 igralci).
- **Naloge v `games.json`:** `e` »Odigraj 9 lukenj Minigolfa 3D« (`minigolf3d:luknja`, 9), `m` »Zadeni luknjo v enem«
  (`minigolf3d:ace`, 1), `h` »Končaj igrišče pod parom« (`minigolf3d:pod-par`, 1).

## Občutek in stil

- Svetla, sončna grafika (ne temna vesoljska kot Multiverse Marble). Renderer `GL Compatibility` (WebGL2, telefoni).
  Mehke sence, nebo z gradientom, rahla meglica v daljavi, zastavica z napisom številke luknje.
- Kakovost v nastavitvah ovojnice: **Nizka/Visoka** (sence, MSAA, ločljivost 3D), samodejno Nizka na telefonu. Merilo je
  **≥ 50 FPS** na srednjem telefonu. Izmeri in zapiši v `PROGRESS.md`.
- **Juice:** klik ob udarcu (moč vpliva na zvok), odboj z zvokom po materialu, pljusk v vodi, konfeti in fanfara ob luknji v
  enem, počasen posnetek zadnjega metra, ko je krogla na robu luknje. Zvoki so Kenneyjevi (`impact-sounds`, `music-jingles`,
  oba zipa sta že na disku) ali sintetizirani v Godotu.
- Slovenski komentator (najmanj ~20 napisov, kot HTML toast ali v HUD-u Godota): »Mimo za las!«, »Kopanje je bilo
  neplanirano.«, »Luknja v enem! Kdo te je učil?« …

## Primerjava z JS (obvezen del končnega poročila)

V `godot/minigolf3d/README.md` in v končnem odgovoru kratko primerjaj z JS igrami v repoju (Krogla, Frnikole):
velikost prenosa in čas do prve slike (hladen predpomnilnik, lokalno in z zmanjšano hitrostjo omrežja), FPS na namizju in na
telefonski velikosti, kaj je bilo lažje ali težje (fizika, uvoz modelov, UI, testiranje) in kaj bi naslednjič naredil drugače.

## Ni del te naloge (naslednji prompti)

- Multiplayer v živo (sobe, `room.send`, TV pogled) in ghosti drugih igralcev.
- Urejevalnik lukenj, luknje skupnosti in drugo igrišče.
- Predmeti v trgovini (barva krogle, sled, zastavica).

## Kenney asseti (CC0)

| Paket | Za kaj | Nujno | Brez paketa |
|---|---|---|---|
| [Minigolf Kit](https://kenney.nl/assets/minigolf-kit) | modularni kosi lukenj (steze, robovi, ovire, luknja, zastavica) | ne, a močno priporočeno | preproste mreže (CSG/MeshInstance3D) z lastnimi materiali |
| [Impact Sounds](https://kenney.nl/assets/impact-sounds) | udarec, odboj, luknja | ne | sintetiziran zvok v Godotu |
| [Music Jingles](https://kenney.nl/assets/music-jingles) | fanfara ob luknji v enem in koncu igrišča | ne | brez glasbe |
| [Nature Kit](https://kenney.nl/assets/nature-kit) | drevesa, grmi in skale okoli igrišča | ne | brez okrasa |

- Zipe pripravi uporabnik v `D:/Git/Brainstorm/kenney/` (zunaj repoja). Kenney.nl zavrača samodejni dostop (403), zato jih ne
  prenašaj sam in ne čakaj nanje. Manjkajoč zip ne ustavi dela: uporabi rešitev iz tabele in to napiši v končni odgovor.
  Impact Sounds, Music Jingles in Nature Kit so že na disku, Minigolf Kita (`kenney_minigolf-kit.zip`) ob pisanju prompta še ni bilo.
- Povezave in vsebina paketov niso preverjene. Najprej preglej zip (tudi `License.txt`, CC0) in ga razširi v začasno mapo
  zunaj repoja. Godot uvozi `.glb` neposredno.
- V repo daj le uporabljene datoteke (`godot/minigolf3d/models/`, `…/audio/`) in vpis v skupni `CREDITS.md` v korenu.
  Zipov ne commitaj in ne briši. Na koncu povej uporabniku, katere lahko izbriše.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija za to igro: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja.
2. `shared/README.md` — API (`hub`, `ui`, `progress.js`) s primeri.
3. `games/reakcija/` — referenčna igra (solo z dnevnim seedom).
4. `D:\Git\Brainstorm\multiverse-marble\` — `AGENTS.md`, `README.md`, `export_presets.cfg`, `scripts/touch_controls.gd`,
   `scripts/precision_chase_camera.gd` in `tests/` (zagon Godota, izvoz, dotik, kamera, testi brez okna). Kodo lahko
   prilagodiš in preneseš. Tistega repozitorija ne spreminjaj.

### Tehnično
- Ovojnica v `games/minigolf3d/`: **brez build koraka**, ES moduli, relativne poti (tudi do `engine/`), besedila v slovenščini.
- `<body class="mg">`, `<link rel="stylesheet" href="../../shared/ui.css">` in `../../shared/cosmetics.css`, svoj CSS le za posebnosti igre.
- `import { hub, ui } from '../../shared/hub.js'`; `await hub.init({ gameId: 'minigolf3d', scoreOrder: 'asc' })`; `ui.header({ title })`.
- Uporabi `shared/` za profil, XP (`hub.awardXp`), dosežke (`hub.unlock`), lestvice (`hub.submitScore`, `ui.leaderboard`),
  dnevni seed (`hub.dailySeed`, `hub.rng`), napredek (`shared/progress.js`), konec igre (`ui.results`), `ui.toast`, `ui.modal`.
- **Po vsaki odigrani igri pokliči `hub.reportGame({ won, players, score, daily })`.** Posebne dosežke za naloge sporoči s
  `hub.reportEvent('minigolf3d:<ime>', vrednost)`. Igralce prikazuj z `ui.who(p)` / `ui.avatar(p)`.
- Igra ne potrebuje svojih tabel. Če jih vendarle potrebuje: `supabase/games/minigolf3d.sql` (idempotentno, RLS, predpona
  `minigolf3d_`), migracija prek Supabase MCP in `get_advisors`.
- Čisto logiko v JS daj v `logic.js` brez DOM-a in jo dodaj v `tests/tests.js`.

### Obvezna preverjanja (pred commitom)
1. `tools/godot-export.ps1`: vsi Godot testi uspešni, izvoz v `games/minigolf3d/engine/` brez napak.
2. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124). Vse preizkusi v brskalniku (pazi, da je brskalnik viden,
   sicer meritve FPS ne veljajo).
3. **Konzola brez napak** v igri in na dashboardu, tudi ob prvem nalaganju Godota (brez napak zaklepa kazalca).
4. `node tests/run-node.mjs` in `tests.html` uspešni.
5. Z `?bot=1` odigraj vseh 9 lukenj skozi pravo zanko igre (meni → Godot → `holeDone` → kartica → konec → `reportGame`).
6. `?offline=1`: igrišče, dnevno, izmenično s 3 igralci in vadba do konca. Osvežitev strani sredi igrišča ne sme pokvariti napredka.
7. Izgled na **telefonu (375×812)**, v ležeči legi in na **namizju**. Posnemi zaslone, jih sam preglej in popravi, kar je neurejeno.
   Fračo preizkusi z dotikom (simulirani `TouchEvent` na platnu).
8. V `games.json` dodaj vnos igre s statusom **`live`** in nalogami (in preveri, da test sheme uspe).
9. Posodobi `PROGRESS.md`, `CLAUDE.md` (sekcija »Godot igre«), glavni `README.md`, `godot/minigolf3d/README.md` in **stanje
   prompta** (vrh prompta → ✅ s commitom, vrstica v `prompts/README.md`, seznam »Kaj lahko poženem zdaj«, oznaka v
   `PREDLOGI-IGER.md` pri »37. Hrčkov minigolf« kot Godot različica).
10. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati, primerjavo z JS (velikost, nalaganje, FPS, delo), kaj
(če kaj) moram narediti v Supabaseu, katere Kenney zipe lahko izbrišem in kaj ni bilo preverjeno.
