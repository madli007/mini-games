# Prompt za AI agenta: Alu obramba — mreža, stroji, rjavci in kampanja svetov 1–2 (nova igra, 1. del)

> **Stanje:** ✅ narejeno (`__HASH__`, 15. 12. 2026) — 1/4 (sledijo 82 svetovi 3–5 in načini, 83 co-op in versus, 84 urejevalnik in trgovina); meritve in »Ni bilo preverjeno« v `PROGRESS.md`

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/81-alu-obramba.md in ga v celoti izvedi.«**
>
> Ozadje: točka 58 v `PREDLOGI-IGER.md`. Žanr: obramba po vrstah na mreži (»lane defense«, kot ga poznamo iz
> Plants vs Zombies). Žanrske mehanike (mreža, vrste, vir energije, izbira enot pred nivojem, enkratna zadnja obramba v
> vrsti) so prosto uporabne. **Ime, liki, enote, sovražniki, nivoji, grafika, napisi in zvok so naši**: ne posnemaj
> imen, videza likov (rastline, zombiji), logotipa, pisave, glasbe, zaporedja nivojev ali besedil nobene obstoječe igre.
> Tema je **tovarna aluminija** (livarna, valjarna, stiskalnice, elektroliza), sovražnik je **korozija in umazanija**.
> Brez imena ali logotipa resničnega podjetja (tudi Impola ne).

---

## Igra

- **Ime:** Alu obramba
- **id / mapa:** `alu-obramba` → `games/alu-obramba/` (nov vnos v `games.json`, ikona 🏭, barva npr. `#9fb4c7`)
- **Kratek opis:** »Postavi stiskalnice, valjarne in ventilatorje ter ubrani tovarno aluminija pred rjavci. Kampanja, prosta igra in dnevni izziv.«
- **Način:** `single` (co-op in versus prideta v 3. delu) · **Igralci:** 1 · **Oznake:** `strategija`, `daily`, `kampanja`
- **Rezultat:** točke nivoja (več je bolje, `desc`, enota `točk`).

### Osnovna pravila
- **Mreža:** 5 vrst × 9 stolpcev. Tovarna (vhod v halo) je levo, rjavci prihajajo z desnega roba in hodijo levo po
  svoji vrsti. Na eno polje gre en stroj (izjeme: talni stroji, podloge v 2. delu).
- **Ingoti** so vir energije. Začneš s 50. Na dnevnih nivojih padajo s tekočega traku pod stropom (en ingot ~vsakih
  10 s, vreden 25), proizvaja jih **elektrolizna celica**. Ingot leži 10 s, nato zbledi. Pobereš ga s klikom/tapom
  (velik cilj, vsaj 48 px; poteg čez več ingotov pobere vse). Pobrani ingot odleti v števec.
- **Izbira strojev pred nivojem:** iz odklenjenih strojev izbereš toliko, kolikor imaš rež (začetek 6, kasneje več).
  Prvih nekaj nivojev izbire nima (stroji so dani), da se igra nauči sama. Izbira se zapomni za naslednji nivo.
- **Postavljanje:** izbereš kartico stroja (cena v ingotih, vrstica ohlajanja po postavitvi), nato polje. Na telefonu
  tap kartica → tap polje (polje se ob izbiri obarva, neveljavna polja so zatemnjena); na namizju tudi vleci in spusti
  ter bližnjice 1–9. **Odstranjevalec** (ključ za vijake) odstrani stroj brez vračila.
- **Valovi:** nivo ima urnik valov iz JSON. Pred velikim valom se pokaže napis »Prihaja velik val!« in vodja vala
  (rjavec z rdečo zastavico). Merilec napredka nivoja spodaj desno z oznakami velikih valov.
- **Viličar:** na levem koncu vsake vrste stoji en viličar. Ko prvi rjavec doseže levi rob vrste, viličar odpelje čez
  celo vrsto in uniči vse na tleh v njej, nato ga ni več. Če rjavec pride do roba vrste brez viličarja, je **poraz**
  (»Rjavci so ustavili proizvodnjo«, kratka animacija rjavca v hali).
- **Zmaga:** ko je zadnji val premagan. Zadnji uničeni rjavec spusti nagrado (nov stroj, pismo mojstra ali vijake).
- **Točke** (za lestvico dnevnega izziva in zvezdice): zmaga + preostali viličarji + neporabljeni ingoti (malo) +
  hitrost + kazen za izgubljene stroje. **1–3 zvezdice** na nivo (zmaga, vsi viličarji, brez izgubljenega stroja ali
  cilj nivoja). Formula v čistem modulu s testi.

### Stroji (1. del: 13 strojev, številke v `balance.js`, uglasi jih)
Vsak stroj ima ceno, HP, ohlajanje kartice, učinek in kratek opis v **Priročniku** (almanah). Številke spodaj so
izhodišče; razmerja ostanejo, absolutne vrednosti uglasi z avtopilotom.

| Stroj | Cena | Učinek |
|---|---|---|
| **Elektrolizna celica** | 50 | vsakih ~24 s proizvede ingot (25) |
| **Stiskalnica profilov** | 100 | strelja aluminijaste profile naravnost po vrsti, 20 škode |
| **Pločevinasti blok** (valjarna) | 50 | zid z veliko HP, vidno se guba v treh stopnjah |
| **Hladilni ventilator** | 175 | strelja hladen zrak: 20 škode in upočasni za 50 % (8 s) |
| **Dvojna stiskalnica** | 200 | dva profila na strel |
| **Termitni lonec** | 150 | enkraten: po 1 s razpoči na 3×3 poljih, velika škoda |
| **Kalup** | 25 | zakopan; po 15 s se »strdi« in naslednjega rjavca, ki stopi nanj, uniči |
| **Brusni trak** | 100 | talni: škoduje vsem, ki gredo čez, rjavci ga ne morejo grizti |
| **Škarje za pločevino** | 150 | zgrabijo in razrežejo rjavca na sosednjem polju, nato 40 s ohlajanja |
| **Varilni robot** | 125 | plamen na 3 polja pred sabo, zadene vse v dosegu |
| **Magnetni dvigalnik** | 100 | sname kovinsko opremo (vedro, čelado, ščit) najbližjemu rjavcu, nato ohlajanje |
| **Visoka paleta** | 125 | višji zid; preskakovalci in lestve čezenj ne morejo |
| **Kondenzatorska celica** | 0 (dolgo ohlajanje) | ponoči: majhna proizvodnja ingotov (15), deluje le 120 s, nato se izprazni |

Nočni stroji v svetu 2 (cenejši, na baterije) so lahko **varčne različice** obstoječih (npr. Mala stiskalnica: 0 ingotov,
kratek doseg 3 polja). Odloči ob uglaševanju, koliko jih je; vsak dobi svoj videz in opis.

### Rjavci (1. del: 11 vrst)
| Rjavec | Posebnost |
|---|---|
| **Rjavec** | navaden, počasen, grizlja stroj pred sabo |
| **Vodja vala** | rdeča zastavica, malo hitrejši, napove velik val |
| **Rjavec s čelado** | tovarniška čelada (oklep), magnet jo sname |
| **Rjavec z vedrom** | jekleno vedro (močan oklep), magnet ga sname |
| **Prašni vrtinec** | hiter, malo HP, se zavrti mimo upočasnitve (pol učinka) |
| **Rjavec s pločevinastim ščitom** | ščit spredaj vpije strele, od zgoraj (žerjav v 2. delu) ali magnet ga obide |
| **Lestvičar** | prisloni lestev na prvi zid; ostali rjavci jo uporabijo za preskok; magnet vzame lestev |
| **Skakač s cevjo** | preskoči prvi stroj v vrsti (ne visoke palete), nato hodi počasneje |
| **Kislinski brizgalec** | iz razdalje 2 polj brizga kislino na stroj (počasna škoda) |
| **Kopač iz kanalizacije** (svet 2) | koplje pod mrežo, pride na levem robu in hodi **desno** (napade od zadaj) |
| **Oksidni velikan** | zadnji nivo sveta 2: veliko HP, en udarec uniči stroj, na pol HP vrže malega rjavca globoko v polje |

Rjavci niso grozljivi: smešni, rahlo nerodni liki iz rje, prahu in oksidov (rjave pege, oranžne lise, vrtinci prahu).
Ob zadetku utripnejo belo, ob smrti razpadejo v rjav prah in kosmiče. **Brez krvi.**

### Kampanja (1. del: 2 sveta × 10 nivojev)
- **Svet 1 — Livarna (dnevna izmena):** ingoti padajo s traku. Nivoji 1–3 učijo po en stroj (1 vrsta, nato 3, nato 5).
  Vsak nivo odklene nov stroj ali sovražnika. Nivo 5 je **posebni nivo** (npr. »Tekoči trak«: stroji prihajajo po traku
  brez ingotov). Nivo 10: velik zadnji val z vsemi vrstami sveta 1.
- **Svet 2 — Nočna izmena:** ni ingotov s stropa (samo celice in kondenzatorji), temnejša hala, na mreži so **kupi
  odpadnega železa**, ki zasedejo polje in iz katerih v zadnjem valu vstajajo rjavci (odstrani jih termitni lonec ali
  magnet postopoma). Kopač iz kanalizacije, nivo 5 posebni (npr. »Rešilna izmena«: postavljeni stroji, ki jih moraš
  obraniti brez novih), nivo 10 z oksidnim velikanom.
- **Zemljevid tovarne:** hale kot postaje na liniji (pot med njimi, zaklenjene sive), zvezdice pod vsako. Nivoje
  lahko ponavljaš. Po svetu 2 napis »Nadaljevanje sledi« (svetovi 3–5 v 2. delu).
- **Mojster Jože** (naš lik: starejši delovodja v modri halji z očali, piše na tablo) z eno ali dvema vrsticama pred
  novimi stroji in nivoji (preskočljivo, »ne kaži več«). Kratko, šaljivo, slovensko.
- **Nivo v JSON** v `games/alu-obramba/levels/` (dodajajo se brez spreminjanja kode): svet, teren (vrste, kupi
  odpadkov), ingoti s stropa da/ne, začetni ingoti, dani stroji ali izbira, prepovedani stroji, urnik valov (čas, vrste
  in vrsta rjavca ali »naključno iz nabora« s seedom), veliki valovi, nagrada, cilji zvezdic, besedilo mojstra.

### Vijaki 🔩, skladišče in Priročnik
- **Vijaki** so valuta igre (ločena od kovancev huba, menjave ni). Dobiš jih za zmago, zvezdice in redko iz uničenih
  rjavcev (pobereš kot ingot). V **skladišču** kupiš: dodatne reže (7, 8, 9, 10), **pomočnika za pobiranje** (samodejno
  pobere ingote po 3 s), drugo barvo viličarja (samo videz). Nadgradnje strojev pridejo v 2. delu.
- **Priročnik:** zavihka Stroji in Rjavci, mreža kartic (odkrite / neodkrite kot silhueta), podrobnosti (cena, HP,
  škoda, hitrost, opis, kje se pojavi, šaljiva opomba mojstra).
- **Napredek je online** (pravilo v `CLAUDE.md`): odklenjeni nivoji, zvezdice, stroji, vijaki, nakupi, nastavitve
  izbire, odkritja v priročniku in rekordi gredo prek `shared/progress.js` (`cloudSync`, vzorec `games/skoki/cloud.js`
  ali `games/gneca/`) v `game_saves`; `localStorage` je le predpomnilnik. Brez lastnega SQL-a.

### Prosta igra in dnevni izziv
- **Prosta igra:** izbereš svet (teren), število valov (5–40), težavnost (Lahka / Normalna / Težka / Peklenska: HP in
  gostota rjavcev), kateri rjavci se lahko pojavijo (kljukice iz odkritih), začetne ingote, »neskončni ingoti« da/ne
  (peskovnik, brez točk in nagrad), hitrost ×1/×2. Uporabi samo odklenjene stroje. Seed je prikazan in deljiv (`?seed=`).
  Nagrada v vijakih le brez peskovniških nastavitev (in manjša).
- **Dnevni izziv:** `hub.dailySeed()` sestavi nivo iz gradnikov (generator v čistem modulu): teren, nabor rjavcev,
  urnik valov in **fiksen nabor 8 strojev** (vsi enako, ne glede na odklepe), 15 valov. Šteje prvi poskus za
  lestvico (`hub.submitScore`), naslednji so vadba. V testih ga avtopilot reši na vsaj 95 % od 200 seedov.

### Tehnika
- **Simulacija** (`sim.js`) brez DOM-a, **fiksen korak 30 Hz** (ali 60, odloči), naključje le iz seeda (`hub.rng` ali
  lasten PRNG v modulu), nič `Math.random`. Stanje je navaden objekt/polja, `step(state, commands)` je čista funkcija
  (ukazi: `postavi`, `odstrani`, `poberi`, `izberi`), `hash(state)` za teste in za 3. del (lockstep). Pobiranje
  ingotov je ukaz v simulaciji, ne le efekt v UI. Igra je zasnovana tako, da je ves vnos ukaz s korakom — 3. del na
  tem gradi multiplayer.
- Izstrelki so v simulaciji (zadetek z intervalom po x v isti vrsti), rjavci imajo HP + oklep (oklep vpije škodo
  prvi), upočasnitev, stanja (hodi, grize, skače, koplje, umira). Hitrost igre ×1/×2/×3 in pavza (P/Esc, gumb).
- **Avtopilot** (`autopilot.js`): preprosta hevristika (celice v zadnje stolpce, stiskalnice spredaj, zid v vrsto z
  najbolj nevarnim rjavcem, termit na skupino). Rabi se za teste in uglaševanje: **mora zmagati vse nivoje kampanje**
  z vsemi stroji, ki so v tistem trenutku odklenjeni. `?demo=1` pokaže avtopilota v igri.
- **Izris:** **Canvas 2D** (brez Three.js), `devicePixelRatio`, risanje v plasteh (tla, stroji, rjavci po vrstah od
  zadaj naprej, izstrelki, delci, ingoti, HUD). Animacije s transformacijami (nihanje pri hoji, »squash« ob strelu,
  tresenje stroja ob grizenju, beli blisk ob zadetku, delci prahu in iskric), tako da delujejo z AI slikami in z
  rezervno grafiko enako.
- **Postavitev:** v **ležečem** položaju in na namizju je mreža vodoravna (rjavci z desne). Na telefonu **v portretu**
  je mreža obrnjena: 5 stolpcev × 9 vrstic, rjavci prihajajo od zgoraj, tovarna in viličarji so spodaj, kartice
  strojev zgoraj v vrstici z drsenjem. Simulacija ostane enaka (preslikava samo v rendererju in vnosu). Preveri,
  kako se obnaša `shared/landscape-mode.js` (vklopi ga `hub.init`), in ga ne pokvari.
- `touch-action: none` na platnu, brez hover-only interakcij. Pavza ob skritem zavihku (`visibilitychange`).
- **Stran z drsniki** `?debug=1`: hitrost igre, neskončni ingoti, postavi poljubnega rjavca v vrsto, prikaži HP in
  hitboxe, FPS, preskoči val.

### Grafika
- **Rezervna grafika (obvezna, iz kode):** vsak stroj in rjavec je narisan s Canvas potmi (kovinski gradienti, kovice,
  cevi, preprosti obrazi rjavcev). Ozadja hal (tla iz pločevine z mrežo polj, stebri, žerjav pod stropom, trak z
  ingoti, okna; nočna hala temnejša s svetilkami). Igra mora biti brez AI slik popolnoma igralna in spodobna.
- **Grafika z AI (Codex; pravilo v `CLAUDE.md` → »Grafika z AI«):** `games/alu-obramba/art/` s podmapami:
  `alu-obramba/enote` (stroji in rjavci, 1:1, 512 px, `spec.alpha: true`, WebP), `alu-obramba/hale` (ozadja svetov
  1–2, 16:9, brez mreže — mrežo riše igra), `alu-obramba/kartice` neobvezno. Skupni slog: »svetla, igriva risana
  ilustracija, debele obrobe, mehko senčenje, kovinski odsevi aluminija, prijazni stroji z izrazom, smešni nerodni
  rjavci iz rje in prahu, brez besedila«. Rjavci in stroji so gledani rahlo s strani (tri četrt), obrnjeni proti
  nasprotni strani, da jih igra lahko zrcali. Najprej skupina 6–8 (3 stroji, 3 rjavci, 1 hala) za preverjanje sloga.
  Nastavitev »Grafika: ilustracije / klasična« (lokalna). Dodaj naslovno sliko igre v `games/hub/art/` (`art.config.js`).
  Če Codex ni na voljo ali zmanjka porabe: zapiši stanje v `art/STATUS.md` in nadaljuj z rezervno grafiko.

### Zvok
- **Kenney asseti (CC0):** zipi so že v `D:/Git/Brainstorm/kenney/`:
  - **Impact Sounds** ([kenney.nl/assets/impact-sounds](https://kenney.nl/assets/impact-sounds)) — zadetki profilov,
    udarec v kovino, grizenje stroja, termitni pok. Neobvezno: brez njega WebAudio sinteza.
  - **Interface Sounds** ([kenney.nl/assets/interface-sounds](https://kenney.nl/assets/interface-sounds)) — izbira
    kartice, postavitev, pobiranje ingota, napaka (premalo ingotov). Neobvezno.
  - **Music Jingles** ([kenney.nl/assets/music-jingles](https://kenney.nl/assets/music-jingles)) — zmaga, poraz, nov
    stroj, velik val. Neobvezno.
  - **Particle Pack** ([kenney.nl/assets/particle-pack](https://kenney.nl/assets/particle-pack)) — iskre, dim, prah za
    delce. **Neobvezno, zip še ni prenesen**; brez njega delci iz kode (krogi in črte).
  V repo le uporabljene datoteke (OGG, prek `games/<id>/sounds/`), vir v `CREDITS.md`, zipov ne. Kaj je v paketu,
  preveri v zipu, ne predpostavljaj.
- **Glasba:** preprosta zanka iz WebAudio (ritem stroja: bas na takt, kovinski »klink« na dobo), med velikim valom
  hitrejša. Ločena drsnika za glasbo in efekte, utišanje.

### Postavitev zaslona in meni
- Glavni meni: Kampanja (zemljevid), Prosta igra, Dnevni izziv, Skladišče, Priročnik, Nastavitve, lestvica
  (`ui.leaderboard`). Konec nivoja z `ui.results` (zvezdice, vijaki, odklepi).
- HUD: števec ingotov in kartice strojev (cena, ohlajanje kot zatemnitev od spodaj, premalo ingotov = sivo),
  odstranjevalec, pavza, hitrost, merilec napredka nivoja.
- Telefon (375×812 portret in ležeče) in namizje. Veliki cilji (vsaj 44 px).

### Hub
- **Dosežki (vsaj 8, v `shared/achievements.js`):** `prva-izmena` (končaj nivo 1-1), `livarna` (končaj svet 1),
  `nocna-izmena` (končaj svet 2), `brez-vilicarja` (zmagaj nivo brez uporabe viličarja), `varcno` (zmagaj nivo z
  največ 2 vrstama strojev), `velikan` (premagaj oksidnega velikana), `zvezdice-20` (20 zvezdic), `priročnik` (odkrij vse
  stroje in rjavce 1. dela), `dnevni-3` (3 zvezdice na dnevnem izzivu).
- **XP (`hub.awardXp`):** 15 za odigran nivo, +25 za zmago, +15 za 3 zvezdice, +40 za dnevni izziv.
- **`hub.reportGame({ won, players: 1, score, daily })`** po vsakem odigranem nivoju (tudi v prosti igri, ne v peskovniku).
- `hub.reportEvent`: `alu-obramba:win`, `alu-obramba:stars`, `alu-obramba:kills`, `alu-obramba:waves`.
- **Naloge** v `games.json`: e »Zmagaj nivo Alu obrambe«, m »Uniči 100 rjavcev«, h »Na dnevnem izzivu Alu obrambe dobi
  3 zvezdice«, w »Zmagaj 10 nivojev Alu obrambe ta teden«.

### Moduli (predlog)
`balance.js` (vse številke), `units.js` (definicije strojev), `enemies.js` (definicije rjavcev), `sim.js` (stanje,
`step`, valovi, izstrelki, trki, viličarji, konec), `waves.js` (urnik iz JSON in seeda), `level.js` (nalaganje in
validacija), `daily.js` (generator), `score.js`, `autopilot.js`, `progress.js` / `cloud.js` (napredek online),
`shop.js` (skladišče), `render.js` + `render/` (hala, stroji, rjavci, delci, preslikava portret/ležeče), `art.js`
(nalaganje AI slik z rezervo), `input.js`, `audio.js`, `ui-game.js` (meni, zemljevid, izbira strojev, priročnik,
HUD), `game.js` (vstop).

### Testi (`tests/alu-obramba.js`, vključi v `tests/tests.js`)
- Determinizem: isti seed + isti ukazi → isti `hash` po 5000 korakih.
- Izstrelki zadenejo prvega rjavca v vrsti; oklep se porabi pred HP; upočasnitev, termit 3×3, kalup, brusni trak,
  škarje, magnet sname opremo, lestev in skakač, kopač hodi desno, velikan vrže malega rjavca.
- Viličar enkrat na vrsto, poraz brez viličarja; ingoti (padanje, zbledenje, pobiranje kot ukaz, celica).
- Točke in zvezdice; validacija vseh JSON nivojev; avtopilot zmaga vse nivoje svetov 1–2 in ≥ 95 % od 200 dnevnih seedov.
- Shranjevanje in združevanje napredka (lokalno + oblak, novejše zmaga, vijaki se ne podvojijo).

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija za to igro: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja (tudi »Grafika z AI« in »Prompti« → Kenney).
2. `shared/README.md` — API (`hub`, `room`, `ui`) s primeri.
3. `games/reakcija/` — referenčna igra; `games/gneca/` (simulacija s fiksnim korakom, nivoji v JSON, avtopilot,
   delavnica, dnevni generator); `games/skoki/cloud.js` in `shared/progress.js` (napredek online);
   `games/arkana/art/` (AI grafika z rezervo).

### Tehnično
- Igra v `games/alu-obramba/`, **brez build koraka**, ES moduli, relativne poti, besedila v slovenščini.
- `<body class="mg">`, `<link rel="stylesheet" href="../../shared/ui.css">` in `../../shared/cosmetics.css`, svoj CSS le za posebnosti igre.
- `import { hub, ui } from '../../shared/hub.js'`; `await hub.init({ gameId: 'alu-obramba' })`; `ui.header({ title })`.
- Uporabi `shared/` za profil, XP (`hub.awardXp`), dosežke (`hub.unlock`), lestvice (`hub.submitScore`,
  `ui.leaderboard`), dnevni seed (`hub.dailySeed`, `hub.rng`), konec igre (`ui.results`), `ui.toast`, `ui.modal`, `ui.countdown`.
- **Po vsaki odigrani igri pokliči `hub.reportGame({ won, players, score, daily })`**. Posebne dosežke za naloge
  sporoči s `hub.reportEvent('alu-obramba:<ime>', vrednost)`; igra v `games.json` doda svoje predloge nalog (`quests`).
- Lastne tabele niso potrebne (napredek gre v `game_saves`). Če jih vseeno potrebuješ: `supabase/games/alu-obramba.sql`
  (idempotentno, RLS, predpona `alu_`), migracija prek Supabase MCP in `get_advisors`; sicer zapiši v `PROGRESS.md`.
- Čisto logiko daj v ločene module brez DOM-a in dodaj teste v `tests/tests.js`.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni (tudi vsi obstoječi testi).
4. Ročno odigraj vsaj 5 nivojev (1-1, 1-5, 1-10, 2-1, 2-10; tudi poraz in viličar), prosto igro in dnevni izziv;
   preveri `?debug=1`, `?demo=1` in `?offline=1`; napredek preživi osvežitev.
5. Izgled na **telefonu (375×812 portret in 812×375 ležeče)** in **namizju**: posnemi zaslone, sam jih preglej in
   popravi, kar je neurejeno. Izmeri FPS pri polni mreži in 40 rjavcih (cilj 60 namizje, ≥ 40 telefon).
6. V `games.json` dodaj vnos `alu-obramba` kot **`live`** (opis, oznake, naloge; preveri, da test sheme uspe).
7. Posodobi `PROGRESS.md`, napiši `games/alu-obramba/README.md` (kontrole, stroji, rjavci, format nivoja, kako dodati
   nivo, stroj ali rjavca, `balance.js`, avtopilot), dodaj igro v korenski `README.md`, vir zvokov in slik v
   `CREDITS.md` in **stanje prompta**: vrstica na vrhu → ✅ s commitom, vrstica v `prompts/README.md` (in seznam
   »Kaj lahko poženem zdaj«: 81 ven, 82 in 83 noter), oznaka pri točki 58 v `PREDLOGI-IGER.md`.
8. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

### Na koncu: posodobi naslednje prompte
V `prompts/82-alu-obramba-svetovi.md`, `83-alu-obramba-dvoboj.md` in `84-alu-obramba-urejevalnik.md` dopiši razdelek
**»Spoznanja iz 1. dela«**: dejanska imena modulov in funkcij, format nivoja in ukazov, izmerjena zmogljivost,
uglašene številke, kaj ni bilo narejeno (to gre v 82 kot prvo nalogo).

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati, kaj (če kaj) moram narediti v Supabaseu, katere
AI slike so narejene in katere manjkajo, kaj ni bilo preverjeno.
