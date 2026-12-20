# Alu obramba

Obramba po vrstah na mreži 5 × 9 v izmišljeni tovarni aluminija. Z leve braniš glavno stikalo, z desne prihajajo
rjavci. Pobiraš ingote, z njimi postavljaš stroje; viličar na začetku vrste enkrat reši zamujeno vrsto.
Prompta 81 in 82 sta narejena (83 dvoboj, 84 urejevalnik čakata), načrt in dnevnik v korenskem `PROGRESS.md`.

## Zagon in kontrole

`games/alu-obramba/` (lokalno `?offline=1`). Na telefonu pokonci je mreža obrnjena: rjavci pridejo od zgoraj.

| Dejanje | Dotik / miška | Tipka |
|---|---|---|
| Postavi stroj | tapni kartico, nato polje (ali kartico potegni na polje) | `1`–`9`, `0` izbere kartico |
| Poberi ingot ali vijak | povleci (ali tapni) čezenj | |
| Odstranjevalec | gumb, nato stroj (brez vračila) | `R` |
| Hitrost ×1 / ×2 / ×3 | gumb | `F` |
| Pavza | gumb (ali skrit zavihek) | `P`, `Esc` |
| Razbij zaboj / popravi stroj | tapni zaboj (uganka) ali načet stroj (mini-igra Popravilo linije) | |
| Pošlji rjavca (Obrnjena izmena) | tapni kartico rjavca, nato vrsto | `1`–`9` |

Parametri naslova: `?debug=1` (plošča: hitrost do ×10, neskončni ingoti, HP in hitboxi, dodaj rjavca, preskoči val,
polna mreža + 40, FPS), `?demo=1` (igra avtopilot), `?nivo=1-7` (odpre nivo, tudi `n3-4`, `mini-kegljanje`, `zaboj-1`, `obrat-1`), prosta igra prek povezave:
`?seed=…&hala=1–5&valovi=5–40&tez=lahka|normalna|tezka|peklenska&ingoti=…&rjavci=celada,vedro&neskoncno=1`.
Z `?debug=1` je v konzoli `window.aluDebug` (`advance(koraki)`, `stress()`, `bench(n)`, `startLevel(id)`, `run`, `prog` …).

## Načini

- **Kampanja**: pet svetov po 10 nivojev. Livarna (dan, ingoti padajo s stropa), Nočna izmena (brez njih, kupi odpadkov),
  Hladilni kanal (vrstici 2 in 3 sta voda), Dimna hala (noč, desni del skriva dim), Streha hale (poševna pločevina, nevihta).
  Peti nivo sveta je poseben: 1-5 in 3-5 trak, 2-5 in 4-5 rešilna izmena, 5-5 Dvigalo na strehi; 5-10 je šef **Rjasti kolos**, nato konec v šestih slikah.
- **Nadurno delo**: po zmagi v 5-10 vseh 50 nivojev težje in z dvema vsiljenima strojema (`overtimeLevel`).
- **Preživetje**: štirje tereni, krogi po pet valov. V premoru stroji ostanejo, kartice izbereš na novo, izmena se shrani (tudi online).
- **Mini-igre**: osem nivojev s posebnimi pravili. **Uganke**: Razbij zaboje in Obrnjena izmena, po devet ročnih in neskončna vrsta.
- **Dnevni modifikator** (od 16. 12. 2026): vsak dan eno od pravil iz `MODS` v `daily.js`.
- **Z prijatelji** (meni → 👥, 3. del): **Skupna izmena** (co-op 2–4 na isti mreži, 12 co-op nivojev s 5–7 vrstami, co-op Preživetje z
  lestvico ekip `coop:<n>`, vsi nivoji kampanje kot prosta igra), **Versus 1 na 1 / 2 na 2** »Tovarna proti koroziji« na dve zmagi
  z menjavo strani in **Versus proti botu** (brez povezave, tri težavnosti, obe strani). TV način (`?tv=1` ali kljukica v lobbyju),
  gledalci do 10, šest emotov (👍 😅 🔥 🛠️ 😱 🧯), kazalci drugih igralcev, gumb 👁 zatemni tuje vrste, 🎁 podari 25 ingotov.
  Co-op: vsak gradi v svojih vrstah (rob v njegovi barvi; 2 igralca: 2 + 2, srednja skupna ali izmenična; 3–4: razporedi host),
  možnosti »Skupni ingoti«, »Prosto po celi mreži«, »Vsi stroji odklenjeni«. Kartice vsak izbere iz svojih odklenjenih.
  Nagrade: vijaki (60 % solo), XP 20 + 25 za zmago, co-op zvezdice v napredku vsakega igralca (`prog.coop`).
- **Zvezdice**: zmaga · noben viličar ni zapeljal · noben stroj ni bil uničen **ali** izpolnjen cilj nivoja.
- **Prosta igra**: hala, težavnost, valovi, nabor rjavcev, seme in povezava. Neskončni ingoti = peskovnik brez nagrad.
- **Dnevni izziv**: 8 danih strojev in 15 valov, enako za vse (`hub.dailySeed` → `dailyLevel(dan)`); na lestvico gre prvi poskus.

## Stroji in rjavci

| Stroj | Cena | | Stroj | Cena | |
|---|---:|---|---|---:|---|
| Elektrolizna celica | 50 | ingot na 18 s | Škarje za pločevino | 150 | razrežejo najbližjega, 40 s počitka |
| Stiskalnica profilov | 100 | strelja | Varilni robot | 125 | plamen 3 polja, mimo ščita |
| Pločevinasti blok | 50 | zid | Magnetni dvigalnik | 100 | sname opremo, trga kupe |
| Hladilni ventilator | 175 | strelja in upočasni | Visoka paleta | 125 | visok zid, brez skokov in lestev |
| Dvojna stiskalnica | 200 | dva strela | Kondenzatorska celica | 0 | ponoči, 15 ingotov, izgori po 120 s |
| Termitni lonec | 150 | eksplozija 3 × 3 | Mala stiskalnica | 0 | ponoči, doseg 3 |
| Kalup | 25 | mina, strdi se v 15 s | | | |
| Brusni trak | 100 | brusi vse na sebi | | | |

Novi tereni in nadgradnje (2. del):

| Stroj | Cena | | Stroj | Cena | |
|---|---:|---|---|---:|---|
| Plavajoča paleta | 25 | podloga na vodi | Nosilec | 25 | podloga na strehi |
| Vodna črpalka | 25 | enkrat posrka rjavca v vodi | Mostni žerjav | 100 | strelja v loku čez ščit in greben |
| Trojna stiskalnica | 300 | strelja v tri vrste | Livarska zajemalka | 275 | v loku, poškropi sosede |
| Hladilni stolp | 75 | enkratno zamrzne vse, pogasi kislino | Kovičar | 125 | v loku, občasno prikuje na mesto |
| Odsesovalnik | 75 | enkratno odpihne dim in leteče | Strelovod | 75 | ujame strelo v bližini |
| Reflektor | 25 | sveti skozi dim | Iskrilnik | 225 | veriga iskre tudi v sosednje vrste |
| Bodičasti brusni valj | 150 | na brusni trak, ustavi valjar | | | |

Nadgradnje iz skladišča se postavijo **na že postavljen stroj**: štirikratna stiskalnica, velika elektrolizna celica, ojačan blok,
krožni ventilator, ekstruder, avtomatski kalup.

Rjavci 2. dela: plavalec, potapljač z masko, leteča vreča, rjasti valjar, skrivač v dimu, z balonom, delovodja korozije, z dežnikom,
plezalec po žlebu, skakač na vzmeti, šef Rjasti kolos. 1. del: rjavec, vodja vala, s čelado, z vedrom, prašni vrtinec, s ščitom, lestvičar, skakač s cevjo, kislinski brizgalec,
kopač iz kanalizacije, oksidni velikan (vrže malega). **Vse številke so v `balance.js`**, opisi v `units.js` / `enemies.js`.

## Moduli

| Datoteka | Kaj |
|---|---|
| `sim.js` | simulacija 30 Hz brez DOM-a: `createState(level, {seed, cards, allowed, slots, helper})`, `step(st, ukazi)`, `hashState(st)` |
| `balance.js`, `units.js`, `enemies.js` | številke, stroji, rjavci |
| `level.js`, `waves.js`, `rng.js` | preverjanje in privzete vrednosti nivoja, razpis valov, naključje |
| `score.js`, `daily.js` | točke, zvezdice, cilji; dnevni izziv z modifikatorji in prosta igra |
| `modes.js` | Nadurno delo, Preživetje (tudi shranjevanje izmene: `packRun`, `unpackRun`), mini-igre |
| `puzzles.js` | uganke, generatorja in reševalnika (`solveCrates`, `solveReverse`) |
| `autopilot.js` | `createAutopilot()` → `ap(st)` vrne ukaze; `chooseLoadout` |
| `progress.js`, `cloud.js` | napredek (čista logika) in sinhronizacija v `game_saves` |
| `render.js`, `render/` | izris na canvas: `view.js` (postavitev), `hall.js`, `machines.js`, `machines2.js` (stroji 2. dela), `rusters.js`, `world.js` (voda, dim, zaboji, nevarnosti, šef), `paint.js`, `walk.js` in `rigs.js` (gibanje rjavcev: AI slika, razrezana na dele) |
| `art.js`, `art/` | AI slike z rezervo (stil »Klasična« v nastavitvah), `art/pregled.html` |
| `hints.js` | enkratni namigi med igro (pokazani v `progress.tips`) |
| `input.js`, `audio.js`, `ui-menu.js`, `ui-game.js`, `letters.js`, `game.js` | vnos, zvok, meniji, HUD in rezultat, pisma rjavcev, zagon |
| `net.js` | lockstep brez DOM-a: `Host` (potrjuje korake, ponovi pakete), `Client` (potrjeni koraki, čakajoči ukazi, hash), `snapshot` |
| `session.js` | igra v živo nad sobo huba (`room.send`): zanka hosta in gosta, posnetki, prenos hosta, bot za odšlega, pavza, emoti, kazalci |
| `coop.js` | Skupna izmena: `coopState`, `coopLevel` (več rjavcev za več igralcev), co-op Preživetje (`restStep`), `coopMatch` (testi) |
| `versus.js` | versus: nivo, delitev vrst (`splitRows`), `versusState`, bota korozije in branilca, `botMatch`, serija na dve zmagi |
| `mp.js` | meni »Z prijatelji«, sobe, lobby z nastavitvami, skrita izbira kart s časom, rezultati, versus proti botu |
| `render/corrosion.js` | risbe rjastega soda, kotla in lijaka |

**Ukazi** (edini vnos v simulacijo): `{t:'izberi', u:[id…]}`, `{t:'postavi', u, r, c}` (na traku `i` namesto `u`),
`{t:'odstrani', r, c}`, `{t:'poberi', id}` ali `{ids:[…]}`, `{t:'razbij', r, c}` (zaboj), `{t:'poslji', r, k}` (rjavec za rjo),
`{t:'popravi', r, c}`, `{t:'zacni'}` (konec priprave); z drugimi še `{t:'podari', to}` (25 ingotov soigralcu) in
`{t:'gradi', k, r, c}` (kotel ali lijak korozije). V igri z drugimi vsak ukaz nosi `p` (igralca vpiše host). Mreža ima 5–7 vrst (`size`). `r` 0–4, `c` 0–8. Stanje je čist JSON; isti nivo, seme in ukazi
dajo isti `hashState`. `st.events` velja samo za zadnji korak (izris, zvok).

## Mrežni model (lockstep)

- Pošiljajo se **samo ukazi** (`room.send`). Vsi odjemalci poganjajo isto deterministično simulacijo (30 Hz). Med igro nič ne gre v bazo.
- Odjemalec ukaz označi s korakom `t + D` (`D = delayFor(ping)`, 3–15 korakov, privzeto 6) in ga pošlje hostu (`ao:c`).
- Host je ura: vsak korak potrdi z ukazi, ki so prispeli zanj (prepozne prestavi na prvi prost korak), sam vpiše igralca `p`
  in zavrže dvojnike po `(p, n)`. Potrjene korake pošilja ~15× na sekundo v paketih `ao:f {a, n, c, e, h}`.
- Odjemalec simulira samo potrjene korake; brez paketa čaka (po 1 s »Čakam na hosta …«), zamujeno nadoknadi (do 40 korakov na
  sličico, v skritem zavihku do 300 na tik časovnika). Luknjo v paketih zapolni `ao:need {a}` (host ponovi iz dnevnika zadnjih 15 s).
- **Hash** vsakih 30 korakov: ob razhajanju odjemalec zahteva posnetek (`ao:snap`), ga naloži in javi `console.warn`.
- **Prenos hosta** (`hostChanged`): novi host nadaljuje iz zadnjega potrjenega koraka, poveča epoho in vsem pošlje posnetek;
  čakajoči ukazi gredo znova. Kdor odide, dobi bota (vodi ga host); ko se vrne, bota ni več.
- **Osvežitev** (`joinRoom(hub.roomFromUrl())`): `ao:hello` → host pove fazo (izbira ali igra); v igri pride posnetek z nastavitvami in serijo.
- **Pobiranje ingota** je ukaz: kdor je v paketu prvi, ga dobi. Ingoti so obarvani po lastniku vrste (v skupni vrsti: kdor prej).
- **Pavza**: prosi kdorkoli, potrdi host, največ 3 na igro. Hitrost je vedno ×1.
- Izbira kart je **skrita in hkratna**: vsak pošlje `ao:pick`, host javi le, kdo je zaklenil (`ao:lock`); po vseh ali po 30 s
  (co-op 45 s) pošlje `ao:go {picks, seed}` in vsi zgradijo isto stanje. Kdor ne izbere, dobi predlog.

## Versus »Tovarna proti koroziji«

- Branilec gradi v levih 6 stolpcih, korozija ima desne 3 (rjavo obarvane). Številke so v `B.vs` (`balance.js`).
- **Korozija** ima rjo (100 na začetku, vsako sekundo dohodek, ki vsako minuto zraste). Z njo pošilja rjavce (cena `B.send`, vsak svoj
  čas ohlajanja `B.vs.cd`), gradi **rjaste kotle** (vsakih 6 s skuhajo 25 rje, ščitijo sod pred streli) in **lijake rje** (vsakih 16 s zastonj rjavec).
- **Rjasti sodi** stojijo v zadnjem stolpcu vsake vrste. Streli in lobi branilca zadenejo prvo zgradbo v vrsti.
- Korozija zmaga, ko rjavci pridejo do vrat v **3 od 5 vrst** (viličar vrsto enkrat reši). Branilec zmaga, ko razbije **3 sode**
  ali zdrži **6 minut**. Brez trajnih nadgradenj: vsi imajo iste stroje in rjavce, nočni terenski stroji so izključeni.
- Serija na **dve zmagi**, po vsaki igri se strani zamenjata. 2 na 2: vsak branilec ima svoji vrsti (srednja skupna), enako korozija.
- Uglašeno z botoma (`botMatch`, test 200 iger): normalna proti normalni branilec ~40 %; težka korozija premaga lahkega branilca.

## Format nivoja (`levels/sN-NN.json`)

```json
{ "id": "1-7", "name": "Kdo ima moje vedro?", "world": 1, "start": 100,
  "reward": { "unit": "robot" }, "goal": { "type": "kinds", "n": 4 }, "text": ["Mojster Jože pove …"],
  "waves": [ { "t": 32, "e": ["rjavec"] }, { "t": 144, "e": ["celada*2:3"], "big": true, "pool": ["rjavec"], "pts": 6 } ] }
```

- Vrstice in stolpci v JSON štejejo **od 1**. `waves[].e`: `vrsta[*koliko][:vrstica]`; `pool` + `pts` = naključni del s skupno težo.
- Neobvezno: `rows` (odprte vrstice), `night`, `sky`, `given` (fiksne kartice), `ban`, `belt` `{every, pool:{stroj:teža}}`,
  `pre` `[[stroj, r, c]]`, `protect` (najmanj toliko začetnih strojev mora ostati), `heaps` `[[r, c]]`, `hpMul`, `special`.
- Tereni in načini: `world` 1–5 (privzeto v `TERRAINS`), `water` [vrstice], `roof`, `fog` (stolpcev dima), `storm` (s med strelami), `boss`,
  `locked` (vsiljeni stroji), `bowl`, `hunt`, `repairs`, `prep`, `dark`, `rate` (hitrost), `noMowers`, `strict`, `text`.
- Uganki (brez `waves`): `crates` `[[r, c, stroj ali rjavec, označen?]]`; `reverse` `{cards:[rjavci], rja}` s stroji v `pre`.
- `goal.type`: `kinds`, `units`, `ingots`, `time`, `noOnce`. `reward`: `unit`, `letter`, `bolts`.

**Nov nivo:** dodaj JSON in ga vpiši v `levels/index.json`, nato `node tools/alu-obramba-tune.mjs --only <id> --seeds 6` in testi.
**Nova uganka:** vrstica v `CRATES` ali `REVERSE`, nato `--uganke` (izpiše rešitev in predlagano začetno rjo).
**Nov stroj:** številke v `balance.js`, opis v `units.js`, obnašanje v `sim.js`, klasična slika v `render/machines.js`, AI opis v
`art/opisi.js`, odklep v `reward` nivoja; po potrebi pravilo v `autopilot.js`.
**Nov rjavec:** enako z `enemies.js` in `render/rusters.js` (oprema v `GEAR`).
**Gibanje iz AI slike:** v `render/rigs.js` dodaj okostje (mnogokotniki stopal, prostih rok, vzmeti ali kolesa v točkah slike 512 × 512;
razlaga polj je na vrhu datoteke). Vrtinec in vreča valovita po pasovih (`WAVE` v `render/walk.js`). Brez okostja se slika le ziblje (zdaj samo kolos: `boss` v `render/world.js` mu izreže levo roko, drže napadov so v `MOVES`).
Če se slika lika zamenja, je treba mnogokotnike odčitati na novo.

## Uglaševanje

`node tools/alu-obramba-tune.mjs [--daily 200] [--only 2-10] [--seeds 6] [--free] [--lost]
[--nadure] [--mini] [--uganke] [--prezivetje] [--vse] [--zreb]` odigra nivoje z avtopilotom in
stroji, ki so takrat odklenjeni. Po vsaki spremembi `balance.js` ga poženi: vsi nivoji morajo biti zmagani, dnevnih ≥ 95 %.

`--zreb` poišče dva vsiljena stroja za Nadurno delo, pri katerih avtopilot še zmaga (`SKIP` v `modes.js`).

## Napredek

`cloudSync` (slot `napredek`) v skupno tabelo `game_saves`; lokalno je le predpomnilnik. Vijaki se **izračunajo** iz nivojev,
dnevnih in nakupov (`earned − spent`), zato jih združitev dveh naprav ne podvoji. Lokalne so samo nastavitve zvoka in grafike.
