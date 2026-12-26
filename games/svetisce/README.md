# Pot v svetišče

Sedem preizkušenj do vrat Svetišča kamnitih mask v slogu domačih računalnikov iz 80. let (C64): 320×200, 16 barv,
lastna 8×8 pisava, SID zvok. Vsa imena, liki, grafika, glasba in besedila so naši. Prompt: `prompts/56-svetisce.md`
(nadaljevanje, nove preizkušnje in kozmetika: `57-svetisce-dvoboj.md`).

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (30 modulov, 2853 vrstic). Preberi to, nato samo module, ki jih spreminjaš
(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs svetisce`.

| Modul | Vrstic | Vloga | Glavni izvozi |
|---|---|---|---|
| `audio.js` | 78 | zvok: lastne melodije (pentatonika) in zvočni učinki. | `unlock`, `playSong`, `sfx`, `onEvent` |
| `balance.js` | 60 | vse številke na enem mestu (krogi, hitrosti, okna za tajming). | `FPS`, `W`, `HERO`, `ROUND`, `speedFor`, `WARN` … (+6) |
| `bot.js` | 116 | bot (za teste rešljivosti in ?demo=1). | `search`, `trialBot`, `playTrial`, `CONFIGS`, `solve`, `runBot` |
| `cloud.js` | 69 | napredek online (shared/progress.js → game_saves, slot »napredek«) svetisce:reach:<uid> 0..6 najdlje dosežena preizkušnja (odklepi vadbe) → max … | `checkReach`, `checkRound`, `checkBest`, `checkFails`, `checkStats`, `checkPractice` … (+6) |
| `draw.js` | 123 | izris celotnega zaslona 320×200: preizkušnja, Iskalec, HUD, prekrivni napisi faz. | `drawFrame` |
| `engine.js` | 89 | vmesnik za vstavitev: play(opts) → { promise, pause, resume, quit, run }. Fiksen korak 60 Hz (akumulator), izris na platnu 320×200, zvok, snemanje … | `play` |
| `game.js` | 343 | vstop: hub, meni, načini (Pustolovščina, Dnevni pohod, Vadba), nagrade, posnetek, ?debug=1 (drsniki), ?demo=1 (bot igra), … | — |
| `input.js` | 59 | vnos: tipkovnica (puščice, WASD, preslednica = skok) in štirje gumbi na zaslonu. | `createInput` |
| `replay.js` | 78 | posnetek vnosov (RLE po korakih) in predvajanje. | `MAX_BYTES`, `recorder`, `encodeRle`, `decodeRle`, `player`, `simulate` … (+3) |
| `run.js` | 134 | celoten tek kot čist avtomat stanj (brez DOM-a, brez Math.random). | `PH`, `runInit`, `trialMod`, `trialSeed`, `addScore`, `runStep` … (+2) |
| `scenery.js` | 73 | skupna pokrajina: nebo v pasovih, megla, gore, tropsko rastlinje (paralaksa). | `TOP`, `sky`, `ridge`, `mist`, `palm`, `bushes` … (+2) |
| `score.js` | 38 | točke, bonusi, dodatna življenja, XP (čiste funkcije). | `eventPoints`, `trialBonus`, `roundBonus`, `nextLifeAt`, `livesBetween`, `xpFor` |
| `sprites.js` | 148 | pikselni sprite-i kot nizi (brez zunanjih slik). | `HERO_FRAMES`, `HEROINE_FRAMES`, `HEROES`, `THROWER_MAP`, `SYMBOL_ROWS`, `SYMBOL_COLORS` … (+3) |
| `trials/common.js` | 135 | skupno za vse preizkušnje: tipke (bitna maska), Iskalec (hoja, skok, počep), trki, kloniranje. | `IN`, `clamp`, `newHero`, `heroBox`, `hits`, `stepHero` … (+7) |
| `trials/dvorisce.draw.js` | 60 | Izris: Dvorišče padajočih kamnov. | `draw` |
| `trials/dvorisce.js` | 84 | z vrha zidu padajo kamni; senca na tleh pokaže, kam bo padel, in raste, dokler ne pade. | `id`, `name`, `short`, `GROUND`, `ROCK`, `ROLL_R` … (+7) |
| `trials/hodnik.draw.js` | 74 | Izris: Hodnik pasti. | `draw`, `drawHammersBehind` |
| `trials/hodnik.js` | 95 | bodice iz tal, rezila iz sten in nihajoče kladivo, vsaka past v svojem ritmu (deterministične periode, zamik iz seeda). | `id`, `name`, `short`, `FLOOR`, `SPIKE_W`, `BLADE_Y0` … (+8) |
| `trials/index.js` | 19 | Seznam preizkušenj v vrstnem redu poti. | `TRIALS`, `byId`, `indexOf`, `REASONS` |
| `trials/kopja.draw.js` | 55 | Izris: Dolina kopij. | `spear`, `draw` |
| `trials/kopja.js` | 113 | kopja z leve in desne na dveh višinah (nizko → skok, visoko → počep), kasneje dvojna (nizko + visoko z zamikom) in kopje, ki pade od zgoraj (umik). | `id`, `name`, `short`, `GROUND`, `SPEAR_LEN`, `init` … (+5) |
| `trials/most.draw.js` | 53 | Izris: Viseči most. | `draw` |
| `trials/most.js` | 105 | deske v vzorcu počijo in padejo (prej se tresejo), po času se vrnejo. | `id`, `name`, `short`, `DECK`, `B1`, `WORLD` … (+8) |
| `trials/reka.draw.js` | 65 | Izris: Reka kamnov. | `draw` |
| `trials/reka.js` | 134 | skakanje po kamnih, ki se v ritmu potapljajo in dvigajo (prej mehurčki in tresenje). | `id`, `name`, `short`, `BANK`, `BANK_L`, `SW2` … (+10) |
| `trials/stopnice.draw.js` | 58 | Izris: Stopnice mask. | `draw` |
| `trials/stopnice.js` | 123 | vzpon po stopnišču, z vrha se kotalijo kamni. | `id`, `name`, `short`, `BASE`, `N`, `TOP_X` … (+11) |
| `trials/vrata.draw.js` | 61 | Izris: Vrata mask. | `symbol`, `draw` |
| `trials/vrata.js` | 85 | finale. Maska nad vrati pokaže zaporedje simbolov (2 + krog, največ 7), ti stopiš na plošče v pravem vrstnem redu (ploščo, ki je ne rabiš, … | `id`, `name`, `short`, `FLOOR`, `PLATE_W`, `DOOR_X` … (+10) |
| `ui-game.js` | 126 | DOM: naslovna slika, izbira lika, dosežki, statistika napak, rezultati, debug drsniki. | `fmt`, `ACH`, `drawTitle`, `renderHeroPick`, `renderAch`, `renderFails` … (+3) |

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
  Dodatno življenje pri 10.000 točkah in nato vsakih 20.000. Lestvica `seed = 'pustolovscina'`.
- **Dnevni pohod**: seme `hub.dailySeed()`, en krog, 3 življenja. Šteje samo prvi poskus: označi se ob **začetku**
  (shranjeno v `svetisce:daily` prek `cloudSync`). Nadaljnji poskusi so vadba (brez lestvice, brez `reportGame`).
- **Vadba**: katerakoli že dosežena preizkušnja na izbranem krogu (hitrosti). Napaka ne stane življenja, brez lestvice in kovancev.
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

Napako sporoči `status: 'fail'` z razlogom (`REASONS` v `trials/index.js`: kopje, kamen, padec, voda, riba, bodice …, `cas`).

## Zgradba

```
balance.js            vse številke (hoja, gravitacija, hitrost krogov, opozorila, časi, točke) — ?debug=1 jih spreminja
trials/common.js      junak (stepHero, hitbox), clone, begin/fail/done, timeCheck, kamera
trials/<id>.js        logika preizkušnje (brez DOM, brez Math.random)
trials/<id>.draw.js   izris preizkušnje
trials/index.js       TRIALS (vrstni red), byId, REASONS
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
Logika je deterministična: enako seme in enak vnos dasta enak izid (na tem temeljijo posnetki, dnevni pohod in testi).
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

`rep = { v: 1, seed, mode, round, trial, inputs, score, frames }`.

## Posnetki

Vnos se snema vsak korak. `inputs` je RLE: segmenti `<maska hex><dolžina base36>`, ločeni s piko (npr. `0.2a.6k.21q`).
Omejitev je 10 kB (`MAX_BYTES`). `simulate(rep)` posnetek preigra brez izrisa (test preveri, da da enake točke).
`toCode`/`fromCode`: base64url JSON za deljenje.

- `?replay=zadnji`: zadnji tek na tej napravi.
- `?replay=dnevni`: najboljši dnevni pohod (shranjen online).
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
statistika, vadba, dnevni poskus, posnetek najboljšega dnevnega. Lokalno ostanejo le zvok, CRT in izbira lika (`svetisce:opt`).

- Dosežki: `pot`, `vrata`, `drugi-krog`, `brez-napake`, `most-hitro` (< 12 s), `spomin`, `dnevni`.
- XP (`xpFor`): 10 na tek, +5 na preizkušnjo (največ 35), +30 na končan krog in +30 za dnevni pohod.
- Dogodki: `svetisce:trial` (×opravljene), `svetisce:run`, `svetisce:round`, `svetisce:clean`, `svetisce:score`,
  `svetisce:daily-clean`. Naloge so v `games.json`.
