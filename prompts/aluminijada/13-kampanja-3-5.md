# Aluminijada 13 — kampanja 3–5: Po svetu, Izpad v Alcadu, Velika rja

> **Stanje:** ✅ `32cb8d0` (25. 12. 2026; meritve in zgrešeni cilji so v dnevniku načrta). Predpogoj: [12](12-kampanja-1-2.md) ✅ (`64af594`, `4a07f07`).
>
> Uporaba: v novi seji (delovna mapa je koren repoja) napiši
> **»Preberi prompts/aluminijada/NACRT.md in v celoti izvedi prompts/aluminijada/13-kampanja-3-5.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Kampanja«, odločitve O7 in O13–O16, dnevnik faze 12) in [`12-kampanja-1-2.md`](12-kampanja-1-2.md). Nato zemljevid modulov, `data/kampanja/`, `engine/misija.js`, `play/kampanja.js`, `play/napredek.js` in
`tools/aluminijada-kampanja.mjs`. Za rjavce in Oksida poglej `games/alu-obramba/enemies.js` in `games/alu-obramba/art/opisi.js`, za slike `CLAUDE.md` (»Grafika z AI«).

**Prompt je napisan pred izvedbo faze 12.** Imena polj, vrste ciljev in številke v kodi imajo prednost pred tem besedilom. Najprej preberi pripombe uporabnika na poglavji 1 in 2 in jih upoštevaj; če jih ni, ga vprašaj, kje je obtičal.

## Cilj

Cela kampanja od začetka do konca: še **18 misij, od tega 3 šefi**, rjavci kot nasprotniki, Mojster Oksid in konec zgodbe. Skupaj 30 misij in 90 zvezdic.

**Igra je v živo.** Predlagani commiti: (1) rjavci in dopolnitve okvira, (2) poglavje Po svetu, (3) Izpad v Alcadu, (4) Velika rja in konec, (5) dosežki in dokumenti, (6) AI slike po potrditvi. Poglavje se v meniju pokaže šele, ko je celo in ko orodje potrdi vse
njegove misije; do takrat piše »Kmalu«. Napredek iz faze 12 mora po vsakem commitu ostati veljaven.

## Obseg

### 1. Zgodba

Nadaljuje se tam, kjer se konča Alu obramba: Oksid tam že pometa halo in je z vsemi pri malici.

1. **Po svetu:** Aluminijada gostuje v Sevojnu, Šibeniku in New Yorku. V Šibeniku se iz morja prvič prikažejo rjavci; v New Yorku jih vodi delovodja s piščalko.
2. **Izpad v Alcadu:** rezultati iger izginejo, luči ugasnejo. **Izpad povzročijo rjavci, ne Alcad**; njegova ekipa ga z igralcem odpravi. V dnevniku strežnika ostane podpis: Mojster Oksid.
3. **Velika rja:** Oksid prizna razlog: vse obrate so povabili na Aluminijado, njega pa ne. Obrati se združijo proti njegovemu kolosu.
4. **Konec:** Oksid dobi metlo nazaj in zraven **vabilo**; rjavci dobijo svojo ekipo. Podelitev pokala igralčevemu obratu, nato zaključni napisi. Pokal je skupen: noben obrat ni osmešen.

Jože je vodnik skozi vso zgodbo. Brez resničnih oseb, brez politike in brez posmeha krajem. Besedila so kratka, največ pet vrstic pred misijo in po njej.

### 2. Rjavci (`data/kampanja/enote.js`)

Uporabljajo **samo obstoječa orožja**, zato številke orožij ostanejo. Imena in videz sledijo Alu obrambi, risba je nova in v kodi (`view/deli.js`), v istem merilu kot kovinarji. Ekipa `rja` gre v `POSEBNE`.

| Vrsta | Zdravje | Orožja | Posebnost |
|---|---|---|---|
| `mali` Mali rjavec | 30 | Kovaško kladivo | pride v skupini, hodi k tebi |
| `rjavec` Rjavec | 60 | Sodček, Kovaško kladivo | osnovni nasprotnik |
| `celada` Rjavec s čelado | 60 + folija | Rondela, Žebljalnik | prvi udarec je polovičen (obstoječe stanje `u.fol`) |
| `kislina` Kislinski brizgalec | 50 | Ostružki, Virus 1 | drži razdaljo (značaj `previden`) |
| `plavalec` Plavalec | 50 | Sodček, Hrošč 1 | tekočina ga ne izloči: po obračunu se vrne na mesto, kot šef, brez škode |

- Največ **7 rjavcev** hkrati in največ dve botovski ekipi na stran, da igralec med potezama ne čaka več kot 30 s. Rjavci so vsi v eni ekipi, zato ima ta v krogu eno potezo; moč skupine uravnavaj s številom in zdravjem.
- Izločen rjavec se sesede v kupček rje in pomaha; brez krvi, kot kovinar na malici.

### 3. Dopolnitve okvira

- **Orožja po vrsti enote:** zaloga je v motorju last ekipe, rjavci različnih vrst pa so v isti ekipi. Enota v misiji zato dobi neobvezen seznam dovoljenih orožij (`u.or`, samo v misijah), ki ga `canUse` upošteva za enoto na potezi;
  `privzetoOrozje` iz faze 12 izbere prvo z njenega seznama. Preveri bota, omarico in menjavo enote med potezama.
- **Zavezniki:** ekipa bota na igralčevi strani (TLM, Alcad, v 5. poglavju dva obrata). Zavezniki za `brez-izgub` ne štejejo; če jih igralec zadene, to ne pomeni neuspeha.
- **Več območij po vrsti** (stikala) in dejanje skripte `poseg` (krog ali pas): skripta med potezama podre most. Poseg gre skozi `apply` in `s.ops` z oznako poteze, sicer Ctrl+Z in posnetek ne bosta pravilna.
- **Zatemnitev** (`pravila.tema`): samo prikaz (`view/`), svetlobni krog okoli enot in izstrelkov. Motor in boti je ne poznajo. Cilji, napisi in rob terena morajo ostati berljivi; pri nizki kakovosti in `prefers-reduced-motion` je samo rahla.
- **Šef v dveh delih:** okrepitev iz faze 12 zadošča: ko je Kolos izločen, skripta pripelje Oksida, misija pa se konča šele, ko sta izločena oba.
- Če misija potrebuje nekaj, česar tu ni, jo raje spremeni, kot da dodaš novo vrsto pravila.

### 4. Osemnajst misij

Karte `k:sevojno`, `k:sibenik` in `k:newyork` so prave karte velikosti M z vsaj 16 mesti, ki prestanejo `preveri`. **Faza 14 jih bo dopolnila v pripravljena prizorišča**, zato naj bodo že zdaj prepoznavne: Sevojno valjarna s trakovi, Šibenik pomol in morje, New York strehe s
stolpi za vodo. V izbirnik jih ta faza ne doda.

**Poglavje 3: Po svetu**

| id | Ime | Vrsta | Vsebina | ★★ / ★★★ |
|---|---|---|---|---|
| 3-1 | Sevojno: domači trak | boj | 3 proti 3, Seval (Kovinar), trakovi po vsakem strelu | izguba največ enega / do 8. kroga |
| 3-2 | Sevojno: nočna pošiljka | zbiranje | 3 posebni zaboji na trakovih; vsak tvoj strel jih premakne, premakneš jih lahko tudi sebi v prid | do 5 / do 3 poteze |
| 3-3 | Šibenik: burja | streljanje | 4 tarče na čolnih, veter stalno 8–10; samo Kovičnik, ker druga osnovna orožja vetra ne čutijo | do 6 / do 4 strele |
| 3-4 | Šibenik: nekaj iz morja | obramba | s TLM kot zaveznikom preživi 6 krogov proti plavalcem in rjavcem | brez izgub / izločeni vsi |
| 3-5 | New York: s strehe na streho | dirka na vrvi | kljuka, padalo in visok skok do zadnje strehe | brez padca / do 60 s |
| 3-6 | **Šef: Delovodja korozije** | šef | 180 zdravja; vsak 3. krog zapiska in pridejo trije mali (največ 6 hkrati) | brez izgub / do 9. kroga |

**Poglavje 4: Izpad v Alcadu** (karta `alcad` in njene izpeljanke, orožja Alcada)

| id | Ime | Vrsta | Vsebina | ★★ / ★★★ |
|---|---|---|---|---|
| 4-1 | Luči ugasnejo | pot in boj | v temi po vrsti doseži 3 stikala v dveh etažah, 4 mali | brez izgub / do 6 potez |
| 4-2 | Razveljavi | uganka | rjavci ti med potezama podrejo most; Ctrl+Z ga vrne, če ga uporabiš pravočasno | do 4 / do 3 poteze |
| 4-3 | Požarni zid | obramba | strežnik preživi 5 krogov; Požarni zid 4, okrepitvi v 2. in 4. krogu | strežnik nad 75 / izločeni vsi |
| 4-4 | Dron v jašku | streljanje | s štirimi droni uniči 3 gnezda rje za ovinki; dolet časa ne dopušča napačne poti | s 3 droni / še četrto, skrito gnezdo |
| 4-5 | Okužena izmena | reševanje | trije okuženi sodelavci izgubljajo po 8 točk na krog; dotakni se jih, preden jih virus izloči | rešeni vsi / vsak z vsaj 30 točkami |
| 4-6 | **Šef: Oksidni velikan** | šef | 240 zdravja, Kladivo, Virus, Hrošč; na polovici zdravja vrže 3 male; zavezniki Alcad | brez izgub / do 9. kroga |

**Poglavje 5: Velika rja**

| id | Ime | Vrsta | Vsebina | ★★ / ★★★ |
|---|---|---|---|---|
| 5-1 | Vsi obrati skupaj | boj | ti in dva obrata proti 7 rjavcem, karta `skladisce` | izguba največ enega / sam izločiš 4 |
| 5-2 | En strel, drugič | uganka | en Mainframe, ki trikrat prebije tla: stolp s 4 tarčami in dvema sodoma v nadstropjih | počita oba soda / pade tudi skrita tarča |
| 5-3 | Voda raste | pot | trije kovinarji do vrha dvigala, voda se vsak krog dvigne za 30 | dva / vsi trije brez škode |
| 5-4 | Obramba pokala | obramba | pokal v Kovačiji preživi 7 krogov, rjavci z obeh strani kladiva | pokal nad 75 / izločeni vsi |
| 5-5 | Kdo manjka? | reševanje in boj | štirje ujeti kovinarji drugih obratov, straži 5 rjavcev; za vsakega rešenega dobiš eno orožje | rešeni vsi / do 8 potez |
| 5-6 | **Šef: Rjasti kolos in Mojster Oksid** | šef | Kolos 260: Mainframe, Kolut, Livarski lonec; nato Oksid 100 z viličarjem in Varnostno kopijo; zaveznika sta dva obrata | brez izgub / do 12. kroga |

- V 5-3 za eno zvezdico zadošča **en** kovinar na vrhu. V 4-5 sta za eno zvezdico dovolj dva rešena.
- Viličar je v 5-6 šele v drugem delu. Mainframe na karti brez stropa; 4-6 na `alcad` orožij z neba namenoma nima, ker zadenejo strop.
- **5-6 mora biti vrhunec, ne maraton:** do 12 minut. Če je predolg, znižaj zdravje, ne povečaj škode igralca.

### 5. Konec in videz
- Po 5-6: diapozitivi konca, podelitev s konfeti, zaključni napisi (naslovi vseh 30 misij z zvezdicami; brez resničnih imen). Pozneje jih odpreš iz zavihka Kampanja. Opravljena kampanja ima v zavihku pokal z znakom obrata.
- Poglavje dobi svojo barvo poti in ikono. Zmaga nad šefom ima svoj napis in napev.

### 6. AI slike z rezervo (Codex)
- **Najprej rezerva:** vsi uvodi in konec delujejo z liki in ozadji iz kode; igra je objavljiva brez ene same slike. Slika zamenja samo ozadje diapozitiva, besedilo ostane HTML.
- `games/aluminijada/art/zgodba/art.config.js`, vpis v `CONFIGS` v `tests/art-tools.js`; `spec` 1280×720, `16:9`, `webp`, največ 200 KB na sliko in 1,5 MB skupaj. Nalaga se samo slika, ki je na vrsti. Vzorec: `games/alu-obramba/art/zgodba/`.
- **Osem slik:** `uvod-1` … `uvod-5` (po ena na poglavje), `oksid` (razkritje), `konec-1` (vabilo in metla), `konec-2` (podelitev pokala). Opisa Jožeta in Oksida (`JOZE`, `OKSID`) prevzemi iz `games/alu-obramba/art/opisi.js`, da sta v obeh igrah enaka.
- V slikah **ni napisov, logotipov, zastav in imen podjetij**; New York brez prepoznavnih znamk. Nastavitev »Ozadja: Slike / Klasična« velja tudi zanje.
- Potek po `CLAUDE.md`: najprej **dve** (`uvod-2`, `oksid`), pokaži uporabniku v igri, nato ostale. Commit slik šele po potrditvi. Če Codexu zmanjka porabe, faza konča z rezervo.

### 7. Nagrade
XP kot v fazi 12, zadnji šef +100. Dosežki: `prek-luze` (3. poglavje), `sistem-spet-dela` (4.), `velika-rja` (cela kampanja) in `devetdeset-zvezdic` (vseh 90). Predmetov ni, čelade in pokale doda 15 iz istega napredka.

## Ne spada sem
Karte 7–12 v izbirniku in urejevalnik misij (14), kozmetika in dnevni izziv (15), glasba (16), rjavci v navadnih tekmah ali sobi, kampanja za več igralcev, izbira težavnosti, nova orožja, nove številke orožij, prenova misij 1-1 do 2-6 (samo popravki po pripombah uporabnika).

## Kenney asseti
Neobvezno, **zipi so že v `kenney/`** (preveri), brez njih sinteza. Zvokov ni nihče poslušal.
- [Impact Sounds](https://kenney.nl/assets/impact-sounds): `impactTin_medium_*` (zadet rjavec), `impactPlate_heavy_*` (velikan, kolos).
- [Sci-Fi Sounds](https://kenney.nl/assets/sci-fi-sounds): `lowFrequency_explosion_*` (poraženi kolos), `slime_*` (kislina, gnezdo rje).
- [Interface Sounds](https://kenney.nl/assets/interface-sounds): `switch_*` (stikalo v 4-1).

V repo največ 6 novih datotek, vir v `CREDITS.md`. Modeli in slike: ne, ker so enote narisane v kodi.

## Preverjanje

Orodje in merila iz faze 12 veljajo tudi tu (posneta rešitev za ★ in ★★★, okno strela ±6 in ±4). **Preskoka ni**, zato nobena misija ne sme v meni, dokler tega ne prestane.

| Merilo (`--boji --n 100`) | Kovinar na mestu igralca | Vajenec na mestu igralca |
|---|---|---|
| Boj in obramba, 3. poglavje | vsaj 70 % | vsaj 30 % |
| Boj in obramba, 4. in 5. poglavje | vsaj 65 % | vsaj 25 % |
| Šefi 3-6, 4-6 in 5-6 | 55–85 % | vsaj 20 % |

- V misijah z zavezniki meri tudi, koliko naredi igralec: **če zavezniki zmagajo sami** (igralec vsako potezo takoj konča) v več kot 20 % tekem, so premočni.
- Trajanje: misija do 8 min, šef do 10, 5-6 do 12; čakanje med potezama v povprečju do 30 s. Cela kampanja po oceni 2,5–4 ure.
- **Testi:** `preveriMisijo` za vseh 30; vsaka vrsta rjavca; plavalec v vodi in talini; zavezniki in pogoj brez izgub; poseg skripte, nato Ctrl+Z in nadaljevanje iz posnetka; območja po vrsti; okuženi sodelavec, ki ga virus izloči pred rešitvijo;
  Oksid, ki pride v isti potezi, ko pade Kolos; Oksidova kopija; konec, ko igralec in šef izgineta hkrati (velja uspeh). Zlati odtisi navadnih tekem in rešitve 1. in 2. poglavja so nespremenjeni.
- **Napredek:** zapis iz faze 12 se odpre z vsemi zvezdicami in pravilno odklene 3-1; cel zapis s 30 misijami je pod 4 kB; dve napravi, gost, offline. Dosežek `devetdeset-zvezdic` se podeli tudi, če zadnja zvezdica pride z druge naprave.
- **Brskalnik** (`?offline=1`): vseh 18 misij od kartice do izida; 3-6, 4-6 in 5-6 tudi z dotikom; konec in napisi; tema 4-1 na telefonu pri nizki in visoki kakovosti; blokirane slike → rezerva; 375×812, 812×375, 1280×720; `prefers-reduced-motion`;
  navadna tekma in soba v 2 zavihkih kot prej; konzola brez napak. Izris s 7 rjavci in 6 kovinarji na »Srednja« do 10 % počasnejši kot navadna tekma s 13 kovinarji.
- Zapiši, česa nisi preveril. Uporabnika prosi, naj odigra vsaj 3-4, 4-2, 4-5 in 5-6, ker pri teh bot ne pove, ali je naloga razumljiva.
- Dokumenti po načrtu, tabela vseh 30 misij (uspeh, trajanje) v dnevnik, vir slik in zvokov v `CREDITS.md`, glavni `README.md`, vsi testi enkrat pred zadnjim commitom kode.
- Naslednji korak v kazalu: »napiši prompte za sklop 5 (faze 14–16)«.

## Sprejete odločitve (uporabnik, 25. 12. 2026)

1. Zadnji nasprotnik je **Mojster Oksid** iz Alu obrambe; podjetja niso nikoli krivec.
2. Ena zvezdica odpre naslednjo misijo, **preskoka ni**.
3. AI slike pridejo v tej fazi, pred commitom jih potrdi uporabnik.

## Odprte odločitve (velja predlog, če uporabnik ne reče drugače)

1. **Oksidov razlog je, da ni bil povabljen**, na koncu dobi poleg metle tudi vabilo. Metlo je dobil že na koncu Alu obrambe, zato sama ne bi bila pravi konec.
2. **Zavezniki v 5. poglavju** sta obrata, s katerima si igral v 1-5 in 2-1 (PCP in FT; če je eden tvoj, ga zamenja LLT).
3. **Karte treh mest** nastanejo tu za misije, faza 14 jih doda v izbirnik.
