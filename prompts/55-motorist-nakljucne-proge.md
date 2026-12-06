# Prompt za AI agenta: Motorist — generator naključnih prog

> **Stanje:** ✅ narejeno (6. 12. 2026, commit `9d2a12b`)

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/55-motorist-nakljucne-proge.md in ga v celoti izvedi.«**
>
> Ozadje: Motorist (`games/motorist/`) ima urejevalnik in dnevno progo. Dnevna proga že nastane iz semena
> (`daily.js` → `buildFromSeed`, odseki `PARTS`), semena pa vnaprej preveri bot v Node. Ta prompt doda izbiro za igralca:
> s klikom dobi novo progo, jo takoj vozi, shrani v urejevalnik, deli ali objavi.
> Zgled je generator Hrčkove krogle (`games/krogla/README.md` → »Naključne proge«, prompt 30).
>
> **Dnevna proga, uradne proge, fizika, medalje, ghosti in lestvice ostanejo enaki.** `buildFromSeed` mora za vsa semena iz
> `tracks/daily.json` dati isto progo kot zdaj (`trackSum`). Če koda pravi drugače kot ta prompt, velja koda.

---

## 1. Generator (`games/motorist/generate.js`, brez DOM-a)

- `generateTrack(opts) → { T, hints, seed }`. Isto seme in iste nastavitve dajo isto progo na vsaki napravi.
- Za gradnjo uporabi `Builder`. Odseke lahko vzameš iz `PARTS`, vendar dnevnih odsekov in njihovih mer ne spreminjaj.
- Novi, težji odseki (za zgled glej proge 11–20): visoke stopnice, jame z brvmi ali sodi, strehe, previsi, dolgi skoki,
  zaporedje gugalnic, led s klancem, trakovi v nasprotno smer.
- Vsak odsek ima težavnost 1–5, dolžino in teme, v katerih se pojavi.
- Pravila sestave: začne se lažje; isti odsek ne pride dvakrat zapored; med dvema težkima je ravnina za zalet; kontrolna točka je
  pred težkim odsekom, na ravnih tleh; najtežji del je v zadnji tretjini.
- Proga mora prestati `validateTrack`, `check` in `sanitizeTrack` ter ostati v mejah urejevalnika (30–800 m, največ 30 kontrolnih točk).

## 2. Nastavitve

- **Preprosto:** težavnost 1–5 (Lahka, Srednja, Težka, Zelo težka, Nemogoča), dolžina (kratka okoli 150 m, srednja 300 m,
  dolga 500 m), tema ali naključno, seme.
- **Napredno** (skrito pod `<details>`): kateri odseki so dovoljeni, razmik kontrolnih točk, več skokov ali več plezanja.
- Nastavitve se shranijo v brskalniku.

## 3. Ali je proga prevozna

- Progo preveri bot (`runPilot`) v igralčevem brskalniku. Iskanje namigov je zdaj le v `tools/motorist-tracks.mjs` (`search`).
  Premakni ga v skupni modul brez Node. Rezultat orodja za obstoječe proge mora ostati enak (`--check`).
- Preveri tudi v malo slabši fiziki, kot pri dnevnih progah (motor −6 %, oprijem −5 %, teža +3 %).
- Deluje naj v Web Workerju ali v kosih. Prikaži napredek in gumb »Prekliči«. Cilj: kratka proga v nekaj sekundah tudi na telefonu.
- Če bot ne najde poti, poskusi z novim semenom (največ 20-krat). Če se še vedno ne izide, to jasno povej in ponudi lažjo progo.
- Botov čas določi medalje (`medalsFromDev`).
- Bot dokaže le, da je proga prevozna. **Za objavo mora igralec progo še vedno sam prevoziti** (kot zdaj).

## 4. Kje je v igri

- Meni: kartica »🎲 Naključna proga«. Ima hiter gumb »Nova proga« in nastavitve.
- Urejevalnik: »🎲 Naključna proga« v oknu »Proge«. Ustvari nov osnutek; obstoječih ne prepiše.
- Po vožnji: »Še ena«, »Uredi«, »Deli«.
- **Deljenje:** povezava `?seme=…` z nastavitvami in različico generatorja. Prijatelj dobi isto progo.
- **Različica:** vsaka sprememba odsekov poveča `GEN_VERSION`. Pri povezavi stare različice pokaži sporočilo, ne druge proge.
  Osnutek in objava hranita celo progo, zato se ne spremenita.
- Ime: »Naključna 7F3K«, opis naj ima seme in nastavitve.

## 5. Rezultati in nagrade

- Naključna proga nima lestvice in ne da medalj v kariero. Osebni rekord se shrani kot pri lastnih progah (`own:<hash>` prek `cloud.js`).
- XP in kovanci: enako kot lastne proge (nič), da jih ni mogoče nabirati z lahkimi progami. `hub.reportGame` uporabi enako, kot ga
  trenutno lastne proge.
- Neobvezno: dosežka »Kockar« (10 različnih naključnih prog do cilja) in »Nemogoče« (proga težavnosti 5 do cilja).
- Dirka v živo (prompt 34) in turnirji (prompt 54) lahko generator pozneje uporabijo. Če sta že narejena, dodaj izbiro naključne proge
  v dirko; v turnirje je ne dodajaj.

## 6. Testi in meritve

- Testi: isto seme da isto progo; vse težavnosti, dolžine in teme dajo veljavno progo; meje; prepoved ponavljanja odsekov; povezava tja in
  nazaj; stara različica; dnevne proge se niso spremenile.
- Orodje: `node tools/motorist-tracks.mjs --random=200` izpiše po težavnostih, koliko prog bot prevozi, v koliko poskusih in kako hitro.
  Cilj: uspeh z največ 20 poskusi vsaj 95 % pri težavnostih 1–3 in vsaj 80 % pri 4–5. Dejanske številke zapiši v README.
- Težavnost mora biti resnična: bot brez iskanja namigov naj pri višji težavnosti v povprečju večkrat pade.

### Prioritete, če zmanjkuje časa
1. Generator s preprostimi nastavitvami, preverjanje z botom, kartica v meniju.
2. Osnutek v urejevalniku in deljenje.
3. Težji odseki in meritve.
4. Napredne nastavitve in dosežka.

**Kenney asseti:** ne, ker generator uporablja obstoječe ovire in teme.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija `# Motorist — naključne proge`: načrt s kljukicami,
dnevnik, »Ni bilo narejeno«, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` in `shared/README.md`.
2. `games/motorist/README.md`, `daily.js`, `builder.js`, `autopilot.js`, `editor/model.js` in razdelke »Motorist« v `PROGRESS.md`.
3. `games/krogla/README.md` → »Naključne proge (generator)«, `games/krogla/editor/generate.js` in `gen-worker.js`.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku z `?offline=1`.
2. **Konzola brez napak** v igri, urejevalniku in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni, obstoječi testi nespremenjeni; `node tools/motorist-tracks.mjs --check` uspešen.
4. Ustvari po eno progo vsake težavnosti, dve prevozi do cilja, eno uredi, eno deli in odpri v drugem zavihku.
   Pri simuliranem vozniku: v breg in čez oviro se nagni **naprej**, sicer se dvigne prednje kolo ali motor nasede.
   Igra se v skritem oknu ustavi; `?dev=1` → `window.motorist.frame(ts)` sproži sliko.
5. Telefon (375×812) in namizje: posnemi zaslone, sam jih preglej in popravi. Med ustvarjanjem se zaslon ne sme zatikati.
6. Posodobi `PROGRESS.md`, `games/motorist/README.md`, korenski `README.md` in **stanje prompta**: vrstica na vrhu, vrstica in seznam
   »Kaj lahko poženem zdaj« v `prompts/README.md`, točka 6 v `PREDLOGI-IGER.md`. `games.json` le, če dodaš naloge.
7. **Commit** na `main` z opisnim sporočilom v slovenščini. Ne pushaj. Ustavi strežnik in zapri zavihke.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako ustvariti progo, kaj (če kaj) moram narediti v Supabaseu
in kaj ni bilo preverjeno.
