# Prompt za AI agenta: Avtomobilčki (3. del: dirka v živo do 8 igralcev, urejevalnik prog, trgovina)

> **Stanje:** ⬜ čaka — predpogoj 51 (52 priporočeno: boti, powerupi, trki avto–avto)

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/53-dirke-v-zivo.md in ga v celoti izvedi.«**
>
> Ozadje: `PREDLOGI-IGER.md` → »10. Top-down dirke (do 8 igralcev)«. Igra `games/dirke/` ima singleplayer (51) in,
> če je bil izveden, bote, powerupe, kariero in nove prostore (52). **Najprej preberi** razdelek »Avtomobilčki« v
> `PROGRESS.md` (posebej »Ni bilo narejeno«) in `games/dirke/README.md`. Kar iz prejšnjih delov ni bilo narejeno in je
> potrebno za ta del, naredi **najprej**. Če je dejansko stanje v kodi drugačno, kot piše tu, velja koda.

---

## Cilj
1. **Dirka v živo do 8 igralcev** s trki in powerupi (party: TV kot zaslon ali vsak na svojem telefonu).
2. **Urejevalnik prog** iz kosov, skupnostne proge, proga tedna.
3. **Predmeti v trgovini** (videz avtomobilčka; fizika je za vse enaka).

## 1. Dirka v živo (`mode: realtime`, 1–8 igralcev)
- Lobby prek `hub.createRoom` / `hub.joinRoom` / `hub.roomFromUrl` in `ui.lobby`. Host izbere progo (uradna, dnevna,
  skupnostna — podatki proge gredo v stanje sobe ali `room.send`, odjemalec jo validira), število krogov, **powerupi
  da/ne**, **trki da/ne** (brez trkov = ghosti), **zapolni z boti** do N, serija prog s točkami (kot pokal v 52).
- **Model mreže:** vsak igralec simulira **svoj** avto lokalno (takojšen odziv), ~15–20×/s pošilja kvantizirano stanje
  (položaj, orientacija, hitrost, kotna hitrost, vhod) prek `room.send`. Tuji avti se izrišejo z interpolacijo
  (~100 ms zamika) in kratko ekstrapolacijo iz hitrosti; ob prevelikem odmiku gladka korekcija.
- **Trki med igralci:** lokalni avto trči v »kinematično« kopijo tujega (impulz dobi le lokalni avto); tuji avto dobi
  svoj impulz na svoji napravi iz sporočila o trku (`hit` z normalo in jakostjo, ki ga lastnik sprejme le, če sta avta
  res blizu v njegovem stanju). Cilj: trki so zabavni in ne teleportirajo. Zapiši, kaj si izbral in zakaj.
- **Host odloča:** odštevanje (`ui.countdown`, skupni začetni čas z izravnavo ure prek sporočil), škatle s powerupi
  (kdo jo je pobral prvi, kaj je dobil — iz seeda dirke), zadetke powerupov (izstrelke simulira host in pošilja stanje;
  zadetek potrdi host), vrstni red, prihode v cilj, konec dirke (npr. 30 s po prvem v cilju), rezultate (`ui.results`).
  **Boti** tečejo pri hostu in se pošiljajo kot igralci.
- **Preverjanje »na časten način«:** host zavrne nemogoče čase (pod zlatim × 0,8, manjkajoče kontrolne točke) in
  prevelike skoke položaja.
- **Prenos hosta** (`room.on('hostChanged')`): nov host prevzame bote, powerupe na progi in stanje dirke iz zadnjega
  znanega stanja (host ga redno pošilja vsem). **Ponovna povezava:** osvežitev → `joinRoom(hub.roomFromUrl())` →
  zahtevaj sinhronizacijo, avto se vrne na zadnjo kontrolno točko.
- **TV način** (neobvezno, priporočeno): host na TV-ju kaže **pogled od zgoraj** na celo progo z vsemi avti, igralci na
  telefonih vozijo s pogledom za avtom.
- Po dirki vsak igralec enkrat `hub.reportGame({ won: mesto === 1, players, score })`; XP prek `hub.awardXp`.

## 2. Urejevalnik prog
- `games/dirke/editor.html` po vzoru `games/krogla/editor*` (preberi ga): mreža od zgoraj, postavljanje kosov iz knjižnice
  (tla s površino, bloki, klančine, stene, pohištvo, powerupi, pospeševalniki, luže, luknje), vrtenje, višina,
  **risanje sredinske linije** (`path`) s klikom, kontrolne točke, start; predogled 3D in takojšnja testna vožnja.
- Validator iz 51 sproti (napake v slovenščini). Objava zahteva, da avtor progo **prevozi** (čas avtorja = `dev`,
  medalje iz `medalsFromDev`), kot pri Krogli.
- **Skupnostne proge** v Supabase: `dirke_community` (ali po vzoru tabel prog Krogle — preberi `supabase/games/krogla.sql`)
  v `supabase/games/dirke.sql`: objava prek RPC z omejeno velikostjo, všečki, prijava neprimernega, brskanje (novo,
  najboljše), lestvica po progi. Offline: lokalne proge.
- **Proga tedna:** izbrana iz skupnostnih (največ všečkov v prejšnjem tednu ali ročno), lestvica in naloga.

## 3. Trgovina
- Kozmetika za Avtomobilčke v `shared/cosmetics.js` in `shop_items` v `schema.sql` (`node tools/shop-sql.mjs`):
  barve karoserije, nalepke/vzorci, kolesa, antena z zastavico, sled za avtom (iskre, mehurčki, konfeti), hupa.
  Fizika ostane enaka za vse. Oprema prek `equip` RPC; v dirki v živo se vidi oprema drugih (pošlje se ob vstopu).

## Dosežki in naloge
- Dosežki: `prva-v-zivo` (odpelji dirko v živo), `zmaga-v-zivo` (zmaga z vsaj 3 ljudmi), `polna-soba` (dirka z 8 ljudmi),
  `graditelj` (objavi progo), `priljubljena` (tvoja proga dobi 10 všečkov), `proga-tedna-zlato`.
- Naloge: m »Odpelji dirko v živo« (`dirke:v-zivo`), h »Zmagaj dirko v živo«, w »Odpelji progo tedna« (`dirke:teden`).

## Testi
- Kvantizacija in dekodiranje stanja avta, interpolacija/ekstrapolacija, vrstni red ob prihodih, točke serije, odločanje
  hosta o powerupih (determinizem), validator za proge iz urejevalnika, preverjanje nemogočih časov.

## Prioritete, če zmanjkuje časa
1. Dirka v živo brez trkov in brez powerupov (ghosti v živo), prenos hosta, ponovna povezava.
2. Trki med igralci, powerupi pri hostu, boti pri hostu.
3. Urejevalnik in lokalne proge, nato skupnostne proge v Supabase.
4. Trgovina, proga tedna, TV način, dosežki.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija »Avtomobilčki«).

### Tehnično
- Vsa pravila iz `CLAUDE.md` in prompta 51 veljajo. Realtime: stanje prek `room.send`, ne v bazo za vsak tick.
- Lastne tabele v `supabase/games/dirke.sql` (idempotentno, RLS, predpona `dirke_`, `security definer` v `private`,
  ovojnice `security invoker` v `public`). Če imaš Supabase MCP orodja, poženi migracijo in preveri `get_advisors`;
  sicer napiši v `PROGRESS.md`, kaj mora uporabnik pognati.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124).
2. **Konzola brez napak** v igri, urejevalniku, trgovini in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni.
4. Multiplayer v **offline načinu** (`?offline=1`) v 2–3 ločenih oknih: ustvari sobo, pridruži se s kodo in prek
   `?room=`, odpelji dirko do konca s trki in powerupi, **odhod hosta sredi dirke**, osvežitev igralca, boti.
5. Urejevalnik: naredi progo, jo prevozi, objavi (offline lokalno; online, če je Supabase), odpelji jo v dirki v živo.
6. Telefon (375×812) in namizje (in TV pogled, če je narejen): zasloni, pregled, popravki.
7. `games.json` (način `realtime`, igralci 1–8, oznake, naloge), test sheme; `PROGRESS.md`, `games/dirke/README.md`,
   korenski `README.md`, **stanje prompta** (vrh, `prompts/README.md` z »Kaj lahko poženem zdaj«, `PREDLOGI-IGER.md`).
8. **Commit** na `main`. Ne pushaj.

V končnem odgovoru povzemi: kaj je narejeno, kako igrati z več igralci, kaj moram narediti v Supabaseu in kaj ni bilo
preverjeno.
