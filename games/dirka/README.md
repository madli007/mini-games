# Hrčkova dirka (`games/dirka/`)

Dirka hrčkov v kroglah po širokih zračnih progah: 2–8 igralcev, vsak na svoji napravi (PC ali telefon, poljubno mešano),
prvi v cilju zmaga. Je **samostojna igra** in ne način Krogle: ima svojo kartico v hubu, sobe, lestvice in naloge,
Krogla pa ostane singleplayer. Povezave »🏁 Hrčkova dirka« so v meniju Krogle in Rušilca.

Igra **ne kopira kode**: fizika, izris, vnos in zvok so iz `../krogla/`, trki, sunek in omrežni paketi iz `../rusilec/`,
format široke proge in vrstni red iz `../frnikole/`.

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (7 modulov, 1872 vrstic). Preberi to, nato samo module, ki jih spreminjaš
(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs dirka`.

| Modul | Vrstic | Vloga | Glavni izvozi |
|---|---|---|---|
| `bots.js` | 72 | boti. Krmili jih autopilot Hrčkove krogle (../krogla/autopilot.js → pilot), ki dobi eno premično točko poti: tarča teče pred botom po njegovi … | `BOT_LEVELS`, `botName`, `alongRoute`, `botInput` |
| `game.js` | 1068 | meni, lobby, potek igre (odštevanje, dirka, med dirkami, konec), mreža, HUD, zvok, nagrade. | — |
| `logic.js` | 120 | nastavitve, izbira prog, startna mreža, točke turnirja, XP, dosežki, napisi (čista logika, brez DOM-a). | `POINTS`, `SERIES_RACES`, `MODES`, `DEFAULT_CFG`, `sanitizeCfg`, `pickTracks` … (+8) |
| `net.js` | 92 | omrežni sloj (čista logika, brez DOM-a) nad ../rusilec/net.js. | `NET`, `posHz`, `packCars`, `unpackCars`, `Remote`, `applyCar` … (+1) |
| `race.js` | 287 | simulacija dirke (čista logika, brez DOM-a). | `RACE`, `createRace`, `progress`, `standings`, `stepRace`, `dropCar` … (+9) |
| `track.js` | 143 | format široke proge, validator in napredek po poti. | `raceLevel`, `raceWorld`, `validateRaceTrack`, `geometry`, `locate`, `isRisky` … (+5) |
| `view.js` | 90 | izris dirke. Podrazred ArenaRenderer (Rušilec): isti svet, hrčki, imena, obroči in učinki. Drugačno: kamera za svojo kroglo (Renderer._camera iz … | `yawOf`, `RaceRenderer` |

**Podatki:** `tracks/` (6 JSON).
**Testi:** `tests/dirka.js` (`node tests/run-node.mjs dirka`).
**Orodja:** `tools/dirka-tracks.mjs`.
<!-- ZEMLJEVID-MODULOV:END -->

## Kontrole

| Naprava | Premik | Sunek | Nazaj na točko |
|---|---|---|---|
| PC | puščice / WASD ali miška (krogla gre proti kazalcu) | preslednica ali klik | R ali ↺ |
| Telefon | palica levo spodaj ali nagib | gumb **SUNEK** | ↺ |

Vhod je relativen na kamero. Kamera se obrača s progo; v »Ta naprava« je tudi mirna kamera s stalno smerjo.
**Samo zaslon (TV)** (`?tv=1` ali gumb v lobbyju): naprava ne dirka, kamera sledi vodilni skupini.

## Načini in pravila

- **👻 Ghosti** (privzeto): brez trkov, tuje krogle so prosojne. Vsak vozi lokalno, brez zamika.
- **💥 Trki:** krogle se odbijajo in izrivajo. Vse simulira host, gostje svojo kroglo napovedujejo.
- **⚡ Sunek** (izklopljen): pospešek v smeri vhoda, ohlajanje 4 s.
- **Proge:** ena, naključna ali **turnir** treh (točke 10-8-6-5-4-3-2-1; vodilni naslednjič začne zadnji). Krožna proga: 1 ali 2 kroga.
- **Boti:** 0–7, Lahek / Srednji / Težek; vsak ima svojo linijo. Trening z boti (ali sam proti uri) je v meniju.
- Startna mreža 2 × 4. Padec ali R → zadnja lastna kontrolna točka, ura teče naprej.
- Po prvem v cilju imajo ostali še **30 s**, nato odloči napredek. Ko so v cilju vsi ljudje, se na bote čaka le 3 s.
- Čas v cilju upošteva delček koraka. Razlika pod 0,05 s med prvima = **foto finiš**.
- Kdor pride med dirko, gleda; v turnirju dirka od naslednje proge, če je prostor.
- **Lestvica** na progo: najboljši čas (ms, manj je bolje), seed `dirka:<proga>`, za dva kroga `dirka:<proga>:2`.
  **Časi dirk s sunkom se ne oddajo.**
- **XP:** 20 + 10 za stopničke + 30 za zmago (z vsaj še enim človekom); vadba 10. `hub.reportGame({ won, players, score: mesto })`.
  Dogodki `dirka:cilj`, `dirka:oder`, `dirka:zmaga`. Dosežki: `prva-zmaga`, `foto-finis`, `brez-padca`, `od-zadaj`,
  `bliznjica`, `turnir`, `polna-mreza`.

## Moduli

| Datoteka | Vsebina |
|---|---|
| `track.js` | format, validator, lega na progi in napredek |
| `race.js` | simulacija: start, točke, padci, cilj, vrstni red, shranjevanje stanja |
| `bots.js` | vhod bota (pilot Krogle + linija, skoki, izogibanje) |
| `logic.js` | nastavitve, turnir, startna mesta, XP, dosežki, napisi |
| `net.js` | paketi krogel nad `../rusilec/net.js` |
| `view.js` | `RaceRenderer` (nad izrisom Rušilca): ghosti, črte točk, kamera |
| `../frnikole/steza.js` | videz steze: robniki, sledi vožnje, startna mesta, vrata START in CILJ, puščice |
| `game.js` | meni, lobby, zanka, HUD, protokol |

Napredek se meri po razdalji ob poti in ne s `physics.step`: njegova točka ima polmer 0,75 m, kar je za 7 ploščic široko progo
premalo. Vrstni red zato velja tudi med točkami.

## Omrežni protokol

Vsaka naprava ima celo dirko; `simulates(c)` pove, katere krogle računa sama.

| Sporočilo | Kdo | Kaj |
|---|---|---|
| `hello` | vsak | videz, TV, `req` (prosim za odgovor), `lost` (sem host brez stanja) |
| `full` | host, 1×/s in ob dogodkih | igralci, proge, faza, ura, rezultati, stanje dirke |
| `pos` | ghosti: vsak | svoja krogla, 12×/s (nad 6 igralcev 9×/s) |
| `snap` | host | ghosti: boti · trki: vse krogle + dogodki |
| `fin` | ghosti: vsak | čas, padci, tvegana pot; ponavlja se, dokler ga host ne potrdi |
| `in` | trki: gost | vhod, sunek, vrnitev |
| `resync` / `evs` | trki | manjkajoči dogodki |
| `back` | gost → host | host je osvežil stran: vrne mu celotno stanje |

Paket krogel: `{ g: igra, r: dirka, i: [indeksi], p: [napredek dm, krog, točka, padci …], s, t, d }`, `d` je posnetek Rušilca (Int16, base64).

- Host čas pod **30 %** `dev.time` zavrne (ne gre ne v vrstni red ne na lestvico).
- **Odhod hosta:** ghosti vozijo naprej brez prekinitve, nov host prevzame bote in zbiranje časov; v trkih nadaljuje iz zadnjega
  posnetka. Boti stojijo, dokler soba ne določi novega hosta (približno 5 s).
- **Osvežitev:** v ghostih se igralec vrne na svojo zadnjo točko, v trkih nadaljuje, kjer je krogla.
- Skrit zavihek vozi naprej s časovnikom.

## Proge

| # | Proga | Dolžina | Posebnost |
|---|---|---|---|
| 1 | Vrtni spust | 267 m | odbijači, vrtljiva plošča, skok čez luknjo v razcepu |
| 2 | Velika kuhinja | 253 m | sklede, lepljiv sirup, vzmeti, vrtljiva plošča |
| 3 | Nočna izmena | 254 m | tekoči trakovi v obe smeri, kladiva, odbijači |
| 4 | Ledeni greben | 268 m | led, bočni veter, odseki brez ograj |
| 5 | Neonski krog | 287 m | krožna, 1 ali 2 kroga |

Datoteke `tracks/*.json` piše generator. Format = proga Krogle (`map`, `hmap`, ovire) + polja Frnikol:

```jsonc
{
  "path": [[x, z], …], "widths": [ … ],      // sredinska črta in širina
  "splits": [{ …, "risk": "main" | "alt" }], // razcep in katera pot je tvegana
  "cps": [ … ], "finish": 250,               // kontrolne točke in cilj
  "grid": [[x, z], …],                       // natanko 8 startnih mest
  "loop": { "from": 7 },                     // le krožna proga
  "dev": { "time": 43.1, "lap": 46.3 }       // čas autopilota (vpiše generator)
}
```

### Kako dodati progo
1. V `tools/dirka-tracks.mjs` dodaj vnos v `TRACKS`: želvica vozi po sredinski črti (`to`, `bend`, `jumpSplit`, `split`,
   `bump`, `spin`, `hammer`, `fan`, `close`). Širina 5–7 ploščic, med odseki vsaj nekaj praznega prostora.
2. `node tools/dirka-tracks.mjs --dump=6` izriše progo, `--only=6 --check -v` jo preveri in izpiše mesta padcev.
3. `node tools/dirka-tracks.mjs` zapiše JSON-e in `index.json`. Preveri: autopilot pride brez padca po vseh poteh,
   8 botov s trki konča v razumnem času, noben startni slot ne zmaga v več kot 30 % dirk, čas 40–90 s.
4. `node tests/run-node.mjs dirka`.

Želvica je v `tools/lib/track-turtle.mjs` skupna z `tools/frnikole-tracks.mjs`: po spremembi poženi oba generatorja,
`games/frnikole/tracks/` mora ostati brez razlik.

## Razvoj
`?offline=1` (več zavihkov), `?igralec=2`, `?dev=1` (sličice/s, `window.__di`), `?q=low|medium|high|ultra`.
