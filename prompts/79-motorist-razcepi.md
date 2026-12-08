# Prompt za AI agenta: Motorist — razcepi poti (A / B / C) in nove proge

> **Stanje:** ⬜ čaka — predpogoj: 32 ✅, 33 ✅, 55 ✅ in **popravek nagiba nazaj po spustu plina** (ločena seja,
> 8. 12. 2026; preveri v `PROGRESS.md`/`git log`, da je commitan, preden začneš). Točka 6 (Motorist, »razcepi poti«) v `PREDLOGI-IGER.md`.

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/79-motorist-razcepi.md in ga v celoti izvedi.«**
>
> Ozadje: uporabnik (8. 12. 2026) želi nove proge za Motorista, predvsem take, kjer se pot **razcepi** in
> izbereš pot A ali B (ali celo C). Ker se je tik pred tem spremenila fizika krmiljenja (nagib nazaj tudi brez
> plina), morajo vse nove proge, medalje in botove vožnje nastati **na novi fiziki**.
>
> Stanje zdaj (preveri, ne zaupaj slepo): 20 uradnih prog v 4 sklopih (`tools/motorist-tracks.mjs`, `def(...)`
> z `Builder` iz `games/motorist/builder.js`), JSON v `games/motorist/tracks/`. Teren je seznam delov z
> naraščajočim x; `groundY` vzame najvišja tla pod dano višino, `start`/kontrolne točke imajo lahko `y`.
> Deli se v x prekrivajo samo kot **stropi** (`roof`, npr. 16, 18, 19), **pravih razcepov ni**. Bot
> (`autopilot.js`, `pilot(track, hints)`) izbira namige **samo po x** (`h.x0 ≤ x ≤ h.x1`), zato dve poti na istem
> x zanj zdaj nista ločljivi. Medalje izhajajo iz botovega časa (`dev`, `medalsFromDev`), `route` je posnetek vnosov.

---

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija »Motorist: razcepi«: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

## Najprej preberi
1. `CLAUDE.md`, `games/motorist/README.md`, `shared/README.md`.
2. `games/motorist/track.js` (format, validator, `groundY`, `partsOf`), `builder.js`, `physics.js`, `autopilot.js`,
   `search.js`, `gen-verify.js`, `generate.js`, `view.js`/`scenery.js` (izris več nivojev), `ghost.js`, `editor.js`.
3. `tools/motorist-tracks.mjs` (definicije, iskanje vožnje, zapis JSON, kazala in SQL), `supabase/games/motorist.sql`.
4. `cups.js` (pokali seštevajo `dev` prog), `shared/achievements.js` (katalog dosežkov, `motorist:*`).
5. Proge 16, 18, 19 (kako so narejeni stropi in `start`/`cp` z `y`).

## Kaj zgraditi

### 1. Razcep v formatu in graditelju
- Razcep = odsek, kjer se teren loči v **2–3 vzporedne poti na različnih višinah** in se za njimi spet združi
  (ali pa ena pot pade nazaj na drugo). Poti so navadni deli terena; dodaj **neobvezen opis razcepa** v JSON,
  npr. `forks: [{ x0, x1, routes: [{ id: 'A', name: 'Zgoraj', y0 }, …] }]`, ki ga uporabljajo bot, izris in
  statistika. Stare proge brez `forks` morajo delovati nespremenjeno (validator, testi, ghosti, `route`).
- `Builder`: API za razcep, npr. `b.fork({ A: b => …, B: b => …, C?: b => … }, { join: 'flat' })`, ki zgradi
  poti z istim začetnim x, poskrbi za ločen vstop (rampa navzgor / spust / skok) in **jasno združitev**
  (brez lukenj, v katere bi padel, in brez stropov, ob katere bi se zaletel na združitvi).
- Validator: poti razcepa se ne smejo sekati tako, da bi motor obtičal (preverjen minimalni razmik med nivoji,
  npr. višina voznika + rezerva), vsaka pot mora imeti vstop in izhod, kontrolne točke niso sredi razcepa
  (ali imajo `y` in `route`).
- Pravilo oblikovanja: poti morajo biti **različne po značaju in vredne izbire**, npr. A = hitra, a tvegana
  (ozke police, skok), B = počasnejša in varna, C = skrita bližnjica ali dolg obvoz z gugalnico. Razlika v času
  med najhitrejšo in najvarnejšo potjo naj bo vidna (~2–6 s), da izbira res nekaj pomeni.

### 2. Bot, iskanje in medalje
- Namigi (`hints`) dobijo neobvezno polje `route` ali `y0/y1`, da bot loči poti na istem x. `pilot` naj izbere
  namig po x **in** po trenutni višini/poti.
- `tools/motorist-tracks.mjs`: za vsako progo z razcepi poišči vožnjo **po vsaki poti posebej**, zapiši čas
  najhitrejše (`dev` → medalje) in v JSON `forks[].routes[].dev` (čas bota po tej poti), da se vidi, koliko je
  vsaka pot vredna. Vsaka pot mora biti prevozna brez padca (tudi v malo slabši fiziki, kot v `gen-verify.js`).
- Ker je fizika nova (popravek nagiba): poženi `node tools/motorist-tracks.mjs --check` za **vse** obstoječe proge.
  Če katera ni več prevozna ali se `dev` bistveno spremeni, ponovno poišči vožnjo in posodobi medalje, JSON, kazalo
  in SQL. V `PROGRESS.md` zapiši tabelo »stari dev → novi dev« za proge, ki so se spremenile. Pokale (`cups.js`)
  preveri, ker seštevajo `dev`.

### 3. Nove proge
- **Nov sklop 5 »Razcepi«** (ime po presoji, ločeno od obstoječih, da se stare medalje in rekordi ne podrejo):
  **6–8 novih prog**, vsaka z vsaj enim razcepom, vsaj dve s **tremi potmi (A/B/C)**, ena z dvema zaporednima
  razcepoma. Mešaj teme (vseh 6) in težavnosti (začni z lažjo, konča s težko). Imena in opisi v slovenščini.
- Odklepanje sklopa po obstoječem vzorcu (npr. po medaljah v sklopu 2 ali 3); preveri, kako se odklepajo sklopi zdaj.
- Po želji 1–2 razcepa dodaj v **dnevno progo** ali **generator** (`generate.js` kot nov odsek s težavnostjo), samo
  če to ne poruši determinizma dnevne proge (dnevna mora za isti datum ostati enaka — po potrebi nova verzija
  generatorja z novim semenom samo od jutri naprej).

### 4. Prikaz in igralnost
- Izris: obe/vse tri poti morata biti vidni in berljivi (globina, senca pod zgornjo potjo, kamera dovolj oddaljena
  ali se ob razcepu rahlo oddalji). Pred razcepom **tabla/smerokaz** (A ↑ / B → / C ↓) iz obstoječe scenografije.
- Med vožnjo kratek napis ob izbiri poti (npr. »Pot A«) in na koncu v povzetku, katero pot si izbral.
- Ghost in posnetek delujeta tudi, ko ghost izbere drugo pot.
- Lestvica proge ostane ena (najhitrejši čas, ne glede na pot). Na koncu vožnje pokaži primerjavo
  »Tvoj čas po poti B · bot po A 38,2 s · po B 41,0 s«.

### 5. Urejevalnik in dosežki
- Urejevalnik (`editor.js`): vsaj **prikaz** in urejanje prog z razcepi (preveri, kako urejevalnik zdaj obravnava
  več delov terena na istem x); če ima smisel, gumb za vstavljanje razcepa (2 ali 3 poti) iz predloge. Skupnostne proge z razcepi
  morajo iti skozi isti validator.
- Dosežki v `shared/achievements.js` (kategorija npr. `razcepi`): »Vsaka pot« (na eni progi prevozi vse poti),
  »Raziskovalec« (vse poti na vseh progah sklopa 5), »Bližnjica« (zlato po poti C), po presoji še 1–2. Igra jih
  bere iz kataloga (`achievements.gameAch('motorist')`), napredek (prevožene poti) gre v `game_saves` prek
  `cloud.js`, ne samo lokalno.

## Kenney asseti
Kenney: neobvezno. Za table in smerokaze pri razcepih bi lahko prav prišel
[Kenney Racing Kit](https://kenney.nl/assets/racing-kit) (`kenney_racing-kit.zip`, že v `D:/Git/Brainstorm/kenney/`)
ali [Survival Kit](https://kenney.nl/assets/survival-kit) (`kenney_survival-kit.zip`, tudi že tam) — preveri, ali
paket sploh vsebuje uporabne table; vsebine, ki je nisi videl, ne navajaj kot dejstvo. Rešitev brez njih: tabla iz
obstoječe scenografije (`scenery.js`) s puščicami, narisanimi v kodi. Uporabljene datoteke + vir v `CREDITS.md`.

## Testi (`tests/tests.js` in obstoječi testi Motorista)
- Validator: veljaven razcep z 2 in 3 potmi, sekajoče se poti (napaka), premajhen razmik (napaka), razcep brez izhoda.
- `groundY`/izbira poti: na istem x z različno višino motorja vrne pravo pot.
- Bot: namig z `route` se uporabi samo na pravi poti; stare proge brez `forks` dajo isti `route` kot prej (golden).
- Determinizem dnevne proge za pretekle datume (nespremenjena).
- Katalog dosežkov: novi ključi obstajajo, test skladnosti `unlock(...)` s katalogom gre skozi.

## Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124).
2. `node tests/run-node.mjs`, `tests.html`, `node tools/motorist-tracks.mjs --check` (vse proge prevozne).
3. Vsako novo progo prevozi sam v brskalniku **po vsaki poti** (namizje, tipkovnica) in vsaj dve na telefonu
   (375×812, dotik). Posnemi zaslon vsakega razcepa in ga sam preglej (berljivost, kamera, table).
4. Konzola brez napak v igri in urejevalniku; ghost po drugi poti; pokal, ki vsebuje spremenjeno progo.
5. SQL (`supabase/games/motorist.sql`) poženi na Supabaseu prek MCP, nato `get_advisors`.
6. Posodobi `games/motorist/README.md` (format `forks`, Builder, nova proga), `README.md`, `PROGRESS.md` in stanje
   prompta (vrh prompta → ✅ s commitom, `prompts/README.md` tabela in »Kaj lahko poženem zdaj«, oznaka »razcepi poti« pri
   točki 6 v `PREDLOGI-IGER.md` → ✅).
7. **Commit** na `main` z opisnim sporočilom v slovenščini. Ne pushaj.

V končnem odgovoru kratko povzemi: nove proge (ime, sklop, poti in čas bota po vsaki poti), katere stare proge so
dobile nove medalje zaradi spremenjene fizike, kaj (če kaj) moram narediti v Supabaseu in kaj ni bilo preverjeno.
