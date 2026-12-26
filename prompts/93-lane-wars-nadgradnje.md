# Prompt za AI agenta: Lane wars — kovačnica, rudnik in tehnološko drevo (3. del od 8)

> **Stanje:** 🔁 nadomeščeno 26. 12. 2026 — **ne izvajaj**; del A je v fazi 04, del B je gradivo za fazo 08 [načrta](lane-wars/NACRT.md). Kjer se razlikujeta, velja načrt (popravki: »Gradivo za poznejše faze«).

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/93-lane-wars-nadgradnje.md in ga v celoti izvedi.«**
>
> Ozadje: serija Lane wars, načrt v [`prompts/lane-wars/NACRT.md`](lane-wars/NACRT.md). Ta del prinese največ
> globine: **odločitve med igro** (enote zdaj ali naložba v ekonomijo in nadgradnje?) in **trajen napredek** med igrami.

---

## Najprej
- Preberi `prompts/lane-wars/NACRT.md` (zlasti »Enaki pogoji«), `games/lane-wars/README.md`, sekcijo v `PROGRESS.md`
  in »Spoznanja iz 2. dela« spodaj. Razlike med kodo in promptom zapiši v dnevnik `NACRT.md`.

## A. Med igro (velja v vseh načinih, tudi v dnevnem izzivu in poznejšem 1v1)
- **Kovačnica:** za vsak razred (`pehota`, `strelec`, `oklep`) 3 stopnje, vsaka npr. +8 % HP in +8 % škode za ta
  razred. Cena raste s stopnjo; stopnje ostanejo ob prehodu v novo dobo (ali se delno prenesejo — odloči z balansom,
  zapiši v `README.md`). Ukaz `smith(cls)`, gumbi v vrstici (na telefonu v razširljivem meniju).
- **Rudnik:** 3 stopnje, vsaka poveča pasivni dohodek. Povračilo naložbe npr. ~90 s; zgodnja naložba mora biti
  tvegana (manj enot na stezi). Ukaz `mine`. Rudnik je del baze (izris v `sprites.js`).
- Oboje se preveri v `commands.js` (zlato, največja stopnja) in deluje skozi `mods` ali neposredno v stanju strani,
  kakor je čisteje; vse številke v `balance.js`.
- **AI** se nauči oboje: ekonomist zgodaj vlaga v rudnik, agresiven v kovačnico za svoj glavni razred, Težko pa
  nadgradi razred, ki protiukrepa igralčevi vojski. AI proti AI mora pokazati, da so nadgradnje vredne, a ne obvezne
  (zmaga brez rudnika je mogoča).

## B. Zunaj igre: tehnološko drevo (samo kampanja in igra proti AI)
- **Valuta Znanje 📜:** za zvezdice v kampanji (prvič osvojene) in za zmage proti AI (malo, z dnevno omejitvijo, da se
  ne izplača »farmati« na Lahko). Ni menjave s kovanci huba ne v eno ne v drugo smer.
- **Drevo s 3 vejami** (~15–18 vozlišč, vsaka veja 5–6): **Vojska** (npr. cenejša elitna enota, hitrejša proizvodnja),
  **Ekonomija** (začetno zlato, cenejši rudnik, več zlata za uboje), **Obramba** (+HP baze, cenejše 3. mesto za stolp,
  krajši odmor sposobnosti). Učinki so majhni (3–10 %), vsak je `mod`. Nekaj vozlišč je izbira A ali B (ne oboje).
- **Ponastavitev drevesa** brezplačna (vrne vse Znanje), da igralec lahko preizkuša.
- Uporaba: kampanja in igra proti AI (nastavitev **»Brez drevesa«**). **Ne velja** v dnevnem izzivu (enaki pogoji za
  lestvico) in ne v 1v1 (95).
- Kampanja: bitke, ki so z drevesom prelahke, ostanejo zmagljive tudi brez njega; zvezdica za težko bitko naj zahteva
  nekaj drevesa ali dobro igro. Preveri z avtopilotom: brez drevesa / s polovico / s polnim drevesom.
- Napredek (Znanje, kupljena vozlišča) online prek `cloud.js` / `shared/progress.js`.

## UI
- Kovačnica in rudnik v vrstici med igro (bližnjice npr. **Z/X/C** za kovačnico, **M** za rudnik), na telefonu
  razširljiv »🔨« meni z gumbi ≥ 48 px. Stopnja je vidna na gumbu.
- Drevo: ločen zaslon iz menija in iz zemljevida kampanje; vozlišča z ikono, ceno, učinkom v enem stavku in stanjem.
  Na telefonu navpično.

## Hub
- **Dosežki (3–4):** `kovac` (vse stopnje kovačnice v eni igri), `rudar` (zmagaj z rudnikom na 3. stopnji pred 5. min),
  `ucenjak` (celo drevo), `brez-rudnika` (zmagaj na Težko brez rudnika).
- Naloga: »Nadgradi kovačnico v Lane wars«.

## Testi
- Kovačnica in rudnik: učinki, cene, največja stopnja, neveljavni ukazi, determinizem.
- Drevo: izračun `mods` iz izbranih vozlišč, izbira A/B, ponastavitev, Znanje (dnevna omejitev, prvič osvojene zvezdice).
- Drevo **ne** vpliva na dnevni izziv (test).
- AI proti AI: z nadgradnjami proti brez → razmerje v pričakovanih mejah; zapiši v `PROGRESS.md`.

## Kenney
Kenney: ne, ker gre za mehaniko in UI (ikone so emoji/SVG). Zvoki nadgradenj so WebAudio; boljši zvoki v 97.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija »Lane wars«). Pravila repoja (`CLAUDE.md`) veljajo v celoti.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni.
4. Odigraj igro proti AI z rudnikom in kovačnico, eno bitko kampanje z drevesom in brez, dnevni izziv (drevo ne velja).
5. Napredek drevesa ostane po osvežitvi in v offline načinu (`?offline=1`).
6. Izgled na **telefonu (375×812)** in **namizju**: posnetki (vrstica z meniji, drevo), preglej in popravi.
7. Posodobi `PROGRESS.md`, `games/lane-wars/README.md` (ekonomija, drevo), `games.json`, korenski `README.md` in
   **stanje prompta**: vrstica na vrhu → ✅ s commitom, `prompts/README.md` in »Kaj lahko poženem zdaj«, tabela in
   dnevnik v `prompts/lane-wars/NACRT.md`, oznaka pri točki 3 v `PREDLOGI-IGER.md`.
8. V `prompts/94-lane-wars-ljudstva.md` dopiši **»Spoznanja iz 3. dela«** (ukazi `smith`/`mine`, oblika drevesa, `mods`, balans).
9. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako delujejo nadgradnje, meritve balansa in kaj ni bilo preverjeno.

---

## Spoznanja iz 2. dela
_(dopiše prompt 92 po izvedbi)_
