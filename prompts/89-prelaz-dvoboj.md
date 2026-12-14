# Prompt za AI agenta: Obramba prelaza — co-op in versus v živo, zemljevidi 9–12, neskončni način, kozmetika (2. del)

> **Stanje:** ⬜ čaka — 2/2, predpogoj 88

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/89-prelaz-dvoboj.md in ga v celoti izvedi.«**
>
> Ozadje: točka 82 v `PREDLOGI-IGER.md`. Simulacija iz 1. dela je deterministična (`step(state, commands)`, `hash`),
> ves vnos so ukazi s korakom. Ta del na tem zgradi multiplayer: **pošiljajo se samo ukazi**, ne stanje vsak tick.
> Ime, svet in pravila ostanejo naši (glej uvod prompta 88).

---

## Najprej
- Preberi `games/prelaz/README.md`, sekcijo igre v `PROGRESS.md` in razdelek »Spoznanja iz 1. dela« spodaj. Kar 88
  ni naredil (seznam v Spoznanjih), naredi najprej.
- Referenca za lockstep: `games/alu-obramba/` (prompt 83, če je narejen) ali `games/gneca/` (44), sicer
  `games/patrulja/net.js` / `mp.js` in `games/reakcija/` (sobe, prenos hosta). Uporabi obstoječe vzorce; če obstaja
  skupen lockstep modul v `shared/`, ga uporabi, ne piši novega omrežnega sloja.

## Omrežni model (skupen vsem načinom)
- **Lockstep z zamikom ukazov:** ukaz dobi korak `t + D` (D ≈ 6 pri 30 Hz, prilagodljiv glede na ping), host zbere in
  razpošlje paket korakov, vsi izvajajo isto simulacijo. Brez paketa simulacija počaka (»čakam na …« po 1 s).
- **Hash stanja** vsakih 30 korakov; ob razhajanju odjemalec zahteva **posnetek stanja** od hosta, ga naloži in
  nadaljuje (`console.warn`, ne napaka).
- **Prenos hosta** (`room.on('hostChanged')`): nov host nadaljuje iz zadnjega potrjenega koraka.
  **Ponovna povezava** (osvežitev → `joinRoom(hub.roomFromUrl())`) → posnetek, nadaljuje.
- Hitrost igre v multiplayerju določi host (×1/×2); **pavza** na zahtevo, host potrdi (največ 3 na igro).
- Konflikti so deterministični: dva igralca hkrati na isto mesto → zmaga ukaz, ki je v paketu prvi (vrstni red hosta),
  drugi dobi zlato nazaj in toast »Mesto je zasedel …«.

## Co-op (2–4 igralci): »Skupna straža«
- **En zemljevid, skupna srca, vsak svoje zlato** (nagrade za uboje dobi lastnik stolpa, bonus vala vsi enako).
  Nastavitev v lobbyju: »Skupno zlato«.
- **Mesta za stolpe:** privzeto prosta za vse (prvi, ki gradi, je lastnik; barva podstavka = barva igralca), nastavitev
  »Razdeljena mesta« (zemljevid ima v JSON skupine mest po igralcih). Nadgrajuje in prodaja le lastnik; **podarjanje**
  zlata (gumb, 50 naenkrat).
- **Sposobnosti:** vsak ima svoj Plaz in Stražo; pri 3–4 igralcih daljše ohlajanje (`balance.js`).
- Kazalci drugih igralcev na zemljevidu (kam gledajo / kaj izbirajo), »ping« na mesto (dvojni tap, kratek krog).
- **Težavnost raste s številom igralcev** (HP in število sovražnikov, ne le HP). Vsi zemljevidi kampanje v co-op +
  **co-op neskončni** (lestvica ekip: `hub.submitScore` s `seed` = `coop:<število igralcev>`).
- Nagrade: planike vsem (manj kot solo), XP, co-op zvezdice se shranijo vsakemu posebej.

## Versus: »Tekma prelazov« (1v1 in 2v2)
- Vsak brani **svojo kopijo istega zemljevida** (zrcalno ob sebi na namizju/TV, na telefonu svoj zemljevid + majhen
  predogled nasprotnika). Oba dobita iste osnovne valove.
- **Pošiljanje:** med valom kupuješ dodatne sovražnike (kartice: meglenci, vrane, skalniki, plazovci …, cena,
  ohlajanje, omejitev na val), ki pridejo v **nasprotnikov naslednji val**. Vsak poslan sovražnik **trajno poveča tvoj
  dohodek** na val (klasična ekonomija pošiljanja). Nasprotnik vidi ikone, kaj prihaja.
- **Zmaga:** nasprotniku zmanjka src, ali po 25 valovih več src (izenačeno: več zlata v stolpih). Brez delavnice in
  odklepov: vsi stolpi in veje dostopni, enaki pogoji.
- **2v2:** ekipa ima skupna srca in en zemljevid z dvema vhodoma (vsak igralec svojo polovico mest); pošiljanje gre
  na ekipo.
- **Najboljši iz 3** (izbira zemljevida izmenično), **solo proti botu** (3 težavnosti: avtopilot iz 1. dela + **bot
  pošiljanja**), uglasi z botoma do ~50 % zmag na vseh zemljevidih za versus.

## Lobby, TV in gledalci
- `ui.lobby`: način (Co-op / Versus 1v1 / 2v2), zemljevid ali generiran (seed), težavnost, mesta prosta/razdeljena,
  zlato ločeno/skupno, ekipe. Igralci z `ui.who(p)`.
- **TV način** (`?tv=1` ali gumb): host prikazuje cel zemljevid (pri versusu oba), igralci na telefonih gradijo
  (portretna preslikava iz 1. dela, povečava na svoja mesta).
- **Gledalci** (do 10 v sobi): vidijo vse, brez vnosa.

## Vsebina
- **Pokrajina 3 — Ledenik (zemljevidi 9–12):** led (sovražniki drsijo hitreje na ledenih odsekih), **snežni zameti**
  (val občasno zasuje mesto za stolp za 1 val), noč z baklami (manjši doseg brez Kovačnice). Nova sovražnika:
  **Ledeni golem** (ob smrti zamrzne stolpe okoli sebe za 2 s) in **Vetrnjak** (leti in odpihne vojake s poti).
  Zadnji šef **Ledeni zmaj s prelaza**: leti po svoji poti, dve fazi (na pol HP pristane in hodi po poti, ščiti ga
  ledeni oklep, ki ga razbije katapult ali top). Konec kampanje: kratek prizor (vas praznuje, pastir Tone).
- **Neskončni način** (solo, lestvica): izbrani zemljevid, valovi naraščajo brez konca (formula v `waves.js`, vsak 10.
  val šef iz nabora), mutacije vsakih 15 valov (npr. »vsi sovražniki se zdravijo«). Rezultat = doseženi val +
  točke. Lestvica na zemljevid (`seed` = `neskoncno:<zemljevid>`). Delavnica izklopljena za lestvico.
- **Kozmetika v trgovini huba** (pravila v `CLAUDE.md`: katalog `shared/cosmetics.js` = `shop_items`,
  `node tools/shop-sql.mjs`): 2–3 **teme stolpov** (npr. »Lesena brv«, »Kamniti grad«, »Zimska« — samo videz
  podstavkov in streh) in 1–2 **zastavi vasi**. Vidno tudi drugim v multiplayerju (pošlje se v lobbyju).
- **Dnevni zemljevid** dobi še pravila z novimi elementi (led, zameti) in tedenski **»Pohod tedna«** (fiksen zemljevid
  ves teden, lestvica, najboljši poskus šteje).

## Hub
- **Dosežki (vsaj 6 novih):** `ledenik` (končaj pokrajino 3), `ledeni-zmaj` (premagaj zmaja), `skupna-straza`
  (zmagaj co-op zemljevid), `tekmec` (zmagaj versus 1v1), `posiljatelj` (v eni tekmi pošlji 50 sovražnikov),
  `val-50` (doseži val 50 v neskončnem), `vsi-zemljevidi` (3 zvezdice na vseh 12).
- **XP:** co-op 20 + 25 za zmago; versus 20 + 40 za zmago; neskončni 1 XP na val (meja 60).
- `hub.reportGame({ won, players, score, daily })` enkrat na igralca tudi v multiplayerju.
- Naloge: m »Zmagaj co-op Obrambe prelaza«, h »V neskončnem načinu doseži val 30«, w »Zmagaj 3 versus tekme«.

## Testi (dopolni `tests/prelaz.js`)
- Lockstep: dva simulirana odjemalca z zamikom in mešanim vrstnim redom paketov → isti `hash`; posnetek stanja
  odpravi razhajanje; prenos hosta sredi vala.
- Co-op: lastništvo stolpov, deljenje zlata, konflikt na istem mestu, skaliranje težavnosti s številom igralcev.
- Versus: pošiljanje gre v nasprotnikov naslednji val, dohodek raste, konec po srcih in po 25 valovih, 2v2.
- Ledenik: led, zameti, golem, vetrnjak, zmaj (obe fazi); avtopilot zmaga zemljevide 9–12 na Pohodu.
- Neskončni: formula valov je monotona, mutacije deterministične; bot proti botu ~50 % (tolerance v testu).

---

## Spoznanja iz 1. dela
_(dopiše jih izvedba prompta 88: imena modulov in funkcij, format zemljevida in ukazov, zmogljivost, uglašene
številke, kaj ni bilo narejeno.)_

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija igre: načrt s kljukicami, dnevnik,
»Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja (tudi »Grafika z AI« in »Prompti« → Kenney).
2. `shared/README.md` — API (`hub`, `room`, `ui`) s primeri.
3. `games/prelaz/` in reference iz razdelka »Najprej«.

### Tehnično
- Vse v `games/prelaz/`, brez build koraka, relativne poti, slovenščina, `shared/` za sobe (`hub.createRoom`,
  `hub.joinRoom`, `hub.roomFromUrl`, `ui.lobby`), rezultate (`ui.results`), lestvice, XP in dosežke.
- **Kenney:** nič novega nujnega; za Ledenik lahko iz **Tower Defense (top-down)** (če je zip prenesen) vzameš ploščice
  snega/ledu, sicer rezervna grafika iz kode. Zvoki iz že prenesenih paketov (Impact, Interface, Music Jingles).
- **Grafika z AI:** dopolni `prelaz/stolpi` (teme stolpov), `prelaz/sovrazniki` (golem, vetrnjak, zmaj) in
  `prelaz/zemljevidi` (9–12), isti slogovni niz kot v 1. delu; rezerva ostane obvezna.
- Lastne tabele niso potrebne (lestvice prek huba, napredek v `game_saves`). Kozmetika: `schema.sql` prek
  `tools/shop-sql.mjs`; če imaš Supabase MCP, poženi spremembo kot migracijo in preveri `get_advisors`, sicer zapiši v
  `PROGRESS.md`, kaj mora uporabnik pognati.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni (tudi vsi obstoječi testi).
4. Multiplayer v **offline načinu** (`?offline=1`) v 2–4 zavihkih/oknih: co-op in versus 1v1 do konca, 2v2 vsaj en
   val, pridružitev s kodo in prek `?room=`, **odhod hosta sredi vala**, **osvežitev igralca**, TV način in gledalec.
5. Ročno: zemljevidi 9–12 (tudi zmaj), neskončni do vala 20, Pohod tedna, nakup in prikaz kozmetike.
6. Izgled na **telefonu (375×812 portret in ležeče)** in **namizju** (tudi versus z dvema zemljevidoma): zasloni,
   preglej in popravi. FPS pri versusu na enem zaslonu (cilj 60 namizje).
7. Posodobi `PROGRESS.md`, `games/prelaz/README.md` (multiplayer, pošiljanje, neskončni, nov format mest), `CREDITS.md`,
   **stanje prompta**: vrstica na vrhu → ✅ s commitom, vrstica v `prompts/README.md` (89 iz »Kaj lahko poženem zdaj«),
   oznaka pri točki 82 v `PREDLOGI-IGER.md` → ✅. V `games.json` posodobi način/igralce (`realtime`, 1–4) in naloge.
8. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati skupaj, kaj (če kaj) moram narediti v Supabaseu,
katere AI slike manjkajo, kaj ni bilo preverjeno.
