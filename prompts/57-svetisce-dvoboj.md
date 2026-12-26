# Prompt za AI agenta: Pot v svetišče — dvoboj, party do 10, ghosti, nove preizkušnje (2. del)

> **Stanje:** 🚫 opuščeno 26. 12. 2026 (odločitev uporabnika) — ne izvajaj

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/57-svetisce-dvoboj.md in ga v celoti izvedi.«**
>
> Ozadje: točka 73 v `PREDLOGI-IGER.md`. 1. del (prompt 56) je naredil igro `games/svetisce/`: 7 preizkušenj
> z enakim vmesnikom, krogi, življenja, dnevni pohod, vadba, posnetek vnosov, napredek online.
> Pravilo iz 1. dela velja še naprej: občutek C64 klasike, a **vse naše** (ime, liki, preizkušnje, grafika, glasba).

> **Spoznanja iz 1. dela** (prompt 56, 4. 12. 2026). Podrobnosti so v `games/svetisce/README.md` in `PROGRESS.md`.
>
> **Moduli.** `engine.js` → `play(opts)` vrne `{ promise, run, paused, pause, resume, quit, setSpeed, setHitboxes }`.
> `promise` se razreši v `{ run, summary, rep, quit }`. Opcije: `canvas`, `seed`, `mode` (`'adventure'|'daily'|'practice'`),
> `round`, `trial`, `input` | `replay` | `bot`, `hero`, `sound`, `onEvent(ev, run)`, `onFrame(run)`.
> - `run.js`: `runInit({ seed, mode, round, trial, rounds, god })`, `runStep(r, maska)`, `runQuit`, `runSummary`, `addScore`.
>   Faze `intro/play/dead/clear/round/over` (`PH`). Seme preizkušnje: `${seed}:svetisce:${round}:${ti}:${poskus}`.
>   Če kdo umre, se preizkušnja ponovi z **novim** semenom (`poskus`+1). Za »zadnji stoji« z istim potekom za vse to upoštevaj:
>   ali vsi delijo isti `poskus` ali pa seme poskusa ne sme biti odvisno od tega, kdo je umrl.
> - `trials/index.js`: `TRIALS` (vrstni red), `byId`, `indexOf`, `REASONS` (razlog smrti → besedilo).
> - `bot.js`: `solve(mod, initOptsFn)` (test rešljivosti), `runBot()` (demo), `search()` (DFS po makro korakih).
>   Bot za vsako preizkušnjo potrebuje `target(s)` → x (namig, kam iti). Nove preizkušnje morajo izvoziti tudi to.
> - `replay.js`: `recorder`, `player`, `encodeRle`/`decodeRle`, `simulate(rep)`, `validReplay`, `toCode`/`fromCode` (base64url JSON).
> - **Retro moduli so od prompta 58 v `shared/retro/`** (`palette.js`, `font.js`, `gfx.js`, `crt.js`, `sid.js` — sintetizator);
>   v Svetišču ostanejo `audio.js` (melodije, učinki), `input.js`, `sprites.js`, `draw.js`. `applyCrt(stage, opt, prefix)`.
> - `cloud.js`: ključi `svetisce:{reach,round,best,fails,stats,practice,daily,replay}:<uid>` v slotu `napredek`.
>   `svetisce:replay` že hrani posnetek najboljšega dnevnega pohoda (za ghosta prijatelja ga je treba objaviti drugje,
>   saj je `game_saves` zaseben).
>
> **Vmesnik preizkušnje.** `trials/<id>.js` izvozi `id`, `name`, `short`, `init({ rng, round, speed }) → s`, `step(s, maska)`
> (L=1, R=2, U=4, D=8), `s.status` (`'play'|'done'|'fail'` + `s.reason`), `s.events` (`{ t: 'dodge'|'stone'|'plate'|'step'|'die'|'done' }`)
> in `target(s)`. Izris je v `trials/<id>.draw.js`: `draw(ctx, s, frame, o)` sam pokliče `o.drawHero()`. Junak in skok sta
> v `trials/common.js` (`stepHero`, `heroBox`, `clone` deli `s.plan`). Logika nikoli ne kliče `Math.random`.
>
> **Posnetek.** `rep = { v: 1, seed, mode, round, trial, inputs, score, frames }`. `inputs` je RLE `<maska hex><dolžina base36>`,
> ločen s piko. Pustolovščina do 2. kroga ima okoli 600 B (meja `MAX_BYTES` = 10 kB). Posnetek se snema od začetka teka,
> zato ghost ene preizkušnje potrebuje odmik v sličicah (`r.frame` ob začetku preizkušnje).
>
> **Hitrosti.** `speedFor(krog)` = 1 + 0,18·(krog−1), največ 1,7: 1,00 / 1,18 / 1,36 / 1,54 / 1,70. Opozorilo je 26 sličic,
> deljeno s hitrostjo, a vsaj 13. Rešljivost (200 semen, krogi 1–3): vse 100 %, Stopnice v 3. krogu 98 % (najtesnejša).
>
> **Spremembe glede na prompt 56.**
> - Kladivo v hodniku niha v globino. Niše na stopnicah so na vsaki drugi stopnici.
> - Dosežek »most hitro« je pod 12 s (`BRIDGE_FAST`).
> - Ponovitve dnevnega pohoda in vadba ne kličejo `reportGame`.
> - HUD je v platnu (pikselna pisava). Izenačenje po času je zajeto s časovnim bonusom.
> - Adventni koledar: 12. dan je Pot v svetišče (`svetisce:trial` ×10).
>
> **Ni narejeno.** Kenney zvoki (vse je sintetizirano). Ležeča postavitev in pravi zaslon na dotik nista preverjena.
> Brez lastnih tabel (`supabase/games/svetisce.sql` ne obstaja).

---

## Igra (dopolnitev)

- **Način:** v `games.json` ostane `single`, a `players.max` → 10 (party v živo), oznake dodaj `party`.
- **Rezultat:** nespremenjen (točke, `desc`).

### 1. Dvoboj in party v živo (2–10 igralcev)
- Lobby z room kodo (`hub.createRoom`, `ui.lobby`, `?room=`), host izbere: **dolžina** (en krog / do prve smrti
  / 3 življenja), **začetni krog** (hitrost) in **nabor preizkušenj** (vseh 7 ali naključnih 5).
- **Vsi igrajo isti seed hkrati, vsak na svoji napravi.** Ker je igra deterministična, ni treba pošiljati stanja:
  vsak odjemalec pošilja le **napredek** (`room.send`, ~4×/s: preizkušnja, odstotek poti, življenja, točke) in ob
  koncu **posnetek vnosov**. Host zbira rezultate in jih po potrebi preveri s predvajanjem posnetka (neujemanje =
  oznaka »?« ob rezultatu, brez izključitve).
- **Zaslon med igro:** ob robu stolpec z ostalimi igralci (`ui.avatar`, trenutna preizkušnja, srčki), ko kdo izgubi
  življenje, kratek dogodek »Maja: kopje ✗«. Na TV-ju (host brez igranja, opcija »samo gledam«) velika tabela z
  napredkom vseh in povečava vodilnega (predvajanje njegovih vnosov z zamikom).
- **Zadnji stoji** (party varianta): ko vsi končajo preizkušnjo ali izgubijo življenje, se naslednja začne skupaj
  (sinhroniziran štart z `ui.countdown`); kdor izgubi vsa življenja, izpade in gleda.
- **Prenos hosta** (`hostChanged`: nov host nadaljuje zbiranje rezultatov iz zadnjega stanja) in **ponovna povezava**
  (osvežitev → nadaljuje na začetku trenutne preizkušnje, z istimi življenji; zapis prek `room.send` sinhronizacije).
- Na koncu `ui.results` z vrstnim redom; `hub.reportGame({ won, players, score })` enkrat na igralca.

### 2. Ghosti
- V **dnevnem pohodu** in **vadbi** se lahko prikaže ghost (prosojen lik) iz posnetka: svoj najboljši ali
  prijateljev (posnetek najboljšega dnevnega teka shranjen ob rezultatu; če ni prostora v `game_scores`, uporabi
  `game_saves` ali tabelo `svetisce_replays` v `supabase/games/svetisce.sql` z RLS: branje vsem prijavljenim,
  pisanje le svoje vrstice, omejena velikost).
- Ghost je samo vizualen, brez trkov. Gumb »Pokaži, kako je to naredil(a)« po koncu dnevnega pohoda predvaja
  posnetek najboljšega prijatelja.

### 3. Nove preizkušnje (izmenični nabor)
Dodaj **4 nove preizkušnje** z istim vmesnikom, da teki niso vedno enaki (v Pustolovščini se iz krogov naprej
izmenjujejo, dnevni pohod iz seeda izbere 7 izmed 11; finale je vedno »Vrata mask«):
- **Slap z vrvmi** — zamah na vrveh nad slapom (skok v pravem trenutku zamaha, brez dodatnih tipk).
- **Rov z netopirji** — temen rov, svetloba bakle sveti le okoli lika; netopirji v jatah na dveh višinah.
- **Drseča tla** — kamnite plošče se premikajo levo-desno nad jamo (kot tekoči trak), skakanje med njimi.
- **Kipi, ki gledajo** — maske na stenah se obračajo; ko gleda proti tebi, moraš stati (zamrzni) ali biti v
  senci stebra, sicer izstreli žarek.
Vsako pokrije bot iz testov 1. dela (≥ 98 % seedov rešljivih) in dobi svoj zaslon v vadbi.

### 4. Trgovina in kozmetika (samo videz)
- Prek `GAME_ITEMS` / `hub.gameItem('svetisce', ...)` (vzorec skokov): **barvna shema lika** (4–6), **klobuk/maska**,
  **paleta zaslona** (npr. zeleni monitor, jantarni monitor, sivinski), **sled skoka**. Cene po obstoječi ekonomiji;
  katalog usklajen s `shop_items` (`node tools/shop-sql.mjs`). Hitbox in hitrost enaka za vse.
- Dve kozmetiki se odkleneta z dosežki (npr. zlata maska za 3. krog brez napake).
- V multiplayerju gre opremljeni videz v presence, da ga drugi vidijo (tudi ghosti uporabljajo opremo lastnika).

### 5. Dnevni troboj (če točka 66 že obstaja)
- Če hub že ima Dnevni troboj, prijavi 2–3 preizkušnje kot majhne igre prek `play(opts)` in tabele normalizacije
  točk. Če ga še ni, samo zapiši v `games/svetisce/README.md`, kako jih bo troboj vključil.

### Hub
- **Novi dosežki:** `dvoboj` (zmagaj dvoboj), `zadnji-stoji` (zmagaj party s ≥ 4 igralci), `ghost` (premagaj ghosta
  prijatelja v dnevnem pohodu), `vse-11` (opravi vseh 11 preizkušenj vsaj enkrat).
- **XP:** +25 za zmago v dvoboju/partyju.
- `hub.reportEvent`: `svetisce:mp-win`, `svetisce:ghost-beat`.
- **Naloge** v `games.json`: m »Zmagaj dvoboj v Poti v svetišče«, w »Odigraj 5 partyjev Poti v svetišče ta teden«.

### Kenney asseti
**Kenney: ne**, ker grafika in zvok ostaneta v C64 slogu iz kode (1. del). Neobvezno kot v 1. delu.

### Testi (dopolni `tests/svetisce.js`)
- Nove preizkušnje: determinizem, bot ≥ 98 %, opozorila pasti.
- Izbor 7 izmed 11 iz seeda je stabilen in vedno konča z »Vrata mask«.
- Preverjanje posnetka pri hostu: veljaven posnetek → isti rezultat; spremenjen → oznaka »?«.
- Logika zadnji stoji (izpadi, sinhroniziran začetek naslednje preizkušnje, zmagovalec, izenačenje).

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija za to igro: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja.
2. `shared/README.md` — API (`hub`, `room`, `ui`) s primeri.
3. `games/svetisce/README.md` in `PROGRESS.md` (sekcija Pot v svetišče) — kaj je naredil 1. del.
4. `games/reakcija/` in `games/ustavi-uro/` — multiplayer s prenosom hosta in ponovno povezavo.

### Tehnično
- Igra v `games/svetisce/`, **brez build koraka**, ES moduli, relativne poti, besedila v slovenščini.
- Uporabi `shared/` za sobe (`hub.createRoom`, `hub.joinRoom`, `hub.roomFromUrl`, `ui.lobby`), XP, dosežke,
  lestvice, `ui.results`, `ui.countdown`. Igralce prikazuj z `ui.who(p)` / `ui.avatar(p)`.
- Realtime: stanje prek `room.send` (broadcast), ne v bazo za vsak tick. Host preverja in mora preživeti prenos hosta.
- **Po vsaki odigrani igri `hub.reportGame({ won, players, score, daily })`**, enkrat na igralca.
- Nove tabele (če res potrebne): `supabase/games/svetisce.sql` (idempotentno, RLS, predpona `svetisce_`). S Supabase
  MCP orodji poženi kot migracijo in preveri `get_advisors` (security + performance); sicer napiši v `PROGRESS.md`,
  kaj mora uporabnik pognati.
- Napredek in odklepi novih preizkušenj prek `hub.loadSave` / `hub.writeSave` (nikoli samo lokalno).

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri, trgovini in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni (tudi vsi obstoječi testi).
4. Multiplayer v **offline načinu** (`?offline=1`) v 2–3 ločenih oknih: ustvari sobo, pridruži se s kodo in prek
   `?room=`, odigraj dvoboj in zadnji stoji do konca, odhod hosta sredi igre, osvežitev igralca, način »samo gledam«.
5. Ghost v dnevnem pohodu (svoj in prijateljev z `?igralec=2`), nove preizkušnje v vadbi, nakup in oprema kozmetike.
6. Izgled na **telefonu (375×812)** in **namizju** (in TV pogled): posnemi zaslone, sam jih preglej in popravi.
7. Posodobi `games.json`, `PROGRESS.md`, `games/svetisce/README.md`, korenski `README.md` in **stanje prompta**:
   vrstica na vrhu → ✅ s commitom, vrstica v `prompts/README.md` (in seznam »Kaj lahko poženem zdaj«), oznaka pri
   točki 73 v `PREDLOGI-IGER.md`.
8. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati z več igralci, kaj (če kaj) moram narediti v
Supabaseu in kaj ni bilo preverjeno.
