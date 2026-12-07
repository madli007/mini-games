# Prompt za AI agenta: Herodle — dnevna načina Opis in Silhueta 💬👤

> **Stanje:** ✅ narejeno — commit `0ec2a78` (7. 12. 2026). Prvi del točke 69 v `PREDLOGI-IGER.md`; drugi del je prompt 68.

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/67-herodle-opis-silhueta.md in ga v celoti izvedi.«**
>
> Ozadje: Herodle ima ~254 likov (`heroes.js`), namige (`hints.js`: emoji, paleta, simbol, dosje, dejstva), dnevne načine
> Klasika (3 bazeni), Emoji, Kostum, Dosje (vsi z **likom dneva**) in Skupine (uganka dneva), arhiv, vadbo, Herodex,
> statistiko dneva, težavnost tedna, popolni in super dan. Ta prompt doda **dva nova načina z likom dneva**:
> - **Opis 💬** — en kratek prizor ali lastnost lika v enem stavku na korak, od splošnega do konkretnega;
> - **Silhueta 👤** — preprosta SVG oblika lika, sestavljena iz podatkov; vsak napačen poskus doda podrobnost.
>
> Načina Vsiljivec in Časovni trak ter »ultra dan« doda prompt 68.
>
> **Obstoječi načini se ne spremenijo**: liki dneva (online in offline, tudi pretekli dnevi), lestvice, nizi, popolni dan,
> super dan in vsi testi ostanejo veljavni. Neuradna fan igra: **nobenih uradnih slik, logotipov ali pravih citatov**.

---

## Kaj se spremeni pri vnosu igre
- Kratek opis v `games.json` omeni opis in silhueto (do 160 znakov).
- Novi dosežki in naloge (spodaj), lestvici obeh načinov.

---

## 1. Način Opis 💬 (`opis`)

- Igralec vidi prvi stavek; ugiba lik prek obstoječega iskalnega polja (`search.js`). Vsak **napačen** poskus razkrije
  naslednji stavek. Pravila kot Dosje (ogrodje `modes/hintmode.js`): `min(5, 1 + w)` vidnih stavkov; po **5 napačnih**
  se opis zapre (ni rešeno). Rezultat = število poskusov (lestvica `asc`).
- **Razlika od Dosjeja (obvezna, da način ni podvojen):** Dosje našteva **dejstva** (desetletje, moči, simbol). Opis
  pa so **prizori in navade** izpod pripovedi, z našimi besedami, brez imen, krajev z imeni, letnic in naštevanja moči:
  - 1: razpoloženje ali značaj (»Najraje dela sam in ponoči.«),
  - 2: vsakdanja navada ali odnos (»Za zajtrk ne zamudi prepira s sostanovalcem.«),
  - 3: znan trenutek iz zgodbe, opisan posredno,
  - 4: prizor, ki ga oboževalec takoj prepozna, a brez rekvizita z imenom,
  - 5: najbolj prepoznaven prizor ali značilna kretnja.
- Podatki: v **novi datoteki `descriptions.js`** (ne v `hints.js`, da ostane ta modul enak): `DESCRIPTIONS[id] =
  { lines: [5 stavkov], unsure: [] }` za **vse** like. Stavek ≤ 90 znakov. Kjer nisi prepričan, preveri z WebSearch,
  sicer stavek zamenjaj z bolj splošnim ali ga označi v `unsure` (lik z dvomljivim stavkom 4 ali 5 ne pride v bazen načina).
- Testi: vsi liki imajo 5 stavkov; noben ne vsebuje imena, aliasa, alter ega, imena ekipe ali `home`; brez letnic (številk
  ≥ 1900); noben stavek ni enak ali preveč podoben stavku iz `dossier` istega lika (npr. Jaccard besed > 0,5 → napaka);
  brez narekovajev (pravi citati niso dovoljeni).

## 2. Način Silhueta 👤 (`silhueta`)

- SVG lik, **sestavljen iz podatkov** (ne slika): telo + deli. Stopnje po napačnih poskusih `w`:
  - `w = 0`: črna silhueta (obris telesa, glava/pokrivalo, ogrinjalo, krila, rep, orožje ali rekvizit),
  - `w ≥ 2`: barve kostuma iz `palette` (glavna površina, drugotne barve na rokah/pasu/škornjih),
  - `w ≥ 4`: simbol (iz `hints.symbol`, kot preprosta oblika ali kratka oznaka v krogu na prsih),
  - `w ≥ 6`: univerzum in glavna ekipa kot besedilo. Neomejeno poskusov, »Predam se«; rezultat = poskusi (`asc`).
- Podatki: **nova datoteka `silhouettes.js`**, `SIL[id] = { build, head, cape, wings, tail, prop, hair, extras, unsure }`
  z omejenimi vrednostmi (npr. `build`: `slim | normal | bulky | giant | small`; `head`: `bare | mask | cowl-ears | horns |
  helmet | helmet-fin | hood | crown | bucket`; `cape`: `none | short | long | tattered`; `wings`: `none | feathered | bat |
  mech`; `prop`: `none | shield | hammer | bow | sword | claws | staff | gun | whip | trident | lasso`; `hair`: `none | short |
  long | wild | flame`; `extras`: največ 3 iz seznama, npr. `antennae, glowing-eyes, jetpack, cloak-collar, belt-pouches`).
  Seznami vrednosti v `logic.js` (kot ostali atributi), izris v `silhouette-svg.js` (čista funkcija `svgFor(sil, palette,
  stage)` → niz SVG, deterministično, `viewBox` 0 0 200 300, brez zunanjih slik, `aria-label` brez imena).
- **Prepoznavnost:** veliko likov je »navaden človek v obleki« in bi bili enaki. Izračunaj podpis oblike (vse vrednosti
  brez barv) in **v bazen načina vzemi samo like, katerih podpis je edinstven ali deljen z največ 2 drugima likoma**
  (`silhouettePool`); preostale označi v Herodexu le kot »brez silhuete«. Na koncu izpiši, koliko likov je v bazenu
  (cilj ≥ 80; če jih je manj, dodaj podrobnosti v `extras` pri likih, kjer je to res značilno).
- Kakovost izrisa je pomembna: posnemi zaslone 10 različnih likov na vseh stopnjah, sam preglej, ali so oblike
  razločne in »simpatične« (enoten preprost stil, zaobljeni robovi, rahla senca), in popravi. Ne posnemaj uradne podobe;
  stil naj bo »piktogram«.
- Testi: vsak lik ima vnos z veljavnimi vrednostmi; `svgFor` je deterministična in na stopnji 0 ne vsebuje nobene barve
  iz palete; bazen ≥ 80 likov in nobena dva lika v bazenu z enakim podpisom ne presežeta meje.

## 3. Lik dneva, zaščita, razpored

- Oba načina imata **svoj lik dneva**: id-ja dodaj v `HINT_MODE_IDS`/`ALL_MODE_IDS`, v `FILL_ORDER` **na konec**
  (`…, 'dosje', 'opis', 'silhueta'`), v SQL `check (mode in …)`, `herodle_guard`, `herodle_fill` in `herodle_hints_for`.
  Bazen Opisa = Mešano brez likov z `unsure` v stavkih 4–5; bazen Silhuete = `silhouettePool`. Težavnost tedna velja.
- **Razpored obstoječih načinov se ne sme spremeniti:** offline V1 in V2 za `klasika*`, `emoji`, `kostum`, `dosje` ostaneta
  identična (pred spremembo posnemi fiksturo vseh likov dneva od `EPOCH` do +60 dni in jo primerjaj v testu). Novi načina
  se ne pojavita pred dnevom izvedbe (`MODES_V3_FROM` = jutri; za pretekle dni v arhivu ju ni).
- Online: stavke in podatke silhuete generira `tools/herodle-sql.mjs` v `herodle_hints` (novi stolpci ali `jsonb`),
  `herodle_check`/`herodle_hint` vrneta le dovoljene stavke oz. **že sestavljen opis silhuete za trenutno stopnjo**
  (ne celotnega vnosa). Online adapter pred rešitvijo ne uvozi `descriptions.js` in `silhouettes.js` (dinamičen uvoz za
  kartico, arhiv, vadbo, offline). Pravila stopenj so v `logic.js` **in** v SQL — pri spremembi popravi obe (test enakosti
  prek fiksture kot pri primerjavi).
- Pri `herodle_fill` se izbrišejo in znova napolnijo le prihodnji dnevi (kot zdaj); preveri, da so pretekli in današnji
  liki obstoječih načinov nespremenjeni.

## 4. Zavihki, deljenje, arhiv, vadba, Herodex

- **Zavihki:** po promptih 67 in 68 bo načinov 9. Že zdaj uredi vrstico zavihkov v **dve skupini**: »Ugani lik«
  (Klasika, Emoji, Kostum, Dosje, Opis, Silhueta) in »Uganke« (Skupine; prompt 68 doda še dve). Na telefonu (375 px) brez
  vodoravnega drsenja in brez prelomov sredi ikone; kljukica rešenega ostane. `?nacin=opis` odpre način neposredno.
- Deljenje brez imen: `Herodle #170 🌶️ · 💬 Opis 3/5` + vrstica (⬛ napačno, 🟩 rešeno); `👤 Silhueta 4` + vrstica s
  stopnjami (⬛ obris, 🎨 barve, 🔣 simbol). Oba v *Deli vse današnje*.
- **Popolni in super dan se ne spremenita** (definicijo »ultra dneva« doda prompt 68).
- Arhiv 📅 (od dneva izvedbe naprej) in vadba ♾️ podpirata oba načina; Herodex: rešen lik se zabeleži kot pri ostalih
  načinih (🥇 = v največ 3 poskusih). Kartica »Dosje razkrit« pokaže tudi končno silhueto (stopnja 4).
- Statistika dneva in »Prijatelji danes« delujeta tudi za nova načina.

## 5. Dosežki, XP, naloge

- Dosežki:
  - `prvi-stavek`: Bralec misli — reši Opis po prvem stavku
  - `senca`: Lovec na sence — reši Silhueto, ko je še črna (`w = 0`)
  - `oba-pogleda`: Pogled in beseda — isti dan reši Opis in Silhueto v največ 3 poskusih
- XP kot pri Dosjeju (preveri `logic.js`), +5 na težak dan.
- Naloge (najprej preveri `shared/quests.js`, polje `from` = dan izvedbe):
  - `m` »Reši Opis ali Silhueto v Herodlu« → `herodle:new-mode`, target 1
  - `w` »Reši Silhueto Herodla 3 dni ta teden« → `herodle:silhouette`, target 3

### Prioritete, če zmanjkuje časa
Fikstura razporeda + test → Opis (podatki za vse like, testi, način offline) → Silhueta (podatki, izris, bazen) → online
zaščita in razpored → zavihki v dveh skupinah → deljenje → arhiv, vadba, Herodex → dosežki in naloge. Kar ne gre, zapiši v
`PROGRESS.md` pod »Ni narejeno«.

## Kenney asseti
Kenney: ne, ker so silhuete sestavljene iz podatkov v kodi (SVG), drugih slik način ne uporablja.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija za ta prompt: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja.
2. `shared/README.md` — API (`hub`, `ui`).
3. `games/herodle/README.md` (vmesnik načina, zaščita namigov, razpored z različicami, arhiv) in kodo (`main.js`, `daily.js`,
   `logic.js`, `modes/hintmode.js`, `modes/dosje.js`, `modes/kostum.js`, `share.js`, `practice.js`, `herodex.js`,
   `supabase/games/herodle.sql`, `tools/herodle-sql.mjs`).
4. `prompts/14-herodle-nacini.md`, `41-herodle-liki.md`, `42-herodle-zbirka.md`, `43-herodle-skupine.md`.

### Tehnično
- Vse v `games/herodle/` (`modes/opis.js`, `modes/silhueta.js`, `descriptions.js`, `silhouettes.js`, `silhouette-svg.js`),
  **brez build koraka**, ES moduli, relativne poti, besedila v slovenščini. Uporabi obstoječe komponente (iskalno polje,
  žeton, kartica, komentator, zvok, deljenje, teme iz 42, `prefers-reduced-motion`); ne podvajaj.
- Po vsaki uganki `hub.reportGame({ won, players: 1, score, daily })` (`daily: false` za arhiv in vadbo); dogodki s
  `hub.reportEvent('herodle:<ime>', vrednost)`. Napredek (stanje dneva, zgodovina) se sinhronizira kot pri ostalih načinih.
- SQL v `supabase/games/herodle.sql` (+ generirana `herodle-hints.sql`), idempotentno, RLS, predpona `herodle_`. Če imaš
  Supabase MCP orodja, poženi kot migracijo, uvozi podatke, napolni prihodnje dni in preveri `get_advisors` (security +
  performance); sicer napiši v `PROGRESS.md`, kaj mora uporabnik pognati.
- Testi v `tests/tests.js` (lahko nova `tests/herodle6.js`): vse zgoraj + razpored obstoječih načinov nespremenjen,
  stopnje JS = SQL, deljenje brez imen, arhiv ne vpliva na niz. **Vsi obstoječi testi ostanejo zeleni.**

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni.
4. Offline (`?offline=1`): reši Opis po 1. in po 4. stavku, izgubi po 5 napakah (drug dan prek `?date=`), Silhueto na vseh
   stopnjah, osveži sredi uganke (stopnja ostane), »Predam se«; ostali načini kažejo iste like kot pred spremembo.
5. S Supabaseom: v zavihku Network preveri, da pred rešitvijo noben odgovor ne vsebuje imena lika, celotnega opisa ali
   celotnega vnosa silhuete; tabele z namigi tujemu igralcu niso berljive.
6. Izgled na **telefonu (375×812)** in **namizju**, vse teme iz 42; zavihki v dveh skupinah. Posnemi zaslone, sam jih
   preglej in popravi, kar je neurejeno.
7. Posodobi `games.json` (opis, dosežki, naloge, lestvici; test sheme uspe), `PROGRESS.md`, `games/herodle/README.md`
   (načina, podatki, bazen silhuete, zaščita, razpored V3) in `../herodle.md`.
8. Testne profile in vrstice v produkcijski bazi na koncu **izbriši** (podatke in razpored pusti).
9. Stanje tega prompta v `prompts/README.md` (tudi »Kaj lahko poženem zdaj«: odklene 68), na vrhu prompta in v
   `PREDLOGI-IGER.md` (točka 69).
10. **Commit** na `main` z opisnim sporočilom. Ne pushaj. Po koncu ustavi strežnik in zapri zavihke.

V končnem odgovoru kratko povzemi: kaj je narejeno, koliko likov je v bazenu Silhuete, kaj moram narediti v Supabaseu,
kateri stavki ali silhuete čakajo na preverjanje (`unsure`) in kaj ni bilo preverjeno.
