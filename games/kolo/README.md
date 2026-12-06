# Kamnito kolo (`games/kolo/`)

Jamski kolar **Kremen** na **kamnitem enokolesu** lovi pernatega dinozavra **Grabeža**, ki je ukradel vaški žar.
Občutek C64 klasike (samodejno drseč svet s strani, hitrost izbiraš sam, skok je vedno enako visok, dolžina pa je
odvisna od hitrosti); ime, liki, svet, ovire, grafika in glasba so naši. Prompt: `prompts/60-kamnito-kolo.md`
(2. del: `prompts/61-kamnito-kolo-svetovi.md`).

## Igranje

| Tipka | Telefon | Igralni plošček | Kaj |
|---|---|---|---|
| → / D | ▶ | desno | hitreje (en pritisk = ena stopnja; držanje = stopnja, ko hitrost doseže prejšnjo) |
| ← / A | ◀ | levo | zavora (stopnja nižje) |
| ↑ / W / preslednica | SKOK | A | skok |
| ↓ / S (drži) | SKLON | B | sklon (nižja škatla; vsakih 40 sličic stopnja nižje) |
| P / Esc | ⏸ | — | premor |

Gumbi na dotik: levo ◀ ▶, desno SKOK in SKLON (nastavitev »Gumbi zamenjani« ju obrne). Portret: polje zgoraj,
gumbi spodaj; pokrajinsko: gumbi ob straneh. Polje je 320×200 (+ HUD 24) s celoštevilskim merilom.

### Hitrost in skok (`balance.js`)

Fizika je celoštevilska: `SUB = 64` podenot na piksel, 60 korakov na sekundo, brez `Math.random`.

| Stopnja | Hitrost (podenot/sl.) | px/s | Dolžina skoka | Kaj preskoči |
|---|---|---|---|---|
| 1 | 80 | 75 | 55 px | kamen, deblo, ozko luknjo (36) |
| 2 | 112 | 105 | 77 px | luknjo 62, lavo 46 |
| 3 | 144 | 135 | 99 px | luknjo 68–90; uide valečemu kamnu (140) |
| 4 | 176 | 165 | 121 px | široko luknjo (100), prepad 96 |
| 5 | 208 | 195 | 143 px | vse |

- Skok: 44 sličic, višina 28 px (parabola `jumpH(t)`), dolžina = `GEARS[g-1] · 44 / 64`.
- **Med skokom se hitrost ne spremeni** (plin/zavora v zraku ne delata), tudi stopnja ne.
- Skok je mogoč po 4 sličicah na tleh (`minGround`); **medpomnilnik** 4 sličice (pritisk tik pred pristankom →
  skok takoj, ko je mogoč). Brez »coyote time«: kdor zapelje čez rob, pade.
- Klanec: navzgor −16, navzdol +16 podenot/sl. glede na stopnjo; pospešek 2 podenoti na sličico.
- Hitbox: ±6 px, višina 22 px (sklon 12 px).

### Ovire (`obstacles.js`)

| Ovira | Vrsta | Kaj narediš |
|---|---|---|
| kamen (mali 10×8, veliki 18×22), deblo | trdna | preskoči |
| nizka veja, nizek strop (jama) | trdna, 16 px nad tlemi | skloni se |
| luknja, potok, lava, prepad | tla | preskoči s pravo hitrostjo |
| želva | ploščad na vodi | potopi se v ritmu (30 sl. mehurčki, 60 sl. pod vodo) |
| plavajoči hlod | ploščad | nosi te s tokom (+32 podenot/sl.) |
| padajoči kamen | trdna, periodična | senca 36 sl., kamen pada zadnjih 14 |
| kapnik | sprožen 70 px pred njim | trese se 24 sl., pade v 12 |
| netopirji | sproženi 300 px prej | leteta proti tebi (64 podenot/sl.) — sklon |
| gejzir | periodičen | brbota 30 sl., nato 45 sl. visok steber |
| valeči kamen | lov od zadaj | 140 podenot/sl. — stopnja ≥ 3, ne ustavljaj |
| sadež | nagrada | 100 točk (pogosto nad luknjo) |

Periodične ovire so funkcija ure odseka (`s.t`), sprožene si zapomnijo sličico sprožitve (`s.trig[i]`).

## Načini

- **Pot:** 6 odsekov zapored, 3 življenja, po napaki znova na začetku odseka (pri šefu na začetku arene).
  Dodatno življenje pri 10.000 in nato vsakih 25.000 točk (največ 9). Lestvica `seed: 'pot'` (več je bolje).
- **Nadaljuj:** Pot od zadnjega doseženega odseka (brez lestvice).
- **Moderna vožnja:** neskončno življenj, po napaki na zadnjo kontrolno točko in **+3 s kazni**; meri se skupni čas
  in število padcev. Lestvica `seed: 'moderna'` (ms, manj je bolje).
- **Dnevna proga:** isto seme za vse (`hub.dailySeed()`), 6 kratkih odsekov (~3 min), finale Grabež (2 preskoka)
  ali »zadnji skok«. **Šteje prvi poskus** (tudi na drugi napravi — stanje `daily` je v oblaku); naslednji so vadba.
  Lestvica: `score · 1000 + (999 − sekunde)`.
- **Vadba:** odklenjen odsek, neskončna življenja, počasnejša igra (×0,75); brez lestvice in kovancev, najboljši čas
  in ghost odseka se shranita. Lestvice odsekov `odsek:N` (ms).

Točke: 2 × stopnja za vsak meter (16 px), 50 za premagano oviro (+50, če 2 s nisi zaviral), 100 za sadež; ob koncu
odseka 50 za vsako sekundo pod ciljnim časom, 1000 brez napake, 3000 za Grabeža.

## Odseki (`sections/`)

| # | Odsek | Dolžina | Vzorcev | Kontrolnih točk | Ciljni čas | Bot (vadba) | Ovire |
|---|---|---|---|---|---|---|---|
| 1 | Gozdna pot | 11.710 px | 33 | 6 | 77 s | 78 s | napisi SKOK/SKLON/HITREJE, kamni, debla, veje, luknje |
| 2 | Reka želv | 10.010 px | 23 | 6 | 66 s | 63 s | želve, hlodi, potoki |
| 3 | Pečine | 8.600 px | 23 | 5 | 56 s | 52 s | padajoči kamni, prepadi |
| 4 | Jama | 8.000 px | 19 | 4 | 84 s | 81 s | tema z baklo, strop, netopirji, kapniki |
| 5 | Pobočje | 11.500 px | 19 | 5 | 75 s | 70 s | klanci, valeči kamen (4×) |
| 6 | Vulkan | 6.430 px | 16 | 5 | 66 s | 58 s | lava, gejzirji, **Grabež** |

Celotna Pot z botom: zmaga brez padca v 401 s, 55.340 točk.

### Format odseka in vzorca

Odsek je `build(meta, pieces)` iz `track.js`:

```js
export default build({ id: 'reka', n: 2, name: 'Reka želv', theme: 'reka' }, `
  "SKOK^ 60 kamen 160 zelva 200 cp hlodi ...`);
```

Beseda = id vzorca iz `patterns.js`, število = ravnina v px, `cp` = kontrolna točka, `"BESEDILO_Z_PODČRTAJI` + ikona
`^`/`v`/`>` = napis ob poti. `track.js` sam doda **najmanjšo ravnino** med vzorcema (`SPACING` 90 px + 64 px za vsako
stopnjo razlike med izstopnim intervalom prejšnjega in vstopnim intervalom naslednjega), zalet na začetku, `pre`
(vzorci s časovanjem: 200 px) in **samodejne kontrolne točke** (vsakih ~1800 px pred vzorcem, ki ga lahko začneš s
stopnjo 2; ne sredi `noCp` vzorcev; arena šefa je vedno kontrolna točka). Izhod:
`{ id, n, name, theme, length, h0, ground: [{x, w, t, dy}], obstacles: [{type, x, ...}], checkpoints, targetTime, boss, pieces }`.

Vzorec: `P(id, teme, težavnost 1–3, vstop [min, max], izstop [min, max], dolžina, tla, ovire, dodatno)` — tla
`{ x, w, t: 'gap'|'water'|'lava'|'slope', dy }`, ovire z `x` relativno na začetek vzorca. 45 vzorcev po temah.

### Dnevna proga (`daily.js`)

`dailyPlan(seed)`: rng `seed + ':kolo:daily'`, za vsako temo (gozd → vulkan) vzorci do ~4300 px z največjo težavnostjo
`[1, 2, 2, 2, 3, 3]`, med njimi 100–200 px ravnine; finale 50 % Grabež (2 preskoka), 50 % široka luknja. Poštenost
stikov preverjajo testi na 300 semenih, bot prevozi 1. in 2. odsek brez napake na 98 od 100 semen.

## Grabež (`bosses/grabez.js`)

Teče 150 px pred Kremenom in vsakih 56 sličic odvrže jajce (preskoči ga), po 200 sličicah se obrne (44 sl. opozorila)
in zakoraka nazaj — **preskoči ga**. Po 3 preskokih (dnevna: 2) spusti žar in odleti. Po 70 s pobegne (odsek se konča
brez bonusa za šefa). Stanje je JSON, brez naključja.

## Tehnika

- `sim.js` — `simInit({ seed, mode, start, sections, lives, inf, god })`, `simStep(s, maska)`, `simClone`, `simSkipTo`,
  `summary`, `stateHash`. Faze: intro → ride/boss → fall → tally → over. Dogodki v `s.events` (zvok, izris, dosežki).
- **Maska vnosov:** `FAST = 1`, `SLOW = 2`, `JUMP = 4`, `DUCK = 8` (`IN`).
- `bot.js` — iskanje naprej (DFS) po kosih 8 sličic (vozi, plin, zavora, sklon, skok v sl. 0/2/4/6), globina 40 kosov,
  proračun 60.000 vozlišč; v zraku samo ena akcija, enaka stanja se ne preiskujejo dvakrat. Za teste, `?demo=1`, debug.
- `replay.js` — RLE `"<maska hex><dolžina base36>"` ločeno s piko. Posnetek teka `{ v: 1, seed, mode, start, inf,
  inputs, score, frames }` (koda za URL: base64url JSON, `?replay=<koda>|zadnji|dnevni`); dnevni tek < 8 kB.
- `ghost.js` — posnetek odseka `{ v: 1, n, inputs, frames }`; ghost je **lastna simulacija** (vadba odseka `n`), ki
  teče v koraku z igralcem od začetka odseka. Shrani se najboljši čist tek odseka (Pot, Nadaljuj, Moderna, Vadba).
- `engine.js` — zanka s fiksnim korakom (60 Hz), snemanje, ghost, zvok, izris; `draw.js` riše svet (paralaksa, teme,
  tema v jami z baklo), `sprites.js` pikselne sprite, `audio.js` SID glasbo in učinke (`shared/retro/sid.js`).
- `cloud.js` — napredek online prek `shared/progress.js` (slot `napredek`): `reach`, `best`, `secs`, `boss`, `modern`,
  `daily`, `dayrep` (dnevni posnetek), `ghost1..6`, `stats`. Lastnih tabel ni.
- Velikost polja ostane **320×200** (+ HUD): C64 občutek, celoštevilsko merilo; vidnost naprej je pri 5. stopnji
  ~1,1 s (test zahteva ≥ 0,8 s).

### Debug (`?debug=1`)

Izbira odseka (tudi dnevne proge), položaj v px, hitrost ×0,5/×1/×2, nesmrtnost, hitboxi, loki skoka po stopnjah,
»Na šefa«, »Bot igra« in drsniki za `balance.js` (v pomnilniku). Debug teki ne dajejo nagrad.
`?demo=1&odsek=N` — bot vozi odsek N.

## Dosežki

Prvi metri, Želvji most, Skozi temo, Ubežal, Žar je doma, Brez zavore, Čista pot, Dnevna proga, Kolar (100 km),
Nabiralec (10 sadežev v teku).

## Hub

`hub.reportGame({ won, players: 1, score, daily })` po vsakem teku; dogodki `kolo:section`, `kolo:boss`, `kolo:clean`,
`kolo:meters` (vrednost 100, `times` = stotine metrov) in `kolo:score`; XP `10 + 10/odsek + 40 Grabež + 30 dnevna`.
Naloge v `games.json`, adventni dan 20.

## Testi

`tests/kolo.js` (25 testov): tabela skoka, medpomnilnik, determinizem, vsaka ovira, točke in življenja, moderna,
Grabež, poštenost stikov (6 odsekov + 300 dnevnih semen), vsak vzorec prevozen, odseki 40–90 s, bot na dnevnih
odsekih (≥ 90 %), posnetek, ghost, oblak.
