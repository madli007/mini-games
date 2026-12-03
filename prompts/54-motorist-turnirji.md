# Prompt za AI agenta: Motorist — turnirji (pokali)

> **Stanje:** ⬜ čaka — predpogoja 32 ✅ in 33 ✅ (34 ni pogoj)

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/54-motorist-turnirji.md in ga v celoti izvedi.«**
>
> Ozadje: Motorist (`games/motorist/`) ima 20 uradnih prog v 4 sklopih, dnevno progo, progo tedna in proge skupnosti.
> Vsako progo voziš posebej. Ta prompt doda **turnirje**: več prog zapored, en skupni rezultat.
> Zgled so pokali Hrčkove krogle (`games/krogla/levels/cups.json`, `games/krogla/README.md`, prompt 35).
>
> Turnirji so za enega igralca. Serija prog v živo in mesečna sezona sta v promptu 34 in ju tukaj ne delaj.
>
> **Obstoječe proge, fizika, medalje, ghosti, lestvice in odklepi ostanejo enaki.** Če koda pravi drugače kot ta prompt, velja koda.

---

## 1. Potek turnirja

- Igralec vozi proge po vrsti. Med progami vidi vmesni zaslon: rezultat proge, skupni rezultat, naslednja proga.
- **Skupni rezultat = vsota (čas + 5 s na napako)**, manj je bolje. Enako pravilo kot pri posamezni progi.
- Prenosa ure iz Krogle **ne** uporabi: Motorist je igra na čas in napake. Pritisk naredi omejeno število napak.
- **Težavnosti:**

  | Težavnost | Napake v celem turnirju | Odklene kaj? |
  |---|---|---|
  | Lahka | brez omejitve | ne |
  | Normalna | približno 3 na progo | da |
  | Brez napake | 0, prva napaka konča turnir | da |

- Ko zmanjka napak, je turnir konec. Pokaže, do katere proge je prišel. Nedokončan turnir ne gre na lestvico.
- Proge ni mogoče začeti znova. R (nazaj na kontrolno točko) šteje kot napaka, tako kot zdaj.
- Odhod sredi proge konča turnir; prej vprašaj za potrditev. Osvežitev strani šteje kot odhod.
- Vožnja v turnirju sme izboljšati tudi rekord, medaljo in ghost te proge, če je ta že odklenjena.

## 2. Turnirji

Podatki naj bodo v `tracks/cups.json`, ne v kodi. Tabela je izhodišče; izbor prog uskladi z meritvami.

| Turnir | Proge | Odklep | Posebnost |
|---|---|---|---|
| 🌱 Začetni pokal | 4 iz sklopa 1 | takoj | samo Lahka in Normalna |
| ⚡ Sprint | 5 najkrajših iz sklopov 1 in 2 | Začetni pokal | kratek, manj dovoljenih napak |
| 🏭 Pokal tovarne | proge s temama tovarna in gradbišče | bron na 4 progah sklopa 2 | tematski |
| ❄️ Zimski pokal | proge s temo zima | Sprint | led |
| 🏁 Velika nagrada | 8 prog, po 2 iz vsakega sklopa | vsaj 1 tematski pokal in odklenjen sklop 4 | glavni turnir |
| 🏃 Maraton | 10 prog | Velika nagrada | med progami »Shrani in nadaljuj kasneje« |
| 🔥 Peklenski pokal | sklop 4 | Velika nagrada | samo Normalna in Brez napake |
| 📅 Tedenski pokal | 4 proge, za vse enake cel teden | takoj | samo Normalna, šteje najboljši poskus tedna |

- Proge zaklenjenega sklopa v turnirju **ne** odklenejo sklopa. Turnir je dostopen le, če so vsi njegovi sklopi odklenjeni.
  Izjema je tedenski pokal: proge izbira samo iz sklopov 1 in 2 in je vedno dostopen.
- Tedenski izbor določi seme `motorist:pokal:<leto>-W<nn>` (`shared` PRNG, `weekOf` iz `daily.js`). Isti teden da vsem iste
  proge. Če je mogoče brez zapletov, nobena proga ni v pokalu dva tedna zapored.
- Maraton: shranjen napredek gre v `game_saves` prek `cloud.js` (**ne samo v `localStorage`**). Nadaljevan maraton ima oznako
  »prekinjeno« in ne šteje za lestvico.

## 3. Lestvice, nagrade, ghosti

- Lestvice: `pokal:<id>:<tezavnost>` in `pokal-teden:<leto>-<teden>` (`game_scores`, manj je bolje). Preveri, da oblika `seed` ustreza bazi.
  Nove tabele niso potrebne.
- Rezultat pošlji šele ob koncu turnirja. Po vsakem odigranem turnirju **enkrat** pokliči `hub.reportGame`.
- XP: 10 na progo (največ 80 na turnir) in enkraten bonus ob prvem koncu na Normalni ali Brez napake (30–150 glede na turnir).
  Pazi, da proga v turnirju ne da XP dvakrat. Meje na dan ostanejo.
- Medalje turnirja: zlato, srebro, bron po istih količnikih kot pri progah (vsota `dev` vseh prog).
- Dosežki (vsaj 5): prvi končan pokal, Velika nagrada, Peklenski pokal, turnir »Brez napake«, tedenski pokal v 3 različnih tednih.
- Naloga: »Končaj turnir« (dogodek `motorist:pokal`). Velja od jutri (dnevna) oziroma od naslednjega ponedeljka (tedenska).
- Ghost: med vožnjo v turnirju lahko prikažeš svoj ghost posamezne proge. Na vmesnem zaslonu pokaži razliko do svojega najboljšega turnirja.

## 4. Zasloni

- Meni: kartica »🏆 Turnirji« ob dnevni progi in progi tedna.
- Seznam: ime, ikona, število prog, približen čas, medalja, kako se odklene.
- Podrobnosti: vrstni red prog, izbira težavnosti, lestvica.
- Med vožnjo: ime turnirja, »proga 3/8«, skupni čas, preostale napake.
- Konec: vse proge z rezultati, medalja, novi odklepi, lestvica.

## 5. Moduli in testi

- Pravila v nov `games/motorist/cups.js` brez DOM-a: potek, napake, vsota, odklepi, tedenski izbor, `validateCups`.
- V `game.js` dodaj vrsto vožnje `cup` (`startRide(track, mode)`); obstoječih vrst ne spreminjaj.
- Testi (Node in brskalnik): vsota s kaznijo, konec zaradi napak, težavnosti, odklepi brez krogov, proge obstajajo, tedenski izbor
  je za vse enak, shranjevanje maratona, sinhronizacija (`cloud.js`), XP se ne podvoji.
- Težavnost preveri z meritvami: zaporedje gre od lažjih k težjim, skupni čas bota zapiši v README.

### Prioritete, če zmanjkuje časa
1. Potek turnirja, trije pokali, lestvica.
2. Težavnosti, odklepi, medalje, dosežki.
3. Tedenski pokal.
4. Ostali pokali in Maraton s shranjevanjem.

**Kenney asseti:** ne, ker so turnirji samo meni in pravila. Ikone so emoji.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija `# Motorist — turnirji`: načrt s kljukicami,
dnevnik, »Ni bilo narejeno«, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` in `shared/README.md`.
2. `games/motorist/README.md` in razdelke »Motorist« v `PROGRESS.md`.
3. `games/krogla/levels/cups.json`, razdelek o turnirjih v `games/krogla/README.md` in pravila v `games/krogla/rules.js`.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku z `?offline=1`.
2. **Konzola brez napak** v igri in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni, obstoječi testi nespremenjeni.
4. Odvozi en turnir do konca, en turnir izgubi zaradi napak, shrani in nadaljuj Maraton, osveži stran sredi proge.
   Pri simuliranem vozniku: v breg in čez oviro se nagni **naprej**, sicer se dvigne prednje kolo ali motor nasede.
   Igra se v skritem oknu ustavi; `?dev=1` → `window.motorist.frame(ts)` sproži sliko.
5. Telefon (375×812) in namizje: posnemi zaslone, sam jih preglej in popravi.
6. Posodobi `games.json`, `PROGRESS.md`, `games/motorist/README.md`, korenski `README.md` in **stanje prompta**: vrstica na vrhu,
   vrstica in seznam »Kaj lahko poženem zdaj« v `prompts/README.md`, točka 6 v `PREDLOGI-IGER.md`.
7. **Commit** na `main` z opisnim sporočilom v slovenščini. Ne pushaj. Ustavi strežnik in zapri zavihke.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati, kaj (če kaj) moram narediti v Supabaseu
in kaj ni bilo preverjeno.
