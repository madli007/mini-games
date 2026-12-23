# Aluminijada

Potezna topniška bitka malih kovinarjev iz obratov Impola in Alcada: uničljiv teren, veter, vrv, voda. Načrt serije in pravila:
[`prompts/aluminijada/NACRT.md`](../../prompts/aluminijada/NACRT.md). Igra je še `"soon"`, zato ne kliče nagrad huba.

**Stanje (faza 04):** cela tekma proti 1–9 botom ali za 2–10 ekip na eni napravi (vsi proti vsem, po straneh, skupaj proti botom; prazna mesta lahko vodijo boti), 12 orožij, zaboji, mine, sodi, dvig vode, tri karte
(Stolpa S, Dvorišče M, Tovorna postaja L), nastavitve, vadba in podelitev. Sob še ni. Prikaz je Three.js 0.160.0 (import map v `index.html`), brez slik: vse je narisano v kodi, le napis Impol je datoteka.

- **Motor** (`engine/`) je ponovljiv: `step(s, { m: tipke, c: ukaz }) → dogodki`, 60 korakov na sekundo, brez `Math.sin`, `Math.random` in ure.
  Stanje je JSON; `s.T` (maska terena) in `s.karta` sta skriti lastnosti, `attach(stanje, karta)` ju sestavi iz karte in `s.ops`.
- **Koti** so 0–1023 (0 desno, 256 gor), moč 0–100. `s.teams[].p` in `u.a` hranita zadnjo namero.
- **Strani:** `s.strani` in `team.stran`; pri igri vsi proti vsem je vsaka ekipa svoja stran. Potezo menja `engine/turn.js`, zmago odloča `sidesAlive`.
- **Predmeti** (zaboj, mina, sod) so v `s.items` (`engine/items.js`), prosta mesta zanje išče `engine/spots.js`. Orožja s tarčo (nosilec, VPN) preverja
  `targetError` v `engine/target.js`; ukaz je `{ k: 'tarca', x, y, a }`, neveljavno mesto vrne dogodek `zavrnjeno` brez izgube zaloge.
- **Nastavitve** (`play/nastavitve.js`): `veljavne(surovo)` popravi shranjen zapis in vrne `tekma()` za `createGame` ter oceno trajanja.
- **Karta** (`data/maps/`) je seznam oblik in mest za začetek, ne slika. **Orožje** je vrstica v `data/weapons.js`.
- **Preizkus:** `?debug=1` (drsniki fizike, trki, preskok poteze, `window.alu`), `&seme=…` izbere seme. Izbrane vrednosti zapiši v `data/balance.js`.
- **Prikaz** (`view/`) stanje samo bere: `draw(state, events, camera, info)`. `polje.js` iz maske izračuna rob, globino, travo in snovi po kosih 256 × 256
  (po posegu samo zadete), `teren.js` je senčilnik; `gib.js` izračuna pozo, `lik.js` jo nariše iz delov v `deli.js` (nov videz lika = `deli.js`);
  `serija.js` nariše vse sličice v enem klicu. Imena in zdravje so HTML (`napisi.js`), zato so čitljiva pri vsaki povečavi.
- **Kakovost** (`view/kakovost.js`): Nizka, Srednja, Visoka, privzeto samodejno. Če nižja stopnja ne pomaga (zaslon je omejen na 30 sličic), se vrne prejšnja.
- **Ponovitev** (`play/ponovitev.js`) z motorjem znova odigra zapis poteze iz posnetka; tekme se ne dotakne. Pri `prefers-reduced-motion` je ni, prav tako ne tresenja.
- **Zvok** (`view/zvok.js`): Kenney iz `sounds/`, streli in poki sintetizirani; brez datotek ostane sinteza.
- **Boti** (`engine/bots.js`, poti v `engine/pot.js`, težavnosti in značaji v `data/boti.js`): `mislec(stanje, { t, z }, spomin)` je generator po kratkih kosih in vrne
  `{ zapis, opis }`; zapis se predvaja od prvega koraka stopnje »poteza«. `potezaBota` naredi isto naenkrat, `odigrajPotezo` pa potezo še odigra. Stanja ne spremeni,
  naključje je iz `s.rng` in številke poteze. `spomin` (navaden objekt ekipe) hrani zadnjo tarčo za popravek napake. `teams[i].bot` v nastavitvah motor prezre.
- **Ravnovesje in trajanje:** `node tools/aluminijada-sim.mjs` (tekme, `--orozja`, `--zadetki`); po spremembi orožij, pravil, kart ali botov. Privzetki in ocena v `play/nastavitve.js` so umerjeni z njim.
- Testi: `node tests/run-node.mjs aluminijada` (z `--hitro` brez dveh dolgih testov botov).

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (50 modulov, 4180 vrstic). Preberi to, nato samo module, ki jih spreminjaš
(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs aluminijada`.

| Modul | Vrstic | Vloga | Glavni izvozi |
|---|---|---|---|
| `data/balance.js` | 37 | vse številke fizike in pravil (enote, sekunde). | `B`, `B0` |
| `data/boti.js` | 19 | težavnosti in značaji botov kot podatki. | `TEZAVNOSTI`, `TEZAVNOST`, `ZNACAJI`, `botOf` |
| `data/maps/index.js` | 8 | seznam pripravljenih kart. | `MAPS`, `mapFor` |
| `data/maps/l1.js` | 32 | ročna karta »Tovorna postaja« (velikost L) za 6–10 ekip: trije otoki, žerjavne proge, skladišče in dolga dvorana pod zemljo. | — |
| `data/maps/m1.js` | 29 | ročna karta »Dvorišče« (velikost M): dva griča, jama, jeklena polica, most in voda na obeh straneh. | — |
| `data/maps/s1.js` | 25 | ročna karta »Stolpa« (velikost S): dva stolpa z nadstropji, ozek jašek z vodo na sredini in malo prostora. | — |
| `data/obrati.js` | 17 | ekipe (kratko in polno ime, barva, znak na čeladi, vzdevki kovinarjev). | `OBRATI`, `STRANI`, `OBRAT` |
| `data/weapons.js` | 34 | orožja kot podatki; vrsta (kind) pove, katero obnašanje jih izvede (engine/step.js). | `SKUPINE`, `WEAPONS`, `DRUGO`, `WEAPON`, `ZABOJI`, `VRSTE_ZABOJEV` |
| `engine/bots.js` | 328 | bot izbere mesto, orožje, kot in moč ter vrne zapis poteze (iste vnose kot človek). | `kotProti`, `mislec`, `potezaBota`, `odigrajPotezo` |
| `engine/hash.js` | 12 | odtis stanja in maske terena (FNV-1a) za primerjavo med napravami in v testih. | `hashText`, `hashMask`, `hashGame` |
| `engine/items.js` | 82 | predmeti na karti — zaboji (padalo, pobiranje), mine (bližina, 3 s) in sodi; padanje in odziv na zadetek. | `VIS`, `inItem`, `itemDist`, `addItem`, `dropCrate`, `hitItem` … (+2) |
| `engine/pot.js` | 75 | kam lahko pride kovinar — hoja s skoki in zamahi z vrvjo, preizkušeni na kopiji kovinarja z istim gibanjem kot v igri. | `okolje`, `hoja`, `zamahi` |
| `engine/rng.js` | 24 | naključje s stanjem v navadnem številu (mulberry32), da je stanje tekme čist JSON. | `seedOf`, `next`, `int`, `shuffle` |
| `engine/rope.js` | 90 | žerjavna kljuka — pripetje, nihanje, navijanje, ovijanje okoli vogalov in spust s hitrostjo. | `hookPoint`, `attach`, `release`, `moveRope` |
| `engine/shots.js` | 225 | pot izstrelka (ista funkcija za igro, napoved in bote; tudi odboji, kotaljenje in plazenje), žarek, udarec od blizu in eksplozija. | `bodyDist`, `launch`, `drop`, `spawn`, `flyShot`, `preview` … (+6) |
| `engine/spots.js` | 47 | začetna mesta kovinarjev, min in sodov — mesta iz karte, po potrebi dopolnjena s tlemi, ki jih najde sam. | `surfaces`, `landed`, `unitSpots`, `itemSpots` |
| `engine/state.js` | 66 | začetek tekme, posnetek stanja in nadaljevanje iz njega. | `attach`, `clone`, `MAX_UNITS`, `unitCounts`, `createGame` |
| `engine/step.js` | 107 | en korak igre (1/60 s): vnos { m: tipke, c: ukaz } → dogodki. | `step` |
| `engine/target.js` | 39 | orožja z mestom na karti — preverjanje mesta in izvedba (gradnja nosilca, prestavitev z VPN). | `legKot`, `targetError`, `useTarget` |
| `engine/terrain.js` | 139 | maska terena, oblike karte, posegi (krog, rov, pravokotnik, pas, vrni), žarek in normala tal. | `ZRAK`, `at`, `apply`, `build`, `normal`, `ray` |
| `engine/trig.js` | 19 | sinus in kosinus iz tabele za kote 0–1023 (polni krog; 0 = desno, 256 = gor). | `SIN`, `sin`, `cos`, `mirror`, `facesRight` |
| `engine/turn.js` | 129 | potek tekme — stopnje poteze (priprava, poteza, umik, umiritev, obracun, dogodek, konec), vrstni red po straneh, veter, zaboji, dvig vode, … | `secs`, `alive`, `teamAlive`, `activeUnit`, `sideOf`, `sidesAlive` … (+7) |
| `engine/unit.js` | 160 | gibanje kovinarja — hoja po klancu, skoki, padec s škodo in odriv ob eksploziji. | `LEVO`, `BODY_W`, `free`, `grounded`, `toAir`, `land` … (+2) |
| `engine/zapis.js` | 19 | zapis poteze — vnosi stisnjeni v [tipke, število korakov] in ukazi s korakom; isti za ponovitev, teste, bote in mrežo. | `createZapis`, `zapisi`, `vnosi` |
| `game.js` | 57 | vstop — meni (play/meni.js), začetek tekme ali vadbe. | — |
| `play/komentarji.js` | 58 | kratka obvestila po ozvočenju tovarne ob dogodkih; izbor je iz semena, brez ponavljanja. | `KOMENTARJI`, `Komentator` |
| `play/meni.js` | 110 | meni igre — proti botom ali na eni napravi (postavitev strani, ekipe, karta, pravila tekme, ocena trajanja), vadba in pravila z orožji. | `Meni` |
| `play/nastavitve.js` | 71 | nastavitve tekme (ekipe, strani, kovinarji, čas, zaboji, mine, voda, karta), privzetki po številu ekip in ocena trajanja. | `POSTAVITVE`, `IZBIRE`, `MAX_IME`, `privzeto`, `oceni`, `veljavne` … (+1) |
| `play/podelitev.js` | 23 | lestvica strani in nagrade tekme iz statistike motorja (čista logika). | `imeEkipe`, `lestvica`, `nagrade` |
| `play/ponovitev.js` | 38 | počasna ponovitev zadnjega zadetka iz posnetka stanja in zapisa vnosov poteze (motor jo odigra znova, tekme ne spreminja). | `odlocilni`, `Ponovitev` |
| `play/predogled.js` | 19 | slika karte za meni, narisana iz zapisa karte (platno 2D). | `predogled` |
| `play/tekma.js` | 217 | tekma ali vadba na eni napravi, tudi z boti — zanka s fiksnim korakom, predaja naprave, premor, zapis potez, obvestila, ponovitev zadnjega zadetka … | `Tekma` |
| `play/vnos.js` | 191 | tipkovnica, miška in dotik → isti vnosi za motor { m, c }. Namerjanje: smer potega = smer strela, dolžina = moč. | `Vnos` |
| `view/camera.js` | 44 | pogled na svet — mirno sledenje, samodejna in ročna povečava, ročni premik, tresenje. | `Camera` |
| `view/deli.js` | 198 | risbe delov kovinarja, orožij in učinkov (platno 2D, brez gibanja); AI slike lahko pozneje zamenjajo posamezen del. | `ton`, `SKUPNI`, `EKIPNI` |
| `view/gib.js` | 98 | gibanje kovinarja — iz stanja enote izračuna držo (stopala, roki, glava, orožje); ničesar ne riše in stanja ne spreminja. | `KORAK`, `spomin`, `korak`, `nagib`, `poza`, `MALICA` … (+2) |
| `view/hud.js` | 97 | ura, veter, zdravje ekip, orožje, omarica, gumbi in okna med igro (DOM nad platnom). | `znakStrani`, `Hud`, `esc` |
| `view/kakovost.js` | 51 | stopnje kakovosti prikaza, privzeta po napravi in samodejno znižanje pod 45 FPS. | `KAKOVOST`, `VRSTNI`, `zaznaj`, `Merilnik`, `Samodejna` |
| `view/lik.js` | 48 | sestavi kovinarja iz delov (deli.js) po drži (gib.js) in ga doda v sveženj ploščic. | `lik` |
| `view/naknadno.js` | 42 | naknadna obdelava — sij (bloom), odsev v vodi, popačenje udarnega vala in vinjeta. | `Naknadno` |
| `view/napisi.js` | 49 | imena in zdravje nad kovinarji ter leteči napisi (HTML nad platnom: ostri pri vsaki povečavi). | `Napisi` |
| `view/okolje.js` | 123 | nebo, tri plasti tovarne s paralakso (risane v kodi, napis Impol iz datoteke) in voda z valovi ter krogi pljuskov. | `Okolje` |
| `view/polje.js` | 136 | iz maske terena izračuna glajen rob, globino, travo, ožganost in deleže snovi za senčilnik; po posegu samo v zadetem delu. | `KOS`, `Polje` |
| `view/reziser.js` | 55 | kam gleda kamera — kovinar na potezi, izstrelek skupaj s predvideno tarčo, najpomembnejša eksplozija, izločeni. | `Reziser` |
| `view/serija.js` | 91 | skupni uniformi pogleda in luči, atlas delov ter sveženj ploščic (en izris za like, izstrelke in delce). | `U`, `VERT`, `LUCI`, `material`, `plosca`, `Atlas` … (+1) |
| `view/sum.js` | 32 | ponovljiva tekstura šuma 512 × 512 iz kode (R oblaki, G ščetkane črte, B celice, A drobno zrno). | `sum` |
| `view/teren.js` | 117 | teren iz tekstur po kosih 256 × 256 in senčilnik (gladek rob, trava, zemlja, brušena kovina, jeklo z zakovicami, led, žareči kraterji). | `Teren` |
| `view/ucinki.js` | 80 | delci s skupno mejo, luči (najmočnejše štiri), žarki, udarni valovi; vse nastane iz dogodkov motorja, stanja ne spreminja. | `Ucinki` |
| `view/view.js` | 284 | prikaz s Three.js — sestavi okolje, teren, kovinarje, učinke in naknadno obdelavo. | `View` |
| `view/zvok.js` | 89 | zvoki iz dogodkov motorja: vzorci Kenney (sounds/) in sintetizirani poki, izstrelek, voda, vrv; brez vzorca ostane sintetični ton. | `Zvok` |

**Testi:** `tests/aluminijada-boti.js`, `tests/aluminijada-pravila.js`, `tests/aluminijada.js` (`node tests/run-node.mjs aluminijada`).
**Orodja:** `tools/aluminijada-sim.mjs`.
<!-- ZEMLJEVID-MODULOV:END -->
