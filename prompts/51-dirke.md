# Prompt za AI agenta: Avtomobilčki (1. del: vožnja RC avtomobilčka, dnevna soba, časovni krogi, ghost)

> **Stanje:** ⬜ čaka — predpogoj 01 ✅ (priporočeno 05 ✅ zaradi rendererja Krogle)

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/51-dirke.md in ga v celoti izvedi.«**
>
> Ozadje: `PREDLOGI-IGER.md` → »10. Top-down dirke (do 8 igralcev)«: mikro avtomobilčki po hiši, powerupi, ghosti.
> Ideja je zrasla v **3D dirke avtomobilčkov na daljinca**, ki dirkajo po stanovanju (kamera za avtom, ne od zgoraj).
> V `games.json` že obstaja vnos `dirke` (status `soon`, ime in opis sta že usklajena s tem promptom); ta prompt doda
> `scoreOrder`, naloge in ga preklopi v `live`. Id in mapa ostaneta **`dirke`** → `games/dirke/`.
>
> Ta igra **uvaža dele rendererja Hrčkove krogle** (`games/krogla/render/*`: nebo/okolje, teksture, materiali,
> post-processing, samodejna kakovost) in **vzorec ghostov** (`games/krogla/ghost.js`). Krogla mora ostati popolnoma
> enaka: njeni testi ostanejo zeleni brez sprememb pričakovanih vrednosti.
>
> **Obseg tega prompta je singleplayer** (občutek vožnje, prve proge, časovni krogi, ghost, napredek online).
> Boti, powerupi, kariera z nadgradnjami in več sob so `52-dirke-kariera.md`, dirka v živo, urejevalnik prog in trgovina
> pa `53-dirke-v-zivo.md` (oba sta že napisana). Na koncu ju **posodobi** z dejanskimi spoznanji (zadnji razdelek).

---

## Igra

- **Ime:** Avtomobilčki
- **id / mapa:** `dirke` → `games/dirke/` (vnos v `games.json` že obstaja; posodobi ga)
- **Kratek opis (za kartico, do 160 znakov):** »Avtomobilčki na daljinca dirkajo po stanovanju: čez preprogo, pod mizo,
  po kuhinjskem pultu. Skoki, drift in powerupi.«
- **Način:** `single` (od prompta 53 `realtime`) · **Število igralcev:** 1 (do 8 v promptu 53) · **Oznake:** `akcija`, `dirka`, `party` (od 53)
- **Ikona / barva:** 🏎️ · `#4de1ff` (ali boljša, če se tepe z drugimi karticami)
- **Rezultat:** čas dirke (3 krogi) v ms. **Manj je bolje** (`scoreOrder: 'asc'`, prikaz kot čas). Ločeno se hrani
  najboljši krog.

Igra je naša: ime, imena avtomobilčkov, proge in powerupi so lastni, **ne kopija nobene obstoječe RC dirkaške
igre** (brez znanih imen, avtomobilov, prog, powerupov z enakimi imeni ali videza). Žanr (majhni RC avtomobilčki v
velikem človeškem svetu) je splošen; vsebina je izvirna, slovensko obarvana (domača dnevna soba, kuhinja, klet, vrt).
**3D modeli in zvočni vzorci so lahko CC0 iz [Kenney.nl](https://kenney.nl/assets)** (glej »Grafika 3D« in »Zvok«);
vse ostalo je lastno.

### Jedro: občutek vožnje (najpomembnejše)
RC avtomobilček je **lahek, hiter, poskočen in malo nor**: hitro pospeši, se ob trku odbije, v zraku se vrti, po
pristanku malo poskakuje, na gladkih tleh drsi. Ni simulator, ni pa niti »vožnja po tirih«.

- **Model vozila (lasten, brez fizikalne knjižnice — priporočeno):** togo telo (položaj, hitrost, orientacija kot
  kvaternion, kotna hitrost, tenzor vztrajnosti škatle) + **4 kolesa z žarkom** (raycast vzmetenje):
  - za vsako kolo žarek navzdol iz pritrdišča; stisk vzmeti → sila `k·x + c·v` vzdolž normale tal (z omejitvijo hoda);
  - **oprijem** ločeno vzdolžno (pogon/zavora, z drsenjem pri polnem plinu z mesta) in prečno (prečna hitrost kolesa
    × koeficient, omejen s krogom trenja: `sqrt(Fx²+Fy²) ≤ μ·N`) — iz tega pride drift, ko prečna sila preseže mejo;
  - pogon 4×4 ali zadnji (odloči po občutku, lahko lastnost avtomobilčka v 52), največja hitrost z uporom zraka,
    vzvratna vožnja, ročna zavora (zmanjša zadnji prečni oprijem → drift);
  - **v zraku** malo nadzora: krmilo vrti okoli navpične osi, plin/zavora nagibata naprej/nazaj (kot pri pravem RC, kjer
    vrtenje koles vrti avto) — za pristanek na kolesih;
  - **prevrnitev:** če avto stoji na strehi/boku > 1 s, se **sam postavi nazaj** (kratka animacija skoka), ali takoj s tipko
    »postavi« (`R`). Brez kazni, le izgubljen čas.
- **Trki:** avto = škatla (ali 2–3 krogle za preprostost) proti statični geometriji proge (trikotniki ali preproste
  oblike: škatle, valji, klančine). Odboj z restitucijo ~0,3 in trenjem, ne zatakne se v kote (izriv po normali).
  Razširljivo za trk avto–avto v promptu 52 (krogla–krogla je dovolj).
- **Površine** (lastnost dela proge): parket (gladko, drsi), preproga (počasneje, dober oprijem), ploščice (zelo gladko),
  lesena deska/klančina, trava/zemlja na vrtu (prah, poskakovanje), voda/luža (upočasni, brizga). Vsaka ima `mu`, `drag`,
  `bump` (naključen tresljaj iz seeda, determinističen).
- **Fiksen korak 120 Hz** (akumulator, največ ~8 korakov na sličico, pri večjem zaostanku upočasni, ne preskakuj).
  Vhod se vzorči na korak. Isti vnosi → isti izid (le JS aritmetika, brez `Math.random` v fiziki — `hub.rng` / seed).
- **Fizika brez DOM-a** (`physics.js`, `car.js`), da teče v Node za teste in orodje za preverjanje prog.
- **Stran z drsniki `?debug=1`** (po vzoru `games/skoki/debug.js`): masa, moč motorja, najv. hitrost, zavora, trdota in
  dušenje vzmeti, hod vzmeti, oprijem vzdolžno/prečno, krog trenja, ročna zavora, krmilni kot glede na hitrost,
  nadzor v zraku, gravitacija, restitucija, kamera (razdalja, višina, FOV, zamik). Shrani/naloži v `localStorage`
  (velja **le** z `?debug=1`), izvoz JSON za vpis v `config.js`. Brez `?debug=1` igra **vedno** uporablja `config.js`.
  Diagnostika: hitrost, stisk vsake vzmeti, kontakt in drsenje vsakega kolesa, kot drifta.
- **Testna proga »Poligon«** (`?track=poligon`, v meniju pod »Razvoj« z `?debug=1`): ravnina s parketom in preprogo,
  slalom, klančine 15°/30°, skakalnica z doskočiščem, valovita podlaga, stopnica 2 cm in 5 cm (v merilu avta), ozek
  most, krožni ovinek za drift, stena za trke. Najprej uglasi na njej, šele potem delaj proge. Končne vrednosti in kaj
  si spreminjal zapiši v `PROGRESS.md`.
- **Merilo občutka** (preveri sam in zapiši): z mesta do najvišje hitrosti v ~1,5 s; na parketu se z ročno zavoro da
  zdriftati ovinek 90° in ujeti avto; na preprogi drift skoraj ni možen; skok s skakalnice ima let ~1 s in pristanek s
  poskokom, ne s prevrnitvijo; trk v steno pri polni hitrosti avto odbije, ne zatakne; pri nizki hitrosti je krmiljenje
  ostro, pri visoki mehkejše (krmilni kot pada s hitrostjo).

### Merilo sveta in proge
- Avto je ~**0,3 m** dolg (merilo RC 1:10–1:16). Svet je v metrih in v **človeškem merilu**: miza 0,75 m visoka,
  stol 0,45 m, kavč, knjige kot klančine, igrače, preproga, kabli kot ovire, odprta vrata v naslednji prostor.
  Hitrost avta do ~8–10 m/s (zdi se zelo hitro, ker je avto majhen).
- **Format:** `games/dirke/tracks/<id>.json` + `tracks/index.json` (vrstni red, sklopi). Proga je zgrajena iz
  **kosov** (da jo lahko kasneje sestavi urejevalnik v 53):
  ```json
  { "id": "dnevna-1", "name": "Pod kavčem", "set": "dnevna", "theme": "dnevna",
    "laps": 3,
    "pieces": [ { "type": "floor", "surface": "parket", "x": 0, "z": 0, "w": 6, "d": 4 },
                { "type": "box", "x": 1.2, "z": 0.5, "w": 0.8, "h": 0.05, "d": 0.3, "surface": "les" },
                { "type": "ramp", "x": 2, "z": 1, "len": 0.6, "w": 0.3, "rise": 0.15, "rot": 90 },
                { "type": "prop", "model": "kavc", "x": 3, "z": 2, "rot": 0, "solid": true } ],
    "path": [[0.5,0.5],[2.5,0.5],[3.2,1.5],[2,3],[0.5,2.5]],      // sredinska linija (zaprta): smer, napredek, boti, AI, vrnitev na progo
    "width": 0.6, "start": { "i": 0 }, "checkpoints": [0, 2, 4],
    "medals": { "gold": 52000, "silver": 60000, "bronze": 75000 }, "dev": 50000 }
  ```
  `path` je **zaprta sredinska linija** (Catmull-Rom); iz nje se računa napredek po krogu (projekcija na linijo),
  **vrstni red** (v 52/53), smer »napačna smer« in točka za vrnitev, če avto pade s proge (z mize, v vodo).
  Kontrolne točke so indeksi na liniji; krog šteje samo, če so prevožene vse po vrsti (proti rezanju).
- **Validator** (`validateTrack` → seznam napak v slovenščini): zaprta linija, kontrolne točke po vrsti, kosi v mejah,
  start na tleh, znani `type`/`model`/`surface`, medalje padajoče. Za vse proge in kasneje za urejevalnik.
- **Kosi (vsaj):** `floor` (ploskev s površino), `box` (blok/polica), `ramp` (klančina), `wall` (stena/rob proge),
  `cylinder` (steber, noga mize, kozarec), `prop` (pohištvo in igrače iz knjižnice modelov — Kenney GLB, kjer obstaja,
  sicer primitivi: kavč, miza, stol, knjiga, kocka, lego zid, kabel, copata, žoga, rastlina v loncu; trkalnik je vedno
  preprost — škatle/valji v `pieces.js` — nikoli mreža modela), `pit` (luknja: padec → vrnitev),
  `water` (luža), `booster` (pospešek v smeri). Vsak kos ima trkalnik in izris.
- **Prve proge (sklop »Dnevna soba«, 4–5 prog)**, vsaka 3 krogi po 15–30 s za dobrega voznika: npr. »Pod kavčem«
  (preproga in parket), »Knjižni skoki« (klančine iz knjig), »Mizni most« (gor po deski na mizo, dol s skokom),
  »Kabelska džungla« (ozki prehodi), »Okrog jelke« (praznična: darila, okraski, kabel lučk — sezonsko primerno, ni nujno).
  Ostali sklopi (kuhinja, klet/garaža, vrt, otroška soba) so v promptu 52.
- **Orodje** `tools/dirke-tracks.mjs` (po vzoru `tools/krogla-levels.mjs`): validira vse proge, z **botom** (glej spodaj)
  prevozi vsako progo v Node, izmeri `dev` čas in iz njega izračuna medalje z **eno izvoženo funkcijo**
  (`rules.js` → `medalsFromDev(devMs)`; zlato ≈ 1,04 × dev, srebro ≈ 1,2 ×, bron ≈ 1,5 × — uglasi). Proga, ki je bot ne
  prevozi, ne gre v igro. Rezultat zapiši v `PROGRESS.md`.

### Bot za preverjanje (osnova za AI v 52)
- `autopilot.js`: sledi `path` z »zasledovanjem točke« (pure pursuit) na razdalji glede na hitrost, hitrost pred ovinkom
  zniža po ukrivljenosti linije, ročna zavora pri ostrem ovinku, po prevrnitvi `R`. Vrača isti vhod kot igralec
  (`{ throttle, brake, steer, handbrake }`), zato ga lahko v 52 uporabijo boti.
- Neobvezno: posnetek vnosov (`?record=1` → izvoz v JSON proge kot `route`), ki ga orodje predvaja v Node.

### Točkovanje, medalje, napredek
- Dirka = 3 krogi (iz proge). Rezultat = skupni čas; najboljši krog se hrani posebej.
- **Medalje** po skupnem času (meje v `rules.js` s testi). Zlata, srebrna, bronasta ali »Končano«.
- Lestvica **po progi**: `hub.submitScore(ms, { seed: 'proga:<id>:f<verzija fizike>' })` — kot Krogla in pinball;
  verzija fizike je konstanta v `config.js`, poveča se ob spremembi, ki vpliva na čase.
- **Odklepanje** prog v sklopu: naslednja proga se odklene z bronom na prejšnji.
- **Napredek online (obvezno, `CLAUDE.md`):** medalje, najboljši časi in krogi, odklepi gredo prek `shared/progress.js`
  (`cloudSync`, vzorec `games/skoki/cloud.js`, slot npr. `napredek`). `localStorage` je le predpomnilnik.
  Nastavitve (zvok, kakovost, kamera, kontrole) ostanejo lokalne.

### Ghost
- Snema se kot **položaji** (x, y, z, orientacija kot kvaternion ali yaw/pitch/roll, krmilni kot za izris koles),
  ~20 Hz, ne kot vnosi. Uporabi `../krogla/ghost.js` (`Recorder`, `encode`, `decode`, `sampleAt`) neposredno ali z
  razširitvijo kanalov v svojem modulu (Krogle ne spreminjaj). Interpolacija kota čez ±π.
- **Moj rekord** (lokalno + v `game_saves`, če je dovolj majhen, sicer le lokalno) in **najboljši/prijatelj** iz Supabase:
  tabela `dirke_ghosts` v `supabase/games/dirke.sql` po vzoru `krogla_ghosts` (en ghost na igralca in progo, pisanje
  samo prek RPC `dirke_save_ghost` le ob boljšem času, omejena velikost, `dirke_tracks` z zlatimi časi za zavrnitev
  nemogočih časov; RLS, `security definer` v `private`, ovojnica `security invoker` v `public`). Offline: le lokalni.
- V meniju proge izbira »brez / moj / najboljši«. Ghost je prosojen avtomobilček z imenom (`ui.who`).

### Grafika 3D in kamera
- **Three.js 0.160.0** (ista pripeta verzija in import map kot Krogla). Uporabi `../krogla/render/` (teksture,
  materiali, post, samodejna kakovost `detectQuality`/`QUALITY`); kar zahteva Kroglino progo, izpusti in zapiši.
- **Svet v človeškem merilu** je glavni čar: velike noge mize, kavč kot gora, preproga z vzorcem (proceduralna tekstura),
  parket z režami, okno z dnevno svetlobo in mehkimi sencami, svetilka. Na nizki kakovosti brez senc in
  post-processinga, a prepoznavno.
- **Modeli s Kenney.nl (CC0, GLB):** pohištvo iz **Furniture Kit**, avtomobilčki iz **Toy Car Kit** (rezerva Car Kit),
  ovire in oznake proge (stožci, ograje, rampe, startna črta) iz **Racing Kit**; za 52 kasneje Food Kit (kuhinja),
  Nature Kit (vrt), Factory/Survival Kit (klet, garaža). Postopek:
  - Zipe pripravi uporabnik (razdelek »Kenney asseti«). Zip razpakiraj v začasno
    mapo zunaj repoja; v `games/dirke/models/` kopiraj **samo uporabljene** GLB-je (in njihove teksture), ne celih paketov.
  - `CREDITS.md` v korenu repoja: paket, avtor (Kenney), licenca CC0, povezava.
  - Nalaganje z `GLTFLoader` iz `three@0.160.0/examples/jsm/loaders/GLTFLoader.js` (ista verzija v import mapi),
    enkrat ob zagonu z zaslonom nalaganja; isti model več krat → `InstancedMesh` ali deljena geometrija.
  - **Merilo:** Kenney modeli niso v metrih — vsak model normaliziraj na ciljno velikost iz `pieces.js` (miza 0,75 m …),
    ne obratno; fizika in trkalniki ne smejo biti odvisni od modela.
  - **Rezerva:** če se model ne naloži (ali `?models=0`), nariši isti kos iz primitivov. Igra mora biti igralna brez modelov.
  - Kenney slog je ploske barve brez PBR tekstur; tla (parket, preproga, ploščice) ostanejo proceduralna iz
    `../krogla/render/textures.js`. Pazi, da se oboje ujema (rahlo zmanjšaj `roughness`/kovinskost Kroglinih tal, enoten
    tone mapping); če kombinacija izgleda slabše, raje pusti primitive in to zapiši v `PROGRESS.md`.
- **Avtomobilček:** model iz Toy Car Kit. Preveri, ali so kolesa ločena vozlišča (vrtenje, krmiljenje); če niso, kolesa
  odstrani in jih dodaj iz primitivov. Antena, ki niha, je lahko dodatek iz primitivov. Karoserija se nagiba na vzmeteh.
  Barva iz konfiguracije (zamenjaj barvo glavnega materiala karoserije; kasneje trgovina in nadgradnje). Avtomobilčkom
  daj **lastna imena**.
- **Kamera za avtom:** gladko sledi (vzmet), rahlo nad in za avtom, pri hitrosti malo dlje in širši FOV, ob vzvratni
  vožnji ne obrne divje, ne gre skozi stene (žarek do avta, približaj). Alternativa v nastavitvah: **pogled od zgoraj**
  (izvirni zamisel iz točke 10, priročen na telefonu). Rahel tresljaj ob trdem pristanku (spoštuj `prefers-reduced-motion`).
- **Učinki:** sledi koles na parketu pri driftu, prah na preprogi/zemlji, brizgi v luži, iskre ob drgnjenju ob kovino,
  konfeti ob cilju.
- **HUD:** krog x/3, čas kroga in skupni, najboljši krog, razlika do ghosta ob kontrolni točki (zeleno/rdeče),
  hitrost (neobvezno), majhen zemljevid proge iz `path` (neobvezno), opozorilo »Napačna smer«.

### Kontrole
- **Tipkovnica:** ↑/W plin, ↓/S zavora/vzvratno, ←→/AD krmilo, presledek ročna zavora, `R` postavi/vrni na progo,
  `C` menjava kamere, `Esc`/`P` pavza (tudi samodejno, ko zavihek ni viden), `Enter` ponovni začetek.
- **Telefon (375×812, portret in ležeče — ležeče je priporočeno, igra to predlaga):** levi palec krmilo (dve veliki tipki
  ali vodoravni drsnik), desni palec plin (velik), zavora in ročna zavora. Večdotik mora delovati. Neobvezno:
  **nagib telefona** za krmilo (vklop v nastavitvah, `DeviceOrientationEvent` z dovoljenjem na iOS) in samodejni plin.
  `touch-action: none` na igralni površini, brez hover-only.
- Igralni pad (Gamepad API, analogni plin in krmilo) je dobrodošel.
- Prva vožnja na napravi: kratki namigi (»Presledek = ročna zavora za drift«).

### Zvok
- Lastna sinteza (Web Audio) po vzoru `../krogla/audio.js` / `../rusilec/sound.js`: **električni motorček** (visok
  cvileč ton iz vrtljajev, dva oscilatorja + šum) in cviljenje gum pri driftu ostaneta sintetizirana.
- **Vzorci s Kenney.nl (CC0, OGG):** trk (plastika), pristanek, brizg iz **Impact Sounds**; odštevanje, kontrolna
  točka, krog, gumbi menija iz **Interface Sounds**; cilj in medalje iz **Music Jingles**. Enak postopek kot pri modelih
  (razdelek »Kenney asseti«, samo uporabljene datoteke v `games/dirke/sounds/`, vpis v `CREDITS.md`, rezerva = sinteza).
  Safari ni ciljni brskalnik, OGG brez pretvorbe. Izklop zvoka v nastavitvah.

### Hub, XP, dosežki, naloge
- `hub.init({ gameId: 'dirke', scoreOrder: 'asc' })`, `ui.header({ title: 'Avtomobilčki' })`.
- Po vsaki končani dirki: `hub.submitScore`, `hub.reportGame({ won: medalja ≥ bron, players: 1, score, daily: false })`,
  `hub.awardXp` (npr. 10 za dirko, +5 bron/+10 srebro/+20 zlato, preveri omejitve RPC).
- **Dosežki (vsaj 6):** `prva-dirka`, `zlato` (prva zlata medalja), `dnevna-zlata` (zlato na vseh progah dnevne sobe),
  `drift` (drift 3 s brez prekinitve), `let` (1,5 s v zraku in pristanek na kolesih), `salto` (poln obrat v zraku in
  pristanek na kolesih), `na-mizi` (najboljši krog na progi »Mizni most« pod zlatim/3).
- **Naloge** v `games.json` (`quests`): e »Odpelji dirko v Avtomobilčkih« (`play:dirke`), m »Osvoji zlato medaljo«
  (`dirke:zlato`), h »Zdriftaj 3 sekunde brez prekinitve« (`dirke:drift`), w »Odpelji 15 dirk ta teden« (`dirke:dirka`,
  target 15). Dogodke sporoči s `hub.reportEvent`.

### Moduli (predlog)
`index.html`, `game.js` (UI, meni, zanka), `config.js` (privzeti parametri, verzija fizike), `physics.js` (svet iz kosov,
trki, površine, korak — brez DOM-a), `car.js` (vozilo z žarki, vzmeti, oprijem, prevrnitev), `track.js` (loader,
validator, linija, napredek, kontrolne točke, vrnitev na progo), `pieces.js` (kosi in knjižnica modelov: trkalnik + opis
za izris), `rules.js` (čas, krogi, medalje, odklepanje), `ghost.js` (kanali nad `../krogla/ghost.js`), `autopilot.js`,
`input.js`, `view.js` (Three.js), `models.js` (nalaganje GLB, normalizacija merila, rezerva iz primitivov),
`camera.js`, `debug.js`, `sound.js`, `cloud.js`, `tracks/*.json`, `models/`, `sounds/`, `README.md`.

### Testi (`tests/dirke.js`, vključi v `tests/run-node.mjs` in `tests.html`)
- `rules.js`: medalje, najboljši krog, odklepanje, `medalsFromDev`.
- `track.js`: validator (vse proge veljavne, napačna vrne smiselne napake), napredek po liniji, krog šteje le s
  kontrolnimi točkami po vrsti, rezanje ovinka ne šteje.
- Fizika: avto miruje na ravnem, na klancu z zavoro ne drsi, polni plin doseže najv. hitrost v pričakovanem času,
  prevrnjen avto se postavi, padec z mize → vrnitev na progo, determinizem (isti vnosi → isti položaj).
- Ghost: encode/decode krog, `sampleAt`.
- Vsaka proga: bot pride do cilja v Node.

### Ni del te naloge (prompta 52 in 53)
- Boti nasprotniki, powerupi, kariera s pokali, nadgradnje in več avtomobilčkov, ostali sklopi prog, dnevna proga.
- Dirka v živo do 8 igralcev, urejevalnik prog, skupnostne proge, predmeti v trgovini.

### Prioritete, če zmanjkuje časa
1. Vozilo z žarki + oprijem + skoki + prevrnitev na Poligonu z drsniki (`?debug=1`) — **občutek vožnje**.
2. Kosi, format proge, validator, linija in krogi, 2 progi, končni zaslon z medaljo.
3. 3D izris sobe v človeškem merilu, kamera, HUD, kontrole na telefonu.
4. Napredek online (`cloudSync`), ghost (lokalni, nato Supabase), lestvice, `reportGame`, dosežki, naloge.
5. Ostale proge sklopa z orodjem in botom, zvok, učinki.
Kar ne bo narejeno, zapiši v `PROGRESS.md` pod »Ni bilo narejeno« in vključi na začetek prompta 52.

## Kenney asseti (CC0)

| Paket | Za kaj | Nujno | Brez paketa |
|---|---|---|---|
| [Furniture Kit](https://kenney.nl/assets/furniture-kit) | pohištvo | ne | primitivi |
| [Toy Car Kit](https://kenney.nl/assets/toy-car-kit) | avtomobilčki (rezerva Car Kit) | ne | primitivi |
| [Racing Kit](https://kenney.nl/assets/racing-kit) | stožci, ograje, rampe | ne | primitivi |
| [Impact Sounds](https://kenney.nl/assets/impact-sounds) | trki, pristanek | ne | sinteza (WebAudio) |
| [Interface Sounds](https://kenney.nl/assets/interface-sounds) | odštevanje, meni | ne | sinteza (WebAudio) |
| [Music Jingles](https://kenney.nl/assets/music-jingles) | cilj, medalje | ne | sinteza (WebAudio) |

- Zipe pripravi uporabnik v `D:/Git/Brainstorm/kenney/` (zunaj repoja). Kenney.nl zavrača samodejni dostop (403): ne prenašaj
  sam in ne čakaj. Manjkajoč zip ne ustavi dela: uporabi rešitev iz tabele in to napiši v končni odgovor.
- Povezave in vsebina paketov niso preverjene. Najprej preglej zip (tudi `License.txt`, CC0), razširi ga v začasno mapo.
- V repo le uporabljene datoteke (`games/dirke/{models,sounds}/`) in vpis v skupni `CREDITS.md` v korenu. Zipov ne commitaj in ne briši;
  na koncu povej uporabniku, katere lahko izbriše.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija `# Avtomobilčki (games/dirke/)`: načrt s
kljukicami, dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja.
2. `shared/README.md` — API (`hub`, `room`, `ui`) s primeri; `shared/progress.js` in `games/skoki/cloud.js`.
3. `games/reakcija/` — referenčna igra.
4. `games/krogla/README.md`, `games/krogla/physics.js`, `games/krogla/render.js`, `games/krogla/render/*.js`,
   `games/krogla/ghost.js`, `games/krogla/game.js` (lestvica po progi, ghosti iz Supabase), `supabase/games/krogla.sql`,
   `tools/krogla-levels.mjs`.
5. `games/skoki/debug.js` (stran z drsniki).

### Tehnično
- Igra v `games/dirke/`, **brez build koraka**, ES moduli, relativne poti, besedila v slovenščini.
- `<body class="mg">`, `<link rel="stylesheet" href="../../shared/ui.css">` in `../../shared/cosmetics.css`, svoj CSS le za posebnosti igre.
- `import { hub, ui } from '../../shared/hub.js'`; `await hub.init({ gameId: 'dirke', scoreOrder: 'asc' })`; `ui.header({ title })`.
- Uporabi `shared/` za profil, XP (`hub.awardXp`), dosežke (`hub.unlock`), lestvice (`hub.submitScore`,
  `ui.leaderboard`), konec igre (`ui.results`), `ui.toast`, `ui.modal`, `ui.countdown`.
- **Po vsaki končani dirki pokliči `hub.reportGame({ won, players, score, daily })`**. Posebne dogodke za naloge sporoči s
  `hub.reportEvent('dirke:<ime>', vrednost)`. Igralca prikazuj z `ui.who(p)` / `ui.avatar(p)`.
- Lastne tabele: `supabase/games/dirke.sql` (idempotentno, RLS vklopljen, predpona `dirke_`). Če imaš Supabase
  MCP orodja, ga poženi kot migracijo in preveri `get_advisors` (security + performance); sicer napiši v
  `PROGRESS.md`, kaj mora uporabnik pognati.
- Zunanje knjižnice le prek CDN z natančno pripeto verzijo (Three.js 0.160.0).
- Asseti (GLB, OGG) so v repoju, ne s CDN-ja; skupaj naj bodo čim manjši (cilj < 5 MB za igro).
- Čisto logiko (fizika, pravila, validator, medalje, ghost kanali) daj v ločene module brez DOM-a in dodaj teste.
- Telefon (portret in ležeče, 375 px) in namizje.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri, v Krogli in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni (tudi vsi obstoječi testi, nespremenjeni).
4. Prevozi Poligon in vsaj 3 proge ročno v brskalniku (drift, skok, prevrnitev, padec s proge, cilj, ghost); z orodjem
   preveri vse proge.
5. Izgled na **telefonu (375×812, portret in ležeče)** in **namizju**: posnemi zaslone, sam jih preglej in popravi.
   Preveri, da večdotik (krmilo + plin) dela in da je FPS na nizki kakovosti sprejemljiv.
6. V `games.json` posodobi vnos `dirke` (opis, oznake, `scoreOrder`, naloge) in ga preklopi v **`live`**
   (in preveri, da test sheme uspe).
7. Posodobi `PROGRESS.md`, napiši `games/dirke/README.md` (kontrole, model vozila in parametri, format proge, kosi,
   točkovanje, kako dodati progo), posodobi korenski `README.md` (seznam iger, struktura) in
   **stanje prompta**: vrstica na vrhu → ✅ s commitom, vrstica v `prompts/README.md`, oznaka pri točki 10 v `PREDLOGI-IGER.md`.
8. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

### Na koncu: posodobi naslednja prompta
Prompta **`prompts/52-dirke-kariera.md`** in **`prompts/53-dirke-v-zivo.md`** sta že napisana na podlagi načrta. Ko je ta
del narejen, ju **posodobi** z vsemi spoznanji iz implementacije: dejanska imena modulov in funkcij, končni format proge
in kosov, kako je narejen trkalnik (za trk avto–avto), kaj ni bilo narejeno (to gre na začetek 52), morebitne spremembe
predpogojev. Commitaj ju skupaj z igro ali v ločenem commitu in ju omeni v končnem odgovoru.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati, kaj (če kaj) moram narediti v Supabaseu,
kaj je bilo posodobljeno v promptih 52/53 in kaj ni bilo preverjeno.
