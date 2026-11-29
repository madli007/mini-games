# Prompt za AI agenta: Adventni koledar v hubu (1.–24. 12.) + dnevnik iger za letni povzetek

> **Stanje:** ✅ narejeno (commit `d2d3102`, 29. 11. 2026) — migracijo na Supabase je treba še pognati (`supabase/schema.sql`), glej `PROGRESS.md` (točka 64 v `PREDLOGI-IGER.md`)

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/49-adventni-koledar.md in ga v celoti izvedi.«**
>
> Ozadje: uporabnik (29. 11. 2026) želi adventni koledar na dashboardu: vsak dan od 1. do 24. decembra se odpre
> okence z mini izzivom v eni od obstoječih iger, za izziv so kovanci, za vztrajnost pa božična kozmetika, ki je
> drugače ni mogoče dobiti. Ta prompt doda tudi **dnevnik odigranih iger** (`play_log`), ki ga potrebuje letni
> povzetek (prompt 50); dnevnik mora začeti teči čim prej, zato je tukaj.

---

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija »Adventni koledar«: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

## Najprej preberi
1. `CLAUDE.md` — pravila repoja.
2. `shared/README.md` — predvsem »Kovanci, naloge, trgovina, kozmetika«, »Shranjen napredek igre«, »Dnevni seed«.
3. `shared/quests.js` (`gameEvents`, `applyEvent`, predloge iz `games.json`) — izzivi koledarja naj uporabijo **isti
   mehanizem dogodkov** (`play:<igra>`, `daily:<igra>`, `score:<igra>`, imena iz `hub.reportEvent`, `cmp`/`goal`).
4. `supabase/schema.sql`: `report_game`, `claim_quest`, `grant_coins`, `mg_meets`, `unlock_item`, `coin_ledger`,
   `mg_today` (datum po Europe/Ljubljana).
5. `dashboard.js` / `index.html` (kje so naloge — koledar gre blizu njih), `shared/cosmetics.js` + `tools/shop-sql.mjs`.

## Kaj zgraditi

### 1. Podatki izzivov: `shared/advent.json`
- 24 vnosov: `{ "day": 1, "game": "skoki", "text": "Na Planici preskoči 200 m", "event": "skoki:k", "cmp": "gte",
  "goal": 200, "coins": 30 }` (polja kot pri predlogah nalog v `games.json`; `target` neobvezno za »N-krat«).
- Uporabi **samo dogodke, ki jih igre res pošiljajo** (`grep -rn "reportEvent(" games shared` + splošni iz
  `gameEvents`). Če katera igra za lep izziv potrebuje nov dogodek, ga dodaj v igro (majhna sprememba), sicer ne.
- Igre z `"status": "live"` v `games.json`: reakcija, pinball, bozicni-pinball, ladjice, krogla, rusilec,
  zaporedje, herodle, frnikole, skoki, ustavi-uro, gneca. **Vsaka vsaj enkrat**, nobena več kot trikrat.
- Težavnost raste skozi mesec (1.–7. lahko, 8.–17. srednje, 18.–24. težje), ob **vikendih** (5.–6., 12.–13., 19.–20.)
  multiplayer izzivi (`mp`, `party`, `win`), ki jih lahko narediš s prijatelji. **24. 12.:** božični izziv v
  Božičnem pinballu. Vsak izziv mora biti izvedljiv v ~5–15 minutah za povprečnega igralca — preveri pragove
  z obstoječimi lestvicami / logiko igre, ne ugibaj.
- Kovanci na okence 20–50 (več proti koncu), skupaj ≈ 800. Preveri simulacijo ekonomije (`tests/`), da ne podre ravnotežja.

### 2. Logika: `shared/advent.js` (čista, s testi)
- `adventDay(dateStr)` → 1–24 ali `null` (samo december; datum po Europe/Ljubljana, kot `hub.dailySeed()`).
- `challengeFor(day)`, `applyAdventEvent(challenge, progress, ev)` (prek `applyEvent` iz `quests.js`, ne podvajaj),
  `milestones(openedCount)`.
- **Pravila:** okence se odpre le na svoj dan (00:00–23:59 po Ljubljani). **Zamujenih okenc ni mogoče odpreti** za nazaj,
  na koledarju ostanejo zaklenjena (siva, z napisom »zamujeno«). Prihodnja okenca so zaprta in ne kažejo izziva.
- **Testni datum:** `?datum=2026-12-05` deluje **samo** z `?offline=1` (za preverjanje), nikoli na Supabaseu.

### 3. Hub
- `hub.getAdvent()` → `{ year, today, days: [{ day, game, text, goal, coins, state: 'locked'|'open'|'done'|'claimed'|'missed', progress }], opened, milestones, friends }`
  in `hub.claimAdvent(day)`; `hub.onAdvent(cb)`.
- Napredek današnjega izziva se posodablja **sam** ob `hub.reportGame` / `hub.reportEvent` (igre ne spreminjaš) —
  podobno kot naloge, toast »🎄 Adventni izziv opravljen — prevzemi nagrado«.
- Shranjevanje: napredek in prevzeta okenca **online** (`game_saves` prek `hub.loadSave/writeSave`, `game: 'hub'`,
  `slot: 'advent-2026'`, ali lastna vrstica v tabeli — po presoji; ne samo `localStorage`). Prevzem nagrade je **RPC**.
- Oba adapterja (`adapters/supabase.js`, `adapters/local.js`) z enakim vedenjem.

### 4. SQL (`supabase/schema.sql`, idempotentno)
- `private.claim_advent(p_day int)` + `public` ovojnica (`security invoker`): preveri, da je `mg_today()` v decembru
  in je `extract(day) = p_day` (1–24), da okence še ni prevzeto (`coin_ledger` `reason = 'advent'`, `ref = 'advent:2026-12-05'`
  — dodaj unikatni delni indeks ali preverjanje pod `for update`), in podeli kovance iz tabele v funkciji (ne iz klienta).
  Kovanci koledarja **niso pod dnevno mejo** (kot naloge). Napaka: `not_today`, `claimed`, `invalid`.
- Izpolnitev izziva je »na časten način« (kot naloge: klient sporoči napredek), RPC preveri le datum in enkratnost.
- **Odklep kozmetike:** razširi `private.mg_meets` z `{"advent": N}` → število prevzetih okenc tega leta ≥ N.
- Migracijo poženi prek Supabase MCP in preveri `get_advisors` (security + performance).

### 5. Božična kozmetika (`shared/cosmetics.js` + `node tools/shop-sql.mjs --write`)
- Mejniki po številu **odprtih (prevzetih) okenc**, `price: 0`, `unlock: { advent: N }`, niso v dnevni ponudbi:
  - 6 → emoji/značka »🎄 Smrečica«, 12 → ozadje »Snežni metež«, 18 → okvir »Lučke« (animiran, spoštuje
    `prefers-reduced-motion`), 24 → naslov »Adventni mojster« + zmagovalni učinek »Sneženje« (`win`).
  - Imena in videz po presoji, v slogu obstoječe kozmetike; vse narisano s CSS/SVG/emojiji, brez tujih slik.
- V trgovini in garderobi se vidi pogoj (»Odpri 12 okenc adventnega koledarja«) in napredek. Po 24. 12. jih ni več
  mogoče odkleniti (dodaj pogoj leta ali to vedenje zapiši).

### 6. Dashboard
- Kartica **»Adventni koledar«** nad nalogami (od 1. do 26. 12.; pred 1. 12. majhen napovednik »Od 1. decembra …«,
  po 26. 12. se skrije). Mreža 24 okenc (6 × 4 na namizju, 4 × 6 na telefonu), **premešan vrstni red številk**
  (fiksen, ne naključen ob vsakem nalaganju), kot pravi koledar.
- Današnje okence utripa; klik odpre `ui.modal`: izziv, napredek, gumb **»Igraj«** (povezava na igro) in
  **»Prevzemi«**, ko je opravljeno. Animacija odpiranja vratc (CSS 3D obrat), snežinke ob prevzemu.
- Pod mrežo: mejniki s predogledom kozmetike in »Danes je okence odprlo N prijateljev« (iz javnih podatkov, ki že
  obstajajo; če jih ni, dodaj minimalen RPC s številom, brez imen — ali izpusti in zapiši).
- Telefon 375 px in namizje, vse besedilo v slovenščini.

### 7. Dnevnik iger za letni povzetek (`play_log`) — priprava za prompt 50
- Tabela `public.play_log` (`id`, `user_id`, `day` (Ljubljana), `game`, `players`, `won`, `score int null`,
  `room text null`, `created_at`), indeks `(user_id, day)`, RLS: vsak bere **samo svoje** vrstice, pisanje **samo
  prek `report_game`** (brez `insert` pravice za `authenticated`).
- `report_game` dobi neobvezna parametra `p_score int default null`, `p_room text default null` in vedno zapiše vrstico
  (tudi ko je dnevna meja kovancev dosežena). Stara signatura: `drop function if exists` + nova, posodobi ovojnico,
  adapterje in `hub.reportGame` (podaj `score` in kodo sobe, če obstaja — `room` je že znan v `shared/room.js`).
- Lokalni adapter: isti dnevnik v `localStorage` (`db:play_log`, zadnjih ~5000 vrstic).
- Ne briši starih vrstic (letni povzetek jih potrebuje); zapiši v `PROGRESS.md`, da se lahko kasneje dodaja čiščenje
  starejših od 2 let.

## Testi (`tests/tests.js`)
- `adventDay` (30. 11., 1. 12., 24. 12., 25. 12., prestopno leto, polnoč po Ljubljani), stanja okenc (zamujeno, danes,
  prihodnje), `applyAdventEvent` za `gte`/`lte`/`target`, mejniki.
- `advent.json`: 24 dni, vsak dan enkrat, vsaka `live` igra vsaj enkrat, vsak `event` obstaja v kodi igre ali
  `gameEvents` (test z naborom znanih dogodkov), vsota kovancev v mejah.
- Lokalni adapter: `claimAdvent` dvakrat → `claimed`; drug dan → `not_today`; `play_log` se zapiše ob `reportGame`.
- Simulacija ekonomije ostane zelena.

## Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124).
2. Konzola brez napak na dashboardu, v trgovini in v vsaj treh igrah.
3. `node tests/run-node.mjs`, `tests.html`, `node games/pinball/tests/run-node.mjs`.
4. `?offline=1&datum=2026-12-01`, `…-12-06` (vikend, MP izziv v 2 zavihkih), `…-12-24`, `…-11-30` (napovednik),
   `…-12-27` (skrito): odpri okence, opravi izziv v igri, prevzemi, osveži stran (stanje ostane), poskusi zamujeno okence.
5. Na Supabaseu (če imaš MCP): `claim_advent` z napačnim dnem vrne napako, `play_log` se polni, advisors brez novih opozoril.
6. Telefon (375×812) in namizje: posnemi zaslone, sam jih preglej in popravi.
7. Posodobi `shared/README.md` (razdelek »Adventni koledar« in `play_log` pri `reportGame`), `README.md`, `PROGRESS.md`
   in stanje prompta (vrh prompta → ✅ s commitom, `prompts/README.md` tabela in »Kaj lahko poženem zdaj«, točka 64 v
   `PREDLOGI-IGER.md`).
8. **Commit** na `main` z opisnim sporočilom v slovenščini. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, kateri so izzivi po dnevih, kaj (če kaj) moram narediti v
Supabaseu in kaj ni bilo preverjeno.
