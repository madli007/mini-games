# Prompt za AI agenta: Jamar — Ledena doba, Vulkan, Požeruhov brlog, menjalec, dnevni nivo, ghosti prijateljev (2. del)

> **Stanje:** ✅ narejeno (19. 12. 2026, commit `f9c6d9f`)

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/86-jamar-svetova.md in ga v celoti izvedi.«**
>
> Ozadje: 1. del (prompt 85) je naredil `games/jamar/`: motor ploščic (`engine/`), gibanje s kijem, hrano in kvoto,
> skrivnosti, črke J-A-M-A-R, sklopa Pravi gozd in Mračne jame (6 nivojev, šefa Rilec in Godrnjač), bonus sobo,
> Pot, izbiro nivoja z lastnim ghostom, vadbo, posnetek vnosov, skriptne rešitve, `tools/jamar-levels.mjs`, FM zvok
> (`shared/retro/fm.js`), napredek online. **Preberi `games/jamar/README.md` in spoznanja, ki jih je 1. del zapisal
> spodaj** (dejanska imena modulov, format nivoja, maska vnosov, vrednosti gibanja) — imajo prednost pred predlogi v
> tem promptu.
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
> - **Za ta del:** `cloud.js` že hrani zalogo `jamar:zaloga` `{ in, out }` (menjalec poveča `out`), ghosti so v slotih `duhovi1`, `duhovi2` (`ghostRules(svet)` → dodaj
>   `duhovi3–5`, ključe dovoli `/^\d-\d$/`). Teme ploščic so v `tilesets.js` (`themeOf`), teme glasbe v `audio.js` (`SONGS`). Zgodba je v `overlay.js` (`STORY`); `konec` zdaj
>   pravi »Nadaljevanje sledi« in ga zamenja finale. Dosežek `100` velja za nivoje 1. dela.
> - **Ni narejeno v 1. delu:** klanci in led v `engine/`, voda kot plavalni prostor (zdaj je smrt), avtoscroll, entiteta `mount`. Igre ni v adventnem koledarju
>   (`LATE` v `tests/advent.js`), zato je brez `"daily"`; dnevni nivo je delo tega prompta.
> - **Občutek skoka in težavnost** je uglasil bot in meritve, ne človek: pred novimi nivoji vprašaj uporabnika za odziv na 1. del.

---

## Cilj 2. dela
Dokončati zgodbo (Jamar vrne vaško shrambo), dodati dve novi deželi z novimi mehanikami, **vaškega menjalca**
(zaloga hrane → nadgradnje), **dnevni nivo** iz knjižnice kosov, **ghoste prijateljev**, 2. krog in kozmetiko v
trgovini huba. Igra ostane `single` (dirka v živo je v promptu 87).

### 1. Sklop 3: Ledena doba (3 nivoji, šef **Sablozob**)
- **Nove ploščice in mehanike** (v `engine/`, splošno): **led** (nizko trenje: dolg zalet in drsenje; skok z ledu
  enak), **klanci 45°** in **1:2** (gor počasneje, dol hitreje; drsenje po ledenem klancu navzdol), **sneženi zamet**
  (počasnejša hoja, skok nižji), **ledene sveče** (s stropa, tresenje pred padcem, razbiješ jih s kijem — postanejo
  ploščad za kratek čas), **zamrznjena voda** (udarec navzdol naredi luknjo → podvodni del s **sapo**: merilec zraka,
  mehurčki iz razpok ga napolnijo).
- **Sovražniki:** **Kosmatinček** (mlad mamut, ki s trobcem vrže snežno kepo v loku; 2 udarca), **Pingvinski
  kuščar** (drsi po trebuhu po ledu, hitro), **Ledeni volk** (preži za snegom, skoči, ko si blizu), **Snežni
  netopir**. Vedenja v `enemies.js`, deterministično.
- **Nivoji:** **3-1 Zasneženi gozd** (zameti, prvi led, kosmatinčki), **3-2 Zamrznjeno jezero** (led, luknje v ledu,
  podvodni del s sapo), **3-3 Ledeniška razpoka** (navpičen spust v razpoko, ledene sveče, drsni klanci, na dnu
  arena **Sablozob**).
- **Sablozob** (sabljezobi mačkon): skače med policami arene, napade s skokom (senca, kam bo pristal), ko pristane na
  ledu, zdrsne in je ranljiv. Druga faza: s tačko lomi ledene sveče, ki padajo v vrsti. 8 udarcev.

### 2. Sklop 4: Vulkan (3 nivoji, šef **Ognjerog**)
- **Mehanike:** **lava** (smrt; mehurčki opozorijo na izbruh), **ognjeni gejzirji** (periodični stolpci), **krhke
  ploščadi** (razpadejo 0,5 s po dotiku), **plavajoče kamnite ploščadi na lavi** (tonejo, dokler stojiš na njih),
  **dvigajoča se lava** (navpičen beg — kamera se pomika sama, mehka meja spodaj), **dežni pepel** (padajoči
  žareči kamni s senco).
- **Leteči odsek:** v 4-2 Jamar zajaše prijaznega **pterozavra** (mehanika »jahanja«: avtomatsko drsenje v desno,
  igralec vodi gor/dol, udarec s kijem spredaj; padec = izguba srčka in vrnitev na kontrolno točko). Splošno kot
  `mount` entiteta, da jo lahko uporabi urejevalnik (prompt 87).
- **Sovražniki:** **Žerjavček** (ognjeni kuščar, pljune kroglico ognja), **Kamenjak** (kamnit hrošč: od zgoraj ga
  udarec navzdol omami, sicer neranljiv), **Plamenjak** (leteč, kroži okoli gejzirjev), **Lavni skakač** (skoči iz
  lave v loku, kot ribe v 1-2).
- **Nivoji:** **4-1 Pobočje vulkana** (pepel, krhke ploščadi, gejzirji), **4-2 Nebo nad kraterjem** (leteči odsek na
  pterozavru + kratek peš del), **4-3 V osrčju** (dvigajoča se lava, plavajoče ploščadi, na koncu arena **Ognjerog**).
- **Ognjerog** (velik dinozaver s tremi rogovi in ognjenim hrbtom): zaleti se in z rogovi zatakne v steno (ranljiv
  rep), stopi na tla → val lave čez polovico arene (skoči), v tretji fazi bruha ognjene krogle v loku. 8 udarcev.

### 3. Sklop 5: Požeruhov brlog (1 nivo + finale) in konec zgodbe
- **5-1 Požeruhov brlog** — mešanica vseh mehanik (krajši, težji), na poti zadnja bonus soba s skrivnim vhodom.
- **Finale: Požeruh** (velikanski plenilski dinozaver, izmišljen, z vrečo iz kož, polno hrane iz vaške shrambe):
  več faz čez dva zaslona — (1) lovi Jamarja čez brlog (beg, avtoscroll), (2) arena: udarci v tla (padajoče skale),
  ugriz z opozorilom, ranljiv, ko se zatakne z gobcem v skalo, (3) zadnja faza: na stropu visijo skale, s kijem jih
  zbiješ nanj. Po zmagi se vreča raztrga in iz nje dežuje hrana (končno seštevanje).
- **Konec:** sekvenca v slogu starih iger — Jamar se vrne v Kamnišče z vozičkom hrane, vas praznuje, Kremen se
  pripelje na enokolesu, sneg začne padati. Odjavna špica (lastni napisi: »Hvala za igranje«, ime igre). Nato
  **2. krog** (»DRUGI LOV«).
- **2. krog:** vsi nivoji znova, več sovražnikov (dodatne entitete z oznako `round2` v JSON), krajši časi, šefi z več
  energije in hitrejšimi fazami; točke ×1,5. Lestvica `pot` vključuje krog.

### 4. Vaški menjalec (zaloga → nadgradnje)
- Med sklopi (in iz menija) obišče Jamar **menjalca v Kamnišču**: zaloga hrane (presežek nad kvoto, že shranjen v
  napredku iz 1. dela) je valuta. Cene v `balance.js`, uravnotežene tako, da ena dobra Pot da ~polovico nadgradenj.
- **Trajne nadgradnje** (v napredku online, vidne na Jamarju): **4. srček**, **težji kij** (+1 škoda za šefe,
  ne za navadne sovražnike), **večja malha** (hrana izgine po 9 s namesto 6), **daljši zamah**, **tesnejša sapa**
  (podvodni del), **začetna vreča kamenčkov** (3 kamenčki na začetku nivoja).
- **Pravila poštenosti:** lestvice nivojev (čas) in dnevni nivo tečejo **brez nadgradenj** (vsi enako; v meniju napis
  »Brez nadgradenj — enako za vse«). Nadgradnje veljajo v Poti, vadbi in izbiri nivoja (ločena oznaka pri rezultatu).
- Menjalec je lik v retro slogu (sprite + kratek dialog). **Brez povezave s kovanci huba** (zaloga ni kovanec).

### 5. Dnevni nivo iz kosov
- **Knjižnica kosov** `games/jamar/chunks/*.json`: kratki ročno narejeni odseki (~20–40 ploščic široko) v formatu
  nivoja z `entry`/`exit` (višina tal in vrsta stika), `theme` (gozd/jame/led/vulkan), `difficulty` (1–5), `food`
  (hrana v kosu) in mehanike, ki jih uporablja. Vsaj **40 kosov** (10 na temo); nekatere izreži iz obstoječih nivojev.
- **Generator** `daily.js`: seme `hub.dailySeed()` → tema iz seeda, 8–10 kosov z naraščajočo težavnostjo, stiki se
  morajo ujemati (`exit` ↔ `entry`, sicer vmesni »most«), kvota = ~70 % hrane v nivoju, kontrolne točke na vsake
  3 kose, na koncu majhna arena z enim od šefov na nižji težavnosti ali »zadnji vzpon«. Enak za vse.
- **Šteje prvi poskus** (shranjen prek `hub.writeSave`, velja na vseh napravah); nadaljnji so vadba. Rezultat: točke
  (pri enakih krajši čas). Lestvica dnevnega nivoja; `hub.reportGame({ daily: true, … })`.
- **Preverjanje:** `tools/jamar-levels.mjs --daily 300` sestavi 300 dnevnih nivojev in na vsakem požene `--check`
  (dosegljivost, 1,4 × kvota); **bot** (iskanje naprej po vnosih na kosih, podobno kot `games/kolo/bot.js`) konča
  vsaj 90 % od 100 semen brez nesmrtnosti — izmerjene številke zapiši v README.
- Dodaj oznako `daily` v `games.json`.

### 6. Ghosti prijateljev
- Najboljši tek po nivoju (čas s polno kvoto, brez nadgradenj) in dnevni tek se objavi prek `hub.saveGhost({ level:
  'nivo:<id>' | 'dnevni:<datum>', timeMs, data })` (nivo `asc`, dnevni točke `desc` — smer po predponi kot v
  `supabase/games/kolo.sql`). Nov `supabase/games/jamar.sql` (kopija `kolo.sql` z zamenjano predpono: `jamar_ghosts`,
  RPC `jamar_save_ghost` z zavrnitvijo nemogočih časov in prevelikih podatkov). Če imaš Supabase MCP orodja, ga poženi
  kot migracijo in preveri `get_advisors` (security + performance); sicer zapiši v `PROGRESS.md`, kaj mora uporabnik
  pognati. Offline: lokalni adapter.
- V izbiri nivoja izbereš do **3 ghoste**: svoj, najboljši prijatelj, igralec z lestvice — vsak v svoji barvi z imenom,
  prosojen, brez trkov; ob cilju primerjava časov.
- Na lestvici nivoja klik na vrstico (`onRow`) **predvaja posnetek** (retro predvajalnik: premor, ×2, preskok).

### 7. Kozmetika v trgovini huba
- Nov vnos za `jamar` v `GAME_SLOTS`, `GAME_NAMES`, `GAME_ICONS` (`shared/cosmetics.js`), npr. sloti **krzno**
  (vsaj 6: rjavo, leopardje, snežno belo, mamutovo, ognjeno, zlato), **kij** (vsaj 5: grčasti, kost, kamniti bat,
  ledeni, obsidian) in **sled** pri skoku (listi, snežinke, iskre). Cene po vzoru `kolo`, katalog uskladi s
  `shop_items` v `schema.sql` (`node tools/shop-sql.mjs`). Opremljeni predmeti so vidni v igri, pri ghostih in v
  posnetkih (`cosmetics.gameItemOf`). Sprite-i z menjavo barv iz palete (brez novih matrik za vsako barvo).

### 8. Hub
- **Dosežki (novi):** `sablozob`, `ognjerog`, `pozeruh` (premagaj Požeruha — shramba vrnjena), `drugi-lov` (končaj
  2. krog), `globoko` (podvodni del brez izgube srčka), `jezdec` (leteči odsek brez poškodbe), `menjalec` (kupi vse
  nadgradnje), `dnevni` (končaj dnevni nivo), `lovec-ghostov` (premagaj ghosta prijatelja na nivoju), `100-vse`
  (vsi nivoji na 100 %).
- **XP:** +60 za Požeruha, +30 za dnevni nivo, +10 za premaganega ghosta prijatelja (največ 3 na dan).
- `hub.reportEvent`: `jamar:world` (končan sklop), `jamar:finale`, `jamar:daily`, `jamar:ghost-beat`; nove naloge v
  `games.json` (npr. m »Končaj dnevni nivo Jamarja«, h »Premagaj Požeruha«).
- Če obstaja adventni koledar / letni povzetek, ki našteva igre, preveri, ali je treba Jamarja dodati (ne obvezno).

### Kenney asseti
**Kenney: ne**, iz istih razlogov kot v 1. delu (pikselni 16-bitni slog iz kode, FM zvok). Če je 1. del vzel zvoke iz
Impact Sounds, za razbijanje ledu uporabi isti paket. Novih zipov ni treba prenesti.

### Grafika z AI
Ne v igri. Če naslovna slika kartice huba (`games/hub/art/`) v 1. delu ni bila narisana, jo naroči zdaj.

### Testi (razširi `tests/jamar.js`)
- Led, klanci, zameti, ledene sveče, sapa pod vodo, lava, krhke in tonoče ploščadi, dvigajoča se lava, jahanje
  (vsak posebej, deterministično).
- Novi sovražniki in šefi (faze, okna ranljivosti, zmaga); Požeruh vse faze; 2. krog (entitete `round2`, točke ×1,5).
- Skriptne rešitve vseh novih nivojev (in 2. kroga vsaj za 3 nivoje) uspejo; `--check` za vse nivoje in kose.
- Menjalec: cene, nakup, zaloga ne gre pod 0, nadgradnje vplivajo le na dovoljene načine; lestvice brez nadgradenj.
- Dnevni generator: determinizem po seedu, stiki kosov, 300 semen `--check`, bot ≥ 90 % od 100 semen.
- Ghost API: kodiranje, velikost, `asc`/`desc` po predponi. Kozmetika: vsi predmeti `jamar` imajo veljaven slot in so
  v SQL bloku.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija za to igro: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja.
2. `shared/README.md` (ghosti, kozmetika, napredek) in `games/jamar/README.md`.
3. `games/kolo/` (2. del: ghosti prijateljev, `supabase/games/kolo.sql`, kozmetika, dnevni generator iz vzorcev, bot).

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri, na dashboardu in v trgovini.
3. `node tests/run-node.mjs`, `node tools/jamar-levels.mjs --check` in `--daily 300`, `tests.html` uspešni.
4. Z `?debug=1` preveri vse nove nivoje in šefe, Požeruha, konec in začetek 2. kroga; menjalca (nakup, prikaz na
   Jamarju); dnevni nivo (prvi poskus šteje, drugi je vadba); ghoste prijateljev z `?offline=1` in dvema identitetama
   (`?igralec=2`); predvajanje z lestvice; kozmetiko iz trgovine v igri.
5. Izgled na **telefonu (375×812 portret in 812×375 pokrajinsko)** in **namizju** (posebej leteči odsek in dvigajoča
   se lava na telefonu): posnemi zaslone, sam jih preglej in popravi.
6. Posodobi `games.json` (opis, oznaka `daily`, naloge), `games/jamar/README.md`, korenski `README.md`, `PROGRESS.md`
   in **stanje prompta**: vrstica na vrhu → ✅ s commitom, `prompts/README.md` (tabela in »Kaj lahko poženem zdaj«),
   oznaka pri točki 60 v `PREDLOGI-IGER.md`.
7. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

### Na koncu: posodobi naslednji prompt
Dopolni **`prompts/87-jamar-urejevalnik-dirka.md`** (pod »Ozadje«): format kosov in generator, `mount`, nove
ploščice in entitete (za paleto urejevalnika), format ghosta, `jamar.sql`, kaj ni bilo narejeno.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati, kaj moram narediti v Supabaseu (če kaj), kaj ni
bilo preverjeno in kaj si dopolnil v promptu 87.
