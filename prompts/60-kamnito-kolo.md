# Prompt za AI agenta: Kamnito kolo — vožnja s kamnitim enokolesom v slogu C64 (nova igra, 1. del)

> **Stanje:** ⬜ čaka — predpogoj 01 ✅ (56 ✅ priporočen: retro moduli Svetišča; 58 ✅: retro moduli so že v
> `shared/retro/` — palette, font, gfx, crt, sid — uporabi jih); naslednji del: prompt 61

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/60-kamnito-kolo.md in ga v celoti izvedi.«**
>
> Ozadje: točka 72 v `PREDLOGI-IGER.md` (ideja sodelavca, C64 klasike). Vnos `kolo` v `games.json` je zdaj `soon`.
> **Navdih je igralni občutek C64 klasike B.C.'s Quest for Tires (1983):** jamski človek na kamnitem enokolesu se
> pelje s strani skozi drseč svet, **hitrost nadziraš sam**, skačeš čez skale in luknje, se skloniš pod vejami,
> preskakuješ po hrbtih želv čez vodo in bežiš pred valečimi kamni. Vsaka ovira zahteva **pravo hitrost** (prepočasi
> = te dohiti, prehitro = zgrešiš tajming). Tempo, »trdi« skok, ozka paleta in čopast SID zvok naj bodo **čim bližje
> temu občutku**. **Ime, junak, liki, zgodba, svet, ovire, grafika, glasba in napisi pa so naši**: ne posnemaj
> imena, likov iz stripa B.C., naslovnice, sprite-ov, melodij ali postavitve zaslonov originala.
>
> Jamar (točka 60) ni samostojna igra (prekriva se s Kresnikom), zato je junak tu nov in samo naš.

---

## Igra

- **Ime:** Kamnito kolo
- **id / mapa:** `kolo` → `games/kolo/`
- **Kratek opis:** »Jamski kolar na kamnitem enokolesu: pravo hitrost, pravi skok — čez skale, želve in lavo.«
- **Način:** `single` (dirka z ghosti v živo pride v 2. delu, prompt 61) · **Igralci:** 1 ·
  **Oznake:** `arkada`, `retro`, `daily`
- **Rezultat:** točke (več je bolje, `desc`, enota `točk`). Za lestvice posameznih odsekov in vadbo: čas (`asc`).

### Zgodba in svet (naše)
- **Kremen**, mladi kolar iz jamske vasi **Kamnišče**, je izumil kolo — zaenkrat samo eno, zato se vozi na
  **kamnitem enokolesu** (okrogel kamen z luknjo, lesena os, sedež iz kosti). Pikselni lik z razmršenimi lasmi in
  krznom; prepoznavna silhueta, ki ne spominja na like iz stripa B.C.
- Ponoči je velik pernati dinozaver **Grabež** (izmišljen, mešanica ptiča in kuščarja) ukradel **vaški žar** —
  žareč kamen, ki greje vas. Brez njega bo Kamnišče zmrznilo. Kremen se odpravi po sledeh čez gozd, reko in jame
  do vulkana, kjer ima Grabež gnezdo.
- Med odseki kratek napis v slogu starih iger (»ODSEK 3 — PEČINE«), po zadnjem odseku kratka zaključna
  sekvenca (žar je nazaj, a Grabež odleti proti severu — nadaljevanje v 2. delu).

### Osnovna pravila (»arkadni« občutek)
- **Pogled s strani**, svet se pomika z igralcem (kamera drži Kremena na ~1/3 zaslona z leve, pri hitri vožnji malo
  bolj levo, da vidiš več naprej). Ozadje v 2–3 plasteh paralakse.
- **Hitrost:** Kremen se vedno pelje naprej. **→ pospeši, ← zavira** (nikoli pod najmanjšo hitrost, ne gre nazaj).
  Hitrost ima **5 stopenj** (prikazane v HUD-u kot pet kamenčkov), med stopnjami se prehaja postopno (~0,3 s), da je
  nadzor »trd«, a predvidljiv. Pedali se vrtijo glede na hitrost (animacija nog).
- **Skok:** ↑ / Space. **Fiksna parabola** (višina vedno enaka), **dolžina skoka je odvisna od hitrosti** ob
  odrivu (to je jedro igre). Smeri in hitrosti med skokom ne spremeniš. Na tleh mora biti vsaj nekaj sličic,
  preden lahko spet skočiš (vrednosti v `balance.js`). Buffer skoka ~4 sličice je dovoljen (pošteno na telefonu),
  coyote time ne (rob je rob).
- **Sklon:** držiš ↓ / S → Kremen se skloni nad kolo (nižji hitbox), ne moreš skočiti, hitrost se počasi zmanjšuje.
- **Napaka** (trk s skalo, padec v luknjo ali vodo, zadetek padajočega kamna, dohitel te je valeči kamen, lava) =
  kratka animacija (kolo se odkotali naprej, Kremen pade, zvezdice nad glavo), −1 življenje, nadaljuješ na
  **začetku odseka** (kontrolna točka). **Življenja: 3**, dodatno pri 10.000 in nato vsakih 25.000 točk.
  Ob 0 je konec igre.
- **Kontrole:** **← → hitrost, ↑ / Space skok, ↓ sklon**, tudi WASD; **P/Esc** premor. **Telefon:** dva velika
  gumba levo (◀ zavora, ▶ plin; drži za spremembo), dva desno (SKOK, SKLON), vsi min. 64 px, `touch-action: none`.
  Pokrajinska orientacija je na telefonu boljša — podpri jo (polje večje), a igra mora delovati tudi v portretu
  (375×812). Neobvezno: igralni plošček (Gamepad API).

### Ovire (naše, podatki v `obstacles.js`)
| Ovira | Kaj zahteva |
|---|---|
| **Kamen** (majhen / velik) | skok; velik zahteva vsaj srednjo hitrost, da ga preskočiš (prenizek skok = trk) |
| **Luknja / jarek** (ozka, široka) | skok s pravo hitrostjo: široka zahteva hitrost ≥ 4; prekratek skok = padec |
| **Deblo** (podrto, včasih dve zapored) | skok; dve zapored z ravno pravo razdaljo za ritem »hop-hop« |
| **Nizka veja / strop jame** | sklon (ali dovolj dolg skok, če je veja kratka — namerno dve rešitvi) |
| **Želve v reki** | voda je smrt; želve plavajo na mestu in se v ritmu **potapljajo** (2 sličici opozorila — mehurčki); skačeš z želve na želvo, hitrost določa dolžino skoka |
| **Plavajoči hlodi** | premikajoče se platforme na vodi (tok), na njih se pelješ s hitrostjo toka + svojo |
| **Padajoči kamni** (s pečine) | **senca** na tleh pokaže mesto padca; počakaj (zavri) ali prehiti (plin) — ne skoči |
| **Valeči kamen od zadaj** | prikaže se na levem robu z opozorilom (≥ 0,6 s), drži hitrost ≥ 3, sicer te dohiti; preskok ni mogoč |
| **Netopirji** | letijo v valovih na višini glave → sklon ali skok pod pravim trenutkom |
| **Kapniki** (padajoči stalaktiti) | odpadejo, ko si blizu (tresenje 0,4 s prej) — zahteva hitrost, da greš mimo prej ali po |
| **Gejzir / lavin izbruh** | periodičen stolpec (opozorilo: brbotanje), skoči čezenj, ko je nizek, ali počakaj |
| **Klanec** (gor / dol) | gor te upočasni, dol pospeši (vpliva na skok na vrhu ali dnu) |

Vse ovire so **deterministične** (periode, zamiki, sprožilci po razdalji), brez naključja med vožnjo.

### Šest odsekov (1. del)
Vsak odsek traja **40–90 s** pri dobri vožnji in je opisan kot podatki (`sections/01-gozd.js` …): dolžina,
ozadje, seznam ovir s položajem (v pikslih sveta) in parametri, kontrolne točke, napis.
1. **Gozdna pot** — kamni, debla, nizke veje; uvod (napisi »↑ SKOK«, »↓ SKLON«, »→ HITREJE«), prva luknja.
2. **Reka želv** — jezero z vrsto želv in hlodi, na obrežju kamni; tu se igralec nauči, da hitrost = dolžina skoka.
3. **Pečine** — ozka pot ob prepadu, široke luknje, padajoči kamni s sencami.
4. **Jama** — temnejša paleta, nizek strop (dolgi odseki sklona), netopirji, kapniki, ozke luknje v temi
   (Kremen nosi baklo — vidno polje okrog njega, ovire so vidne vsaj 1 s vnaprej).
5. **Pobočje** — klanci gor in dol, **valeči kamni od zadaj** (glavni pritisk tega odseka), na dnu jarki.
6. **Vulkan** — lava pod mostovi iz bazalta, gejzirji, pepel v zraku; na koncu **šef: Grabež**.

**Šef Grabež** (konec 6. odseka): Grabež teče pred Kremenom z žarom v kljunu in na tla meče jajca/kamne (ovire z
opozorilom), občasno se obrne in **zakoraka nazaj proti Kremenu** — takrat ga moraš **preskočiti v pravem
trenutku s pravo hitrostjo** (prenizka = trk). Po treh preskokih spusti žar. Faze v `bosses/grabez.js`, vse
deterministično. Časovna omejitev (če poteče, Grabež pobegne: odsek končan, brez bonusa za šefa).

### Točkovanje
- **Razdalja:** točke za vsak prevožen meter (krat faktor hitrosti — hitrejša vožnja je več vredna).
- **Ovire:** vsaka preskočena/premagana ovira majhen bonus; **bonus »brez zaviranja«** za oviro, ki jo premagaš,
  ne da bi v zadnjih 2 s pritisnil zavoro (kot v točki 72: tvegana vožnja se splača).
- **Konec odseka:** bonus za čas (pod ciljnim časom odseka iz `balance.js`) in **»čista vožnja«** (brez napake).
  Animirano seštevanje kot na starih igrah.
- **Sadeži/školjke** (neobvezno, a priporočeno): ob poti visijo na višini skoka — nagrada za tvegan skok.

### Načini
- **Pot (kampanja):** odseki 1–6 zapored s 3 življenji. Lestvica `pot` (vse čase). Ko izgubiš, »**Nadaljuj od
  odseka N**« (najvišji dosežen, 3 življenja, točke od 0) — ta vožnja **ne gre** na lestvico poti.
- **Moderna vožnja** (izbira v meniju, rezultat ločeno): neskončno življenj, napaka = vrnitev na zadnjo kontrolno
  točko (več na odsek) + kazen 3 s; meri se skupni čas in **število padcev**. Lestvica `moderna` (čas, `asc`).
  Za igralce, ki želijo videti ves svet.
- **Dnevna proga:** seme `hub.dailySeed()` → generator sestavi progo (~3 min) iz **6 kratkih odsekov**, vzetih iz
  knjižnice **vzorcev** (`patterns.js`: kratki, ročno narejeni nizi ovir z oznako težavnosti in teme, ki jih
  uporabljajo tudi ročni odseki) — vrstni red teme, težavnost narašča, na koncu Grabež na nižji težavnosti ali
  »zadnji skok čez prepad«. Vsi imajo enako progo; **šteje prvi poskus** (shranjen prek `hub.writeSave`, velja na
  vseh napravah), nadaljnji so vadba. Rezultat: točke; pri enakih točkah krajši čas.
- **Vadba:** izbereš odklenjen odsek, neobvezno počasnejša igra (×0,75) ali neskončna življenja. Brez lestvice in
  kovancev. Lestvica posameznega odseka (najkrajši čas brez napake, `asc`) šteje le iz Poti in Nadaljuj.
- **Ghost:** v vadbi in Poti se lahko prikaže **tvoj najboljši tek** odseka kot prosojen Kremen (iz posnetka vnosov,
  ne iz pozicij). Ghosti prijateljev in dirka v živo so v 2. delu.
- **Napredek online** (pravilo v `CLAUDE.md`): odklenjeni odseki, najboljši čas in točke po odseku, premagan šef,
  dnevni poskus, posnetek najboljšega teka po odseku in dnevnega teka → `shared/progress.js` (`cloudSync`, vzorec
  `games/svetisce/cloud.js`). Lokalno samo zvok, CRT filter, postavitev gumbov.

### Tehnika
- **Logika ločena od izrisa.** `sim.js`: `simInit({ seed, sections, mode, lives, god }) → s`,
  `simStep(s, maska)` (fiksen korak **60 Hz**, maska bitov: FAST, SLOW, JUMP, DUCK), `s.events` (skok, pristanek,
  ovira premagana, napaka, kontrolna točka, šef, konec) za točke in zvok, `s.phase`
  (`intro/ride/fall/boss/tally/over`). Brez DOM-a in brez `Math.random` (samo `hub.rng` iz seeda) → testi v Node.
  Izris v `draw.js` bere stanje, nikoli ga ne spreminja.
- **Fizika:** lastna, preprosta, celoštevilska ali s fiksno vejico, kjer je smiselno (da je posnetek enak na vseh
  napravah). Hitrost iz tabele stopenj, skok = vnaprej izračunana parabola (tabela višin po sličicah), vodoravni
  premik med skokom = hitrost ob odrivu. Tla so **višinski profil** odseka (odseki ravnih tal, klancev, lukenj,
  vode) → trki s tlemi so preprosti; ovire imajo AABB (hitbox Kremena manjši od sprite-a, zapiši vrednost).
- **Format odseka in vzorca** (zapiši v README): npr. `{ id, name, theme, length, ground: [...], obstacles: [{ type,
  x, ...param }], checkpoints: [x], targetTime }`. Vzorec = isti format brez `name`, z `difficulty` in `minSpeed`.
- **Posnetek vnosov** (RLE po korakih, kot `games/svetisce/replay.js`): tek je določen s seedom + vnosi, ghost
  se predvaja iz posnetka. `?replay=<koda>` predvaja posnetek; test, da posnetek da enak rezultat; velikost
  dnevnega teka < 8 kB.
- **Izris:** Canvas 2D, polje **320×200** (kot Svetišče; za pokrajinski telefon lahko širše, npr. 384×200 — odloči
  ob preizkusu in zapiši), celoštevilsko povečano, `image-rendering: pixelated`. **Paleta 16 barv**, sprite-i
  kot matrike pikslov v kodi (Kremen na kolesu ~24×24, 4 sličice vrtenja kolesa, skok, sklon, padec; želva
  plava/potaplja se; Grabež sestavljen iz več delov), ozadje v plasteh (gore, drevesa, jamske stene, dim vulkana).
  HUD v slogu C64 nad poljem: točke, najboljši, življenja, hitrost (5 kamenčkov), odsek, čas.
- **Retro moduli:** če `shared/retro/` že obstaja (prompt 58), uporabi paleto, bitno pisavo, SID zvok in CRT od
  tam. Sicer jih **premakni iz `games/svetisce/` v `shared/retro/`** in Svetišče preusmeri nanje (vsi testi Svetišča
  ostanejo zeleni, igra deluje enako; popravi poti v `prompts/57-svetisce-dvoboj.md` in `prompts/58-patrulja.md`,
  če se nanašajo nanje). Če bi bil premik velik ali tvegan, jih skopiraj in to zapiši v `PROGRESS.md`.
- **Retro učinki (vklopljivo):** CRT (scanlines, vinjeta), »nalaganje s kasete« ob začetku (preskočljivo).
  Upoštevaj `prefers-reduced-motion` (brez tresenja zaslona in utripanja; tresenje kapnikov pokaži z barvo).
- **Zvok:** WebAudio v slogu **SID** (pulz, trikotnik, šum, ADSR). Lastne melodije: naslovna, vesela vozna
  melodija (tempo rahlo sledi hitrosti), jama (tiha, odmevna), šef, konec odseka, konec igre. Zvoki: kotaljenje
  kolesa (ton glede na hitrost, tiho), skok, pristanek, »pljusk«, padec, valeči kamen (bobnenje, ki narašča),
  opozorilo, bonus. Gumb za utišanje (lokalno). **Ne posnemaj melodij nobene obstoječe igre.**
- **Zmogljivost:** brez alokacij v zanki, stabilnih 60 fps na srednjem telefonu; skrit zavihek = premor.
- **Stran `?debug=1`:** izbira odseka in položaja (preskoči na šefa), hitrost igre ×0,5/×1/×2, nesmrtnost, hitboxi,
  prikaz dolžine skoka za vsako stopnjo hitrosti (puščica parabole naprej), seme, vrednosti iz `balance.js`.

### Poštenost (testirano)
- Vsaka ovira je **premagljiva**: za vsako oviro v vseh odsekih in v 300 dnevnih progah obstaja vsaj ena stopnja
  hitrosti, s katero jo premagaš (preveri z iskanjem po stopnjah in trenutku skoka), in prehod med zaporednimi
  ovirami je izvedljiv glede na pospešek/zaviranje (ne zahteva hitrosti, ki je ne moreš doseči v razpoložljivi razdalji).
- Ovira se pojavi na zaslonu vsaj **0,8 s** pred stikom pri najvišji hitrosti (pri jami z baklo prav tako);
  opozorila (valeči kamen, padajoči kamen, kapnik, potapljanje želve) trajajo vsaj 0,4 s.
- Generator dnevne proge ne postavi dveh vzorcev skupaj, če konec prvega zahteva hitrost, ki je drugi ne dovoli
  (stik vzorcev ima `exitSpeed`/`entrySpeed` intervale in »vmesno ravnino«, kjer je treba).

### Postavitev zaslona
- **Telefon (375×812, portret):** polje čez celo širino na vrhu, pod njim HUD, spodaj štirje gumbi (levo
  ◀ ▶, desno SKOK, SKLON). **Pokrajinsko:** polje čez višino, gumbi ob straneh. Igralno z dvema palcema.
- **Namizje:** polje na sredini, kar se da veliko v celoštevilskem merilu.
- Meni v retro slogu: Pot, Nadaljuj od odseka, Moderna vožnja, Dnevna proga, Vadba, Lestvica (`ui.leaderboard`;
  zavihki pot / moderna / dnevna / po odseku), Nastavitve (CRT, zvok, postavitev gumbov). Konec igre z
  `ui.results` (točke, odsek, čas, padci, premagane ovire).

### Hub
- **Dosežki (vsaj 8):** `prvi-metri` (končaj 1. odsek), `zelvji-most` (Reka želv brez napake), `skozi-temo` (Jama
  brez napake), `ubezal` (Pobočje brez napake), `zar` (premagaj Grabeža), `brez-zavore` (končaj odsek brez
  pritiska na zavoro), `cista-pot` (vseh 6 odsekov brez izgube življenja), `dnevni` (končaj dnevno progo),
  `kolar` (100 km skupaj — števec online). Imena in pogoje lahko izboljšaš, zapiši jih v README igre.
- **XP (`hub.awardXp`):** 10 za odigran tek, +10 za vsak končan odsek, +40 za Grabeža, +30 za dnevno progo.
- **`hub.reportGame({ won, players: 1, score, daily })`** po vsakem teku (`won` = končan vsaj en odsek; v dnevni =
  končana dnevna proga).
- `hub.reportEvent`: `kolo:section` (končan odsek), `kolo:boss`, `kolo:clean` (odsek brez napake), `kolo:meters`
  (prevoženi metri), `kolo:score`.
- **Naloge** v `games.json`: e »Odigraj Kamnito kolo«, m »Končaj odsek brez napake«, h »Premagaj Grabeža«,
  w »Prevozi 5 km ta teden«.

### Kenney asseti
**Kenney: ne**, ker je bistvo C64 občutek: lastni pikselni sprite-i v 16 barvah in SID zvok iz kode sta bližje cilju
kot katerikoli paket (Kenneyjevi 2D platformer paketi imajo sodoben, čist slog in nimajo jamskih likov na kolesu).
**Neobvezno:** klik v meniju iz [Interface Sounds](https://kenney.nl/assets/interface-sounds) — zip je že v
`D:/Git/Brainstorm/kenney/`; brez njega sintetiziran klik. Novih zipov ni treba prenesti.

### Moduli (predlog)
`balance.js` (stopnje hitrosti, skok, točke, ciljni časi), `obstacles.js`, `ground.js` (višinski profil, trki),
`patterns.js` (knjižnica vzorcev), `sections/01-gozd.js`–`06-vulkan.js`, `daily.js` (generator dnevne proge),
`bosses/grabez.js` (+ `.draw.js`), `sim.js`, `score.js`, `replay.js`, `ghost.js`, `bot.js` (testi, `?demo=1`),
`input.js` (tipke, gumbi, maska), `sprites.js`, `draw.js`, `audio.js`, `cloud.js`, `ui-game.js` (meni, HUD,
seštevanje, konec), `game.js` (vstop); skupno v `shared/retro/` (ali kopija): `palette.js`, `font.js`, `sid.js`, `crt.js`.

### Testi (`tests/kolo.js`, vključi v `tests/tests.js`)
- Determinizem: isti seed + isti vnosi → isti hash stanja (vsak odsek, dnevna proga, cel tek).
- Skok: dolžina skoka za vsako stopnjo hitrosti se ujema s tabelo; med skokom se hitrost ne spremeni; buffer skoka.
- Ovire: vsak tip posebej (preskok, padec v luknjo, sklon pod vejo, potapljanje želve, hlod nosi s tokom, valeči
  kamen dohiti pri hitrosti < 3, senca padajočega kamna).
- Točke: razdalja, bonus brez zaviranja, konec odseka, čista vožnja, dodatna življenja, konec igre; moderna vožnja
  (kontrolne točke, kazen, štetje padcev).
- Poštenost (zgoraj) za vseh 6 odsekov in 300 dnevnih semen; vsak odsek traja 40–90 s pri botu.
- **Bot z nesmrtnostjo** konča vsak odsek in premaga Grabeža; **bot brez nesmrtnosti** (iskanje naprej po stopnji
  hitrosti in trenutku skoka) konča odseka 1–2 na vsaj 90 % od 100 semen dnevnega generatorja (kalibracija
  težavnosti; izmerjene številke zapiši).
- Posnetek: snemanje → predvajanje da enak rezultat; ghost iz posnetka sledi istemu teku; velikost pod mejo.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija za to igro: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja.
2. `shared/README.md` — API (`hub`, `room`, `ui`) s primeri; `shared/progress.js`.
3. `games/svetisce/` in njen `README.md` — C64 slog, SID zvok, posnetek vnosov, bot, napredek online (najbližji vzor);
   `games/patrulja/` in `shared/retro/`, če že obstajata.
4. `games/reakcija/` — referenčna igra (solo z dnevnim seedom); `games/krogla/` — ghost (vzorec `ghost.js`).

### Tehnično
- Igra v `games/kolo/`, **brez build koraka**, ES moduli, relativne poti, besedila v slovenščini.
- `<body class="mg">`, `<link rel="stylesheet" href="../../shared/ui.css">` in `../../shared/cosmetics.css`, svoj CSS le za posebnosti igre.
- `import { hub, ui } from '../../shared/hub.js'`; `await hub.init({ gameId: 'kolo' })`; `ui.header({ title })`.
- Uporabi `shared/` za profil, XP (`hub.awardXp`), dosežke (`hub.unlock`), lestvice (`hub.submitScore`,
  `ui.leaderboard`), dnevni seed (`hub.dailySeed`, `hub.rng`), konec igre (`ui.results`), `ui.toast`, `ui.modal`, `ui.countdown`.
- **Po vsaki odigrani igri pokliči `hub.reportGame({ won, players, score, daily })`** (kovanci, niz dni, dnevne
  naloge). Posebne dosežke za naloge sporoči s `hub.reportEvent('kolo:<ime>', vrednost)`; igra v `games.json`
  doda svoje predloge nalog (`quests`). Igralce prikazuj z `ui.who(p)` / `ui.avatar(p)`.
- Lastne tabele v tem delu niso potrebne (napredek in posnetki v `game_saves`, lestvice prek huba). Če jih vseeno
  rabiš: `supabase/games/kolo.sql` (idempotentno, RLS vklopljen, predpona `kolo_`). Če imaš Supabase MCP orodja,
  ga poženi kot migracijo in preveri `get_advisors` (security + performance); sicer napiši v `PROGRESS.md`, kaj mora
  uporabnik pognati.
- Čisto logiko daj v ločene module brez DOM-a in dodaj teste v `tests/tests.js`.
- Telefon (portret 375 px in pokrajinsko) in namizje.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri, na dashboardu in v Poti v svetišče (ter Patrulji, če obstaja), če si premaknil
   module v `shared/retro/`.
3. `node tests/run-node.mjs` in `tests.html` uspešni (tudi vsi obstoječi testi).
4. Ročno odigraj vsaj odseka 1 in 2 do konca, z `?debug=1` preveri vse odseke in Grabeža, Pot do konca igre,
   »Nadaljuj od odseka«, moderno vožnjo, dnevno progo (prvi poskus šteje, drugi je vadba), vadbo z ghostom;
   preveri `?offline=1` in `?replay=`.
5. Izgled na **telefonu (375×812 portret in 812×375 pokrajinsko)** in **namizju**: posnemi zaslone, sam jih
   preglej in popravi, kar je neurejeno. Preveri, da so gumbi dosegljivi s palci in da prsti ne zakrivajo polja.
6. V `games.json` spremeni vnos `kolo` iz `soon` v **`live`** (opis, oznake, naloge; preveri, da test sheme uspe).
7. Posodobi `PROGRESS.md`, napiši `games/kolo/README.md` (kontrole, stopnje hitrosti in tabela skoka, ovire,
   odseki in format odseka/vzorca, dnevni generator, posnetek in ghost, `balance.js`), posodobi korenski
   `README.md` in **stanje prompta**: vrstica na vrhu → ✅ s commitom, vrstica v `prompts/README.md` (in seznam
   »Kaj lahko poženem zdaj«: odstrani 60, dodaj 61), oznaka pri točki 72 v `PREDLOGI-IGER.md`.
8. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

### Na koncu: posodobi naslednji prompt
**`prompts/61-kamnito-kolo-svetovi.md`** je že napisan. Dopolni ga s spoznanji iz tega dela (na vrh, pod »Ozadje«):
dejanska imena modulov in funkcij, format odseka in vzorca, maska vnosov, format posnetka in ghosta, tabela
hitrosti/skoka, izmerjena težavnost, kaj ni bilo narejeno ali je bilo spremenjeno. Popravi stolpec »Predpogoj« v
kazalu (60 ✅).

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati, kaj (če kaj) moram narediti v Supabaseu,
kaj ni bilo preverjeno in kaj si dopolnil v promptu 61.
