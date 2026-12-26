# Lane wars 04d — prenova vmesnika med igro

> **Stanje:** ✅ izvedeno 26. 12. 2026 (`3d3f27e`, `57ae6d6`); dnevnik v [NACRT.md](NACRT.md)
>
> **Priporočen effort:** `medium`

**Najprej preberi [`NACRT.md`](NACRT.md)** in zemljevid modulov. Spreminjaš `index.html`, `game.css`, `ui-bar.js` in po potrebi `game.js`. Simulacije, številk in AI ne spreminjaj (hash `cd640501`).

## Zakaj

Uporabnik (26. 12. 2026): »gumbi preveč generični zgoraj in tisti health bar. malo bolj moderen ui, tut spodaj ko enote zbereš«. Risani liki in ozadja so zdaj lepi, okoli njih pa so sivi pravokotniki, tanki črti za bazo in sistemski emoji. Vmesnik mora biti videti kot del iste igre.

## Kaj narediti

1. **Vrh:** trdnjavi z velikima, debelima vrsticama zdravja, ki se stikata proti uri na sredini. Vsaka ima znak dobe, HP v vrstici, zakasnjeno sled ob škodi, utrip pod četrtino. Nasprotnikova sestava ostane, a kot del njegove strani.
2. **Hitrost, zvok, pavza:** majhni okrogli gumbi z lastnimi ikonami SVG namesto emojijev.
3. **Zlato in izkušnje:** izraziti znački z ikono; zlato poskoči ob prihodku, izkušnje so vrstica do nove dobe.
4. **Enote:** karte z večjim likom, ki gleda čez rob, barvo in znakom razreda ter ceno v svoji ploščici. Ob premalo zlata se karta polni, namesto da je vsa siva; ko je na voljo, na kratko zasije. Elita ima svoj okvir. Pritisk je občuten (premik, senca).
5. **Vrsta izdelave:** majhne sličice z napredkom namesto besedila »vrsta je prazna«.
6. **Stolpi, naložbe, nova doba, posebni napad:** ločeni po pomembnosti. Nova doba in posebni napad sta velika gumba, ki ob pripravljenosti izstopata; stolpi in naložbe so manjši.
7. **Isti slog** na karticah s stolpi, naložbami, podatki o enoti, namigih, meniju in koncu igre. Okvirji in barve se smejo rahlo spreminjati z dobo, razporeditev ne.

Slog je risan in čist: debelejše obrobe, globina, ena izrazita barva za glavna dejanja. Brez steklenih plošč, naključnih prelivov in nečitljivih okraskov. Najprej poskusi s CSS in SVG; slike samo, če brez njih ni dovolj dobro.

**Kenney:** neobvezno `ui-pack` ali `ui-pack-adventure`, če sta že v `kenney/` in se skladata s slogom; brez njiju CSS.

## ⏸ Najprej predlog

Naredi vrh in karte enot v pravi igri, pošlji posnetka za telefon in namizje ter **počakaj na uporabnika**. Šele po potrditvi prenovi ostalo.

## Preverjanje
- 375×812, 812×375, 1280×800: nič odrezano, gumbi vsaj 44 px, steza ne dobi manj prostora kot zdaj.
- Vse tipke, dotik, dolg pritisk, `aria` oznake in razlogi za zavrnitev delujejo; razredi in strani ločljivi tudi brez barv; `prefers-reduced-motion`.
- Vmesnik ne osvežuje DOM-a vsako sličico; vsaj 40 sličic na sekundo pri 2×20 enotah in 4× upočasnjenem procesorju. Klasična grafika še deluje, konzola čista, testi igre. **Vseh testov repoja ne poganjaj** (uporabnik): samo `node tests/run-node.mjs lane-wars` in `art`, če spremeniš slike; ob spremembi v `shared/` še testi tega, na kar vpliva.

Dnevnik, stanja, `PROGRESS.md`, commit brez pusha.
