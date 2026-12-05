# Pot v svetišče

Sedem preizkušenj do vrat Svetišča kamnitih mask v slogu domačih računalnikov iz 80. let (C64): 320×200, 16 barv,
lastna 8×8 pisava, SID zvok. Vsa imena, liki, grafika, glasba in besedila so naši. Prompt: `prompts/56-svetisce.md`
(nadaljevanje: `57-svetisce-dvoboj.md`).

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
