# Prompt za AI agenta: Avtomobilčki (2. del: boti, powerupi, kariera s pokali, nadgradnje, novi prostori)

> **Stanje:** ⬜ čaka — predpogoj 51

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/52-dirke-kariera.md in ga v celoti izvedi.«**
>
> Ozadje: `PREDLOGI-IGER.md` → »10. Top-down dirke«. Igra `games/dirke/` ima singleplayer (prompt 51): vožnja, sklop
> »Dnevna soba«, časovni krogi, medalje, ghost, napredek online. **Najprej preberi** razdelek »Avtomobilčki« v
> `PROGRESS.md` (posebej »Ni bilo narejeno«) in `games/dirke/README.md`. Kar iz 51 ni bilo narejeno in je potrebno za ta
> del, naredi **najprej**. Če je dejansko stanje v kodi drugačno, kot piše tu, velja koda.
>
> Vsebina je izvirna (ne kopija nobene obstoječe RC dirkaške igre): lastna imena avtomobilčkov, prog in powerupov.

---

## Cilj
1. **Dirka proti botom** (do 7 nasprotnikov) s **trki avto–avto** in **powerupi**.
2. **Kariera:** pokali po prostorih (serija prog s točkami), denar kariere, **avtomobilčki in nadgradnje**.
3. **Novi prostori:** kuhinja, klet/garaža, vrt, otroška soba (+ težja različica dnevne sobe).
4. **Dnevna proga** z dnevnim seedom in lestvico.

## 1. Boti in trki
- Boti uporabljajo `autopilot.js` iz 51 (isti vhod kot igralec, ista fizika — brez goljufanja s hitrostjo). Osebnost bota:
  natančnost linije (šum na ciljni točki), agresivnost (zaviranje pred ovinkom, prehitevanje po notranji), uporaba
  powerupov, napake (občasno prepozno zaviranje). **Težavnost** (lahka/srednja/težka) spreminja te parametre in avto bota,
  ne fizike. Imena botov so slovenska in šaljiva (npr. »Turbo Tone«, »Mici Drift«), barve iz palete.
- Prehitevanje: več **linij** iz `path` (zamik levo/desno), bot zamenja linijo, ko je pred njim počasnejši avto.
- **Trki avto–avto** (kot dve-tri krogli na avto ali škatla proti škatli): odboj z izmenjavo gibalne količine, malo
  vrtenja; ne smejo se zatakniti drug v drugem. Na štartu mreža 2 × 4.
- **Vrstni red** v dirki iz števila krogov + napredka po liniji (`track.js`); HUD: mesto x/8, seznam z imeni ob strani
  (kompaktno na telefonu).
- Gumica (rubber-banding): blaga in nastavljiva v `config.js` (le na lahki/srednji težavnosti), ne sme se opaziti.

## 2. Powerupi
- **Škatle s powerupi** na progi (kos `pickup` v formatu proge, ponovno se pojavijo po ~6 s). Naključje iz seeda dirke +
  mesto (zadnji dobijo močnejše) — deterministično, da ga lahko v 53 odloča host.
- **Vsaj 7 lastnih powerupov** (imena in videz izvirni, iz »hišnega« sveta), npr.:
  - **Gumica** — izstrelek naravnost, odbija se od sten, zadet avto se zavrti;
  - **Lepljiv madež** (med/marmelada) — odvržeš zadaj, upočasni;
  - **Baterija** — 2 s pospeška;
  - **Milni mehurček** — ščit, ki prestreže en zadetek;
  - **Magnet** — vleče najbližji avto spredaj k tebi in ga upočasni;
  - **Žabica na vzmet** — mina, ki skoči, ko gre kdo mimo;
  - **Navijalni ključ** — samonavajajoči avtomobilček, ki sledi liniji in zadene vodilnega (redek, le za zadnja mesta).
- Vsak powerup je čista logika v `powerups.js` (stanje, korak, zadetek) brez DOM-a, s testi; izris in zvok ločeno.
- Način **»Čas brez powerupov«** ostane (lestvice časov iz 51 se ne pomešajo z dirkami s powerupi).

## 3. Kariera, avtomobilčki, nadgradnje
- **Pokali** po prostorih: vsak pokal = 3–4 proge, točke 10-8-6-5-4-3-2-1, skupni zmagovalec. Razredi: **Začetnik**
  (lahki boti), **Amater**, **Profi** (težki boti, težje različice prog: nasprotna smer, ponoči, več ovir).
- **Denar kariere** (ločen od kovancev huba, le v igri) za mesta v pokalu. Kovanci huba še vedno samo prek
  `hub.reportGame` (ne podvajaj ekonomije).
- **Avtomobilčki (vsaj 6)** z lastnostmi (hitrost, pospešek, oprijem, masa, pogon 4×4/zadnji): npr. buggy, »škatlica«,
  monster truck (visoko vzmetenje, počasen v ovinkih), formula (hiter, nizek, slab na travi), džip, policijski. Modeli
  iz **Kenney Toy Car Kit / Car Kit** (CC0) po postopku iz 51 (`models.js`, rezerva iz primitivov, lastna imena), videz
  naj se ujema z lastnostmi (monster truck visok, formula nizka). Odklepanje z denarjem kariere in zmagami pokalov.
- **Nadgradnje** po avtomobilčku: motor, baterija (pospešek), gume (oprijem), vzmetenje, masa — 3 stopnje, vplivajo na
  parametre v `car.js` prek ene funkcije (`carParams(base, upgrades)`) s testi. Lestvice časov in dnevna proga uporabljajo
  **le osnovne parametre izbranega razreda**, da so primerljive (ali ločena lestvica po razredu — odloči in zapiši).
- **Napredek online (obvezno):** odklepi, denar, nadgradnje, rezultati pokalov prek `shared/progress.js` (`cloudSync`,
  kariera z `M.newer(score)` in `rev`, kot `games/skoki/cloud.js`). Preveri dve napravi (ali dva zavihka z
  `?igralec=2` ne — isti igralec: zapis z ene, branje z druge).

## 4. Novi prostori (vsaj 12 novih prog)
- **Kuhinja** (ploščice — zelo gladko, pult kot višje nadstropje, skok čez korito, kozarci kot stebri, drobtine),
  **klet/garaža** (beton, orodje, kabli, police, tekoči trak iz starega sesalnika — izmisli si), **vrt** (trava, zemlja,
  luže, cvetlični lonci, vrtna cev, ograja), **otroška soba** (kocke, tirnice, plišasti medvedki kot ovire, ples svetlobe).
- Dekor iz Kenney paketov (CC0, postopek iz 51): kuhinja **Food Kit** + Furniture Kit, vrt **Nature Kit**, klet/garaža
  **Factory Kit** / **Survival Kit**, otroška soba Toy Car Kit, Furniture Kit, **Platformer Kit** (kocke, igrače).
  Zvoke powerupov sestavi iz Impact/Interface Sounds ali sintetiziraj.
- Vsak prostor: svoje površine, dekor, osvetlitev (vrt: dnevna svetloba in senca drevesa; klet: žarnica). Orodje
  `tools/dirke-tracks.mjs` preveri vse proge (bot prevozi, medalje iz `medalsFromDev`).

## 5. Dnevna proga
- Vsak dan ena proga in avtomobilček iz `hub.dailySeed` (izbira med obstoječimi progami in različicami, ali preprost
  generator iz kosov, če je zanesljiv — bot jo mora prevoziti). Lestvica `seed: 'dnevna:<datum>:f<verzija>'`,
  `reportGame({ daily: true })`, dnevni poskusi online (`cloudSync`).

## Hub, dosežki, naloge
- Dosežki (vsaj 6 novih): `prvi-pokal`, `profi` (zmaga pokala Profi), `vsi-avti` (odkleni vse avtomobilčke),
  `polna-nadgradnja`, `gumica-3` (z eno gumico zadeni 3 avtomobilčke v eni dirki — ali podobno), `brez-zadetka`
  (zmaga dirke s powerupi brez da te kaj zadene), `dnevna-7` (7 dni zapored dnevna proga).
- Naloge v `games.json`: m »Zmagaj dirko proti botom« (`dirke:zmaga`), h »Zmagaj pokal« (`dirke:pokal`),
  m »Zadeni 5 avtomobilčkov s powerupi« (`dirke:zadetek`, target 5), w »Odpelji 5 dnevnih prog« (`dirke:dnevna`, target 5).

## Testi
- `powerups.js` (vsak powerup: zadetek, ščit, trajanje), vrstni red v dirki, točke pokala in zmagovalec ob izenačenju,
  `carParams`, gumica (meje), determinizem powerupov iz seeda, trk avto–avto (ohranitev gibalne količine, brez zatika).
- Vse nove proge: validator + bot pride do cilja.

## Prioritete, če zmanjkuje časa
1. Boti + trki avto–avto + vrstni red na obstoječih progah.
2. Powerupi (vsaj 4) in dirka s powerupi.
3. Kariera: pokali, denar, 4 avtomobilčki, nadgradnje, napredek online.
4. Novi prostori (najprej kuhinja in vrt), dnevna proga.
5. Ostali avtomobilčki in powerupi, dosežki, polish.
Kar ne bo narejeno, zapiši v `PROGRESS.md` pod »Ni bilo narejeno« in na začetek prompta 53.

## Kenney asseti (CC0)

| Paket | Za kaj | Nujno | Brez paketa |
|---|---|---|---|
| [Food Kit](https://kenney.nl/assets/food-kit) | kuhinja | ne | primitivi |
| [Nature Kit](https://kenney.nl/assets/nature-kit) | vrt | ne | primitivi |
| [Factory Kit](https://kenney.nl/assets/factory-kit) | klet/garaža | ne | primitivi |
| [Survival Kit](https://kenney.nl/assets/survival-kit) | klet/garaža | ne | primitivi |
| [Platformer Kit](https://kenney.nl/assets/platformer-kit) | otroška soba | ne | primitivi |
| [Car Kit](https://kenney.nl/assets/car-kit) | dodatni avtomobilčki (poleg Toy Car Kit iz 51) | ne | primitivi |

- Zipe pripravi uporabnik v `D:/Git/Brainstorm/kenney/` (zunaj repoja). Kenney.nl zavrača samodejni dostop (403): ne prenašaj
  sam in ne čakaj. Manjkajoč zip ne ustavi dela: uporabi rešitev iz tabele in to napiši v končni odgovor.
- Povezave in vsebina paketov niso preverjene. Najprej preglej zip (tudi `License.txt`, CC0), razširi ga v začasno mapo.
- V repo le uporabljene datoteke (`games/dirke/{models,sounds}/`) in vpis v skupni `CREDITS.md` v korenu. Zipov ne commitaj in ne briši;
  na koncu povej uporabniku, katere lahko izbriše.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija »Avtomobilčki«: načrt s kljukicami, dnevnik,
»Ni bilo preverjeno«).

### Tehnično
- Vsa pravila iz `CLAUDE.md` in prompta 51 veljajo (brez build koraka, relativne poti, slovenščina, `shared/`,
  `reportGame` po vsaki dirki, napredek online, offline način).
- Čista logika (boti, powerupi, kariera, nadgradnje) v modulih brez DOM-a s testi v `tests/dirke.js`.
- Če spremeniš fiziko tako, da vpliva na čase, povečaj verzijo fizike v `config.js` (nove lestvice).

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124).
2. **Konzola brez napak** v igri in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni (vsi obstoječi testi nespremenjeni).
4. Odpelji cel pokal proti 7 botom v brskalniku; preizkusi vsak powerup; kupi nadgradnjo in preveri, da se napredek
   po osvežitvi (in z druge naprave/zavihka) ohrani.
5. Telefon (375×812, ležeče in portret) in namizje: posnemi zaslone, preglej in popravi. FPS z 8 avtomobilčki na nizki kakovosti.
6. `games.json` (naloge, opis) in test sheme.
7. `PROGRESS.md`, `games/dirke/README.md`, korenski `README.md`, **stanje prompta** (vrh, `prompts/README.md` z
   »Kaj lahko poženem zdaj«, `PREDLOGI-IGER.md`).
8. **Commit** na `main`. Ne pushaj.

### Na koncu
Posodobi **`prompts/53-dirke-v-zivo.md`** z dejanskimi imeni modulov, kako so narejeni powerupi in boti (kaj mora
odločati host), in kaj ni bilo narejeno. V končnem odgovoru povzemi narejeno, kaj ni bilo preverjeno in kaj je v 53 novega.
