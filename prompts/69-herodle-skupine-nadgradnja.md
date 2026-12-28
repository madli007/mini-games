# Prompt za AI agenta: Herodle — nadgradnja Skupin 👥➕

> **Stanje:** ✅ narejeno — commit `COMMIT69` (28. 12. 2026), točka 70 v `PREDLOGI-IGER.md`. Neodvisen od 67 in 68; če sta že narejena, upoštevaj
> zavihke v dveh skupinah in `ULTRA_MODES`.

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/69-herodle-skupine-nadgradnja.md in ga v celoti izvedi.«**
>
> Ozadje: način Skupine 👥 (prompt 43) ima mrežo 4×4, 4 življenja, generator v `groups.js` (kategorije iz podatkov + ročne
> v `groups-curated.js`, enolična rešitev, zavajajoča skupina, težavnost tedna), 365 dni ugank v `herodle_groups` s
> skrivnim seedom, RPC-je `herodle_groups_today` / `herodle_check` / `herodle_hint` / `herodle_reveal`, arhiv, vadbo,
> Herodex in super dan. Ta prompt doda pet nadgradenj:
> 1. **Nedeljski mega izziv** 5×5,
> 2. **namig za življenje** 💡,
> 3. **Skupine prijateljev** (kdo je kaj našel prvi, napake, najtežja skupina dneva),
> 4. **razlago po koncu** (zakaj zavajajoči lik ne sodi zraven),
> 5. **prijavo sporne skupine** in orodje za popravek prihodnjih ugank.
>
> **Obstoječe se ne spremeni**: običajne Skupine (4×4) se igrajo vsak dan, tudi v nedeljo; lestvica, niz, popolni in super
> dan, uvožene uganke in vsi testi ostanejo veljavni. Igralec, ki ne uporabi namiga, ima enako igro kot prej.

---

## Kaj se spremeni pri vnosu igre
- Kratek opis v `games.json` (do 160 znakov) lahko omeni nedeljski mega izziv.
- Nova lestvica »👥 Mega«, dosežki in naloga (spodaj).

---

## 1. Nedeljski mega izziv 🧩 (`skupine-mega`)

- **Samo ob nedeljah** dodatna uganka: mreža **5×5**, **5 skupin po 5 likov**, **5 življenj**, 5 stopenj težavnosti
  (obstoječe 🟫 ⬜ 🟨 🟪 + peta, npr. 🟥 »legendarna«; naše barve, preveri kontrast v vseh temah).
- Ločen način z lastnim id-jem `skupine-mega`: svoj zavihek (vidno »Mega« le v nedeljo; med tednom zavihek pokaže odštevanje
  do nedelje in povezavo na arhiv zadnje nedelje), svoja lestvica (napake `asc`, nato čas), svoj **tedenski** niz
  (zaporedne nedelje), statistika napak 0–5. **Ne šteje** v popolni, super ali ultra dan in ne v niz običajnih Skupin.
- **Generator:** posploši `groups.generate` na parametra `size` in `count` (privzeto 4/4, da so obstoječe uganke in testi
  bajtno enaki — dodaj test, da je `generate(heroes, seed, date)` enak kot pred spremembo za 50 znanih seedov/datumov).
  Mega uporablja profil vikenda, a s 5 kategorijami (npr. `d` = 1, 2, 3, 4, 5) in vsaj **dve** zavajajoči skupini.
  Kategorije morajo imeti ≥ 5 izključnih kandidatov; če jih je premalo, generator poskusi drugo kombinacijo (ne zmanjšaj
  zahtev enoličnosti). `validatePuzzle` in `decoys` naj delata za oba formata. Test na 1000 nedeljskih seedih.
- Pravila (`step`, `judge`) posploši na `size`/`count`/`lives`; »Ena manjka!« = `size − 1` pravilnih. Pravila so v JS **in**
  SQL — popravi obe in dodaj test, da se ujemata (fiksture kot `tests/fixtures/herodle-compare.json`).
- **Zaščita:** tabela `herodle_groups_mega (date primary key check (extract(isodow from date) = 7), tiles text[25], groups jsonb)`,
  za `anon`/`authenticated` **ni berljiva**; uvoz prek `tools/herodle-groups.mjs --mega` (isti skrivni seed iz okolja,
  ločen niz seeda) za naslednjih 52 nedelj, idempotentno, pretekle in današnja nedelja se ne prepišejo. RPC-ji: razširi
  obstoječe (`herodle_groups_today`, `herodle_check`, `herodle_hint`, `herodle_reveal`) z načinom `skupine-mega`, ne podvajaj
  logike (skupne `private.herodle_groups_*` funkcije s parametrom tabele/velikosti). `skupine-mega` dodaj v vse
  `check (mode in …)`, `herodle_guard` in `EVERY_MODE_IDS` (NE v `ALL_MODE_IDS`/`FILL_ORDER`). Guard zavrne ne-nedeljske datume.
- Offline: isti generator z javnim seedom `herodle-skupine-mega:<date>`; dnevi pred uvozom (`MEGA_ONLINE_FROM`) se generirajo
  lokalno brez klica strežnika (kot `ONLINE_FROM` pri Skupinah — ne ponovi napake 400 iz prompta 43).
- Arhiv 📅: pretekle nedelje (stolpec 🧩); vadba ♾️: možnost »Mega 5×5« z naključnim seedom. Herodex kot pri Skupinah.
- Postavitev 5×5 mora delovati na **telefonu 375 px** (manjša pisava, imena v dveh vrsticah, brez vodoravnega drsenja);
  žeton ≥ 44 px visok.

## 2. Namig za življenje 💡 (oba načina)

- Gumb »💡 Namig« razkrije **ime najlažje še nenajdene skupine** (najnižja stopnja) — samo ime in barvo, ne članov. Stane
  **1 življenje**. Dovoljen le, če ima igralec vsaj 2 življenji (namig ne sme končati igre); največ 1 namig na uganko v
  običajnih Skupinah, 2 v mega. Pred uporabo kratka potrditev (»Porabi 1 ❤️?«).
- Razkrito ime ostane vidno nad mrežo (»Iščeš: …«), dokler skupina ni najdena; preživi osvežitev strani.
- Rezultat za lestvico: namig šteje kot napaka (ker stane življenje). Dosežek `brez-napake` zahteva 0 napak **in** 0 namigov.
- Deljenje: 💡 v vrstici rezultata in kot ločena vrstica na mestu, kjer je bil namig porabljen, npr.
  `Herodle #160 · 👥 Skupine 1 ❤️‍🩹 💡`.
- Online: namig vrne strežnik (`herodle_check(mode, date, 'hint')` ali nova `herodle_groups_hint` — izberi bolj čisto in
  zapiši v README), v `herodle_progress` shrani `hints` (jsonb seznam indeksov skupin) in zmanjša življenja v isti transakciji.
  Odgovor ne sme vsebovati članov skupine. Drugi namig, ko ni več dovoljen → `no_hint`. Offline: isto v `groups.step`.
- Statistika: delež iger z namigom.

## 3. Skupine prijateljev 👫 (online; offline le lokalni profili, kot `herodex.friendsHtml`)

- Po **koncu lastne uganke** (rešena ali izgubljena) se pod mrežo pokaže plošča »Prijatelji danes« (za oba načina):
  - vrstica na igralca (avatar prek `ui.who`): barvni kvadratki skupin v vrstnem redu, kot jih je našel, število napak, 💡,
    ❌ če ni rešil; igralci, ki še igrajo, kot »igra …« brez podrobnosti;
  - pri vsaki skupini: **kdo jo je našel prvi** (najzgodnejši čas najdbe med prijatelji, 🥇 ob imenu skupine);
  - **»Najtežja skupina dneva«** = skupina, ki jo je pred koncem igre našel najmanjši delež vseh igralcev (ne le
    prijateljev; ob enakem deležu višja stopnja). Pokaži delež (»našlo jo je 38 %«).
- Pred koncem lastne uganke plošča **ni dostopna** (strežnik vrne `not_finished`) — nič ne sme izdati skupin ali vrstnega reda.
- Podatki: v `herodle_progress` dodaj `found_at` (jsonb časov najdb, vzporedno s `found`), piše samo RPC. Nov RPC
  `herodle_groups_friends(p_mode, p_date)` (security definer, `search_path = ''`) vrne le agregirane podatke in vrstice
  igralcev z ne-tajnimi polji; obstoječi dnevi brez `found_at` → »prvi« se ne pokaže, ostalo deluje. Razširi
  `herodle_day_stats` za `skupine` in `skupine-mega` (igralci, rešenih, porazdelitev napak, delež najdbe po skupini) —
  zdaj Skupine nimajo agregata dneva.
- Prikaži tudi v statistiki dneva (`stats-day.js`) in v arhivu za pretekle dni.

## 4. Razlaga po koncu 🔎

- Ko je uganka končana (ali razkrita), pri vsaki skupini, ki je bila zavajajoča (`decoys()`), kratka razlaga iz podatkov,
  npr. »**Batman** je iz Gothama kot ta četverica, a spada v *Detektivi*.« (lik iz `extra` + ime zavajajoče kategorije +
  njegova prava skupina). Brez ročno pisanih trditev; besedilo sestavi iz oznak kategorij, ki jih pregledaš, da se lepo
  berejo v stavku (po potrebi dodaj kategorijam polje `phrase`, npr. `'iz Gothama'`).
- Pri vsaki skupini tudi gumb »Zakaj?«, ki pokaže pravilo kategorije in pri vsakem članu ustrezno polje (npr. »prvi strip
  1962«, »ekipa: X-Men«), da igralec preveri.
- Ker so po koncu skupine znane, `decoys` lahko teče na odjemalcu (`heroes.js` je javen); strežnik ne potrebuje sprememb.
- Test: razlaga ne vsebuje trditve, ki ni resnična po podatkih (za 500 seedov preveri, da lik iz razlage res ustreza
  zavajajoči kategoriji in da je v navedeni pravi skupini).

## 5. Prijava sporne skupine 🚩 in popravek

- Po koncu uganke pri vsaki skupini majhen gumb »🚩 Prijavi« → kratek obrazec: razlog (*lik ne sodi zraven*, *še en lik bi
  ustrezal*, *napačno ime*, *drugo*), izbira lika (neobvezno), opomba do 200 znakov. Ena prijava na igralca na skupino na dan.
- Tabela `herodle_group_reports (id, user_id, date, mode, group_id, hero_id, reason, note, created_at, resolved)`;
  vstavlja le RPC `herodle_group_report(...)`, ki preveri, da je igralec uganko končal, da `group_id` res obstaja v uganki
  dneva in omejitev (npr. največ 10 prijav na dan na igralca). Igralci prijav **ne berejo** (RLS brez `select` pravil).
- Orodje `tools/herodle-reports.mjs` (Supabase ključ iz okolja, nikoli v repo): izpiše odprte prijave, združene po
  kategoriji in liku, s številom prijav in opombami, ter predlog popravka (»prestavi `x` iz `ids` v `unsure` v `r:…`«).
  Po popravku `--resolve <id>` označi prijave kot rešene.
- **Popravek uvoženih ugank:** ko se spremeni `groups-curated.js` ali `heroes.js`, že uvožene prihodnje uganke lahko
  postanejo neveljavne. Dodaj `tools/herodle-groups.mjs --revalidate` (za obe tabeli): z `validatePuzzle` preveri vse
  **prihodnje** dni (od jutri naprej) in neveljavne ponovno ustvari z novim skrivnim seedom (originalni seed ni shranjen —
  glej `PROGRESS.md`, prompt 43). Pretekle in današnje uganke se nikoli ne spremenijo. Izpiši, koliko dni je bilo
  zamenjanih. Preizkusi na kopiji (lokalni tabeli ali `--dry-run`).
- V `games/herodle/README.md` zapiši postopek: prijava → `herodle-reports.mjs` → popravek v `groups-curated.js` → testi →
  `--revalidate` → commit.

## 6. Dosežki, XP, naloge

- Dosežki:
  - `mega`: Mega možgani — reši nedeljski mega izziv
  - `mega-brez-napake`: Popolna nedelja — mega izziv brez napake in brez namiga
  - `prvi-v-druzbi`: Bliskovit vid — med prijatelji prvi najdi kozmično (stopnja 4) skupino dneva
  - `pozorno-oko`: Pozorno oko — najdi najtežjo skupino dneva, ki jo je našlo manj kot 25 % igralcev (vsaj 4 igralci)
- XP: mega 25 (+15 brez napake in namiga); namig ne zmanjša XP za rešitev, le izgubi bonus brez napake.
- Naloge (najprej preveri `shared/quests.js`, `from` = dan izvedbe):
  - `w` »Reši nedeljski mega izziv Herodla« → `herodle:groups-mega`, target 1
  - `m` »Reši Skupine Herodla brez namiga« → `herodle:groups-nohint`, target 1

### Prioritete, če zmanjkuje časa
Posplošen generator in pravila (4×4 nespremenjen, test) → mega offline (mreža 5×5 na telefonu) → namig (JS + SQL) → mega v
Supabaseu (tabela, uvoz 52 nedelj, RPC-ji) → razlaga po koncu → prijava + `herodle-reports.mjs` → `--revalidate` → prijatelji
in agregat dneva → arhiv, vadba, Herodex za mega → dosežki in naloge. Kar ne gre, zapiši v `PROGRESS.md` pod »Ni narejeno«.

## Kenney asseti
Kenney: ne — vse uporablja obstoječe žetone likov, teme in sintetizirane zvoke (`sound.js`).

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija za ta prompt: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja.
2. `shared/README.md` — API (`hub`, `ui`).
3. `games/herodle/README.md` (vmesnik načina, Skupine, zaščita, arhiv) in kodo (`main.js`, `daily.js`, `groups.js`,
   `groups-curated.js`, `modes/skupine.js`, `share.js`, `practice.js`, `herodex.js` (prijatelji), `stats-day.js`, `store.js`,
   `supabase/games/herodle.sql` (konec: prompt 43), `tools/herodle-groups.mjs`, `tests/herodle5.js`).
4. `prompts/43-herodle-skupine.md` in v `PROGRESS.md` sekcijo »Način Skupine« (dnevnik, ročne kategorije v dvomu).

### Tehnično
- Vse v `games/herodle/` (posplošen `groups.js`, `modes/skupine.js` za oba formata ali tanek `modes/skupine-mega.js`, ki
  ga uporabi — ne podvajaj), **brez build koraka**, ES moduli, relativne poti, besedila v slovenščini. Uporabi obstoječe
  komponente (žeton lika, kartica, komentator, zvok, deljenje, teme, `prefers-reduced-motion`). Dotik: veliki žetoni,
  `touch-action: manipulation`, brez hover-only.
- Po vsaki uganki `hub.reportGame({ won, players: 1, score, daily })` (`daily: false` za arhiv in vadbo); dogodki s
  `hub.reportEvent('herodle:<ime>', vrednost)`. Stanje (tudi namigi) se sinhronizira kot pri ostalih načinih — napredek
  nikoli samo v `localStorage`.
- SQL v `supabase/games/herodle.sql` (idempotentno, RLS, predpona `herodle_`, `security definer` funkcije s
  `set search_path = ''`, `revoke` od `public, anon`). Pri zamenjavah v SQL ne uporabljaj PowerShell `-replace` ali JS
  `replace` z nizom (pokvari `$$`); uporabi Edit. Če imaš Supabase MCP orodja, poženi kot migracijo, uvozi mega uganke in
  preveri `get_advisors` (security + performance); sicer napiši v `PROGRESS.md`, kaj mora uporabnik pognati (tudi skrivni seed).
- Testi (nova `tests/herodle6.js` ali naslednja prosta, vključena v `tests/tests.js`): 4×4 bajtno nespremenjen, enoličnost
  5×5 (1000 nedelj), ≥ 2 zavajajoči v mega, pravila 5×5 (»Ena manjka!« pri 4/5), namig (stane življenje, ni dovoljen pri
  1 življenju, omejitev števila, razkrije najnižjo nenajdeno stopnjo, preživi osvežitev), JS = SQL pravila na fiksturah,
  razlaga resnična, deljenje brez imen (tudi 💡), mega ne vpliva na popolni/super dan in niz Skupin, arhiv ne vpliva na niz.
  **Vsi obstoječi testi ostanejo zeleni.**

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri in na dashboardu (tudi arhiv dni pred uvozom mega).
3. `node tests/run-node.mjs` in `tests.html` uspešni.
4. Offline (`?offline=1`): običajne Skupine kot prej; namig (potrditev, −1 ❤️, ime ostane po osvežitvi, zavrnjen pri
   1 življenju); mega v nedeljo prek `?date=` (rešena brez napake, z napakami, poraz s 5), med tednom zavihek z odštevanjem;
   razlaga in »Zakaj?« po koncu; vadba mega; arhiv pretekle nedelje.
5. S Supabaseom (testna profila, da je plošča prijateljev smiselna): v zavihku Network preveri, da pred koncem noben odziv
   ne vsebuje skupin, članov ali podatkov prijateljev; namig vrne le ime; `herodle_groups_mega` in `herodle_group_reports`
   tujemu igralcu nista berljivi; prijava pred koncem in podvojena prijava zavrnjeni; »Prijatelji danes«, »prvi« in
   »najtežja skupina dneva« se pravilno izračunajo; `--revalidate --dry-run` na prihodnjih dneh brez napak.
6. Izgled na **telefonu (375×812)** in **namizju**, vse teme; mreža 5×5 z dolgimi imeni brez vodoravnega drsenja. Posnemi
   zaslone, sam jih preglej in popravi, kar je neurejeno.
7. Posodobi `games.json` (opis, dosežki, naloge, lestvica Mega; test sheme uspe), `PROGRESS.md`, `games/herodle/README.md`
   (mega, namig, prijatelji, razlaga, prijave in postopek popravka) in `../herodle.md`.
8. Testne profile in njihove vrstice (tudi prijave) v produkcijski bazi na koncu **izbriši** (uganke pusti).
9. Stanje tega prompta v `prompts/README.md` (tudi »Kaj lahko poženem zdaj«), na vrhu prompta in v `PREDLOGI-IGER.md`
   (točka 70 → ✅).
10. **Commit** na `main` z opisnim sporočilom. Ne pushaj. Po koncu ustavi strežnik in zapri zavihke.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati mega izziv in namig, kaj moram narediti v Supabaseu (tudi
skrivni seed za mega), kako obdelam prijave in kaj ni bilo preverjeno.
