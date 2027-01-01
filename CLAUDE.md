# MINI GAMES — pravila repoja

Zbirka spletnih iger za igranje s prijatelji (do 10 ljudi). Portal [miniigre.si](https://miniigre.si/) uporablja Cloudflare Workers in Supabase. Obvezen je tudi način brez povezave.

**Stanje 1. 1. 2027.** Push na `main` sproži objavo. GitHub Pages začasno ostaja za prenos profilov. Pred spremembami prijave, domen ali objave preberi [stanje selitve](docs/selitev.md). Živa Bistrica ima ločen Worker.

## Struktura
```
index.html, dashboard.js, dashboard.css   dashboard (izbrane igre, danes, lobbyji, igre, koledar, naloge, lestvica, jaz)
profile.html, profile.js, profile.css     javni profil igralca (?id=…): vizitka, statistika, dosežki, rekordi
shop.html, shop.js, shop.css             trgovina s kozmetiko in garderoba
recap.html, recap.js, recap.css          letni povzetek »Tvoje leto v mini igrah« (shared/recap.js)
games.json, games.schema.json             register iger (+ JSON Schema)
shared/                                   skupni API za igre — dokumentacija: shared/README.md
shared/achievements.js                    katalog dosežkov (vir resnice za naslove, ikone, kategorije)
games/<id>/                               ena igra = ena mapa (index.html + svoji moduli)
godot/<id>/                               Godot projekt igre (izvoz v games/<id>/engine/, tools/godot-export.ps1)
supabase/schema.sql                       shema huba (idempotentna)
supabase/games/<id>.sql                   lastne tabele posamezne igre (če jih potrebuje)
tests/, tests.html                        testi brez build koraka (tudi simulacija ekonomije)
tools/motorist-tracks.mjs                proge Motorista (gradnja, bot, medalje, SQL)
tools/dirka-tracks.mjs, frnikole-tracks.mjs   generatorja širokih prog s preverjanjem (skupna želvica tools/lib/track-turtle.mjs: po spremembi poženi oba)
tools/alu-obramba-tune.mjs                Alu obramba: avtopilot čez nivoje in dnevne (po vsaki spremembi balance.js)
tools/jamar-levels.mjs                    Jamar: preverjanje nivojev in skriptne rešitve (po spremembi nivoja ali balance.js: --solve --par, --check, --daily 300); jamar-build.mjs in jamar-build2.mjs gradita nivoje, jamar-chunks.mjs kose dnevnega nivoja, jamar-round2.mjs sovražnike 2. kroga
tools/vrazja-gostilna-sim.mjs             Vražja gostilna: ravnovesje partij z boti in ocena trajanja (po spremembi pravil, nagrad ali botov)
tools/vrazja-gostilna-ping.mjs            Vražja gostilna: prednost hosta v skupni mini igri pri 80 in 150 ms
tools/aluminijada-sim.mjs                 Aluminijada: tekme botov — ravnovesje orožij, prednost začetnika, trajanje (po spremembi orožij, pravil, kart ali botov; --orozja, --zadetki, --daj in --eni za redka orožja)
tools/aluminijada-kampanja.mjs            Aluminijada: prehodnost misij kampanje (po spremembi motorja, orožij, kart, botov ali misij: --resitve, --boji; --posnemi znova posname rešitve, --okno širina strela); velja tudi za naloge z enim strelom (n-1 … n-12)
tools/aluminijada-dnevni.mjs              Aluminijada: rešljivost dnevnih izzivov in točke (po spremembi motorja, orožij ali generatorja: --dni 50 --od DATUM, --tocke)
tools/lane-wars-tune.mjs                  Lane wars: ravnovesje z boti (po spremembi številk, enot ali AI: brez možnosti ~2 min, --hitro ~40 s; --samo zemljevidi za več stez, --samo vzorci ujame prevladujočo taktiko, --samo hash, --samo kampanja za bitke)
tools/lib/lane-wars-igralec.mjs           Lane wars: smiseln igralec za meritve (sklop igralec v lane-wars-tune.mjs)
tools/optikova-hisa-delitev.mjs           Optikova hiša: delitev leč po sobah za 2–4 igralce (po novi sobi ali spremembi ugank)
tools/shop-sql.mjs                        SQL blok kataloga za schema.sql
tools/module-map.mjs                      zemljevid modulov v games/<id>/README.md (»Varčno s kontekstom«)
tools/kazino-sql.mjs, kazino-golden.mjs   konfiguracija avtomatov → SQL, enakost JS = SQL
tools/arkana-sql.mjs, arkana-golden.mjs   karte/paketki Arkane → SQL, enakost žreba JS = SQL; tools/arkana-market-check.sql scenariji tržnice (MCP)
tools/title-font.mjs                      pisava za Č, Ć, Š, Ž v naslovih → shared/fonts/mg-sumniki.ttf
tools/art.mjs                             AI grafika iger: seznam, prompti, Codex, manifest, pregled (»Grafika z AI«)
tools/zvok.mjs                            AI zvok iger: seznam, prompti, Codex, obdelava, stiskanje, manifest (»Zvok z AI«); poslušanje: tools/zvok/pregled.html?igra=<id>
tools/orodjarna.mjs                       Orodjarna (http://localhost:8125/): napredek testov, AI slik, Godota in simulacij v živo, poraba Codexa in Clauda ter pregled slik, zvokov, glasbe iz kode in 3D modelov po igrah; zavihek Primerjave: slike pred in po prenovi grafike; popis brez strani: tools/orodjarna/popis.mjs; nova igra z glasbo iz kode → vnos v tools/orodjarna/skladbe.js
tools/primerjava.mjs                      snemanje slik za primerjavo pred in po spremembi izrisa (ogled je v Orodjarni) (http://localhost:8126/, staro stanje iz gita; primerjave/three-187/). Stran in slike ostanejo v repoju (želja uporabnika, 30. 12. 2026): ne briši jih
tools/lib/napredek.mjs                    zapis napredka v .napredek/ (ni v gitu); novo daljše orodje: opravilo('simulacija', 'Igra: kaj') pod uvozi
PREGLED-GRAFIKE.md                        kje AI slike pomagajo obstoječim igram (prednostni vrstni red)
PREGLED-ZVOKA.md                          AI zvok in glasba s Codexom: poraba, orodje, pogoji uporabe, katere igre najprej
POPRAVKI.md                               popravki in izboljšave obstoječih iger in portala (vrstni red, stanje)
prompts/README.md                         kazalo promptov (stanje, vrstni red, naslednja prosta številka)
prompts/TEMPLATE-igra.md                  predloga prompta za novo igro
PROGRESS.md                               dnevnik dela
```

## Pravila
- **Brez build koraka** in brez npm odvisnosti v repoju. Čisti HTML/CSS/JS, ES moduli (`<script type="module">`).
- Zunanje knjižnice samo prek CDN z **natančno pripeto verzijo** (npr. `@2.45.4`). Pisave iz Google Fonts so OK;
  brez njih mora vse delovati s sistemskimi pisavami.
- **three.js:** nova 3D igra začne na **`three@0.187.0`** (`three.module.min.js` in dodatki iste verzije), ne na 0.160.0 iz
  starejših promptov. `three.module.min.js` te verzije naloži nepomanjšan `three.core.js`: v importmap dodaj preslikavo celotnega URL-ja `…/three.core.js` →
  `…/three.core.min.js` (skupaj ~195 KB namesto ~380 KB). Vse igre so na 0.187; razlike med verzijama in vrstni red del: `POPRAVKI.md`, »3D igre«.
- **Vse poti relativne** (repo ni v korenu domene). Nikoli `/shared/...`, vedno `../../shared/...`.
- Vsa besedila v UI so **v slovenščini** s pravilnimi šumniki.
- Vsak dostop do `localStorage`/`sessionStorage` v `try/catch` (uporabi `shared/storage.js`).
- Deluje na telefonu (portret, 375 px) in na namizju. Party igre: host na TV-ju/prenosniku, ostali na telefonih
  (veliki gumbi, `touch-action: manipulation`, brez hover-only interakcij).
- Igre uporabljajo **`shared/`** (`import { hub, ui } from '../../shared/hub.js'`), `ui.css` in razrede `mg-*`.
  Ne podvajaj prijave, profila, lestvic, lobbyja, toastov ali modalov.
- **Offline način je obvezen**: vsaka igra mora delovati brez Supabasea (`?offline=1`), multiplayer pa
  v več zavihkih istega brskalnika. Igra ne sme vedeti, kateri adapter teče.
  **Izjema: Kazino** (`"online": true` v `games.json`) — žetone in izide hrani strežnik; offline pokaže le sporočilo,
  lokalni adapter RPC-je zavrne (`online_only`) in izidov ne ponareja. Žetoni → kovanci ne sme obstajati nikjer.
  Predmeti s `currency: 'chips'` se kupijo samo z žetoni (nikoli v dnevni ponudbi).
  **Delna izjema: zbirka Arkane** (iskre ✦, paketki, album, prah; `hub.arkana`, `supabase/games/arkana.sql`) je samo online —
  lokalni adapter vrne `online_only`, UI pokaže »Zbirka deluje samo s povezavo«; enako **kampanja** (iskre, karte, zvezdice na
  strežniku: »Kampanja deluje samo s povezavo«); trening, predloge, peskovnik in vodič delujejo
  offline, zato Arkana v `games.json` **nima** `"online": true`. Iskre → kovanci ne sme obstajati.
- **Gost in TV naprava** (`shared/README.md`, »Gost in TV naprava«): nova igra s TV pogledom vlogo bere iz `hub.device` /
  `hub.tvView()` (ne iz `?tv=1`), sedeže in roster pa računa z `room.seatPlayers()` (naprava nikoli ni igralec).
- **Multiplayer ni privzet** (odločitev uporabnika, 28. 12. 2026): nova igra ali prompt ga dobi samo, če uporabnik to izrecno želi ali je igra
  brez njega nesmiselna. Vse igre si delijo brezplačni Supabase: 100 realtime sporočil/s, 2 milijona/mesec, 200 povezav; šteje vsako poslano
  sporočilo in še vsak prejem. Pred širšo objavo: `POPRAVKI.md`, »Portal«.
- Realtime igre: stanje prek `room.send` (broadcast), ne pišemo v bazo za vsak tick. Host preverja pravila
  in mora preživeti **prenos hosta** (`hostChanged`) — stanje redno pošiljaj vsem.
- Potezne/asinhrone igre: `room.setState(..., { expectedVersion })` in `room.pushMove`.
- Lestvice so »na časten način« (brez strežnika ni anti-cheata). XP samo prek `hub.awardXp` (RPC z omejitvami).
- **Vsaka igra po vsaki odigrani igri kliče `hub.reportGame({ won, players, score, daily })`** (kovanci, niz dni,
  dnevne/tedenske naloge). Kovanci, nakupi in oprema samo prek RPC (`report_game`, `buy_item`, `equip`, `claim_quest`);
  katalog kozmetike `shared/cosmetics.js` se mora ujemati s `shop_items` v `schema.sql` (`node tools/shop-sql.mjs`).
- Igralce prikazuj z `ui.who(p)` / `ui.avatar(p)` (z `equipped`), ne z lastnim HTML-jem — tako se kozmetika vidi povsod.
- **Napredek igralca (kariera, nadgradnje, odklepi, zvezdice, dnevni poskusi) ne sme biti samo lokalen:** shrani ga prek
  `hub.loadSave` / `hub.writeSave` (skupna tabela `game_saves` v `schema.sql`, brez lastnega SQL-a) — najlažje s
  `shared/progress.js` (`cloudSync`: pravila za lokalne ključe, vzorec `games/skoki/cloud.js`); `localStorage` je le predpomnilnik. Lokalne so lahko samo nastavitve (zvok, kakovost, filtri).

## Godot igre
- Godot projekti so v **`godot/<id>/`** (prvi: `godot/minigolf3d/`, Godot 4.8, GL Compatibility, Web izvoz brez niti).
  Godot dela samo igro (fizika, kamera, vnos); meni, lestvice, XP, dosežki, napredek ostanejo v HTML ovojnici
  `games/<id>/` (pravila zgoraj veljajo enako). Pogovor prek mostu z JSON sporočili z verzijo (`bridge.js` ↔ `scripts/bridge.gd`).
- **Izvoz je commitan** v `games/<id>/engine/` (izjema od »brez build koraka«: GitHub Pages ga servira takega).
  Ponovi ga `powershell -ExecutionPolicy Bypass -File tools/godot-export.ps1` (najde Godot, uvozi, požene teste brez okna,
  izvozi, zapiše `engine/manifest.json`; ob napaki testa ne izvozi; `-Solve` ponovno reši luknje). Po vsaki spremembi v
  `godot/<id>/` izvozi in commitaj `engine/`. `index.wasm` (~31 MB) se spremeni le ob novi verziji Godota, `index.pck` ob vsaki.
- `.godot/` in `build/` sta v `.gitignore`. Godot iz Steama: `D:\Igre\Steam\steamapps\common\Godot Engine\` (predloge
  v `editor_data/export_templates/`). Windows Godot ne piše v konzolo — uporabi `--log-file` (tako dela skript).
- Testi Godota: `godot --headless --fixed-fps 120 --path godot/<id> --script res://tests/run_tests.gd`; dotik testiraj s
  `Viewport.push_input(event, true)`, posnemane klike (`DEVICE_ID_EMULATION`) ignoriraj, kazalca nikoli ne zaklepaj.
- V brskalniku Godot teče le, ko je zavihek viden (requestAnimationFrame) — FPS meri samo v vidnem oknu.

## Grafika z AI (Codex)
Slike (ilustracije, ozadja, portreti, ikone) riše **Codex CLI** (`codex exec`, ChatGPT račun uporabnika, orodje ImageGen);
Claude jih naroča, pregleda in vključi. Vzorec: Arkana (`games/arkana/art/`). Priložnosti v obstoječih igrah: `PREGLED-GRAFIKE.md`
(ko je točka narejena: ✅ in commit v stolpcu »Stanje«).
- **Rezervna grafika je obvezna.** Igra mora delovati in izgledati spodobno brez slik (SVG, CSS, emoji, Kenney); slika jo
  le nadgradi. Brez slike ali ob napaki nalaganja (`onerror`) ostane rezerva. Kjer je smiselno, igralec lahko izbere
  rezervni slog (lokalna nastavitev, npr. Arkana »Ilustracije: slike / klasične«).
- Igra ima `games/<id>/art/art.config.js` (`title`, `spec` {w, h, aspect, maxKB, format}, `items()` → {id, name, group,
  prompt, draft}, neobvezno `style`/`avoid`), slike v `art/img/<id>.webp` in ustvarjeni `art/img/index.js` (manifest s
  hashem vsebine). Konfiguracijo dodaj v `CONFIGS` v `tests/art-tools.js`.
  Skupna sredstva, ki niso igra, imajo enako mapo pod `games/hub/art/` (`node tools/art.mjs … hub`): naslovne slike iger
  na kartici nadzorne plošče (id = id igre iz `games.json`; nova igra → opis v `art.config.js`, sicer test pade); pregled v
  mreži: `games/hub/art/pregled.html`.
  Več seznamov z različnim razmerjem v eni igri: podmapa `games/<id>/art/<podmapa>/` z lastnim `art.config.js`, ukaz z
  `<igra>/<podmapa>` (npr. kampanja Arkane: `arkana/portreti` 1:1 in `arkana/pokrajine` 4:3, opisi v `art/kampanja.js`,
  pregled `art/kampanja.html`; Kazino: `kazino/simboli|visoki|ozadja`, opisi `art/opisi.js`).
  Prozorno ozadje (simboli, ikone): `spec.alpha: true` — Codex dobi navodilo, manifest opozori, če slika nima alfe.
- Skupni slog je en sam niz v vsakem promptu (sicer slog med slikami leze narazen). Ročni opisi za like iz izročila
  (osnutki iz podatkov so le za začetek). Okraski samo, kjer res obstajajo; nič na nebu ali na živalih.
  **Ne generiraj** slik avtorsko zaščitenih likov ali blagovnih znamk (npr. Herodle: Marvel/DC).
- **Potek** (vse prek `node tools/art.mjs <ukaz> <igra>`):
  1. `next` / `prompts --next 8` — kaj je na vrsti (najprej »popravi«, nato manjkajoče).
  2. `run --next 8` — pošlje skupino Codexu (`codex exec -s workspace-write`; piše **samo** v `art/img/`, ne
     commita, ne dodaja npm odvisnosti), nato manifest in `STATUS.md`. Porabo Codexa (5 h / teden) prebere iz
     njegovega dnevnika seje (`~/.codex/sessions`, brez dodatne porabe) in jo zapiše v `runs.json` in `STATUS.md`. Nikoli `--dangerously-bypass-…`.
  3. Claude slike pogleda (Read) in v primerjavi; `review <id> ok|popravi "opomba"` → `art/review.json`.
  4. Pokaži uporabniku; commit šele po potrditvi. Vir v `CREDITS.md` (OpenAI GPT Image prek Codex ImageGen).
- **Poraba:** napredek so same slike — prekinjen zagon nadaljuje pri prvi manjkajoči. Ko Codexu zmanjka porabe
  (`run` konča z izhodom 3 in »ustavljeno: zmanjkalo porabe« v `art/runs.json`), se ustavi, zapiši stanje in povej
  uporabniku; nadaljuje se z istim `run` po ponastavitvi okna. `art/STATUS.md` je vedno ažuren povzetek za novo sejo.
- Skupine po ~6–8 slik (en element, ena pokrajina …), da se slog preveri, preden gre poraba za vse.

## Zvok z AI (Codex)
Učinke, ambient in instrumentalno glasbo zna narediti **Codex CLI** (vgrajeno orodje »Sound«, do 180 s na klic, brez petja). Poraba, preizkušeno
navodilo za Codex in vrstni red iger: `PREGLED-ZVOKA.md` (ko je igra narejena: ✅ in commit). Vzorec: Lane wars (`games/lane-wars/zvok/`).
- **Potek** (`node tools/zvok.mjs <ukaz> <igra>`): seznam v `games/<id>/zvok/zvok.config.js` → `run --ids a,b` (naroči in obdela; izhod 3 =
  zmanjkalo porabe) → uporabnik posluša na `tools/zvok/pregled.html?igra=<id>` → `review <id> ok|popravi "opomba"` → commit. V repo gredo
  `sounds/*.ogg` in manifest `sounds/index.js`; surovi WAV ostanejo v `.zvok/` (ni v gitu), zato `obdelaj` ponovi obdelavo brez novega naročila.
- **Rezervni zvok je obvezen:** sedanji zvok iz kode (WebAudio) ali Kenney ostane in se predvaja, ko datoteke ni ali se ne naloži. Retro igre
  (C64, pinball) obdržijo zvok iz kode, ker je del sloga.
- **Naročaj v skupinah** (cel sklop igre v enem zagonu, klici vzporedno): zagon stane ~1 % 5-urnega okna skoraj ne glede na dolžino.
  Codex nikoli ne izpisuje zvoka kot base64, zvoka ne dela s kodo in piše samo v `.zvok/<igra>/`. Ko zmanjka porabe, velja enako kot pri slikah.
- **Obdelava** (`obdelaj`) obreže tišino, izenači glasnost, sklene zanke, stisne in izpiše opozorila; opozorila odpravi pred poslušanjem.
  Surovih WAV (11,5 MB na minuto) **nikoli v repo**. Stiskanje potrebuje ffmpeg (`winget install Gyan.FFmpeg.Essentials`; če ga na računalniku
  ni, pred namestitvijo vprašaj uporabnika); brez njega `poskus` omogoči poslušanje v lokalni igri, pred commitom pa je `obdelaj` obvezen.
- **Predvajalnik glasbe je skupen:** `shared/glasba.js` (`createSkladbe`), svojega ne piši; `obNapaki` in `manjka(id)` vklopita rezervo iz kode.
- **Glasba** se naloži šele, ko jo igra predvaja, ima svoje stikalo, v pomnilniku sta največ dve skladbi; zanko predvajaj z `loopStart`/`loopEnd` iz manifesta.
- Ne naročaj glasbe v slogu znanih izvajalcev ali prepoznavnih skladb.
- **Claude zvoka ne sliši:** izmeri, kar se da, nato vzorce pošlji uporabniku. Commit šele, ko jih posluša in potrdi. Vir v `CREDITS.md`
  (OpenAI Sound prek Codexa, ustvarjeno z AI). Pogoji uporabe so preverjeni 28. 12. 2026 (povezave v `PREGLED-ZVOKA.md`): prepovedi objave
  ni, zvoka pa ne predstavljaj kot človeško delo; pred uporabo **govora** jih preveri znova.

## Supabase in varnost
- Publishable/anon ključ je javen (`shared/config.js`). **Service role ključa nikoli ne daj v repo.**
- RLS je vklopljen na vseh tabelah. Pisanje samo v svoje vrstice; sobe ureja host; `room_state`/`moves`
  pišejo le člani sobe; XP le prek `award_xp`. `security definer` funkcije so v shemi `private`,
  v `public` so le `security invoker` ovojnice.
- Tabele `public.scores` (stara lestvica pinballa z inicialkami) **ne spreminjaj in ne briši**; je samo še arhiv za branje.
  Nove lestvice pinballa (vse mize) gredo prek huba (`game_scores`, po uporabniku, `seed` = `miza:<id>:f<verzija fizike>`).
- Igra, ki potrebuje svoje tabele: SQL v **`supabase/games/<id>.sql`** (idempotenten: `create table if not exists`,
  `drop policy if exists`, RLS vklopljen, imena tabel s predpono igre, npr. `ladjice_*`). Po spremembi sheme
  preveri Supabase advisors (security + performance).

## Nova igra — kontrolni seznam
1. Mapa `games/<id>/` z `index.html` (`<body class="mg">`, `../../shared/ui.css`) in moduli.
2. `await hub.init({ gameId: '<id>' })`, `ui.header({ title })`. Barvi igre vpiši v `THEMES` (`shared/themes.js`), naslovna kartica menija
   dobi razred `mg-cover` (`shared/README.md`, »Tema igre«). Začetni zaslon z več načini postavi `postaviMeni` (`shared/meni.js`): en gumb »Igraj«,
   ostalo v »Drugi načini« z imeni iz slovarja (`shared/README.md`, »Začetni zaslon igre«).
3. Čisto logiko daj v ločen modul (npr. `logic.js`) in jo dodaj v `tests/tests.js`. Po vsaki igri `hub.reportGame(...)`.
   Nove dosežke vpiši v `shared/achievements.js` (UI igre jih bere z `achievements.gameAch('<id>')`, `hub.unlock(key)`).
4. V `games.json` spremeni vnos iz `"status": "soon"` v `"live"` (ali dodaj nov vnos po `games.schema.json`).
5. Igro dodaj v glavni `README.md` (seznam iger zgoraj in razdelek »Struktura«).
6. Preverjanja (spodaj), posodobi `PROGRESS.md`, commit.

## Testiranje
- Strežnik: `npx --yes http-server@14.1.1 . -p 8124 -c-1` (ali `.claude/launch.json` → `mini-games`).
- Testi: `node tests/run-node.mjs` in `tests.html` v brskalniku. Pinball: `node games/pinball/tests/run-node.mjs`.
  **Varčno s procesorjem** (odločitev uporabnika, 26. 12. 2026; velja pred navodili v promptih): samo testi svoje igre (`node tests/run-node.mjs jamar`)
  in tistega, na kar sprememba res vpliva (pri `shared/`: igre, ki to uporabljajo). **Vseh testov ne poganjaj**, tudi ob koncu faze ne; če se zdijo
  potrebni, prej vprašaj. Ob objavi igre še `dosežki advent art teme games`. Testi, simulacije in meritve tečejo **eno za drugim, nikoli vzporedno**
  (računalnik se greje; orodja s `--procesov 1`). Če se spremenijo samo dokumenti ali prompti, testov ne poganjaj. Nov test čez ~3 s dodaj v `SLOW` v `tests/run-node.mjs`.
- Obvezno pred commitom: konzola brez napak; multiplayer v 2–3 zavihkih z `?offline=1` (ustvari sobo, pridruži se
  s kodo in prek `?room=`, odigraj do konca, odhod hosta sredi igre, osvežitev igralca); telefon (375×812) in namizje.
- `?offline=1` vsili offline način, `?igralec=2` ločeno identiteto (test z več igralci na Supabase).
- Brskalnik upočasni časovnike v zavihkih v ozadju (po nekaj minutah na enkrat na minuto), zato lahko
  igralec v dolgo skritem zavihku »izgine« iz presence. Za daljše teste uporabi ločena okna.
- **Hobi projekt:** preizkus na iPhonu ali drugi pravi napravi ni pogoj za zaključek igre ali serije. Nepreverjeno omeni enkrat in na kratko.
- **Po koncu dela vedno pospravi:** ustavi localhost strežnik (`preview_stop`) in zapri vse zavihke brskalnika, ki si jih
  odprl (`tabs_close`).

## Varčno s kontekstom
Velike igre (Herodle, Krogla, Arkana, Alu obramba, Skoki …) imajo 5.000–14.000 vrstic JS. Seja, ki prebere vse, se
večkrat kompaktira in izgubi podrobnosti. Zato:
- **Najprej zemljevid modulov:** `games/<id>/README.md` ima razdelek **»Zemljevid modulov«** (modul → vrstic → vloga v
  enem stavku → glavni izvozi, mape s podatki, testi, orodja). Preberi ga, nato **samo module, ki jih spreminjaš**, in
  module, ki jih ti neposredno kličejo. Velike datoteke beri po delih (`Grep` za funkcijo, nato `Read` z `offset`/`limit`).
- Zemljevid ustvari **`node tools/module-map.mjs <igra>`** iz komentarja na vrhu vsakega modula (med oznakama
  `ZEMLJEVID-MODULOV`, ročno besedilo README-ja ostane). Zato vsak modul začni s kratkim opisom (»IGRA — ime.js: kaj dela.«).
  **Ob vsakem promptu, ki doda ali spremeni module, ga poženi znova.** Nova igra ga ima od začetka; obstoječa igra brez
  zemljevida ga dobi ob prvem naslednjem promptu.
- **Testi s kratkim izpisom:** med delom samo svoja igra in samo neuspeli testi ter povzetek:
  `node tests/run-node.mjs <igra> 2>&1 | grep -v '^✔'`. Celoten izpis le, ko iščeš napako.
- **Brskalnik:** za besedilo in strukturo `read_page`/`get_page_text`/`javascript_tool`, posnetke zaslonov pa
  predvsem na koncu za pregled izgleda (telefon, namizje), ne po vsakem popravku. `read_page` omeji z `ref_id` ali `max_chars`.
- **Dolgi izpisi orodij** (generatorji, avtopilot, SQL) naj gredo v datoteko v scratchpadu ali skozi `tail`; v pogovor
  samo povzetek.

## Prompti
- Kazalo in stanje vseh promptov: `prompts/README.md`. **Nov prompt:** vzemi naslednjo prosto številko iz kazala, ga takoj
  vpiši (⬜) in na vrh prompta dodaj vrstico `> **Stanje:** …`. **Po izvedbi prompta:** stanje na vrhu prompta → ✅ s commitom,
  vrstica v kazalu in oznaka pri točki v `PREDLOGI-IGER.md`. Imen datotek promptov ne spreminjaj.
- **Effort:** ob zagonu nove seje (`start_session`) ali podagenta ravni **ne nastavljaj**, seja podeduje nastavitev; drugačna je samo, če jo
  uporabnik izrecno pove. Vrstice »Priporočen effort« v starejših promptih in načrtih ignoriraj, v nove jih ne dodajaj.
- **Velika serija (približno 8 ali več faz):** svoja mapa `prompts/<id>/` z `NACRT.md` in kratkimi datotekami faz; podrobne prompte piši
  sproti po sklopih 3–4 faz, ne vseh vnaprej. Negotova mehanika gre najprej v prototip (`prototypes/<id>/`); dokler igra ni za igranje,
  ostane `"soon"` in je dosegljiva samo prek povezave. Pravila: `prompts/README.md`, »Velike serije«.
- **Seznam »Kaj lahko poženem zdaj«** v `prompts/README.md` posodobi ob **vsaki** spremembi stanja (pogosto pozabljeno):
  izvedeni prompt (✅) iz seznama **odstrani**, dodaj vse prompte, ki so zdaj odklenjeni (vsi predpogoji ✅, v tabeli
  popravi tudi stolpec »Predpogoj«), in popravi opombe pri ostalih (npr. »idealno po …«). Nov prompt z izpolnjenimi
  predpogoji takoj dodaj v seznam. Pred commitom preveri: vsak ⬜ prompt z vsemi predpogoji ✅ je v seznamu, noben ✅ ni.
- **Kenney asseti:** ko pišeš ali bistveno spremeniš prompt z grafiko ali zvokom, preveri, ali bi kateri paket s
  [kenney.nl](https://kenney.nl/assets) (CC0) igro res izboljšal (izhodišče: `PREDLOGI-IGER.md`, »Asseti s Kenney.nl«).
  V prompt napiši razdelek »Kenney asseti«: paket, povezava, za kaj, nujno/neobvezno in rešitev brez njega. Če ni
  koristi, zadošča »Kenney: ne, ker …«. Vsebine paketa, ki je nisi videl, ne navajaj kot dejstvo. V odgovoru uporabniku
  **naštej zipe za prenos**. Kenney.nl zavrača samodejni dostop (403), zato jih uporabnik prenese v **`kenney/`** v korenu repoja (v `.gitignore`, na vsakem računalniku svoja).
  Starejši prompti navajajo `D:/Git/Brainstorm/kenney/`: velja `kenney/`, stara pot je le še na enem računalniku; »že prenesen« zato vedno preveri.
  Izvedba: manjkajoč zip ne ustavi dela (rešitev brez njega); v repo le uporabljene datoteke + vir v `CREDITS.md`, zipov ne.
- Ko prompt doda ali bistveno spremeni igro, posodobi tudi glavni `README.md` (seznam iger, »Struktura«).

## Git
- Veja `main`. Commit z opisnim sporočilom v slovenščini. **Ne pushaj**, razen če uporabnik izrecno reče.
