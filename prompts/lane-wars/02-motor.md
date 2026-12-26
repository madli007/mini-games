# Lane wars 02 — motor, pet dob in AI

> **Stanje:** ✅ narejeno 26. 12. 2026 (`8800797` – `6a3734e`); rezultati in zgrešeni cilji so v dnevniku v [`NACRT.md`](NACRT.md)
>
> **Priporočen effort:** `high` za simulacijo in teste, nato `medium` za AI, vmesnik in orodje. Edina faza do objave, kjer se `high` splača.

**Najprej preberi [`NACRT.md`](NACRT.md)** (pravila, arhitektura, zadnji vnos dnevnika faze 01).
Številke in obnašanje, ki so uporabniku všeč, so v prototipu `prototypes/lane-wars/`: prvi dve dobi naj se igrata enako.

## Cilj

Cela partija čez pet dob proti AI na treh težavnostih, na pravi simulaciji, na kateri stojijo vse poznejše faze.

## Obseg

- **Na novo v `games/lane-wars/`:** `balance.js`, `sim.js`, `commands.js`, `mods.js`, `ai.js` po »Arhitekturi«. Iz prototipa prenesi številke in dobre formule, ne celih datotek.
  Priprava za poznejše faze (steze, ljudstvo, cilji, `mods`) je samo oblika podatkov in test, brez vmesnika.
- **Pet dob:** 20 enot, 10 stolpov, 5 sposobnosti, pravila Zalet, Ščit, Eksplozija, Kritje in Polje kot splošni `traits`. Stolpi na bazi, nakup drugega in tretjega mesta ter prodaja kot v prototipu.
  Ščit in Kritje zapiši tako, da v eni koloni res učinkujeta, in to dokaži s testom.
- **AI:** osebnost (napadalec, zbiralec, stolpar) ločena od težavnosti. Lahko: počasen odziv in občasna slaba izbira. Srednje: meša vojsko in včasih varčuje za skupino.
  Težko: odziva se na sestavo nasprotnika, izbira med enotami, stolpi in varčevanjem ter posebni napad sproži, ko zadene več enot. Vidi samo to, kar vidi igralec.
- **Igralno:** izris in gumbi iz prototipa, razširjeni na pet dob; izbira težavnosti in osebnosti; pavza in ×1/×2 v zanki igre; nadoknada korakov po skritem zavihku.
- **`?debug=1`:** hitrost ×4, zlato, takojšnja doba, izpis stanja.
- **Orodje `tools/lane-wars-tune.mjs`:** matrika osebnosti in težavnosti, enovrstne vojske, trajanje, zastoji, moč posameznih enot. En proces, `--hitro` do ene minute, seme v izpisu.

**Ne spada zraven:** končni videz in zvok (03), kovačnica, rudnik, dnevni izziv in oddaja v hub (04). V `games.json` ostane `"soon"`.

## Preverjanje

- `tests/lane-wars.js` (vključi v `tests/tests.js`, dolge simulacije v `SLOW`): determinizem s kopijo stanja sredi igre, simetrija strani, ena kolona (brez prehitevanja, strelec čez enoto pred sabo), razredi, vsako od petih pravil,
  posebni napadi in njihovo polnjenje, stolpi in prodaja, zaostritev in konec pri 10:00, vsak neveljaven ukaz, `mods` samo za eno stran, dve stezi v stanju.
- **Cilji ravnovesja** iz zadnjega vnosa dnevnika faze 01 veljajo za celo igro. Prototip je zgrešil dva: varčevanje za skupino (68 %, meja 65) in stolpar proti zbiralcu (79 %, meja 70).
  Najprej poskusi z manjšim učinkom stolpov, ne z novimi pravili. Največ trije krogi, zgrešen cilj zapiši. Dodatno:

| Cilj | Meja |
|---|---|
| Srednje proti Lahko, Težko proti Srednje | 70–90 % zmag |
| Osebnosti med seboj na isti težavnosti | 30–70 %, zaželeno 40–60 % |
| Vsaka enota se izplača | Težko brez nje ne zmaga pogosteje kot z njo (razlika do 3 odstotne točke je šum) |
| Doseženih dob v povprečni partiji | vsaj 4 |
| Čas simulacije ene igre | izmeri in zapiši |

- V brskalniku ena partija do konca (z ×4), konzola brez napak, 375×812 in 1280×800.

## Na koncu
`games/lane-wars/README.md` z zemljevidom modulov (`node tools/module-map.mjs lane-wars`), `CLAUDE.md` (vrstica za novo orodje), dnevnik v `NACRT.md`, stanja, `PROGRESS.md`, commit brez pusha.
Preveri, ali prompt 03 še drži, in ga po potrebi popravi. Uporabniku povej, kaj lahko preizkusi.
