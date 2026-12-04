# Prompt za AI agenta: Grajske kleti — raycaster iz prve osebe, solo Pobeg iz kleti (nova igra, 1. del)

> **Stanje:** ⬜ čaka — predpogoj 01 ✅ (56 ✅ priporočen: posnetek vnosov, retro meni, napredek online); naslednji del:
> prompt 66

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/65-kleti.md in ga v celoti izvedi.«**
>
> Ozadje: točka 76 v `PREDLOGI-IGER.md`. Vnos `kleti` v `games.json` je zdaj `soon`.
> **Navdih je igralni občutek zgodnjih raycaster iger iz prve osebe (Wolfenstein 3D, 1992):** hiter, gladek tek po
> labirintu pravokotnih hodnikov na mreži, stene enake višine, enobarvna tla in strop, vrata, ki se zamaknejo v steno,
> **skrivni prehodi** (stena, ki se ob pritisku odmakne), ključi za zaklenjena vrata, zakladi v kotih, dvigalo/izhod
> na koncu nadstropja, zemljevid nadstropja po koncu s statistiko (zakladi, skrivnosti, čas, par čas). Ta občutek
> (hitrost, odzivnost, »še ena skrivnost«) naj bo **čim bližje originalu**.
> **Vse ostalo je naše in brez nasilja:** ni orožja, krvi, vojakov, simbolov, zgodovinskega okolja, obraza v HUD-u,
> postavitve nivojev, tekstur, zvokov ali glasbe originala. Junak meče **snežne kepe**, nasprotniki so **živi
> snežaki**, ki ob zadetkih razpadejo v kup snega. Nobenega nadstropja ne preriši po originalu.

---

## Igra

- **Ime:** Grajske kleti
- **id / mapa:** `kleti` → `games/kleti/`
- **Kratek opis:** »Kleti pod gradom so polne skrivnih prehodov, ključev in nagajivih snežakov. Najdi izhod — hitreje
  od prijateljev.«
- **Način (1. del):** `single` · **Igralci:** 1 · **Oznake:** `akcija`, `retro`, `daily`
  (2. del, prompt 66, doda realtime do 10 igralcev in posodobi `games.json`).
- **Rezultat:** **čas** pobega iz nadstropja / dnevne kleti (manj je bolje, `asc`, `ms`). Zakladi in skrivnosti so
  ločena statistika (dosežki, kovanci, »100 %«), ne kvarijo časovne lestvice.

### Zgodba in svet (naše)
- Zimska noč na gradu **Ledenik**. Dvorni čarovnik je pred pustom po nesreči oživil snežake s **kepo večnega mraza**;
  snežaki so se zatekli v grajske kleti, jih zaklenili in nadstropja zasipali s snegom. Grajska kuharica Mira je
  ostala spodaj.
- Junak **Tine**, kuharjev vajenec (izmišljen; v HUD-u se vidita samo njegovi rokavici z volnenimi palčniki in pletena
  kapa na ikoni življenj), se spusti v klet, pobira ključe in zaklade (izgubljeno grajsko srebro, kolači, svečniki) in
  išče **dvižno košaro** (naš izhod: lesena košara na vrvi, ki pelje nadstropje višje).
- 1. del ima **6 nadstropij** kampanje (od najglobljega **Ledenega vodnjaka** do **Vinske kleti** pod kuhinjo) in
  na koncu Miro, ki čaka pri košari. Kratek napis med nadstropji (»NADSTROPJE −4 · SHRAMBA«), 1–2 vrstici zgodbe.

### Gibanje in občutek (jedro igre)
- **Zvezno gibanje** po mreži (ne korak po ploščici): hoja, **tek** (Shift ali dvojni dotik ploščka), stransko
  gibanje (A/D ali Alt+←/→ kot v starih igrah), obračanje s tipkami in z **miško (pointer lock)**. Brez skakanja,
  brez gledanja gor/dol (kot original) — neobvezno rahel »bob« kamere pri hoji (izklopljiv).
- **Drsenje ob stenah** (ko greš poševno v steno, drsiš ob njej, ne obtičiš), polmer igralca ~0,25 ploščice.
- Vse vrednosti (hitrosti, pospešek, trenje, hitrost obračanja, občutljivost miške) v `balance.js`; občutljivost
  in obrnjena os sta nastavitvi (lokalno).
- **Uporabi** (Space/E, na telefonu gumb ODPRI): vrata, skrivni prehodi, stikala, košara. Deluje na ploščico pred
  igralcem (žarek dolžine ~1 ploščica).

### Elementi nadstropja (podatki v `tiles.js`)
| Element | Vedenje |
|---|---|
| **Stena** | polna ploščica z eno teksturo (stran vzhod/zahod rahlo temnejša kot sever/jug, kot v žanru) |
| **Vrata** | tanka stena na sredini ploščice; ob uporabi se **odmaknejo vstran** (~0,5 s), čez ~5 s se zaprejo, če ni nikogar pod njimi |
| **Zaklenjena vrata** | srebrna / zlata; odpre jih ustrezen ključ (ostane v HUD-u) |
| **Skrivni prehod** | stena, ki je videti kot ostale (subtilen namig: razpoka, drugačen omet, prepih snega); ob uporabi se **odmakne za 2 ploščici** in ostane tam; štejejo se v statistiko |
| **Ključ** | srebrn, zlat (sprite, pobere se ob dotiku) |
| **Zaklad** | srebrnina, kolač, svečnik, skrinjica (različne vrednosti); štejejo v »zakladi %« |
| **Kepe** | kup snega (+kepe) in **ledeno vedro** (+veliko kep); omejitev nošenja v `balance.js` |
| **Toplota** (zdravje) | **čaj** (+toplote), **topla juha** (več), **odeja** (polna toplota) |
| **Ovire / okras** | soha, sod, steber, prazna miza, sveča (nekatere neprehodne, nekatere ne — v podatkih) |
| **Dvižna košara** | izhod nadstropja; uporaba = konec nadstropja |
| **Ledena ploskev** (naše) | tla: zmanjšano trenje (drsiš), vidna kot svetlejša tla na minimapi |
| **Snežni zamet** (naše) | upočasni (0,5×), dokler ga ne razbiješ s kepo ali preideš |

### Snežaki (nasprotniki, ne ljudje)
- **Snežek** (mali, počasen, meče redko, 1 zadetek), **Snežak** (srednji, 2 zadetka, meče v serijah),
  **Ledeni čuvaj** (velik, 4 zadetki, počasne težke kepe, ki odrinejo), na nadstropju 6 **Mrazomir** (šef: velik
  snežak s kotlom, 3 faze, meče pahljače kep, pokliče Snežke; po porazu se stopi v lužo in pusti zlati ključ).
- Stanja AI: **stoji / patrulja** (pot iz podatkov) → **opazi** (vidno polje + žarek po mreži, tudi hrup kep in
  odprtih vrat v istem »prostoru«) → **lovi** (BFS/A* po mreži, odpira navadna vrata) → **meče** (ko vidi igralca,
  z zamikom in opozorilom: snežak dvigne roko) → **zadet** (kratek pretres) → **razpade** (kup snega, ostane na tleh).
  Odločitve iz `hub.rng(seed nadstropja)` → deterministično.
- **Zadetek igralca:** −toplota (zaslon na robovih zamrzne z ivjem), pri 0 toplote **zamrzneš**: ponovni začetek
  nadstropja (življenja: 3 na začetku kampanje, +1 pri vsakih N točkah zakladov; brez življenj = konec kampanje).
- **Poštenost:** snežak ne meče, če ga igralec ne bi mogel videti (ista vidnost obojestransko), kepe so vidni
  izstrelki (ne hitscan) in se jim da izogniti; napad vedno najavi animacija ≥ 0,35 s.

### Načini
- **Kampanja »Pobeg iz kleti«:** 6 ročno narejenih nadstropij (`levels/01-vodnjak.js` …), vsako 2–5 min pri dobri
  igri. Lestvica po nadstropju (čas, `asc`) in za celo kampanjo (vsota časov, samo neprekinjen tek). Po nadstropju
  **zaslon statistike** (naš videz): čas / par čas, zakladi %, skrivnosti %, snežaki %, in 100 % značka.
  Shranjevanje ob začetku nadstropja (nadstropje, življenja, toplota, kepe, rezultat).
- **Dnevna klet** (`hub.dailySeed('kleti')`): **generirano nadstropje** iz seeda (enako za vse), en dan = ena klet,
  neomejeno poskusov, lestvica dneva (čas). Po prvem poskusu se pokaže **par čas** (iz rešitve generatorja).
  Ponedeljek manjša, nedelja večja klet (velikost iz dneva v tednu, zapiši tabelo).
- **Prosta klet:** generator z nastavitvami (velikost, gostota snežakov, ključi da/ne, skrivnosti, seme) in
  **deljenje s semenom** (`?seed=…&size=…`). Brez lestvice, za vadbo.
- **Ghost:** v kampanji in dnevni kleti lahko vklopiš **ghosta** svojega najboljšega teka (prosojen Tine s kapo, risan
  kot sprite) in na minimapi njegovo pot. Ghosti prijateljev prek `hub` ghost API, če je preprosto (sicer v 66).
- **Napredek online** (pravilo v `CLAUDE.md`): kampanja (shranjeno nadstropje in stanje), odklenjena nadstropja,
  najboljši časi, najdene skrivnosti po nadstropju (za 100 %), posnetki najboljših tekov → `shared/progress.js`
  (`cloudSync`, vzorec `games/svetisce/cloud.js`). Lokalno samo nastavitve (zvok, miška, kakovost, kontrole).

### Tehnika
- **Logika ločena od izrisa.** `sim.js`: `simInit({ level, seed, lives, warmth, snowballs, god }) → s`,
  `simStep(s, input)` (fiksen korak **60 Hz**; `input` = { fwd, strafe, turn (zvezno, miška), run, use, throw }),
  `s.events` (korak, vrata, skrivnost, ključ, zaklad, met, zadetek, razpad snežaka, zamrznitev, izhod) za zvok in
  statistiko, `s.phase` (`play/frozen/exit`). Brez DOM-a in `Math.random` → testi v Node. Izris stanje samo bere.
  **Zasnuj za 2. del:** stanje igralca in izstrelkov naj bo serializabilno (prenos hosta), igralcev je lahko več
  (seznam, ne singleton), sprite-i so splošen seznam.
- **Raycaster (`raycast.js`):** DDA po mreži, **en žarek na stolpec** notranje ločljivosti **320×200** (nastavitev
  kakovosti: 160×100 / 320×200 / 480×300), korekcija »ribjega očesa«, vrata kot zamaknjena tanka stena, skrivni
  prehodi med premikom. Izris v `ImageData` (`Uint32Array`), nato `drawImage` v velik canvas z
  `image-rendering: pixelated`. Tla in strop enobarvna (kot original); na kakovosti »Visoka« neobvezno
  **teksturirana tla** in senčenje z razdaljo (megla/tema kleti).
- **Sprite-i:** billboard sprite-i (snežaki, predmeti, kepe, ghost) sortirani po razdalji, risani po stolpcih z
  **z-bufferjem** iz žarkov; snežaki imajo 8 smeri pogleda ali vsaj 4 (izberi in zapiši) in animacije (hoja, met,
  zadet, razpad).
- **Teksture in sprite-i so naši in nastanejo v kodi** (`textures.js`): 64×64 proceduralno generirane (kamnit zid s
  fugami, opeka, les, zaledeneli kamen, vrata z okovjem, zaklenjena vrata s srebrnim/zlatim ključavnico, polica s
  sodi, zastava gradu Ledenik — naš grb: snežinka na modrem), narisane enkrat v offscreen canvas ob nalaganju.
  Omejena paleta (~32 barv), hladna modro-siva z toplimi lučmi sveč. Na `?debug=1` galerija tekstur.
- **Format nadstropja** (zapiši v README; generator in 2. del pišeta isti format):
  `{ id, name, theme, w, h, grid: [kode ploščic], doors: [...], secrets: [...], things: [{ type, x, y, dir, path? }],
  start: { x, y, dir }, exit, par }` (največ 64×64). Validator `validateLevel(L)` → seznam napak: obod je zaprt,
  start in izhod obstajata, **izhod je dosegljiv** z iskanjem po grafu (stanja: položaj × pobrani ključi; skrivni
  prehodi niso nikoli obvezni), vsak ključ dosegljiv pred svojimi vrati, skrivni prehod ima prostor za premik.
- **Generator (`gen.js`):** iz seeda (`hub.rng`) — prostori in hodniki (BSP ali »sobe + MST«), vrata med prostori,
  1–2 zaklenjena sektorja s ključem pred njimi (graf ključev), 2–5 skrivnih sob z zakladi, snežaki po prostorih
  (gostota iz nastavitev), predmeti, izhod najdlje od starta. Vedno gre skozi `validateLevel`; če ne uspe, ponovi z
  naslednjim podsemenom (deterministično). **Par čas** iz najkrajše poti (BFS) × faktor (kalibriraj in zapiši).
- **Rešitve:** za vsako ročno nadstropje **pot rešitve** (zaporedje točk na mreži + »uporabi« + »meči«), ki jo
  testi poženejo kot bota v simulaciji (z nesmrtnostjo in brez nje, kjer gre) — dokaz rešljivosti in osnova par časa.
  Isti bot rabi `?demo=1`.
- **Posnetek vnosov** (vzorec `games/svetisce/replay.js`, zvezni `turn` kvantiziran na korak): tek je določen z
  nadstropjem, seedom in vnosi; ghost se predvaja iz posnetka; `?replay=<koda>` predvaja posnetek. Test: posnetek →
  enak rezultat.
- **Minimapa / zemljevid** (Tab ali M, na telefonu gumb): odkrite ploščice (»fog of war«), ključi, izhod, ko si ga
  videl; skrivnosti se ne izdajo. Zaslon statistike na koncu prikaže zemljevid celega nadstropja.
- **HUD (naš):** spodnji trak v slogu leseno-kovinske plošče: nadstropje, čas, toplota (termometer), kepe, ključi,
  življenja (kape), zakladi %. Rokavica z odbijanjem na sredini spodaj (animacija meta). Ne posnemaj postavitve ali
  obraza originalnega HUD-a.
- **Zvok:** WebAudio, sintetiziran (bližje AdLib slogu, lastne melodije): naslovna tema, tema kleti (tiha, napeta,
  izklopljiva), koraki (kamen, led, sneg), vrata (drsenje, zapah), skrivnost (»hrst« kamna + kratka fanfara), ključ,
  zaklad, met in zadetek kepe, snežak opazi (»hmpf!«), razpad, zamrznitev, izhod. **Ne posnemaj melodij ali zvokov
  nobene obstoječe igre.** Prostorski zvok: glasnost in panorama iz razdalje/smeri (preprosto).
- **Kontrole:** **WASD + miška** (pointer lock, klik = met, desni klik / E = uporabi), **puščice** (obračanje) +
  Alt (strafe), Shift = tek, Space = uporabi, Ctrl = met (stari slog), Tab/M = zemljevid, P/Esc = premor.
  **Telefon:** levo navidezni plošček (hoja + strafe), desno **vlečenje po zaslonu = obračanje** (občutljivost
  nastavljiva) ali drugi plošček (nastavitev), gumba **MEČI** in **ODPRI**, min. 64 px, `touch-action: none`.
  Pokrajinsko priporočeno, portret (375×812) mora delovati. Neobvezno: igralni plošček (Gamepad API).
- **Zmogljivost:** brez alokacij v zanki, 60 fps pri 320×200 na srednjem telefonu (izmeri in zapiši); samodejno
  zniža kakovost, če fps pade pod 45. Skrit zavihek = premor (čas stoji).
- **Stran `?debug=1`:** izbira nadstropja, seme generatorja, minimapa z vsemi ploščicami in potjo bota, teleport s
  klikom na minimapo, nesmrtnost, noclip, ločljivost, števec fps in ms za raycast/sprite-e, AI stanje snežakov,
  galerija tekstur.

### Šest nadstropij kampanje (načrtuj sam, ne po originalu)
Vsako naj ima jasno zamisel, vsaj 2 skrivnosti (ena lahka, ena težka) in eno »aha« mesto.
1. **Ledeni vodnjak** (−6) — uvod: hoja, vrata, prvi skrivni prehod (z očitnim namigom), prvi Snežek, kepe, izhod.
2. **Shramba** — police s sodi (labirint iz ovir), srebrni ključ, ledena ploskev.
3. **Stražnica** — dolgi hodniki, Snežaki v patruljah, zlati ključ za dvema zaklenjenima sektorjema.
4. **Zamrznjena kapela** — simetrična postavitev, skrivni prehod, ki vodi do bližnjice, zameti.
5. **Labirint sodov** — namerno zmeden (podobni prostori), minimapa je nujna, Ledeni čuvaji.
6. **Vinska klet** — šef **Mrazomir** v veliki dvorani s stebri, nato košara do Mire (konec kampanje, kratek napis).

### Postavitev zaslona
- **Namizje:** pogled čez sredino v največjem merilu, ki ohrani razmerje; HUD trak spodaj; klik v pogled zaklene
  miško (namig »klikni za igranje«, Esc sprosti).
- **Telefon pokrajinsko:** pogled čez cel zaslon, kontrole prosojno ob straneh, HUD tanek zgoraj.
  **Portret (375×812):** pogled zgoraj (16:10), pod njim HUD in kontrole.
- Meni v slogu igre (padajoči sneg, grb Ledenika): Kampanja (Nadaljuj / Nova), Dnevna klet, Prosta klet, Lestvice
  (`ui.leaderboard`; zavihki kampanja / nadstropje / dnevna), Kontrole, Nastavitve. Konec z `ui.results`.

### Hub
- **Dosežki (vsaj 8):** `prvi-pobeg` (končaj 1. nadstropje), `iskalec-skrivnosti` (najdi 10 skrivnosti), `vse-skrivnosti`
  (100 % skrivnosti v enem nadstropju), `zakladnik` (100 % zakladov v nadstropju), `mrazomir` (premagaj šefa),
  `pod-parom` (nadstropje pod par časom), `brez-mraza` (nadstropje brez izgube toplote), `dnevna-7` (7 dnevnih
  kleti zapored). Imena in pogoje lahko izboljšaš, zapiši jih v README igre. Ključi brez šumnikov.
- **XP (`hub.awardXp`):** 10 za odigrano nadstropje/dnevno klet, +15 za vsak pobeg, +10 za 100 % skrivnosti,
  +40 za konec kampanje.
- **`hub.reportGame({ won, players: 1, score, daily })`** po vsakem koncu nadstropja ali dnevne kleti (pobeg,
  zamrznitev brez življenj, izhod v meni po vsaj 30 s igre); `won` = pobeg; `score` = čas v s (ali 0);
  `daily: true` za dnevno klet.
- `hub.reportEvent`: `kleti:escape`, `kleti:secret`, `kleti:treasure` (vrednost), `kleti:snowman`, `kleti:par`
  (pobeg pod parom), `kleti:daily`.
- **Naloge** v `games.json`: e »Pobegni iz enega nadstropja Grajskih kleti«, m »Najdi 3 skrivne prehode«,
  h »Pobegni iz dnevne kleti pod par časom«, w »Odigraj 5 dnevnih kleti ta teden«.

### Kenney asseti
**Kenney: ne za grafiko**, ker so stene, vrata in snežaki risani v kodi (64×64 teksture in sprite-i v omejeni
paleti, enoten slog), 3D paketi (npr. Castle Kit) pa za raycaster niso uporabni. **Neobvezno za zvok:**
[Impact Sounds](https://kenney.nl/assets/impact-sounds) (koraki, zadetki kep, vrata) in
[Interface Sounds](https://kenney.nl/assets/interface-sounds) (meni) — oba zipa sta že v `D:/Git/Brainstorm/kenney/`;
brez njiju sintetizirani zvoki. V repo samo uporabljene datoteke + vir v `CREDITS.md`. Novih zipov ni treba prenesti.

### Moduli (predlog)
`balance.js`, `tiles.js`, `level.js` (format, nalaganje, `validateLevel`), `levels/01-vodnjak.js`–`06-vinska-klet.js`,
`gen.js` (generator), `solutions/*.js` + `bot.js`, `sim.js`, `player.js` (gibanje, trki z drsenjem), `doors.js`
(vrata, skrivni prehodi), `ai.js` (snežaki, iskanje poti), `projectiles.js` (kepe), `raycast.js`, `sprites.js`,
`textures.js`, `draw.js`, `hud.js`, `minimap.js`, `audio.js`, `input.js` (tipke, miška, dotik), `replay.js`,
`ghost.js`, `cloud.js`, `ui-game.js` (meni, statistika, konec), `game.js` (vstop).

### Testi (`tests/kleti.js`, vključi v `tests/tests.js`)
- Determinizem: isto nadstropje + seme + vnosi → isti hash stanja (vsa nadstropja, dnevna klet).
- Gibanje: drsenje ob steni (poševen premik ne obtiči), polmer trka, tek, ledena ploskev, zamet.
- DDA: znane razdalje do sten na testni mreži (pravokotno, poševno, vogali), vrata na polovici ploščice, odmaknjen
  skrivni prehod; korekcija ribjega očesa.
- Vrata in skrivnosti: odpiranje/zapiranje (ne zapre se na igralcu), ključi, skrivni prehod se ustavi po 2 ploščicah
  ali ob oviri, statistika skrivnosti.
- AI: vidnost je obojestranska, iskanje poti skozi vrata, najava meta, determinizem s seedom.
- `validateLevel` za vseh 6 nadstropij in 200 semen generatorja (vsa veljavna, izhod dosegljiv, ključi pred vrati),
  namerno pokvarjeno nadstropje → pričakovane napake. Generator: isto seme → ista klet.
- Rešitve: bot konča vseh 6 nadstropij; par časi zapisani.
- Posnetek: snemanje → predvajanje da enak rezultat; ghost sledi istemu teku.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija za to igro: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja.
2. `shared/README.md` — API (`hub`, `room`, `ui`) s primeri; `shared/progress.js`; razdelek »Ghosti«.
3. `games/svetisce/` in njen `README.md` — posnetek vnosov, bot, retro meni, CRT, napredek online (najbližji vzor);
   `games/kolo/`, `games/patrulja/`, `games/pescena-ura/`, če že obstajajo (pisava, zvok — uporabi, kar paše).
4. `games/reakcija/` — referenčna igra; `games/krogla/` ali `games/motorist/` — ghost.

### Tehnično
- Igra v `games/kleti/`, **brez build koraka**, ES moduli, relativne poti, besedila v slovenščini.
- `<body class="mg">`, `<link rel="stylesheet" href="../../shared/ui.css">` in `../../shared/cosmetics.css`, svoj CSS le za posebnosti igre.
- `import { hub, ui } from '../../shared/hub.js'`; `await hub.init({ gameId: 'kleti', scoreOrder: 'asc' })`;
  `ui.header({ title })`.
- Uporabi `shared/` za profil, XP (`hub.awardXp`), dosežke (`hub.unlock`), lestvice (`hub.submitScore`,
  `ui.leaderboard`), dnevni seed (`hub.dailySeed`, `hub.rng`), konec igre (`ui.results`), `ui.toast`, `ui.modal`,
  `ui.countdown`.
- **Po vsaki odigrani igri pokliči `hub.reportGame({ won, players, score, daily })`** (kovanci, niz dni, dnevne
  naloge). Posebne dosežke za naloge sporoči s `hub.reportEvent('kleti:<ime>', vrednost)`; igra v `games.json` doda
  svoje predloge nalog (`quests`). Igralce prikazuj z `ui.who(p)` / `ui.avatar(p)`.
- Lastne tabele v tem delu niso potrebne (napredek in posnetki v `game_saves`, lestvice in ghosti prek huba). Če jih
  vseeno rabiš: `supabase/games/kleti.sql` (idempotentno, RLS vklopljen, predpona `kleti_`). Če imaš Supabase MCP
  orodja, ga poženi kot migracijo in preveri `get_advisors` (security + performance); sicer napiši v `PROGRESS.md`,
  kaj mora uporabnik pognati.
- Čisto logiko daj v ločene module brez DOM-a in dodaj teste v `tests/tests.js`.
- Telefon (portret 375 px in pokrajinsko) in namizje.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni (tudi vsi obstoječi testi).
4. Ročno odigraj vsaj 1. nadstropje in eno dnevno klet do konca (brez debug načina) in preveri, da se gibanje
   **čuti** hitro in gladko (miška, drsenje ob stenah, vrata, skrivni prehod) — zapiši, kaj si po igranju popravil v
   `balance.js`. Z `?debug=1` in `?demo=1` preveri vseh 6 nadstropij, šefa, vse vrste snežakov, ključe, zamrznitev,
   Nadaljuj, prosto klet s semenom, ghosta; preveri `?offline=1` in `?replay=`. Izmeri fps (namizje, telefon v
   emulaciji) in ga zapiši.
5. Izgled na **telefonu (375×812 portret in 812×375 pokrajinsko)** in **namizju**: posnemi zaslone, sam jih
   preglej in popravi, kar je neurejeno. Preveri, da so kontrole dosegljive s palci in da prsti ne zakrivajo pogleda.
6. V `games.json` spremeni vnos `kleti` iz `soon` v **`live`** (opis, oznake, `scoreOrder`, `scoreUnit`, naloge;
   preveri, da test sheme uspe).
7. Posodobi `PROGRESS.md`, napiši `games/kleti/README.md` (kontrole, elementi nadstropja, snežaki, format nadstropja,
   generator in validator, rešitve in bot, posnetek in ghost, `balance.js`), posodobi korenski `README.md` in
   **stanje prompta**: vrstica na vrhu → ✅ s commitom, vrstica v `prompts/README.md` (in seznam »Kaj lahko poženem
   zdaj«: odstrani 65, dodaj 66), oznaka pri točki 76 v `PREDLOGI-IGER.md`.
8. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

### Na koncu: posodobi naslednji prompt
**`prompts/66-kleti-kepanje.md`** je že napisan. Dopolni ga s spoznanji iz tega dela (razdelek »Spoznanja iz 1. dela«
na vrhu): dejanska imena modulov in funkcij, format nadstropja, generator in validator, oblika `input` in stanja
igralca (velikost serializiranega stanja), format posnetka, izmerjen fps, kaj ni bilo narejeno ali je bilo spremenjeno.
Popravi stolpec »Predpogoj« v kazalu (65 ✅).

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati, kaj (če kaj) moram narediti v Supabaseu,
kaj ni bilo preverjeno in kaj si dopolnil v promptu 66.
