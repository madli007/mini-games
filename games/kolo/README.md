# Kamnito kolo (`games/kolo/`)

Jamski kolar **Kremen** na **kamnitem enokolesu** lovi pernatega dinozavra **Grabeža**, ki je ukradel vaški žar —
čez tri svetove (Kamniška dolina, Ledena doba, Pradavna močvirja) do Grabeževega vrha.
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

**2. svet — Ledena doba**

| Ovira / tla | Kaj narediš |
|---|---|
| zamet (sneg) | upočasni (−16 podenot/sl.) — prej prestavi višje |
| led | pospešek 1 namesto 2, **zavora prime šele po 14 sličicah** (drsenje); zaviraj prej |
| razpoka v ledu | led čez vodo poči, ko zapelješ nanjo: hitro čez (≥ 3. stopnja) ali preskoči |
| snežna kepa | raste in se kotali proti tebi — preskoči |
| mamut | prečka pot v ritmu — sklon pod trebuh ali počakaj |
| ledene sveče, nizek ledeni strop | kapniki padajo (senca), strop — sklon |
| snežni plaz | lov od zadaj, ki pospešuje (116 → 162 podenot/sl.) — 4.–5. stopnja, ne zaviraj |
| ledena stena | razbiješ jo le z **zaletom**: 1 s (60 sl.) na 5. stopnji (`k.g5`), sicer trk |

**3. svet — Pradavna močvirja**

| Ovira / tla | Kaj narediš |
|---|---|
| blato | upočasni (−24 podenot/sl.) |
| lokvanj | nosi te, a se po pristanku potopi (opozorilo) — skoči naprej |
| žaba | skače v ritmu čez pot — preskoči ali počakaj |
| vrat brontozavra | premikajoča se tla (dviga in spušča se) |
| **liana** | skoči proti njej in se je primeš (±10 px); zamah traja 30 sl., **kot zamaha (25°–70°) je odvisen od hitrosti**, nato te izpusti v skok |
| gejzir, ki dvigne | v izbruhu te dvigne (višji, daljši skok čez prepad); pod nizkim stropom |
| oblak pare | samo zakrije pogled |
| pterozaver | prileti nizko (sklon) ali visoko (ne skači) |
| podor | pečina se poruši za tabo — ne ustavljaj |
| jajce | pada z neba (senca) — izogni se |

Periodične ovire so funkcija **ure ovir** `s.ot` (= `s.t`, v 2. krogu `s.t · tmul / 100`), sprožene si zapomnijo
sličico sprožitve (`s.trig[i]`).

## Načini

- **Pot:** 18 odsekov v treh svetovih (med svetovoma **zemljevid**), 3 življenja, po napaki znova na začetku odseka (pri šefu na začetku arene).
  Dodatno življenje pri 10.000 in nato vsakih 25.000 točk (največ 9). Lestvica `seed: 'pot'` (več je bolje).
  Po Grabežu v gnezdu: **zaključna sekvenca** (vrnitev v Kamnišče, žar spet gori, Kremen izkleše drugo kolo) in
  **špica** s statistiko teka, nato **2. krog**: znova od 1. odseka, ovire hitrejše (+20 % na krog, največ +40 %),
  točke ×2. Lestvica **»Najdlje«** (`seed: 'najdlje'`, vrednost `krog · 100 + odsek`).
- **Nadaljuj:** Pot od izbranega doseženega odseka (brez lestvice).
- **Moderna vožnja:** vseh 18 odsekov (do zaključne sekvence), neskončno življenj, po napaki na zadnjo kontrolno točko in **+3 s kazni**; meri se skupni čas
  in število padcev. Lestvica `seed: 'moderna'` (ms, manj je bolje).
- **Dnevni izziv:** isto seme za vse (`hub.dailySeed()`), seme izbere **svet** (1–3), 6 kratkih odsekov tem tega sveta
  (~3 min); pred prvo pojavitvijo vsake mehanike je **napis-uvod** (`MECH_INTRO`); finale šef sveta na nižji težavnosti
  (Grabež 2 preskoka, Mrazoklun 2 steni, Grabež v gnezdu 2 preskoka) ali »zadnji skok«. Svet 1 je enak kot v 1. delu. **Šteje prvi poskus** (tudi na drugi napravi — stanje `daily` je v oblaku); naslednji so trening.
  Lestvica: `score · 1000 + (999 − sekunde)`.
- **Dirka v živo** (2–10): spodaj.
- **Trening:** odklenjen odsek, neskončna življenja, počasnejša igra (×0,75); brez lestvice in kovancev, najboljši čas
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
| 7 | Snežna ravnica | 10.370 px | 21 | 5 | 68 s | 63 s | zameti, kepe, kamni |
| 8 | Zamrznjeno jezero | 8.430 px | 19 | 5 | 55 s | 51 s | led, razpoke, luknje v ledu |
| 9 | Ledene sveče | 8.250 px | 18 | 5 | 64 s | 64 s | kapniki, nizek strop na ledu |
| 10 | Mamutova pot | 9.190 px | 17 | 4 | 75 s | 74 s | mamuti, čreda, kepe |
| 11 | Plaz | 12.620 px | 16 | 6 | 83 s | 77 s | snežni plaz (3×), prepadi |
| 12 | Ledeniški prelaz | 6.260 px | 14 | 4 | 62 s | 56 s | ledena stena (zalet), **Mrazoklun** |
| 13 | Močvirje | 7.820 px | 19 | 4 | 57 s | 56 s | blato, lokvanji, žabe |
| 14 | Brontozavrov most | 9.110 px | 16 | 5 | 60 s | 56 s | vratovi brontozavrov |
| 15 | Liane | 8.050 px | 20 | 4 | 53 s | 53 s | liane čez prepade |
| 16 | Gejzirji in para | 7.630 px | 17 | 4 | 50 s | 45 s | gejzirji, ki dvignejo, para |
| 17 | Pterozavri | 8.050 px | 19 | 4 | 58 s | 58 s | pterozavri, podori |
| 18 | Grabežev vrh | 7.140 px | 16 | 5 | 72 s | 69 s | spirala, jajca, **Grabež v gnezdu** |

Celotna Pot (18 odsekov) z botom z nesmrtnostjo: 1025 s skupnega časa, 165.310 točk, nato zaključek in 2. krog.
Ciljni časi odsekov s šefom ali čakanjem (4, 6, 9, 10, 12, 13, 17, 18) so ročni.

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
`{ x, w, t: 'gap'|'water'|'lava'|'slope'|'snow'|'ice'|'mud'|'neck', dy }`, ovire z `x` relativno na začetek vzorca.
Vzorci po temah (1. del 45, 2. del še ~50); `mech` označi mehaniko za napis-uvod na dnevni progi.

### Dnevni izziv (`daily.js`)

`dailyWorld(seed)` (rng `seed + ':kolo:svet'`) izbere svet; `dailyPlan(seed)`: rng `seed + ':kolo:daily'`, za vsako temo sveta vzorci do ~4300 px z največjo težavnostjo
`[1, 2, 2, 2, 3, 3]`, med njimi 100–200 px ravnine; finale 50 % šef sveta, 50 % široka luknja; pred prvo
pojavitvijo mehanike napis (test na 300 semenih). Poštenost
stikov preverjajo testi na 300 semenih, bot prevozi 1. in 2. odsek brez napake na 98 od 100 semen.

## Šefi (`bosses/`)

### Grabež (`grabez.js`, 6. odsek)

Teče 150 px pred Kremenom in vsakih 56 sličic odvrže jajce (preskoči ga), po 200 sličicah se obrne (44 sl. opozorila)
in zakoraka nazaj — **preskoči ga**. Po 3 preskokih (dnevna: 2) spusti žar in odleti. Po 70 s pobegne (odsek se konča
brez bonusa za šefa). Stanje je JSON, brez naključja.

### Mrazoklun (`mrazoklun.js`, 12. odsek)

Leti 130 px pred Kremenom in vsakih 46 sličic spusti **ledeno kocko** (senca, nato pade — izogni se). Nato zakriči
»ZALET!« (40 sl. opozorila) in postavi **ledeno steno** 440 px pred Kremenom: razbiješ jo le z zaletom (1 s na 5.
stopnji). Po 3 razbitih stenah (dnevna: 2) odleti. Časovna omejitev 80 s. Dosežek **Zalet**: vse 3 stene v prvem poskusu.

### Grabež v gnezdu (`gnezdo.js`, 18. odsek)

Kot Grabež, a hitreje (napad 88 podenot/sl.) in z **vabami** (vsak 2. obrat se obrne, a ne napade). Po 3 preskokih
vzleti in žar mu pade iz kljuna nad **prepadom** (110 px) — **ujemi ga v skoku**. Ujet žar = konec Poti (zaključek).
Prepad brez žara ali žar pade pregloboko → napaka. Brez časovne omejitve.

## Ghosti

- **Do 3 ghosti** na odseku (Pot, Nadaljuj, Trening): **moj najboljši tek**, **najboljši med prijatelji** (igralci, s katerimi
  si dirkal — `rivals` v oblaku) in **igralec z lestvice** (najboljši ali izbran: na lestvici odseka klikni vrstico →
  »Izberi za ghosta«). Vsak ima barvo in ime nad glavo, je prosojen, brez trkov, in nosi kozmetiko svojega igralca.
- Objava: po čistem teku odseka `hub.saveGhost({ level: 'odsek:<n>', timeMs, data })` (manj je bolje), po dnevnem teku
  `level: 'dnevna:<datum>'`, `timeMs` = točke, `order: 'desc'`. `data` = base64 JSON posnetka (≤ 12.000 znakov).
  Tabela `kolo_ghosts` in RPC `kolo_save_ghost` sta v `supabase/games/kolo.sql` (strežnik zavrne čas odseka, hitrejši
  od najmanjšega mogočega — blok SECTIONS = `race.minFrames`).
- **Premagan ghost prijatelja** (čist tek, hitreje): dogodek `kolo:ghost-beat`, +10 XP (največ 3 na dan), dosežek
  **Lovec na ghoste**.
- **Posnetek z lestvice:** klik na vrstico lestvice odseka ali dnevne proge (▶) → »Predvajaj« v retro predvajalniku
  (×1/×2/×4, »Do šefa«, kadar ima proga šefa).

## Dirka v živo (`race.js`, `mp.js`)

- **2–10 igralcev** v sobi (`hub.createRoom`, koda, QR, `?room=`), host izbere progo: dnevna, svet 1–3 ali en odsek
  (samo do svojega najdaljšega odseka). Vsi vozijo **isto progo hkrati** v svoji deterministični simulaciji (način
  `dirka`): padec = zadnja kontrolna točka + 3 s kazni, brez življenj. Drugi so **ghosti z imeni** (prosojni, s kozmetiko).
- **Sporočila:** `kl:st` ~12 Hz (položaj, stopnja, faza, napredek, čas, padci; prejemnik interpolira z zamikom 100 ms,
  brez drsenja čez kontrolno točko ali mejo odseka), `kl:fin` (končni čas), `kl:res` (host objavi rezultate).
- **Odštevanje** 3-2-1, ob strani **trak napredka** (mesto, ime, % ali čas). Mesta: končani po času (nato padcih),
  ostali po napredku, nato odšli, na koncu diskvalificirani.
- **Host preverja:** čas, hitrejši od najmanjšega mogočega (`minFrames`: vsak odsek na 5. stopnji brez zaviranja,
  šef ≥ 4 s, −15 %), je diskvalifikacija (⛔). Igralec brez novic 15 s (`STALE_MS`) ali brez prisotnosti šteje kot
  odšel; če kasneje vseeno pripelje, host rezultate objavi znova.
- **Prenos hosta:** vsak ima vse stanje (vsi pošiljajo vsem); novi host (`hostChanged`) objavi rezultate, ko vsi končajo.
- **Ponovna povezava:** položaj (kontrolna točka) se sproti shranjuje lokalno (`kolo:race:<koda>:<id>`); po osvežitvi
  nadaljuješ tam (+3 s kazni). Brez shranjenega položaja gledaš.
- **TV:** `?tv=1` (ali kljukica v lobbyju) — host je samo zaslon z velikim trakom, ne vozi.
- Konec: `ui.results`, `hub.reportGame` enkrat, zmagovalec +20 XP, dogodek `kolo:race-win`, dosežek **Zmagovalec
  dirke** (≥ 3 igralci). Soigralci se zapomnijo kot »prijatelji« za ghoste.
- Test brez drugih ljudi: `?debug=1&bot=1` — v dirki namesto tebe vozi bot.

## Kozmetika (trgovina → Za igre → Kamnito kolo)

Sloti `wheel` (kolo: platišče, pesto, lise), `outfit` (krzno in kapa) in `trail` (sled za kolesom): 6 koles
(granit brezplačno, bazalt, mahovnato, ledeno, **zlato** — dosežek Drugi krog, **žareče** — dosežek Končni žar),
6 krzen (rjavo brezplačno, sivo, belo, tigrasto, mamutova lobanja, perje Grabeža) in 4 sledi (prah brezplačno, iskre,
snežinke, listje). Samo videz (hitbox in fizika sta enaka); vidno v igri, na ghostih, tekmecih v dirki in v posnetkih.
`games/kolo/skins.js` → `skinOf(equipped)`. Katalog: `shared/cosmetics.js`, SQL: `node tools/shop-sql.mjs --write`.

## Tehnika

- `sim.js` — `simInit({ seed, mode, start, sections, lives, inf, god, scope })`, `simStep(s, maska)`, `simClone`, `simSkipTo`,
  `summary`, `stateHash`. Faze: intro → ride/boss → fall → tally → (map | ending) → over;
  `simResume` (dirka: ponovna povezava), `raceSections(scope, seed)`. Dogodki v `s.events` (zvok, izris, dosežki).
- **Maska vnosov:** `FAST = 1`, `SLOW = 2`, `JUMP = 4`, `DUCK = 8` (`IN`).
- `bot.js` — iskanje naprej (DFS) po kosih 8 sličic (vozi, plin, zavora, sklon, skok v sl. 0/2/4/6), globina 40 kosov,
  proračun 60.000 vozlišč; v zraku samo ena akcija, enaka stanja se ne preiskujejo dvakrat. Za teste, `?demo=1`, debug.
- `replay.js` — RLE `"<maska hex><dolžina base36>"` ločeno s piko. Posnetek teka `{ v: 2, seed, mode, start, inf,
  inputs, score, frames, scope? }` (v1 iz 1. dela ostanejo veljavni — dnevna v1 se predvaja v 1. svetu) (koda za URL: base64url JSON, `?replay=<koda>|zadnji|dnevni`); dnevni tek < 8 kB.
- `ghost.js` — posnetek odseka `{ v: 2, n, inputs, frames }`; ghost je **lastna simulacija** (vadba odseka `n`), ki
  teče v koraku z igralcem od začetka odseka. Shrani se najboljši čist tek odseka (Pot, Nadaljuj, Moderna, Trening).
- `engine.js` — zanka s fiksnim korakom (60 Hz), snemanje, ghost, zvok, izris; `draw.js` riše svet (paralaksa, teme,
  tema v jami z baklo), `sprites.js` pikselne sprite, `audio.js` SID glasbo in učinke (`shared/retro/sid.js`).
- `cloud.js` — napredek online prek `shared/progress.js` (slot `napredek`): `reach`, `best`, `secs`, `boss`, `modern`,
  `daily`, `dayrep` (dnevni posnetek), `ghost1..6`, `stats`, `far` (najdlje), `fin` (šefa, krogi), `beat` (premagani ghosti
  danes), `rivals` (soigralci); ghosti 7–12 v slotu `duhovi2`, 13–18 v `duhovi3` (omejitev velikosti zapisa).
  Javni ghosti so v `kolo_ghosts` (`supabase/games/kolo.sql`).
- Velikost polja ostane **320×200** (+ HUD): C64 občutek, celoštevilsko merilo; vidnost naprej je pri 5. stopnji
  ~1,1 s (test zahteva ≥ 0,8 s).

### Debug (`?debug=1`)

Izbira odseka (tudi dnevne proge), položaj v px, hitrost ×0,5/×1/×2, nesmrtnost, hitboxi, loki skoka po stopnjah,
»Na šefa«, »Bot igra«, **Zemljevid**, **Zaključek + špica**, **2. krog (od odseka)** in drsniki za
`balance.js` (led, zalet, liana, gejzir, Mrazoklun, gnezdo, krog — v pomnilniku). Debug teki ne dajejo nagrad.
`?demo=1&odsek=N` — bot vozi odsek N.

## Dosežki

Prvi metri, Želvji most, Skozi temo, Ubežal, Žar je doma, Brez zavore, Čista pot, Dnevna proga, Kolar (100 km),
Nabiralec (10 sadežev v teku); 2. del: Ledeni prelaz (Mrazoklun), Zalet, Drsalec (Zamrznjeno jezero brez napake),
Tarzan iz kamene dobe (Liane brez napake), Končni žar, Drugi krog, Zmagovalec dirke (≥ 3 igralci), Lovec na ghoste.

## Hub

`hub.reportGame({ won, players: 1, score, daily })` po vsakem teku; dogodki `kolo:section`, `kolo:boss`, `kolo:clean`,
`kolo:meters` (vrednost 100, `times` = stotine metrov), `kolo:score`, `kolo:world` (zemljevid med svetovoma),
`kolo:finale`, `kolo:race-win`, `kolo:ghost-beat`; XP `10 + 10/odsek + 40/šef + 30 dnevna + 60 končni žar + 20 zmaga v
dirki + 10/premagan ghost prijatelja (največ 3 na dan)`. Igra je v `games.json` `realtime`, 1–10 igralcev.
Naloge v `games.json`, adventni dan 20.

## Testi

`tests/kolo.js` (35 testov): tabela skoka, medpomnilnik, determinizem, vsaka ovira, točke in življenja, moderna,
Grabež, poštenost stikov (18 odsekov + 300 dnevnih semen vseh treh svetov, napisi pred mehanikami), vsak vzorec prevozen,
odseki 40–90 s in šefi z botom (Node vseh 18), bot čez celo Pot (zemljevida, zaključek, 2. krog), led (zamik zavore),
zalet in stena, liana (zamah po hitrosti), gejzir/lokvanji/vrat/pterozavri, 2. krog, posnetek (v1 in v2, `scope`),
ghost (base64, velikost), `kolo.sql` = `minFrames`, dirka (sporočila, interpolacija, vrstni red, nemogoči časi,
enaki rezultati pri vsakem hostu, ponovna povezava), kozmetika, oblak (18 ghostov v 3 slotih, najdlje, tekmeci), XP.
