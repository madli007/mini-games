# Prompt za AI agenta: Herodle — dnevna načina Vsiljivec in Časovni trak, ultra dan 🕵️⏳

> **Stanje:** ✅ narejeno — commit `8426cb5` (17. 12. 2026). Drugi del točke 69 v `PREDLOGI-IGER.md`; prvi del je prompt 67.

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/68-herodle-vsiljivec-trak.md in ga v celoti izvedi.«**
>
> Ozadje: Herodle ima dnevne načine z likom dneva (Klasika, Emoji, Kostum, Dosje, Opis, Silhueta) in uganko dneva Skupine
> (generator v `groups.js` s kategorijami iz podatkov in ročnimi v `groups-curated.js`, zaščita s skrivnim seedom na
> Supabaseu). Zavihki so v dveh skupinah »Ugani lik« in »Uganke« (prompt 67). Ta prompt doda **dve novi uganki dneva**
> v skupino »Uganke«:
> - **Vsiljivec 🕵️** — 5 likov, eden ne sodi zraven; hiter način s 5 rundami,
> - **Časovni trak ⏳** — razvrsti 5 likov po letu prvega nastopa; 3 poskusi z barvami,
>
> in **ultra dan** (vsi dnevni načini isti dan).
>
> **Obstoječi načini se ne spremenijo**: liki in uganke dneva, lestvice, nizi, popolni in super dan ter vsi testi ostanejo
> veljavni. Mehanike so splošne; ime, barve in videz so **naši**.

---

## Kaj se spremeni pri vnosu igre
- Kratek opis v `games.json` (do 160 znakov) omeni vsiljivca in časovni trak.
- Novi dosežki, naloge in lestvici obeh načinov.

---

## 1. Vsiljivec 🕵️ (`vsiljivec`)

- Dnevna uganka = **5 rund**. V vsaki je 5 žetonov likov (ime + trak barve kostuma); 4 si delijo kategorijo, peti je
  **vsiljivec**. En dotik = odgovor (brez potrditve, a z 0,3 s animacijo izbora; po izboru ni preklica).
- Po vsaki rundi: pravilno/napačno, **ime kategorije** in kratek razlog za vsiljivca (»Iz Gothama, a ni zlobec« — kjer
  obstaja zavajajoča podobnost, sicer samo »Ni član: …«). Gumb »Naprej«; čas med razlago se ne šteje.
- Rezultat = število pravilnih (0–5) in čas (vsota časov od prikaza runde do dotika). Lestvica: več pravilnih bolje, nato
  krajši čas (preveri `ui.leaderboard` / `tabs[].format`, kako to zapisati v en `score`, npr. `pravilni * 10^6 − ms`
  ali `meta`). Ena napačna runda ne konča igre.
- **Generator (`oddone.js`, čista logika, deterministična iz seeda), uporabi kategorije iz `groups.js`:**
  - izberi kategorijo K in 4 zanesljive člane (`ids`, ne `maybe`), vsiljivca V, ki **zanesljivo ni** v K (ni niti v
    `maybe`);
  - **enoličnost:** nobena druga kategorija iz celotnega nabora ne sme veljati za drugo četverico iz teh 5 likov (sicer bi
    bil lahko vsiljivec kdo drug) — preveri vseh 5 možnih četveric; test na 2000 seedih;
  - **zanimivost:** vsiljivec naj bo, kadar je mogoče, podoben (isti univerzum, ali ustreza zavajajoči kategoriji, ki jo
    izpolnijo 3 od 4 članov), ne očitno tuj;
  - 5 rund z naraščajočo težavnostjo (`d` kategorije 1 → 5, profil tedna kot pri Skupinah: med tednom lažje, vikend
    težje), brez ponovitve kategorije ali lika v istem dnevu; liki po `fameDist` do `dayFame`.
- Zaščita kot Skupine: `tools/herodle-oddone.mjs` (ali razširi `herodle-groups.mjs`) s skrivnim seedom iz okolja ustvari
  365 dni → tabela `herodle_oddone (date, rounds jsonb)` nedostopna `anon`/`authenticated`; RPC vrne runde **brez rešitve**
  (5 id-jev premešanih), `herodle_check('vsiljivec', datum, 'runda:id')` vrne pravilnost, kategorijo in razlog ter v
  `herodle_progress` šteje odgovore in čas (piše samo RPC; isti krog drugič → zavrnjeno). Čas meri odjemalec (na časten
  način), strežnik zapiše le, da je runda odgovorjena. Offline: isti generator z javnim seedom.
- Testi: enoličnost, deterministika, ni ponovitev v dnevu, težavnost po dnevu, razlog ne vsebuje napačnih trditev (generiran
  iz podatkov), deljenje brez imen.

## 2. Časovni trak ⏳ (`trak`)

- 5 likov v premešanem vrstnem redu; igralec jih razvrsti od najstarejšega do najnovejšega. **Povleci** (pointer events,
  deluje na dotik) **in** gumba ↑↓ na vsakem žetonu (dostopno brez vlečenja). »Potrdi«.
- Po potrditvi: 🟩 pravilno mesto, 🟨 sosednje mesto (±1), ⬛ dlje. Zelena mesta se zaklenejo. **3 poskusi**; po koncu se
  pokažejo letnice. Rezultat = poskusi (1–3, neuspeh = 4; `asc`), ob enakem odloči čas.
- Merilo dneva (eno na dan, pokaže se pred začetkom): **leto prvega stripa** (`firstComic`, vsi liki) ali **leto debija v
  MCU** (`mcuDebut`, le liki MCU brez `unsure` za to polje); razmerje približno 4 : 3, nedelja vedno MCU.
- Generator (`timeline.js`, čista logika): 5 likov z **različnimi** leti (pri `firstComic` razmik vsaj 1 leto, na težke dni
  dovoljeni bližji, med tednom vsaj 3 leta med sosedi); liki brez `unsure` za uporabljeno polje; težavnost po dnevu
  (`dayFame`, razpon let); brez likov, ki so bili isti dan lik dneva v kateri koli Klasiki (da ne izda odgovora).
- Ker so letnice javne v `heroes.js`, je to **uganka znanja, ne skrivnost** — vrstni red vseeno preverja strežnik
  (`herodle_timeline (date, ids text[5], key text)` s skrivnim seedom, RPC vrne le premešane id-je in merilo; `herodle_check`
  vrne barve za poskus in šteje poskuse). Offline: javni seed. Zapiši v README.
- Testi: enolična rešitev (različna leta), barvanje (vključno s primerom, ko se zaklenjen žeton ne premakne), deterministika,
  merilo po dnevu, liki z `unsure` izključeni.

## 3. Zavihki, deljenje, ultra dan

- Oba načina v skupino »Uganke« (za Skupinami). »Naslednji način →« gre po vrsti čez obe skupini. `?nacin=vsiljivec`,
  `?nacin=trak`.
- Deljenje brez imen:
  - `Herodle #171 🌶️🌶️ · 🕵️ Vsiljivec 4/5 · 38 s` + vrstica `🟩🟩🟥🟩🟩`,
  - `⏳ Trak 2/3 (MCU)` + ena vrstica kvadratkov na poskus.
  Oba v *Deli vse današnje*.
- **Ultra dan** = isti dan rešeni vsi dnevni načini: popolni dan (Klasika katerega koli bazena + Emoji + Kostum + Dosje) +
  Opis + Silhueta + Skupine + Vsiljivec (≥ 4/5 pravilnih) + Trak. **Popolni in super dan se ne spremenita.** Ultra dan: +30 XP,
  dogodek `herodle:ultra-day`, `store.ultraDays`, vrstica »💎 Ultra dan« pri »Deli vse današnje«, dosežek. Seznam načinov
  ultra dneva naj bo ena konstanta (`ULTRA_MODES`), da ga prihodnji načini razširijo brez sprememb za nazaj (dnevi pred
  dnevom izvedbe se ne preračunajo).

## 4. Arhiv, vadba, Herodex, statistika

- Arhiv 📅 (od dneva izvedbe) in vadba ♾️ (naključni seed) za oba načina; ne štejeta za niz, lestvico in statistiko.
- Herodex: v Vsiljivcu se vsi liki pravilno rešene runde zabeležijo kot 👁️ viden (ne odkrit — niso bili uganjeni);
  v Traku pravilno razvrščenih 5 likov kot 👁️. Klik na lik po koncu odpre kartico »Dosje razkrit«.
- Statistika: Vsiljivec histogram pravilnih (0–5) in povprečni čas; Trak histogram poskusov. Statistika dneva in
  »Prijatelji danes« podpirata oba.

## 5. Dosežki, XP, naloge

- Dosežki:
  - `jastreb`: Jastrebje oko — Vsiljivec 5/5
  - `blisk`: Blisk — Vsiljivec 5/5 v manj kot 30 s
  - `zgodovinar`: Zgodovinar — Trak v prvem poskusu
  - `ultra-dan`: Ultra dan — isti dan reši vse dnevne načine
- XP: Vsiljivec 2 na pravilno rundo (+5 za 5/5), Trak 15 (+10 v prvem poskusu), +5 na težak dan; ultra dan +30.
- Naloge (najprej preveri `shared/quests.js`, `from` = dan izvedbe):
  - `m` »Odigraj Vsiljivca v Herodlu« → `herodle:oddone`, target 1
  - `h` »Reši Časovni trak Herodla v prvem poskusu« → `herodle:timeline-first`, target 1
  - `w` »Doseži ultra dan v Herodlu« → `herodle:ultra-day`, target 1

### Prioritete, če zmanjkuje časa
Generator Vsiljivca z enoličnostjo + testi → način offline → generator in način Traka (vlečenje + ↑↓) → zaščita v Supabaseu →
zavihki in deljenje → ultra dan → arhiv in vadba → Herodex in statistika → dosežki in naloge. Kar ne gre, zapiši v
`PROGRESS.md` pod »Ni narejeno«.

## Kenney asseti
Kenney: ne, ker oba načina uporabljata obstoječe žetone likov in sintetizirane zvoke (`sound.js`).

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija za ta prompt: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja.
2. `shared/README.md` — API (`hub`, `ui`).
3. `games/herodle/README.md` (vmesnik načina, Skupine, zaščita, arhiv) in kodo (`main.js`, `daily.js`, `logic.js`,
   `groups.js`, `groups-curated.js`, `modes/skupine.js`, `share.js`, `practice.js`, `herodex.js`, `stats-day.js`,
   `supabase/games/herodle.sql`, `tools/herodle-groups.mjs`).
4. `prompts/43-herodle-skupine.md` in `prompts/67-herodle-opis-silhueta.md`.

### Tehnično
- Vse v `games/herodle/` (`modes/vsiljivec.js`, `modes/trak.js`, `oddone.js`, `timeline.js`), **brez build koraka**,
  ES moduli, relativne poti, besedila v slovenščini. Uporabi obstoječe komponente (žeton lika, kartica, komentator, zvok,
  deljenje, teme, `prefers-reduced-motion`); ne podvajaj. Dotik: veliki žetoni, `touch-action: manipulation`, brez
  hover-only; vlečenje ne sme drsati strani.
- Po vsaki uganki `hub.reportGame({ won, players: 1, score, daily })` (`daily: false` za arhiv in vadbo); dogodki s
  `hub.reportEvent('herodle:<ime>', vrednost)`. Stanje dneva se sinhronizira kot pri ostalih načinih.
- SQL v `supabase/games/herodle.sql` (idempotentno, RLS, predpona `herodle_`); id-ja dodaj v `EVERY_MODE_IDS`, vse
  `check (mode in …)` in `herodle_guard` (NE v `ALL_MODE_IDS`/`FILL_ORDER` — nimata lika dneva). Pravila (`step`) so v JS
  **in** SQL — pri spremembi popravi obe. Če imaš Supabase MCP orodja, poženi kot migracijo, uvozi uganke in preveri
  `get_advisors` (security + performance); sicer napiši v `PROGRESS.md`, kaj mora uporabnik pognati (tudi skrivni seed).
- Testi v `tests/tests.js` (lahko nova `tests/herodle7.js`): vse zgoraj + ultra dan (tudi da popolni in super dan ostaneta
  enaka), deljenje brez imen, arhiv ne vpliva na niz. **Vsi obstoječi testi ostanejo zeleni.**

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni.
4. Offline (`?offline=1`): Vsiljivec 5/5 in z napakami, osvežitev sredi runde (odgovorjene runde ostanejo, čas se ne
   ponastavi na 0 za že odgovorjene); Trak v 1. poskusu, v 3. in neuspeh, vlečenje z miško in na dotik, gumba ↑↓; merilo
   MCU in strip (drug dan prek `?date=`); ultra dan (vsi načini prek `?date=` na en dan); ostali načini delujejo kot prej.
5. S Supabaseom: v zavihku Network preveri, da pred odgovorom noben odziv ne vsebuje vsiljivca, kategorije ali pravilnega
   vrstnega reda; tabeli ugank tujemu igralcu nista berljivi; ponoven odgovor na isto rundo je zavrnjen.
6. Izgled na **telefonu (375×812)** in **namizju**, vse teme; zavihki v dveh skupinah z 9 načini. Posnemi zaslone, sam jih
   preglej in popravi, kar je neurejeno.
7. Posodobi `games.json` (opis, dosežki, naloge, lestvici; test sheme uspe), `PROGRESS.md`, `games/herodle/README.md`
   (načina, generatorja, zaščita, ultra dan) in `../herodle.md`.
8. Testne profile in vrstice v produkcijski bazi na koncu **izbriši** (uganke pusti).
9. Stanje tega prompta v `prompts/README.md` (tudi »Kaj lahko poženem zdaj«), na vrhu prompta in v `PREDLOGI-IGER.md`
   (točka 69 → ✅, ko sta 67 in 68 narejena).
10. **Commit** na `main` z opisnim sporočilom. Ne pushaj. Po koncu ustavi strežnik in zapri zavihke.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati oba načina, kaj moram narediti v Supabaseu (tudi skrivni
seed) in kaj ni bilo preverjeno.
