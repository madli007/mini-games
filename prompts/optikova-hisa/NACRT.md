# Optikova hiša — načrt serije

> **Stanje:** načrt napisan 22. 12. 2026, narejeno **12/12**, igra je objavljena 23. 12. 2026. Prototip: `prototypes/optikova-hisa/`, igra na splošnem motorju: `games/optikova-hisa/`. Odločitev A: **nadaljuj**.
> Odločitev B: **nadaljuj**. Sklop 3 (faze 06–09, sobe 5–12) je izveden, kampanja ima vseh 12 sob in dva konca. Prompti sklopa 4 (faze 10–12) so napisani, vse tri so izvedene. ⚠️ Prompti 03, 04 in 06–11 vsebujejo rešitve ali pravila ugank, 09 in 10 tudi konce.
>
> Izvor: točka N28 v [`PREDLOGI-VELIKE-IGRE.md`](../../PREDLOGI-VELIKE-IGRE.md). Kjer se razlikujeta, velja ta načrt.
> Pravila za serije: [`prompts/README.md`](../README.md), »Velike serije«. Pravila repoja: [`CLAUDE.md`](../../CLAUDE.md).

## Igra v treh stavkih

Stari optik Vid je izginil in za sabo zaklenil hišo. Ostala so štiri stekla in vsako pokaže isto sobo drugače: toploto,
skrite napise, notranjost sten in preteklost. Igralec leče menja sam, v co-opu pa si jih 2–4 igralci razdelijo in morajo
drug drugemu povedati, kaj vidijo.

- **id / mapa:** `optikova-hisa` → `games/optikova-hisa/` (prototip: `prototypes/optikova-hisa/`)
- **Igralci:** 1–4 · **Oznake:** `miselna`, `co-op`, `kampanja`
- **Ena soba:** 10–20 minut · **kampanja:** 12 sob, približno 3 ure · **dnevna soba:** okoli 5 minut

## Sprejete odločitve

| # | Odločitev | Kdo | Zakaj |
|---|---|---|---|
| O1 | **Štiri leče** so edina glavna mehanika: solo jih menjaš, v co-opu so razdeljene | uporabnik | ista soba deluje za enega in za štiri |
| O2 | **Večja kampanja (12 ročnih sob) namesto generatorja sob** | uporabnik | čar je domislica; generator zamenja podatke, ne domislic |
| O3 | Naključnost ostane kot **premešane sobe** in **dnevna soba** | uporabnik | ponovno igranje in igra s prijateljem, ki sobe še ne pozna |
| O4 | Brez odštevanja do poraza, strašenja in iskanja drobnih pik. Čas se samo meri | uporabnik | uganka naj bo težka, iskanje pa ne |
| O5 | Trije namigi na uganko, zadnji je rešitev | uporabnik | nihče ne obtiči |
| O6 | **3D soba kot maketa**: prst jo vrti, dotik odpre pogled od blizu | uporabnik | dobro za telefon |
| O7 | Uganke so **podatki**, rešljivost preverja **reševalnik** v testih | uporabnik (reševalnik), načrt (oblika) | iste uganke uporabijo kampanja, premešane sobe in dnevna |
| O8 | Leča velja za **cel zaslon**, ne za krog pod prstom | načrt, preveri 01 | prst na telefonu bi krog zakril; besedila so berljiva |
| O9 | Leče niso samo barvni filter: vsaka pokaže **druge predmete in podatke** | načrt | barvni preliv sam po sebi ne nosi uganke |
| O10 | Zvezdice so odvisne samo od namigov, ne od časa | načrt | O4; čas šteje le na lestvici dnevne sobe |
| O11 | **Cela kampanja (vseh 12 sob, drobci in vsi konci) je igralna solo**, z vsemi lečami pri enem igralcu; co-op je dodatek in nobena uganka ga ne zahteva | uporabnik | igra ne sme čakati na družbo |
| O12 | **Na uporabnikove opombe po igranju se ne čaka**: nobena faza in tudi objava jih nimata za pogoj. Nadomesti jih slepi preizkus (faza 12) | uporabnik (22. 12. 2026), preizkus: načrt | opomb ne bo; potrditev za `"live"` ostane uporabnikova |

## Leče

| Leča | Barva in oznaka | Kaj pokaže | Omejitev |
|---|---|---|---|
| **Toplota** | rdeča, plamen | sledi dotikov, tople cevi, delujoče stroje | ne pokaže napisov |
| **UV** | vijolična, žarek | nevidno črnilo, simbole, prstne odtise s črnilom | ne pokaže barv |
| **Rentgen** | zelena, kost | žice, zobnike, vsebino zaprtih predmetov, prostor za steno | ne pokaže površine (napisov, slik) |
| **Preteklost** | rumena, peščena ura | sobo leta 1974: druge slike, pohištvo, ljudi, ujete sredi giba | predmetov iz sedanjosti ni |

Barva nikoli ni edini nosilec pomena: leča ima ikono, ime in svojo teksturo (šrafura, zrno, obrisi), sledi in simboli pa obliko.

## Pravila ugank

1. **Vsaka uganka od 2. sobe naprej potrebuje vsaj dve leči.** Reševalnik za vsako lečo, ki je navedena kot potrebna, preveri, da brez nje
   ostane več možnih rešitev.
2. **Ena sama rešitev brez ugibanja**, ko so vidni vsi namigi. Vsi potrebni namigi so dosegljivi, preden je ključavnica potrebna.
3. **Vsaka soba ima vsaj eno uganko, ki se ne ponovi nikjer drugje**, in vsaj eno »aha« domislico.
4. Kar je za uganko pomembno, je dovolj veliko za prst (vsaj 44 px v pogledu od blizu) in se ob dotiku odzove.
5. Napačen poskus nikoli ne uniči napredka in **ne razkrije podatka, ki ga nosi leča** (samo »narobe«). Ključavnica ima vsaj 100 možnosti. Po treh napačnih zapored je kratek premor (5 s), da poskušanje ni hitrejše od razmišljanja.
6. Znanje iz resničnega sveta (Morsejeva abeceda, note) ni potrebno, ali pa je razlaga v sobi.
7. **Namigi:** 1 kam poglej, 2 kako sta stvari povezani, 3 rešitev. Vedno za uganko, ki je v tem trenutku rešljiva; če jih je odprtih več, igralec izbere.
8. **Zvezdice:** ★ rešena soba, ★★ največ 2 namiga, ★★★ brez namigov.

9. **Namig leče se ne vidi pred časom:** kar spada k še zaprti uganki, v lečah še ni prikazano.
10. V vsaki sobi sta v nekem delu **odprti vsaj dve uganki hkrati** (co-op).

### Oblika podatkov (izhodišče; novejša in natančnejša oblika je v [02](02-motor.md))

```js
{ id: 'sef', needs: ['ura'],                       // odprto šele, ko je rešena »ura«
  lock: { type: 'keys', length: 4 },               // vrsta ključavnice
  clues: [{ id: 'topli', lens: 'toplota', on: 'tipkovnica' }, …],   // lens: null = s prostim očesom
  hints: ['…', '…', '…'] }
```

- `vary(seed)` ustvari podatke sobe (šifre, simbole, mesta). Kampanja uporabi stalno seme, premešana in dnevna soba drugo.
- `candidates(puzzle, data, clues)` vrne vse rešitve, ki se ujemajo z danimi namigi. **Vsi namigi → natanko ena; brez
  katerekoli potrebne leče → več kot ena.**
- `solve(room)` preveri še, da se od začetka pride do izhoda. Test za vsako sobo preveri vsaj 200 semen.

## Kampanja

Podrobnosti sob 1–4 so v promptih 03 in 04, sob 5–12 v promptih 06–09, drobcev v 10, dnevnih sob v 11. Leče se odklepajo postopoma.

| # | Soba | Novost | Uganka, ki je samo tu (zamisel) |
|---|---|---|---|
| **Poglavje 1: Hiša** | | | |
| 1 | Trgovina | toplota in UV, učenje brez dolgih besedil | recept za očala, ki pove, katero steklo iz vitrine rabiš |
| 2 | Delavnica | rentgen | zobniki v zaprti omarici, ki jih od zunaj zavrtiš v pravo lego |
| 3 | Otroška soba | preteklost | igrače postaviš tja, kjer so stale leta 1974 |
| 4 | **Jedilnica** (velika) | vse štiri skupaj | pogrnjena miza: kdo je kje sedel in kdo je vstal |
| **Poglavje 2: Klet** | | | |
| 5 | Temnica | **dve leči hkrati** | fotografije, ki se razvijejo v različne slike |
| 6 | Kurilnica | **toplota se ohlaja** (vrstni red) | cevi, po katerih usmeriš vročo vodo, da pokaže napis |
| 7 | Vinska klet | sprememba, ki jo vidiš samo skozi lečo | vsebino sodov pretakaš po rentgenu |
| 8 | **Arhiv stekel** (velika) | leče zlagaš v projektor | sestaviš sliko iz štirih stekel |
| **Poglavje 3: Leta 1974** | | | |
| 9 | Trgovina 1974 | ista soba kot 1; **rumena leča zdaj kaže prihodnost** | pripraviš ključavnico, ki si jo odprl v 1. sobi |
| 10 | Zimski vrt | **dejanje v preteklosti spremeni sedanjost** | posadiš drevo tako, da pozneje dvigne loputo |
| 11 | Observatorij | žarek svetlobe skozi leče | ozvezdje, ki ga vidiš samo skozi prave leče |
| 12 | **Soba, ki je ni na načrtu** (velika) | vse skupaj | sestaviš hišo iz prejšnjih sob; izbira konca |

**Zgodba (velja, razen če jo uporabnik pred fazo 03 spremeni):** v prvi sobi so topli prstni odtisi, čeprav naj bi bila hiša prazna. Nekdo hodi
korak pred igralcem. V 3. poglavju igralec pride v leto 1974 in sam nastavi ključavnice iz 1. sobe: sledi so bile
njegove. Vid je skozi **peto lečo** videl, da se to ponavlja, in se je skril v sobo, ki je ni na načrtu.

- **Peta leča:** 8 drobcev, po eden v sobah 1–8. Najdeš jih ob **obisku** že rešene sobe, z vsemi štirimi stekli in dvojnim držalom, po prvem videnem koncu. Vsak je majhna uganka v enem koraku, ne iskanje pike (O4). Peta leča deluje samo v okvirju 12. sobe.
- **Trije konci:** krog prekineš, krog nadaljuješ, ali pa (z vsemi drobci) odpreš skriti konec. Igra tretjega konca ne napove.
- **Pripovedovanje:** kratko, s predmeti, prizori iz preteklosti in Vidovimi listki. Brez dolgih besedil.

## Ponovno igranje

- **Premešana soba:** odprta po koncu kampanje; ista soba z drugim semenom. Kdor sobo pozna, pozna potek, ne pa rešitev. Rezultat je ločen od kampanje; na voljo je tudi v družbi.
- **Dnevna soba:** 6 posebnih kratkih sob na podstrešju, dve uganki v vsaki, solo, brez parov leč; dan iz `hub.today()`, za vse enaka. Odprta po rešeni 1. sobi. Lestvica časa, vsak
  namig doda 60 s. Šteje prvi poskus (napredek dnevnega poskusa v `game_saves`).
- Generatorja celih sob ni (O2). Oblika podatkov ga ne onemogoča.

## Co-op (faza 05)

- **Delitev leč:** 2 igralca po dve, 3 igralci 2 + 1 + 1, 4 igralci po eno. V sobah z manj lečami kot igralci isto lečo dobita dva. Kdor z razdeljenimi zdaj ne bi imel česa početi, dobi še eno skupno (faza 05). Med sobo jih je mogoče zamenjati z dogovorom.
- Vsak ima svojo kamero, pogled in beležko. **Beležke se ne delijo:** pogovor je igra.
- Predmeti, ključavnice in inventar so skupni. Host potrjuje dejanja (`room.send`), stanje redno pošilja vsem in preživi
  **prenos hosta**. Leče igralca, ki odide, se razdelijo med ostale; sam lahko igro nadaljuje z vsemi.
- Dve leči hkrati (od 5. sobe): če imetnika gledata isto mesto in imata vsak svojo lečo vključeno, zloženo sliko vidita oba. Pri enem imetniku deluje kot solo.
- Izbira konca (12. soba): vsi prisotni morajo izbrati isto.
- Rešena soba se vpiše vsem prisotnim. Namig porabi cela skupina.
- Offline deluje v več zavihkih. TV pogleda ni; naprava TV je samo gledalec sobe brez leč.

## Prikaz

- **Three.js 0.160.0** (ista pripeta verzija kot druge igre, importmap). Pravokotna soba, stena pred kamero se sama skrije.
- **Vrtenje** s potegom (omejen nagib), dva prsta za približanje. Dotik predmeta → kamera se zapelje bliže, gumb »Nazaj« jo vrne.
- **Leče:** vsak predmet ima opis za vsako lečo (material, vidnost, dodatni predmeti). Menjava leče je preklop vidnosti in
  materialov s kratkim prehodom čez zaslon, ne drugo nalaganje sobe. Za preteklost je druga skupina predmetov.
- **Beležka:** »Pripni« shrani sliko trenutnega pogleda z lečo. Pripete slike odpreš ob ključavnici, zato papir ni potreben.
- Zmogljivost: cilj 60 slik na sekundo na srednjem telefonu; izriše se samo ob spremembi, kadar se nič ne premika.
- Dostopnost: tipkovnica na namizju, `prefers-reduced-motion`, zvok nikoli ni edini namig.

## Arhitektura

```
games/optikova-hisa/
  engine/     čista logika: room (stanje, dejanja), locks, solver, vary, hints, rng
  rooms/      ena datoteka na sobo: podatki, uganke, namigi (brez prikaza)
  daily/      šest kratkih sob na podstrešju in izbira dneva (faza 11)
  net/        co-op: delitev leč, host, prenos hosta
  view/       leče, kamera, pogled od blizu, kit (gradniki), locks/ (prikaz ključavnic), rooms/ (postavitev sob)
  ui/         leče, beležka, inventar, namigi, zasloni kampanje
  cloud.js, sound.js, game.js, game.css, index.html, README.md
tests/optikova-hisa.js         logika in reševalnik čez vse sobe
```

- `engine/`, `rooms/` in `daily/` ne uvažajo iz `view/` in `ui/` ter ne uporabljajo `document`, `window`, časovnikov, `Math.random` ali
  `Date` (preverja test). Stanje je navaden JSON.
- `applyAction(state, action) → { state, events }`; prikaz predvaja dogodke in ne odloča, ali je rešitev prava.
- **Shranjevanje:** rešene sobe, zvezdice, drobci, konci in dnevni poskusi v `game_saves` prek `shared/progress.js` (`cloudSync`).
  Lastnih tabel ni. Tudi **soba v teku** gre na strežnik (nadaljevanje na drugi napravi). Lokalno ostanejo nastavitve in beležka (slike).
- **Hub:** `hub.reportGame`, XP, dosežki, lestvica in naloge se vklopijo v fazi 12. Do takrat je igra v `games.json` `"soon"`.

## Faze

Podroben prompt obstaja samo za napisani sklop. Ostale vrstice so smer in se popravijo po vsakem sklopu.

| # | Faza | Cilj | Predpogoj | Na koncu mora delovati | Stanje | Commit |
|---|---|---|---|---|---|---|
| **Sklop 1: prototip** | | | | | | |
| 01 | [prototip](01-prototip.md) | ena soba, 3 uganke, vse štiri leče, solo | — | soba od začetka do konca na telefonu in namizju, reševalnik v testih | ✅ | `d03dfcf` |
| | **Odločitev A** | nadaljuj / popravi / opusti | 01 | | ✅ nadaljuj | |
| **Sklop 2: osnova in poglavje 1** | | | | | | |
| 02 | [motor](02-motor.md) | motor ugank na novo v `games/`, reševalnik, beležka, inventar, namigi, shranjevanje | A = nadaljuj | preizkusna soba teče na motorju, nadaljevanje na drugi napravi; igra je `"soon"` | ✅ | `12d44a7` |
| 03 | [Trgovina in Delavnica](03-trgovina-delavnica.md) | sobi 1 in 2, učenje toplote, UV in rentgena, začetek zgodbe | 02 | od praznega profila do konca 2. sobe | ✅ | `cc7187b` |
| 04 | [Otroška soba in Jedilnica](04-otroska-jedilnica.md) | sobi 3 in 4, preteklost, zaključek poglavja | 03 | celo poglavje 1 od začetka do konca | ✅ | `451282b` |
| 05 | [co-op](05-co-op.md) | 2–4 igralci z razdeljenimi lečami, prenos hosta | 04 | sobe 1–4 v 2–4 zavihkih, odhod hosta sredi sobe | ✅ | `f82474d` |
| | **Odločitev B** | sta solo in co-op zabavna? Potrdi obseg poglavij 2 in 3 | 05 | | ✅ nadaljuj | |
| **Sklop 3: preostala kampanja** | | | | | | |
| 06 | [Temnica in Kurilnica](06-temnica-kurilnica.md) | sobi 5 in 6, dve leči hkrati, ohlajanje | B | sobi solo in v co-opu, par iz dveh naprav | ✅ | `05c8285` |
| 07 | [Vinska klet in Arhiv](07-vinska-klet-arhiv.md) | sobi 7 in 8, pretakanje, projektor, konec poglavja 2 | 06 | poglavje 2 solo in v co-opu | ✅ | `3df8c94` |
| 08 | [Trgovina 1974 in Zimski vrt](08-trgovina-1974-zimski-vrt.md) | sobi 9 in 10, rumena leča kaže prihodnost, posledice | 07 | sobi solo in v co-opu, sobe 1–8 nespremenjene | ✅ | `4c431ba` |
| 09 | [Observatorij in zadnja soba](09-observatorij-zadnja-soba.md) | sobi 11 in 12, žarek, izbira konca | 08 | kampanja od začetka do konca z dvema koncema | ✅ | `a9aa4b2` |
| **Sklop 4: peta leča, ponovno igranje in objava** | | | | | | |
| 10 | [peta leča](10-peta-leca.md) | obisk rešene sobe, 8 drobcev, skriti konec | 09 | vsi trije konci dosegljivi, sobe 1–8 v običajni igri nespremenjene | ✅ | `b5d4745` |
| 11 | [premešane in dnevna](11-premesane-dnevna.md) | premešane sobe (tudi v družbi), 6 kratkih sob na podstrešju, dnevni poskus | 10 | 200 semen na sobo rešljivih, dnevna enaka za vse, rezultati kampanje nedotaknjeni | ✅ | `08e387f` |
| 12 | [objava](12-objava.md) | slepi preizkus, grafika, zvok, dosežki, lestvica, naloge, trgovina, `"live"` | 11 | pogoj objave (spodaj) | ✅ | `db4c379`, `325a12a` |

**Pogoj objave (12):** kampanja solo in v co-opu od začetka do konca, vse sobe preveri reševalnik, dnevna soba deluje, telefon
375 px brez drsenja, vsi trije konci dosegljivi, slepi preizkus opravljen in najdene nejasnosti popravljene, nagrade oddane natanko enkrat, ter potrditev uporabnika. Prvotni pogoj, da vsaj eno sobo odigra človek, ki rešitev ne pozna, je opuščen (O12); uporabnik ob potrditvi izve, da tega preizkusa ni bilo.

## Tveganja

| Tveganje | Kje se preveri | Kaj če se uresniči |
|---|---|---|
| Menjavanje leč je le pregledovanje štirih filtrov | 01, odločitev A | poskusi krog, ki ga vlečeš (O8), ali dve leči hkrati že na začetku |
| Uganke so nejasne, avtor pa tega ne opazi | 12: slepi preizkus s podagentom samo iz posnetkov (človeka ni, O12) | boljši namig 1, jasnejša povezava v sobi |
| Reševalnik potrdi logično rešljivo, a človeku nerazumljivo sobo | isto | reševalnik je nujen, ne zadosten pogoj |
| Co-op: eden rešuje, ostali čakajo | 05 | v vsaki sobi vsaj dve uganki hkrati odprti |
| Uganke so si preveč podobne (»toplota izbere, druga leča uredi«) | 04, pregled vseh 12 ugank poglavja 1 | druga ključavnica ali druga predstavitev |
| 12 sob je preveč dela | po fazi 07 | poglavje 3 skrči na 2 sobi; predmete deli med sobami |
| Dve leči hkrati: zlaganja igralec ne odkrije ali je na telefonu nerodno | 06 | gumb »Zloži« namesto dolgega pritiska |
| Prihodnost namesto preteklosti zmede (soba 9) | 08 | jasnejši uvod, drugačna slika rumene leče |
| Naključno seme da slabo berljivo sobo, čeprav je rešljiva | 11: pregled 6 semen na sobo na posnetkih | `fair(data)` izbere naslednje seme, `vary` ostane |
| Drobci se občutijo kot iskanje pike | 10 | Vidov stavek naj pove več, manj izbir |
| Zmogljivost telefona | 01 | manj luči in senc, izris samo ob spremembi |

## Odločitev po prototipu (A)

Uporabnik odigra sobo in izbere **nadaljuj**, **popravi** (največ 2 kroga) ali **opusti**. Odločitev in razlog se zapišeta sem.

- **22. 12. 2026: nadaljuj** (uporabnik: »Looks good to me«). Podrobnejših opomb, števila namigov in menjav leč ni navedel, zato vprašanje, ali se leče menjajo
  z namenom, ostane odprto. Ponovno se preveri po fazi 03 in pri odločitvi B.

## Odločitev po poglavju 1 in co-opu (B)

- **22. 12. 2026: nadaljuj, napiši sklop 3** (uporabnik). Na vprašanja, ali je kdo čakal, ali je bil pogovor zabaven in ali je obseg 8 sob pravi, ni odgovoril in opomb po igranju ni navedel. Obseg zato ostane 8 sob, **igralnih opomb pa še ni**:
  če pridejo pred fazo 06 ali 07, jih najprej upoštevaj v promptih, ki še niso izvedeni.

## Dnevnik sprememb

- **22. 12. 2026:** načrt napisan. Uganka s sefom je glede na prvotni predlog popravljena: na steni je v preteklosti sedem slik, ne pet.
  Pri petih bi slike same povedale, katere tipke so prave, in toplota bi bila odveč.
- **22. 12. 2026, faza 01 (prototip):**
  - Vse po promptu; leča velja za cel zaslon (O8). Končna slika gre skozi en senčilnik, ki leči doda teksturo in ob menjavi (290 ms) čez
    zaslon potegne steklo. Vsak predmet ima material za vsako lečo (`reg`, `solid`, `inner`, `decal`): menjava je preklop, ne nalaganje.
  - **Odstopanja:** mesta ur so v trikotniku, ne v vrsti (na telefonu so številčnice tako skoraj enkrat večje); črke so samo soglasniki
    brez R, zato iz njih ne nastane beseda; ob uri je izpisan nastavljeni čas in gumba ±5, ker se v preteklosti današnja ura ne vidi;
    če igralec kljuke sam ne pogleda skozi toploto, se leča ob pritisku nanjo vklopi sama; risbe živali so v dodatni datoteki `view/animals.js`.
  - **Popravljeno med preverjanjem:** ročica na sredini ure je bila videti kot tretji kazalec (zdaj je pod številčnico); na kolescih ni bilo
    jasno, katera črka velja (okence pokaže samo eno); pohištvo je v pogledu od blizu zakrivalo zadnjo sliko; odprta beležka je na telefonu
    zakrivala ključavnico (pogled se zdaj umakne podnjo).
  - **Za odločitev A in fazo 02:** (1) zvonec se razkrije tudi s poskušanjem: pritisk na tipko pove isto kot rentgen, čeprav reševalnik
    rentgen šteje za nujen. V kampanji naj poskus ne razkrije podatka, ki ga nosi leča. (2) Rentgen in UV marsikaj pokažeta že iz pogleda
    na celo sobo in pred časom (žica, zvonec in ključ v sefu za ploščo).
  - **Meritve:** 13 testov (500 semen) v 0,5 s. Chrome brez okna, 375×812, procesor upočasnjen 4×: 166–175 sličic na sekundo v vseh lečah
    (meja zaslona; grafična kartica je namizna, zato to **ni** meritev telefona). V mirovanju 0 izrisov, pri toploti 20 in preteklosti 12 osvežitev
    teksture na sekundo. Nalaganje približno 2 s.
- **22. 12. 2026, prompti za sklop 2:**
  - Poglavje 1 je razdeljeno na dve fazi (03 sobi 1 in 2, 04 sobi 3 in 4), ker so štiri ročne sobe preveč za eno sejo; prototip z eno je imel 1.700 vrstic.
    Co-op je zdaj 05, poznejše faze so se zamaknile za ena, serija ima **10 faz**.
  - Uganke prototipa se vrnejo: tablica v 1. sobi, ura in sef v 4. sobi. Zvonec se oglasi šele po celi šifri.
  - Soba v teku se shranjuje tudi na strežnik (prej samo lokalno). Določena je delitev leč, kadar jih je manj kot igralcev.
- **22. 12. 2026, faza 02 (motor):**
  - Soba je podatek (`rooms/<id>.js`) in postavitev (`view/rooms/<id>.js`); navodilo »Kako dodaš sobo« je v `games/optikova-hisa/README.md`. Rešitev ni zapisana
    posebej: pravilna je vrednost, ki ustreza vsem namigom, zato se motor in reševalnik ne moreta raziti.
  - **Dodano:** druga preizkusna soba `vzorec` (ni del kampanje). Uganke prototipa ne uporabijo ključavnic `switches` in `place`, dveh odprtih ugank hkrati in leče kot
    predmeta. Rabi tudi za preverjanje pomnilnika. Obe sobi sta v meniju, dokler ni prve sobe kampanje.
  - **Natančneje kot v promptu:** `needs` lahko našteje tudi predmete (predmet je treba na mestu uporabiti); namig s `from` na uganko se pokaže, ko je ta rešena;
    risalnik in render targeta so skupni vsem sobam, sprostijo se geometrije, teksture in materiali sobe; rešitev se zapiše takoj, še pred animacijo vrat.
  - **Meritve:** 24 testov v 2,3 s (vsaka soba × 200 semen). `renderer.info.memory` po sedmih menjavah sob nespremenjen: preizkusna soba 347 geometrij in 27 tekstur,
    vzorčna 153 in 34, v meniju 2 in 2. Rešitve za `optik-1` so enake prototipu.
  - **Ni preverjeno:** pravi telefon (sličice, dotik, vibriranje), zvok na posluh in nadaljevanje prek prave Supabase. Druga naprava je preverjena z lokalnim adapterjem
    (strežniški zapis ostane, lokalni ključi in beležka so pobrisani), tudi trk dveh naprav. Sličic na sekundo ni izmerilo skrito okno brskalnika.
- **22. 12. 2026, faza 03 (Trgovina in Delavnica):**
  - Sobi po promptu; semeni kampanje sta `trgovina-396` in `delavnica-892` (izbrani med 400 in 3.000: rešitve razpršene, brez dvoumnih leg). Začetni zaslon je prerez hiše (SVG in CSS).
  - **Splošni dodatki v motorju in prikazu:** namig lahko čaka na več ugank (`from` je seznam), besedila mest so lahko odvisna od stanja, po 20 s mirovanja utripne nepobran predmet ali
    odprta uganka, soba ima lahko prizor pred odhodom. Tablica je skupna preizkusni sobi in Trgovini (`rooms/tablica.js`).
  - **Kjer je bilo treba ugibati ali je motilo (popravljeno med igranjem samo iz slik):** spodnji del omare in brusa se na dotik ni odprl; na receptih v UV ni bilo robov listov in oznak L in D;
    zgornja puščica je številko zmanjšala (okvir za očala in brus); kljuka v odprtem predalu ni bila vidna; pod kolesci brusa so kukale sosednje številke; na telefonu je daljše ime
    predmeta prelomilo vrstico in premaknilo sobo; prizor iz leta 1974 je kazal noge namesto človeka; pomoč po 20 s je v 2. sobi govorila o steklih, preden je bilo zeleno pobrano.
  - **Možnosti, če stekla ne uporabiš** (najmanj med semeni): omara brez toplote 220; tablica brez toplote 5, brez UV 24; recept brez toplote 4, brez UV 36; zobniki 512; stikala brez toplote 256,
    brez rentgena 56; brus brez UV 216, brez rentgena 4. Kjer je številka majhna, ugibanje zavira premor po treh napakah.
  - **Meritve:** 36 testov v 4,5 s. Chrome brez okna na namizni kartici: 121–175 sličic na sekundo, najdaljši zastoj ob odprtju Delavnice 162 ms; ob menjavah sob
    262 geometrij in 48 tekstur (Trgovina), 434 in 36 (Delavnica), brez rasti. To ni meritev telefona.
  - **Ni preverjeno:** pravi telefon (sličice, dotik, vibriranje), zvok na posluh, prava Supabase in igralec, ki ugank ne pozna. **Pred fazo 04 naj sobi nekdo odigra** in opombe zapiše sem.
- **22. 12. 2026, faza 04 (Otroška soba in Jedilnica):**
  - Poglavje 1 je celo. Semeni kampanje sta `otroska-16` in `jedilnica-4` (izbrani po merilih berljivosti: razlike med podatki dovolj velike, nič urejeno po vrsti). Uporabnikovih opomb po igranju sob 1 in 2 ni bilo.
  - **Pregled vseh 12 ugank:** po obliki sta si bili v sosednjih sobah preveč podobni zadnja uganka 3. sobe in sef v 4. sobi. V 3. sobi je zato en namig prestavljen na drug predmet kot v promptu (kateri, piše v
    `rooms/otroska.js`; tu ne, ker bi izdal rešitev). Ostali pari se razlikujejo po ključavnici ali po tem, kje so podatki.
  - **Odstopanja:** vrata se odpirajo v sobo, zato jih vlak ne potisne, ampak izbije zagozdo pod njimi. Jedilnica ima polovico stranice 2,7 (ploščina 1,38× običajne). Stene S in E so v začetnem pogledu za kamero:
    soba se zavrti s potegom, nato je vsako od sedmih mest odprto z enim dotikom (preverjeno pri 375×812, najmanjše 48×63 px).
  - **Splošni dodatki:** ura in sef sta skupna preizkusni sobi in Jedilnici; kamera lahko sledi gibu (`film`); prizor ob koncu se da preskočiti; zadnja soba poglavja ima svoje okno in melodijo.
  - **Popravljeno med igranjem samo iz slik:** postelja je zakrivala del police; črte merila so prečrtale številke; lestva na steni je rezala spodnje portrete; dva predmeta gostov od zgoraj nista bila prepoznavna; krožniki na steni
    so bili na telefonu predrobni (zdaj v cikcaku, skoraj dvakrat večji); ročica je gledala skozi vrata sefa; kamera je med preletom rezala, kar je gledala.
  - **Pomnilnik:** pri menjavi sob je občasno ostala ena tekstura prejšnje sobe (Three.js jo po sprostitvi znova naloži). Odpravljeno v `stage.js` in `play.js`; po osmih sobah v meniju vedno 2 geometriji in 2 teksturi.
  - **Možnosti, če stekla ne uporabiš** (najmanj med semeni): igrače brez rentgena 120, brez preteklosti 6.720; merilo brez UV 6, brez preteklosti 1.000; vlakec brez toplote 15, brez preteklosti 360;
    miza brez toplote 64, brez UV ali preteklosti 360; ura brez rentgena 3, brez preteklosti 144; sef brez toplote 15, brez UV ali preteklosti 24, brez rentgena 5.
  - **Meritve:** 48 testov v 2,3 s (prej 36 v 4,5 s; pohitreno je preverjanje tablice). Reševalnik: igrače 0,17 ms, miza 0,30 ms na seme. Zaključni prizor 15,5 s. Otroška soba 482 geometrij in 45 tekstur, Jedilnica 547 in 48.
    Chrome brez okna na namizni kartici, 375×812 pri gostoti 3, Jedilnica: procesor upočasnjen 4× 173–176, 6× 118–168 sličic na sekundo. To **ni** meritev telefona.
  - **Preverjeno:** obe sobi rešeni samo iz posnetkov (dotik 375×812, miška 1280×800), celo poglavje na praznem profilu z osvežitvijo sredi 3. sobe, oba prizora tudi z zmanjšanim gibanjem, konzola brez napak.
  - **Ni preverjeno:** pravi telefon, zvok na posluh, prava Supabase in igralec, ki ugank ne pozna. **Pred odločitvijo B naj poglavje nekdo odigra** in opombe zapiše sem.
- **22. 12. 2026, faza 05 (co-op za 2–4):**
  - Vse po promptu: `net/lenses.js`, `net/protocol.js`, `net/table.js`, `ui/crew.js`, `view/rings.js`; opis za naprej je v `games/optikova-hisa/README.md`, »Skupna igra«. Podatki sobe so v stanju, ki ga dobijo vsi (sprejeto).
  - **Je kdo brez dela?** Tabela za vse štiri sobe in 2, 3, 4 igralce (`node tools/optikova-hisa-delitev.mjs`): s samo osnovno delitvijo bi v posameznih delih Delavnice, Otroške sobe in Jedilnice kdo imel le leče,
    ki jih odprte uganke ne rabijo. Popravek: tak igralec dobi še **dodatno skupno lečo**, ki je zdaj potrebna, imetnik pa svojo obdrži. Test to preveri za vsak dosegljiv trenutek in 1–4 igralce. V tabeli so imena ugank, rešitev ni.
  - **Odstopanja:** naprava pošilja dejanja po vrsti (`id` = igralec~seja:številka), zato je v `korak` le zadnja številka vsake naprave, ne seznam vseh `id`; v `korak` so še delitev leč, predlogi menjav, prisotnost in čas igre.
    Menjava leč gre skozi ista potrjena dejanja kot vse drugo. Namig nosi stopnjo, zato dve hkratni prošnji odpreta (in porabita) enega. Tipka na sefu se v družbi sproži ob spustu prsta, da je dolgi pritisk prost za »Poglej sem«; na tipkovnici ga da K.
    Beležka skupne igre je shranjena ločeno od solo beležke.
  - **Popravljeno med preverjanjem:** izgubljeno sporočilo o rešeni uganki ni sprožilo odprtja pri vseh (dogodki se zdaj izračunajo iz razlike stanj); vlečenje je poslalo sto sporočil v dveh sekundah (zdaj največ 10/s); TV je imel gumb »Namig« brez učinka.
  - **Meritve:** 74 testov v 4,6 s: vsaka soba z 2, 3 in 4 igralci čez 8 semen, zakasnitev 30–220 ms, izguba in podvojitev po 10 %, host odide na naključnem koraku. Največji `korak` 1.377 znakov. Prevzem hosta po zaprtem oknu 6–7 s.
  - **Preverjeno v brskalniku** (dejanja je delal bot prek igre; dotik, miška in posnetki posebej): 2 igralca Trgovina do konca z menjavo leč; 3 igralci Jedilnica do konca, host odide sredi sefa, novi host osveži stran med premorom; 4 igralci Trgovina
    pri 120 ms in 5 % izgube, zavrnjena menjava, skupni namig, vrnitev po 30 s; TV kot host in gledalec, pozna pridružitev zavrnjena, med sobama sprejeta, naslednja soba v istem lobbyju; solo soba v teku po skupni igri nespremenjena in dokončana.
    Telefon 375×812 in namizje, konzola brez napak.
  - **Prava Supabase, 2 testna profila** (`TestOh1`, `TestOh2`): Trgovina do konca, osvežitev igralca, naslednja soba, prevzem hosta po 6,9 s. Realtime vrne predmete s ključi po abecedi; navidezno omrežje v testih zdaj dela enako.
  - **Ni preverjeno:** igra z ljudmi (nihče še ni igral), pravi telefoni in različna omrežja, zvok na posluh, več kot 2 igralca na pravi Supabase.
- **22. 12. 2026, prompti za sklop 3:**
  - Osem sob je v **štirih fazah po dve** (prvotno dve fazi po štiri): tudi poglavje 1 je bilo razdeljeno, ker so štiri ročne sobe preveč za eno sejo. Peta leča je zato faza 10, premešane in dnevna 11, objava 12; serija ima **12 faz**. V že izvedenih promptih so ostale stare številke.
  - Motor dobi: namige za par leč (06), ključavnico za pretakanje in `sees` (07), sobe v letu 1974 (08), žarek in izbiro konca (09). Posledice v prihodnosti so odvisne od rešenih ugank, zato ne rabijo nove vrste stanja.
  - **Preverjeno z izračunom pred pisanjem** (začasna skripta, ni v repoju): števke iz dveh polovic, pravila za kozarce, pretakanje (3 sodi imajo premalo stanj, 4 jih imajo 144) in žarek. Pri žarku zrcala z dvema legama niso dala nobene dobre postavitve,
    s tretjo, zloženo lego pa vsako seme.
- **22. 12. 2026, faza 06 (Temnica in Kurilnica, dve leči hkrati):**
  - Vse po promptu. Opis za naprej je v `games/optikova-hisa/README.md`, »Dve leči hkrati«. Semeni kampanje sta `temnica-1` in `kurilnica-1`: preverjeni na posnetkih, ne izbrani med več sto kot pri poglavju 1. Uporabnikovih opomb po igranju 1. poglavja ni bilo.
  - **Zlaganje:** dolg pritisk (0,42 s) ali Shift + številka; »🔗 Razdruži« na sponi. V družbi se zloži samo par, ki je v `pairs` sobe, in šele, ko je držalo pobrano; na sponi piše, čigavo je drugo steklo. V Kurilnici noben namig ne zahteva para,
    toplota in UV sta zložljiva zaradi udobja. V sobah 1–4 dolg pritisk naredi navadno menjavo.
  - **So `kadi` in `pec` preveč podobne poglavju 1 (»toplota izbere, druga leča uredi«)?** Po ogledu ne: pri kadeh toplota da stolpec v razpredelnici na steni, pri kotlu toplota izbere in uredi, UV pa je slovar znakov na drugem mestu. Predstavitve nista spremenjeni.
    Pač pa imata prva in zadnja uganka Kurilnice isto pravilo o vrstnem redu: druga namenoma uporabi, kar je igralec izvedel pri prvi. Če bo to komu preveč enako, je to prvi kandidat za spremembo.
  - **Prostor za drobce pete leče (faza 10):** Temnica: stena E nad vrvjo s fotografijami, približno 2,0 × 0,5 m. Kurilnica: stena S nad klopjo, približno 1,5 × 1,2 m. Obe steni sta v začetnem pogledu za kamero, soba se zavrti s potegom.
  - **Popravljeno med igranjem samo iz slik:** segreto mesto v Kurilnici je rahlo žarelo že pred rešitvijo; rentgen je v Temnici kazal oznake izbranih opek pri vseh; skozi odprto steno je štrlela letev obloge; listek je bil napol skrit za oblogo; ročaji so se zlivali s cevjo;
    zapah je visel čez odprta vrata. Senčilnik ni več sprožil opozorila v konzoli. Par z dveh naprav se je ob naglem odhodu soigralca ugasnil prepozno (zdaj, ko ga ni več med prisotnimi).
  - **Možnosti, če stekla ne uporabiš** (najmanj med semeni): negativi brez UV 8, brez rentgena 12; kadi brez toplote 216, brez UV 1.000; opeke brez toplote 15, brez preteklosti 35; ročaji brez toplote 24, brez UV 15; razdelilniki brez rentgena 256, brez preteklosti 3; kotel 3.024.
  - **Meritve:** 94 testov v 3,7 s. Chrome brez okna na namizni kartici, 375×812 pri gostoti 2, procesor upočasnjen 4×: 174 sličic na sekundo z eno in z dvema lečama (meja zaslona; to **ni** meritev telefona). Par v mirovanju: 0 izrisov v 2 s.
    Enajst menjav sob: Temnica vedno 248 geometrij in 43 tekstur, Kurilnica 254 in 24, brez rasti.
  - **Preverjeno:** obe sobi rešeni samo iz posnetkov (dotik 375×812); z miško 1280×800 in tipkovnico Temnica do konca, Kurilnica do odprtega kotla (izhod samo z dotikom); zlaganje z dolgim pritiskom in s tipkami; Temnica z zmanjšanim gibanjem do konca; pripeta slika para; sobe 1–4 odprte z vsemi mesti;
    2 in 3 igralci: par z dveh naprav, ugasnjeno steklo in odhod. Konzola brez napak. V tabeli delitve ima pri vsaki odprti uganki vsak od 2, 3 ali 4 igralcev koristno lečo.
  - **Ni preverjeno:** pravi telefon (sličice, dolg pritisk s prstom, vibriranje), zvok na posluh, prava Supabase, cela soba v družbi do konca v brskalniku (do konca jo odigrajo testi) in igralec, ki ugank ne pozna.
- **22. 12. 2026, faza 07 (Vinska klet in Arhiv stekel, konec 2. poglavja):**
  - Obe sobi, ključavnica `pour` in lastnost `sees` po promptu. Semeni kampanje sta `klet-1` in `arhiv-1`, preverjeni na posnetkih. Uporabnikovih opomb po igranju prejšnjih sob ni bilo.
  - **Pregled vseh 24 ugank:** zadnja uganka 7. sobe ima isto pravilo o vrstnem redu kot 6. soba, zato je drugače predstavljena (podatek je na drugem predmetu in v drugi obliki, podrobnosti v `rooms/klet.js`). Klop v 8. sobi to pravilo uporabi le za izbiro med dvema
    in ima nov prikaz (tirnica z merilom). Ostali sosednji pari se razlikujejo po ključavnici ali po tem, kje so podatki. Če bo ohlajanje v treh sobah zapored komu preveč, je zadnja uganka 7. sobe prvi kandidat za spremembo.
  - **Novi prikazi za naprej:** `barrels` (`pour.js`), `rail` (`rail.js`), `knobs` (`knobs.js`); poglavje ima lahko svojo melodijo (`chapter.sound`).
  - **Prostor za drobce pete leče (faza 10):** Vinska klet: desni del stene E. Arhiv: desni del stene S. Obe steni sta v začetnem pogledu za kamero, soba se zavrti s potegom.
  - **Popravljeno med igranjem samo iz slik:** predmet v predalu kartoteke in žarnica v predalu klopi se od zgoraj nista dobro videla; izza platna po rešitvi ni bilo luči, čeprav jo besedilo omenja; ohišje projektorja je v rentgenu zakrivalo gumbe; oznake na sodih so bile za desko;
    listek ob klopi je bil napol zakrit.
  - **Možnosti, če stekla ne uporabiš** (najmanj med 60 semeni): kozarci brez UV ali rentgena 120; sodi brez UV ali preteklosti 2 (brez rentgena se vsebine ne vidi); grozd brez toplote 229, brez preteklosti 729; predali brez rentgena ali preteklosti 1.320;
    klop brez toplote 20, brez UV 256; projektor brez kateregakoli stekla 6.
  - **Skritost količin:** brez rentgena se slike in besedila (tudi za bralnik zaslona) dveh različnih stanj sodov ne razlikujejo več kot dve sliki istega stanja (primerjava slikovnih pik).
  - **Meritve:** 116 testov igre v 4,5 s. Chrome brez okna na namizni kartici, Arhiv 375×812 pri gostoti 2, procesor upočasnjen 4×: 110 sličic na sekundo v vseh steklih, najdaljša sličica 20 ms (to **ni** meritev telefona). Osem menjav sob: Vinska klet vedno 456 geometrij in 39 tekstur,
    Arhiv 311 in 65, brez rasti. Zaključni prizor 13,3 s, z »Manj gibanja« 6,6 s, preskok deluje.
  - **Preverjeno:** celo 2. poglavje na profilu z rešenim 1. poglavjem (prvi dve sobi je odigrala skripta); samo iz posnetkov Vinska klet z dotikom 375×812, z osvežitvijo sredi pretakanja, in Arhiv z miško 1280×800. Obratni kombinaciji (klet z miško, Arhiv z dotikom) je odigrala skripta, ki
    rešitev pozna, s pravimi dotiki. Obe sobi s 3 igralci v brskalniku do konca (dejanja je delal bot), tudi trije, ki pretakajo hkrati. Tipkovnica na sodih, klopi in projektorju. Konzola brez napak. V tabeli delitve ni nihče brez dela.
  - **Ni preverjeno:** pravi telefon, zvok na posluh, prava Supabase, odhod hosta v teh dveh sobah v brskalniku (pokrivajo ga testi) in igralec, ki ugank ne pozna.
  - Tveganje »12 sob je preveč dela« je bilo predvideno za pregled po tej fazi: obseg ostane 12 sob, dokler uporabnik ne odloči drugače.
- **22. 12. 2026, faza 08 (Trgovina 1974 in Zimski vrt, začetek 3. poglavja):**
  - Obe sobi, `era`, posledice in hiša leta 1974 na začetnem zaslonu po promptu. Kako deluje, je v `games/optikova-hisa/README.md`, »Soba leta 1974«. Soba 9 ima seme 1. sobe, soba 10 `vrt-1` (preverjeno na posnetkih). Uporabnikovih opomb po igranju prejšnjih sob ni bilo.
  - **Odstopanja:** na pultu v 9. sobi stoji v obeh časih devet stvari, v 1. sobi so videti samo tri od njih; kljuka vrat je v predalu, zato so vrata po odmaknjenem zapahu priprta; hiša leta 1974 je nad hišo danes, ker je po 2. poglavju tam naslednja soba.
    Zamenjava časov je v `stage.js` in senčilniku (dve novi podobi: leto 1974 s prostim očesom in hladna prihodnost).
  - **Prihodnost skozi napačno steklo:** isti prostor s spremenjenim podatkom namiga je skozi vsa druga stekla enak do slikovne pike (devet podatkov, vsi pogledi). Pred rešitvijo gred rumeno steklo ob različnih gredah pokaže isto sliko.
  - **Sobe 1–8:** vseh 40 pogledov (osem sob, pet pogledov) pred spremembo in po njej: razlika največ 2 od 255 stopenj barve, kolikor znaša šum izrisa.
  - **Popravljeno med igranjem:** stojalo je na širokem zaslonu prestreglo dotik stvari za njim; prava senca kazalca je kazala drugo uro kot namig; napisa pod kolescema je zakrival okvir; klopca je zakrivala dotik lopute; vrečke na sprednjih gredah so zakrivale oznake zadnjih.
  - **Prostor za drobce pete leče (faza 10):** Trgovina 1974: stena S je prazna. Zimski vrt: stena E med oknom in vogalom. Obe steni sta v začetnem pogledu za kamero.
  - **Možnosti, če stekla ne uporabiš** (najmanj med 40 semeni): zapahi brez rentgena ali prihodnosti 220; geslo brez UV 24, brez prihodnosti 5; sledi brez toplote ali prihodnosti 3.024; sončna ura brez UV ali prihodnosti 12; cvetovi brez toplote 70, brez UV 24;
    grede brez toplote ali rentgena 4 (najmanj v sobi; ustavi jih premor po treh napakah).
  - **Meritve:** 135 testov igre v 5,7 s, vsi testi 1049/1049. Chrome brez okna na namizni kartici, 1280×800: do 311 klicev izrisa in 27.000 trikotnikov na sličico, gradnja sobe pod 35 ms. Osem menjav sob: Trgovina 1974 vedno 576 geometrij in 60 tekstur, Zimski vrt 373 in 55, brez rasti. Sličic na sekundo to pot nismo merili.
  - **Preverjeno:** namigi obeh sob prebrani s posnetkov; nato je obe sobi do konca odigrala skripta, ki rešitev pozna, s pravimi dotiki (375×812) in kliki (1280×800, z »Manj gibanja«), z osvežitvijo po vsaki uganki (posledice ostanejo). Dva igralca v brskalniku v obeh sobah do konca
    (dejanja je delal bot): par z dveh naprav, ime »Prihodnost« na steklih, sponi in v menjavi. Tipkovnica na pultu. V tabeli delitve ni nihče brez dela. Konzola brez napak.
  - **Ni preverjeno:** pravi telefon, zvok na posluh, prava Supabase, odhod hosta v teh dveh sobah v brskalniku (pokrivajo ga testi) in igralec, ki ugank ne pozna.
- **22. 12. 2026, faza 09 (Observatorij, zadnja soba, dva konca):**
  - Obe sobi, izbira, prizora, »Zadnja izbira« in skupna izbira po promptu. Kako izbira deluje, je v `games/optikova-hisa/README.md`, »Izbira konca«. Uporabnikovih opomb po igranju prejšnjih sob ni bilo.
  - **Odstopanja:** soba 12 nima besedila »Konec poglavja«, ker okno konca pokaže konec in povzetek kampanje. V družbi okno konca nima gumba »Zadnja izbira« (ponovi jo vsak sam z začetnega zaslona). Ponovljena izbira uporabi stalno seme sobe.
  - **Prostor za drobce pete leče (faza 10):** po načrtu so drobci v sobah 1–8; prazna je v obeh sobah stena S (v sobi 12 levo od okna). Prazni okvir nad kolesci v sobi 12 čaka na peto lečo.
  - **Možnosti, če stekla ne uporabiš** (najmanj med 60 semeni): karta 24, 12 in 12; žarek brez UV 7, brez rentgena 2; ozvezdje brez toplote 120, brez UV ali prihodnosti 2; maketa brez rentgena ali preteklosti 2; dlan brez toplote 120, brez UV 2; okvir 4 za vsako steklo.
    Kjer ostaneta dve možnosti, igralec lahko ugiba; ustavi ga le premor po treh napakah.
  - **Generator:** maketa zavrže približno 94 % poskusov, povprečno 17 na seme, skupaj pod 0,3 ms na seme. Pri žarku je med 200 semeni 196 z eno ploščo in 4 z dvema. Test edine rešitve žarka (2.187 leg) teče na vseh 200 semenih v splošnem testu, podrobni test pravila o zrcalih na 40.
  - **Meritve:** 158 testov igre v 7,1 s (meja 12 s), vsi testi 1072/1072 (269 s). Namizni računalnik, 1280×800: soba 12 približno 1,1 ms na sličico (oko, toplota, rentgen). Šest menjav sob: Observatorij vedno 355 geometrij in 93 tekstur, soba 12 vedno 292 in 77, brez rasti. Prizora 17,2 in 15,9 s, mirno 9,9 s, preskok 1 s.
  - **Popravljeno med igranjem:** napis ob svetlobni mizi je zakrival predal; naslanjač je zakrival okvir; vogal skrite mize je gledal izza zavese in se videl z rentgenom; prehod na prizora je šel čez prazen prostor.
  - **Preverjeno:** sobi 11 in 12 rešeni z miško (1280×800) po namigih s posnetkov, z osvežitvijo po uganki in tik pred izbiro; reševal je tisti, ki je sobi napisal. Postavitev in vsa stekla pregledana tudi na 375×812. Kampanja na praznem profilu: sobe 1–10 je skozi igro odigral bot, 11 in 12 miška;
    oba konca; sredi 9. sobe izbrisan krajevni zapis in nadaljevano iz `game_saves` lokalnega adapterja. Trije igralci v treh zavihkih v obeh sobah do konca, različni izbiri, premislek hosta, vsem zapisan isti konec. »Manj gibanja«. Konzola: samo opozorila Chroma o tresenju brez dotika (sprožil jih je bot).
  - **Ni preverjeno:** celotni sobi z dotikom do konca (na 375×812 so bile z dotikom preverjene le posamezne poteze, uganke je rešil bot), pravi telefon, sličice na sekundo med igranjem, zvok na posluh, prava Supabase z dvema napravama, odhod hosta med izbiro v brskalniku (pokrivajo ga testi) in igralec, ki ugank ne pozna.
- **22. 12. 2026, prompti za sklop 4:**
  - Napisani so vsi trije (10, 11, 12) naenkrat, na uporabnikovo željo brez čakanja na opombe po igranju. Iz tega sledi O12: pogoj objave s človekom, ki rešitev ne pozna, nadomesti slepi preizkus. Tveganje ostane in ga objava uporabniku pove.
  - **Drobci** so v posebnem načinu »obisk« in ne v običajni igri, kot je bilo mišljeno prej: podatki, različice in shranjene igre sob 1–8 se tako ne spremenijo. Motor obisk že zmore: `beforeExit` z vsemi štirimi lečami in šestimi pari deluje v vseh osmih sobah.
  - **Preverjeno z izračunom pred pisanjem** (začasna skripta, ni v repoju, 200 semen): osem drobcev in dvanajst dnevnih ugank ima natanko eno rešitev, brez vsake potrebne leče ostanejo vsaj 3 možnosti. Poti na zemljevidu so tri, ker bi pri eni sami brez preteklosti ostali le dve možnosti. Tehtnica ima teže 1–20, ker pri manjših večkrat obstaja druga trojica z isto vsoto.
  - **Premešane sobe:** `vary` vseh 12 sob je bil izračunan na 2.000 semenih na sobo: vse različno, najdlje 6 ms, med 100 rešenimi nobena brez poti. Berljivosti naključnih semen na zaslonu še nihče ni pregledal.
  - **Najdeno v kodi:** `solved()` zapiše zvezdice kampanje za katerokoli seme (popravi 11); `restoreState` in `checkProgress` neznana polja zavržeta (upoštevata 10 in 11); `hub.dailySeed()` ne upošteva `?datum=`, `hub.today()` pa ga v offline načinu; naslovne slike igre še ni.
- **22. 12. 2026, faza 10 (peta leča):**
  - Obisk rešene sobe, osem drobcev, peta leča in skriti konec so narejeni po promptu, sam in v družbi. Kako deluje, je v `games/optikova-hisa/README.md`, »Obisk in drobci«. Pravila drobcev so v `rooms/shards.js`, postavitev v `view/shards.js`; podatki sob 1–8 in njihov `v` so nespremenjeni.
  - **Odstopanja:** pogoj pete leče je v motorju splošen (`needs: 'glass'` pri izbiri), ni vezan na id sobe; dejanje `glass` potrdi host kot vsa druga, zato ga igralec, ki jo vstavi, vidi šele po potrditvi. V vitrini Jedilnice so kosi vidni samo z rentgenom, zavesa jih skriva v vseh drugih steklih. Slika v peti leči se osvežuje samo, ko jo igralec gleda od blizu (največ 10-krat na sekundo), sicer se izriše enkrat.
  - **Meritve:** 163 testov igre v 8,4 s (meja 13 s), vsi testi 1077/1077 (257 s). 200 semen na drobec: vedno natanko ena rešitev, brez vsakega potrebnega stekla ostane vsaj toliko možnosti, kot pravi tabela v promptu. Pogledi vseh sob v običajni igri pred spremembo in po njej (soba in vsa mesta od blizu, vsa stekla, začetek in konec sobe): 640 primerjav, razlika 0. Najmanjša izbira na telefonu 375 px: 45 px (Jedilnica), drugod vsaj 56 px. Obiski istih sob se ne nabirajo v pomnilniku (geometrije enake).
  - **Popravljeno med preverjanjem:** v igralčevem kadru zadnjega prizora sta osebi zakrivali steklo; drobec se je dvignil za predmetom namesto pred njim; slika v peti leči je bila presvetla.
  - **Preverjeno v brskalniku:** vseh osem drobcev pobranih s kliki po posnetkih (štirje na 375×812, štirje na 1280×800; v večino mest je pogled odprla konzola, v Trgovini miška), napačni dotiki in premor, trije namigi, osvežitev strani med obiskom, solo soba v teku nespremenjena, izhod iz obiska v vseh osmih sobah, vstavitev in tretji konec, preskok, »Manj gibanja«. Dva igralca v dveh zavihkih: drugi igralec vstavi lečo, prvi (brez drobcev) vidi izbiro, isti konec se zapiše obema, drobci ne. Konzola čista.
  - **Ni preverjeno:** pravi telefon in dotik (kliki so bili miška pri velikosti telefona), zvok na posluh, prava Supabase in drobci na drugi napravi (združevanje pokrivajo testi), sličice na sekundo (okno brskalnika je risalo le 2 na sekundo; zato je tudi trajanje prizora, približno 19 s, izračunano), TV kot host v brskalniku (pokrivajo ga testi) in igralec, ki ugank ne pozna.
  - **Najdeno:** ob menjavi Vinske kleti z drugo sobo ostane ena tekstura več na krog. Enako je v različici pred to fazo, zato je tu nismo spreminjali; smiselno za 12.
- **22. 12. 2026, faza 11 (premešane sobe in dnevna soba):**
  - Premešane sobe sam in v družbi, šest dnevnih sob, dnevni poskus in kartica »Podstrešje« so narejeni po promptu. Kako deluje, je v `games/optikova-hisa/README.md`, »Premešane sobe« in »Dnevna soba«. Podatki, semena kampanje in `v` obstoječih sob so nespremenjeni.
  - **Berljivost naključnih semen:** 12 sob, po šest semen, vsa mesta z namigi v 375×812: vse berljivo, delež zavrnjenih 0 %. `fair` je na voljo, uporablja pa ga nobena soba, ker generatorja Ure in Trgovine 1974 slabe postavitve zavržeta že sama.
  - **Odstopanja:** pred prvim videnim koncem se rešena soba ponovi s stalnim semenom brez okna »Znova« / »Premešaj«. `onDaily` se pokliče enkrat, a še ne naredi nič (faza 12).
  - **Popravljeno med preverjanjem:** gumbi, ki so bili na začetku videti vklopljeni; predalček pod ploščo; besedilo dveh listkov; odvečni podatek v tretjem namigu; znak, ki ga je zakrival ovratnik.
  - **Meritve:** 197 testov igre v 9,4 s (meja 15 s), vsi testi 1111/1111 (262.3 s). Prvo odpiranje dnevne sobe v sveže zagnanem brskalniku 2,2 s (Delavnica 1,8 s), naslednja 0,3 s. Dvanajst menjav treh dnevnih sob: geometrije in teksture v vseh štirih krogih enake. Chrome brez okna, namizna kartica, 1280×800, ena soba: približno 240 sličic na sekundo v vseh steklih.
  - **Preverjeno:** vseh šest dnevnih sob na dnevih, ki jih reševalec še ni videl, rešenih samo iz posnetkov (bral je tisti, ki je sobe napisal) in nato odigranih z dotikom v 375×812 od začetnega zaslona do konca. Namig z minuto, osvežitev in nadaljevanje, ustavljena ura ob skriti strani, niz, naslednji dan, dokončanje po polnoči, ponovitev brez zapisa, »Začni znova« kampanje ob dnevni v teku.
    Tri premešane sobe (Trgovina, Vinska klet, zadnja) je od začetnega zaslona do konca odigral bot, z »Manj gibanja«; zvezdice kampanje enake. Trije igralci v treh oknih v premešani Jedilnici do konca in nazaj v lobby (dejanja je delal bot). Konzola brez napak.
  - **Ni preverjeno:** koliko časa za dnevno sobo potrebuje človek (cilj je 5 minut; skripta z znano rešitvijo rabi 10–16 s, kar o tem ne pove nič), dnevne sobe z miško do konca, pravi telefon, zvok na posluh, prava Supabase z dvema napravama (združevanje pokrivajo testi) in igralec, ki ugank ne pozna.
- **23. 12. 2026, faza 12 (objava):**
  - Slepi preizkus, slike, glasba, `rewards.js`, lestvica dnevne sobe, 14 + 2 dosežka, 8 nalog, trgovina in začetni zaslon so narejeni po promptu. Kako deluje, je v `games/optikova-hisa/README.md`, »Nagrade, glasba, slike«. **Igra ostaja `"soon"`.**
  - **Slepi preizkus:** dva podagenta samo iz posnetkov in s kliki, brez kode in brez `__optik()`. Delavnica 4:31, Vinska klet 5:10, Zimski vrt 4:06, dnevna soba 2:06. Nihče ni odprl nobenega namiga in ni oddal napačne rešitve, razen dveh prezgodnjih pritiskov na gumb v Zimskem vrtu. Podagent je hitrejši in bolj sistematičen od človeka, zato časi niso merilo. **Z ljudmi igra ni bila preizkušena.**
    Popravljeno: zavajajoč gumb in neresnično besedilo v Zimskem vrtu, okras brez opisa, znak na gumbu, ime dnevne sobe in enaka imena dveh predmetov, prazen list v Delavnici, prazna kartica v Vinski kleti (zdaj ima črtico), dotik predmeta v vrstici pove, kaj je, »×« in Esc takoj za »Nazaj« ne zapustita sobe. Šifra, ki bi jo kdo uganil brez reševanja (zaporedne številke), se v Vinski kleti ne žreba več; zato ima soba `v: 2` in začeta igra v njej se začne znova.
  - **Odstopanja:** velike sobe so tri (kot v tem načrtu), prompt pravi štiri. Slika poglavja se pokaže pred prvo sobo poglavja, dokler ta ni rešena (2,6 s, dotik ali tipka jo preskoči; v družbi je ni), in v oknu ob koncu poglavja.
  - **3D:** enake drobnarije v sosednjih sobah zamenjane (gnezdo, pločevinka), na prazne stene dodani obešalnik, česen, lestev in polica. Brez namigov; ob obisku se umaknejo.
  - **Popravljeno med preverjanjem:** Esc v oknu z namigi je zaprl okno in hkrati zapustil sobo; barva teme je prekrila toplo ozadje igre.
  - **Uhajanje teksture** ob menjavi Vinske kleti (faza 10) se ne ponovi več: pet parov sob, števec tekstur se med menjavami ne povečuje. Vzroka nismo posebej iskali.
  - **Pogoj objave, točka za točko:**
    - kampanja sam: ✅ bot prek igre na praznem profilu, vseh 12 sob, 1280×800, konzola čista; v družbi: ⚠️ v tej fazi dve sobi s tremi igralci, ostale sobe so bile v družbi do konca odigrane v fazah 05–11;
    - vse sobe preveri reševalnik: ✅ testi; dnevna soba: ✅ prvi poskus, ponovitev brez zapisa, lestvica;
    - telefon 375 px brez drsenja: ✅ prvi gumb na začetnem zaslonu, soba 1 po enem dotiku; 812×375 ✅ začetni zaslon in soba 1;
    - vsi trije konci: ✅; slepi preizkus: ✅ in popravki zgoraj;
    - nagrade natanko enkrat: ✅ testi in brskalnik (osvežitev tik po rešitvi, trije igralci, odhod hosta sredi sobe); nič pri `"soon"`, ponovljeni izbiri in vaji ✅ v brskalniku, obisk in TV samo v testih;
    - potrditev uporabnika: ✅ 23. 12. 2026.
  - **Drugo preverjeno:** soba 1 od začetka do konca samo s tipkovnico; fokus v oknu namigov; vsi gumbi imajo ime; vse uganke skozi vsa stekla v sivinah; brez slik; blokiran CDN; slike ob prvem obisku 109 KB, vse skupaj približno 400 KB; nadzorna plošča, trgovina, nakup in oprema držala.
  - **Omejitev lokalnega načina:** kadar več zavihkov istega brskalnika konča hkrati, si v skupnem `localStorage` prepisujejo nagrade. Vsak zavihek jih pokliče natanko enkrat; pri Supabase vsak piše svoje. Obstajalo je že prej in velja za vse igre.
  - **Ni preverjeno:** igra z ljudmi, pravi telefon, zvok in glasba na posluh, prava Supabase z dvema profiloma (nagrade, prevzem hosta, druga naprava), katalog trgovine na pravi bazi.
  - **Meritve:** 201 test igre v 10,0 s (meja 15 s), vsi testi enkrat (263 s): 1115 od 1116; padel je test, ki temo v `THEMES` dovoli samo objavljeni igri. Tema je zato prestavljena med korake preklopa, prizadeti testi (teme, slike, igra) so nato uspešni.
  - **Slike niso v commitu** (naslovna, tri poglavja, trije konci, z vpisom v `CREDITS.md`): čakajo potrditev. Brez njih je manifest prazen in igra pokaže rezervo.
- **23. 12. 2026, objava:**
  - Slike potrjene in v commitu. Šest držal vpisanih v `shop_items` na pravi Supabase (samo nove vrstice, shema nespremenjena). Varnostni svetovalec je bil pregledan tik pred vpisom: samo znana opozorila (anonimna prijava, tabele brez pravil); vpis vrstic nanje ne vpliva. Svetovalca za hitrost nismo poganjali.
  - **Preizkus na pravi Supabase** z dvema novima profiloma (»Preizkus 1«, »Preizkus 2«) v ločenih brskalniških kontekstih: sobi 1 in 2 skupaj, odhod hosta sredi 2. sobe in dokončanje, osvežitev po rešitvi, prijava na drugi »napravi« brez krajevnih podatkov (napredek je tam, začeta soba se nadaljuje), dnevna soba z zapisom na lestvici. V bazi je za vsako rešitev natanko en zapis XP, igre in dosežka. Konzola čista.
    Dejanja je delal bot; dnevno sobo je namenoma reševal 7 minut, da na lestvici ni neresničnega rekorda. Profila in njuni zapisi so bili po preizkusu izbrisani (na uporabnikovo željo).
  - Igra je `"live"`, z barvno temo; naloge veljajo od 24. 12. 2026. Vsi testi: 1115 od 1116; padlo je le pravilo adventnega koledarja, igra je dodana med igre brez svojega dne (pravilo z 18. 12. 2026), sklop nato uspešen.
  - **Ni preverjeno:** igra z ljudmi, pravi telefon, zvok in glasba na posluh, nakup držala na pravi bazi.
