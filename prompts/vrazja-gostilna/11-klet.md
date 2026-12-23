# Vražja gostilna 11 — druga plošča: Klet, kjer vrag hodi med gosti

> **Stanje:** ⬜ pripravljeno 23. 12. 2026.
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/vrazja-gostilna/NACRT.md in v celoti izvedi prompts/vrazja-gostilna/11-klet.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Pravila«, »Po objavi«), nato `engine/board.js`, `engine/game.js`, `engine/marks.js`, `engine/bots.js` in `view/board.js`.

## Cilj

Igralci lahko izberejo ploščo. Klet je drugačna po obliki in po **eni** novi mehaniki: po njej hodi vrag.

## Obseg

### 1. Plošča kot podatek (najprej, brez spremembe igre)
Zdaj je ena plošča vpisana na več mestih: `NODES`, `BRIDGES` in `KEY_NODES` uvažajo `game.js`, `bots.js`, `marks.js`, `view/board.js` in testi, začetna polja ključa so v `createGame`, polja kleti in risba v `view/board.js`.
- Vsaka plošča je en opis: polja, poti, legi mostu (lahko jih ni), začetna polja ključa, posebnosti, ime. Funkcije plošče dobijo ploščo iz stanja (`s.board`); manjkajoča vrednost pomeni Gostilno.
- Pult ostane polje 0 na vseh ploščah.
- Risba plošče gre v svoj modul na ploščo, skupni ostanejo vrčki, ključ, sod, oznake in animacije.
- **Dokaz, da se Gostilna ni spremenila:** pred preureditvijo zapiši povzetek končnih stanj 100 partij z boti (2–8 igralcev) in ga po njej primerjaj. Šele nato dodaj Klet.

### 2. Klet
- 20–24 polj v obliki osmice: dva kroga, ki se križata pri velikem sodu, vsaj trije razcepi. Mostu ni. Vrste polj so iste kot v Gostilni. Berljiva mora biti na 375 px in na TV-ju; polja so enako velika kot zdaj.
- **Vrag hodi po plošči.** Po vsaki mini igri gre za 3 polja po najkrajši poti proti najbogatejšemu (cekini). Komur gre mimo ali kdor pristane pri njem, plača 4 cekine v **vragovo mošnjo**. Kdor naslednji kupi ključ, dobi vse iz nje.
  Tako vrag lovi vodilnega, mošnja pa daje zaostalim razlog, da tvegajo.
- Pred metom se vidi, kam vrag gre in koliko je v mošnji. Česen pred vragom ne varuje (kot do zdaj). Vrag ključev ne jemlje.
- **Moč zadnjega:** namesto mostu lahko vraga postavi na eno od dveh ponujenih polj; sod in ključ ostaneta. Vseh možnosti je največ 8 (oznake A–H).
- Številke (3 polja, 4 cekini) so izhodišče, določi jih simulacija. Preveri vsa vragova pravila in predmete, zlasti Rikverc, Davek in Zamenjavo vrčkov.
- Zbadljivke za vraga na plošči (vsaj 10) gredo v `engine/lines.js`.

### 3. Izbira
- Lobby in solo meni: Gostilna, Klet ali naključna; izbira se zapomni lokalno, prvič je Gostilna. V sobi jo določi host in jo pred začetkom vidijo vsi.
- Ozadje: uporabi obstoječo sliko `klet` (zatemnjeno), risba plošče je v SVG. Pravila v meniju razložijo obe plošči iz podatkov.
- Boti: vrag na poti in mošnja vplivata na izbiro poti, stav in moči zadnjega.
- En nov dosežek (npr. mošnja z vsaj 15 cekini; prag določi simulacija). Povečaj `VERSION`; `korak` pri 8 igralcih ostane pod 4 kB.

## Ne spada sem
Tretja plošča (15), nova vragova pravila in predmeti, nove mini igre, urejevalnik plošč, 3D.

## Kenney asseti
Ne: plošča je v SVG, zvoki že obstajajo.

## Preverjanje
- Testi plošče tečejo čez **vse** plošče: vsako polje ima izhod v obe smeri, ključ je dosegljiv, polja se ne prekrivajo, največ 8 oznak. 300 naključnih partij v Kleti pri 2–8: nihče pod 0, mošnja nikoli ne izgubi cekina, partija se konča.
- `tools/vrazja-gostilna-sim.mjs` dobi `--plosca`. Cilji za Klet pri 4 igralcih: menjav vodstva vsaj toliko kot v Gostilni in po možnosti **≥ 1,0**, izenačenih po ključih ≤ 30 %, vrag koga ujame v 40–70 % krogov, trajanje pri 8 največ 18 min. Kar ni doseženo, zapiši s številkami.
- Odhod hosta med vragovim premikom in med močjo zadnjega.
- Brskalnik z `?offline=1`: cela partija v Kleti solo in v sobi s TV-jem in 2 telefonoma; kratka partija v Gostilni; 8 igralcev na 375×812 in 812×375 brez pomikanja v potezi; »Manj gibanja«; konzola brez napak.
