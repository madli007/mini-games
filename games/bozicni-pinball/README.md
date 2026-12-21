# Božični pinball — *Trije dobri možje*

Snežna decembrska miza za MINI GAMES hub: Miklavž s parklji, Božiček s sanmi in dimnikom, Dedek Mraz z novoletno
jelko. Igra **uvaža motor** iz `../pinball/src/engine/` (fizika, jedro, izris, DMD, zvok, UI, lestvica) — tu je le miza:
geometrija, pravila, grafika in besedila. Vse je proceduralno (canvas/WebGL), brez slikovnih datotek.

- Zagon: <http://localhost:8124/games/bozicni-pinball/> (`?offline=1` offline hub, `?debug=1` sloj za uglaševanje,
  `?debug=shots` mapa strelov). Iz Alu mize: gumb »🎄 Božična miza«; tu gumb »Alu miza«. `games/pinball/?miza=bozic`
  preusmeri sem (lestvica mora biti pod `bozicni-pinball`).
- Lestvica prek huba po uporabniku: `gameId = bozicni-pinball`, `seed = miza:bozic:f<PHYSICS_VERSION>` (zdaj `miza:bozic:f3`).
- Orodja (iz korena repoja): `node tools/pinball-shots.mjs bozic --korak=1`, `node tools/pinball-bot.mjs bozic 200`,
  testi `node games/pinball/tests/run-node.mjs` (sklop »božična«).

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (9 modulov, 3072 vrstic). Preberi to, nato samo module, ki jih spreminjaš
(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs bozicni-pinball`.

| Modul | Vrstic | Vloga | Glavni izvozi |
|---|---|---|---|
| `table/art.js` | 721 | STATIČNA IN DINAMIČNA GRAFIKA (vse proceduralno, brez slikovnih datotek) floor : snežna noč (temno modra pokrajina, vasica z okni, zameti, … | `along`, `drawFloor`, `drawMask`, `drawRaised`, `drawEmissive`, `drawRamp` … (+3) |
| `table/config.js` | 138 | BOŽIČNA MIZA »Trije dobri možje« — konfiguracija (besedila, ravnotežje, paleta) Splošne fizikalne konstante so v ../../pinball/src/engine/config.js. | `CFG`, `PAL`, `SHOTS`, `MODES`, `MINIS`, `MOZJE` … (+2) |
| `table/dmdfx.js` | 289 | DMD animacije (128 × 32) in zasloni med igro Kliče jih motor (engine/render/dmd.js): anims[ime](dmd, sporočilo, igra) za say(..., { anim }), … | `DW`, `man`, `anims`, `score` |
| `table/index.js` | 45 | BOŽIČNA MIZA »Trije dobri možje« — modul mize za motor (../../pinball/src/engine/) Logika (CFG, geometrija, pravila) se naloži tudi v Node (testi, … | — |
| `table/music.js` | 116 | proceduralna glasba (predvaja jo motor: engine/audio.js → Music.scheduleSong) SAMO ljudske ali javno dostopne melodije (avtorji umrli pred > 100 … | `music` |
| `table/rules.js` | 1299 | BOŽIČNA MIZA »Trije dobri možje« — PRAVILA (vtičnik jedra ../../pinball/src/engine/game.js) Prompt 23: skill shot (Z·V·O·N) in super skill shot … | `ARROW`, `BozicRules` |
| `table/sfx.js` | 73 | zvočni efekti (vse sintetizirano v kodi, brez datotek) sfx(audio, ime, podatki) kliče motor ob vsakem dogodku (engine/app.js); vrne true, če efekt … | `sfx` |
| `table/table.js` | 241 | BOŽIČNA MIZA »Trije dobri možje« — geometrija (logične koordinate 600 × 1000, y navzdol) Plasti: 0 = igralna površina, 1 = leva žičnata rampa … | `PLUNGER_Y`, `OUT`, `smooth`, `RAMP_L`, `RAMP_R`, `POS` … (+1) |
| `table/view.js` | 150 | grafika in besedila za brskalnik (art, DMD, UI, pomoč) | `envBlobs`, `dmd`, `ui`, `art`, `music`, `sfx` |

<!-- ZEMLJEVID-MODULOV:END -->

## Kontrole

| Vnos | Akcija |
|---|---|
| Z / ← / levi Shift | levi flipper |
| M / → / desni Shift | desni flipper **in zgornji flipper »Kepa«** |
| Presledek / ↓ (drži in spusti) | izstrelitev; **drži levi flipper med izstrelitvijo = super skill shot** |
| levi / desni flipper v nabiralniku | izbira načina (prejšnji / naslednji), **oba hkrati = potrdi** (sicer po 6 s privzeti) |
| B / ↑ | tresenje (TILT po 2 opozorilih) |
| P / Esc · O · Enter | pavza · zvok · začni igro |
| Dotik | leva/desna polovica = flipperja · povleci navzdol spodaj desno = plunger · ⇡ tresenje · ❚❚ pavza |

Pred izstrelitvijo flipperja premikata utripajoči skill shot kanal. Na začetnem zaslonu in v pavzi je **»? MAPA STRELOV«**
(prekrivna mapa vseh strelov s puščicami, imeni in legendo barv). V nastavitvah je stikalo **»Sneženje nad mizo«**.

## Postavitev (pahljača strelov, od leve)

| Strel | Element | Podaja (feed) | Funkcija |
|---|---|---|---|
| **Sankališče** (levi orbit) | orbit ob levi steni, **spinner »SANI«**, v kanalu **Dimnik** (luknja, ki se odpre) | čez vrh in desni orbit → desni inlane | combo, jackpot, kickback (spinner) |
| **Dimnik** | VUK v Sankališču: odprt, ko je prižgan lock | podzemno na levi inlane | **lock v vrečo** (3 mesta, vidno) |
| **Parklji** | drop banka 3 (P·A·R) levo od centra | — | odpre Dimnik (lock), add-a-ball med multiballom |
| **Smučka** (leva rampa) | ledena žičnata rampa s trakovi sladkornih palčk, prečka mizo | **desni inlane** | combo, jackpot, štetje ramp |
| **Jelka** (center) | ozek kanal do ujete žogice **Okrasek**, za njo jelka (igrača) | sredina (tvegano) | lučke jelke, **super jackpot** |
| **Vlakec igrač** (desna rampa) | rdeča plastična rampa s tiri in vlakcem | **levi inlane** | combo, jackpot |
| **Desni orbit** | kanal ob plungerju, v njem **nabiralnik »Pisma«** (luknja, ki se odpre) | čez vrh, vrata → kanal → levi inlane | combo, jackpot |
| **Pisma** (nabiralnik) | VUK v desnem orbitu: odprt, ko je prižgano pismo ali extra ball | podzemno na levi inlane | pismo (prompt 24: načini), extra ball |
| **Kepa** | tarča zgoraj desno, doseže jo le **zgornji flipper** | — | super skill shot, combo |
| Z·V·O·N | 4 rollover kanali na vrhu (lane change) | bumperji | skill shot, **bonus ×2 … ×6** |
| Snežaki | 3 pop bumperji v zgornjem levem žepu | — | točke |
| Adventni venec | 4 standupi (sveče): 2 ob rampah, 2 ob jelki | — | mystery (prompt 24), pismo |

Spodaj »italijansko dno« iz Alu mize (slingi »Sankač«, inlani, outlani, flipperji); vrh vodil med inlanom in outlanom je
12 px bližje sredini (64 / 501, več žogic v outlane, glej »Občutek«). Pod ustjem Jelke je majhen enosmerni deflektor
»Zvezdica« (obrnjen V, `passMoving`): žogica, ki se po kanalu vrne, ne pade naravnost med flipperja (SDTM 3,1 % → 0,8 % udarcev). Kickback »Sankač« v levem outlanu, ball save »Angelček« (S).

**Zakaj sta Dimnik in Pisma v orbitih:** merilec strelov je pokazal, da so streli med centrom in orbitoma pri tej geometriji
flipperjev hitro »prepihani« (okno 4–10 ms, kot Alu livarna 1–7 ms). Luknja v kanalu orbita, ki se odpre le, ko je na
voljo nagrada, ima okno orbita (≈ 54 ms), zaprta pa ne zmoti pretoka (flow).

## Pravila (prompt 23)

- **Skill shot:** izstrelitev v utripajoči kanal Z·V·O·N → 150.000 (vsak naslednji +50.000).
- **Super skill shot:** drži **levi flipper** med izstrelitvijo → up-post na vrhu desnega orbita ustavi žogico (fiksna moč),
  pade na zgornji flipper **Kepa**; v **3 s** zadeni **Kepo** → 1.000.000.
- **Ball save** 10 s po izstrelitvi, **kickback** v levem outlanu (spinner ga znova napolni vsakih 40 obratov),
  **tilt** (2 opozorili), **ball search**, **bonus** ob koncu žogice × bonus X (Z·V·O·N).
- **Darilni multiball:** Parklji (vse 3) → **Dimnik odprt** (zelena puščica Sankališča) → zadeni Sankališče: darilo (žogica)
  ostane v **vreči**, nova pride v plunger. Pri prvem multiballu ostane dimnik odprt za vse 3 locke, pozneje vsak lock
  znova odprejo Parklji. **3 darila → multiball s 3 žogicami** (ball save 15 s).
  - **Jackpot** (rdeče puščice) na obeh rampah in obeh orbitih (500.000, +100.000 po zadetku, +250.000 na naslednji multiball).
  - Vsi 4 → **super jackpot v Jelki** (zlata puščica, zvezda): 3× jackpot, nato se jackpoti znova prižgejo.
  - **Add-a-ball** enkrat: Parklji med multiballom.
- **Combo:** zaporedni veliki streli (Sankališče, Smučka, Jelka, Vlakec, desni orbit, Kepa) v 4 s → 25.000 × (n − 1), DMD
  »COMBO ×n«, bele puščice utripajo, dokler je okno odprto.
- **Extra ball** (oranžna): po **10 rampah** se prižge v nabiralniku (desni orbit).
- **Jelka:** vsak zadetek Okraska prižge lučko (9), vse → »JELKA OKRAŠENA« (250.000 × krog), zvezda zasveti.
- **Adventni venec:** 4 sveče → 50.000 in **adventni koledar** (vratca) v nabiralniku.

## Rulesheet (prompt 24): načini, mini-wizardi, Polnoč

```
Pisma (nabiralnik, desni orbit) → 6 načinov (2 na vsakega dobrega moža)
  ├─ Miklavž:    Parklji na pohodu, Polni škornji      → mini-wizard MIKLAVŽEVO
  ├─ Božiček:    Vožnja s sanmi, Dimnik za dimnikom   → mini-wizard SVETI VEČER
  └─ Dedek Mraz: Novoletna jelka, Ognjemet            → mini-wizard NOVOLETNI SPREJEM
Vsi trije mini-wizardi → WIZARD »POLNOČ« (v Jelki) → SREČNO! → Novo leto (vse ×2) → 2. krog
Vzporedno: Darilni multiball, Kepanje multiball (+ Božična zmešnjava), adventni koledar, Zvonček, hurry-up, Snežna veriga
```

### Pot do Polnoči (kratko)

1. Zadeni **desni orbit**, ko je ✉ prižgan (srebrna puščica): na začetku igre je prižgan, potem po **6 rampah ali novih
   svečah venca** (+2 za vsak že odigran način, največ +4).
2. V nabiralniku **izberi način s flipperjema** (levi/desni menjata, **oba hkrati potrdita**, sicer se po 6 s izbere
   privzeti — mini-wizard, če je pripravljen, sicer naslednji dobri mož po vrsti). DMD pokaže dobrega moža, ime in opis.
3. Ko sta **oba načina istega moža odigrana** (ni treba dokončati), je v naslednjem pismu na voljo njegov **mini-wizard**
   (★ na stranski plošči in vstavek ★ nad bonus X). Dokončana načina = polna vrednost, sicer ½.
4. Po **vseh treh mini-wizardih** se prižge **POLNOČ v Jelki** (zlata puščica in zvezda): zadeni Jelko (center).

### Načini (30–55 s, ball save 10 s, utripajoče puščice v barvi dobrega moža)

Med načinom DMD stalno kaže ime, časovnik, napredek in vrednost naslednjega strela; na koncu »SKUPAJ …«. Način je
**odigran** (½), ko se začne, in **dokončan** (✓), ko dosežeš cilj (končna nagrada). Načini se ne prekrivajo; Darilni ali
Kepanje multiball med načinom je dovoljen, način med multiballom ne (nabiralnik je zaprt).

| način | mož | čas | cilj (strele) | točke | posebnost |
|---|---|---:|---|---|---|
| **Parklji na pohodu** | Miklavž | 45 s | 6 parkljev (drop banka) | 400.000 na parklja, končna 1.500.000 | banka se vsakih 6 s dvigne (»Parkelj pobegnil!«); vsi 3 v 3 s = »UJETI!« +500.000 |
| **Polni škornji** | Miklavž | 45 s | 6 škornjev: 3 prižgani streli od 6 (orbita, rampi, Jelka, Parklji) | 200.000, vsak naslednji +75.000; končna 1.000.000 | zadeti strel se premakne drugam |
| **Vožnja s sanmi** | Božiček | 50 s | orbit → rampa → orbit → rampa (puščice kažejo naslednji korak) | 250.000 × korak, končna 1.000.000 | sani se na mizi vozijo po žici; zgrešen strel = sani počakajo |
| **Dimnik za dimnikom** | Božiček | 40 s | Dimnik (Sankališče) → Pisma (desni orbit) → Dimnik | hurry-up od 3.000.000, pada 700.000/s do 200.000 | luknja ciljnega dimnika je odprta; 3 zapored = super + 250.000 |
| **Novoletna jelka** | Dedek Mraz | 50 s | 9 lučk: Jelka +2, vsak drug velik strel +1 | 50.000 + 15.000 × lučka | zvezda na vrhu = konec z **dvojno** končno nagrado (2 × 600.000) |
| **Ognjemet** | Dedek Mraz | 40 s | 40 zadetkov (snežak 1, rampa 3, drug velik strel 1) | vrednost od 22.000 (+3.000 na zadetek); rampa ×3, drug velik strel ×2 | vsak zadetek izstreli ognjemet nad mizo; **zadnjih 10 s ×2**; cilj = 750.000, teče do konca časa |

### Mini-wizardi (2 žogici, 40 s, ball save 15 s, v nabiralniku)

| mini-wizard | tema | jackpot |
|---|---|---|
| **Miklavževo** | vse drop tarče so jackpot, banka se takoj dvigne | 500.000 (+50.000), vsa banka 2× |
| **Sveti večer** | obe rampi sta jackpot, sani krožijo po žici | 500.000 (+50.000) |
| **Novoletni sprejem** | jelka utripa, Jelka je **super jackpot** (3×) | 1.500.000 (+150.000) |

Ostali veliki streli med mini-wizardom +50.000. Delno odigran par načinov = 60 % vrednosti. **2. mini-wizard prižge extra ball.**

### WIZARD »POLNOČ«

**4 žogice** (ball save 20 s), na DMD ura in **odštevanje od 10 do 0**: vsak velik strel odšteje 1 in je **jackpot**
(1.000.000, +100.000). Pri 0: **»SREČNO!«** — ognjemet čez celo mizo, vse luči, **10.000.000**, nato **Novo leto**: vse točke
×2 do izgube žogic (ognjemet sam od sebe). Po koncu žogice se načini in mini-wizardi začnejo znova (**2. krog**, vse vrednosti
× krog). Če žogica odteče pred 0, se Polnoč konča brez SREČNO (nov krog vseeno).

### Ostale funkcije

- **Kepanje multiball** (2 žogici): Kepa (zgornji flipper) **5×** → »KEPANJE« v nabiralniku (snežna puščica). Jackpot na Kepi in
  obeh orbitih (250.000, +50.000), snežne kepe letijo ob vsakem zadetku. Med Darilnim multiballom se lahko zloži →
  **Božična zmešnjava** (5 žogic, +1.000.000, enkrat na igro); enako, če se Darilni multiball začne med Kepanjem.
- **Adventni koledar** (vijolična puščica): 4 sveče venca → v nabiralniku se odprejo **vratca** (24 na igro, DMD animacija).
  Nagrade (naključno, utežene): točke (100.000 + 25.000 × vratca), Angelček (ball save 20 s), lock (dimnik odprt), bonus +1×,
  prižgano pismo, Zvonček ×2, kickback, 3 lučke jelke, extra ball (redko), **Miklavževa šiba** (nič, za smeh); 24. vratca =
  **Božič** (2.000.000).
- **Zvonček** (množitelj mize): Z·V·O·N **dvakrat zapored** (v 30 s) → **×2 vse točke 30 s**, tretjič → ×3 (zlati kanali).
  Prvi komplet še vedno da bonus X.
- **Hurry-up** po vsakem locku (ki ne začne multiballa): Sankališče 15 s, 750.000 → 150.000 (zelena puščica hitro utripa).
- **Snežna veriga:** combo ×5 → 300.000, ×10 → 2.000.000 (dosežek).
- **Bonus ob koncu žogice** po postavkah na DMD: rampe ×20.000, orbiti ×15.000, parklji ×10.000, sveče ×15.000,
  pisma ×50.000, najdaljši combo ×25.000 — seštevek × bonus X.
- **Match** na koncu igre (darila na DMD), **lestvica huba** z imenom igralca (motor).

### Legenda vstavkov (dosledno na celi mizi)

| barva | pomen |
|---|---|
| rdeča | multiball / jackpot |
| zlata | super jackpot, Polnoč, Zvonček |
| zelena | lock (Dimnik odprt), hurry-up (hitro utripa) |
| oranžna | extra ball |
| vijolična | adventni koledar (mystery) |
| bela | combo (utripa = combo okno je odprto) |
| srebrna | pismo v nabiralniku (izbira načina) |
| snežno bela | Kepanje (prižgano / jackpoti) |
| svetlo modra · rdeča · modra | strel v aktivnem načinu: Miklavž · Božiček · Dedek Mraz |

Utripajoča puščica = na voljo zdaj, sveti = prižgano / napredek. Če ima strel več pomenov hkrati (npr. jackpot in način),
puščica izmenično utripa v obeh barvah. Ob puščicah so manjši vstavki (J jackpot, C combo, L lock, ✉ pismo, EB extra ball,
? mystery, ★ super jackpot). Nad bonus X: **P Š S D J O** (načini: hitro utripa = teče, počasi = odigran, sveti = dokončan)
in **★ ★ ★** (mini-wizardi). Na predpasniku: kartica pravil levo, legenda desno.

### DMD, napovedovalec, zvok

- **Animacije** (0,6–2,4 s, `table/dmdfx.js`): kuverta pisma, izbira načina (dober mož, ime, pike možnosti, časovnik),
  dober mož ob začetku načina, sani čez zaslon, parkelj z verigo, škorenj, jelka se prižiga, ognjemet, ura in odštevanje do
  polnoči, SREČNO, vratca koledarja (darilo ali šiba), darilo (extra ball), zvonček, Snežna veriga, kepe, mini-wizard, match.
- **Napovedovalec** (`NAPOVED` v `config.js`): več variant za ista dogajanja (»JACKPOT ZA PRIDNE«, »Še dva dimnika«,
  »Parkelj pobegnil!«, »Snežna veriga ×5!«, »Polnoč se bliža …«).
- **Glasba** (`table/music.js`, predvaja jo motor): samo ljudske ali javno dostopne melodije v lastnih aranžmajih —
  igra *Deck the Halls*, attract *Sveta noč* (Gruber, 1818), Parklji *God Rest Ye Merry Gentlemen*, Škornji *We Wish You a
  Merry Christmas*, Sani *Kraguljčki* (Pierpont, 1857, refren), Dimniki *Kraguljčki* (kitica), Jelka *O Tannenbaum*,
  Ognjemet *Deck the Halls* (hitro), multiball *Joy to the World* (Mason, 1839), mini-wizardi (hitrejše teme mož),
  Polnoč in Novo leto *Auld Lang Syne*. Kraguljčki namesto hi-hata, plasti po dogajanju.
- **Efekti** (`table/sfx.js`, vse sintetizirano): zvončki ob kanalih, kraguljčki ob saneh, škripanje snega (slingi, orbiti,
  kepe), »ho ho« (nizek ton z vibratom, ne glas), ognjemet (svist, pok, prasketanje), verige parkljev, vratca, kuverta.

## Grafika

Nočna snežna pokrajina (zvezde, luna, severni sij, gozd, vasica s prižganimi okni, cerkvica), zameti, zaledenel ribnik
(prosojen potisk → brušena kovina motorja se vidi kot led), ivje v vogalih stekla. Rob iz rdečega laka z zlato letvijo,
vodila kot sladkorne palčke, zlate letve centra, snežne kape na slingih, bodika. Jelka s tremi plastmi, lučkami po
napredku in zvezdo z bloomom; snežaki (bumperji z obrazi); dimnik iz opeke z dimom in ognjem (shader), iskre in tresenje
zraka nad njim; prosojna vreča z zaklenjenimi žogicami; pokrova lukenj (zaprto / odprto žari); vlakec odpelje po rampi;
sani z jeleni (Rudolfov nos) med multiballom; subtilno sneženje (manj na nižji kakovosti, izklopljivo). Backbox: lesen
okvir z girlando, DMD v toplih barvah z ilustracijo treh dobrih mož nad vasjo (attract).

## Občutek (meritve, fizika f3)

### Mapa strelov

`node tools/pinball-shots.mjs bozic --korak=1` — 2526 vzorcev, luknji v orbitih zaprti. Okno = skupni čas (ms), v katerem pritisk
zadene strel; žogica iz inlana: −120 … +380 ms okoli prihoda na flipper, cradle: od spusta 0–380 ms.

| flipper | začetek | strel | okno skupaj (ms) | najdaljše okno (ms) | vrnitev žogice (število vzorcev) | hitrost (px/s) |
|---|---|---|---:|---:|---|---:|
| levi | iz inlana | Desni orbit · ✉ | 55 | 52 | levi flipper 35, desni flipper 18, outlane desno 2 | 2166 |
| levi | iz inlana | Jelka | 17 | 7 | desni flipper 9, levi flipper 8 | 97 |
| levi | iz inlana | Adventni venec | 10 | 4 | desni flipper 8, levi flipper 2 | 0 |
| levi | iz inlana | Smučka | 9 | 5 | desni flipper 9 | 1079 |
| levi | iz inlana | Vlakec igrač | 9 | 5 | levi flipper 9 | 1074 |
| levi | iz inlana | Sankališče · Dimnik | 2 | 1 | levi flipper 2 | 632 |
| levi | cradle | Smučka | 48 | 17 | desni flipper 48 | 1499 |
| levi | cradle | Vlakec igrač | 18 | 18 | levi flipper 18 | 1675 |
| levi | cradle | Jelka | 15 | 6 | desni flipper 11, levi flipper 4 | 59 |
| levi | cradle | Parklji | 14 | 8 | levi flipper 8, desni flipper 4, outlane levo 2 | 325 |
| levi | cradle | Adventni venec | 11 | 4 | desni flipper 5, levi flipper 4, outlane levo 2 | 0 |
| levi | cradle | Desni orbit · ✉ | 3 | 3 | desni flipper 3 | 901 |
| desni | iz inlana | Sankališče · Dimnik | 55 | 53 | desni flipper 53, levi flipper 2 | 2141 |
| desni | iz inlana | Jelka | 12 | 7 | desni flipper 12 | 90 |
| desni | iz inlana | Parklji | 11 | 6 | levi flipper 7, desni flipper 4 | 2999 |
| desni | iz inlana | Smučka | 9 | 5 | desni flipper 9 | 1071 |
| desni | iz inlana | Vlakec igrač | 8 | 4 | levi flipper 8 | 1610 |
| desni | iz inlana | Desni orbit · ✉ | 3 | 3 | desni flipper 3 | 676 |
| desni | iz inlana | Adventni venec | 2 | 1 | levi flipper 2 | 0 |
| desni | cradle | Vlakec igrač | 37 | 14 | levi flipper 37 | 1433 |
| desni | cradle | Desni orbit · ✉ | 27 | 12 | desni flipper 27 | 661 |
| desni | cradle | Smučka | 18 | 18 | desni flipper 18 | 1657 |
| desni | cradle | Adventni venec | 17 | 5 | desni flipper 12, levi flipper 5 | 0 |
| desni | cradle | Jelka | 14 | 6 | desni flipper 8, levi flipper 6 | 140 |
| desni | cradle | Parklji | 3 | 2 | levi flipper 3 | 496 |

Zgornji flipper (žogica pade nanj kot pri super skill shotu, ločena meritev): **Kepa 302 ms** od 602 ms preleta.

**Kaj kaže:**
- **Orbita** sta »pozna« strela z nasprotnega flipperja (žogica na konici): **55 ms**. Sankališče se v 96 % vrne na desni flipper
  (čez vrh in desni kanal v desni inlane). Desni orbit: 64 % na levi flipper (vrata → kanal → levi inlane), 33 % na desni —
  počasnejše žogice ne obkrožijo vrha in se po desnem kanalu vrnejo v desni inlane (cilj ≥ 85 % ni dosežen).
- **Rampi** sta na črtah strelov iz cradla: **Smučka 48 ms z levega**, **Vlakec 37 ms z desnega** cradla; obe v 100 % podata na
  nasprotni flipper (flow: levi cradle → Smučka → desni flipper → Vlakec → levi flipper …). Iz inlana sta težji (8–9 ms).
- **Jelka** (center) je namenoma ozka: 12–17 ms z vsakega začetka, odboj od Okraska je tvegan (sredina).
- **Parklji** 11–14 ms, **Dimnik/Pisma** = okno orbita, ko je luknja odprta. Zavrnitve ramp: šibki streli (< 1100 px/s) iz zgodnjega pritiska.

### Bot (200 iger)

`node tools/pinball-bot.mjs bozic 200` (fizika f3, semena 1000 + 17·i):

| mera | vrednost | cilj (prompt 23) |
|---|---:|---|
| povprečna igra | 210.6 s (3.5 min) | 3–7 min ✓ |
| povprečna žogica | 55.9 s | 50–120 s ✓ |
| outlane (od vseh drainov) | 47.6 % | 35–55 % ✓ |
| sredina (od vseh drainov) | 50.3 % | 20–40 % ✗ (Alu: 56 %) |
| ball search na igro | 0.69 | ≤ 2 ✓ |
| pobegi iz mize | 0 | 0 ✓ |
| povprečne točke | 18.449.421 | podobno Alu (bot 25 mio v 9 min) |
| multiballi / igro | 1.14 | — |
| jackpoti / igro | 5.36 | — |
| rampe / igro | 45.9 | — |
| strele na minuto | 27.7 | — |

Cilja za outlane in sredino hkrati nista dosegljiva: drugih drainov skoraj ni (vsota ≈ 98 %). Vrh vodil med inlanom in outlanom
(63 / 502 namesto Alu 50 / 515) je izbran kot kompromis: z Alu vodili je bilo 81 % po sredini in 19 % v outlane, z 64 / 501
42 % / 57 %, a žogica le še 50 s. Bot ne nudge-a pametno in ne lovi žogic (»live catch«), zato je sredina pri njem višja kot pri igralcu.

### Pravila (prompt 24, bot)

`node tools/bozic-balance.mjs 200` (fizika f3, semena 1000 + 17·i, bot izbira privzeto možnost v nabiralniku):

| mera | vrednost | cilj (prompt 24) |
|---|---:|---|
| povprečna igra / žogica | 260 s / 68 s | — (prompt 23: 211 s / 56 s; načini podaljšajo žogico z ball save) |
| povprečne točke | 38,4 mio | — |
| načini na igro | 2,79 (63 % iger 1–3, 9 % nobenega, 16 % ≥ 5) | 1–3 ✓ (povprečje) |
| dokončani načini na igro | 1,09 | — |
| igre z multiballom (Darilni ali Kepanje) | 75,5 % | ~60 % (malo več) |
| igre z mini-wizardom | 16 % | ~10 % (malo več) |
| igre s Polnočjo | 0 % (najboljša igra: 8 od 9 potrebnih začetkov) | < 2 % ✓, dosegljiva v dobri igri |
| Kepanje / Božična zmešnjava | 18,5 % / 12 % iger | — |
| vratca koledarja na igro | 0,94 | — |
| pobegi iz mize · ball search | 0 · 0,72 na igro | 0 · ≤ 2 ✓ |

**Vsote načinov** (`--nacin=vsi`, 40 iger na način, bot v vsaki žogici prisilno začne način; »točke načina« = nagrade načina
brez ostalega točkovanja med njim):

| način | točke načina | dokončanih | povprečno trajanje |
|---|---:|---:|---:|
| Parklji na pohodu | 1.527.000 | 17 % | 30 s |
| Polni škornji | 1.576.000 | 30 % | 30 s |
| Vožnja s sanmi | 1.830.000 | 39 % | 28 s |
| Dimnik za dimnikom | 2.378.000 | 60 % | 22 s |
| Novoletna jelka | 1.883.000 | 74 % | 21 s |
| Ognjemet | 2.312.000 | 9 % (cilj 40 zadetkov) | 30 s |

Povprečje 1,92 mio, vsi načini v pasu ±25 % (1,44–2,40 mio) ✓. Mini-wizardi ≈ 1–3 mio točk jackpotov (+ multiball),
Polnoč ≥ 20 mio (10 jackpotov od 1 mio + 10 mio SREČNO, nato Novo leto ×2) — največ vreden del mize ✓. Bot ne izbira
načinov in ne lovi žogice; privzeta izbira kroži po dobrih možeh, zato pride do mini-wizarda šele po 4 načinih.
Igralec, ki zavestno izbere oba načina istega moža, pride do mini-wizarda že po 2.

## Struktura

```
index.html            kopija ../pinball/index.html (CSS ../pinball/src/style.css + style.css), startApp(table, view, { gameId })
style.css             ohišje: les, rdeč lak, zlato, girlanda na backboxu
table/index.js        modul mize { id: 'bozic', CFG, PAL, buildTable, Rules, view, achievements, events }
table/config.js       CFG (ravnotežje), PAL (legenda barv), SHOTS (imena strelov), MODES, MINIS, MOZJE, VRATCA, NAPOVED
table/table.js        geometrija (createTable iz motorja), rampi (Catmull-Rom poti), vstavki (tudi mode0..5, mini0..2)
table/rules.js        BozicRules (extends Rules): skill shot, lock/multiball, jackpoti, combo, načini, izbira v nabiralniku,
                      mini-wizardi, Polnoč, Kepanje, koledar, Zvonček, hurry-up, bonus po postavkah, razvojne bližnjice
table/art.js          proceduralna grafika (tla, dvignjeni elementi, rampi, igrače, sneženje, ognjemet, kepe, sani po žici)
table/view.js         DMD (ilustracija, napisi), UI (paneli, pomoč, stikala, povezave); izvozi music in sfx
table/dmdfx.js        DMD animacije in zasloni (izbira načina, odštevanje do Polnoči)
table/music.js        pesmi (ljudske / javno dostopne melodije) za predvajalnik motorja
table/sfx.js          zvočni efekti mize (sintetizirani)
```
Testi: `games/pinball/tests/bozic.js` (prompt 23) in `games/pinball/tests/bozic24.js` (prompt 24), oba v `tests.js` → `runAll`.
Uravnoteženje: `node tools/bozic-balance.mjs 200` (statistika pravil), `node tools/bozic-balance.mjs 40 --nacin=vsi`
(vsote načinov, bot v vsaki žogici prisilno začne način).

**Kljuke motorja, ki jih miza uporablja** (dodane v promptu 24, Alu jih ne uporablja): `rules.bonusLines()` (bonus po
postavkah), `rules.musicTheme()` + `view.music` (pesmi po temah), `view.sfx` (efekti mize), `view.dmd.anims` /
`view.dmd.score` (DMD), `rules.debugActions()` (gumbi v `?debug=1`), `summary().modeMarks` / `modeLitList`
(stranska plošča), `view.ui.modesDoneLabel`, `litLabel`, `modesCount`.

## Razvojne bližnjice (`?debug=1`)

V debug plošči sekcija **MIZA (bližnjice)**: začni vsak način (Parklji … Ognjemet), vsak mini-wizard (vsi načini tega moža
se štejejo kot dokončani), *Polnoč prižgi* (vsi načini in mini-wizardi odigrani), *Polnoč začni*, *Polnoč −3*, *Kepanje*,
*Lock ×2*, *Vratca*, *Zvonček*, *Pismo*, *Combo ×5*. V konzoli: `__pinball.game.rules.debugStart('mode', 'sani')`.
V debug načinu se rezultati ne shranjujejo na lestvico.

## Hub

`hub.submitScore` (motor), `hub.awardXp`, `hub.reportGame({ players: 1, score })`.

**Dosežki:** prvi-multiball, super-jackpot, super-skill, combo-5 (prompt 23); **mini-miklavzevo**, **mini-svetivecer**,
**mini-sprejem**, **polnoc** (SREČNO!), **koledar-24** (vseh 24 vratc v eni igri), **zmesnjava** (5 žogic), **veriga-10**
(Snežna veriga ×10), **vsi-nacini** (6 načinov v eni igri).

**Naloge** (`games.json`): odigraj igro, 5.000.000 točk, super jackpot, 2 načina v eni igri (`bozicni-pinball:nacini`,
vrednost ≥ 2), 5 vratc koledarja (`bozicni-pinball:vratca`), začni mini-wizard (`bozicni-pinball:mini`); tedenski
3 darilni multiballi (`bozicni-pinball:multiball`) in **Doseži Polnoč** (`bozicni-pinball:polnoc`).

