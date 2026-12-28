# Prompt za AI agenta: Jamar — urejevalnik nivojev, nivoji skupnosti, nivo tedna, dirka in Lov na hrano v živo (3. del)

> **Stanje:** 🚫 opuščeno 28. 12. 2026 (odločitev uporabnika) — **ne izvajaj**; Jamar ostane brez urejevalnika, nivojev skupnosti, nivoja tedna in dirke v živo.

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/87-jamar-urejevalnik-dirka.md in ga v celoti izvedi.«**
>
> Ozadje: `games/jamar/` je platformer s kijem (prompt 85: motor ploščic `engine/`, gibanje, hrana in kvota, 6 nivojev,
> šefa, posnetek vnosov, skriptne rešitve, `tools/jamar-levels.mjs --check`; prompt 86: Ledena doba, Vulkan,
> Požeruh, menjalec, dnevni nivo iz kosov, ghosti prijateljev, `supabase/games/jamar.sql`, kozmetika). **Preberi
> `games/jamar/README.md` in spoznanja spodaj** — imajo prednost pred predlogi v tem promptu. Če 86 še ni narejen,
> naredi urejevalnik s ploščicami in entitetami, ki obstajajo, ter `jamar.sql` ustvari tu.
>
> **Spoznanja iz prompta 85 (18. 12. 2026) — veljajo pred predlogi spodaj:**
> - **Moduli:** `engine/tiles.js` (`LEGEND`, `parseTiles`, `flagsAt`, `setTiles` = copy-on-write), `engine/physics.js` (`moveX`, `moveY` s premičnimi
>   ploščadmi, `hitsSolid`, `floorAt`, `overlap`, `wave`, `rnd(s, n)`), `engine/camera.js`, `player.js` (`movePlayer(st, maska)`, `clubBox`, `IN`), `food.js`,
>   `items.js` (bonusi, ploščadi, predmeti), `enemies.js` (`makeEnemy`, `stepEnemy`, `hitEnemy`, `hurts`), `bosses/` (register `index.js`; modul `make, step, hit,
>   vulnerable, touchHurts` + `.draw.js`), `levels.js` (`validateLevel`, `prepLevel`, `levelHash`), `sim.js`, `play.js` (zanka v brskalniku), `game.js` (načini).
> - **Simulacija:** 60 korakov/s, 64 podenot/px, ploščica 1024. `simInit({ level, mode, carry, god, seed })`, `simStep(s, maska)`, dogodki v `s.events`, `stateHash(s)`.
>   Vse stanje mora biti ravno (klon je plitev za mrežo, globlji za sezname — nov seznam dodaj v `simClone`).
> - **Maska vnosov:** LEFT 1, RIGHT 2, UP 4, DOWN 8, JUMP 16, ATTACK 32 (6 bitov; RLE v `replay.js` ima natanko 64 znakov, zato sedmi bit zahteva `VERSION` 2).
> - **Gibanje:** tek 112 (14 sličic zaleta), drsenje 16, skok 350 / odrez 205 / težnost 14 in 19 → 27 do 66 px, coyote in buffer 6, odboj 320 / 395 (`balance.js`).
> - **Nivo:** `{ id, name, world, n, quota, time, par, music, bg, dark?, bonus?, w, h, tiles[], entities[], decor[] }`; legenda in entitete v `games/jamar/README.md`.
>   Nove znake ploščic dodaj **na konec** `LEGEND`. Nivoje 1. dela gradi `tools/jamar-build.mjs` (ponoven zagon prepiše ročne spremembe JSON-a).
> - **Posnetek / ghost:** `{ v: 1, id, h, mode, carry?, inputs, frames, score }`, do 12 kB (rešitve so do 2,7 kB); `h` je hash nivoja, ob spremembi posnetek ne velja več.
>   Hash **ne** vključuje `balance.js`: sprememba gibanja ali sovražnikov tiho pokvari stare posnetke in ghoste, zato vrednosti 1. dela ne spreminjaj (ali dvigni `VERSION`).
> - **`--check`:** `nav.js` požene makre gibanja skozi pravo fiziko pri 90 % hitrosti (dosegljivost, hrana ≥ 1,4 × kvota, obtičala mesta), nato predvaja skriptno rešitev.
>   `--solve --par` jo najde sam (`bot.js`, iskanje po klonih simulacije) in zapiše medalje. Za nove mehanike dopolni makre v `nav.js` in `bot.js` (šefi: `BOSS`).
>   Rešitve igrajo v človeškem tempu (premori), da trajajo 2–4 min; hitre trajajo 67–111 s.
> - **Za urejevalnik:** `validateLevel` vrne napake v slovenščini, `fairness(prepLevel(j), { FOOD, EN })` pa `errors`, `ratio` in število vozlišč (nekaj 100 ms na nivo, zato v
>   workerju); oboje teče v brskalniku. Dokaz zmage = posnetek, ki ga `simulate(rep, level)` pripelje do `won`. Igranje poljubnega nivoja: `play()` v `play.js`.
>   Predogled ploščic: `createChunks(L)` iz `tilesets.js`. `validReplay` omeji id na `[a-z0-9-]{1,24}`.
> - **Za dirko:** pošiljaj maske ali položaje; simulacija je deterministična, ghost (`makeGhost`) pa že teče vzporedno z igro in se izriše v `draw.js`.
>
> **Spoznanja iz prompta 86 (19. 12. 2026) — veljajo pred predlogi spodaj:**
> - **Nove ploščice:** `i` led, `/ \` klanec 45°, `1 2 3 4` klanci 1:2, `s` sneg, `w` globoka voda, `-` tanek led, `&` lava. Pod klancem mora biti trdna ploščica
>   (`i` = drsi). `grid.ex` je unija zastavic in vklopi dražje korake; nov znak ga nastavi sam. Samodejni robovi urejevalnika naj znajo tudi klance.
> - **Nove entitete** (`nature.js`, parametri v README): `krhka, tone, gejzir, mehurcki, sveca, mount, pristanek, dviga, lov, pepel, dez, visi`. `mount` rabi `pristanek` desno od sebe
>   in prost koridor, saj pterozaver leti sam naprej. `lov.from` mora biti > 0 (0 pomeni izklopljeno). `round2: true` je samo za 2. krog in ni v hashu; v urejevalniku ga ne ponujaj.
> - **Šefi:** `sablozob` zahteva ledena tla in polici 4 ploščice nad tlemi, `pozeruh` pa police 3 ploščice nad tlemi in entitete `visi` (sicer 3. faza ni rešljiva). `sef.hp` prepiše energijo.
> - **Kosi:** `chunks/<tema>.json` = `{ theme, chunks[], ends[] }`, kos `{ id, d, w, h, entry {y, k}, exit {y, k}, food, mech, mir, tiles, entities, decor }`; gradi jih
>   `tools/jamar-chunks.mjs`, sestavlja `daily.js` (`buildDaily`, `mirrorChunk`, `pickChunks`). Rezerva za nivo tedna je kar `buildDaily('<ponedeljek>', lib)` z drugim semenom.
> - **Ghost:** `jamar_ghosts (level, user_id, time_ms, data)` s `hub.saveGhost / getGhosts / getGhost`; `data` je `toB64(rep)`, največ 12.000 znakov. Smer je po predponi: `nivo:` manj je
>   bolje, `dnevni:` več je bolje (`time_ms` tam hrani točke). `jamar_save_ghost` pozna samo nivoje iz tabele `jamar_levels` (najkrajši možni čas = `nav.minFrames`),
>   zato nivoji skupnosti rabijo svojo tabelo ali vejo v funkciji. `makeGhost(rep, L, { who, name, color, look })`, hkrati tečejo 3 brez težav.
> - **`jamar.sql` že obstaja** in je pognan (migraciji `jamar_ghosts`, `jamar_shop_items`): dopolni ga, ne ustvarjaj ga znova.
> - **Poštenost:** nadgradnje menjalca (`up`) in 2. krog (`round`) sta v posnetku; objava in dirka morata zahtevati `!up && round !== 2` (glej `asGhost`).
> - **Trajanje:** `fairness` za vodne nivoje traja dlje (3-2 ima 1102 vozlišč), zato v urejevalniku res v workerju in z zamikom. Testi Jamarja trajajo v Node približno 2 min.
> - **Preizkus v brskalniku:** v skritem oknu `requestAnimationFrame` stoji; nadomesti ga z ročnim korakom in pošiljaj `keydown`/`keyup` iz mask rešitve.
> - **Ni narejeno v 86:** lestvica in ghosti za 2. krog, predvajanje celotne Poti z lestvice (samo `?replay=zadnji`), ročni preizkus težavnosti s človekom.
>
> Vzor za skupnostne nivoje: `games/motorist/editor*` in `supabase/games/motorist.sql` (`*_custom_levels`,
> `*_custom_plays`, `*_custom_likes`, `*_weekly`); za dirko v živo: `games/kolo/race.js`, `games/motorist/live.js`.

---

## Cilj 3. dela
Igralci sami delajo nivoje in jih delijo, vsak teden je izbran **nivo tedna**, prijatelji pa tekmujejo **v živo** na
istem nivoju (do 10 igralcev, brez trkov). `games.json`: `mode` → `realtime`, `players.max` → 10, oznaka `dirka`.

### 1. Urejevalnik (`games/jamar/editor.html` + moduli v `editor/`)
- **Mreža** v pikslih igre (16×16), povečava (1×–4×), premik s srednjim gumbom / dvema prstoma, vrstice in stolpci
  dodaj/odstrani na robu. Velikost do 400 × 60 ploščic.
- **Paleta:** ploščice po temah (gozd, jame, led, vulkan — tema nivoja določa ozadje, glasbo in videz ploščic),
  entitete (sovražniki, hrana, bonusi, črke, lijane, premične/padajoče/krhke ploščadi, razbijne skale, lažne stene,
  kontrolne točke, začetek, izhod, `mount`, šef — en na nivo, samo v areni z ustrezno velikostjo). Parametri entitete
  v stranskem oknu (smer, pot premične ploščadi z vlečenjem, perioda, zamik).
- **Orodja:** čopič, pravokotnik, polnjenje, izbor + premik/kopiraj/prilepi, pipeta, razveljavi/ponovi (≥ 100
  korakov), samodejni robovi ploščic (trava na vrhu, robovi skal — »autotile«).
- **Preizkus takoj** (tipka T / gumb ▶): igraj od začetka ali od kazalca, nazaj v urejevalnik na istem mestu.
- **Sprotno preverjanje** (iz `tools/jamar-levels.mjs`, isti modul v brskalniku): manjka začetek/izhod, nedosegljiv
  izhod ali hrana, kvota večja od dosegljive hrane / 1,4, entiteta v steni, šef brez arene. Napake označene na mreži.
  **Kvota** se predlaga samodejno (≈ 70 % dosegljive hrane), avtor jo lahko zniža ali zviša v mejah.
- **Telefon:** urejevalnik deluje v pokrajinski postavitvi (paleta v predalu, velika orodja), a je namenjen predvsem
  namizju — na portretnem telefonu prijazno sporočilo in le »Igraj nivoje skupnosti«.
- Shranjevanje osnutkov lokalno **in** online (`hub.writeSave`, ključ `osnutki`, do 10 osnutkov; pravilo napredka).

### 2. Objava, deljenje, nivoji skupnosti
- **Objava zahteva dokaz:** avtor mora nivo končati s polno kvoto; **posnetek vnosov** zmage se shrani z nivojem in se
  ob objavi preveri v simulaciji (v brskalniku; strežnik preveri velikost in format). Brez nadgradenj menjalca.
- **Deljenje prek URL-ja** (`?nivo=<stisnjena koda>`, deflate + base64url; nivo do ~6 kB) — deluje tudi offline brez
  objave.
- **Supabase** (`supabase/games/jamar.sql`, idempotentno, RLS, predpona `jamar_`): `jamar_custom_levels` (avtor,
  ime, tema, podatki, posnetek avtorja, čas avtorja, ustvarjeno, skrit), `jamar_custom_plays` (najboljši čas in
  točke po igralcu, ghost), `jamar_custom_likes` (všeček na igralca). RPC-ji za objavo (omejitev: 5 na dan na
  avtorja, največja velikost), igranje, všeček, prijavo neprimernega imena (skrije po 3 prijavah). Avtor lahko svoj
  nivo izbriše. Če imaš Supabase MCP orodja, poženi kot migracijo in preveri `get_advisors`; sicer zapiši v `PROGRESS.md`.
- **Brskalnik nivojev:** zavihki Novi / Najbolj všečni / Prijatelji / Moji; kartica z imenom, avtorjem (`ui.who`),
  temo, majhno sličico (izris mreže v canvas), številom igranj in všečkov, časom avtorja. Lestvica po nivoju z ghosti.
- Offline: lokalni adapter hrani objavljene nivoje v `localStorage` (enako kot pri Motoristu).

### 3. Nivo tedna
- Vsak ponedeljek (Europe/Ljubljana) se deterministično izbere najbolj všečen nivo prejšnjega tedna med tistimi z
  vsaj 3 igralci (RPC ali pogled po vzoru `motorist_weekly`; rezerva: izbor iz uradnih kosov). Lastna lestvica,
  naloga v `games.json` (w »Končaj nivo tedna v Jamarju«), dosežek `nivo-tedna` za avtorja izbranega nivoja.

### 4. Dirka v živo (do 10)
- Host v lobbyju (`ui.lobby`) izbere nivo (uradni, dnevni, nivo tedna, skupnosti ali iz URL-ja) in način:
  - **Dirka:** prvi skozi izhod s polno kvoto zmaga; ostali imajo 30 s, da končajo; vrstni red po času.
  - **Lov na hrano:** 3 minute, kdo nabere največ hrane (kvota ni pomembna, izhod je zaprt); hrana in sovražniki so
    **ločeni za vsakega igralca** (vsak v svoji simulaciji), zato ni kraje — tekmuješ v učinkovitosti.
- **Vsak igra v svoji simulaciji** (isti nivo, deterministično), drugi so vidni kot prosojni Jamarji z imenom in
  kozmetiko, **brez trkov**. Vsak pošilja položaj, sličico animacije, smer, hrano, srčke in fazo prek `room.send`
  ~10–15 Hz; prejemnik interpolira z zakasnitvijo ~100 ms. Host vodi odštevanje (`ui.countdown`), časovnik in
  razvrstitev; ob **prenosu hosta** (`hostChanged`) nov host nadaljuje iz zadnjega stanja; osvežitev igralca →
  ponovna pridružitev, nadaljuje kot opazovalec do naslednje dirke.
- **Brez nadgradenj** (vsi enako). Smrt = vrnitev na kontrolno točko (+3 s kazni), brez izgube življenj.
- Trak napredka nad poljem (položaji vseh na osi nivoja, ime vodilnega), na koncu `ui.results` z `ui.who`.
- **TV način** (`?tv=1`): host na TV-ju vidi pregled nivoja (pomanjšan) z vsemi igralci, lestvico v živo in ponovitev
  zmagovalčevega teka; igralci igrajo na telefonih (pokrajinsko).
- `hub.reportGame({ won, players, score })` za vsakega igralca enkrat; dosežka `prvi-v-cilju` (zmagaj dirko s vsaj
  3 igralci) in `najvecji-lovec` (zmagaj Lov na hrano); `hub.reportEvent('jamar:race-win')`; XP +20 za zmago.

### Kenney asseti
**Kenney: ne** — urejevalnik uporablja ploščice in sprite-e igre; zvok klika v urejevalniku lahko iz Interface Sounds,
če ga igra že uporablja. Novih zipov ni treba prenesti.

### Testi (razširi `tests/jamar.js`)
- Urejevalnik (čisti moduli): autotile, polnjenje, razveljavi/ponovi, serializacija nivoja ↔ URL koda (krožno),
  meja velikosti, predlog kvote.
- Preverjanje objave: veljaven posnetek sprejet, ponarejen (drug nivo, prekratek, brez kvote) zavrnjen.
- Dirka: razvrstitev, kazen ob smrti, konec po 30 s, Lov na hrano štetje; interpolacija (čisti modul); prenos hosta
  (simulirano s stanjem).
- SQL (če imaš MCP): RLS — tuj nivo ne moreš spremeniti ali izbrisati, omejitev objav na dan.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija za to igro: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja.
2. `shared/README.md` (sobe, `room.send`, prenos hosta, ghosti) in `games/jamar/README.md`.
3. `games/motorist/` (urejevalnik, skupnostne proge, proga tedna, dirka v živo) in `supabase/games/motorist.sql`;
   `games/kolo/race.js`.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri, urejevalniku in na dashboardu.
3. `node tests/run-node.mjs`, `node tools/jamar-levels.mjs --check` in `tests.html` uspešni.
4. Naredi nivo v urejevalniku, ga preizkusi, objavi (z dokazom), deli prek URL-ja in odpri v drugem zavihku; všeček,
   lestvica, ghost. Nivo tedna (simuliraj z debug datumom).
5. Dirka in Lov na hrano z `?offline=1` v **3 zavihkih** (ločena okna): ustvari sobo, pridruži se s kodo in prek
   `?room=`, odigraj do konca, odhod hosta sredi dirke, osvežitev igralca; TV način.
6. Izgled na **telefonu (812×375 pokrajinsko, 375×812 portret)** in **namizju**: posnemi zaslone, sam jih preglej in
   popravi.
7. Posodobi `games.json` (`realtime`, do 10, oznaka `dirka`, naloge), `games/jamar/README.md`, korenski `README.md`,
   `PROGRESS.md` in **stanje prompta**: vrstica na vrhu → ✅ s commitom, `prompts/README.md` (tabela in »Kaj lahko
   poženem zdaj«), oznaka pri točki 60 v `PREDLOGI-IGER.md` (✅, če sta 85 in 86 narejena).
8. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati in urejati, kaj moram narediti v Supabaseu (če kaj)
in kaj ni bilo preverjeno.
