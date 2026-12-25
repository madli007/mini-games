# Aluminijada 15 — dnevni izziv, naloge z enim strelom in trgovina

> **Stanje:** ✅ narejeno 25. 12. 2026 (`1c852b4`). **Baza je posodobljena** (migracija `aluminijada_trgovina` 25. 12. 2026, po uporabnikovi potrditvi): dodanih 21 predmetov trgovine, ostalih 135 je nespremenjenih, baza se ujema s katalogom. Predpogoj: [10](10-vozila-stanja.md) ✅ (`4945cd0`); naloge uporabljajo okvir misij iz [12](12-kampanja-1-2.md) ✅ in [13](13-kampanja-3-5.md) ✅. Od 14a in 14b ni odvisen.
>
> Uporaba: v novi seji (delovna mapa je koren repoja) napiši
> **»Preberi prompts/aluminijada/NACRT.md in v celoti izvedi prompts/aluminijada/15-dnevni-trgovina.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (O7, O16, O18, O19, »Ponovljivost«, dnevnik faz 08, 12 in 13) in zemljevid modulov v `games/aluminijada/README.md`. Nato `engine/misija.js`, `data/kampanja/enote.js`, `play/kampanja.js`, `play/napredek.js`, `play/nagrade.js`, `tools/lib/aluminijada-resitve.mjs` in `view/lik.js`.
Za trgovino `shared/cosmetics.js` (`GAME_SLOTS`, `GAME_ITEMS`), `tools/shop-sql.mjs`, `games/motorist/gear.js` in `shared/README.md` (»Kovanci, naloge, trgovina, kozmetika«).
Ne izvajaj hkrati z 14a ali 14b v isti mapi.

## Cilj

Tri minute igre za vsak dan: pet strelov, enakih za vse, in lestvica. Zraven dvanajst nalog z enim strelom za vadbo in čelade ter pokali, ki jih vidijo tudi drugi.

**Igra je v živo.** Predlagani commiti: (1) dnevni izziv, (2) naloge z enim strelom, (3) čelade in pokali v igri in katalogu, (4) SQL kataloga in oznake v `games.json`.

## Obseg

### 1. Dnevni izziv: pet strelov

- **Postavitev:** stojiš na polici, pred tabo je pet tarč, druga za drugo. Vsak strel ima **določeno orožje in veter**; aktivna je ena tarča, naslednja se pokaže po strelu. Hoje, vrvi in ure ni; namerjanje in moč sta kot v igri (tudi držanje »Ogenj« na dotik). Kraterji prejšnjih strelov ostanejo.
- **Orožja:** Kovičnik, Sodček, Rondela, Kolut in Termit; prvi strel je vedno Kovičnik, noben dan nima istega orožja več kot dvakrat. Sodček ima določen vžigalnik. Vsaj dva od petih strelov čutita veter.
- **Točke:** do 200 na strel, skupaj do 1000. Do 100 za bližino: `100 × (1 − d / 120)`, kjer je `d` najmanjša razdalja med središčem poka in središčem tarče; še 100, če je tarča izločena. Zaokroži vsak strel posebej. Računa jih čista funkcija iz stanja in dogodkov motorja, ne prikaz.
  Pred izvedbo preveri razpon: Mojster naj na dan v povprečju doseže 600–850, naključni streli pod 150. Če ne, popravi 120 in razmerje, ne orožij.
- **Generator** (`engine/dnevni.js`, čista logika): `dnevni(datum)` iz semena `aluminijada-dnevni:<datum>` vrne zapis v obliki misije (enote `tarca`, `pravila.najPotez: 5`) in karto iz petih predlog (griči, police, jama, stolpi, zima). Veter je **seznam po strelih** in ne žreb med tekmo.
  Vsak dan mora imeti za vsako tarčo vsaj eno rešitev z oknom **±6 kota in ±4 moči** po meritvi iz faze 12. Rešljivost dokaže test z iskanjem čez mrežo kotov in moči; v brskalniku generator ne išče, ampak uporabi iste predloge in pravila.
- **En poskus na dan (O18):**
  - Poskus se začne ob prvem strelu; pred njim lahko odideš. Po vsakem strelu se vnos **takoj** shrani lokalno in v `game_saves`, slot `dnevni` (`{ v, dan, strel: [[a, p], …], tock, oddan }`, zadnjih 30 dni, za starejše samo število točk). Osvežitev, drug zavihek in druga naprava nadaljujejo pri naslednjem strelu.
  - Spor dveh naprav: velja zapis z več streli, pri enakem številu tisti z zgodnejšim časom. Točk se nikoli ne združuje.
  - Po petem strelu gre rezultat enkrat na lestvico, prek iste vrste kot druge nagrade (`play/nagrade.js`), da ga prekinitev ne izgubi in ne podvoji. Nato je ves dan na voljo **»Vadi«** brez točk.
  - Dan določa `hub.dailySeed()` ob začetku poskusa; poskus čez polnoč se konča in odda za dan, ko se je začel.
- **Lestvica:** `hub.submitScore(tock, { seed: <datum>, meta })` s semenom **točno `hub.dailySeed()`**, ker ga nadzorna plošča bere tako za vse igre z oznako `daily`. V `meta` gredo `v` (`VERSION`) in pet strelov (`[[a, p], …]`, pod 200 znaki). Zavihka »Danes« in »Teden« (`period: 'week'`, najboljši dan).
  Nobena druga lestvica igre se ne oddaja s tem semenom.
- **Streli drugih:** po svojem poskusu lahko odpreš vrstico na lestvici in vidiš teh pet strelov; motor jih odigra znova iz `meta`. Prej so skriti. Če se izračunane točke ne ujemajo ali je `meta.v` druga različica, napiši »Posnetek ni na voljo«, ne obtožuj. Lestvica ostane na časten način.
- **Sprememba motorja sredi dneva:** `VERSION` lahko isti dan spremeni postavitev ali let. Tega ne rešuj s kodo; v `games/aluminijada/README.md` zapiši, naj se takšne spremembe pushajo zvečer, `meta.v` pa pove, kdo je igral katero.
- **Deljenje:** gumb »Kopiraj izid« (»Aluminijada 25. 12.: 🎯🎯🟡⚪🎯 742«), brez kotov in moči.
- **Nagrade:** ob oddaji `awardXp(40)` in `reportGame({ won: true, players: 1, score: tock, daily: true })`. **Pozor:** dnevna naloga `score-3` (»izloči vsaj 3 nasprotnike«) posluša `score:aluminijada`, zato bi jo 742 točk opravilo. Rezultata v `reportGame` zato ne podaj; test to varuje. »Vadi« ne da nič.
  Dosežka: `pet-od-petih` (izloči vseh pet tarč v dnevnem izzivu), `teden-v-hali` (dnevni izziv 7 dni zapored). Nalogi v `games.json`: `daily:aluminijada` (e) in 5 dni ta teden (w), s `from` na dan po objavi. Oznaka `daily` v `games.json`, da ga pokaže nadzorna plošča.

### 2. Naloge z enim strelom

Dvanajst ročno narejenih ugank: ena postavitev, **en strel**, neomejeno poskusov. Zavihek »Izzivi« v meniju: zgoraj dnevni izziv, spodaj naloge. Vse so odprte od začetka, ker so vadba; zaporedje je samo priporočilo.

- Zapis je misija (`data/naloge.js`, oznake `n-1` … `n-12`) z `najPotez: 1`, zato vrstica cilja, izid in ponovitev že delujejo. Preverja jih `preveriMisijo`.
- **Zvezdici:** ★ cilj, ★★ in ★★★ dodatna pogoja iz obstoječega seznama. »Ponovi« je en dotik in v manj kot sekundi.

| # | Orožje | Uganka |
|---|---|---|
| 1 | Kovičnik | visok lok čez zid |
| 2 | Kovičnik | veter 9: strel nazaj čez glavo |
| 3 | Žebljalnik | dve tarči v isti črti |
| 4 | Sodček | v jašek, poči šele na dnu |
| 5 | Rondela | dva odboja od jekla |
| 6 | Kolut | po klančini čez skok |
| 7 | Ostružki | tri tarče naenkrat |
| 8 | Termit | skozi strop do soda |
| 9 | Hrošč | po steni in stropu za vogal |
| 10 | Livarski lonec | kapljice med dvema strehama |
| 11 | Kovaško kladivo | odriv v vodo čez rob, kjer eksplozija ne doseže |
| 12 | Sodček | verižna reakcija štirih sodov |

- **Prehodnost:** posneta rešitev za ★ in ★★★ v `tests/aluminijada-misije/` in `--resitve`, enako kot v kampanji; okno strela ±6 kota in ±4 moči za ★, za ★★★ je lahko ožje, a ne pod ±2.
- **Napredek** v svojem slotu `izzivi` prek `cloudSync` (zapis, preverjanje in združevanje kot `play/napredek.js`). Kampanjski slot se ne spremeni; `ID` v `napredek.js` oznak `n-1` ne sprejme in naj jih tudi ne.
- XP: 15 ob prvi rešitvi in 5 na novo zvezdico; `reportGame` samo ob prvi rešitvi naloge na dan. Dosežek `ena-in-konec` (vse naloge z vsemi zvezdicami).

### 3. Čelade in pokali (samo videz)

Dve mesti opreme: `GAME_SLOTS.aluminijada = ['helmet', 'trophy']`. `helmet` že ima napisa »Čelade« in »čelada«, `trophy` dobi »Pokali« in »pokal«. Dodaj še `GAME_NAMES` in `GAME_ICONS`.

- **Čelada je dodatek na čeladi obrata:** barva in znak obrata ostaneta vidna, ker ju igralci berejo med tekmo (»Obrati«). Predmet zato ne spremeni barve, ampak doda del (`view/deli.js`, nariše ga `lik` nad `celada:<obrat>`). Vrh dodatka je največ 6 enot nad čelado, da se ne zaleti v ime.
- **Pokal** dvigne zmagovalna ekipa na podelitvi (tekma in kampanja) in stoji ob igralčevem imenu na lestvici tekme. Barvni krog z znakom obrata ostane.
- Nosijo ga **vsi kovinarji igralčeve ekipe**: v tekmi, sobi, na TV-ju, v kampanji in dnevnem izzivu. Boti in posebne enote so brez.
- **Oprema ne gre v stanje, `cfg`, posnetek ali odtis.** V sobi jo prikaz prebere iz `equipped` igralca na sedežu (`gameItemOf`), na eni napravi samo za ekipo prijavljenega igralca. Neznan ali umaknjen predmet se izriše kot nič.
- Atlas nariše samo dodatke, ki so v tej tekmi; pri 10 različnih mora ostati dovolj prostora (faza 12: poln atlas je zadnje dele tiho izpustil).

Predlog kataloga, id `aluminijada-<mesto>-<ključ>`. Cene in redkosti uskladi z obstoječimi predmeti iste redkosti; testi kataloga morajo ostati zeleni.

| Mesto | Za kovance | Z dosežkom |
|---|---|---|
| Čelade (12) | Naušniki 60 · Svetilka 80 · Svinčnik za ušesom 100 · Zaščitna očala 120 (C) · Varilska maska 250 · Zimska kapa 280 · Propeler 320 (R) · Kuharska kapa 700 (E) | Trnek z malico (`prvi-siht`, C) · Lonček taline (`ogenj-v-peci`, R) · Antena (`sistem-spet-dela`, R) · Lovorov venec (`velika-rja`, E) |
| Pokali (9) | Kositrna skodelica 60 · Zlata matica 120 (C) · Kristalni ingot 280 · Zlati kovičnik 320 (R) · Livarski lonec 700 · Vrteča se rondela 900 (E, animirana) | Vabilo Mojstra Oksida (`velika-rja`, R) · Zvezdni pokal (`devetdeset-zvezdic`, L) · Pet puščic (`pet-od-petih`, R) |

Skupaj 14 za kovance in 7 z dosežkom (O19). `value` opiše del in sličico za trgovino; animacije mirujejo pri `prefers-reduced-motion`. Predmetov za žetone ali v dnevni ponudbi ni. Brez logotipov in imen podjetij.

- Predogled v trgovini in garderobi: kovinar z izbranim dodatkom oziroma pokal, narisan z istimi deli kot v igri. V meniju igre gumb »Oprema« → trgovina s filtrom na to igro, če ga `shop.html` podpira; sicer navadna povezava.
- **SQL:** `node tools/shop-sql.mjs --write` posodobi blok `GAME_ITEMS` v `supabase/schema.sql`. Novih tabel, pravil RLS in funkcij **ni**; nakup in oprema tečeta prek obstoječih `buy_item` in `equip`, cene in pogoje preveri strežnik.
  Na pravo bazo gre samo ta blok, prek migracije. Pred tem ga pokaži uporabniku in počakaj na potrditev; preveri, da izjava `update … set active = false` ne zadene nobenega obstoječega predmeta. Nato `get_advisors` (varnost, zmogljivost). **Migracija pred pushem kode**, sicer so predmeti v trgovini vidni in jih ni mogoče kupiti.

## Ne spada sem
Dnevna tekma proti botom ali v sobi, tedenski izziv, ghost streli med lastnim poskusom, prodaja orožij ali prednosti (O7), barve obratov, animacije zmage, urejevalnik nalog, glasba (16).

## Kenney asseti
Neobvezno, **zipa sta že v `kenney/`** (preveri). [Impact Sounds](https://kenney.nl/assets/impact-sounds): `impactBell_heavy_*` (zadetek tarče v dnevnem izzivu); [Music Jingles](https://kenney.nl/assets/music-jingles): en `jingles_STEEL*` za oddan izid.
Brez njih obstoječa `uspeh` in `zvezdica`. Največ 2 novi datoteki, vir v `CREDITS.md`. Čelade in pokali: ne, ker so v istem slogu kot kovinar narisani v kodi.

## Preverjanje
- **Testi:** `tests/aluminijada-izzivi.js`
  - 400 zaporednih dni od danes: veljaven zapis, prepovedi orožij, isti datum da isti odtis; na 60 enakomerno izbranih dneh rešitev za vse tarče z zahtevanim oknom (počasnejše iskanje v `SLOW`; vseh 400 enkrat z orodjem, rezultat v dnevnik).
  - Točkovanje: neposreden zadetek, rob, zgrešeno, strel v vodo, strel, ki podre naslednjo tarčo pred časom (tarča, ki še ni aktivna, je neranljiva).
  - Poskus: osvežitev po vsakem strelu, dva zavihka, dve napravi, polnoč, gost, brez povezave; rezultat se odda natanko enkrat. »Vadi« ne spremeni ničesar.
  - `reportGame` dnevnega izziva ne opravi naloge `score-3`; TV naprava ne odda ničesar.
  - Vse naloge: `preveriMisijo`, posneti rešitvi, okno. Kampanjski zapis nespremenjen.
  - Katalog = SQL; oprema ne spremeni odtisa tekme; neznan predmet; 10 igralcev z različnimi dodatki v atlasu.
  - **Zlati odtisi in `--resitve` kampanje nespremenjeni.** Če novo polje za veter po strelih spremeni motor, povečaj `VERSION`.
- **Ekonomija:** simulacija v testih mora ostati v svojih mejah; dnevni izziv ne sme prinesti več kovancev kot drugi dnevni izzivi v repoju.
- **Brskalnik** (`?offline=1`): dnevni izziv od začetka do lestvice z miško in samo z navideznim dotikom, osvežitev po tretjem strelu, streli drugega igralca (`&igralec=2`); nadzorna plošča ga pokaže med izzivi dneva; vseh 12 nalog; nakup, oprema in slačenje;
  soba v 2 zavihkih, kjer vsak vidi čelado drugega, TV in podelitev s pokalom; 375×812, 812×375, 1280×720; `prefers-reduced-motion`; konzola brez napak.
- **Prava Supabase** (s testnim profilom, nato počiščeno): oddaja in lestvica, nadaljevanje na drugi napravi, nakup, zavrnjen nakup brez dosežka.
- Zapiši, česa nisi preveril. Uporabnika prosi, naj tri dni odigra dnevni izziv in pove, ali je prelahek.
- Dokumenti po načrtu, `shared/README.md`, če se spremeni skupni del, glavni `README.md`, zemljevid modulov, vsi testi enkrat pred zadnjim commitom kode.

## Sprejeti odločitvi (uporabnik, 25. 12. 2026)

1. **En poskus na dan** šteje za lestvico, vadba po oddaji je prosta.
2. **Večina predmetov je za kovance,** približno tretjina z dosežki.

## Odločitve v tem promptu (uporabnik jih lahko spremeni)

1. V dnevnem izzivu **ni hoje**: meri namerjanje, za vse iz istega mesta.
2. Čelada je dodatek in ne zamenja barve ali znaka obrata.
3. Naloge z enim strelom so odprte vse od začetka.
