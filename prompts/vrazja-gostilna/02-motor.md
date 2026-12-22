# Vražja gostilna 02 — motor in plošča za 2–8 igralcev

> **Stanje:** ✅ narejeno 22. 12. 2026, commit `dffabc2`.
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/vrazja-gostilna/NACRT.md in v celoti izvedi prompts/vrazja-gostilna/02-motor.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Pravila«, »Arhitektura«, »Dnevnik sprememb«), nato celotno `prototypes/vrazja-gostilna/`
(manj kot 1.000 vrstic). Od tam prenesi, kar je dobro; prototip ostane nespremenjen za primerjavo.

## Cilj

Igra na novo v `games/vrazja-gostilna/`: solo partija z 1–7 boti, s pravili za 2–8 igralcev in brez predpostavke, da je človek
igralec 0. Na tej osnovi faze 03–05 dodajo mrežo, ne da bi spreminjale pravila.

## Obseg

### 1. Motor (`engine/`, čista logika)
- Prenesi `board.js`, `game.js`, `bots.js`, `tray.js`, `skill.js`. Oblika `act(s, akcija) → { state, events }` ostane.
- **2–8 igralcev.** V prototipu je na 4 vezano: `PRIZES` (4 vrednosti), `STYLE[id]` v botih, `COLORS` in zamiki vrčkov na polju,
  imena, začetni razpored na pladnju, točke `callPoints` (3/2/1). Nagrade naj bodo tabela po številu igralcev; 1. mesto mora biti
  vedno vredno več kot moč zadnjega. Značaj bota je podatek igralca (`p.bot = { style, skill }`), ne njegov indeks.
- **Selitev ključa** zahteva razdaljo ≥ 4 od vseh; pri 8 igralcih je pogosto ni. Izberi polje z največjo najmanjšo razdaljo (med
  najboljšimi tremi naključno), da ni ključa tik pred enim igralcem.
- Stanje mora biti čist JSON (brez `Map`, funkcij in `Infinity`), ker ga bo host pošiljal in ga prevzel nov host.
- **Ravnovesje.** Odprto iz faze 01: malo menjav vodstva (0,6), 40 % izenačenj po ključih, boti skoraj vedno prestavijo ključ. S
  simulacijo primerjaj 6, 7 in 8 krogov ter **končni nagradi** (npr. ključ za največ dobljenih mini iger in za največ prehojenih
  polj, razglasi ju vrag). Izberi po številkah in zapiši v dnevnik načrta.

### 2. Okvir mini iger (`mini/`)
- Vsaka izvozi `{ id, kind, title, how, show, run(ctx) → točke }`; `kind` je `'vzporedna'` (zdravje, pivo) ali `'skupna'` (pladenj).
- `ctx` dobi `players`, **`me`** (indeks lastnega igralca ali −1), `seed`, `sound`. V prototipu je človek trdo vpisan kot `[0]`
  (`w.mugs[0]`, `live.times[0]`, `y[0]`), naključje pa je `Math.random`. Vse vsebine (vzkliki, hitrost pipe, začetni položaji) naj
  pridejo iz `seed`, da so v fazi 04 za vse enake. Tuji vrčki pri točenju: pri 8 igralcih manjši, v dveh vrstah.

### 3. Prikaz
- Plošča ostane 2D v SVG (O2). Izboljšaj: globina mize in sveč, jasnejša smer poti, posebna podoba kleti in mostu, več vrčkov na
  istem polju (do 8) brez prekrivanja črk, poudarjen ključ. Brez AI slik; te pridejo v fazi 08.
- Hub: `<body class="mg">`, `hub.init({ gameId })`, `ui.header`, meni (Solo z izbiro 2–8 za mizo, Vaja mini iger, Pravila), igralčevo
  ime in avatar prek `ui.who`. Gost in offline delujeta.
- Predvajanje dogodkov naj bo ločen modul (`view/play.js`) s trajanji v eni tabeli (`engine/tempo.js`); host jih v fazi 03 rabi za
  tempo botov. Med potezami botov lahko igralec s tapom pospeši.
- `README.md` igre z zemljevidom modulov.

### 4. Register
- `games.json`: vnos `"status": "soon"`, 1–8 igralcev, `realtime`, oznake `party`, `druzabna`, brez `quests` (test jih pri »soon«
  zavrne). Opis naslovne slike dodaj v `games/hub/art/art.config.js` (sicer test pade); slike še ne naročaj.
- V `shared/themes.js` igre **še ne** dodaj: test zahteva, da ima temo le objavljena igra s sliko. Barve ostanejo v `game.css`.

## Ne spada sem
Sobe in mreža (03, 04), TV (05), nove mini igre (06), trgovina in nova pravila (07), `reportGame`, XP, lestvice in dosežki (08).

## Kenney asseti
Prenesi zvoke iz prototipa (Casino Audio, Impact Sounds, Music Jingles; zipi so že v `D:/Git/Brainstorm/kenney/`), dopolni `CREDITS.md`.

## Preverjanje
- Testi v `tests/vrazja-gostilna.js`, vključeni v `tests/tests.js`: vse iz prototipa in partije z 2, 3, 5 in 8 igralci; stanje preživi
  `JSON.parse(JSON.stringify(s))` in da isti nadaljnji potek; človek na sedežu 3 dobi pravi rezultat v vseh treh mini igrah.
- `node tools/vrazja-gostilna-sim.mjs --n 500 --igralcev 2,4,6,8`. Cilji pri 4: menjav vodstva ≥ 1,0, izenačeno po ključih ≤ 30 %,
  razlika ≤ 1 v ≥ 70 %, noben sedež nad 32 % zmag pri enakih botih, ključ ≤ 50 % vseh sprememb plošče. Kar ni doseženo, zapiši s številkami.
- Izpiši oceno trajanja partije pri 4 in 8 igralcih iz `tempo.js`. Če je pri 8 nad 18 minut, predlagaj krajšo partijo.
- Brskalnik: solo z 1, 3 in 7 boti do konca; 375×812, 812×375, 1280×800; `?gost=1` in `?offline=1`; konzola brez napak.
