# Prompt za AI agenta: Cesta čez prelaz — kariera z nadgradnjami, dirka v živo do 10, predmeti v trgovini (2. del)

> **Stanje:** ⬜ čaka — 2/2, predpogoj 90

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/91-cesta-kariera-dirka.md in ga v celoti izvedi.«**
>
> Ozadje: točka 80 v `PREDLOGI-IGER.md`. 1. del (prompt 90) je naredil psevdo-3D cesto, vožnjo, promet, 6 prog,
> Etapno pot z razcepi, progo na čas z ghostom in dnevno progo. Ta del doda **kariero z nadgradnjami**, **dirko v živo
> do 10 igralcev** in **videz avta v trgovini huba**. Ime, svet in pravila ostanejo naši (glej uvod prompta 90).
> **Poštenost:** nadgradnje veljajo **samo v karieri**. Dirka v živo, dnevna proga, proga na čas in Etapna pot so za vse
> enake (enak avto, enaka fizika); predmeti iz trgovine so samo videz.

---

## Najprej
- Preberi `games/cesta/README.md`, sekcijo igre v `PROGRESS.md` in razdelek »Spoznanja iz 1. dela« spodaj. Kar 90
  ni naredil (seznam v Spoznanjih), naredi najprej.
- Referenca za dirko v živo: `games/motorist/` (`race.js`, `live.js`, `net.js`: nastavitve, napredek, cilj, DNF,
  odsotnost, posnetek/obnova, serija, `LiveGhost` z interpolacijo) in `games/kolo/` (dirka v živo, ghost prijatelja).
  Uporabi preizkušene vzorce; če je kaj skupnega že v `shared/`, uporabi to, ne piši novega omrežnega sloja.

## Kariera: »Pokal slovenskih cest«
- **Garaža:** igralec začne z enim skromnim avtom (naše ime, npr. »Kocka 1.3«) in kasneje kupi še dva (»Strela GT«
  hitrejši, slabši oprijem; »Gams 4×4« počasnejši, odličen na snegu in makadamu). Vsak avto ima osnovne lastnosti
  (`balance.js`: pospešek, največja hitrost, oprijem po podlagi, masa pri trkih). Imena in videz so izmišljeni, nobena
  resnična znamka.
- **Nadgradnje** po 5 stopenj na avto: **motor** (pospešek, največja hitrost), **gume** (oprijem; izbira kompleta:
  letne / zimske / terenske — vpliva na podlage), **menjalnik** (hitrejše prestavljanje, 6. prestava na 4. stopnji),
  **zavore**, **vzmetenje** (manj izgube na makadamu in pri pristankih). Učinki zmerni (stopnja 5 ≈ +12 % hitrosti,
  ne 2×), da ostane vožnja spretnost. Na garaži graf lastnosti in »prej/potem« ob nadgradnji.
- **Valuta kariere:** **gorivo ⛽** (ali drugo ime — odloči, a ločeno od kovancev huba; **menjave s kovanci ni**).
  Dobiš ga za uvrstitve, čista prehitevanja, nove rekorde kariere in izzive.
- **Prvenstva:** 4 prvenstva (npr. »Primorski pokal«, »Štajerska vinska tura«, »Gorenjski nočni pokal«, »Alpski
  finale«), vsako 4–5 dirk. Dirka kariere = progo iz 90 (tudi **obrnjena smer**, **nočna/mokra/snežna varianta** — nove
  kombinacije iz kode, ne nove proge) proti **5 tekmecem z AI**. Točke po uvrstitvi (lestvica prvenstva), na koncu
  pokal (zlato/srebro/bron) in odklep naslednjega prvenstva in avta.
- **AI tekmeci:** 8 izmišljenih voznikov z imenom, avtom, barvo in **osebnostjo** (previden, agresiven — se zaletava
  v promet, hiter na ravnini, mojster ovinkov, snežni specialist …), uporabi avtopilot iz 90 z odstopanji (napake,
  počasnejša reakcija, zaviranje prezgodaj). **Brez »gumijaste vrvi«**, ki bi kaznovala dobrega igralca; dovoljen le
  blag zamik za zaostale tekmece. Tekmeci med seboj in z igralcem **trčijo** (odriv kot pri prometu). Težavnost
  tekmecev raste po prvenstvih, ne po igralčevih nadgradnjah.
- **Izzivi kariere** (med dirkami, neobvezni): »Prehiti 20 avtov v 90 s«, »Do cilja brez praske«, »Dostavi tovor«
  (trki znižajo nagrado), »Dvoboj s tekmecem X«. Vsak da gorivo in enkrat zvezdico.
- **Napredek je online** (pravilo v `CLAUDE.md`): avti, nadgradnje, gorivo, prvenstva, izzivi in rekordi kariere prek
  `shared/progress.js` v `game_saves` (`cloud.js` iz 90 razširi); `localStorage` je le predpomnilnik. Združevanje
  mora biti varno (gorivo in nakupi se ne podvojijo ob dveh napravah; vzorec v `games/skoki/cloud.js`).

## Dirka v živo (2–10 igralcev)
- **Soba:** `hub.createRoom` / `hub.joinRoom` / `hub.roomFromUrl`, `ui.lobby`. Host izbere: progo (6 prog, obrnjene,
  variante vremena in časa dneva, **dnevna** ali **generirana s seedom** iz 90), število krogov (1–3; proga se za
  krožno dirko zaključi s povezavo cilja na start — če proga ni krožna, dirka teče od starta do cilja), gostoto prometa
  (brez / malo / veliko), **serijo** 1 ali 3 dirk s točkami, »trki med igralci: ne« (privzeto) / »da« (eksperimentalno,
  le če ostane stabilno — sicer izpusti in zapiši zakaj).
- **Vsi enaki:** isti avto in fizika (brez nadgradenj kariere), isti seed prometa. Vsak simulira svoj avto lokalno;
  promet je determinističen iz seeda in časa od starta, zato je pri vseh enak brez pošiljanja.
- **Omrežje:** položaj (z, x, hitrost, nagib, veja razcepa, krog) prek `room.send` ~10/s; drugi so **prosojni avti
  brez trkov** z imenom in barvo/nalepko iz opreme, interpolacija in največ 0,25 s ekstrapolacije; brez sporočil 4 s →
  avto zbledi (»povezava«). Vzorec `LiveGhost` iz Motorista.
- **Start:** skupna mreža za štart (avti razporejeni v vrste), `ui.countdown` usklajen s časom hosta, semafor.
  **Uvrstitev v živo** (po krogu, kontrolnih točkah in razdalji), »1./6« na HUD-u, minimapa z vsemi pikami, razlika do
  avta pred tabo in za tabo.
- **Cilj:** host potrdi čas in vrstni red (čas mora biti verjeten: prevožene vse kontrolne točke, ne hitreje od
  meje iz `balance.js`). Po prvem v cilju teče 30 s, nato **DNF** za ostale. Rezultati z `ui.results`, točke serije,
  skupna lestvica serije.
- **Prenos hosta** (`room.on('hostChanged')`): nov host nadaljuje dirko iz zadnjega posnetka (čas starta, uvrstitve,
  kdo je v cilju), pošilja ga redno. **Ponovna povezava** (osvežitev → `joinRoom(hub.roomFromUrl())`): igralec dobi
  posnetek in se vrne na zadnjo kontrolno točko z izgubo časa (ali počaka konec dirke kot gledalec — odloči).
- **TV pogled** (host na TV-ju ali kdorkoli kot gledalec): velika minimapa proge s pikami, lestvica v živo, kamera
  sledi vodilnemu ali izbranemu igralcu (psevdo-3D pogled z njegovim avtom), ob cilju razglasitev in zmagovalni oder.
- **Hupa:** gumb (H / tap na ikono) zatrobi, slišijo jo igralci blizu tebe (zvok iz opreme, glej trgovino);
  omejitev 1× na 2 s.
- **Ghost rekorderja** proge kot neobvezen tekmec brez točk (kot `__bot` v Motoristu).
- Po dirki vsak igralec enkrat `hub.reportGame({ won, players, score })` (zmagovalec `won: true`).

## Trgovina (predmeti »Za igre«, samo videz)
- V `shared/cosmetics.js` dodaj `GAME_SLOTS.cesta = ['paint', 'decal', 'horn', 'plate']` in predmete v `GAME_ITEMS`
  (vzorec Skokov/Motorista; `node tools/shop-sql.mjs --write` za `schema.sql`; predogled v trgovini z `value.swatch`
  in `value.icon`). Brezplačen privzeti predmet na vsak slot (`price: 0, unlock: { free: true }`).
  - **Barve (paint):** ~10 (enobarvne, kovinske, dvobarvne, »retro« s progo, mavrična za odklep), tudi kombinacija
    z barvo luči zadaj.
  - **Nalepke (decal):** ~8 (številka, plameni, proge, kozolec, planika, šahovnica, »Alu«, zvezde) — risane s Canvas
    potmi čez sprite avta.
  - **Hupe (horn):** ~5 (navadna, dvotonska, kratka lastna melodija, kravji zvonec, harmonika) iz sinteze.
  - **Tablice (plate):** ~6 vnaprej določenih napisov v slogu slovenskih tablic (izmišljene oznake, brez osebnih
    besedil; npr. »KR GAMS«, »KP MORJE«).
- Opremljeni videz se vidi: na lastnem avtu v vseh načinih, na drugih v dirki v živo (iz `room.players[i].equipped`),
  na ghostih (shranjena oprema lastnika) in na vrsticah lestvice (`ui.who`). **Nadgradnje kariere niso v trgovini.**
- Nekaj predmetov ima pogoj odklepa (`unlock`): npr. zlata barva za »vse zlato« (dosežek), mavrična za konec kariere.
  Preveri, kako `checkUnlock` / `mg_meets` podpirata dosežke, in uporabi obstoječe pogoje.

## Hub
- **Novi dosežki** (v `shared/achievements.js`): `prvenstvo` (osvoji prvenstvo), `kariera` (vsa 4 prvenstva),
  `garaza` (kupi vse tri avte), `polna-nadgradnja` (en avto na stopnjo 5 povsod), `zmaga-v-zivo` (zmagaj dirko v
  živo z vsaj 3 igralci), `serija` (zmagaj serijo 3 dirk), `s-starta` (vodi od starta do cilja v dirki v živo),
  `hupa` (zatrobi 50-krat v dirkah v živo — skrit).
- **XP:** dirka kariere 10, +20 za stopničke, +40 za prvenstvo; dirka v živo 15, +30 za zmago.
- `hub.reportEvent`: `cesta:kariera`, `cesta:prvenstvo`, `cesta:zivo`, `cesta:zivo-zmaga`, `cesta:nadgradnja`.
- **Naloge** v `games.json` (z `from` = dan izvedbe): m »Odpelji dirko kariere v Cesti čez prelaz«, h »Zmagaj dirko v
  živo v Cesti čez prelaz«, w »Odpelji 3 dirke v živo v Cesti čez prelaz ta teden«, w »Osvoji prvenstvo kariere«.

## Testi (`tests/cesta.js`)
- Nadgradnje: učinki v mejah, cena, zaporedje stopenj, gume po podlagi; nadgradnje se **ne** uporabijo zunaj kariere
  (test: dirka v živo, dnevna, proga na čas uporabijo osnovni avto).
- Točke prvenstva, odklepi, združevanje napredka kariere (gorivo in nakupi se ne podvojijo, več naprav).
- AI tekmeci: končajo vse proge kariere (vse variante) na 50 seedih, osebnosti dajo različne čase v pričakovanem
  vrstnem redu, brez gumijaste vrvi (test: igralec z zlatim časom zmaga).
- Dirka: uvrstitev v živo (krog, kontrolna točka, razdalja), cilj in DNF, preverjanje verjetnega časa, posnetek in
  obnova po prenosu hosta, točke serije.
- Katalog: `GAME_ITEMS` za `cesta` = `shop_items` v `schema.sql` (obstoječi test kataloga).

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija igre: načrt s kljukicami, dnevnik,
»Ni bilo preverjeno«).

### Tehnično
- Pravila iz `CLAUDE.md` in `shared/README.md` veljajo enako kot v 90.
- Sprememba `schema.sql` (trgovina) in morebitne nove tabele: idempotentno, migracija prek Supabase MCP in
  `get_advisors` (security + performance); če MCP ni na voljo, zapiši v `PROGRESS.md`, kaj mora uporabnik pognati.
  Lastne tabele za kariero niso potrebne (`game_saves`).
- **Kenney asseti (CC0):** **Car Kit** ([kenney.nl/assets/car-kit](https://kenney.nl/assets/car-kit)) — če ga 90 ni
  uporabil in je zip zdaj v `D:/Git/Brainstorm/kenney/`, z `tools/bake.html` zapeči še avte tekmecev in tri avte
  garaže (pogled od zadaj in s strani za garažo); neobvezno, rezerva so risani sprite-i iz 90. **Music Jingles** (že
  v `kenney/`) za stopničke in pokal; neobvezno. V repo le uporabljene datoteke, vir v `CREDITS.md`.
- **Grafika z AI (Codex):** neobvezno **portreti 8 AI tekmecev** (1:1, 512 px, slog iz `art/` 90 + »retro portret
  voznika s čelado pod pazduho, izmišljen obraz«) in **pokali 4 prvenstev** (`spec.alpha: true`). Rezerva: inicialke
  v krogu z barvo tekmeca in emoji 🏆. Najprej skupina 4 za preverjanje sloga.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri, na dashboardu in v trgovini.
3. `node tests/run-node.mjs` in `tests.html` uspešni (tudi vsi obstoječi testi).
4. Kariera: kupi nadgradnjo in avto, odpelji celo prvo prvenstvo, izziv, osvežitev ohrani napredek (tudi `?offline=1`).
5. Dirka v živo v **offline načinu** (`?offline=1`) v 3 zavihkih/oknih: ustvari sobo, pridruži se s kodo in prek
   `?room=`, odpelji serijo 3 dirk do konca, **odhod hosta sredi dirke**, **osvežitev igralca** med dirko, DNF, TV
   pogled, hupa. Nato še 2 igralca na Supabase (`?igralec=2`).
6. Trgovina: kupi in opremi barvo, nalepko, hupo, tablico; videz se vidi na lastnem avtu, na drugem igralcu v
   dirki in na ghostu.
7. Izgled na **telefonu (812×375 in 375×812)** in **namizju** (garaža, prvenstvo, lobby, HUD dirke, TV pogled):
   posnemi zaslone, preglej in popravi. FPS z 9 prosojnimi avti in prometom (cilj kot v 90).
8. Posodobi `PROGRESS.md`, `games/cesta/README.md` (kariera, tekmeci, dirka v živo, trgovina), korenski `README.md`,
   `CREDITS.md` in **stanje prompta**: vrstica na vrhu → ✅ s commitom, vrstica v `prompts/README.md` (in seznam
   »Kaj lahko poženem zdaj«: 91 ven), oznaka pri točki 80 v `PREDLOGI-IGER.md` (✅ oba dela).
9. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati kariero in dirko v živo, kaj (če kaj) moram narediti
v Supabaseu, kaj ni bilo preverjeno.

---

## Spoznanja iz 1. dela
_(dopiše jih izvedba prompta 90)_
