# Aluminijada 11 — pripravljene karte 1–6

> **Stanje:** 🟡 karte so narejene z videzom iz kode (24. 12. 2026, `4f5b442`); manjkajo ozadja: prvi dve (`livarna`, `alcad`) čakata uporabnikovo potrditev, nato še štiri. Predpogoj: 08 ✅ (`5d1b609`, `521f2e7`). Meritve in zgrešeni cilji so v dnevniku načrta.
>
> Uporaba: v novi seji (delovna mapa je koren repoja) napiši
> **»Preberi prompts/aluminijada/NACRT.md in v celoti izvedi prompts/aluminijada/11-karte.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Snovi terena«, »Teren«, »Obrati«, dnevnik faze 06), `CLAUDE.md` (»Grafika z AI«) in zemljevid modulov v `games/aluminijada/README.md`. Nato `data/maps/`, `engine/ozemlja.js` (`preveri`),
`engine/items.js` (`dropCrate`), `engine/turn.js`, `play/karta.js`, `play/predogled.js` in `view/okolje.js`. Vzorec za AI ozadja: `games/alu-obramba/art/hale/`.
Ne izvajaj hkrati s fazo 09 ali 10 v isti mapi: vse spreminjajo motor in `VERSION`.

## Cilj

Šest prizorišč iz Impola in Alcada, ki jih po minuti igre ločiš med seboj: vsako ima **eno posebnost** in svoje ozadje. Delujejo povsod, kjer naključna ozemlja: proti botom, na eni napravi, v sobi in na TV-ju.

**Igra je v živo.** Predlagani commiti: (1) Stiskalnica, Kovačija in Skladišče rondel, ki novega motorja ne potrebujejo, (2) talina in Livarna, (3) trakovi in Valjarna, (4) notranji prostor in Alcad, (5) izbira v meniju,
(6) ozadja po potrditvi slik. Vsak pusti igro celo; karta pride v meni šele, ko prestane preverjanje.

## Obseg

### 1. Šest kart (`data/maps/<id>.js`, isti zapis kot `m1.js`)

Višina sveta je 720, gladina 676. Mere so izhodišče: najprej oblika, nato simulator in ogled.

| id | Ime | Vel., širina | Ekipe | Mest | Mine, sodi | Posebnost |
|---|---|---|---|---|---|---|
| `livarna` | Livarna (LLT) | M, 1600 | 2–6 | 16 | 2, 5 | **talina namesto vode** |
| `stiskalnica` | Stiskalnica (PCP) | M, 1600 | 2–6 | 18 | 3, 3 | dolgi profili kot police v več nadstropjih |
| `valjarna` | Valjarna (FT) | L, 2400 | 4–10 | 24 | 6, 4 | **tekoči trakovi** premikajo kovinarje in granate |
| `kovacija` | Kovačija (Stampal) | M, 1600 | 2–6 | 16 | 4, 3 | jekleno kladivo na sredini, boj levo in desno od njega |
| `skladisce` | Skladišče rondel (Rondal) | L, 2400 | 4–10 | 26 | 5, 6 | visoki stolpi, ki jih je lahko spodkopati |
| `alcad` | Alcad, strežniška soba | S, 1200 | 2–4 | 12 | 3, 0 | ozki hodniki med omarami, boj od blizu |

- **Livarna:** dve ploščadi z zemljo, med njima trije bazeni taline (širine 130–200), na sredini otok s kokilami. Zgoraj jeklena žerjavna proga čez 60 % karte, nanjo se pripne kljuka.
- **Stiskalnica:** štiri nadstropja kovinskih profilov, dolgih 240–420 in debelih 10, razmik med nadstropji 95, zamaknjene odprtine širine 50. Profili ležijo na zemeljskih blokih. Vodoravni strel gre skozi celo nadstropje, luknja v profilu odpre pot navzdol.
- **Valjarna:** šest trakov dolžine 260–340 na treh višinah. Trak se konča nad tlemi ali drugim trakom, **nikoli nad vodo**. Med njimi zvitki (krogi kovine, polmer 40–60) kot zaklon.
- **Kovačija:** jeklena glava kladiva, široka 120, z vrha sveta do y 300, pod njo jekleno nakovalo, široko 200, od y 470. V vrzel 170 enot gre samo raven strel, drugače čez ali skozi rov. Kladivo je **mirujoča** ovira.
  Tu je dovoljenega do 20 % jekla (drugod 15 %): meja v `preveri` naj bo parameter.
- **Skladišče rondel:** sedem stolpov širine 90–110 in višine 260–380 iz izmeničnih plasti zemlje (22) in kovinskih rondel (8), vsak na dveh nogah širine 24. **Teren v tem motorju ne pade:** spodkopan stolp ostane v zraku, pade
  samo kovinar, ki izgubi tla. Zato so plasti tanke, da en krater Kovičnika odpre luknjo v spodnje nadstropje.
- **Alcad:** strop, dve etaži hodnikov višine 70 z omarami (kovina, 40 × 46, čez omaro se skoči), dvignjena tla, trije prehodi med etažama. Voda je pod spodnjo etažo in jo je treba izkopati (hladilni bazen).

**Mesta:** razmik vsaj 60, nobeno ob vodi, talini ali na traku, nobena tretjina nima več kot polovice mest. Ekipe ostanejo premešane po karti kot drugod, tudi na Kovačiji (odprta odločitev 2).

### 2. Novosti v motorju
- **Talina** (`tekocina: 'talina'`): v motorju se obnaša **enako kot voda**: izloči, se dviga, konča tekmo. Razlikujejo se senčilnik, zvok, napis ob padcu, opozorilo o dvigu (»talina raste!«) in predogled. Dosežka
  `v-hladilno` in `sam-v-vodo` veljata tudi tu; motor zaradi videza ne dobi nove veje.
- **Tekoči trakovi** (`trakovi: [{ x, y, w, v }]`, `v` = ±30 enot/s): jeklena polica, ki jo nariše karta.
  - Trak se **zažene ob strelu in teče natanko 4 s**, torej premakne vse na njem za 120 enot, nato stoji. Tako je premik predvidljiv, granata se pelje, poteza pa se ne podaljša, ker umik že traja 4 s. Pri orožju, ki poteze ne konča, in pri
    koncu brez strela se ne zažene. Umiritev počaka, da se trak ustavi.
  - Premika kovinarje na tleh, mirujoče izstrelke, zaboje, mine in sode; ne tistih v zraku in na vrvi. Ob steni se kovinar ustavi, čez rob pade po običajnih pravilih. Hoja se sešteje s trakom.
  - Predmete in kovinarje premakni v `step`, po vrstnem redu v seznamih. Smer trakov je vedno vidna (puščice), tek pokažejo gibanje, lučka in zvok.
- **Notranji prostor** (`strop: 1`): zemlja nad stropom se zdaj riše samo pri `vrsta === 'jama'` (`view/view.js`); preberi jo iz karte. Zaboj zdaj vedno pade na prva tla pod stropom; na kartah z `nadstropja: 1` naj izbere naključno etažo.
  Naključna ozemlja in stare ročne karte morajo dati **isto zaporedje naključja kot prej** (zlati odtisi iz faze 06).
- Orožja z neba (če je faza 09 narejena) na `alcad` zadenejo strop. To je prav, omarica naj pove »nad tabo je strop«.
- `VERSION` se poveča. Naprava s starejšo različico neznane karte ne sesuje, ampak pokaže okno za posodobitev; to preveri.

### 3. Boti
- `hoja` in `zamahi` morata znati trak: mesto na traku po strelu ni mesto umika. Preizkus v motorju to že pokaže; popravi le oceno `mesto()`, če bot ob traku pogosto pade.
- Na `alcad` naj ima kratka razdalja prednost, a brez posebne kode za karto: če bot ostane v slepem hodniku več kot dve potezi zapored, popravi iskanje poti.

### 4. Izbira karte
- Zdaj je 10 zavihkov, s šestimi novimi bi jih bilo 16. Naredi izbirnik v treh skupinah: **Samodejno**, **Prizorišča** (devet ročnih kart s sličico, imenom, posebnostjo in številom ekip) in **Naključna ozemlja** (šest vrst). Na 375×812 brez vodoravnega drsenja.
- Karta, premajhna ali prevelika za izbrano število ekip, dobi opozorilo, a jo lahko izbereš. Največ 20 kovinarjev mora iti na vsako karto brez napake `createGame` (dosedanje tri to prenesejo).
- »Samodejno« izbira med naključnimi vrstami in primernimi prizorišči; prizorišče pride v približno tretjini tekem (predlog).
- Stara shranjena izbira (`s1`, `m1`, `l1`, vrsta, koda) velja naprej. V sobi karto izbere host, vsi vidijo predogled.
- Predogled pokaže talino, trakove s puščicami in strop.

### 5. Ozadja (Codex) z rezervo
- **Najprej rezerva:** vsaka karta ima svoj `izgled` in svojo srednjo plast, narisano v kodi (`view/okolje.js` ima zdaj eno tovarno za vse): livarna z žarom, stiskalnica s profili, valjarna z zvitki, kovačija s silhueto stiskalnega kladiva,
  skladišče s kupi rondel, strežniška soba z lučkami. Igra mora biti **objavljiva brez ene same slike**.
- `games/aluminijada/art/ozadja/art.config.js`, konfiguracija v `CONFIGS` v `tests/art-tools.js`; `spec` 1600×900, `16:9`, `webp`, največ 260 KB; vseh šest skupaj do 1,5 MB. Naloži se samo ozadje izbrane karte.
- Slika zamenja nebo ter daljno in srednjo plast, bližnja konstrukcija ostane iz kode. Širše od zaslona se ponovi **zrcaljeno**, da ni šiva. Ob napaki nalaganja, dokler se ne naloži in pri izbiri »klasična« ostane rezerva;
  lokalna nastavitev *Ozadja: slike / klasična*.
- **Berljivost je pomembnejša od lepote:** ozadje zatemni in zmehča, da kovinarji, izstrelki in rob terena izstopajo. Meri razliko svetlosti ob robu terena na vsaki karti in primerjaj z rezervo.
- Napisov in logotipov slikam **ne naročamo**. Logotip Impola se doda iz datoteke kot zdaj, Alcad je samo besedilo.
- Skupni slog (en niz v vsakem promptu, izhodišče): *Wide painted 2D game background, calm and slightly blurred, soft painterly shading, muted mid-dark tones, low contrast, warm rim light, flat side view, no foreground objects, lower third simple and dark.*
  Prepovedi: *no text, letters, numbers, logos, people, characters, weapons, frame.*

| Karta | Opis za prompt (izhodišče) |
|---|---|
| `livarna` | interior of an aluminium foundry at night, tall holding furnaces with a soft orange glow, casting pits, overhead crane beams, drifting heat haze |
| `stiskalnica` | long extrusion hall in cool blue light, a huge horizontal press in the distance, racks of long silver aluminium profiles, skylights |
| `valjarna` | cold-rolling mill hall, giant rollers and large shiny coils of aluminium strip in rows, pale daylight through high windows |
| `kovacija` | dark forge shop, silhouettes of tall drop-forging presses, glowing billets far away, sparks, brick walls |
| `skladisce` | high-bay warehouse, endless neat stacks of round aluminium discs on pallets, violet evening light, thin dust in the light beams |
| `alcad` | server room corridor seen from the side, rows of dark server cabinets with tiny green and cyan lights, cable trays, cold air mist |

- Potek po `CLAUDE.md`: najprej **dve** (`livarna`, `alcad`), pokaži uporabniku v igri, nato ostale štiri. Commit slik šele po njegovi potrditvi. Če Codexu zmanjka porabe, faza vseeno konča z rezervo, slike so zadnji korak.

### 6. Soba in TV
- Karta je del nastavitev tekme (`s.map`), zato novih sporočil ni; stanje trakov in taline je v JSON posnetku. Preveri osvežitev **med tekom traku** in prenos hosta takrat.
- TV: ob začetku poteze pregled karte kot doslej; ime karte in posebnost ob začetku tekme (»Trakovi stečejo po strelu«). Talina mora biti s kavča jasno drugačna od vode. Slika ozadja na TV-ju 1920×1080 ne sme znižati FPS.

## Ne spada sem
Karte 7–12 in urejevalnik (14), misije kampanje (12, 13), glasba (16), gibljivo kladivo, rušenje stolpov, nova orožja (09, 10).

## Kenney asseti
Neobvezno, **zipi so že v `kenney/`**; brez njih sinteza. [Sci-Fi Sounds](https://kenney.nl/assets/sci-fi-sounds): `engineCircular_*` (trak), `computerNoise_*` (strežniška soba, zelo tiho); [RPG Audio](https://kenney.nl/assets/rpg-audio): `metalLatch` (zagon traku).
Imena so preverjena v seznamu datotek, zvokov ni nihče poslušal. V repo največ 4 datoteke, vir v `CREDITS.md`. Modeli iz Factory Kit: ne, ker je igra 2D in teren riše senčilnik.

## Preverjanje
- **Testi:** vseh šest kart prestane `preveri` (zapolnjenost in delež jekla po karti), 20 kovinarjev gre na vsako, 50 semen postavitev brez napake; zlati odtis vsake karte; naključna ozemlja in stare tri karte nespremenjene.
  Trak premakne kovinarja, granato, mino in zaboj za 120 ± 2 enoti; ob steni in čez rob; ob koncu brez strela se ne zažene; posnetek sredi teka da isti odtis. Zaboj v 200 poskusih na `alcad` pristane v obeh etažah.
- **Simulator** (Kovinar, privzete nastavitve; en proces, dolgi teki v ozadju): po 60 tekem za 2 ekipi, na L še po 20 za 6 ekip.

  | Karta | Krogi (2 ekipi; L: 6 ekip) | Poteze brez škode | Izločitve z vodo ali talino |
  |---|---|---|---|
  | Livarna | 8–14 | do 50 % | 35–60 % |
  | Stiskalnica | 8–14 | do 50 % | 30–55 % |
  | Valjarna | 7–13 (6 ekip) | do 60 % | 25–50 % |
  | Kovačija | 8–14 | do 50 % | 20–45 % |
  | Skladišče rondel | 7–13 (6 ekip) | do 60 % | 30–60 % |
  | Alcad | 7–13 | do 45 % | do 20 % |

  Za primerjavo (faza 06): `m1` 8,9 kroga, 43 % in 49 %; `l1` z 2 ekipama 14,9, 64 % in 56 %; Stolpi 11,9, 58 % in 68 %. Noben Stolpom podoben delež vode: če Skladišče preseže 60 %, dodaj spodaj tla, ne spreminjaj orožij.
  - Začetno mesto: ista stran dobi obe tekmi postavitve v 25–75 % od 30 parov. Prednost začetnika: 50 % znotraj 95-% intervala.
  - Trajanje: M z 2–4 ekipami do 15 min, L z 10 ekipami do 20 min v povprečju.
  - Na nobeni karti eno orožje nima več kot 30 % izločitev (na Alcadu lahko kladivo do 35 %).
- **Poglej jih:** ena slika s šestimi predogledi, nato vsaka karta v igri z rezervo in s sliko. Pokaži uporabniku in vprašaj, katera mu ni všeč.
- **Brskalnik:** na vsaki karti nekaj potez z boti, na Valjarni in Livarni do podelitve; soba v 2 zavihkih `?offline=1` z osvežitvijo med tekom traku; TV 1280×720; 375×812 in 812×375; blokirana slika → rezerva; `prefers-reduced-motion`;
  konzola brez napak. Srednja kakovost: izris do 10 % počasnejši kot na `m1`.
- Dokumenti po načrtu, vir slik in zvokov v `CREDITS.md`, nove module v zemljevid, vsi testi enkrat pred zadnjim commitom.

## Odprte odločitve (velja predlog, če uporabnik ne reče drugače)

1. **Trakovi stečejo po strelu za 4 s** (premik 120 enot). Druga možnost: tečejo ves čas; potem mirujoče kovinarje v 45-sekundni potezi odpelje čez celo karto.
2. **Kovačija:** ekipe so premešane na obeh straneh kladiva. Druga možnost: vsaka stran na svoji strani kladiva, kar pomeni nov način postavitve in pri več kot dveh straneh ne deluje.
3. **Stolpi v skladišču se ne podrejo**, kovinar pade skozi luknjo. Pravo rušenje je nova mehanika, ki je O1 ne predvideva.
4. **»Samodejno« vključi prizorišča** v približno tretjini tekem.
5. **Slike:** uporabnik potrdi najprej dve, nato vseh šest. Brez potrditve ostane rezerva.
