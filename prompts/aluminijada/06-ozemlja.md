# Aluminijada 06 — generator ozemelj

> **Stanje:** ✅ izvedeno 24. 12. 2026 (commit `COMMIT06`).
>
> Uporaba: v novi seji (delovna mapa je koren repoja) napiši
> **»Preberi prompts/aluminijada/NACRT.md in v celoti izvedi prompts/aluminijada/06-ozemlja.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Teren«, »Ponovljivost«, dnevnik), nato `engine/terrain.js` (oblike), `engine/spots.js`, `engine/pot.js`, `data/maps/m1.js` in
`tools/aluminijada-sim.mjs`. Prikaz (`view/polje.js`, `view/teren.js`) beri samo, če kakšna oblika ni videti prav.

## Cilj

Vsaka tekma je na novem ozemlju. Iz semena nastane karta, ki je lepa, igralna in poštena, na vseh napravah enaka, in jo lahko ponoviš ali pošlješ prijatelju.

## Obseg

### 1. Karta iz semena (`engine/ozemlja.js`)
- `ozemlje({ vrsta, vel, seme })` vrne **isti zapis kot ročna karta** (`W`, `H`, `voda`, `oblike`, `mesta`, `mine`, `sodi`, `ekipe`). Nova vrsta oblike v `terrain.js` je dovoljena samo, če je
  brez nje ne gre; ročne karte morajo dati enako masko kot prej.
- Velja pravilo ponovljivosti: samo dovoljene operacije in `rng.js`. Datoteko dodaj v obstoječi test prepovedanih funkcij.
- **Oznaka karte je niz**, npr. `o:grici:m:k7f2q9`, in potuje v `cfg.map` in `s.map`. Povsod, kjer koda zdaj bere `MAPS[id]` (tekma, meni, predogled, simulator, sobe), naj kliče eno funkcijo
  `karta(id)`, ki pozna ročne in naključne; neveljavno oznako zavrne. Naključje ozemlja je ločeno od semena tekme.

### 2. Šest vrst

| id | Ime | Oblika | Kaj spremeni v igri |
|---|---|---|---|
| `grici` | Griči | valovita tla, 2–4 vrhovi, kakšna jama | osnovna, za začetnike |
| `otoki` | Otoki | 3–6 ločenih otokov, kovinski mostovi | voda blizu, vrv in nosilec |
| `jama` | Jama | tla in strop, votline s prehodi | kratki loki, odboji, kladivo |
| `stolpi` | Stolpi | visoki stolpi z nadstropji in odri | padci, spopad navpično |
| `hala` | Hala | ravna tla, jekleni nosilci, police, kovinska jedra | rondela in kolut |
| `zima` | Zima | griči z ledenimi klanci in policami | drsenje |

- Velikosti S, M in L kot pri ročnih kartah. Jeklo naj ne prekrije več kot ~15 % tal, da ostane kaj za razstreliti.
- **Led je v motorju, a ga nobena karta še ne uporablja.** Najprej preveri hojo, odriv, zaboje in bote na ledu; pri zimi morajo biti začetna mesta na navadnih tleh.
- Vrsta določi samo teren in barvni odtenek okolja (`izgled`). Novih ozadij ta faza ne riše.

### 3. Preverjanje (`preveri(karta)`, čista funkcija)
Karta je sprejeta, če:
- ima mesta za največ kovinarjev, ki jih velikost dovoli (na L 20), razmik vsaj 60, nihče ob vodi ali v zaprti votlini;
- je med 25 in 60 % sveta zapolnjenega (mejo za jamo določi po meritvi) in nad najvišjimi tlemi je prostor za lok izstrelka;
- z vsakega začetnega mesta kovinar lahko **kam gre** (uporabi `hoja` iz `pot.js`) in ima vsaj en strelni kot, ki ne zadene lastnih tal v prvih 60 enotah;
- na nobeni tretjini karte ni več kot polovica mest.

Zavrnjena karta → naslednji poskus iz istega semena (`seme`, poskus 1, 2 …). Po 12 poskusih vzemi vgrajeno varno obliko te vrste. **Igralec nikoli ne vidi napake** in izid je na vseh napravah isti.

### 4. Poštenost
- Ekipe so po karti že premešane. S simulatorjem preveri še, ali katero začetno mesto odloči tekmo: ista karta z zamenjanima ekipama, kot pri ročnih.
- Simulator naj dobi `--karta o:grici:m` (vsaka tekma novo seme). Primerjaj krogov, delež vode in poteze brez škode z ročnima M in L. Kjer vrsta močno odstopa, popravi obliko, ne orožij.

### 5. Meni in soba
- Karta: »Samodejno« (naključna vrsta v velikosti po številu ekip), vrsta, ali ena od treh ročnih. Predogled z gumbom »Drugo ozemlje«; kar vidiš, to igraš.
- Koda ozemlja je vidna v meniju, premoru in na podelitvi; lahko jo kopiraš in prilepiš. »Še enkrat« ponudi isto ali novo ozemlje. Stara shranjena izbira karte še velja.
- V sobi karto izbere host, vsi vidijo predogled pred začetkom. Povečaj `VERSION`. Če faza 05 še ni narejena, ta del izpusti in to zapiši v dnevnik.

## Ne spada sem
Pripravljene karte in AI ozadja (11), trakovi, talina in druge nove mehanike terena (11), urejevalnik (14), dnevna karta (15).

## Kenney asseti
Kenney: ne, teren riše senčilnik iz maske.

## Preverjanje
- Testi: 200 semen na vrsto (velikosti izmenično) prestane `preveri`, enako seme da bajtno enako masko; zlati odtis ene karte vsake vrste; pokvarjena koda ne sesuje igre; ročne karte nespremenjene.
  Teste razdeli po vrstah, dolge dodaj v `SLOW`.
- V dnevnik zapiši, kolikokrat je bil potreben nov poskus in kolikokrat varna oblika (cilj 0). Izdelava s preverjanjem: cilj pod 150 ms na razvojnem računalniku, sicer po kosih, da meni ne zastane.
- Simulator: po 30 tekem na vrsto za 2 ekipi in po 10 za 4; rezultati v dnevnik, tudi kar cilja ne doseže.
- **Poglej jih:** ena slika z mrežo 6 vrst × 4 semena iz predogleda, nato po ena karta vsake vrste v igri. Pokaži jo uporabniku in vprašaj, katera vrsta mu ni všeč.
- Brskalnik: tekma z boti na vsaki vrsti vsaj nekaj potez, na eni do konca; soba v dveh zavihkih z istim ozemljem in odtisom; telefon ležeče in pokonci, konzola brez napak.
