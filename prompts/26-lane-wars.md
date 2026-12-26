# Prompt za AI agenta: Lane wars skozi dobe (nova igra, 1. del od 8)

> **Stanje:** 🔁 nadomeščeno 26. 12. 2026 — **ne izvajaj**; nadomeščajo ga faze 01–04 [načrta](lane-wars/NACRT.md). Kjer se razlikujeta, velja načrt (popravki: »Gradivo za poznejše faze«).

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/26-lane-wars.md in ga v celoti izvedi.«**
>
> Ozadje: točka 3 v `PREDLOGI-IGER.md` (»Lane wars skozi dobe«), vnos `lane-wars` v `games.json` je zdaj `soon`.
> **Najprej preberi [`prompts/lane-wars/NACRT.md`](lane-wars/NACRT.md)**: načrt serije (8 promptov), arhitektura
> in odločitve, ki jih ta del pripravi za poznejše dele (strani in ekipe, steze, `mods`, ljudstvo, cilji, determinizem).
> Ta del je **cela igra za enega igralca** (proti AI in dnevni izziv). 1v1 online pride v promptu 95.
> Žanr: dve bazi na koncih ene steze, igralca pošiljata enote, ki same korakajo in se bijejo, z izkušnjami pa
> napredujeta skozi dobe. **Ime, enote, grafika, zvok in posebne sposobnosti so naši** — ne posnemaj nobene
> obstoječe igre (imena, videz enot, napisi, vrstni red enot, zvoki).

---

## Igra

- **Ime:** Lane wars skozi dobe
- **id / mapa:** `lane-wars` → `games/lane-wars/`
- **Kratek opis:** »Pošiljaj enote po stezi, gradi stolpe in napreduj od kamene dobe do vesolja. Proti AI ali dnevni izziv.«
- **Način:** `single` (95 ga spremeni v `realtime`) · **Igralci:** 1 (95 doda 1v1) · **Oznake:** `strategija`, `daily`, `akcija`
- **Rezultat:** točke dnevnega izziva (več je bolje, `desc`, enota `točk`).

### Osnovna pravila
- Vodoravna steza (na telefonu v portretu **navpična**: moja baza spodaj, nasprotnik zgoraj — ista simulacija,
  le zasukan izris). Vsaka baza ima npr. 1000 HP; igra se konča, ko baza pade.
- **Zlato:** majhen pasivni dohodek + nagrada za vsako ubito nasprotno enoto (odvisno od njene cene).
  **Izkušnje (XP v igri, ne hub XP):** za ubijanje in za škodo bazi.
- **Enote:** v vsaki dobi 3 enote + 1 elitna (dražja, počasnejša proizvodnja). Vsaka ima ceno, čas izdelave, HP,
  škodo, doseg, hitrost, hitrost napada in **razred**: `pehota`, `strelec`, `oklep`. Preprosti protiukrepi
  (npr. strelec ×1,25 proti pehoti, pehota ×1,25 proti oklepu, oklep ×1,25 proti strelcu) — tabela v enem modulu.
- **Vrsta proizvodnje:** do 5 enot v vrsti, ena se dela naenkrat; enota pride iz baze, ko je pripravljena.
  Enote se ustavijo ob prvi nasprotni enoti/bazi v dosegu; prijateljske se ne prerivajo skozi sprednje
  (čakajo v koloni). Omejitev npr. 20 živih enot na stran (zmogljivost).
- **Stolpi:** 3 mesta na bazi (2 odklenjeni na začetku, 3. za zlato). Na vsako mesto 1 stolp iz trenutne dobe
  (2 vrsti na dobo: hiter/šibek in počasen/močan z učinkom območja). Prodaja vrne 50 %.
- **Dobe (5):** Kamena doba → Srednji vek → Doba smodnika → Moderna doba → Vesolje. Napredovanje stane XP
  (naraščajoče pragove). Ob napredovanju: nove enote in stolpi, baza dobi nov videz in +HP, stare enote na stezi
  ostanejo. Enota iz višje dobe dobi majhen bonus proti nižji (npr. +10 % na razliko dobe), da je napredovanje
  vredno, a ne odloča samo.
- **Posebna sposobnost** (ena na dobo, dolg odmor, npr. 60 s), naše ideje: Kamena — **čreda** (živali zdrvijo
  po stezi), Srednji vek — **vrelo olje** (škoda pred lastno bazo), Smodnik — **topovska salva** (3 udarci po
  stezi), Moderna — **topniški napad** z dimno zaveso, Vesolje — **orbitalni žarek** (počasi drsi po stezi).
- Predlog imen enot (lahko spremeniš, ostani izviren): Kamena: kijaš, pračar, metalec kopja, **mamutji jezdec**;
  Srednji vek: mečevalec, lokostrelec, kopjanik, **oklepni vitez**; Smodnik: mušketir, grenadir, sabljač,
  **poljski top**; Moderna: pešak, ostrostrelec, bazukaš, **tank**; Vesolje: droid, laserski strelec,
  plazma ščitnik, **mech**.
- Celotna igra traja 8–15 min proti srednjemu AI. Vse številke (cene, HP, pragovi) v **enem modulu**
  (`balance.js`) in stran z drsniki `?debug=1` za uravnoteženje (hitrost igre ×1/×2/×4, zlato, takojšnja doba).
- **Pavza** (Esc / gumb) in hitrost ×1/×2 v solo igri; oboje je v zanki igre (`game.js`), ne v simulaciji.

### Načini
1. **Proti AI** — težavnosti Lahko / Srednje / Težko. AI uporablja **iste ukaze in pravila kot igralec** (brez
   goljufanja z zlatom ali informacijami; Težko sme le hitreje reagirati in bolje izbirati protiukrepe).
   AI: ekonomija (kdaj varčevati za dobo), odziv na nasprotnikove enote (protiukrepi), obramba s stolpi,
   uporaba posebne sposobnosti, ko je na stezi dovolj nasprotnikov. Zgradi ga tako, da ima **osebnost**
   (uteži: agresiven / ekonomist / stolpar) ločeno od **težavnosti** — kampanja (92) bo kombinirala obe.
2. **Dnevni izziv** — `hub.dailySeed()` določi AI (osebnost), modifikator dneva (npr. »dvojno zlato za uboje«,
   »stolpi so dražji«, »začneš v srednjem veku«) in časovno omejitev. Šteje **prvi poskus** za lestvico
   (`hub.submitScore`), naslednji so vadba. Porabljen poskus se shrani **online** (`hub.loadSave`/`writeSave` prek
   `shared/progress.js`, vzorec `games/skoki/cloud.js`), ne samo v `localStorage`. Točke: zmaga + preostali HP baze
   + bonus za hitrost + doseženo dobo; poraz da delne točke (škoda bazi, doba). Formula v `daily.js` + testi.

### Determinizem (za teste, dnevni izziv, posnetke in poznejši lockstep v 95)
- Simulacija je **deterministična**: fiksen korak 20 tickov/s, samo celoštevilska aritmetika ali skrbno
  zaokroževanje (brez `Math.random`, brez odvisnosti od FPS), naključje le iz seeda v stanju. Stanje je čist JSON.
- Ukazi `{ t, side, … }`: `train(unitId)`, `cancel(slot)`, `tower(slot, towerId)`, `sell(slot)`, `buySlot`, `evolve`,
  `special`. Tudi v solo igri gre ves vnos igralca in AI-ja skozi ukaze in `step(st, ukazi)`; neveljaven ukaz
  (premalo zlata, polna vrsta, ni naslednje dobe) se zavrže, razlog vrne `commands.js`.
- `hashState(st)` in zapis vseh ukazov z ukazom ticka (v 95 iz tega nastanejo posnetki in lockstep).
- Zanka igre nadomesti zamujene korake, če je bil zavihek nekaj časa skrit (`step` mora biti hiter).

### Priprava za poznejše dele (glej `NACRT.md`, »Arhitektura«)
Za to ni UI-ja in ni vsebine, le oblika podatkov in testi, da 92–96 ne bodo zahtevali predelave:
`st.sides[]` s `team` in `st.bases[team]`, `st.lanes[]` (ena steza), enota ima `lane`; vse spremembe pravil
(modifikator dneva) gredo skozi `mods.js`; `side.faction = null`; `createState({ goals })` s privzetim ciljem
»uniči bazo« in `st.result`. Igralec je stran 0, AI stran 1, simulacija pa nikjer ne predpostavlja, da je
»igralec« poseben (oba dajeta iste ukaze).

### Postavitev zaslona in kontrole
- **Namizje:** steza vodoravno čez širino, spodaj vrstica: zlato, XP do naslednje dobe, gumbi enot (ikona, cena,
  bližnjica **1–4**), stolpi (**Q/W/E**), doba (**R**), posebna sposobnost (**Space**), vrsta proizvodnje s
  progresom. Kamera se premika po stezi (miška ob robu / A–D / vlečenje), mini-mapa steze na vrhu.
- **Telefon (375×812, portret):** steza navpično, kamera sledi fronti (tap na mini-mapo za skok), spodaj
  veliki gumbi (min. 48 px) v dveh vrsticah, `touch-action: manipulation`, brez hover-only. Info enote na dolg pritisk.
- Obvestila prek `ui.toast` (»Nasprotnik je napredoval v Srednji vek!«), konec z `ui.results`.

### Grafika in zvok
- **Canvas 2D**, brez zunanjih slik: enote in baze narisane proceduralno (oblike, barve dobe, preprosta animacija
  hoje in napada — 2–4 sličice ali »squash & stretch«), številke škode, delci (prah, iskre, eksplozije), tresenje
  kamere pri posebnih sposobnostih. Ozadje s paralakso po dobah (jame in ognji → grad → polja s topovi → mesto →
  vesoljska postaja). Vsaka doba svoja paleta.
- Izris naj gre skozi `sprites.js` z eno funkcijo na enoto, stolp in bazo, da 97 lahko doda slike in ohrani rezervo.
- Pri 2×20 enotah + delcih tekoče 60 FPS na namizju in ≥ 40 FPS na telefonu (izmeri in zapiši v `PROGRESS.md`).
- Zvok z **WebAudio sintezo** (udarci, streli, eksplozije, fanfara ob novi dobi), gumb za utišanje (shrani v storage).
- **Kenney: ne v tem delu**, ker je izris proceduralen in zvok sintetiziran. Kenney zvoki in AI grafika so prompt 97.

### Hub
- **Dosežki (vsaj 6, v `shared/achievements.js`):** `prva-zmaga` (premagaj AI), `vesolje` (doseži dobo Vesolje),
  `tezko` (premagaj AI na Težko), `brez-stolpov` (zmagaj brez enega stolpa), `zgodnja-doba` (zmagaj, ne da bi zapustil
  prvi dve dobi), `nedotaknjen` (zmagaj z ≥ 90 % HP baze). Dosežek za 1v1 doda 95.
- **XP (`hub.awardXp`):** 20 za odigrano igro, +40 za zmago proti AI (×1/×1,5/×2 po težavnosti).
- `hub.reportGame({ won, players, score, daily })` po vsaki igri.
- `hub.reportEvent`: `lane-wars:win`, `lane-wars:age` (doseženo število dob), `lane-wars:kills`.
- **Naloge** v `games.json`, npr. e: »Odigraj igro Lane wars«, m: »Ubij 50 enot v Lane wars«, h: »Doseži dobo
  Vesolje«, w: »Zmagaj 3 igre Lane wars ta teden«.

### Moduli (predlog, glej tudi `NACRT.md`)
`balance.js` (vse številke), `sim.js` (čista deterministična simulacija: stanje, `step(state, commands)`, boj,
ekonomija, dobe, sposobnosti — **brez DOM-a**), `commands.js` (validacija ukazov), `mods.js` (modifikatorji),
`ai.js` (AI kot generator ukazov), `daily.js` (seed → AI + modifikator, točkovanje), `cloud.js` (dnevni poskus online),
`render.js` + `sprites.js` (canvas), `audio.js`, `ui-bar.js` (gumbi), `game.js` (vstop). Mreže (`net.js`) v tem delu **ni**.

### Testi (`tests/lane-wars.js`, vključi v `tests/tests.js`)
- Determinizem: ista seed + isti ukazi → isti hash po 5000 tickih (dvakrat zaporedoma in s kloniranim stanjem
  sredi igre, `JSON.parse(JSON.stringify(st))`).
- Boj: protiukrepi, doseg, ustavljanje kolone, stolpi, posebne sposobnosti, konec igre.
- Ekonomija: neveljaven ukaz (premalo zlata, polna vrsta, ni naslednje dobe) se zavrže.
- Priprava: `mods` lahko velja samo za eno stran; cilj `baza` nastavi `st.result`.
- AI proti AI: 20 tihih iger Srednje proti Lahko → Srednje zmaga večino; nobena igra ne traja dlje od omejitve;
  izmeri ms na igro. Tudi osebnosti med seboj (nobena ne zmaga skoraj vedno).
- Točkovanje dnevnega izziva in izbira AI/modifikatorja iz seeda.

### Kasneje (ne v tem promptu — načrt je v `prompts/lane-wars/NACRT.md`)
Kampanja (92), nadgradnje in drevo (93), ljudstva (94), 1v1 online in posnetki (95), več stez (96), 2v2 (98), grafika,
zvok, vodič in kozmetika (97). **V tem delu zanje ne dodajaj gumbov ali menijev »kmalu«.**

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija »Lane wars«: načrt s kljukicami,
dnevnik, meritve, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja.
2. `shared/README.md` — API (`hub`, `ui`) s primeri.
3. `prompts/lane-wars/NACRT.md` — načrt serije in arhitektura.
4. `games/alu-obramba/` — referenčna igra z deterministično simulacijo (`sim.js`, ukazi, `hashState`, `balance.js`,
   avtopilot, dnevni izziv, `cloud.js`). Uporabi iste vzorce.

### Tehnično
- Igra v `games/lane-wars/`, **brez build koraka**, ES moduli, relativne poti, besedila v slovenščini.
- `<body class="mg">`, `<link rel="stylesheet" href="../../shared/ui.css">` in `../../shared/cosmetics.css`, svoj CSS le za posebnosti igre.
- `import { hub, ui } from '../../shared/hub.js'`; `await hub.init({ gameId: 'lane-wars' })`; `ui.header({ title })`.
- Uporabi `shared/` za profil, XP (`hub.awardXp`), dosežke (`hub.unlock`), lestvice (`hub.submitScore`,
  `ui.leaderboard`), dnevni seed (`hub.dailySeed`, `hub.rng`), napredek (`shared/progress.js`), konec igre
  (`ui.results`), `ui.toast`, `ui.modal`, `ui.countdown`.
- **Po vsaki odigrani igri pokliči `hub.reportGame({ won, players, score, daily })`**. Posebne dogodke za naloge
  sporoči s `hub.reportEvent('lane-wars:<ime>', vrednost)`. Igralce prikazuj z `ui.who(p)` / `ui.avatar(p)`.
- Lastne tabele niso potrebne.
- Čisto logiko v ločene module brez DOM-a, testi v `tests/`.
- Telefon (portret, 375 px) in namizje.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku (vidno okno).
2. **Konzola brez napak** v igri in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni.
4. Odigraj celo igro proti AI (vsaj do 3. dobe; z `?debug=1` hitrost ×4 do konca) in dnevni izziv.
5. Offline način (`?offline=1`): igra proti AI in dnevni izziv delujeta, poskus dneva ostane porabljen po osvežitvi.
6. Izgled na **telefonu (375×812)** in **namizju**: posnemi zaslone, sam jih preglej in popravi, kar je neurejeno.
7. V `games.json` spremeni vnos `lane-wars` iz `soon` v **`live`**, posodobi opis, `players`, `mode`, oznake,
   `scoreOrder`, `scoreUnit` in dodaj `quests` (test sheme mora uspeti).
8. Posodobi `PROGRESS.md`, `games/lane-wars/README.md` (pravila, balans, oblika stanja in ukazov, **zemljevid modulov** po `CLAUDE.md`, »Varčno s kontekstom«), korenski `README.md`
   in **stanje prompta**: vrstica na vrhu prompta → ✅ s commitom, vrstica v `prompts/README.md` in seznam »Kaj lahko
   poženem zdaj« (odklenjeni so 92, 94, 95 in 97), oznaka pri točki 3 v `PREDLOGI-IGER.md`, tabela in dnevnik v
   `prompts/lane-wars/NACRT.md`.
9. V `prompts/92-lane-wars-kampanja.md` dopiši razdelek **»Spoznanja iz 1. dela«** (API simulacije, oblika ukazov in
   `mods`, AI, meritve, kaj je drugače od načrta). V 94, 95 in 97 dodaj eno vrstico s sklicem nanj.
10. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati, rezultati AI-proti-AI, zmogljivost in kaj ni bilo preverjeno.
