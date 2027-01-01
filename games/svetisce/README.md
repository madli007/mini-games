# Pot v svetišče

Enajst preizkušenj (sedem na krog) do vrat Svetišča kamnitih mask v slogu domačih računalnikov iz 80. let (C64): 320×200, 16 barv,
lastna 8×8 pisava, SID zvok. Vsa imena, liki, grafika, glasba in besedila so naši. Prompt: `prompts/56-svetisce.md`
in `57-svetisce-dvoboj.md` (preizkušnje 8–11, izmenični nabor, kozmetika). Igra je za enega igralca, brez ghostov.

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (39 modulov, 3576 vrstic). Preberi to, nato samo module, ki jih spreminjaš
(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs svetisce`.

| Modul | Vrstic | Vloga | Glavni izvozi |
|---|---|---|---|
| `audio.js` | 82 | zvok: lastne melodije (pentatonika) in zvočni učinki. | `unlock`, `playSong`, `sfx`, `onEvent` |
| `balance.js` | 64 | vse številke na enem mestu (krogi, hitrosti, okna za tajming). | `FPS`, `W`, `HERO`, `ROUND`, `speedFor`, `WARN` … (+6) |
| `bot.js` | 121 | bot (za teste rešljivosti in ?demo=1). | `search`, `trialBot`, `playTrial`, `CONFIGS`, `solve`, `runBot` |
| `cloud.js` | 82 | napredek online (shared/progress.js → game_saves, slot »napredek«) svetisce:reach:<uid> 0..6 najdlje dosežena na klasični poti (odklepi vadbe) → … | `checkReach`, `checkIds`, `checkRound`, `checkBest`, `checkFails`, `checkStats` … (+9) |
| `draw.js` | 129 | izris celotnega zaslona 320×200: preizkušnja, Iskalec, HUD, prekrivni napisi faz. | `drawFrame` |
| `engine.js` | 91 | vmesnik za vstavitev: play(opts) → { promise, pause, resume, quit, run }. Fiksen korak 60 Hz (akumulator), izris na platnu 320×200, zvok, snemanje … | `play` |
| `game.js` | 369 | vstop: hub, meni, načini (Pustolovščina, Dnevni izziv, Trening), nagrade, posnetek, ?debug=1 (drsniki), ?demo=1 (bot igra), … | — |
| `input.js` | 59 | vnos: tipkovnica (puščice, WASD, preslednica = skok) in štirje gumbi na zaslonu. | `createInput` |
| `oprema.js` | 113 | oprema iz trgovine (samo videz; hitbox in hitrost sta enaka): oblačilo, pokrivalo, paleta zaslona in sled skoka. | `SLOTS`, `OBLACILA`, `POKRIVALA`, `ZASLONI`, `SLEDI`, `opremaIz` … (+4) |
| `replay.js` | 78 | posnetek vnosov (RLE po korakih) in predvajanje. | `MAX_BYTES`, `recorder`, `encodeRle`, `decodeRle`, `player`, `simulate` … (+3) |
| `run.js` | 149 | celoten tek kot čist avtomat stanj (brez DOM-a, brez Math.random). | `PH`, `runInit`, `RULES_V`, `trialMod`, `trialSeed`, `addScore` … (+3) |
| `scenery.js` | 73 | skupna pokrajina: nebo v pasovih, megla, gore, tropsko rastlinje (paralaksa). | `TOP`, `sky`, `ridge`, `mist`, `palm`, `bushes` … (+2) |
| `score.js` | 38 | točke, bonusi, dodatna življenja, XP (čiste funkcije). | `eventPoints`, `trialBonus`, `roundBonus`, `nextLifeAt`, `livesBetween`, `xpFor` |
| `sprites.js` | 152 | pikselni sprite-i kot nizi (brez zunanjih slik). | `HERO_FRAMES`, `HEROINE_FRAMES`, `HEROES`, `THROWER_MAP`, `SYMBOL_ROWS`, `SYMBOL_COLORS` … (+4) |
| `trials/common.js` | 135 | skupno za vse preizkušnje: tipke (bitna maska), Iskalec (hoja, skok, počep), trki, kloniranje. | `IN`, `clamp`, `newHero`, `heroBox`, `hits`, `stepHero` … (+7) |
| `trials/dvorisce.draw.js` | 60 | Izris: Dvorišče padajočih kamnov. | `draw` |
| `trials/dvorisce.js` | 84 | z vrha zidu padajo kamni; senca na tleh pokaže, kam bo padel, in raste, dokler ne pade. | `id`, `name`, `short`, `GROUND`, `ROCK`, `ROLL_R` … (+7) |
| `trials/hodnik.draw.js` | 74 | Izris: Hodnik pasti. | `draw`, `drawHammersBehind` |
| `trials/hodnik.js` | 95 | bodice iz tal, rezila iz sten in nihajoče kladivo, vsaka past v svojem ritmu (deterministične periode, zamik iz seeda). | `id`, `name`, `short`, `FLOOR`, `SPIKE_W`, `BLADE_Y0` … (+8) |
| `trials/index.js` | 41 | seznam preizkušenj in izbor za krog. | `TRIALS`, `CLASSIC`, `PER_ROUND`, `roundOrder`, `byId`, `indexOf` … (+1) |
| `trials/kipi.draw.js` | 55 | Izris: Kipi, ki gledajo. | `draw` |
| `trials/kipi.js` | 71 | KIPI, KI GLEDAJO — maske na steni se v svojem ritmu obrnejo k tebi (prej se zasveti obris, plan.warn). | `id`, `name`, `short`, `FLOOR`, `init`, `gaze` … (+5) |
| `trials/kopja.draw.js` | 55 | Izris: Dolina kopij. | `spear`, `draw` |
| `trials/kopja.js` | 113 | kopja z leve in desne na dveh višinah (nizko → skok, visoko → počep), kasneje dvojna (nizko + visoko z zamikom) in kopje, ki pade od zgoraj (umik). | `id`, `name`, `short`, `GROUND`, `SPEAR_LEN`, `init` … (+5) |
| `trials/most.draw.js` | 53 | Izris: Viseči most. | `draw` |
| `trials/most.js` | 105 | deske v vzorcu počijo in padejo (prej se tresejo), po času se vrnejo. | `id`, `name`, `short`, `DECK`, `B1`, `WORLD` … (+8) |
| `trials/plosce.draw.js` | 40 | Izris: Drseča tla. | `draw` |
| `trials/plosce.js` | 75 | kamnite plošče drsijo levo-desno nad jamo in nosijo Iskalca. | `id`, `name`, `short`, `DECK`, `init`, `plateX` … (+5) |
| `trials/reka.draw.js` | 65 | Izris: Reka kamnov. | `draw` |
| `trials/reka.js` | 134 | skakanje po kamnih, ki se v ritmu potapljajo in dvigajo (prej mehurčki in tresenje). | `id`, `name`, `short`, `BANK`, `BANK_L`, `SW2` … (+10) |
| `trials/rov.draw.js` | 50 | Izris: Rov z netopirji (tema povsod razen okoli bakle; v temi se vidijo oči jate). | `draw` |
| `trials/rov.js` | 67 | temen rov: bakla sveti le okoli Iskalca (LIGHT px). | `id`, `name`, `short`, `FLOOR`, `LO`, `init` … (+6) |
| `trials/slap.draw.js` | 51 | Izris: Slap z vrvmi. | `draw` |
| `trials/slap.js` | 96 | zamah na vrveh nad slapom. | `id`, `name`, `short`, `LEDGE`, `init`, `ropeAt` … (+4) |
| `trials/stopnice.draw.js` | 58 | Izris: Stopnice mask. | `draw` |
| `trials/stopnice.js` | 123 | vzpon po stopnišču, z vrha se kotalijo kamni. | `id`, `name`, `short`, `BASE`, `N`, `TOP_X` … (+11) |
| `trials/vrata.draw.js` | 61 | Izris: Vrata mask. | `symbol`, `draw` |
| `trials/vrata.js` | 85 | finale. Maska nad vrati pokaže zaporedje simbolov (2 + krog, največ 7), ti stopiš na plošče v pravem vrstnem redu (ploščo, ki je ne rabiš, … | `id`, `name`, `short`, `FLOOR`, `PLATE_W`, `DOOR_X` … (+10) |
| `ui-game.js` | 130 | DOM: naslovna slika, izbira lika, dosežki, statistika napak, rezultati, debug drsniki. | `fmt`, `ACH`, `drawTitle`, `renderHeroPick`, `renderAch`, `renderFails` … (+3) |

**Testi:** `tests/svetisce.js` (`node tests/run-node.mjs svetisce`).
<!-- ZEMLJEVID-MODULOV:END -->

## Igranje

| Tipka | Gumb na zaslonu | Dejanje |
|---|---|---|
| ← → / A D | ◀ ▶ (levo spodaj) | hoja |
| ↑ / W / preslednica | ▲ (desno spodaj) | skok (fiksna parabola, smer izbereš ob odrivu) |
| ↓ / S | ▼ | počep |
| Esc | ⏸ | pavza |

Gumbi na zaslonu (72–76 px) so vidni le na napravah na dotik. Kratek pritisk (krajši od ene sličice) ni izgubljen.

**Načini**
- **Pustolovščina**: 3 življenja, krogi brez konca. Vsak krog je hitrejši (`speedFor`) in točke se množijo s številko kroga.
  1. krog je klasična pot (1–7), 2. krog ima vse štiri nove in dve stari, naprej 6 izmed 10; finale so vedno Vrata mask
  (`roundOrder` v `trials/index.js`). Dodatno življenje pri 10.000 točkah in nato vsakih 20.000. Lestvica `seed = 'pustolovscina'`.
- **Dnevni izziv**: seme `hub.dailySeed()`, en krog (6 izmed 10 preizkušenj in Vrata mask, določeno s semenom), 3 življenja. Šteje samo prvi poskus: označi se ob **začetku**
  (shranjeno v `svetisce:daily` prek `cloudSync`). Nadaljnji poskusi so vadba (brez lestvice, brez `reportGame`).
- **Trening**: katerakoli že videna preizkušnja (Pustolovščina ali dnevni izziv) na izbranem krogu (hitrosti). Napaka ne stane življenja, brez lestvice in kovancev.
  XP dobiš ob prvem uspehu na novi hitrosti.

**Točke** (`score.js`, vse ×krog): 25 za vsako izmikanje,
10 za kamen v reki, 50 za pravilno ploščo pri vratih, 10 za vsako preostalo sekundo bakle, 300 za preizkušnjo brez napake in 1000 za končan krog.

## Preizkušnje

| # | id | Ime | Nevarnosti |
|---|---|---|---|
| 1 | `kopja` | Dolina kopij | kopja nizko (skok) in visoko (počep), dvojna kopja, kopje od zgoraj (senca) |
| 2 | `stopnice` | Stopnice mask | valeči kamni, veliki kamni (zaščita v nišah), kamen pred skokom zaniha |
| 3 | `most` | Viseči most | deske, ki zanihajo in odpadejo (periodično), ptice v višini glave |
| 4 | `reka` | Reka kamnov | kamni, ki se potapljajo (sosednja nikoli hkrati), hlodi nosijo, ribe skačejo iz vrzeli |
| 5 | `dvorisce` | Dvorišče padajočih kamnov | senca pred padcem kamna, kotaleči kamni |
| 6 | `hodnik` | Hodnik pasti | bodice iz tal, rezila iz stene, kladivo, ki niha v globino (nizko le na sredini zamaha) |
| 7 | `vrata` | Vrata mask | maska pokaže zaporedje simbolov (2 + krog, največ 7), stopi na plošče; strop se spušča |
| 8 | `slap` | Slap z vrvmi | vrv zgrabiš sam, ko jo v skoku dosežeš; nov pritisk skoka jo spusti (smer držiš); pod težo se scefra in poči |
| 9 | `rov` | Rov z netopirji | tema okoli bakle, jate nizko (skok) in visoko (počep), v temi se vidijo oči; jame v tleh |
| 10 | `plosce` | Drseča tla | plošče drsijo in te nosijo, razpokane po opozorilu padejo |
| 11 | `kipi` | Kipi, ki gledajo | ko maska gleda svoj odsek, stoj (počep je dovoljen) ali bodi v senci stebra; skok, začet pred pogledom, je varen |

Napako sporoči `status: 'fail'` z razlogom (`REASONS` v `trials/index.js`: kopje, kamen, padec, voda, riba, bodice …, `cas`).

## Zgradba

```
balance.js            vse številke (hoja, gravitacija, hitrost krogov, opozorila, časi, točke) — ?debug=1 jih spreminja
trials/common.js      junak (stepHero, hitbox), clone, begin/fail/done, timeCheck, kamera
trials/<id>.js        logika preizkušnje (brez DOM, brez Math.random)
trials/<id>.draw.js   izris preizkušnje
trials/index.js       TRIALS (vrstni red; nove samo na konec), roundOrder (nabor kroga), byId, REASONS
oprema.js             oprema iz trgovine: oblačilo, pokrivalo, zaslon, sled (samo izris) in predogled za trgovino
run.js                tek: faze intro/play/dead/clear/round/over, življenja, točke, krogi, seme preizkušnje
score.js              točke, dodatna življenja, XP
replay.js             snemanje in predvajanje vnosov (RLE)
bot.js                iskalni bot (test rešljivosti, demo)
engine.js             play(opts): zanka 60 Hz, izris, zvok, snemanje
draw.js, scenery.js, sprites.js   pikselna grafika (vse v kodi)
audio.js              lastne melodije in zvočni učinki (sintetizator: shared/retro/sid.js)
input.js              tipke/gumbi
../../shared/retro/   palette.js, font.js, gfx.js, crt.js, sid.js — skupni retro moduli (od prompta 58, uporablja jih tudi Letalska patrulja)
cloud.js              cloudSync pravila (napredek online v game_saves)
game.js, ui-game.js   meni, načini, rezultati, dosežki, debug
```

## Vmesnik preizkušnje

Vsak `trials/<id>.js` izvozi `id`, `name`, `short` in:

```js
init({ rng, round, speed }) → s    // stanje; rng = U.rng(seme) (mulberry32), speed = speedFor(round)
step(s, input)                     // en korak 60 Hz; input = maska L=1, R=2, U=4, D=8 (trials/common.js IN)
s.status                           // 'play' | 'done' | 'fail' (+ s.reason)
s.events                           // dogodki tega koraka: { t: 'dodge' | 'step' | 'die' | 'done' | … }
target(s) → x                      // namig za bota, kam naj gre
```

`trials/<id>.draw.js` izvozi `draw(ctx, s, frame, o)` in sam pokliče `o.drawHero()` na pravi plasti.
Logika je deterministična: enako seme in enak vnos dasta enak izid (na tem temeljijo posnetki, dnevni izziv in testi).
Seme preizkušnje: `${seed}:svetisce:${round}:${index}:${poskus}`.

## Vstavitev: `play(opts)`

```js
import { play } from './engine.js';
const ctrl = play({ canvas, seed, mode: 'adventure' | 'daily' | 'practice', round: 1, trial: 0,
  input: () => maska /* ali replay: '<rle>' ali bot: true */, hero: 'a' | 'b', sound: true,
  onEvent(ev, run) {}, onFrame(run) {} });
ctrl.pause(); ctrl.resume(); ctrl.quit();
const { run, summary, rep, quit } = await ctrl.promise;
```

`rep = { v, seed, mode, round, trial, inputs, score, frames }`. `v` je različica pravil (`RULES_V` v `run.js`): 2 = izmenični nabor,
1 = posnetki iz 1. dela, ki se predvajajo po klasični poti. Če spremeniš nabor, vrstni red ali logiko preizkušnje, dvigni `v`.

## Posnetki

Vnos se snema vsak korak. `inputs` je RLE: segmenti `<maska hex><dolžina base36>`, ločeni s piko (npr. `0.2a.6k.21q`).
Omejitev je 10 kB (`MAX_BYTES`). `simulate(rep)` posnetek preigra brez izrisa (test preveri, da da enake točke).
`toCode`/`fromCode`: base64url JSON za deljenje.

- `?replay=zadnji`: zadnji tek na tej napravi.
- `?replay=dnevni`: najboljši dnevni izziv (shranjen online).
- `?replay=<koda>`: posnetek iz kode.
- `?demo=1`: bot igra pustolovščino v zanki.

## Uglaševanje (`balance.js`)

- `HERO`: walk 0,8 px/sličico, grav 0,13, jumpV 2,6. Skok traja 40 sličic, visok je 26 px in dolg 32 px.
- `ROUND`: hitrost = 1 + 0,18 · (krog − 1), največ 1,7. Krog 1 = 1,0, 2 = 1,18, 3 = 1,36, 4 = 1,54, od 5. kroga naprej 1,7.
- `WARN`: opozorilo je 26 sličic (0,43 s) v 1. krogu, deljeno s hitrostjo, a nikoli manj kot 13 (0,22 s).
- `TIME`: bakla v sekundah za vsako preizkušnjo. `T.<id>`: parametri posamezne preizkušnje.

`?debug=1` doda kartico z izbiro preizkušnje in kroga, hitrostjo igre ×0,5/×1/×2, nesmrtnostjo, hitboxi, botom in drsniki
za vse vrednosti zgoraj. Debug teki ne dajejo nagrad.

**Rešljivost:** `tests/svetisce.js` z `solve()` (iskanje z makro koraki) preveri vsako preizkušnjo na N semenih v krogih 1–3.
`node tests/run-node.mjs` uporabi 200 semen (≥ 98 %), `tests.html` 30. Po spremembi `balance.js` test poženi znova.

## Napredek in hub

Online prek `shared/progress.js` (`cloud.js`, slot `napredek`): doseženo, najboljši krog in točke, napake po preizkušnjah,
videne (`seen`, odklepajo vadbo) in opravljene preizkušnje (`done`), statistika, vadba, dnevni poskus, posnetek najboljšega dnevnega. Lokalno ostanejo le zvok, CRT in izbira lika (`svetisce:opt`).

- Dosežki: `pot`, `vrata`, `drugi-krog`, `brez-napake`, `most-hitro` (< 12 s), `spomin`, `dnevni`, `vse-11`, `tretji-cist`.
- Oprema: `GAME_ITEMS` v `shared/cosmetics.js`, sloti `oblacilo`, `pokrivalo`, `zaslon`, `sled` (24 predmetov). Zlato masko odklene `tretji-cist`,
  kamnito `vse-11`. Nov predmet: vnos v `cosmetics.js` in `oprema.js`, `node tools/shop-sql.mjs --write`, migracija.
- XP (`xpFor`): 10 na tek, +5 na preizkušnjo (največ 35), +30 na končan krog in +30 za dnevni izziv.
- Dogodki: `svetisce:trial` (×opravljene), `svetisce:run`, `svetisce:round`, `svetisce:clean`, `svetisce:score`,
  `svetisce:daily-clean`. Naloge so v `games.json`.
