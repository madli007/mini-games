# Prompt za AI agenta: Grajske kleti — Kepanje, Lov na zaklad in Ujemi zastavo v živo do 10, kozmetika (2. del)

> **Stanje:** ⬜ čaka — predpogoj 65

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/66-kleti-kepanje.md in ga v celoti izvedi.«**
>
> Ozadje: točka 76 v `PREDLOGI-IGER.md`. 1. del (prompt 65) naredi igro `games/kleti/`: raycaster iz prve osebe
> (DDA, sprite-i z z-bufferjem, teksture iz kode), solo kampanjo »Pobeg iz kleti« s 6 nadstropji in šefom,
> dnevno klet iz generatorja, prosto klet s semenom, posnetek vnosov, ghosta in napredek online. Pravilo iz 1. dela
> velja še naprej: občutek zgodnjih raycasterjev, a **vse naše in brez nasilja** — igralci se obmetavajo s
> **snežnimi kepami**, zadetek pomeni zamrznitev ali točko, nikoli rane.
>
> **Spoznanja iz 1. dela:** _(dopolni jih izvajalec prompta 65: moduli in funkcije, format nadstropja, generator in
> validator, oblika `input` in stanja igralca, velikost serializiranega stanja, format posnetka, izmerjen fps,
> odstopanja od prompta.)_
> Pred začetkom preberi `games/kleti/README.md` in sekcijo igre v `PROGRESS.md`; če se kaj spodaj ne ujema z
> dejansko kodo, velja koda in to zapiši.

---

## Kaj dodaš

### 1. Večigralski del (`mode: realtime`, 2–10 igralcev)
- Lobby prek `hub.createRoom` / `hub.joinRoom` / `hub.roomFromUrl` in `ui.lobby`. Host izbere **način**, **areno**
  (ročna ali generirana iz seeda sobe z velikostjo glede na število igralcev), trajanje, cilj točk in **zapolni z
  boti** do N (boti iz AI snežakov 1. dela, prilagojeni za lov na igralce; tečejo pri hostu).
- **Model mreže** (vzorec iz prompta 53): vsak igralec **simulira svoje gibanje lokalno** (takojšen odziv, ista
  `player.js` koda kot v solo), ~15×/s pošilja kvantizirano stanje (x, y, kot, hitrost, stanje: hoja/tek/zamrznjen,
  številka zadnjega vnosa) prek `room.send`. Tuji igralci se izrišejo z **interpolacijo** (~100 ms zamika) in kratko
  ekstrapolacijo; ob prevelikem odmiku gladka korekcija. Velikost sporočila naj bo majhna (zapiši bajte na igralca).
- **Kepe in zadetki odloča host:** igralec ob metu pošlje `throw` (izhodišče, smer, lokalni čas); kepo takoj nariše
  lokalno (napoved), host jo simulira kot izstrelek (ista `projectiles.js`) proti **zgodovini položajev** tarč
  (preprosta kompenzacija zamika: tarče previje za polovico RTT metalca, omeji na 150 ms) in pošlje `hit` / `miss`.
  Zadetek: tarča je **zamrznjena 3 s** (led na zaslonu, ne more se premikati ali metati, vidna kot ledena kocka),
  metalec dobi točko. Po zamrznitvi **2 s nedotakljivosti** (utripa).
- **Odmrznitev in nova pozicija:** v Kepanju ostaneš na mestu; v Zastavi te zadetek z zastavo v roki vrne na tvojo
  bazo (zastava pade na tla).
- **Host odloča** še o: odštevanju (`ui.countdown`, skupni začetni čas), pobiranju predmetov (kup kep, čaj = krajša
  zamrznitev, »ledeno vedro« = trojni met 10 s), točkah, zakladih, zastavah, koncu igre in rezultatih (`ui.results`,
  enkrat `hub.reportGame` na igralca). Stanje igre (točke, predmeti na tleh, zastave, čas) host redno pošilja vsem.
- **Preverjanje »na časten način«:** host zavrne prevelike skoke položaja (hitrost > tek × 1,3), položaje v steni,
  mete pogosteje od omejitve in mete brez kep.
- **Prenos hosta** (`room.on('hostChanged')`): nov host prevzame bote, kepe v zraku (ali jih zavrže — zapiši),
  predmete, točke in čas iz zadnjega znanega stanja. **Ponovna povezava:** osvežitev → `joinRoom(hub.roomFromUrl())`
  → zahtevaj sinhronizacijo, igralec se pojavi na naključni varni točki svoje ekipe.
- **Zmogljivost:** 10 igralcev + boti + kepe pri 60 fps (sprite-i iz 1. dela), sporočila v skupnem omejevalniku.

### 2. Načini
- **Kepanje** (vsak zase, 2–10): točka za zadetek, cilj (npr. 15) ali čas (5 min). Bonus točka za zadetek z
  razdalje > 8 ploščic in za »serijo« (3 brez zamrznitve). Lestvica med igro (Tab).
- **Ekipno kepanje** (2 ekipi, barvi kap): enako, točke ekipe; prijateljski zadetki ne štejejo.
- **Lov na zaklad** (2–10): vsi v **isti kleti iz seeda** (generator 1. dela, več zakladov, skrivne sobe), 5 min;
  zakladi izginejo, ko jih kdo pobere (host odloči, kdo prvi). Kepe obstajajo — zadet igralec izpusti 1/3 zakladov
  (ostanejo na tleh). Zmaga največ vrednosti; skrivnosti dajo zaklade z večjo vrednostjo.
- **Ujemi zastavo** (2 ekipi, 4–10): simetrična arena, baza z zastavo vsake ekipe, zastavo prineseš v svojo bazo
  (tvoja mora biti doma). Do 3 točk ali 10 min. Zastava, ki pade, se po 20 s vrne domov ali takoj, ko se je dotakne
  njen ekipnik.
- **Pobeg skupaj** (neobvezno, priporočeno, co-op 2–4): eno nadstropje kampanje ali dnevna klet z več igralci,
  snežaki (pri hostu), skupni čas, ključi skupni.
- **Areni:** vsaj **4 ročne** (`arenas/*.js`, isti format kot nadstropja): *Dvorišče stolpov* (odprta, stebri),
  *Kletni križ* (4 hodniki in sredina), *Dvojni grad* (simetrična za zastavo), *Ledena dvorana* (ledena tla), +
  generirana iz seeda. Vse gredo skozi `validateLevel` in imajo **točke pojavljanja** (dovolj daleč druga od druge).

### 3. TV in zemljevid
- **TV način** (neobvezno, priporočeno): host na TV-ju/prenosniku lahko izbere »opazovalec« — pogled od zgoraj na
  areno (minimapa čez cel zaslon z igralci, kepami, zastavami) ali »sledi igralcu« (raycast pogled izbranega
  igralca), lestvica ob strani. Igralci igrajo na telefonih/računalnikih.
- Minimapa v večigralskem načinu kaže soigralce (ekipa) in zastave; nasprotnike le, ko jih vidiš.
- Imena nad igralci (`ui.who` barva/ime), dovolj kratka; zamrznjen igralec kot ledena kocka z njegovim sprite-om.

### 4. Igralci kot sprite-i
- Igralec je **Tine-lik sprite** (pletena kapa, šal, rokavice) v **8 smereh** (ali 4 + zrcaljenje — zapiši),
  animacije: hoja, tek, met, zamrznjen, zmaga. Narisan v kodi v paleti 1. dela; barve kape/šala iz kozmetike, v
  ekipnih načinih prevlada barva ekipe (kapa), kozmetika ostane na šalu in sledi.

### 5. Kozmetika v trgovini
- Nov vnos v `GAME_SLOTS` za `kleti` (npr. `['hat', 'ball', 'trail']`): **kapa** (barva in vzorec: vsaj 6, ena
  brezplačna privzeta; npr. rdeča s cofom, črtasta, rogovi, krona iz ledu), **kepa** (snežna, ledena, kepica s
  konfeti, zlata — samo videz, enak hitbox in hitrost), **sled kepe** (snežinke, iskrice, mavrica). Predmeti v
  `GAME_ITEMS` z `value.swatch` / `value.icon` za predogled v trgovini; v igri v paleti igre. Opremljeni predmeti so
  vidni drugim igralcem, ghostom in v TV načinu (`cosmetics.gameItemOf`).
- SQL katalog: `node tools/shop-sql.mjs --write` (blok GAME_ITEMS v `schema.sql`), preveri test kataloga.
  Pazi na `$` v SQL nizih pri zamenjavah (uporabi orodje, ne `-replace`).
- Nekaj predmetov naj bo **odklep z dosežkom** (npr. ledena krona za `mrazomir`, zlata kepa za `kepar-100`).

### 6. Hub (dopolni)
- **Dosežki:** `prva-zmaga` (zmagaj večigralsko igro), `ostrostrelec` (zadetek z > 12 ploščic), `serija-5`
  (5 zadetkov brez zamrznitve), `kepar-100` (100 zadetkov skupaj), `zastavonosec` (prinesi 3 zastave v eni igri),
  `lovec-zakladov` (zmagaj Lov na zaklad s 3+ igralci). Ključi brez šumnikov.
- **XP:** 15 za odigrano večigralsko igro, +20 za zmago (ekipa: vsi zmagovalci).
- `hub.reportEvent`: `kleti:mp-win`, `kleti:hit`, `kleti:flag`, `kleti:treasure-hunt`; nove naloge v `games.json`
  (npr. m »Zadeni 10 nasprotnikov s kepo«, h »Zmagaj igro Ujemi zastavo«).
- V `games.json` posodobi `players` (1–10), `mode` (`realtime`), oznake (`party`) in opis (Kepanje, zastava, lov).

### Kenney asseti
Kenney: ne za grafiko (liki in teksture so iz kode, kot v 1. delu). **Neobvezno** isti zvočni paketi kot v 1. delu
([Impact Sounds](https://kenney.nl/assets/impact-sounds), [Interface Sounds](https://kenney.nl/assets/interface-sounds),
že v `D:/Git/Brainstorm/kenney/`); za zvok zmage/konca tekme lahko [Music Jingles](https://kenney.nl/assets/music-jingles)
(tudi že prenesen). Novih zipov ni treba prenesti.

### Testi (dopolni `tests/kleti.js`)
- Kvantizacija in dekodiranje stanja igralca (napaka pod mejo), velikost sporočila.
- Interpolacija/ekstrapolacija med posnetki stanja; gladka korekcija.
- Odločanje o zadetku pri hostu: kepa proti zgodovini položajev (zadetek / zgrešen / skozi steno ne), omejitev
  previjanja, nedotakljivost po zamrznitvi, prijateljski zadetki v ekipi.
- Pravila načinov: točke Kepanja in serije, Lov na zaklad (kdo prvi, izpust ob zadetku), zastava (pobiranje, vrnitev
  po času, točka le z domačo zastavo doma).
- Serializacija stanja igre → deserializacija → nadaljevanje (pogoj za prenos hosta).
- Vse arene: `validateLevel`, točke pojavljanja dovolj narazen, simetrija arene za zastavo.
- Kozmetika: vsi `GAME_ITEMS` za `kleti` imajo veljaven slot in so v SQL bloku.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija za to igro: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja.
2. `shared/README.md` — API (`hub`, `room`, `ui`), razdelka »Sobe in realtime« in »Predmeti za posamezne igre«.
3. `games/kleti/README.md` in koda 1. dela; sekcija igre v `PROGRESS.md`.
4. `games/reakcija/` — referenčna igra (multiplayer s prenosom hosta); realtime igra z interpolacijo, če že obstaja
   (`games/dirke/`, `games/motorist/`, `games/frnikole/`).

### Tehnično
- Vsa pravila iz `CLAUDE.md` in prompta 65 veljajo. Realtime: stanje prek `room.send`, ne v bazo za vsak tick.
- Host preverja pravila in mora preživeti **prenos hosta**; podpri **ponovno povezavo**.
- **Po vsaki odigrani igri pokliči `hub.reportGame({ won, players, score, daily })`** — enkrat na igralca.
- Igralce prikazuj z `ui.who(p)` / `ui.avatar(p)` (z `equipped`).
- Lastne tabele niso potrebne. Če jih vseeno rabiš: `supabase/games/kleti.sql` (idempotentno, RLS, predpona `kleti_`);
  s Supabase MCP orodji ga poženi kot migracijo in preveri `get_advisors`, sicer zapiši v `PROGRESS.md`.
- Čisto logiko (pravila načinov, zadetki, kvantizacija) v ločene module brez DOM-a, testi v `tests/tests.js`.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri, na dashboardu in v trgovini.
3. `node tests/run-node.mjs` in `tests.html` uspešni (tudi vsi obstoječi testi).
4. Multiplayer v **offline načinu** (`?offline=1`) v **2–3 ločenih oknih**: ustvari sobo, pridruži se s kodo in prek
   `?room=`, odigraj Kepanje, Lov na zaklad in Ujemi zastavo do konca (z boti do 6+), odhod hosta sredi igre,
   osvežitev igralca. Preveri, da tuji igralci tečejo gladko in da zadetki delujejo pravično; zapiši izmerjeno
   velikost in pogostost sporočil.
5. Izgled na **telefonu (375×812 in pokrajinsko)** in **namizju**, TV način na velikem zaslonu: posnemi zaslone,
   sam jih preglej in popravi, kar je neurejeno. Kozmetika v trgovini (predogled) in v igri.
6. `games.json`: `players` 1–10, `mode` `realtime`, naloge (test sheme uspe).
7. Posodobi `PROGRESS.md`, `games/kleti/README.md` (večigralski model, načini, arene, kozmetika), korenski `README.md`
   in **stanje prompta**: vrstica na vrhu → ✅ s commitom, vrstica v `prompts/README.md` (in seznam »Kaj lahko poženem
   zdaj«: odstrani 66), oznaka pri točki 76 v `PREDLOGI-IGER.md` (✅, ko sta oba dela narejena).
8. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati v več igralcih, kaj (če kaj) moram narediti v
Supabaseu in kaj ni bilo preverjeno.
