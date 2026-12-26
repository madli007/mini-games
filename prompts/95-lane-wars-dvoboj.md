# Prompt za AI agenta: Lane wars — dvoboj 1v1 online, liga in posnetki (5. del od 8)

> **Stanje:** 🔁 nadomeščeno 26. 12. 2026 — **ne izvajaj**; gradivo za fazo 09 [načrta](lane-wars/NACRT.md). Kjer se razlikujeta, velja načrt (popravki: »Gradivo za poznejše faze«).

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/95-lane-wars-dvoboj.md in ga v celoti izvedi.«**
>
> Ozadje: serija Lane wars, načrt v [`prompts/lane-wars/NACRT.md`](lane-wars/NACRT.md). Simulacija iz 26 je
> deterministična, ves vnos so ukazi s tickom. Ta del na tem zgradi **1v1 online** (pošiljajo se samo ukazi),
> **gledalce**, **ligo tedna** in **posnetke iger**.

---

## Najprej
- Preberi `prompts/lane-wars/NACRT.md` (»Enaki pogoji«), `games/lane-wars/README.md`, sekcijo v `PROGRESS.md` in
  razdelke »Spoznanja« spodaj.
- **Referenca za lockstep:** `games/alu-obramba/net.js`, `mp.js`, `versus.js` (lockstep z zamikom, hash, posnetek,
  prenos hosta — prompt 83) in `games/gneca/`, če ima dvoboj. Uporabi obstoječi vzorec, ne izumljaj novega omrežnega sloja.
  Če je skupen del smiseln v `shared/`, ga tja prestavi le, če ga lahko uporabita obe igri brez spremembe vedenja.

## Lockstep (pošiljajo se samo ukazi)
- Ukaz se izvede na **ticku T + zamik** (npr. 6 tickov ≈ 300 ms pri 20 Hz, prilagodljivo glede na ping), da ga drugi
  odjemalec prejme pravočasno.
- **Host je ura:** vsak tick (ali paket po 2 tickih) pošlje potrditev s seznamom ukazov obeh igralcev za ta tick; gost
  simulira le do zadnjega potrjenega ticka (če zaostaja, malo pospeši; če čaka, pokaže »čakam na povezavo …« po 1 s).
  Host preverja veljavnost ukazov (`commands.js`) — neveljavni se zavržejo enako na obeh straneh.
- **Hash stanja** vsakih ~2 s; ob razhajanju host pošlje **posnetek stanja** in gost nadaljuje iz njega (`console.warn`,
  v testih 0 razhajanj).
- **Ponovna povezava:** osvežitev strani → `joinRoom(hub.roomFromUrl())` → zahtevaj posnetek + nadaljuj.
- **Prenos hosta** (`room.on('hostChanged')`): preostali igralec postane ura in nadaljuje iz zadnjega potrjenega
  ticka; igra je med tem na pavzi. Če se odsotni ne vrne v 30 s, zmaga preostali (predaja). Gumb **Predaj**.
- **Skrit zavihek:** nadomeščanje zamujenih tickov (iz 26) mora delovati tudi v lockstepu.
- **Pavza:** vsak lahko zahteva, drugi potrdi (največ 3 na igro).

## Dvoboj
- Soba prek `hub.createRoom` / `ui.lobby` (koda, `?room=`). V lobbyju: izbira ljudstva (če 94 obstaja; hkrati in
  skrito, razkrije se ob začetku), zemljevid/steza, hitrost (×1 / ×1,5).
- **Enaki pogoji:** brez tehnološkega drevesa, vse enote in ljudstva odklenjena (glej `NACRT.md`).
- **Najboljši iz 3** (neobvezno v lobbyju), zamenjava strani po vsaki igri.
- **Hitri emoti** (👍 😅 🔥 😱 🏳️ 🎉), brez prostega besedila.
- **Gledalci** (do 8): dobivajo isti tok ukazov (ali redke posnetke) in samo izrisujejo; TV pogled z obema stranema
  in imeni (`ui.who(p)`).
- **Solo proti AI v istem zaslonu dvoboja** ostane kot vadba (že obstaja iz 26).

## Liga tedna
- Lestvica `hub.submitScore` s `seed` = `liga:<leto>-<teden ISO>`: vsak igralec po vsakem dvoboju odda svoj tedenski
  seštevek (npr. zmaga 3, poraz 1, predaja 0). Na časten način, kot vse lestvice v repoju.
- Prikaz v meniju z `ui.leaderboard`, zmagovalec prejšnjega tedna dobi značko v igri (dosežek `liga-tedna`).
- Če je za ligo res potrebna lastna tabela, gre v `supabase/games/lane-wars.sql` (idempotentno, RLS, advisors);
  najprej poskusi brez.

## Posnetki iger
- Posnetek = verzija simulacije + seed + začetne nastavitve (`mods`, ljudstva, cilji) + seznam ukazov s tickom.
  `replay.js`: predvajalnik s pavzo, ×1/×2/×4/×8, skok naprej (simulacija do ticka), časovnica s ključnimi dogodki
  (nova doba, sposobnost, padec stolpa).
- Shrani se **zadnjih 10 iger** (lokalno; to so ogledi, ne napredek) in **najboljši dnevni izziv** (online prek
  `cloud.js`, da ga vidiš na drugi napravi).
- **Deli posnetek:** stisnjena koda v URL (`?replay=`), če je dovolj kratka; sicer gumb »Kopiraj kodo«. Posnetek starejše
  verzije simulacije pokaže sporočilo »Posnetek je iz starejše verzije igre«.
- Posnetek dvoboja je enak tistemu, kar je šlo po omrežju (test: predvajanje da isti končni hash).

## Hub
- `hub.reportGame({ won, players, score })` za vsakega igralca enkrat na igro.
- **XP:** +60 za zmago v 1v1 (+ 20 za odigrano iz 26).
- **Dosežki:** `1v1-zmaga` (zmagaj online), `obrat` (zmaga po 0 : 1 v najboljšem iz 3), `liga-tedna`, `reziser`
  (oglej si posnetek do konca).
- `hub.reportEvent('lane-wars:mp-win', 1)`. Naloga: »Zmagaj dvoboj Lane wars«.
- `games.json`: `players` (1–2, do 10 z gledalci, kot je navada), `mode` `realtime`, oznake (`party`, `1v1`, kot obstaja v shemi).

## Testi
- Lockstep: dva simulirana odjemalca z enakimi paketi → enak hash; zamik in ponovno pošiljanje; posnetek po razhajanju;
  prenos hosta sredi igre; neveljaven ukaz se zavrže na obeh straneh.
- Posnetek: zapis → predvajanje → isti hash; kodiranje in dekodiranje kode; zavrnitev stare verzije.
- Liga: izračun tedna in seštevka.

## Kenney
Kenney: ne, ker ta del ne dodaja grafike ali zvoka (emoti so emoji).

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija »Lane wars«). Pravila repoja (`CLAUDE.md`) veljajo
v celoti; realtime stanje samo prek `room.send`, nič v bazo za vsak tick.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni.
4. Multiplayer v **offline načinu** (`?offline=1`) v 2 oknih (+ 1 gledalec): ustvari sobo, pridruži se s kodo in prek
   `?room=`, odigraj do konca (in najboljši iz 3), odhod hosta sredi igre, osvežitev strani gosta, predaja,
   **ni razhajanja hasha**. Uporabi ločena okna (zavihki v ozadju se upočasnijo).
5. Posnetek: odigraj igro, predvajaj jo, deli kodo in jo odpri v drugem oknu.
6. Izgled na **telefonu (375×812)** in **namizju** (in TV 1920×1080 za gledalca): posnetki zaslonov, preglej in popravi.
7. Posodobi `PROGRESS.md`, `games/lane-wars/README.md` (lockstep protokol, posnetki, liga), `games.json`, korenski
   `README.md` in **stanje prompta**: vrstica na vrhu → ✅ s commitom, `prompts/README.md` in »Kaj lahko poženem zdaj«,
   tabela in dnevnik v `prompts/lane-wars/NACRT.md`, oznaka pri točki 3 v `PREDLOGI-IGER.md`.
8. V `prompts/96-lane-wars-steze.md` dopiši **»Spoznanja iz 5. dela«** (omrežni model, kaj je treba za 4 strani).
9. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati s prijateljem, kaj ni bilo preverjeno (npr. pravi Supabase z več napravami).

---

## Spoznanja iz prejšnjih delov
_(26 doda sklic na »Spoznanja iz 1. dela« v 92; 94 dopiše »Spoznanja iz 4. dela«)_
