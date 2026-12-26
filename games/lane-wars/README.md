# Lane wars skozi dobe

Pošiljaj enote po stezi, postavi stolpe na bazo in z izkušnjami odpiraj nove dobe, od kamene dobe do vesolja. Zdaj: en igralec proti AI
(3 težavnosti × 3 osebnosti) s kovačnico, rudnikom in dnevnim izzivom, izrisom petih dob, učinki, zvokom in namigi. Igra je `"live"`, v hub oddaja prek `report.js`.
Pravila, odločitve in dnevnik ravnovesja: [`prompts/lane-wars/NACRT.md`](../../prompts/lane-wars/NACRT.md).

- **Naslov:** `?ai=napadalec|zbiralec|stolpar&tezavnost=lahko|srednje|tezko` začne takoj; `?debug=1` doda ×4, zlato, takojšnjo dobo, polnjenje napada in izpis stanja.
- **Simulacija** (`sim.js`) je deterministična: 20 korakov na sekundo, cela števila, stanje je čist JSON. `x` enote je razdalja od lastne baze. Stanje menja samo `step(st, ukazi)`;
  vrnjeni dogodki so le za prikaz. Pripravljeno brez vmesnika: več stez (`lanes`), cilji (`goals`), ljudstvo (`faction`), spremembe pravil (`mods`).
- **Izris:** vse risbe gredo skozi `sprites.js` (`createSprites().unit/base/tower` vrne sličico, `icon` sliko za gumb); to je klasična grafika in rezerva, kadar slike ni. Učinki, pasice in zvoki berejo samo dogodke simulacije,
  stanja ne spreminjajo. Moja stran je svetla s polnimi znaki, nasprotnikova temna z obrobljenimi, zato se ločita tudi v sivinah. `prefers-reduced-motion` izklopi stresljaj in zaustavitev ter zmanjša število delcev.
- **Naslikani liki** (`art/`): Codex nariše list z deli, izrezi in sklepi so v `art/liki.js` (stolpi: `art/stolpi.js`), opisi za risanje v `art/opisi.js`. Gib določa tip enote (`TIP` v `gibi.js`: sekač, puška, lok, met, ščit, jezdec, top, vozilo, mech), ne posamezna enota.
  Nova enota: opis, slika, vnos v `LIKI`, tip in vrstica v `HOJA` ter `NAPAD`; nato pregled v `art/pregled.html?doba=1…5` (`?lik=<id>`, v konzoli `trak('hoja', 0, 60, 12)` pokaže zaporedne sličice). Ikone gumbov nastanejo iz istih delov. Nastavitev »Grafika« preklopi na klasično.
- **Naložbe:** kovačnica (`smith`) spremeni `s.def` prek `smithed()`, zato vsi berejo številke z `unitOf`; rudnik (`mine`) velja do 5:00. **Spremembe pravil** za eno stran: samo pravila iz `SIDE_RULES` v `mods.js`, v simulaciji jih beri z `ruleOf(s, …)`, ne iz `RULES`.
- **Dnevni izziv:** `dailyOf(dan)` določi vse pogoje, `createTries` (`cloud.js`) porabi poskus ob začetku. `?debug=1` poskusa ne porabi in v hub ne oddaja.
- **Namigi** (`hints.js`): največ pet v prvi partiji; opravljeni ali preskočeni se izklopijo (lokalna nastavitev), v meniju jih igralec vklopi znova.
- **Po spremembi številk, enot ali AI:** `node tests/run-node.mjs lane-wars` in `node tools/lane-wars-tune.mjs` (~1 min; `--hitro` ~20 s).

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (23 modulov, 2435 vrstic). Preberi to, nato samo module, ki jih spreminjaš
(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs lane-wars`.

| Modul | Vrstic | Vloga | Glavni izvozi |
|---|---|---|---|
| `ai.js` | 143 | AI kot generator ukazov; osebnost (napadalec, zbiralec, stolpar) je ločena od težavnosti (lahko, srednje, tezko). | `PERSONAS`, `LEVELS`, `value`, `specialHits`, `createAi`, `playMatch` |
| `audio.js` | 81 | zvoki iz WebAudio sinteze po orožjih in dobah, s skupno glasnostjo, omejitvijo hkratnih glasov in utišanjem (glasba pride v fazi 10). | `createAudio` |
| `balance.js` | 97 | vse številke pravil, enot, stolpov, posebnih napadov in dob ter lastnosti enot (traits). | `TPS`, `G`, `sec`, `RULES`, `BEATS`, `BEATEN_BY` … (+5) |
| `buildings.js` | 58 | risbe baz petih dob in desetih stolpov; kliče jih samo sprites.js, ki jim doda obrobo in predpomnilnik. | `createBuildings` |
| `cloud.js` | 21 | napredek online (shared/progress.js → game_saves, slot »napredek«); zdaj samo dnevni poskusi, faze 07 in 08 dodajo svoje. | `CLOUD_RULES`, `createTries`, `startCloud` |
| `commands.js` | 47 | preverjanje ukazov igralca, AI ali omrežja; vrne '' ali razlog zavrnitve v slovenščini. | `mineLate`, `specialWait`, `check` |
| `daily.js` | 55 | dnevni izziv (čista logika): iz dneva določi nasprotnika, začetno dobo in modifikator, izračuna točke in vodi poskuse. | `DAILY_MODS`, `DAILY_LEVEL`, `dailyOf`, `dailyScore`, `newTry`, `checkTry` … (+1) |
| `fx.js` | 80 | vizualni učinki na stezi (izstrelki po orožjih, eksplozije, dim, iskre, prah, številke, padci); samo prikaz, naključje je tu dovoljeno. | `STYLE`, `createFx` |
| `game.js` | 178 | vstop (hub, meni, izbira težavnosti in osebnosti), zanka s pavzo in ×1/×2, konec igre z rezultati. | — |
| `gibalec.js` | 43 | izbira giba za vsako enoto (hoja po prevoženi poti, mirovanje, napad po napovedi udarca, padec) in mehki prehodi med njimi. | `createGibalec` |
| `gibi.js` | 175 | gibi likov iz delov kot čista logika (hoja brez drsenja, mirovanje, napad z udarcem ob času 0, padec) in napoved udarca iz stanja simulacije. | `kljuci`, `zmes`, `kolk`, `noga`, `TIP`, `HOJA` … (+13) |
| `hints.js` | 40 | največ pet kratkih namigov ob pravem trenutku prve partije (enota, protiukrep, stolp, nova doba, posebni napad); poln vodič pride v fazi 10. | `HINTS`, `createHints` |
| `lutke.js` | 148 | liki iz delov — naloži sliko z deli (art/), pobarva stran, razreže nogo na tri člene in nariše držo iz gibi.js. | `pobarvaj`, `nalozi`, `razrezi`, `narisi`, `POLJE_STOLPA`, `narisiStolp` … (+2) |
| `mods.js` | 56 | spremembe pravil { target, stat, mul / add } za eno stran, razrešene ob createState in shranjene v stanju. | `SIDE_RULES`, `resolveMods`, `unitOf`, `towerOf`, `specialOf`, `ruleOf` … (+2) |
| `moments.js` | 60 | trenutki, ki morajo izstopati (nova doba, posebni napad, elita, ogrožena baza, zaostritev, konec): pasica, utrip roba in zvoki dogodkov. | `nameOf`, `createMoments` |
| `render.js` | 259 | pogled od strani (moja baza levo): kamera po stezi, izris stanja, stresljaj, zaustavitev ob velikem udarcu in zemljevidek z močjo vojsk. | `createView` |
| `report.js` | 34 | kaj partija pošlje v hub (XP, kovanci, lestvica, dogodki nalog, dosežki). | `LIVE`, `reportOf`, `send` |
| `scene.js` | 120 | ozadja petih dob v plasteh s paralakso (nebo, daljava, bližina, tla), vnaprej narisana ob menjavi dobe ali velikosti. | `PALETTE`, `createScene` |
| `sim.js` | 288 | čista deterministična simulacija (createState, step, hashState): 20 korakov na sekundo, cela števila, stanje je JSON. | `createState`, `spawn`, `pressure`, `front`, `unitDamage`, `step` … (+1) |
| `sprites.js` | 220 | proceduralni liki 20 enot, zveri in znaki razredov, z obrobo v predpomnilniku sličic; edina pot do videza enot, baz in stolpov. | `SIDES`, `COLORS`, `INK`, `sign`, `FRAMES`, `createPen` … (+6) |
| `stats.js` | 50 | števci partije iz dogodkov simulacije (čista logika): moč vojske, najkoristnejša enota, vzroki izgub, nasvet ob porazu. | `clock`, `power`, `advice`, `createTally` |
| `ui-bar.js` | 143 | vmesnik med igro: zgornja vrstica, zlato in izkušnje, gumbi enot z razlogom, vrsta, stolpi, kovačnica in rudnik, nova doba, posebni napad, podatki … | `createBar` |
| `znaki.js` | 39 | ikone vmesnika v SVG (kovanec, izkušnje, zvok, pavza, krona elite) in ščit z znakom dobe; debela temna obroba kot pri likih. | `KOVANEC`, `IZKUSNJE`, `KRONA`, `PAVZA`, `NAPREJ`, `zvok` … (+8) |

**Testi:** `tests/lane-wars.js` (`node tests/run-node.mjs lane-wars`).
**Orodja:** `tools/lane-wars-tune.mjs`.
<!-- ZEMLJEVID-MODULOV:END -->
