# Optikova hiša 01 — prototip ene sobe

> **Stanje:** ✅ izvedeno 22. 12. 2026 (commit `d03dfcf`). Meritve in odstopanja: dnevnik v [`NACRT.md`](NACRT.md).
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/optikova-hisa/NACRT.md in v celoti izvedi prompts/optikova-hisa/01-prototip.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)**, predvsem »Leče«, »Pravila ugank« in »Prikaz«. Tukaj je samo, kar je posebno za to fazo.

## Cilj

Ena soba s tremi ugankami, 5–10 minut, solo. Odgovori na eno vprašanje:

> **Ali je kombiniranje leč zabavno, ali je le pregledovanje štirih filtrov?**

Vse, kar ne pomaga odgovoriti na to vprašanje, izpusti. Največ časa po ugankah nameni **občutku ob menjavi leče**.

## Obseg

### Datoteke
```
prototypes/optikova-hisa/
  index.html, game.js, style.css
  rules/    room.js (stanje, dejanja), puzzles.js (podatki, vary), solver.js   (čista logika, brez DOM)
  view/     scene.js, lenses.js, camera.js, closeup.js, notes.js, sound.js
  sounds/   uporabljeni OGG
  tests/    tests.js, run-node.mjs      (node prototypes/optikova-hisa/tests/run-node.mjs)
```
- Three.js 0.160.0 prek importmap, enako kot `games/krogla/index.html`. PRNG uvozi iz `../../../games/arkana/engine/rng.js` (pot iz `rules/`).
- API: `makeRoom(seed)`, `applyAction(state, action) → { state, events }`, `candidates(puzzleId, data, lenses)`, `solve(data)`.

### Soba
Optikova trgovina, zvečer, topla svetilka. Pult s predalom, na steni tablica za preverjanje vida, stenska ura in ob njej dva
svetla madeža, kjer sta nekoč viseli še dve uri, vitrina z očali, zaklenjena izhodna vrata. Na steni z uro je lesena plošča, za
njo sef. Na nasprotni steni je sedem svetlih pravokotnikov, kjer so nekoč visele slike.

Vse štiri leče so na voljo od začetka. To ni 1. soba kampanje, ampak vzorec za preizkus.

### Uganke (druga za drugo)

**1. Predal: 4 kolesca s črkami** (toplota + UV)

| Leča | Kaj pokaže |
|---|---|
| prosto oko | tablica za vid: 5 vrstic po 4 različne črke |
| toplota | prstne sledi čez **eno** vrstico |
| UV | pod vsako črko v **vseh** vrsticah številko 1–4 |

Rešitev: črke tople vrstice po vrstnem redu številk. V predalu je **ročica za uro**.

**2. Ura: nastavi čas** (preteklost + rentgen; potrebna je ročica)

| Leča | Kaj pokaže |
|---|---|
| prosto oko | ura stoji; ob njej sta dva madeža |
| preteklost | na steni visijo **tri** ure, vsaka kaže drug čas |
| rentgen | žica iz mehanizma današnje ure vodi za steno do **enega** od treh mest |

Rešitev: čas, ki ga je kazala ura na mestu, kamor vodi žica. Kazalca se premikata po 5 minut. Lesena plošča se odmakne in pokaže sef.
Žica ne sme nikoli voditi do mesta današnje ure (to bi bil zavajajoč najlažji primer).

**3. Sef: 9 tipk brez oznak, šifra ima 4 znake** (vse štiri leče)

| Leča | Kaj pokaže |
|---|---|
| UV | na vsaki tipki je žival (9 različnih) |
| toplota | 5 tipk je toplih, vse enako |
| preteklost | na steni je v vrsti **7** slik živali: 5 s toplih tipk in 2 drugi |
| rentgen | ena od petih toplih tipk je vezana na zvonec |

Rešitev: tople tipke brez tiste z zvoncem, po vrstnem redu slik od leve proti desni. Tipka z zvoncem ob pritisku zazvoni in
pobriše vnos. V sefu je **ključ vrat**.

**Konec:** odklenjena vrata. Preden se odprejo, igralec s toploto na kljuki vidi svežo sled roke. Nič razlage, samo to.

`vary(seed)` spremeni črke, toplo vrstico, številke, čase, mesto žice, živali, tople tipke, zvonec in vrstni red slik. Časi treh ur
in rešitve petih vrstic so med seboj različni. Brez besed, ki bi bile žaljive. `?seed=` ponovi sobo; privzeto seme je stalno.

### Menjava leče (glavni del prikaza)
- Štirje veliki gumbi spodaj z ikono in imenom, ponovni dotik vrne prosto oko. Tipke 1–4 na namizju.
- Prehod 200–300 ms: steklo zdrsne čez zaslon, na robu lomljenje in odsev, kratek steklen zvok. Leča ima rahlo vinjeto in svojo teksturo.
- **Vsaka leča je svoj svet, ne barvni filter:**
  - toplota: temno modra soba, sledi žarijo in rahlo utripajo;
  - UV: skoraj tema, črnilo sveti, vidno je le okrog napisov in robov predmetov;
  - rentgen: predmeti so prosojni obrisi, v njih žice, zobniki in vsebina;
  - preteklost: ista soba leta 1974, topla svetloba, zrno filma, drugo pohištvo in **Vid, ustavljen sredi giba**.
- Kamera ob menjavi ostane na mestu, tudi v pogledu od blizu. Primerjava istega kota je bistvo igre.

### Upravljanje
1. Poteg vrti sobo, dva prsta ali kolešček približa. Stena pred kamero se skrije.
2. Dotik predmeta → pogled od blizu; »Nazaj« ali Esc vrne. Predmeti, ki se jih da pogledati, se ob vstopu v sobo enkrat narahlo zasvetijo.
3. V pogledu od blizu: kolesca zavrtiš s potegom ali puščicama, kazalca povlečeš, tipke pritisneš. Vse deluje skozi vsako lečo.
4. Predmet v inventarju se uporabi sam, ko tapneš pravo mesto. Brez ročice ura pove, da nekaj manjka.
5. **Beležka:** »Pripni« shrani sliko trenutnega pogleda (največ 8, brisanje mogoče). Pripete slike odpreš tudi ob ključavnici.
6. **Namig:** tri stopnje za trenutno uganko, tretja pove rešitev. Besedila napiši vnaprej, številke in znake vstavi iz podatkov.
- Prvih 20 sekund brez besedila; če igralec ne uporabi leče, ga na gumbe opozori en sam stavek.
- Po treh napačnih poskusih zapored 5 s premora.

### Grafika, zvok in Kenney asseti
- Začasna, a prijetna: Three.js iz osnovnih oblik, risani materiali in teksture na canvasu, ena luč s senco. Brez zunanjih modelov.
- Živali na tipkah in slikah naj bodo jasne silhuete (SVG ali canvas), prepoznavne brez barve. Iste risbe na obeh mestih.
- Zvok: klik kolesc, tiktakanje, zvonec, steklo, odpiranje. [Impact Sounds](https://kenney.nl/assets/impact-sounds) in
  [Interface Sounds](https://kenney.nl/assets/interface-sounds) sta že v `D:/Git/Brainstorm/kenney/`. Niso nujni, brez njih sinteza WebAudio. V repo samo
  uporabljene datoteke in vpis v `CREDITS.md`. Gumb za izklop.
- **AI grafika:** ne, dokler ni odločitve.

### Konec sobe
Čas, število namigov, število menjav leč in **čas po ugankah**. Gumba »Ista soba, druge šifre« (novo seme) in »Še enkrat«. Podatki niso
nikamor oddani.

## Kaj ne spada sem

Meni, kampanja, zgodba (razen Vida in sledi na kljuki), co-op, dnevna soba, lestvice, zvezdice, hub, XP, vnos v `games.json`, napredek online
in dve leči hkrati. Motorja ne posplošuj za kasnejše faze: igra v `games/optikova-hisa/` nastane na novo.

## Testi

- **Reševalnik, 500 semen:** vsaka uganka ima z vsemi lečami natanko eno rešitev in ta odpre ključavnico v `applyAction`.
- **Vsaka navedena leča je nujna:** če jo odvzameš, je možnih rešitev več. Pričakovano najmanj:

| Uganka | brez toplote | brez UV | brez rentgena | brez preteklosti |
|---|---|---|---|---|
| predal | 5 (vrstice) | 24 (vrstni redi) | — | — |
| ura | — | — | 2 ali več | 144 (vsi časi) |
| sef | 15 (izbira 4 od 6) | več kot 1 | 5 | 24 (vrstni redi) |

  Leča z oznako »—« za uganko ni potrebna: brez nje ostane ena rešitev.
- **Vrstni red:** sefa ni mogoče odpreti pred uro, ure ne nastaviti brez ročice, vrat ne odpreti brez ključa. Pot do izhoda obstaja.
- Zvonec pobriše vnos; napačna šifra ne spremeni ničesar drugega; premor po treh napačnih (čas pride v dejanju, ne iz `Date`).
- Časi ur različni, žica nikoli do današnje ure, pet različnih rešitev vrstic, 7 slik vsebuje vseh 5 toplih živali.
- Isto seme da isto sobo; `applyAction` ne spremeni vhodnega stanja; stanje preživi `JSON.parse(JSON.stringify())`.
- **Meja:** datoteke v `rules/` ne vsebujejo `document`, `window`, `Math.random`, `Date`, časovnikov ali uvoza iz `view/`.

## Preverjanje

1. `node prototypes/optikova-hisa/tests/run-node.mjs` zelen. Drugih testov ne poganjaj, ker se koda drugih iger ne spremeni.
2. Strežnik `mini-games` (port 8124): sobo reši do konca **samo s tem, kar je vidno na zaslonu** (ne iz podatkov), s 3 semeni. Konzola brez napak.
3. Telefon 375×812 in namizje 1280×800: gumbi leč, beležka in ključavnice brez drsenja; tipke in kolesca vsaj 44 px.
4. Posnemi isti kot skozi prosto oko in vse štiri leče ter slike primerjaj: ali je na prvi pogled jasno, katera leča je katera? Preveri
   tudi v sivinah.
5. Vsak namig, ki ga uganka potrebuje, je v pogledu od blizu berljiv brez dodatnega približevanja.
6. Zapiši število sličic na sekundo in kaj je bilo nejasno ali dolgočasno; najhujše popravi.

## Na koncu

1. Stanje zgoraj in v tabeli faz → ✅ s commitom (narejeno 1/9). V »Dnevnik sprememb« v `NACRT.md` zapiši odstopanja in meritve.
2. `prompts/README.md`: vrstica serije in »Kaj lahko poženem zdaj« → »čaka odločitev A«. Točka N28 v `PREDLOGI-VELIKE-IGRE.md` → 🟡.
   `PROGRESS.md`: kratek vnos z »Ni preverjeno«.
3. Pospravi strežnik in zavihke. Commit na `main` v slovenščini, brez pusha.
4. Uporabniku daj povezavo `http://localhost:8124/prototypes/optikova-hisa/`. **Rešitev in poteka ugank mu ne povej**, sicer prototip ne
   odgovori na vprašanje. Prosi ga, naj sobo odigra in pove: **nadaljuj, popravi ali opusti**; kje je obtičal; ali je leče menjal z
   namenom ali na slepo. Ne odloči namesto njega in ne piši sklopa 2.
