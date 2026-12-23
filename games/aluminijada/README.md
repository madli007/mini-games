# Aluminijada

Potezna topniška bitka malih kovinarjev iz obratov Impola in Alcada: uničljiv teren, veter, vrv, voda. Načrt serije in pravila:
[`prompts/aluminijada/NACRT.md`](../../prompts/aluminijada/NACRT.md). Igra je še `"soon"`, zato ne kliče nagrad huba.

**Stanje (faza 01):** dva obrata na eni napravi, 1–4 kovinarji na ekipo, karta Dvorišče, orožja Kovičnik, Sodček, Žebljalnik, Kovaško kladivo in
Žerjavna kljuka. Prikaz (`view/view.js`, `teren.js`, `lik.js`) je začasen Canvas 2D; faza 02 ga zamenja, vmesnik `draw(state, events, camera, info)` ostane.

- **Motor** (`engine/`) je ponovljiv: `step(s, { m: tipke, c: ukaz }) → dogodki`, 60 korakov na sekundo, brez `Math.sin`, `Math.random` in ure.
  Stanje je JSON; `s.T` (maska terena) in `s.karta` sta skriti lastnosti, `attach(stanje, karta)` ju sestavi iz karte in `s.ops`.
- **Koti** so 0–1023 (0 desno, 256 gor), moč 0–100. `s.teams[].p` in `u.a` hranita zadnjo namero.
- **Karta** (`data/maps/`) je seznam oblik in mest za začetek, ne slika. **Orožje** je vrstica v `data/weapons.js`.
- **Preizkus:** `?debug=1` (drsniki fizike, trki, preskok poteze, `window.alu`), `&seme=…` izbere seme. Izbrane vrednosti zapiši v `data/balance.js`.
- Testi: `node tests/run-node.mjs aluminijada`.

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (24 modulov, 1682 vrstic). Preberi to, nato samo module, ki jih spreminjaš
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
| `game.js` | 60 | vstop in meni (dva obrata na eni napravi). | — |
| `play/tekma.js` | 127 | tekma na eni napravi — zanka s fiksnim korakom, predaja naprave, kamera, premor, konec in zapis potez. | `Tekma` |
| `play/vnos.js` | 167 | tipkovnica, miška in dotik → isti vnosi za motor { m, c }. Namerjanje: smer potega = smer strela, dolžina = moč. | `Vnos` |
| `play/zapis.js` | 19 | zapis poteze — vnosi stisnjeni v [tipke, število korakov] in ukazi s korakom; isti za ponovitev, teste, bote in mrežo. | `createZapis`, `zapisi`, `vnosi` |
| `view/camera.js` | 38 | pogled na svet — mirno sledenje, ročni premik in povečava, tresenje. | `Camera` |
| `view/hud.js` | 70 | ura, veter, zdravje ekip, orožje, omarica, gumbi in okna med igro (DOM nad platnom). | `Hud`, `esc` |
| `view/lik.js` | 46 | začasen kovinar iz preprostih oblik (telo, čelada z znakom, noge, orožje v roki). | `lik` |
| `view/teren.js` | 41 | začasen izris maske terena na platno 1 : 1; po posegu osveži samo spremenjene pravokotnike. | `Teren` |
| `view/view.js` | 224 | začasen prikaz s Canvas 2D (faza 02 ga v celoti zamenja). | `View` |

**Testi:** `tests/aluminijada.js` (`node tests/run-node.mjs aluminijada`).
<!-- ZEMLJEVID-MODULOV:END -->
