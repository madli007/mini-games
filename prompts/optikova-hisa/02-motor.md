# Optikova hiša 02 — motor ugank in ogrodje igre

> **Stanje:** ✅ izvedeno 22. 12. 2026 (commit `12d44a7`). Odstopanja in meritve: dnevnik v [`NACRT.md`](NACRT.md).
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/optikova-hisa/NACRT.md in v celoti izvedi prompts/optikova-hisa/02-motor.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Pravila ugank«, »Prikaz«, »Arhitektura«, »Dnevnik sprememb«), nato celotno
`prototypes/optikova-hisa/` (približno 1.700 vrstic). Prenesi, kar je dobro; prototip ostane nespremenjen za primerjavo.

## Cilj

Igra na novo v `games/optikova-hisa/`, kjer je soba **podatek**: nova soba pomeni eno datoteko z ugankami in eno s postavitvijo, brez
sprememb motorja. Dokaz je **preizkusna soba** s tremi ugankami iz prototipa, ki teče na novem motorju.

## Obseg

### 1. Motor (`engine/`, čista logika)
V prototipu so uganke vpisane v `applyAction` (`pull`, `setTime`, `key` …). Zamenjaj jih s splošnimi ključavnicami:

| `lock.type` | Vrednost | Primer |
|---|---|---|
| `wheels` | `n` koles, vsako z `m` legami | črke na predalu, ura (eno kolo s 144 legami) |
| `switches` | podmnožica `n` stikal | stikala, izbrani predali |
| `order` | zaporedje `k` od `n` tipk | sef |
| `place` | predmeti na mesta, mesto je lahko prazno | igrače, obročki na mizi |

```js
// rooms/<id>.js
export default { id, name, lenses: ['toplota', 'uv'], vary(seed) → data, items: [...], exit: { needs: [...] },
  puzzles: [{ id, needs: [], uses: ['toplota', 'uv'], lock, gives: ['kljuka'],
    clues: [{ id, lenses: ['toplota'], ok: (vrednost, data) => bool, from: 'start' | <id uganke> }],
    hints: (data, state) => [kam poglej, kako je povezano, rešitev] }] };
```

- `makeState(room, seed)`, `applyAction(room, state, action) → { state, events }`. Dejanja so splošna: `set` (ključavnica, del, premik `d` ali
  vrednost), `try`, `take`, `use`, `hint`, `exit`. Pri `order` se poskus sproži sam ob zadnji tipki. Čas pride kot `at`: **ms od začetka
  sobe**, ne ura naprave (v fazi 05 ga mora prevzeti nov host).
- `open(room, state)` vrne **vse** trenutno rešljive uganke (v prototipu je bila vedno ena, `stage`). Namig igralec zahteva za določeno
  odprto uganko; če je odprtih več, izbere, za katero.
- **Reševalnik je splošen:** `candidates(room, id, data, lenses)` gre čez vse vrednosti ključavnice in obdrži tiste, ki ustrezajo vsem
  namigom, dosegljivim s podanimi lečami. `solve(room, seed)` vrne dejanja od začetka do izhoda. Posebne kode za uganko ni.
- **Dve pravili iz dnevnika faze 01** naj motor zagotovi, ne vsaka soba posebej:
  1. Poskus ne razkrije podatka leče. Dogodek `wrong` pove samo »narobe«, nikoli kateri del je pravi. Zvonec v sefu se oglasi šele po
     celi šifri.
  2. Namig se ne vidi pred časom. `visible(room, state, lens)` vrne namige, ki so ta trenutek na voljo (polje `from`); prikaz izriše samo te.
- Pravila za vsako ključavnico: vsaj 100 možnih vrednosti, premor 5 s po treh napakah.
- `engine/rng.js`: ponovno izvozi PRNG iz `games/arkana/engine/rng.js`, kot prototip.

### 2. Prikaz (`view/`, `ui/`)
- Prenesi leče s senčilnikom in prehodom, kamero, pogled od blizu, beležko, zvok in risbe živali. Ohrani uglašene vrednosti (prehod 290 ms,
  meje nagiba, velikosti v pogledu od blizu).
- `view/scene.js` prototipa razdeli: `view/kit.js` (stena, tla, omara, predal, slika, vrata, napis; vsak s podobo za vse leče),
  `view/locks/` (prikaz in upravljanje za vsako vrsto ključavnice) ter `view/rooms/<id>.js` (postavitev sobe). Vsaka soba ima svojo barvno paleto.
- Med menjavo sob sprosti geometrije, teksture in render targete. Preveri z `renderer.info.memory` po petih menjavah.
- Leče, ki jih igralec še nima, so v izbirniku prazna mesta brez imena.

### 3. Zasloni in shranjevanje
- `<body class="mg">`, `hub.init({ gameId })`, `ui.header`; začetni zaslon z gumbom »Nadaljuj«, seznamom sob (zvezdice, zaklenjene sobe), pravili
  in nastavitvami (zvok, manj gibanja). Prava podoba kampanje pride v fazi 03. Konec sobe: čas, namigi, zvezdice, »Naprej«.
- `cloud.js` prek `cloudSync` (vzorec `games/skoki/cloud.js`), dva slota: `napredek` (rešene sobe, zvezdice, najmanj namigov, prostor za
  drobce in konce; združi po sobah, boljši rezultat ostane) in `soba` (soba v teku: id, seme, stanje, porabljen čas; `M.newer`).
- **Sprememba načrta:** soba v teku gre tudi na strežnik, da jo nadaljuješ na drugi napravi. Beležka ostane na napravi, ker so v njej slike; ob
  nadaljevanju drugje igra to pove z enim stavkom. Zaključena soba pusti nagrobnik z večjim `rev`.
- Stanje ima `v`. Nepoznana različica ali pokvarjen zapis začne sobo znova, brez napake.

### 4. Register
- `games.json`: `"status": "soon"`, 1–4 igralci, `realtime`, oznake `miselna`, `co-op`, `kampanja`, brez `quests`. Opis naslovne slike dodaj v
  `games/hub/art/art.config.js` (sicer test pade); slike ne naročaj. V `shared/themes.js` igre še ne dodaj.
- `README.md` igre: zemljevid modulov in navodilo »Kako dodaš sobo«. Vrstica v glavnem `README.md`.

## Ne spada sem
Sobe kampanje in zgodba (03, 04), co-op (05), dve leči hkrati in ohlajanje (06), dnevna soba (09), `reportGame`, XP, dosežki, lestvice (10).

## Kenney asseti
Prenesi OGG iz prototipa. Novih ne dodajaj. `CREDITS.md` dopolni s potjo v `games/`.

## Preverjanje
- Testi v `tests/optikova-hisa.js`, vključeni v `tests/tests.js`. Za **vsako sobo v registru** in 200 semen: vsi namigi → ena rešitev; brez katerekoli
  leče iz `uses` → več kot ena; `solve` pride do izhoda. Celota do 3 s; če traja dlje, zmanjšaj število semen in to zapiši.
- Še: `wrong` je enak za vse napačne vrednosti, namig pred časom ni viden, stanje preživi JSON, združevanje napredka z dveh naprav, `engine/` in
  `rooms/` brez DOM, časa in `Math.random`.
- Preizkusna soba (`?soba=preizkus`) za seme `optik-1` ima enake rešitve kot prototip.
- Brskalnik: preizkusna soba do konca z dotikom (375×812) ter z miško in s tipkovnico (1280×800); osvežitev sredi uganke; drug profil brskalnika kot
  druga naprava (če Supabase ni dosegljiv, zapiši v »Ni preverjeno«); `?gost=1` in `?offline=1`; konzola brez napak.
- Poženi samo teste te igre in register (`games.json`), ne celotnega nabora.
