# Lane wars skozi dobe

Pošiljaj enote po stezi, postavi stolpe na bazo in z izkušnjami odpiraj nove dobe, od kamene dobe do vesolja. Zdaj: en igralec proti AI ali dvoboj 1 na 1 na štirih zemljevidih (1–3 steze, zastava)
(3 težavnosti × 3 osebnosti), po želji s tremi ljudstvi (Gorjani, Brodarji, Stepnjaki), s kovačnico, rudnikom, dnevnim izzivom, kampanjo »Skozi dobe« (25 bitk, 5 šefov) in drevesom znanja, izrisom petih dob, učinki, zvokom, vodičem, priročnikom in kozmetiko za bazo. Igra je `"live"`, v hub oddaja prek `report.js`.
Pravila, odločitve in dnevnik ravnovesja: [`prompts/lane-wars/NACRT.md`](../../prompts/lane-wars/NACRT.md).

- **Naslov:** `?ai=napadalec|zbiralec|stolpar&tezavnost=lahko|srednje|tezko` začne takoj; `?debug=1` doda ×4, zlato, takojšnjo dobo, polnjenje napada in izpis stanja.
- **Dvoboj** (`dvoboj.js`, `session.js`, `net.js`, `pogled.js`, `pari.js`): lockstep, pošiljajo se samo ukazi, host je ura. Prikaz vedno misli, da je »stran 0 jaz«; stran 1 dobi zrcaljen `pogled()`, simulacija pa izvirnik. Partijo prek `oder` v `game.js` poganja tisti, ki jo vodi (dvoboj ali predvajalnik).
  Preizkus: `?offline=1` v 2–3 zavihkih. Po spremembi številk, ljudstev ali zemljevidov: `node tools/lane-wars-tune.mjs --samo dvoboj` (vsi zemljevidi ~6 min, `--zemljevid ena` ~2 min) in popravi `NEPOSTENI`.
- **`VERZIJA`** (`sim.js`) povečaj ob vsaki spremembi, ki spremeni potek partij; na to opozori test. Različici se v dvoboju ne moreta mešati, stari posnetki pa nehajo delovati.
- **Posnetki** (`replay.js`, `predvajalnik.js`): pogoji in ukazi, zadnjih 10 na napravi, `#posnetek=KODA`. Tujo kodo beri samo z `odpriKodo`. Nov ukaz dodaj na konec `OPS`. **Liga** (`liga.js`, `createLiga`): lestvica s `seed` `liga:<teden>`.
- **Simulacija** (`sim.js`) je deterministična: 20 korakov na sekundo, cela števila, stanje je čist JSON. `x` enote je razdalja od lastne baze. Stanje menja samo `step(st, ukazi)`;
  vrnjeni dogodki so le za prikaz. Pripravljeno brez vmesnika: cilji (`goals`), spremembe pravil (`mods`).
- **Zemljevidi** (`maps.js`): `mapOpts(id, opts)` da opts za `createState`; `?zemljevid=ena|dolini|bliznjica|prelazi`. `st.flag` obstaja samo na zemljevidih z zastavo, sicer bi se spremenil hash ene steze. Dolžina je vedno `st.lanes[enota.lane].len`, nikoli `RULES.length`.
  AI in merilni igralec izbirata stezo z `laneView` in `chooseLane` (`ai.js`); na eni stezi AI ne sme porabiti nobenega dodatnega naključnega števila. V izrisu ima vsaka steza svojo višino tal (`steze[l].gy`), `gy` je višina baze.
- **Izris:** vse risbe gredo skozi `sprites.js` (`createSprites().unit/base/tower` vrne sličico, `icon` sliko za gumb); to je klasična grafika in rezerva, kadar slike ni. Učinki, pasice in zvoki berejo samo dogodke simulacije,
  stanja ne spreminjajo. Moja stran je svetla s polnimi znaki, nasprotnikova temna z obrobljenimi, zato se ločita tudi v sivinah. `prefers-reduced-motion` izklopi stresljaj in zaustavitev ter zmanjša število delcev.
- **Zvok** (`audio.js`, `glasba.js`): `play(ime)` zaigra posnetek iz `sounds/`, če je naložen, sicer istoimensko sintezo; omejitvi `GAP` in `VOICES` veljata za oba, glasnost posnetkov je v `DB`. Glasbo vsako sličico določi `zaigraj()` v `game.js` (meni ali doba strani 0); največ dve skladbi v pomnilniku.
  Seznam in navodila za Codex so v `zvok/zvok.config.js`, ukazi v `tools/zvok.mjs`, poslušanje na `tools/zvok/pregled.html?igra=lane-wars`. Nov učinek: ime v `SOUND` (rezerva), vnos na seznam, vrstica v `DB`.
- **Naslikani liki** (`art/`): Codex nariše list z deli, izrezi in sklepi so v `art/liki.js` (stolpi: `art/stolpi.js`), opisi za risanje v `art/opisi.js`. Gib določa tip enote (`TIP` v `gibi.js`: sekač, puška, lok, met, ščit, jezdec, top, vozilo, mech), ne posamezna enota.
  Nova enota: opis, slika, vnos v `LIKI`, tip in vrstica v `HOJA` ter `NAPAD`; nato pregled v `art/pregled.html?doba=1…5` (`?ljudstvo=gorjani`, `?lik=<id>`, v konzoli `trak('hoja', 0, 60, 12)` pokaže zaporedne sličice). Ikone gumbov nastanejo iz istih delov. Nastavitev »Grafika« preklopi na klasično.
- **Naložbe:** kovačnica (`smith`) spremeni `s.def` prek `smithed()`, zato vsi berejo številke z `unitOf`; rudnik (`mine`) velja do 5:00. **Spremembe pravil** za eno stran: samo pravila iz `SIDE_RULES` v `mods.js`, v simulaciji jih beri z `ruleOf(s, …)`, ne iz `RULES`.
- **Ljudstva** (`factions.js`): bonusi so navadne spremembe pravil (`mods`), svojih pet enot (polji `faction` in `for` v `UNITS`) stoji na mestu zamenjanih. Ponudbo strani vedno beri z `unitsOf(s)` iz `mods.js`, nikoli iz `ERAS[…].units`.
  Enota drugega ljudstva v `s.def` ne obstaja, zato partija brez ljudstev ostane bit za bitom enaka. Besedila prednosti v `factions.js` morajo ustrezati številkam v `mods`. Vsaka svoja enota ima eno posebnost v `traits`; `STYLE` izstrelka in risba v `sprites.js` (`extra`) sta obvezna tudi, ko ima sliko.
- **Kampanja** (`missions.js`, `campaign.js`, `kampanja.js`): bitka je podatek v `MISSIONS`, `missionOpts()` jo spremeni v opts za `createState`. Cilji `baza`, `prezivi`, `pod-casom`, `ubij`, `karavana`; polja za prepovedi, valove, šefa, karavano in začetno zlato preveri `validateMission`.
  Nova bitka: vnos v `MISSIONS`, nato `node tools/lane-wars-tune.mjs --samo kampanja --bitka 1-3`. Osnovnih številk v `balance.js` zaradi bitke ne spreminjaj. Zvezdice so v `game_saves`; `?bitka=1-3` odpre bitko, `?debug=1` odklene vse in ne shrani ničesar.
- **Drevo znanja** (`tech.js`, `drevo.js`): vozlišče je podatek v `VEJE`, učinek so navadne spremembe pravil, številka v besedilu pride iz njih. V simulacijo gre kot `createState({ tech: [modsOf(ids), []] })`, za bitko in ljudstvom; dnevni izziv ga nikoli ne dobi. Znanje je `stars()` iz `campaign.js`.
  Majhni odstotki se pri majhnih številih zaokrožijo v nič (dohodek, `xpTime`, `killGold`), zato test preveri, da vsako vozlišče res kaj spremeni. Po spremembi vozlišča: `node tools/lane-wars-tune.mjs --samo drevo` (~50 s) in `--samo kampanja --drevo` (~40 s).
- **Dnevni izziv:** `dailyOf(dan)` določi vse pogoje (zemljevid od `DAILY_MAPS_FROM`, ljudstvi od `DAILY_FACTIONS_FROM` naprej, starejši dnevi ostanejo enaki), `createTries` (`cloud.js`) porabi poskus ob začetku. `?debug=1` poskusa ne porabi in v hub ne oddaja.
- **Vodič** (`vodic.js`): sedem korakov je podatek v `KORAKI`, partija je `createState(vodicOpts())` z valovi namesto AI. Ko korak čaka, čas stoji (`preveri`), ukazi igralca gredo skozi `sprejmi`; `PRIDE` in `HRANI` skrbita, da igralec koraka ne prehiti ali ostane brez zlata zanj.
  V hub ne oddaja, ni v `MISSIONS`, prinese samo dosežek `vajenec`. Zapis `{ s: 'opravljen' | 'preskocen' }` je v `game_saves` (`createVodicZapis`). Po spremembi številk ali korakov test odigra vodič s štirimi vrstami igralcev.
- **Priročnik** (`prirocnik.js`): vsebina nastane iz `balance.js`, `factions.js` in `maps.js`, številk ne piši v besedilo. Nova lastnost v `TRAITS` potrebuje razlago v `LASTNOSTI` (bere jo tudi opis enote med igro), sicer test pade. V dvoboju je v meniju »•••« in partije ne ustavi.
- **Kozmetika** (`oprema.js`): praporji (`PRAPORI`) in učinki nove dobe (`DOBE`) po `value.key` predmeta iz `shared/cosmetics.js`; simulacija jih ne pozna. `view.oprema([moja, nasprotnikova])`; v dvoboju pride iz `meta.igralci[i].equipped`, AI ima vedno privzeto. Predogled v trgovini riše `predogled()`. Nov predmet: risba, vnos v `GAME_ITEMS`, `node tools/shop-sql.mjs --write` in vpis v bazo.
- **Namigi** (`hints.js`): največ pet v prvi partiji; opravljeni ali preskočeni se izklopijo (lokalna nastavitev), v meniju jih igralec vklopi znova.
- **Po spremembi številk, enot ali AI:** `node tests/run-node.mjs lane-wars` in `node tools/lane-wars-tune.mjs` (brez možnosti ~2 min; `--hitro` ~40 s; `--samo zemljevidi --zemljevid prelazi` samo en zemljevid; `--samo ljudstva --pari|--enote|--ponavljanje` po spremembi ljudstva).

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (42 modulov, 4738 vrstic). Preberi to, nato samo module, ki jih spreminjaš
(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs lane-wars`.

| Modul | Vrstic | Vloga | Glavni izvozi |
|---|---|---|---|
| `ai.js` | 171 | AI kot generator ukazov; osebnost (napadalec, zbiralec, stolpar) je ločena od težavnosti (lahko, srednje, tezko). | `PERSONAS`, `LEVELS`, `value`, `specialHits`, `VIEW`, `laneView` … (+3) |
| `audio.js` | 125 | zvoki po orožjih in dobah: posnetek iz sounds/, če je naložen, sicer WebAudio sinteza; omejitev hkratnih glasov, glasnosti, utišanje in glasba … | `posnetekZa`, `createAudio` |
| `balance.js` | 118 | vse številke pravil, enot, stolpov, posebnih napadov in dob ter lastnosti enot (traits). | `TPS`, `G`, `sec`, `RULES`, `BEATS`, `BEATEN_BY` … (+5) |
| `buildings.js` | 58 | risbe baz petih dob in desetih stolpov; kliče jih samo sprites.js, ki jim doda obrobo in predpomnilnik. | `createBuildings` |
| `campaign.js` | 73 | pravila kampanje brez vmesnika: pogoji zvezdic, odklepanje, zapis napredka in združevanje dveh naprav. | `ZVEZDICE`, `starText`, `starState`, `starsOf`, `count`, `MAX_LOSS` … (+11) |
| `cloud.js` | 52 | napredek online (shared/progress.js → game_saves, slot »napredek«); dnevni poskusi, kampanja, drevo znanja, liga tedna in vodič. | `CLOUD_RULES`, `createTries`, `createCampaign`, `createTech`, `createLiga`, `createVodicZapis` … (+1) |
| `commands.js` | 59 | preverjanje ukazov igralca, AI ali omrežja; vrne '' ali razlog zavrnitve v slovenščini. | `BAN`, `mineLate`, `specialWait`, `check` |
| `daily.js` | 63 | dnevni izziv (čista logika): iz dneva določi nasprotnika, začetno dobo in modifikator, izračuna točke in vodi poskuse. | `DAILY_MODS`, `DAILY_LEVEL`, `DAILY_MAPS_FROM`, `DAILY_FACTIONS_FROM`, `dailyOf`, `dailyScore` … (+3) |
| `drevo.js` | 27 | zaslon drevesa znanja: tri veje z vozlišči (ikona, ime, učinek, cena, stanje), stikalo »Brez drevesa« in ponastavitev; pravila so v tech.js. | `povzetekDrevesa`, `gumbDrevesa`, `zaslonDrevesa` |
| `dvoboj.js` | 216 | zasloni in potek dvoboja: vstop, soba, izbira ljudstva, začetek in vrnitev v partijo, plošče med igro (pavza, odhod, emoti, predaja), izid niza. | `createDvoboj` |
| `factions.js` | 23 | tri ljudstva kot podatki (slog, bonusi kot spremembe pravil, svoje enote, znak in barva); številke enot so v balance.js. | `FACTIONS`, `FACTION_IDS` |
| `fx.js` | 90 | vizualni učinki na stezi (izstrelki po orožjih, eksplozije, dim, iskre, prah, številke, padci); samo prikaz, naključje je tu dovoljeno. | `STYLE`, `createFx` |
| `game.js` | 425 | vstop (hub, meni, izbira težavnosti in zemljevida, kartica nasprotnika), zanka s pavzo in ×1/×2, konec igre z rezultati, potek kampanje in vodiča, … | — |
| `gibalec.js` | 43 | izbira giba za vsako enoto (hoja po prevoženi poti, mirovanje, napad po napovedi udarca, padec) in mehki prehodi med njimi. | `createGibalec` |
| `gibi.js` | 194 | gibi likov iz delov kot čista logika (hoja brez drsenja, mirovanje, napad z udarcem ob času 0, padec) in napoved udarca iz stanja simulacije. | `kljuci`, `zmes`, `kolk`, `noga`, `TIP`, `HOJA` … (+13) |
| `glasba.js` | 45 | predvajalnik zank (meni in doba): naloži šele, ko skladbo igra, preliv ob menjavi, naslednja doba vnaprej, v pomnilniku največ dve skladbi. | `DOBE`, `skladba`, `createGlasba` |
| `hints.js` | 41 | največ pet kratkih namigov ob pravem trenutku prve partije (enota, protiukrep, stolp, nova doba, posebni napad). | `HINTS`, `createHints` |
| `kampanja.js` | 67 | zasloni kampanje: zemljevid poti čez dobe, list bitke, vrstica s ciljem in zvezdicami med bojem, vsebina konca bitke. | `zvezde`, `povzetekKampanje`, `zemljevid`, `listBitke`, `createCilj`, `konecBitke` |
| `liga.js` | 15 | liga tedna (čista logika): točke dvoboja, prvih 10 dvobojev v tednu, preverjanje zapisa in združevanje dveh naprav; shramba je v cloud.js. | `NAJVEC`, `tockeZa`, `preveriTeden`, `zdruziTedna`, `sestevek` |
| `lutke.js` | 150 | liki iz delov — naloži sliko z deli (art/), pobarva stran, razreže nogo na tri člene in nariše držo iz gibi.js. | `pobarvaj`, `nalozi`, `razrezi`, `narisi`, `POLJE_STOLPA`, `narisiStolp` … (+2) |
| `maps.js` | 24 | zemljevidi kot podatki: dolžine stez, zastava in spremembe pravil za obe strani; brez zemljevida velja ena steza. | `MAPS`, `mapOpts`, `laneName` |
| `missions.js` | 173 | bitke kampanje »Skozi dobe« kot podatki, preverjanje podatkov (validateMission) in pretvorba v opts za createState. | `CHAPTERS`, `MISSIONS`, `missionOf`, `chapterOf`, `isBoss`, `EASY` … (+7) |
| `mods.js` | 67 | spremembe pravil { target, stat, mul / add } za eno stran, razrešene ob createState in shranjene v stanju. | `SIDE_RULES`, `resolveMods`, `unitsOf`, `unitOf`, `defOf`, `banned` … (+6) |
| `moments.js` | 70 | trenutki, ki morajo izstopati (nova doba, posebni napad, elita, ogrožena baza, zaostritev, konec): pasica, utrip roba in zvoki dogodkov. | `nameOf`, `createMoments` |
| `net.js` | 125 | lockstep za dvoboj brez DOM-a in sobe: čiščenje ukazov iz omrežja, Host (potrjuje korake) in Client (simulira samo potrjene). | `SEND_EVERY`, `HASH_EVERY`, `KEEP`, `CATCH_UP`, `delayFor`, `clean` … (+2) |
| `oprema.js` | 101 | kozmetika iz trgovine: risbe praporjev na bazi, učinki nove dobe in predogled za trgovino. | `PRIVZETO`, `opremaIz`, `PRAPORI`, `narisiPrapor`, `DOBE`, `TRAJANJE` … (+2) |
| `pari.js` | 36 | pravila dvoboja brez vmesnika: pošteni pari ljudstev po zemljevidih, podatki partije (meta) in potek niza na dve zmagi. | `NEPOSTENI`, `FORMATI`, `NAJVEC_IGER`, `oznaka`, `posten`, `poravnaj` … (+5) |
| `pogled.js` | 12 | zrcaljen pogled za igralca na strani 1 (čista logika): zamenja strani v stanju in dogodkih, da vsi moduli prikaza ostanejo pri »stran 0 sem jaz«. … | `pogled`, `pogledDogodkov` |
| `predvajalnik.js` | 96 | zaslon s posnetki in predvajanje na odru (pavza, ×1/×2/×4, premik po času, skok na novo dobo ali posebni napad, zamenjava strani), deljenje s … | `deli`, `createPredvajalnik` |
| `prirocnik.js` | 81 | priročnik z zavihki (enote po dobah, stolpi in posebni napadi, ljudstva, pravila) in razlage lastnosti; vse številke in imena bere iz balance.js, … | `LASTNOSTI`, `ZAVIHKI`, `enoteDobe`, `vsebina`, `odpriPrirocnik` |
| `render.js` | 351 | pogled od strani (moja baza levo): kamera po stezi, izris stanja, stresljaj, zaustavitev ob velikem udarcu in zemljevidek z močjo vojsk. | `createView` |
| `replay.js` | 111 | posnetek partije brez vmesnika: začetni pogoji kot sklici in ukazi s korakom, kodiranje v kratko kodo, preverjanje tuje kode in seznam zadnjih 10 … | `VRSTE`, `stanjeIz`, `bralnik`, `odigraj`, `snemaj`, `sestavi` … (+6) |
| `report.js` | 67 | kaj partija pošlje v hub (XP, kovanci, lestvica, dogodki nalog, dosežki). | `LIVE`, `reportOf`, `reportDuel`, `prvic`, `send` |
| `scene.js` | 136 | ozadja petih dob v plasteh s paralakso (nebo, daljava, bližina, tla), vnaprej narisana ob menjavi dobe ali velikosti. | `PALETTE`, `createScene` |
| `session.js` | 181 | ena partija dvoboja nad sobo (Host in Client iz net.js): ura, pavza na prošnjo, odhod in vrnitev, prenos hosta, čakanje na povezavo; brez DOM-a. | `WAIT`, `EMOTI`, `Session` |
| `sim.js` | 396 | čista deterministična simulacija (createState, step, hashState): 20 korakov na sekundo, cela števila, stanje je JSON. | `VERZIJA`, `createState`, `spawn`, `pressure`, `front`, `unitDamage` … (+5) |
| `sprites.js` | 247 | proceduralni liki 35 enot, zveri in znaki razredov, z obrobo v predpomnilniku sličic; edina pot do videza enot, baz in stolpov. | `SIDES`, `COLORS`, `INK`, `sign`, `FRAMES`, `createPen` … (+6) |
| `stats.js` | 51 | števci partije iz dogodkov simulacije (čista logika): moč vojske, najkoristnejša enota, vzroki izgub, nasvet ob porazu. | `clock`, `power`, `advice`, `createTally` |
| `tech.js` | 79 | drevo znanja kot podatki in čista logika: tri veje po pet stopenj, cene, izbira A ali B, preverjanje zapisa in pretvorba v spremembe pravil. | `CENE`, `VEJE`, `VOZLISCA`, `opis`, `porabljeno`, `ocisti` … (+6) |
| `ui-bar.js` | 148 | vmesnik med igro: zgornja vrstica, zlato in izkušnje, gumbi enot z razlogom, vrsta, stolpi, kovačnica in rudnik, nova doba, posebni napad, podatki … | `createBar` |
| `vodic.js` | 85 | vodena prva partija: zaporedje korakov (čista logika), začetni pogoji in kartica z besedilom. | `vodicOpts`, `KORAKI`, `novVodic`, `preveri`, `sprejmi`, `napis` … (+1) |
| `znaki.js` | 46 | ikone vmesnika v SVG (kovanec, izkušnje, zvok, pavza, krona elite) in ščit z znakom dobe; debela temna obroba kot pri likih. | `KOVANEC`, `IZKUSNJE`, `KRONA`, `znakLjudstva`, `ZVEZDA`, `PAVZA` … (+13) |

**Podatki:** `zvok/` (3 JSON).
**Testi:** `tests/lane-wars-drevo.js`, `tests/lane-wars-dvoboj.js`, `tests/lane-wars-kampanja.js`, `tests/lane-wars-vodic.js`, `tests/lane-wars-zvok.js`, `tests/lane-wars.js` (`node tests/run-node.mjs lane-wars`).
**Orodja:** `tools/lane-wars-tune.mjs`.
<!-- ZEMLJEVID-MODULOV:END -->
