# Prompt za AI agenta: Letalska patrulja — 8 novih nivojev, co-op, dvoboj, tekma v živo, trgovina (2. del)

> **Stanje:** ✅ izvedeno 5. 12. 2026 (commit `445eb3f`)

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/59-patrulja-coop.md in ga v celoti izvedi.«**
>
> Ozadje: točka 74 v `PREDLOGI-IGER.md`. 1. del (prompt 58) naredi igro `games/patrulja/`: navpični strelec v
> slogu C64 z 8 nivoji, saltom, nadgradnjami, šefoma Velikan in Leteča trdnjava, dnevnim nivojem, vadbo, posnetkom
> vnosov in napredkom online. Pravilo iz 1. dela velja še naprej: občutek C64 klasike, a **vse naše** (ime, svet,
> letala, šefi, nivoji, grafika, glasba); brez resničnih držav, zastav, letal in bitk.
>
> **Spoznanja iz 1. dela (prompt 58, 5. 12. 2026):**
> - **Moduli:** `sim.js` (`simInit({ seed, mode, level, lives, god, infLoops })`, `simStep(s, mask)` → dogodki, `summary`,
>   `stateHash`, `simSkipTo`, `levelDef`, `runLevels`), `paths.js` (Bezier z dolžino loka, `pointAt`, `entrySide`),
>   `waves.js` (17 vzorcev, `needsWarn`, `markable`), `enemies.js`, `levels/0N.js` + `levels/index.js`, `daily.js`,
>   `bosses/velikan.js`, `bosses/trdnjava.js` (vmesnik `init/step/hit/onPartDown/totalHp`, `api.spawn` za ose iz hangarja),
>   `bosses/draw.js` (oba šefa in Kragulj), `score.js`, `replay.js`, `bot.js` (`makeBot`, `botRun`), `engine.js`
>   (`play(o)`: rAF z akumulatorjem, pause/resume/quit/setSpeed), `input.js`, `draw.js`, `audio.js`, `cloud.js`, `ui-game.js`,
>   `game.js`. Vse številke so v `balance.js`.
> - **Format nivoja:** `{ n, name, theme, length, diff, boss, hint?, badges, waves: [{ t, w, m, x, k }] }` (t v sekundah, w id
>   vala, m zrcalno, x zamik, k označena formacija). Val: `{ type, path, n, gap, dx, mode: 'path'|'chase'|'ship'|'kragulj', diff, weight }`.
>   Teme: zaliv, laguna, otoki, meglica, greben, nevihta, vulkan, trdnjava (`THEME` v `draw.js`).
> - **Vnos:** maska L=1, R=2, U=4, D=8, FIRE=16, LOOP=32 (`IN` v `sim.js`). Igralec je zdaj en sam (`s.p`); za co-op ga razširi
>   v seznam igralcev z masko na igralca (lockstep: vsak korak potrebuje maske obeh).
> - **Stanje simulacije** je čist JSON, RNG (mulberry32) je v stanju (`s.rs`), brez `Math.random`; velikost < 40 kB (test) —
>   primerno za občasni posnetek stanja ob prenosu hosta in za primerjavo `stateHash`.
> - **Posnetek:** RLE `<2 hex maska><dolžina base36>`, ločeno s piko; `{ v:1, seed, mode, level, inf, inputs, score, frames }`,
>   koda base64url ≤ 10 kB (`toCode/fromCode`, `validReplay`, `simulate`). Posnetek najboljšega dnevnega teka je v `game_saves`
>   (`patrulja:replay:<uid>`), zadnji tek le lokalno.
> - **Izmerjena težavnost** (bot brez izogibanja, zadetki na nivo, 200 semen): 0,7 / 1,9 / 2,1 / 7,2 / 4,9 / 7,1 / 4,5 / 4,2;
>   bot z izogibanjem preživi 1. nivo 200/200. Nivoji 9–16 naj začnejo pri težavnosti 8. nivoja.
> - **Odstopanja od prompta 58:** Kragulj je sovražnik z načinom `kragulj` (ne ločen šef v `bosses/`); izris šefov je v enem
>   `bosses/draw.js`; izenačenja na dnevni lestvici so zakodirana v spodnjih dveh mestih točk (vse točke so večkratniki 50,
>   `+ min(49, pct/2,05)`, prikaz odreže); tedenska naloga je »12 pristalih nivojev« (`patrulja:landed`), ker je `target` ≤ 100;
>   adventni dan 13 je izziv Patrulje. Retro moduli (`palette`, `font`, `gfx`, `crt`, `sid`) so v `shared/retro/`.
> - **Testi:** `tests/patrulja.js` (14), število semen iz `ctx.patruljaSeeds` (Node 200, brskalnik 30).
> Pred začetkom preberi `games/patrulja/README.md` in sekcijo igre v `PROGRESS.md`; če se kaj spodaj ne ujema z
> dejansko kodo, velja koda in to zapiši.

---

## Kaj dodaš

### 1. Nivoji 9–16 in konec kampanje
Kampanja ima zdaj **16 nivojev**; Leteča trdnjava, ki je v 8. nivoju pobegnila, je cilj.
9. **Ledeno morje** — ledene plošče in sneg (bela/modra paleta), nov sovražnik **Albatros** (jadralni bombnik, ki
   spušča počasne mine, ki jih lahko sestreliš).
10. **Nočna patrulja** — temno morje, reflektorji z ladij (če te ujame snop, pridejo Sršeni), svetleči izstrelki.
11. **Kanjon otokov** — ozek prehod med skalami (stene ob straneh zožijo polje; trk s steno = zadetek).
12. **Konvoj** — Topovnjače in oklepna ladja; **šef: Morski orel** — velik hidroplan, ki potopi in vzleti (ko je na
    vodi, je ranljiv le del).
13. **Viharni pas** — veter, ki rahlo zanaša letalo (deterministično, prikazan s puščico), strele kot ovira z opozorilom.
14. **Zračna luka armade** — balonske pregrade (statične ovire z vrvmi), Ose vzletajo s ploščadi.
15. **Nad oblaki** — skoraj brez morja, dve plasti oblakov, roji Os in Sršenov, nov **Jastreb** (hiter lovec,
    ki pride od zadaj in naredi luping).
16. **Leteča trdnjava — finale** — večdelni boj v treh fazah (zunanji stolpi in hangarji → odprt pokrov s
    topom, ki meri → jedro, ki se vrti in strelja spirale), po zmagi **zaključna sekvenca** (trdnjava pade v
    morje, praznovanje na nosilki, odjavna špica s statistiko celotne kampanje).
- Po 16. nivoju **2. krog** (kot v arkadnih klasikah): kampanja se nadaljuje od 1. nivoja, hitrejši izstrelki in
  gostejši valovi (faktor v `balance.js`, z zgornjo mejo), faktor točk ×2.
- Lestvica `kampanja` ostane (zdaj čez 16 nivojev); dodaj lestvico »najdlje prišel« (nivo + krog).
- Novi sovražniki in šefi gredo v obstoječi format (`enemies.js`, `levels/NN.js`, `bosses/`); dnevni generator
  lahko uporabi tudi nove valove in šefa Morski orel.

### 2. Co-op za 2 igralca (v živo)
- Dve letali (drugo z drugačno barvno shemo), skupna kampanja ali dnevni nivo v co-op načinu (ločena lestvica
  `coop`, rezultat = skupne točke; vsak vidi tudi svoje). Vsak ima svoja življenja in salte; ko eden izgubi vsa
  življenja, lahko gleda in se **vrne**, če drugi pobere posebno značko »rešitev« (ali ob začetku naslednjega nivoja
  z enim življenjem). Nadgradnje dobi tisti, ki pobere značko.
- **Host-authoritative:** host poganja simulacijo (`sim.js` z dvema igralcema), gost pošilja svojo masko vnosov
  (`room.send`, paketno vsake 2–3 sličice z zaporedno številko), host pošilja **posnetke stanja** 15–20 Hz
  (zmanjšano stanje: letala, sovražniki, izstrelki, točke; delta ali kvantizirano, izmeri velikost). Gost svoje
  letalo napoveduje lokalno in ga gladko popravlja, ostalo interpolira med posnetki. Zakasnitev do ~150 ms mora biti
  igralna; sovražne izstrelke za gosta preverja host (pošten »hit« po hostovem stanju, z rahlo manjšim hitboxom gosta).
- **Prenos hosta** (`room.on('hostChanged')`): nov host nadaljuje iz zadnjega posnetka (posnetek mora vsebovati
  celotno stanje simulacije, vključno z RNG in položajem v časovnici valov). **Ponovna povezava:** osvežitev →
  `joinRoom(hub.roomFromUrl())` → zahteva celotnega stanja od hosta.
- Lobby z `ui.lobby` (2 igralca), izbira nivoja (najvišji, ki ga ima odklenjenega host), premor za oba.
- Če je čista simulacija dovolj deterministična in posnetki stanja preveliki, je dovoljen **lockstep z vnosi**
  (vzorec iz Gneče, prompt 44), vendar zapiši, zakaj, in ohrani prenos hosta.

### 3. Dvoboj in Patruljna tekma (do 10 v živo)
- **Dvoboj:** oba igrata **isti seed** (dnevni nivo ali izbran nivo) vsak zase; med igro vidiš nasprotnikov
  rezultat, odstotek in življenja v živo (`room.send` 2–4 Hz) in majhen »radar« z njegovim položajem.
- **Patruljna tekma (3–10 igralcev):** isti nivo, vsi hkrati, lestvica v živo ob strani (TV pogled za hosta z
  `?tv=1`: velika lestvica in ime vodilnega), zmaga najvišji rezultat; kdor izgubi vsa življenja, gleda.
- Konec z `ui.results` (vsi igralci z `ui.who(p)`), `hub.reportGame` enkrat na igralca.

### 4. Posnetki najboljših (replay iz vnosov)
- Najboljši dnevni tek vsakega igralca se **objavi** prek `hub.saveGhost({ level: 'dnevni:<datum>', timeMs: točke,
  data: posnetek, order: 'desc' })` (zato je ghost »več je bolje«). To zahteva `supabase/games/patrulja.sql`
  (kopija `supabase/games/skoki.sql` z zamenjano predpono: `patrulja_ghosts`, RPC `patrulja_save_ghost` z
  zavrnitvijo nemogočih rezultatov in prevelikih podatkov). Če imaš Supabase MCP orodja, ga poženi kot migracijo in
  preveri `get_advisors`; sicer napiši v `PROGRESS.md`, kaj mora uporabnik pognati.
- Na lestvici dnevnega nivoja klik na vrstico (`onRow`) **predvaja posnetek** tega igralca v retro predvajalniku
  (hitrost ×1/×2, preskoči na šefa). Enako za lestvico kampanje (posnetek najboljšega teka, če je pod mejo velikosti).

### 5. Kozmetika letala v trgovini
- Nov vnos v `GAME_SLOTS` za `patrulja` (npr. `['plane', 'trail', 'loop']`): **barvna shema in oznake letala**
  (vsaj 6, ena brezplačna privzeta), **sled** (dim, iskre, mehurčki), **učinek salta** (zvezdice, mavrična sled).
  Samo videz — hitbox in hitrost enaka za vse. Predmeti v `GAME_ITEMS` z `value.swatch` / `value.icon` za predogled
  v trgovini; v igri jih nariši v 16-barvni paleti. Opremljeni predmeti so vidni tudi pri drugem letalu v co-opu,
  v radarju dvoboja in v predvajanih posnetkih (`cosmetics.gameItemOf`).
- SQL katalog: `node tools/shop-sql.mjs --write` (blok GAME_ITEMS v `schema.sql`), preveri test kataloga.
  Pazi na `$` v SQL nizih pri zamenjavah (uporabi orodje, ne `-replace`).
- Nekaj predmetov naj bo **odklep z dosežkom** (npr. zlata Lastovka za `trdnjava-finale`).

### 6. Hub (dopolni)
- **Dosežki:** `finale` (premagaj Letečo trdnjavo v 16. nivoju), `drugi-krog`, `krilni-par` (končaj nivo v co-opu,
  ne da bi kdo izgubil življenje), `resitelj` (v co-opu vrni soigralca), `zmagovalec-tekme` (zmagaj Patruljno tekmo
  s vsaj 3 igralci), `morski-orel`.
- **XP:** +60 za finale, +20 za zmago v dvoboju/tekmi, co-op enako kot solo.
- `hub.reportEvent`: `patrulja:coop`, `patrulja:duel-win`, `patrulja:finale`; nove naloge v `games.json`
  (npr. m »Končaj nivo v co-opu«, h »Zmagaj Patruljno tekmo«).
- V `games.json` posodobi `players` (1–10), `mode` in opis (co-op, dvoboj, tekma).

### Testi (dopolni `tests/patrulja.js`)
- Determinizem in poštenost za nivoje 9–16 in 2. krog (iste meje kot v 1. delu); bot z nesmrtnostjo premaga
  Morskega orla in finale v časovni omejitvi z osnovnim strelom.
- Sim z dvema igralcema: determinizem, ločena življenja in salti, značka »rešitev«, nadgradnje gredo pobiralcu.
- Posnetek stanja: serializacija → deserializacija → nadaljevanje da enak hash kot neprekinjena simulacija
  (pogoj za prenos hosta); velikost posnetka pod mejo.
- Posnetek vnosov s ghost API: kodiranje/dekodiranje, preverjanje velikosti.
- Kozmetika: vsi `GAME_ITEMS` za `patrulja` imajo veljaven slot in so v SQL bloku.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija za to igro: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja.
2. `shared/README.md` — API (`hub`, `room`, `ui`), zlasti sobe, prenos hosta, ghosti in »Predmeti za posamezne igre«.
3. `games/patrulja/README.md` in sekcijo igre v `PROGRESS.md`.
4. `games/reakcija/` — multiplayer s prenosom hosta; `games/gneca/` (če je prompt 44 narejen) — lockstep in hash;
   `supabase/games/skoki.sql` — ghosti »več je bolje«.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri, v trgovini in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni (tudi vsi obstoječi testi).
4. Z `?debug=1` preveri vse nove nivoje, Morskega orla, finale z zaključno sekvenco in prehod v 2. krog.
5. Multiplayer v **offline načinu** (`?offline=1`) v 2–3 zavihkih (ali ločenih oknih): co-op (ustvari sobo, pridruži
   se s kodo in prek `?room=`, odigraj nivo do konca, rešitev soigralca, **odhod hosta sredi nivoja**, osvežitev gosta),
   dvoboj do konca, Patruljna tekma s 3 igralci in `?tv=1`.
6. Posnetek z lestvice se predvaja (offline ghost adapter); kozmetika se vidi v trgovini, v igri, pri drugem letalu
   in v posnetku.
7. Izgled na **telefonu (375×812)** in **namizju**: posnemi zaslone, sam jih preglej in popravi, kar je neurejeno.
8. Posodobi `games.json`, `PROGRESS.md`, `games/patrulja/README.md` (co-op protokol, posnetek stanja, ghosti,
   kozmetika), korenski `README.md` in **stanje prompta**: vrstica na vrhu → ✅ s commitom, vrstica v
   `prompts/README.md` (in seznam »Kaj lahko poženem zdaj«: odstrani 59), oznaka pri točkah 74 in 29 v
   `PREDLOGI-IGER.md` in vrstica v pregledu stanja na vrhu.
9. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati co-op/dvoboj/tekmo, kaj moram narediti v Supabaseu
(`patrulja.sql`, `schema.sql` za trgovino) in kaj ni bilo preverjeno.
