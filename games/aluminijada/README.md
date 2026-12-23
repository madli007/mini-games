# Aluminijada

Potezna topniška bitka malih kovinarjev iz obratov Impola in Alcada: uničljiv teren, veter, vrv, voda. Načrt serije in pravila:
[`prompts/aluminijada/NACRT.md`](../../prompts/aluminijada/NACRT.md). Igra je še `"soon"`, zato ne kliče nagrad huba.

**Stanje (faza 02):** dva obrata na eni napravi, 1–4 kovinarji na ekipo, karta Dvorišče, orožja Kovičnik, Sodček, Žebljalnik, Kovaško kladivo in
Žerjavna kljuka. Prikaz je Three.js 0.160.0 (import map v `index.html`), brez slik: vse je narisano v kodi, le napis Impol je datoteka.

- **Motor** (`engine/`) je ponovljiv: `step(s, { m: tipke, c: ukaz }) → dogodki`, 60 korakov na sekundo, brez `Math.sin`, `Math.random` in ure.
  Stanje je JSON; `s.T` (maska terena) in `s.karta` sta skriti lastnosti, `attach(stanje, karta)` ju sestavi iz karte in `s.ops`.
- **Koti** so 0–1023 (0 desno, 256 gor), moč 0–100. `s.teams[].p` in `u.a` hranita zadnjo namero.
- **Karta** (`data/maps/`) je seznam oblik in mest za začetek, ne slika. **Orožje** je vrstica v `data/weapons.js`.
- **Preizkus:** `?debug=1` (drsniki fizike, trki, preskok poteze, `window.alu`), `&seme=…` izbere seme. Izbrane vrednosti zapiši v `data/balance.js`.
- **Prikaz** (`view/`) stanje samo bere: `draw(state, events, camera, info)`. `polje.js` iz maske izračuna rob, globino, travo in snovi po kosih 256 × 256
  (po posegu samo zadete), `teren.js` je senčilnik; `gib.js` izračuna pozo, `lik.js` jo nariše iz delov v `deli.js` (nov videz lika = `deli.js`);
  `serija.js` nariše vse sličice v enem klicu. Imena in zdravje so HTML (`napisi.js`), zato so čitljiva pri vsaki povečavi.
- **Kakovost** (`view/kakovost.js`): Nizka, Srednja, Visoka, privzeto samodejno. Če nižja stopnja ne pomaga (zaslon je omejen na 30 sličic), se vrne prejšnja.
- **Ponovitev** (`play/ponovitev.js`) z motorjem znova odigra zapis poteze iz posnetka; tekme se ne dotakne. Pri `prefers-reduced-motion` je ni, prav tako ne tresenja.
- **Zvok** (`view/zvok.js`): Kenney iz `sounds/`, streli in poki sintetizirani; brez datotek ostane sinteza.
- Testi: `node tests/run-node.mjs aluminijada`.

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (37 modulov, 2829 vrstic). Preberi to, nato samo module, ki jih spreminjaš
(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs aluminijada`.

| Modul | Vrstic | Vloga | Glavni izvozi |
|---|---|---|---|
| `data/balance.js` | 30 | vse številke fizike in pravil (enote, sekunde). | `B`, `B0` |
| `data/maps/index.js` | 4 | seznam pripravljenih kart. | `MAPS` |
| `data/maps/m1.js` | 29 | ročna karta »Dvorišče« (velikost M): dva griča, jama, jeklena polica, most in voda na obeh straneh. | — |
| `data/obrati.js` | 15 | ekipe (kratko in polno ime, barva, znak na čeladi, vzdevki kovinarjev). | `OBRATI`, `OBRAT` |
| `data/weapons.js` | 11 | orožja kot podatki; vrsta (kind) pove, katero obnašanje jih izvede (engine/shots.js, rope.js). | `WEAPONS`, `WEAPON` |
| `engine/hash.js` | 12 | odtis stanja in maske terena (FNV-1a) za primerjavo med napravami in v testih. | `hashText`, `hashMask`, `hashGame` |
| `engine/rng.js` | 24 | naključje s stanjem v navadnem številu (mulberry32), da je stanje tekme čist JSON. | `seedOf`, `next`, `int`, `shuffle` |
| `engine/rope.js` | 90 | žerjavna kljuka — pripetje, nihanje, navijanje, ovijanje okoli vogalov in spust s hitrostjo. | `hookPoint`, `attach`, `release`, `moveRope` |
| `engine/shots.js` | 139 | pot izstrelka (ista funkcija za igro, napoved in bote), žarek, udarec od blizu in eksplozija. | `bodyDist`, `launch`, `flyShot`, `preview`, `explode`, `dig` … (+3) |
| `engine/state.js` | 47 | začetek tekme, posnetek stanja in nadaljevanje iz njega. | `attach`, `clone`, `createGame` |
| `engine/step.js` | 84 | en korak igre (1/60 s): vnos { m: tipke, c: ukaz } → dogodki. | `step` |
| `engine/terrain.js` | 139 | maska terena, oblike karte, posegi (krog, rov, pravokotnik, pas, vrni), žarek in normala tal. | `ZRAK`, `at`, `apply`, `build`, `normal`, `ray` |
| `engine/trig.js` | 19 | sinus in kosinus iz tabele za kote 0–1023 (polni krog; 0 = desno, 256 = gor). | `SIN`, `sin`, `cos`, `mirror`, `facesRight` |
| `engine/turn.js` | 87 | potek tekme — stopnje poteze (priprava, poteza, umik, umiritev, obracun, konec), vrstni red, veter in zmagovalec. | `secs`, `alive`, `teamAlive`, `activeUnit`, `canUse`, `startTurn` … (+3) |
| `engine/unit.js` | 160 | gibanje kovinarja — hoja po klancu, skoki, padec s škodo in odriv ob eksploziji. | `LEVO`, `BODY_W`, `free`, `grounded`, `toAir`, `land` … (+2) |
| `game.js` | 73 | vstop in meni (dva obrata na eni napravi). | — |
| `play/ponovitev.js` | 38 | počasna ponovitev zadnjega zadetka iz posnetka stanja in zapisa vnosov poteze (motor jo odigra znova, tekme ne spreminja). | `odlocilni`, `Ponovitev` |
| `play/tekma.js` | 167 | tekma na eni napravi — zanka s fiksnim korakom, predaja naprave, premor, zapis potez, ponovitev zadnjega zadetka in konec. | `Tekma` |
| `play/vnos.js` | 167 | tipkovnica, miška in dotik → isti vnosi za motor { m, c }. Namerjanje: smer potega = smer strela, dolžina = moč. | `Vnos` |
| `play/zapis.js` | 19 | zapis poteze — vnosi stisnjeni v [tipke, število korakov] in ukazi s korakom; isti za ponovitev, teste, bote in mrežo. | `createZapis`, `zapisi`, `vnosi` |
| `view/camera.js` | 44 | pogled na svet — mirno sledenje, samodejna in ročna povečava, ročni premik, tresenje. | `Camera` |
| `view/deli.js` | 137 | risbe delov kovinarja, orožij in učinkov (platno 2D, brez gibanja); AI slike lahko pozneje zamenjajo posamezen del. | `ton`, `SKUPNI`, `EKIPNI` |
| `view/gib.js` | 95 | gibanje kovinarja — iz stanja enote izračuna držo (stopala, roki, glava, orožje); ničesar ne riše in stanja ne spreminja. | `KORAK`, `spomin`, `korak`, `nagib`, `poza`, `MALICA` … (+2) |
| `view/hud.js` | 83 | ura, veter, zdravje ekip, orožje, omarica, gumbi in okna med igro (DOM nad platnom). | `Hud`, `esc` |
| `view/kakovost.js` | 51 | stopnje kakovosti prikaza, privzeta po napravi in samodejno znižanje pod 45 FPS. | `KAKOVOST`, `VRSTNI`, `zaznaj`, `Merilnik`, `Samodejna` |
| `view/lik.js` | 48 | sestavi kovinarja iz delov (deli.js) po drži (gib.js) in ga doda v sveženj ploščic. | `lik` |
| `view/naknadno.js` | 42 | naknadna obdelava — sij (bloom), odsev v vodi, popačenje udarnega vala in vinjeta. | `Naknadno` |
| `view/napisi.js` | 47 | imena in zdravje nad kovinarji ter leteči napisi (HTML nad platnom: ostri pri vsaki povečavi). | `Napisi` |
| `view/okolje.js` | 123 | nebo, tri plasti tovarne s paralakso (risane v kodi, napis Impol iz datoteke) in voda z valovi ter krogi pljuskov. | `Okolje` |
| `view/polje.js` | 136 | iz maske terena izračuna glajen rob, globino, travo, ožganost in deleže snovi za senčilnik; po posegu samo v zadetem delu. | `KOS`, `Polje` |
| `view/reziser.js` | 51 | kam gleda kamera — kovinar na potezi, izstrelek skupaj s predvideno tarčo, najpomembnejša eksplozija, izločeni. | `Reziser` |
| `view/serija.js` | 91 | skupni uniformi pogleda in luči, atlas delov ter sveženj ploščic (en izris za like, izstrelke in delce). | `U`, `VERT`, `LUCI`, `material`, `plosca`, `Atlas` … (+1) |
| `view/sum.js` | 32 | ponovljiva tekstura šuma 512 × 512 iz kode (R oblaki, G ščetkane črte, B celice, A drobno zrno). | `sum` |
| `view/teren.js` | 117 | teren iz tekstur po kosih 256 × 256 in senčilnik (gladek rob, trava, zemlja, brušena kovina, jeklo z zakovicami, led, žareči kraterji). | `Teren` |
| `view/ucinki.js` | 80 | delci s skupno mejo, luči (najmočnejše štiri), žarki, udarni valovi; vse nastane iz dogodkov motorja, stanja ne spreminja. | `Ucinki` |
| `view/view.js` | 230 | prikaz s Three.js — sestavi okolje, teren, kovinarje, učinke in naknadno obdelavo. | `View` |
| `view/zvok.js` | 68 | zvoki iz dogodkov motorja: vzorci Kenney (sounds/) in sintetizirani poki, izstrelek, voda, vrv; brez vzorca ostane sintetični ton. | `Zvok` |

**Testi:** `tests/aluminijada.js` (`node tests/run-node.mjs aluminijada`).
<!-- ZEMLJEVID-MODULOV:END -->
