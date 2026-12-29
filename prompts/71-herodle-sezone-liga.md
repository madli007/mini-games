# Prompt za AI agenta: Herodle — sezone in liga tedna 🗓️🏆

> **Stanje:** ✅ narejeno (29. 12. 2026, commit `COMMIT71`) — predpogoj 42 ✅ (2. del točke 71 v `PREDLOGI-IGER.md`). Priporočeno po 70 (grb in značke se lepo
> povežejo), a ni nujno. Če so 67, 68 ali 69 že narejeni, njihovi dnevni načini štejejo v ligo (vse iz `EVERY_MODE_IDS`).

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/71-herodle-sezone-liga.md in ga v celoti izvedi.«**
>
> Ozadje: Herodle ima več dnevnih načinov (Klasika v 3 bazenih, Emoji, Kostum, Dosje, Skupine …), vsak s svojo lestvico
> (`game_scores`, seed `datum:način`), nizom in statistiko; razpored likov z različicami (`ROSTER_V1`, V2 od 29. 11. 2026,
> `private.herodle_fill`, težavnost tedna 🌶️). Igralci pa nimajo **dolgoročnega cilja čez teden in mesec**. Ta prompt doda:
> 1. **Sezone** — mesečna tema (npr. »Zlobni december«) z nalogami, sezonskim trakom napredka, dosežki in okvirjem za avatar,
>    razpored rahlo daje prednost likom teme,
> 2. **Ligo tedna** — točke za mesto v vsakem dnevnem načinu, tedenska lestvica čez vse načine, zmagovalec dobi značko.
>
> **Obstoječe se ne spremeni**: pretekli in **današnji** liki dneva (online in offline), lestvice načinov, nizi, popolni/super
> dan, težavnost tedna in vsi testi ostanejo veljavni.

---

## Kaj se spremeni pri vnosu igre
- Kratek opis v `games.json` lahko omeni sezone in ligo; nova lestvica »🏆 Liga tedna«, dosežki, naloge (spodaj).
- Okvirji (`frame`) in značka v `shared/cosmetics.js` + SQL blok (`node tools/shop-sql.mjs --write`).

---

## 1. Sezone 🗓️

### Koledar tem
- Nova datoteka `games/herodle/seasons.js` (čista logika): `seasonOf(date)` → `{ id: '2026-12', theme, name, emoji, from, to }`.
  **12 tem**, ki se ponavljajo vsako leto (ena na koledarski mesec, Europe/Ljubljana). Tema = **predikat nad podatki**
  `heroes.js` (ponovno uporabi kategorije iz `groups.js`, kjer obstajajo), npr.:
  december »Zlobni december« (zlobci in antijunaki), januar »Kozmični januar« (vesolje, kozmični izvor), februar »Duo meseca«
  (liki s skupnim glavnim nasprotnikom / pari), marec »Mutantski marec« (mutanti, X-Men), april »Tehnični april« (tehnologija),
  maj »Magični maj« (magija, mistika), junij »Ulični junij« (Netflix, Defenders), julij »Bogovi poletja« (bogovi, Asgard,
  Eternals), avgust »Gotham in prijatelji« (DC), september »Šolski september« (najstniki, Teen Titans, Young Avengers), oktober
  »Grozljivi oktober« (pošasti, nadnaravno), november »Ekipni november« (Avengers + Justice League). Imena so **naša**;
  vsako temo preveri: **vsaj 20 likov** v predikatu (test), sicer jo razširi.
- Zlobni december začne že **v tekočem decembru 2026** (prikaz, naloge, trak), le pristranskost razporeda (spodaj) velja šele
  od **jutri** (dan izvedbe + 1).

### Rahla prednost likom teme v razporedu
- Pravilo: v `fillWindow` med kandidati z **najmanjšo** `fameDist` imajo liki teme prednost **le v delu dni** (npr. hash dneva
  in načina < 0,35 → ~2–3 liki teme na teden na način), sicer kot prej. Težavnost tedna ima vedno prednost pred temo
  (test ≥ 90 % dni po pravilu težavnosti mora ostati izpolnjen). Načini brez lika dneva (Skupine) niso pristranski; po želji
  generator Skupin enkrat na teden izbere kategorijo teme, če obstaja (ne obvezno).
- **Offline:** nova različica razporeda `ROSTER_V3_FROM` = jutri. Za like do tega dne fiksni posnetek kot pri V1/V2
  (`tests/fixtures/herodle-offline-v2.json` ali razširi obstoječo), da so pretekli in današnji offline liki **bajtno enaki**.
  Zamrzni trenutni seznam likov (`ROSTER_V2`), kot predpisuje `games/herodle/README.md` → »Dodajanje likov«.
- **Online:** isto pravilo v `private.herodle_fill` (SQL, tema kot seznam id-jev v tabeli `herodle_season_heroes(season, hero_id)`,
  ki jo napolni `tools/herodle-sql.mjs`). Ob uvozu se kot doslej izbrišejo in znova napolnijo **samo dnevi > danes**.
  JS in SQL pravilo se ujemata (test na fiksturi: isti vhod → isti lik za 60 prihodnjih dni).
- Igralec ne sme iz teme izvedeti lika dneva: tema je javna, a bazen je velik (≥ 20); oznaka »🗓️ lik teme« se na kartici pokaže
  šele **po** rešitvi.

### Sezonski trak in naloge
- **Sezonske točke** (SP) se zbirajo ves mesec: rešen dnevni način +3, rešen lik teme (dnevno, arhiv ali vadba) +2, popolni dan +5,
  Skupine s kategorijo teme +2, sezonska naloga +10. Izračun iz zgodovine (`store.historyEntries()`), ne s posebnim števcem, da
  je odporen na več naprav; rezultat shrani v sinhronizirano stanje (`herodle_state` / `game_saves`), nikoli samo lokalno.
- Trak: 🥉 30 SP · 🥈 80 SP · 🥇 150 SP (preveri z meritvijo: aktiven igralec, ki vsak dan reši 3 načine, doseže 🥇 v ~3 tednih;
  zapiši izračun v `PROGRESS.md`). Nagrade: 🥉 20 kovancev, 🥈 40 kovancev, 🥇 dosežek in okvir (spodaj). Nagrade le enkrat na
  sezono (`season-claimed`).
- Prikaz: v glavi Herodla trak sezone (emoji teme, ime, »92/150 SP«, dni do konca); klik odpre okno sezone: opis teme (naš stavek),
  koliko likov teme imaš v Herodexu (`n/of`), naloge, nagrade, pretekle sezone z doseženo stopnjo.
- **Sezonske naloge** (ločene od hub nalog, vidne v oknu sezone, 3 na sezono, iz predloge): »Ugani 5 likov teme«, »Reši 3 dneve
  na težak dan«, »Odkrij 3 nove like teme v Herodexu«. Napredek iz zgodovine, nagrada SP.
- Hub naloga (preveri `shared/quests.js`, `from` = dan izvedbe): `w` »Ugani 2 lika meseca v Herodlu« → `herodle:season-hero`, target 2.

### Okvir za avatar
- Za vsako temo okvir v `shared/cosmetics.js` (kind `frame`, `price: 0`, `unlock: { achievement: 'herodle:sezona-<tema>' }`,
  npr. `frame-herodle-zlobni`), CSS v `shared/cosmetics.css` (barve teme, ob `prefers-reduced-motion` brez animacije). Dosežek
  `sezona-<tema>` = 🥇 v sezoni te teme (katero koli leto). Najmanj okvir za december; ostalih 11 lahko preprostejših (ista
  oblika, druga barva in emoji) — kar ne gre, zapiši pod »Ni narejeno« (dosežek naj kljub temu obstaja).
- Splošni dosežki: `sezona-prva` (prvič 🥇 v sezoni), `sezone-4` (🥇 v 4 različnih temah).
- V trgovini se okvir aktualne sezone pokaže z oznako »Ta mesec v Herodlu« (če trgovina to podpira brez spremembe sheme; sicer
  le opis predmeta).

## 2. Liga tedna 🏆

- **Teden** = ponedeljek–nedelja po Ljubljani (enako kot tedenske naloge). Šteje vsak dnevni način iz `EVERY_MODE_IDS` (Klasika
  vsak bazen posebej) — **ne** arhiv in vadba.
- **Točke za mesto** v dnevni lestvici načina (najboljši rezultat igralca, isti vrstni red kot lestvica): 1. 10, 2. 8, 3. 6, 4. 5,
  5. 4, 6. 3, 7.–10. 2; vsak rešen način izven prvih 10 +1. Enak rezultat → enako mesto (oba dobita točke višjega mesta).
  Nerešen / predan način 0. Točke zapiši kot konstanto v JS **in** SQL (test, da se ujemata).
- Tedenska lestvica: vsota točk, ob enakosti več 1. mest, nato manjša skupna vsota poskusov. Prikaz: nov zavihek »🏆 Liga« v
  lestvici Herodla (`ui.leaderboard` `tabs`) ali lastno okno: mesto, `ui.who(p)`, točke, porazdelitev po načinih (ikone), 🥇
  število zmag dneva; preklop »Ta teden / Prejšnji teden«. Med tednom tudi »tvoje točke danes« po koncu dnevnega načina
  (»+8 🏆 v Emoji«), a šele ko so **vsi** prikazani podatki o drugih le iz lestvic, ki so že javne (ne izda lika).
- **Strežnik:** RPC `herodle_league(p_week date)` (security definer v `private`, ovojnica v `public`, `search_path = ''`) izračuna
  lestvico iz `game_scores` (`game = 'herodle'`, seed `datum:način` za 7 dni tedna), vrne vrstice s profilom (nickname, avatar,
  `equipped`) — največ 50 igralcev. Indeks, če ga potrebuje (preveri `explain`). Za tekoči teden so točke **tekoče** (dan se
  zaključi ob polnoči). Offline: isti izračun v JS iz lokalnih lestvic/profilov (`?igralec=`), ista funkcija `leaguePoints`.
- **Zmagovalec:** ko je teden končan, igralec(-ci) na 1. mestu z vsaj 3 igralci v ligi ob naslednjem odprtju Herodla vidijo
  »🏆 Zmagal si ligo tedna 49!« in dobijo dosežek `liga-zmaga` (prvič) ter štetje zmag (`liga-3`, `liga-10`), 50 kovancev
  (`hub.awardCoins(…, 'herodle-liga', 'liga-<leto>-<teden>')`, idempotentno). Značka 🏆 »Prvak lige« v `shared/cosmetics.js`
  (`unlock: { achievement: 'herodle:liga-zmaga' }`). Vsi ostali vidijo »Prvak prejšnjega tedna: X« in krono 👑 ob njegovem imenu
  v Herodlu ves naslednji teden. Ker je vse »na časten način«, odklep teče na odjemalcu po branju zaključenega tedna (strežnik
  vrne `final: true` le za pretekle tedne).
- Dosežek `liga-oder` (konec tedna v top 3). Naloga `w` »Zberi 30 točk v ligi tedna Herodla« → `herodle:league-points`
  (times = točke, poročaj ob vsakem rešenem dnevnem načinu iz tekoče lestvice; ob negotovosti poročaj le +1 za sodelovanje
  in nalogo poimenuj temu primerno — zapiši odločitev).
- Deljenje (»Deli vse današnje«): dodatna vrstica `🏆 Liga: 3. mesto · 42 točk` (brez imen drugih igralcev).

### Prioritete, če zmanjkuje časa
`seasons.js` (12 tem, test ≥ 20 likov) → `leaguePoints` (JS) + offline liga → RPC `herodle_league` + zavihek → zmagovalec, značka,
krona → sezonske točke in trak → okno sezone in naloge → pristranskost razporeda offline (V3, fikstura) in online (SQL) →
okvirji (december najprej). Kar ne gre, zapiši v `PROGRESS.md` pod »Ni narejeno«.

## Kenney asseti
Kenney: ne — teme so emoji in CSS, okvirji v `cosmetics.css`, zvoki iz `sound.js`.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija za ta prompt: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja.
2. `shared/README.md` — API (`hub`, `ui`, lestvice, kozmetika, naloge, `progress.js`).
3. `games/herodle/README.md` (razpored z različicami, težavnost tedna, Herodex, Skupine) in kodo (`logic.js` (`offlineHeroId`,
   `fillWindow`, `fameDist`, `dayLevel`), `roster.js`, `daily.js`, `main.js` (lestvica, »Deli vse današnje«), `store.js`,
   `collection.js`, `groups.js`, `supabase/games/herodle.sql` (`private.herodle_fill`), `tools/herodle-sql.mjs`, `shared/quests.js`,
   `shared/cosmetics.js`, testi `tests/herodle*.js`).
4. `prompts/41-herodle-liki.md` (različice razporeda, kako se ne spremenijo pretekli dnevi) in `prompts/42-herodle-zbirka.md`.

### Tehnično
- Vse v `games/herodle/` (+ kozmetika v `shared/`), **brez build koraka**, ES moduli, relativne poti, besedila v slovenščini.
  Uporabi obstoječe komponente (lestvica `ui.leaderboard`, `ui.who`, komentator, zvok, teme, `prefers-reduced-motion`). Dotik:
  veliki gumbi, `touch-action: manipulation`, brez hover-only.
- Napredek (SP, prevzete nagrade sezone, zmage lige) **nikoli samo v `localStorage`** — prek obstoječe sinhronizacije Herodla
  (`herodle_state`) ali `hub.loadSave`/`writeSave`.
- SQL v `supabase/games/herodle.sql` (idempotentno, RLS, predpona `herodle_`, `security definer` s `set search_path = ''`,
  `revoke` od `public, anon`). Pri zamenjavah v SQL ne uporabljaj PowerShell `-replace` ali JS `replace` z nizom (pokvari `$$`);
  uporabi Edit. Če imaš Supabase MCP orodja, poženi kot migracijo, ponovno napolni prihodnje dni in preveri `get_advisors`
  (security + performance); sicer v `PROGRESS.md` napiši, kaj mora uporabnik pognati in v katerem vrstnem redu.
- Testi (naslednja prosta `tests/herodleN.js`, vključena v `tests/tests.js`): koledar tem (vsak mesec, meje mesecev po Ljubljani,
  ≥ 20 likov), offline liki do vključno danes **bajtno enaki** (fikstura), delež likov teme v prihodnjih 60 dneh v pričakovanem
  razponu, težavnost tedna ≥ 90 %, JS = SQL pravilo razporeda na fiksturi, SP iz zgodovine (arhiv in vadba štejeta le za lik
  teme), nagrade sezone enkrat, `leaguePoints` (izenačenja, nerešeni, izven top 10), JS = SQL točke, zmagovalec le ob ≥ 3
  igralcih, idempotentna nagrada. **Vsi obstoječi testi ostanejo zeleni.**

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri, na dashboardu in v trgovini.
3. `node tests/run-node.mjs` in `tests.html` uspešni.
4. Offline (`?offline=1`, `?date=` za simulacijo, več profilov z `?igralec=`): trak sezone in okno, prehod meseca (31. 12. →
   1. 1.: nova tema, stara sezona v zgodovini), nagrade le enkrat, liga s 3 profili čez cel teden (zaključen teden → zmagovalec,
   značka, krona; poraženec vidi prvaka), ponovno odprtje ne podeli nagrade dvakrat.
5. S Supabaseom (testni profili): `herodle_league` za tekoči in pretekli teden, ne vrne nič, česar lestvice že ne kažejo;
   `herodle_season_heroes` in razpored nista izdala lika (Network); pretekli in današnji `herodle_daily` po ponovnem polnjenju
   **nespremenjeni** (primerjaj pred/po).
6. Izgled na **telefonu (375×812)** in **namizju**, vse teme Herodla; okvir v garderobi in ob imenu v lestvicah; posnemi zaslone,
   sam jih preglej in popravi, kar je neurejeno.
7. Posodobi `games.json` (dosežki, naloge, lestvica; test sheme uspe), `PROGRESS.md`, `games/herodle/README.md` (sezone, pravilo
   razporeda V3, liga, točke) in `../herodle.md`.
8. Testne profile in njihove vrstice v produkcijski bazi na koncu **izbriši** (razpored pusti).
9. Stanje tega prompta v `prompts/README.md` (tudi »Kaj lahko poženem zdaj«), na vrhu prompta in v `PREDLOGI-IGER.md`
   (točka 71 → ✅, ko sta 70 in 71 narejena; sicer »2. del ✅«).
10. **Commit** na `main` z opisnim sporočilom. Ne pushaj. Po koncu ustavi strežnik in zapri zavihke.

V končnem odgovoru kratko povzemi: kaj je narejeno, katera tema teče ta mesec in koliko likov ima, kako se računajo točke lige,
kaj moram narediti v Supabaseu (vrstni red skript, ponovno polnjenje) in kaj ni bilo preverjeno.
