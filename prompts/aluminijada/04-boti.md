# Aluminijada 04 — boti in simulator ravnovesja

> **Stanje:** ✅ narejeno 24. 12. 2026 (`a24a51b`). Kaj je drugače in kaj ni preverjeno: dnevnik v [`NACRT.md`](NACRT.md), »Faza 04«.
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/aluminijada/NACRT.md in v celoti izvedi prompts/aluminijada/04-boti.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Orožja«, »Vnos in posnetek poteze«, »Odločitev A«, dnevnik) in zemljevid modulov v
`games/aluminijada/README.md`. Vzorec simulatorja: `tools/vrazja-gostilna-sim.mjs`.

## Cilj

En človek igra proti 1–9 botom, ki se zdijo človeški: premaknejo se, pomerijo, včasih zgrešijo. Isti boti v simulatorju pokažejo, ali so orožja in
vrstni red pošteni.

## Obseg

### 1. Bot (`engine/bots.js`)
- Bot vrne **zapis poteze** (vnose), kot ga naredi človek; motor zanj nima posebnih poti. Naključje je iz semena, zato je tekma z boti ponovljiva.
- **Izbira:** iz trenutnega mesta in nekaj dosegljivih mest (hoja in skoki, preizkušeni na kopiji kovinarja) preizkusi strele z orožji v zalogi: groba mreža
  kotov in moči, nato izboljšava najboljših. Pot računa z isto funkcijo kot motor in upošteva veter. Oceni škodo sovražnikom, izločitve, padec v vodo,
  škodo sebi in svojim ter porabo redkega orožja.
- **Umik** po strelu stran od eksplozije in roba. Zaboj pobere, če je dosegljiv. Če nima dobrega strela: približevanje, nosilec, VPN ali vrv
  (vrv samo na težavnosti Mojster in samo za preverjene zamahe).
- **Težavnosti:** Vajenec, Kovinar, Mojster, Vodja izmene. Razlika je v napaki kota in moči, številu preizkusov, upoštevanju vetra in izbiri orožij, ne v
  zdravju ali škodi. Napaka se zmanjša, če strelja v isto tarčo še enkrat (kot človek, ki se popravlja).
- **Soigralci:** bot ne strelja tja, kjer bi pričakovano bolj škodil svoji strani kot nasprotnikom; deluje kot soigralec in kot nasprotnik.
- **Značaj** kot podatek (`napadalen`, `previden`, `zbiralec`), da ga kampanja lahko uporabi.
- Računanje po kosih, da slika ne zastane (največ ~8 ms na kader), skupaj do 1,5 s. Med tem bot vidno »razmišlja«: gleda, premika cev.
- Potezo bota lahko pospešiš ×2 ali preskočiš na izid.

### 2. Simulator (`tools/aluminijada-sim.mjs`)
- `--n 100 --ekip 2 --tezavnost mojster --karta m1`, en proces, izpis v kratki tabeli: zmage po vrstnem redu, krogi in ocena minut, po orožju pogostost,
  povprečna škoda, izločitve, škoda sebi, delež padcev in vode.
- Vsako orožje oceni še posamezno: 200 naključnih položajev, povprečna in najboljša škoda, delež strelov brez učinka.

### 3. Ravnovesje
- Uskladi `data/weapons.js` s cilji v načrtu (12 orožij: deleže preračunaj na tista, ki jih je mogoče izbrati). Vsaka sprememba ima prej in potem v dnevniku.
- Preveri prednost prve ekipe pri 2, 3 in 4 ekipah in odloči o O11.
- Številke v tabeli orožij v načrtu po koncu popravi.

### 4. Igra za enega
- Meni: »Proti botom« (1–9 nasprotnikov, težavnost za vsakega, obrat, karta), z izbiro strani, tudi »skupaj proti botom«; na eni napravi lahko prosta mesta zasedejo boti.

## Ne spada sem
Sobe (05), generator (06), kampanja in njeni šefi (12), nagrade huba (08).

## Kenney asseti
Kenney: ne, faza ne doda grafike ali zvoka.

## Preverjanje
- Testi: bot v 100 položajih vedno vrne veljavno potezo v omejitvi časa; nikoli se ne sprehodi v vodo; isto seme da isto potezo; Mojster premaga Vajenca v vsaj
  80 % od 40 tekem. Test čez 3 s gre v `SLOW` v `tests/run-node.mjs`.
- Simulator: 100 tekem po karti za 2 ekipi in po 50 za 3 in 4; rezultate zapiši v dnevnik, tudi kar cilja ne doseže.
- Zadetki botov proti mirni tarči na srednji razdalji: Vajenec ~25 %, Kovinar ~45 %, Mojster ~65 %, Vodja izmene ~80 % (±10).
- Brskalnik: solo z 1, 3 in 9 boti do konca, telefon in namizje; med razmišljanjem bota ni zastojev nad 50 ms; konzola brez napak.
- Na koncu uporabniku daj povezavo in vprašanja iz »Odločitev A«. Naslednji korak je »napiši sklop 2 (faze 05–08)«.
