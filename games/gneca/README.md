# Gneča

Mobilni »crowd« strelec: spodaj je tvoj **top**, ki strelja majhne tekače. Ti gredo skozi **vrata z množitelji**,
se spopadejo s **sovražno hordo** in podrejo **sovražni stolp** na vrhu steze. Kampanja s 40 nivoji v štirih
sklopih (Puščava, Kanjon, Tovarna, Zima; zadnji trije s šefom), topovi in kostumi v trgovini, **delavnica** z nadgradnjami in **dnevni nivo** s fiksnimi nadgradnjami.

- Prompt: [`prompts/40-gneca.md`](../../prompts/40-gneca.md) (1. del), [`prompts/44-gneca-dvoboj.md`](../../prompts/44-gneca-dvoboj.md) (Tovarna, Zima, trgovina). Igra je za enega igralca.
- Three.js **0.187.0** (importmap v `index.html`; Krogla je še na 0.160.0). Nebo in okolje za odseve ter izrisovalnik s kakovostjo uvozi iz `shared/gfx/` (`shared/gfx/README.md`). Naknadna obdelava teče na stopnji Ultra.

**Zvok:** `audio.js` predvaja AI posnetke iz `sounds/` (seznam `zvok/zvok.config.js`, orodje `tools/zvok.mjs`): glasbo za meni in igro ter velikana, padec stolpa,
zmago in poraz; brez njih sintezo (glasbe takrat ni). Strel, »pop« in udarec so vedno iz kode in zelo tihi, zato je glasba med igro tišja.

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (29 modulov, 3992 vrstic). Preberi to, nato samo module, ki jih spreminjaš
(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs gneca`.

| Modul | Vrstic | Vloga | Glavni izvozi |
|---|---|---|---|
| `audio.js` | 143 | zvok igre. Pogosti zvoki (strel, »pop«, udarec) so WebAudio sinteza, omejeni na enega na nekaj deset ms; velikana, padec stolpa, fanfara in poraz … | `Audio` |
| `autopilot.js` | 129 | preprost igralec za teste in ?demo=1. Ves čas strelja, velikana izstreli takoj, ko je merilec poln, top pa postavi na x, pri katerem bi namišljena … | `pathValue`, `createAutopilot`, `playOut` |
| `balance.js` | 90 | vse številke igre na enem mestu (brez DOM-a). | `B`, `runnerRadius` |
| `daily.js` | 94 | dnevni nivo iz seeda (čista logika). | `DAILY`, `dailyLevel` |
| `elements.js` | 39 | ritem elementov sklopov Tovarna in Zima kot čiste funkcije časa (trak, stiskalnica, snežna kepa, vrata z urnikom in menjavo). | `beltPush`, `pressAt`, `ballAt`, `gateOpen`, `swapIndex` |
| `game.js` | 370 | vstop. Hub (profil, XP, dosežki, lestvica, naloge), napredek (zobniki, nadgradnje, zvezdice: shared/storage.js + hub.writeSave → Supabase tabela … | — |
| `grid.js` | 63 | prostorska mreža (celice cell × cell) za iskanje sosedov. | `Grid` |
| `input.js` | 90 | vnos → { tx, fire, giant } za sim.step. | `Input` |
| `level.js` | 157 | nalaganje, privzete vrednosti in validacija nivoja (JSON v games/gneca/levels/). | `OPS`, `OP_LABEL`, `OBSTACLES`, `THEMES`, `MAX_GATES`, `gateLabel` … (+5) |
| `oprema.js` | 106 | videz topa in kostumi tekačev iz trgovine (samo videz; ključi = value.key v shared/cosmetics.js) in 2D predogled za trgovino. | `TOPOVI`, `KOSTUMI`, `opremaIz`, `predogled` |
| `render/decor.js` | 106 | okolica Tovarne in Zime. | `buildDecor` |
| `render/figures.js` | 98 | lik tekača (telo kot kapsula, oči) kot InstancedMesh za vse tekače ene strani. | `Crowd` |
| `render/fx.js` | 90 | delci (»puf« ob spopadu, iskrice ob množenju, razbitine stolpa) kot en InstancedMesh in kratki sledi strelov stolpičev (LineSegments). | `Particles`, `Tracers` |
| `render/kanjon.js` | 100 | okolica Kanjona iz kode. | `buildKanjon` |
| `render/lane.js` | 243 | steza, okolica, top, sovražni stolp, vrata (prosojne plošče z napisom iz canvas teksture), ovire in stolpiči. | `labelTexture`, `Tag`, `buildLane` |
| `render/looks.js` | 44 | videz tem (nebo za shared/gfx/nebo.js, svetloba, naknadna obdelava na Ultra, barvi tal in skal). | `SIDE`, `LOOKS`, `lookFor` |
| `render/oblike.js` | 34 | pomočniki za geometrije z barvami oglišč, združene v en klic risanja (oprema, okolica, stolp). | `part`, `join`, `spremeni` |
| `render/okolica.js` | 225 | skupni deli okolice vseh tem: valovita tla, kamnita cesta, robniki, razporejanje (InstancedMesh), prah in dim ter oblike, ki jih rabi več tem … | `TAU`, `gladko`, `nakljucje`, `platno`, `valovi`, `kamnitaCesta` … (+5) |
| `render/puscava.js` | 89 | okolica Puščave iz kode. | `buildPuscava` |
| `render/skins.js` | 92 | 3D oblike opreme iz trgovine (pokrivala in oči tekačev kot ena geometrija z barvami oglišč, oblike topa) ter ledena krona ledenih velikanov. | `hatGeometry`, `iceCrown`, `eyesGeometry`, `buildCannon` |
| `render/stolp.js` | 76 | sovražna utrdba (vse teme). | `buildStolp` |
| `render/stroji.js` | 116 | izris elementov Tovarne in Zime (tekoči trak, stiskalnica, led, snežna kepa) in dodatki na vratih (semafor vrat z urnikom, ledeni ovoj). | `isMachine`, `buildMachine`, `gateExtras` |
| `render/tovarna.js` | 91 | okolica Tovarne iz kode (k modelom Kenney iz decor.js). | `buildTovarna` |
| `render/zima.js` | 63 | okolica Zime iz kode (k modelom Kenney iz decor.js). | `tlaZime`, `buildZima` |
| `render.js` | 208 | izris s Three.js 0.187.0 (CDN, importmap v index.html). | `Renderer` |
| `score.js` | 53 | točke in zvezdice nivoja (čista logika). | `scoreOf`, `starsOf`, `resultOf`, `gearsFor` |
| `sim.js` | 658 | deterministična 2D simulacija (x, z), fiksen korak 60 Hz, brez DOM-a in brez Three.js. | `defaultParams`, `createState`, `step`, `hashState`, `timeLeft`, `addUnit` … (+3) |
| `ui-game.js` | 225 | meni (zemljevid sklopov z zvezdicami, delavnica, dnevni nivo, lestvica, dosežki), HUD med igro, debug drsniki in povzetek ob koncu. | `ACH`, `renderMenu`, `levelName`, `Hud`, `debugPanel`, `resultHtml` |
| `upgrades.js` | 100 | nadgradnje delavnice (cene in učinek na parametre simulacije) in napredek igralca (zvezdice, zobniki). | `UPGRADES`, `MAX_UPGRADES`, `NO_UPGRADES`, `upgradeCost`, `paramsFor`, `newProgress` … (+5) |

**Podatki:** `levels/` (41 JSON), `zvok/` (3 JSON).
**Testi:** `tests/gneca.js`, `tests/gneca2.js` (`node tests/run-node.mjs gneca`).
**Orodja:** `tools/gneca-tune.mjs`.
<!-- ZEMLJEVID-MODULOV:END -->

## Kontrole

| | Telefon | Namizje |
|---|---|---|
| Strel | drži prst na **spodnji polovici** zaslona | drži miško ali **preslednico** |
| Premik topa | vleci levo-desno (relativno, kjerkoli spodaj) | vleci z miško ali **←/→**, **A/D** |
| Velikan | gumb 🗿 desno spodaj (ko je merilec poln) | **G** ali gumb 🗿 |
| Pavza | ⏸ | **P** ali **Esc** |

Nivo se začne ob prvem dotiku (prej stoji). V delavnici lahko vklopiš »Velikan samodejno«.

## Pravila

- Top strelja `fireRate` tekačev na sekundo (8, z nadgradnjo do 13). Vsak strel polni merilec velikana (40, z nadgradnjo do 20).
- **Vrata** (pravokotni pas čez del steze, širina `w`):

  | Vrata | Učinek na tekača (hp `h`) | Opomba |
  |---|---|---|
  | `×N` | nastane `N − 1` kopij z enakim hp | združen tekač se pomnoži cel |
  | `+N` | iz zaloge `N` potegne `min(h, preostanek)` novih | ko je zaloga prazna, vrata ugasnejo |
  | `−N` | prvih `N` tekačev (hp) umre | nato vrata ugasnejo |
  | `÷N` | od vsakih `N` tekačev preživi en | (števec na vratih) |

  **Vsak tekač gre skozi ista vrata samo enkrat** (bitna maska `mask`, en bit na vrata, največ 32 vrat na nivo);
  potomci podedujejo masko. Velikan gre skozi vrata brez učinka (ne množi se, `−` mu ne škodi).
  Vrata so lahko **premična** (`move: { amp, speed, phase }`, sinus) in **spremenljiva** (`change: { after, to, op? }`
  — po `after` prehodih dobijo novo vrednost).
- **Spopad:** moj in sovražni lik se ob dotiku odštejeta hp proti hp (tekač 1 : 1, velikan 30 HP preživi 29 tekačev).
  Sovražniki zavijejo k mojim tekačem pred sabo (`attract`), moji rahlo k njim.
- **Ovire:** ograja (`fence`) odriva vse k bližjemu robu; valjar (`roller`) in žaga (`saw`) ubijeta moje tekače, velikan je imun.
  **Stolpiči** ob stezi streljajo na najbližjega mojega tekača; podreš jih z dotikom (tekač vzame svoj hp, velikan 10).
- **Tovarna:** trak (`belt`) nosi like bočno, stiskalnica (`press`) v ritmu zmečka moje tekače, vrata z urnikom (`cycle`) se
  odpirajo in zapirajo (zaprta ne učinkujejo). Šef vsakih 7 s zamenja vrata pred stolpom (`swap`).
- **Zima:** na ledu (`ice`) liki drsijo in se manj ločujejo; snežna kepa (`snowball`) se kotali proti topu, raste in podira moje
  tekače, velikan jo razbije. Zamrznjena vrata (`frozen`) začnejo delovati po toliko prehodih (velikan šteje za 10). **Ledeni velikan**
  (`frost` pri valu) vrata, skozi katera gre, spet zamrzne za 12 prehodov.
- **Stolp:** moj tekač mu vzame svoj hp, velikan 10. **Zmaga**, ko pade. **Poraz:** 5 sovražnikov pride do topa
  (sovražni velikan šteje 5) ali poteče čas.
- **Meja:** največ `cap` (600) živih likov na stran. Nad mejo se nov tekač **združi** v najbližjega (hp se sešteje,
  polmer zraste do 0,62). Stanje je v tipiziranih poljih (`Float32Array`, `Uint32Array` za maske).
- **Točke** (`score.js`): zmaga 1000 + 20 na preostalo sekundo + 1 na uničenega sovražnika (do 800) + do 500 za škodo
  stolpu − 2 na tekača, izgubljenega v `−`/`÷` (do −600). Zvezdice: 1 za zmago, 2 in 3 ob mejah `stars` nivoja.
- **Zobniki** ⚙️ (valuta delavnice, ločena od kovancev): 12 za vsako novo zvezdico, 4 za zmago, dnevni nivo 10 + 2 na zvezdico (prvi poskus).
- **Dnevni nivo:** `daily.js` sestavi nivo iz seeda (`hub.dailySeed()`), nadgradnje so fiksne (`B.dailyUpgrades`).
  Moč (`DAILY` v `daily.js`) je uglašena s »človeškim« avtopilotom: zmaga ~94 % dni, 3★ ≈ zgornjih 20 % popolne igre.
  Za lestvico šteje prvi poskus (`hub.submitScore`), ostali so vadba.

## Napredek (online)

Zobniki, nadgradnje, zvezdice in dnevni poskusi so en JSON (`upgrades.js`: `newProgress`, `sanitizeProgress`).
Shranjen je **lokalno** (`shared/storage.js`, ključ `gneca:prog:<userId>`) in **na strežniku** prek `hub.writeSave`
(Supabase: skupna tabela `game_saves`, `game = 'gneca'`, v `supabase/schema.sql`; offline: `localStorage` `db:saves`).
Ob nalaganju se vzame novejši zapis (večji `rev`), tako da napredek sledi igralcu na vse naprave.

## Format nivoja (`levels/*.json`)

```json
{
  "id": "p04", "name": "Premična vrata", "set": "puscava", "theme": "puscava",
  "length": 55, "width": 10, "time": 90, "towerHp": 305, "boss": false,
  "hint": "Vrata ×3 se premikajo. Lovi jih!",
  "gates": [
    { "x": 0, "z": 14, "w": 3, "op": "x", "v": 2, "move": { "amp": 3, "speed": 1.1 } },
    { "x": -2.5, "z": 27, "w": 4.5, "op": "+", "v": 40 },
    { "x": 2.5, "z": 27, "w": 4.5, "op": "/", "v": 2, "change": { "after": 30, "to": 3 } }
  ],
  "obstacles": [
    { "type": "fence", "x": 0, "z": 9, "w": 3, "d": 0.4 },
    { "type": "roller", "x": 0, "z": 18, "w": 2.6, "amp": 2.6, "speed": 1.1 },
    { "type": "saw", "x": 0, "z": 19, "r": 0.9, "amp": 3.5, "speed": 1.2 }
  ],
  "turrets": [ { "x": 3.6, "z": 36, "hp": 12, "rate": 2, "range": 6.5 } ],
  "waves": [
    { "t": 3, "n": 21, "every": 3, "until": 85, "grow": 3 },
    { "t": 24, "n": 0, "giant": 1, "hp": 20 }
  ],
  "stars": [2540, 2830]
}
```

- Koordinate: `x` levo–desno (0 = sredina, `|x| + w/2 + amp ≤ width/2`), `z` od topa (0) do stolpa (`length`).
- `op`: `+` `x` `-` `/` (prikaz `+ × − ÷`). `v` celo število 1–100.
- Dodatna polja vrat: `cycle: { open, closed, phase }` (s), `frozen: N` (prehodov do odtalitve), `swap: { every, list: [{ op, v }, …] }`
  (prvi par = `op`, `v` vrat; ne gre skupaj s `change`).
- Dodatne ovire (`z` je sredina, `d` globina):

  | `type` | Polja |
  |---|---|
  | `belt` | `w`, `d`, `push` (−6 do 6, predznak = smer), `flip` (s; 0 = smer se ne obrača) |
  | `press` | `w`, `d`, `every` (s), `duty` (delež cikla, ko je pritisnjena, do 0,7), `phase` |
  | `ice` | `w`, `d` |
  | `snowball` | `z` (začetek), `to` (konec), `r` → `rMax`, `speed`, `every` (velja `every × speed ≥ z − to`), `amp`, `phase` |
- `frost: true` pri valu: velikani so ledeni (nivo ima takrat največ 31 vrat).
- `waves`: val ob `t` s; `every` ponavlja do `until`, vsakič `grow` več tekačev; `giant`/`hp` = sovražni velikani.
- `stars`: meji točk za 2★ in 3★ (1★ = zmaga). Validacija: `level.js` (`validateLevel`), test preveri vse nivoje.

## Kako dodati nivo

1. Napiši `levels/<id>.json` (format zgoraj) in ga dodaj v `levels/index.json` v pravi sklop.
2. `node tests/run-node.mjs` — validacija in avtopilot z največjimi nadgradnjami morata uspeti.
3. Uglaševanje: nivoje kampanje je uglasil skript, ki HP stolpa nastavi na rastočo vrednost (200 + 35 × indeks, šef 1200),
   moč valov pa z bisekcijo tako, da **»človeški« avtopilot** (`createAutopilot({ human: true })`: odziv na 0,5 s, cilja
   ±0,9 mimo, strelja ~85 % časa, velikan s sekundo zamude) s »pričakovanimi« nadgradnjami za ta nivo zmaga v ciljnem
   času na 3 seedih (38 s → 63 s, šef 80 s). Prvi trije nivoji so nato še olajšani (× 0,65 / 0,8 / 0,9), da prvi nivo
   zmaga tudi igralec, ki samo drži top na vratih ×2. (Prej je bil cilj popolni avtopilot — nivoji so bili za ljudi
   skoraj nepremagljivi.) Meje zvezdic: 2★ = max(človek, 90 % popolnega), 3★ = min(97 % z največjimi, 108 % s
   pričakovanimi). Tovarna in Zima sta uglašeni enako: `node tools/gneca-tune.mjs --write <id>`, šefa 1700 HP / 88 s in 2200 HP / 96 s;
   pričakovane nadgradnje so skoraj polne, a brez širokega topa. `EASE` olajša nivoje, kjer so trije seedi ujeli rob.
4. Preizkus v brskalniku: `?debug=1&nivo=<id>` (odpre nivo neposredno; brez `debug` je `nivo` prezrt).

## `balance.js`

Vse številke so v `B`: korak (60 Hz), mere steze, top (hitrost, kadenca, razpršenost), tekači in sovražniki (hitrost,
polmer), ločevanje, privlačnost, velikan (HP, polnilec, škoda), vrata, ovire, stolpiči, stolp, preboj (5), meja (`cap` 600,
`alloc` 1600), točke, zobniki, fiksne nadgradnje dnevnega nivoja. Nadgradnje (`upgrades.js`, `paramsFor`) jih spremenijo
v `state.p`; `?debug=1` jih spreminja z drsniki med igro.

## Moduli

| Datoteka | Vsebina |
|---|---|
| `balance.js` | vse številke, `runnerRadius(hp)` |
| `sim.js` | stanje (`createState`), `step(state, input)`, vrata, spopad, ovire, stolpiči, valovi, konec, `hashState`, `addUnit` |
| `grid.js` | prostorska mreža (celice 1×1, povezan seznam v `Int32Array`) |
| `level.js` | `normalizeLevel`, `validateLevel`, `expandWaves`, `loadIndex`, oznake vrat |
| `daily.js` | `dailyLevel(seed)` iz gradnikov, `DAILY` (moč dnevnega nivoja) |
| `score.js` | `scoreOf`, `starsOf`, `resultOf`, `gearsFor` |
| `autopilot.js` | `pathValue`, `createAutopilot` (za teste, `?demo=1` in debug) |
| `upgrades.js` | nadgradnje, cene, napredek, odklepi nivojev |
| `render.js`, `render/` | Three.js: `figures.js` (tekači kot `InstancedMesh`), `lane.js` (steza, top, stolp, vrata, ovire), `fx.js` (delci, sledi), `looks.js` (teme) |
| `input.js`, `audio.js` | vnos (dotik, miška, tipke) · WebAudio sinteza |
| `ui-game.js`, `game.js` | meni, delavnica, HUD, debug plošča · vstop, zanka, hub |

## URL parametri

- `?debug=1` — drsniki (kadenca, hitrosti, ločevanje, meja, HP in polnilec velikana), hitrost igre ×1/×2/×4, mreža trkov,
  gumb »600 + 600«, kakovost, FPS. V konzoli `gnecaDebug.bench()` (ms izrisa in simulacije na sličico) in `gnecaDebug.advance(n)`.
- `?demo=1` — igra avtopilot · `?offline=1` — offline način huba.

## Videz (trgovina)

`shared/cosmetics.js` ima reži `cannon` (8 topov) in `runner` (11 kostumov); pet predmetov odklenejo dosežki. `oprema.js` opisuje videz
(barve, oblika topa, klobuk, oči) in riše 2D predogled za trgovino, `render/skins.js` naredi 3D. Kostum spremeni samo odtenek modre in dodatke:
moji ostanejo modri, sovražniki rdeči. Nov predmet: vnos v `cosmetics.js` in `oprema.js`, nato `node tools/shop-sql.mjs --write` in migracija.
Okolico vseh štirih tem nariše koda (`render/okolica.js` in datoteka teme). Dodatni okras Tovarne in Zime (`models/`) je iz paketov Kenney; brez njega ga `render/decor.js` nariše iz osnovnih teles.

## Testi

`tests/gneca2.js`: determinizem in pravila novih elementov, validacija, avtopilot čez Tovarno in Zimo, videz predmetov.

`tests/gneca.js` (vključeni v `tests/tests.js`): determinizem (hash po 3000 korakih), vrata (×3 iz 10 → 30, en prehod
na vrata, −, ÷, + z zalogo, spremenljiva, premična), spopad 1 : 1, HP velikana, škoda stolpu, meja in združevanje,
zmaga in poraz, točke in zvezdice, validacija vseh nivojev, avtopilot (vsi nivoji z največjimi nadgradnjami, prvi brez),
dnevni nivo (popolni avtopilot ≥ 97 % od 200 seedov, »človeški« ≥ 88 % od 60, s fiksnimi nadgradnjami), prvi nivo (zmaga »človeški« avtopilot in top, ki stoji na vratih ×2), zmogljivost (1000 korakov s 600 + 600).
