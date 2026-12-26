# Lane wars skozi dobe

Pošiljaj enote po stezi, postavi stolpe na bazo in z izkušnjami odpiraj nove dobe, od kamene dobe do vesolja. Zdaj: en igralec proti AI
(3 težavnosti × 3 osebnosti), preprosta grafika. Igra je `"soon"`, v hub še ne oddaja in je dosegljiva samo prek naslova `games/lane-wars/`.
Pravila, odločitve in dnevnik ravnovesja: [`prompts/lane-wars/NACRT.md`](../../prompts/lane-wars/NACRT.md).

- **Naslov:** `?ai=napadalec|zbiralec|stolpar&tezavnost=lahko|srednje|tezko` začne takoj; `?debug=1` doda ×4, zlato, takojšnjo dobo, polnjenje napada in izpis stanja.
- **Simulacija** (`sim.js`) je deterministična: 20 korakov na sekundo, cela števila, stanje je čist JSON. `x` enote je razdalja od lastne baze. Stanje menja samo `step(st, ukazi)`;
  vrnjeni dogodki so le za prikaz. Pripravljeno brez vmesnika: več stez (`lanes`), cilji (`goals`), ljudstvo (`faction`), spremembe pravil (`mods`).
- **Po spremembi številk, enot ali AI:** `node tests/run-node.mjs lane-wars` in `node tools/lane-wars-tune.mjs` (~1 min; `--hitro` ~20 s).

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (9 modulov, 1050 vrstic). Preberi to, nato samo module, ki jih spreminjaš
(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs lane-wars`.

| Modul | Vrstic | Vloga | Glavni izvozi |
|---|---|---|---|
| `ai.js` | 117 | AI kot generator ukazov; osebnost (napadalec, zbiralec, stolpar) je ločena od težavnosti (lahko, srednje, tezko). | `PERSONAS`, `LEVELS`, `value`, `specialHits`, `createAi`, `playMatch` |
| `balance.js` | 94 | vse številke pravil, enot, stolpov, posebnih napadov in dob ter lastnosti enot (traits). | `TPS`, `G`, `sec`, `RULES`, `BEATS`, `BEATEN_BY` … (+5) |
| `commands.js` | 37 | preverjanje ukazov igralca, AI ali omrežja; vrne '' ali razlog zavrnitve v slovenščini. | `specialWait`, `check` |
| `game.js` | 158 | vstop (hub, meni, izbira težavnosti in osebnosti), zanka s pavzo in ×1/×2, kratki zvoki, konec igre. | — |
| `mods.js` | 41 | spremembe pravil { target, stat, mul / add } za eno stran, razrešene ob createState in shranjene v stanju. | `resolveMods`, `unitOf`, `towerOf`, `specialOf`, `ruleOf` |
| `render.js` | 137 | pogled od strani (moja baza levo) s kamero po stezi, zemljevidkom in učinki dogodkov simulacije. | `createView` |
| `sim.js` | 278 | čista deterministična simulacija (createState, step, hashState): 20 korakov na sekundo, cela števila, stanje je JSON. | `createState`, `spawn`, `pressure`, `front`, `unitDamage`, `step` … (+1) |
| `sprites.js` | 111 | proceduralni liki enot, baz in stolpov petih dob (Canvas 2D, preprosta grafika faze 02) ter znaki razredov. | `COLORS`, `sign`, `createSprites` |
| `ui-bar.js` | 77 | gumbi enot, vrste, stolpov, nove dobe in posebnega napada, izbira stolpa ter zgornja vrstica in bližnjice na tipkovnici. | `clock`, `createBar` |

**Testi:** `tests/lane-wars.js` (`node tests/run-node.mjs lane-wars`).
**Orodja:** `tools/lane-wars-tune.mjs`.
<!-- ZEMLJEVID-MODULOV:END -->
