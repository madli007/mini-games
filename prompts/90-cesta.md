# Prompt za AI agenta: Cesta čez prelaz — psevdo-3D cesta, vožnja, promet, etape z razcepi, ghost in dnevna proga (nova igra, 1. del)

> **Stanje:** ⬜ čaka — 1/2 (sledi 91: kariera z nadgradnjami, dirka v živo do 10, predmeti v trgovini)

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/90-cesta.md in ga v celoti izvedi.«**
>
> Ozadje: točka 80 v `PREDLOGI-IGER.md`. Žanr: retro arkadna cestna dirka s pogledom izza avta, kjer je cesta narisana
> psevdo-3D iz segmentov (tehnika arkad poznih 80.), z ovinki, klanci, prometom, kontrolnimi točkami s časom in
> razcepi ceste. Žanrske mehanike (odštevanje časa, podaljšek na kontrolni točki, izbira poti na razcepu, promet) so
> prosto uporabne. **Ime, proge, avti, pokrajine, grafika, napisi in zvok so naši**: ne posnemaj imen, prog,
> zemljevida poti, avtov, glasbe ali videza nobene obstoječe igre (OutRun, Lotus, Top Gear, Rad Racer …).
> **Ni podvajanje:** Avtomobilčki (51–53) so 3D RC dirke po stanovanju, Krogla in Motorist sta fizikalni spretnosti.
> Tu gre za hitro arkadno vožnjo s preprosto fiziko in **občutkom hitrosti**, ki teče tudi na šibkem telefonu.
> Brez Three.js v igri: vse je **Canvas 2D**.

---

## Igra

- **Ime:** Cesta čez prelaz
- **id / mapa:** `cesta` → `games/cesta/` (nov vnos v `games.json`, ikona 🚗, barva npr. `#d8572a`)
- **Kratek opis:** »Retro dirka po slovenskih cestah: serpentine, obala, avtocesta ponoči in sneg. Prehiti promet, ujemi kontrolne točke in izberi pot na razcepu.«
- **Način:** `single` (dirka v živo pride v 91) · **Igralci:** 1 · **Oznake:** `dirka`, `daily`, `arkada`
- **Rezultat:** v Etapni poti točke (`desc`, enota `točk`); na posamezni progi čas (`asc`, ločena lestvica na progo,
  `seed` = `proga:<id>`); dnevna proga čas (`asc`, `seed` = `daily:<dan>`). Preveri, kako drugi igri z več lestvicami
  (Motorist, Krogla) podajata `seed`/`scoreOrder`, in naredi enako.

### Vožnja (občutek je najpomembnejši)
- **Avto:** hitrost, pospešek (krivulja: hitro do srednje hitrosti, nato počasneje), zavora, največja hitrost
  ~240 km/h. **Menjalnik:** samodejni (privzeto) ali ročni (prestave 1–5; ročni da malenkost boljši pospešek, če
  prestavljaš ob pravem času — indikator obratov). Številke v `balance.js`.
- **Ovinki:** centrifugalna sila potiska avto proti zunanjemu robu sorazmerno s hitrostjo in ostrino ovinka; na
  strmem ovinku moraš zavirati ali spustiti plin. **Drsenje:** pri ostrem zavijanju z veliko hitrostjo se avto
  zanaša (krajši lok, manjša hitrost, sledi gum in dim), ne pa nenadzorovano vrti.
- **Izven ceste:** bankina upočasni, trava/pesek/sneg še bolj in trese sliko. **Trk z okrasom** (drevo, tabla,
  skala, ograja): avto se zavrti/odbije nazaj na cesto, izgubiš večino hitrosti (~1,5 s). **Trk s prometom:** odriv
  in izguba hitrosti; zadaj v avto = večja kazen kot oplazenje s strani.
- **Klanci:** cesta se dviga in spušča (segmenti imajo višino); čez **grbino** pri veliki hitrosti avto za trenutek
  poleti (senca, brez krmiljenja v zraku), pristanek malo upočasni.
- **Podlaga po progi:** asfalt, moker asfalt, makadam, sneg/led (manj oprijema, daljše zaviranje). Vreme vpliva tudi
  na vidljivost (megla na prelazu, dež na obali kot neobvezna varianta).
- **Simulacija s fiksnim korakom 60 Hz** (`sim.js`, brez DOM-a, naključje samo iz seeda, nič `Math.random`), izris
  interpolira. Isti vnosi + seed → isti rezultat (`hash(state)` za teste). Ghost pa se snema kot **položaji**
  (glej spodaj), ne kot vnosi.

### Promet
- Avti na pasovih v obe smeri (na avtocesti le v naši smeri), različne vrste: osebni avto, kombi, tovornjak
  (širok, počasen), avtobus, **traktor s prikolico** (Vinska cesta), **snežni plug** (Snežna cesta, škropi sneg,
  zamegli pogled), kolesarji na obali (počasni, ozki), motorist (hiter). Vse vrste s svojo širino in hitrostjo.
- Promet je **determinističen** iz seeda proge in časa (gostota po odsekih v JSON proge). Avti občasno zamenjajo pas
  z utripalko (vidno ~1 s prej), nikoli tik pred igralcem brez opozorila. Ne reagirajo na igralca, razen da po trku
  upočasnijo.
- **Prehitevanje:** čisto prehitevanje (brez trka, blizu) = »Tesno!« in bonus točke v Etapni poti. Niz prehitevanj
  brez trka povečuje množitelj (prikaz ob strani).

### Proge (6 izmišljenih slovenskih cest)
Vsaka proga je **JSON segmentov** v `games/cesta/tracks/` (dodajajo se brez spreminjanja kode): seznam odsekov
(dolžina, ovinek, višina, širina ceste in število pasov, podlaga, okras ob cesti z gostoto in stranjo, predori,
mostovi, promet, kontrolne točke), tema (nebo, barve tal in ceste, plasti ozadja), čas za etapo in medalje.
Graditelj (`track.js`) iz odsekov naredi segmente z gladkimi prehodi (ease in/out za ovinke in klance).

| # | Proga | Značilnost |
|---|---|---|
| 1 | **Obalna cesta** | morje na eni strani, palme in borovci, kratek predor skozi rt, kolesarji; učna, široki ovinki |
| 2 | **Vinska cesta** | valovita grbinasta cesta med vinogradi, ozka, kozolci, traktorji, skoki čez vrhove |
| 3 | **Avtocesta ponoči** | 3 pasovi, svetilke, dolgi predori z lučmi, tovornjaki; hitra, žarometi (krog svetlobe) |
| 4 | **Soteska ob reki** | ozka cesta ob reki, skalne stene, mostovi, kamenje na cesti, ostri levo-desno |
| 5 | **Snežna cesta** | sneg in led, smreke, snežni plug, megla v zaplatah, manj oprijema |
| 6 | **Cesta čez prelaz** | serpentine s številčenimi ovinki (tabla »ovinek 12«), strmi klanci, megla pri vrhu, razgled |

- Vsaka proga ima **kratko alternativo** vsaj na treh progah (npr. stara makadamska cesta na prelazu: krajša, a
  počasna podlaga; obvoz skozi vas na Vinski): cesta se razcepi na dve vidno ločeni cesti, ki se kasneje spet
  združita. Razcep je v JSON (`fork` z dvema vejama odsekov); renderer riše obe veji, dokler sta v vidnem polju.
- **Dan / noč / mrak** je del teme proge (Avtocesta je nočna); paleta in svetilke iz kode.

### Načini
- **Etapna pot (glavni arkadni način):** 6 prog je urejenih v **3 stopnje**: 1. Obalna cesta → razcep (Vinska /
  Avtocesta) → razcep v 3. stopnjo (iz Vinske: Soteska ali Prelaz; iz Avtoceste: Prelaz ali Snežna). Na koncu vsake
  etape se cesta vidno razcepi, nad vsako vejo je tabla z imenom naslednje etape in težavnostjo. Tri različni cilji.
  **Odštevanje časa:** začneš z npr. 60 s, vsaka kontrolna točka (2 na etapo + konec etape) doda čas (`balance.js`).
  Čas 0 = konec (»Zmanjkalo je časa«), avto se izteče. **Točke:** prevožena razdalja + preostali čas ob cilju ×
  bonus + prehitevanja z množiteljem. Formula v čistem modulu s testi. Lestvica Etapne poti (vse poti skupaj) in
  zapis, katere cilje si že dosegel (zbirka »Vsi trije cilji«).
- **Proga na čas:** vsaka proga posamezno, **brez odštevanja**, 1 krog etape, čas do cilja. Medalje bron/srebro/zlato
  (meje v JSON) in **ghost** svojega rekorda in prijateljev (glej spodaj). Promet je pri vsaki vožnji enak (isti seed),
  da so časi primerljivi. Odklep: proga se odklene, ko jo dosežeš v Etapni poti (ali takoj, če je to preveč strogo —
  odloči po igranju in zapiši).
- **Dnevna proga:** `hub.dailySeed()` → **generator** (`gen.js`, čist modul) sestavi progo 3–4 km iz odsekov ene
  teme (ovinki, klanci, predor, razcep z bližnjico, gostota prometa), 2 kontrolni točki, čas za medalje izračuna
  avtopilot. Šteje **prvi poskus** za lestvico, ostali so vadba z ghostom. Generator preveri, da je proga prevozna
  (avtopilot pride do cilja na 200 seedih) in da ni nemogočih kombinacij (oster ovinek na vrhu grbine ipd.).
- **Prosta vožnja:** izbira proge ali generirane (seed prikazan, deljiv `?seed=`), vreme, čas dneva, gostota
  prometa (brez / malo / veliko), brez časa. Brez lestvice in nagrad.

### Ghost
- Snemanje položajev (`ghost.js`): 20/s položaj vzdolž proge (z), bočni odmik (x), hitrost, nagib (zavijanje),
  veja razcepa. Kodiranje kompaktno (delta + kvantizacija), base64 ≤ 60.000 znakov; vzorec `games/krogla/ghost.js`.
- Prek `hub.saveGhost` / `hub.getGhosts` / `hub.getGhost` (glej `shared/README.md` → »Ghosti«); lestvica proge z
  `onRow` (klik → ghost tega igralca, `rowHint` 👻). Ključ ghosta = id proge ali `daily:<dan>`.
- Ghost se riše kot **prosojen avto** (≈ 50 %, brez trkov) z imenom nad njim, ko je pred tabo; za tabo ga kaže
  vzvratno ogledalce (majhen trak zgoraj: pike za ghoste za tabo) in razlika časa na kontrolni točki (»−1,24 s«).
- **Supabase:** `supabase/games/cesta.sql` — kopiraj `supabase/games/krogla.sql` in zamenjaj predpono (`cesta_ghosts`,
  `cesta_save_ghost`, preveri velikost in nemogoče čase: pod 60 % zlatega časa zavrni). Poženi kot migracijo prek
  Supabase MCP in preveri `get_advisors` (security + performance); če MCP ni na voljo, zapiši v `PROGRESS.md`, kaj mora
  uporabnik pognati.

### Napredek (online)
- Pravilo iz `CLAUDE.md`: rekordi, medalje, odklenjene proge, doseženi cilji Etapne poti, dnevni poskus in statistika
  (prevoženi km, prehitevanja) gredo prek `shared/progress.js` (`cloudSync`, vzorec `games/skoki/cloud.js` ali
  `games/motorist/cloud.js`) v `game_saves`; `localStorage` je le predpomnilnik. Lokalne so samo nastavitve (zvok,
  kakovost, kontrole, menjalnik).

### Izris (psevdo-3D, Canvas 2D)
- **Cesta:** segmenti z `world (x, y, z)` → projekcija s kamero za avtom; izris od kamere naprej z **odrezom
  (clip y)**, da klanci pravilno skrijejo cesto za vrhom. Ovinki s seštevanjem `dx` po segmentih (kopičenje
  ukrivljenosti). Izmenični trakovi (svetlo/temno) za občutek hitrosti, robniki (rdeče-beli), sredinske črte,
  bankina, trava/pesek/sneg. **Megla** (mešanje barve z oddaljenostjo), predori (strop in stene v segmentih, luči),
  mostovi (ograja, voda spodaj).
- **Ozadje:** 2–3 plasti paralakse (gore, hribi, morje, mesto ponoči), ki se zamikajo z ovinki in rahlo z višino.
- **Sprite-i ob cesti** (drevesa, kozolci, table, svetilke, skale, hiše, ograje) in promet: risani od zadaj naprej,
  odrezani s clip y, merilo iz projekcije. Trki z okrasom uporabljajo širino sprite-a iz podatkov, ne iz slike.
- **Igralčev avto:** pogled od zadaj, okvirji: naravnost / levo / desno (2 stopnji) / klanec gor / dol, svetlobe
  zavor, dim izpuha, iskre ob drgnjenju ograje, sledi pri drsenju, rahlo poskakovanje pri hitrosti.
- **Notranja ločljivost** nizka (npr. 480×270 ali po višini zaslona), povečana na zaslon; nastavitev **Kakovost**
  (Nizka: manj segmentov v razdalji, brez megle, manj sprite-ov; Visoka: več razdalje, sence, delci). Samodejna
  kakovost po FPS kot v Krogli. Nastavitev »Slikovne pike: ostre / gladke«.
- **Občutek hitrosti:** rahlo širjenje vidnega kota pri visoki hitrosti, tresenje pri makadamu, črte hitrosti ob
  robu nad 200 km/h (izklopljivo).
- HUD: hitrost (km/h), prestava in obrati, preostali čas (utripa pod 10 s), čas etape, razdalja do kontrolne točke,
  minimapa proge (črta z mojo piko in ghosti), etapa x/3. Ob kontrolni točki velik napis »+18 s«.

### Kontrole
- **Tipkovnica:** ↑/W plin, ↓/S zavora, ←/→ ali A/D zavijanje, (ročni menjalnik) Q/E ali Shift/Ctrl prestava,
  P/Esc pavza, R ponovni začetek (proga na čas).
- **Telefon:** **ležeče priporočeno** (`shared/landscape-mode.js`, vklopi ga `hub.init`; preveri, da ga ne pokvariš):
  levo dva velika gumba ← →, desno plin in zavora; nastavitev **samodejni plin** (plin je vedno, desno samo zavora) in
  **nagib telefona** (`deviceorientation`, dovoljenje na iOS ni cilj; umeritev »sredina« ob startu). V **portretu**
  igra deluje (višja slika, kontrole spodaj). `touch-action: none` na igralnem polju, večdotik (zavij + plin hkrati).
- Igralni plošček (Gamepad API) neobvezno, če je malo dela.
- Pavza ob `visibilitychange`.

### Avtopilot in `?debug=1`
- **Avtopilot** (`autopilot.js`): vozi po idealni črti (pogled naprej po segmentih), zavira pred ovinki, izogiba se
  prometu (menja pas). Uporablja se za preverjanje prog in generatorja v testih, za izračun časov medalj in kot
  `?demo=1` (privlačen demo na glavnem meniju v ozadju).
- **`?debug=1`:** drsniki (pospešek, največja hitrost, centrifugalna sila, oprijem po podlagi, kazen trka, gostota
  prometa, razdalja izrisa), prikaz segmentov in trkalnih širin, FPS, skok na kontrolno točko, neskončen čas.

### Grafika
- **Rezervna grafika (obvezna, iz kode):** cesta, teren in nebo so itak iz kode. Avti (igralec in promet) kot
  vektorski risani sprite-i od zadaj in spredaj (karoserija, okna, luči, kolesa) s Canvas potmi, zapečeni enkrat v
  atlas na `OffscreenCanvas`/canvas ob zagonu; drevesa, kozolci, table, svetilke, skale prav tako. Igra mora biti brez
  slikovnih datotek popolnoma igralna in spodobna.
- **Kenney asseti (CC0; pravilo v `CLAUDE.md` → »Prompti«):** psevdo-3D potrebuje sprite-e **od zadaj/spredaj**, ki
  jih Kenney nima kot 2D slike, ima pa 3D modele. Zato: **orodje za zapečenje** `games/cesta/tools/bake.html` (Three.js
  in `GLTFLoader` prek CDN s pripeto verzijo, **samo v orodju, ne v igri**) naloži izbrane GLB-je, jih izriše z
  ortografsko/perspektivno kamero pod nekaj koti (zadaj, zadaj-levo, zadaj-desno, spredaj) in izvozi PNG atlas +
  JSON (mere, sidrišče, trkalna širina) v `games/cesta/img/`. Atlas se commita; igra ga naloži, ob napaki ostane rezerva.
  - **Car Kit** ([kenney.nl/assets/car-kit](https://kenney.nl/assets/car-kit)) — osebni avti, kombi, tovornjak ipd. za
    igralca in promet. **Neobvezno, zip še ni prenesen**; kaj je v paketu, preveri v zipu, ne predpostavljaj.
  - **Nature Kit** (že v `D:/Git/Brainstorm/kenney/kenney_nature-kit.zip`) — drevesa, smreke, skale, grmi za okras ob
    cesti (zapečeni od spredaj). Neobvezno.
  - **Racing Kit** (že v `D:/Git/Brainstorm/kenney/kenney_racing-kit.zip`; ima GLB modele in izometrične/stranske PNG-je,
    izometrični pogled za to igro ni uporaben) — ograje, stožci, transparenti, zastavice za start in cilj, zapečeni iz
    GLB. Neobvezno.
  - **Impact Sounds**, **Interface Sounds**, **Music Jingles** (že v `kenney/`) — trki, meni, kontrolna točka, cilj,
    »zmanjkalo časa«. Neobvezno: brez njih WebAudio sinteza.
  V repo le zapečeni atlasi in uporabljeni OGG-ji (`games/cesta/img/`, `games/cesta/sounds/`), vir v `CREDITS.md`,
  zipov in GLB-jev ne (razen če orodje GLB-je potrebuje za ponovno zapečenje — tedaj le uporabljene, v `tools/models/`).
- **Grafika z AI (Codex; pravilo v `CLAUDE.md` → »Grafika z AI«):** `games/cesta/art/` — **ozadja prog** (plasti
  paralakse: daljna gora/obzorje + bližnji hribi za vsako od 6 prog; široko razmerje, npr. 3:1 ali 21:9, ponovljivo
  levo-desno — preveri, kaj Codex zmore, in po potrebi zrcali rob; nebo ostane iz kode zaradi dneva/noči) in
  **naslovna slika igre** v `games/hub/art/`. Slog: »retro arkadna slikarija poznih 80., ploske barvne ploskve z
  mehkimi prelivi, izmišljena slovenska pokrajina (Alpe, Kras, obala, vinogradi), brez besedila, brez avtomobilov,
  brez znanih stavb in logotipov«. Najprej skupina 2 prog za preverjanje sloga. Brez slike paralaksa iz kode
  (proceduralne silhuete gora, hribov, morja, mesta). Nastavitev »Ozadja: slike / klasična« (lokalna). Če Codex ni na
  voljo: stanje v `art/STATUS.md`, nadaljuj z rezervo.

### Zvok
- **Motor iz sinteze:** dva oscilatorja + šum, višina po obratih, menjava prestave (padec obratov), izpuh ob spustu
  plina; cviljenje gum pri drsenju (filtriran šum), veter z višino hitrosti, odmev v predoru (kratek delay), trk,
  makadam (prasketanje). Promet: Doppler pri prehitevanju (preprost premik višine). Glasba: kratka retro zanka na
  progo (sinteza; izbira postaj »radio« na meniju, izklopljivo). Drsnika glasba/efekti, utišanje.

### Meni
- Glavni meni z demo vožnjo v ozadju: Etapna pot, Proga na čas, Dnevna proga, Prosta vožnja, Nastavitve (kontrole,
  menjalnik, kakovost, zvok), lestvice (`ui.leaderboard`, izbira proge), **zemljevid Etapne poti** (drevo 6 etap z
  doseženimi cilji in najboljšim časom). Konec z `ui.results` (čas/točke, medalja, rekord, razlika do ghosta).

### Hub
- **Dosežki (vsaj 8, v `shared/achievements.js`):** `prva-etapa` (končaj Obalno cesto v Etapni poti), `cilj` (doseži
  cilj Etapne poti), `vsi-cilji` (vsi trije cilji), `zlato` (zlata medalja na progi), `vse-zlato` (zlato na vseh 6),
  `tesno-10` (10 tesnih prehitevanj v eni vožnji), `brez-praske` (etapa brez trka), `serpentine` (Cesta čez prelaz
  pod zlatim časom), `stara-cesta` (pelji po makadamski bližnjici), `dnevna-zlato` (zlato na dnevni progi), `200`
  (doseži 200 km/h).
- **XP:** 10 za vožnjo, +20 za cilj Etapne poti, +15 za novo medaljo, +30 za dnevno progo.
- **`hub.reportGame({ won, players: 1, score, daily })`** po vsaki vožnji, ki šteje (ne v prosti vožnji); `won` = cilj
  dosežen / medalja.
- `hub.reportEvent`: `cesta:etapa`, `cesta:cilj`, `cesta:medalja`, `cesta:zlato`, `cesta:tesno`, `cesta:km`.
- **Naloge** v `games.json` (z `from` = dan izvedbe): e »Prevozi etapo v Cesti čez prelaz«, m »V Cesti čez prelaz
  osvoji zlato medaljo«, m »Na dnevni progi Ceste čez prelaz dobi medaljo«, h »Doseži cilj Etapne poti«, w »Prevozi
  50 km v Cesti čez prelaz ta teden« (`cesta:km`), w »25 tesnih prehitevanj ta teden«.

### Moduli (predlog)
`balance.js`, `track.js` (graditelj segmentov, razcepi), `tracks/*.json`, `gen.js` (dnevna/generirana proga),
`validate.js`, `sim.js` (avto, podlage, trki, čas, kontrolne točke), `traffic.js`, `route.js` (drevo Etapne poti),
`score.js`, `ghost.js`, `autopilot.js`, `cloud.js`, `render/` (`road.js`, `sprites.js`, `background.js`, `car.js`,
`hud.js`, `atlas.js`), `art.js`, `input.js` (tipke, dotik, nagib), `audio.js`, `ui-game.js`, `game.js`,
`tools/bake.html`.

### Testi (`tests/cesta.js`, vključi v `tests/tests.js`)
- Projekcija (točka na razdalji, clip pri klancu), graditelj (gladki prehodi, skupna dolžina, razcep in združitev).
- Determinizem: isti seed + vnosi → isti `hash` po 10.000 korakih; promet enak pri vsaki vožnji.
- Fizika: centrifugalna sila, izven ceste, trk z okrasom in prometom (kazni), klanec in grbina, podlage.
- Odštevanje in podaljški, konec časa, točke (razdalja, preostali čas, množitelj prehitevanj), medalje.
- Drevo Etapne poti (vsaka veja vodi v veljavno etapo, 3 cilji); validator vseh JSON prog.
- Generator: 200 seedov — prevozno z avtopilotom, dolžina v mejah, brez prepovedanih kombinacij.
- Ghost: kodiranje/dekodiranje (napaka položaja v mejah), velikost pod mejo pri 3 min vožnje.
- Združevanje napredka (lokalno + oblak: boljši rekord zmaga, medalje se ne izgubijo).

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija za to igro: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja (tudi »Grafika z AI« in »Prompti« → Kenney).
2. `shared/README.md` — API (`hub`, `room`, `ui`, ghosti) s primeri.
3. `games/reakcija/` — referenčna igra; `games/motorist/` (proge v JSON, ghost, dnevna proga, bot, medalje,
   razcepi `forks.js`, `cloud.js`); `games/krogla/ghost.js` in `supabase/games/krogla.sql` (ghosti);
   `games/kolo/` (C64 slog, ghost prijatelja) za morebitne retro vzorce; `shared/landscape-mode.js`;
   `games/arkana/art/` (AI grafika z rezervo). Uporabi preizkušene vzorce, ne kopiraj iger.

### Tehnično
- Igra v `games/cesta/`, **brez build koraka**, ES moduli, relativne poti, besedila v slovenščini.
- `<body class="mg">`, `<link rel="stylesheet" href="../../shared/ui.css">` in `../../shared/cosmetics.css`, svoj CSS le za posebnosti igre.
- `import { hub, ui } from '../../shared/hub.js'`; `await hub.init({ gameId: 'cesta' })`; `ui.header({ title })`.
- Uporabi `shared/` za profil, XP (`hub.awardXp`), dosežke (`hub.unlock`), lestvice (`hub.submitScore`,
  `ui.leaderboard`), dnevni seed (`hub.dailySeed`, `hub.rng`), ghoste, konec igre (`ui.results`), `ui.toast`,
  `ui.modal`, `ui.countdown`.
- **Po vsaki odigrani igri pokliči `hub.reportGame({ won, players, score, daily })`**. Posebne dosežke za naloge
  sporoči s `hub.reportEvent('cesta:<ime>', vrednost)`; igra v `games.json` doda svoje predloge nalog (`quests`).
- Čisto logiko daj v ločene module brez DOM-a in dodaj teste v `tests/tests.js`.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni (tudi vsi obstoječi testi).
4. Ročno prevozi vseh 6 prog (proga na čas) in Etapno pot do vseh treh ciljev (z `?debug=1` neskončen čas je
   dovoljeno), vsaj eno bližnjico, konec časa, trk z okrasom in prometom; dnevno progo (prvi poskus in vadba z
   ghostom), prosto vožnjo z generirano progo; ghost svojega rekorda in drugega igralca (`?igralec=2`);
   `?debug=1`, `?demo=1`, `?offline=1`; napredek preživi osvežitev.
5. Izgled na **telefonu (812×375 ležeče in 375×812 portret)** in **namizju**: posnemi zaslone, sam jih preglej in
   popravi, kar je neurejeno. Kontrole na dotik z dvema prstoma hkrati. Izmeri FPS na Visoki in Nizki kakovosti
   (cilj 60 namizje, ≥ 45 telefon na Nizki) na najgostejši progi (Avtocesta ponoči s prometom).
6. V `games.json` dodaj vnos `cesta` kot **`live`** (opis, oznake, naloge; preveri, da test sheme uspe).
7. Posodobi `PROGRESS.md`, napiši `games/cesta/README.md` (kontrole, format proge, kako dodati progo, generator,
   ghost, zapečenje atlasov z `tools/bake.html`, `balance.js`, avtopilot), dodaj igro v korenski `README.md`, vire v
   `CREDITS.md` in **stanje prompta**: vrstica na vrhu → ✅ s commitom, vrstica v `prompts/README.md` (in seznam
   »Kaj lahko poženem zdaj«: 90 ven, 91 noter), oznaka pri točki 80 v `PREDLOGI-IGER.md`.
8. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

### Na koncu: posodobi naslednji prompt
V `prompts/91-cesta-kariera-dirka.md` dopiši razdelek **»Spoznanja iz 1. dela«**: dejanska imena modulov in
funkcij (zanka vožnje, kako začeti vožnjo z dano progo in načinom, risanje tujega avta/ghosta, oblika ghosta), format
proge in generatorja, uglašene številke v `balance.js`, izmerjena zmogljivost, katere Kenney/AI slike so v igri, kaj
ni bilo narejeno (to gre v 91 kot prva naloga).

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati, kaj (če kaj) moram narediti v Supabaseu, katere
AI slike in Kenney atlasi so narejeni in kateri manjkajo, kaj ni bilo preverjeno.
