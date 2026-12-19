# Nočna straža — načrt serije

> **Stanje:** načrt napisan 19. 12. 2026, narejeno **1/18**. Prototip (faza 01) je narejen: `prototypes/nocna-straza/`.
> Serija zdaj **čaka na odločitev A** (»Odločitev po prototipu« spodaj). Sklop 2 se piše šele po njej.
>
> Izvor: točka 83 v [`PREDLOGI-IGER.md`](../../PREDLOGI-IGER.md). Kjer se razlikujeta, velja ta načrt.
> Pravila za serije: [`prompts/README.md`](../README.md), »Velike serije«. Pravila repoja: [`CLAUDE.md`](../../CLAUDE.md).

## Igra v treh stavkih

Trije junaki iz slovenskega izročila ponoči branijo vas pred temnimi bitji. S kartami sovražnike porivajo v skale, sode,
vodnjake in drug v drugega, sovražniki pa svoje napade napovejo vnaprej. Med misijami se junaki vrnejo v bazo, kjer se
krepijo in spoprijateljijo (baza pride šele, ko je zabavno prvo poglavje).

- **id / mapa:** `nocna-straza` → `games/nocna-straza/` (prototip: `prototypes/nocna-straza/`)
- **Igralci:** 1, `mode: "single"`, oznake `strategija`, `karte`, `kampanja`
- **Ena bitka:** 5–10 minut · **prvo poglavje:** 45–60 minut

## Sprejete odločitve

| # | Odločitev | Kdo | Zakaj |
|---|---|---|---|
| O1 | **Izključno za enega igralca.** Brez sodelovalne misije, dnevnega izziva, lestvic in ghostov | uporabnik | velja namesto razdelka »Party« v predlogu |
| O2 | **Mreža kvadratov**, 6 stolpcev × 7 vrstic | uporabnik (mreža), načrt (mere) | izid porivanja je natančno predviden, dobro za telefon in teste |
| O3 | **2D poševno od spredaj**, ne v obliki romba | uporabnik (poševno), načrt (oblika) | glej »Prikaz«; prototip ima za primerjavo stikalo »od zgoraj« |
| O4 | Najprej eno poglavje s 5 misijami, **baza šele za njim** | uporabnik | boj mora biti zabaven brez baze |
| O5 | Pravila boja so ločena od prikaza in pokrita s testi | uporabnik | glej »Arhitektura« |
| O6 | Sovražniki **napovejo napade vnaprej**, napad gre v napovedano smer tudi, če jih premakneš | načrt, preveri 01 | porivanje je tako hkrati napad in obramba |
| O7 | V boju ni naključnih zadetkov. Naključni sta le vrstni red kart in izbira začetne postavitve | načrt | predogled vedno pove resnico |
| O8 | Trk velja za vse enako, tudi za junake | načrt, preveri 01 | eno pravilo, smešne nesreče; predogled opozori |
| O9 | Padli junak se po misiji vrne, trajne smrti ni | načrt | junaki so liki v zgodbi |
| O10 | Iz Arkane prevzamemo vzorce in `rng.js`, ne motorja | načrt | glej »Kaj vzamemo iz Arkane« |

## Kaj vzamemo iz Arkane

Pregledano 19. 12. 2026. Arkanin motor (`engine/game.js`, 1093 vrstic) je dvoboj dveh igralcev z vitalnostjo, režami za
bitja in odzivnim skladom. Položajev, razdalj in smeri ne pozna.

| Del Arkane | Uporabno? | Kako |
|---|---|---|
| `engine/rng.js` (25 vrstic) | **da, dobesedno** | `rngFrom`, `rnd`, `rint`, `shuffle`; stanje PRNG je del stanja bitke. Prototip ga uvozi, igra v fazi 02 dobi svojo kopijo |
| Oblika motorja: `legalActions(s)`, `applyAction(s, a) → { state, events }`, stanje kot JSON | **da, vzorec** | dogodki poganjajo animacije in zvok; isti klic na trenutnem stanju da predogled |
| Karte kot podatki, validator, besedilo iz podatkov (`vocab.js`, `describe.js`) | **da, zasnova** | besednjak je nov: doseg, smer, porivanje. Arkanin ne pokrije nobenega od teh |
| Komplet, roka, vlečenje | **skoraj ne** | `drawCard` je 8 vrstic in prazen komplet pomeni poraz. Pri nas se odložene karte premešajo nazaj, zato pišemo na novo |
| Bot (`bot/bot.js`) | **samo zamisel** | požrešno iskanje po `legalActions` z oceno stanja za avtopilota; ocena je v celoti vezana na Arkano |
| Kampanja (`campaign/`) | **samo vzorec** | misije kot podatki z `req` in validatorjem. Nagrade so vezane na strežnik, naše ne bodo |
| `cloud.js` + `shared/progress.js` | **da, vzorec** | napredek kampanje v `game_saves` |
| `sound.js` | **da, vzorec** | datoteka ali sinteza kot rezerva. Modula ne uvažaj (svoj ključ za utišanje, naloži vse Arkanine zvoke) |
| `ui/card.js`, `ui/board.js` | **ne** | okvir je vezan na NAP/OBR/raven/element, polje na reže |
| Ilustracije kart | **ne kot figure** | celi prizori z ozadjem, Martina Krpana ni |
| Slog AI slik (`art/kampanja.js`: `STYLE_BASE`, `AVOID`) in `tools/art.mjs` | **da** | portreti in pokrajine v istem slogu (faza 10) |
| `tests/arkana-sim.js` | **da, vzorec** | simulacija ravnovesja |

Med igrama ni skupne zbirke, valute ali kart.

## Pravila boja

Številke so **izhodišče**. Uglašene vrednosti zapiše faza 01 v dnevnik sprememb, faza 02 jih prenese v igro.

### Poteza
1. **Igralčeva poteza:** do **3 odigrane karte**, **2 menjavi** kart in **1 premik** (en junak do 3 polja), v poljubnem
   vrstnem redu. Konec poteze je vedno ročen.
2. **Sovražnikova poteza:** (a) napovedani napadi po vrsti, (b) prihod okrepitev, (c) premiki in nove napovedi po vrsti.
3. Na začetku naslednje igralčeve poteze se roka dopolni do **5** kart. Neodigrane karte ostanejo.

**Komplet:** 12 kart, po 4 na junaka, skupen kup. Ko zmanjka kart za vlek, se odložene premešajo. Menjava najprej odloži
karto, nato vleče; odložena karta ne sme priti nazaj v isti menjavi.

**Junaštvo ★:** začetek 1, največ 8. Navadne karte ga dajo, močne ga porabijo. Sovražnik, ki ga premaga **okolje**
(trk, sod, hlodi, vodnjak), da še +1 ★. To nagradi porivanje namesto golega udarjanja.

**Zmaga in poraz:** zmaga po cilju misije (osnovni cilj: premagaj vse). Junak z 0 zdravja obleži, njegovih kart ni
mogoče igrati, lahko pa jih zamenjaš. Poraz, ko obležijo vsi trije.

### Porivanje (jedro igre)

`porini(enota, smer, moč)` je **ena sama funkcija** za karte, napade in zalet sovražnikov. Smeri so štiri. Enota gre
polje za poljem; `r` = koraki, ki jih ob oviri še ni opravila (vključno s tistim, ki ga ne more).

| Naslednje polje | Kaj se zgodi |
|---|---|
| prosto | premik za eno polje |
| **rob bojišča ali skala** | enota dobi `1 + r` škode in se ustavi |
| **druga enota** | obe dobita `1 + r`, prva se ustavi, druga odleti naprej z močjo `r − 1` (domino) |
| **sod** | enota dobi `1 + r`, sod eksplodira: 3 škode vsem na 3×3 poljih okoli soda |
| **skladovnica hlodov** | enota dobi `1 + r`, hlodi se podrejo na naslednji 2 polji v smeri porivanja: 3 škode vsem tam, skladovnica izgine |
| **vodnjak** | enota pade vanj in je takoj premagana (junak obleži) |

- Vrstni red pri trku: škoda trka → odziv predmeta → domino naprej.
- **Premagani se odstranijo šele, ko se celo porivanje konča.** Enota z 0 zdravja torej še leti in podira druge. Izjema je vodnjak.
- Škoda karte pride pred porivanjem, po istem pravilu.
- **Težek** sovražnik: moč porivanja −1 (najmanj 0). Velja za karte in domino.
- **Sod** lahko poriva tudi karta. Ob prvem trku eksplodira na svojem polju, enota pa dobi še škodo trka `1 + r`. Sod, ki
  pade v vodnjak, izgine.
- Eksplozija in hlodi sprožijo druge sode. Na skladovnico eksplozija ne vpliva. Hlodi se ustavijo ob skali ali robu.
- Skale in skladovnice se ne dajo poriniti.

### Karte in ciljanje
- Karta: junak, cena ali dobitek ★, škoda, moč porivanja, doseg in **pritek**. Pri napadu od blizu junak sam priteče na
  polje ob tarči, če je od njega oddaljeno največ `pritek` korakov (ovire upoštevane). **Smer porivanja je vedno stran
  od junaka**, zato izbira smeri pomeni izbiro polja, na katerem bo junak stal.
- Pred potrditvijo predogled pokaže natančen izid: poti, škodo, premagane, sprožene sode in kdo bo odslej stal na napadenem polju.

### Sovražniki
- Vsak sovražnik po premiku napove napad (smer in učinek). **Napoved je vezana na sovražnika in smer, ne na junaka:** če ga
  porineš, udari z novega mesta v isto smer, tudi svojega.
- Izbira je deterministična: najbližji junak po poti, nato manj zdravja, nato vrstni red. Pri enakih poljih: gor, desno, dol, levo.

## Prikaz

**Poševno od spredaj:** stolpci so navpični, vrstice stisnjene na približno 75 % širine polja, figure stojijo pokonci kot
izrezane lutke. Na telefonu 375 px je polje približno 60 × 45 px. Romb s 6 × 7 polji bi na isti širini dal polja okoli
58 × 29 px, kar je za prst prenizko. Pri pogledu od spredaj se smeri porivanja tudi ujemajo s potegom prsta, figura
pa potrebuje eno samo sliko (levo/desno z zrcaljenjem).

- Višina figure največ 1,3 višine polja; oznake zdravja in napovedi so vedno nad vsemi figurami, da jih sosed ne zakrije.
- Dotik se prilepi na najbližjo veljavno tarčo. Nobena informacija ni samo na prehodu miške.
- Pretvorba polje ↔ zaslon je na enem mestu (`view/projection.js`). Pravila zanjo ne vedo.
- Barva nikoli ni edini nosilec pomena (napoved ima tudi obliko in številko).

## Arhitektura

```
games/nocna-straza/
  engine/     čista pravila: rng, board (polja, poti), push, cards, enemies, battle (poteza, cilji), describe
  data/       karte, junaki, sovražniki, misije, dialogi (samo podatki)
  campaign/   napredek, odklepi, nagrade (čista logika)
  base/       baza (od faze 07)
  view/       projection, bojišče, figure, karte, animacije iz dogodkov
  ui/         zasloni (zemljevid, dialog, konec misije)
  bot/        avtopilot za ravnovesje
  cloud.js, sound.js, game.js, game.css, index.html, README.md
tests/nocna-straza.js          pravila, vključena v tests/tests.js
tools/nocna-straza-tune.mjs    avtopilot čez misije
```

**Meja med pravili in prikazom** (preverja jo test):
- `engine/`, `data/`, `campaign/` in `bot/` ne uvažajo iz `view/` in `ui/` ter ne uporabljajo `document`, `window`,
  časovnikov, `Math.random` ali `Date`.
- Prikaz ne računa škode, dosega ali poti. Bere stanje, pokliče `legalActions`, `preview` in `applyAction` ter predvaja dogodke.
- `preview(s, a)` uporablja isto kodo kot `applyAction(s, a)`, zato se ne moreta raziti.
- Stanje je navaden JSON; isto seme in ista dejanja dajo isto bitko. Bitka se shrani kot seme + seznam dejanj.

**Shranjevanje:** napredek kampanje (misije, karte, baza, prijateljstva, odločitve) v `game_saves` prek
`shared/progress.js` (`cloudSync`), offline lokalno. Lastnih tabel ni. Lokalno ostanejo nastavitve in tekoča bitka.

**Hub:** `hub.reportGame`, XP, dosežki in naloge se vklopijo v fazi objave. `submitScore` se ne uporablja (O1).

## Prvo poglavje: Vas pod Rogom

Najkrajša noč v letu je mimo in temna bitja prihajajo vsak večer bližje. Stražarji so Peter Klepec, Martin Krpan in
Vila; kdo kliče bitja, se razkrije ob koncu. Vsaka misija doda **eno** novost.

| # | Misija | Cilj | Novost |
|---|---|---|---|
| 1 | Prva straža | premagaj vse | vadnica: karta, smer, skala, sod |
| 2 | Sejmišče | premagaj vse, dva vala | domino, hlodi, volkodlak |
| 3 | Zvonik | zaščiti zvonarja 5 potez | obramba z odrivanjem, mora |
| 4 | Obred pri mlinu | podri 3 obredne kamne v 6 potezah | kamne podira trk sovražnikov |
| 5 | Pehtra | premagaj šefico | šefica kliče okrepitve in premika okolje |

Med misijami v tem poglavju ni baze: kratek dialog, nagrada **ena od treh kart** in naslednja misija. Če je poglavje
predolgo, odpade misija 4.

## Faze

Podrobni prompti obstajajo samo za napisani sklop. Ostale vrstice so smer in se popravijo po vsakem sklopu.

| # | Faza | Cilj | Predpogoj | Na koncu mora delovati | Stanje | Commit |
|---|---|---|---|---|---|---|
| **Sklop 1: prototip** | | | | | | |
| 01 | [prototip](01-prototip.md) | ena bitka v `prototypes/nocna-straza/` | — | bitka od začetka do konca na telefonu in namizju, testi pravil | ✅ | `73f75f5` |
| | **⏸ Odločitev A** | nadaljuj / popravi / opusti | 01 | | | |
| **Sklop 2: prvo poglavje** (prompti še niso napisani) | | | | | | |
| 02 | motor | pravila na novo v `games/nocna-straza/engine/`, karte kot podatki z validatorjem, avtopilot | A = nadaljuj | testi, avtopilot odigra bitko; igra je `"soon"` | ⬜ | |
| 03 | bojišče | pravi zaslon boja: figure, animacije, zvok, predogled | 02 | misija 1 igralna od začetka do konca | ⬜ | |
| 04 | misije 1–3 | vadnica, vali, zaščita; dialogi, nagrada karte, shranjevanje | 03 | tri misije zapored, nadaljevanje na drugi napravi | ⬜ | |
| 05 | misiji 4–5 | obred, šefica Pehtra, konec poglavja | 04 | celo poglavje | ⬜ | |
| 06 | ravnovesje poglavja | avtopilot čez poglavje, težavnosti, popravki po igranju | 05 | poglavje 45–60 minut, brez misije, ki jo uporabnik preskoči | ⬜ | |
| | **⏸ Odločitev B** | je poglavje zabavno brez baze? Potrdi obseg faz 07–18 | 06 | | | |
| **Sklop 3: baza in objava** | | | | | | |
| 07 | baza: dan in noč | dvorišče med misijami, kovačija: nadgradnja in združevanje kart | B | misija → baza → misija | ⬜ | |
| 08 | prijateljstva | pogovori, darila, stopnje s pasivnimi bonusi | 07 | vsaj 3 stopnje za 3 junake | ⬜ | |
| 09 | kombinirani napadi | skupne karte dveh junakov iz prijateljstva, stranske misije | 08 | 3 kombinacije | ⬜ | |
| 10 | grafika in **objava** | AI portreti, figure in ozadja z rezervo; hub (XP, dosežki, naloge), naslovna slika | 09 | pogoj objave (spodaj) | ⬜ | |
| **Sklop 4: širitev** | | | | | | |
| 11 | nova junaka | Kurent in Desetnica, izbira trojke pred misijo | 10 | vsaka trojka je igralna | ⬜ | |
| 12 | poglavje 2: Gozd | nova bitja, ena nova mehanika okolja, šef | 11 | celo poglavje | ⬜ | |
| 13 | poglavje 3: Gore | enako | 12 | celo poglavje | ⬜ | |
| 14 | okolica baze | raziskovanje, viri, skrivnosti, delčki zgodbe | 12 | 6 najdb | ⬜ | |
| **Sklop 5: konec** | | | | | | |
| 15 | zadnji junaki | do največ 8 skupaj (trentarski lovec in drugi) | 13 | ravnovesje trojk z avtopilotom | ⬜ | |
| 16 | poglavje 4: Podzemlje | zadnje poglavje, glavni zlobnež | 13, 15 | kampanja do konca | ⬜ | |
| 17 | odločitve in konci | posledice odločitev iz poglavij, vsaj 2 konca | 16 | oba konca dosegljiva | ⬜ | |
| 18 | zaključek | ravnovesje cele kampanje, druga igra, manjkajoča grafika in zvok | 17 | kampanja brez napak in brez zastoja | ⬜ | |

**Objava (faza 10):** cela igra prvega poglavja z bazo od začetka do konca, deluje na telefonu, offline in z nadaljevanjem
na drugi napravi, konzola brez napak, uporabnik potrdi. Do takrat `"soon"` in brez oddajanja v hub.

## Odločitev po prototipu

**Vprašanje:** ali je porivanje sovražnikov tako zabavno, da takoj hočem še eno bitko?

| Odločitev | Kdaj |
|---|---|
| **Nadaljuj** | drugo bitko začneš sam, brez razloga izven igre, in se po igranju spomniš vsaj enega porivanja |
| **Popravi** (največ 2 kroga) | posamezni trki so zabavni, moti pa tempo, upravljanje, težavnost ali premalo priložnosti za trk |
| **Opusti** | tudi ob dobrem trku ni želje po še eni bitki ali je igra predvsem računanje |

Ob odločitvi povej tudi: ali napovedi napadov (O6) pomagajo ali dušijo in ali ostane poševni pogled (O3).
**Odločitev in razlog:** _(še ni)_

## Tveganja

| Tveganje | Preveri faza | Kaj, če se uresniči |
|---|---|---|
| Porivanje je pravilno, a ne zabavno | 01 | popravi moč, gostoto okolja in občutek udarca; po 2 krogih opusti |
| Igra postane počasna uganka (napovedi + predogled) | 01 | manj sovražnikov, močnejše karte, napovedi le pri nekaterih |
| Edini dober odgovor je vedno ista karta ali sod | 01, 06 | statistika rabe kart, sprememba postavitev |
| Poševni pogled zakriva figure ali oteži dotik | 01 | pogled od zgoraj, pravila se ne spremenijo |
| Poglavje je brez baze prazno | 06 | več nagrad in odločitev med misijami, šele nato baza |
| Vsebine je preveč (8 junakov, 4 poglavja) | B | krajša kampanja, igra je po fazi 10 že cela |
| Krpan in Klepec sta si preveč podobna | 01, 06 | Klepec meče in teče, Krpan odriva okoli sebe in prenese več |

## Dnevnik sprememb

- **19. 12. 2026 — faza 01, prototip** (`prototypes/nocna-straza/`, commit `73f75f5`). Čaka odločitev A.
  - **Uglašene številke (faza 02 jih prenese; drugače kot v tabelah prompta 01):** škoda vedomec 3, mora 3, volkodlak 4 (prej 2, 2, 3);
    premik vseh 3 (prej 2); začetno junaštvo 2 ★ (prej 1); **11 sovražnikov** (prej 8): 5 na začetku, po 1. potezi 2 vedomca in mora, po 2. potezi
    volkodlak, mora in vedomec. Zdravje, karte (razen Vabečega klica), zemljevid, sodi 3, hlodi 3 in `1 + r` so po načrtu.
  - **Vabeči klic** ni več vezan na ravno črto: tarča do 5 polj, potegne jo po eni osi proti Vili (največ do njene vrstice ali stolpca,
    v isti črti do polja pred njo). Prej je bil na začetku poteze skoraj vedno neigralen (2 % rabe, zdaj 11 %).
  - **Okrepitev** na zasedenem polju počaka samo enkrat, nato pride na najbližje prosto polje. Sicer junak na tem polju bitko ustavi za vedno.
  - **Razlage nejasnih mest:** Izruvani hrast in Udarec ob tla zadeneta sovražnike in sode, junakov ne. Sunek vetra in Vabeči klic lahko premakneta
    tudi junaka. Strel more gre čez vodnjak. Omotičen volkodlak se v tisti potezi tudi ne premakne. Udarec vedomca na predmet nima
    učinka. Pred 1. potezo se sovražniki ne premaknejo, zato napade le eden. Sovražnik, ki ga premaga napad drugega sovražnika, šteje posebej (»med sabo«) in ne da ★.
  - **Simulacija** (`--sim 200`, 600 bitk na bota). Cilji: zmaga 60–90 %, 4–6 potez, okolje ≥ 60 %, trk ≥ 3 na voljo ≥ 70 % potez.

    | Bot | Zmaga (A / B / C) | Potez ob zmagi | Okolje / udarci / med sabo | Trk ≥ 3 na voljo | Padlih junakov |
    |---|---|---|---|---|---|
    | previdni (upošteva napovedi) | **100 %** (100 / 100 / 100) | 4,8 | 70 / 22 / 9 % | 81 % | 0,04 |
    | brezskrbni (napovedi ne gleda) | **94 %** (89 / 96 / 96) | 5,3 | 74 / 24 / 1 % | 73 % | 0,71 |

    **Cilj za zmage ni dosežen:** kdor gleda napovedi, zmaga vedno, tudi ob +1 škode, +1 zdravja in več sovražnikih. Pritisk mora v fazah 04–05
    priti iz ciljev misij (zaščita, omejene poteze), ne iz večjih številk. Raba kart je enakomerna (3–11 %), ene same najboljše karte ni.
  - **Opazke iz igranja** (ena bitka skoraj do konca in dve začeti, ostale je v vmesniku odigral bot). Dobro: porinjen sod, ki podre tri; izmik
    Krpana, zaradi katerega se volkodlak zaleti v moro. Slabše: (1) ko sodov in hlodov zmanjka, je zadnja poteza le lov na ostanek; (2) prva poteza je mirna;
    (3) Zdravilna rosa je ob polnem zdravju mrtva karta. Popravljeno med fazo: Vabeči klic, premalo napadov v 2. potezi, tiho preklicana karta ob dotiku
    nedosegljivega bitja (zdaj pove razlog in ostane izbrana).
  - **Prikaz:** Canvas 2D in SVG lutke, polje na 375 px je 56 × 42 px (rob za puščice), ne 60 × 45. Karta traja do 1,6 s (večinoma okoli 1 s), sovražnikova
    poteza 1,6–3,6 s; dotik pospeši.

- **19. 12. 2026** — načrt. Glede na predlog 83 odpadejo sodelovalna misija, dnevni izziv in lestvica ter predmeti v
  trgovini, prototip pride prvi, baza pa za prvim poglavjem.
