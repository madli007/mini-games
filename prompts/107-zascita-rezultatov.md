# Prompt za AI agenta: Hub — zaščita pred goljufanjem, 1. del: pravila za rezultate v bazi

> **Stanje:** ⬜ čaka — predpogoj izpolnjen (01 ✅); od 106 ni odvisen

> Uporaba: v novi seji (delovna mapa = koren repoja) napiši
> **»Preberi prompts/107-zascita-rezultatov.md in ga v celoti izvedi.«**
> Izvede se samo **1. del**. Dela 2 in 3 sta spodaj opisana kot načrt; prompta zanju se napišeta po koncu prvega.

## Zakaj
Stran je javna na miniigre.si, zaščita pa je še »na časten način« (stanje po pregledu `supabase/schema.sql`, 1. 1. 2027):

| Kaj | Zdaj | Kaj lahko naredi goljuf iz konzole |
|---|---|---|
| `game_scores` | neposreden `insert`, preveri se samo lastnik | vpiše poljuben rezultat na poljubno lestvico, tudi za pretekle ali prihodnje dni |
| `achievements` | neposreden `insert`, naslov in ikono pošlje odjemalec | odklene vse dosežke in s tem predmete, ki jih zahtevajo |
| `award_xp` | 500 na klic, 5.000 na dan | vsak dan pobere največ brez igranja |
| `report_game`, `award_coins` | dnevna meja 120 kovancev | dobi dnevno mejo in lažne zmage v `play_log` |
| `quest_progress`, `game_saves` | vsebino določa odjemalec | dokonča naloge, odklene napredek |
| sobe | host računa izid in stanje | host ponaredi izid ali pogleda skrite podatke |

Kazino, iskre in karte Arkane ter uganke Herodla že računa ali preverja baza; teh ne spreminjaj.

## Celoten načrt

1. **Pravila v bazi (ta prompt).** Ustavi očitno nemogoče rezultate, omeji pogostost in omogoči umik z lestvice. Brez novega strežnika in stroškov.
2. **Preverjanje s ponovitvijo igre** (kasnejši prompt). Odjemalec ob rezultatu pošlje seme in vnose, preverjevalnik isto igro odigra brez slike in sam izračuna rezultat.
   - Samo igre z determinističnim motorjem in zapisom vnosov. Kandidati za pregled: Motorist, Jamar, Kamnito kolo, Skoki, Patrulja, Svetišče, Alu obramba, Krogla.
     Najprej ena igra; za vsako preveri, ali Node in različni brskalniki dobijo enak rezultat (`Math.sin` in podobno se med motorji lahko razlikujejo).
   - Preverjajo se samo vpisi, ki pridejo med prvih ~10. Posnetek se hrani omejen čas in z omejeno velikostjo.
   - Kje teče: brezplačni Worker ima 10 ms procesorja na klic, kar verjetno ne zadošča. Izmeri, nato z uporabnikom izberi med občasnim zagonom (GitHub Actions ali
     domači računalnik) in plačljivim paketom Workers. Preverjevalnik dobi ločenega uporabnika z eno samo dovoljeno funkcijo, **nikoli** `service_role`.
   - Lestvica pokaže ✓ pri preverjenih rezultatih. Minigolf 3D (Godot) je poseben primer in pride nazadnje ali sploh ne.
3. **Izidi v sobah** (kasnejši prompt, po [106](106-streznik-sob.md) ✅).
   - Lockstep igre (Lane wars): zmaga velja, ko se ujemajo izidi in hash obeh igralcev. Ob razhajanju izid ne šteje za lestvico.
   - Ostale igre: izid potrdi večina igralcev, ne samo host. V sobi dveh zaščiti pred ponarejanjem enega, ne pa pred dogovorom obeh.
   - Igre s skritimi podatki (roka Arkane, ladjice): pravila izvaja strežnik sob in vsakemu pošlje samo, kar sme videti. To je velik poseg v vsako igro posebej,
     zato samo za igro, pri kateri je goljufanje res težava.

**Česa ne rešimo niti z vsem tem:** bota, ki igra namesto človeka, upočasnjene igre, pomoči pri ugankah, več računov in dogovorjenih partij. Cilj je, da so lestvice verodostojne,
ne da je goljufanje nemogoče.

## 1. del: cilj
Nemogoč rezultat ne pride na javno lestvico, pošten igralec pa rezultata nikoli ne izgubi in ničesar ne opazi. Igre, offline način in gost ostanejo enaki.

**Ne spada sem:** dela 2 in 3, samodejne kazni ali izbris računov, CAPTCHA, prijava z e-pošto kot pogoj, `public.scores` (ne spreminjaj), Kazino in zbirka Arkane.

## Najprej preberi
- `supabase/schema.sql`: GAME_SCORES, ACHIEVEMENTS, `award_xp`, `grant_coins`, `report_game`, `quest_progress`; `shared/adapters/supabase.js` (rezultati, dosežki, `reportGame`).
- Vse klice `hub.submitScore` v `games/` (`Grep`): igra, oblika `seed`, smer, enota in največja možna vrednost. Ostale module iger beri le po potrebi.
- Lestvice, ki imajo svoje tabele ali funkcije v `supabase/games/*.sql` (npr. pokal v Skokih): samo popiši v poročilo, kaj preverjajo.

## Zasnova

### Pravila lestvic
- Vir resnice je nov `shared/score-rules.js`: igra, vzorec `seed`, smer, najmanjša in največja vrednost, vrsta dneva (dnevni, tedenski, brez). Iz njega
  `tools/score-sql.mjs` ustvari SQL blok kot `tools/shop-sql.mjs` za trgovino. Tabela pravil ni v `public`, da meje niso objavljene prek API-ja (v repoju so vidne).
- Meje postavi **ohlapno**: samo kar je po pravilih igre nemogoče. Izhodišče so pravila igre, teoretični najkrajši čas in obstoječi najboljši rezultati, ne občutek.
- Neznana igra ali `seed` brez pravila je dovoljen in zabeležen, da nova igra zaradi pozabljenega vnosa ne neha delovati. Test naj najde igre brez pravila.

### Stanje vpisa
- `game_scores` dobi `stanje` (`'ok'`, `'pregled'`, `'skrito'`, privzeto `'ok'`) in `razlog`. Stolpca nista v `grant insert`; nastavi ju `before insert` sprožilec.
  Sprožilec deluje tudi za stare različice strani (GitHub Pages, predpomnilnik), zato sprememba iger ni potrebna.
- V `'pregled'` gre vpis izven meja, za dan v prihodnosti, za dan zunaj dovoljenega zamika (upoštevaj časovni pas in igro čez polnoč) in nad omejitvijo pogostosti
  (začetna vrednost 30 na minuto na uporabnika; najprej preveri igre, ki ob koncu oddajo več vpisov naenkrat). Zavrni samo grobo poplavo, da se tabela ne polni brez konca.
- `get_leaderboard` in vsa druga branja tujih rezultatov (profil, rekordi, povzetek) upoštevajo samo `'ok'`. Igralec svoj rezultat še vidi. Stolpca ne razkrij tujim igralcem.
- **Poskusno obdobje:** prva objava samo označuje in ničesar ne skriva. Obstoječe vpise preveri s poizvedbo brez spreminjanja in uporabniku pokaži, kaj bi padlo ven.
  Skrivanje vklopi šele po njegovi potrditvi, z eno nastavitvijo v bazi.

### Dosežki in XP
- Dosežek mora obstajati v katalogu (`shared/achievements.js` → SQL tabela prek istega orodja); naslov in ikono določi katalog. Neznan ključ zavrni.
  Najprej preveri dinamične ključe in že odklenjene dosežke, da se nič obstoječega ne izgubi.
- Dnevne meje XP in kovancev ostanejo. Dodaj le omejitev pogostosti `award_xp`, ki je ne doseže noben pošten potek igre; izmeri iz `xp_log`.
- `quest_progress` in `game_saves` pusti. Nagrade so že omejene, za resno zaščito pa bi moral strežnik poznati pravila vsake igre.

### Upravljanje
- Brez skrbniške strani in brez skrbniškega računa na portalu. `tools/rezultati-pregled.sql` vsebuje pripravljene poizvedbe za Supabase SQL Editor: seznam označenih, skrij,
  obnovi, skrij vse rezultate enega uporabnika. Nič se ne izbriše.

## Vrstni red dela
1. **Popis** vseh lestvic in predlog mej (tabela v `shared/README.md`). Poizvedbe na pravi bazi so samo za branje. Commit.
2. **Pravila in orodje** z novim testom `tests/rezultati.js`: enakost JS in SQL, meje, dnevi čez polnoč in prestop ure, igre brez pravila. Commit.
3. **Shema** v `supabase/schema.sql` (idempotentna). Preizkusi jo v transakciji z `rollback`. **Preden jo poženeš na pravi bazi, vprašaj uporabnika.** Nato Supabase advisors. Commit.
4. **Poskusi goljufanja** s testnim uporabnikom (te vpise na koncu z uporabnikovim dovoljenjem pobriši): previsok rezultat, prihodnji dan, nastavitev `stanje`, sprememba in izbris
   vpisa, tuj `user_id`, izmišljen dosežek, 200 vpisov naenkrat. Vsak mora biti označen ali zavrnjen.
5. **Pošteni potek:** po ena dnevna igra, igra s časom, igra s točkami in potezna igra; rezultat je takoj na lestvici. Offline in gost brez razlike.
6. Po približno enem tednu z uporabnikom preglej označene vpise in vklopi skrivanje. Do takrat je stanje 🟡.

## Merilo
- Noben od poskusov iz 4. koraka ne pride na javno lestvico, ko je skrivanje vklopljeno.
- Med obstoječimi vpisi ni označen noben, ki bi bil po pravilih igre mogoč.
- Stara in nova različica strani oddajata rezultate brez napake.
- V repoju ni nobene skrivnosti; nihče razen lastnika baze ne more spremeniti `stanje`.

## Preverjanje in zaključek
- Testi eden za drugim, samo prizadeti: `rezultati`, `dosežki`, `gost`. Vseh testov ne poganjaj. Konzola brez napak, na koncu ustavi strežnik in zapri zavihke.
- Posodobi `shared/README.md`, glavni `README.md` (»Lestvice so na časten način«), `CLAUDE.md` (pravilo: nova igra vpiše meje v `score-rules.js`; kontrolni seznam nove igre),
  `prompts/TEMPLATE-igra.md`, `POPRAVKI.md`, `PROGRESS.md`, `prompts/README.md` in stanje na vrhu tega prompta. Napiši prompt za 2. del, če ga uporabnik želi.
- Commit v slovenščini, brez pusha.

Kenney: ne, ker ni grafike ali zvoka. AI slike in zvok: ne.
