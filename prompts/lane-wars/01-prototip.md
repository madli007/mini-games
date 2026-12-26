# Lane wars 01 — prototip boja

> **Stanje:** ✅ narejeno (`8375847`, 26. 12. 2026) — nato predelano po vzoru Age of War (`9e34c2c`): tri vrste, Naprej / Drži in skupne izkušnje spodaj ne veljajo več; rezultati so v dnevniku [`NACRT.md`](NACRT.md); čaka odločitev A
>
> **Priporočen effort:** `medium` — majhen obseg; številke uglašuje simulacija, ne razmislek.

**Najprej preberi [`NACRT.md`](NACRT.md)**, predvsem »Pravila igre« in »Odločitev A«.

## Cilj

Partija proti AI (5–8 minut), ki odgovori na eno vprašanje:

> **Ali je zanimivo izbirati, kaj poslati, kdaj napasti in za kaj porabiti izkušnje?**

## Obseg

- `prototypes/lane-wars/`: `balance.js`, `sim.js`, `ai.js` (brez DOM-a), `view.js`, `game.js`, `index.html`, `style.css`, `tests/run-node.mjs`. Brez knjižnic.
- Ena steza s tremi vrstami, **dve dobi** (Kamena, Srednji vek) z vsemi štirimi enotami, pravili **Zalet** in **Ščit** ter obema sposobnostma.
- En stolp na dobo, dve mesti, brez prodaje in tretjega mesta.
- **Naprej / Drži**, skupne izkušnje, vrsta proizvodnje, zaostritev od 5:00 in konec pri 10:00.
- Tri vrste AI: *napadalec*, *zbiralec* (zbere val in udari), *stolpar*. Vsi mešajo enote in se odzovejo na nasprotnikovo vojsko.
- Začasna grafika (oblike, barva strani, znak razreda), vrstice HP, številke škode, kratek zvok udarca in nove dobe. Vidno mora biti, **kdo koga premaga** in zakaj je enota padla.
- Telefon pokončno (moja baza spodaj) in namizje. Gumbi ≥ 48 px; tipke `1–4` enote, `Q/W` stolpa, `F` Naprej / Drži, `R` doba, `Space` sposobnost, `P` pavza. Hitrost ×1/×2.
- Simulacija je deterministična po načrtu, da se številke in testi lahko prenesejo v fazo 02.

**Ne spada zraven:** ostale dobe, težavnosti, kovačnica, rudnik, več stez, dnevni izziv, meni, napredek, hub, vnos v `games.json`.

## Izhodiščne številke (ugibanje, uglasi jih)

| Enota | Razred | Cena | Izdelava | HP | Škoda / s | Doseg | Hitrost / s | Posebnost |
|---|---|---|---|---|---|---|---|---|
| kijaš | pehota | 50 | 2,5 s | 100 | 12 | 300 | 500 | |
| pračar | strelec | 60 | 3 s | 60 | 9 | 1000 | 460 | |
| želvar | oklep | 100 | 4 s | 210 | 16 | 300 | 380 | |
| mamutji jezdec | oklep, elitna | 220 | 8 s | 420 | 30 | 350 | 420 | Zalet |

Srednji vek: približno ×1,7 HP in škode, ×1,5 cene. Začetek 150 zlata, dohodek 8 na sekundo, razmik v vrsti 350, novo dobo naj povprečna partija doseže okoli 2:30.

## Preverjanje

`node prototypes/lane-wars/tests/run-node.mjs` (pravila, isti hash po 5000 korakih, enak izid ob zamenjavi strani) in `--sim` (ravnovesje, en proces, do ene minute):

| Cilj | Meja |
|---|---|
| Mešana vojska proti vsaki enovrstni | ≥ 65 % zmag |
| Trikotnik razredov pri enako porabljenem zlatu | pravi zmaga ≥ 60 % |
| Baza pade pred 10:00 | ≥ 90 % iger med tremi AI |
| Srednje trajanje | 5–8 min |
| Kdor vodi pri 3:00, zmaga | 55–75 % |
| »Najprej doba« proti »najprej sposobnost« | nobeden nad 60 % |
| Zbiranje valov proti nenehnemu napadu | 45–65 % |

Uglasi v največ treh krogih. Zgrešen cilj **zapiši**, ne skrivaj in ne dodajaj novih pravil, da bi ga dosegel.

V brskalniku: konzola brez napak in posnetki pri 375×812 in 1280×800; odigraj eno partijo z gumbi, ne samo z boti.

## Na koncu
- Dnevnik v `NACRT.md`: uglašene številke, tabela ciljev, odstopanja od pravil in kaj ni preverjeno. Stanje tu, v tabeli faz, v `prompts/README.md` in 🟡 v `PREDLOGI-IGER.md`.
- Commit, brez pusha. Uporabniku daj povezavo, kaj naj preizkusi, in vprašanja iz »Odločitev A«. **Faze 02 ne začni.**
