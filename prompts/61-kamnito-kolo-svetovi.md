# Prompt za AI agenta: Kamnito kolo — nova sveta, šefi, ghosti prijateljev, dirka v živo, trgovina (2. del)

> **Stanje:** ✅ narejeno (commit `fe8bd82`)

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/61-kamnito-kolo-svetovi.md in ga v celoti izvedi.«**
>
> Ozadje: točka 72 v `PREDLOGI-IGER.md`. 1. del (prompt 60) naredi igro `games/kolo/`: Kremen na kamnitem
> enokolesu, 5 stopenj hitrosti, skok z dolžino glede na hitrost, sklon, 6 odsekov (gozd, reka želv, pečine, jama,
> pobočje, vulkan) s šefom Grabežem, Pot, moderna vožnja, dnevna proga iz vzorcev, vadba, lastni ghost, posnetek
> vnosov in napredek online. Pravilo iz 1. dela velja še naprej: občutek C64 klasike (B.C.'s Quest for Tires),
> a **vse naše** (ime, junak, liki, svet, ovire, grafika, glasba).
>
> **Spoznanja iz 1. dela (prompt 60, commit `4dd3b93`):**
> - **Moduli** (`games/kolo/`): `balance.js` (vse konstante), `ground.js` (profil tal: `flat`/`slope`/`gap`/`water`/`lava`),
>   `obstacles.js` (`TYPES` z `kind`: solid/platform/pickup/chase/mark/deco; `prepare`, `boxes`, `triggers`, `platformAt`,
>   stanja `turtleState`/`logLeft`/`dropState`/`stalState`/`batPos`/`geyserState`), `patterns.js` (45 vzorcev),
>   `track.js` (`build(meta, pieces)`), `sections/0N-*.js` + `index.js` (`SECTIONS`), `daily.js`, `bosses/grabez.js` (+ `.draw.js`),
>   `sim.js` (`simInit`, `simStep`, `simClone`, `simSkipTo`, `summary`, `stateHash`), `bot.js`, `replay.js`, `ghost.js`,
>   `engine.js`, `draw.js`, `sprites.js`, `audio.js`, `input.js`, `cloud.js`, `score.js`, `ui-game.js`, `game.js`.
> - **Fizika:** celoštevilsko, `SUB` = 64 podenot/px, 60 Hz, brez naključja. Stopnje `GEARS` = [80, 112, 144, 176, 208]
>   podenot/sl.; skok 44 sl., višina 28 px → **dolžina 55 / 77 / 99 / 121 / 143 px**; med skokom se hitrost ne spremeni;
>   4 sl. na tleh pred skokom, medpomnilnik 4 sl., brez »coyote time«; klanec ±16; sklon vsakih 40 sl. stopnja nižje.
>   Valeči kamen 140 podenot/sl. (stopnja 3 = 144 mu uide). Polje ostane 320×200 + HUD 24.
> - **Maska vnosov:** `FAST` 1, `SLOW` 2, `JUMP` 4, `DUCK` 8 (`IN` v `sim.js`). Nova mehanika (liana, zalet) naj
>   ne doda bitov, če ni nujno — posnetki v1 ostanejo veljavni.
> - **Odsek:** `build({ id, n, name, theme, h0?, boss?, bossHits?, targetTime?, autoCp? }, '"NAPIS^ 60 kamen 160 cp zelva …')`
>   — beseda = vzorec, število = ravnina (px), `cp` = kontrolna točka, `"BESEDILO_Z_PODČRTAJI` + `^`/`v`/`>` = napis.
>   `track.js` sam doda razmik (`SPACING` 90 + `PER_GEAR` 64 na stopnjo razlike med izstopom in vstopom), `pre`
>   (vzorci s časovanjem: 200 px) in samodejne kontrolne točke (~1800 px; ne v `noCp` vzorcih). **Vzorec:**
>   `P(id, teme, težavnost 1–3, vstop [min,max], izstop [min,max], dolžina, tla, ovire, dodatno)`. Nova tema: dodaj jo v
>   `THEMES` (`patterns.js`), `THEME` v `draw.js` (barve neba, gora, tal) in `rideSong` v `audio.js`.
> - **Ovire:** periodične so funkcija ure odseka `s.t` (in `off`), sprožene si zapomnijo sličico v `s.trig[i]`; ploščadi
>   (želva, hlod) nosijo Kremena s `flow`. Nove ovire: tip v `TYPES`, `widthOf`, `boxes`, po potrebi `triggers`/`platformAt`.
> - **Posnetek:** RLE `"<maska hex><dolžina base36>"` ločeno s piko; tek `{ v: 1, seed, mode, start, inf, inputs, score, frames }`
>   (`?replay=<base64url>|zadnji|dnevni`, dnevni < 8 kB); **ghost odseka** `{ v: 1, n, inputs, frames }` = lastna simulacija
>   (vadba odseka `n` od uvoda) v koraku z igralcem — za ghoste prijateljev uporabi isti format (≤ 6000 znakov).
>   `n` je zdaj 1–6; s 3 svetovi ga razširi (ali uporabi `id` odseka) in povečaj `VERSION`.
> - **Napredek** (`cloud.js`, slot `napredek` v `game_saves`): `reach`, `best`, `secs`, `boss`, `modern`, `daily`, `dayrep`,
>   `ghost1..6`, `stats` — `NSEC` = 6 pri razširitvi na 18 popravi. Lestvice: `pot` (desc), `moderna` (ms, asc),
>   dnevna (`score·1000 + 999 − s`), `odsek:N` (ms, asc); `ui.leaderboard` ima zdaj `order` po zavihku.
> - **Izmerjeno (bot):** odseki 78 / 63 / 52 / 80 / 70 / 58 s, cela Pot 401 s brez padca (55.340 točk), dnevna ~208 s;
>   dnevni 1.–2. odsek brez napake 98/100 semen. Bot: DFS po kosih 8 sl., globina 40, proračun 60.000 (časovni vzorci
>   z želvami potrebujejo včasih več — test vzorcev uporablja 300.000). Testi: `tests/kolo.js` (25).
> - **Konec 1. dela:** Grabež spusti žar in »odleti proti severu« (zaključni napis); dosežek `zar` = »Žar je doma«.
>   Dnevna proga: finale Grabež (2 preskoka) ali »zadnji skok«. Adventni dan 20 je Kamnito kolo.
> - **Ni narejeno / ni preverjeno v 1. delu:** pravi telefon in igralni plošček, zvok na napravi, Supabase sinhronizacija
>   z dveh naprav (vse samo offline adapter). Lastnih tabel ni (`supabase/games/kolo.sql` je nov v tem delu).
> Pred začetkom preberi `games/kolo/README.md` in sekcijo igre v `PROGRESS.md`; če se kaj spodaj ne ujema z
> dejansko kodo, velja koda in to zapiši.

---

## Kaj dodaš

### 1. Dva nova sveta in konec zgodbe
Pot ima zdaj **3 svetove po 6 odsekov** (1. svet = odseki iz 1. dela). Med svetovi preprost **zemljevid** v retro
slogu (pikčasta pot, Kremen na kolesu se pelje do naslednjega sveta), Nadaljuj začne na začetku izbranega
odklenjenega odseka. Grabež, ki je na koncu 1. dela odletel proti severu, je cilj.

**2. svet — Ledena doba** (Grabež beži čez zamrznjeno dolino):
1. **Snežna ravnica** — zameti (upočasnijo kot klanec), ledene skale, sneženi kepe, ki se kotalijo naprej in rastejo.
2. **Zamrznjeno jezero** — **led drsi**: zavora deluje z zamikom, hitrost se spreminja počasneje (deterministično,
   parameter v `balance.js`); razpoke, ki se odprejo pod težo (opozorilo: pokanje), luknje z vodo.
3. **Ledene sveče** — jama z ledenimi kapniki in nizkim stropom, drsni odseki, kapniki, ki padejo za tabo.
4. **Mamutova pot** — čreda **mamutov** prečka pot v ritmu: med njihovimi nogami greš s sklonom in pravo hitrostjo
   (noge so ovire, trebuh nizek strop) ali počakaš za čredo.
5. **Plaz** — snežni plaz od zadaj (kot valeči kamen, a se ga ne da ustaviti; minimalna hitrost raste skozi odsek),
   preskoki čez razpoke.
6. **Ledeniški prelaz** — **šef: Mrazoklun**, Grabežev sorodnik iz ledu (izmišljen), ki leti nad progo in spušča
   ledene kocke (sence), v treh fazah zapre pot z ledeno steno, ki jo razbiješ z zaletom pri najvišji hitrosti
   (to je nova mehanika: **zalet** — hitrost 5 vsaj 1 s pred steno).

**3. svet — Pradavna močvirja in Grabežev vrh** (konec zgodbe):
1. **Močvirje** — blato upočasni, lokvanji kot plavajoče platforme (se potopijo, ko stojiš predolgo), žabe skačejo čez progo.
2. **Brontozavrov most** — vožnja **po vratu in hrbtu** velikanskega dinozavra, ki počasi dviga in spušča vrat
   (premikajoča se tla, klanec, ki se spreminja), z repa skok na breg.
3. **Liane** — nova mehanika **ulov liane**: skoči v pravem trenutku, Kremen se z enokolesom vred zaniha in na
   vrhu zamaha samodejno spusti; dolžina leta je odvisna od hitrosti ob ujetju (ostane pri ideji »hitrost = dolžina«).
4. **Gejzirji in para** — gejzirji, ki te **dvignejo** (pravi tajming = dolg skok čez prepad, napačen = trk s
   stropom), oblaki pare zakrijejo del zaslona.
5. **Pterozavri** — leteči napadalci v valovih (s senco), pečine, ki se podirajo za tabo.
6. **Grabežev vrh** — **končni šef: Grabež v gnezdu** — večfazni boj: (1) beg po spiralni poti navzgor, Grabež meče
   jajca; (2) preskoki čez Grabeža ob pravi hitrosti (kot v 1. delu, a hitreje in z vabami); (3) žar pade iz kljuna,
   ujeti ga moraš v skoku pred koncem prepada. Po zmagi **zaključna sekvenca** (vrnitev v Kamnišče, vas ob žaru,
   Kremen izdela **drugo kolo** — namig na dvokolo), odjavna špica s statistiko celotne Poti.

- Po koncu Poti **2. krog** (kot arkadne klasike): Pot znova od 1. odseka, ovire hitrejše/gostejše (faktor v
  `balance.js` z zgornjo mejo), faktor točk ×2.
- Lestvica `pot` ostane (zdaj čez 18 odsekov); dodaj lestvico »najdlje prišel« (svet, odsek, krog).
- Nove ovire, sveti in šefi gredo v obstoječi format (`obstacles.js`, `sections/`, `patterns.js`, `bosses/`);
  dnevni generator lahko uporabi tudi nove vzorce (tema sveta naključno iz seeda, z odklenjenimi mehanikami za vse
  enako — dnevna proga ne sme zahtevati mehanike, ki je igralec še ni videl, razen z napisom-uvodom na začetku).
- Poštenost iz 1. dela velja za vse nove odseke (vsaka ovira premagljiva, opozorila, prehodi med vzorci).

### 2. Ghosti prijateljev in posnetki
- Najboljši tek vsakega igralca **po odseku** in **dnevni tek** se objavi prek `hub.saveGhost({ level:
  'odsek:<id>' | 'dnevna:<datum>', timeMs, data: posnetek })` (za odseke čas, `asc`; za dnevno točke z
  `order: 'desc'`). To zahteva `supabase/games/kolo.sql` (kopija `supabase/games/skoki.sql` ali `motorist.sql` z
  zamenjano predpono: `kolo_ghosts`, RPC `kolo_save_ghost` z zavrnitvijo nemogočih časov/rezultatov in prevelikih
  podatkov). **Pozor:** obstoječi RPC-ji poznajo eno smer na igro (`skoki_save_ghost` hrani večje, ostali manjše);
  tu sta obe, zato naj `kolo_save_ghost` smer izbere po predponi `level` (`odsek:` → manjši čas, `dnevna:` → več
  točk), `getGhosts` pa kliči z ustreznim `order`. Če imaš Supabase MCP orodja, ga poženi kot migracijo in preveri
  `get_advisors`; sicer napiši v `PROGRESS.md`, kaj mora uporabnik pognati.
- V vadbi in Poti izbereš ghosta: **svoj najboljši**, **najboljši med prijatelji** ali **igralec z lestvice**
  (do 3 ghosti hkrati, vsak v svoji barvi z imenom nad glavo, prosojni, brez trkov).
- Na lestvici odseka ali dnevne proge klik na vrstico (`onRow`) **predvaja posnetek** v retro predvajalniku
  (×1/×2, skok na šefa).

### 3. Dirka v živo (2–10 igralcev)
- **Dirka z ghosti v živo:** vsi vozijo **isto progo** (izbran odsek, svet ali dnevna proga, ki jo izbere host)
  vsak v svoji simulaciji, drugi so vidni kot ghosti **brez trkov**. Vsak pošilja svoj položaj in stanje
  (`x`, višina, sličica animacije, padec, odsek) prek `room.send` ~10–15 Hz; prejemnik interpolira (zakasnitev
  ~100 ms). Simulacija vsakega ostane lokalna in deterministična — ni potrebe po host-authoritative fiziki.
- **Pravila:** start z `ui.countdown`, zmaga prvi na cilju; padec = vrnitev na kontrolno točko + kazen (kot
  moderna vožnja, brez življenj), da nihče ne izpade. Ob strani **trak napredka** (vsi igralci kot pikice na
  progi), na TV-ju (`?tv=1`) velik trak in ime vodilnega.
- **Host:** lobby z `ui.lobby`, izbira proge, preverja končne čase (zavrne očitno nemogoče glede na dolžino in
  najvišjo hitrost), objavi rezultate. **Prenos hosta** (`room.on('hostChanged')`): nov host prevzame zbiranje
  časov in konec dirke (vsak igralec redno pošilja svoj čas/stanje, tako da nov host ve vse). **Ponovna povezava:**
  osvežitev → `joinRoom(hub.roomFromUrl())` → nadaljuje na zadnji kontrolni točki s kaznijo ali gleda.
- Konec z `ui.results` (vsi z `ui.who(p)`, čas, padci), `hub.reportGame` enkrat na igralca.
- **Turnir 3 prog** (neobvezno, če ostane čas): tri dirke zapored, točke po mestih, skupni zmagovalec.

### 4. Kozmetika v trgovini
- Nov vnos v `GAME_SLOTS`, `GAME_NAMES` in `GAME_ICONS` (`shared/cosmetics.js`) za `kolo` (npr. `['wheel', 'outfit', 'trail']`): **kolo** (vsaj 6: granit, bazalt, z
  mahom, ledeno, zlato, žareče — ena brezplačna privzeta), **oblačilo** (krzno različnih barv, kapa iz lobanje
  mamuta …), **sled** (prah, iskre, snežinke, listje). Samo videz — hitbox in fizika enaka za vse. Predmeti v
  `GAME_ITEMS` z `value.swatch` / `value.icon` za predogled v trgovini; v igri jih nariši v 16-barvni paleti.
  Opremljeni predmeti so vidni tudi pri ghostih, v dirki v živo in v predvajanih posnetkih (`cosmetics.gameItemOf`).
- SQL katalog: `node tools/shop-sql.mjs --write` (blok GAME_ITEMS v `schema.sql`), preveri test kataloga.
  Pazi na `$` v SQL nizih pri zamenjavah (uporabi orodje, ne `-replace`).
- Nekaj predmetov naj bo **odklep z dosežkom** (npr. žareče kolo za `koncni-zar`, zlato kolo za `drugi-krog`).

### 5. Hub (dopolni)
- **Dosežki:** `mrazoklun`, `koncni-zar` (premagaj Grabeža v gnezdu), `drugi-krog`, `drsalec` (Zamrznjeno jezero
  brez napake), `tarzan` (Liane brez napake), `zalet` (razbij vse tri ledene stene v prvem poskusu), `zmagovalec-dirke`
  (zmagaj dirko s vsaj 3 igralci), `lovec-ghostov` (premagaj ghosta prijatelja na odseku).
- **XP:** +60 za končni zar, +20 za zmago v dirki, +10 za premaganega ghosta prijatelja (največ 3 na dan).
- `hub.reportEvent`: `kolo:world` (končan svet), `kolo:finale`, `kolo:race-win`, `kolo:ghost-beat`; nove naloge v
  `games.json` (npr. m »Premagaj ghosta prijatelja«, h »Zmagaj dirko Kamnitega kolesa«).
- V `games.json` posodobi `players` (1–10), `mode` in opis (dirka v živo).

### Testi (dopolni `tests/kolo.js`)
- Determinizem in poštenost za vseh 12 novih odsekov, oba šefa in 2. krog (iste meje kot v 1. delu); bot z
  nesmrtnostjo konča vse odseke in premaga Mrazokluna in Grabeža v gnezdu.
- Nove mehanike: drsenje na ledu (zamik zavore), razpoke, zalet ob ledeni steni, ulov liane (dolžina leta po
  hitrosti), dvig gejzirja, premikajoča se tla na brontozavru, lokvanji.
- Dnevni generator: z novimi vzorci ostane premagljiv za 300 semen; nobena mehanika brez uvoda.
- Ghost API: kodiranje/dekodiranje, preverjanje velikosti, `asc`/`desc`.
- Dirka: sporočila stanja (serializacija), interpolacija, izračun mest in kazni, preverjanje nemogočih časov,
  prevzem po prenosu hosta (iz zadnjih sporočil igralcev).
- Kozmetika: vsi `GAME_ITEMS` za `kolo` imajo veljaven slot in so v SQL bloku.

### Kenney asseti
**Kenney: ne**, iz istega razloga kot v 1. delu (C64 pikselni slog in SID zvok iz kode). Novih zipov ni treba prenesti.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija za to igro: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja.
2. `shared/README.md` — API (`hub`, `room`, `ui`), zlasti sobe, prenos hosta, ghosti in »Predmeti za posamezne igre«.
3. `games/kolo/README.md` in sekcijo igre v `PROGRESS.md`.
4. `games/reakcija/` — multiplayer s prenosom hosta; `games/motorist/` ali `games/krogla/` — ghosti
   (`supabase/games/motorist.sql`, `skoki.sql`); `games/svetisce/` — retro predvajalnik posnetkov.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri, v trgovini in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni (tudi vsi obstoječi testi).
4. Z `?debug=1` preveri vse nove odseke, oba šefa, zemljevid, zaključno sekvenco in prehod v 2. krog; ročno odigraj
   vsaj Zamrznjeno jezero in Liane do konca.
5. Multiplayer v **offline načinu** (`?offline=1`) v 2–3 zavihkih (ali ločenih oknih): dirka (ustvari sobo, pridruži
   se s kodo in prek `?room=`, odvozi do konca, **odhod hosta sredi dirke**, osvežitev igralca), `?tv=1`.
6. Ghosti: svoj, prijateljev in z lestvice (offline ghost adapter); posnetek z lestvice se predvaja; kozmetika se
   vidi v trgovini, v igri, pri ghostih, v dirki in v posnetku.
7. Izgled na **telefonu (375×812 portret in pokrajinsko)** in **namizju**: posnemi zaslone, sam jih preglej in
   popravi, kar je neurejeno.
8. Posodobi `games.json`, `PROGRESS.md`, `games/kolo/README.md` (sveti, nove mehanike, ghosti, protokol dirke,
   kozmetika), korenski `README.md` in **stanje prompta**: vrstica na vrhu → ✅ s commitom, vrstica v
   `prompts/README.md` (in seznam »Kaj lahko poženem zdaj«: odstrani 61), oznaka pri točki 72 v `PREDLOGI-IGER.md`.
9. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati dirko, kaj moram narediti v Supabaseu
(`kolo.sql`, `schema.sql` za trgovino) in kaj ni bilo preverjeno.
