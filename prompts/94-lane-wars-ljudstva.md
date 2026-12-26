# Prompt za AI agenta: Lane wars — ljudstva (4. del od 8)

> **Stanje:** 🔁 nadomeščeno 26. 12. 2026 — **ne izvajaj**; gradivo za fazo 06 [načrta](lane-wars/NACRT.md). Kjer se razlikujeta, velja načrt (popravki: »Gradivo za poznejše faze«).

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/94-lane-wars-ljudstva.md in ga v celoti izvedi.«**
>
> Ozadje: serija Lane wars, načrt v [`prompts/lane-wars/NACRT.md`](lane-wars/NACRT.md). Do zdaj imata obe strani
> isti nabor enot. Ta del doda **3 ljudstva** z različnim slogom igre, da se partije med seboj ločijo in ima izbira
> pred igro pomen. 26 je pripravil `side.faction = null` in enote kot podatke.

---

## Najprej
- Preberi `prompts/lane-wars/NACRT.md`, `games/lane-wars/README.md`, sekcijo v `PROGRESS.md` in razdelke »Spoznanja«
  spodaj. Preveri, kateri od 92 in 93 sta narejena: kampanjo in drevo vključi le, če obstajata (sicer to zapiši
  v dnevnik `NACRT.md` in v prompt, ki ju bo naredil).

## Ljudstva
Imena, opisi in videz so naši (spodaj je predlog, lahko ga izboljšaš, a ostani izviren):

| Ljudstvo | Slog | Pasivni bonus (predlog) |
|---|---|---|
| **Gorjani** ⛰️ | počasni in trdni, obramba | +15 % HP baze, stolpi 10 % cenejši, oklep +5 % HP; enote 5 % počasnejše |
| **Brodarji** ⛵ | strelci in sposobnosti | strelci +10 % dosega, posebna sposobnost 20 % krajši odmor; pehota 5 % šibkejša |
| **Stepnjaki** 🐎 | hitri napad, ekonomija ubojev | enote 10 % hitrejše, +15 % zlata za uboje; baza −10 % HP |

- **Unikatna enota na dobo:** vsako ljudstvo v vsaki dobi zamenja **eno** od 4 enot s svojo (isti razred ali
  drugačen, z eno posebnostjo, npr. Gorjani — »ščitonoša«, ki ščiti enoto za sabo; Brodarji — »harpunar«, ki potegne
  nasprotnika naprej; Stepnjaki — »jezdec«, ki ob prvem udarcu naredi dvojno škodo). Skupaj 15 unikatnih enot.
  Posebnosti so splošni mehanizmi v simulaciji (podatki v `balance.js`), ne koda za vsako enoto posebej.
- **Barva in videz:** vsako ljudstvo ima svojo barvo poudarka in en okrasni motiv na bazi in enotah (`sprites.js`);
  barva strani (igralec / nasprotnik) ostane berljiva.
- **Osnovni nabor** (`faction = null`) ostane kot »Brez ljudstva« za prosto igro, privzeto pa igralec izbere ljudstvo.

## Kje se uporabljajo
- **Proti AI:** izbira ljudstva za oba (ali naključno). AI zna igrati vsa tri (uteži po ljudstvu).
- **Dnevni izziv:** seed določi ljudstvo AI-ja (in igralčevo ali prosto izbiro — odloči in zapiši v `README.md`;
  lestvica mora biti poštena: če je izbira prosta, so vse enako dobre po matriki spodaj).
- **Kampanja (če obstaja):** vsako poglavje ima nasprotnika iz enega ljudstva; igralec ljudstvo izbere ob začetku
  kampanje ali pred vsako bitko. Unikatne enote se odklepajo s poglavji (napredek online).
- **Drevo (če obstaja):** največ eno vozlišče na ljudstvo, ki okrepi njegov slog.

## Balans: matrika AI proti AI
- `tools/lane-wars-tune.mjs --factions`: vsak par ljudstev (tudi zrcalni) 100 iger Srednje proti Srednje, s
  zamenjavo strani. Cilj: vsak par **45–55 %**, nobeno ljudstvo nad 53 % skupaj. Tabelo zapiši v `PROGRESS.md` in
  `README.md`. Popravljaj številke v `balance.js`, ne posebnih pravil v kodi.
- Preveri tudi »Brez ljudstva« proti vsakemu (naj bo blizu, a ljudstva rahlo zanimivejša, ne močnejša).

## UI
- Izbira ljudstva: kartice z imenom, sloganom v enem stavku, 3 prednostmi/slabostmi in sličicami unikatnih enot.
- Med igro: ime in ikona ljudstva nasprotnika, unikatne enote v vrstici označene.
- Info enote (dolg pritisk / hover) pokaže posebnost.

## Hub
- **Dosežki (3–4):** `gorjani-zmaga`, `brodarji-zmaga`, `stepnjaki-zmaga` (zmagaj na Težko z vsakim) ali en
  `vsa-ljudstva`, plus `unikat` (zmagaj, ko unikatna enota ubije elitno enoto).
- `hub.reportEvent('lane-wars:faction', id)` ob zmagi.

## Testi
- Bonusi ljudstev skozi `mods`, posebnosti unikatnih enot (ščit, potegni, dvojni udarec …), determinizem s tremi ljudstvi.
- Matrika (kratka različica v testih, dolga v orodju) — dolgi test v `SLOW`.

## Kenney
Kenney: ne, ker so enote proceduralne. AI ilustracije ljudstev (portret za kartico izbire) so v 97.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija »Lane wars«). Pravila repoja (`CLAUDE.md`) veljajo v celoti.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni.
4. Odigraj igro z vsakim ljudstvom proti AI (z `?debug=1` hitrost ×4), dnevni izziv in bitko kampanje (če obstaja).
5. Izgled na **telefonu (375×812)** in **namizju**: posnetki (izbira ljudstva, bitka z dvema različnima ljudstvoma), preglej in popravi.
6. Posodobi `PROGRESS.md`, `games/lane-wars/README.md` (ljudstva, matrika), `games.json`, korenski `README.md` in
   **stanje prompta**: vrstica na vrhu → ✅ s commitom, `prompts/README.md` in »Kaj lahko poženem zdaj«, tabela in
   dnevnik v `prompts/lane-wars/NACRT.md`, oznaka pri točki 3 v `PREDLOGI-IGER.md`.
7. V `prompts/95-lane-wars-dvoboj.md` dopiši **»Spoznanja iz 4. dela«** (kako je izbira ljudstva v stanju, balans).
8. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, matrika zmag in kaj ni bilo preverjeno.

---

## Spoznanja iz prejšnjih delov
_(26 doda sklic na »Spoznanja iz 1. dela« v 92; 93 dopiše »Spoznanja iz 3. dela«)_
