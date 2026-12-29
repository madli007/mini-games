# Herodle 🦸

Dnevna uganka: ugani skritega junaka ali zlobca (Marvel + DC) po barvnih namigih atributov (Klasika), emojijih,
barvah kostuma ali tajnem dosjeju — ali reši uganko dneva: Skupine 👥, ob nedeljah Mega 🧩, Vsiljivec 🕵️, Časovni trak ⏳.
Neuradna fan igra, ni povezana z Marvel ali DC (brez slik, logotipov, citatov).

Faze: 1. podatki, Klasika (3 bazeni, težki način), bonus, statistika, deljenje, Supabase ·
**2. (narejena)** `prompts/14-herodle-nacini.md` (Emoji, Kostum, Dosje, arhiv, popolni dan) ·
**3. (narejena)** `prompts/15-herodle-dvoboj.md` (dvoboj 👥, TV; glej konec datoteke).
Nadgradnje: **`prompts/41-herodle-liki.md` (narejena:** 254 likov, pravilo `inMcu`, »Debi v MCU«, medij, prepoznavnost,
različice razporeda, težavnost tedna) · **`prompts/42-herodle-zbirka.md` (narejena:** Herodex, vadba, statistika dneva, teme in razkritja v trgovini) · **`prompts/43-herodle-skupine.md` (narejena:** način Skupine 👥, glej konec datoteke) · **`prompts/70-herodle-zgodbe-karte.md` (narejena:** zgodbe ekip, grb, značke, holo karte).

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (46 modulov, 14820 vrstic). Preberi to, nato samo module, ki jih spreminjaš
(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs herodle`.

| Modul | Vrstic | Vloga | Glavni izvozi |
|---|---|---|---|
| `bonus.js` | 192 | bonus krogi po zmagi (3 vprašanja, vsako z enim poskusom) in kartica lika »Dosje razkrit«. | `runBonus`, `bonusSummary`, `heroCard`, `enrichCards` |
| `collection.js` | 547 | čista logika zbirke (Herodex), vadbe in statistike dneva (prompt 42). | `TIER`, `TIER_ICON`, `TIER_LABEL`, `SOURCES`, `SOURCE_LABEL`, `goldLimit` … (+59) |
| `daily.js` | 354 | lik dneva: en vir za vse načine. | `klasikaIds`, `init`, `isSimulated`, `today`, `getToday`, `check` … (+13) |
| `descriptions.js` | 1807 | način Opis 💬 (prompt 67): pet stavkov za vsak lik. | `DESCRIPTIONS` |
| `duel/duel.js` | 514 | dvoboj (prompt 15): soba, runde, prenos hosta, TV pogled. | `createDuel` |
| `duel/logic.js` | 290 | dvoboj (prompt 15), čista logika brez DOM-a in omrežja. | `DUEL_MODES`, `ROUNDS`, `LIMITS`, `DEF_CFG`, `MAX_PLAYERS`, `COUNT_MS` … (+36) |
| `duel/view.js` | 110 | dvoboj: HTML gradniki (brez stanja in omrežja). | `points`, `cfgPanel`, `statusText`, `miniGrid`, `playerCards`, `table` … (+7) |
| `groups-curated.js` | 114 | ročne kategorije za način Skupine 👥 (prompt 43). | `CURATED` |
| `groups-day.js` | 75 | »Prijatelji danes« za Skupine 👥 in Mega 🧩 (prompt 69): kdo je kaj našel, kdo prvi, najtežja skupina dneva. | `fetchGroupsDay`, `hardestHtml`, `renderGroupsDay` |
| `groups.js` | 405 | način Skupine 👥 (prompt 43) in nedeljski Mega 🧩 5×5 (prompt 69): kategorije, generator, pravila, namig, razlaga, deljenje. | `MODE_ID`, `META`, `LIVES`, `GROUP_SIZE`, `GROUP_COUNT`, `MEGA_ID` … (+29) |
| `herodex.js` | 578 | Herodex 📖: zbirka vseh likov (prompt 42). | `collection`, `onChange`, `init`, `pull`, `push`, `scan` … (+10) |
| `heroes.js` | 316 | podatki o likih (1. faza). | `HEROES`, `heroById` |
| `hints.js` | 2076 | namigi za načine Emoji, Kostum in Dosje (2. faza). | `HINTS` |
| `holo.js` | 299 | holo karte (prompt 70). | `CARD_W`, `cardData`, `drawCard`, `loadSilhouette`, `cardBlob`, `shareCard` … (+2) |
| `league-ui.js` | 137 | liga tedna 🏆 (prompt 71), prikaz: gumb z mestom, okno (ta / prejšnji teden), »+8 🏆 v Emoji« po rešitvi, prvak končanega tedna (nagrada enkrat … | `createLeague` |
| `league.js` | 115 | liga tedna 🏆 (prompt 71), logika: točke za mesto v vsaki dnevni lestvici, tedenska lestvica čez vse načine. | `LEAGUE_POINTS`, `LEAGUE_REST`, `LEAGUE_MIN`, `LEAGUE_LIMIT`, `LEAGUE_FROM`, `WIN_COINS` … (+15) |
| `logic.js` | 1358 | čista logika (brez DOM-a), testirana v tests/herodle.js. | `EPOCH`, `UNIVERSES`, `TEAMS`, `SPECIES`, `ORIGINS`, `GENDERS` … (+148) |
| `main.js` | 775 | zagon, zavihki načinov, statistika, nastavitve, pomoč, »Prijatelji danes«, arhiv, popolni dan. | `ACH` |
| `modes/dosje.js` | 33 | način Dosje 🗂️: tajni dosje s 6 namigi od splošnega do konkretnega. | — |
| `modes/emoji.js` | 26 | način Emoji 😶‍🌫️: lik opisan s 5 emojiji. | — |
| `modes/groupsmode.js` | 457 | skupno ogrodje Skupin 👥 (4×4, prompt 43) in Mega 🧩 (5×5 ob nedeljah, prompt 69); oblika iz groups.FORMATS. | `createGroupsMode` |
| `modes/hintmode.js` | 375 | skupno ogrodje načinov z namigi (Emoji, Kostum, Dosje). | `attemptsOf`, `createHintMode`, `triesCounter` |
| `modes/klasika.js` | 437 | način Klasika 🧩 (ugibanje po atributih, 3 bazeni). | `id`, `label`, `icon`, `pools`, `isDone`, `isSolved` … (+4) |
| `modes/kostum.js` | 42 | način Kostum 🎨: barvna paleta kostuma kot abstraktni trakovi (naše barve, ne slika). | — |
| `modes/opis.js` | 33 | način Opis 💬 (prompt 67): lik opisan s petimi kratkimi prizori in navadami (descriptions.js), od splošnega do konkretnega. | — |
| `modes/puzzle-end.js` | 72 | skupni deli ugank dneva Vsiljivec in Trak (prompt 68): statusna vrstica, začetna kartica, končna kartica z gumbi, klik na lik → »Dosje razkrit«. | `esc`, `statusHtml`, `startHtml`, `nameBtn`, `onCardClick`, `renderEnd` |
| `modes/silhueta.js` | 56 | način Silhueta 👤 (prompt 67): preprost SVG lik, sestavljen iz podatkov (silhouettes.js + paleta in simbol iz hints.js; izris silhouette-svg.js). | — |
| `modes/skupine-mega.js` | 8 | nedeljski Mega izziv 🧩 (prompt 69): 25 likov v 5 skupin po 5, 5 življenj. | — |
| `modes/skupine.js` | 7 | način Skupine 👥 (prompt 43): 16 likov razvrsti v 4 skrite skupine po 4. Ogrodje: groupsmode.js. | — |
| `modes/trak.js` | 284 | način Časovni trak ⏳ (prompt 68): razvrsti 5 likov od najstarejšega do najnovejšega. | `id`, `isSolved`, `isDone`, `currentPool`, `mount`, `unmount` … (+1) |
| `modes/vsiljivec.js` | 255 | način Vsiljivec 🕵️ (prompt 68): 5 rund po 5 likov, en dotik = odgovor. | `id`, `isSolved`, `isDone`, `currentPool`, `mount`, `unmount` … (+1) |
| `oddone.js` | 206 | način Vsiljivec 🕵️ (prompt 68): generator, pravila, deljenje. | `MODE_ID`, `META`, `ROUNDS`, `SIZE`, `PASS`, `MAX_MS` … (+19) |
| `practice.js` | 197 | Vadba ♾️ (prompt 42): neomejeno naključnih ugank, LOKALNO (logic.compare / stepGuess + hints.js), brez Supabase RPC-jev za lik. | `practicePuzzle`, `createPractice` |
| `report.js` | 40 | prijava sporne skupine 🚩 (prompt 69): obrazec po koncu uganke, samo online. | `REASONS`, `NOTE_MAX`, `openReport` |
| `roster.js` | 122 | zamrznjeni seznami likov za OFFLINE razpored (različice). | `ROSTER_V1`, `ROSTER_V2` |
| `search.js` | 123 | iskalno polje z avtocomplete (skupno vsem načinom). | `token`, `createSearch` |
| `season-ui.js` | 152 | sezone 🗓️ (prompt 71), prikaz: trak pod zavihki, okno sezone, nagrade stopenj, oznaka »lik teme«. Logika je v seasons.js. | `createSeason` |
| `seasons.js` | 168 | sezone 🗓️ (prompt 71), čista logika: 12 mesečnih tem, sezonske točke (SP) iz zgodovine, naloge, stopnje. | `THEMES`, `themeByKey`, `FIRST_SEASON`, `seasonOf`, `prevSeason`, `daysLeft` … (+11) |
| `share.js` | 69 | skupni drobni pripomočki za konec uganke (vsi načini): deljenje besedila, »POW!«, odštevalnik do polnoči. | `reduced`, `shareOut`, `REVEALS`, `powFx`, `nextMidnight`, `countdown` |
| `silhouette-svg.js` | 420 | izris silhuete (prompt 67). | `svgFor`, `colorsIn` |
| `silhouettes.js` | 289 | način Silhueta 👤 (prompt 67): oblika lika iz podatkov (ne slika). | `SIL` |
| `sound.js` | 90 | kratki sintetizirani efekti (WebAudio, brez datotek). | `unlockAudio`, `isMuted`, `setMuted`, `tick`, `whoosh`, `fanfare` … (+2) |
| `stats-day.js` | 124 | Statistika dneva 📊 (prompt 42): kako so dan odigrali vsi igralci. | `fetchDayStats`, `mineOf`, `dayStatsHtml`, `renderDayStats`, `weekLine` |
| `store.js` | 429 | lokalno stanje (shared/storage.js: vse v try/catch). | `setScope`, `attachCloud`, `flush`, `mergeValue`, `pull`, `getSettings` … (+59) |
| `teams.js` | 104 | zgodbe ekip (prompt 70). | `TEAM_STORIES`, `STORY_BY_TEAM`, `storyOf`, `storyText` |
| `timeline.js` | 140 | način Časovni trak ⏳ (prompt 68): generator, pravila, deljenje. | `MODE_ID`, `META`, `SIZE`, `TRIES`, `KEYS`, `criterion` … (+17) |

**Testi:** `tests/herodle.js`, `tests/herodle10.js`, `tests/herodle11.js`, `tests/herodle2.js`, `tests/herodle3.js`, `tests/herodle4.js`, `tests/herodle5.js`, `tests/herodle6.js`, `tests/herodle7.js`, `tests/herodle8.js`, `tests/herodle9.js` (`node tests/run-node.mjs herodle`).
**Orodja:** `tools/herodle-groups.mjs`, `tools/herodle-oddone.mjs`, `tools/herodle-reports.mjs`, `tools/herodle-sql.mjs`.
<!-- ZEMLJEVID-MODULOV:END -->

## Zgradba

| Datoteka | Vsebina |
|---|---|
| `heroes.js` | 254 likov (polja spodaj, pravilo `inMcu` v glavi); `HEROES`, `heroById()` |
| `roster.js` | zamrznjena `ROSTER_V1` (razpored pred `ROSTER_V2_FROM`) in `ROSTER_V2` (liki dneva pred `ROSTER_V3_FROM`) za offline — **ne spreminjaj** |
| `seasons.js`, `season-ui.js` | sezone 🗓️ (prompt 71): teme, SP, naloge, stopnje · trak in okno |
| `league.js`, `league-ui.js` | liga tedna 🏆 (prompt 71): točke in lestvica · okno, prvak, krona |
| `hints.js` | namigi 2. faze za vse like: `emoji[5]`, `palette[3–5]`, `symbol`, `dossier[6]`, `facts[2–3]`, `unsure[]` (**dinamično**: le kartica, arhiv, offline) |
| `logic.js` | čista logika: dovoljene vrednosti, `compare`, težki način, offline razpored, iskanje, bonus, deljenje, statistika, komentator, XP, `EPOCH` |
| `daily.js` | **en vir za lik dneva**: `init(hub, heroes)`, `getToday(mode)`, `check(mode, date, heroId)`, `hints(mode, date)`, `giveUp(mode, date)`, `reveal(mode, date)`; adapterja online (RPC) / offline z enakim vmesnikom |
| `store.js` | lokalno stanje dneva, statistika, nastavitve (`shared/storage.js`), ločeno po adapterju + uporabniku (`setScope`) |
| `search.js` | iskalno polje z avtocomplete (`createSearch`), žeton lika (`token`) |
| `bonus.js` | bonus vprašanja (izbira, drsnik, razvrščanje) + kartica »Dosje razkrit« |
| `sound.js` | sintetizirani efekti (WebAudio) |
| `modes/klasika.js` | način Klasika (tudi arhivska Klasika prek `ctx.archive`) |
| `modes/hintmode.js` | skupno ogrodje načinov z namigi (`createHintMode`) |
| `modes/emoji.js`, `kostum.js`, `dosje.js` | načini 2. faze (le prikaz namigov + dosežki) |
| `share.js` | deljenje, »POW!«, odštevalnik (vsi načini) |
| `main.js` | zagon, zavihki načinov, statistika, nastavitve, pomoč, »Prijatelji danes«, dosežki, arhiv 📅, popolni dan, »Deli vse današnje«, tema/razkritje iz trgovine |
| `collection.js` | čista logika prompta 42: stopnje Herodexa, polnjenje iz zgodovine, filtri, mejniki, izbira lika vadbe, meja XP vadbe, agregati statistike dneva |
| `herodex.js` | Herodex 📖: zbirka (lokalno + `herodle_collection`), mejniki, okno z mrežo in filtri; zgodbe ekip, odklep, grb, holo na kartici (prompt 70) |
| `teams.js` | zgodbe ekip (prompt 70): 20 ekip z ≥ 3 liki, grb (emoji, barva), naše besedilo |
| `holo.js` | holo karte (prompt 70): karta 600 × 840 v canvasu, deljenje PNG, sijaj, ki sledi kazalcu / nagibu |
| `practice.js` | Vadba ♾️ (prek modulov načinov, `ctx.archive.practice`) |
| `stats-day.js` | statistika dneva 📊 (RPC `herodle_day_stats` / lokalni profili) |
| `themes.css` | teme igre in animacije razkritja (predmeti v trgovini) |
| `groups.js` | Skupine (prompt 43): kategorije iz podatkov, generator ugank (seed → 16 likov v 4 skupinah), pravila `step`, deljenje |
| `groups-curated.js` | 43 ročnih kategorij za Skupine (`ids` zanesljivi, `unsure` dvomljivi) |
| `modes/groupsmode.js` | skupno ogrodje Skupin 👥 in Mega 🧩 (mreža, izbor, življenja, namig, razlaga; dnevno prek `daily.groups*`, arhiv in vadba lokalno); `modes/skupine.js` in `modes/skupine-mega.js` ga le nastavita |
| `groups-day.js`, `report.js` | »Prijatelji danes« za Skupine (prompt 69) · prijava sporne skupine 🚩 |
| `descriptions.js` | Opis (prompt 67): 5 stavkov na lik (`DESCRIPTIONS[id] = { s[5], unsure[] }`, **dinamično**) |
| `silhouettes.js` | Silhueta (prompt 67): oblika lika iz podatkov (`SIL[id]`, **dinamično**) |
| `silhouette-svg.js` | `svgFor(sil, palette, stage, opts)` → SVG 200×300 (aria-label brez imena) |
| `modes/opis.js`, `modes/silhueta.js` | načina prompta 67 (prek `createHintMode`) |
| `oddone.js`, `timeline.js` | Vsiljivec in Časovni trak (prompt 68): generator, `validatePuzzle`, pravila `step`, točke, deljenje (brez DOM-a) |
| `modes/vsiljivec.js`, `modes/trak.js`, `modes/puzzle-end.js` | načina prompta 68 in skupni zaključek (prijatelji, deljenje, odštevalnik) |
| `duel/logic.js` | Dvoboj (prompt 15): čista logika rund, točk, nagrad, stanja in zakrivanja poskusov |
| `duel/duel.js`, `duel/view.js`, `duel/duel.css` | Dvoboj: soba, protokol, prenos hosta, TV · HTML gradniki · slogi |
| `../../tools/herodle-oddone.mjs` | uganke Vsiljivca in Traka za Supabase s skrivnim seedom (`HERODLE_PUZZLES_SEED`) |
| `../../tools/herodle-groups.mjs` | uganke Skupin in Mega (`--mega`) za Supabase s skrivnim seedom (`HERODLE_GROUPS_SEED`); `--revalidate`, `--fixture` |
| `../../tools/herodle-reports.mjs` | odprte prijave spornih skupin s predlogom popravka, `--resolve` |

Id-ji načinov (seed lestvice `datum:način`, statistika, Supabase): `klasika`, `klasika-mcu`, `klasika-dc`,
`emoji`, `kostum`, `dosje`, `opis`, `silhueta` (`ALL_MODE_IDS` v `logic.js` — načini z likom dneva) ter uganke `skupine`, `skupine-mega` (samo ob nedeljah), `vsiljivec`, `trak` (`PUZZLE_MODES`; vsi skupaj `EVERY_MODE_IDS`). `?nacin=emoji` odpre način neposredno.

## Vmesnik načina

```js
export const id = 'klasika', label = 'Klasika', icon = '🧩';
export function isSolved(store, date) {}   // kljukica na zavihku
export function mount(el, ctx) {}          // ctx: { hub, ui, util, daily, heroes, byId, sound, store, date,
                                           //        unlock(key), onChange(), openStats(mode), showLegend(key) }
                                           // 2. faza: goMode(id), nextMode(id), shareAll(), afterSolve(),
                                           //          archive? = { date, mode, heroId, entry, hero, onFinish }
export function isDone(store, date) {}     // neobvezno: rešeno/predano/izgubljeno (»Naslednji način →«)
export function unmount() {}
export function currentPool() {}           // neobvezno: bazen za »Prijatelji danes«
```
Nov način = nov modul v `modes/` + vrstica v `MODES` v `main.js`. Lik dneva vedno prek `daily.js`
(nov način: dodaj id v `POOL_IDS`/bazen v `logic.js` in v SQL `check (mode in …)`).

## Primerjava (Klasika)

Univerzum, vrsta, spol, stran: zeleno / rdeče. Ekipa: zeleno = ista **glavna** (prva) ekipa ali obe brez,
rumeno = katera koli skupna. Izvor moči: zeleno = enaki množici, rumeno = vsaj eden skupen. Prvi strip:
zeleno točno, rumeno ±10 let, puščica ↑ = skriti je kasnejši. Ista pravila sta v `logic.compare` in
`private.herodle_cmp` (SQL) — **pri spremembi popravi obe in znova poženi orodje**.

Deljenje: 6 kvadratkov (univerzum, ekipa, vrsta, izvor, spol, stran) + simbol letnice
(🟩 točno, 🔼/🔽 v 10 letih, ⬆️/⬇️ dlje). Več kot 8 poskusov: prve 3, »…«, zadnje 4.

**Samo MCU — »Debi v MCU« (prompt 41):** `compare(g, t, { mcu: true })` doda `debut` (zeleno isto leto, rumeno ±2) in
`ddir` (puščica). Enako `private.herodle_cmp(a, b, p_mcu)`; `herodle_check` ga vklopi za `klasika-mcu`. Tabela v tem bazenu
pokaže 7 stolpcev (`attrsFor`): brez Univerzuma (vedno Marvel), »Debi v MCU« za prvim stripom. Deljenje doda 7. simbol
(kot letnica). Shranjen poskus brez `debut` (pred spremembo) se izriše kot siva celica »—« (`cellHtml`), v deljenju ⬛.
Mešano in Samo DC sta nespremenjena.

## Dodajanje likov

1. V `heroes.js` dodaj objekt `H({ … })` (polja: `id, name, aliases, alterEgo, universe, teams, species, origins,
   gender, firstComic, alignment, inMcu, actors, firstFilm, home, nemesis, color, unsure, mcuDebut, medium, fame`).
   `inMcu` po pravilu v glavi `heroes.js`; `inMcu` ⇔ `mcuDebut` in `medium` nista `null`. `fame`: 1 / 2 / 3 (~35 / 40 / 25 %).
   **Pozor:** nov lik ali sprememba `fame`/`inMcu` ali pravila teme (`seasons.js`) spremeni offline razpored od `ROSTER_V3_FROM`
   naprej. Zato najprej zamrzni pretekle in današnje like dneva kot `ROSTER_V3` v `roster.js` (vzorec `ROSTER_V2`) in uvedi
   `ROSTER_V4_FROM` (jutri), sicer se spremenijo pretekli offline dnevi. Znova posnemi `tests/fixtures/herodle-fill.json`
   (60 dni iz `private.herodle_fill` s soljo `test-sol`), ker primerja JS in SQL. Online razpored je varen (pretekli dnevi so v `herodle_daily`). Kar ni zanesljivo,
   daj v `unsure` (bonus ga ne uporabi). Vrednosti morajo biti iz seznamov v `logic.js`.
2. `node tools/herodle-sql.mjs` → osveži `supabase/games/herodle-heroes.sql` in `tests/fixtures/herodle-compare.json`.
3. `node tests/run-node.mjs` (preveri polja, dvojnike, »neločljive« like z enakimi 7 atributi, nemesis, svežost SQL).
4. Na Supabase poženi `herodle-heroes.sql` (upsert; nato izbriše SAMO dneve `> danes` in jih znova napolni — pretekli in
   današnji razpored ostaneta).

## Supabase

`supabase/games/herodle.sql` (najprej), nato `supabase/games/herodle-heroes.sql` in `herodle-hints.sql`. Sol se ustvari v bazi
(`private.herodle_secret`), razpored (`herodle_daily`) ni berljiv za `anon`/`authenticated`; RPC-ji
`herodle_check`, `herodle_hint`, `herodle_reveal`, razvojni `herodle_compare`. Offline (`?offline=1`) ima namenoma drug razpored
in podpira `?date=YYYY-MM-DD` za testiranje nizov.

## Načini z namigi (2. faza)

| Način | Namigi (po številu **napačnih** poskusov `w`) | Konec |
|---|---|---|
| 😶‍🌫️ Emoji | prvih `min(5, 1 + w)` emojijev | neomejeno, »Predam se« |
| 🎨 Kostum | paleta vedno; prevladujoča barva pri `w ≥ 3`; simbol (ali univerzum) pri `w ≥ 5` | neomejeno, »Predam se« |
| 🗂️ Dosje | prvih `min(6, 1 + w)` namigov | po 6 napačnih se dosje zapre (ni rešeno) |

Pravila so v `logic.hintStage`/`visibleHints` **in** v `private.herodle_hints_for` (SQL) — pri spremembi popravi
obe. Ime prevladujoče barve (`logic.colorName`, 12 osnovnih) se izračuna iz `palette[0]`; generator ga zapiše v
`herodle_hints.dominant`. Vsak način ima svoj lik dneva iz bazena Mešano (isti dan različni liki v vseh šestih),
svoj niz, statistiko in zavihek na lestvici. Bonus krogi so samo v Klasiki.

**Zaščita namigov (online):** `herodle_hints` ni berljiva; `herodle_check` za te načine šteje napačne poskuse v
`herodle_progress` (piše samo RPC) in vrne le dovoljene namige; `herodle_hint` jih vrne po osvežitvi. Online adapter
`hints.js` pred rešitvijo **ne uvozi**. Ker pa je `hints.js` javen (kartica, arhiv, offline), lahko vztrajen goljuf
lik poišče po prvem emojiju ali paleti — to je sprejemljivo, lestvice so »na časten način«.

**Arhiv 📅:** zadnjih 30 dni (od `EPOCH`), vsi bazeni Klasike in vsi trije novi načini. Lik preteklega dne da
`herodle_reveal` (offline seed), igra se lokalno (`logic.compare` / `stepGuess` + `hints.js`), stanje v
`herodle:<obseg>:a:<način>:<datum>`. Ne šteje za lestvico, niz in statistiko; šteje za XP (5 na rešeno) in naloge
(`reportGame({ daily: false })`, `herodle:archive`). Dan, ki je bil rešen/predan kot dnevna uganka, je samo pogled.

**Popolni dan:** isti dan rešeni Klasika (kateri koli bazen) + Emoji + Kostum + Dosje → +20 XP, `herodle:perfect-day`,
dosežek in vrstica »🏆 Popolni dan« pri »Deli vse današnje«.

Dogodki za naloge: `herodle:mode` (prvič rešen način dneva; Klasika enkrat ne glede na bazen), `herodle:dossier`
(poskusi), `herodle:perfect-day`, `herodle:archive`.

### Dodajanje likov (2. faza)

Nov lik potrebuje tudi vnos v `hints.js` (test preveri popolnost, `palette[0] === color`, brez imena/aliasa/alter ega
v dosjeju, brez zastav v emojijih). Nato `node tools/herodle-sql.mjs` in na Supabase poženi še `herodle-hints.sql`.

## Razpored z različicami in težavnost tedna 🌶️ (prompt 41)

**Offline** (`logic.offlineHeroId`):
- **V1** (dnevi pred `ROSTER_V2_FROM = '2026-11-29'`): stari algoritem (cikli brez ponovitev) na zamrznjenem
  `ROSTER_V1` iz `roster.js` — pretekli in današnji liki na dan izvedbe so enaki kot prej (fikstura
  `tests/fixtures/herodle-offline-v1.json`, posneta pred spremembo, za vse načine od `EPOCH` do 28. 11. 2026).
- **V2** (od `ROSTER_V2_FROM`): dan za dnem po istih pravilih kot `private.herodle_fill`: kandidati iz bazena, ki jih
  v zadnjih `min(n − 1, 120, ⌊0,7·n⌋)` dneh ni bilo (`fillWindow`), Mešano in načini z namigi se izognejo likom, že
  izbranim isti dan (vrstni red `FILL_ORDER`: MCU, DC, Mešano, Emoji, Kostum, Dosje), nato najmanjša razdalja
  prepoznavnosti do želje dne (`fameDist`), nato hash. Zgodovina zadnjih dni V1 se upošteva (brez ponovitve prek meje).
- Bonus za dneve V1 uporabi le like V1 in stare vrste vprašanj (`heroesForDate`, `pickBonus(..., { v2 })`).

**Online:** `herodle_daily` hrani razpored; ob uvozu se izbrišejo le prihodnji dnevi in znova napolnijo z istim
pravilom (`private.herodle_fame_dist`, okno `least(n − 1, 120, floor(n · 0,7))`).

**Težavnost tedna** (mehka preferenca; če v oknu ni ustreznega lika, najbližja težavnost):
pon, tor `fame 1` (🌶️ lahko) · sre, čet `fame ≤ 2` · pet `fame 2` (🌶️🌶️ srednje) · sob, ned `fame 2–3` (🌶️🌶️🌶️ težko).
Oznaka (`dayLevel`, `levelText`) se izračuna iz dneva v tednu, ne iz lika — ne izda ničesar; pred V2 je ni. Prikaz:
statusna vrstica načina in vrstica zavihkov (na telefonu le statusna). Deljenje: `Herodle #9 🌶️ · …`. Statistika:
povprečje poskusov po težavnosti. Na težak dan +5 XP za rešen dnevni način. Test: ≥ 90 % dni v letu po pravilu
(trenutno 100 % v vseh načinih, offline in online).

**Bonus (od V2):** »V katerem letu je lik prvič nastopil v MCU?« (drsnik 2008–2026) in »Kje je lik prvič nastopil v MCU?«
(Film / Disney+ / Netflix) — le za like brez `unsure` za `mcuDebut`/`medium`. **Kartica:** »Debi v MCU: 2021 · Disney+« in
oznaka prepoznavnosti (★★★ znan vsem / ★★☆ za oboževalce / ★☆☆ za poznavalce).

**Dosežki:** `vikend-junak` (Klasika v soboto/nedeljo v ≤ 4 poskusih), `netflix-veteran` »Ulični junak« (5 različnih
likov z `medium: 'netflix'`, tudi arhiv; seznam `herodle:<obseg>:netflix-solved`, sinhroniziran), `mcu-kronist` (Samo MCU,
»Debi v MCU« zelen v prvem poskusu). **Dogodki:** `herodle:hard-day` (rešen dnevni način na težak dan),
`herodle:mcu-day` (rešen Samo MCU). **Naloge** (`games.json`): `hard-day` (m, samo sob/ned, `from` 29. 11.) in
`w-mcu-days-3` (w, od tedna 30. 11.) — polji `from`/`days` v `shared/quests.js` poskrbita, da se že objavljene naloge ne spremenijo.


## Herodex 📖, vadba ♾️, statistika dneva 📊, trgovina (prompt 42)

**Herodex** (ikona 📖): zbirka vseh likov iz `heroes.js`. Stopnje (`collection.js`): 👁️ viden (predan / izgubljen, ni odkrit) ·
🥉 odkrit (uganjen kjer koli: dnevni način, arhiv, vadba) · 🥈 uganjen v dnevnem načinu · 🥇 v dnevnem načinu v največ 3 poskusih
(Dosje: največ 2 namiga). Stopnja se nikoli ne zniža. Zbirka se ob vsakem zagonu in po vsaki uganki **dopolni iz shranjene
zgodovine** (`store.historyEntries()`: ključi `g:` in `a:`, tudi sinhronizirani z druge naprave), zato je ob prvem zagonu že
napolnjena; vadba (ki ni v zgodovini) se zabeleži z `herodex.record`. Neodkrit lik pokaže le »?« in univerzum; pri filtrih ekipa /
medij / prepoznavnost se neodkriti štejejo le kot »+ N neodkritih«, iskanje jih ne najde, vrstni red je po hashu (ne po imenu).
Klik na odkrit (ali viden) lik odpre kartico »Dosje razkrit« z vrstico »Uganjen: 14. 12. 2026, Klasika, 3 poskusi«.
Mejniki 25 / 50 / 100 / 150 / vsi: kovanci 20 / 30 / 50 / 75 / 100 (`hub.awardCoins(…, 'herodle-herodex', 'herodex-<n>')`), +25 XP,
dosežki `herodex-25`, `herodex-100`, `herodex-vsi`; nagrajeni mejniki v `herodex-ms` (nagrada le enkrat). `zlata-ekipa`: vsi liki
ene ekipe (≥ 3) na 🥇. Dogodek za naloge `herodle:herodex-new` (times = število novih).
Primerjava s prijatelji: RPC `herodle_herodex_counts()` (samo števila), offline lokalni profili v tem brskalniku.

**Vadba** (ikona ♾️): naključna uganka, lokalno (`logic.compare` / `stepGuess` + `hints.js`), brez RPC-jev za lik. Izbira načina,
bazena, prepoznavnosti in »Samo neodkriti iz Herodexa«. Uporabi module načinov po poti arhiva
(`ctx.archive = { …, practice: true, onNext }`, shramba `store.practiceView()`): brez bonusa, deljenja, lestvice, niza, statistike
in popolnega dne. Lik se ne ponovi v zadnjih 20 ugankah istega načina (`practice-recent`; če je ves izbor nedavno, pride najstarejši).
XP 3 na rešeno, največ 30 na dan (`practice-xp`), `reportGame({ daily: false })`, dogodek `herodle:practice`, dosežek `vadba-10`
(10 v enem dnevu). Mesto za način Skupine (prompt 43) je v izbiri načina pripravljeno (onemogočen gumb).

**Statistika dneva**: v končni kartici dnevnega načina in v Statistiki: »Danes igralo 14 · uganilo 86 % · povprečje 4,3 poskusa ·
bil si boljši od 64 %« + histogram (1 … 9, 10+). Online RPC `herodle_day_stats(p_mode, p_date)` iz `herodle_state` (ključ
`g:<način>:<datum>`; isto pravilo kot `collection.dayStatsAgg`), za danes le igralcu, ki je dan končal (sicer `{ players, locked }`).
Offline: isti agregat iz lokalnih profilov (`?igralec=`). Ob prikazu se zapiše »boljši od povprečja« (`day-cmp`, ko sta rešila ≥ 2):
tedenski pregled v Statistiki in dosežek `nad-povprecjem` (7 dni zapored v Klasiki, kateri koli bazen). `niz-30`: 30 dni zapored
rešen kateri koli dnevni način.

**Trgovina** (`GAME_SLOTS.herodle = ['theme', 'reveal']`): teme Klasična (privzeta), Stripovski papir, Noir, Neon, Kozmos
(animirano, miruje ob `prefers-reduced-motion`), Zlata doba (dosežek `herodex-100`); razkritja POW! (privzeto), Strela, Odtis žiga,
Portal. `main.js` nastavi `body.hd-theme--<tema>` in `body[data-hd-reveal]` (tudi ob `hub.onProfile`). Teme **ne spreminjajo barv
primerjave** (`--hd-g/y/r` in visok kontrast). Splošna kozmetika: naziv »Zbiratelj junakov« (`herodle:herodex-vsi`) in okvir
»Mesec junakov« (`herodle:niz-30`).

**Supabase** (`herodle.sql`, konec datoteke): tabela `herodle_collection (user_id, hero_id, tier 0–3, first_at, source, detail)` —
RLS: vsak bere svoje vrstice, pisanje SAMO prek RPC `herodle_collect(p_items)` (`tier = greatest(…)`); `herodle_herodex_counts()`
in `herodle_day_stats(p_mode, p_date)` (security definer v `private`, ovojnice v `public`). Vse »na časten način« — strežnik ne
preverja, ali je bil lik res uganjen (kot pri lestvicah). Lokalni ključi: glava prompta 42 v `store.js`.

## Zgodbe ekip 📜, grb, holo karte ✨ (prompt 70)

**Zgodbe ekip** (`teams.js`): za vsako ekipo iz `logic.TEAMS` z **vsaj 3 liki** (20 ekip; Inhumans 1 in Rogues 2 nimata zgodbe)
vnos `{ team, emoji, color, story: [2–3 stavki] }`. Besedilo je naše (≤ 280 znakov, sedanjik, brez citatov, sloganov, spojlerjev in
imen članov — test `tests/herodle8.js`), grb je en emoji (ne zastava, ne logotip). Dejstva pod zgodbo se izračunajo iz `heroes.js`
(`collection.teamFacts`): število likov, univerzum, razpon prvih stripov, koliko jih je v MCU, najbolj prepoznaven član (najnižji
`fame`, nato najstarejši strip, nato ime) in skupni nasprotnik, če ga imata vsaj 2 člana.

**Pravilo odklepa** (`collection.unlockedTeams`, `teamProgress`): ekipa je odklenjena, ko so **vsi** njeni liki vsaj 🥉 (👁️ viden
ni dovolj). Lik v več ekipah šteje v vse. Lik, ki ima polje `teams` v `unsure` (dvomljivo članstvo), ne šteje ne v števec ne v
pogoj (trenutno ga nima noben lik; strežnik pri `teams` šteje vse člane). Zlata ekipa = vsi štejoči na 🥇 (obstoječi `zlata-ekipa`).

**Prikaz:** razdelek »📜 Zgodbe ekip« v Herodexu je mreža kartic (grb, ime, n/of, trak). Zaklenjena: siv grb, »🔒 Odkrij še 3 like«,
brez imen manjkajočih; klik nastavi filter ekipe (pokaže odkrite člane, neodkriti le kot število). Odklenjena: klik odpre zgodbo,
dejstva, člane (klik → »Dosje razkrit«, »Nazaj na <ekipo>«) in gumb »Nastavi za moj grb«. Manjše ekipe ostanejo kot filtri.

**Trenutek odklepa** (`herodex.checkTeams`): po uganki (`scan` ne-tiho) ali vadbi (`record`) okno »📜 Nova zgodba: X-Men« (grb, vrstica
komentatorja, fanfara iz `sound.js`, gumba »Preberi« / »Zapri«, samo se zapre po 20 s; ob `prefers-reduced-motion` brez gibanja).
Ob zagonu in prenosu z druge naprave se nove ekipe zabeležijo **tiho** (en toast »Odklenil si 5 zgodb ekip«). Objavljene ekipe so
v `teams-done` (sinhronizirano), zato animacija in +15 XP na ekipo pridejo le enkrat; dogodek za naloge `herodle:team-story`
(times = število novih, le ne-tiho). Mejniki (`STORY_MILESTONES`, nagrajeni v `teams-ms`): `zgodba-1` (1), `zgodbe-5` (5, +20 🪙),
`zgodbe-10` (10, +40 🪙), `zgodbe-vse` (vse, +80 🪙) — `hub.awardCoins(…, 'herodle-zgodbe', 'zgodbe-<n>')`.
Značke (hub, `shared/cosmetics.js`): 📜 Kronist (`zgodbe-5`), 🛡️ Arhivar ekip (`zgodbe-10`), 🦸 Legenda ekip (`zgodbe-vse`).
Naloga `w-team-story` (tedenska, od tedna 21. 12. 2026).

**Grb igralca:** `store.setEmblem(team)` → ključ `emblem` `{ team, at }` v `herodle_state` (pri združevanju zmaga novejši). Pokaže se ob
imenu v »Prijatelji danes« (`ui.leaderboard` z novo možnostjo `nameHint`), v primerjavi Herodexa s prijatelji in na holo karti.
`herodle_herodex_counts()` vrne `[{ user_id, n, teams, emblem }]`: `teams` strežnik izračuna iz `herodle_collection` in
`herodle_heroes.teams` (isto pravilo ≥ 3), `emblem` prebere iz `herodle_state` (le ime ekipe, »na časten način« — ne preverja, ali
je odklenjena). Seznama likov ne vrne. Offline: lokalni profili v tem brskalniku (`store.localCollections`, `localEmblems`).

**Holo karte** (`holo.js`): lik na 🥇 ima v Herodexu in na kartici »Dosje razkrit« holo sijaj (`.hd-holo`: preliv v trakovih iz
palete lika `--p0…--p3`, sledi kazalcu in dotiku, na Androidu tudi nagibu brez dovoljenja; ob `prefers-reduced-motion` miruje).
**Redkost iz `fame`** (obrnjeno): `fame 1` = ★ pogosta, `2` = ★★ ne-pogosta, `3` = ★★★ redka — barva okvirja. Filter »✨ Holo« in
števec »Holo karte 31/254«; dosežka `holo-10` (10 holo) in `holo-redka` (holo ★★★).
**Deli karto** (gumb na kartici »Dosje razkrit« lika na 🥇): `drawCard` nariše 600 × 840 v `<canvas>` — ime, alter ego, univerzum,
ekipe, prvi strip, paleta, simbol + emoji iz `hints.js`, redkost, datum in način 🥇, grb igralca, »HERODLE · MINI GAMES«. Portret je
abstrakten motiv iz palete in naša SVG silhueta (prompt 67), če jo lik ima. Brez uradnih slik, logotipov in citatov. Na telefonu
`navigator.share({ files })`, sicer prenos PNG in poskus kopije v odložišče. Ker se deli le lik na 🥇 (že rešen), karta ne more
izdati današnje nerešene uganke. Pisave: sistemske (Segoe UI / Roboto), emoji: Segoe UI Emoji / Noto Color Emoji.


## Sezone 🗓️ (prompt 71)

12 mesečnih tem (`THEMES` v `seasons.js`; liki po ekipi, vrsti, izvoru … ali skupini iz Skupin): Kozmični januar, Duo meseca,
Mutantski marec, Tehnični april, Magični maj, Ulični junij, Bogovi poletja, Gotham in prijatelji, Šolski september, Grozljivi
oktober, Ekipni november, Zlobni december. Prva sezona: `2026-12`. Teme se ponovijo vsako leto.

**SP (sezonske točke)** se vedno izračunajo iz zgodovine (`seasonPoints`), ne iz števca, zato jih več naprav ne podvoji:
rešen dnevni način +3, uganjen lik teme +2 (v arhivu in vadbi vsak lik enkrat na sezono, največ 15), popolni dan +5, skupina
teme v Skupinah +2, naloga sezone +10 (tri naloge). Trak: 🥉 30 (+20 🪙), 🥈 100 (+40 🪙), 🥇 220 (dosežek `sezona-<tema>` in z njim
okvir `frame-herodle-<tema>` v trgovini). Po meritvi pride 🥇 ob 3 načinih na dan po 16–20 dneh, ob enem na dan ne. Kovanci
upoštevajo skupno dnevno mejo huba. Enkratnost: sinhronizirani ključi `season-claimed`, `season-hits`, `season-new`, `seasons`.

**Razpored V3** (od `ROSTER_V3_FROM = '2026-12-30'`): enaka pravila kot V2, le da imajo v `SEASON_SHARE` = 35 % primerov
(dan + način) liki teme prednost pred hashem, vedno šele za prepoznavnostjo. V SQL enako naredita `private.herodle_pick` in tabela
`herodle_season_heroes` (polni jo `tools/herodle-sql.mjs` → `herodle-heroes.sql`; odjemalec je ne bere). Teme je v razporedu ~42 %
(brez prednosti ~21 %). Oznaka »🗓️ lik teme« se pokaže šele na kartici po rešitvi. Pretekli dnevi so v `ROSTER_V2` zamrznjeni.

## Liga tedna 🏆 (prompt 71)

Vsaka dnevna lestvica (vsi `EVERY_MODE_IDS`) da točke za mesto: 10, 8, 6, 5, 4, 3, 2, 2, 2, 2, nižje 1, nerešeno 0; enak rezultat
je isto mesto. Teden je pon–ned; izenačenje odloči več 1. mest, nato manj poskusov. Prvi teden: `LEAGUE_FROM = '2026-12-28'`.
Prvak (vsaj 3 igralci) dobi +50 🪙, krono ob imenu ves naslednji teden in dosežek `liga-zmaga` (značka »Prvak lige«); oder da `liga-oder`.
Online računa RPC `herodle_league(p_week)` (samo branje, prihodnji teden zavrne), offline `leagueTable` — **isti pravili popravi obe**.
Rezultati ostanejo v `game_scores`; lastne tabele liga nima. Nagrado vsak vzame ob svojem obisku (ključa `league-wins`, `league-seen`).

## Skupine 👥 (prompt 43)

**Pravila:** mreža 4×4 likov (ime + trak barve kostuma). Izberi 4 in potrdi. Pravilno → skupina se zaklene v vrstico z imenom in
barvo težavnosti (🟫 lahka · ⬜ srednja · 🟨 težka · 🟪 kozmična). Napačno → izguba enega od **4 življenj**; »Ena manjka!«, če so 3 od 4
pravilni; isti napačni izbor (v katerem koli vrstnem redu) drugič ne stane. Po 4 napakah se razkrijejo vse skupine (ni rešeno).
Rezultat = napake (0–4, lestvica `asc`, seed `datum:skupine`; ob enakem odloči čas oddaje, `meta.ms` = čas reševanja). Pravila so v
`groups.step` **in** v `private.herodle_groups_check` (SQL) — pri spremembi popravi obe. Svoj niz, statistika (histogram napak 0–4),
zavihek lestvice (`tabs[].format` v `ui.leaderboard`) in »Naslednji način →«. Ime skupine se pokaže šele, ko je najdena ali razkrita;
klik na ime lika v skupini odpre kartico »Dosje razkrit«.

**Generator (`groups.js`, čista logika):** `buildCategories(heroes)` sestavi ~150 kategorij — samodejne iz podatkov (ekipa katera koli
ali glavna, vrsta, izvor moči, zlobci/antijunaki, junakinje, domovina, desetletje prvega stripa, leto in faza debija v MCU, Netflix /
Disney+, skupni glavni nasprotnik, igralec v več vlogah, ime igralca, prevladujoča barva kostuma) in 43 ročnih (`groups-curated.js`).
Vsaka ima težavnost `d` (1 ime/videz … 5 poznavalsko), zanesljive člane `ids` in dvomljive `maybe` (ročni `unsure`; pri samodejnih
lik z dvomljivim poljem v `heroes.js`). `generate(heroes, seed, date)`:
1. 4 kategorije po profilu dne (`PROFILE`: pon/tor d 1,2,2,3 · sre–pet 1,2,3,4 · sob/ned 2,3,4,5; največ ena na vrsto, razen ročnih);
2. kandidati vsake skupine = zanesljivo v njej in v nobeni drugi izbrani niti dvomljivo → **rešitev je enolična** (`validatePuzzle`);
3. **zavajajoča skupina**: kategorija K, ki jo izpolnijo vsi 4 člani ene skupine in en lik druge (na mreži jih »izgleda« 5; `decoys`);
4. člani z najmanjšo `fameDist` do `dayFame` (pon/tor liki `fame 1`, vikend 2–3); stopnja 1–4 = vrstni red po `d`.
Isti seed = ista uganka. Test: 2000 seedov, ročne kategorije (obstoječi id-ji, ≥ 4 zanesljivi), težavnost po dnevu, pravila, deljenje.

**Ročne kategorije:** dodaj vnos `C(id, ime, d, ids, unsure)`; v `ids` le like, ki zagotovo ustrezajo, vse dvomljive v `unsure`
(nikoli se ne pojavijo na mreži, kadar je kategorija izbrana). Ime naj bo naše in kratko.

**Zaščita (online):** tabela `herodle_groups (date, tiles text[16], groups jsonb)` ni berljiva za `anon`/`authenticated`. Uganke ustvari
`node tools/herodle-groups.mjs` s **skrivnim seedom** iz okolja `HERODLE_GROUPS_SEED` (ni v repoju) in jih uvozi
`private.herodle_groups_import` (samo lastnik baze; pretekli in današnji dnevi se ne prepišejo). RPC: `herodle_groups_today(p_date)` →
samo premešani id-ji; `herodle_check('skupine', datum, 'a,b,c,d')` → `{ kind, one_away, group?, found, tries, wrong, solved, lost,
groups? }` (vse skupine šele po koncu; po koncu → `finished`); `herodle_hint('skupine')` → isto stanje po osvežitvi;
`herodle_reveal('skupine', pretekli dan)` → `{ tiles, groups }` za arhiv (dnevi pred uvozom → javni seed). Napredek je v
`herodle_progress` (`wrong` = napake, `found` = indeksi skupin, `tries`), piše ga samo RPC.
**Offline** (`?offline=1`): isti generator z javnim seedom `offlineSeed(date)` in isti vmesnik `daily.groups*`. Ker je generator javen,
lahko goljuf, ki pozna kodo, offline uganko izračuna; online brez strežniškega seeda le ugiba (»na časten način« kot lestvice).

**Arhiv, vadba, Herodex:** stolpec 👥 v arhivu (lokalno, `ctx.archive.puzzle`, ne šteje za niz in statistiko; +5 XP, `herodle:archive`);
vadba ♾️ z naključnim seedom (`practice-cur.seed`); vsaka najdena skupina doda svoje 4 like v Herodex kot 🥉 (iz zgodovine `g:/a:skupine`
in prek `herodex.record` v vadbi).

**Nagrade:** 15 XP za rešene dnevne Skupine, +10 brez napake; **super dan** = popolni dan + Skupine isti dan (+20 XP, `herodle:super-day`,
vrstica »🌟 Super dan« pri »Deli vse današnje«; `store.superDays`). Popolni dan je nespremenjen. Dosežki `brez-napake`, `kozmicna-prva`
(prva najdena skupina je kozmična), `super-dan`, `skupinar` (10 dni). Dogodki `herodle:groups` (rešeno dnevno) in `herodle:groups-clean`
(brez napake); naloge `groups` (m), `groups-clean` (h), `w-groups-4` (w), vse od 30. 11. 2026. Deljenje (brez imen):
`Herodle #8 🌶️🌶️🌶️ · 👥 Skupine 1 ❤️‍🩹` + vrstica kvadratkov stopenj za vsak poskus. Ikona načina je 👥 (🧩 je Klasika).


## Nadgradnja Skupin (prompt 69)

**Mega 🧩** (`skupine-mega`, samo ob nedeljah): 25 likov, 5 skupin po 5, 5 življenj, stopnje 1–5 (5 = 🟥 legendarna), vsaj 2 zavajajoči skupini.
Obliko določa `FORMATS` v `groups.js`; `generate(heroes, seed, date, mode)` je za 4×4 bajtno enak kot prej (`tests/fixtures/herodle-groups-4x4.json`).
Med tednom zavihek odšteva do nedelje in ponudi zadnjo nedeljo iz arhiva. Svoja lestvica »👥 Mega« (seed `datum:skupine-mega`), niz zaporednih
**nedelj** (`weekStreaks`), statistika napak 0–5. Ne šteje za popolni, super in ultra dan ne za niz Skupin. V vadbi »Mega 5×5«, v arhivu stolpec 🧩.
25 XP, +15 brez napake. Online od `MEGA_ONLINE_FROM` (3. 1. 2027); starejše nedelje v arhivu so iz javnega seeda.

**Namig 💡:** ime in barva najlažje nenajdene skupine (nikoli članov) za 1 življenje, le če sta ostali vsaj 2; Skupine 1×, Mega 2×. Šteje kot napaka,
zato igra ni več brezhibna. Ostane po osvežitvi (`herodle_progress.hints` = `[{ g, at }]`). RPC `herodle_check(način, datum, 'hint')`, napaka `no_hint`.
V deljenju 💡 v glavi in kot svoja vrstica.

**Prijatelji danes** (`groups-day.js`, RPC `herodle_groups_friends(p_mode, p_date)`): šele ko sam končaš (`not_finished`). Kvadratki v vrstnem redu
najdbe, napake, 💡, ❌ ali »igra …«; 🥇 prvi najditelj skupine (`found_at`); »Najtežja skupina dneva« = najmanjši delež najdenih pred koncem
(ob enakem deležu višja stopnja). `herodle_day_stats` da za Skupine še `rates` in `hinted`.

**Razlaga 🔎** (`explain`): pri zavajajoči skupini pove, kateri lik je izpolnjeval njen pogoj in kam v resnici spada. »Zakaj?« (`whyGroup`) pokaže
podatek vsakega člana. Nova kategorija potrebuje `phrase` (ročne v `PHRASE` v `groups-curated.js`), sicer test pade.

**Pravila JS = SQL:** `node tools/herodle-groups.mjs --fixture` zapiše fiksturo in `supabase/games/herodle-groups-check.sql`; poženi ga na bazi, pričakovano `razlik = 0`.

### Prijave in popravek

Gumb 🚩 (samo online, po koncu) zapiše v `herodle_group_reports` (brez pravic za odjemalca; ena na skupino, največ 10 na dan). Postopek:
1. `node tools/herodle-reports.mjs` (ključ `SUPABASE_SERVICE_ROLE_KEY` samo v okolju; brez njega `--in izvoz.json`) izpiše prijave po kategoriji in liku s predlogom.
2. Popravi `groups-curated.js` (praviloma: lik iz `ids` v `unsure`) ali `heroes.js`, nato `node tests/run-node.mjs herodle`.
3. `node tools/herodle-groups.mjs --revalidate --dry-run`, nato `--revalidate --out <pot zunaj repoja>`: samo neveljavni dnevi **od jutri** dobijo novo uganko
   z naključnim seedom. SQL poženi v SQL editorju in ga ne shranjuj v repo.
4. `node tools/herodle-reports.mjs --resolve 12,13`, commit.

**Nove nedelje** (uvožene do 26. 12. 2027): `$env:HERODLE_GROUPS_SEED` = nov naključen niz, `node tools/herodle-groups.mjs --mega --days 52 --out <pot>`, SQL v SQL editor.

**Nagrade:** dosežki `mega`, `mega-brez-napake`, `prvi-v-druzbi`, `pozorno-oko`; dogodka `herodle:groups-mega` (naloga w) in `herodle:groups-nohint` (naloga m).

## Opis 💬 in Silhueta 👤 (prompt 67)

Načina z likom dneva **od `MODES_V3_FROM` = 2026-12-08** (`modeOnDate`; prej ju ni v zavihkih, arhivu ne statistiki).
Zavihki so v dveh skupinah: **Ugani lik** (Klasika, Emoji, Kostum, Dosje, Opis, Silhueta) in **Uganke** (Skupine).

**Opis:** 5 stavkov (≤ 90 znakov): razpoloženje → navada → posreden trenutek zgodbe → prizor brez imenovanega predmeta →
najbolj prepoznaven prizor. Vidnih `min(5, 1 + napake)`; po 5 napakah konec (nerešeno). Rezultat = poskusi (lestvica, zlata
stopnja Herodexa do 2 kot Dosje). Testi (`tests/herodle6.js`): brez imena/vzdevka/ekipe/doma, brez letnic ≥ 1900, brez narekovajev,
Jaccard z dosjejem ≤ 0,5. Lik z dvomljivim 4. ali 5. stavkom (`unsure`, 1-based) **ni v bazenu** (243/254).

**Silhueta:** `svgFor` riše piktogram iz `SIL[id]` (build, head, cape, wings, tail, prop, hair, extras). Stopnje po napakah:
w0 črna · w≥2 paleta · w≥4 simbol · w≥6 univerzum in ekipa (`silStage`, SQL `private.herodle_sil_stage`). Neomejeno poskusov,
»Predam se«. Bazen = liki, katerih podpis oblike ima ≤ 3 liki (`silhouettePool`, 250/254); ostali imajo v Herodexu »brez silhuete«.
Kartica »Dosje razkrit« in Herodex pokažeta končno silhueto.

**Razpored:** offline V1/V2 sta nespremenjena (fikstura `tests/fixtures/herodle-offline-v2.json`, EPOCH … +60). Nova načina
izbere `v3HeroId` **za** vsemi načini V2 istega dne (brez trkov), bazena se podata kot `pools`. Online: `herodle_fill`
(od `herodle_v3_from()`, `herodle_target_ok`), `herodle_hints` stolpci `opis text[]`, `sil jsonb`, `opis_pool`, `sil_pool`;
`herodle_hints_for` vrne le stavke / obliko za trenutno stopnjo. **Online adapter `descriptions.js` in `silhouettes.js` pred
rešitvijo ne uvozi.** `node tools/herodle-sql.mjs` ustvari tudi `tests/fixtures/herodle-stages.json` in
`supabase/games/herodle-stages-check.sql` (JS = SQL: na bazi mora vrniti 0 razlik).

**Nagrade:** XP kot Dosje; dosežki `prvi-stavek` (Bralec misli — Opis v 1. poskusu), `senca` (Lovec na sence — Silhueta brez
barv), `oba-pogleda` (Pogled in beseda — isti dan oba nova načina v ≤ 3 poskusih). Dogodka `herodle:new-mode`, `herodle:silhouette`;
nalogi `new-mode` (m) in `w-silhouette-3` (w) od 7. 12. 2026. Popolni in super dan sta nespremenjena (le stari načini).
Deljenje: `Herodle #17 🌶️ · 💬 Opis 1/5 🟩` in `👤 Silhueta 3 ⬛⬛🟩`, oboje tudi v »Deli vse današnje«.

**Dodajanje lika:** vnos v `descriptions.js` in `silhouettes.js` (ali `unsure`), nato `node tools/herodle-sql.mjs` in testi.


## Vsiljivec 🕵️ in Časovni trak ⏳ (prompt 68)

Uganki dneva **od `MODES_V4_FROM` = 2026-12-17** (= `private.herodle_v4_from()`; prej ju ni v zavihkih, arhivu ne statistiki).

**Vsiljivec:** 5 rund po 5 likov; štirje si delijo kategorijo (iz `groups.js`), peti ne. En klik na rundo, nato razlaga s kategorijo
in razlogom. Čas teče samo med izbiranjem (ne med razlago; osvežitev ga ne ponastavi). Rešeno = vsaj 4/5 (`PASS`).
Točke `(5 − pravilni) · 10⁶ + ms`, `asc`: najprej pravilnost, nato čas. Težavnost kategorij raste po rundah (`PROFILE`).

**Enoličnost** (`validatePuzzle`, 2000 seedov): nobena druga kategorija, tudi dvomljiva (`unsure`) ali očitna lastnost (univerzum, spol,
stran, vrsta, MCU), ne izloči koga drugega. Zato je **zavajajoča podobnost kategorija, ki velja za vseh pet** (»Dom: Gotham« za vseh pet,
»Zlobci« le za štiri). Prompt je predlagal tako, ki velja za vsiljivca in 3 od 4 članov, a bi potem obstajal drug pravilen odgovor.
Če take ni, je vsiljivec vsaj iz istega univerzuma. Razlog sestavita `reasonText` in `private.herodle_oddone_reason`; popravi oba.

**Časovni trak:** 5 likov od najstarejšega do najnovejšega, 3 poskusi; merilo dneva je leto prvega stripa ali debija v MCU (4 : 3 na teden,
`criterion`). Vleka (pointer events) ali ▲▼. 🟩 pravo mesto (se zaklene), 🟨 eno mesto stran, ⬛ dlje; ponovljen vrstni red ne stane.
Točke = poskusi (1–3, neuspeh 4). Razmiki in razpon let po težavnosti v `SPREAD`; liki z `unsure` letom niso v bazenu, likov današnje
Klasike ni. Letnice so javne v `heroes.js`: **to je uganka znanja, ne skrivnost**; strežnik ščiti le vrstni red in število poskusov.

**Zaščita (online):** tabeli `herodle_oddone (date, rounds jsonb)` in `herodle_timeline (date, key, ids text[])` nista berljivi za
`anon`/`authenticated`. RPC:
- `herodle_oddone_today(datum)` → samo `{ rounds: [[5 id-jev] × 5] }`; `herodle_timeline_today(datum)` → `{ key, tiles }` (premešano).
- `herodle_check('vsiljivec', datum, 'runda:lik:ms')` → `{ answer: { r, id, ms, ok, odd, label, reason }, answers, correct, solved, lost }`;
  ista runda drugič → `already_answered`. Čas pošlje odjemalec (na časten način).
- `herodle_check('trak', datum, 'a,b,c,d,e')` → `{ kind, tries, colors, solved, lost, ids? }` (`ids` šele po koncu).
- `herodle_hint(način, datum)` → stanje po osvežitvi (poslan odgovor brez odziva se prepozna po `game.sent`, zato se rezultat vseeno odda); `herodle_reveal(način, pretekli dan)` → celotna uganka za arhiv (danes `not_past`).
Offline: ista generatorja z javnim seedom `offlineSeed(date)` in isti vmesnik v `daily.js`.

**Uvoz (lastnik baze):** uvoženo je 17. 12. 2026 – 16. 12. 2027. Za naslednje leto (PowerShell):
```
$env:HERODLE_PUZZLES_SEED = '<vsaj 24 naključnih znakov>'
node tools/herodle-oddone.mjs --from 2027-12-17 --days 365 --out $env:TEMP\herodle-oddone.sql
```
Izpis (z rešitvami, **nikoli v repo**) poženi v SQL editorju in datoteko izbriši. Pretekli in današnji dnevi se ne prepišejo;
kontrolni vsoti zavrneta okrnjene podatke in drug seznam likov. Seed je lahko vsakič drug. Po dodajanju likov najprej uvozi
`herodle-heroes.sql`, nato uganke od jutri naprej. Za dan brez uganke RPC vrne `no_puzzle`.

**Arhiv, vadba, Herodex:** stolpca 🕵️ in ⏳ v arhivu, oba načina v vadbi (brez lestvice in niza). Liki pravilnih rund in pravilno razvrščeni
liki so v Herodexu samo 👁️ videni, ker jih igralec ni uganil.

**Nagrade:** Vsiljivec 2 XP na pravilno rundo, +5 za 5/5; Trak 15 XP, +10 v 1. poskusu; težak dan +5. **Ultra dan 💎** = isti dan rešeni
vsi načini iz `ULTRA_MODES` (Klasika v katerem koli bazenu, Vsiljivec ≥ 4/5): +30 XP, dogodek `herodle:ultra-day`, vrstica pri »Deli vse«.
Nov način dodaj v `ULTRA_MODES` in `modeOnDate`, pretekli dnevi se ne spremenijo. Popolni in super dan sta nespremenjena.
Dosežki `jastreb` (5/5), `blisk` (5/5 pod 30 s), `zgodovinar` (Trak v 1. poskusu), `ultra-dan`. Naloge `oddone` (m), `timeline-first` (h),
`w-ultra-day` (w). Deljenje: `🕵️ Vsiljivec 4/5 · 38 s` + 🟩🟥, `⏳ Trak 2/3 (strip)` + vrstica kvadratkov na poskus.

## Dvoboj 👥 in TV pogled (prompt 15)

2–10 igralcev hkrati ugiba istega naključnega lika, vsak na svojem telefonu. Gumb »Dvoboj 👥« → soba s kodo, QR ali povezavo.
Ne vpliva na dnevne uganke, nize in lestvico.

- **Nastavitve hosta** (vsi jih vidijo v živo): način Klasika / Emoji / Dosje, liki Mešano / MCU / DC, 3 / 5 / 7 rund, 60 / 90 / 120 s ali brez omejitve.
- **Potek:** odštevanje 3-2-1 → ugibanje → razkritje z lestvico (8 s, host lahko preskoči) → konec, nagrade, »Revanša« ali »Nove nastavitve«.
  Runda se konča, ko vsi končajo (uganejo, obupajo, porabijo namige), poteče čas ali jo konča host.
- **Točke:** 10 / 7 / 5 / 3 (tudi vsi naslednji, ki uganejo) / 0. Vrstni red: manj poskusov, nato krajši čas (ms).
- **Nagrade** (enak izid = več prejemnikov): 🔮 Jasnovidec — najmanj poskusov skupaj (nerešena runda šteje največ poskusov v njej + 1; samo kdor
  je igral vse runde in vsaj eno rešil) · ⚡ Strela — najhitrejša rešitev · 🕵️ Detektiv — največ rešenih rund · 🍀 Smolar — največ poskusov v eni rundi (vsaj 2).
- **Napredek:** 20 XP, zmagovalec še 40; `reportGame` enkrat na igro; naloge `herodle:duel` in `herodle:duel-win`; dosežek `dvoboj`
  (zmaga z vsaj 4 igralci). Uganjen lik gre v Herodex kot 🥉.
- **Pridružitev med igro:** igra od naslednje runde z 0 točkami (soba v bazi ostane `lobby`). Kdor odide, ostane na lestvici kot »odšel« in se
  lahko vrne z isto kodo. Po osvežitvi strani se poskusi runde obnovijo.

**Na časten način:** lik izračuna vsak odjemalec iz javnega semena runde (`heroOfRound`), primerjava teče lokalno. Kdor odpre konzolo, ga lahko
izve. UI drugih igralcev kaže le barve; id-ji poskusov v sporočilih so zakriti (`maskTries`), a to ni zaščita pred namernim goljufanjem.

**TV:** `?tv=1` (ali kljukica v lobbyju) — velika mreža vseh igralcev, brez ugibanja. TV je lahko host (veliki gumbi), ne šteje kot igralec,
zasede pa eno od 10 mest v sobi. Parametri: `?room=KODA`, `?tv=1`, `?fast=1` (test: runda 20 s, razkritje 3 s; velja pri hostu).

### Protokol sporočil (`room.send`)

Host je vir resnice: iz zakritih poskusov sam izračuna barve in stanje. V bazo se med igro ne piše nič.

| Sporočilo | Pošilja | Vsebina |
|---|---|---|
| `hello` | vsak ob vstopu | `{ tv, req, need }`; `req` = prosim za pozdrave in stanje, `need` = sem host brez stanja |
| `cfg` | host | nastavitve v lobbyju |
| `state` | host | javno stanje (`publicState`, brez lika trenutne runde) ob vsakem dogodku in vsaj vsaki 2 s; novejše po `v` |
| `prog` | igralec | `{ gid, round, results, solved, guesses, ms, gaveUp, t }`, `t` = zakriti poskusi; ponovi se, dokler jih host nima |
| `askMine` / `mine` | igralec / host | obnova poskusov po osvežitvi strani |
| `back` | igralci | vrnejo stanje hostu, ki ga nima |
| `resend` | nov host | vsi znova pošljejo svoj `prog` |
| `toLobby`, `bye` | host, vsak | nove nastavitve; izrecen odhod |
