# PROGRESS — MINI GAMES hub

**2. 1. 2027 – Skoki: preizkus tekme z več igralci.** Trije zavihki brez povezave: pridružitev s kodo in povezavo, dve seriji z botom, odhod gostitelja,
osvežitev igralca. Popravljeno: okno z rezultati se ob začetku nove tekme zapre (prej je prekrilo igro in igralec je lahko zamudil skok;
`ui.results` ima nov `onOpen`), napisi v tekmi se ne prekrivajo več z lestvico, kartico in semaforjem. Supabase soba ni preizkušena.

**2. 1. 2027 – Skoki: TV slog tudi podnevi.** Vse skakalnice razen Sipine in Lune imajo rampo, oznake in ograje kot nočne, svojo svetlobo in letni čas,
nove smreke in zglajene gore. Pregledanih vseh 29 dnevnih (štart, let, iztek). Hitrost izrisa ni izmerjena.

**2. 1. 2027 – Skoki: TV slog na vseh nočnih skakalnicah.** Ruka (polarni mrak), Falun, Bischofshofen (gore) in Vikersund (jezero, žar zahoda) imajo
videz Reflektorja, dnevne pa ga dobijo, ko dnevni izziv ali pokal izžreba noč (`temaPogoja`). Spremenjene so samo teme, fizika in rekordi ostanejo.

**2. 1. 2027 – Skoki: brez ghosta med skokom, replay rekordov.** Prosojni skakalec je odstranjen (trening, dnevni izziv, pokal); klik na vrstico lestvice
predvaja posnetek skoka z ocenami. Ocene sodnikov so na zaslonu 3,8 s. Replay s pokala ni preverjen (v načinu brez povezave ni skokov).

**2. 1. 2027 – Skoki: TV napisi in štartna deska.** Spodnji trak so zamenjali napisi v slogu prenosa (`tv-napisi.js`), štango na štartu pa deska,
na kateri skakalec sedi (tri izvedbe po fotografijah). Preverjeno: trening, tekma v Karieri, telefon 375×812; spletna tekma z več igralci še ne.

**2. 1. 2027 – Skoki: fizika 9 (smučke, izteg nog, hitrost leta, pristanek po DSJ 4).** Konice po odrivu sunejo navzgor, najboljši pritisk je 0,16 s pred robom,
let je ~5 % hitrejši pri enakih daljavah, pristanek s počepom, daljšim telemarkom in plugom. Nove lestvice `f9`. Merilnik nagiba je odstranjen, na Reflektorju so spet vidne številke zaletnih mest in cele metrske številke.
Drža v letu (V-položaj, skoraj vodoravne smuči, samo izris), kamera dlje in zoom s kolescem, nova zaletna rampa Reflektorja (`render/rampa.js`).
**Pred objavo** je treba na živi bazi pognati blok FIZIKA iz `supabase/games/skoki.sql` (vrstice `<id>-f9`).

**2. 1. 2027 – Skoki: Reflektor v slogu nočnega TV prenosa (poskus).** Svetlo zaletišče, oznake iz vejic, robna deska s številkami, temne smreke
(`render/tv-slog.js`, `theme.slog: "tv"`). Meritve posnetkov DSJ 4 in načrt: [DSJ4-ANALIZA.md](games/skoki/DSJ4-ANALIZA.md).

**1. 1. 2027 – Skoki: fizika po zgledu DSJ 4 in kamere (poskus).** Telo in smuči sta v letu ločena, odriv ima izteg nog, nagib naprej dodaja igralec ves let.
Šest kamer (C, 1–6, 🎥), nastavitev občutljivosti, nove lestvice `f8`. Podrobnosti: [README](games/skoki/README.md), »Fizika 8 po zgledu DSJ 4«.
Posnetki rekordov imajo ključ z verzijo fizike (`<id>-f8`). Blok FIZIKA iz `supabase/games/skoki.sql` je na živi bazi pognan 1. 1. 2027.
Preizkus tekme v treh zavihkih (`?offline=1`): pridružitev s kodo, prek povezave in sredi tekme, padec v zaletu, odhod hosta, osvežitev gledalca.

**1. 1. 2027 – Enoten začetni zaslon iger.** `shared/meni.js`: en glavni gumb »Igraj« in pod njim »Drugi načini« z enakimi imeni, ikonami in vrstnim redom
v 22 igrah (kaj začne »Igraj« v kateri: `POPRAVKI.md`, P5). Prej je bil v Skokih glavni gumb trening, v Krogli sedem turnirjev, Gneča in Motorist ga nista imela,
Aluminijada je imela osem zavihkov. »Dnevni nivo/proga/pohod« in »Vadba« so povsod Dnevni izziv in Trening. Brez sprememb: pinballa, Herodle, Kazino.

**1. 1. 2027 – Minigolf 3D: novi zvoki ob luknji.** AI posnetki (Codex) za padec v luknjo, končano luknjo, pod parom in as zamenjajo Kenneyjev
»plate« in jingle HIT/PIZZI; predvaja jih Godot. Seznam: [zvok.config.js](games/minigolf3d/zvok/zvok.config.js), skupina »Luknja«.

**1. 1. 2027 – Minigolf 3D: velika prenova.** Lastna fizika krogle namesto Jolta (zdrs, kotaljenje, prava jamica z robom), devet lukenj
postavljenih na novo, steze iz kode, modeli in teksture iz Blenderja, tri teme (jutro, jesen, večer), palica in napoved poti, prelet kamere,
samodejno prilagajanje kakovosti. Luknje obdržijo imena in par, lestvica je nova (`igrisce:f2`). Godot testi 21/21, vse luknje rešljive v ≤ par.
Podrobnosti: [README projekta](godot/minigolf3d/README.md).

**Minigolf 3D na Workers** – gradnja zdaj preveri in vključi [seznam lukenj](godot/minigolf3d/holes/index.json), ki ga meni bere zunaj mape games.

**1. 1. 2027 – [Selitev na Workers](docs/selitev.md)**. Portal deluje na miniigre.si. V živo so potrjeni preusmeritev www, Minigolf 3D, prenos profila s kodo z ohranjenimi XP in kovanci ter prijava po e-pošti. GitHub Pages ostaja odprt za selitev.

Prompt: `prompts/01-hub.md`. Stanje: **hub končan** (20. 11. 2026). Nadaljevanje: kovanci in trgovina (spodaj).

## Načrt

- [x] Supabase shema (`supabase/schema.sql`): profiles, xp_log, game_scores, achievements, rooms, room_players,
      room_state, moves; RLS povsod; pravice na stolpcih; RPC `award_xp`, `create_room`, `join_room`,
      `find_room`, `claim_host`, `list_lobbies`, `get_leaderboard`, `set_room_state`, `push_move`
- [x] Shema pognana na projektu `mini-games` (3 migracije), advisors: security čist, performance le »unused index« (INFO, nove tabele)
- [x] RLS preizkušen z lažnimi JWT (27 scenarijev: tuji profil, neposreden XP, tuja soba, nečlan → stanje/poteze, omejitve XP …)
- [x] `pg_cron` vklopljen, opravilo `mg_cleanup_rooms` (vsako uro, sobe > 24 h)
- [x] `shared/`: `hub.js`, `room.js`, `ui.js`, `ui.css`, `util.js`, `storage.js`, `config.js`, adapterja `local` in `supabase`
- [x] Offline način (localStorage + BroadcastChannel, gostujoči profil za dodatne zavihke)
- [x] Dashboard (`index.html`): glava z logotipom in profilom, pridružitev s kodo, aktivni lobbyji v živo, igre s filtri,
      skupna lestvica (XP + dnevni zmagovalci), moji dosežki, znak »Offline«
- [x] `games.json` + `games.schema.json` (reakcija in pinball `live`, 14 iger `soon`)
- [x] Demo igra `games/reakcija/` (solo dnevni izziv, multiplayer 2–10, 5 dosežkov, XP)
- [x] Kopija pinballa v `games/pinball/` (+ »← MINI GAMES HUB« in skupni XP ob koncu igre)
- [x] Testi: `node tests/run-node.mjs` in `tests.html` (27/27); pinball testi po kopiranju (38/38)
- [x] Dokumentacija: `README.md`, `CLAUDE.md`, `shared/README.md`, `prompts/TEMPLATE-igra.md`, `supabase/games/README.md`
- [x] Preverjanje v brskalniku (namizje + telefon 375×812), commit

## Dnevnik

- **Shema.** Prva verzija je imela `security definer` funkcije v `public` → advisor je opozoril (6×). Premaknjene v shemo
  `private` (ni izpostavljena prek PostgREST), v `public` ostanejo `security invoker` ovojnice; `is_room_member` in
  `cleanup_old_rooms` sta samo v `private`. Advisor zdaj brez opozoril.
- **Prenos hosta.** Odsotnost hosta zazna klient (presence). Vsi izračunajo istega novega hosta (najstarejši `joinedAt`
  med prisotnimi), ta pa prevzem zapiše v bazo z `claim_host`. Baza dovoli prevzem naslednjemu v vrsti; ostalim, ko je
  host zapustil sobo ali soba »zastara« (host je ni dotaknil 30 s; host jo dotakne vsakih 15 s). Host po 30 s
  odsotnosti igralca odstrani iz `room_players`, da soba ne ostane »polna«.
- **Sinhronizacija ob vstopu.** Nov/vrnjen igralec pošlje `__hello`, obstoječi odgovorijo z `__welcome`
  (host, status, nastavitve), igra pa lahko zahteva svoje stanje (reakcija: `needSync` → `sync`).
- **Popravki po testiranju v brskalniku:** modal je prekrivalo pravilo `body.mg > *` (odstranjeno, CRT črte so zdaj
  `::after` čez vse); enobarvni emoji → dodane barvne emoji pisave; v zavihku v ozadju `requestAnimationFrame` ne sproži,
  zato je reakcija kazala »1 ms« → čas se meri od preklopa in popravi ob izrisu; seznam igralcev v lobbyju se ne
  izrisuje več v celoti (animacija ni utripala); na telefonu se je logo odrezal → kompaktnejša glava;
  `<a class="mg-btn">` je dobil barvo povezave → popravljeno.
- **Preizkušeno v offline načinu (3 zavihki):** ustvari sobo, pridruži se prek `?room=` in s kodo na dashboardu,
  gostujoči profili, »Pripravljen«, nastavitve (št. krogov), igra do konca s stopničkami in XP, »Nova runda« →
  nazaj v lobby, odhod hosta sredi igre (krog 2/5) → Ana prevzame in igra se nadaljuje do konca, osvežitev igralca
  sredi igre → vrne se z istim profilom in dobi stanje, lobby se na dashboardu pojavi v realnem času.
- **Supabase (po vklopu Anonymous sign-ins, 20. 11. 2026):** preizkušeno v brskalniku z `?igralec=1` in `?igralec=2`:
  anonimna prijava, ustvarjanje profila, dnevni izziv (rezultat, XP prek `award_xp`, 3 dosežki v bazi), lobby se pojavi
  na dashboardu drugega igralca, pridružitev s kodo, presence, dvoboj 3 kroge do stopničk, odhod hosta sredi igre →
  drugi igralec prevzame (tudi `rooms.host_id` v bazi prek `claim_host`) in igra se konča; pinball lestvica (`scores`)
  še deluje; konzola brez napak.

- **f2 — fiksni korak z akumulatorjem** (`engine/game.js`). Prej: `n = round(dt / STEP)`, `korak = dt / n` → pri 75 Hz korak 1/750 s,
  pri 165 Hz 1/660 s; isti strel se je pri različnih zaslonih obnašal drugače (test: žogica po 1440 korakih pri 60 Hz na y = 605,
  pri 165 Hz na 458, pri 75 Hz je že odtekla). Zdaj je korak vedno 1/720 s, odvečni čas ostane v akumulatorju (tudi v slow-motionu).
  Pri 60 Hz je rezultat bit za bitom enak (zlati posnetek se je spremenil le v `physicsVersion`); nov test »fizika enaka pri 60, 75 in 165 Hz«.
  100 bot iger pred/po (60 Hz, enako): povprečje 22.220.337 točk, igra 564 s, žoga 145 s, drain po sredini 59,2 % (outlane 40,8 %),
  9,9 strela/min, 1,57 multiballa, 2,4 začetih / 0,47 opravljenih misij.
- **f3 — guma mirnega flipperja** (`engine/physics.js`). Prej je imel flipper vedno odbojnost 0,32. Zdaj ima miren flipper
  (dvignjen ali spuščen) odbojnost, ki pada s hitrostjo udarca: `e = 0,40 / (1 + v / 1500)` — počasna žogica odskoči kot prej
  (izmerjeno vzdolž normale: 0,317 proti 0,322), hitra žogica, ki pade na dvignjen flipper, »umre« (0,181 proti 0,32) → live catch
  in mrtvi odboj kot na pravi mizi; udarec flipperja v gibanju je nespremenjen (strele imajo enako moč). Prvi poskus
  (`0,55 / (1 + v / 1200)`) je bil pri počasnih udarcih preveč živ in je bot izgubljal žogice (12 iger: 347 s proti 422 s) → zavrnjen.
  Drsnika v `?debug=1`: »Odbojnost mirnega flipperja«, »Padec odbojnosti«. Nov test »mirni flipper: … live catch«.
  100 bot iger f2 → f3: točke 22,2 → 25,1 mio, igra 564 → 544 s, žoga 145 → 138 s, drain po sredini 59,2 → 59,3 %,
  strele/min 9,9 → 10,3, multiballi 1,57 → 1,55, rampe 9,4 → 10,0, misije opravljene 0,47 → 0,46.
  (Bot ne lovi žogice namerno, zato je razlika majhna; za človeka je ulov z držanjem flipperja zdaj zanesljivejši.)

- **Testna miza.** Bot je na prvi verziji igral 30 min brez konca: (1) žogica iz izstrelitve je po loku padla naravnost v levi outlane
  (manjkala so vrata orbita kot na Alu mizi) → 99 % drainov v outlanu; (2) lasnica rampe s pravim kotom je žogico odbila nazaj → zdaj gladek lok;
  (3) žogica je na robu vstopnega okna prešla na plast rampe **zunaj** kanala in pristala v trikotniku slinga. Popravki v motorju:
  `T.wireform` doda ustje (lijak) na igralni površini, fizika pri rampah s potjo žogico, ki je dlje od osi kot kanal, vrne na površino
  (Alu rampa nima poti → Alu fizika in zlati test nespremenjena), izhod rampe je v inlanu pod vrhom slinga. Zdaj se vseh 6–8 bot iger konča.
- **Mapa strelov Alu mize** (f3, 1 ms): code review 39–50 ms z obeh flipperjev, desni orbit 21 ms, rampa le z desnega flipperja 3 ms (ozka),
  livarna 1–2 ms (v igri jo žogica najde po odboju), desni cradle → B·U·G 28 ms. Tabela v `games/pinball/README.md`.
- **UI dirka:** `open()` doda razred `show` v naslednjem frame-u; če se zaslon zapre prej (npr. Enter takoj), je temno ozadje ostalo
  čez mizo. Zdaj se `show` doda le, če je zaslon še odprt.

## Ni bilo preverjeno
- **Zapis na Supabase lestvico pod uporabnikom** v živo (brskalnik je imel le anonimno sejo brez profila; ustvarjanje profila in
  zapis v produkcijsko lestvico sem pustil uporabniku). Offline zapis (`?offline=1`) je preverjen: `seed miza:alu:f1`, meta, rang,
  zavihki; branje arhiva `scores` s Supabase deluje (10 vrstic z inicialkami).
- **Ročno igranje** v vidnem podoknu: podokno brskalnika je bilo skrito (rAF ustavljen), zato sem igro, izris, DMD in UI poganjal
  ročno iz skripte (multiball s 3 žogicami in jackpotom, Nizka/Ultra, telefon 375×812, testna miza z `?debug=1`, mapa strelov in bot v brskalniku).
  Animacije prehodov (CSS) in občutek v realnem času niso preverjeni.
- Zlati test v brskalniku se razlikuje od Node (Math.* v Chromu 156 ≠ Node 24) — zato je tam informativen.
- Match je le prikaz (DMD + zaslon konca), brez nagrade (enoigralska igra brez kreditov).

- **Magic link** (povezava profila z emailom, prijava na drugi napravi) — ni preizkušeno (potrebuje email in
  nastavljen Site URL / Redirect URLs).
- **QR koda na telefonu** — generira se (pripeta knjižnica `qrcode-generator@1.4.4`), skeniranje ni preizkušeno.
  Lokalno QR kaže `localhost`, kar s telefona ne deluje; na GitHub Pages bo pravi naslov.
- **Pinball skupni XP ob koncu igre** — koda (`hubXp` v `games/pinball/src/main.js`) je dodana, celotna igra do
  »KONEC IGRE« v brskalniku ni bila odigrana. Pinball se naloži iz podmape brez napak, lestvica (`scores`) deluje,
  testi 38/38.
- **Realne naprave** (iOS Safari, Android Chrome) — preizkušeno le v emulaciji 375×812.
- **GitHub Pages** — repo ni bil pushan (po navodilih).

---

# Kovanci, naloge, trgovina in kozmetika

Prompt: `prompts/02-trgovina.md`. Stanje: **končano** (20. 11. 2026).

## Načrt

- [x] `shared/economy.js` (viri kovancev, omejitve, niz dni, popust), `shared/quests.js` (generator + napredek),
      `shared/cosmetics.js` (94 predmetov) + `shared/cosmetics.css` (vse CSS/emoji, brez slik)
- [x] Shema: `profiles.coins/equipped/streak/best_streak/streak_day` (niso v `grant update`), `shop_items`,
      `inventory`, `coin_ledger`, `quest_progress`; RPC `award_coins`, `report_game`, `buy_item`, `unlock_item`,
      `equip`, `claim_quest`, `set_quest_progress`; `award_xp` podeli nagrado za nivo; trigger na `achievements`
      (+15); `get_leaderboard` in `list_lobbies` vračata `equipped`
- [x] Pognano na projektu `mini-games` (4 migracije `economy_1…4`), advisors pregledani
- [x] RLS z lažnimi JWT: 49 scenarijev (spodaj), testni uporabniki izbrisani
- [x] Lokalni adapter zrcali vsa pravila (testi)
- [x] Hub API: `hub.coins`, `reportGame`, `reportEvent`, `awardCoins`, `getQuests`, `claimQuest`, `onQuests`,
      `getShop`, `buy`, `equip`, `getInventory`; `equipped` v presence sob
- [x] `ui.who` / `ui.avatar` samodejno rišeta opremo; kovanci v glavi (klik → trgovina); `ui.results` + `ui.winFx`
- [x] Dashboard: kartica »Dnevne naloge« (3 + 2, vrstice napredka, Prevzemi, bonus, odštevanje do polnoči),
      profil s pasico, kovanci, nizom in gumbom Trgovina
- [x] `shop.html`: zavihki po vrsti, filter redkosti, dnevna ponudba, predogled na mojem avatarju, potrditev,
      animacija ob nakupu, zavihek »Moje« (garderoba)
- [x] `hub.reportGame` v Reakciji (solo + dvoboj) in pinballu; `reportEvent('reakcija:avg' | 'reakcija:duel')`;
      lastne naloge v `games.json` (Reakcija 3, pinball 2) + razširjena `games.schema.json`
- [x] Testi 42/42 (`node tests/run-node.mjs`, `tests.html`), pinball 38/38
- [x] Dokumentacija: `README.md`, `shared/README.md`, `CLAUDE.md`, `prompts/TEMPLATE-igra.md`

## Ekonomija — uglasitev

> **Kazino (prompt 48):** kovanci gredo samo v žetone (20 → 1.000, največ 3-krat na dan = do 60 kovancev). **Žetoni → kovanci ne obstaja in
> ne sme obstajati, tudi ne posredno** (naloge za količino žetonov, prodaja predmetov za kovance …). Varuje test »kovanci samo odtekajo«.

Izhodiščna tabela iz prompta ni bila skladna sama s sabo: pri dnevni meji 600 in legendarnem predmetu 1500–2500
bi ga maksimalen igralec kupil v **3–4 dneh** (cilj: ne prej kot v 14). Ker sta cilja »tipičen igralec v 3–5 tednih«
in »maksimalen ne prej kot v 14 dneh« skupaj zahtevala, da je dnevna meja največ ~2× tipičnega zaslužka, sem:

| Vir | Prompt | Zdaj |
|---|---|---|
| odigrana igra | 5 (20/dan) | **4** (20/dan) |
| zmaga v MP | +10 | **+8** (10 zmag/dan šteje) |
| dnevne naloge | 30–60 | **15 / 25 / 40** |
| vse 3 dnevne | +50 | **+25** |
| tedenski | 150–250 | **100 / 150** |
| nov nivo | 25 × nivo (≤300) | **5 × nivo (≤100)** |
| dosežek | 20 | **15** |
| niz dni | 10 … 70 | **5 × dan (5 … 35)** |
| dnevna meja | 600 | **250** |
| award_coins na klic | 300 | **100** |

Cene: navadno 50–150 (nekaj brezplačnih), redko 250–400, epsko 600–1000, **legendarno 3500–4500** (prej 1500–2500).

Simulacija 30 dni (`tests/economy-sim.js`, test »ekonomija: simulacija«):
- **tipičen** (~20 min: 8 iger, 3 v MP, ~1 zmaga, lahka naloga skoraj vedno, srednja 75 %, težka 35 %,
  tedenski 90 % / 60 %, en izpuščen dan na teden): **~132 🪙/dan** → navaden predmet že prvi dan,
  redek (≤400) v 3 dneh, epski (1000) v ~8 dneh, **najcenejši legendarni (3500) 26. dan**, najdražji (4500) po 30. dnevu.
  Dan s prevzemom tedenskih nalog lahko zadene mejo 250 (tedenska nagrada se takrat delno izgubi).
- **maksimalen** (60 iger, vse zmage, vse naloge): vsak dan točno 250 → legendarni **najprej 14. dan**.
- Vseh 94 predmetov stane 47.780 🪙 → tudi pri maksimumu več kot 6 mesecev.

> **Posodobljeno 23. 11. 2026:** meja 250 za vse vire je zamenjana z **mejo igranja 120**; naloge niso več pod mejo
> (glej »Popravki (23. 11. 2026)« spodaj).

## Dnevnik (trgovina)

- **Napaka v obstoječi `schema.sql`:** ovojnice v `public` so imele `as $` / `$;` namesto `$$` (datoteke se ni dalo
  pognati; v bazi je bila pravilna verzija). Popravljeno.
- **Dnevna ponudba na strežniku:** `util.rng` (cyrb53 + mulberry32 + Fisher–Yates) sem prenesel v SQL
  (`private.mg_hash`, `mg_shuffle`, `mg_daily_offer`; 32-bitno množenje razbito na 16-bitne dele). Rezultat je bit za
  bit enak JS (preverjeno za več dni; referenčni vektor je v testu). Popust izračuna strežnik sam.
- **Prevzem nalog:** strežnik ne pozna generatorja, zato je id naloge `<slot>.<predloga>`; nagrado izračuna iz slota,
  dovoli le trenutni dan/teden in **en prevzem na slot** (delni unikatni indeks) → največ 3 dnevne + 2 tedenski
  nagradi, tudi če bi klient podtaknil drug id. Napredek je »na časten način«.
- **Kozmetika v CSS:** `cosmetics.css` se je sprva nalagal pred pravili `.mg-avatar` iz `ui.css` in ta so povozila
  ozadja/okvirje → zdaj ga strani vključijo za `ui.css` (hub ga doda sam, če manjka, npr. v pinballu).
- **Reakcija:** `reportGame`/`reportEvent` se ne čakata več pred končnim zaslonom (na Supabase je bil zamik ~2 s).
- **RLS z lažnimi JWT (49 scenarijev, vsi pravilni):** nakup brez kovancev (`not_enough_coins`), nakup s tujim
  pogojem (nivo 10 → `locked`), odklep brez dosežka (`locked`) in po njem (ok, +15), odklep plačljivega (`not_free`),
  nakup neaktivnega/neobstoječega (`unavailable`), dvojni nakup (`owned`), neposreden `update coins`/`equipped`
  in `insert` s `coins` (`permission denied`), neposreden zapis v `inventory`/`coin_ledger`/`shop_items`, klic
  `private.grant_coins` (zavrnjeno), opremljanje nekupljenega/pogojnega/napačnega slota, dvojni prevzem naloge
  in prevzem drugega id-ja v istem slotu (`claimed`), stara naloga (`expired`), napačen slot (`invalid`),
  `claimed_at` neposredno (zavrnjeno), napredek le narašča, bonus +25 ob tretji dnevni, dnevna meja 250
  (tedenska 150 → dobljenih 128, `award_coins` po meji 0), `award_coins(500)` ≤ 100, nagrada za nivo (1 → 3: 10 + 15),
  drugi igralec bere tuj inventar in `equipped`, ne pa `coin_ledger` in `quest_progress`; tujega napredka ne more spremeniti.
- **Brskalnik offline (2 zavihka):** dnevni izziv v Reakciji → kovanci (niz + igra + dosežki), toast »Naloga
  opravljena«, prevzem na dashboardu, nakup okvirja prek UI (potrditev, animacija, »Opremi zdaj«), nakup
  legendarnega okvirja, neon vzdevka, naslova, značke in ognjemeta, garderoba (Opremi/Sneži), gost v lobbyju vidi
  opremo, dvoboj do konca → stopničke z opremo, ognjemet ob zmagi, poraženec dobi 4 + 5 🪙. Konzola brez napak.
- **Brskalnik s Supabase (`?igralec=1`, `?igralec=2`):** TestAna: dnevni izziv (54 🪙 v `coin_ledger`), napredek nalog
  v `quest_progress`, prevzem (69 🪙), nakup naslova prek UI in okvirja/barve vzdevka/značke/učinka (testni kovanci
  dodeljeni v SQL), strežnik zavrne zaklenjeno krono in nekupljen okvir. TestBor vidi iste naloge, TestAnino opremo
  v seznamu lobbyjev (`host_equipped`), v lobbyju (presence), na stopničkah in na lestvici (`get_leaderboard`).
  Testna profila na koncu izbrisana; `scores` (pinball) nedotaknjena (10 vrstic).
- **Telefon 375×812:** dashboard (naloge v dveh vrsticah, gumb Prevzemi čez celo širino), trgovina (2 stolpca),
  glava s kovanci. Popravljeno: odrezan neon sij vzdevka, pisava podnaslova tedenskih nalog.

## Ni bilo preverjeno (trgovina)

- **Pinball do konca igre** — `hub.reportGame` je dodan v `hubXp` ob »KONEC IGRE«; preverjeno le, da se pinball
  naloži brez napak in da `reportGame({ game: 'pinball', score })` iz konzole podeli kovance in napredek nalog.
- **Prehod polnoči v živo** (nove naloge in ponudba ob 00:00 po Ljubljani) — logika je testirana (ISO teden,
  ljubljanski dan), odštevanje deluje, samega trenutka prehoda nisem čakal.
- **Niz več dni** — testiran v enotskih testih in v simulaciji, v brskalniku le dan 1.
- **`prefers-reduced-motion`** — pravila so v CSS (`cosmetics.css`, `ui.css`), emulacije v brskalniku nisem vklopil.
- **Realne naprave** (iOS/Android) in Safari (maska `-webkit-mask-composite` za mavrični/zlati obroč).

## Za naslednjo sejo

- V Supabaseu ni treba narediti ničesar: shema je pognana. Po vsaki spremembi kataloga
  `node tools/shop-sql.mjs` → blok `SHOP_ITEMS` v `schema.sql` → poženi shemo (ali le ta blok).
- Opozorilo advisorja »Leaked Password Protection« (Auth) se ne nanaša na hub (gesel ni); po želji ga vklopi v
  *Authentication → Settings*.
- Naslednja igra: kopiraj `prompts/TEMPLATE-igra.md` (fiksni del zdaj zahteva `hub.reportGame`).

---

# Potapljanje ladjic (`games/ladjice/`)

Prompt: `prompts/04-ladjice.md`. Stanje: **končano** (20. 11. 2026).

## Načrt

- [x] `games/ladjice/content.js` — kapitani, predmeti, modifikatorji, pogodbe (≥12), komentator (≥25), dosežki
- [x] `games/ladjice/logic.js` — čist pogon pravil (stanje + `act`), PRNG v stanju (prenos hosta), flote, zaboji,
      sposobnosti, pasivke, mana, predmeti, BR twisti (glava, maščevanje, duhovi), konec/neodločeno, dnevni izziv
- [x] `games/ladjice/ai.js` — Mornar / Kapitan / Admiral (verjetnostna mapa, premišljene sposobnosti)
- [x] testi v `tests/tests.js` (postavitev, strel/zadetek/potop, vse sposobnosti in pasivke, mana, zaboji, EMP,
      konec in neodločeno, AI brez dvojnih strelov, determinističen dnevni izziv) + popravek testa »soon nima nalog«
- [x] `fx.js` — WebAudio zvoki, ocean canvas, projektil/pljusk/eksplozija/potop, tresenje, vibracija
- [x] `index.html`, `game.css`, `game.js` — meni, postavitev (drag&drop, rotacija, naključno, časovnik),
      igralni zaslon (telefon/namizje), killfeed + komentator, emote, krožni časovnik, »zadnji zdihljaj«
- [x] Solo proti AI (3 težavnosti), dnevni izziv (kapitan + modifikator dneva, lestvica asc)
- [x] Multiplayer: lobby (kapitani, nastavitve, TV), dvoboj, battle royale, host stanje (`setState`+`pushMove`),
      prenos hosta, ponovna povezava, odklopljeni → AI, izločitev po 2 min, revanša
- [x] TV pogled (`?tv=1` / gumb v lobbyju)
- [x] Povzetek ob koncu (nagrade, pogodbe), XP, dosežki (11), `reportGame`, `reportEvent`
- [x] `games.json`: live, opis, players.min 1, oznake, naloge (10)
- [x] Preverjanja v brskalniku (konzola, testi, MP 2–3 zavihki, telefon/namizje), commit

## Dnevnik

- **Logika in AI** (content/logic/ai.js) + 15 testov uspešnih. Admiral v povprečju ~36 strelov za floto, Kapitan ~37, Mornar ~95.
  Pogodbe: 15, komentator: ~60 vrstic. Stanje igre je en JSON (tudi PRNG `rs`) → host ga shrani v room_state.
- **UI napisan** (fx.js, index.html, game.css, game.js — vse funkcije, tudi MP/TV). Solo igra v brskalniku odigrana do
  konca (povzetek, nagrade, pogodbe, XP), postavitev (vleka, obrat), torpedo način. Telefon: spodnji del v 2 stolpcih.
- **Brskalnik (offline):** dnevni izziv do konca (lestvica, +40 XP, en poskus/dan, nato vaja). MP s 3 zavihki: soba,
  pridružitev prek `?room=` in s kodo, zasedeni kapitani v lobbyju, BR 8×8, osvežitev igralca sredi igre (ista identiteta,
  stanje iz room_state), odhod hosta → nov host nadaljuje, odklopljenega igra AI.
- **Popravki po testu:** animacije čakajo največ dur+250 ms (v nerišočem zavihku `finished` ne pride → vrsta je obvisela);
  `navigator.vibrate` le po interakciji (sicer napaka v konzoli); obrazec za kodo ne pošlje strani pred `hub.init`;
  telefon: spodnji del v dveh stolpcih, manjše čipe, skrita vrstica tarče v dvoboju; debelejše ladje.
- **Dvoboj in TV (3. zavihek z `?tv=1`):** TV je izključen iz igre (2 igralca → dvoboj 10×10), kaže mreže obeh z meglo
  vojne, projektile, killfeed in lestvico preživelih; igra do konca (»… je kralj morja!«), rezultati pri vseh.
  Revanša v isti sobi (host) → nova postavitev pri vseh. Odhod hosta sredi dvoboja → drugi prevzame, odklopljenega igra AI.
- **Sprememba v `shared/room.js`:** host je odsotne igralce po 30 s odstranil iz `room_players` tudi med igro, zato se
  igralec po daljši odsotnosti ni mogel vrniti (`room_started`). Zdaj jih odstrani le v lobbyju; med igro o izločitvi
  odloča igra (ladjice: po 2 min). Testi huba in pinballa še uspešni.
- **Supabase:** igra ne potrebuje lastnih tabel (stanje v `room_state`, poteze v `moves`, lestvica v `game_scores`).
  V Supabaseu ni treba pognati ničesar.

## Ni narejeno / ni bilo preverjeno (ladjice)

- **Supabase način** ni bil preizkušen v brskalniku (le offline). API je isti, sheme ni bilo treba spreminjati.
- **Prava naprava** (vibracija, zvok na iOS, dotik/vlečenje na telefonu) — le emulacija 375×812 in miška.
- **Meteor duha prek UI** — logika je testirana (test BR), gumb je narejen; v brskalniku se je izločeni igralec vrnil šele
  po odstranitvi iz sobe (zato popravek v room.js), meteorja v živo nisem sprožil.
- **`prefers-reduced-motion`** — pravila so v CSS/JS (animacije izklopljene, `FX.reduced()`), emulacije nisem vklopil.
- **Igra z 5–10 igralci** (mreža 7×7) — preizkušeno le v testih (AI simulacija BR s 3–5 igralci), v brskalniku s 3.
- **Dosežki** `royale`, `duh`, `vsi-kapitani`, `pogodbenik`, `snajper` — koda je, v brskalniku niso bili doseženi.
- Pogodba se izbere na zaslonu postavitve; na telefonu je pod mrežo (treba se je pomakniti).

---

# Hrčkova krogla (`games/krogla/`)

Prompt: `prompts/03-krogla.md`. Stanje: **končano** (21. 11. 2026).

## Načrt

- [x] Fizika (`physics.js`): fiksni korak 120 Hz, naklon, trenje (tla/led/lepilo), trki s ploščicami, kvadri, vrati in premičnimi
      ploščicami, podkoraki (ne skozi tanko steno), padec → kontrolna točka po 1,2 s; premične/padajoče/vrtljive plošče, trakovi,
      vzmeti, ventilatorji, dvigala, odbijači, kladiva, stikala + vrata, sklede, valovita tla; nasilneži, žage, ose, sesalci, magneti
- [x] Format prog, validator in zrcaljenje (`level.js`), 12 prog v 3 sklopih (`levels/*.json`), generator `tools/krogla-levels.mjs`
- [x] Pravila (`rules.js`): ura s prenosom, težavnosti, točke, medalje, odklepi, dnevni izbor + 5 dodatkov, 10 dosežkov
- [x] Ghosti (`ghost.js`, ~12 KB za 2 min), skupni API `hub.saveGhost/getGhosts/getGhost` (oba adapterja), `ui.leaderboard({ onRow })`
- [x] `supabase/games/krogla.sql` pognan kot migracija `krogla_ghosts`, advisors preverjeni, RLS/RPC preizkušen z lažnimi JWT
- [x] Izris Three.js 0.160.0 (`render.js`), vhod (tipke, miška, palica, nagib), WebAudio zvok in glasba, samodejna kakovost
- [x] Načini: turnir, na čas (medalje, ghosti: moj / razvijalčev / s lestvice), zrcalni turnir, dnevni izziv (prvi poskus šteje)
- [x] Hub: `reportGame`, `reportEvent` (`krogla:proga|gold|sklop|turnir`), XP, dosežki, 4 naloge v `games.json`, vnos `live`
- [x] Testi (14 novih, skupaj 70/70 v Node in `tests.html`), preverjanje v brskalniku, dokumentacija

## Proge (autopilot · zlato / srebro / bron · ura na Normalni)

| # | Proga | Novo | Autopilot | Medalje | Ura |
|---|---|---|---|---|---|
| 1 | Ogrevanje | široka pot, klančine | 17 s | 17 / 22 / 29 | 28 s |
| 2 | Vrtnarija | ozke poti brez ograj, zavoji | 28 s | 28 / 36 / 47 | 41 s |
| 3 | Skodelice | sklede, valovita tla | 19 s | 19 / 25 / 32 | 30 s |
| 4 | Kuhinja | premične ploščice čez prepade | 46 s | 45 / 59 / 76 | 63 s |
| 5 | Steklena pot | ozki mostovi, padajoče ploščice | 30 s | 30 / 39 / 50 | 44 s |
| 6 | Tovarna | trakovi, kladiva, stikalo + vrata | 28 s | 27 / 36 / 46 | 41 s |
| 7 | Stolp | spirala navzgor, dvigalo, ventilatorji | 34 s | 34 / 45 / 57 | 50 s |
| 8 | Ledena dvorana | led, lepilo, vzmeti čez prepad | 22 s | 22 / 29 / 37 | 34 s |
| 9 | Nasilneži | sovražne krogle, magneti | 18 s | 18 / 23 / 30 | 29 s |
| 10 | Neon | vrtljive plošče, žage, ose | 24 s | 24 / 31 / 40 | 37 s |
| 11 | Nebo | skoki z rampe, sesalec, vse skupaj | 20 s | 20 / 26 / 34 | 32 s |
| 12 | Nemogoče | kratka, zelo težka | 25 s | 25 / 33 / 42 | 38 s |

Autopilot vozi previdno (5–6 enot/s, čaka na premične dele), zato je zlato ≈ njegov čas (težko), bron ≈ 1,65 × (dosegljiv).
Ura proge = 1,25 × autopilot + 6 s; autopilot je pred zaostritvijo končal turnir na Normalni s 5 min rezerve, zdaj ima po izračunu ~2,5 min (+ ure).

## Dnevnik

- **Fizika** je višinsko polje ploščic (vsaka ploščica ima funkcijo višine: ravno, klančina, valovi, sklede), krogla je
  »točka na tleh« s polmerom za trke. Stopnica > 0,22 je zid. Premične ploščice in vrtljive plošče so dodatne površine, ki
  kroglo prenašajo. Vse sovražnike in ovire poganja čas proge (deterministično), nasilneže pa stanje — ghosti in časi so pošteni.
- **Proge** gradi »želvica« v generatorju (naprej, zavij, klančina, prepad …), ki sproti zapiše pot za autopilota.
  Z `--dump=NN` se izriše proga s potjo in mesti padcev. Pri uglaševanju popravljeno: klančina tik pred zavojem se je
  prepisala (zdaj ni klančin na zadnji ploščici pred zavojem), vrtljive plošče so morale pokriti prepad, vzmeti in skoki so
  dobili več moči/zaleta, kladiva in ose imajo okna, ki jih autopilot počaka (`until`).
- **Preizkušeno v brskalniku (offline):** cel turnir 12/12 na Normalni z `?bot=1` (autopilot skozi pravo zanko igre:
  odštevanje, ura s prenosom, točke, povzetki prog, dosežki, `ui.results`), na čas z razvijalčevim ghostom (zlato, ghost
  shranjen, +50 XP), izbira ghosta s klikom na lestvico, zrcaljena Kuhinja, dnevni izziv (uradni poskus → nato trening),
  ročno: padec čez rob → vrnitev na start, ura teče, pavza ob skritem zavihku (sprožila se je sama, ko je bil pano skrit),
  konec ob poteku ure (Noro). Dashboard: kovanci, napredek naloge »Odigraj igro Hrčkova krogla«, dosežki.
- **Supabase (`?igralec=1`, `?igralec=2`):** igralec 1 prevozi Ogrevanje → vrstica v `game_scores` (`lvl:01-ogrevanje`) in
  ghost v `krogla_ghosts` (1,8 KB); igralec 2 vidi rezultat na lestvici proge, klik na vrstico naloži ghost, vožnja z njim.
  RLS z lažnimi JWT: boljši čas se shrani, slabši ne, zrcalo ločeno; zavrnjeno: nemogoč čas (< 30 % zlata), prevelik in
  neveljaven `data`, neznana proga, neposreden insert/update (tudi s tujim `user_id`), pisanje v `krogla_levels`, anon.
  Testna profila (KrTest1, KrTest2) in njune vrstice so izbrisani.
- **Popravki po testiranju:** zagon pred inicializacijo spremenljivk (TDZ) → `boot()`; zvezdica na startu (Ogrevanje, Stolp);
  lokalni odklepi/rekordi/dnevni poskus so bili skupni za brskalnik → zdaj ključi na igralca (`krogla:u:<id>:…`), dnevni
  poskus se preveri še na strežniku; dodatek »Vse je led« je bil prepolzek (zdaj »spolzka« tla z več nadzora), »pol časa«
  prestrog (zdaj 65 %); rezultat 0 se ne odda; glava menija na telefonu postavljena v stolpec.
- **Advisors po migraciji:** varnost — le znana `auth_allow_anonymous_sign_ins` (kot vse tabele huba, namerno); zmogljivost —
  `unused_index` za `krogla_ghosts_board` (INFO, nova tabela).

## Ni bilo preverjeno

- **Ročna igra po vseh progah** — proge so preverjeno rešljive z autopilotom (test + `?bot=1` v brskalniku), ročno sem vozil
  le kratke odseke (tipke, palica). Občutek kontrol, težavnost za človeka in medalje »zlato težko, bron v 2–3 poskusih«
  so uglašeni na autopilotu, ne na lastnih vožnjah — priporočam igranje in popravek faktorjev v generatorju.
- **Dodatek »Vse je led« na Tovarni** — autopilot pade (kladiva + spolzka tla); človek naj bi zmogel, ni preverjeno.
- **Nagib telefona** (`deviceorientation`, iOS dovoljenje) in **resnične naprave** — le emulacija 375×812 (palica, FPS).
- **Zvok/glasba** — koda teče brez napak, poslušano ni bilo (brskalnik v avtomatizaciji).
- **Samodejno zniževanje kakovosti** — v emulaciji je bilo 240 FPS, zato se ni sprožilo.
- **Miška kot palica** — logika je, v avtomatiziranem brskalniku ni bila preizkušena.
- Pinball test »multiball se začne s 3 žogicami« občasno pade (ok 3/4 zagonov) — obstaja že pred to igro, ni povezan s kroglo.

## Hrčkova krogla — grafika

Prompt: `prompts/05-krogla-grafika.md`. Stanje: **končano** (21. 11. 2026). Igranje, fizika, proge, časi in ghosti nespremenjeni.

### Načrt
- [x] Three.js 0.160.0 prek importmap, ACES, sRGB, IBL iz proceduralnega neba (PMREM, predpomnjeno po lokaciji)
- [x] 10 lokacij (`render/looks.js`): vrt v zlati uri, kuhinja (bokeh), jutro nad oblaki, tovarna ob mraku, stolp, ledena dvorana, arena, neon, nebo ob zahodu, ognjeni prepad
- [x] Nebo (gradient, sonce, FBM oblaki, morje oblakov, zvezde, sintetski horizont, lava), FogExp2
- [x] Mehke sence, ki sledijo krogli s pripenjanjem na teksel mrežo; kontaktna senca vedno; kavstika (ultra/visoka)
- [x] Vertex AO na terenu, GTAO na ultra; bloom, barvna korekcija, vinjeta, kromatska aberacija, tilt-shift (samo ozadje), SMAA/FXAA
- [x] Proceduralne PBR teksture (barva + normal + roughness/metalness) za ~20 vrst podlag, predpomnjene
- [x] Zaobljen svetel rob proge (instanciran), detajli pod robom po lokaciji, led s transmisijo (ior 1,31), lepilo s clearcoat
- [x] Krogla: prava transmisija ali lažno Fresnel steklo, praske, šiv, loputa, luknjice, vzorci; hrček s shell texturing krznom, oči, ušesa, brki; tek/panika/veselje
- [x] Objekti: zlat cilj z žarkom, plapolajoče zastavice, kovinske zvezdice/ure (razpad v delce), kladiva z rdečo talno oznako, žage z zameglitvijo in iskrami na vodilih, ventilatorji/sesalci z vidnim tokom, magneti z valovanjem, nasilnež iz karbona, ose s prosojnimi krili
- [x] Kamera: vzmetno sledenje, FOV pri hitrosti, punch ob trku, uvodni prelet (preskočljiv), dither prosojnost ovir
- [x] Kakovosti Ultra/Visoka/Srednja/Nizka + samodejno; nastavitve post/DoF/tresenje; izguba konteksta → Nizka
- [x] Meni s 3D preletom (autopilot vozi progo; na Nizki statično), steklasti HUD, nalagalnik
- [x] Draw calli < 150 (ultra 114–136), pomnilnik stabilen

### Meritve (RTX 5080, Chromium; čas sličice = render + readPixels, sinhrono)
| | prej (proga 1) | po (proga 1) | po (proga 6) |
|---|---|---|---|
| Ultra 1440×900 | — | 114 klicev, 0,50 M tri, 3,6 ms | 136 klicev, 1,7 ms |
| Visoka 1440×900 | 30 klicev, 6,6 k tri, 0,63 ms | 77 klicev, 0,26 M tri, 1,2 ms | 87 klicev, 1,2 ms |
| Srednja | 31 klicev, 0,54 ms | 53 klicev, 0,9 ms | 60 klicev, 1,0 ms |
| Nizka | 31 klicev, 0,48 ms | 36 klicev, 0,6 ms | 42 klicev, 0,9 ms |
| Telefon 375×812 (samodejno = Nizka) | 31 klicev, 0,50 ms | 35 klicev, 0,54 ms | — |

Pomnilnik po 3× vseh 12 progah: 50 geometrij, 89 tekstur, 36 programov (ne raste). Toplo nalaganje proge ~80 ms; hladna tekstura 15–70 ms (predpripravljeno v času mirovanja, sicer nalagalnik).
Zasloni prej/po: scratchpad seje (`shots/prej-*.jpg`, `shots/po-*.jpg`).

### Ni bilo preverjeno
- Realen FPS: brskalniško okno je bilo skrito (rAF omejen na 30 sličic/s), zato so meritve časovne (ms na sličico), ne FPS; pravi telefon ni bil preizkušen (≥ 45 FPS ni izmerjen na napravi).
- `prefers-reduced-motion` preverjen le s simulacijo (`renderer.reduced = true`), ne s sistemsko nastavitvijo.
- Firefox/Safari (iOS) in WebGL1 rezerva.

## Hrčkova krogla — urejevalnik prog

Prompt: `prompts/06-krogla-urejevalnik.md`. Stanje: **končano, vključno s točko 6** (proge skupnosti na Supabase, 22. 11. 2026).
Fizika, renderer, uradne proge, časi, lestvice in ghosti uradnih prog nespremenjeni.

### Načrt
- [x] Skupna logika: `themes.js` (teme iz generatorja), `rules.js` → `medalsFromTime`, `timeBonusFromTime`, `scoringFromRun`,
      `level.js` → `formatLevelJson`; generator jih uporablja in ohrani ročno dodane JSON proge v `index.json` (in jih doda v SQL blok)
- [x] `editor/model.js` (čisto): nova proga, normalizacija, resize na vseh straneh s premikom vseh koordinat, ploščice, zapolni,
      klančina iz dveh višin, opozorila višin, objekti (20 vrst) in poti, `History` (razveljavi/uveljavi), `levelHash`, iskanje mesta napake
- [x] `editor.html` + `editor.js` + `editor/view2d.js`: 5 plasti, orodja, plošča lastnosti, statusna vrstica, kontekstni meni, bližnjice, pomoč
- [x] `editor/preview3d.js`: 3D z obstoječim `Renderer` (debounce 300 ms, orbit prek `renderer.debugCam`), testna vožnja (od starta ali »Začni tukaj«)
- [x] Autopilot s sledjo in padci na tlorisu, »Izračunaj medalje« (formula generatorja + `dev`), rešljivost tudi z lastno vožnjo
- [x] Osnutki (`krogla:editor:drafts`, 30, samodejno), izvoz JSON / odložišče, uvoz datoteke / prilepi / kopija uradne proge
- [x] Igra: kartica in meni »Moje proge« (Na čas brez uradnih lestvic/ghostov/dosežkov/odklepov, lokalni rekord in ghost), »✏️ Urejevalnik«
- [x] Deljenje `?custom=` (deflate + base64url, omejitve velikosti, `validateLevel`, ime/opis kot `textContent`, prijazna napaka)
- [x] Testi: 8 novih (88/88 v Node in `tests.html`), README razdelek »Urejevalnik prog«
- [x] Točka 6 — proge skupnosti na Supabase (glej spodaj)

### Dnevnik
- **Bajtna enakost.** Formula medalj je zdaj ena (`rules.js`); po `node tools/krogla-levels.mjs` je `git diff --stat games/krogla/levels supabase`
  prazen. Ohranjanje ročnih prog preizkušeno s kopijo proge 01 kot `13-rocna.json` (ostala na svojem mestu v `index.json`, v SQL bloku), nato odstranjeno.
- **Kopija uradne proge** spremeni le `id` (`06-tovarna-kopija`), zato je izvoz brez sprememb enak datoteki razen `id` (preverjeno za 06).
  Lokacija se za id-je 01–12 izbere po številki; izrecni `look` (novo, nevtralno za uradne proge, ki ga nimajo) ima prednost.
- **Rešljivost** je vezana na `levelHash` (mreža, višine, objekti; brez imena, teme, medalj, sklopa in poti autopilota) z urejenimi ključi —
  prvotna različica je bila odvisna od vrstnega reda polj, zato deljena proga ni bila prepoznana kot ista (popravljeno, test).
- **Najdbe med preverjanjem:** `commit` je vračal rezultat funkcije namesto »spremenjeno« (validator se ni osvežil); desni klik je meni
  odprl in v istem dogodku zaprl; barvni emoji na tlorisu so prevzeli prosojnost prejšnjega `fillStyle`; števci na paleti se niso osvežili.
- **Determinizem:** testna vožnja z autopilotom kot vhodom (pravi `Input` → `step`) pride do cilja v 14,08 s, enako kot `runAutopilot`.

### Preverjeno (offline, `?offline=1`)
- Nova proga od nič (12×30): start, pot s klančino (3 klančine iz višin 0 → 1,5), prepad s premično ploščo, 5 zvezdic, kontrolna točka, žaga,
  cilj → autopilot do cilja (14,08 s, 0 padcev) → medalje 14/19/24 s, čas 24 s → testna vožnja od točke in od starta do cilja.
- Razveljavi/uveljavi čez 12 klikov na tloris (Ctrl+Z ×12 → natanko prvotna proga, Ctrl+Y ×12 → natanko končna); resize sever +1, zahod +2
  prek gumbov: start, cilj, kontrolna točka, zvezdice, plošča, žaga in route premaknjeni za (+2, +1), točka na plošči ostane odmik.
- Osvežitev strani: osnutek in status rešljivosti ostaneta. Postavi/povleci/izbriši zvezdico z miško.
- »Moje proge« → odigraj → lokalni rekord in ghost shranjena; v localStorage ni `db:scores` ne `db:ghosts` (uradne lestvice nedotaknjene).
- »Deli« (783 znakov) v drugem zavihku odpre isto progo; pokvarjen `?custom=` pokaže prijazno napako; konzola brez napak.
- Telefon 375×812: urejevalnik brez vodoravnega drsenja (3D privzeto skrit), »Moje proge« → igranje s palico. Uradni Na čas (`?lvl=1`) deluje.

### Ni bilo preverjeno
- Urejanje s pravim dotikom (tap = postavi, dva prsta, dolg pritisk = meni) — koda je, v emulaciji so bili kliki z miško.
- Testna vožnja s tipkovnico od starta do cilja (skozi premično ploščo) — od starta jo je peljal autopilot prek pravega vhoda, ročno le od točke do cilja.
- Shranjevanje prejete proge »💾 Shrani med moje proge« v drugem brskalniku (isti brskalnik jo pravilno prepozna kot že shranjeno).
- Vse uradne proge kot kopije v urejevalniku (preverjena 06), Firefox/Safari, Supabase način.

### Proge skupnosti (točka 6)
- **Shema** (`supabase/games/krogla.sql`, pognana na projektu `mini-games` kot migracija `krogla_custom_levels`): tabeli `krogla_custom_levels`
  (ime, hash, `data` jsonb ≤ 60 KB, `dev_ms`, velikost, `plays`; unikatno `(user_id, hash)`) in `krogla_custom_plays`; RLS: branje za prijavljene,
  brisanje le svojih, pisanje samo prek `private.krogla_publish_level` (omejitve, največ 20 na igralca, zamenjava starejše različice) in
  `private.krogla_level_played` (vsak igralec šteje enkrat). Lestvica proge = `game_scores` s seedom `custom:<id>` (`seed` je prosto besedilo
  ≤ 64 znakov — sheme huba ni bilo treba spreminjati, `public.scores` nedotaknjena; dashboard bere le dnevne seede).
- **RLS preizkušen** z lažnim JWT v transakciji z `rollback` (14 scenarijev): objava, posodobitev z istim hash, štetje igranj (drugič ne
  šteje), zavrnjeno kratko ime, prevelika proga, neposreden insert/update (permission denied), tuj igralec vidi a ne more izbrisati,
  ne vidi tujih igranj, avtor izbriše, 21. objava → `too_many_levels`.
- **Advisors:** varnost — nič novega tipa (le obstoječe »anonymous access« za vse tabele, ker je anonimna prijava namerna, in »leaked
  password protection«); zmogljivost — »unused index« (INFO) za nove indekse.
- **Hub:** `publishLevel`, `listLevels`, `getLevel`, `deleteLevel`, `levelPlayed` v obeh adapterjih (offline: `db:levels`, `db:levelPlays`,
  iste omejitve), dokumentirano v `shared/README.md`, test lokalnega adapterja (89/89).
- **Urejevalnik:** »🌍 Objavi« (posodobi / nova različica / umakni; preveri, ali objava še obstaja). **Igra:** razdelek »🌍 Proge skupnosti«
  (Najnovejše / Najbolj igrane / Moje objave, lestvica proge, shrani med moje, umik), `?community=<id>`.
- **Preverjeno offline v brskalniku:** objava → seznam → vožnja v pravi zanki igre (autopilot kot vhod) → rezultat le v `custom:<id>`,
  plays = 1, lestvica proge pokaže čas → umik iz igre → urejevalnik pozabi staro objavo; telefon 375×812; konzola brez napak.
- **Ni preverjeno:** objava in branje prek pravega Supabase odjemalca v brskalniku (za to bi moral ustvariti pravi testni profil na
  produkcijskem projektu) — strežniški del je preizkušen s SQL, odjemalec uporablja enak vzorec poizvedb kot ghosti. Ni moderacije
  (»Prijavi«) in ni strežniških ghostov za proge skupnosti.

---

# Zaporedje (`games/zaporedje/`)

Prompt: `prompts/08-zaporedje.md`. Stanje: **končano** (21. 11. 2026).

## Načrt

- [x] `logic.js` — ploščice (barva + simbol + pentatonični ton), generator iz seeda (»največ 3 enaki zapored«), vnos
      (`startInput`/`press`/`timeout`), modifikatorji (7: brez, Zrcalo, Šest, Tišina, Samo posluh, Kameleon, Turbo),
      tempo 600 → 250 ms, točkovanje, XP, povzetek, dvoboj (izpadi, opravičeni odsotni, razvrstitev ob hkratnem izpadu),
      štafeta (poteze, izpadi, skladatelj), nagrade, komentator (≥ 30 napisov), niz dni
- [x] Testi v `tests/tests.js` (10 novih): isti/različen seed, pravilo 3 enakih (tudi s konstantnim PRNG), modifikatorji se
      vrtijo, vnos, Zrcalo, Kameleon (par barva–simbol–ton), časovna omejitev = napaka, tempo/XP/povzetek/tipke,
      dvoboj (hkraten izpad, odsotni, odhod), štafeta; games.json (vnos + 8 nalog)
- [x] `audio.js` — WebAudio (sinus + trikotnik + »zvonček«, rahel odmev), »bzzz«, fanfara, utišanje v `shared/storage.js`
- [x] `board.js` — neon ploščice 2×2 / 3×2, žarenje, val svetlobe, pulse, utripanje pravilne ploščice, shake, FLIP pri Kameleonu
- [x] Klasika (čas na korak 2/3/5 s/brez, druga priložnost brez rekorda), osebni rekord, zlato ozadje ob izenačenju, fanfara
- [x] Dnevni izziv: zaporedje 120 korakov + modifikator dneva iz `hub.dailySeed`; prvi poskus na lestvico, ostali vaja
- [x] Spominski dvoboj (host vodi kroge, `room.send`, kljukice, izpadi, prenos hosta, vrnitev v 15 s, revanša)
- [x] Štafeta (`room.setState` z `expectedVersion`, `room.pushMove`, tapi v živo prek `room.send`, nadzornik hosta)
- [x] TV pogled (`?tv=1` ali gumb v lobbyju; TV ne igra), »Predvajanje samo na TV-ju«
- [x] 10 dosežkov, XP po prompt-u, `reportGame` + `reportEvent('zaporedje:len' | 'zaporedje:steps' | 'zaporedje:mp-win')`
- [x] `games.json` (`live`, 8 nalog) · `hub.reportEvent(name, value, { times })` (nova opcija, README)

## Dnevnik

- **Naloga »100 korakov ta teden«.** `applyEvent` šteje dogodke (ne vsote vrednosti), zato bi igra morala klicati
  `reportEvent` za vsak korak. `hub.reportEvent` ima zdaj tretji argument `{ times }` (≤ 100), ki v enem prehodu
  doda N dogodkov (en `getQuests` namesto N). Obstoječi klici so nespremenjeni.
- **Generator.** Pravilo »največ 3 enaki« je uveljavljeno pri vsakem koraku (`nextStep` preskoči na drugo ploščico);
  test z vedno enakim PRNG to potrdi. Isto pravilo velja v štafeti pri dodajanju koraka (UI ga zavrne s toastom).
- **Kameleon** je determinističen (`hub.rng(seed + ':zaporedje:kameleon')`), zato imajo vsi enake premike.
- **Dvoboj — hrošč, najden pri testu:** host je ob prejemu lastnega `roundEnd` zamenjal `mp.d` s kopijo in nato
  pošiljal zastarelo stanje (krog 1). Zdaj ima host, ki vodi igro, svojo verodostojno kopijo (`acceptD`).
- **Odsotni v dvoboju:** igralec brez rezultata, ki ni prisoten, je opravičen 15 s (`RETURN_GRACE_MS`); po tem izpade,
  uvrščen po krogu, ko je izginil (ne po krogu izločitve). Igralec, ki se vrne (`needSync`), krog, ki ga je zamudil,
  ne izgubi. Ob prenosu hosta nov host ponovi krog, ki je bil v teku.
- **Štafeta:** stanje piše igralec na potezi (`applyRelayMove` + `setState` z `expectedVersion`, ob konfliktu ponovno
  prebere). Host vsako sekundo preveri, ali je igralec na potezi odsoten > 15 s ali obtičal → izpade.
- **Telefon:** val svetlobe (`inset: -18%`) je širil stran (layout viewport 422 px) in modal je segal čez rob →
  `overflow-x: clip`. `navigator.vibrate` se kliče le po prvi interakciji (sicer Chrome izpiše napako).
- **Preizkus modifikatorjev:** skrit parameter `?mod=<id>` (npr. `?mod=chameleon`) pri dnevnem izzivu vsili
  modifikator; tak poskus je vedno vaja (nikoli na lestvico).
- **Supabase:** lastnih tabel ni (lestvica = `game_scores`, stanje štafete = `room_state`/`moves`). Ni kaj pognati.

## Preverjeno

- `node tests/run-node.mjs` in `tests.html`: 80/80.
- Brskalnik (offline, avtomat, ki bere prižige in tapka): klasika (rekord, zlato ozadje, fanfara, dosežek, naloge,
  povzetek), druga priložnost (krog se ponovi, brez rekorda), tipkovnica (Q W A S), dnevni izziv (prvi poskus →
  lestvica in mesto, nato »vaja«), Kameleon, Zrcalo, Šest, Tišina (dnevni).
- Multiplayer v 3 zavihkih (`?offline=1`): soba prek kode in `?room=`, dvoboj do konca, revanša v isti sobi, host zapre
  zavihek sredi dvoboja (nov host ponovi krog in pripelje igro do konca), štafeta s 3 do konca (nagrade, skladatelj),
  osvežitev igralca na potezi v štafeti (vrne se na svojo potezo), osvežitev igralca med dvobojem (vrne se v
  naslednji krog, brez izpada), TV pogled kot opazovalec v dvoboju.
- Telefon 375×812 (meni, igra, povzetek, lobby) in namizje 1024×768; konzola brez napak (igra, dashboard).

## Ni bilo preverjeno

- Zvok na pravi napravi (WebAudio teče, a ušesa testa ni bilo; iOS zahteva tap pred prvim tonom — `unlockAudio` ob
  prvem `pointerdown`/tipki).
- Modifikatorja *Samo posluh* in *Turbo* v brskalniku (le testi logike); `prefers-reduced-motion` s sistemsko nastavitvijo.
- Supabase način (vse v offline adapterju), Safari/Firefox, pravi telefon z vibracijo.

# Rušilec (`games/rusilec/`)

Prompt: `prompts/07-krogla-rusilec.md`. Stanje: **končano** (22. 11. 2026).

## Načrt

- [x] `collide.js` — trki krogla–krogla (3D impulz z maso, »bonk«), sunek z ohlajanjem in maso, Odbijač
- [x] `match.js` — runda: pripisovanje izrivov (zadnji dotik 4 s), samomor −1/0, dvojni izriv, maščevanje, biljard,
      hat-trick, ponovni prihod (najbolj oddaljeno izhodišče, 1,5 s neranljivost), finale (krušenje), nagla smrt,
      ekipe, Zadnji na plošči + duhovi, zlati hrček, pobiralke s seedom, serializacija (prenos hosta), igra z več rundami, nagrade, XP
- [x] `arena.js` + 9 aren (7 odprtih + Vrtiljak in Oblak skrivni) v formatu prog, generator `tools/rusilec-arenas.mjs`
- [x] `bots.js` — Lahek/Srednji/Težek, izogibanje robu/kladivom/žagam, BFS pot čez mostove
- [x] `net.js` — posnetki (Int16 + base64, ~300 B / 8 krogel), vhod, ura hosta, interpolacija, popravek napovedi, zanesljivi dogodki
- [x] `view.js` (podrazred `Renderer`), `sound.js` (podrazred `Audio`), `game.js`, `index.html`, `game.css`
- [x] Razširitev `krogla/physics.js` brez spremembe singleplayerja (`makeBody`, `advanceWorld`, `stepBody`, `groundY`, `permFall`, `forceSurf`)
- [x] Skrite ključavnice v krogli (`krogla/secrets.js`, Neon → Vrtiljak, Nebo → Oblak), povezava »💥 Rušilec (party)« v meniju krogle
- [x] `games.json` (live, 1–8, 4 naloge), README-ji, 15 novih testov (`tests/rusilec.js`)

## Dnevnik

- **Fizika:** trk dveh krogel pri največji hitrosti premakne kroglo za ≤ 0,22 na korak (120 Hz), premer je 0,64 — ni
  tuneliranja (test). Impulz je simetričen (gibalna količina ohranjena), »bonk« faktor (1 + 1,15·v/MAXV) poveča odboj
  hitrih trkov. Sunek: 11,5 m/s (MAXV 13 ga ne odreže), masa 2,6× za 0,38 s.
- **Pripisovanje:** ob trku si oba zapomnita drugega; biljard se prenese, če je krogla, ki zadene, sama v 0,8 s dobila
  ≥ 3,5 m/s od nekoga drugega (zato tisti, ki sune s težko kroglo, ne »prenese« dotika naprej).
- **Krušenje:** robne ploščice so `x`; v areni se ne sprožijo ob dotiku, ampak po razporedu (`crumbleSchedule`) iz časa
  runde — host in klienti ga izračunajo enako. `permFall` jih pusti zrušene. Renderer jih pobarva kot tla (rdeče ob tresenju).
- **Boti:** prvi poskus je na Tekočem traku padal (trak vleče ven, kladivo meče čez rob) in na Oblaku obtičal (ozki
  mostovi). Dodano: trak šteje kot bližji rob, odboj od kladiv/žag, BFS pot po ploščicah, ozek most ni »beg od roba«.
  Rezultat (Srednji, 60 s proti pasivnemu): 4–13 izrivov, 0 samomorov na vseh arenah.
- **Soba med igro ostane `lobby`** (host takoj po `start` vrne status), da se lahko pridružijo novi (opazovalci do
  naslednje runde). Na dashboardu je soba vidna med aktivnimi lobbyji.
- **Odklep skrivnih aren** velja le prek dosežka igralca (ne lokalnega zapisa brskalnika) — sicer bi v testu z več
  zavihki vsi gostje »podedovali« odklep. Krogla lokalno (`krogla:locks`) le skrije že pobrano ključavnico.
- **Ključavnica** je bila po samodejnem znižanju kakovosti nevidna (`setQuality` ponovno zgradi sceno) → ob vsakem
  koraku se doda nazaj.
- **Telefon:** kamera v portretu bolj od zgoraj (1,12 rad) in arena višje (kontrole spodaj); skrit čip »Runda«.
  `navigator.vibrate` le po prvi interakciji (sicer napaka v konzoli).
- **Host v skritem zavihku:** rAF miruje → simulacija teče tudi s časovnikom (50 ms; brskalnik ga lahko upočasni).

## Preverjeno

- `node tests/run-node.mjs` in `tests.html`: **104/104** (89 prejšnjih nespremenjenih + 15 Rušilca; testi krogle in
  rešljivost prog zeleni, autopilot na Neonu in Nebu da enak čas kot `dev.time`). Opomba: `tests.html` lahko ob
  ponovnem zagonu v istem brskalniku pokaže 5 neuspehov lokalnega adapterja (ostanki `mg-test:` iz prejšnjega zagona);
  po brisanju teh ključev 104/104 — obstoječa krhkost, ne povezana z Rušilcem.
- Offline v 3–5 zavihkih (`?offline=1`, `?igralec=7/9`): soba prek kode in `?room=`, 3 runde na različnih arenah
  (Ring → Tekoči trak → Drsališče) z boti, izbira arene med rundami; **odhod hosta sredi runde** (nov host Ana, runda
  teče naprej od t = 19,9 s, točke in zaporedne številke dogodkov se nadaljujejo); osvežitev igralca med rundo (vrne se
  s točkami); vrnitev prejšnjega hosta; **pridružitev med igro** (opazovalka, v 3. rundi zraven); vsi zavihki so imeli
  enak killfeed, točke in končne rezultate; način **Ekipe** (zmagali Rdeči, XP 60/20); **Zadnji na plošči** z duhovi
  (zmaga zadnji, pravilna mesta); **TV** pogled; vadba z boti; zlati hrček (krona).
- **Supabase** (`?igralec=1/2/3`, soba HAR5, 3 ljudje + 2 bota): pri klientu 15,0 posnetka/s, tresenje časa 19 ms,
  največja vrzel 77 ms, brez izgubljenih dogodkov; vhod klienta pride do hosta, napaka napovedi lastne krogle ≤ 0,35 m;
  konec igre → `reportGame`, 20 XP, napredek naloge pri vseh treh. Testni profili (RuTest1–3), njihove vrstice in soba
  so izbrisani; `scores` (pinball) nedotaknjena.
- Ključavnica na Neonu pobrana → toast, dosežek `krogla:kljucavnica-vrtiljak`; v sobi, kjer host areno nima, se Vrtiljak
  odklene, ko se pridruži igralec, ki jo ima; igra na Vrtiljaku.
- Kontrole: tipka D premakne kroglo v desno glede na kamero, preslednica = sunek (11 m/s, ohlajanje 3 s).
- Telefon 375×812 (arena zgoraj, palica + SUNEK), namizje 800×600, TV pogled; konzola brez napak v igri, Hrčkovi krogli
  in na dashboardu.

## Ni narejeno

- Lokalni multiplayer na eni tipkovnici (neobvezno) — ni narejen.
- Urejevalnik prog ne odpira/shranjuje aren (arene se urejajo v generatorju ali ročno v JSON).
- Neobvezne arene Stolp in Nasilneži (Nemogoče je dodana); lestvica »izrivi ta teden« (neobvezno).
- Nagib telefona za Rušilca (palica in tipke da; `Input` nagib podpira, ni pa gumba za vklop).

## Ni bilo preverjeno

- Pravi telefoni (FPS z 8 kroglami na pravi napravi, vibracija, iOS zvok). V emulaciji brskalnika je samodejna
  kakovost padla na Nizko pri ~30 FPS, kar je omejitev testnega okolja (več zavihkov z WebGL hkrati).
- Igra z 8 ljudmi (dosežek `osem`), daljše runde (3/5 min) do konca, nagla smrt v živo v brskalniku (le testi logike).
- Gladkost na mobilnem omrežju (Supabase je bil preizkušen z vseh treh igralcev na istem računalniku).
- Safari/Firefox.

# Herodle (`games/herodle/`)

Prompt: `prompts/09-herodle.md` (1. od treh faz). Stanje: **1. faza končana** (22. 11. 2026), **2. faza končana** (23. 11. 2026, spodaj). Naslednji:
`prompts/14-herodle-nacini.md` (Emoji, Kostum, Dosje, arhiv), `prompts/15-herodle-dvoboj.md`.

## Načrt

- [x] `heroes.js` — 180 likov (107 Marvel, 73 DC, 83 MCU, 60+ zlobcev), vsa polja; 49 likov z `unsure`
- [x] `logic.js` — primerjava (ekipe/izvori delno, ±10 let, puščice), težki način, offline razpored brez ponovitev
      (cikel = premešan bazen; mešani se izogne liku MCU/DC istega dne), iskanje brez šumnikov, bonus (6 tipov,
      3 na dan), deljenje (#N od `EPOCH` 2026-11-22), statistika/nizi, komentator (26 variant), XP
- [x] `daily.js` (online/offline adapter, enak vmesnik), `modes/klasika.js` (vmesnik načina), `main.js`, `store.js`,
      `search.js`, `bonus.js`, `sound.js`, `index.html`, `game.css` (stripovski neon, halftone, flip, POW!, visok kontrast)
- [x] Bonus po zmagi + kartica »Dosje razkrit«; stanje po vprašanjih (osvežitev ga ne ponovi)
- [x] Statistika po bazenu (histogram 1–10+, današnji poudarjen), »Prijatelji danes« (lestvica + mini porazdelitev)
- [x] Deljenje (`navigator.share` na telefonu, sicer odložišče, sicer okno z besedilom)
- [x] 8 dosežkov, XP, `reportGame` + `reportEvent` (`herodle:classic`, `herodle:star`, `herodle:stars`, `herodle:solved-day`)
- [x] `games.json` (live, 6 nalog), testi `tests/herodle.js` (20 testov; skupaj 123/123), fikstura 200 parov
- [x] Supabase: `supabase/games/herodle.sql` + generiran `herodle-heroes.sql` (`tools/herodle-sql.mjs`), pognano kot
      migraciji `herodle` in `herodle_heroes_data`; razpored 1200 vrstic (400 dni × 3 načini) do 2027-12-26

## Dnevnik

- **Neločljivi liki.** Original five X-Men (vsi 1963, mutant, rojen) in moški Fantastic Four bi imeli enake vse
  atribute → vzeti so Professor X, Cyclops (izvor + nesreča — poškodba glave), Beast (+ serum), Jean Grey; Iceman,
  Angel, Human Torch, Thing, Colossus in Heimdall izpuščeni. Hulk je »Antijunak« (sicer = Spider-Man), War Machine
  ima še »Trening« (sicer = Ant-Man), Mandarin »Tehnologija + Trening« (sicer = Kang). Test to varuje.
- **Dovoljene vrednosti** so razširjene glede na tabelo v promptu: ekipe (Defenders, Sinister Six, Bratovščina,
  Black Order, Hydra, Thunderbolts, Inhumans, Eternals, X-Force, Justice Society, Green Lantern Corps, Rogues,
  Legion of Doom, Batova družina), vrste (Inhuman, Demon, Drugo), izvor (Kozmično).
- **firstFilm** = prvi celovečerni kino film (igrani ali animirani — zato Miles/Spider-Gwen 2018, Krypto 2022);
  liki brez zanesljivega podatka imajo `null` (vprašanje se ne postavi).
- **Bonus:** napačni igralci/imena iz istega univerzuma in istega spola (sicer je bila edina igralka očiten odgovor);
  drsnik začne vsaj 6 let stran od pravilnega leta.
- **Najdba med testom:** stanje dneva v `localStorage` se je delilo med offline in Supabase načinom (online je pokazal
  offline rešitev) → `store.setScope('<adapter>-<userId>')`.
- **SQL:** `herodle_cmp` je ena funkcija za `herodle_check` in `herodle_compare`; `herodle_fill` vstavlja le manjkajoče
  dni (`md5(salt || mode || date || id)`, okno `min(n − 1, 120)`); mešani bazen se izogne liku MCU/DC istega dne.

## Preverjeno

- `node tests/run-node.mjs` in `tests.html`: 123/123 (20 testov Herodla).
- Offline (`?offline=1`): rešeni vsi trije bazeni (Mešano v 3, MCU v 1 → Jasnovidec, DC predaja), `?date=` 23.–28. 11.
  (niz 3, predaja prekine niz, histogram s 3/5/10+, povprečje 5,8), bonus po osvežitvi nadaljuje pri 2. vprašanju,
  deljenje, težki način (zavrne Wonder Woman z razlogom, stikalo zaklenjeno med igro), dosežki/XP/kovanci.
- Supabase (testni profil `?igralec=hdtest1`): Klasika rešena prek RPC; odgovori `herodle_check` pred rešitvijo
  vsebujejo le barve (brez id-ja lika — preverjeno na surovem HTTP odgovoru); `herodle_daily` z anon ključem →
  401, prijavljen → 403; shema `private` (sol) ni izpostavljena; `herodle_check` brez prijave → 401;
  `herodle_reveal` za danes brez `give_up` → `not_past`; predaja zapiše vrstico v `herodle_giveups`;
  fikstura 200/200 enaka s `herodle_compare`. Razpored: 0 ponovitev v oknu, 0 trkov mešani/MCU/DC, bazena pravilna.
- Advisors: security — za Herodle le INFO »RLS brez pravil« (`herodle_daily`, `private.herodle_secret`; namenoma)
  in obstoječi WARN o anonimni prijavi (velja za ves projekt); performance — nič novega.
- Testni profil `HdTest` in njegove vrstice izbrisani (auth.users, profiles + kaskada); liki in razpored ostanejo.
- Telefon 375×812 in namizje 1280: posnetki pregledani (kratice v ozkih celicah, avtocomplete pod vnosom).
- Konzola brez napak v igri in na dashboardu (offline); online le pričakovani 401/403 iz varnostnih testov.

## Ni bilo preverjeno

- Pravi telefon s tipkovnico: pritrditev polja nad tipkovnico (`visualViewport`, predlogi navzgor) — emulator nima
  tipkovnice. Vlečenje pri razvrščanju na dotik (gumbi ▲▼ delujejo).
- Zvok na pravi napravi, `navigator.share` na telefonu, `prefers-reduced-motion` s sistemsko nastavitvijo.
- Prehod čez polnoč (»Nov dan, nov junak«) — le koda (preverja vsakih 20 s).
- Dosežka `teden`/`mesec` (logika nizov je testirana, celotnega teka ne).
- »Ta teden« v Prijateljih: lestvica huba vrne najboljši rezultat igralca čez vse seede igre (vključno z MCU/DC).

## Ročno preverjanje podatkov (`unsure`)

Ta polja se ne uporabljajo v bonus vprašanjih; po preverjanju jih odstrani iz `unsure` (in popravi vrednost):
- `captain-america`: firstFilm = 1990
- `hulk`: alignment = "Antijunak"
- `black-widow`: home = "Moskva"
- `scarlet-witch`: species = "Mutant"
- `quicksilver`: species = "Mutant"
- `ant-man`: nemesis = "kang"
- `wasp`: firstFilm = 2015, alterEgo = "Janet van Dyne"
- `captain-marvel`: species = "Človek", home = "Hala"
- `ms-marvel`: species = "Inhuman"
- `yelena-belova`: home = "Moskva"
- `red-guardian`: alignment = "Antijunak"
- `star-lord`: species = "Človek", nemesis = "ronan"
- `drax`: species = "Vesoljec"
- `nebula`: home = "Titan"
- `mantis`: species = "Vesoljec"
- `ebony-maw`: firstComic = 2013, home = "Titan", nemesis = "doctor-strange"
- `killmonger`: home = "Wakanda"
- `abomination`: home = "Moskva"
- `red-skull`: firstFilm = 1990
- `mandarin`: firstFilm = 2021
- `sersi`: firstComic = 1963
- `silver-surfer`: gender = "M"
- `galactus`: firstFilm = 2007, nemesis = "silver-surfer"
- `lizard`: firstFilm = 2012
- `cyclops`: origins = ["Rojen","Nesreča"], nemesis = "apocalypse"
- `beast`: firstFilm = 2003
- `psylocke`: firstFilm = 2006
- `emma-frost`: firstFilm = 2011
- `sabretooth`: home = "Kanada"
- `juggernaut`: home = "Westchester"
- `apocalypse`: nemesis = "cyclops"
- `cable`: home = "New York"
- `blade`: home = "London"
- `superman`: firstFilm = 1951
- `batman`: firstFilm = 1966
- `shazam`: firstComic = 1939
- `plastic-man`: home = "New York"
- `krypto`: firstFilm = 2022
- `guy-gardner`: home = "Baltimore"
- `metamorpho`: home = "Metropolis"
- `hawkgirl`: alterEgo = "Shiera Hall"
- `terra`: nemesis = "beast-boy"
- `two-face`: firstFilm = 1989
- `king-shark`: species = "Polbog"
- `deathstroke`: home = "Jump City", nemesis = "nightwing"
- `black-manta`: home = "Atlantski ocean"
- `trigon`: home = "Azarath"
- `lobo`: actors = ["Jason Momoa"], firstFilm = 2026
Ostali podatki so iz spomina in niso bili preverjeni z zunanjimi viri; najbolj tvegani so `home` (kje »živi«) in `firstFilm`.

## 2. faza — Emoji, Kostum, Dosje, arhiv, popolni dan (`prompts/14-herodle-nacini.md`)

### Načrt
- [x] `hints.js` — vseh 180 likov: 5 emojijev, paleta 3–5 (palette[0] = color), simbol ali null, 6 namigov dosjeja,
      2–3 dejstva; pisano v serijah (Avengers/kozmos/zlobci/FF+ulica/pajek/X-Men/DC liga/Titani/Gotham/DC zlobci);
      21 dvomljivih dejstev v `unsure` (seznam spodaj)
- [x] `logic.js` (dodano, Klasika nespremenjena): `colorName` (hex → 12 slovenskih imen), `leaksName`, `validateHints`,
      `hintStage`/`visibleHints`, `stepGuess`, offline razpored načinov (cikel brez ponovitev, brez trkov z ostalimi
      načini isti dan), deljenje (`hintShareText`, `shareAllText`), `isPerfectDay`, XP, `archiveDates`, komentator
- [x] `modes/hintmode.js` (skupno ogrodje) + `emoji.js` (pop), `kostum.js` (trakovi + krog, 💡 po 3 / 🔰 po 5),
      `dosje.js` (papir, odtis, zatemnjeni namigi, poraz po 6)
- [x] `daily.js`: `hints(mode, date)`, `check` za nove načine (online RPC / offline `shared/storage.js`, `hints.js`
      dinamično); `store.js`: arhivsko stanje, `archiveView()`, popolni dnevi, rešene arhivske uganke
- [x] Kartica »Dosje razkrit« (vsi načini): paleta kot trakovi + dejstva (MutationObserver v `main.js`, `hints.js` šele takrat)
- [x] Zavihki (4), »Naslednji način →« (tudi v Klasiki), statistika in lestvica za vse načine, pomoč
- [x] Arhiv 📅 (ikona v glavi): koledar 30 dni × 6 ugank, rešeno/predano/ni rešeno/neodigrano, lokalna igra, samo
      pogled za dneve, rešene kot dnevne; XP 5, `reportGame({ daily: false })`, `herodle:archive`, Arhivar
- [x] Popolni dan (animacija, +20 XP, dosežek), »Deli vse današnje«, 5 novih dosežkov, 4 nove naloge
- [x] Supabase: `herodle_hints`, `herodle_progress`, `herodle_hint`, razširjeni `herodle_check`/`herodle_fill`/guard/
      constrainti; `herodle-hints.sql` iz `tools/herodle-sql.mjs`; pognano kot migracije `herodle_faza2`,
      `herodle_hints_data_1`, `herodle_hints_data_2`
- [x] Testi `tests/herodle2.js` (14 novih; skupaj 136/136), testi 1. faze nespremenjeni

### Dnevnik
- **Zastave v emojijih** (🇪🇬, 🇷🇺 …) Windows izriše kot črke (»EG«) → zamenjane (🪆, 🍁, 🔺 …), test to prepoveduje.
- **Detektor imen** (`leaksName`): besede z »sklonsko« primerjavo (5+ črk brez zadnje črke, 4 črke kot predpona, krajše
  točno) + vsaka beseda alter ega (≥ 4 črke). Ujel je npr. »princesa« ↔ Diana Prince, »električar« ↔ Elektro,
  »pokol« ↔ Carnage, »tarča« ↔ Bullseye (simbol) — vse prepisano.
- **Barve:** `#f9a825` (Wasp, Hercules, Odin, Doctor Fate) je »zlata« (meja oranžna/zlata pri odtenku 36°).
- **Razpored:** `herodle_fill` ima nove načine na koncu seznama, izogne se liku istega dne v katerem koli načinu;
  obstoječe vrstice Klasike so ostale enake (md5 razporeda 3 bazenov pred in po migraciji enak). Novi načini so
  napolnjeni od 23. 11. 2026; 22. 11. se dopolni ob prvem `herodle_reveal` (deterministično).
- **Kostum** ima namesto rotacijske »pop« animacije razpiranje (prejšnja je povzročila vodoravni drsnik).
- **Dosje** nima »Predam se« (po 6 namigih se konča sam), Emoji in Kostum ga imata.
- **Nasvet za 3. fazo:** `isDone` je del vmesnika načinov (za »Naslednji način →«).

### Preverjeno
- `node tests/run-node.mjs`: 136/136 (20 testov 1. faze nespremenjenih, 14 novih); `tests.html` v brskalniku.
- Offline (`?offline=1`): Emoji (2 napačna → 3 emojiji, rešen), Kostum (osvežitev sredi igre — namigi ostanejo;
  💡 po 3, simbol »brez simbola · DC« po 5, rešen v 6), Dosje (osvežitev po 2 napačnih, rešen v 3), Klasika v 1 →
  🏆 popolni dan (toast, +20 XP, dosežek); `?date=2026-11-24` Dosje izgubljen po 6 (»Dosje je zaprt«); arhiv:
  Klasika in Emoji 22. 11. rešena → `stats:*` in `solved-days` nespremenjeni (niz ne šteje arhiva), Emoji mojster se
  v arhivu ne odklene; dan 23. 11. v arhivu samo pogled.
- Supabase (testna profila HdTest2/HdTest3): pred rešitvijo ni zahtevka za `hints.js` (Network/Performance), po rešitvi
  da; `herodle_hint` po osvežitvi pri 2 napačnih vrne točno 3 namige dosjeja; `herodle_hints` → 42501, `herodle_daily`
  → permission denied, `herodle_progress`: lastna vrstica berljiva, tuja ni (drugi profil vidi `[]`), insert/update
  zavrnjena; Emoji rešen prek RPC; Klasika vrača le barve (isti razpored kot pred fazo); `herodle_hints_for` (SQL) se
  ujema z `visibleHints` (JS); md5 vseh 180 namigov v bazi = md5 iz `hints.js`.
- Advisors: security — nova le INFO »RLS brez pravil« za `herodle_hints` (namenoma) in projektni WARN o anonimni
  prijavi (tudi `herodle_progress`, pravilo je le `user_id = auth.uid()`); performance — nič novega.
- Testna profila in njune vrstice izbrisani (auth.users + profiles + kaskada: progress, scores); razpored in namigi ostanejo.
- Telefon 375×812: Emoji, Kostum, Dosje, arhiv (popravljen preširok koledar) brez vodoravnega drsenja; namizje 800 px:
  vsi trije načini, končna kartica s paleto in dejstvi, arhiv. Konzola brez napak (igra + dashboard).

### Ni bilo preverjeno
- Online predaja (`herodle_reveal` z `give_up` za nove načine) in online poraz v Dosjeju — logika je ista kot offline in v SQL.
- Online arhiv (danes je v bazi samo 22. 11.; prikazan je koledar, igranje online arhiva ne).
- »Deli vse današnje« in deljenje novih načinov v odložišče — le testi besedila, ne `navigator.share` na telefonu.
- Animacija popolnega dne ob `prefers-reduced-motion` in na pravem telefonu; prehod čez polnoč sredi igre.
- Dosežek Arhivar (10 ugank) in naloge v hubu (dogodki se pošiljajo, celoten tek naloge ni bil odigran).

### Ročno preverjanje (2. faza, `hints.js` → `unsure`)
Ta dejstva so na kartici lika; po preverjanju odstrani oznako iz `unsure` ali popravi besedilo:
- `wasp` facts[0] »Ekipi Avengers je dala ime.« · `wong` facts[0] · `us-agent` facts[0] (MCU 2021)
- `red-guardian` dossier[5] »… s srpom in kladivom« · `agatha-harkness` facts[1] (zajec Senor Scratchy)
- `yondu` facts[1] (kovinski zobje) · `kang` facts[1] (rodbina Richards) · `zemo` facts[1] (oče zlobnež)
- `baron-mordo` facts[1] (Transilvanija) · `sersi` facts[0] (Kirka v Odiseji) · `mister-fantastic` facts[1] (sin)
- `galactus` facts[1] (MCU 2025) · `iron-fist` facts[1] (K'un-Lun) · `psylocke` facts[1] (film 2006)
- `sabretooth` facts[1] (rojstni dan) · `ghost-rider` facts[1] (Zarathos) · `supergirl` facts[1] (film 2026)
- `etrigan` facts[1] (rime) · `scarecrow` facts[1] (ptice) · `brainiac` facts[1] (potomec) · `reverse-flash` facts[1]
Vsi emojiji, dosjeji in dejstva so pisani iz spomina (ne iz zunanjih virov); najbolj tvegana so dejstva o filmih.

### Kaj mora uporabnik narediti v Supabaseu
Nič — migracije so pognane. Za novo okolje: `supabase/games/herodle.sql` → `herodle-heroes.sql` → `herodle-hints.sql`.

## Popravki (23. 11. 2026)

- [x] Prijava v obstoječ profil že v oknu »Kdo igra?« (prej je bilo treba ustvariti lažen profil)
- [x] Herodle: stanje dneva, statistika in arhiv se sinhronizirajo med napravami (tabela `herodle_state`,
      `store.attachCloud/pull/flush`, združevanje `mergeValue`; migracija `herodle_state_sync` pognana, advisors brez novih opozoril)
- [x] Ekonomija: naloge niso več pod dnevno mejo kovancev. Prej je bila meja 250 za vse vire skupaj, zato je
      prevzem tedenske naloge na aktiven dan del nagrade »pojedel«. Zdaj je **meja igranja 120** (igre, zmage, niz,
      nivoji, dosežki, `award_coins`), naloge (15/25/40, +25, 100/150) pa se izplačajo v celoti in se v mejo ne štejejo
      (`COINS.PLAY_PER_DAY`, `isCapped`, `private.grant_coins`). `report_game` vrne `capped`, hub enkrat na dan pokaže
      »Dosežena dnevna meja kovancev za igranje«. Simulacija: tipičen ~144 🪙/dan (prej ~132), legendarni 25. dan;
      maksimalen ~267/dan, legendarni še vedno **najprej 14. dan**.

## Način Skupine 👥 (`prompts/43-herodle-skupine.md`, 29. 11. 2026)

### Načrt
- [x] Generator `groups.js` (kategorije iz podatkov + ročne, deterministično iz seeda, enolična rešitev, zavajajoča skupina,
      težavnost tedna) + testi (`tests/herodle5.js`, 2000 seedov)
- [x] 43 ročnih kategorij v `groups-curated.js` (zanesljivi `ids` + `unsure`), preverjeno z WebSearch, kjer ni očitno
- [x] Način `modes/skupine.js` (mreža 4×4, izbor, 4 življenja, »Ena manjka!«, ponovljen izbor brez kazni, Premešaj/Počisti/Potrdi,
      razkritje po 4 napakah, kartica »Dosje razkrit« s klikom na ime)
- [x] `daily.js`: `groupsToday`, `groupsState`, `groupsCheck`, `groupsReveal` (online RPC / offline javni seed)
- [x] Supabase: `herodle_groups` (ni berljiva), `herodle_groups_today`, `herodle_check`/`herodle_hint`/`herodle_reveal` za `skupine`,
      `herodle_progress.found/tries`, `skupine` v vseh `check (mode in …)` in `herodle_guard`; uvoz `private.herodle_groups_import`
- [x] `tools/herodle-groups.mjs` (skrivni seed iz okolja) → 365 dni uvoženih (29. 11. 2026 – 28. 11. 2027), kontrolna vsota baza = lokalno
- [x] Deljenje brez imen, »Deli vse današnje« (ločena vrstica + »🌟 Super dan«), arhiv 📅 (stolpec 👥), vadba ♾️, Herodex (🥉 za najdene skupine)
- [x] Dosežki `brez-napake`, `kozmicna-prva`, `super-dan`, `skupinar`; XP 15 / +10 brez napake / +20 super dan; naloge `groups`,
      `groups-clean`, `w-groups-4` (`from` 30. 11.); lestvica »👥 Skupine« (napake, `asc`), statistika napak 0–4
- [x] Preverjanja v brskalniku (offline, online, telefon, namizje), testi, dokumentacija, commit

### Dnevnik
- **Enoličnost.** Vsak lik na mreži je v svoji kategoriji v `ids` (zanesljivo) in v nobeni od ostalih treh niti v `ids` niti v
  `unsure`. Pri samodejnih kategorijah je lik z dvomljivim poljem (`unsure` v `heroes.js`, npr. `home`) »dvomljiv« za vse
  kategorije tega polja. `validatePuzzle` to preveri, test na 2000 seedih.
- **Zavajajoča skupina.** Generator najprej izbere kategorijo K (ni med izbranimi), ki jo izpolnijo 4 člani ene skupine IN vsaj en
  lik druge skupine, in člane izbere tako (npr. 4 iz »Dom: Gotham« + peti Gothamčan v skupini »Antijunaki«). `decoys()` v testu.
- **Težavnost.** Profil kategorij po dnevu (`PROFILE`: pon/tor d = 1,2,2,3 · sre–pet 1,2,3,4 · vikend 2,3,4,5) in izbira likov z
  najmanjšo `fameDist` do `dayFame`. Leto: povprečna prepoznavnost pon/tor 1,45, vikend 2,05. Stopnja skupine v uganki (🟫 ⬜ 🟨 🟪)
  je vrstni red po težavnosti kategorije.
- **ALL_MODE_IDS** ostane seznam načinov z likom dneva (testi razporeda); dodan `EVERY_MODE_IDS` (+ `skupine`) za guard v `daily.js`
  in niz `niz-30`. V SQL je `skupine` v vseh seznamih načinov razen `herodle_day_stats` (Skupine nimajo agregata dneva).
- **Lestvica.** Rezultat = napake; ob enakem številu odloči čas oddaje (`get_leaderboard` razvrsti po `created_at`). `meta.ms` hrani čas
  reševanja. `ui.leaderboard` zna format po zavihku (`tabs[].format`), da zavihek Skupine kaže »1 napaka«, ne »1 poskus«.
- **Uvoz.** JSON je kompakten (indeksi likov in kategorij, niz skupin po ploščicah), 4 stavki po ~19 KB; datoteka z rešitvami je bila
  zunaj repoja in po uvozu izbrisana. Seed je bil naključen in ni nikjer shranjen (ni potreben: uvoženi dnevi se ne spreminjajo).
- **Popravek med preverjanjem:** po porazu online se niso razkrile vse skupine (strežnik ne pošlje `id` skupine, primerjava
  `undefined === undefined`) → primerjava po članih (`keyOf(ids)`).

### Preverjeno
- `node tests/run-node.mjs` in `tests.html`: 304/304 (11 novih testov Skupin; vsi stari zeleni).
- Offline: rešeno brez napake (30. 11., najprej kozmična → `kozmicna-prva`, `brez-napake`), z 1 napako (29. 11.), poraz s 4 napakami
  (1. 12. prek `?date=`, ponovni poskus zavrnjen `finished`), osvežitev sredi uganke (najdena skupina in srčki ostanejo),
  »Ena manjka!«, ponovljen izbor; arhiv 27. 11. (ne vpliva na statistiko, `archive-solved`); vadba Skupine; »Deli vse današnje«;
  statistika Skupin; kartica lika ob kliku; Herodex se napolni.
- Online (testni profil, na koncu izbrisan): `herodle_groups_today` vrne le `tiles`, `herodle_hint` pred rešitvijo le
  `found/tries/wrong` (brez skupin), `herodle_groups` → *permission denied*, `herodle_groups_import` ni dosegljiv prek API,
  `herodle_reveal('skupine', danes)` → `not_past`, prihodnji dan → `future_date`, »Ena manjka!«, strežniški `repeat`, neveljavni
  id-ji → `invalid_tiles`, poraz → ponovni poskus `finished`, osvežitev ohrani stanje, po koncu razkritje vseh 4. Arhiv za dni pred
  uvozom (do 28. 11.) pade na javni seed.
- Konzola igre brez napak. Telefon 375×812 in namizje, tema Noir.
- Advisors: security le INFO »RLS brez pravil« za `herodle_groups` (namerno, kot `herodle_daily`); performance brez novih.

### Ni bilo preverjeno
- **Super dan** v brskalniku (zahteva rešene vse 4 načine popolnega dne + Skupine isti dan) — logika je v `main.afterSolve`, ni testa z UI.
- Dosežek `skupinar` (10 dni) in tedenska naloga `w-groups-4` (4 dni) — le pregled kode.
- Sinhronizacija Skupin med dvema napravama v živo.
- ~~Napaka 400 na dashboardu~~ — **popravljeno:** šlo je za `herodle_reveal('skupine')` za arhivski dan pred uvozom ugank
  (`no_puzzle`), konzola zavihka jo je prenesla na dashboard. Dnevi pred `groups.ONLINE_FROM` (29. 11. 2026) se zdaj generirajo
  iz javnega seeda brez klica strežnika (dnevniki Supabase: drugih 400 ni bilo).

### Ročne kategorije, ki čakajo na preverjanje
Generator ne uporabi likov iz `unsure`; ti seznami so namenoma široki. Smiselno ročno pregledati predvsem: `r:kamni` (kdo je v MCU
res držal kamen), `r:sorojenci` in `r:starsi` (družinske vezi stripi vs. MCU), `r:vladarji`, `r:znanstveniki`, `r:piloti`,
`r:plasc`, `r:rogovi`, `r:plesasti` (videz se razlikuje med stripi in filmi). Ob dvomu lik prestavi iz `ids` v `unsure`.

### Kaj mora uporabnik narediti v Supabaseu
Nič — migracija `herodle_skupine_43` je pognana, 365 dni ugank je uvoženih. Čez leto (ali za več dni) ponovno:
```
$env:HERODLE_GROUPS_SEED = '<vsaj 24 naključnih znakov, NE v repo>'
node tools/herodle-groups.mjs --days 365 --chunk 92 --out $env:TEMP\herodle-groups.sql
```
in vsebino datoteke poženi v SQL editorju (kot lastnik baze), nato datoteko izbriši. Pretekli in današnji dnevi se ne prepišejo.

### Ni narejeno
- Statistika dneva (»Danes igralo … bil si boljši od …«) za Skupine — `herodle_day_stats` ne pozna napak 0–4; namesto tega je mini
  porazdelitev napak v panelu »Prijatelji danes« in histogram napak v Statistiki.

# Dirka frnikol (`games/frnikole/`)

Prompt: `prompts/16-frnikole.md` (1. del: solo Dirkalni dan proti botom). Stanje: **končano** (23. 11. 2026).
Naslednja prompta: `prompts/17-frnikole-multiplayer.md`, `prompts/18-frnikole-stave.md`.

## Načrt

- [x] `race.js` — čista deterministična simulacija (telesa krogle + `collideAll` Rušilca), krmiljenje po poti, forma
      (pogon, oprijem, masa), sunki (3, ohlajanje 1,5 s, pomoč / bočni), padci in kontrolne točke, razcepi, cilj, foto finiš
- [x] `track.js` (format = proga krogle + `path`, `widths`, `splits`, `cps`, `grid`, `finish`, `target`), validator, poti
- [x] `odds.js` — kvote iz 30 tihih simulacij (zmaga, stopničke, 2 dvoboja), po kosih brez zamrznitve UI
- [x] `bets.js` — stave, izplačila, posojilo, končni rezultat · `bots.js` — 5 osebnosti, 14 imen, stave in sunki iz seeda
- [x] `day.js` — 16 frnikol, forma, dnevni načrt 5 dirk iz seeda · `texts.js` — 52 variant komentatorja
- [x] 3 proge z generatorjem `tools/frnikole-tracks.mjs` (želvica, ASCII izpis, preverjanje s tihimi simulacijami)
- [x] `view.js` (podrazred `Renderer`: frnikole, imena, kamera vodilni/moja/pregled, učinki), `sound.js` (podrazred `Audio`)
- [x] `game.js`: meni, dnevni izziv (prvi poskus šteje), prosta igra (3–7 botov), stavnica, dirka v živo, obračun, konec dneva
- [x] Hub: `submitScore`, `reportGame`, `awardXp`, 6 dosežkov, 4 naloge, `reportEvent` (`frnikole:kvota|tocke|stava`)
- [x] `games.json` (live), povezave v meniju Krogle in Rušilca, 13 testov (`tests/frnikole.js`), README

## Dnevnik

- **Fizika frnikole:** frnikola nima vhoda igralca, a ima »pogon« (vhod `stepBody` ≈ 0,5 proti točki 2 m naprej po
  svoji poti + bočni zamik linije iz seeda). Brez tega bi frnikole na ravnih delih obstale (trenje tal 1,6/s). Oprijem je
  dodatna sila, ki duši bočno hitrost glede na smer proge. Razlike forme so majhne (pogon ±3,4 %), izid je odprt.
- **Hitrost:** ena tiha dirka (8 frnikol, ~28 s) traja ~12 ms v Node, 30 simulacij za kvote ~0,4 s v brskalniku → Web
  Worker ni bil potreben; kvote se računajo po kosih (3 simulacije, nato `setTimeout 0`).
- **Razcepi:** prvi poskus je imel čelni notranji zid stranske poti — frnikole so se zaletele in obstale/padle. Popravljeno:
  pred razcepom se ciljna širina zoži (frnikole se zberejo), notranji zid se začne šele v 2. vrstici. Frnikola, ki pade na
  tvegani poti, naslednjič izbere stransko (sicer bi v Kuhinji pri žlici padala v nedogled).
- **Valjarna:** stranska pot razcepa je segala v sosednji odsek (luknje v ograji) → odsek S podaljšan za 5 vrstic.
- Preverjanje generatorja (`node tools/frnikole-tracks.mjs -v`, 80 simulacij z nevtralno + 80 z naključno formo):
  - `01-kamnolom`: 104 m, zmagovalec 28,0 s (26,1–29,8), padcev 1,4/dirko · (a) vsi v cilju ✓ · (b) največ 23 % (barva), 24 % (start) ✓ · (c) 20–40 s ✓
  - `02-kuhinja`: 83 m, zmagovalec 25,8 s (24,3–28,9), padcev 0,7/dirko · (a) ✓ · (b) 19 % / 27 % ✓ · (c) ✓
  - `03-valjarna`: 102 m, zmagovalec 25,3 s (23,8–26,6), padcev 0,3/dirko · (a) ✓ · (b) 19 % / 23 % ✓ · (c) ✓
  - Startna mesta spredaj desno so v Kamnolomu malo boljša (prvi zavoj je desni) — v mejah, a vidno v statistiki.
- **Kamera pri nizkem FPS:** vzmet kamere je imela korak omejen na 0,05 s na sličico → v počasnem (skritem) zavihku je
  kamera zaostajala. Zdaj podkoraki do 0,3 s. Simulacija dela do 90 korakov na sličico (dt ≤ 0,25 s).

## Preverjeno

- `node tests/run-node.mjs` in `tests.html`: 150/150 (vsi obstoječi testi Krogle in Rušilca nespremenjeni).
- V brskalniku (`?offline=1`): cel **dnevni** Dirkalni dan (5 dirk, stave na zmago/stopničke/dvoboj, sunek) → rezultat na
  dnevni lestvici, meni pokaže »Danes: … točk · trening«; cela **prosta igra** s 7 boti (5 dirk, stave, bočni sunki) do
  `ui.results`; `?fast=1&auto&track=1|2|3` — cel dan na vsaki progi brez izrisa.
- Konzola brez napak v igri, Krogli, Rušilcu in na dashboardu; povezavi »🔮 Dirka frnikol« v Krogli in Rušilcu.
- Telefon 375×812 (stavnica v dveh stolpcih, plavajoč »Na start«, dirka z 8 barvnimi gumbi in velikima gumboma sunka,
  komentator v 2 vrsticah) in namizje (stavnica, dirka, pregled proge, obračun, končni zaslon).

## Ni bilo preverjeno

- Dirka v realnem času pri polnih 60 FPS: zavihek brskalnika med testiranjem ni bil viden (≈ 1,5 FPS), zato je bil potek
  dirke večinoma preskočen z `__fr.skip()`; kamera, zvok in počasni posnetek pred ciljem so preverjeni le delno.
- Zvok (WebAudio) ni bil poslušan. Samodejno nižanje kakovosti je preverjeno le v skritem zavihku (spusti se na Nizko).
- Dosežki `saboter`, `milijonar`, `brez-sunka`, `foto` in naloge v hubu niso bili odklenjeni v brskalniku (pogoji so v kodi).
- Supabase način (lestvica, `reportGame`, naloge) — le offline adapter.

## Ni bilo narejeno

- Kratek posnetek cilja po dirki (replay) — namesto njega je počasni posnetek tik pred ciljem, ko je tesno.
- Premične ploščice (`movers`) in ventilatorji na progah niso uporabljeni (generator nima pomožne funkcije zanje).
- Shranjevanje napol odigranega dne ob osvežitvi strani (poskus dneva je porabljen ob začetku).

# Smučarski skoki (`games/skoki/`)

Prompt: `prompts/11-skoki.md` (1. faza od treh). Stanje: **končano** (24. 11. 2026).
Naslednja prompta: `prompts/12-skoki-tekma.md`, `prompts/13-skoki-pokal.md`.

## Načrt

- [x] `dmath.js` — deterministični sin/cos/atan2 (polinomi, napaka < 1e-9), tabele, hash/šum, PRNG (brez `Math.*` trigonometrije v simulaciji)
- [x] `hill.js` — profil iz parametrov (miza, prehod, zalet; grbina, strmina, prehod, iztečišče), `validateHill`, pravila (vrednost metra, base, veter)
- [x] `wind.js` (off/const/random iz seeda, vzdolž doskočišča + sunki), `physics.js` (zalet, odriv, let z CL/CD/CM tabelami in PD regulatorjem, pristanek, iztek)
- [x] `scoring.js`, `judges.js` (5 sodnikov, brez najvišje in najnižje, kompenzacije, zapis za lestvico), `bot.js`, `balance.js`
- [x] `ghost.js` (spremembe vnosov → varint → base64, < 4 KB), `replay.js` (posnetki, rezi kamere), `texts.js` (komentator, 60 vrstic)
- [x] 3 skakalnice (Brezova K60/HS68, Bistra K95/HS106, Orlova K125/HS140) kot JSON s temami
- [x] Testi `tests/skoki.js` (17), `tools/skoki-balance.mjs`, uglaševanje do ciljev
- [x] Izris: `render/` (svet iz profila, jeklena konstrukcija, stopnice, črte daljave, K/HS, zelena črta rekorda, publika in
      zastave z valovanjem v shaderju, smreke, gore, jezero, sneženje, panoji, skakalec s pozami, ghosti, kamera, post iz Krogle)
- [x] HUD (trak v slogu prenosa, semafor, merilnik nagiba, namigi, komentator, semafor daljave, rezultatna kartica), zvok
- [x] Načina Trening (zaletno mesto, veter, ghosti) in Rekord skakalnice (3 skoki, najboljši na lestvico + ghost)
- [x] Hub: lestvice (seed `hill:<id>`), `reportGame`, `reportEvent`, XP, 10 dosežkov, 4 naloge; `hub.saveGhost/getGhosts` z `order: 'desc'`
- [x] Stran z drsniki (`?debug=1`): drsniki po skupinah, urejevalnik krivulj, grafi, ponovitev z novimi parametri, izvoz, boti
- [x] `supabase/games/skoki.sql` (pognan kot migracija `skoki_ghosts`, 24. 11. 2026), `games.json` (live), dokumentacija

## Dnevnik

- **Fizika najprej.** Prva kalibracija je pokazala, da je daljava zelo občutljiva na vzgon (`liftScale` 1,0 → 1,15 = +44 m na
  Orlovi). Uglašeno na 1,05; dolžina zaleta (`e2`) in privzeto mesto na skakalnico tako, da bot 0,7 skače okoli K.
- **Veter.** Najprej je čelni veter skok celo skrajšal (upor > vzgon). Fizikalno pravilno je, da veter piha vzdolž pobočja,
  zato ima čelni tudi komponento navzgor — po tem +2 m/s na Orlovi da ~+12 m (`wind.updraft` 0,8).
- **Zaletna mesta** so bila sprva preblizu (0,37 km/h); razmik povečan na 0,85–1,1 m (≈ 0,55–0,75 km/h na mesto).
- **Pristanek.** Na mali skakalnici je ekvivalentna višina padca večja (nižje hitrosti → strmejši spust), zato so meje
  `hTele/hTwo` dvignjene. Brez klika skakalec refleksno pristane trdo (`none`, −4 pri sodnikih); klik po refleksu = padec.
- **Prezgodnji odriv** je bil precej hujši od prepoznega zaradi dodatne izgube hitrosti (~7 m) — odstranjena, zdaj sta simetrična.
- **Napaka, najdena v brskalniku:** dogodek pristanka je imel `type` prepisan z vrsto pristanka, zato se zvok, publika in
  počasni posnetek niso sprožili (rezultat pa je bil pravilen). Popravljeno (`kind`).
- **Izris.** Kamera je bila sprva previsoko in preblizu; za ozadje je dolina z gozdom delovala kot zid → nižji breg na
  daljni strani, brez dreves ob doskočišču, zelene črtice smrečja ob robovih (občutek globine), mehka senca pod skakalcem,
  pokončni zaslon: kamera dlje in skakalec na sredini. Shaderji se prevedejo ob nalaganju (`gl.compile`).

## Občutek in uglaševanje

- Okno napadnega kota je ozko: ±5° od optimuma (~29°) pomeni na Orlovi 10–20 m. Zato je desno merilnik z zelenim oknom
  (in ciljno puščico). Brez premikanja miške skakalec »sede« (velik upor) in pristane ~K − 35 m, a ne pade, če klikne za telemark.
- Odriv: ±25 ms ✨ je težko, ±60 ms je še »dober« in izgubi le nekaj metrov. Pozen odriv bolj vrti naprej (težji začetek leta).
- Prvi skok brez znanja: z namigi (»Drži …«, »Zdaj spusti!«, »Nagni se naprej«, »Klik za telemark!«) pristane pred K brez
  padca. Kdor sploh ne klikne in ne nagiba, pade ob pristanku (»Snežni angel«).
- Sodniki: miren let (bot) dobi 18,5–19,5; nemirno vodenje z miško 15–17. Telemark > dve nogi > trd pristanek > dotik > padec.
- Uglašeno na strani z drsniki in z orodjem: `liftScale`, `updraft`, `prepRate` (3 rad/s), `hTele/hTwo/hNone`,
  `wobbleFree/wobblePerPoint`, `earlySpeedLoss` (0).

## Preverjeno

- `node tests/run-node.mjs` in `tests.html`: 167/167 (17 novih za skoke; Krogla, Rušilec in ostali nespremenjeni).
- Brskalnik (offline): meni, trening na vseh treh skakalnicah, Rekord skakalnice (3 skoki → lestvica, ghost, +40 XP,
  `reportGame` → kovanci na dashboardu), izbira ghosta prijatelja s klikom na lestvico, dva ghosta hkrati, replay z rezi
  kamere (spredaj ob mizi, od strani, od spodaj) in časovno osjo, `?bot=0.8` (cela zanka z novim skokom), stran z drsniki
  (grafi trajektorije in α, primerjava z ghostom).
- Vnos po vseh poteh (miška: pointer dogodki, tipkovnica: preslednica + puščice, dotik: drža/dvig/tap) z avtomatiziranimi
  dogodki, usklajenimi s simulacijo: 10 scenarijev na Brezovi in Orlovi, 3 na Bistri (popoln, prezgodnji, prepozen odriv,
  telemark, dve nogi, brez klika, prepozen klik, preveč naprej, preveč nazaj).
- Konzola brez napak v igri, Krogli, na dashboardu in v `tests.html`. Telefon 375×812 (meni, semafor, let, kartica) in namizje.

## Ni bilo preverjeno

- **Ročno igranje v realnem času** (»sam skoči 10 skokov«): okno brskalnika med testiranjem ni bilo vidno (skrit zavihek,
  ~1–3 FPS), zato so skoki odigrani z dogodki miške/tipkovnice/dotika, ki jih je sprožal skript ob pravih tickih, in s
  hitrim previjanjem simulacije (`__skoki.fastForward`, samo `?debug=1`). Občutek tajminga v živo ni preizkušen.
- **FPS** na namizju in telefonski emulaciji — meritve v skritem zavihku niso merodajne; samodejno nižanje kakovosti
  se je v skritem zavihku sprožilo.
- **Zvok** ni bil poslušan. **Počasni posnetek** pristanka je preverjen le v kodi (v testih previjanja se preskoči).
- Nagib telefona (`deviceorientation`) in realne naprave.

## Supabase

- Migracija `skoki_ghosts` (= `supabase/games/skoki.sql`) pognana. Advisors: pri novih tabelah le splošno opozorilo
  »anonymous sign-ins« (enako kot pri vseh tabelah, namerno) in INFO »unused index« za nov indeks.
- Lažni JWT v transakciji z rollbackom (10 scenarijev): shrani ✓, slabši rezultat → `saved: false`, boljši ✓,
  nemogoče točke → `impossible_time`, prevelik `data` → `ghost_too_big`, neznana skakalnica → `unknown_level`,
  neposreden insert/update v `skoki_ghosts` → `permission denied`, drug igralec bere ghosta ✓, anon → `permission denied`.
- Brskalnik: `?igralec=1` Rekord skakalnice na Brezovi (3 skoki → `game_scores` seed `hill:brezova`, ghost 388 znakov
  v `skoki_ghosts`, +40 XP, `report_game`); `?igralec=2` vidi »TestSkoki1 66,0 m · 125,3 t« na lestvici, klik naloži
  njegovega ghosta v trening. Popravek: dosežki se ne vpisujejo ponovno (prej 409 v konzoli ob vsakem skoku).
- Testna profila (TestSkoki1/2) in vsi njuni podatki so izbrisani (`auth.users` → kaskadno); baza je kot pred testom.
- Popravek (po testu): lokalni najboljši skok je bil na brskalnik, ne na profil (z `?igralec=2` je bil »Moj rekord«
  ghost prvega igralca, prav tako zelena črta, 🏅 v meniju in »Osebni rekord!«). Zdaj `skoki:best:<userId>:<id>`; stari
  ključi se ob prvem zagonu preselijo k trenutnemu profilu. Preverjeno offline z dvema identitetama v istem brskalniku.

## Popravki po igranju (24. 11. 2026)

- **Kontrole samo z miško (kot pri klasičnih računalniških skokih):** odriv = dvoklik na koncu mize (šteje drugi klik,
  okno `takeoff.dblWindow` 0,4 s), zalet brez držanja, telemark = dvoklik pred tlemi, en klik = dve nogi. Preslednica
  in puščice ne upravljajo skoka; desni klik (meni brskalnika) onemogočen. Na telefonu dvojni tap. `paramsVersion` 2
  (stari ghosti in lokalni rekordi ne veljajo). Bot in testi na dvoklik (+1 test), uravnoteženje praktično enako.
- **Trening ne šteje rekordov** (lokalni rekord, 🏅, »Osebni rekord!« le v »Rekordu skakalnice«).
- **Zvok:** zanke tišje (smuči, veter, publika), vzklik publike po pristanku izzveni (prej je »šumelo« naprej), v meniju
  in v skritem zavihku tišina.
- **Oznake:** črte daljave čez doskočišče prej niso bile vidne (trikotniki so bili obrnjeni navzdol) — popravljeno; dodani
  P-točka, debelejši K in HS s količki in tablami na obeh straneh, barvni pasovi ob robovih območja pristanka.

- **Kontrole, 2. različica (po želji):** namesto dvoklika **levi + desni gumb hkrati** za odriv in telemark, en gumb =
  dve nogi (vnos `btn` 0/1/2, ghost v2). V letu se skakalec **sam nagne** v letalni položaj (smer leta z zamikom
  `autoLag` 0,35 s + `autoAlpha` 34°), miška le popravlja — brez popravka pristane pred K brez padca (test).
  `paramsVersion` 3. Zanke zvoka gredo prek skupnega vodila, ki je v meniju in med pavzi popolnoma utišano.

- **Rekord v metrih:** Rekord skakalnice šteje najdaljši skok brez padca (točke ločijo le enako dolge), prav tako lokalni
  rekord, ghost in lestvica (zapis `daljava × 2 × 10000 + točke × 10`, nov seed `rekord:<id>`). Supabase: migracija
  `skoki_record_in_meters` (`skoki_hills.max_dist`, meja v RPC po daljavi in točkah); preizkušeno z lažnim JWT in
  rollbackom (daljši shrani, krajši z več točkami ne, enako dolg z več točkami da, 165,5 m na Orlovi zavrnjeno).

## Ni bilo narejeno (po načrtu za 2. in 3. fazo)

- Tekma z več igralci, replay v živo, boti kot tekmeci, dnevni izziv, letalnica; svetovni pokal, kariera, trgovina z opremo
  (videz skakalca je že parameter `skin`).

## 2. faza — tekma, dnevni izziv, nove skakalnice (`prompts/12-skoki-tekma.md`)

Stanje: **končano** (24. 11. 2026); SQL pognan v Supabase, test tekme s Supabase še ni bil narejen.

### Načrt
- [x] `sport/competition.js` (serije, vrstni red iz seeda, obratni po rezultatu, rez z izenačenji, DNS/DSQ/DNF, ekipe, nagrade-vtičniki, `restore`) in `sport/live-replay.js` (sender/receiver, vmesni pomnilnik 300 ms, luknje, `need`, `verify`) + `sport/README.md`
- [x] `contest.js` (simulacija iz vnosov, veter serije, žirija, za vodstvo, nagrade, dnevni izbor, odklepi, XP), `jumpers.js` (Moji skakalci, koda/JSON, statistika, 43 izmišljenih imen), značaji bota (`bot.js`, privzeti bot nespremenjen)
- [x] `match.js`: soba + lobby (nastavitve, boti, TV), host (stanje, preverjanje, časovne omejitve, prenos hosta, ponovitev skoka), gledanje v živo, reakcije, lower-third, razglasitev, rezultati; lokalna tekma; Moji skakalci
- [x] `game.js`: »motor skoka« za tekmo (človek / bot / tok), dnevni izziv (3 poskusi, lestvica dneva, ghost vodilnega, pogoji dneva), odklepanje skakalnic kot dosežki, skupine v meniju, 9 novih dosežkov
- [x] 5 novih skakalnic (Zajček, Sipina, Reflektor, Orlovo gnezdo, Mirno morje) + parametri fizike skakalnice (`physics`) + izris novih okolij (noč, puščava, Luna, pomlad, plišasta publika)
- [x] Testi `tests/skoki2.js` (16), fiksture prvih treh skakalnic, cilji uravnoteženja za letalnico/Luno, `games.json` (turn, 1–10, party/daily, 3 naloge)
- [x] SQL `supabase/games/skoki.sql`: nove skakalnice v `skoki_hills`, ghost dnevnega izziva (`d-YYYYMMDD`) v `skoki_save_ghost`
- [x] SQL pognan v produkcijski bazi (migracija `skoki_faza2_skakalnice_dnevni_ghost`, z uporabnikovo potrditvijo): 8 skakalnic v `skoki_hills`, `private.skoki_save_ghost` sprejme `d-YYYYMMDD`; advisors brez novih opozoril
- [ ] Test tekme s Supabase (`?igralec=1/2/3`) in meritev zamika replaya

### Dnevnik
- Fizika prvih treh skakalnic je **nespremenjena** (`paramsVersion` 3): pred spremembami je posnetih 9 referenčnih skokov
  (`tests/fixtures/skoki-ref.json`), test jih ponovi bit za bit. Novi parametri (`gravity`, `airDensity`, `liftScale`,
  `pushScale`, `noAir`, `thermals`) se uporabijo le, če jih skakalnica ima; meje pristanka ostanejo v zemeljskih metrih.
- Letalnica: model 1. faze brez sprememb da le ~155 m; z `liftScale` 1,045 in strmino `beta` 36° do `lArc` 235 se let
  podaljša na ~8 s (bot 1,0: 244 m). Pri večjem vzgonu se let »utrga« (jadranje vzporedno s strmino), zato je razpon med
  spretnostmi velik (0,3: 130 m, 0,7: 197 m, 1,0: 244 m) — cilji za letalnico so zato širši (`balanceTarget`).
- Luna: brez zraka je daljava odvisna le od odriva, zato so boti 141 / 149 / 151 m (cilj za 1,0: K … HS + 2).
- Sipina: toplotni stebri podaljšajo skok za ~4 m; zalet `e2` uglašen na 31,5.
- Lokalna tekma: brez XP (kot trening), `reportGame` s številom ljudi; ne gre na lestvice in ne daje ghostov.
- Sprotna lestvica razvršča po seštevku (kot na TV), izločeni po 1. seriji so pod finalisti, DNF/DSQ/DNS na dnu.
- **Zamik replaya v živo:** gledalec začne, ko ima ≥ 300 ms vnosov; v offline testu (BroadcastChannel) je bil zaostanek ob
  koncu skoka 0 ms (izpis `Skoki: replay v živo, zamik …` v konzoli). S Supabase ni bil izmerjen (glej spodaj).

### Preverjeno
- `node tests/run-node.mjs`: 182/182; `tests.html`: 182/182 (s čisto lokalno shrambo — stari »lokalno: …« testi padejo,
  če v `localStorage` ostanejo podatki prejšnjega zagona; tako je bilo že prej).
- Offline multiplayer v 4 zavihkih (host, 2 igralca, TV): ustvari sobo, pridruži se s kodo in prek `?room=`, tekma z dvema
  serijama in boti do konca; gledalci in TV vidijo iste daljave kot skakalec (brez opozoril o neujemanju pri hostu);
  reakcije pri skakalcu in na TV-ju; odhod hosta sredi skoka (nov host sprejel skok); osvežitev igralca na vrsti (dobi skok znova);
  pridružitev med tekmo (gledalec z reakcijami); odšli igralec = DNS »odšel«; zamuda 10 s = DSQ; »Nazaj v sobo« / »Nova tekma«.
- Lokalna tekma (`?bots=5&fast=1`, `?bots=2`): DSQ ob zamudi, človeški skok, razglasitev, posebne nagrade, statistika.
- Dnevni izziv: trije poskusi (porabi se ob štartu), nato trening, lestvica dneva, poročilo hubu, odštevanje do polnoči.
- Posnetki: meni, dnevni izziv, TV 1920×1080 (lestvica, lower-third z »za vodstvo potrebuje«, trak), telefon 375×812
  (gledalec: slika, kartica, lestvica, reakcije), Reflektor, Sipina, Mirno morje, Orlovo gnezdo. Konzola brez napak (igra, dashboard).

### Ni bilo preverjeno
- **Supabase:** SQL je pognan (glej načrt), ni pa bilo cele tekme s `?igralec=1/2/3` in meritve zamika replaya na Supabase;
  testnih vrstic v produkciji ni bilo ustvarjenih (ni kaj brisati).
- Ročni skoki z miško (vsaj 5 na skakalnico) — brskalniško okno je teklo pri ~1,5 sličice/s, zato so skoki preverjeni z botom
  in razvojnimi pomočniki (`?test=1`); »občutek« letalnice in Lune naj preveri človek.
- Žirija v brskalniku (pokrita s testi; v testnih tekmah nihče ni preskočil 95 % HS).
- Ekipna tekma: le seštevek ekip v rezultatih (vrstni red »po skupinah« ni narejen).
- Zastave (emoji) se na Windows prikažejo kot črki (npr. »SI«) — omejitev sistemske pisave.

### Popravki po igranju (24. 11. 2026)
- **Zajček:** miza je 3 m pri 41 km/h, smuči segajo čez rob že ~0,25 s prej, pritisk tik pred tem je bil prezrt (okno odriva 0,22 s). Nov parameter skakalnice `physics.takeoffWindow` (Zajček: 2 → okna odriva ×2) in manjši, otroški skakalec (`theme.jumperScale` 0,65). Uravnoteženje Zajčka ostane v ciljih.
- **Odriv »nazaj po skakalnici« (vse skakalnice):** fizika ob odrivu nastavi nagib na smer leta + 55°; izris je to pokazal v enem okvirju, zato se je trup prevesil ~1 m nazaj. Zdaj izris (`render/jumper.js`) v prvih 0,3 s leta nagib gladko pripelje z naklona mize. Fizika, ghosti in lestvice so nespremenjeni.

## Prave skakalnice (`prompts/29-skoki-prave-skakalnice.md`)

Stanje: **končano** (24. 11. 2026). SQL pognan v Supabase (migracija `skoki_prave_skakalnice`), test s Supabase (`?igralec=1/2`) ni bil narejen.

### Načrt
- [x] 14 FIS-ovih certifikatov (PDF s skisprungschanzen.com) prebranih in prepisanih v `tools/skoki-real-hills.mjs` (generator JSON-ov)
- [x] Model: `landing.betaL` (lok P → L), `unlock` z `hills`/`group`+`size`, `physics.takeoffWindow` < 1 (ožje okno dobrega odriva); trening skakalnice nespremenjene
- [x] Validator: `group`, `real` (kraj, država, leto, vir, rekord brez imena), do 60 zaletnih mest, miza do 9 m
- [x] 14 skakalnic v `hills/` (`group: "prave"`), skupina v `index.json`, teme po krajih (nova možnost `town`)
- [x] Meni: zložljivi skupini, zastava, K/HS, rekord skakalnice, »po profilu skakalnice v … (certifikat …)«, moj rekord; tekma/lokalna tekma z `optgroup`
- [x] Odklepanje (Planica srednja odprta → Planica velika → ostale velike → letalnice) in 4 dosežki
- [x] `skoki_hills` (SQL blok, migracija, advisors), testi `tests/skoki3.js` (6) + fikstura `tests/fixtures/skoki-bot-ref.json`
- [x] Uravnoteženje: bot izpolni cilje 1. faze na vseh 22 skakalnicah (tabela v README)

### Dnevnik
- **Certifikati:** PDF-ji so skenirani; številke so prebrane s slike (ne OCR) in so v orodju z leti izdaje. Vsi so veljavni
  (2021–2026), Lahti (veljaven do 30. 4. 2026) je zadnji objavljen.
- **Geometrija:** `b0` je izpeljan iz h (K-točka točno h pod robom); n se ujema na ±1 m, letalnice ±2,3 m. Certifikatski β v K
  se ujema na ±0,7° — razen Planice, srednje, kjer certifikat sam ni skladen (β 35,17° ob βP 35,65°, βL 30,91°, rL 230 m).
- **Fizika:** `paramsVersion` ostane 3. Vse spremembe so parametri skakalnice; skoki bota na vseh 8 trening skakalnicah so bit za
  bit enaki kot pred spremembo (nova fikstura, posneta s kodo iz HEAD).
- **Zakaj takeoffWindow < 1:** na pravem profilu (doskočišče se pred L položi) je razpon med botoma 0,7 in 1,0 le ~5 m;
  `liftScale`/`pushScale` ga ne povečata, ožje okno dobrega odriva pa ga podvoji (Oberstdorf 0,6: 8 m) pri isti hitrosti.
- **Letalnice:** pri realni hitrosti (~100–105 km/h) najboljši pristanejo ~K + 15 m. Cilj 1,0 → HS − 6 zahteva `liftScale`
  1,13–1,185 in nizko privzeto mesto (91–95 km/h). To je kompromis: skok je občutljiv na zaletno mesto (8–19 m/mesto) in veter.
  Bolj realna letalnica bi potrebovala spremembo aerodinamike za vse skakalnice (nov `paramsVersion`, nove fiksture).
- **Pristanek:** na nekaterih velikih (Planica, Innsbruck, Zakopane) je 1,0 pri HS − 5 pristajal »z dotikom« (hEq > hTele na
  βL ~31°); iskanje zdaj zahteva ≥ 50 % telemarkov, zato tam `liftScale` 1,06–1,12.
- **Lestvica:** prompt navaja `seed: 'hill:<id>'`; ostal je obstoječi `rekord:<id>` (isti kot pri trening skakalnicah, en format za vse).
- **Odklep velikih:** čez K na Orlovi ali Planici, veliki (Planica velika se odklene na srednji) — obe poti, da igralec ni vezan na izmišljeno skakalnico.

### Preverjeno
- `node tests/run-node.mjs`: 188/188 (6 novih, prilagojeni testi profila, zaleta in »brez popravka« za prave skakalnice).
- Brskalnik (offline): meni na namizju in telefonu 375×812 (zložljivi skupini, kartice), 5 skokov z botom na vsaki od 14 pravih
  skakalnic (`?test=1`, naključni veter, brez napak v konzoli), Rekord skakalnice na Planici, srednji (3 skoki, lestvica, »Moj rekord«),
  Innsbruck z mestom, Bischofshofen ponoči.
- Supabase: `skoki_hills` ima 22 vrstic; advisors (security, performance) brez novih opozoril.

### Ni bilo preverjeno
- Ročni skoki z miško na vseh pravih skakalnicah (brskalnik je počasen; preverjeno z botom) — občutek letalnic naj preveri človek.
- `tests.html` v brskalniku (Node teste poganja isti `runAll`).
- Lestvica in ghost s Supabase (`?igralec=1/2`): zahtevalo bi nov anonimni profil v produkcijski bazi.

---

# Ustavi uro (`games/ustavi-uro/`)

Prompt: `prompts/28-ustavi-uro.md`. Stanje: **končano** (25. 11. 2026).

## Načrt

- [x] `logic.js` — generator runde iz seeda (prosta igra po težavnosti, dnevni izziv s 7 modifikatorji, dvoboj in Zadnji stoji),
      odstopanje, prekoračitev (5000 ms), bonus za popoln krog (−20 ms, ne pod 0), ocene (10/50/150/400 ms), povzetek in smer,
      izpadanje z izenačenji, razvrstitev, krone, nagrade, notranja ura, XP, dosežki, niz dni, prikaz časa, komentator (24 vrstic)
- [x] Testi `tests/ustavi-uro.js` (12) — registrirani v `tests/tests.js`
- [x] Ura: velika številčnica s tabelarnimi številkami in slovensko vejico, obroč s kazalcem proti cilju, izginjanje (300 ms) v
      utripajoč »?«, razkritje z vrtenjem številk, odstopanje in ocena, trak −1 s … +1 s, zlati blisk + konfeti / shake
- [x] STOP: ogromen gumb, dotik kjerkoli na polju, preslednica; `pointerdown`/`keydown`, čas iz `event.timeStamp`/`performance.now()`
      od izrisa »Start!« (rAF), 150 ms zaščita po startu in med stopoma; prikaz z rAF, čas vedno iz časovnih žigov
- [x] Zvok (`audio.js`, WebAudio): tiktak (vklop v meniju), pisk ob startu, klik ob STOP, zvoki ocen, fanfara; utišanje se zapomni
- [x] Prosta igra (5 krogov, Lahko/Srednje/Težko, osebni rekord po težavnosti), dnevni izziv (prvi poskus na lestvico, ostalo vaja)
- [x] Pavza (`Esc`/gumb) → krog se ponovi, runda ne šteje za lestvico in rekord; zavihek v ozadju → solo krog se ponovi
- [x] Dvoboj in Zadnji stoji (2–10): host vodi kroge, vsak meri lokalno, `stop {key, taps}`, kljukice brez časa, skupno razkritje
      (trak z avatarji, krona 👑), izpadanje, emoji odzivi izpadlih, prenos hosta, ponovna povezava, revanša, TV pogled
- [x] Konec: povzetek (skupaj, povprečje, najboljši krog, smer, graf odstopanj po krogih, ocene), »tvoja notranja ura«, nagrade v MP
- [x] 10 dosežkov, XP po promptu, 8 nalog v `games.json` (vnos `live`, `asc`, `ms`)

## Dnevnik

- **Modifikatorji dneva (7):** Klasika, Čudni cilji (6–15 s na stotinko, nikoli cela sekunda), Metronom (tiktak 0,88–1,12 s
  ves krog, tudi na slepo), Lažna ura (vidni prikaz ×0,9 ali ×1,1; razkritje pokaže pravi čas), Odštevanje (od cilja do 0,00),
  Dvojni stop (5 s in 10 s; odstopanji se seštejeta, manjkajoč stop = 5000), Dolga pot (en krog 30 s, ura izgine po ≤ 8 s).
  Časi izginotja v dnevnem izzivu so iz seeda: krog 2 po 4–6 s, krog 3 po 2–4 s, krog 4 po 0,5–1,5 s, krog 5 na slepo.
- **Težavnost:** Lahko = vedno 10 s; Srednje = krogi 4–5 naključno 7–15 s (cele sekunde); Težko = od 2. kroga 8–30 s, zadnji 20–30 s.
- **Zadnji stoji:** čas izginotja 6 s → 4,5 s → 3 s → 1,5 s → na slepo; ob izenačenju na dnu ne izpade nihče.
  *Švicarska ura* se tu računa po povprečju na krog (sicer bi jo dobil tisti, ki je izpadel prvi — najdel brskalniški test).
- **Merjenje:** `t0` = trenutek prvega rAF po izrisu »Start!«; če rAF ne pride v 150 ms (zavihek v ozadju), krog začne vseeno —
  v MP bi sicer igralec v ozadnjem zavihku izgubil krog (najdeno v 3-zavihčnem testu: dva sta dobila 5000 ms).
- **Skupni start v MP:** host pošlje `round {gid, r, key}`; vsak klient odšteje 3-2-1 (`ui.countdown`) in meri od **lokalnega**
  starta (izravnava zakasnitve omrežja, ni potrebe po sinhronizaciji ur). Host oceni krog, ko so oddali vsi živi prisotni
  ali po odštevanju + cilj + 5 s + rezerva; manjkajoči (odsotni, osveženi sredi kroga) dobijo prekoračitev.
  Host taps sam ovrednoti z `scoreRound` (klient pošlje le čase stopov). Stanje (`d`) gre vsem ob vsakem `roundEnd`,
  zato nov host nadaljuje z naslednjim krogom; prekinjen krog se odigra znova z novim ključem.
- **Naloge:** `ustavi-uro:round` sporoči najboljši krog runde (en dogodek — dovolj za naloge s `target: 1`),
  `ustavi-uro:total` skupni rezultat (le cela, neprekinjena runda; v MP le dvoboj s 5 krogi), `ustavi-uro:rounds` število krogov
  (`times`), `ustavi-uro:mp-win` zmaga. `cmp: 'lte'` deluje kot pri Reakciji (test v `tests/ustavi-uro.js`).
- **Notranja ura:** krogi, kjer je bila ura ob stopu skrita (brez Lažne ure in Metronoma), zadnjih 60 v `storage` na igralca.
- **Debug:** `?debug=1` skrajša cilje na 30 % (10 s → 3 s; rekordi se ne shranjujejo, lestvica le offline), `&auto=1` samodejni
  stop ±60 ms, `&mod=<id>` preizkus modifikatorja v dnevnem izzivu (vedno vaja).
- **Postavitev:** igralni zaslon ima višino okna (JS `fitPlay`), številčnica se prilagaja prostoru (container query `cqmin`),
  zato je STOP viden tudi na nizkih zaslonih (preizkušeno 800×600 in 375×812). Na ozkih zaslonih je stranski panel skrit,
  zgornja vrstica ostane v eni vrsti.
- Lastne tabele niso potrebne (lestvica = `game_scores` s seedom dneva) → nič za pognati v Supabase.

## Preverjeno

- `node tests/run-node.mjs`: 200/200 (12 novih); `tests.html` 200/200 (prej 5 padcev trgovine/ghostov zaradi ostankov `mg-test:`
  v `localStorage` iz starega zagona — po čiščenju vse uspešno; ni povezano s to igro).
- Brskalnik (offline, `?debug=1&auto=1`): cela prosta runda (razkritja, ocene, graf, bonus, »Še enkrat«), dnevni izziv
  (Odštevanje, mesto 1. na lestvici, nato »vaja«), Dvojni stop (`?mod=double`), pavza z `Esc` (krog se ponovi), zaščita 150 ms.
- Multiplayer v 3 zavihkih: soba s kodo (obrazec) in prek `?room=`, dvoboj Srednje do konca (stopničke, 4 nagrade, povzetek),
  Zadnji stoji s 3 (izpad po krogu, zmagovalec), odhod hosta sredi dvoboja (nov host nadaljuje 5. krog, odsotni dobi 5000 ms),
  revanša, osvežitev igralca sredi igre (vrnitev + sinhronizacija, igra naprej).
- Telefon 375×812 (meni, igra z razkritjem) in namizje; konzola brez novih napak (vibriranje le po dotiku uporabnika).

## Ni bilo preverjeno

- **Natančnost časa pri 60 Hz:** okolje je imelo rAF ~2/s (okno ni bilo v ospredju), zato občutek, tiktak in razkritje
  naj preveri človek na telefonu. Merjenje je iz časovnih žigov dogodkov, zato ga nizek FPS ne pokvari (le zakasni `t0`).
- **Zvok** (WebAudio) — v okolju ni bil slišen.
- **TV pogled** (`?tv=1` / gumb v lobbyju) in emoji odzivi izpadlih — implementirano, a ne preizkušeno v več zavihkih.
- Multiplayer s Supabase (različne naprave, zakasnitev) in lestvica na Supabase.
- `prefers-reduced-motion` (brez shakea, konfetov in vrtenja) — le v kodi.

---

# Smučarski skoki — popravki (25. 11. 2026)

- Konec tekme: rezultati imajo »V meni« (lokalna) / »Zapusti sobo« (spletna); `ui.results({ exit })`.
- Ocene: dve nogi odbitek 3 (prej 1,5), trd 4,5; dotik z roko 8 in šteje kot padec (rekordi, lestvica, odklepi) — po ICR 431.2.
- Kontrole pristanka obrnjene: en gumb = telemark, oba = dve nogi (preslikava v `input.js`, ghosti in boti nespremenjeni).
- Rekord skakalnice / svetovni rekord: zlata črta, čip v HUD-u, proslava (zlata kartica, konfeti/ognjemet, fanfara).
- Meni: »Najdaljši skoki« (svetovni rekord, pravi rekord, najdaljši pri nas, moj) + top 10 po skakalnici (`hub.getTopScores`).
- Animiran vetrokaz desno zgoraj.
- Preverjeno: `node tests/run-node.mjs` 200/200, preklop pristanka v simulaciji (Bistra), proslava in tabela v brskalniku
  (namizje + 375 px). Ni preverjeno: pristanek z resnično miško, gumb za izhod ob dejanskem koncu tekme, `getTopScores` na Supabase.

# Smučarski skoki — zglajena fizika v4 (25. 11. 2026)

- Odriv: telo ob odrivu 34° nad smerjo leta (prej 55° — »potegnilo nazaj«), okni ±35 / ±90 ms, prave skakalnice brez ožjega okna.
- Let: samodejni položaj 32° z zamikom 0,15 s → popoln odriv brez miške ≈ K, nagib naprej −3 … −5° ≈ HS; skupni liftScale 0,99.
- Veter v letu močnejši (updraft 1,0: ±2 m/s ≈ ±11–12 m na Orlovi), pristanek tik pred HS čist (hTele 1,6).
- Občutek: zvok vetra po kakovosti jadranja in vetru, tokovnice in plapolanje dresa; nov model skakalca (V-položaj s skupaj repi).
- Boti: večji raztros pri nizki spretnosti; vse skakalnice znova uglašene (22/22 izpolni cilje), fiksture `tools/skoki-fixtures.mjs`.
- Preverjeno: `node tests/run-node.mjs` 200/200; v brskalniku pravi kliki na Orlovi brez vetra: odriv −27 ms ✨, brez miške 118 m,
  nagib naprej 4° 131 m. Ni preverjeno: igranje z resnično miško/telefonom (občutek), izris na telefonu.

# Smučarski skoki — žirija za veter (25. 11. 2026)

- Žirija pred skokom prilagodi zalet vetru (začetek serije: začetno mesto, med serijo pri razliki ≥ 2), tudi v Rekordu skakalnice.
- Ustaljen veter v tekmi (»Spremenljiv«) in v Rekordu skakalnice (nov način vetra `steady`).
- Animacija spremembe zaletnega mesta s kompenzacijo; točke na mesto izmerjene (`tools/skoki-gatefactor.mjs`).
- Preverjeno: testi 202/202, animacija v Rekordu skakalnice (hrbtni −2,4 m/s → 13 ▲ 17, −27,2 t). Ni preverjeno: spletna tekma v več zavihkih.

# Smučarski skoki — rekordi in pristanek (25. 11. 2026)

- Pristanek (paramsVersion 5): pozen klik = dve nogi, le skrajno pozen = dotik; klik po refleksu = trd pristanek; mehkejše meje.
- Naš rekord skakalnice / svetovni rekord iz lestvice, pravi rekordi ob strani; »Moj« rekord z vseh naprav; osebni rekord v traku.
- Preverjeno: testi 202/202, simulacija pristankov (Orlova, Planica, Zakopane, Willingen, letalnici), meni in trak v brskalniku.

# Smučarski skoki — vse skakalnice odprte (25. 11. 2026)

- Vse skakalnice odprte, Luna po skoku čez K na kateri koli letalnici; oznake ✓ K / ⭐ HS na karticah, dosežka »Zbiratelj K-točk« in »Do HS povsod«.
- Preverjeno: testi 202/202, meni v brskalniku (21/22 odprtih, Luna zaklenjena s pravim besedilom).

# Smučarski skoki — 3. faza: svetovni pokal, kariera, oprema, športni okvir (`prompts/13-skoki-pokal.md`, 26. 11. 2026)

Stanje: **narejeno**, preverjeno offline; SQL pognan v Supabase in preizkušen z lažnimi JWT (glej »Supabase«).

### Načrt
- [x] Športni okvir v `shared/sport/`: `season.js` (koledar sezone iz meseca + seeda, ljubljanski čas s prehodom CET/CEST,
  točke pokala 100-80-60 … 1, razvrstitev postaje/sezone z izenačenji, rez 30, rumena majica, gibanje mest, turneja, naslovi),
  `ko.js` (KO pari 1.–50., srečni poraženci, seštevek turneje), `career.js` (lige, rivali iz seeda s formo in značajem,
  koledar kariera-sezone, napredovanje, izvoz/uvoz); `competition.js` dobi `ko: true` (stare tekme nespremenjene)
- [x] Hub: predmeti za igre (splošno za vse igre: `kind: 'game'`, `game`, `slot`, `equipped.games.<igra>.<slot>`,
  `hub.gameItem`, `hub.equip('<igra>.<slot>', id)`, oba adapterja), pokal (`hub.cupSubmit/cupStandings/cupJump`, oba adapterja)
- [x] SQL: `schema.sql` (stolpca `game`/`slot`, `kind` 'game', blok GAME_ITEMS, `equip` za slote iger, dnevna ponudba brez
  predmetov za igre, `equipped` do 2000 B); `skoki.sql` (`skoki_cup_events`, `skoki_cup_jumps`, pogled `skoki_cup_board`,
  RPC `skoki_cup_submit`, blok CUP_EVENTS iz `tools/skoki-cup-sql.mjs`)
- [x] Igra: `cup.js` (zaslon pokala, uradni skoki, trening postaje z ghosti, replay vsakega skoka, nagrade), `career-ui.js`,
  `gear.js` (oprema → videz), `cup-config.js` (skakalni del koledarja in lige); oprema na skakalcu v treningu, tekmi
  (presence), ghostih, replayih, zastavica v publiki in ob imenu; rumena majica v tekmi in treningu; obvestilo v meniju
- [x] Turneja 4 skakalnic: v koledarju pokala (december) + format »Turneja« v Lokalni in spletni Tekmi (KO pari v 1. seriji)
- [x] Trgovina: zavihek »Za igre« (filter po igri in kosu, predogled skakalca z mojo opremo), garderoba »Moje« po igrah
- [x] 32 predmetov za skoke (10 dresov, 6 čelad, 6 smuči, 10 zastavic; 5 z odklepom z dosežki), 11 novih dosežkov, 3 naloge
- [x] Testi: `tests/sport3.js` (13), `tests/skoki4.js` (10); vsi obstoječi testi nespremenjeni

### Odločitve
- **Okna postaj v tabeli** `skoki_cup_events` (ne koledar v PL/pgSQL): koledar je ena funkcija v JS (`cupCalendar`), SQL blok
  ustvari orodje, test preveri, da se blok ujema s koledarjem. Sezone so vnaprej do `LAST_SEASON` 2028-12 — pred tem podaljšaj
  in znova poženi blok (to je edina slabost).
- **1. serija je odprta ves čas postaje, 2. le zadnji dan.** Rez (najboljših 30 po 1. seriji, izenačeni vsi) RPC preveri ob
  oddaji 2. serije; v razvrstitvi šteje 2. serija le tistim, ki so v rezu po končni 1. seriji. Med prijatelji (< 30) gre naprej vsak.
- **KO pari v pokalu izklopljeni** (asinhrono, < 50 skakalcev); v Lokalni/spletni Tekmi format »Turneja«: pari po istem pravilu
  pri ≥ 4 skakalcih, srečnih poražencev round(N/10) (50 → 5), liho število = srednji brez para naprej, izenačenje v paru: oba.
  Nasev 1. tekme naključen, nato po skupni razvrstitvi turneje.
- **Turneja v koledarju:** v decembrski sezoni štiri postaje pred finalom (Oberstdorf → Garmisch → Innsbruck → Bischofshofen).
  Ime »Turneja 4 skakalnic«, brez imen in podobe prave turneje.
- **Pokal samo na pravih skakalnicah** (9 velikih + srednja Planica, letalnice); finale na letalnici (75 % Planica), ena letalnica
  sredi sezone (»Kralj letalnic«). Pogoji: brez, sneženje, noč, sunki (brez Lune in »samo telemark«). Zalet: žirija po
  napovedi vetra postaje (kompenzacija glede na privzeto mesto), isti za vse.
- **Športni okvir v `shared/sport/`** (prej `games/skoki/sport/`): `competition.js`, `live-replay.js`, `season.js`, `ko.js`,
  `career.js` nimajo skakalnih pojmov (»prizorišče«, »serija«, »točke«), zato jih lahko neposredno uporabi biatlon/slalom.
  Stara pot `games/skoki/sport/*.js` ostane kot re-export (stari uvozi, obstoječi testi).
- **Predmeti za igre niso v dnevni ponudbi** (kozmetika profila in njena ponudba ostaneta natanko enaki — referenčni test).
- **Sled v zraku (`trail`) ni narejena** (neobvezno); sloti skokov: dres, čelada, smuči, zastavica.
- **Dashboard:** ne podpira značk na karticah iger; obvestilo je v meniju igre, v hubu pa nalogi »Skoči v svetovnem pokalu« (m)
  in »Skoči na 3 postajah pokala ta teden« (w). Dashboard ni spremenjen.
- Kariera se shranjuje lokalno (`skoki:career:<profil>`) po vsaki tekmi + koda `KARIERA1:` (hub nima podatkov igre v profilu).
- Zasebni pokal (neobvezno) ni narejen.

### Dnevnik
- Ekonomija: najcenejši kos 40 🪙 (1. dan), najdražji komplet (dres + čelada + smuči + zastavica) 2300 🪙 ≈ 15. dan pri tipičnem
  igralcu (test), cene v razponih redkosti (navadno ≤ 150, redko ≤ 450, epsko ≤ 1200); 5 kosov z dosežki.
- XP: 20 za pokalni skok (največ 2 na postajo), +100 zmaga postaje, +300 zmaga sezone (podeli se ob prvem odprtju po koncu),
  25 za tekmo kariere, +75 napredovanje.
- Razvojno: `?date=2026-12-03` / `?date=2026-12-03T18:30` (le offline), `?pokal=1`, `?kariera=1`, `?bot=0.9` (bot skače
  namesto tebe tudi v pokalu in tekmi; v karieri si bot ti).

### Preverjeno
- `node tests/run-node.mjs` in `tests.html`: **225/225** (202 obstoječih + 23 novih), med njimi fizika (referenčni skoki 1.–2. faze).
- **Pokal offline** z `?date=` in tremi identitetami (`?igralec=1/2/3`, bot namesto skokov): 1. in 2. serija na dveh postajah
  (Willingen, Planica srednja), igralec 2 zamudi 2. postajo (DNS); točke in mesta (1. postaja 100/80/60, 2. postaja 100/80),
  skupno 180 / 160 ↑1 / 80 ↓1, rumena majica 🟡, replay tujega skoka (ista daljava 135,0 m), ghost drugega igralca z njegovo
  opremo v treningu postaje, konec sezone (2. 1. 2027): zmagovalec, »Najbolj stanoviten«, Dvorana slavnih, dosežki
  `pokal-zmaga`, `sezona`, `rumena`, XP 4×20 + 100 + 300. Obvestilo v meniju (»postaja je odprta — še nisi skočil«).
  Rez za 2. serijo, okno, dvojni zapis, velikost in nemogoče točke: test lokalnega adapterja.
- **Kariera:** cela prva sezona (6 tekem, `?bot=0.95`): 3 zmage, zmagovalec Celinskega pokala, napredovanje v Svetovni pokal,
  dosežek `kariera-liga-2`, novinarski napisi, shranjeno po osvežitvi (sezona 2, nov koledar).
- **Trgovina** (offline): zavihek »Za igre« s filtri, nakup in opremljanje dresa, čelade, smuči in zastavice (1640 🪙), zlati dres
  odklenjen z dosežkom sezone; oprema vidna v treningu (🇸🇮 ob imenu, zastave v publiki), v spletni tekmi pri drugem igralcu
  (2 zavihka, gledalec riše skakalca z mojo opremo), v ghostu in v replayu.
- **Lokalna Turneja 4 skakalnic** (3 boti): štiri tekme, skupna razvrstitev in rezultati.
- Konzola brez napak: igra (pokal, kariera, tekma), trgovina, dashboard, Krogla. Telefon 375×812 (pokal, kariera, trgovina —
  brez vodoravnega drsenja; popravljena širina tabele in številka postaje) in namizje.

### Supabase (26. 11. 2026, po odobritvi uporabnika)
- Migraciji `shop_game_items` (stolpca `game`/`slot`, `kind` 'game', 32 predmetov za skoke, `private.equip` za slote iger,
  dnevna ponudba brez predmetov za igre, `equipped` do 2000 B) in `skoki_cup` (tabeli, pogled, RPC). Okna postaj: 265 vrstic
  (2026-12 … 2028-12) — časi izračunani v Postgresu po `Europe/Ljubljana`, **MD5 vseh oken = koledar igre** (ujemanje preverjeno).
- `get_advisors`: brez novih napak; nove tabele imajo le opozorilo »Anonymous Access Policies« (kot vse tabele huba — hub
  namenoma uporablja anonimno prijavo) in INFO »unused index« za nova indeksa.
- Varnostni preizkusi z lažnimi JWT v bloku, ki se na koncu razveljavi (rollback; po tem 0 zapisov, 0 testnih postaj/profilov):
  veljaven zapis ✓ · dvojni zapis `cup_already` · izven okna `cup_closed` · 2. serija pred odprtjem `cup_closed` · 2. serija
  brez 1. `cup_no_r1` · 31. po 1. seriji `cup_cut` (30. sprejet; 31 začasnih uporabnikov) · inputs > 6000 in ne-base64
  `cup_too_big` · točke/daljava nad mejo skakalnice `cup_impossible` · brez prijave `not_authenticated` · neposreden insert za
  drugega, update in insert postaje `permission denied` · pogled vrne zapise z vzdevkom · `equip` brez nakupa `not_owned`,
  napačen in neznan slot `invalid`. Dnevna ponudba v SQL (20. 11.) = referenca iz JS.
- V brskalniku (Supabase): okna postaj in razvrstitev se naložijo, konzola brez napak. Pokalnega skoka v živo s Supabase ni bilo
  mogoče narediti (prva postaja se odpre 1. 12. 2026), profila za testiranje v produkciji nisem ustvarjal.

### Ni bilo preverjeno
- Pravi pokalni skok s Supabase z dvema igralcema (od 1. 12. 2026 dalje) in nakup/opremljanje predmeta za igro prek pravega
  klienta (RPC sta preizkušena z lažnim JWT, klient pa offline).
- Spletna Turneja 4 skakalnic (prehod med štirimi tekmami pri hostu, prenos hosta med turnejo) in KO pari v živo z ≥ 4 skakalci
  (logika je v testih; lokalna turneja je bila preizkušena s tremi boti, torej brez KO).
- Uradni pokalni skok z resnično miško (v testu je skakal bot `?bot=`); kariera na telefonu (dotik).

### Vzdrževanje
- Pred koncem 2028: `LAST_SEASON` v `tools/skoki-cup-sql.mjs` podaljšaj, `node tools/skoki-cup-sql.mjs --write`, znova poženi skoki.sql.

# Smučarski skoki — Pokal: več tekem brez čakanja (26. 11. 2026)

- Nov format **»Pokal: več tekem«** v Lokalni tekmi in v spletni Tekmi (soba): izbereš seznam skakalnic (2–10, hitre izbire
  »Prave velike«, »Letalnice«, »Naključnih 5«), tekme si sledijo takoj ena za drugo (dve seriji vsaka) proti botom ali s
  prijatelji, na koncu seštevek — **točke pokala 100-80-60 …** po mestu ali **točke skokov**. Zamujena tekma = 0 (ne izpade),
  izenačenje: več zmag, nato več drugih mest. Nasev naslednje tekme po skupni razvrstitvi (vodilni skoči zadnji).
  Polje »Skakalnica« se pri Pokalu in Turneji skrije.
- Logika: `shared/sport/ko.js` → `seriesTotal(comps, { pointsFor })`; `match.js` posploši Turnejo v »serijo tekem«
  (`seriesPlan`: Turneja = 4 fiksne skakalnice s KO, Pokal = izbrane skakalnice); `contest.js`: `FORMATS.series`,
  nastavitvi `hills`, `scoring`.
- Svetovni pokal (sezona = mesec, postaje z roki v Supabase) ostane nespremenjen — za asinhrono tekmovanje čez mesec;
  novi format je za igranje »zdaj«, brez čakanja na termine.
- Preverjeno: testi 227/227 (+2), lokalni pokal 3 tekme proti 3 botom (seštevek 280 / 220 / 220, izenačenje po zmagah),
  spletna soba (host + 2 bota, 2 tekmi, samodejen prehod na 2. tekmo, skupni rezultati), skrivanje polj, konzola brez napak.
- Ni preverjeno: spletni pokal z več ljudmi v ločenih oknih (v testu je bil host v ozadnjem zavihku, kjer brskalnik
  upočasni animacijo — njegov skok je presegel 90 s in host ga je po pravilih označil DNF, seštevek je zato 0, kar je pravilno).

- Popravek: boti in replayi ne sprožijo več proslave »REKORD SKAKALNICE!« in ne premaknejo zlate črte (oznaka `noRecord` v motorju skoka; prej le prikaz, v lestvico se boti niso nikoli zapisali — rekordi se shranjujejo le v načinu Rekord skakalnice).
- Popravek: med tekmo (tudi Pokal / Turneja) je sprotna razvrstitev desno zgoraj prekrivala vetrokaz — vetrokaz je zdaj levo ob razvrstitvi (namizje, TV); na telefonu je razvrstitev spodaj. Preverjeno brez prekrivanja pri 1280×720, 820×600 in 375×812.
- Pokal / Turneja: po vsaki tekmi (razen zadnje) vmesni zaslon **Skupna razvrstitev** — točke po tekmah, skupaj, gibanje mest ↑↓, naslednja skakalnica; lokalno počaka na »Naprej« (ali »Prekini«), v spletni sobi ga vidijo vsi ~10 s. Oder pri točkah pokala kaže »N točk«. Preverjeno lokalno (3 tekme, 3 boti: 100/80/60 → po 2. tekmi 160/160/160 z ↑2 ↓1); izgleda zaslona nisem mogel posneti (skrit pregledovalnik), spletne sobe nisem preizkusil.

### Popravki skokov (26. 11. 2026)
- **Pristanek (paramsVersion 7):** brez klika (le refleks tik pred tlemi) ali klik šele po refleksu = **padec** (prej trd pristanek); skrajno pozen klik (< `lateTouch`) prav tako padec. Fiksture znova ustvarjene (`node tools/skoki-fixtures.mjs`), starejši ghosti/replayi so po pravilu verzije zavrnjeni. Pomoč popravljena (oba gumba = telemark, en gumb = dve nogi).
- **»✨ Popoln odriv!«** se ni nikoli skril (le animacija je izzvenela) in se je ponovil pri vsakem naslednjem skakalcu na štartu — zdaj se skrije po 1,5 s in ob vsakem novem skoku.
- **Moji skakalci:** »+ Dodaj« / urejanje nista delala — `ui.modal` ob zaprtju odstrani DOM, obrazec pa se je bral prek `document.querySelector` (null). Zdaj prek `onOpen(box)`. Enako pri uvozu seznama. Na novo dodani skakalci so v Lokalni tekmi samodejno izbrani, nastavitve se med urejanjem ohranijo.
- **Lokalna tekma:** »Skoki botov« privzeto **Preskoči**; pri preskočenem skoku se prikaže skakalnica (prej je ostal viden meni).
- **Turneja 4 skakalnic** po pravem formatu: pri ≥ 4 skakalcih ima vsaka tekma **kvalifikacije** (najboljši nasev zadnji), **KO pari 1.–N., 2.–(N−1).** po razvrstitvi kvalifikacij, v 2. serijo zmagovalci parov + srečni poraženci, končna razvrstitev: izpadli v parih so za vsemi, ki so napredovali (`competition.js`: `qualRanking`, KO z `trial`, `standings` z nivojem).
- **Več skakalnic (pokal):** nova izbira »Vsaka tekma« — ena serija / dve / poskusna + dve (`contest.js` `PER_COMP`, `cfg.perComp`; lokalno in v sobi).
- **Rezultati serije:** po poskusni seriji / kvalifikacijah / 1. seriji vmesni zaslon (razvrstitev, kdo gre naprej, KO pari ✅ 🍀 ✖️); lokalno počaka na »Nadaljuj«, v sobi ga vidijo vsi ~10 s (host počaka).
- **Rekord skakalnice:** vsak veljaven skok seje gre na lestvico takoj (prej le najboljši od treh ob koncu), poleg tega moji uradni skoki v spletni tekmi, pokalu (brez posebnih pogojev) in Lokalni tekmi/karieri, ko skače en sam človek.
- Preverjeno: testi 227/227 (KO test razširjen: končna razvrstitev, kvalifikacije), lokalno v brskalniku: dodajanje/urejanje skakalca, privzeto Preskoči, Turneja s 4 boti (kvalifikacije → pari 1–4, 2–3 → rezultati po 1. seriji → 2. serija 2 skakalca), pokal 2 skakalnici z eno serijo; konzola brez napak.
- Ni preverjeno: spletna soba z več okni (zaslon rezultatov serije pri odjemalcih, čakanje hosta), oddaja na lestvico s Supabase (offline adapter le lokalno), telefon.

### Skoki: skakalnice sezone 2026/27 (26. 11. 2026)
- **14 novih pravih skakalnic** iz koledarja svetovnega pokala 2026/27 (moški + ženske) in svetovnega prvenstva v Falunu 2027, ki jih še ni bilo: velike Lillehammer, Ruka, Wisła, Titisee-Neustadt, Sapporo, Lake Placid, Oslo, Zhangjiakou, Falun; srednje Falun (srednja), Hinzenbach, Ljubno, Zaō, Villach. Novih letalnic ni (Vikersund in Planica sta že bili). Skakalnic, ki letos niso v koledarju, nisem dodajal.
- Parametri so prepisani iz FIS-ovih certifikatov (PDF-ji s skisprungschanzen.com; skenirani sem prebral s slike, Sapporo in Zaō prek izrisa s pdf.js). Vrednosti so v `tools/skoki-real-hills.mjs` (`CERTS`, `THEMES`, `TUNE`), JSON-i so zgrajeni z `--only=<id>`. Viri, leta certifikatov in rekordi so v tabeli README.
- **Izpeljano:** Ruka in Villach `steepToK` (certifikat brez loka rL, strmo do K; začetek loka prilagojen tako, da je naklon v K iz certifikata). Drugače bi bila K v Ruki 1,4 m prenizko. Kubična parabola r1 (Hinzenbach, Ljubno) → 0,14·v0². Fizika in `paramsVersion` sta nespremenjena; trening skakalnice in obstoječih 14 pravih so nespremenjene (polni zagon orodja bi zaradi kasnejšega uglaševanja fizike za 0,1–0,4 premaknil njihov `gateFactor`, zato le `--only`).
- Uravnoteženje (bot 0,3 / 0,7 / 1,0, 50 skokov): vse nove izpolnijo cilje. Spretnost 0,7 pristane do 3 m od K, nikjer ni padcev nad 2 % ali skokov čez HS.
- Zastavice SWE/USA/CHN dodane v `COUNTRY_FLAG` (game.js, cup.js). Vrstice v `skoki_hills` (blok `BEGIN HILLS` v `supabase/games/skoki.sql`), h/n v `tests/skoki3.js`.
- Pokal (`CUP_VENUES`) ostaja nespremenjen, ker bi se sicer premešal že objavljen koledar v `skoki_cup_events`.
- Preverjeno: testi 227/227, v brskalniku meni (zavihek Prave: 24 + letalnice), kartica Ruke (opis, rekord, mesto), skok bota na Ruki in Hinzenbachu, telefon 375×812, konzola brez napak.
- **Supabase:** 14 vrstic v `skoki_hills` pognanih kot migracija `skoki_hills_sezona_2026_27` (v tabeli 36 skakalnic). Advisors: brez novih opozoril (le že znana: anonimni dostop za branje, leaked password protection, unused index).
- **Poenoten `gateFactor`:** orodje pognano na vseh pravih skakalnicah, pri 12 starejših se je spremenil le `gateFactor` (−0,1 … −0,4 točke na mesto; uglaševanje fizike v promptu 31 je zmanjšalo metre na mesto). Profili, privzeta mesta, letalnici Planica in Oberstdorf ter novih 14 so nespremenjeni. Narejeno pred začetkom sezone pokala (1. 12.), da se odprtim postajam ne spremenijo mesta (izbira mesta glede na veter uporablja `gateFactor`). Testi 227/227, bot izpolni cilje povsod. Baza ni prizadeta (`skoki_hills` hrani le največje točke in daljavo).

# Motorist — prompti (26. 11. 2026)
- Napisani prompti za točko »6. Motorist (fizikalni trial)« iz `PREDLOGI-IGER.md` po predlagani razdelitvi:
  `prompts/32-motorist.md` (fizika s Planck.js, voznik z ragdollom, 2,5D izris z deli rendererja Krogle, 10 prog v dveh
  sklopih, napake, medalje, ghost, drsniki `?debug=1`), `prompts/33-motorist-urejevalnik.md` (urejevalnik, skupnostne
  proge, proga tedna, dnevna proga, sklopa 3–4) in `prompts/34-motorist-dirka.md` (dirka do 10 igralcev v živo, sezona,
  predmeti v trgovini). 32 in 33 na koncu posodobita naslednji prompt z dejanskimi spoznanji.
- Posodobljeno: kazalo `prompts/README.md` (naslednja prosta številka 35), oznaka 📝 v `PREDLOGI-IGER.md`, opis in oznake
  vnosa `motorist` v `games.json` (še vedno `soon`), korenski `README.md`. Igra še ni narejena.

# Kresnik — prompti (26. 11. 2026)
- Nova točka »61. Kresnik (klasični platformer)« v `PREDLOGI-IGER.md`: singleplayer 2D platformer v duhu starih
  platformerjev (občutek prvega Raymana: poslikani svetovi, sposobnosti, zemljevid, šefi), a z lastnim junakom,
  svetovi in zgodbo iz slovenskih pripovedk (Kresnik, coprnica Mora, ukradeno Sonce, svetilke namesto zbirk).
- Napisani prompti: `prompts/36-kresnik.md` (lastna deterministična fizika na mreži ploščic, gibanje s coyote/buffer,
  svetlobna krogla, 1. svet Pravljični gozd s 6 nivoji in Gobjim kraljem, zemljevid, reže, življenja, svetilke, medalje,
  ghost, posnetki vnosov, drsniki `?debug=1`), `prompts/37-kresnik-svetova.md` (Kraške jame, Planine, prijem in zamah,
  lebdenje, voda, veter, led), `prompts/38-kresnik-finale.md` (Mlinska dolina, Barje, Morin grad in konec, šprint,
  speedrun in 100 %, kozmetika) in `prompts/39-kresnik-urejevalnik.md` (urejevalnik, nivoji skupnosti, nivo tedna,
  dnevni nivo). Vsak del na koncu posodobi naslednje prompte z dejanskimi spoznanji.
- Posodobljeno: kazalo `prompts/README.md` (naslednja prosta številka 40), vnos `kresnik` v `games.json` (`soon`),
  korenski `README.md`. Opomba pri Jamarju (60) o prekrivanju s Kresnikom. Igra še ni narejena.

# Hrčkova krogla — naključne proge (prompt 30, 26. 11. 2026)
- **Želvica v skupnem modulu** `games/krogla/editor/track.js` (`Track`, `finish`, `D4`, `RAMP_UP` …); `tools/krogla-levels.mjs`
  jo uvozi. Uradne proge so bajtno enake (`node tools/krogla-levels.mjs` → brez razlik v `levels/` in `krogla.sql`).
  `tools/frnikole-tracks.mjs` ima svojo želvico (drug format) — ni združena (zapisano v README).
- **Generator** `editor/generate.js` (`generateLevel`, `generateSteps`, `generateLevelAsync`, `presetOpts`, `normalizeOpts`,
  `estimateTime`): gradniki po vzoru uradnih prog, preverjanje trkov in velikosti mreže pred vsakim gradnikom, točno 5 zvezdic,
  validator + autopilot s pod-semeni (`seed:k`), medalje po formuli generatorja. Web Worker `editor/gen-worker.js`
  (rezerva: v kosih na glavni niti), okno `editor/genui.js` (preprosto + napredne nastavitve, povzetek, sličica).
- **Spoznanja med uglaševanjem** (vsak gradnik posebej, 30–40 semen): (1) na ravnem krogla doseže le ~6,9 m/s (trenje 1,6),
  zato skok z rampe brez spusta pred njim pade v prepad — uradne proge imajo vedno spust; (2) točka pristanka z `r: 1,5`
  takoj za prepadom se doseže še v zraku → autopilot zavira in pade; zdaj 3 ploščice za prepadom; (3) diagonala do stikala
  ali v areno reže čez praznino → točka poti na sredini pred tem; (4) na tekočem traku nazaj s počasnejšo naslednjo točko
  krogla obstane → točka 1 ploščico za trakom; (5) nasilnež: pot obide območje lova (`zone`), sicer ga izrine;
  (6) globina mreže (160) je ozko grlo → proti severu le en gradnik, nato vzhod/zahod po prostoru do roba mreže.
  Prednastavitve so umerjene na izmerjene čase (20 semen): ≈ 20/40/70 s, Nemogoča nekoliko dlje.
- **UI:** »🎲 Naključna proga« v 📁 Proge in v praznem urejevalniku; osnutek je takoj preverjeno rešljiv (`verified` + `levelHash`);
  »🎲 Znova« = nova različica, »▶ Ustvari in igraj« → igra. V meniju igre »🎲 Hitra naključna proga« (težavnost + dolžina →
  takoj igraj, po cilju »💾 Shrani med moje proge«). Nastavitve v `krogla:gen:opts`.
- **Testi:** 20 semen × 5 težavnosti (validator, 5 zvezdic, autopilot pod `levelTime` na Normalni, medalje, `sanitizeLevel`),
  determinizem, »0 sovražnikov/ovir« = 0, štetje po drsnikih (ali opozorilo v `report`), nastavitve, preverjenost osnutka.
  `node tests/run-node.mjs` 232/232, `node tools/krogla-levels.mjs --check` brez razlik.
- **Preverjeno v brskalniku** (`?offline=1`): okno na vseh 5 težavnostih (Worker, vse v 1. poskusu, ~0,2 s), napredne nastavitve
  in »Po meri«, osnutek po osvežitvi »✔ Rešljiva«, autopilot v brskalniku = isti čas kot v Node (48,97 s), »✅ Pripravljeno«,
  🔗 Deli (povezava se odpre v igri), sprememba mreže razveljavi preverjanje, hitra naključna proga v igri (cilj sprožen prek razvojnega dostopa) in »Shrani med moje proge«,
  telefon 375×812, konzola brez napak.
- **Ni preverjeno:** celotna vožnja v pravi zanki igre z `?bot=1` (skrit zavihek brskalnika ustavi animacijo; isti autopilot
  je preverjen v urejevalniku in testih), objava med »Proge skupnosti« na Supabase (le offline adapter), Safari/iOS (modulni Worker).
- Pri skrajnih naprednih nastavitvah (npr. vse ovire in sovražniki na maksimum) zmanjka prostora v mreži 120 × 160 — proga je
  krajša, `report` pa našteje, česa ni bilo mogoče postaviti.


# Hrčkova krogla — nove proge in turnirji (prompt 35, 26. 11. 2026)

Prompt: `prompts/35-krogla-proge-turnirji.md`. Stanje: **končano**.

## Načrt

- [x] 16 novih uradnih prog `13`–`28` v `tools/krogla-levels.mjs` (pomočnik `OT` z vzorci ovir, opozorilo, če se proga dotakne sama sebe)
- [x] Nova polja `diff` (vse proge; klasičnim se je spremenila **le** vrstica `diff`), `len`, `tags`, `look`, `routes.alt`, `shortcuts`, `scoring`
- [x] Razcepa na 18 (Botanični vrt) in 26 (Kristalna jama): varna pot za autopilota, bližnjica v `routes.alt` (test + izpis generatorja)
- [x] Neobvezni mehaniki: ventilator v ritmu (`fans[].period/duty/phase`, `physics.fanState`, izris) in ostre medalje (`scoring.sharp`)
- [x] Nova lokacija `mine` (Rudnik) v `render/looks.js`
- [x] `levels/cups.json` (7 pokalov), validator `validateCups`, odklepi, lestvice `pokal:<id>:<težavnost>`, Klasični ostane `turnir:<težavnost>`
- [x] Tedenski pokal (`isoWeek`, `weeklyPick` — veriga od 2026-W01), lestvica `teden:<leto>-W<nn>`
- [x] `DAILY_POOL` (01–08 + 13, 14, 17, 18, 19, 20)
- [x] `games/krogla/balance.js` + `node tools/krogla-levels.mjs --balance` (tabele spodaj), `--check` primerja z datotekami
- [x] Meni: kartica »🏆 Turnirji«, izbira težavnosti, zrcalni turnir pri Klasičnem, Na čas s filtri in razvrščanjem, lestvice s pokali in tedni
- [x] Maraton: »💾 Shrani in nadaljuj kasneje«, nadaljevanje z oznako »prekinjeno« (ne šteje za lestvico)
- [x] 9 novih dosežkov, 3 nove naloge, opis v `games.json`; SQL blok zlatih časov
- [x] Testi (`tests/krogla2.js`, 10 novih), preverjanje v brskalniku, dokumentacija

## Proge in pokali (meritve)

`node tools/krogla-levels.mjs --balance` (30 zašumljenih voženj na progo: smer ±13°, hitrost ±15 %, zakasnitev 50–120 ms, napaka
pri izbiri trenutka ±0,35 s). Ocena = neuspeh pod uro × 2 + padci × 0,4 + gostota nevarnosti × 0,42 + dolžina; meje ★2–★5 so
uglašene na klasičnih progah. Rezerva ure pokalov: autopilot brez šuma, v oklepaju brez pobranih ur.

<!-- BEGIN KROGLA BALANCE (node tools/krogla-levels.mjs --balance) -->
| Proga | Autopilot | Medalje 🥇/🥈/🥉 | Ura | Dolžina | Težavnost dekl. / izm. | Uspeh pod uro | Padci | Nevarnosti/10 s | Ocena |
|---|---|---|---|---|---|---|---|---|---|
| 01 Ogrevanje | 17.2 s | 17 / 22 / 29 | 28 s | srednja | ★ / ★ | 100 % | 0.0 | 0.3 | 0.15 |
| 02 Vrtnarija | 27.9 s | 28 / 36 / 47 | 41 s | srednja | ★★ / ★★ | 100 % | 0.0 | 2.8 | 1.32 |
| 03 Skodelice | 18.8 s | 19 / 25 / 32 | 30 s | srednja | ★ / ★ | 100 % | 0.0 | 0.0 | 0.00 |
| 04 Kuhinja | 45.5 s | 45 / 59 / 76 | 63 s | srednja | ★★ / ★★ | 100 % | 0.0 | 1.0 | 0.65 |
| 05 Steklena pot | 30.2 s | 30 / 39 / 50 | 44 s | srednja | ★★★ / ★★★ | 100 % | 0.0 | 4.5 | 2.08 |
| 06 Tovarna | 27.6 s | 27 / 36 / 46 | 41 s | srednja | ★★★ / ★★★ | 100 % | 0.2 | 2.9 | 1.47 |
| 07 Stolp | 34.4 s | 34 / 45 / 57 | 50 s | srednja | ★★★ / ★★ | 100 % | 0.0 | 1.3 | 0.73 |
| 08 Ledena dvorana | 22.3 s | 22 / 29 / 37 | 34 s | srednja | ★★★ / ★★★ | 100 % | 0.0 | 3.5 | 1.52 |
| 09 Nasilneži | 17.8 s | 18 / 23 / 30 | 29 s | srednja | ★★★★ / ★★★★★ | 77 % | 1.8 | 7.6 | 4.34 |
| 10 Neon | 24.1 s | 24 / 31 / 40 | 37 s | srednja | ★★★★ / ★★★★ | 100 % | 0.0 | 5.2 | 2.29 |
| 11 Nebo | 20.2 s | 20 / 26 / 34 | 32 s | srednja | ★★★★ / ★★★★ | 97 % | 0.6 | 6.6 | 3.06 |
| 12 Nemogoče | 25.4 s | 25 / 33 / 42 | 38 s | srednja | ★★★★★ / ★★★★★ | 83 % | 2.3 | 7.0 | 4.33 |
| 13 Tobogan | 9.1 s | 9 / 10.3 / 11.9 | 18 s | kratka | ★ / ★ | 100 % | 0.0 | 0.1 | 0.06 |
| 14 Odskočna deska | 12.1 s | 11.9 / 13.6 / 15.7 | 22 s | kratka | ★★★ / ★★★ | 100 % | 0.0 | 4.1 | 1.74 |
| 15 Britev | 13.7 s | 13.4 / 15.4 / 17.8 | 24 s | kratka | ★★★★ / ★★★★ | 97 % | 0.0 | 5.3 | 2.30 |
| 16 Šivankino uho | 15 s | 14.8 / 16.9 / 19.6 | 25 s | kratka | ★★★★★ / ★★★★ | 97 % | 0.2 | 5.5 | 2.46 |
| 17 Pekarna | 27.5 s | 27 / 36 / 46 | 41 s | srednja | ★★ / ★★ | 100 % | 0.0 | 0.5 | 0.27 |
| 18 Botanični vrt | 22.3 s | 22 / 29 / 37 | 34 s | srednja | ★★ / ★★ | 100 % | 0.0 | 1.3 | 0.59 |
| 19 Drsališče | 37 s | 36 / 48 / 61 | 53 s | srednja | ★★★ / ★★★★ | 67 % | 1.1 | 3.0 | 2.69 |
| 20 Rudnik | 42.9 s | 42 / 55 / 71 | 60 s | srednja | ★★★ / ★★★ | 100 % | 0.0 | 2.9 | 1.59 |
| 21 Laboratorij | 36.2 s | 36 / 47 / 60 | 52 s | srednja | ★★★★ / ★★★★★ | 63 % | 1.7 | 4.7 | 3.67 |
| 22 Panj | 43.8 s | 43 / 57 / 73 | 61 s | srednja | ★★★★ / ★★★ | 100 % | 0.0 | 2.7 | 1.54 |
| 23 Ognjenik | 36.9 s | 36 / 48 / 61 | 53 s | srednja | ★★★★★ / ★★★★ | 100 % | 0.0 | 5.4 | 2.59 |
| 24 Nedeljski sprehod | 59.6 s | 58 / 77 / 99 | 81 s | dolga | ★ / ★ | 100 % | 0.0 | 0.3 | 0.20 |
| 25 Velika tura | 84.1 s | 82 / 108 / 139 | 112 s | dolga | ★★★ / ★★★ | 100 % | 0.3 | 2.5 | 1.90 |
| 26 Kristalna jama | 60.8 s | 60 / 78 / 101 | 83 s | dolga | ★★★ / ★★★ | 87 % | 0.3 | 1.4 | 1.37 |
| 27 Nebesna lestev | 99.6 s | 97 / 128 / 165 | 131 s | dolga | ★★★★ / ★★★ | 100 % | 0.2 | 2.8 | 2.09 |
| 28 Hrčkov maraton | 128.9 s | 126 / 166 / 213 | 168 s | dolga | ★★★★★ / ★★★★★ | 87 % | 1.7 | 3.8 | 3.49 |

Spearman (deklarirana težavnost ↔ izmerjena ocena): **0.89** · meje ocene za ★2–★5: 0.25 / 1.35 / 2.2 / 3.3

| Pokal | Proge | Skupaj (autopilot) | Ura | Lahka | Normalna | Noro | Krivulja težavnosti |
|---|---|---|---|---|---|---|---|
| 🏆 Klasični turnir | 12 | 5:11 | ×1 | 55 % (52 %) | 38 % (33 %) | 19 % (11 %) | 1-2-1-2-3-3-3-3-4-4-4-5 |
| 🌱 Hrčkov pokal | 5 | 2:16 | ×1,06 | 56 % (55 %) | 39 % (37 %) | — | 1-2-1-2-1 |
| ⚡ Sprint | 6 | 1:27 | ×0,85 | 52 % (51 %) | 34 % (31 %) | 14 % (8 %) | 1-4-1-4-3-5 |
| 🧭 Svetovna turneja | 8 | 4:19 | ×1 | 53 % (51 %) | 35 % (31 %) | 15 % (8 %) | 2-4-3-4-3-4-3-4 |
| 🏃 Maraton | 4 | 5:04 | ×1,05 | 51 % (49 %) | 32 % (29 %) | 11 % (5 %) | 1-3-3-4 |
| 🔥 Peklenski pokal | 6 | 5:06 | ×0,9 | — | 23 % (20 %) | ne konča (ne konča) | 4-5-3-5-4-5 |
| 📅 Tedenski pokal (2026-W48) | 5 | 2:11 | ×1 | — | 39 % (34 %) | — | 1-1-3-4-4 |

Tedenski pokal (52 tednov od 2026-W48): povprečna težavnost 2.6–3.4 (mediana 3.0), skupna dolžina 2:11–3:42 (mediana 2:53), ponovitve v zaporednih tednih: 0, proge iz bazena, ki se ne pojavijo: nobena.
<!-- END KROGLA BALANCE -->

## Dnevnik

- **Proge.** Najprej vse po tabeli iz prompta, nato uglaševanje dolžin (16 je bila 26 s → 15 s: točke poti pri vratih so bile
  v napačnem vrstnem redu, eno kladivo manj; 20 −6 s; 24 +1 krak; 28 −1 skupina kladiv). Spoznanja: (1) odbijači na ledu
  (moč 7) vržejo autopilota s proge — na ledu moč 3,5; (2) klanec, ki se konča v zavoju na ozek most, vrže kroglo čez rob — vedno
  vsaj 1 ploščica ravnine pred zavojem; (3) na 1 ploščico širokem mostu brez točke poti na sredini autopilot reže čez praznino.
- **Balans.** Prva meritev (samo šum smeri/hitrosti) je bila preblaga — autopilot še vedno idealno čaka na okna. Dodana napaka pri
  izbiri trenutka (±0,35 s) in uteži nevarnosti po smrtnosti; Spearman 0,69 → 0,89. Pri vseh 28 progah je izmerjena ocena ±1
  od deklarirane. Nobene deklarirane težavnosti ni bilo treba spremeniti; največja odstopanja (Stolp ★3 → izm. ★2, Panj ★4 → ★3,
  Šivankino uho in Ognjenik ★5 → ★4) so v meji — model ne zazna dobro težavnosti, ki izhaja iz kamere in ozkih poti z ograjami.
- **Ura pokalov.** Hrčkov pokal ×1,15 → ×1,06 (sicer 43 % rezerve na Normalni) in brez Noro (za začetnike); Sprint ×0,9 → ×0,85;
  Maraton ×1 → ×1,05 (Lahka pod 50 %). Klasični turnir ostane nespremenjen (Noro ima 19 % rezerve — izjema, zapisano v `--balance`).
  Prvotni popravek ure na kratkih progah (`scoring.timeMul` 0,85) je opuščen, ker bi spremenil pričakovanja obstoječega testa formule
  (`timeBonus` ±1) — namesto tega je ostrejša ura pokala Sprint. `timeMul` ostaja kot neobvezna možnost v `rules.js`.
- **Pokali — vrstni red.** Peklenski pokal: Nemogoče (12) zamenjana z Odskočno desko (14) kot »oddih« med težkimi (sicer pravilo
  »med težkima vsaj ena lažja« ni izpolnjivo); Hrčkov in Sprint prerazporejena po istem pravilu.
- **Popravek obstoječe napake:** `mirrorLevel` je zrcalil kladiva, vrata in kvadre po levem robu brez širine (v zrcalnem turnirju so
  bila kladiva na Tovarni 3 ploščice ob poti). Zdaj `x → W − x − w`; vse proge so zrcaljeno rešljive v istem času kot nezrcaljene.
- **Dosežek »Trdna tla«** (»proga 6 ali kasnejša«) bi se po novem odklenil že na Toboganu (13. po vrsti) — zdaj velja za klasične
  06–12 ali proge pokalov s ★3+.
- **Dnevni izziv:** od 26. 11. 2026 bazen `DAILY_POOL` (prej prvih 8 prog) — izbor od tega dne naprej je drugačen kot bi bil prej.
- **Preverjeno** (`?offline=1`, `?bot=1&fast=6` — nov razvojni parameter, simulacija N× hitrejša): svež igralec ima odprte le Klasični,
  Hrčkov in Tedenski pokal; Hrčkov → odklene Sprint → Svetovna turneja → Maraton (prekinitev po 1. progi, nadaljevanje iz menija,
  rezultat »trening«) → Klasični turnir (kot prej: +340 XP, sklop-1/2, turnir, rezerva) → Peklenski pokal → Tedenski pokal;
  povzetki z »Naslednja: … · dolžina · ★«, točke, lestvice (`pokal:*`, `pokal:sprint:normalna:cas`, `turnir:normalna`, `teden:2026-W48`),
  XP (5×20 + 60 itd.), dosežki do `vsi-pokali`. Na čas: filtri Vse/Kratke/Srednje/Dolge, razvrščanje, značke. Lestvice: izbirnik
  pokala, tedna in skupnega časa. Urejevalnik ponudi kopije prog 01–28. Konzola brez napak (igra, urejevalnik, Rušilec, dashboard),
  `tests.html` 242/242, telefon 375×812 (popravljeno: vrstice pokalov so silile vodoravno drsenje; mreža prog ima zdaj 2 stolpca) in namizje.

## Ni bilo preverjeno

- **Ročna vožnja** novih prog s tipkovnico ali na telefonu (človek): orodje brskalnika zna le kratke pritiske tipk; z
  držanimi tipkami prek dogodkov sem prevozil začetek Tobogana (pobral zvezdico), a ne cele proge. Občutek težavnosti (posebej
  15, 16, 22, 23, 28) je treba preveriti z igranjem.
- Supabase: blok `BEGIN LEVELS` je pognan kot migracija `krogla_levels_13_28` (27. 11. 2026; v `krogla_levels` je 28 prog),
  advisors (security + performance) brez novih opozoril. Ni preverjeno: shranjevanje ghosta nove proge in lestvice pokalov na pravem
  Supabaseu (le offline adapter; lestvice so v obstoječi `game_scores`, novi seedi ≤ 64 znakov).
- Tedenski pokal na pravem prehodu tedna (nedelja → ponedeljek po Ljubljani) in dosežek »Vsak teden« (3 tedni).
- Dosežki »Bližnjica« (zlato na 18 po bližnjici) in »Zlata prihodnost« — logika je v igri, v brskalniku nista bila doseženi.
- Okras novih lokacij (prompt 20 še ni narejen; nova lokacija `mine` ima le dekor `motes` in `embers`).

# Pinball motor (prompt 22, 27. 11. 2026)

Miza kot modul: `games/pinball/src/engine/` (motor) + `games/pinball/src/tables/<id>/` (miza). Podrobnosti v `games/pinball/README.md`.

## Načrt
- [x] Zlati test: 12 bot iger (semena 1000 + 17·i), točke, frame-i, štetje in hash zaporedja dogodkov → `tests/fixtures/pinball-golden.json`
- [x] Ločitev motor / Alu miza (jedro igre, pravila kot vtičnik, miza kot podatek, generičen izris) — zlati test zelen
- [x] Lestvica po uporabniku prek huba (`miza:<id>:f<verzija>`), arhiv `scores` samo za branje, brez inicialk
- [x] `?debug=1` (senzorji, drsniki, korak za korakom), merilec strelov (`tools/pinball-shots.mjs`, `?debug=shots`), bot kot modul (`tools/pinball-bot.mjs`)
- [x] Izboljšave fizike (vsaka svoj commit, `PHYSICS_VERSION`++): f2 fiksni korak, f3 guma mirnega flipperja
- [x] Novi elementi (rampe po poti/wireform z zavrnitvijo, zgornji flipper, VUK, saucer, vidni lock, up-post, diverter, standupi,
      drop banke, captive ball, magnet, spinner, lane change, igrača) + testna miza `?miza=test` + 22 testov elementov
- [x] Izbira mize `?miza=<id>`, motor uvozljiv iz druge igre (`startApp(table, view, { gameId })`, primer v README)
- [x] README (struktura, nova miza, elementi, orodja, mapa strelov Alu mize), prompt 23 popravljen

## Dnevnik
- **Zlati test pred refaktorjem.** Bot je dobil `trace` (ime dogodka | točke | frame). Prvi poskus po ločitvi je dal 438 razlik:
  kljuka motorja `onRamp(R, why)` se je ujela z Alu metodo `onRamp()` (rampa zadeta) → vsak vstop na rampo je štel kot
  zadeta rampa. Alu metoda je zdaj `onRampMade`; zlati test je točno to ujel (zato je obstajal).
- **Node ≠ brskalnik.** V Chromu (156) da isti bot drugačno zaporedje kot v Node (24) od frame ~9130 naprej — tudi stara koda
  (preverjeno: stara in nova koda v Chromu imata enakih 2554/2554 dogodkov). Razlog so implementacije `Math.sin/exp/…`.
  Posnetek je zato iz Node; v `tests.html` je zlati test samo informativen.
- **`rulesTest` je bil nestabilen** (nesemeni `Math.random`, ~1 od 5 zagonov je padel »multiball se začne s 3 žogicami«).
  Zdaj teče s semenom 5.
- **Lestvica.** Igra po koncu sama pošlje rezultat (`hub.submitScore`, `seed: 'miza:alu:f1'`, meta: trajanje, žogice, multiballi,
  misije, konec). Brez profila pokaže gumb »SHRANI NA LESTVICO« (odpre `ui.profileModal`). Zavihki: Ta verzija (vsi časi / teden /
  danes), Prejšnje verzije (ko obstajajo), Arhiv (pred portalom) — branje `public.scores` prek REST, v offline načinu ni na voljo.

## Ni bilo preverjeno

# Božični pinball (prompt 23, 28. 11. 2026)

Nova igra `bozicni-pinball` (»Trije dobri možje«) na motorju pinballa: `games/bozicni-pinball/` (miza v `table/`, uvaža
`../pinball/src/engine/`). Pravila, mapa strelov, legenda in bot statistika: `games/bozicni-pinball/README.md`.

## Načrt
- [x] Geometrija: pahljača (Sankališče, Smučka, Jelka, Vlakec, desni orbit, Kepa), Parklji, venec, Z·V·O·N, Snežaki, vreča (lock),
      Alu dno; rampi po Catmull-Rom poteh (križata se nad centrom), zgornji flipper, up-post, ujeta žogica, jelka (igrača)
- [x] Iteracija z merilcem strelov in botom (podaje, okna, outlane/sredina, ball search)
- [x] Pravila: skill shot, super skill shot, ball save, kickback, tilt, bonus X, Darilni multiball (3 locki v vreči),
      jackpoti na 4 strelih, super jackpot v Jelki, add-a-ball, combo, extra ball, pisma, venec, jelka; kljuke za prompt 24
- [x] Grafika: snežna noč, vasica, ledene/plastične rampe, sladkorne palčke, jelka z lučkami in zvezdo, snežaki, dimnik z dimom,
      vreča, vlakec, sani, sneženje (stikalo), backbox z girlando, DMD ilustracija
- [x] Hub: `games.json` (live, 4 naloge), lestvica `miza:bozic:f3`, XP, reportGame, 4 dosežki, povezavi Alu ↔ Božična
- [x] Motor (brez spremembe fizike, zlati test zelen): `Rules.onLaunch`, mapa strelov »?« (`view.ui.help`), stikala mize
      (`view.ui.toggles`), `achievements`/`events` mize, `panelKey`, `shotMapSetup`, bot `drainX` in deleži vseh drainov
- [x] Testi `games/pinball/tests/bozic.js` (41), vsi pinball testi (104) in testi huba (242) zeleni
- [x] README mize in motorja, prompt 24 po dejanskem stanju

## Dnevnik
- **Kam letijo streli.** Najprej prazen »ventilator« trajektorij (Alu dno): z inlana je ≈ 48 ms dolg »pozni« strel (žogica na konici)
  vedno v nasprotni orbit, iz cradla gredo skoraj vsi streli naravnost gor ob sredini (x ≈ 255 levo, 307 desno), vmes so koti
  hitro prepihani (2–10 ms). Postavitev je temu prilagojena: orbita na poznih strelih (≈ 54 ms), rampi na cradle črtah
  (Smučka 48 ms iz levega cradla, Vlakec 36 ms iz desnega), Jelka med njima (≈ 15 ms, namenoma ozka).
- **Prvi poskusi ramp so imeli 0–4 ms:** pregrade med rampo in centrom so se začele na črti vhoda (žogica je zadela
  njihov spodnji konec, preden je prešla na plast rampe), zavoj rampe takoj po vhodu je ubil hitrost (zavrnitev pri 1900 px/s).
  Pregrade zdaj začnejo 18 px nad vhodom, rampi gresta najprej naravnost gor, naklon 320.
- **Dimnik in Pisma sta luknji v kanalih orbitov** (VUK z `capture` 0 = zaprto). Samostojni VUK levo in scoop desno sta imela
  okno 2–8 ms; luknja v orbitu ima okno orbita in ne zmoti pretoka, ko je zaprta. Merilec jih zapre (`shotMapSetup`).
- **Vračanje desnega orbita:** strma vrata so žogico vrgla čez sredino (podaja 56 %). Položna vrata, kanal 70–100 do levega inlana
  in brez gumijastega stebrička na koncu vodila → 64 % na levi flipper, 33 % na desnega (počasnejše žogice ne obkrožijo vrha
  in se po desnem kanalu vrnejo v desni inlane). Cilj ≥ 85 % za desni orbit ni dosežen; Sankališče 96 %, rampi 100 %.
- **Zgornji flipper:** desni (»R« oblika) je dobil žogico na os; obrnjen (»L« oblika, gumb R) pod up-postom (417, 70) jo ujame
  pri moči 0,5–0,9. Super skill shot zato izstreli s fiksno močjo 0,68 (`onLaunch`). Zgornji flipper strelja skoraj navpično,
  zato je »Kepa« tarča zgoraj desno namesto zgornje zanke.
- **Outlane / sredina:** z Alu vodili (50/515) je bilo 81 % drainov po sredini. Vrh vodil 63/502: outlane 47,6 %, sredina 50,3 %.
  Cilja iz prompta (outlane 35–55 % in sredina 20–40 %) hkrati nista dosegljiva, ker skoraj ni drugih drainov (vsota ≈ 98 %);
  izbran je kompromis z daljšo igro (bolj odprta vodila skrajšajo žogico pod 50 s).
- **Pregled slik:** spodnja polovica je bila presvetla (sneg + GI + ACES) → temnejša pobočja in GI; imena ramp na vrhu so bila
  na nasprotni strani (vrh rampe je na drugi strani mize) → ob vhodu; ☃ na bumperjih se v pisavi ni izrisal → obrazi snežakov
  v `drawToys`; naslov »XMAS« je na DMD prekril napis → »DEC«.

## Ni bilo preverjeno
- **Ročno igranje z roko na tipkovnici (5 iger z multiballom):** podokno brskalnika je bilo ves čas skrito, `requestAnimationFrame`
  ne teče. Igra je preverjena z botom (200 iger), testi in s korakanjem igre iz skripte v brskalniku (super skill shot, lock,
  multiball, konec igre, lestvica, dosežki). Občutek »z roko« še čaka na testnega igralca.
- **fps na telefonu (Srednja):** brez vidnega podokna ni meritve; čas izrisa frame-a na CPU je < 1 ms na vseh kakovostih (GPU ni izmerjen).
- **Supabase:** zapis rezultata pod uporabnikom (`miza:bozic:f3`), dosežki in naloge so preverjeni le offline (`?offline=1`).
- Glasba in DMD animacije so še od motorja (prazniče teme so v promptu 24).

# Gneča (prompt 40, 28. 11. 2026)

Nova igra `gneca`: top spodaj strelja tekače, ki gredo skozi vrata (`+ × − ÷`), se spopadejo s sovražno hordo in podrejo
sovražni stolp. Pravila, kontrole, format nivoja in moduli: `games/gneca/README.md`.

## Načrt
- [x] Čista logika brez DOM-a: `balance.js`, `sim.js` (tipizirana polja, fiksen korak 60 Hz, naključje iz seeda v stanju),
      `grid.js` (mreža 1×1), `level.js` (validacija), `score.js`, `upgrades.js`, `autopilot.js`, `daily.js`
- [x] Vrata `+N` (zaloga), `×N`, `−N`, `÷N`, premična in spremenljiva; en prehod na vrata (bitna maska, potomci jo podedujejo)
- [x] Spopad hp proti hp, velikani (merilec, gumb ali samodejno), sovražni velikani, stolpiči ob stezi, ograja, valjar, žaga
- [x] Meja 600 na stran in združevanje (hp se sešteje, tekač zraste), hash stanja
- [x] 20 nivojev (Puščava 10, Kanjon 10 s šefom), uglašeni z avtopilotom (`tools/gneca-tune.mjs`)
- [x] Dnevni nivo iz seeda s fiksnimi nadgradnjami, prvi poskus na lestvico (`hub.submitScore`), ostali vadba
- [x] Delavnica (5 nadgradenj, zobniki), zemljevid z zvezdicami in odklepi
- [x] **Napredek online:** nov splošen API `hub.loadSave` / `hub.writeSave` (oba adapterja), Supabase tabela `gneca_saves`
      (`supabase/games/gneca.sql`, migracija pognana, advisors preverjeni), lokalna kopija + novejši `rev` zmaga
- [x] Three.js 0.160.0: tekači kot `InstancedMesh` (kapsula + oči, nihanje, barva strani), vrata s canvas napisi,
      velikani s HP, stolp (pade ob zmagi), delci, sledi stolpičev, tresenje kamere; nebo in IBL uvožena iz Krogle
- [x] Samodejna kakovost (Visoka/Srednja/Nizka: senče, delci, ločljivost), izbira v delavnici
- [x] WebAudio zvoki + utišanje; vnos: relativno vlečenje (telefon spodnja polovica), miška, ←/→, A/D, Space, G, P
- [x] `?debug=1` (drsniki, hitrost ×1/2/4, mreža trkov, 600 + 600, kakovost, FPS, `gnecaDebug.bench/advance`), `?demo=1`
- [x] Hub: 7 dosežkov, XP (15 / +25 / +20 / +40), `reportGame`, `reportEvent` (`gneca:win|stars|crowd|giant|daily-stars`), 4 naloge
- [x] Testi `tests/gneca.js` (12) + test `loadSave/writeSave` v lokalnem adapterju; vsi testi zeleni (Node in `tests.html`)

## Dnevnik
- **Prvi balans je bil eksploziven:** zmaga v 10–15 s, ker so bila vrata `+N` za vsakega tekača (`+12` ≈ `×13`).
  `+N` je zdaj **zaloga** N tekačev (vsak, ki gre skozi, potegne enega; nato vrata ugasnejo) — zrcalo vrat `−N`.
- **Sovražniki so zdrsnili mimo** ozkega curka tekačev (preboj v 15 s). Dodana privlačnost: sovražnik zavije k najbližjemu
  mojemu tekaču pred sabo (doseg 4,5), moj rahlo k sovražniku (2,2); strel ima razpršenost ±0,45, da tečejo kot množica.
- **Uglaševanje kampanje:** najprej je skript nastavljal HP stolpa → HP med 70 in 20.000 (nesmiselno). Zdaj HP stolpa raste
  (200 + 35 × indeks, šef 1200), bisekcija pa nastavi moč valov, da avtopilot s pričakovanimi nadgradnjami zmaga v ciljnem času.
  Točke za stolp so normalizirane (do 500), za uničene in izgubljene omejene, da hitrejša zmaga ne da manj točk.
- **Avtopilot** cilja sredino dobrih vrat (oceni x ± 0,9), sicer pol množice zdrsne skozi sosednja slaba vrata.
- **Dnevni nivo:** `DAILY` (stolp 420, val 17 na 3 s, +1,6) → avtopilot s fiksnimi nadgradnjami zmaga 195/200 seedov
  (2026-01-01 … 2026-07-19). Današnji (2026-11-28) je eden redkih, ki ga avtopilot ne podre (čas).
- **Merjenje FPS:** podokno brskalnika je bilo skrito, zato rAF teče ~1/s in FPS iz zanke ni veljaven (samodejna kakovost je
  v takem podoknu padla na Nizko). Dodan sinhroni `gnecaDebug.bench()` (izris + `gl.finish`).

## Nivoji (`node tools/gneca-tune.mjs`, avtopilot · pričakovane / brez / največje nadgradnje)

| Nivo | HP stolpa | pričakovane | brez | največje | ★★ / ★★★ |
|---|---|---|---|---|---|
| 1-1 p01 | 200 | zmaga 37 s | zmaga 37 s | zmaga 11 s | 2800 / 3050 |
| 1-2 p02 | 235 | 36 s | 36 s | 11 s | 3010 / 3110 |
| 1-3 p03 | 270 | 40 s | 40 s | 12 s | 2690 / 2970 |
| 1-4 p04 | 305 | 40 s | 51 s | 16 s | 2620 / 2850 |
| 1-5 p05 | 340 | 41 s | čas | 16 s | 2930 / 3030 |
| 1-6 p06 | 375 | 43 s | 89 s | 16 s | 2760 / 2970 |
| 1-7 p07 | 410 | 44 s | 77 s | 17 s | 2740 / 2840 |
| 1-8 p08 | 445 | 42 s | preboj | 13 s | 3050 / 3150 |
| 1-9 p09 | 480 | 39 s | preboj | 14 s | 3080 / 3180 |
| 1-10 p10 | 515 | 35 s | preboj | 16 s | 3050 / 3150 |
| 2-1 k01 | 550 | 51 s | čas | 18 s | 2920 / 3020 |
| 2-2 k02 | 585 | 42 s | čas | 16 s | 2830 / 2930 |
| 2-3 k03 | 620 | 54 s | čas | 20 s | 2930 / 3120 |
| 2-4 k04 | 655 | 50 s | čas | 18 s | 2990 / 3100 |
| 2-5 k05 | 690 | 51 s | preboj | 23 s | 2600 / 2700 |
| 2-6 k06 | 725 | 56 s | čas | 22 s | 2890 / 3100 |
| 2-7 k07 | 760 | 58 s | čas | 24 s | 2760 / 2860 |
| 2-8 k08 | 795 | 59 s | čas | 28 s | 2430 / 2580 |
| 2-9 k09 | 830 | 59 s | čas | 29 s | 2390 / 2490 |
| 2-10 k10 (šef) | 1200 | 45 s | preboj | 17 s | 3630 / 3820 |

Pričakovane nadgradnje pri nivoju i: hitrost round(4·i/19), bonus round(2·i/19), polnilec in HP velikana round(3·i/19), brez širokega topa.

## Zmogljivost
- **Simulacija (Node, test):** 1000 korakov s 600 + 600 tekači = **268 ms** (0,27 ms/korak; meja testa 6000 ms).
- **Brskalnik, namizje (RTX 5080, 1024×768, dpr 1), 591 + 600 tekačev, `gnecaDebug.bench(120)`:** izris Visoka **0,54 ms**,
  Srednja 0,46 ms, Nizka 0,35 ms na sličico + simulacija ≈ 0,33 ms → zmogljivost ≫ 60 FPS (cilj 60 dosežen).
- **Emulacija telefona (375×812):** postavitev preverjena; meritev na istem GPU ni prava meritev telefona (glej spodaj).

## Ni bilo preverjeno
- **FPS na pravem telefonu in v vidnem podoknu:** podokno je bilo skrito (rAF ~1/s), zato ni meritve »v živo«; emulacija
  telefona uporablja namizni GPU. Cilj ≥ 40 FPS na telefonu ostane nepreverjen — samodejna kakovost na telefonu začne na Nizki
  ali Srednji in pade, če FPS dve sekundi ostane pod 45.
- **Ročno igranje z roko:** zaradi skritega podokna so nivoji (1-1, 1-5, dnevni, šef 2-10 z zmago in porazom, poraz na dnevnem)
  odigrani s korakanjem simulacije iz skripte (`gnecaDebug.advance`) in avtopilotom; vlečenje/strel sta preverjena le s kratkim
  vlečenjem miške. Občutek kontrol na telefonu še čaka na testnega igralca.
- Zvoki so preverjeni le, da se ne sesujejo (brez poslušanja).
- **Supabase:** shranjevanje (`gneca_saves`) in nalaganje brez lokalne kopije preverjena s testnim profilom `GnecaTest7`
  (`?igralec=7`); ta je na današnji dnevni lestvici Gneče (398 točk) — lahko ga izbrišeš.

# Napredek online (prompt 45, 28. 11. 2026)

## Načrt
- [x] **Odločitev: ena skupna tabela `game_saves`** (`user_id`, `game`, `slot`, `data`, `rev`, `updated_at`; pk `(user_id, game, slot)`,
  RLS le svoje vrstice) v `supabase/schema.sql` namesto `<igra>_saves` na igro. **Razlog:** API (`hub.loadSave`/`writeSave`) je že
  splošen, vse igre imajo isto obliko zapisa in ista pravila — 8 enakih tabel bi pomenilo 8× enak SQL, pravila in advisorje
  ter SQL ob vsaki novi igri. Ena tabela: nova igra ne potrebuje SQL-a, adapter ne sestavlja imen tabel iz `gameId`.
  `gneca_saves` (1 zapis) je prenesen (`game = 'gneca'`); po objavi na GitHub Pages (push `f011d90`) je stara tabela
  zbrisana (migracija `drop_gneca_saves`, pred tem še en prenos — novejših zapisov ni bilo).
- [x] `shared/progress.js` — `cloudSync(hub, { slot, rules })`: igra opiše, kateri ključi `shared/storage.js` so napredek
  (`key`/`prefix`, `check` = validacija tujega vnosa, `merge` = čista funkcija za konflikt). Ob zagonu: strežnik + lokalno →
  združeno → oboje; kasnejši `S.save`/`S.remove` se sam pošlje (`S.onChange` v `storage.js`). Tako se stari lokalni napredek
  **sam preseli** in se igre skoraj ne spreminjajo (en `await startCloud(hub)` po `hub.init`).
- [x] **Konflikti:** tristransko združevanje z osnovo (zgoščene vrednosti zadnjega skupnega stanja, lokalno): sprememba ene
  strani zmaga (tudi urejanje in brisanje, npr. »Nova kariera«); ko sta spremenjeni obe ali osnove ni (selitev), odloči
  `merge` igre. Kariera: `M.newer` — večji `rev` (nov `st.rev` ob vsakem shranjevanju), ob enakem več odigranih tekem.
  Monotoni podatki (rekordi, odklepi, dnevni poskusi) se **združijo** (min/max/unija/ali) — strožje od »zmaga novejši«,
  ker se ne izgubi nič z nobene naprave. Napaka pri branju (brez povezave) ne spremeni ničesar.
- [x] **Skoki** (`games/skoki/cloud.js`, 4 sloti): `kariera` (cela kariera; nad 60.000 znakov obdrži 40 sezon zgodovine),
  `skakalci` (Moji skakalci + statistika), `rekordi` (osebni rekordi z ghostom; nad mejo se odrežejo ghosti),
  `napredek` (statistika skokov, reakcije, dnevni izziv, porabljeni poskusi in nagrade pokala).
- [x] **Krogla** (časi, odklepi turnirjev, zrcalni, tedni, shranjen Maraton, dnevni poskus, ključavnice, časi deljenih prog),
  **Ladjice** (dnevni poskus, pogodbe, kapitani z zmago), **Frnikole** (dnevni poskus), **Ustavi uro** (rekordi po težavnosti,
  dnevni dnevi, notranja ura), **Zaporedje** (rekord, dnevni dnevi), **Rušilec** (odigrane arene).
- [x] Že prej online: Gneča (zdaj v `game_saves`), Herodle (lastna `herodle_state`). Reakcija nima lokalnega napredka.
- [x] Ostane lokalno (nastavitve / ne napredek): zvok, kakovost, filtri, izbrani kapitan in težavnost AI v Ladjicah
  (`ladjice:level` je izbira, ne odklep), omejitev v Zaporedju, ghosti Krogle (uradni so že na strežniku), osnutki urejevalnika
  Krogle, statistika pinballa (`aluPinball2.stats*`; rekordi so na lestvici huba).
- [x] Testi `tests/progress.js` (10): jedro, round-trip vseh iger, konflikti po igrah, shrink, selitev stare kariere
  (fixture `tests/fixtures/skoki-career-old.json`), dnevni poskus na drugi napravi, brisanje, napaka pri branju.
  `clearLocal` v testih zdaj počisti tudi `db:saves`, `db:ghosts`, `db:quests` (ponoven zagon `tests.html` v istem brskalniku
  je prej padel na 3 obstoječih testih).

## Dnevnik
- Migracija `game_saves_shared_table` prek Supabase MCP; advisors: security — za `game_saves` le splošno opozorilo o anonimni
  prijavi (velja za vse tabele, projekt uporablja anonimne igralce; RLS dovoli le lastne vrstice), performance — nič novega.
- `node tests/run-node.mjs`: 265/265; `tests.html`: 265/265 (tudi ob ponovnem zagonu).
- Supabase, `?igralec=45` (profil `TestNapredek`): stara lokalna kariera (fixture, brez `rev`) vstavljena pred prvim zagonom →
  po zagonu na strežniku (`game_saves`, `skoki/kariera`, 2 tekmi). »Nova kariera« → odigrana tekma kariere (bot, `?bot=0.9`) →
  na strežniku nova kariera (1 tekma, rev 2). Izbris vseh lokalnih ključev Skokov → osvežitev → kariera nazaj s strežnika.
- Ladjice: dnevni izziv začet → `ladjice/napredek` na strežniku → izbris lokalne kopije → gumb »Vaja (rezultat že oddan)«.
- Krogla: zapis časov/odklepov → strežnik → izbris lokalno → nazaj (testni zapis potem izbrisan).
- Konzola brez napak: Skoki, Ladjice, Krogla, Frnikole, Ustavi uro, Zaporedje, Rušilec, Gneča, dashboard; offline
  (`?offline=1`) Skoki, Krogla, Ladjice.

## Ni bilo preverjeno
- **Dve napravi hkrati v živo** (dva brskalnika z isto identiteto) — konflikti so preverjeni le s testi in z brisanjem lokalne kopije.
- Ročno igranje Frnikol, Ustavi uro, Zaporedja in Rušilca do konca na Supabaseu (preverjeno le nalaganje brez napak in testi pravil).
- Velikost resnične dolge kariere (več sezon) in odrezovanje ghostov pri resničnih rekordih — le s testi.
- Telefon (375×812): UI se ni spremenil, zato ni bil ponovno preverjen.
- Testni profil `TestNapredek` (`?igralec=45`) je po preverjanju izbrisan (anonimni uporabnik, profil in vsi njegovi zapisi).

# Herodle — novi liki MCU, Debi v MCU, medij, težavnost tedna (prompt 41, 28. 11. 2026)

## Načrt
- [x] **Pravilo `inMcu`** zapisano v glavo `heroes.js`, v `games/herodle/README.md` in v legendo igre. Robni primeri:
  animirane serije Marvel Animation v lastni kontinuiteti (*X-Men '97*, *Your Friendly Neighborhood Spider-Man*) **ne štejejo**
  (štejejo *What If…?*, *Marvel Zombies* in posebne epizode). Pri razhajanju stripa in MCU (spol, civilno ime) velja MCU, polje je v `unsure`.
- [x] **Pregled 107 Marvel likov** — spremembe `inMcu` (false → true):

  | Lik | Utemeljitev | Vir |
  |---|---|---|
  | `luke-cage` | *Jessica Jones* (Netflix, 2015), *Luke Cage* | pravilo (Netflix Defenders) |
  | `iron-fist` | *Iron Fist* (Netflix, 2017) | pravilo (Netflix Defenders) |
  | `blade` | Wesley Snipes v *Deadpool & Wolverine* (2024); glas Mahershale Alija v *Eternals* (2021) je le glas → `mcuDebut` 2024 v `unsure` | [CinemaBlend](https://cinemablend.com/superheroes/marvel-cinematic-universe/12-deadpool-wolverine-biggest-cameos-7-may-missed), [Tom's Guide](https://www.tomsguide.com/entertainment/movies/every-major-deadpool-and-wolverine-cameo-all-the-biggest-surprises-detailed) |
  | `juggernaut` | *Deadpool & Wolverine* (Aaron W. Reed) | isti viri |
  | `psylocke` | *Deadpool & Wolverine* (v ozadju, igralka ni zanesljiva) → `mcuDebut` v `unsure` | isti viri |
  | `mephisto` | *Ironheart* (Disney+, 2025, Sacha Baron Cohen) | [NME](https://www.nme.com/news/tv/who-is-mephisto-in-ironheart-3875188), [THR](https://www.hollywoodreporter.com/tv/tv-features/ironheart-star-dominique-thorne-didnt-know-about-mephistos-official-mcu-entry-until-filming-1236311887/) |
  | `venom` | Eddie Brock v prizoru med špico *Spider-Man: No Way Home* (2021, Marvel Studios) | iz spomina — **preveri** |
  | `doctor-doom` | kratek prizor med špico *The Fantastic Four: First Steps* (2025, od zadaj, Robert Downey Jr.); *Avengers: Doomsday* izide šele 18. 12. 2026 → `mcuDebut`, `actors` v `unsure` | [TheWrap](https://www.thewrap.com/fantastic-four-post-credits-scene-explained), [Kotaku](https://kotaku.com/fantastic-four-first-steps-doctor-doom-post-credits-rdj-1851786982) |

  Ostali `false` po pravilu: Kraven, Rhino, Carnage (Sony), Miles Morales, Spider-Gwen (Sony animirano), Cyclops, Jean Grey, Storm,
  Nightcrawler, Rogue, Emma Frost, Magneto, Mystique, Apocalypse, Cable (Fox; *X-Men '97* ne šteje), Ghost Rider (le ABC).
  Noben star MCU lik ni izpadel (test). Popravka atributov zaradi neločljivosti z novimi liki: `odin` izvor + Magija (Odinova
  moč), `mister-fantastic` izvor + Tehnologija (izumitelj) — spremeni 1 od 200 starih parov fiksture (Yondu → Mister Fantastic, izvor rumeno).
- [x] **Zaščita razporeda:** fikstura `tests/fixtures/herodle-offline-v1.json` (vsi načini, 22.–28. 11. 2026) posneta PRED
  spremembo; `games/herodle/roster.js` (`ROSTER_V1`, 180/83/73 id-jev); `ROSTER_V2_FROM = '2026-11-29'`. Online: posnetek
  `herodle_daily` do danes pred uvozom, po uvozu enak (39/39 vrstic).
- [x] **74 novih likov** (Marvel 71, DC 3) — Marvel: filmi 47, Disney+ 16, Netflix 8; DC: John Stewart, Clayface, The Engineer.
  Skupaj 254 likov (Marvel 178, DC 76), v MCU 162 (prvi nastop: film 124, Disney+ 23, Netflix 15).
  Nova ekipa `Young Avengers` (Cassie Lang, Kate Bishop, America Chavez, Wiccan — 4 brez prave ekipe).
  Iz 2025–2026: Sentry (*Thunderbolts*), Red Hulk in Leader (*Captain America: Brave New World*), The Hood (*Ironheart*),
  Human Torch in Thing (*First Steps*), Wonder Man (Disney+, 27. 1. 2026), White Tiger in Muse (*Daredevil: Born Again*),
  Tombstone (*Spider-Man: Brand New Day*, 31. 7. 2026), DC: John Stewart (*Lanterns*), Clayface (film 2026), The Engineer (*Superman* 2025).
  Viri izdaj: [TheWrap 2026](https://www.thewrap.com/creative-content/what-to-watch/2026-marvel-movies-tv-shows/),
  [Gizmodo BND](https://gizmodo.com/spider-man-brand-new-day-is-bringing-back-hulk-and-scorpion-2000638088),
  [ComicBook DD:BA S2](https://comicbook.com/tv-shows/list/daredevil-born-again-season-2s-cast-has-15-new-returning-marvel-characters/),
  [Tom's Guide DCU](https://www.tomsguide.com/entertainment/every-upcoming-dc-universe-movie-and-tv-show).
- [x] **Izpuščeni predlogi:** Nakia (enakih 7 atributov kot Okoye), Ajak (neločljiva od Thene; v stripu moški), Makkari
  (spol in prvi nastop nejasna), Gilgamesh (neločljiv od Kinga), Cull Obsidian (neločljiv od Ebony Mawa), Xialing in Madame Gao
  (šibek oz. nezanesljiv izvor v stripih), Dar-Benn (premalo znana, nezanesljivi podatki), Scarlet Scarab (Layla je lik MCU),
  Gravik (lik MCU brez stripa). Eros je dodan kot `starfox`, Photon kot `monica-rambeau`, Rio Vidal kot `death`, Thaddeus Ross
  kot `red-hulk`. *VisionQuest* (jesen 2026) — izid ni potrjen, likov iz nje ni.
- [x] **Nova polja** `mcuDebut`, `medium`, `fame` za vseh 254; validacija (`MEDIUMS`, `FAMES`, `inMcu` ⇔ `mcuDebut`/`medium`).
  Razporeditev `fame`: **1 = 92 (36 %) · 2 = 102 (40 %) · 3 = 60 (24 %)**.
- [x] **Namigi** za vse nove like (5 emojijev, paleta, simbol, 6× dosje, 2–3 dejstva), lastna besedila; dosje brez imen (test).
- [x] **Stolpec »Debi v MCU«** v Samo MCU (`logic.compare(…, { mcu })` + `private.herodle_cmp(a, b, p_mcu)`), 7 stolpcev
  (Univerzum, ki je v MCU vedno Marvel, se tam ne prikaže), 7. simbol v deljenju, star poskus → siva celica »—« / ⬛.
- [x] **Težavnost tedna** offline (`logic.js` V2) in online (`private.herodle_fill` + `herodle_fame_dist`), okno
  `min(n − 1, 120, ⌊0,7·n⌋)` — z oknom 120 je Samo DC (76 likov) dosegel le 55 % dni po pravilu, z ⌊0,7·n⌋ 100 %.
  Oznaka 🌶️ pri zavihku in v statusni vrstici, čili pri deljenju, statistika po težavnosti, +5 XP na težak dan.
- [x] **Bonus:** »V katerem letu je lik prvič nastopil v MCU?« (drsnik) in »Kje …?« (Film / Disney+ / Netflix), le od V2.
- [x] **Kartica:** »Debi v MCU: 2021 · Disney+« in oznaka prepoznavnosti.
- [x] **Dosežki** `vikend-junak`, `netflix-veteran`, `mcu-kronist`; dogodka `herodle:hard-day`, `herodle:mcu-day`;
  naloge `hard-day` (m) in `w-mcu-days-3` (w). V `shared/quests.js` nova neobvezna polja predloge `from` in `days` (+ shema),
  da »težak dan« ni dnevna naloga na delovni dan in da nove predloge ne spremenijo že objavljenih nalog (test).
- [x] Iskanje: ob enaki vrsti zadetka najprej bolj znani lik (»parker« → Spider-Man pred The Hood; »Ant-Man« ponudi Ant-Mana in Hanka Pyma).
- [x] Testi: `tests/herodle3.js` (16), prilagojena 2 testa ciklov (zdaj V1) in 1 test bonusa (3 možnosti pri »Kje«). `games.json` opis (250+).

## Dnevnik
- Supabase (MCP): migracija `herodle_prompt41_schema` (stolpci `fame`, `mcu_debut`, `medium`, `herodle_cmp` s `p_mcu`,
  `herodle_fame_dist`, `herodle_fill`, `herodle_check`, `herodle_compare(p_a, p_b, p_mcu)`), nato podatki (74 novih likov +
  nova polja za 180 obstoječih) in namigi 74 likov; md5 vseh vrstic `herodle_heroes` in `herodle_hints` = podatki v repoju.
  Izbrisani in znova napolnjeni le dnevi po 28. 11. 2026 (2394 vrstic do 1. 1. 2028); pretekli in današnji: 39/39 enakih.
  Prihodnje leto: 100 % dni po pravilu težavnosti v vseh 6 načinih, 0 dni s trkom. `herodle_cmp` = `logic.compare` za vseh 360 parov fiksture (md5).
  Advisors: security in performance brez novih opozoril (le obstoječa: tabele brez pravil namenoma, anonimna prijava, neuporabljeni indeksi).
- `node tests/run-node.mjs`: 281/281; `tests.html`: 281/281.
- Brskalnik offline: današnji liki vseh načinov enaki kot pred spremembo; `?date=2026-11-30` (pon) »🌶️ lahko«, `?date=2026-12-06`
  (ned) »🌶️🌶️🌶️ težko«; Samo MCU 7 stolpcev z »Debi v MCU«; »Ant-Man« ponudi oba; kartica (Thing) z debijem in prepoznavnostjo;
  statistika s povprečjem po težavnosti; telefon 375×812 (popravek: oznaka pri zavihkih je na telefonu skrita, ker je izrinila zavihek Dosje).
  Konzola brez napak v igri in na dashboardu.
- Brskalnik online (`?igralec=41`, profil `TestHerodle41`): Samo MCU, poskus Jessica Jones → strežnik vrne »Debi v MCU« 2015 ↑ (rdeče).
  Testni profil je nato izbrisan (anonimni uporabnik, profil in zapisi).

## Za ročno preverjanje (podatki)
- `unsure` (bonus jih ne uporabi): `mcuDebut` pri `blade`, `psylocke`, `doctor-doom`, `kang` (He Who Remains 2021 ali Kang 2023?);
  spol po MCU pri `ghost`, `taskmaster`, `cosmo`; `firstComic` pri `valkyrie`, `ayesha`, `cosmo`, `druig`, `sylvie`, `muse`,
  `cottonmouth`, `captain-carter`, `engineer`; vrsta pri `ayesha`, `america-chavez`, `sylvie`, `wiccan`, `muse`; domovanja več likov.
- `venom` v MCU (*No Way Home*) ter letnice prvih stripov novih likov so večinoma **iz spomina** (na spletu preverjeni: Talos 1994,
  Arthur Harrow 1985, Kaecilius 1965, Kingo 1977, Eternals 1976, Druig ~1977); igralci in leta prvih filmov prav tako iz spomina.
- Prepoznavnost (`fame`) je ocena; posebej preveri robne (npr. Valkyrie 1, Wong 1, Thing/Human Torch 1, Mephisto 2).
- Namigi z `unsure`: `valkyrie`, `ayesha`, `druig`, `sylvie`, `wiccan`, `muse`, `cottonmouth` (dossier.0), `cosmo`, `whiplash`,
  `america-chavez`, `pyro`, `captain-carter` (emoji).

## Ni bilo preverjeno
- Bonus vprašanji »Debi v MCU« / »Kje«, dosežki (`vikend-junak`, `netflix-veteran`, `mcu-kronist`) in XP na težak dan v živo
  (le testi pravil) — prvi pravi dan V2 je 29. 11. 2026.
- Online igranje dneva V2 (jutri) — preverjena sta le razpored v bazi in `herodle_check` za današnji dan.
- Arhivski dan V1 v Samo MCU z novimi liki v iskanju (pravila: test, da noben star MCU lik ni izpadel).
- Razlaga »7 stolpcev« za Samo MCU: Univerzum je skrit (vedno Marvel), »Debi v MCU« dodan; v deljenju ostane univerzum + 7. simbol.

## Ni narejeno
- Nič iz prioritet. *X-Men '97* namenoma ne šteje za `inMcu` (glej pravilo) — če želiš drugače, se to spremeni pri X-Men likih
  in v offline razporedu od nove različice (V3).

# Herodle — Herodex, vadba, statistika dneva, teme v trgovini (prompt 42, 29. 11. 2026)

## Načrt
- [x] **Herodex 📖** (`collection.js` + `herodex.js`): stopnje 👁️/🥉/🥈/🥇, polnjenje iz zgodovine (`store.historyEntries`) ob vsakem
  zagonu in po vsaki uganki, mreža kartic (palete iz `hints.js`, monogram, neodkriti »?« + univerzum), filtri (univerzum, ekipa,
  MCU/medij, prepoznavnost, stopnja, iskanje), napredek skupaj / po univerzumu / po ekipah, kartica »Dosje razkrit« z vrstico »Uganjen: …«.
- [x] **Mejniki** 25/50/100/150/vsi → kovanci (≤ 100 na klic, enkrat), +25 XP, dosežki; `zlata-ekipa`.
- [x] **Online zbirka**: `herodle_collection` + RPC `herodle_collect` (stopnja le navzgor) + `herodle_herodex_counts` (le števila).
- [x] **Vadba ♾️** (`practice.js`): način / bazen / prepoznavnost / samo neodkriti, prek modulov načinov (`ctx.archive.practice`),
  brez ponovitev v zadnjih 20, 3 XP (≤ 30/dan), `reportGame({ daily: false })`, `herodle:practice`, `vadba-10`.
- [x] **Statistika dneva 📊** (`stats-day.js`): RPC `herodle_day_stats` (danes le po koncu), offline iz lokalnih profilov, histogram,
  »boljši od %«, tedenski pregled, `nad-povprecjem`.
- [x] **Trgovina**: `GAME_SLOTS.herodle` (`theme` ×6, `reveal` ×4), `themes.css`, animacije razkritja v `share.js`; naziv
  `title-zbiratelj-junakov` in okvir `frame-herodle` (oba z dosežkom, cena 0 → dnevna ponudba nespremenjena); `niz-30`.
  Trgovina: splošen predogled `value.swatch` / `value.icon` za igre brez lastnega predogleda (tudi v garderobi).
- [x] Dosežki (`main.js` ACH): `herodex-25`, `herodex-100`, `herodex-vsi`, `zlata-ekipa`, `vadba-10`, `nad-povprecjem`, `niz-30`.
- [x] Naloge (`games.json`, `from: 2026-11-30`): `practice` (e), `herodex-3` (m), `w-herodex-15` (w); opis igre omeni Herodex.
- [x] Testi: `tests/herodle4.js` (12 testov; `ctx.herodleSql` v `run-node.mjs` in `tests.html`).
- [x] Drobno: povratek iz arhiva / vadbe na zadnji odprti dnevni način; ikone v glavi gredo pod 940 px v svojo vrstico (7 ikon).

## Dnevnik
- Supabase (MCP): migraciji `herodle_42_herodex_day_stats` (tabela, indeksa, 3 RPC-ji) in `shop_items_herodle_42` (12 predmetov).
  Advisors: security — le obstoječa opozorila (anonimna prijava velja za vse tabele, tudi novo; tabele brez pravil namenoma);
  performance — le »unused index« (nova indeksa `herodle_collection_hero`, `herodle_state_key` še nista bila uporabljena).
- `node tests/run-node.mjs`: 293/293; `tests.html`: 293/293.
- Brskalnik offline: 7 vnaprej shranjenih rešenih dni + predaja + arhiv → Herodex ob zagonu 8 odkritih (🥇 4), War Machine viden;
  vadba Klasika (2 poskusa) → 🥉 Collector, `stats`/`solved-days`/dnevno stanje nespremenjeni, +3 XP; vadba Emoji pri števcu 30 →
  brez XP in obvestilo o meji, dosežek Trening; dnevna Klasika v 2 poskusih → 🥇 Taskmaster; statistika dneva z dvema lokalnima
  profiloma (»Danes igrala 2 · uganilo 100 % · povprečje 3 poskusi · bil si boljši od 0 %«); filtri (Avengers → »+ 30 neodkritih«),
  iskanje »task«; prijatelji iz lokalnih profilov; prazna zbirka (nov profil).
- Brskalnik online (`?igralec=1/2`, profila `TestHdx1/2`): `herodle_day_stats` za danes pred koncem → `{ players, locked }`,
  za pretekli dan le agregati; vadba → vrstica v `herodle_collection` (vir `vadba`); `herodle_collect` s `t: 0` ne zniža; neposreden
  `insert`/`update` → 42501; po brisanju lokalne kopije se zbirka vrne s strežnika; igralec 2 tuje vrstice ne vidi (prazno),
  `herodle_herodex_counts` in vrstica »Prijatelji: TestHdx1 1«. Nakup teme Noir (testni kovanci), opremljanje, ponovno nalaganje
  → `hd-theme--noir`; garderoba pokaže predmete Herodla.
- Izgled: namizje (vse teme na Klasiki, Kozmos z visokim kontrastom), telefon 375×812 (Herodex poln in prazen, vadba, statistika dneva).
  Popravki po pregledu: mreža Herodexa brez notranjega drsnika, podrobnosti lika skrijejo mrežo, krajše oznake filtrov, pasica vadbe
  na telefonu v dveh vrsticah, zavihki načinov pod 940 px v svoji vrstici.
- Konzola brez napak v igri, trgovini in na dashboardu. Testna profila `TestHdx1`, `TestHdx2` (anonimna uporabnika in vsi zapisi)
  sta po preverjanju izbrisana iz produkcijske baze.

## Ni bilo preverjeno
- Online dnevna uganka v ≤ 3 poskusih → 🥈/🥇 v `herodle_collection` (online lika dneva ni mogoče izvedeti; offline preverjeno, pot je ista).
- Mejniki z nagrado kovancev in dosežki `herodex-100`/`herodex-vsi`, `zlata-ekipa`, `nad-povprecjem`, `niz-30` v živo (le testi pravil).
- Animacije razkritja so preverjene le, da se izrišejo (razredi in animacije), ne vizualno v gibanju; tema Stripovski papir je
  »stripovske plošče na papirju« (temne plošče na rumenkastem ozadju), ne svetla tema čez vse besedilo.
- Dve napravi hkrati v živo (le brisanje lokalne kopije).

## Ni narejeno
- Nič iz prioritet.

## Gneča — težavnost za ljudi (29. 11. 2026)

- **Težava:** prvega nivoja se ni dalo preiti. Uglaševalni skript je moč valov z bisekcijo nastavil na mejo *popolnega*
  avtopilota (strelja ves čas, top vsakih 0,1 s na sredino najboljših vrat), zato so bili vsi nivoji za človeka na robu
  nemogočega. Na starem p01 so izgubile vse preproste strategije (top na ×2, na sredini, 80 % streljanja).
- **Popravek:** `createAutopilot({ human: true })` — odziv na 0,5 s, cilja ±0,9 mimo, strelja ~85 % časa, velikan s
  sekundo zamude. `tools/gneca-tune.mjs` zdaj uglasi tako, da ta zmaga na 3 seedih v ciljnem času; p01–p03 so nato
  olajšani (× 0,65 / 0,8 / 0,9). Vseh 20 nivojev ponovno uglašenih; p01 zdaj zmaga tudi igralec, ki samo drži top na ×2.
- **Dnevni nivo:** `DAILY` waveN 17 → 10, grow 1,6 → 1, HP velikana 30 → 23, 3★ 3050 → 2950. Človeški avtopilot
  zmaga 188/200 dni (prej ~80 %), popolni 199/200.
- Testi: prvi nivo (človeški + top na ×2, 3 seedi), dnevni (človeški ≥ 88 % od 60). 304/304.

# Adventni koledar (`shared/advent.js`, dashboard) + dnevnik iger `play_log`

Prompt: `prompts/49-adventni-koledar.md` (29. 11. 2026, commit `d2d3102`). Točka 64 v `PREDLOGI-IGER.md`.

## Načrt

- [x] `shared/advent.json`: 24 izzivov (vsaka `live` igra 1–3×, vsi izvedljivi solo, 24. 12. Božični pinball), 815 🪙 (20 → 50)
- [x] `shared/advent.js` (čista logika): `adventDay`, `calendarPhase`, `dayState`, `challengeFor`, `applyAdventEvent`
      (prek `applyEvent`), `milestones`, `gridOrder`, `validateAdvent`, `ADVENT_COINS`
- [x] `quests.gameEvents`: `game` pri vseh dogodkih (splošni `mp`/`win`/`party` pri izzivu štejejo le iz igre izziva)
- [x] Hub: `getAdvent`, `claimAdvent`, `onAdvent`, `getPlayLog`; samodejni napredek ob `reportGame`/`reportEvent`
      (toast »🎄 Adventni izziv opravljen«), shranjevanje v `game_saves` (`hub` / `advent-2026`), testni `?datum=` le offline
- [x] Adapterja: `claimAdvent` (invalid · not_today · claimed), `getAdventClaims`, `adventCount`, `getPlayLog`, `unlockState.advent`
- [x] SQL (`schema.sql`): `claim_advent`, `advent_today_count`, unikatni indeks `coin_ledger_advent_once`, `grant_coins`
      (advent ni pod mejo), `mg_meets` `{advent, year}`, `play_log` + `report_game(…, p_score, p_room)`
- [x] Kozmetika (5 epskih, cena 0, niso v dnevni ponudbi): značka Smrečica (6), ozadje Snežni metež (12), okvir Lučke (18,
      animiran, `prefers-reduced-motion`), naslov Adventni mojster + učinek Sneženje (24); `ui.winFx('snow')`
- [x] Dashboard: kartica nad nalogami (napovednik v novembru, 1.–26. 12., potem skrita), mreža 6×4 / 4×6 s fiksno
      premešanimi številkami, utripanje današnjega, 3D odpiranje vratc, modal (Igraj / Prevzemi), sneženje ob prevzemu,
      mejniki s predogledom, število prijateljev
- [x] Testi (`tests/advent.js`, 10 novih) in simulacija ekonomije s koledarjem
- [x] Migracija na Supabase (`advent_calendar_play_log`, 29. 11. 2026): 5 predmetov, `report_game(…, p_score, p_room)`,
      `claim_advent`, `advent_today_count`, `play_log` (RLS, brez insert pravice); advisors brez novih težav
      (le splošni »anonymous access« WARN kot pri vseh tabelah in »unused index« za novo prazno tabelo)

## Dnevnik

- **Izzivi po dnevih** (pragovi iz že uglašenih predlog nalog v `games.json`, ne ugibani; **vsi solo** — prvotni
  vikendi z MP izzivi so bili po odločitvi uporabnika zamenjani, da lahko vsak odpre vsa okenca sam):
  1 Reakcija povprečje < 300 ms · 2 Zaporedje dolžina 10 · 3 dnevni Herodle · 4 Gneča 2 zmagi · 5 Ustavi uro krog < 100 ms ·
  6 Rušilec 5 izrinjenih (tudi boti) · 7 Dirkalni dan (frnikole) · 8 skoki 3× čez K · 9 krogla zlato · 10 pinball 500.000 ·
  11 ladjice 8 potopljenih · 12 Zaporedje 12 · 13 Reakcija < 280 ms · 14 Herodle Klasika ≤ 4 · 15 Ustavi uro skupno < 600 ms ·
  16 Gneča 300 tekačev · 17 5 zadetih stav (frnikole) · 18 krogla zlato na kratki progi · 19 premagaj AI Admiral (ladjice) ·
  20 Rušilec 12 izrinjenih · 21 letalnica čez K · 22 Reakcija < 260 ms · 23 Zaporedje 15 · 24 Božični pinball 5.000.000.
  Test preveri, da noben izziv ne uporablja MP dogodka (`mp`, `win`, `party`, `*:mp-win` …).
  Prompt je kot primer navedel `skoki:k gte 200`, a `skoki:k` ima vrednost 1 (dogodek »preskočil K«), daljave ni v nobenem
  dogodku — zato 3× K in 21. letalnica; nov dogodek v igri ni bil potreben.
- **Ekonomija.** Koledar ni pod dnevno mejo (kot naloge). Simulacija od 30. 11.: tipičen igralec (70 % okenc) +625 🪙,
  najcenejše legendarno 23. dan namesto 25.; maksimalen dobi 815, legendarno še vedno ≥ 12. dan, dnevna meja nedotaknjena.
- **Leto kozmetike.** Pogoj `{ advent: N, year: 2026 }` šteje le prevzeme `advent:2026-12-*`; po 24. 12. 2026 ga nihče
  nov ne more izpolniti, kdor ga je, lahko predmet odklene tudi kasneje. Za 2027 bi dodali nove predmete z `year: 2027`.
- **`report_game`** ima novo signaturo (`drop function` stare + nova). Supabase adapter ob `PGRST202` (baza še brez
  migracije) ponovi klic s staro signaturo, da kovanci ne izpadejo.
- **`play_log`**: stare vrstice se ne brišejo (letni povzetek); kasneje se lahko doda čiščenje starejših od 2 let
  (npr. pg_cron `delete from public.play_log where day < current_date - interval '2 years'`).
- Preverjeno v brskalniku (offline): 1. 12. — Reakcija prek »Igraj« (datum ostane v URL-ju), izziv opravljen sam,
  prevzem +20, osvežitev ohrani stanje; 6. 12. — zamujena okenca (siva, »zamujeno«, toast), takratni MP izziv Rušilca je štel le
  `mp` iz Rušilca, mejnik 6 sam odklene Smrečico; 13. 12. — dvoboj Reakcije v 2 zavihkih (`?igralec=a/b`): zmagovalka
  `done`, poraženec `open`, `play_log` s kodo sobe; po prevzemu drugi vidi »prijatelji: 1«; 30. 11. napovednik,
  24. 12. mreža, 27. 12. skrito; trgovina kaže »Odpri 18 okenc … (1/18)«; telefon 375 px in namizje.

## Ni bilo preverjeno

- Na Supabaseu preverjeno v transakciji z vrnitvijo (kot prijavljen igralec): `claim_advent(5)` → `not_today`,
  `claim_advent(30)` → `invalid`, `report_game(..., 240, 'ABCD')` zapiše vrstico v `play_log`. Uspešen prevzem v decembru in
  dvojni prevzem (`claimed`) na pravi bazi še nista preizkušena (danes ni december).
- Novi solo izzivi (5., 6., 12., 13., 19., 20. 12.) niso odigrani v brskalniku; dogodki in pragovi so iz obstoječih nalog, test preveri dogodke.
- Izzivi, ki zahtevajo dolgo igro (pinball 500.000, Božični pinball 5 mio., letalnica) niso odigrani do konca; pot dogodka
  (`score:<igra>` iz `reportGame`) je pokrita s testom.

# Božični pinball — pravila, načini, wizard, DMD, glasba (prompt 24, 30. 11. 2026)

Rulesheet, legenda, bot statistika in vsote načinov: `games/bozicni-pinball/README.md`. Brez spremembe fizike (zlati test Alu zelen, f3).

## Načrt
- [x] Izbira načina v nabiralniku (flipperja menjata, oba hkrati potrdita, po 6 s privzeto), pismo po 6 rampah/svečah (+2 na način, največ +4)
- [x] 6 načinov (Parklji na pohodu, Polni škornji, Vožnja s sanmi, Dimnik za dimnikom, Novoletna jelka, Ognjemet): utripajoče puščice v barvi
      dobrega moža, časovnik, napredek, vrednost naslednjega strela, končna nagrada, ✓ dokončan / ½ odigran, ball save 10 s
- [x] 3 mini-wizardi (2 žogici, 40 s), 2. mini → extra ball, Polnoč v Jelki (4 žogice, odštevanje 10 → 0, SREČNO, Novo leto ×2), 2. krog
- [x] Kepanje multiball (Kepa 5×) in Božična zmešnjava (5 žogic), adventni koledar (24 vratc, 11 vrst nagrad), Zvonček ×2/×3,
      hurry-up po locku, Snežna veriga ×5/×10, bonus po postavkah
- [x] DMD: 16 animacij in 2 zaslona (`table/dmdfx.js`), napovedovalec z variantami, znaka ✉ ★ in pomišljaj v pisavi DMD
- [x] Glasba (`table/music.js`): 13 tem iz ljudskih / javno dostopnih melodij; efekti (`table/sfx.js`); ognjemet, kepe in sani po žici na mizi
- [x] Vstavki načinov P Š S D J O in ★★★ nad bonus X, stranska plošča (9 vrstic + Polnoč), panel stanja (koledar, Kepa, Zvonček, krog)
- [x] Razvojne bližnjice v `?debug=1` (gumbi MIZA), testi `games/pinball/tests/bozic24.js` (76), orodje `tools/bozic-balance.mjs`
- [x] Hub: 8 novih dosežkov, 4 naloge (2 načina v igri, 5 vratc, mini-wizard, tedenska Polnoč)
- [x] Motor (splošne kljuke, Alu nespremenjen): `bonusLines`, `musicTheme` + predvajalnik pesmi, `view.sfx`, `dmd.anims`/`dmd.score`,
      `debugActions`, `modeMarks`/`modeLitList`

## Dnevnik
- **Uravnoteženje.** Prva verzija: mini-wizard v 60 % bot iger (privzeta izbira je dajala oba Miklavževa načina zapored) → privzeta
  izbira kroži po dobrih možeh, pismo dražje (3 → 6 ramp/sveč). Vsote načinov je bilo treba meriti s prisiljenim začetkom
  (`--nacin=vsi`), ker bot pri normalni igri skoraj nikoli ne pride do 6. načina; »vse točke med načinom« vključujejo multiball,
  zato se primerja »točke načina«. Iz 0,3–6 mio na 1,53–2,38 mio (±25 % ✓).
- **Polnoč** je pri botu 0 % iger (prej s cenejšim pismom 2 %): najboljša bot igra pride do 8 od 9 potrebnih začetkov. Ozko grlo je
  zadeti nabiralnik (desni orbit), ne rampe — zmanjšanje cene pisma skoraj ne spremeni statistike.
- **Oba flipperja = potrdi** je najprej sprožilo premik izbire ob prvem pritisku (test je to ujel) → premik v zadnjih 0,3 s se razveljavi.
- Zlati test in Alu: vse kljuke motorja so neobvezne; Alu nima `view.music`, zato ostane sintetična glasba.
- Bash ob pisanju README-ja z `node -e` in backticki: lupina je backticke izvedla kot ukaze (brez škode), README je bil popravljen ročno.

## Ni bilo preverjeno
- **Ročno igranje z roko** (vsak način z resnično žogico od začetka do konca): podokno brskalnika je bilo večino časa skrito
  (`requestAnimationFrame` dušen). V brskalniku so preverjeni: izbira v nabiralniku, začetek Vožnje s sanmi in Parkljev z bližnjico,
  Polnoč (4 žogice, odštevanje, SREČNO, Novo leto), konec igre, vseh 16 DMD animacij (posnetki DMD), mapa strelov, telefon 375 px
  in namizje, Alu miza; ostalo s testi (76 novih) in botom.
- **fps** med ognjemetom: ni merljiv v skritem podoknu (CPU frame < 1 ms); sij ognjemeta je bil zmanjšan.
- **Glasba in efekti niso poslušani** (brez zvoka v okolju): melodije so zapisane po spominu (ljudske / PD), ritem in harmonija sta poenostavljena.
- Supabase: dosežki, naloge in lestvica le offline (`?offline=1`).

# Letni povzetek »Tvoje leto v mini igrah« (prompt 50, 1. 12. 2026)

## Načrt
- [x] Popravek `supabase/schema.sql`: zamenjava v promptu 49 (PowerShell `-replace` z `$'` / `$$`) je podvojila dele sheme
      (~1100 vrstic: `play_log` odrezan sredi `check`, `report_game` / `claim_advent` z `$` namesto `$$`). Rekonstruirano iz
      stanja pred 49 + definicij v bazi (`pg_get_functiondef`); test proti ponovitvi (`recap: SQL … nepoškodovana shema`).
- [x] SQL: `private.recap_plays` / `recap_times` / `recap_ranks` (pomožne, niso izpostavljene), `private.year_recap(p_year, p_asc)`
      + `public` ovojnica (samo klicatelj), `private.group_recap` + ovojnica (igralci z ≥ 5 igrami), indeksi
      `play_log_room_day`, `achievements_game_key`, `game_scores_user_created`. Migracija `year_recap` pognana prek MCP.
- [x] `shared/recap.js`: `yearRecapLocal`, `groupRecapLocal` (offline, isti izračun), `buildSlides`, `cardData`, `drawCard`,
      `recapYearFor`; `shared/util.js`: `pluralWord`, `tzClock`.
- [x] `hub.getYearRecap`, `hub.getGroupRecap`, `hub.today()`; adapterja `yearRecap` / `groupRecap`.
- [x] `recap.html` / `recap.js` / `recap.css`: zgodba (tap desno/levo, puščice, držanje = pavza, samodejno po 6 s, črtice,
      štetje številk, barva po diapozitivu, `prefers-reduced-motion`), kartica 1080×1920 (Shrani sliko / Deli).
- [x] Dashboard: pasica 26. 12.–15. 1. (`?offline=1&datum=2026-12-27` za test).
- [x] Dosežek huba `hub:pogled-nazaj` (ob ogledu do konca) + značka **Letnik 2026** (`badge-letnik-2026`, cena 0,
      `unlock: { achievement: 'hub:pogled-nazaj' }`), `node tools/shop-sql.mjs --write`, vrstica v `shop_items` na Supabaseu.
- [x] Testi `tests/recap.js` (11) + `tests/recap-fixture.js` (testni podatki, tudi za `recap.html?offline=1&debug=1`).

## Dnevnik
- Viri: od uvedbe `play_log` (globalno prvi dan v dnevniku, na Supabaseu 30. 11. 2026) natančno; pred tem po (dan, igra)
  **večje** od `game_scores` in `coin_ledger 'game'` (ne vsota) — `estimated` po poljih, diapozitiv pokaže »ocena«.
  Ura/dan v tednu pred dnevnikom iz časov vrstic `coin_ledger`. Soigralci (isti dan, igra in koda sobe) samo iz `play_log`
  → opomba »soigralci se beležijo od 30. 11.«. Zmage v MP pred dnevnikom iz `coin_ledger 'win'` (omejeno 10/dan).
- Mesto na lestvici: najboljši rezultat igralca po igri ne glede na seed (lestvica vseh časov); smer iz `games.json`
  (`scoreOrder: 'asc'` → `p_asc`). Surov rezultat se ne prikazuje (Skoki/Pinball imajo kodirane točke), le mesto.
- Nivo na začetku leta: `profiles.xp − xp_log` letos in kasneje (Supabase). Offline adapter zgodovine XP nima → le trenutni nivo.
- Supabase (moj račun, `year_recap(2026)`): 198 iger (ocena), 12 dni, Skoki 109, niz 12, ura 7, nivo 1 → 13, 66 dosežkov;
  `group_recap`: 3 igralci z ≥ 5 igrami. `explain analyze`: ~6 ms. Advisors: brez novih opozoril (le `unused_index` za nov indeks).
- Brskalnik (offline, 375×812 in 1280×800): vsi diapozitivi s testnimi podatki in kratka različica brez podatkov, pasica
  (vidna z `datum=2026-12-27`, skrita danes), listanje s klikom/puščicami, pavza ob držanju, samodejno naprej, nagrada ob koncu
  (toasta dosežek + značka), značka v trgovini, konzola brez napak. `tests.html` in `node tests/run-node.mjs`: 324/324.
- Popravki po pregledu zaslonov: `--rc` na `#recap` (barva se ni menjala), kartica z oznako nad številko (dolga imena iger),
  časovnik `setInterval` namesto `requestAnimationFrame` + varovalka za štetje (v skritem oknu se je ustavilo), brez velikega
  emojija na zadnjem diapozitivu (gumbi so se skrili pod kartico), tisočice s piko (`fmtNum`, `sl-SI` 4-mestnih ne loči).

## Ni bilo preverjeno
- `recap.html` na Supabaseu v brskalniku (da ne ustvarjam novega anonimnega računa v produkciji) — SQL je preverjen neposredno.
- »Deli« z `navigator.share` (testni brskalnik ga nima; gumb se tam ne pokaže) in dejanski prenos PNG (preverjen `toBlob`).
- Pravi telefon (le emulacija 375×812); animacije štetja v vidnem zavihku (testni zavihek je bil skrit).
- Letnik naslednjih let: dosežek `hub:pogled-nazaj` je brez leta — značka za 2027 bi ga potrebovala z letom v ključu.

---

# Božični pinball: lestvica »Moje igre«, berljiva pravila, deflektor pod Jelko (1. 12. 2026)

Povratna informacija: lestvica kaže le en rezultat, pravila in legenda se slabo vidijo, ovira na sredini žogico vrže naravnost dol.

- [x] Lestvica: `get_leaderboard` kaže najboljšo igro **vsakega igralca** (z enim igralcem = ena vrstica, čeprav so v
      `game_scores` 4 igre). `hub.getTopScores({ mine: true })` (adapterja: neobvezen `userId`) → v pinball motorju
      `Board.myScores()`; stranski panel »MOJE IGRE« (top 5 z datumom), v oknu LESTVICA zavihek »Moje igre« (top 10).
      Velja za obe mizi (motor). Brez spremembe sheme.
- [x] Mapa strelov → »MAPA STRELOV IN PRAVILA«: široka kartica (900 px, na namizju dva stolpca), večja mapa in napisi,
      legenda v mreži (16 px), opomba v okvirju, nov seznam `view.ui.help.rules` (7 pravil Božične mize). Opis načina v levem
      panelu svetlejši in večji.
- [x] SDTM: kanal Jelka leži točno na sredini med flipperjema (x 282,5); šibki streli in odboji od Okraska/konic sten so se
      vračali po kanalu naravnost med flipperja. Nov deterministični merilec (prelet časa udarca 0–500 ms, oba flipperja,
      inlane + cradle; SDTM = pade po sredini brez dotika flipperja): **3,1 % → 0,8 %** udarcev. Rešitev: majhen enosmerni
      obrnjen V »Zvezdica« pod ustjem (272,5–292,5 × 616–628). Motor: nova zastavica segmenta `passMoving` (žogica, ki leti v
      smeri normale, gre skozi brez potiska — brez nje je V odrival strele navzgor in ubil okna ramp); Alu miza je ne uporablja,
      zlati test f3 nespremenjen.
- [x] Prva verzija (velik V 606, 20 × 24) je zagozdila žogico med konico stene in krakom (razmik 18,6 px < 26) — ujel bot test
      (igre 1800 s, 373 ball searchev). Končni V ima ≥ 26 px.
- [x] Balans: brez SDTM je bila žogica 109 s (prej 69 s) → vodila outlanov 63/502 → **64/501**. Bot 180 iger (test):
      igra 356 s, žogica 93 s, sredina 20 %, outlane 79 %, ball search 0,58. Test »outlane 35–65 %« → »sredina 10–40 %,
      outlane ≤ 85 %« (cilj prompta 23 za sredino je bil 20–40 %). Okno Jelke iz inlana 14 → 30 ms (super jackpot lažji).
- Lestvica ostane `miza:bozic:f3` (fizika motorja se ni spremenila; miza je zdaj nekoliko lažja, stari rezultati ostanejo).
- [x] Lestvica v igri arkadno (obe mizi): stranski panel, začetni zaslon (top 3) in DMD kažejo **najboljše igre**
      (`hub.getTopScores`, isti igralec je lahko večkrat, kot na pravem avtomatu). Okno LESTVICA: zavihki »Najboljše igre«
      (privzeto, z datumom), »Igralci« (najboljša igra vsakega, danes/teden/vseh časov), »Moje igre«, prejšnje verzije, arhiv.
- Preverjeno: `node games/pinball/tests/run-node.mjs` 180/180, `node tests/run-node.mjs` 324/324, brskalnik offline (namizje,
  mapa tudi 375×812), konzola brez napak, Alu miza se naloži.

# Hrčkova krogla — pilot Kenney Nature Kit (2. 12. 2026)

- [x] 12 modelov GLB (CC0, ~93 kB) v `games/krogla/models/nature/`, `render/models.js`, zasaditve na otokih vrta; `CREDITS.md`
- [x] Ni na Nizki; če kateri model manjka, ostanejo goli otoki (preizkušeno)
- Meritve (klici risanja brez → z modeli): Visoka 43 → 46 (v pavzi), Ultra 115 → 124; FPS Ultra 32 → 30,4
- Testi: 324/324
- Ni bilo preverjeno: pravi telefon, vožnja na telefonu v emulaciji, potek igre v Rušilcu in Frnikolah (le menija oz. izbira), celotna vožnja po progah, zrcaljene proge
- Odločitev: modele obdržimo in jih razširimo na druge lokacije (prompt 20)

# Hrčkova krogla — okolica prog (prompt 20, 2. 12. 2026)

## Načrt
- [x] `render/props.js`: nabor za 11 lokacij in splošen nabor `other` za neznane; predmeti ob robu, nosilci, predmeti v daljavi, tla, kulise
- [x] Modeli Kenney (CC0): Nature, Food, Factory, Holiday, Castle, Survival — po en GLB (40–63 kB) na paket, `tools/krogla-models.mjs`
- [x] Nastavitev »Okolica proge: polna / zmanjšana / izklopljena« (Krogla; velja tudi v Rušilcu in Frnikolah), 🌳 v urejevalniku
- [x] Nizka: brez GLB, vse s kodo; umirjene animacije pri `prefers-reduced-motion`; FADE
- [x] Meritve, testi, dokumentacija, `CREDITS.md`

## Dnevnik
- Seme je `levelHash(L)`; predmeti spoštujejo polje zasedenosti in višinsko polje okoli proge, zato ne stojijo na poti in ne segajo pred kamero.
- Pri progah 07 in 26 (proga pod progo) so robni predmeti zakrivali spodnjo pot → nad nižjo progo se robni predmeti in nosilci izpustijo.
- Arena, neon in inferno so bili presvetli → umirjeni.
- Vse barve so v ogliščih, en skupni material; 12 starih posameznih modelov vrta je nadomestil `nature.glb`.

## Meritve (klici risanja)
- **Nizka** (375×812, vseh 28 prog): povsod +4 klici, največ +12,5 % (32 → 36); čas na sličico 0,55–1,04 ms. Naključna proga z vsemi ovirami 42 → 46 (0,97 → 0,99 ms).
- **Ultra**, izklopljena → polna: 01 141 → 171, 06 127 → 154, 07 246 → 273, 10 290 → 311; naključna z vsemi ovirami 144 → 174 (2,16 → 2,18 ms).
- FPS na računalniku okoli 245 pred in po (omejen z zaslonom). Trikotniki na Ultra do +39 % (največje naključne proge: 1,0 → 1,4 M), na Nizki do +10 %.
- Gradnja okolice na največji naključni progi (do 110×124 celic) pod 30 ms; pomnilnik po 3× vseh 28 progah stabilen.

## Preverjeno
- 324/324 (node) in 324/324 (`tests.html`). Autopilot: proge 01–28 pridejo do cilja s časi, enakimi zapisanim v progah.
- Zakrivanje: žarki od kamere do poti na vseh 28 progah, zrcaljenih in 2 naključnih — 0 zadetkov.
- Manjkajoči GLB, menjava proge med nalaganjem, neznana lokacija, nastavitev v meniju (375 px), umirjeno gibanje (ročno vklopljeno), urejevalnik.
- Rušilec: 9 aren, vadba z boti; Frnikole: 3 proge.

## Ni bilo preverjeno
- Pravi telefon (slika, FPS, gretje); ročna vožnja po vseh progah; vožnja po zrcaljeni progi (preverjeno le zakrivanje).
- Sistemska nastavitev `prefers-reduced-motion`; cela izrisana dirka v Frnikolah (hitri način večino sličic preskoči).
- Klici na Srednji in Visoki niso izmerjeni pred/po (pregledana je slika).

## Popravek: bliskanje zaslona (2. 12. 2026)
- Vzrok: modeli Kenney in nekaj kosov s kodo so imeli trikotnike s ploščino 0 → normala 0 → NaN v senčilniku → bloom ga razmaže čez zaslon.
- Popravek: `flatNormals` (`render/models.js`) take trikotnike odstrani. Ultra, vseh 28 prog: 0 ničelnih normal, 0 skokov svetlosti (prej do 200/255 na progi 01).
- Testi: 324/324.

# Kazino (prompt 46, 2. 12. 2026)

## Načrt
- [x] `supabase/games/kazino.sql`: denarnice, avtomati, stanje funkcij, dnevnik, motor v plpgsql, RPC `kazino_state` in `kazino_spin`; pognano (migracije `kazino_*`)
- [x] Motor JS z vtičniki (`freeSpins`, `stickyWilds`, `expandingWild`), avtomat »Zlatorogov zaklad«, `tools/kazino-sql.mjs`
- [x] Enakost JS = SQL: 197 primerov, md5 se ujema (`tools/kazino-golden.mjs`, `tests/kazino-golden.json`); ločeno preverjena še zgornja meja
- [x] Predsoba, izris, zvok (Kenney + sinteza), samodejno vrtenje, Hitro, brezplačni vrtljaji, stopnje dobitkov, pravila
- [x] Brez offline načina (`online: true` v `games.json`), dokumentirano v `CLAUDE.md` in `shared/README.md`
- [x] Testi, simulacija, `games/kazino/README.md`

## Dnevnik
- **RTP 95,5 %** (20 mio. vrtljajev): linije 58,3, rogovi 1,6, brezplačni 35,6. Dobitek 1/3,77, brezplačni 1/152, povprečno 54×.
- Prva uglasitev je imela RTP 495 % (lepljivi razširjeni wildi × množitelj): brezplačni vrtljaji imajo zato svoje, daljše trakove.
- Zneski motorja so v desetinah vložka (brez ulomkov). Seme je 32-bitno, iz `gen_random_bytes`.
- Zgornja meja funkcije 5.000 × vložek (omeji varianco in velikost števil).
- Najdeno pri preizkusu: `stats = kazino_spin.stats` v `update` ni veljavno (spremenljivka → `nstats`).
- Ekonomija: žetoni → kovanci ne obstaja. `reportGame` enkrat na 25 plačanih vrtljajev.
- Samodejne naloge »Odigraj igro …« in adventni test izpuščajo igre z `online: true`.

## Preverjeno
- SQL z lažno prijavo v razveljavljeni transakciji: dnevni dvig (5 → 1.000), neveljavni vložki (11, −10, null), neznan avtomat, drug vložek med
  brezplačnimi, brez žetonov, prehitro, dnevna meja, pisanje v vse `kazino_*` tabele, klic notranjih funkcij, anon — vse zavrnjeno; konec funkcije izplača prav.
- Prava povezava iz brskalnika: RPC-ja vrneta `no_profile`, `update` na `kazino_wallets` zavrnjen (42501).
- Vmesnik (375×812 in namizje) z **nadomestnim strežnikom v brskalniku** (isti motor JS): vrtenje, razširitev, Mega dobitek, brezplačni do konca,
  nadaljevanje sredi funkcije z lepljivim kolutom, samodejno vrtenje (25; ustavi se ob velikem dobitku), premalo žetonov, izpad povezave, preslednica.
- `?offline=1`: sporočilo v kazinu in na kartici, brez napak. Testi 339/339 (node in `tests.html`).
- Advisors: security le že znano »Anonymous Access Policies«, performance le »unused index« (nove tabele).

## Ni bilo preverjeno
- **Igranje v brskalniku s pravim profilom na Supabaseu** (dnevni dvig, vrtljaji in osvežitev strani sredi brezplačnih): v podoknu ni profila,
  novega na produkciji nisem ustvaril brez dovoljenja.
- Zvok na sluh, `prefers-reduced-motion`, pravi telefon, avtomati z drugo velikostjo mreže v izrisu (motor preverjen s 6×5).

# Kazino: bonus, jackpot, lestvica (prompt 47, 2. 12. 2026)

## Narejeno
- [x] Vtičnika `pickBonus` in `jackpot` (JS + plpgsql), `revealStone`; avtomat v2; migraciji `kazino_bonus_jackpot` in `kazino_zlatorog_v2` pognani
- [x] Tabeli `kazino_jackpot`, `kazino_jackpot_wins` (realtime); RPC `kazino_bonus_reveal`, `kazino_jackpot`, `kazino_leaderboard`; tedenska statistika
- [x] Vmesnik: zaslon bonusa, števec bazena, zadnji jackpot, obvestilo, lestvica, 5 novih dosežkov, 2 nalogi, zvoka `pick` in `jackpot` (Kenney)
- [x] Testi 342/342, golden 205 primerov (md5 JS = SQL), simulacija

## Dnevnik
- **RTP 95,4 %** (40 mio.): linije 54,5, rogovi 1,6, brezplačni 35,5, bonus 2,7, jackpot 1,1. Bonus 1/199.
- Skrinje so podaljšale trakove 1, 3 in 5 na 35. Razlika je nadomeščena s krajšima trakovoma 2 in 4 (30), tako da je wild tam pogostejši.
- Bonusa v brezplačnih vrtljajih ni. Kamen z dodatno izbiro ne porabi izbire (skupaj 4 nagrade).
- Obvestilo: `postgres_changes` na tabeli zmagovalcev (ne na bazenu, ki se spremeni ob vsakem vrtljaju).

## Preverjeno
- Golden md5 na Supabaseu; pravice (klient na tabelah le SELECT, notranje funkcije zaprte, anon nič); `kazino_stats` in `kazino_public_state` z branjem.
- Brez profila iz brskalnika: `kazino_bonus_reveal` → `no_profile`, `update` / `insert` na `kazino_jackpot` / `_wins` → 42501, `kazino_jackpot` in
  `kazino_leaderboard` delujeta, naročnina realtime potrjena.
- Vmesnik 375×812 in namizje z nadomestnim strežnikom: bonus do konca, osvežitev sredi bonusa, izpad povezave, jackpot, obvestilo, lestvica, pravila.
- `?offline=1`, dashboard. Advisors: nič novega razen »unused index« in znanega »Anonymous Access Policies«.

- **Dva prava igralca na Supabaseu (3. 12. 2026: TestKazino1, TestKazino2):** 248 vrtljajev, vsa stanja žetonov se ujemajo; bazen raste pri obeh (2.480 vložka → +24,8);
  pri obeh se je sprožil bonus in izplačal prav, tudi po osvežitvi sredi izbire; lestvica kaže oba.
  Zavrnjeno: vrtljaj med bonusom, dvojno in hkratno razkritje, napačen kamen, razkritje brez bonusa, pisanje v bazen, zmagovalce, denarnico in stanje.

## Ni bilo preverjeno
- **Jackpot na strežniku:** izplačilo, dva hkratna zadetka in prihod obvestila drugemu igralcu (zadetek je preredek, vsiliti ga na produkciji ni bilo dovoljeno).
- Brezplačni vrtljaji na strežniku z v2 (v 248 vrtljajih se niso sprožili; motor je potrjen z golden testom).
- Zvok na sluh, pravi telefon.

# Kazino in trgovina: menjava, predmeti za žetone (prompt 48, 3. 12. 2026)

Stanje: **končano**; baza posodobljena 3. 12. 2026 (migracija `kazino_exchange_shop_currency`).

## Narejeno
- [x] `kazino.sql`: `kazino_exchange` (20 🪙 → 1.000 🎰, 3-krat na dan), `kazino_ledger`, `private.kazino_spend`, `exchange` v `kazino_state`
- [x] `schema.sql`: `shop_items.currency`, `buy_item` za žetone, dnevna ponudba brez žetonskih predmetov, 6 predmetov
- [x] Trgovina: zavihek »Kazino«, žetoni v glavi, cene v 🎰; kazino: gumb za menjavo s potrditvijo
- [x] Izgled: okvir Zlati rog, naslov High roller (zlat), značka, ozadje, pasica, učinek Dež zlatnikov
- [x] Simulacija cen (`tests/kazino-sim.js`, tabela v `games/kazino/README.md`), testi 346/346 (Node in `tests.html`)
- [x] Baza posodobljena, advisors pregledani

## Dnevnik
- Dnevnik žetonov je ločen (`kazino_ledger`), ker se `kazino_log` po 7 dneh briše in zahteva avtomat ter seme.
- Zaklepanje: vedno najprej denarnica, nato profil. Zato `buy_item` za žetone najprej kliče `kazino_refill`. Obratni vrstni red bi se lahko
  zataknil z vrtljajem (tuji ključ dnevnika zaklene profil).
- Trgovina žetone bere s `kazino_state`, zato se dnevni dvig na 1.000 lahko zgodi že v trgovini (pokaže obvestilo).
- Žetonski predmeti so samo v zavihku »Kazino«, ne pod Okvirji ipd.
- Brez posodobljene baze gumba za menjavo ni (strežnik ne vrne `exchange`), nakup žetonskega predmeta pa vrne »ni na voljo«.

## Preverjeno
- Offline: kovančni nakup in oprema, žetonski predmeti vidni in onemogočeni, kazino pokaže sporočilo, konzola brez napak.
- Z nadomestnim strežnikom v brskalniku: menjava 3-krat, četrta onemogočena; nakup za žetone ne spremeni kovancev; oprema se vidi v glavi,
  trgovini in na dashboardu. 375×812 in namizje (podokno 800 px).
- **Baza na Supabaseu** (začasen igralec v transakciji, ki se je razveljavila): 3 menjave uspejo, 4. vrne `exchange_limit`; nakup brez dovolj žetonov
  `not_enough_chips`, nakup uspe, ponovni `owned`, oprema uspe, neposeden predmet `not_owned`, `unlock_item` `not_free`; kovančni nakup uspe;
  oba dnevnika pravilna. Pisanje v denarnico, `shop_items`, kovance, `kazino_ledger`, `inventory`, klic `kazino_spend` in anon: zavrnjeno.
- Dnevna ponudba JS = SQL (3 dnevi), 365 dni brez žetonskih predmetov.
- Advisors: novo samo »unused index« in znano »Anonymous Access Policies« za `kazino_ledger`.

## Ni bilo preverjeno
- Klik skozi stran s pravim prijavljenim igralcem na Supabaseu (testnih igralcev ni več); sočasni klici.
- `prefers-reduced-motion`, pravi telefon, učinek na koncu prave igre.

# Motorist (games/motorist/)

Prompt: `prompts/32-motorist.md`. Stanje: **1. del končan** (3. 12. 2026).

## Načrt

- [x] Fizika na Plancku 1.5.1 (motor, vzmeti, voznik, ragdoll), drsniki `?debug=1`, proga Poligon
- [x] 10 prog v 2 sklopih, 6 tem, validator, orodje z botom, medalje
- [x] 2,5D izris (nebo, teksture, post-processing in kakovost iz Krogle), okras Kenney, zvok
- [x] Meni, HUD, pavza, dotik, igralni plošček, namigi, nastavitve
- [x] Ghosti, lestvice prog in sklopov, dosežki, XP, naloge, napredek online
- [x] `supabase/games/motorist.sql` pognan (migracija `motorist`), advisors brez novih vrst opozoril
- [x] Testi: 355/355 v Node in v `tests.html`

## Uglašene vrednosti (config.js)

gravitacija 13, motor 330 Nm, največ 17 m/s, zavori 420/300 Nm, vzmeti 8/7,5 Hz, dušenje 0,75/0,8, trenje gum 1,35, nagib v zraku 330 Nm
(največ 5,2 rad/s), nagib na tleh 400 Nm, dušenje nagibanja 40, odriv 3,6 m/s, voznik 36 kg, motor 62 kg, 120 korakov/s.

Meritve: na ravnem stoji; kratek nagib nazaj ga ne prevrne; samo plin ne dvigne kolesa; plin + nazaj 26° po 0,5 s, prevrne po 0,9 s;
zavora drži na 15°; klanec 25° gre s plinom, 35° le z nagibom naprej, 42° ne gre. Naključni poskusi čez stopnico: 0,5 m 55 %,
1 m 21 %, 1,5 m 5 %. Vožnja po zadnjem kolesu: preprost krmilnik zdrži več kot 20 s, torej je dosežek 5 s mogoč.

## Preverjene proge (bot, brez napake; `node tools/motorist-tracks.mjs --check`)

| Proga | Tema | Bot | Zlato |
|---|---|---|---|
| 01-kamnolom | kamnolom | 26,53 s | 31,90 s |
| 02-hlodi | gozd | 28,52 s | 34,30 s |
| 03-gradbisce | gradbisce | 25,19 s | 30,30 s |
| 04-zamrznjeno | zima | 27,36 s | 32,90 s |
| 05-tovarna | tovarna | 35,19 s | 42,30 s |
| 06-stara-skala | kamnolom | 32,23 s | 38,70 s |
| 07-viharni-gozd | gozd | 34,90 s | 41,90 s |
| 08-visoka-gradnja | gradbisce | 49,82 s | 59,80 s |
| 09-ledeni-greben | zima | 29,02 s | 34,90 s |
| 10-neonska-noc | neon | 39,41 s | 47,30 s |

## Dnevnik

- **Ponovljivost.** Posnetek vnosov proge se v brskalniku ne ponovi vedno (Node in brskalnik sinus zaokrožita malo drugače; 4 od 10 prog
  se v preizkusu niso prevozile). Zato ghost hrani položaje, natančno ponovitev vožnje pa preverja samo Node (`ctx.motoristExact`).
- **Adventni koledar.** Obstoječ test zahteva, da je vsaka aktivna igra v koledarju 1–3×. Okence **22. 12.** je zato zdaj »Osvoji zlato
  medaljo v Motoristu« (prej tretja naloga Reakcije). Kovanci (45) in SQL so enaki.
- **Naloge** veljajo od 4. 12. (dnevne) in 7. 12. (tedenska), da se naloge tekočega dne in tedna ne spremenijo.
- **Padec = nov svet.** Ob vrnitvi na kontrolno točko se svet zgradi znova; dvigala tečejo po času proge.
- **Razlika na kontrolni točki** primerja čas vožnje brez kazni.
- `tools/krogla-models.mjs` zna pakirati tudi modele za Motorista (`--game=motorist`); izhod za Kroglo je nespremenjen.
- Preverjeno v brskalniku (`?offline=1`): Poligon z drsniki; proge 05 in 06 do cilja; padec, vrnitev, R, od začetka, pavza, rekord, ghost;
  posnetki vseh 10 prog; telefon 375×812 in 812×375; dva prsta hkrati (simulirana dotika); Krogla in dashboard brez napak v konzoli.

## Ni bilo narejeno

- Dnevna proga, urejevalnik in sklopa 3–4 (prompt 33), dirka v živo in trgovina (prompt 34). Oznaka `daily` pride s promptom 33.

## Ni bilo preverjeno

- Igranje s prsti na pravem telefonu, nagibanje telefona, igralni plošček in zvok na uho.
- Pravi človeški časi: meje medalj izhajajo iz bota.
- Shranjevanje ghosta s pravim profilom na strežniku (v produkciji nismo ustvarjali testnih profilov).
- Število sličic na šibkem telefonu.

# Motorist — urejevalnik in skupnostne proge

Prompt: `prompts/33-motorist-urejevalnik.md`. Stanje: **2. del končan** (3. 12. 2026).

## Načrt

- [x] Urejevalnik (`games/motorist/editor.html`): teren, objekti, površine, oznake, razveljavi/uveljavi, osnutki, izvoz/uvoz, povezava
- [x] Preizkusna vožnja nad urejevalnikom (od starta ali kontrolne točke); objava šele po vožnji do cilja
- [x] Proge skupnosti: seznam, filtri, všečki, lestvica, ghosti, proga tedna
- [x] Dnevna proga: 90 preverjenih semen, prvi poskus šteje, nato trening, niz dni
- [x] Sklopa 3 »Težke« in 4 »Ekstremne« (proge 11–20)
- [x] 5 dosežkov, 3 naloge, oznaka `daily`
- [x] SQL pognan (migracija `motorist_skupnost`), advisors brez novih vrst opozoril
- [x] Testi: 364/364 v Node; `tests.html` brez neuspelih

## Nove proge (bot, brez napake)

| Proga | Bot | Zlato |
|---|---|---|
| 11-kamnite-stopnice | 39,54 s | 47,5 s |
| 12-trhle-brvi | 45,56 s | 54,7 s |
| 13-pod-zerjavi | 82,63 s | 99,2 s |
| 14-smodnisnica | 42,33 s | 50,8 s |
| 15-ledeni-slap | 39,67 s | 47,7 s |
| 16-strehe-mesta | 44,37 s | 53,3 s |
| 17-valjarna | 63,04 s | 75,7 s |
| 18-severna-stena | 42,11 s | 50,6 s |
| 19-pod-previsi | 38,71 s | 46,5 s |
| 20-zadnja-gugalnica | 43,80 s | 52,6 s |

## Dnevnik

- **Stare proge so nespremenjene.** Orodje že zgrajenih prog ne računa znova (samo z `--rebuild`).
- **Imena v bazi.** Prompt predlaga `motorist_custom_tracks`/`motorist_publish_track`; uporabili smo `motorist_custom_levels`/
  `motorist_publish_level`, ker skupni API (`hub.publishLevel`, `listLevels` …) sestavi ime iz id-ja igre.
- **Dnevna proga.** Vsako seme je bot prevozil v običajni in v malo slabši fiziki (motor −6 %, oprijem −5 %, teža +3 %).
  Vsota proge v `daily.json` preveri, da je proga pri vseh enaka; sicer velja uradna proga.
- **Proga tedna.** Izbere jo strežnik med progami, objavljenimi pred ponedeljkom, z vsaj 3 igralci. Če je ni, velja uradna proga
  iz sklopov 2–4. Izbrane proge avtor ta teden ne more izbrisati.
- **Ghosti.** Tuji ključ `motorist_ghosts.level` je odstranjen, ker zdaj velja tudi `custom:<uuid>`. Veljavnost preveri RPC.
- **XP.** Proge skupnosti imajo skupno dnevno mejo. Lastne in deljene proge ne dajo XP in kovancev.
- **Popravek 1. dela:** `giveXp` je dan računal narobe (regularni izraz); zdaj uporablja `hub.dailySeed`.
- **Preverjeno v brskalniku (`?offline=1`, 1280×800):** nova proga (objekt, premik točke, led, razveljavi), vožnja do cilja (8,34 s),
  povezava pri drugem igralcu, objava, vožnja iz seznama skupnosti, všeček, lestvica; dnevna proga do cilja in preklop na trening;
  proga 11 do cilja (42,47 s, 0 napak). Telefon 375×812: meni, seznam skupnosti, urejevalnik, preizkusna vožnja.
- **Kako je vozil bot.** Dnevno progo je vozil posnetek iz Node, zadnji del pa tipke. Progo 11 je vozil bot, izračunan v brskalniku;
  slike smo sprožali ročno, ker se igra v skritem oknu ustavi.
- **Baza preizkušena v razveljavljeni transakciji:** objava, lastni všeček (zavrnjen), dvojni všeček in igranje, ghost, prehiter čas,
  proga tedna, brisanje z ghosti.

- **Vzvratna vožnja** (dodano na željo, 3. 12. 2026): glej README, razdelek Fizika. Vsi posnetki prog dajo enake čase.

## Ni bilo narejeno

- Proga, ki jo je mogoče prevoziti samo s saltom: fizika vedno dopušča še drugo pot.
- Osnutki ostanejo v brskalniku (tako zahteva prompt) in so skupni vsem igralcem na napravi.

## Ni bilo preverjeno

- Risanje s prsti na pravem telefonu (vlečenje, povečava z dvema prstoma).
- Objava in všečki s pravima profiloma prek igre (v produkciji nismo ustvarjali testnih prog).
- Človeški časi na progah 11–20 in dnevnih progah. Proge 12–20 v brskalniku niso bile prevožene do cilja (bot jih prevozi v Node).
- Proga tedna do cilja v brskalniku in dosežek za zmagovalca tedna.

# Motorist — dirka v živo, sezona, trgovina

Prompt: `prompts/34-motorist-dirka.md` (3. del). Stanje: **končano** (14. 12. 2026).

## Načrt

- [x] Dirka v živo do 10 igralcev (`live.js`, `race.js`, `net.js`): lobby, izbira proge (uradna, naključna uradna, dnevna, tedna, skupnosti), serija 3 prog
- [x] Host: odštevanje po skupni uri, vrstni red, meja napak, čas po prvem, pošteni pregledi, stanje vsako sekundo
- [x] Prenos hosta iz posnetka, ponovna povezava na zadnjo kontrolno točko, pridružitev med dirko kot gledalec
- [x] TV pogled (`?tv=1` ali vloga v lobbyju), kamera vodilni / skupina / izbrani; bot iz ghosta rekorderja
- [x] Nagrade: `reportGame` enkrat, XP 15 + 25, 4 dosežki; poenostavljeni tekmeci na telefonu
- [x] Sezona (`season.js`, zaslon »Sezona«): koledar postaj, rezultati v `game_scores`, točke, prvak, dosežek `prvak-sezone`
- [x] Trgovina: 27 predmetov v režah `bike`, `helmet`, `suit`, `trail` + naslov »Prvak Motorista«; vidno sam, na ghostih in v dirki
- [x] SQL kataloga (`node tools/shop-sql.mjs --write`), pognan kot migracija `motorist_shop_items`; advisors brez novih opozoril
- [x] Testi `tests/motorist6.js` (52 testov Motorista v skupnem zagonu): vrstni red, serija, izenačenja, pošteni pregledi,
      protokol in interpolacija, obnova hosta, koledar in točke sezone, katalog = SQL
- [x] `node tests/run-node.mjs` 581/581, `tests.html` 581/581, simulacija ekonomije zelena

## Dnevnik

- **Vrstni red** = čas + 5 s na napako, kot v igri za enega. Izenačenje: manj napak, nato kdo je host prej sprejel v cilju.
- **Sezona brez lastne tabele:** hub že hrani najboljši rezultat igralca za vsako seme (`season:<mesec>:<postaja>`),
  koledar pa se izračuna iz meseca. Postaje so iz sklopov 1–2, da jih lahko vozijo tudi novi igralci.
- **Ura sobe** = ura prvega hosta; odjemalci jo dobijo z `mping`/`mpong` (najmanjši RTT), novi host obdrži svoj zamik.
- **Paketi položajev** so odvisni od števila igralcev (1/2/3 vzorci na sporočilo), da 10 igralcev ostane pod ~70 sporočil/s.
- **Brez ponovnega igranja vnosov:** Planck se med JS pogoni razlikuje (glej README Motorista), zato host preverja samo
  čas proti zlatemu, kontrolne točke in vrstni red točk.
- **Meja napak:** »največ N« pomeni N dovoljenih, N + 1 je DNF.
- DNF v seriji dobi 0 točk. Kdor se pridruži sredi serije, vozi od naslednje proge.
- **Preverjeno v brskalniku** (`?offline=1`, 3 zavihki): soba prek kode in prek `?room=`, dirka do cilja z rezultati in XP
  v obeh zavihkih, serija treh prog do konca, odhod hosta sredi dirke (prevzel drugi, odsotni »odšel«), osvežitev
  voznika sredi dirke (nazaj na kontrolno točko z istim časom), TV zavihek, pridružitev s kodo med dirko.
  Trgovina offline: nakup in oprema Neonskega motorja in čelade Plamen; vidno na lastnem motorju, na lastnem ghostu
  in pri drugem igralcu v dirki. Telefon 375×812: lobby in dirka; namizje 1280×800.
- **Zavihki v ozadju:** brskalnik upočasni časovnike, zato host v skritem zavihku osvežuje stanje počasneje
  (pri testu je moral biti host v ospredju). Na pravih napravah je host v ospredju.

## Ni bilo narejeno

- Naključno generirana proga (generator) kot proga dirke — host izbere naključno **uradno** progo.
- Ponovna simulacija vnosov za preverjanje cilja (glej dnevnik).

## Ni bilo preverjeno

- Dirka na Supabase z več pravimi napravami (samo offline zavihki), omejitve hitrosti kanala z 10 igralci.
- Dirka s 4+ igralci in poenostavljeni tekmeci na pravem telefonu.
- Proga skupnosti v dirki (v offline načinu ni objavljenih prog).
- Konec sezone in prvak (prvi mesec je december 2026); dosežka `foto-finis` in `polna-soba` v živo.
- Človeško vozenje dirke do cilja (v testu je vozil bot iz posnetka proge).

# Pot v svetišče (games/svetisce/)

Prompt: `prompts/56-svetisce.md`. Stanje: **1. del končan** (4. 12. 2026). Nadaljevanje: prompt 57 (dvoboj, ghosti, nove preizkušnje).

## Načrt

- [x] Logika ločena od izrisa: 7 preizkušenj (`trials/<id>.js` + `.draw.js`), skupni junak, tek s krogi in življenji (`run.js`)
- [x] Deterministična simulacija 60 Hz, posnetki vnosov RLE (< 10 kB), `?replay=zadnji|dnevni|<koda>`, `?demo=1`
- [x] Bot (iskanje z makro koraki) in test rešljivosti: 200 semen × krogi 1–3 × 7 preizkušenj
- [x] 320×200, celoštevilsko povečanje, 16 barv, sprite-i in pisava 8×8 v kodi, CRT in nalaganje s kasete (izklopljivo)
- [x] SID zvok (pulzni valovi, šum) in 5 lastnih melodij, gumb za utišanje
- [x] Pustolovščina, dnevni pohod (prvi poskus šteje), vadba; lestvici, dosežki, XP, dogodki, naloge, adventni dan 12
- [x] Napredek online (`cloud.js` → `cloudSync`, slot `napredek`), lokalno le zvok/CRT/lik
- [x] `?debug=1`: preizkušnja, krog, hitrost igre, nesmrtnost, hitboxi, bot, drsniki za `balance.js`
- [x] Testi: 380/380 v Node in v `tests.html` (svetišče 14)

## Rešljivost (bot, 200 semen)

Vse preizkušnje v krogih 1–3 100 %, razen Stopnice mask v 3. krogu: 196/200 (98 %). Bot je odigral pustolovščino do 10. kroga.
Hitrosti: 1,00 / 1,18 / 1,36 / 1,54 / 1,70 (meja). Opozorilo 0,43 s v 1. krogu, nikoli pod 0,22 s.

## Dnevnik

- **Kladivo v hodniku** niha v globino (proti gledalcu), ne levo–desno. Nizko je le na sredini zamaha, zato ga preskočiš ali
  počakaš. Ravninsko nihanje v 2D ni bilo pošteno rešljivo.
- **Reka**: ribe so sprva ciljale junaka, zato čakanje na kamnu ni bilo mogoče (0 % rešljivo). Zdaj skačejo le iz vrzeli med kamni,
  sosednja kamna pa nikoli nista hkrati pod vodo.
- **Stopnice**: niše so na vsaki drugi stopnici. Veliki kamni so počasnejši (√hitrost) in imajo večji razmik.
  V niši te počep zaščiti pred vsemi kamni.
- **Dosežek most-hitro** je pod 12 s (`BRIDGE_FAST`), ker je most dolg 452 px.
- **Dnevni pohod**: poskus se označi že ob začetku (ne moreš ga prekiniti in ponoviti). Ponovitve in vadba ne kličejo `reportGame`.
- **Izenačenje na lestvici** po času je zajeto s časovnim bonusom (hitrejši ima več točk).
- **Vnos**: pritisk, krajši od sličice, se zapomni do naslednjega koraka (prej se je izgubil).
- **Skrit zavihek** ustavi igro in odpre meni Pavza z »Nadaljuj«.
- **Adventni koledar**: 12. dan je zdaj »V Poti v svetišče opravi 10 preizkušenj« (prej 3. izziv Zaporedja). Test zahteva vsako
  živo igro 1–3-krat; spremenjen je dan v prihodnosti.

## Preverjeno v brskalniku (`?offline=1`)

Namizje 1024×768 (povečava ×3) in telefon 375×812 (×1, gumbi spodaj). Meni, vseh 7 preizkušenj (bot, vrata v 3. krogu),
konec igre po 3 napakah z rezultati in XP, dnevni pohod (prvi poskus, drugi kot vadba), vadba (zaklenjene preizkušnje 🔒),
`?replay=zadnji`, `?replay=dnevni`, tipkovnica, dashboard. Konzola brez napak.

## Ni bilo preverjeno

- Pravi telefon na dotik (gumbi so preverjeni le v emulaciji) in ležeča postavitev.
- Ročno igranje vseh preizkušenj s tipkami do konca (preigral jih je bot v brskalniku in v Node) in prehod v 2. krog v brskalniku.
- Zvok na sluh (WebAudio teče brez napak, glasbe nismo poslušali).
- Supabase način (lestvici, `game_saves`) z dvema pravima profiloma.
- Kenney zvoki niso uporabljeni (zip ni bil na voljo), vse je sintetizirano.

# Letalska patrulja (games/patrulja/)

Prompt: `prompts/58-patrulja.md`. Stanje: **1. del končan** (5. 12. 2026, commit `aa3c06c`). 2. del (prompt 59) spodaj.

## Načrt

- [x] Retro moduli Svetišča premaknjeni v `shared/retro/` (`palette`, `font`, `gfx`, `crt` + nov `sid.js` z jedrom sintetizatorja);
      Svetišče uvaža od tam, njegovi testi in zvok delujejo
- [x] Deterministična simulacija 60 Hz (`sim.js`), RNG v stanju, bazeni objektov, vnos kot bitna maska
- [x] Poti iz Bezierjevih krivulj z dolžino loka, 17 vzorcev valov, 6 vrst sovražnikov, opozorila za prihode od strani/zadaj
- [x] Salto (nedotakljivost), nadgradnje iz označenih formacij (2× strel → spremljevalca → pahljača), izguba po stopnjah
- [x] 8 nivojev, mini-šef Kragulj, šefa Velikan (4.) in Leteča trdnjava (8.) s časovno omejitvijo, pristanek na nosilki s seštevanjem
- [x] Kampanja, Nadaljuj od nivoja N, dnevni nivo (prvi poskus šteje, označen v `hub.writeSave`), vadba (neskončni salti)
- [x] 160×224 s celoštevilskim povečanjem, plošča desno (namizje) ali trak zgoraj (telefon), relativno vlečenje in gumb SALTO
- [x] SID zvok (5 melodij, učinki), CRT, nalaganje s kasete, utišanje
- [x] Posnetki vnosov RLE (`?replay=zadnji|dnevni|<koda>`), `?demo=1`, `?debug=1` (drsniki, »Na šefa«, nesmrtnost, hitboxi, poti)
- [x] Napredek online (`cloud.js` → `cloudSync`, slot `napredek`)
- [x] 9 dosežkov, XP, `reportGame`, dogodki, 4 naloge, adventni dan 13
- [x] Testi: 393/393 v Node (`patruljaSeeds: 200`) in v `tests.html` (patrulja 14)

## Težavnost (200 semen)

- Bot z izogibanjem: 1. nivo 200/200, dnevni 50/50. Nesmrtni bot z osnovnim strelom premaga oba šefa v omejitvi.
- Bot brez izogibanja (povprečno zadetkov): 1: 0,7 · 2: 1,9 · 3: 2,1 · 4: 7,2 · 5: 4,9 · 6: 7,1 · 7: 4,5 · 8: 4,2.
- Sovražni ogenj ≈ 0,5–1,5 krogle/s, meja gostote 4–11/s po težavnosti.

## Dnevnik

- **Sovražniki skoraj niso streljali**: intervali so bili predolgi in prvi strel prepozen. Zdaj prvi strel `range(12, every·0,6)·fireMul`,
  `fireMul = max(0,4, 1 − 0,085·(diff − 1))`.
- **Šefa sta bila prešibka** (padla v nekaj sekundah) — HP dvignjen, omejitev 75 s / 100 s ostaja dosegljiva z osnovnim strelom.
- **Pristanek** ne začne, dokler je Kragulj živ (sicer je nivo »končal« sredi mini-šefa).
- **Plošča na namizju** je bila nižja od polja (okvir platna) — zdaj je v lastnem ovoju `.pt-side`. Napis »SESTRELI« ni šel v ploščo →
  »TARČE«; v seštevanju »DELEŽ x %«.
- **Izenačenja na dnevni lestvici**: vse točke so večkratniki 50, zato je delež zakodiran v spodnjih dveh mestih (`+ min(49, pct/2,05)`),
  prikaz jih odreže.
- **Posnetek prekinjenega teka** se ni končal (vnos je pošel, igra pa ne) — `engine.js` po koncu vnosov konča po 90 sličicah.
- **Naloga »500 sestrelov«** ni šla skozi shemo (`target` ≤ 100) — tedenska naloga je zdaj »Preleti 12 nivojev« (`patrulja:landed`).
- **Adventni koledar**: 13. dan je zdaj »V Letalski patrulji na enem nivoju sestreli vsaj 75 %« (prej 2. izziv Reakcije); test zahteva
  vsako živo igro 1–3-krat, spremenjen je dan v prihodnosti, kovanci ostanejo.
- Šefa sta izrisana v skupnem `bosses/draw.js`, Kragulj je sovražnik z načinom `kragulj` (ne ločen šef).

## Preverjeno v brskalniku (`?offline=1`)

Namizje (povečava ×3, plošča desno) in telefon 375×812 (trak HUD, polje 320 px, gumb SALTO, relativno vlečenje: strel le med vlečenjem).
Meni, kampanja, nivo 5 (ladje), Velikan in Trdnjava (prek `?debug=1`), pristanek s seštevanjem, dnevni nivo (prvi poskus šteje,
drugi kot vadba), Nadaljuj od nivoja 2 s prekinitvijo in rezultati, vadba, `?demo=1`, `?replay=zadnji` (»ujema se ✓«).
Konzola brez napak v igri, na dashboardu in v Poti v svetišče (tek z zvokom po premiku modulov). `tests.html` 393/393.

## Ni bilo preverjeno

- Celotna kampanja ročno do konca 8. nivoja (preigral jo je nesmrtni bot v Node); ročno je odigranih le nekaj nivojev.
- Pravi telefon na dotik in igralni plošček (dotik le v emulaciji, plošček nič); ležeča postavitev telefona.
- Zvok na sluh (WebAudio teče brez napak).
- Supabase način (lestvice dnevni/kampanja/nivoji, `game_saves`, naloge) z dvema pravima profiloma.
- Pristanek in seštevanje na telefonu po spremembi besedila (namizje preverjeno).

# Letalska patrulja — 2. del (co-op, dvoboj, tekma, nivoji 9–16)

Prompt: `prompts/59-patrulja-coop.md`. Stanje: **končano** (5. 12. 2026). Supabase: shop_items še nima predmetov `patrulja-*` (preverjeno), zato je treba pognati schema.sql.

## Načrt

- [x] Nivoji 9–16 (Ledeno morje, Nočna patrulja, Kanjon otokov, Konvoj, Viharni pas, Zračna luka, Nad oblaki, finale), 7 novih
      sovražnikov (albatros, mina, reflektor, oklepnica, balon, ploščad, jastreb), nevarnosti (stene, veter, strele z opozorilom)
- [x] Šef **Morski orel** (12.) in **finale** v 3 fazah (16.), zaključna sekvenca s statistiko, **2. krog** (`ROUND` v `balance.js`)
- [x] Lestvici `kampanja` (16 nivojev) in nova `najdlje` (krog + nivo); dnevni generator od 7. 12. 2026 z novimi valovi in Orlom
- [x] `sim.js` s seznamom letal (`s.ps`), ločena življenja/salti/točke, značka rešitve, odsotni igralec (`setAway`), `stateHash`
- [x] Co-op host-authoritative (`net.js`: posnetki 15 Hz, celotno stanje 2 Hz, paketni vnosi, `InputQueue`, `Predictor`;
      `coop.js`: host kljuke in gostova zanka; `mp.js`: lobby, prevzem, ponovna povezava, premor za oba)
- [x] Dvoboj (isti seed, rezultat 3 Hz, radar) in Patruljna tekma 3–10 (lestvica v živo, TV pogled `?tv=1`)
- [x] Ghosti: `supabase/games/patrulja.sql` (pognano kot migracija `patrulja_ghosts`), dnevni in kampanja, predvajanje z lestvice
      (×1/×2, »Na šefa«)
- [x] Kozmetika: `GAME_SLOTS.patrulja` (7 letal, 5 sledi, 5 saltov; 3 z dosežkom), `skins.js`, `node tools/shop-sql.mjs --write`
- [x] 6 dosežkov, XP finale/zmaga, dogodki `patrulja:coop|duel-win|race-win|finale`, 2 novi nalogi, `games.json` 1–10 `realtime`
- [x] Testi: 7 novih v `tests/patrulja.js` (Node 400/400, `tests.html` 400/400)

## Dnevnik

- **Co-op: posnetek stanja namesto lockstepa.** `snapOf` je ~450 B (največ ~1 kB) pri 15 Hz, celotno stanje (`packState`: bazeni brez
  neaktivnih elementov) ≤ ~7,5 kB pri 2 Hz — dovolj majhno, zato lockstep ni bil potreben. `stateHash` ignorira neaktivne elemente
  bazenov, da je hash po razpakiranju enak.
- **Zavihek v ozadju:** v vgrajenem brskalniku neaktiven zavihek ne poganja `requestAnimationFrame`, `document.hidden` pa ostane
  `false` → host je zamrznil. Engine (v večigralskem načinu) in gostova zanka imata zdaj varovalo: če rAF ne pride v 200 ms, korak
  sproži časovnik in zanka dohiti zamujeno.
- **Posnetki v:1** iz 1. dela se zavrnejo (16 nivojev in seznam letal spremenita potek), `replay.js VERSION = 2`.
- **Dnevni nivo**: nove vsebine (teme, vali, Orel) šele od 7. 12. 2026 (`V2_FROM`), da današnja lestvica ostane poštena.
- Nivoji 9, 10, 11 in 14 so bili prelahki (bot brez izogibanja < 3 zadetke) — dodani vali.
- »Na šefa« v predvajalniku se ustavi tudi pri Kragulju (dnevni nivo brez pravega šefa).
- Plošča v co-opu: življenja soigralca so bila odrezana na desnem robu → pod ikonami (`P1 3`).

## Preverjeno v brskalniku (`?offline=1`)

- `?debug=1`: Morski orel (»Na šefa«), finale, zaključna sekvenca s statistiko, 2. krog (krog 2, nivo 1).
- **Co-op** v 2 zavihkih: ustvari sobo, pridružitev s kodo in prek `?room=`, gostovi vnosi pridejo do hosta, pogled gosta,
  rešitev (značka R → soigralec se vrne), osvežitev gosta sredi igre (vrne se v svoje letalo), odhod hosta sredi nivoja
  (gost prevzame in igra teče naprej), rezultati pri obeh, »Nazaj v lobby«.
- **Dvoboj** do konca (rezultati, zmagovalec +30 XP), radar in lestvica ob strani med igro.
- **Patruljna tekma** s 3 igralci + host `?tv=1` (velika lestvica, »Vodi: …«), rezultati pri vseh.
- Ghost: dnevni tek (bot) objavljen prek `hub.saveGhost`, klik na vrstico lestvice → predvajanje z videzom igralca, ×2,
  »ujema se ✓«.
- Kozmetika: predmeti v trgovini (zavihek »Za igre«), nakup in opremljanje (Otoška zelena, Iskre), videz in sled v igri.
- Telefon 375×812 (meni, gumbi za večigralsko, lestvica z zavihki, igra, vlečenje s prstom) in namizje; konzola brez napak
  (igra, trgovina, dashboard). `tests.html` 400/400.

## Supabase

- `supabase/games/patrulja.sql` je pognan na projektu `mini-games` (migracija `patrulja_ghosts`); advisors: security brez novih
  težav (le splošno opozorilo o anonimni prijavi, enako kot pri ostalih tabelah ghostov), performance le »unused index« (INFO, nov indeks).
- **Uporabnik mora pognati še:** blok `GAME_ITEMS` iz `supabase/schema.sql` (predmeti `patrulja-*` v `shop_items`), sicer nakup in
  opremljanje letal online ne delujeta (offline delujeta).

## Ni bilo preverjeno

- Co-op prek pravega omrežja (Supabase realtime, zakasnitev ~150 ms) — preizkušeno le v zavihkih istega brskalnika (BroadcastChannel).
- Pravi telefon na dotik v co-opu (vlečenje gosta z napovedjo) in igralni plošček.
- Ročno odigrana kampanja do 16. nivoja in 2. krog (preigrava ga nesmrtni bot v testih; v brskalniku prek `?debug=1`).
- Zvok novih dogodkov na sluh (strele, reflektor, rešitev, zaključna sekvenca).
- Dosežki »Krilni par« in »Zmagovalec tekme« v brskalniku (logika testirana v sim; odklep ob koncu igre ni bil posebej opazovan).
- Ghost kampanje (le pod mejo velikosti; dolgi teki presežejo 10 kB in se ne objavijo).
- Zlata Lastovka, mavrična sled in ognjemet (odklep z dosežkom) v trgovini.

# Motorist — turnirji

Prompt: `prompts/54-motorist-turnirji.md`. Stanje: **končano** (6. 12. 2026, commit `13d47ce`).

## Načrt

- [x] `games/motorist/cups.js` (brez DOM-a): potek, napake po težavnostih, vsota s kaznijo, medalje, odklepi, tedenski izbor, shranjevanje, `validateCups`
- [x] `tracks/cups.json`: 8 pokalov (Začetni, Sprint, Pokal tovarne, Zimski, Velika nagrada, Maraton, Peklenski, Tedenski)
- [x] Vrsta vožnje `cup` v `game.js` (`startRide(track, { kind: 'cup' })`), vmesni zaslon, konec, HUD (proga k/n, Σ, preostale napake)
- [x] Meni: kartica »🏆 Turnirji«, seznam, podrobnosti (vrstni red prog, težavnost, ghost, lestvica)
- [x] Lestvice `pokal:<id>:<težavnost>` in `pokal-teden:<leto>-<teden>`, `hub.reportGame` enkrat na turnir
- [x] XP (10/progo, največ 80 na pokal na dan + enkraten bonus 30–150), 6 dosežkov, 2 nalogi (`motorist:pokal`, od 7. 12.)
- [x] Maraton: »Shrani in nadaljuj kasneje« v `game_saves` (`cloud.js`, pravilo `cupsave:`), nadaljevan = »prekinjeno«
- [x] Odhod sredi proge s potrditvijo; osvežitev strani = odhod (lokalni ključ `cuplive`, `beforeunload`)
- [x] Testi: `tests/motorist3.js` (8 testov), 408/408 v Node in v `tests.html`

## Meritve (bot, vsota `dev` prog brez napake)

Začetni 1:47,6 · Sprint 2:16,6 · Tovarna 3:55,2 · Zimski 2:18,2 · Velika nagrada 5:11,3 · Maraton 6:07,3 · Peklenski 3:52,0 ·
Tedenski (2026-W49: 02, 05, 06, 08) 2:25,8. V vsakem pokalu gredo proge po sklopih navzgor (validator), znotraj sklopa po času bota.

## Dnevnik

- **Izbor prog** iz tabele v promptu, prilagojen podatkom: Pokal tovarne nima proge 17 (sklop 4), da je dostopen že po sklopu 3;
  Zimski ima vse 4 zimske proge, zato potrebuje sklop 4. Sprint vsebuje 09 (sklop 2), zato potrebuje tudi sklop 2.
- **Odklep »bron na 4 progah sklopa 2«** je svoj pogoj (`{ bronze, set }`), ne le »sklop 3 odprt«.
- **Srebro turnirja:** največ 2 napaki na 4 proge (zaokroženo navzgor), časi po istih količnikih kot pri progah.
- **XP proge v turnirju** ne gre prek `giveXp` proge, ampak le turnirski XP (ledger `pokal:<id>` v istem dnevnem zapisu). XP se podeli
  ob koncu, ob shranjevanju Maratona in ob osvežitvi (za končane proge od zadnje podelitve), zato se ne podvoji (preverjeno: 10 + 30 XP).
- **Nadaljevan Maraton** šteje za konec pokala (odklep, bonus), ne pa za lestvico in najboljši turnir. Shranjen turnir velja le, če se
  proge ujemajo s pokalom.
- **Preverjeno v brskalniku (`?offline=1&dev=1`):** Začetni pokal do konca (zlato, 1:47,57, odklenjen Sprint, +70 XP, 2 dosežka,
  zapis v `db:saves`); Sprint na Brez napake izgubljen ob prvi napaki (R); Sprint prekinjen z osvežitvijo (obvestilo ob zagonu);
  Maraton: proga, shrani, osvežitev, nadaljuj, 3 proge, Končaj turnir (potrditev); konec nadaljevanega turnirja (»Prekinjeno«, brez
  lestvice); drugi poskus Začetnega pokala pokaže razliko do najboljšega turnirja. Telefon 375×812 (seznam, podrobnosti, HUD, vmesni
  zaslon) in namizje. `tests.html` 408/408, konzola igre in dashboarda brez napak.
- **Kako je vozil bot:** posnetek vnosov proge (`route`), vstavljen v `play.botCodes`, slike sprožene z `window.motorist.frame(ts)`.
  Proga 08 se v brskalniku ne ponovi (znana razlika Node/brskalnik), zato Maraton ni bil prevožen do konca; konec nadaljevanega
  turnirja je preverjen z ročno zapisanim krajšim shranjenim stanjem (pred dodano kontrolo prog).

## Ni bilo narejeno

- Serija prog v živo in mesečna sezona (prompt 34).

## Ni bilo preverjeno

- Lestvice turnirjev, shranjevanje Maratona in dosežki s pravim profilom na Supabaseu (samo offline adapter).
- Celoten Maraton, Velika nagrada in Peklenski pokal v brskalniku do cilja (proge 08 in 11–20 bot v brskalniku ne prevozi).
- Pravi človeški časi turnirjev; Brez napake na dolgih pokalih je morda pretežak.
- Pogovorno okno brskalnika ob zapiranju strani (`beforeunload`) z ročnim klikom; v testu ga je brskalnik blokiral, ker ni bilo klika.
# Herodle — popravki (6. 12. 2026)

- **Zavihki načinov** se zdaj prelomijo v novo vrstico (`flex-wrap`) namesto skritega drsenja — s kljukicami ✓ se je
  zavihek Skupine prej odrezal.
- **Samo DC:** brez stolpca Univerzum (vedno DC), namesto njega **🎞️ Prvi film** (`firstFilm`; ✗ = lik še ni bil v kino
  filmu, oba ✗ = zeleno, rumeno ±2 leti, puščica `fdir`). JS `compare(..., cmpOpts(mode))`, SQL `private.herodle_cmp_mode`
  + stolpec `herodle_heroes.first_film`; fikstura ima pare `dc: true`.
- **Kostum:** prvi namig (po 3 napačnih) je **glavna ekipa** namesto prevladujoče barve (ta je vidna že na traku).
  Stari shranjeni poskusi z `dominant` se še prikažejo.
- Testi 408/408, preverjeno offline v brskalniku (namizje + 375 px).
- **Uveljavljeno na Supabaseu** (stolpec first_film za 205 likov, herodle_cmp_mode, herodle_check, herodle_hints_for);
  SQL se ujema z JS (batman→joker, raven→starfire), security advisors brez novih opozoril.
- Serije niso upoštevane (podatka ni): liki samo iz serij (npr. Green Arrow, Raven) imajo ✗.

# Herodle — Opis 💬 in Silhueta 👤 (prompt 67, 7. 12. 2026)

Prompt: `prompts/67-herodle-opis-silhueta.md`. Stanje: **narejeno** (commit `0ec2a78`). Nova načina z likom dneva od **8. 12. 2026** (`MODES_V3_FROM`).

## Načrt

- [x] `descriptions.js`: 5 stavkov za vseh 254 likov (≤ 90 znakov, vrstni red razpoloženje → navada → trenutek → prizor → najbolj
      prepoznavno), `unsure` (1-based); bazen Opisa 243/254 (izločeni liki z dvomljivim 4. ali 5. stavkom)
- [x] `silhouettes.js` + `silhouette-svg.js` (`svgFor`, viewBox 0 0 200 300, aria-label brez imena); stopnje w0 črna · w≥2 paleta ·
      w≥4 simbol · w≥6 univerzum in ekipa; bazen Silhuete (podpis oblike ima ≤ 3 liki) **250/254**
- [x] `logic.js`: `NEW_MODE_IDS`, `MODES_V3_FROM`, `modeOnDate`, `LEGACY_MODE_IDS`, `v3HeroId` (za vsemi načini V2, brez trkov),
      `opisPool`, `silhouettePool`, `silStage`, deljenje, XP; V1/V2 nespremenjena (fikstura `herodle-offline-v2.json`, 366 izbir)
- [x] Načina `modes/opis.js`, `modes/silhueta.js` (prek `createHintMode`), online adapter uvozi podatke šele po rešitvi
- [x] Zavihki v dveh skupinah (»Ugani lik«, »Uganke«), `?nacin=opis`, 375 px brez vodoravnega drsenja, pomoč, statistika (Opis 1–5)
- [x] Arhiv (stolpca od 8. 12., prej »·«), vadba (Opis 243 likov, Silhueta 250), Herodex in »Dosje razkrit« s končno silhueto,
      »brez silhuete« za like izven bazena, statistika dneva in »Prijatelji danes«
- [x] Dosežki `prvi-stavek`, `senca`, `oba-pogleda`; XP kot Dosje; naloge `new-mode` (m) in `w-silhouette-3` (w) od 7. 12. 2026
- [x] Deljenje (tudi »Deli vse današnje«); popolni in super dan nespremenjena
- [x] SQL `herodle.sql`: preverjanja načinov, stolpci `herodle_hints.opis/sil/opis_pool/sil_pool`, `herodle_v3_from`,
      `herodle_hint_lost`, `herodle_sil_stage`, `herodle_target_ok`, guard, fill, day_stats, hints_for, check, hint
- [x] `tools/herodle-sql.mjs`: podatki v `herodle-hints.sql`, fikstura `herodle-stages.json`, `herodle-stages-check.sql`
- [x] Testi `tests/herodle6.js` (10 novih; skupaj **459/459**)
- [x] Supabase: migracija `herodle_67_opis_silhueta`, uvoz podatkov, razpored, advisors

## Dnevnik

- **Razpored brez spremembe starih dni:** V2 izbira 6 načinov kot prej; `v3HeroId` izbere Opis in Silhueto šele **za** njimi
  (iz svojih bazenov, brez lika, ki je isti dan že v katerem drugem načinu). Fikstura V2 (EPOCH … +60) ostaja enaka.
- **Zaščita:** online adapter ne uvozi `descriptions.js`/`silhouettes.js` pred rešitvijo; `herodle_hints_for` vrne le vidne
  stavke oziroma obliko za trenutno stopnjo (paleta/simbol/ekipa šele na svoji stopnji). Celoten preizkus JS = SQL na bazi:
  4572 primerov (vsi liki × oba načina × w 0–8), md5 `1a916e9c…` enak v JS in SQL.
- **Risba:** ogrinjala so bila rumena (p2) → zdaj p1 (p0, če je p1 bled); 10 likov pregledanih na vseh stopnjah.
- **Vmesnik:** arhiv je imel 9 stolpcev v mreži za 7 → `--n`; zavihki ob ikonah pri 1024 px → prelom pri ≤ 1280 px in manjši
  zavihki 381–940 px. Besedilo »brez silhuete« ne namiguje več na podobnost.
- **Supabase (7. 12. 2026):** migracija `herodle_67_opis_silhueta` (samo spremenjeni objekti), podatki za 254 likov (md5 opis in
  sil enak repoju), bazena 243 / 250, `herodle_fill` → 399 dni za vsak nov način (2026-12-08 … 2028-01-10), 0 izven bazena,
  0 trkov z drugimi načini istega dne. Advisors: brez novih opozoril (za Herodle le namerni INFO »RLS brez pravil«).
  Testnih profilov in vrstic nisem ustvarjal — ni kaj brisati.
- **Preverjeno v brskalniku (`?offline=1`):** 7. 12. brez novih zavihkov; Silhueta skozi vse stopnje (deljenje
  `👤 Silhueta 3 ⬛⬛🟩`); Opis v 1. poskusu → Bralec misli + Pogled in beseda; »Deli vse današnje«; arhiv, vadba, Herodex;
  375×812 brez vodoravnega drsenja; teme strip, noir, neon, zlata, kozmos; konzola brez napak.

## Ni bilo preverjeno

- Igranje Opisa/Silhuete **online** od začetka do konca v brskalniku (RPC-ji preverjeni le z SQL na bazi; prvi pravi dan je 8. 12.).
- `tests.html` v brskalniku po zadnjih popravkih (node testi 459/459).
- Safari (ni cilj).

## Ni narejeno / odprto

- Dvomljivi stavki Opisa (`unsure`, 29 likov; liki z dvomljivim 4./5. stavkom niso v bazenu): baron-mordo, psylocke, malekith,
  ayesha, leader, sentry, starfox, clea, cassandra-nova, black-knight, tombstone, khonshu, titania, death, the-hood, man-thing,
  white-tiger, muse, atom, plastic-man, metamorpho, hawkman, hawkgirl, swamp-thing, etrigan, terra, talia-al-ghul, trigon, engineer.
  Morebitne netočnosti še pri typhoid-mary, black-manta, mbaku.
- Dvomljive silhuete: malekith (glava), starfox (postava), muse (glava), guy-gardner (dodatki).

# Motorist — naključne proge

Prompt: `prompts/55-motorist-nakljucne-proge.md`. Stanje: **končano** (6. 12. 2026, commit `9d2a12b`).

## Načrt

- [x] `search.js`: iskanje namigov iz `tools/motorist-tracks.mjs` v skupni modul brez Node (vbrizgano naključje, generator po korakih);
      orodje da iste vožnje (01 in 12 znova zgrajeni brez razlike, `--check` 20/20)
- [x] `generate.js`: 46 odsekov s težavnostjo 1–5, dolžino, temami in oznako; pravila sestave; `GEN_VERSION`, ime, opis, povezava
- [x] `gen-verify.js`: preverjanje po odsekih med kontrolnimi točkami (bot začne stoje), slabša fizika, do 20 semen, medalje iz časa bota
- [x] `gen-worker.js` (Web Worker) in `genui.js` (obrazec preprosto/napredno, napredek, Prekliči, lažja proga ob neuspehu, deljenje, osnutek)
- [x] Meni: kartica »🎲 Naključna proga« (nova proga, nastavitve, zadnja proga); po cilju »Še ena«, »Uredi«, »Deli«; `?seme=…`
- [x] Urejevalnik: 📁 Proge → »🎲 Naključna proga« naredi nov osnutek
- [x] Rezultati kot lastne proge (`own:<hash>`, brez lestvice in XP); dosežka Kockar in Nemogoče (seznam `rnd` v `game_saves`)
- [x] Testi `tests/motorist4.js` (6), `--random=N` v orodju, meritve v README

## Meritve

Uspeh z največ 20 semeni je **100 % pri vseh težavnostih in dolžinah** (cilj: ≥ 95 % pri 1–3, ≥ 80 % pri 4–5). Node na namizju,
tri meritve hkrati (zato časi malo daljši); telefon je po oceni 3–5× počasnejši.

| Dolžina (vzorec) | Težavnost | Uspeh | Semen povp. / največ | Čas generiranja povp. / največ | Padci »nemirne roke« (odsekov) | Čas bota |
|---|---|---|---|---|---|---|
| kratka (200) | 1 Lahka | 100 % | 1,1 / 3 | 1,1 s / 7,6 s | 0,30 (2,0) | 23,1 s |
| | 2 Srednja | 100 % | 1,1 / 3 | 1,0 s / 10,6 s | 0,41 (2,0) | 23,4 s |
| | 3 Težka | 100 % | 1,1 / 3 | 0,8 s / 7,5 s | 0,53 (2,4) | 24,6 s |
| | 4 Zelo težka | 100 % | 1,1 / 3 | 1,0 s / 8,7 s | 0,71 (3,1) | 26,1 s |
| | 5 Nemogoča | 100 % | 1,2 / 3 | 1,6 s / 11,1 s | 0,73 (3,1) | 25,6 s |
| srednja (40) | 1 Lahka | 100 % | 1,3 / 2 | 3,4 s / 8,9 s | 0,72 (4,0) | 45,2 s |
| | 2 Srednja | 100 % | 1,3 / 4 | 3,1 s / 15,6 s | 0,86 (4,0) | 46,0 s |
| | 3 Težka | 100 % | 1,2 / 3 | 2,6 s / 10,3 s | 1,15 (4,6) | 48,7 s |
| | 4 Zelo težka | 100 % | 1,1 / 2 | 1,9 s / 7,5 s | 1,24 (5,3) | 47,5 s |
| | 5 Nemogoča | 100 % | 1,1 / 2 | 2,3 s / 9,5 s | 1,48 (5,9) | 46,8 s |
| dolga (40) | 1 Lahka | 100 % | 1,6 / 4 | 7,2 s / 20,3 s | 1,10 (6,2) | 74,8 s |
| | 2 Srednja | 100 % | 1,3 / 4 | 5,5 s / 23,7 s | 1,47 (6,2) | 75,5 s |
| | 3 Težka | 100 % | 1,1 / 2 | 5,4 s / 15,2 s | 1,95 (7,0) | 79,0 s |
| | 4 Zelo težka | 100 % | 1,3 / 3 | 7,8 s / 31,0 s | 2,32 (8,4) | 79,2 s |
| | 5 Nemogoča | 100 % | 1,6 / 5 | 6,4 s / 25,3 s | 2,41 (8,9) | 74,9 s |

Padci bota z nemirno roko z višjo težavnostjo naraščajo (pri kratki progi sta 4 in 5 skoraj enaki, ker ima le en odsek težavnosti 5).
Čas bota se s težavnostjo skoraj ne spremeni (skoki so hitri), medalje pa so vedno relativne na bota.

## Dnevnik

- **Preverjanje po odsekih** namesto ene vožnje: bot začne na kontrolni točki stoje, kot igralec po padcu. To je strožje (vsak odsek
  mora biti prevozen tudi brez zaleta od prej) in hitrejše (iskanje ne ponavlja prevoženih delov). Čas bota je vsota odsekov, zato so
  medalje malo blažje kot pri vožnji v enem kosu.
- **Mera težavnosti:** bot brez iskanja pogosto obtiči že na nizkih stopnicah (slabost bota, ne proge), zato `plainFaults` ni bil
  uporaben. Uporabljen je `shakyFalls`: namigi, ki jih je našlo preverjanje, in »nemirna roka« (naključen odklon nagiba ±0,9 in
  preklop plina 20 % vsakih 0,2 s), 4 vožnje na odsek. Padci naraščajo s težavnostjo.
- **Seme ponovnega poskusa** je novo seme (`nextSeed`), zato ime in povezava vedno ustrezata progi; povezava ne potrebuje bota.
- **Kontrolna točka pred težkim odsekom** je dovoljena do 2 m pred koncem proge (prej 12 m), da tudi zadnji težki odsek dobi točko.
- **Preverjeno v brskalniku (`?offline=1&dev=1`):** kartica, obrazec (namizje in 375×812, napredno), generiranje v Web Workerju
  (Težka/kratka < 1 s, Nemogoča/dolga ≈ 15 s z enim novim semenom), Prekliči sredi preverjanja, vožnja do cilja (simuliran voznik:
  `pilot` z namigi preverjanja, slike z `window.motorist.frame`) → rekord `own:<hash>`, seznam `rnd`, »Deli« → povezava v drugem
  zavihku da isto progo (enak `trackHash`), stara različica (`gv=0`) → sporočilo, »Uredi« → nov osnutek, označen kot prevožen,
  urejevalnik → nov osnutek Nemogoča/dolga (prejšnji ostane). `tests.html` 414/414, konzola igre, urejevalnika in dashboarda brez napak.

## Ni bilo narejeno

- Izbira naključne proge v dirki v živo (prompt 34 še ni narejen); v turnirje je po navodilu ni.

## Ni bilo preverjeno

- Pravi telefon (hitrost generiranja na šibki napravi); ocena iz Node: pribl. 3–5× počasneje kot namizje.
- Okno »Proge ni bilo mogoče prevoziti« s ponudbo lažje proge (v meritvah ni bilo neuspeha) — logika je, prikaz ne.
- Dosežka Kockar in Nemogoče ter seznam `rnd` s pravim profilom na Supabaseu (samo offline adapter).
- Ročna vožnja človeka: ali so težavnosti 4–5 res »zelo težke« za igralca (bot jih prevozi v 1–2 semenih).

# Kamnito kolo — 1. del

Prompt: `prompts/60-kamnito-kolo.md`. Stanje: **končano** (6. 12. 2026, commit `4dd3b93`). Dokumentacija: `games/kolo/README.md`.

## Načrt

- [x] `balance.js` (vse konstante), fizika v podenotah (`SUB` 64, 60 Hz, brez naključja): 5 stopenj, skok 44 sl./28 px, dolžina
      po hitrosti, sklon, medpomnilnik skoka, brez »coyote time«
- [x] Tla (`ground.js`: ravnina, klanec, luknja, voda, lava) in ovire (`obstacles.js`: kamni, debla, veje, strop, želve, hlodi,
      padajoči kamni, kapniki, netopirji, gejzirji, valeči kamen, sadeži)
- [x] Knjižnica 45 vzorcev (`patterns.js`) z vstopno/izstopno hitrostjo, `track.js` (samodejni razmiki in kontrolne točke)
- [x] 6 odsekov (gozd, reka želv, pečine, jama, pobočje, vulkan) in šef Grabež (`bosses/`)
- [x] Načini Pot, Nadaljuj, Moderna vožnja, Dnevna proga (prvi poskus šteje), Vadba (×0,75, ghost)
- [x] Bot (iskanje naprej), posnetki vnosov (RLE, `?replay=`), ghost odseka (lastna simulacija), `?demo=1`, `?debug=1`
- [x] Izris v slogu C64 (paralaksa, tema z baklo v jami, CRT), SID glasba po temah in hitrosti, gumbi na dotik in plošček
- [x] Napredek online (`cloud.js` → `game_saves`, slot `napredek`), lestvice (pot, dnevna, moderna, odseki), XP, 10 dosežkov,
      `reportGame`/`reportEvent`, naloge v `games.json`, adventni dan 20
- [x] Testi `tests/kolo.js` (25), README igre, glavni README

## Meritve (bot, Node)

| Odsek | Dolžina | Ciljni čas | Bot (vadba) | Padci bota |
|---|---|---|---|---|
| 1 Gozdna pot | 11.710 px | 77 s | 78,3 s | 0 |
| 2 Reka želv | 10.010 px | 66 s | 63,2 s | 0 |
| 3 Pečine | 8.600 px | 56 s | 52,0 s | 0 |
| 4 Jama | 8.000 px | 84 s | 80,5 s | 0 |
| 5 Pobočje | 11.500 px | 75 s | 69,5 s | 0 |
| 6 Vulkan + Grabež | 6.430 px | 66 s | 57,8 s | 0 |

Cela Pot: zmaga brez padca, 401 s, 55.340 točk. Dnevna proga ~208 s. Bot brez nesmrtnosti prevozi 1. in 2. dnevni odsek brez
napake na 98/100 semenih (s 5× večjim proračunom iskanja 100/100 — vsi so izvedljivi). Vsak od 45 vzorcev je prevozen sam zase.

## Dnevnik

- **Bot** je sprva padal na deblih, želvah in gejzirjih (prekratko obzorje). Rešitev: v zraku samo ena akcija (hitrost se ne
  spreminja), brez ponovnega preiskovanja enakih stanj, globina 40 kosov po 8 sličic, proračun 60.000.
- **Želve na dnevni progi** (sprva 85 % semen): zamiki želv so zdaj v valu (vsaka naslednja se potopi malo prej), vzorci s
  časovanjem pa imajo pred seboj vsaj 200 px ravnine (`pre`), da lahko hitrost prilagodiš ritmu → 98 %.
- **Jama** je bila z botom 94 s (nad 90 s) → skrajšana na 8.000 px. Ciljni čas Jame (sklon upočasni) in Vulkana (šef) je ročen.
- Ovira »luknja« je samo oznaka za točke (vsaka luknja/voda/lava), tla so v profilu.
- `shared/ui.js`: zavihek lestvice ima lahko svoj `order` (točke padajoče, časi naraščajoče na isti lestvici igre).
- Adventni dan 20 je zdaj Kamnito kolo (»končaj 3 odseke brez napake«, 45 🪙) namesto drugega Rušilca (test: vsaka live igra 1–3×).
- Preverjeno v brskalniku (`?offline=1`): meni, Pot do konca igre (okno rezultatov), dnevna proga (prvi poskus se zapiše, gumb
  postane »Vadi dnevno progo«, posnetek `?replay=dnevni`), moderna vožnja (padci, kazen v času), vadba z ghostom, `?debug=1`
  (»Na šefa«: Grabež, jajca, loki skoka), vseh 6 odsekov z `?demo=1`, telefon 375×812 (gumbi so štrleli 5 px → manjši) in
  812×375 (gumbi ob straneh), namizje; konzola igre, dashboarda, Svetišča in Patrulje brez napak; `tests.html` 439/439,
  `node tests/run-node.mjs` 439/439.

## Ni bilo narejeno

- Vse iz 2. dela (prompt 61): nova sveta, šefa, ghosti prijateljev, dirka v živo, kozmetika.

## Ni bilo preverjeno

- Pravi telefon (dotik je preverjen z emulacijo in sintetičnimi `pointer` dogodki), igralni plošček (ni naprave).
- Celo Pot je odigral samo bot; človek je ročno odigral le začetek 1. odseka (s tipkami v brskalniku).
- Supabase: sinhronizacija `game_saves` z dveh naprav, lestvice `odsek:N`/`moderna` z naraščajočim vrstnim redom (samo offline adapter).
- Zvok (SID) — brskalnik v testih ni predvajal zvoka; preverjena je le pot brez napak.

# Kamnito kolo — 2. del

Prompt: `prompts/61-kamnito-kolo-svetovi.md`. Stanje: **končano** (6. 12. 2026, commit `fe8bd82`). Dokumentacija: `games/kolo/README.md`.

## Načrt

- [x] 3 svetovi × 6 odsekov (Kamniška dolina, Ledena doba, Pradavna močvirja), zemljevid med svetovi, nove mehanike: sneg, led
      (zakasnjena zavora), razpoke, ledene sveče, mamuti, plaz, stene (potreben zalet), lokvanji, blato, brontozavrov vrat,
      liane (zamah raste s hitrostjo), dvigala/para, pterozavri, čreda
- [x] Šefa Mrazoklun (odsek 12) in Grabež v gnezdu (odsek 18), končna sekvenca z odjavno špico, 2. krog (hitrejše ovire `tmul`,
      večji točkovni množitelj)
- [x] Lestvici `pot` in »Najdlje«; dnevna proga iz vseh treh svetov z uvodnimi tablami (`MECH_INTRO`) pred vsako mehaniko
- [x] Ghosti prek `hub.saveGhost` + `supabase/games/kolo.sql` (uporabljen prek Supabase MCP); izbira ghosta (svoj, prijatelj,
      lestvica), ogled posnetka z lestvice (×1/×2/×4)
- [x] Dirka v živo 2–10 igralcev (`race.js`, `mp.js`): dnevna/svet/odsek, trak napredka, TV način (`?tv=1`), prenos hosta,
      ponovna povezava (nadaljevanje na zadnji kontrolni točki +3 s), stupničke, XP
- [x] Kozmetika (16 predmetov: kolesa, lobanje, sledi …), dosežki, XP, dogodki in naloge v `games.json`
- [x] Testi `tests/kolo.js` (35), README igre, glavni README

## Meritve (bot, vadba)

| Odsek | Ciljni čas | Bot | Padci |
|---|---|---|---|
| 7 Snežna ravnica | samodejno | 63,3 s | 0 |
| 8 Zamrznjeno jezero | samodejno | 51,0 s | 0 |
| 9 Ledene sveče | 64 s (ročno) | 63,9 s | 0 |
| 10 Mamutova pot | 75 s (ročno) | 74,4 s | 0 |
| 11 Plaz | samodejno | 76,5 s | 0 |
| 12 Ledeniški prelaz + Mrazoklun | 62 s (ročno) | 55,9 s | 0 |
| 13 Močvirje | 57 s (ročno) | 56,4 s | 0 |
| 14 Brontozavrov most | samodejno | 55,8 s | 0 |
| 15 Liane | samodejno | 53,3 s | 0 |
| 16 Gejzirji in para | samodejno | 44,8 s | 0 |
| 17 Pterozavri | 58 s (ročno) | 57,9 s | 0 |
| 18 Grabežev vrh + gnezdo | 72 s (ročno) | 68,7 s | 0 |

Cela Pot (18 odsekov, 2 zemljevida, konec): 1025 s, 165.310 točk. Vsi odseki 40–90 s.

## Dnevnik

- Test lukenj je štel podlage (sneg, led, blato, vrat) kot luknje → pomočnik `HOLE`.
- `replay.js`: regex obsega posnetka zdaj `odsek:1–18`, `svet:1–3`, `dnevna`; posnetki v1 (6 odsekov) ostanejo veljavni.
- Debug »Zemljevid« zdaj skoči na mejo sveta (prej po 1. odseku).
- Ciljni časi odsekov s šefom ali čakanjem (9, 10, 12, 13, 17, 18) so bili pod časom bota → ročni.
- Dirka: osvežitev pred prvo kontrolno točko ni pustila shranjenega stanja (igralec je le gledal) → shrani ob startu; igralec,
  ki gleda, se označi kot odšel (sicer čakanje ni končalo); igralec, ki je bil zaradi zastarelosti označen kot odšel in nato
  pride v cilj, sproži ponovno objavo rezultatov pri hostu.
- `shared/ui.js`: `rowHint(row, tab)` dobi tudi zavihek (▶ samo pri lestvicah s posnetki) — združljivo z ostalimi igrami.
- Gumb »Do šefa« pri ogledu posnetka je skrit, če v posnetku ni šefa.
- Preverjeno v brskalniku (`?offline=1`): zemljevid (svet 1→2), konec z odjavno špico, 2. krog, Zamrznjeno jezero ročno,
  liane z botom; dirka v 3 zavihkih (soba, pridružitev s kodo in `?room=`, trak, stupničke, +20 XP, odhod hosta pred in med
  dirko, osvežitev z nadaljevanjem, TV način); trgovina »Za igre → Kamnito kolo« (16 predmetov), kozmetika v igri, lasten
  ghost in ghost z lestvice (s kozmetiko lastnika), ogled posnetka; dashboard brez napak; telefon 375×812 in 812×375;
  `tests.html` 449/449, `node tests/run-node.mjs` 449/449.

## Ni bilo preverjeno

- Pravi Supabase: `kolo_ghosts` prek pravega adapterja (`kolo.sql` in 16 predmetov kolesa v `shop_items` sta uporabljena na bazi).
- Dirka v vzporednih oknih: zavihki v ozadju zamrznejo, zato so bili igralci vodeni po en zavihek naenkrat z `?debug=1&bot=1`;
  pravilo zastarelosti (15 s) prizadene igralce v zavihkih v ozadju.
- Pravi telefon, igralni plošček, zvok.
- Celo Jezero/Liane ročno (deloma ročno, drugo bot); trak dirke na telefonu v portretu med dirko.
- Pot »premagaj ghost prijatelja« in omejitve XP v UI; objava dnevnega ghosta od začetka do konca (prvi dnevni poskus je bil že porabljen).

---

# Cel zaslon v ležečem položaju (7. 12. 2026)

- `shared/landscape-mode.js` (`installLandscapeFullscreen`), vklopi ga `hub.init({ gameId })` — velja za vse igre, ki kličejo
  `hub.init` z `gameId` (pinball le, ko inicializira hub za lestvico). Na telefonu (dotik) v ležečem položaju se pokaže
  napis »Tapni za cel zaslon«; prvi dotik (`pointerup`, capture, gre normalno naprej v igro) pokliče `requestFullscreen`
  in zaklene ležeči položaj; ob obratu pokonci se cel zaslon izklopi (le, če ga je vklopil ta modul).
  Samo ob obratu ga brskalnik ne dovoli (zahteva dejanje uporabnika). Na namizju in v nameščeni aplikaciji ne naredi nič.
- `manifest.webmanifest` (`display: fullscreen`) + ikone `shared/icons/icon-192.png`, `icon-512.png`, povezava v `index.html`:
  »Dodaj na začetni zaslon« odpre zbirko brez naslovne vrstice.
- Preverjeno: emulacija telefona 740×360 (napis, klic `requestFullscreen` ob tapu), namizje brez napisa, manifest in ikone 200,
  konzola brez napak, `node tests/run-node.mjs` 449/449.
- Ni preverjeno: pravi telefon (vgrajeni brskalnik Claude cel zaslon zavrne), namestitev PWA; iPhone Safari cela zaslona za strani ne podpira.

---

# Profil in dosežki (prompt 78, 8. 12. 2026)

## Načrt
- [x] Katalog `shared/achievements.js` (226 dosežkov, 17 kategorij, skriti, dinamični `skoki:odklep-*`) + testi `tests/achievements.js`
- [x] Igre berejo naslove/ikone iz kataloga (`gameAch`), `hub.unlock` vzame naslov iz kataloga, neznan ključ → `console.warn` (offline/`?debug=1`)
- [x] `profile.html` (Pregled · Dosežki · Rekordi), lasten / tuj / neobstoječ profil, `public_profile` RPC (+ lokalni adapter)
- [x] `ui.who` povezuje na profil (`{ link: false }`, samodejno izklopljeno v aktivni sobi), avatar v glavi dashboarda → profil
- [x] Dashboard: koda sobe v glavi (`ui.header({ join: true })`, 🔑 na telefonu), kompaktna vrstica »jaz«, »Nazadnje igrano«,
      lobbyji le, ko obstajajo (+ »● N« v glavi), naloge (strnjene) in lestvica v dveh stolpcih, klikljiv toast dosežka
- [x] SQL v `schema.sql`, migracija na Supabase, advisors

## Dnevnik
- Katalog po igrah: hub 1, reakcija 5, bozicni-pinball 12, ladjice 11, krogla 21, rusilec 10, zaporedje 10, herodle 30,
  frnikole 6, skoki 36, ustavi-uro 10, svetisce 7, patrulja 15, kolo 18, motorist 20, gneca 7, kazino 7 = **226**.
- Test skladnosti v obe smeri: vsak `hub.unlock('…')` v kodi iger je v katalogu in vsak (nedinamični) vnos kataloga
  se pojavi v kodi (`tests/run-node.mjs` zbere ključe iz iger, `cups.json` Krogle in `collection.js` Herodla).
- Vsi ključi, ki so že v bazi (`achievements`), so v katalogu (`odklep-*` prek dinamične predpone).
- `private.public_profile(p_id, p_asc)` (security definer) + `public.public_profile` (invoker), samo `authenticated`;
  vrne števila iz `play_log` (ne vrstic), rekorde prek `private.recap_ranks`, redkost dosežkov; kovancev ne vrne.
- Popravek ob preverjanju: `.dash-section` (flex) je povozil mrežo `.mg-grid--2`, zato naloge in lestvica nista bili v dveh
  stolpcih; glava na 375 px se je prelila → indikator sob na telefonu le »● N«, čip profila le avatar, manjši razmiki.
- Preverjeno (`?offline=1`): dashboard (namizje 1280 in telefon 375×812, brez vodoravnega drsenja), profil lasten (vsi trije
  zavihki, rekord Reakcije z enoto ms in medaljo), tuj (`?igralec=2` prek povezave na lestvici; brez kovancev in gumbov
  urejanja), neobstoječ id (»Profila ni«), trgovina; pridružitev s kodo iz glave v trgovini (male črke) → soba,
  napačna koda na profilu → »Soba s to kodo ne obstaja.«, `?room=KODA` na dashboardu → igra; indikator »● 1 soba« in
  razdelek lobbyjev; v sobi `ui.who` brez povezav; toast dosežka vodi na `profile.html#dosezki`; konzola brez napak na
  dashboardu, profilu, trgovini, Reakciji (tudi MP lobby), Herodlu, Skokih. `node tests/run-node.mjs` 470/470,
  `tests.html` 470/470, pinball 180/180. Supabase: migracija `public_profile`, klic kot `authenticated` (simuliran JWT,
  transakcija z rollbackom) vrne pričakovan JSON; advisors brez novih opozoril (le obstoječa).

## Ni bilo preverjeno
- Profil v brskalniku na pravem Supabaseu (z anonimno prijavo bi nastal nov uporabnik v produkcijski bazi) — RPC je
  preverjen le s SQL-om.
- Pravi telefon; odklepanje vseh dosežkov z dejanskim igranjem (preverjeno z doslednostnim testom kode in kataloga).
- Skriti dosežki v igrah z lastnim seznamom (Krogla, Rušilec, Skoki) so preverjeni le s testi, ne vizualno v vsaki igri.

# Motorist — nagib nazaj brez plina (8. 12. 2026)

Igralec po spustu plina ni mogel več dvigniti sprednjega kolesa. Spet je šlo šele po ustavljanju in ponovnem pospeševanju.

- **Vzrok.** Vnos je bil pravilen (`input.js`, `withReverse`). Napaka je bila v fiziki na tleh (`bike.js`). Navor nagiba
  `leanGround` (400 Nm) ne premaga teže okoli zadnjega kolesa (~1100 Nm), zato je sprednje kolo dvigoval le odziv motorja
  ob pospeševanju. Meritev na ravnem v stari fiziki: nagib nazaj brez plina dvigne motor za 0,08 rad, z njim pa ne glede na
  hitrost. Pri polni hitrosti motor skoraj ne vleče več, zato nagib nazaj ni deloval niti s plinom. V zraku nagib deluje
  tudi brez plina; ta del ni spremenjen.
- **Popravek.** Nova funkcija `leanBack` v `bike.js` velja ob nagibu nazaj, ko je zadnje kolo na tleh. Doda navor, ki nosi
  težo okoli zadnjega kolesa (izračunan sproti iz mas in lege težišč). Ta navor pojema do kota `leanLift · nagib` nad podlago:
  naklon podlage vzame iz normale stika zadnjega kolesa, privzeto je 0,5 rad. Nad tem kotom pojema tudi stari navor nagiba,
  zato se motor sam ne prevrne nazaj, tudi po klancu navzdol ne. Dvig je omejen na ~1 rad/s, da motor pred grbino ne zavrti
  preveč in ga ne odnese v salto. Pod ~2 m/s pomoči ni, stoječ motor se ne postavi na zadnje kolo. Nov parameter `leanLift`
  je v `config.js` in drsnikih `?debug=1`; z vrednostjo 0 se fizika vrne v staro stanje. `PHYS_VERSION` 1 → 2.
- **Meritve (ravno, nagib nazaj 2 s).** Brez plina pri 2–17 m/s se motor v ~0,5 s dvigne na ~0,43 rad (25°) in tam
  ostane. S plinom pri polni hitrosti se dvigne na ~0,45 rad, brez prevrnitve (prej 0,05 rad). S plinom pri nizki hitrosti
  se še vedno prevrne, kot prej. Brez plina na klancu navzgor 0,3 se dvigne na ~0,45 rad nad podlago, na klancu navzdol
  ~0,46 rad. Z zavoro ni dviga.
- **Proge (`--rebuild`).** Teren je nespremenjen, vseh 20 prog je bot prevozil brez napake, `--check` je zelen. Časi bota
  in zlata (s):

| Proga | Bot prej → zdaj | Zlato prej → zdaj |
|---|---|---|
| 01-kamnolom | 26,53 → 26,61 | 31,9 → 32,0 |
| 02-hlodi | 28,52 → 27,48 | 34,3 → 33,0 |
| 03-gradbisce | 25,19 → 26,08 | 30,3 → 31,3 |
| 04-zamrznjeno | 27,36 → 26,43 | 32,9 → 31,8 |
| 05-tovarna | 35,19 → 35,09 | 42,3 → 42,2 |
| 06-stara-skala | 32,23 → 34,81 | 38,7 → 41,8 |
| 07-viharni-gozd | 34,90 → 31,18 | 41,9 → 37,5 |
| 08-visoka-gradnja | 49,82 → 49,60 | 59,8 → 59,6 |
| 09-ledeni-greben | 29,02 → 27,39 | 34,9 → 32,9 |
| 10-neonska-noc | 39,41 → 39,52 | 47,3 → 47,5 |
| 11-kamnite-stopnice | 39,54 → 40,13 | 47,5 → 48,2 |
| 12-trhle-brvi | 45,56 → 45,06 | 54,7 → 54,1 |
| 13-pod-zerjavi | 82,63 → 82,62 | 99,2 → 99,2 |
| 14-smodnisnica | 42,33 → 42,40 | 50,8 → 50,9 |
| 15-ledeni-slap | 39,67 → 43,56 | 47,7 → 52,3 |
| 16-strehe-mesta | 44,37 → 46,38 | 53,3 → 55,7 |
| 17-valjarna | 63,04 → 63,42 | 75,7 → 76,2 |
| 18-severna-stena | 42,11 → 40,82 | 50,6 → 49,0 |
| 19-pod-previsi | 38,71 → 42,47 | 46,5 → 51,0 |
| 20-zadnja-gugalnica | 43,80 → 46,19 | 52,6 → 55,5 |

  Povprečna sprememba je ~+1 %, največji sta −10,7 % (07) in +9,8 % (15). Bot je naključno iskanje, zato je del razlike
  šum iskanja in ne fizika. Medalje so po pravilu `medalsFromDev`; SQL blok v `supabase/games/motorist.sql` je posodobljen.
- **Dnevne proge.** Vseh 90 semen v `tracks/daily.json` je bot spet prevozil v običajni in v šibkejši fiziki. Nabor in
  vrstni red sta ista (današnja proga se ne zamenja), posodobljen je samo `dev` (mediana −0,6 %, 5 semen čez ±10 %).
- **Preverjeno.** `node tests/run-node.mjs` 470/470. V brskalniku (`?offline=1`) na namizju s tipkovnico (A po spustu ↑)
  in na telefonu 375×812 z dotikom (»nazaj« po spustu »plin«, `?debug=1`: 27° po 0,3 s pri 11 m/s). Brez padca po spustu
  nagiba, konzola brez napak.

## Ni bilo narejeno ali preverjeno

- ~~`motorist.sql` ni pognan na Supabase.~~ Blok TRACKS (novi `gold_ms` vseh 20 prog) je pognan 8. 12. 2026 (projekt
  `mini-games`, `execute_sql`); `gold_ms` je tam le spodnja meja verjetnosti ghosta (40 % zlatega časa).
- Rekordi na lestvicah ostanejo (seme lestvice ne vsebuje verzije fizike), meta zapiše `phys: 2`. Proga tedna je zdaj
  Viharni gozd, kjer je zlato strožje (41,9 → 37,5 s); že osvojene medalje ostanejo.
- Igranje na pravem telefonu in s ploščkom; občutek pri dolgem držanju nagiba nazaj čez vrh grbine. Takrat motor odnese v zrak,
  zračni nagib pa ga, tako kot prej, zavrti nazaj.

# Motorist: razcepi (prompt 79, 9. 12. 2026, commit `1ac677d`)

## Načrt

- [x] Format `forks` v JSON, `forkPaths` / `routeAt` / `validateForks` v `track.js`, `ForkTracker` v novem `forks.js`
- [x] `Builder.fork({A,B,C}, opts)`: odskočna deska, otok, spust, združitev v kaskadi, namigi bota po poti
- [x] Bot: namigi z `route` ali pasom `y0`/`y1`, `watch` v `runPilot`/`search`, `searchForks` preizkusi vse kombinacije
      poti (tudi v šibkejši fiziki) in zapiše `routes[].dev`
- [x] `--check` vseh 27 prog je zelen
- [x] Sklop 5 »Razcepi«: 7 prog (21–27), vseh 6 tem, 3 proge s 3 potmi (23, 26, 27), dva zaporedna razcepa (25),
      odklep z bronom na 4 progah sklopa 2 (`after: 2`)
- [x] Izris: tabla »RAZCEP« (koda, ne Kenney), senca pod otoki, odmik kamere, sporočilo poti, primerjava poti na koncu
- [x] Dosežki (kategorija `razcepi`), prevožene poti v `game_saves` prek `cloud.js` (pravilo `routes`)
- [x] Urejevalnik: vstavljanje razcepa (2 ali 3 poti), imena poti, brisanje, izris poti; deljenje in hash vključita `forks`
- [x] Testi (`tests/motorist5.js`), brskalnik, SQL na Supabase, dokumentacija

## Dnevnik

- **Geometrija.** Nelebdeč del terena je v fiziki poln stolpec do dna, zato so zgornje poti lebdeči otoki (`thick`).
  Prvi poskus poti A ni uspel: motor je zadel čelo otoka, ker je bila odskočna deska prenizka. Zdaj je deska 1,6 m, skok
  8 m in otok malo pod robom deske. Pod začetkom otoka mora biti vsaj 2,4 m (`FORK_CLEAR`), zato se spodnja pot spusti
  pod ~32°. Pri treh poteh se pot B spusti še nižje, da druga deska ni pod otokom A.
- **Prepoznava poti.** Pot se izračuna iz terena (mreža 2 m) in ne iz ročnih oznak, zato enako deluje za proge
  skupnosti. Ko se zgornja pot konča in motor pade na spodnjo, `ForkTracker` to šteje kot združitev, ne kot napako.
  Če se motor vrne pred razcep, se razcep ponastavi.
- **Bot.** Pri dveh zaporednih razcepih je iskanje po posameznih poteh dajalo neusklajene čase. Zdaj orodje preizkusi
  vse kombinacije in vzame najboljši čas za vsako pot. Validator je pri progi 27 lažno javljal premajhen razmik na
  navpični stopnici (del je zaznal samega sebe), zdaj del pri tem preverjanju izpusti samega sebe.
- **Nove proge** (čas bota po poti, s):

| Proga | Tema | Poti | Bot | Zlato |
|---|---|---|---|---|
| 21 Razpotje | kamnolom | A Čez prepad · B Po dnu | 20,68 · 23,66 | 24,9 |
| 22 Gozdni razcep | gozd | A Trhla brv · B Gozdna pot | 21,07 · 23,54 | 25,3 |
| 23 Trije odri | gradbišče | A Po odrih · B Med zaboji · C Gugalnici | 22,10 · 25,80 · 26,38 | 26,6 |
| 24 Zaledeni rokav | zima | A Po ledu · B Ob bregu | 23,59 · 25,80 | 28,4 |
| 25 Neonsko križišče | neon | 1: A Hitri trak · B Proti toku; 2: A Skok s strehe · B Gugalnica | 1: 26,41 · 29,37; 2: 26,41 · 27,88 | 31,7 |
| 26 Livarna | tovarna | A Zgornji trak · B Proti toku · C Spodnji trak | 24,27 · 28,74 · 26,94 | 29,2 |
| 27 Kamnita razpotja | kamnolom | A Ozke police · B Čez skale · C Gugalnica | 26,34 · 30,66 · 29,24 | 31,7 |

  Razlika med najhitrejšo in najpočasnejšo potjo je 1,5–4,3 s.
- **Stare proge (stari dev → novi dev).** Vseh 20 prog je bilo na fiziki v2 na novo prevoženih že v commitu `6c9ab80`
  (tabela v razdelku »nagib nazaj brez plina«). `--check` je zdaj zelen, zato se noben `dev` in nobena medalja ni
  spremenila. Turnirji (`cups.json`) zato ostanejo enaki in `validateCups` je zelen.
- **Supabase.** Blok TRACKS (`gold_ms` prog 21–27) je pognan 9. 12. 2026 (`execute_sql`, projekt `mini-games`).
  V tabeli je zdaj 27 prog. Nova shema ni potrebna: poti so v `game_saves`, objava proge skupnosti sprejme dodatni
  ključ `forks`. Advisors: brez novih opozoril (znani WARN za anonimne prijave in INFO za neuporabljene indekse).
- **Preverjeno.** `node tests/run-node.mjs` in `tests.html` 477/477, `node tools/motorist-tracks.mjs --check` zelen.
  V brskalniku (`?offline=1`): proga 21 po A in B (pot zaznana, poti shranjene, »Vsaka pot« odklenjen), ghost po
  drugi poti, table in pogled razcepa na 21, 23 in 25 (oba razcepa), povzetek s primerjavo poti (21, 22, 25),
  telefon 375×812 na 22 in 26, urejevalnik (vstavljen razcep A/B/C, proga veljavna). Konzola brez napak v igri in
  urejevalniku.

## Ni bilo preverjeno

- Vožnje v brskalniku so bile **vnosi bota, vbrizgani v pravo zanko igre** (`?bot=1` ali `botCodes`), ne ročna vožnja s
  tipkovnico ali dotikom. Na telefonu sta bila preverjena izris in povzetek, ne dotik med razcepom.
- Proge 24, 26 in 27 sem v brskalniku prevozil samo z botom po najhitrejši poti. Druge poti je prevozil bot v Node
  (`searchForks`, tudi šibkejša fizika).
- Na telefonu je tabla razcepa ob prihodu malo odrezana na desnem robu; berljiva je, ko se motor približa.
- Dnevna proga in generator razcepov nimata (neobvezno v promptu).
- Vožnja razcepa v urejevalniku (»Preizkusi«) in objava proge z razcepom na Supabase.
- Supabase z drugim igralcem (`?igralec=2`): lestvica in shranjene poti online.

# Minigolf 3D — prva Godot igra (prompt 80, 11. 12. 2026)

## Načrt
- [x] Godot projekt `godot/minigolf3d/` (Godot 4.8, GL Compatibility, Jolt, Web izvoz brez niti), `.gitignore` za `.godot/` in `build/`
- [x] Fizika: krogla RigidBody3D s kotalnim uporom po podlagi (trava, pesek, led), robovi/tla ločeno, luknja z mejo hitrosti
      (»Prehitro!«), ustavitev le na ravnem, pretek 12 s → varno mesto, voda/izven +1 in nazaj, omejitev par + 4
- [x] 9 lukenj iz Kenneyjevih ploščic (`holes/hole_01..09.tscn`, `index.json`): klanec, led, pesek, mlina, voda, skakalnica, razpotje
- [x] Reševalec `tools/solve_holes.gd` → `holes/solutions.json` (vse luknje ≤ par, asi), bot `?bot=1`, uradni ghost `dev-ghost.json`
- [x] Vnos: frača (dotik/miška), dva prsta / desni klik / Q-E kamera, Tab/🗺️ pogled od zgoraj, ←/→ (Shift fino), preslednica za moč, Esc
- [x] Juice: zvoki po materialu (Kenney), sintetiziran pljusk, konfeti + fanfara ob asu, slow-mo ob robu luknje, komentator (40 napisov)
- [x] Most JS ↔ Godot z verzijo (`bridge.js`, `scripts/bridge.gd`), ovojnica `games/minigolf3d/` (hub, lestvice, XP, dosežki,
      naloge, napredek online prek `cloudSync`, kartica rezultatov, nadaljevanje po osvežitvi)
- [x] Načini: Igrišče (9), Dnevno (5 lukenj + dodatek dneva, prvi poskus šteje), Izmenično 2–4 na enem telefonu, Vadba (↺)
- [x] `?bot=1` v brskalniku: celo igrišče 18 udarcev (−8), +45 XP; dnevno 5/5; izmenično 3 igralci z osvežitvijo sredi igre
- [x] Godot testi (16) brez okna + JS testi (8) in `tools/godot-export.ps1`
- [x] `games.json` (live, naloge od 12. 12.), dosežki (6), advent 17. 12., CREDITS, README-ji, CLAUDE.md »Godot igre«

## Dnevnik
- **Svet ×4.** Kenneyjeve ploščice so 1 × 1; pri tej velikosti je bila krogla premajhna za Jolt (tuneliranje, tresenje).
  Vse je povečano 4× (ploščica 4 m, krogla r = 0,14 m), gravitacija 16 m/s².
- **Jolt pasti.** (1) Privzeta `max_angular_velocity` 47 rad/s je hitro kotalečo se kroglo zavirala (»upor, odvisen od
  hitrosti«) → 600. (2) Jolt vzame **večjo** prožnost para: krogla ima 0, robovi 0,62, tla 0,12 (prej je pristanek s
  skakalnice kroglo vrgel 2,5 m visoko). Zato tla in robovi dve telesi (normala |y| > 0,6 → tla). (3) Navpične stranice
  plošč na stikih ploščic so dajale sunke → izpuščene (le tiste na robu ploščice in pod višino tal).
- **Mlini** so AnimatableBody3D, kot je funkcija takta luknje (ne časa) → rešitve in ghosti so ponovljivi; rešitev hrani fazo
  mlina, bot počaka nanjo.
- **Reševalec** išče v 32 vzporednih svetovih (SubViewport z `own_world_3d`), z gruščenjem v snopu in robustnostjo (koliko
  od 8 sosednjih udarcev tudi pade). Prva različica je izhodišča 2.+ udarca jemala iz »delavskih« svetov; na klancih
  luknje 9 se ponovitev od tee-ja razlikuje za milimetre in nobena rešitev se ni potrdila → izhodišča zdaj iz prave ponovitve
  (luknja 9: 3 udarci, par 4, 26 min). Rešitve: 1 (as), 2, 2, 2, 2, 1 (as), 2, 2, 3 = 17 udarcev na par 26.
- **Jolt ni bitno ponovljiv med svetovi.** Ista rešitev da drug izid, če so bila v istem fizikalnem prostoru prej druga
  telesa (prejšnje luknje). Ghost orodje in test rešitev zato vsako luknjo ponovita v svežem svetu (`TestUtil.session_fresh`).
  Zamenjava `World3D` v igri je pokvarila okolje in izpisala napako, zato je ni. Posledica: bot v igri na igrišču (po 8
  luknjah) odigra luknjo 9 v 4 udarcih (par) namesto 3; vse ostale kot v reševalcu. Igralcev to ne zadeva (ghost je posnetek).
- **Skakalnica (luknja 7)** pri največji hitrosti 15 m/s ni preletela ribnika → 17 m/s; preleti pri moči ≥ 0,95.
- **Barve.** Zajem okna v Godotu (snapshot.gd) je dvojno sRGB — posnetki gredo skozi `srgb_to_linear`. V brskalniku so
  barve take kot v urejevalniku. Kenneyjeve krošnje (turkizne) so prebarvane v zeleno.
- **Splet.** Godot ob zagonu prepiše `document.title` → ovojnica ga vrne. Napredek nalaganja Godot sporoča še po zagonu →
  po `ready` se ignorira. HUD: `position` pri sidranih kontrolah ni odmik od sidrišča → `offset_*` (na telefonu je bil naslov zamaknjen).
- **games.json.** Prompt zahteva 1–4 igralce, shema pa za `mode: single` dovoli največ 1 (validator v `shared/util.js`).
  Izmenična igra je na enem telefonu, zato `players.max = 1` (izmenično je opisano v opisu igre). Advent: vsaka live igra mora
  biti v koledarju 1–3× → 17. 12. (prej drugo pojavljanje Dirke frnikol) je »Odigraj 9 lukenj v Minigolfu 3D«.

## Primerjava z JS (meritve 11. 12. 2026, RTX 5080, Chromium v aplikaciji, monitor 240 Hz)
| | Minigolf 3D (Godot 4.8) | Hrčkova krogla (Three.js) |
|---|---|---|
| Prenos ob prvem obisku | 31,9 MB nestisnjeno (wasm 30,5, pck 0,34, js 0,28); gzip ≈ 9,9 MB (GitHub Pages stiska) | 2,5 MB nestisnjeno, 1,4 MB prenešeno (Three.js s CDN 1,2 MB) |
| Čas do pripravljenega pogona (lokalno, brez predpomnilnika) | 0,68 s od navigacije (wasm 32 MB s `localhost`) | meni takoj, 3D po izbiri kakovosti |
| Ocena pri 10 Mbit/s (ni izmerjeno) | ≈ 8 s (9,9 MB gzip) | ≈ 1,2 s |
| FPS namizje 1280×800, Visoka | 240 (omejitev zaslona), najslabša sličica 4,3 ms | (ni merjeno v tej seji) |
| FPS 375×812 (DPR 2), Nizka, emulacija | 240, najslabša 4,3 ms — **ni pravi telefon** | — |
| Ob spremembi igre | 0,34 MB (`index.pck`) | spremenjeni moduli |

Lažje v Godotu: fizika (Jolt, CCD, kinematični mlini), uvoz `.glb` brez pretvorbe, testi z `push_input` in brezglavim
pogonom. Težje: velikost prenosa, odpravljanje napak Jolta (kotna hitrost, prožnost para, stiki), most do JS in dvojni UI
(HTML + Godotov HUD), počasnejši cikel (uvoz, izvoz 30 s, brskalnik le v vidnem zavihku). Naslednjič: lastni preprosti
trkalniki ploščic namesto Kenneyjevih mrež in reševalec že ob prvi luknji.

## Ni bilo preverjeno
- **FPS na pravem telefonu** (≥ 50) — merjeno le v emulaciji 375×812 na namizni grafični kartici.
- Nalaganje z zmanjšano hitrostjo omrežja (orodja brskalnika v aplikaciji nimajo omejevanja) — zgoraj je le izračun.
- Supabase (online lestvice, `game_saves`) z drugim igralcem — vse preizkušeno z `?offline=1`.
- Ročna igra z miško in dotikom na vseh 9 luknjah — celotne zanke je igral bot (`?bot=1`), dotik preizkušen na luknji 2.
- Zvok v brskalniku (pane brez zvočnega izhoda), Safari (ni cilj).

# Arkana — zbirateljska igra s kartami, 1. del (prompt 72, 12. 12. 2026)

## Načrt
- [x] Motor pravil (`engine/game.js`): čist JS, determinističen (mulberry32 v stanju), `createGame` / `legalActions` /
      `applyAction` → stanje + dogodki, `viewFor` skrije roko, obrnjene karte, vrstni red decka in RNG; pravila so parametri
      (`DEFAULT_RULES`), igralci so seznam (ekipe kot parameter `teams`)
- [x] Učinki kot JSON (`engine/vocab.js` + validator), tabela v `engine/effects.md`, `describe(card)` → slovensko besedilo
- [x] Set 1 »Zora«: 90 kart (54 bitij, 20 urokov, 16 zank; 46 navadnih, 23 redkih, 14 super, 7 ultra), slovenska mitologija
- [x] Proceduralne SVG ilustracije (`art/art.js`), lasten okvir v 3 velikostih, hrbet (lunin krog z vozlom)
- [x] 6 prednastavljenih deckov po 30 kart (en na element)
- [x] Bot Vajenec / Vešč / Mojster (< 15 ms na odločitev, ~0,65 s premora, gumb »Hitro«)
- [x] Simulacija `tests/arkana-sim.js` (Vešč : Vešč, 200 na par) — matrika v `games/arkana/README.md`
- [x] UI: meni, trening, miza (375 px, tap → pregled z gumbi, tarče, vleka na namizju), rezultati, ponovitev, izvoz dnevnika
- [x] Interaktivni vodič (5 korakov), pravila, album in tabela vseh kart, statistika z dosežki
- [x] Peskovnik za decke (filtri, krivulja, opozorila, kopija predloge, koda AK1., 20 deckov)
- [x] Zvok (Kenney + WebAudio rezerva, gumb za izklop)
- [x] Napredek online (`cloud.js`: sloti `decki`, `napredek`), hub (reportGame, XP, 7 dosežkov, naloge, advent 23. 12.)
- [x] Testi `tests/arkana.js` (27), README, CREDITS, games.json → live

## Dnevnik
- **Motor.** Akcije: mulligan, summon (z daritvami), flip, position, setCard, cast, activate (nastavljen hitri urok v
  svoji potezi), respond, pass, discard (omejitev roke 8), battle, attack, end, concede. Odzivni sklad: okno se odpre le, če
  ima igralec veljaven odziv; pass razreši sklad od zadnjega člena; preklic označi člen pod sabo. Zanke/hitri uroki se
  odzovejo le, če so bili nastavljeni v prejšnji potezi.
- **Skrita informacija.** Prva simulacija je padla na »nedovoljenem dejanju«: tarča, legalna v pogledu, ni bila legalna
  v pravem stanju (obrnjeno bitje s Krinko ali izven filtra). Zdaj se pri obrnjenih bitjih filter in Krinka preverita šele ob
  razrešitvi (`ctx.resolving`) — legalna dejanja ne izdajo, kaj je obrnjeno. uid-ji kart so naključno premešani.
- **Bot.** Težavnosti se sprva niso ločile (Mojster celo slabši). Popravki: začasne okrepitve štejejo le, če bitje še
  lahko napade; vrednost bitja glede na položaj; prioritete pri izenačenju (bot ni več brez potrebe menjal položajev);
  Mojster oceni cel načrt poteze in nasprotnikov požrešni odgovor. Rezultat: Vešč : Vajenec 61 %, Mojster : Vešč 60 %.
  Najdaljša odločitev Mojstra 11 ms (Web Worker ni potreben).
- **Ravnotežje.** Senca in Svetloba sta bili premočni, Voda in Ogenj šibka, Zemlja in Voda sta izgubljala zaradi
  praznega decka (lastno vlečenje). Več krogov uglaševanja vrednosti in deckov (seznam v kodi `cards/set1.js`,
  `decks/presets.js`). Končno: vsi pari 37–63 %, prvi igralec 50,5 %, 9,1 poteze na igralca.
- **Zvok.** Iz zipov v `D:/Git/Brainstorm/kenney/` (razširjeni v začasno mapo, zipi nedotaknjeni): Casino Audio (shuffle,
  draw, place, set, fan), Impact Sounds (attack, hit, destroy), Interface Sounds (select, spell, error), Music Jingles (win).
  Zanka in klik uporabita obstoječi `motorist/sounds/metal.ogg` in `kazino/sounds/click.ogg`; poraz in zdravljenje sta sinteza.
- **Brskalnik.** Animacija napada je čakala na `Animation.finished`, ki v skritem zavihku ne pride → dvoboj je obstal.
  Zdaj `Promise.race` z rezervnim časovnikom. Na 375 px je bila miza previsoka (vrstica urokov, prazna roka nasprotnika,
  previsoke karte nasprotnikove roke) → manjše reže, na namizju se velikost rež prilagodi višini okna (`vh`).
- **Osvežitev sredi dvoboja.** Dvoboj se po vsakem dejanju lokalno shrani (seme, decki, težavnost, dejanja). Meni ponudi
  »Nadaljuj« (dejanja se ponovno uporabijo; če se z motorjem ne ujemajo več, se zapis zavrže z obvestilom) ali »Predaj«
  (poraz s predajo, šteje v statistiko). Vodič se ne shranjuje.
- **Advent.** Vsaka live igra mora biti v koledarju 1–3× → 23. 12. (prej drugo pojavljanje Zaporedja) je »V Arkani zmagaj
  2 dvoboja« (kovanci ostanejo 50, SQL nespremenjen); `arkana:win`, `arkana:big` v `KNOWN_EVENTS`.
- **Naloge** (`games.json`, od 12. 12.): odigraj dvoboj, zmagaj 2, prikliči bitje ravni 6+, tedenska: zmagaj 5 (od 14. 12.).
- **Preverjanja.** `node tests/run-node.mjs` 512/512, `tests.html` 512/512, simulacija 200 na par uspešna. V brskalniku
  (`?offline=1`, 375×812 in 1280×800): vodič s kliki do konca (priklic, zanka, napad, odziv z zanko na napad, daritev
  4 + 3 za raven 7) in nadaljevanje do zmage; mulligan z zamenjavo karte; trening proti Vešču (nasprotnikova zanka na moj
  priklic in hitri urok kot odziv na moj napad), osvežitev sredi dvoboja → Nadaljuj; zmaga proti Mojstru s shranjenim
  deckom iz peskovnika; ponovitev dvoboja do konca; predaja; statistika in dosežki; peskovnik (kopija predloge, shrani);
  album in tabela kart. Konzola brez napak v igri in na nadzorni plošči.
- **Pomoč pri preverjanju.** Del potez v dvobojih proti Vešču in Mojstru je namesto mene odigral bot iz konzole
  (`chooseAction` na moji strani), da sem prišel do konca; posamezni mehanizmi (zanka, odziv, daritev, mulligan, predaja,
  ponovitev, osvežitev) so bili kliknjeni ročno.

## Ni bilo preverjeno
- Online način (Supabase, `game_saves` slota `decki` in `napredek`, XP, dosežki, naloge na strežniku): online stran zahteva
  nov profil, ki ga brez dovoljenja nisem ustvaril — vse preizkušeno z `?offline=1`.
- Pravi telefon (dotik, dolg pritisk v peskovniku, hitrost) — le emulacija 375×812.
- Vleka kart z miško na namizju (napisana, ni preizkušena ročno).
- Zvok (pane brez zvočnega izhoda).
- Izvoz dnevnika v odložišče (v brskalniku aplikacije dovoljenje za odložišče ni preverjeno; rezerva je okno z besedilom).
- `prefers-reduced-motion` (CSS in skrajšane animacije napisani, ne preizkušeni z nastavitvijo sistema).

# Arkana — zbirka, paketki, album, prah, 2. del (prompt 73, 12. 12. 2026)

## Načrt
- [x] `supabase/games/arkana.sql`: denarnica isker, zbirka, neodprti paketki, dnevnika, katalog kart in konfiguracija;
      RLS povsod, pisanje samo prek `private.*` (security definer) z `public` ovojnicami; migracije prek MCP, advisors
- [x] En vir resnice `games/arkana/cards/packs.js` (paketki, gospodarstvo, prah, začetni decki) → `tools/arkana-sql.mjs`
- [x] Žreb v Postgresu (`private.arkana_roll`, mulberry32) = JS `rollPack`; golden 198 primerov, md5 se ujema
- [x] Simulacija gospodarstva `tests/arkana-econ-sim.js` (cilji v testu), rezultati v `games/arkana/README.md`
- [x] Trgovina, obred odpiranja (trganje, pahljača, obrat, napetost, trenutek za ultra/duh, Odpri vse, Preskoči), povzetek
- [x] Redkosti in različice s CSS holo, nagib (miška, žiroskop, zibanje), nastavitev »Holo učinki«, reduced-motion
- [x] Album (silhuete, napredek, filtri, izdelaj/razstavi, album prijatelja), prah, začetni paket
- [x] Decki iz zbirke in peskovnik, opozorila za manjkajoče karte, nagrada isker za zmago v treningu
- [x] Hub: 5 dosežkov, 2 nalogi (`arkana:pack`, `arkana:dismantle`), offline `online_only`, dokumentacija izjeme
- [x] Testi `tests/arkana-zbirka.js` (9), zvoki Kenney, CREDITS

## Dnevnik
- **Gospodarstvo.** Prvi poskus (po predlogu prompta) je dal 90 % albuma v ~12 dneh, ker ima vsak paketek 7 navadnih.
  Dohodek znižan na 140 ✦/dan (30 dnevna, 5×12 trening, 50 menjava), izdelava 50/200 ◇; verjetnosti ostanejo po predlogu.
  Rezultat (300 igralcev): 1,49 paketka/dan, 90 % 16. dan, 100 % 64. dan (90. percentil 104.), ultra 25 % paketkov z
  varovalko. Cilj za 90 % je zato 10–30 dni (README).
- **Golden.** md5 198 izidov JS = SQL na prvi poskus (prav tako md5 konfiguracije v bazi). Karte so v SQL le kot povzetek
  (`cardData`) — cel JSON (37 KB) je bil za prenos v migracijo prevelik in ga strežnik ne potrebuje.
- **SQL napaka.** `column reference "pity" is ambiguous` v `arkana_open_pack` → spremenljivka `v_pity` (migracija
  `arkana_open_pack_fix`).
- **Goljufanje iz konzole** (DO blok kot igralec, vse povrnjeno): insert/update v tabele in klic `private.arkana_add` →
  permission denied; dvojni začetni paket `already_started`; izdelava super/ultra `not_craftable`; razstavljanje tuje,
  preveč ali negativnih kart `not_owned`/`bad_items`; 3 paketki `bad_count`; brez isker `not_enough_iskre`; nagrada za
  trening dvakrat zapored `too_fast`, napačna raven `bad_level`; 4. menjava `exchange_limit`; 6 hitrih klicev `too_fast`;
  tuja denarnica in dnevnik nevidna; varovalka pri 9 → ultra in števec 0.
- **Advisors.** Security: le obstoječe opozorilo »anonymous access« (projekt uporablja anonimno prijavo), performance:
  nov neuporabljen indeks `arkana_ledger_user_time`. Ni popravkov.
- **Brskalnik.** Obrat kart s `preserve-3d` + `backface-visibility` se je v brskalniku aplikacije sploščil (filter
  `drop-shadow` na obrnjeni karti) → po obratu se je videl hrbet ali nič. Zdaj obrat brez 3D sklada: vrtenje do 90°,
  zamenjava strani z `visibility` na polovici. `.ak-bar` je že uporabljala plošča dvoboja → napredek albuma `.ak-pbar`.
  Denarnica v junaku menija se je prekrivala s kartami → iskre v glavi igre (`.ak-iskre-chip`).
- **Preverjanja.** `node tests/run-node.mjs` 521/521, `tests.html` 521/521, simulacija uspešna. Na Supabaseu z novim
  testnim profilom (`?igralec=2`, »Tester Arkana«): začetni paket (Straža svita), odpiranje 1 (trganje z vlečenjem,
  posamičen obrat) in 5 (Odpri vse, Preskoči), osvežitev sredi odpiranja (karte ostanejo, »Zadnji paketek« pokaže vseh 5),
  varovalka (števec prek MCP na 9 → »naslednji paketek ima zagotovo ultro«, ultra s celozaslonskim trenutkom), menjava
  kovancev, razstavi 1 iz albuma (+5 ◇), album prijatelja, deck iz zbirke (le karte, ki jih imam, »imaš N«, karte, ki jih
  nimam, se ne dodajo), trening z deckom iz zbirke; `?offline=1` (»Zbirka deluje samo s povezavo«, trening dela);
  375×812 in namizje; konzola igre in dashboarda brez napak.

## Ni bilo preverjeno
- Izdelava karte v UI (premalo prahu na testnem profilu; strežnik preverjen v DO bloku) in »Razstavi odvečne« z dejanskimi
  odvečnimi kartami (testni profil jih ni imel).
- Nagrada isker po zmagi v treningu v UI (dvoboj ni bil odigran do zmage; RPC preverjen v DO bloku).
- Karta duh v obredu (redka; videz preverjen le v CSS), žiroskop in nagib na pravem telefonu (le miška/zibanje).
- Zvoki obreda (pane brez zvočnega izhoda), `prefers-reduced-motion` z nastavitvijo sistema.
- Dosežka `album-50`/`album-100` na strežniku (pogoj v kodi; testni profil ima 56 %, `album-50` bi se moral odkleniti).

# Arkana — kampanja »Dežela arkan«, 3. del (prompt 74, 12. 12. 2026)

## Načrt
- [x] Pravila pokrajin kot parametri motorja (`rules.field`: aure, `onTurnStart`, `onDestroy`; `rules.vitBy`) + validator
- [x] Osebnosti bota (agresiven, previden, zankar, kombo, kaotičen), mulligan za kombo, `random`/`reply` za uglasitev
- [x] 7 ekskluzivnih kart (set `kampanja`), `campaign/data.js` (5 pokrajin, 25 nasprotnikov, 3 izzivi, 2 trgovca, 5 skrinj,
      dialogi), `campaign/logic.js` (odklepanje, zvezdice, nagrade, omejitve, config za SQL)
- [x] Simulacija težavnosti po vozliščih (`--campaign`), uglasitev šefov; gospodarstvo s kampanjo
- [x] `supabase/games/arkana.sql`: `arkana_campaign`, `arkana_campaign_log`, RPC `campaign_state/win/chest/buy`, migraciji
      prek MCP, advisors, preizkus goljufij
- [x] UI: zemljevid (SVG, okras po pokrajini, poti, zvezdice), uvod z dialogom in izbiro decka, vrstica pravila v dvoboju,
      oblaček ob prvi daritvi, rezultati z zvezdicami in nagradami, skrinje, trgovec, album »Kampanja«, nadaljevanje po osvežitvi
- [x] Hub: XP, dogodki `arkana:camp`/`arkana:boss`, 2 nalogi, 7 dosežkov; testi `tests/arkana-kampanja.js` (13)

## Dnevnik
- **Uglasitev.** Erazem Predjamski je bil s predlogami pri 7–12 %. Vitalnost 4000/5000/8000 je dala skoraj enak izid
  (36/36/33 od 60), odločila je raven bota (Vešč 59 %, Mojster 12 %). Dodana možnost `reply: false` (Mojster brez
  nasprotnikovega odgovora) + 12 % napak + lažji deck → 27 % / 62 %. Finale z dobrim deckom je bil 30 % → v simulacijo
  dodan deck Sence (`GOOD_DECKS[5]`), Morana 24 % / 53 %.
- **Gospodarstvo.** Prvi predlog nagrad (30–70 ✦, šef 100 ✦, paketek pri vsakem 4. nasprotniku, skrinje do 2 paketka) je
  dal ≈ 44 paketkov in album v 28 dneh. Znižano na 20–40 ✦ (šef 80), paketek le pri Vili Pohorki in izzivih, skrinje po
  1 paketek → ≈ 33 paketkov, album v ~38 dneh (brez kampanje 64).
- **Goljufanje** (DO blok kot testni igralec, povrnjeno): zaklenjeno vozlišče in šef `locked`, neznano vozlišče, zvezdice
  brez bita zmage in 9 `bad_stars`, povzetek 50 KB `bad_summary`, ponovna prva nagrada ne (le ponovitev), ponovitev
  takoj po prvi zmagi — **napaka**: prva zmaga ni nastavila razmika, zato je bila takojšnja ponovitev nagrajena; popravljeno
  (`arkana_campaign_first_gap`), zdaj `too_fast`. 11. ponovitev `daily_limit`, skrinja brez zvezdic `locked`, druga
  `already_opened`, nakup brez isker `not_enough_iskre`, drugi nakup `already_bought`, neposreden insert `permission denied`.
- **Advisors.** Security: le obstoječa »anonymous access« (tudi za nove tabele, enako kot ostale), performance: nov še
  neuporabljen indeks `arkana_campaign_log_user_time`. Ni popravkov.
- **Brskalnik.** Adapter Supabase ima seznam dovoljenih RPC-jev Arkane → dodani klici kampanje. Zemljevid se je na
  namizju skrčil (SVG brez širine v flex stolpcu) → `width: 100%`. Emoji 🌫️ se v SVG besedilu ni izrisal → naslovi
  pokrajin brez emojijev. Ključi dosežkov morajo biti v `unlock('…')` dobesedni (test skladnosti).
- **Preverjanja.** `node tests/run-node.mjs` 534/534, `tests.html` 534/534, simulacija kampanje (n=100) in gospodarstva
  v ciljih. Na Supabaseu s »Tester Arkana« (`?igralec=2`): celo 1. poglavje do šefa (Škrat Pikec 3 ★ +28 ✦, takojšnja
  ponovitev »prehitro«, Medvedka poraz in zmaga, Smolar Jaka, Vila Pohorka, Škratji kralj po dveh porazih: +88 ✦,
  2 paketka, Krona Pohorja), osvežitev sredi dvoboja (nadaljevanje s pravilom in osebnostjo), skrinja (8 ★), nakup pri
  trgovcu, album »Kampanja« (1/7 + namigi šefov); prek MCP odklenjeno do kras-4 → Erazem (4000 : 5000, dodatno vlečenje;
  6 porazov s Stražo svita, zmaga z Nočno moro: +92 ✦, 2 paketka, Predjamski grad, ponovljen dnevnik da isti izid);
  `?offline=1` »Kampanja deluje samo s povezavo«; 375×812 in namizje; konzola brez napak. Poteze zame je izbiral bot
  Mojster prek `DuelView.act` (ista pot kot klik), uvod, izbira decka, roka in nagrade so bili klikani v UI.

## Ni bilo preverjeno
- Ročno igranje vseh potez s klikanjem (poteze je izbiral bot prek UI); šefi 2, 4 in 5 v brskalniku (le simulacija in testi).
- Oblaček ob prvi daritvi nasprotnika ni bil ujet na posnetku (koda se izvede ob `onEvents`).
- Dosežki `poglavje-*`, `finale`, `vse-zvezdice` na strežniku (pogoji v kodi; `poglavje-1` bi se moral odkleniti).
- Izzivi v brskalniku (omejitve deckov preverjene v testih) in zvok ob nagradi.
- Kenney Music Jingles za fanfaro šefa: ni uporabljen (zvok `craft` ob ekskluzivni karti zadošča; zip ni potreben).

# Arkana — dvoboj online in paketni turnir, 4. del (prompt 75, 13. 12. 2026)

## Načrt
- [x] Skrita informacija v motorju (`engine/hidden.js`): pogled `viewFor` brez nasprotnikove roke in decka, objava kart ob
      vlečenju, commit-reveal (`sha256(seed|deck)`, skupni seed `sha256(r_A|r_B)`), preverjanje celotne igre po koncu
- [x] `online/duel-client.js`: tekma v stanju sobe (`setState` z `expectedVersion`, ponovni poskus ob konfliktu), časovnik
      odgovora, Bo1/Bo3, nadaljevanje po osvežitvi, odhod nasprotnika (2 min → zmaga s predajo), »neveljavno« ob neujemanju
- [x] UI `ui/online.js`: lobby (koda, `?room=`), nastavitve hosta (lastni/prednastavljeni/zrcalni/peskovnik, čas, vitalnost,
      Bo1/Bo3), emoti (izklopljivi), rezultati s preverjanjem, revanša, Elo, tedenska lestvica, 4 dosežki
- [x] Strežnik (`supabase/games/arkana.sql`): `arkana_lock_deck`, `arkana_match_reveal`, `arkana_match_end` (Elo, spor),
      nagrada `arkana_reward('duel', soba)` z mejami, `arkana_sealed_*`; migracije prek MCP, advisors, preizkus goljufij
- [x] Paketni turnir (`sealed/logic.js`, `ui/sealed.js`): solo (3 boti, do 2 porazov) in soba 2–8 (vsak z vsakim / izločanje /
      švicarski, boti zapolnijo mesta), gradnja, nagrade 0/100/300/600 ✦ + bazen; simulacija `--sealed`
- [x] Offline v več zavihkih (prednastavljeni, zrcalni, peskovnik); lastni decki in sealed le s povezavo
- [x] Kenney Interface Sounds (emote, tik časovnika) v `CREDITS.md`; testi `tests/arkana-dvoboj.js`

## Dnevnik
- **Lokalni adapter.** Dva zavihka sta hkrati zapisala isto verzijo stanja sobe (oba »uspešno«) → `setState`/`pushMove`
  v `navigator.locks` (`withTabLock`).
- **Zgrešeni dogodki.** Zavihek je včasih zgrešil realtime dogodek `state` (obtičal na »Mešam karte«, v lobbyju turnirja) →
  varnostno branje stanja vsake 4 s v tekmi, lobbyju dvoboja in turnirju.
- **Hkratni mulligan** obeh igralcev se je izgubil (drugi zapis po konfliktu ni ponovil poteze) → `submit` ponovi do 4-krat;
  test. **Lažnivec** sredi igre: oba klienta sta označila »neveljavno«, tekma pa je obstala → zaključek tekme ob neveljavni igri.
- **Supabase adapter** je imel seznam dovoljenih RPC-jev Arkane brez novih klicev (»Neznan klic Arkane«) → dodani; znane
  kode napak (`no_ticket`, `weekly_limit` …) s slovenskimi sporočili (prej surova koda brez ponudbe plačila z iskrami).
- **Sobni turnir:** zaključek bazena je prehitel zadnji rezultat (strežnik zahteva 30 s razmika) → rezultati se pošiljajo po
  vrsti, zaključek počaka in dopošlje manjkajoče. Napaka med popravljanjem (komentar je pojedel `assign`) je stanje tekme
  zapisala čez celo sobo → `DuelClient` zavrne `select` brez `assign`.
- **Nagrade:** strežnik je dajal iskre tudi za zrcalni dvoboj → le `own`/`preset` (migracija `arkana_duel_reward_kinds`).
- **Advisors:** `arkana_duel_rewards` brez primarnega ključa → `id`; ostalo obstoječe (anonymous access, RLS brez politik na
  `arkana_match_decks` je namerno — tabela je le za funkcije).
- **Goljufanje** (DO blok, povrnjeno; 27 primerov): tuj deck `not_owned`, napačen hash `bad_hash`, ponarejena predloga
  `not_preset`, menjava decka sredi tekme, nagrada brez sobe/zmage, branje `arkana_match_decks` `permission denied`, razkritje
  med tekmo le hash, oba zmagovalca `disputed`, dnevna meja, dvojna nagrada; sealed: drugi vstop `already_active`, zaključek med
  gradnjo, deck izven bazena `not_in_pool`, prehiter rezultat `too_fast`, menjava decka po dvoboju, dvojni zaključek, tedenska meja.

## Preverjanja
- `node tests/run-node.mjs` 556/556, `tests.html`, `node tests/arkana-econ-sim.js` in `--sealed`.
- Offline (2 zavihka): ustvari, koda, `?room=`, konec s časom, osvežitev med potezo, odhod igralca (odštevanje → zmaga),
  zrcalni Bo3 2 : 1, peskovnik, emoti, revanša; lastni decki in sealed skriti s sporočilom; 375×812 in namizje.
- Supabase (TestAna, TestBor `?igralec=2`): dvoboj z lastnima deckoma (zaklep, razkritje šele po koncu, +30 ✦, Elo 1216/1184),
  sealed solo (vstopnica, bazen 54, 2 poraza, osvežitev, karte v zbirko), soba RTFK z 2 igralcema + 2 botoma (gradnja,
  3 krogi, dvoboj Ana–Bor online, zaključek: Ana 1 zmaga +100 ✦, Bor 0, oba 54 kart); konzola brez napak razen pričakovanih
  400 `version_conflict` (optimistični zapisi).

## Ni bilo preverjeno
- Soba s 5–8 igralci (izločanje, švicarski) v brskalniku — le testi parov in simulacija.
- Ročno igranje celih dvobojev s klikanjem (v Supabase testih so se igre končale s predajo ali časom).
- Elo osvežitev pri poražencu po popravku (ponovni klic `match_end`).

# Arkana — menjava in tržnica, 5. del (prompt 76, 13. 12. 2026, commit `4d5d6f0`)

## Načrt
- [x] Konfiguracija `games/arkana/market/logic.js` (`MARKET`: provizija 5 %, meje cen po redkosti, množitelji različic, roki,
      omejitve, sporočila) → `('market', …)` v bloku ARKANA_DATA (`node tools/arkana-sql.mjs --write`); čista logika (meje,
      provizija, veljavnost ponudbe, vpliv na decke, povprečje 7 dni, graf, filtri, pošta)
- [x] Strežnik (`supabase/games/arkana.sql`, razdelek MENJAVA IN TRŽNICA): `arkana_offers`, `arkana_listings`,
      `arkana_escrow`, `arkana_trades`, `arkana_market_history`; RPC `arkana_trade_offer/accept/decline/cancel`,
      `arkana_market_list/cancel/buy`, `arkana_market`, `arkana_trade_state`, `arkana_mail_seen`, `arkana_traders`;
      zaklep kart in isker, leni potek (3 / 7 dni) v funkcijah, omejitve 30 dejanj/min in 50 nakupov/dan, RLS
- [x] Migracije prek MCP (`arkana_market_tables`, `_helpers`, `_trade_rpc`, `_read_rpc`), advisors, scenariji
      `tools/arkana-market-check.sql`
- [x] UI `ui/market.js`: zavihki Tržnica (filtri, najnižja ponudba, Ø 7 dni, graf 30 dni, predogled z nakupom), Moji oglasi,
      Menjava (izbira igralca, album nasprotnika, sestavljalnik, protiponudba, opozorilo za decke), Pošta, Zgodovina;
      album: »Na tržnici od X ✦« in »Prodaj«; obvestila ob vstopu (toast + značka na gumbu Tržnica)
- [x] Dosežki `prva-menjava`, `prva-prodaja`, `trgovec`, `zbiratelj-duhov`; tedenska naloga »Zamenjaj ali prodaj karto
      v Arkani« (`arkana:trade`); simulacija `node tests/arkana-econ-sim.js --market`; testi `tests/arkana-trznica.js`

## Odločitve
- Meje cen (✦): navadna 5–200, redka 10–600, super 30–2000, ultra 100–8000; ultimativna ×3, duh ×5. Provizija 5 % navzgor,
  najmanj 1 ✦ (izgine). Karte kampanje (nagrade šefov) se ne menjajo in ne prodajajo — le komplet Zora.
- Ponudba ima vsaj eno karto (ne samo isker — sicer bi menjava postala skriti prenos valute), do 10 kart in 2000 ✦ na stran,
  sporočilo le iz prednastavljenih. Protiponudba zapre staro ponudbo (vrne zaklep) in odpre novo.
- Sprejem preveri, da ima prejemnik zahtevane karte/iskre; če ne, napaka in ponudba ostane odprta.
- Obvestila le v igri (hub nima mehanizma na nadzorni plošči); toast največ 3, dedupe na napravo.

## Dnevnik
- **Hub je zavrnil nove klice** (»Neznan klic Arkane: market«) — seznam `ARKANA_RPC` v Supabase adapterju → dodani,
  izvožen in testiran. Kode napak tržnice niso bile v `KNOWN` (drugi hkratni nakup je prišel kot `error`) → dodane, test.
- **Klik na »Pošlji ponudbo« se je izgubil** po vnosu isker: `change` ob blur je na novo izrisal obrazec → iskre se berejo ob
  `input`, osveži se le stanje (napake + gumb).
- **Graf cen ni bil viden:** razred `.ak-spark` že obstaja (delec iskrice, `position: fixed`, izginjanje, skrit na telefonu)
  → `ak-pspark`; ena točka je zdaj vidna (večja pika + osnovna črta). Predogled oglasa ima gumb »Kupi za X ✦«.
- **Dosežek »Prva prodaja« se ni zapisal:** hkratna vpisa dveh dosežkov → `deadlock detected` v sprožilcu kovancev →
  odklepi tržnice zaporedno.
- SQL: alias `day` → `dy`; primerjava sestavljenih vrstic → `id in (select …)`.
- Besedila brez spola (»Ponudba sprejeta: X«, »Ni odprtih poslanih ponudb«, »Objavi prvega«), sklanjanje »1 novo / 2 novi /
  3 nove / 5 novih v Pošti«, značka »manjka« ne čez celo vrstico.

## Preverjanja
- SQL scenariji (`tools/arkana-market-check.sql`, MCP, vse povrnjeno): `ARKANA_MARKET_OK karte 150, iskre 2000 → 1992
  (provizija 8)` — zaklep, vse goljufije (tuje/premalo kart, kampanja, meje cen, lastni oglas, brez isker, dvojni sprejem,
  dvojni nakup, rate_limit, daily_limit), protiponudba, sprejem brez kart (ponudba ostane), vrnitve ob zavrnitvi/preklicu/poteku,
  ohranitev vsote kart in isker (minus provizija). Kot `authenticated`: pisanje v tabele in klic `private.*` → `permission denied`,
  tuje ponudbe in zaklepi nevidni.
- Advisors: le obstoječe vrste opozoril (anonymous access, leaked password) in INFO o še neuporabljenih indeksih.
- `node tests/run-node.mjs` 568/568, `tests.html`; `node tests/arkana-econ-sim.js --market`: paketki 102 % ritma brez
  tržnice, 100 % albuma dan 48 (brez 60), odtok provizije 0,32 % dohodka.
- Supabase, TestAna + TestBor (`?igralec=2`): ponudba (iskrica + 20 ✦ ↔ Zmaj; 430 → 410) → protiponudba (zahteva 60 ✦; stara
  zaprta, 20 ✦ vrnjenih) → sprejem (370 ✦, dosežek, Bor +60); oglas Ledeni velikan 150 ✦ → nakup (Bor +142, provizija 8);
  hkratni dvojni nakup (Promise.all) → en uspe, drugi `not_available`; potek oglasa (MCP `expires_at` v preteklost) → karta
  vrnjena, »Oglas je potekel« ob vstopu; obvestila ob vstopu (Nova ponudba / Protiponudba / Prodano), značka Pošta;
  Pošta in Zgodovina, tržnica z grafom in predogledom, sestavljalnik na 375×812 in namizju; album »Na tržnici od 180 ✦«.
- `?offline=1`: Tržnica »Deluje samo s povezavo«, konzola brez napak.

## Ni bilo preverjeno
- Hkratni nakup dveh *različnih* kupcev (testna sta bila le dva igralca; preizkušen dvojni klic istega kupca in SQL scenarij).
- Dosežka `trgovec` (10 prodaj) in `zbiratelj-duhov` v brskalniku — le logika in SQL števci.
- Opozorilo o decku v brskalniku (logika `deckImpact` je testirana).

# Kazino — AI simboli in ozadja avtomata (PREGLED-GRAFIKE točka 4, 13. 12. 2026, commit `fc6c5b6`)

## Narejeno
- 14 slik iz Codexa (~9 % 5-urnega okna, 2 zagona + preizkus): 10 simbolov 384 × 384 s prozornim ozadjem (`art/simboli/`),
  Zlatorog čez cel kolut 512 × 1536 (`art/visoki/`), ozadja 1200 × 800: osnovna igra, brezplačni vrtljaji, bonus (`art/ozadja/`).
  Opisi in skupni slog v `games/kazino/art/opisi.js`; vse slike pregledane (`review.json` ok).
- `render/art.js`: slika zamenja vsebino `<symbol>` šele, ko se naloži (vse celice in tabela izplačil se posodobijo same), napisa
  WILD/BONUS in okvir wilda nariše igra; ozadja kot `--kz-bg-*` + `has-bg-*`, koluti postanejo prosojni. SVG in prelivi ostanejo rezerva.
- Stikalo »Grafika: Slike / Klasična« v Pravilih (lokalno `kazino:art`), slika tudi na kartici avtomata v predsobi.
- `tools/art.mjs`: `spec.alpha` (navodilo Codexu za prozorno ozadje, opozorilo v manifestu, `imageHasAlpha`) + testi.
- Pregled brez prijave: `games/kazino/art/pregled.html` (pravi `Reels`, stikala, brezplačni, bonus).

## Preverjanja
- `node tests/run-node.mjs` zelen; pregled na namizju in telefonu (375 × 812): slike, preklop na SVG in nazaj, ozadje
  brezplačnih in bonusa; `games/kazino/?offline=1` brez napak v konzoli.

## Ni bilo preverjeno
- Pravi avtomat s prijavo (Kazino je samo online) — isti `Reels` in CSS kot v pregledu; kartica v predsobi ni videna.

# Alu obramba — mreža, stroji, rjavci, svetova 1–2, 1. del (prompt 81, 15. 12. 2026, commit `475a09e`)

## Načrt
- [x] Simulacija 30 Hz z ukazi, hash, ingoti, 13 strojev (+ kondenzatorska celica), 11 rjavcev, viličarji, kupi odpadkov
- [x] Kampanja: Livarna in Nočna izmena, 20 nivojev v JSON, tekoči trak (1-5), rešilna izmena (2-5), zvezdice in cilji
- [x] Izbira strojev, Priročnik, pisma rjavcev, vijaki in skladišče, prosta igra (seme, povezava), dnevni izziv z lestvico
- [x] Izris na canvas (klasični slog) + AI slike, obrnjena mreža na telefonu, Kenney zvoki + sintetična rezerva, glasba
- [x] Avtopilot, `tools/alu-obramba-tune.mjs`, `?debug=1`, `?demo=1`
- [x] Napredek online (`game_saves` prek `shared/progress.js`), 9 dosežkov, 4 naloge, adventno okence, testi, dokumentacija

## Dnevnik
- **Stanje je čist JSON** in naključje hrani v sebi (`st.rng`), zato kopija sredi igre teče enako. To potrebujeta prompta 83 in 84.
- **Vijaki se računajo** iz nivojev in nakupov in se ne seštevajo ob združitvi dveh naprav, zato se ne podvojijo.
- **Uglaševanje z avtopilotom** (`tools/alu-obramba-tune.mjs`): vsak nivo s stroji, ki so takrat odklenjeni, in 6 režami.
- **AI slike imajo različne prazne robove**, zato so stroji lebdeli nad sencami: `visibleBox` v `art.js` poravna vidni del na tla.
- **Trak nima ingotov s stropa** (`sky: false` za nivoje z `belt`), ker tam nimajo namena.
- **Izbira strojev** začne z zadnjim naborom in prosta mesta dopolni s predlogom, da igralec ne začne s praznimi režami.
- **Naloge imajo `from`** (16. in 21. 12.), da se današnje ne spremenijo.
- **Adventni koledar** zahteva vsako igro vsaj enkrat: 18. dan je zdaj »Zmagaj 2 nivoja Alu obrambe« (prej kratka proga Hrčkove
  krogle, ki ostane na 9. dan); kovanci enaki (40), SQL brez sprememb.
- **Grafika:** 30 slik Codexa (27 enot: stroji, rjavci, viličar, mojster Jože; 2 hali; naslovna v hubu), vse pregledane; uporabnik jih je potrdil 15. 12. 2026.
- **Namigi za začetnike** (`hints.js`, dodano po 1. delu): osem enkratnih namigov ob prvi uporabi (celica, zbledel ingot, viličar, velik val,
  izgubljen stroj, zvezdice, odstranjevalec, hitrost), po 7 s in samo, ko ni drugega napisa; pokazani so v napredku (`tips`), zato se
  na drugi napravi ne ponovijo. Dnevni izziv pred končanim 1-1 opozori, da šteje prvi poskus, in ponudi nivo 1-1.

## Preverjanja
- `node tests/run-node.mjs` in `tests.html`: 609/609 (28 novih). Avtopilot: kampanja 20/20, dnevni 195–196/200.
- Samodejni igralec s pravimi kliki v brskalniku odigral in zmagal 1-1, 1-2, 1-5, 1-7, 1-10, 2-1, 2-5, 2-10 (namizje 1280×800,
  telefon 375×812 in 812×375). Poraz, pavza, vlečenje kartice, odstranjevalec, pobiranje s potegom, prosta igra, dnevni izziv.
- Napredek preživi osvežitev; konzola brez napak v igri in na nadzorni plošči (`?offline=1`).
- Polna mreža + 40 rjavcev: izris 0,6–0,8 ms na sličico (1920×1080, 375×812@3x); s ×6 upočasnjenim procesorjem 3,1 ms.

## Ni bilo preverjeno
- Pravi telefon (dotik, temperatura, zvok); zvokov nisem slišal, preverjeno je le, da se naložijo in predvajajo brez napak.
- Način s prijavo: sinhronizacija v `game_saves` med dvema napravama in dnevna lestvica v Supabaseu (testirano lokalno in z enotskimi testi).
- Težavnost s pravimi igralci.

# Alu obramba — svetovi 3–5, šef, načini in uganke, 2. del (prompt 82, 16. 12. 2026, commit `db189d6`)

## Načrt
- [x] Svetovi Hladilni kanal, Dimna hala, Streha hale (30 nivojev), 13 strojev in 11 rjavcev (s šefom), podloge, dim, voda, loki, nevihta
- [x] Šef Rjasti kolos s tremi fazami, konec v šestih slikah, Nadurno delo za vseh 50 nivojev
- [x] Nadgradnje strojev (6), trajne izboljšave, videz kartic; Priročnik s statistiko
- [x] Izzivi: Preživetje (4 tereni, shranjena izmena), 8 mini-iger, uganke Razbij zaboje in Obrnjena izmena (9 + 9 in neskončna vrsta)
- [x] Dnevni modifikator od 16. 12., dosežki, naloge, glasba svetov, zvoki, namigi
- [x] Napredek v 2 (združljiv z v 1), testi, uglaševanje, dokumentacija
- [x] AI slike: 30 enot, 3 hale, šef, 4 slike konca (uporabnik jih je potrdil 16. 12. 2026)

## Dnevnik
- **Napredek v 2** vsa nova polja doda starim zapisom (`sanitize`); ključi nivojev in vijaki ostanejo enaki. Rekordi Preživetja, mini-iger in ugank se
  združijo z največjo vrednostjo, shranjena izmena ima števec, zato se končana izmena ne vrne z druge naprave.
- **Dve vsiljeni kartici** v Nadurnem delu sta žreb iz imena nivoja. Kjer avtopilot z njima ne zmaga, je v `modes.js` naslednji žreb (`SKIP`).
- **Avtopilot je v Nadurnem delu in Preživetju meril z osmimi režami** (dve kupljeni), v kampanji s šestimi. S šestimi v Nadurnem delu izgubi 6 nivojev od 50.
- **Uganke se pred prikazom preverijo:** generator vzame prvo uganko, ki jo reševalnik reši (zaboji ~10 ms, obrat 10–280 ms).
- **Nadurni 5-10** je dobil 500 začetnih ingotov več; prej ga avtopilot ni zmagal.
- **Izbira strojev s 27 karticami** je na telefonu presegla zaslon; seznam se zdaj pomika, gumb za začetek ostane viden.
- **Ekstruder** je bil na prvi AI sliki prenizek, zato je bil narisan še enkrat.
- **Tedenska in skupna dnevna lestvica** mešata dneve z različnimi pravili (tako je bilo že v 1. delu); za tekmovanje je smiselna današnja.

## Preverjanja
- `node tests/run-node.mjs` in `tests.html`: 630/630 (20 novih za 2. del). Avtopilot: kampanja 50/50 (105 zvezdic), Nadurno delo 50/50 (106), mini-igre 8/8,
  uganke 18/18 in 200 + 200 semen generatorjev, Preživetje 29–43 valov v testu, dnevni 190/200 (95 %).
- Ekonomija: prva nadgradnja po 14 nivojih, vse po 74 od 100 (kampanja in Nadurno delo), brez ponavljanja nivojev.
- V brskalniku (`?offline=1`): z avtopilotom 3-4, 3-7, 4-7, 4-9, 5-6, 5-10 do konca, Preživetje do 27. vala s shranitvijo in nadaljevanjem, mini-igri Kegljanje in Tema,
  uganki zaboj-1 in obrat-1 do rezultata; s kliki nakupi, postavljanje, nadgradnja na stroj, del obeh ugank.
- Napredek iz 1. dela (v 1) se naloži in nadaljuje pri 3-1. Klasična grafika vseh strojev in rjavcev. Konzola brez napak v igri in na nadzorni plošči.
- Telefon 375×812 in 812×375 ter namizje 1280×800. Izris 0,7 ms (šef), 0,8 ms (poln dim; telefon @2x 0,8 ms), simulacija do 0,03 ms na korak.

## Ni bilo preverjeno
- Pravi telefon (dotik, toplota) in počasnejši procesor; FPS je izmerjen le v podoknu brskalnika na tem računalniku.
- Zvoki in glasba: naložijo in predvajajo se brez napak, poslušal jih nisem.
- Način s prijavo: prenos napredka med napravama in lestvice na Supabaseu (samo lokalno in z enotskimi testi).
- Celotna kampanja s človeškim igralcem. Težavnost je uglašena z avtopilotom, ki na strehi in v vodi igra slabše kot človek.
- Šest od osmih mini-iger in 16 od 18 ugank je odigral samo avtopilot v testih, ne v brskalniku.

# Alu obramba — animacije Rjastega kolosa (16. 12. 2026)

- Samo izris (`render/world.js`: `bossPose`, `MOVES`, `bossAttack`); simulacija, uravnoteženost in zapisi ostanejo enaki.
- Zadnjih 0,8 s pred napadom zamahne in peč zagori; pred preobremenitvijo se trese in spušča paro. Štirje gibi: poskok (pošlje rjavce),
  met soda z roko, izstrelitev kisline iz peči, dvignjena roka in blisk iz luči (strela). Rjavci, sod in krogla vidno priletijo iz kolosa.
- Leva roka je izrezana iz obstoječe slike (brez nove grafike); pri klasični grafiki se premika celo telo.
- Preverjeno v brskalniku po sličicah (1280×800 in 375×812), izris 1 ms. Na pravem telefonu ni preverjeno.

# Herodle — Vsiljivec, Časovni trak in ultra dan (prompt 68, 17. 12. 2026, commit `8426cb5`)

## Načrt
- [x] Generatorja `oddone.js` in `timeline.js` (čista logika, preverjanje enoličnosti na 2000 seedih)
- [x] Načina `modes/vsiljivec.js` in `modes/trak.js`, skupni zaključek `puzzle-end.js`, zavihka v skupini »Uganke«
- [x] Arhiv, vadba, Herodex (👁️ videni), statistika, lestvica, deljenje, »Deli vse«
- [x] Ultra dan 💎, 4 dosežki, 3 naloge
- [x] Supabase: tabeli, RPC-ji, uvoz 365 dni s skrivnim seedom, varnost
- [x] Testi (`tests/herodle7.js`) in dokumentacija

## Dnevnik
- **Zavajajoča podobnost velja za vseh pet.** Prompt je predlagal kategorijo, ki velja za vsiljivca in 3 od 4 članov. Takrat bi bil drug lik
  enako pravilen odgovor, kar krši zahtevo po enoličnosti, zato je ta zahteva dobila prednost.
- **Začetek 17. 12. 2026** (`MODES_V4_FROM` = `private.herodle_v4_from()`); prej načinov ni v zavihkih ne v arhivu.
- **Uvoz** je šel po delih v začasno tabelo v shemi `private` (52 delov s kontrolno vsoto), ki je izbrisana. Povzetek ugank v bazi se
  ujema z lokalnim. Seed ni nikjer shranjen; za naslednje obdobje se vzame nov.
- **Izgubljen odziv na zadnji odgovor:** igra je uganko štela za končano na drugi napravi in rezultata ni oddala. Odkrito pri spletnem
  preizkusu, popravljeno v obeh novih načinih in nato še v Skupinah (`game.sent`; zmaga, poraz, osvežitev, druga naprava).

## Preverjanja
- `node tests/run-node.mjs` 646/646 (po zadnjem popravku) in `tests.html` 646/646 (pred popravkom `game.sent`).
- Brez povezave: oba načina, osvežitev sredi runde, vleka z miško in umetnim dotikom, ▲▼, zaklepanje, ponovljen poskus, poraz, arhiv, vadba,
  5/5, ultra dan, deljenje; dan pred začetkom (7 starih načinov se odpre); 375×812, 412 px in namizje, pet tem. Konzola brez napak igre.
- Na Supabaseu s testnim profilom: pred odgovorom odgovori strežnika nimajo vsiljivca, kategorije ali vrstnega reda; tabeli nista berljivi;
  ponovljena runda `already_answered`, jutri `future_date`, razkritje danes `not_past`; statistika dneva, točke, dosežki; osvežitev obnovi stanje.
- Pravila SQL (ponovitev, neveljaven vrstni red, konec, razkritje preteklega dne) v razveljavljeni transakciji.
- `get_advisors`: za novi tabeli le »RLS brez politik« (INFO, namerno, kot pri ostalih ugankah Herodla); brez novih opozoril.
- Testni profil in njegove vrstice so izbrisani, uganke so ostale.

## Ni bilo preverjeno
- Pravi telefon (dotik, vleka s prstom, zvok).
- Arhiv novih načinov s povezavo v brskalniku (prvi pretekli dan bo šele 18. 12.; RPC je preverjen v SQL).
- Ultra dan in lestvica z več igralci na Supabaseu; preizkušeno je le brez povezave oziroma z enim profilom.
- Težavnost s pravimi igralci.

# Herodle — zgodbe ekip, grb, značke in holo karte (prompt 70, 17. 12. 2026, commit `2ea971e`)

## Načrt
- [x] `teams.js`: 20 zgodb ekip (≥ 3 liki), grb in barva, naše besedilo; dejstva iz podatkov (`collection.teamFacts`)
- [x] Pravilo odklepa (`unlockedTeams`: vsi štejoči liki ≥ 🥉, dvomljivi člani ne štejejo), mreža ekip v Herodexu, okno zgodbe
- [x] Trenutek odklepa (okno, fanfara, komentator, »Preberi«), tihi prvi zagon z enim toastom
- [x] Dosežki `zgodba-1`, `zgodbe-5`, `zgodbe-10`, `zgodbe-vse`, XP 15 na ekipo, kovanci 20/40/80, značke v trgovini, naloga `w-team-story`
- [x] Grb igralca (sinhroniziran ključ `emblem`) v »Prijatelji danes«, primerjavi s prijatelji in na karti; `herodle_herodex_counts` + `teams`, `emblem`
- [x] Holo karte za 🥇 (sijaj iz palete, kazalec / nagib, redkost iz `fame`), »🖼️ Deli karto« (canvas 600 × 840), filter »✨ Holo«, `holo-10`, `holo-redka`
- [x] Testi (`tests/herodle8.js`), migracija, dokumentacija

## Dnevnik
- **20 ekip:** Inhumans (1 lik) in Rogues (2) sta pod mejo in ostaneta le filtra »Manjše ekipe«. Noben lik nima `teams` v `unsure`, zato
  pravilo za dvomljive člane zaenkrat ničesar ne spremeni; test ga preveri z izmišljenim likom.
- **Brez imen članov v zgodbah** (test preveri ime, alter ego in vzdevke kot cele besede), da zaklenjena kartica ne izda manjkajočih.
- **Značka »Legenda ekip« je epska, ne legendarna:** legendarna značka s ceno 0 ruši test ekonomije (vse legendarne so naprodaj).
- **X-Men grb** je moder (#5c6bc0), ker je rumen izgledal kot zlati okvir »vse na 🥇«.
- **Sijaj:** prvi poskus (konični preliv) je bil na kartici Dosje premočan, zdaj je mehak linearni preliv v načinu `soft-light`.
- **Okno odklepa** se je pri testu zaprlo pred klikom (12 s), zdaj čaka 20 s.
- `ui.leaderboard` ima novo možnost `nameHint` (HTML za imenom), opisano v `shared/README.md`.
- Migracija `herodle_p70_zgodbe_grb` (funkcija `herodle_herodex_counts` in 3 značke v `shop_items`) je uveljavljena prek Supabase MCP.

## Preverjanja
- `node tests/run-node.mjs` 656/656 in `tests.html` 656/656 (tudi 254 kart, narisanih v canvasu).
- Brez povezave, testni profil: 30 dni zgodovine → ob osvežitvi en toast »Odklenil si 5 zgodb ekip« (Fantastic Four, Hydra, Black Order,
  Young Avengers, Batova družina), dosežki in +20 🪙; nato `record('cyclops')` → okno »📜 Nova zgodba: X-Men«, »Preberi« odpre zgodbo.
  Skupaj 6 zgodb. Mreža, zaklenjene kartice (brez imen), zgodba, člani → Dosje in nazaj, grb, holo kartica, filter Holo 31/31, prenos
  karte PNG, pregled kart v canvasu, rešena današnja Klasika → holo kartica Dosje in grb v »Prijatelji danes«, lažni lokalni prijatelj z grbom.
- Značke v trgovini (Kronist odklenljiva po dosežku, ostali dve zaklenjeni). Telefon 375×812, namizje, teme. Konzola brez napak v igri in na nadzorni plošči.
- Supabase: RPC vrne le `user_id`, `n`, `teams`, `emblem`; v razveljavljeni transakciji drug profil vidi `{ n: 88, teams: 1, emblem: "Hydra" }`
  in nobene vrstice zbirke. V bazi ni ostal noben testni podatek. `get_advisors` (security, performance): nič novega.
- Prebranih vseh 20 zgodb; popravljen en nejasen stavek (Black Order).

## Ni bilo preverjeno
- Brskalnik s prijavo na Supabase in dvema profiloma (grb prijatelja, `teams` s strežnika v UI, značke v garderobi s povezavo) — le SQL.
- Emulacija `prefers-reduced-motion` (le pregled kode), pravi telefon: nagib, dotik, `navigator.share` z datoteko, kopija slike v odložišče.
- Tedenska naloga `w-team-story` v živo (velja od tedna 21. 12. 2026).

# Jamar — platformer s kijem, 1. del (prompt 85, 18. 12. 2026, commit `ffb1223`)

## Načrt
- [x] Splošen motor ploščic (`engine/`): mreža z legendo, celoštevilska fizika, premične ploščadi, kamera
- [x] Gibanje (coyote, buffer, spremenljiv skok, počep, plezanje), kij, udarec navzdol z odbojem
- [x] Hrana, kvota, nizi, zaloga vasi, bonusi, črke J-A-M-A-R, skrivnosti, kontrolne točke
- [x] 8 sovražnikov, šefa Rilec in Godrnjač, 6 nivojev + bonus soba
- [x] Orodje `tools/jamar-levels.mjs` (`--check`, `--stats`, `--ascii`, `--solve`), skriptne rešitve vseh nivojev
- [x] Pot, Nadaljuj, izbira nivoja z medaljami in ghostom, vadba, posnetki, napredek v `game_saves`
- [x] Pikselna grafika iz kode, FM zvok (`shared/retro/fm.js`), kontrole na dotik in plošček
- [x] Vpis v hub (11 dosežkov, 4 naloge, naslovna slika), testi (`tests/jamar.js`, 33), dokumentacija, dopolnjeni prompti 86, 87 in 36

## Dnevnik
- **Brez adventnega koledarja** (želja uporabnika, koledar je pri koncu): `tests/advent.js` ima izjemo `LATE = ['jamar']`.
- **Dosegljivost s pravo fiziko:** `nav.js` ne ocenjuje skoka, ampak poganja makre skozi `movePlayer` pri 90 % hitrosti. Isti graf vodi reševalnik.
- **Rešitve v človeškem tempu:** bot nivo reši v 67–111 s, zato rešitve po ciljih počakajo, da so v oknu 2–4 min. Medalje so iz hitrih rešitev (zlato ×1,2, srebro ×1,55).
- **Točke ob smrti** se vrnejo na kontrolno točko, sicer bi se jih dalo nabirati s smrtmi.
- **Naslovna slika** je iz Codexa (ImageGen), uporabnik jo je potrdil 18. 12. 2026.
- `shared/retro/font.js` sprejme tudi CSS barve in ima nove znake (puščice, —, \\).

## Preverjanja
- `node tests/run-node.mjs` in `tests.html` 689/689; `jamar-levels.mjs --check`: vseh 7 nivojev v redu.
- Brskalnik, `?offline=1`: cela Pot (vseh 7 nivojev, oba šefa, zgodba, rezultati) in nivo 1-1 z dogodki tipkovnice po skriptni rešitvi (pospešeno); Pot do konca igre,
  Nadaljuj, vadba, ghost, `?replay=` (točke se ujemajo, pokvarjena koda), `?demo=`, `?debug=1` z obema šefoma, premor, gumbi na dotik (poslani dogodki).
- Velikosti 375×812, 812×375 in namizje. Konzola brez napak v igri, na nadzorni plošči, v Kamnitem kolesu, Svetišču in Patrulji.

## Ni bilo preverjeno
- **Človeško igranje:** občutek skoka, težavnost in zabavnost. Nivoje so igrali bot in skriptne rešitve, ne človek v realnem času.
- Zvok na uho (glasba in učinki), pravi telefon (dotik, cel zaslon), igralni plošček.
- Prijava na Supabase: lestvice, nalaganje in združevanje napredka v živo (le testi pravil in offline adapter).
- `prefers-reduced-motion` (le pregled kode).

# Jamar — 2. del: Ledena doba, Vulkan, Požeruh, menjalec, dnevni nivo, ghosti (prompt 86, 19. 12. 2026, commit `f9c6d9f`)

## Načrt
- [x] Ledena doba (3-1 do 3-3): led, sneg, klanci, plavanje s sapo, tanek led, ledene sveče, šef Sablozob
- [x] Vulkan (4-1 do 4-3): lava, potopne in krhke ploščadi, gejzirji, pepel, let s pterozavrom, dvigajoča se lava, šef Ognjerog
- [x] Požeruhov brlog (5-1): lov, boj v treh fazah, konec zgodbe, špica, DRUGI LOV (2. krog)
- [x] Vaški menjalec: zaloga vasi in 6 trajnih nadgradenj, napredek v `game_saves`
- [x] Dnevni nivo iz 48 kosov in 8 koncev, prvi poskus na lestvico, nato vadba
- [x] Ghosti prijateljev: `supabase/games/jamar.sql`, do 3 hkrati, predvajanje z lestvice
- [x] Kozmetika (6 krzen, 5 kijev, 4 sledi), 10 novih dosežkov, 4 nove naloge (veljajo od 21. 12. 2026), oznaka `daily`
- [x] Testi (`tests/jamar2.js`, 23), README, prompt 87 dopolnjen

## Dnevnik
- **Uporabnik je potrdil gibanje** (»Dobro je, pusti«) in **postopno težji** potek. Vrednosti 1. dela so nespremenjene, stari posnetki in ghosti veljajo.
- **Sovražniki 2. kroga** (`round2: true`) niso v hashu nivoja, zato je JSON nivoja en sam za oba kroga.
- **Časovne lestvice, medalje, ghosti in dnevni nivo so brez nadgradenj**; tek z nadgradnjami šteje le za napredek.
- **Dnevna lestvica** v eni številki hrani točke in kot razsodnika čas (`dailyBoard`).
- **Zaloga** je par števcev `{in, out}`: združevanje dveh naprav ne podvoji porabe.
- **Supabase:** migraciji `jamar_ghosts` in `jamar_shop_items` sta pognani. `jamar_save_ghost` preizkušen v razveljavljeni transakciji (boljši in slabši čas, nemogoč čas,
  neznan nivo, neposreden vpis zavrnjen). Advisors: le enake vrste opozoril kot pri drugih igrah.
- Med preizkusom popravljeno: okno menjalca je bilo na ozkem zaslonu preširoko.

## Preverjanja
- `node tests/run-node.mjs` 712/712 (dobre 4 min, prej približno 2,5), `tests.html` 712/712.
- `jamar-levels.mjs --check`: vseh 14 nivojev v redu v obeh krogih. `--daily 300 --bot 100`: 300/300 poštenih, bot konča 99/100 (pade le 23. 12. 2026, ledena tema).
- Skriptne rešitve vseh nivojev in štirih nivojev 2. kroga (1-1, 2-1, 3-1, 4-1).
- Brskalnik z `?offline=1`, poslani dogodki tipkovnice, pospešeno: dnevni nivo do konca (prvi poskus na lestvico, drugi vadba), ghosti z `?igralec=2`, izbira in predvajanje z
  lestvice, 5-1 do konca → zgodba → špica → menjalec z nakupom → začetek 2. kroga, kozmetika v igri in trgovini, nadzorna plošča.
- Velikosti 375×812 (z dotikom), 812×375 (z dotikom) in 1280×800. Konzola brez novih napak.

## Ni bilo preverjeno
- **Človeško igranje:** težavnost novih nivojev, občutek leta, plavanja in boja s Požeruhom. Igrali so bot in skriptne rešitve.
- **Cel 2. krog:** rešitev za 4-3 bot ni našel (»arena ni dosežena«), za nivoje brez rešitve je preverjena le poštenost (dosegljivost in hrana).
- Zvok na uho, pravi telefon, igralni plošček.
- Prijava na Supabase v živo: ghosti, dnevna lestvica in združevanje napredka med dvema napravama (le SQL in offline adapter).

# Nočna straža — prototip ene bitke (serija nocna-straza, faza 01, 19. 12. 2026, commit `73f75f5`)

Prompt: `prompts/nocna-straza/01-prototip.md`. Stanje: **prototip igralen, čaka uporabnikova odločitev** (nadaljuj / popravi / opusti).
Igra: `prototypes/nocna-straza/` (ni v `games.json`), `?seed=` ponovi bitko, `?postavitev=A|B|C` izbere postavitev.

- Pravila (`rules/`) so čista in ločena od prikaza (`view/`); predogled je ista koda kot izvedba. Uglašene številke, simulacija in
  odstopanja od prompta so v dnevniku v `prompts/nocna-straza/NACRT.md`.
- **Odprto:** previdni bot zmaga v vseh bitkah (cilj 60–90 %), brezskrbni v 94 %. Ostali cilji uglaševanja so doseženi.

## Preverjanja
- `node prototypes/nocna-straza/tests/run-node.mjs` 49/49, `--sim 200`; `node tests/run-node.mjs` 712/712.
- Brskalnik: cele bitke z botom skozi vmesnik (vse postavitve; poraza izzvana s čakanjem), ena odigrana ročno skoraj do konca; po vsakem dejanju se prikaz ujema s stanjem.
- Dotik na 375×812: 340 tarč in 532 puščic v obeh pogledih, vse zadete prav (posneti dogodki). Poteg, razveljavitev.
- Velikosti 375×812, 375×600, 740×360 in 1280×720. Konzola brez napak.

## Ni bilo preverjeno
- **Ali je zabavno:** to odloči uporabnik. Občutek udarca v polni hitrosti (brskalnik v aplikaciji je risal le okoli 19 sličic na sekundo).
- Zvok na uho, vibracija, pravi telefon in `prefers-reduced-motion`.

# Hrčkova dirka — dirka hrčkov v živo (prompt 19, 20. 12. 2026, commit `b5b36ab`)

Prompt: `prompts/19-krogla-dirka.md`. Igra: `games/dirka/` (pravila, protokol in format prog: njen README).

## Načrt
- [x] Skupna želvica `tools/lib/track-turtle.mjs`, generator `tools/dirka-tracks.mjs` s preverjanjem, 5 prog (ena krožna)
- [x] Simulacija dirke, boti z linijami, startna mreža, točke, cilj z delčkom koraka, foto finiš
- [x] Načina Ghosti in Trki, sunek, turnir treh prog, 1 ali 2 kroga, vadba z boti
- [x] Omrežje: prenos hosta, osvežitev hosta in igralca, odsotni igralci, samo zaslon (TV)
- [x] HUD, kamera, kontrole za PC in telefon, lestvica na progo, XP, 7 dosežkov, 4 naloge (veljajo od 21. 12. 2026)
- [x] Povezave iz Krogle in Rušilca, testi (`tests/dirka.js`, 17), dokumentacija

## Dnevnik
- **Samostojna igra, ne način Krogle:** svoja kartica, sobe, lestvice in naloge; Krogla ostane singleplayer.
- **Napredek namesto `physics.step`:** kontrolna točka Krogle ima polmer 0,75 m, proge pa so široke do 7 ploščic. Dirka zato uporablja
  `stepBody` in `advanceWorld`, točke in cilj pa meri po razdalji ob poti. `physics.js` je nespremenjen.
- **Obstoječe igre:** v `games/rusilec/view.js` je dodan neobvezen `ghost` pri krogli, v menijih povezava. Pričakovane vrednosti
  njihovih testov so nespremenjene. `node tools/frnikole-tracks.mjs` po izločitvi želvice zapiše enake JSON-e.
- **Časi s sunkom** ne gredo na lestvico; dva kroga imata svojo lestvico.
- **Ultra brez AO:** senčenje v kotih je ob imenih in prosojnih ghostih risalo črne črte, zato je v tej igri izklopljeno.
- **Adventni koledar** je nespremenjen: dirka je v testu na seznamu poznejših iger (odločitev uporabnika z 18. 12. 2026).
- **Naslovna slika** za kartico je iz Codexa (ImageGen), dodana 20. 12. 2026.

## Generator prog
`node tools/dirka-tracks.mjs --check` (40 dirk 8 botov s trki na progo), vseh 5 ✓:

| Proga | Dolžina | Autopilot glavna / druga pot | Zadnji od 8 botov | Padcev na dirko | Največ zmag enega slota |
|---|---|---|---|---|---|
| Vrtni spust | 267 m | 43,1 / 47,0 s | ≤ 104,2 s | 0,7 | 8 od 40 |
| Velika kuhinja | 253 m | 42,8 / 47,0 s | ≤ 87,4 s | 0,2 | 7 od 40 |
| Nočna izmena | 254 m | 41,4 / 44,4 s | ≤ 89,9 s | 0,3 | 7 od 40 |
| Ledeni greben | 268 m | 42,2 / 45,8 s | ≤ 90,7 s | 0,4 | 7 od 40 |
| Neonski krog | 287 m | 47,5 / 51,0 s, krog 46,3 s | ≤ 114,6 s | 0,5 | 7 od 40 |

## Preverjanja
- `node tests/run-node.mjs` 727/727, `tests.html` 727/727.
- `node tools/frnikole-tracks.mjs --check --sims=80`: enaki rezultati kot pred spremembo, vse ✓.
- Brskalnik z `?offline=1`, trije odjemalci hkrati (trije okvirji ene strani, vsak s svojo identiteto; namizni pogled in 375×812),
  vozil jih je testni autopilot:
  - Ghosti z 2 botoma: soba, vstop s kodo in prek `?room=`, odhod hosta sredi dirke (gosta vozita brez prekinitve, boti nadaljujejo
    pri novem hostu), osvežitev igralca, iztek 30 s, rezultati z XP in kovanci.
  - Trki s sunkom, turnir treh prog s 4 boti, ena naprava kot TV: osvežitev hosta, nato odhod hosta, vmesna lestvica, konec turnirja.
- Vadba: do cilja in rezultatov. Vsaka proga naložena. Tipkovnica, preslednica, R; na 375×812 palica, SUNEK in ↺ z miškinim kazalcem; 812×375.
- Krogla (meni in začetek turnirja), Rušilec (meni in vadba), Frnikole (meni) in nadzorna plošča. Konzola brez napak iger.

## Ni bilo preverjeno
- **Človeško igranje:** težavnost, občutek trkov in kamere ter ali je dirka zabavna.
- **Supabase v živo:** sobe, zamik in omejitve sporočil (le offline adapter), oddaja časov na pravo lestvico. Igra z 8 ljudmi.
- Pravi telefon: dotik z več prsti, nagib, hitrost izrisa. V brskalniku aplikacije je bilo 10–50 sličic/s.
- Zvok na uho.

# Pinball: naslovnici in »backglass« (20. 12. 2026, PREGLED-GRAFIKE.md točka 9)

## Dnevnik (pinball slike)
- 4 slike 1280 × 720 iz Codexa: `games/pinball/art/` (seznam `pinball` v `tools/art.mjs`), za Alu in Božični pinball po ena naslovnica in en backglass.
- Naslovnica je vrh začetnega menija. Backglass je na širokem zaslonu na vrhu desnega stolpca, na telefonu pas nad DMD-jem,
  vendar samo v prostem prostoru: velikost mize se ne spremeni, na nizkih telefonih (375 × 667) pasu ni.
- Osvetlitev backglassa sledi igri (pred igro svetel, med igro zatemnjen, pri multiballu utripa; pri zmanjšanem gibanju ne).
- Rezerva: brez slike ali ob napaki nalaganja sta meni in ohišje enaka kot prej. Motor: `src/engine/backglass.js`.
- Testi: pinball 180/180, vsi 728/728. Brskalnik: 1440 × 900, 1280 × 640, 375 × 812, 375 × 667, konzola brez napak.

## Ni bilo preverjeno (pinball slike)
- Utripanje pri multiballu v živi igri in pravi telefon.

# Herodle 3. faza: dvoboj in TV pogled (20. 12. 2026, prompt 15)

## Načrt
- [x] Čista logika `games/herodle/duel/logic.js` (seme runde, točke, izenačenja, nagrade, stanje) in testi `tests/herodle9.js` (11)
- [x] Lobby z nastavitvami v živo, 3-2-1, vrstica igralcev samo z barvami, razkritje z lestvico, nagrade, revanša
- [x] Prenos hosta, osvežitev hosta in igralca, pridružitev med igro, odhod igralca
- [x] TV pogled (tudi TV kot host), Klasika / Emoji / Dosje prek obstoječih modulov načinov
- [x] XP, `reportGame`, dosežek `dvoboj`, nalogi `herodle:duel` in `herodle:duel-win` (od 21. 12. 2026), `games.json`, README

## Dnevnik
- **Ni kopij načinov:** dvoboj uporablja `modes/*` prek `ctx.archive` z zastavico `duel`; poskuse prestreže lasten `store`.
- **Soba ostane v bazi `lobby`**, sicer pridružitev med igro zavrne `room_started` (enako kot Rušilec in Dirka).
- **Popravljena stara napaka v `hintmode.js`:** druga uganka v Vadbi ali arhivu je lahko pokazala namige prejšnjega lika.
- **Lik ni skrit pred razvijalsko konzolo** (na časten način, opisano v README igre).

## Preverjanja
- `node tests/run-node.mjs` 739/739, `tests.html` 739/739.
- Brskalnik z `?offline=1` (trije oz. štirje igralci in TV v okvirjih ene strani, vsak s svojo identiteto):
  - Klasika, 3 runde: ustvarjena soba, vstop s kodo in prek `?room=`, iztek časa, predaja, osvežitev igralca (poskusi ostanejo), odhod hosta
    z gumbom, konec z nagradami.
  - Nato Dosje (nove nastavitve): osvežitev hosta, pridružitev med igro, nenaden izpad hosta (prevzem v 5,6 s), nerešen lik ostane skrit, osvežitev po
    koncu ne podvoji nagrad.
  - TV kot host, 4 igralci, 5 rund brez omejitve, »Končaj rundo«, dosežek »Prvak lige«.
  - Emoji, 3 runde z 2 igralcema, nato gumb »Revanša«: točke od 0, nov lik.
- Supabase (3 testni profili, 3 runde Klasike): **mreže drugih se osvežujejo gladko**, poskus je pri nasprotniku viden v manj kot 150 ms (12 meritev,
  vsi odjemalci na istem računalniku); osvežitev igralca 0,5 s, prenos hosta takoj. Testni profili in soba so izbrisani, število profilov, sob in
  zapisov `scores` je enako kot pred testom.
- Videz: telefon 375 × 812, namizje, TV 1920 × 1080 (mreža in lestvica tudi z 10 izmišljenimi igralci, brez drsenja).
- Dnevna Klasika in Emoji, Vadba (3 zaporedne uganke Emoji) in nadzorna plošča offline. Konzola brez napak.

## Ni bilo preverjeno (dvoboj)
- Pravi telefoni, pravi TV in različna omrežja; zvok na uho.
- Pravi dvoboj z več kot 4 igralci (10 le kot prikaz).

# Arkana — 2 proti 2, uganka dneva, 2. komplet, kozmetika, 6. del (prompt 77, 20. 12. 2026)

## Načrt
- [x] §2 Uganka dneva: reševalnik, generator (60 ugank), arhiv, niz, lestvica prvega poskusa
- [x] §1 Dvoboj 2 proti 2: motor, bot, commit-reveal s štirimi sedeži, boti na praznih mestih, plošča za telefon in namizje, nagrade na strežniku
- [x] §3 2. komplet »Mrak nad Barjem«: 80 kart, Zveza in Prebujenje, 2 decka, paketek, album, tržnica, 6. pokrajina, risbe SVG
- [x] §3 Slike iz Codexa: 81 kart (80 + karta kampanje), 4 portreti, 1 pokrajina; vse pregledane, dve narisani znova
- [x] §4 Kozmetika: 12 predmetov (hrbtišče, podloga, ovitek), trije samo za iskre
- [x] §5 README igre, glavni README

## Dnevnik
- **Dvoboj 1 proti 1 je nespremenjen** (prstni odtis iger pred in po spremembi motorja je enak).
- **Popravljeno: izgubljena izbira začetne roke.** Če je med odprtim oknom svojo roko potrdil kdo drug, se je izbira tiho zavrgla in igra je čakala
  do izteka časa. Pokazalo se je šele na Supabaseu, veljalo pa je tudi za 1 proti 1 (`canMulligan` v `ui/board.js`, test).
- **Popravljeno v `shared/hub.js`: izgubljen dosežek.** Vzporedni zapisi v isti profil so lahko končali z »deadlock detected«; dosežki gredo zdaj
  eden za drugim in se ob takem zavračanju ponovijo. Velja za vse igre.
- 6. pokrajina na zemljevidu: rimska številka VI, imeni šefinje in skrinje nista več odrezani.
- Migracije na Supabaseu (4): kozmetika za iskre, 2 proti 2 (dve), podatki 2. kompleta. Paketek »mrak« je do objave vračal `unknown_set`.

## Preverjanja
- `node tests/run-node.mjs` in `tests.html` 762/762. Simulacija 8 deckov × 100 dvobojev: vsi pari 37–63 %, prvi igralec 51 %.
- Supabase z dvema testnima profiloma (izbrisana skupaj s sobo): paketek 2. kompleta, nakup za kovance in za iskre, zavrnjen nakup brez isker, kozmetika
  vidna nasprotniku, celoten 2 proti 2 (2 človeka + 2 bota) z osvežitvijo obeh sredi igre, preverjena igra in +30 ✦ zmagovalcu, revanša, odhod igralca
  (2 minuti, nato zmaga), uganka in lestvica dneva. Poteze je izbiral bot prek istega odjemalca, klikani so bili gumbi, decki in začetna roka.
- Goljufije na strežniku (povrnjeno): napačna ekipa, menjava ekipe, nagrada pred koncem ali dvakrat, razkrit deck med igro, nakup in oprema brez pravice.
- Enakost žreba JS = SQL za oba kompleta; svetovalca za varnost in hitrost brez novih opozoril.
- Offline: 2 proti 2 v dveh zavihkih do konca, osvežitev, uganka. Telefon 375 × 812 in namizje: plošča, uganka, album, paketki, zemljevid, trgovina.

## Ni bilo preverjeno
- **Človeško igranje:** ravnovesje 2 proti 2, težavnost ugank in zabavnost novih kart. Štirje ljudje v živo (le test protokola).
- Pravi telefoni in različna omrežja. Odhod hosta v 2 proti 2 na Supabaseu (offline in v testu protokola da).

# Alu obramba — co-op do 4 in versus v živo, 3. del (prompt 83, 20. 12. 2026)

## Načrt
- [x] Simulacija za več igralcev: denarnice po igralcu (ločeni ali skupni ingoti), lastniki vrst in strojev, darilo, mreža 5–7 vrst, `viewFor`
- [x] Versus v simulaciji: korozija z rjo, kotli, lijaki, rjasti sodi, ohlajanje po rjavcu, tri poti do konca (vdor, sodi, čas)
- [x] Lockstep `net.js` (host, odjemalec, posnetek, hash, epohe) in `session.js` nad sobo huba (prenos hosta, bot za odšlega, pavza, emoti, kazalci)
- [x] Boti korozije in branilca (tri težavnosti), uglaševanje z 200 igrami bot proti botu
- [x] 12 co-op nivojev (5–7 vrst), co-op Preživetje z lestvico ekip, nivoji kampanje kot prosta igra za več igralcev
- [x] `mp.js`: meni »Z prijatelji«, lobby z nastavitvami, skrita izbira kart s časom, serija na dve zmagi z menjavo strani, versus proti botu, TV, gledalci
- [x] Napredek (`coop`, `vs`), 6 dosežkov, 2 nalogi, games.json (do 10, realtime, party, coop)
- [x] Testi `tests/alu-obramba-3.js` (19), preverjanje v brskalniku, dokumentacija

## Dnevnik
- Stanje ostaja en JSON: igralec 0 ima denarnico v korenu stanja (kot solo), ostali v `st.pl`. Solo in stari testi so nespremenjeni.
- `viewFor(st, p)` je `Object.create(st)` z denarnico igralca: HUD, vnos, avtopilot in boti berejo »svoj« pogled, simulacija ostane ena.
- Prvi versus je bil neuravnotežen (branilec ni razbil nobenega soda, bot je zgradil 5 lijakov): sod 2600 → 1800, kotel 700 → 450,
  lijak vsakih 16 s, največ 2 pri botu, na nočnih terenih brez male stiskalnice in kondenzatorja, ingoti s stropa tudi v versusu.
- Co-op nivoji so narejeni za dva; za 3 in 4 igralce `coopLevel` doda rjavce (×1,3 in ×1,25, ker ima vsak manj vrst in svoj kup ingotov).
- **Popravljeno med preverjanjem:** v skritem zavihku je rAF stal in host je ustavil igro vsem → časovnik (250 ms) poganja sejo, ko ni sličic;
  delitev vrst se ni preračunala, ko se je pridružil drugi igralec; prvi `need` je bil v prvi sekundi po zagonu zavrnjen; okno rezultatov je ostalo
  odprto čez lobby; sedež, ki je odšel med izbiro, ni dobil bota.

## Preverjanja
- `node tests/run-node.mjs` (vsi) in `tests.html`. Novi testi: lockstep s tremi odjemalci, izgubljeni paketi, razhajanje → posnetek, prenos hosta,
  seja nad lažno sobo (osvežitev, odhod hosta, bot), pavza, pobiranje ingota, delitev vrst 2–4, darila, co-op nivoji z avtopilotoma,
  co-op Preživetje, versus pravila, 200 iger bot proti botu (branilec ~40 %), determinizem, napredek.
- Brskalnik, `?offline=1`, 3 zavihki (ločene identitete `?igralec=`): soba s kodo in `?room=`, co-op do konca (poraz in zmaga, TV host, 2 igralca),
  versus 1 na 1 vse tri igre serije (časovnik izbire, menjava strani, osvežitev gosta v 3. igri, enak hash na koncu), gledalec, 2 na 2 (3 ljudje + bot) en krog,
  odhod hosta sredi versusa (gost prevzame, bot za odšlega, gledalec ima enak hash), versus proti botu na obeh straneh do konca.
  Konzola brez napak. Telefon 375 × 812, namizje 1024 × 768, TV 1920 × 1080 (zaslonski posnetki v podoknu so majhni).
  V brskalniku so igre tekle pospešeno z boti na hostu (`?debug=1`, `aluDebug.net`).

## Ni bilo preverjeno
- **Supabase z več napravami** (pravi zamik, izguba paketov, prenos hosta prek omrežja); offline vse teče v enem brskalniku.
- Človeško igranje versusa in co-opa (ravnovesje za ljudi, ne za bote), 4 ljudje v co-opu hkrati, pravi telefoni in TV.
- Dolgo skrit zavihek hosta (brskalnik po nekaj minutah časovnike duši na 1/min).

# Arkana — preglednost dvoboja (pripombe igralca, 21. 12. 2026)
- Karte: naslov in besedilo se prilagodita (`fitCard`/`autoFit` v `ui/card.js`: manjša pisava, dolgo ime v dve vrstici, nato skrita pripoved).
- Miza brez drsenja (`.ak-duel--fit`, `DuelView.fit()` poišče največji `--slot`): na PC-ju večje karte in polje, od 1100 px
  stranski stolpec s pregledom karte ob prehodu z miško in dnevnikom; ožje okno: plavajoči pregled; telefon: dnevnik v oknu.
- Napad: tarčo izbereš vedno (tudi edino), z napovedjo izida na tarči in razlago Straže; gumb za neposreden napad.
- Animacije: trak vitalnosti z zakasnjeno sledjo, rdeč blisk, večja števila škode, puščica napada, napisi (Uničeno, V roko,
  +NAP), obrat karte ob razkritju. Namig »kaj lahko narediš« v vrstici pod fazo; razlage izrazov (Ob priklicu, Ob razkritju …).
- 2v2 ostane na stari postavitvi (brez prilagajanja višini). Preverjeno: namizje 1440×860, telefon 375×812, vodič; testi arkana 100/100.

# Arkana — daritev, Pozaba na mizi, animacije, slike dvoboja (21. 12. 2026)
- Daritev: okno vedno pokaže, katera bitja daruješ (karte, vsota ravni), tudi ko je možnost ena; enake kombinacije združene.
- Pozaba je na mizi ob vrstici urokov (vrhnja karta, število, hover pregled, tap → ves kup). Ikone za deck, Pozabo in faze.
- Oznaki na kartah polja: ⚡ učinek še deluje (Ko napade, Ob uničenju, Stalni …), ⛓ omamljeno (ne more napadati, s črtami).
- Animacije: vleka iz decka v roko, urok/zanka se zasuka v sredini, priklic ravni 7+ (žarki, stresanje), uničena in darovana
  bitja odletijo v Pozabo, »Zmaga!/Poraz« s konfeti na mizi; nov zaslon rezultatov (slika, nagrade, ploščice, najmočnejše bitje).
- Codex: `art/boti` (8 portretov botov, imena v `art/dvoboj.js`), `art/mize` (6 miz po elementu + zmaga/poraz), `art/ikone` (6, prozorno).
  Ozadje mize: trening in online po elementu nasprotnikovega decka, kampanja pokrajina regije (`opts.arena`, `opts.arenaURL`); Pozaba tudi v 2 proti 2.
- Odzivi: utripajoče karte, kratki gumbi, okno »Izberi odziv« pri 3+; dnevnik ob strani privzeto zaprt.

# Hub — način gost in TV naprava (prompt 104, 21. 12. 2026)
- Vloga zavihka v `shared/role.js` (`?gost=1`, `?tv=1`, sessionStorage; `hub.link` jo nosi naprej). Gost: lokalni adapter z
  imenskim prostorom `mg:gost:`, brez kovancev, nalog in trgovine, trak »Igraš kot gost« pod glavo, »Ustvari profil« → pravi
  adapter; v sobo ne more (okno »Za igro v sobi izberi vzdevek ali odpri kot TV«). Prenosa napredka gosta namenoma ni.
- TV naprava: brez okna za vzdevek, anonimna prijava z ločenim `storageKey` in profil `kind = 'naprava'` (`TV-NNNN`) prek
  `device_profile()`; strežnik zavrne XP, kovance, `report_game`, naloge, advent, rezultate in dosežke; lestvice in štetja
  naprave izločijo; `join_room` je ne šteje v `max_players`. Čiščenje `mg_cleanup_devices` (pg_cron, 30 dni brez sobe).
- `room.seatPlayers()`, `hub.seats()`, `ui.who` »📺 TV«, lobby gumb »📺 Ta naprava je samo zaslon« (`tvDevice`).
  TV igre (10 + Herodle dvoboj) berejo `hub.tvView()` / `hub.setTvView()` namesto `?tv=1` v URL-ju.
- Preverjeno: gost (Arkana trening, Reakcija lokalna lestvica, 0 zahtev na Supabase, okno ob sobi), Kolo dirka z napravo
  kot hostom in 2 igralcema na Supabase (štetje 2/10 · 📺, trak brez TV-ja, osvežitev TV-ja, rezultati), v bazi naprava
  XP 0 in brez play_log/game_scores; telefon 375×812 brez drsenja. Advisors: brez novih opozoril (nov INFO unused_index
  `profiles_devices`). Testi `tests/gost.js` (10).

# Arkana — TV način in gledalci (prompt 99, 21. 12. 2026)
- Soba dvoboja z mesti za gledalce (2 + 6, 4 + 6, `settings.watch`): TV (`hub.device`) in »👀 Gledam« niso sedeži, ne vodijo
  botov in nikoli ne pišejo `room_state`. Gledalec vstopi tudi med tekmo (`join_room(p_code, p_watch)`, migracija
  `join_room_watch` na Supabase; lokalni adapter enako). `room.setWatching`, `room.watchers()`, `ui.lobby({ watch })`.
- Javni pogled: `watchGame` + `publicView` (`engine/hidden.js`), `DuelClient` v načinu gledalca (me = -1) predvaja trak.
  Test `tests/arkana-tv.js`: 20 dvobojev brez razkrite skrite karte, 2v2 s poznim gledalcem (0 zapisov, enak izid).
- TV: lobby z veliko kodo/QR, miza 16:9 (1v1 in 2v2 brez drsenja pri 1280×720 in 1920×1080), hrbti s številom kart, zadnja
  karta v velikem, počasnejše animacije, napisi dogodkov, veliki emoti in »iz publike« (1 na 5 s), glasnejši zvok, rezultati s
  statistiko. Host-TV: začetek in revanšo sproži prvi sedež (`ak-start`, `ak-again`).
- Telefon: način »🎮 Krmilnik« (velika roka, gumbi ≥ 44 px, 375×812 brez drsenja). Dosežek `pred-obcinstvom`.
- Preverjeno (offline, 4–5 zavihkov): 1v1 do konca z gledalcem, revanša, osvežitev TV-ja in igralca med dvobojem, pozen
  gledalec, odhod TV-ja (host) sredi igre → prenos hosta, 2v2 z boti do konca na TV-ju; pomnilnik TV-ja brez kart iz rok;
  konzole brez napak.

## Arkana: večja miza na namizju, šumniki v naslovih (21. 12. 2026, POPRAVKI A2 in P1)

- Miza 1v1 od 1100 px: ovoji `.ak-lc` (nasprotnik, poteza, jaz) so levi stolpec, drugje `display: contents` (telefon, ožje okno,
  TV, krmilnik nespremenjeni; 2v2 jih nima). `DuelView.fitSide()` postavi blok poteze med trakova in mu da drsnik, če je previsok.
- Mesto za bitje: 1440×860 75 → 111 px, 1280×720 52 → 89 px, 1920×1080 109 → 144 px, 375×812 64 px (enako).
- Pisava `shared/fonts/mg-sumniki.ttf` (Č, Ć, Š, Ž v polni višini) iz `tools/title-font.mjs`; prva v `--mg-font-title`.
- Preverjeno (offline): samodejni dvoboji pri 1100×680 (129 korakov brez prekrivanja in drsenja), vodič, krmilnik, TV, 2v2, telefon.
  Ni preverjeno: prava spletna soba z dvema igralcema.

# Arkana — Turnirski večer (prompt 100, 21. 12. 2026)
- `vecer/logic.js` (čista logika) in `ui/vecer.js` (soba, razpored, semafor, finale, podelitev). 3–10 igralcev z enim deckom za cel
  večer: vsak z vsakim do 6, švicarski od 7, izločanje po izbiri; finale najboljši iz 3. Prost krog ali bot za liho mesto.
- Vsak dvoboj v svoji stranski sobi (`hub.createSideRoom` / `joinSideRoom`), soba večera le razpored, kode in rezultati. Shema baze ista.
- Odhod: 2 min sredi dvoboja, 4 min na začetku kroga; prenos hosta; vodja z ⚖ dvoboj ponovi ali odloči; »Odstopam« je dokončno.
- TV (neobvezen): lobby, semafor z vitalnostmi v živo, žreb, vrtenje dvobojev, najboljša poteza kroga, drevo, podelitev.
- Dosežki `vecer-prvak`, `vecer-neporazen`, `vecer-organizator`; zgodovina v slotu `vecer`.
- Popravljeno: »zadana škoda« v statistiki dvoboja (napadi z odzivom nasprotnika); gumb za zvok na TV-ju ne prekriva več vitalnosti.
- Preverjeno (offline): 3, 4, 5 in 8 igralcev do podelitve, izločanje s 5, 3 igralci z botom, brez TV-ja in s TV-jem kot hostom,
  odhod in vrnitev igralca, odstop, odločitev vodje, odhod TV-ja (host) sredi kroga, osvežitev TV-ja in igralcev, »Nov večer« v isti
  sobi; 375×812 in 1920×1080. Testi 806/806 (`tests/arkana-vecer.js`: 12).
- Preverjeno na pravem Supabase (objavljena stran, 3 testni profili + TV, v istem brskalniku): 3 večeri do podelitve, zaklep prednastavljenega in
  lastnega decka (`own`, 32 kart), iskre +30 in meja 2 zmagi na nasprotnika, Elo, XP, dosežki, zgodovina, osvežitev sredi dvoboja,
  odhod TV-ja (hosta) in igralca-hosta, predaja po 2 min, vrnitev v finale. Testni profili in sobe so izbrisani.
  **Ni preverjeno:** pravi telefoni (ugasnjen zaslon, menjava omrežja) in več kot 3 igralci na Supabase.

# Arkana — izbira decka s karticami (21. 12. 2026, POPRAVKI A3)

- [x] `decks/summary.js` (element, glavna karta, krivulja, slog iz seznama kart) in `ui/deckcard.js` (kartica, mreža, strnjena vrstica).
- [x] Vgrajeno v turnirski večer, dvoboj s prijatelji (1v1, 2v2), trening (nasprotnik strnjen) in začetni deck. Ključi, atributi,
      sestave deckov, zaklep in stanje sobe so nespremenjeni; v `presets.js` je dodano samo polje `diff`.
- [x] Preizkušeno offline na 375×812 in 1440×900: večer s 3 igralci do začetka 1. dvoboja (tudi zamenjava decka), dvoboj 1v1, 2v2 z
      botoma, trening; konzola brez napak. Lastni decki z začasnimi podatki, začetni deck s simuliranim stanjem zbirke.
- Past: razreda `ak-deck` in `ak-decks` že uporabljata urejevalnik in zaslon deckov, zato ima kartica predpono `ak-dcard`.
- Popravljeno: po zamenjavi decka v večeru napis »Deck je zaklenjen: …« do naslednjega izrisa je kazal prejšnje ime
  (`lockEveningDeck` nastavi `V.deck` po izrisu). Zaklenjen in igran je pravi deck.

## Arkana: učinki po elementih (21. 12. 2026, POPRAVKI A4)

- Plast WebGL2 čez mizo (`ui/fx.js`, senčilniki `ui/fx-glsl.js`, brez knjižnic): svoj napad, urok, prihod in razpad karte za ogenj,
  vodo, zemljo, zrak, svetlobo in senco; večji prihod za 17 legendarnih bitij. Brez WebGL, ob izgubi konteksta ali na prepočasni
  napravi se predvaja stara animacija. »Hitro« in telefon rišeta manj; ob `prefers-reduced-motion` se plast ne ustvari.
- Popravljena starejša napaka (od prompta 75): `DuelClient` je `live` vklopil samo v `start()`, vmesnik pa kliče `ingest()`, zato
  spletni dvoboji in TV niso nikoli predvajali animacij in napisov dogodkov. Zdaj jih.
- Preverjeno (offline, Chrome brez okna): trening do konca 1440×900, 375×812, »Hitro«, zmanjšano gibanje, brez WebGL, izguba konteksta;
  soba z 2 igralcema in TV-jem 1920×1080 do konca; turnirski večer s 3 igralci in TV-jem do finala (finale ni odigran do konca).
  Vedno en kontekst na napravo, po izhodu 0; 30 zaporednih miz pusti 0 kontekstov. Isti dvoboj 34,4 s z učinki, 34,0 s brez.
  Sličica pri velikosti telefona ~7–9 ms, a na namizni grafični kartici. Testi 812/812 pred dodano nastavitvijo.
- Nastavitev »Učinki« (`ui/fx-settings.js`, gumb 🎇 v meniju in med dvobojem): Samodejno / Polni / Manj / Izklopljeni, lokalno na napravo.
  Samodejno ob počasnem izrisu zniža na Manj, nato izklopi, in si to zapomni; ob programskem izrisu začne brez WebGL. Preverjeno: vse štiri
  možnosti in preklop sredi dvoboja, simulirane počasne sličice (hudo → izklop, zmerno → Manj), Chrome brez grafične kartice, osvežitev
  strani, 375×812 in TV 1280×720. Po tem pognani samo testi Arkane (`--hitro`), celotni ne.
- **Ni preverjeno:** pravi telefoni in pravi TV, pravi počasni računalnik, 2 proti 2 z učinki, spletna soba na pravem Supabase.

## Arkana: nov meni (21. 12. 2026, POPRAVKI A1)

- `ui/menu.js` (`menuHTML`, samo HTML iz podatkov): na vrhu pokrajina kampanje, vsak dan druga; ploščice s slikami kart v skupinah »Igraj«
  in »Zbirka«; Pravila, Statistika in nastavitve na dnu. Dejanja (`data-go`) in njihova obravnava v `game.js` so enaka kot prej.
- Brez novih slik. Brez slik ali pri »Ilustracije: klasične« so ploščice SVG kart, glava pa barvni preliv.
- Po spremembi nastavitve meni ostane na istem mestu; sklanjatev »1 dvoboj · 1 zmaga«.
- Preverjeno offline: 375×812, 1280×720, 1440×900, vsi gumbi in vrnitev v meni, nastavitve, nadaljevanje dvoboja; konzola brez napak.
  Testi Arkane `--hitro` 128/128. **Ni preverjeno:** prijavljen igralec na Supabase, pravi telefon, celotni testi.

## Arkana: glasba in glasovi (21. 12. 2026, prompt 103)

- Proceduralna glasba (`music/score.js`, `music.js`): 6 elementov, meni, kampanja, jingla; plast napetosti. Zanka se izriše enkrat, zato med
  igro tečeta največ dva vira. Paket Music Jingles ima samo kratke jingle, dolgih CC0 podlag ni bilo. `music.js` ostaja v Arkani (en uporabnik).
- Vzkliki 9 botov in 6 šefov z mrmranjem; novi zvoki: nasprotnikova vleka, velik priklic (udarec in zbor), Pozaba, Straža, omama, odziv,
  preklic, okrepitev in oslabitev, vrnitev v roko, izgon, razkritje, začetek moje poteze. Klic zvoka 'buff' (Prebujenje) je bil prej nem.
- Gumb 🔊 odpre okno »Zvok« (izklop, drsnika Glasba in Zvoki, vzkliki, govor). Glasba je privzeto izklopljena na telefonu in ob TV-ju v sobi.
- Odločitvi: vzklik ob koncu dvoboja sme prekršiti razmik 8 s (sicer bi pogosto izostal); jingel nadomesti zvok zmage ali poraza le, če glasba igra.
- Preverjeno offline v brskalniku: trening do konca, soba 1 proti 1 s TV-jem do konca (meni → element → napetost → jingel → meni), turnirski
  večer s 3 igralci (1. krog, gledanje), brez WebAudio, brez zvočnih datotek, skrit zavihek, shranjena glasnost po osvežitvi strani, 375×812.
  18 zaporednih miz: po koncu 0 živih virov, pomnilnik 67 → 68 MB. Konzola brez napak. Testi `arkana --hitro` 137/137.
- **Ni preverjeno:** kako zveni (treba je poslušati), pravi telefon in TV, počasen računalnik, kampanja s povezavo (šef samo s poskusnim
  oblačkom), 2 proti 2, soba na Supabase, neprekinjen 10-minutni dvoboj, celotni testi.

## Arkana: 3D odpiranje paketkov (22. 12. 2026, POPRAVKI A5)

- Mešana pot: paketek (napihnjena folija, gube, lesk, obračanje), trganje tam, kjer vleče prst, in odlet traku so WebGL2 (`ui/pack3d.js`,
  podrazred plasti `ui/fx.js`, isti en kontekst); karte ostanejo HTML z debelino v CSS 3D. Super in ultra redke imajo folijo čez cel okvir.
  Ultra redke in različice: karta prileti iz pahljače v svetlobi in delcih svojega elementa (platno je takrat za karto).
- Žreb, vrstni red, povzetek in klici strežnika so isti. Ovitek s CSS je rezerva na istem mestu; prevzame tudi sredi potega.
- Popravljene starejše napake: oznaka »NOVO« je bila stisnjena v krogec (pravilo `.ak-badge` z mize), preskok med čakanjem na zadnjo karto je
  lahko odprl trenutek čez povzetek, trenutka se ni dalo zapreti s tipkovnico.
- Preverjeno v Chromu brez okna z umetnimi paketki: 1280×800 in 375×812 (dotik, brez drsenja); potegi z leve, z desne in v dveh delih, klik,
  Enter, presledek, preskok (tudi med trganjem), več paketkov, oba kompleta, vse štiri nastavitve, zmanjšano gibanje, brez WebGL, programski
  izris, umetno počasen izris, izguba konteksta med potegom, po odtrganju, v pahljači in v trenutku. Po koncu 0 kontekstov, konzola brez napak.
  Učinki dvoboja po razširitvi `fx.js` preverjeni posamično (napad, razpad, priklic, urok), ne v celem dvoboju.
- **Ni preverjeno:** pravi telefon, prijavljen igralec na Supabase, zvok na uho, celotni testi (pognani samo testi Arkane `--hitro`).

## Arkana: berljiv »duh« in kartice deckov v kampanji (22. 12. 2026)

- Različica »duh« (`game.css`): siva in prosojna je samo še ilustracija; ime, besedilo in vrednosti so nad hologramom.
- Kampanja (`introModal`): izbira decka s skupno kartico (`deckCardHTML`, nova možnost `bad` = razlog, zakaj deck ni dovoljen).
- Preverjeno: karte l/m/s, trenutek »duh« pri odpiranju paketka, izbira in zavrnitev decka na namizju in telefonu (umetni podatki); `arkana --hitro` 141/141.
- Ni preverjeno: kampanja s pravim računom, celotni testi.

## Hub: nova nadzorna plošča — POPRAVKI P4, korak 1 (22. 12. 2026)

- Na vrhu velika slika zadnje igrane igre (`play_log`), sicer igre dneva (`dayGames`: vsak dan druga, za vse enaka), ob njej dve manjši.
- Trak »Danes« (`setToday`): okence koledarja in naloge; rumen, ko je nagrada za prevzem.
- Igre so ploščice s sliko čez celo ploščico (`.gart`: pod sliko je vedno emoji kot rezerva); »soon« v zloženem razdelku »Kmalu«.
- Vrstni red: sobe, igre, koledar, naloge in lestvica, profil. Telefon: dve ploščici v vrsti, brez opisov.
- Preverjeno offline: 375×812, 768×1024, 1440×860, profil in gost, filtri, brez slik; soba in nagrada z umetnimi podatki. Testi advent, gost, art 26/26.
- Ni preverjeno: pravi profil na Supabase, pravi telefon, celotni testi.
- Popravek: telefon v ležečem položaju (`orientation: landscape`, višina do 500 px) je dobil namizno postavitev z veliko sliko, višjo od zaslona. Zdaj nizka
  vrsta treh slik, manjše ploščice, glava se odmakne z vsebino, rob upošteva izrez kamere. Preverjeno 640×320, 812×375, 932×380 (posnemano, ne na pravem telefonu).
- Popravek: filtri iger so na telefonu vsi v eni vrstici (prej odrezani, z vodoravnim drsenjem). Pri 360×740 in 740×330 ni odrezanih elementov.

## Arkana: telefon v ležečem položaju (22. 12. 2026)

- Vzrok: miza je bila visoka vsaj 420 px, ležeč telefon ima ~320–390 px; roka je bila pod robom, stran je drsela.
- `game.css` (konec datoteke, `orientation: landscape` in višina do 500 px): levi stolpec kot na namizju, bitja in uroki v isti vrsti, glava med dvobojem
  skrita; začetna roka in okno karte brez drsenja; nižji meni. `fit()` v `ui/board.js`: v tem položaju najmanj 250 px. Mesto za bitje 40 → 66 px (812×375).
- Preverjeno (posnemano): 667×320, 740×340, 812×375, 844×390, obračanje, pokončno 375×812, namizje 1440×860; trening pet potez, vodič 1. korak. `arkana --hitro` 141/141.
- Ni preverjeno: pravi telefon, spletni dvoboj (emoti, časovnik), paketki v ležečem položaju. »Krmilnik«, TV in 2 proti 2 so ostali enaki.
- **»Bot govori na glas« na telefonu:** možnost se je skrila, če naprava ni javila slovenskega glasu; Androidov zapis `sl_SI` ni bil prepoznan (`isSl` v `sound.js`).
  Zdaj je možnost vedno vidna; brez glasu je siva z navodilom, ob poznem seznamu glasov (`voiceschanged`) se odklene.

## Pregled iger na telefonu v ležečem položaju (od 22. 12. 2026)

Skupni pogoj: `(orientation: landscape) and (max-height: 500px)`. Glava je med igro skrita, izhod je »Prekini«.

- **Oba pinballa:** miza čez vso višino, zaslon točk levo od nje (`body.low`, `layout()` v `engine/app.js`). Prej sta bila odrezana flipperja in rezultat.
- **Zaporedje:** stanje levo, ploščice desno. **Ustavi uro:** ura levo, STOP desno; `fitPlay()` je vsiljeval 420 px. **Reakcija:** polje čez zaslon.
- **Herodle:** nižja glava in zavihki v eni vrsti, iskanje vidno brez drsenja; predlogi nad tipkovnico ne sežejo čez rob.
- V redu brez sprememb: Gneča, Minigolf, Dirka, Skoki, Alu obramba.
- **Ladjice:** mreža levo čez vso višino, ladje, mana, sposobnost in gumbi desno; enako pri postavljanju flote. Dnevnik dogodkov je ležeče skrit.
- **Frnikole:** izbira frnikol levo spodaj, sunka desno spodaj, vrstni red se odpre s 📋; sredina je prosta.
- **Patrulja:** polje s ploščo čez višino (prej ~130 px široko), SALTO desno. **Svetišče:** slika čez skoraj vso višino.
- Jamar in Kamnito kolo: slika raste le v celih korakih pikslov, zato na nekaterih zaslonih ostane prazen pas; pustil.
- Krogla, Motorist, Rušilec v redu. Nepreverjeno: sobe za več igralcev, Kazino (potrebuje povezavo), pravi telefon.

## Hub: profil, trgovina in meniji iger — POPRAVKI P4 (koraka 2 in 3) in P2 (22. 12. 2026)

- **Tema igre** (`shared/themes.js`, `ui.css`): `ui.header` nastavi poudarek in odtenek plošč, ozadja in glave za 18 iger. Naslovna kartica `mg-cover`
  (Reakcija, Ladjice, Krogla, Rušilec, Dirka, Zaporedje, Frnikole, Ustavi uro, Motorist, Gneča, Minigolf) ima sliko igre; brez slike ostane emoji.
- **Profil:** v vizitki slika najljubše igre (če igralec nima pasice), rekordi kot ploščice s sliko, slika v glavi skupine dosežkov.
- **Trgovina:** vrste predmetov so ploščice s številom v lasti (prej 11 zavihkov z drsenjem), izbira igre s slikami, poudarjena dnevna ponudba.
- Preverjeno offline v Chromu brez okna: 1280×800, 375×812, 812×375 (posnemano); gost, TV naprava, brez slik, nakup in oprema predmeta, začetek igre v
  Reakciji, Ladjicah, Ustavi uro in Zaporedju; konzola brez napak. Kontrast barv preverja `tests/teme.js`.
- Ni preverjeno: pravi telefon, prijavljen igralec na Supabase in Kazino s povezavo.

## Arkana: testna povezava za paketke (22. 12. 2026)

- `games/arkana/?paketek=1` (`ui/pack-demo.js`): odpiranje brez prijave in strežnika, nič se ne shrani. Zagon igre je zdaj v `start()` v `game.js`.
- Popravek: pri »Odpri vse« se je »Povzetek« pokazal že po prvi karti (trenutek redke karte se je dal zamuditi); zdaj po zadnji.
- Preverjeno offline v Chromu brez okna (375×812 in namizje); testi `arkana --hitro`. Ni preverjeno: pravi telefon.

## Vražja gostilna: načrt in prototip (serija vrazja-gostilna, faza 01, 22. 12. 2026)

- Načrt 17 faz: `prompts/vrazja-gostilna/NACRT.md`. Stanje: **prototip igralen, odločitev: nadaljuj**; prompti za faze 02–05 so napisani, na vrsti je 02.
- Igra: `prototypes/vrazja-gostilna/` (ni v `games.json`), ti in trije boti, 6 krogov, 3 mini igre. `?mini=zdravje|pivo|pladenj`, `?krogi=`, `?seed=`, `?boti=1`.
- Preverjeno: `node prototypes/vrazja-gostilna/tests/run-node.mjs` 20/20, `--sim 500`; Chrome brez okna 375×812, 812×375, 1280×800.
- Ni preverjeno: pravi telefon, zvok na posluh in ali je zabavno.

## Vražja gostilna: motor in plošča (serija vrazja-gostilna, faza 02, 22. 12. 2026)

- `games/vrazja-gostilna/` (»kmalu«, dosegljiva samo prek naslova): solo z 1–7 boti, vaja treh mini iger, pravila. Zemljevid modulov v README igre.
- Pravila za 2–8 igralcev, stanje čist JSON, naključje iz semena; 7 krogov in dve končni nagradi po simulaciji (`tools/vrazja-gostilna-sim.mjs`, številke v načrtu).
- Mini igre: okvir z `me` in `seed`, vsebina enaka za vse; tap pospeši poteze botov; izhod iz partije in vaje.
- Preverjeno: testi (29 za to igro); Chrome brez okna: cele partije z 1, 3 in 7 boti (1280×800, 812×375, 375×812; človek na sedežih 0, 1 in 3), `?gost=1`,
  `?offline=1` z vzdevkom, izhod sredi partije in vaje, konzola brez napak.
- Ni preverjeno: pravi telefon, zvok na posluh, trajanje s pravimi ljudmi.

## Vražja gostilna: sobe (serija vrazja-gostilna, faza 03, 22. 12. 2026)

- 2–8 igralcev vsak na svoji napravi (koda ali `?room=`), prazna mesta in odsotne vodijo boti; lobby z velikostjo mize in dolžino, »Še ena runda«, vzkliki, odštevanje zadnjih 8 s.
- `net/protocol.js` (čist protokol z mandati hosta), `net/table.js` (lobby in miza). Mini igre so začasne: vsak zase proti botom (zamenja faza 04).
- Preverjeno: 11 testov mreže na navideznem omrežju (100 partij z odhodom hosta); Chrome brez okna, `?offline=1`: partija treh do konca z enakim stanjem in druga runda,
  zaprt host na razcepu, pri stavi in med izbiro zadnjega, izhod hosta z ✕, osvežitev igralca na potezi in hosta, vrnitev po 30 s, 1 človek z botom, solo; 375×812, 812×375, 1280×800.
- Pravi Supabase, 2 testna profila (`TestVg1`, `TestVg2`): soba, osvežitev, zaprt host (prevzem po 6,7 s), konec; konzola brez napak. Profila in soba so izbrisani.
- Ni preverjeno: pravi telefoni, host v dolgo skritem zavihku, več kot 3 ljudje v brskalniku (4 v testih protokola), tempo z ljudmi.

## Vražja gostilna: mini igre v živo (serija vrazja-gostilna, faza 04, 22. 12. 2026)

- Vse tri mini igre igrajo vsi hkrati z enakim izidom: »Pripravljen« ali 15 s, odštevanje, igra, mesta 5 s. Vzporedni igri meri vsaka naprava sama, pladenj simulira host.
- `net/mini.js` (sodnik, posnetki, napoved, izpadli, prevzem), `net/clock.js` (ura v Workerju, umetni zamik), `engine/minis.js` (logika vseh mini iger). Solo teče po isti poti. Wake Lock med partijo.
- Preverjeno: 11 novih testov (150 ms in 5 % izgube, odhod hosta v vsaki stopnji vsake igre, dvojni odhod, izpadli, pozni, poraba); Chrome brez okna, `?offline=1`, 4 okna 375×812 z navideznimi
  igralci: vsaka mini igra v partiji do konca z zamikom 120 ms in 5 % izgube, zaprt host sredi pladnja (8 sedežev) in sredi točenja, osvežitev sredi pladnja; 812×375 in 1280×800. Konzola brez napak.
- Meritve: host 16,5 sporočila na sekundo, brez dolgih sličic (namizni računalnik).
- Ni preverjeno: pravi telefoni (sličice, občutek, Wake Lock), pravi Supabase, zares skrit zavihek hosta (ustavljen je bil samo izris; upočasnjen tik pokriva test), občutek z ljudmi.

## Vražja gostilna: TV in telefoni (serija vrazja-gostilna, faza 05, 22. 12. 2026)

- TV kaže lobby s kodo in QR, ploščo, mini igre in podelitev s tremi trenutki partije; telefon je upravljalnik (moje stanje, velike izbire, »Pokaži ploščo«). Brez TV-ja je vse kot prej.
- Vloga zaslona se določa sproti (`net/roles.js`): TV pride in odide med partijo. TV je lahko host, sedeža nima. Vzkliki v »Na zdravje!« so samo na telefonu.
- Preverjeno: 7 novih testov (`tests/vrazja-gostilna-tv.js`); Chrome brez okna, `?offline=1`, TV in 3 telefoni 375×812 z navideznimi igralci: partija do konca in druga runda, TV kot host zaprt na plošči
  in sredi pladnja, TV se vrne, osvežitev TV-ja med »Na zdravje!«, stikalo za TV pri navadnem profilu, 8 sedežev, solo, gost; 1280×720, 1920×1080, 812×375. Konzola brez napak.
- Ni preverjeno: pravi TV in telefoni, pravi Supabase, zamik in zvok v domačem omrežju, vibriranje, berljivost s 3 m.

## Vražja gostilna: mini igre 4–6 (serija vrazja-gostilna, faza 06, 22. 12. 2026)

- Nove: »Grabi vrč!« (blef), »Potegni klop!« (ekipi, od 4 igralcev), »Mačka v kleti« (vodilni proti vsem, od 3). Strani določi motor, razlaga pokaže, kdo je s kom.
- `net/mini.js` ni več vezan na pladenj; `mini/poteg.js` je skupen vnos in oder za pladenj in mačko. `?mini=vrc|klop|misi`, pri vaji `&stran=0|1`.
- Preverjeno: 16 novih testov (`tests/vrazja-gostilna-igre.js`), vseh 74 za to igro uspešnih; simulacija (številke v načrtu). Chrome brez okna, `?offline=1`, z navideznimi igralci: vsaka nova igra solo,
  4 okna, TV in 3 telefoni, zaprt host pri vsaki (Mačka se enkrat ponovi, tudi če odide TV) pri 60 ms in 3 % izgube; povsod ista mesta in končno stanje, konzola brez napak. 375×812, 812×375, 1280×720.
- Obstoječi testi so malo spremenjeni: pladenj se preverja po splošni poti za vse skupne igre, test značajev botov ima vpisano lego ključa, ker strani porabijo naključje iz semena.
- Ni preverjeno: celotni testi vseh iger (`shared/` ni spremenjen), pravi telefoni in TV, pravi Supabase, občutek ritma in ravnovesje mačke z ljudmi.

## Optikova hiša: prototip ene sobe (serija optikova-hisa, faza 01, 22. 12. 2026)

- `prototypes/optikova-hisa/` (ni v `games.json`), `?seed=` ponovi sobo, `?fps=1` kaže sličice. Stanje: **igralen, odločitev: nadaljuj**; naslednja je faza 02 (`prompts/optikova-hisa/02-motor.md`).
- Ena soba, tri uganke, štiri leče, beležka, trije namigi na uganko; pravila in reševalnik v `rules/` brez DOM. Odstopanja in meritve: dnevnik v `prompts/optikova-hisa/NACRT.md`.
- Preverjeno: 13 testov (500 semen); Chrome brez okna: soba do konca samo s posnetkov zaslona s semeni 7 (dotik, 375×812), 345 (tipkovnica, 1280×800) in 12 (miška, 1280×800);
  zvonec, premor, namigi, beležka, zmanjšano gibanje, približevanje z dvema prstoma, leče v sivinah, pogled 812×375. Konzola brez napak.
- Ni preverjeno: **ali je zabavno in razumljivo** (igral je avtor, ki uganke pozna), pravi telefon (sličice, dotik kazalcev, vibriranje), zvok na posluh.

## Optikova hiša: motor ugank in ogrodje igre (serija optikova-hisa, faza 02, 22. 12. 2026)

- `games/optikova-hisa/` (`"soon"`, dosegljiva samo prek povezave): soba je podatek, štiri splošne ključavnice, splošen reševalnik, meni, nadaljevanje na drugi napravi. Preizkusni sobi
  `?soba=preizkus` (tri uganke prototipa) in `?soba=vzorec` (stikala, mesta, leča kot predmet). Naslednja je faza 03 (Trgovina in Delavnica).
- Preverjeno: 24 testov igre, testi registra, naslovnic in tem. Brskalnik: preizkusna soba do konca z dotikom (375×812) in s tipkovnico in miško (1280×800), vzorčna z miško in tipkovnico, osvežitev
  sredi uganke, premor, namigi, beležka, `?gost=1`, `?offline=1`, pokvarjen zapis, trk dveh naprav, pomnilnik po sedmih menjavah sob. Dotik in tipke so bili sproženi s skripto.
- Ni preverjeno: pravi telefon, sličice na sekundo, zvok na posluh, prava Supabase z dvema napravama, celotni testi vseh iger (`shared/` ni spremenjen).

## Optikova hiša: sobi Trgovina in Delavnica (serija optikova-hisa, faza 03, 22. 12. 2026)

- Prvi sobi kampanje, začetni zaslon s prerezom hiše, začetek zgodbe; igra ostane `"soon"`. Preizkusni sobi sta dosegljivi samo prek `?soba=`. Naslednja je faza 04, prej naj nekdo sobi odigra.
- Preverjeno: testi (rezultat spodaj). Chrome brez okna, samo s posnetkov: Trgovina z dotikom (375×812, seme 41), Delavnica z miško (1280×800, seme 57); prazen profil → konec 2. sobe z dotikom;
  osvežitev sredi vseh šestih ugank; sivinski pogled, zmanjšano gibanje, pomoč po 20 s, pomnilnik ob menjavi sob. Konzola brez napak. Popravki in meritve: dnevnik v `prompts/optikova-hisa/NACRT.md`.
- Testi: 36 testov igre, vsi testi vseh iger 950/950 (259 s).
- Ni preverjeno: pravi telefon, zvok na posluh, prava Supabase, igralec brez predznanja.

## Optikova hiša: sobi Otroška soba in Jedilnica, konec 1. poglavja (serija optikova-hisa, faza 04, 22. 12. 2026)

- Igra (še vedno `"soon"`) ima celo 1. poglavje: štiri sobe z 12 ugankami, začetni zaslon jih odklepa po vrsti, zadnja se konča s prizorom (15,5 s, se da preskočiti) in oknom »Konec 1. poglavja«.
- Uganki ura in sef sta zdaj skupna modula (preizkusna soba in Jedilnica); nova ključavnica na tleh, ljudje iz leta 1974 v `view/kit.js`, kamera, ki sledi gibu. Zvoki: Kenney Impact Sounds in Music Jingles.
- Preverjeno: obe sobi samo iz posnetkov (dotik in miška), poglavje na praznem profilu z nadaljevanjem po osvežitvi, zmanjšano gibanje, osem menjav sob brez rasti pomnilnika (najdena in odpravljena ena puščajoča tekstura),
  48 testov igre v 2,3 s. Ni preverjeno na pravem telefonu, na posluh in s pravo Supabase. Naslednje: faza 05 (co-op), nato odločitev B.

## Optikova hiša: skupna igra za 2–4 (serija optikova-hisa, faza 05, 22. 12. 2026)

- Vse štiri sobe 1. poglavja so igralne v skupini: leče so razdeljene, menjajo se s predlogom in potrditvijo (15 s), »Poglej sem« z dolgim pritiskom, skupni namigi, naslednja soba v istem lobbyju. Igra ostaja `"soon"`.
- Protokol (`net/protocol.js`): vsi delajo hkrati, host potrdi in pošlje celo stanje, vsako dejanje natanko enkrat, prevzem hosta brez izgube. Kdor ne bi imel česa početi, dobi dodatno skupno lečo (`tools/optikova-hisa-delitev.mjs`).
- Preverjeno: 74 testov igre, 2, 3 in 4 igralci v brskalniku do konca, odhod hosta sredi uganke, vrnitev po 30 s, TV kot gledalec, solo soba nedotaknjena, prava Supabase z 2 testnima profiloma. Ni preverjeno: igra z ljudmi, pravi telefoni,
  zvok na posluh. Podrobnosti: dnevnik v `prompts/optikova-hisa/NACRT.md`. Naslednje: **odločitev B**.

## Optikova hiša: Temnica in Kurilnica, dve leči hkrati (serija optikova-hisa, faza 06, 22. 12. 2026)

- Sobi 5 in 6 kampanje sta igralni sam in v skupini. Novo: dvojno držalo zloži dve stekli (dolg pritisk ali Shift + številka); v skupini se zložita stekli dveh igralcev, ki gledata isto mesto. Prerez hiše ima klet s štirimi sobami, zadnji dve sta »v pripravi«. Igra ostaja `"soon"`.
- Preverjeno: 94 testov igre, obe sobi samo iz posnetkov, 2 in 3 igralci v brskalniku, zmanjšano gibanje, menjave sob brez rasti pomnilnika. Ni preverjeno: pravi telefon, zvok na posluh, prava Supabase, igra z ljudmi. Podrobnosti: dnevnik v `prompts/optikova-hisa/NACRT.md`. Naslednje: faza 07.

## Optikova hiša: Vinska klet in Arhiv stekel, konec 2. poglavja (serija optikova-hisa, faza 07, 22. 12. 2026)

- Sobi 7 in 8 sta igralni sam in v skupini, 2. poglavje je celo in se konča s prizorom (13,3 s, se da preskočiti). Nova ključavnica za pretakanje, tirnica in vrtljivi gumbi, 12 novih znakov, zvoki Kenney. Igra ostaja `"soon"`.
- Preverjeno: 116 testov igre v 4,5 s, obe sobi samo iz posnetkov, poglavje z osvežitvijo sredi uganke, 3 igralci v obeh sobah do konca, zmanjšano gibanje, tipkovnica, menjave sob brez rasti pomnilnika. Vsi testi: 1030/1030 (238 s).
- Ni preverjeno: pravi telefon, zvok na posluh, prava Supabase, igra z ljudmi. Podrobnosti: dnevnik v `prompts/optikova-hisa/NACRT.md`. Naslednje: faza 08.

## Optikova hiša: Trgovina 1974 in Zimski vrt, začetek 3. poglavja (serija optikova-hisa, faza 08, 22. 12. 2026)

- Sobi 9 in 10 sta igralni sam in v skupini. Novo: soba ima lahko leto (`era: 1974`), rumeno steklo tam kaže prihodnost, rešene uganke jo spreminjajo. Začetni zaslon po 2. poglavju pokaže isto hišo leta 1974; Observatorij in zadnja soba sta »v pripravi«. Igra ostaja `"soon"`.
- Preverjeno: 135 testov igre, vsi testi 1049/1049 (243 s), obe sobi z dotikom in miško z osvežitvijo po vsaki uganki, zmanjšano gibanje, 2 igralca v obeh sobah do konca, sobe 1–8 na posnetkih nespremenjene, menjave sob brez rasti pomnilnika.
- Ni preverjeno: pravi telefon, zvok na posluh, prava Supabase, igra z ljudmi. Podrobnosti: dnevnik v `prompts/optikova-hisa/NACRT.md`. Naslednje: faza 09.

## Optikova hiša: Observatorij in zadnja soba, kampanja z dvema koncema (serija optikova-hisa, faza 09, 22. 12. 2026)

- Sobi 11 in 12 sta igralni sam in v skupini; kampanja ima vseh 12 sob in dva konca. Novo: svetlobna miza z živim žarkom, vrtljiva karta, maketa hiše, izbira konca, »Zadnja izbira« brez ponovnega reševanja, povzetek kampanje. V skupini morajo vsi prisotni izbrati isto. Igra ostaja `"soon"`.
- Preverjeno: 158 testov igre v 7,1 s, vsi testi 1072/1072 (269 s); cela kampanja na praznem profilu (sobe 1–10 bot, 11 in 12 z miško), oba konca, osvežitev tik pred izbiro, 3 igralci v obeh sobah do konca, zmanjšano gibanje, menjave sob brez rasti pomnilnika.
- Ni preverjeno: pravi telefon, celotni sobi z dotikom, zvok na posluh, prava Supabase, igra z ljudmi. Podrobnosti: dnevnik v `prompts/optikova-hisa/NACRT.md`. Naslednje: nekdo naj odigra vsaj 2. poglavje, nato prompti sklopa 4 (faze 10–12).
## Optikova hiša: obisk rešenih sob in peta leča (serija optikova-hisa, faza 10, 22. 12. 2026)

- Po prvem koncu se igralec lahko vrne v sobe 1–8 z vsemi stekli in dvojnim držalom. Drobci se zapišejo v `progress.shards` (tudi v `game_saves`); obisk ne spremeni zvezdic, časa ali sobe v teku. Sobe 1–8 so v običajni igri nespremenjene. Igra ostaja `"soon"`.
- Preverjeno: 163 testov igre v 8,4 s, vsi testi 1077/1077 (257 s); 640 pogledov pred spremembo in po njej brez razlike; cela pot sam (telefonska in namizna velikost) in v dveh zavihkih; »Manj gibanja«, osvežitev, konzola čista.
- Ni preverjeno: pravi telefon, zvok na posluh, prava Supabase, igra z ljudmi. Podrobnosti: dnevnik v `prompts/optikova-hisa/NACRT.md`. Naslednje: faza 11.

## Optikova hiša: premešane sobe in dnevna soba (serija optikova-hisa, faza 11, 22. 12. 2026)

- Vsaka rešena soba kampanje ima po prvem koncu tudi nove šifre, sam ali v družbi; rezultat gre v `progress.mixed` in kampanje ne spremeni. Na podstrešju je vsak dan ena od šestih kratkih sob, za vse enaka, šteje prvi poskus (`game_saves`, slot `dnevna`). Igra ostaja `"soon"`.
- Preverjeno: 197 testov igre v 9,4 s, vsi testi 1111/1111 (262.3 s); 12 sob × 6 semen na posnetkih, vseh šest dnevnih sob z dotikom do konca, tri premešane sobe, 3 igralci v družbi, polnoč, osvežitev, menjave sob brez rasti pomnilnika, konzola čista.
- Ni preverjeno: koliko časa za dnevno sobo potrebuje človek, pravi telefon, zvok na posluh, prava Supabase, igra z ljudmi. Podrobnosti: dnevnik v `prompts/optikova-hisa/NACRT.md`. Naslednje: faza 12.

## Optikova hiša: slepi preizkus, slike, glasba in nagrade (serija optikova-hisa, faza 12, 23. 12. 2026)

- Slepi preizkus štirih sob s podagentoma (brez namigov) in popravki nejasnosti; slike poglavij in koncev, glasba, `rewards.js` (XP, lestvica dnevne sobe, dosežki, naloge), slot `drzalo` v trgovini. Igra ostaja `"soon"`: preklop, trgovina na pravi Supabase in push čakajo potrditev.
- Preverjeno: vsi testi 1115/1116 (padla je samo tema neobjavljene igre; prestavljena med korake preklopa, prizadeti testi ponovljeni uspešno); cela kampanja z botom na praznem profilu, trije konci, dnevna, premešana, 3 igralci z odhodom hosta, tipkovnica, sivine, brez slik, brez CDN, telefon pokončno in ležeče.
- Ni preverjeno: igra z ljudmi, pravi telefon, zvok na posluh, prava Supabase. Podrobnosti: dnevnik v `prompts/optikova-hisa/NACRT.md`.

## Optikova hiša: objava (23. 12. 2026)

- Igra je `"live"`: slike v commitu, držala v trgovini na pravi Supabase, preizkus z dvema testnima profiloma uspešen, naloge od 24. 12. 2026. Vsi testi: 1115 od 1116; padlo je le pravilo adventnega koledarja, igra je dodana med igre brez svojega dne (pravilo z 18. 12. 2026), sklop nato uspešen. Ni preverjeno: igra z ljudmi, pravi telefon, zvok na posluh.

## Vražja gostilna: gostilničar, 12 pravil in 6 stav (serija vrazja-gostilna, faza 07, 23. 12. 2026)

- Pri pultu se kupi eden od treh predmetov (skupaj 6), vrag ima 12 pravil, 6 stav in 127 zbadljivk, ki so na vseh napravah enake. Pri 7 in 8 igralcih je privzetih 6 krogov. Igra ostaja `"soon"`.
- Preverjeno: 100 testov igre v 12 s, vsi testi 1142/1142 (260 s); simulacija 500 partij pri 2, 4, 6 in 8; v brskalniku solo (telefon pokončno in ležeče, namizje), TV s 3 telefoni do konca, nakup vseh predmetov, odhod hosta in osvežitev telefona med nakupom. Izbire so brez pomikanja tudi pri 8 igralcih.
- Ni doseženo: menjav vodstva pri 4 igralcih 0,87 (cilj 1,0). Ni preverjeno: igra z ljudmi, pravi telefon in TV, prava Supabase. Podrobnosti: dnevnik v `prompts/vrazja-gostilna/NACRT.md`. Naslednje: faza 08.

## Arkana: jasnejši boj in Zveza (veja arkana-jasnost-boja, 23. 12. 2026)

- Prijavi »Coprnica z metlo ni naredila 500« in »−200 pri napadu na medveda« sta po pravilih pravilni (ni druge Coprnice; Straža: tarča je bil Hrast z OBR 1900). Popravljen je prikaz: dogodek `noeffect` (napis in dnevnik), stanje Zveze ob karti, napoved napada z izračunom na sami tarči.

## Vražja gostilna: grafika, zvok in objava (serija vrazja-gostilna, faza 08, 23. 12. 2026)

- Igra je `"live"`: 14 slik in naslovna (Codex, rezerva SVG in emoji), sintetizirana glasba, nagrade huba, 10 dosežkov, 8 nalog od 24. 12. 2026, statistika v `game_saves`, uvod v 4 korakih.
- Preverjeno: vsi testi 1151/1151; v brskalniku solo 2, 4 in 8, soba s TV-jem in dvema telefonoma, odhod TV-ja kot hosta, osvežitev, igra brez slik. Prava Supabase: soba s TV-jem do konca, TV kot host odšel sredi partije in se vrnil kot zaslon, telefona končala hkrati; vsak ima natanko en zapis partije, XP, kovancev, dosežkov in statistike (tudi po osvežitvi), TV nobenega. Preizkusni računi so izbrisani.
- Znano: offline z več zavihki istega brskalnika lahko ob istočasnem koncu izgubi en zapis nagrade (lokalni adapter huba). Ni preverjeno: igra z ljudmi, pravi telefon in TV, glasba na posluh. Naslednje: napiši sklop 4.

## Vražja gostilna: mini igre 7–9 in različica sobe (serija vrazja-gostilna, faza 09, 23. 12. 2026)

- Nove mini igre: »Naročilo!« (spomin), »Kdo je še notri?« (štetje) in »Cekin na tarčo« (ciljanje, skupna miza). Skupaj devet, pri dveh igralcih sedem.
- Naprava z drugo različico igre partije ne odpre: pokaže »Igra je bila posodobljena« in se po osvežitvi vrne v sobo. Dosežek `vse-mini` je zdaj »šest različnih mini iger«.
- Preverjeno: vsi testi 1165/1165; simulacija pred in po (ravnovesje enako); v brskalniku offline solo, soba z odhodom hosta in osvežitvijo, TV z dvema telefonoma. Ni preverjeno: igra z ljudmi, pravi telefon in TV, prava Supabase. Naslednje: faza 10.

## Vražja gostilna: mini igre 10–12 in raznolik izbor (serija vrazja-gostilna, faza 10, 23. 12. 2026)

- Nove mini igre: »Še eno rundo?« (tveganje), »Zamašek v gol« (ekipi) in »Kotaljenje sodov« (eden proti vsem). Skupaj dvanajst, pri dveh igralcih osem.
- V partiji se nobena mini igra ne ponovi, igri s stranmi nista zapored, naslednja partija v isti sobi pa najprej uporabi igre, ki jih v prejšnji ni bilo. Vaja v meniju je razdeljena po skupinah. Nova dosežka: »Stalni gost« in »Zadnji hip«.
- Preverjeno: vsi testi 1180/1180; simulacija pred in po (ravnovesje in trajanje enaka); v brskalniku offline solo v treh velikostih, soba štirih in TV s štirimi telefoni, odhod hosta sredi vsake igre. Ni preverjeno: igra z ljudmi, pravi telefon in TV, prava Supabase. Naslednje: faza 11.

## Aluminijada: motor in prva tekma (serija aluminijada, faza 01, 23. 12. 2026)

- Nova igra `games/aluminijada/` (še `"soon"`): ponovljiv motor (uničljiv teren iz posegov, hoja, skok, vrv z ovijanjem, veter, 4 orožja in kljuka, stopnje poteze), karta Dvorišče, tekma dveh obratov na eni napravi, začasen Canvas 2D prikaz, tipkovnica, miška in dotik. Vnos `topovi` je zamenjan z `aluminijada`, stara naslovna slika je odstranjena.
- Preverjeno: 23 testov igre v 1,1 s ter testi registra, naslovnih slik, nalog in tem (skupaj 40/40); v brskalniku cela tekma 3 proti 3 s tipkovnico (1280×800) in z dotikom (812×375), obe s skriptiranimi pravimi dogodki; pokonci 375×812 namerjanje, vrv, dva prsta in premor; trikrat ista točka s fino nastavitvijo ±; konzola čista. Celotni testi repoja niso bili pognani (po navodilu samo ta igra).
- Ni preverjeno: igra z ljudmi (občutek gibanja, vrvi, namerjanja), pravi telefon, drugi brskalniki, FPS v vidnem oknu. Naslednje: faza 02.

## Aluminijada: prikaz, učinki in zvok (serija aluminijada, faza 02, 23. 12. 2026)

- Začasni Canvas 2D prikaz je zamenjan s Three.js 0.160.0: senčilnik terena (gladek rob, trava, brušena kovina, jeklo z zakovicami, led, žareči kraterji), animirani kovinarji iz delov z znakom obrata, tri plasti tovarne z napisom Impol, voda z valovi in odsevom, dim, iskre, drobci in udarni val, kamera z režijo, počasna ponovitev zadnjega zadetka, HUD v slogu nadzorne plošče, zvok (Kenney in sinteza) ter tri kakovosti s samodejnim znižanjem.
- Motor, pravila in zlati odtis so nespremenjeni. Testi igre 27/27 (štirje novi za prikaz brez WebGL); celotni testi repoja niso bili pognani (po navodilu samo ta igra).
- Preverjeno v brskalniku: tekme do konca na 1280×800, 812×375 in 375×812 (samodejni igralec, zdravje in mesto zadnjega kovinarja sta bila za hitrejši konec nastavljena ročno), vse tri kakovosti, zmanjšano gibanje, izguba in povrnitev konteksta WebGL, ponovitev in preskok, »Še enkrat«, meni in premor; odtis stanja pred izrisom in po njem je bil v vseh tekmah enak; konzola brez napak.
- Ni preverjeno: pravi telefon, dejanskih 60 FPS v oknu (razvojni brskalnik omeji na 30; izris traja ~1 ms), drugi brskalniki, zvok na posluh, igra z ljudmi. Naslednje: faza 03.

## Aluminijada: cela tekma, 12 orožij in strani (serija aluminijada, faza 03, 23. 12. 2026)

- Tekma za 2–10 ekip na eni napravi od menija do podelitve: vsi proti vsem, 2 : 2 do 5 : 5, 2 : 2 : 2 ali po meri. Sedem novih orožij (Rondela, Nosilec, Pozabljena malica, Kolut, Ostružki, Hrošč, VPN), zaboji, mine, sodi, dvig vode, dve novi karti, nastavitve z oceno trajanja, vadba, pravila, komentarji in podelitev z nagradami. Igra je še `"soon"`.
- Testi igre 49/49 (celotni testi repoja niso bili pognani, po navodilu samo ta igra): vsako orožje na ravnem, ob robu, vodi in jeklu, 30 ponovitev z vsemi orožji, 50 naključnih tekem do konca, strani 2 : 2, 2 : 2 : 2 in 3 : 1.
- Preverjeno v brskalniku: tekma 2 : 2 do podelitve (812×375, samodejni igralec, zdravje 50 in en kovinar na ekipo), začetek z 10 ekipami na 812×375, 375×812 in 1280×800, vadba z novimi orožji, omarica in meni brez vodoravnega pomikanja, konzola brez napak.
- Ocena trajanja za 4 ekipe in več presega cilj (24–27 min); v meniju je »Krajša tekma« (13–17 min), odločitev o privzetkih čaka na simulator v fazi 04.
- Ni preverjeno: igra z ljudmi, pravi telefon, drugi brskalniki, zvok na posluh. Naslednje: faza 04 (boti).

## Aluminijada: boti in simulator ravnovesja (serija aluminijada, faza 04, 24. 12. 2026)

- Igra proti 1–9 botom: štiri težavnosti (Vajenec, Kovinar, Mojster, Vodja izmene), trije značaji, vse postavitve strani in »Skupaj proti botom«; na eni napravi lahko prosta mesta vodijo boti. Potezo bota pospešiš ali preskočiš. Igra je še `"soon"`.
- Nov `tools/aluminijada-sim.mjs`: ravnovesje orožij, vrstni red in trajanje. Po njegovih meritvah so popravljene številke sedmih orožij in privzete nastavitve: v povprečju 11 min za 2–4 ekipe (prej 16–26) in 19,5 min za 10 ekip (prej 26,5). Najdaljša desetina tekem cilj še preseže.
- Testi igre 57/57 (celotni testi repoja niso bili pognani, po navodilu samo ta igra). V brskalniku tekme z 1, 3 in 9 boti do konca, brez zastojev nad 50 ms med razmišljanjem, konzola brez napak.
- Ni preverjeno: igra z ljudmi, pravi telefon, drugi brskalniki, zvok. Naslednje: Odločitev A (uporabnik), nato sklop 2.

## Aluminijada: prompti za sklop 2 (24. 12. 2026)

- Odločitev A: nadaljuj (uporabnik). Napisani so prompti 05 (sobe), 06 (generator ozemelj), 07 (TV in do 10 igralcev) in 08 (objava); načrt je popravljen po pregledu kode. Igra ni spremenjena. Naslednje: faza 05.

## Aluminijada: sobe (serija aluminijada, faza 05, 24. 12. 2026)

- V sobi vsak igra na svoji napravi, prazna mesta vodijo boti; obrat in stran izbere vsak sam v lobbyju. Tekma preživi odhod igralca na potezi, odhod hosta (tudi med letom izstrelka) in osvežitev strani. Igra je še `"soon"`.
- `Tekma` je ločena od poteka in virov vnosa, protokol (`net/protokol.js`) je čista logika z različico `engine/version.js`. Nov gumb »Končaj umik« deluje tudi na eni napravi. Motor in zlati odtis sta nespremenjena.
- Vodja poteze pošlje največ 11,2 sporočila in 2,7 kB na sekundo. 30 tekem v navideznem omrežju z odhodi ima povsod isti odtis; Firefox in V8 dasta enak odtis.
- Testi 1260/1260 (od tega 80 te igre). V brskalniku: tekma v 3 zavihkih z odhodi, vrnitvijo in drugo tekmo, tekma proti botu in tekma na eni napravi do podelitve.
- Ni preverjeno: pravi telefon, Safari, prava Supabase, igra ljudi na več napravah, FPS v sobi, zvok. Naslednje: faza 06 (ozemlja) ali 07 (TV).

## Aluminijada: generator ozemelj (serija aluminijada, faza 06, 24. 12. 2026)

- Vsaka tekma je lahko na novem ozemlju: griči, otoki, jama, stolpi, hala ali zima (led), v treh velikostih. Kodo ozemlja kopiraš in prilepiš; meni in lobby pokažeta predogled, »Drugo ozemlje« naredi novo, po tekmi izbereš isto ali novo. Igra je še `"soon"`.
- Isto seme da na vseh napravah isto masko; karta se pred uporabo preveri (mesta, voda, zaprte votline, strelni koti). 1200 preizkušenih kart brez rezervne oblike, izdelava v povprečju 25–45 ms. `VERSION = 2`.
- Zaboji zdaj padajo tudi pod strop jame. Ročne karte in zlati odtis motorja sta nespremenjena.
- Simulator: trajanje in poteze brez škode so blizu ročnih kart; stolpi imajo več izločitev z vodo (68 %), griči, hala in zima manj.
- Testi 1276/1276 (od tega 16 novih). V brskalniku vse vrste, ena tekma do podelitve, soba v 2 zavihkih z istim ozemljem, telefon ležeče in pokonci.
- Ni preverjeno: igra ljudi, pravi telefon, Safari, odtis ozemlja v Firefoxu. Naslednje: faza 07 (TV).

## Aluminijada: TV, telefoni in do 10 igralcev (serija aluminijada, faza 07, 24. 12. 2026)

- TV ali prenosnik kaže bojišče, vsak igra s svojim telefonom (tudi način »Samo gumbi«). TV lahko ustvari sobo in kadarkoli odide ali se vrne; tekmo takrat začne prvi igralec s telefona. Brez TV-ja vse deluje kot prej. Igra je še `"soon"`.
- Med čakanjem: ocena časa do poteze, orožje vnaprej, vzkliki in oznake za soigralce (»na časten način«). Ko so vsi ljudje izločeni, boti tečejo 2×, do podelitve lahko tudi preskočiš. `VERSION = 3`, motor je nespremenjen.
- Zamik strel → TV na istem računalniku v povprečju 162 ms (cilj pod 250); v slabem navideznem omrežju 314 ms. 10 igralcev in TV: soba največ 15,6 sporočila/s. Ocena tekme desetih je v povprečju ~19 min.
- Testi 1287/1287 (11 novih). V brskalniku TV in 3 telefoni do podelitve, odhodi TV-ja, 10 ekip na TV-ju, konzola brez napak.
- Ni preverjeno: domače omrežje in prava Supabase, pravi telefoni in TV, Safari, zvok, igra ljudi. Naslednje: večer s prijatelji, nato faza 08 (objava).

## Aluminijada: nagrade, uvod in priprava objave (serija aluminijada, faza 08, 24. 12. 2026)

- Prvi obisk pokaže štiri kratke korake v pravi igri (premik, namerjanje, veter, umik), ločeno za dotik in tipkovnico; »Preskoči« je vedno na voljo, »Ponovi uvod« je v Pravilih. Kdor pride prek povezave sobe, dobi en list z gumbi.
- Nagrade huba enkrat na igralca in tekmo (tudi po osvežitvi in menjavi hosta), 10 dosežkov (2 skrita), 8 nalog, zavihek »Moji rezultati«. Dokler je igra `"soon"`, v hub ne pošlje ničesar.
- Tema igre in naslovna kartica, drsnik za glasnost, okna s fokusom in imenom za bralnike, jasno sporočilo ob nedosegljivem CDN-ju.
- Testi 1303/1303 (16 novih). V brskalniku uvod z dotikom in tipkovnico, tekme do nagrade, soba treh z osvežitvijo in odhodom hosta, štiri velikosti telefona, konzola brez napak.
- Na pravi Supabase odigrana tekma z dvema profiloma in TV-jem, z odhodom hosta in vrnitvijo; nagrade zapisane enkrat, testni uporabniki izbrisani. Najdena in popravljena napaka: Supabase med prenosom preuredi ključe objektov, zato vrnjena naprava ni sprejela stanja tekme (`VERSION = 4`).
- Čaka uporabnika: pravi telefon, odločitev za `"live"`. Ni preverjeno: igra ljudi (prestavljeno na januar 2027), Safari, zvok na napravah.
- **Popravek po preizkusu na pravem telefonu (uporabnik):** na dotik moč določa držanje gumba »Ogenj« (polna po ~1,3 s, spust ustreli, dotik pod ~0,1 s pokaže samo namig), poteg po polju da samo smer, gumba + in − sta odstranjena. Miška in tipkovnica delata kot prej. Gumb »Končaj umik« je odstranjen (tipka K ostane). Testi 1304/1304.
- **Objavljeno (`"live"`) 24. 12. 2026** po potrditvi uporabnika: igra je na nadzorni plošči, nagrade, dosežki in naloge so vklopljeni (naloge od 25. 12.).

## Aluminijada: prompti za sklop 3 (24. 12. 2026)

- Napisani so prompti 09 (orožja 13–22), 10 (orožja 23–30, vozila, stanja, zaboji, veliko ravnovesje) in 11 (pripravljene karte 1–6 z AI ozadji in rezervo). Igra ni spremenjena; ugotovitve iz pregleda kode so v dnevniku načrta. Naslednje: faza 09 ali 11.

## Aluminijada: orožja 13–22 (serija aluminijada, faza 09, 24. 12. 2026)

- Deset novih orožij: Termit, Livarski lonec, Stiskalnica, Varilni gorilnik, Gasilni aparat, Folija, Dostava iz oblaka, Požarni zid, Ctrl+Z in Padalo. Uporabljajo jih tudi boti. Omarica ima štiri skupine in jo vodiš tudi s puščicami. `VERSION = 5`.
- Folija, Ctrl+Z in Padalo ne končajo poteze. Strel, ki nasprotnika porine v vodo, zdaj šteje v škodo strelca.
- Ravnovesje (300 tekem na `m1`): 7,9 kroga, 9,5 min, 55 % izločitev z vodo, nobeno posebno orožje čez 14 % izločitev. Zgrešeno: krogi (cilj 8), boti premalo izbirajo Gasilni aparat, na nekaterih kartah tudi Stiskalnico in Gorilnik, Mojster pa Padalo. Številke so v dnevniku načrta.
- Popravljena napaka iz žive igre: bot na vrvi je lahko ustavil igro.
- Testi 1319/1319. V brskalniku vsako orožje s tipkovnico, miško in dotikom, tekma do podelitve, soba s TV-jem in osvežitvijo, telefon v obeh legah.
- Ni preverjeno: igra ljudi, pravi telefon in TV, Safari, zvok na posluh, prava Supabase. Naslednje: faza 10 ali 11.

## Aluminijada: orožja 23–30 in veliko ravnovesje (serija aluminijada, faza 10, 24. 12. 2026)

- Omarica ima 30 orožij: viličar in dron na daljinca, Virus, Posodobitev sistema, Varnostna kopija, Kava iz avtomata, DROP TABLE in Mainframe. Viličar, DROP TABLE in Mainframe pridejo samo iz zabojev. Nov dosežek »Polna omarica«.
- Boti uporabljajo vseh 30 orožij in prevzeto vožnjo končajo. `VERSION` je 6.
- Veliko ravnovesje v štirih krogih: na `m1` 10,0 kroga in 12,1 min (1200 tekem), nobeno posebno orožje čez 10 % izločitev. Simulator ima novi stikali `--daj` in `--eni`.
- Zgrešeno: DROP TABLE prinese 64 % zmag (cilj do 62, odloči uporabnik); Stiskalnico, Gasilni aparat in Gorilnik boti na večini kart izberejo pod 2 %; začetnik dobi 54 % tekem; Mojster in Vodja izmene razmišljata dlje od cilja. Tabela je v dnevniku načrta.
- Testi 1340/1340. Soba v 3 zavihkih z osvežitvijo sredi vožnje, TV z 10 ekipami, telefon v obeh legah.
- Ni preverjeno: pravi telefon in TV, igra ljudi, Safari, zvok na posluh, prava Supabase. Naslednje: faza 11.

## Aluminijada: šest prizorišč (serija aluminijada, faza 11, 24. 12. 2026)

- Nove karte: Livarna (talina namesto vode), Stiskalnica, Valjarna (tekoči trakovi stečejo za 4 s po strelu), Kovačija, Skladišče rondel in Strežniška soba (Alcad, strop in dve etaži). Vsaka ima svojo halo v ozadju, narisano v kodi. `VERSION = 7`.
- Izbirnik karte s predogledi v treh skupinah, v meniju in sobi; »Samodejno« izbere prizorišče v približno tretjini tekem. Stare karte in kode ozemelj so nespremenjene.
- Simulator: Kovačija in Alcad v ciljih. Zgrešeno: krogi v Valjarni (13,7) in Skladišču (14,7, cilj do 13), poteze brez škode v Stiskalnici (51 %, cilj do 50), majhna prednost začetnika v Livarni (58 % v 220 tekmah). Tabela je v dnevniku načrta.
- Testi 1350/1350. V brskalniku vse karte, dve do podelitve, soba z osvežitvijo in odhodom hosta med tekom trakov, TV, telefon v obeh legah.
- AI ozadja za vseh šest kart (Codex, 0,58 MB) je uporabnik potrdil; brez slike ostane hala iz kode. Ni preverjeno: pravi telefon in TV, Safari, igra ljudi, zvok na posluh, prava Supabase.

## Aluminijada: kampanja 1–2 (serija aluminijada, faza 12, 25. 12. 2026)

- Zavihek Kampanja: poglavji Prvi šiht in Livarna, 12 misij (hoja, streljanje, kljuka, uganka, zbiranje, reševanje, obramba, boji) in šefa mojster Jože ter Zajemalka. Ena zvezdica odpre naslednjo misijo, preskoka ni.
- Motor zna cilje, pogoje in skripte misij (`VERSION = 8`); navadne tekme so nespremenjene. Napredek je v svojem oblačnem slotu, gost ga ima lokalno.
- Novo orodje `tools/aluminijada-kampanja.mjs` dokazuje prehodnost: posnete rešitve za ★ in ★★★ ter boji z boti. Zgrešeno: šef 2-6 pri Vajencu traja 11 min (cilj 10), nekaj oken strela je za enoto preozkih. Tabela je v dnevniku načrta.
- Testi 1378/1378. Ni preverjeno: dotik pri vseh vrstah misij (preverjen v 1-1 in 1-2), pravi telefon, Safari, zvok na posluh, prava Supabase. Naslednje: uporabnikov preizkus misij 1-1 do 1-6, nato faza 13.

## Aluminijada: kampanja 3–5 (serija aluminijada, faza 13, 25. 12. 2026)

- Poglavja Po svetu, Izpad v Alcadu in Velika rja: 18 misij, šefi Delovodja korozije, Oksidni velikan in Rjasti kolos z Mojstrom Oksidom. Rjavci kot nasprotniki, misija v temi, stikala, reševanje okuženih, podelitev pokala in zahvale. Kampanja ima zdaj 30 misij in 90 zvezdic.
- Novi dosežki: Prek luže, Sistem spet dela, Velika rja, Devetdeset zvezdic. `VERSION = 9`, dosedanji napredek ostane.
- Prehodnost vsake misije je dokazana s posneto rešitvijo ali s 100 tekmami botov. Zgrešeno: 4-6 je prelahek (Kovinar 97 %), nekaj bojev je daljših od cilja. Tabela je v dnevniku načrta.
- Osem slik zgodbe (Codex) je uporabnik potrdil 25. 12. 2026; brez slik ostanejo prizori iz kode. Ni preverjeno: igra človeka, cele misije z dotikom, pravi telefon, Safari, zvok na posluh, prava Supabase. Naslednje: prompti za sklop 5 (faze 14–16).

## Aluminijada: prompti za sklop 5 (25. 12. 2026)

- Napisani so prompti 14a (karte 7–12), 14b (urejevalnik in karte skupnosti), 15 (dnevni izziv, naloge z enim strelom, čelade in pokali) in 16 (popravki kampanje, ravnovesje, glasba, zmogljivost, dostopnost, zaključek). Igra, SQL in baza niso spremenjeni.
- Faza 14 je razdeljena, zato ima serija 17 promptov. Uporabnik je izbral en poskus dnevnega izziva na dan, večino predmetov za kovance in glasbo iz kode.
- Naslednje: 14a. Popravki kampanje (razdelek 1 v 16) se lahko izvedejo prej, ko uporabnik vpiše opombe.

## Aluminijada: karte 7–12 (serija aluminijada, faza 14a, 25. 12. 2026)

- Šest novih prizorišč: Sevojno, Šibenik, New York, Razvoj (jeklene celice), Menza (tri malice na pultih) in Pohorje (ledena smučišča, 4–10 ekip). Skupaj dvanajst. Vsako ima ozadje iz kode; misije v Sevojnu, Šibeniku in New Yorku nimajo več tovarne v ozadju. `VERSION = 10`.
- Kampanja je nespremenjena: 34 posnetih rešitev in boji 3-1, 3-4, 3-6 dajo enak izid kot prej.
- Zgrešeno: New York (prednost začetnika 64 %, 15,8 min), Razvoj (izločitve z vodo 47 %, 16,9 min), bot v Razvoju prevečkrat obstane (4,4 % potez). Tabela je v dnevniku načrta.
- Čaka na uporabnika: katera karta mu ni všeč. AI ozadja vseh šestih novih prizorišč so potrjena (risan slog). Ni preverjeno: igra človeka, pravi telefon, Safari, prava Supabase. Naslednje: 14b.

## Aluminijada: urejevalnik in karte igralcev (serija aluminijada, faza 14b, 25. 12. 2026)

- **Baza je posodobljena** (migracija `aluminijada_karte_igralcev` 25. 12. 2026, po uporabnikovi potrditvi): 2 tabeli, 2 RPC, RLS. Pravice preizkušene z začasnimi profili v razveljavljeni transakciji, ostankov ni. Obstoječe tabele niso spremenjene.
- **Popravek v `shared/adapters/supabase.js`** (`2cf01e1`): seznam kart skupnosti je na pravi bazi vračal PGRST201 (dvoumna povezava do `profiles`), tudi v Krogli in Motoristu. Odpravljeno za vse tri; v živo velja po pushu.
- Nova stran `games/aluminijada/editor.html`: čopič, liki, radirka, trak, začetna mesta, zrcaljenje, preverjanje v živo, do 20 osnutkov v `game_saves` (`karta-<n>`), datoteka JSON, preizkus v vadbi ali proti botu, objava po tekmi botov.
- V izbirniku kart je skupina »Karte igralcev« (moje, novo, največ igrane). V sobi karto pošlje host, na zahtevo pa vsak, ki jo ima. Dosežka Arhitekt in Domači teren. `VERSION = 11`.
- Preverjeno z `?offline=1`: risanje z miško in z navideznim dotikom, soba treh zavihkov (osvežitev gosta, odhod hosta), TV kot host, objava, posodobitev, umik, nedosegljiva skupnost, ime z `<img onerror>`; 375×812, 812×375, 1280×720. Vsi testi (1423) uspešni, rešitve kampanje enake.
- Ni preverjeno: prijavljen igralec v brskalniku na pravi Supabase, pravi telefon in tablica, Safari, posnemanje ×4 počasnejšega procesorja (izračunano ~26 ms). Uporabnik naj eno karto nariše s prstom. Naslednje: 15.

## Aluminijada: dnevni izziv, naloge in trgovina (serija aluminijada, faza 15, 25. 12. 2026)

- **Baza je posodobljena** (migracija `aluminijada_trgovina` 25. 12. 2026, po uporabnikovi potrditvi): dodanih 21 predmetov trgovine, ostalih 135 je nespremenjenih, baza se ujema s katalogom. Ostale tabele, tudi `public.scores`, niso vključene.
- Zavihek Izzivi: dnevni izziv (5 strelov, 5 tarč, en poskus na dan, lestvica Danes in Teden, ogled strelov drugih, vadba po oddaji) in 12 nalog z enim strelom.
- 12 dodatkov za čelado in 9 pokalov (14 za kovance, 7 z dosežki), narisani v kodi; vidijo se v tekmi, sobi, na TV-ju, na lestvici tekme in na podelitvi. Trije dosežki, nalogi za dnevni izziv od 27. 12. `VERSION = 12`.
- Preverjeno: 400 dni zapored brez nerešljive tarče (2000 tarč, okno ±6 kota in ±4 moči); Mojster povprečno 806 točk (cilj 600–850), naključno streljanje 120 (cilj pod 150). Krog bližine je zato 50 enot namesto predlaganih 120.
- Rešitve kampanje in zlati odtisi so nespremenjeni.
- Ni preverjeno: oddaja in nakup na pravi Supabase, druga naprava istega igralca v živo, pravi telefon, Safari, `prefers-reduced-motion` v brskalniku (samo v kodi). Uporabnik naj izziv odigra tri dni in pove, ali je prelahek. Naslednje: 16.

## Aluminijada: vsa ozadja v risanem slogu (25. 12. 2026)

- Prvih šest ozadij (Livarna, Stiskalnica, Valjarna, Kovačija, Skladišče, Alcad) je narisanih na novo v istem ploskem risanem slogu kot karte 7–12 in potrjenih (`d1264a0`). Vseh 12 prizorišč ima zdaj enoten slog, svetlost v igri ureja `SVETLOST` v `view/ozadja.js`.
- Ni preverjeno: pravi telefon.

## Aluminijada: zaključek, prvi del (serija aluminijada, faza 16, 25. 12. 2026)

- **Kampanja** (`fe8194f`): krajši šefi 2-6, 3-6 in 4-6 ter misiji 3-1 in 5-1; zvezdica »brez izgub« je pri 4-6 in 5-6 »največ 1 izgubljen«. **Ravnovesje** (`d43beb6`, `VERSION = 13`): voda se na petih počasnih kartah dvigne prej. **Zmogljivost** (`92188ab`): boti razmišljajo 10–17 % hitreje z enakimi izidi, zvoki se naložijo po potrebi. **Dostopnost** (`30e66b5`): večji napisi, ogenj z dvema dotikoma, tipkovnica, bralnik zaslona.
- Meritve prej → potem, končne tabele in zgrešeni cilji: dnevnik v `prompts/aluminijada/NACRT.md`. Testi: 1456 od 1457 v enem polnem zagonu (z glasbo); edini neuspeh je bila meja 150 ms pri sestavi največje karte ob polno obremenjenem procesorju, sam test trikrat zapored 63–70 ms. V brskalniku `tests.html` brez drugih neuspehov, dolga simulacija Patrulje ni bila počakana do konca.
- **Ob tem vnosu serija še ni bila končana** (zaključek spodaj). Čakali so: potrditev glasbe na posluh (šest skladb je v igri na poskušnji), iPhone, Android in TV, prava Supabase, večer s prijatelji januarja 2027 (DROP TABLE).

## Aluminijada: serija končana (26. 12. 2026)

- Uporabnik je z igro zadovoljen in je serijo zaključil (17/17). Glasba ostane, DROP TABLE ostane, kot je. Spremenjeni so samo dokumenti.
- Ni bilo preverjeno: iPhone s Safarijem, Android in TV, prava Supabase (dve napravi, menjava hosta, objava karte, dnevni izziv, nakup), večer s prijatelji. To ni več pogoj; najdene napake gredo v `POPRAVKI.md`.

## Lane wars: prototip boja (serija lane-wars, faza 01, 26. 12. 2026)

- `prototypes/lane-wars/` (`8375847`): ena steza s tremi vrstami, dve dobi, Naprej / Drži, skupne izkušnje, trije AI, testi in `--sim`. Ni v `games.json` in ne oddaja v hub.
- Zgrešeni trije cilji: zbiranje valov je premočno (86 %), baza pade pred 10:00 le v 76 % iger, prilagodljivi AI proti sami pehoti 53 %. Tabela, številke in odstopanja: dnevnik v `prompts/lane-wars/NACRT.md`.
- Naslednje: **odločitev A** (uporabnik). Faza 02 ni začeta.
- **1. krog popravkov** (`9e34c2c`): po želji uporabnika čim bližje Age of War — ena kolona, pogled od strani s kamero, brez Naprej / Drži, izkušnje samo za dobo, brezplačen posebni napad, stolpi na bazi. Baza pade v 100 % iger, srednje trajanje 5:40; zgrešena cilja: varčevanje 68 %, stolpar proti zbiralcu 79 %.

## Lane wars: motor, pet dob in AI (serija lane-wars, faza 02, 26. 12. 2026)

- `games/lane-wars/` (`8800797` – `6a3734e`): deterministična simulacija, 20 enot, 10 stolpov, 5 posebnih napadov, pravila Zalet, Ščit, Eksplozija, Kritje in Polje, AI (3 osebnosti × 3 težavnosti), preprost izris, `?debug=1`. V `games.json` ostane `"soon"`, v hub ne oddaja.
- `tests/lane-wars.js` (22 testov) in `tools/lane-wars-tune.mjs` (~1 min, en proces).
- Najdeno in popravljeno: sama elita je premagala Težko v 100 % partij; elita je zdaj 20 % dražja in 20 % šibkejša (2 %).
- Zgrešeni cilji (tabela v dnevniku v `prompts/lane-wars/NACRT.md`): sama pehota proti stalni mešanici čez vse dobe, oklep + strelec proti Srednje (93 %), elita + strelec proti Težko (55 %), Srednje proti Lahko (92 %), tri enote tik nad mejo, Lahko ima krajše partije.
- Ni preverjeno: pravi telefon, ležeče, tipkovnica v brskalniku, zvok, sličice na sekundo. Naslednje: faza 03 (videz in zvok), ni začeta.
- **Popravek po partijah uporabnika** (`92c7844`): elita je manjša (mamut 200 zlata), AI jo zdaj res kupi (prej jo je le načrtoval, zato meritev elite ni veljala). Elita + strelec proti Težko 8 % namesto 55 %. Pozne elite ostajajo redke, znova v fazi 04.
- **Obramba AI** (`65bd550`): AI brani bazo že pred eno enoto in takrat ne varčuje. Partije so daljše (Srednje 6:42), ponavljanje istega ne premaga več Srednje. Odprto: peta doba (laserski strelec, plazma ščitnik) in stolpar proti zbiralcu.

## Orodjarna: pregled assetov (točka 95, prvi del, 26. 12. 2026)

- `node tools/orodjarna.mjs` → `http://localhost:8125/` (samo ta računalnik, samo branje). Po igrah: slike s povečavo, promptom in stanjem pregleda, zvoki, glasba iz kode (11 iger), vrtljivi 3D modeli; pri vsakem pot, velikost in vir iz `CREDITS.md`; iskanje ter filtri za pregled, neuporabljene in manjkajoče. Popis se naredi sproti ob odprtju, z gumbom ali ob vrnitvi na stran.
- Stanje: 403 slike, 186 zvokov, 31 modelov; nobena datoteka ni videti neuporabljena, nobena ne manjka. Zaznava išče imena v kodi, zato je oznaka »neuporabljeno?« le namig. Brez vira v `CREDITS.md`: `impol.png` (pinball), ikoni v `shared/icons/`, `colormap.png` (Minigolf 3D).
- Izmerjeno: 80 od 81 različic skladb odda zvok. **Najdena napaka:** »Džungla« v Kamnitem kolesu (`games/kolo/audio.js`, `leadPw: 0.3`) ne igra, ker `shared/retro/sid.js` je poznal le širine 0.125, 0.25 in 0.5. Napaka je ob začetku takega odseka prekinila tudi korak igre (izgubljeni dogodki tega koraka). **Popravljeno isti dan:** sintetizator izračuna val za poljubno širino.
- Ni zajeto: sintetizirani učinki iz kode, asseti v `prototypes/`, napredek v živo (drugi del točke 95).

## Orodjarna: napredek v živo (točka 95, drugi del, 26. 12. 2026)

- Zavihek **Napredek**: kaj teče (testi, AI slike s sličicami, koraki Godot izvoza, 18 orodij za simulacije in proge), preostali čas, neuspehi, poraba Codexa ob zadnjem zagonu slik, zadnjih 40 zagonov. Poraba Clauda: žetoni iz lokalnih dnevnikov Claude Code (`tools/orodjarna/claude.mjs`; samo številke, brez klicev), odstotkov omejitve paketa v dnevnikih ni. »Claude dela«: projekt, trajanje, korak s seznama nalog in ali še dela, iz istih dnevnikov (brez besedil, ukazov in imen datotek). Orodja pišejo v `.napredek/` (`tools/lib/napredek.mjs`, ni v gitu); brez Orodjarne delajo kot prej, napaka pri zapisu jih ne ustavi.
- Preostali čas: testi iz trajanj posameznih testov, slike iz povprečja narejenih, ostalo iz zadnjega uspešnega enakega zagona. Prvi zagon ga zato nima. Simulacije kažejo zadnjo izpisano vrstico, ne deleža.
- Preizkušeno: pravi Godot izvoz (v začasno mapo) in neuspel izvoz, Lane wars `--hitro`, testi (uspešni, brez zadetkov, prekinjeni), telefon 375 × 812. AI slike le s ponarejenim Codexom v kopiji, ne s pravim zagonom.
- Godot uvoz na tem računalniku spremeni konce vrstic v `.import` datotekah (vsebina enaka); po preizkusu povrnjeno.

## Lane wars: videz, zvok in vmesnik (serija lane-wars, faza 03, 26. 12. 2026)

- `games/lane-wars/` (`c12afaf`, `ed48dfc` in zaključni popravki): izris petih dob, učinki, pasice, zvoki iz sinteze, vmesnik s sličicami in razlogi, podatki o enoti, namigi, konec z `ui.results`, tema v `shared/themes.js`. Simulacija nespremenjena (hash `640c2ece`), ostane `"soon"` in ne oddaja v hub.
- Trije novi testi (27 skupaj). Vsi testi repoja 1484 od 1484.
- Meritve in posnetki: dnevnik v `prompts/lane-wars/NACRT.md`. Ni preverjeno: zvok na posluh in pravi telefon. Naslednje: faza 04, ni začeta.

## Lane wars: kovačnica, rudnik in dnevni izziv (serija lane-wars, faza 04, 26. 12. 2026)

- `games/lane-wars/` (`5a951d4`, `5d05d5c` in zaključni popravki): kovačnica in rudnik (gumb 🔨, tipke Z / X / C / M, AI vlaga po osebnosti), dnevni izziv z desetimi modifikatorji (`daily.js`, poskusi prek `cloud.js`), pripravljena in izklopljena oddaja v hub (`report.js`). Igra ostane `"soon"`.
- Osem novih testov (35 skupaj), orodje ima nova sklopa `nalozbe` in `dnevni`. Vsi testi repoja 1499 od 1500: padla je časovna meritev karte Aluminijade, ponovljena sama uspe.
- Zgrešeni cilji (tabela v dnevniku v `prompts/lane-wars/NACRT.md`): pozne elite AI še vedno skoraj ne kupi, Srednje proti Lahko 95 %, stolpar proti zbiralcu na Težko 23 %, sama pehota proti stalni mešanici čez vse dobe. Naslednje: faza 04b, ni začeta.

## Lane wars: poskus z naslikanimi liki in gibi (serija lane-wars, faza 04b, 1. del, 26. 12. 2026)

- `games/lane-wars/` (`1e36754` in zaključni popravki): liki kamene dobe iz delov (`gibi.js`, `gibalec.js`, `lutke.js`, `art/liki.js`), naslikano ozadje in baza, nastavitev »Grafika: slike / klasična«, stran za ogled `art/pregled.html`. Simulacija nespremenjena (hash `39e771c9`), igra ostane `"soon"`.
- Slike niso commitane, dokler jih uporabnik ne potrdi (odločitev C); brez njih igra riše klasično.
- Štirje novi testi (39 skupaj). Vsi testi repoja 1503 od 1504: padla je časovna meritev karte Aluminijade (356 ms pod obremenitvijo), ponovljena sama uspe.
- Meritve, poraba in pomanjkljivosti: dnevnik v `prompts/lane-wars/NACRT.md`.

## Lane wars: naslikana grafika in gibi vseh petih dob (serija lane-wars, faza 04b, 26. 12. 2026)

- `games/lane-wars/` (`1e36754`, `a7ebed2`, `4bd8c13`, `139c2cb`, `df62308`, `2252b3d`, `fec488d`): 20 enot iz delov, ozadja, baze, stolpi in ikone gumbov iz AI slik (50 slik, 3002 KB), klasična grafika na izbiro in kot rezerva. Simulacija nespremenjena (hash `39e771c9`), igra ostane `"soon"`.
- Vsi testi repoja 1504 od 1504. 161–229 sličic na sekundo pri 2×20 enotah in 4× upočasnjenem procesorju.
- Pomanjkljivosti in podrobnosti: dnevnik v `prompts/lane-wars/NACRT.md`. Naslednje: faza 04c, ni začeta.

## Lane wars: ravnovesje in preverjanje pred objavo (serija lane-wars, faza 04c, 26. 12. 2026)

- `games/lane-wars/` (`fa488cf`, `eaf4e09`): dohodek raste z dobo, trdnejši strelci, AI si zapomni nasprotnikove enote, cenejše in hitrejše elite; cela besedila na gumbih na telefonu, manj prekrivanja ob topu in tanku. Hash `cd640501`, igra ostane `"soon"`.
- Nov merilnik `tools/lib/lane-wars-igralec.mjs` (sklop `igralec` v `tools/lane-wars-tune.mjs`): smiseln igralec s samo pehoto je prej premagal Težko v 99 %, zdaj v 34 %.
- Še zgrešeno: top in tank sta redko dosegljiva, oklep + strelec proti Srednje 94 %, naložbe na Težko 70 %. Vsi testi repoja 1507 od 1507 (42 testov igre).
- Tabela in podrobnosti: dnevnik v `prompts/lane-wars/NACRT.md`. Naslednje: odločitev uporabnika o objavi.

## Lane wars: objava in nasvet ob porazu (serija lane-wars, odločitev B, 26. 12. 2026)

- `games.json` (`"live"`, 5 nalog), `shared/achievements.js` (8 dosežkov), `report.js` (`LIVE = true`), glavni `README.md`.
- Ob porazu igra pove, kateri razred je podrl največ enot in kaj poslati proti njemu. Popravljen prikaz XP na zaslonu ob koncu.
- Oddaja preverjena samo offline. Naslednje: faza 04d, prenova vmesnika.

## Lane wars: prenova vmesnika (faza 04d, 26. 12. 2026)

- Nov videz vrha, kart enot, dejanj, kartic, menija in konca igre: temna kovina, medeninast rob, portreti pred ozadjem dobe, lastne ikone SVG (`znaki.js`).
- Simulacija nespremenjena (hash `cd640501`), testi igre 43 od 43; vseh testov repoja po želji uporabnika nismo pognali.
- Na ležečem telefonu so mesta v vrsti izdelave 38×44 px. Naslednje: obseg in prompti sklopa 3.

## Lane wars: zemljevidi z več stezami in zastava (faza 05, 27. 12. 2026)

- `games/lane-wars/` (`3c9fd57`, `d83df81` in zaključni commit): Dve dolini, Bližnjica in Trije prelazi (`maps.js`), zastava, AI izbira stezo, izris stez ena nad drugo (potrdil uporabnik), izbira z dotikom ali ↑/↓, zemljevid v dnevnem izzivu od 28. 12. 2026, dosežka `dve-fronti` in `zastavonosa`.
- Ena steza je nespremenjena (hash `cd640501`). Nov sklop `zemljevidi` v `tools/lane-wars-tune.mjs`; vsi cilji držijo, Težko proti Srednje na Treh prelazih je na meji (69–75 %).
- Testi igre 50 od 50. Vsi testi repoja: 1514 od 1515; padla je le časovna meja sestavljanja največje karte v Aluminijadi (204 ms, meja 150) na obremenjenem računalniku, koda Aluminijade ni spremenjena, posebej pognan test trikrat uspe (81–115 ms).
- Poenostavljen meni proti AI: težavnost, zemljevid, »Začni«; tip nasprotnika je privzeto naključen, pred bojem ga pokaže kartica, ročna izbira je pod »Več možnosti«.
- Meritve in kaj ni preverjeno: dnevnik v `prompts/lane-wars/NACRT.md`. Naslednje: faza 06, ljudstva.

## Lane wars: ljudstva in zaključno ravnovesje (faza 06, 27. 12. 2026)

- `games/lane-wars/` (`20a6d87` in zaključni commit): Gorjani, Brodarji in Stepnjaki (`factions.js`), 15 svojih enot s slikami (Codex, Gorjane potrdil uporabnik), posebnosti odboj, popravilo, mreža, prebod, plen in bes; izbira za obe strani pod »Več možnosti«, ljudstvi v dnevnem izzivu od 28. 12. 2026, dosežki `zmaga-<ljudstvo>` in tedenska naloga.
- Osnovne številke so zamrznjene, nov hash ene steze `93bf01db`. Stopnja rudnika stane 120 zlata (prej 90), s tem so naložbe na Težki in »najprej poln rudnik« v mejah.
- 200 dnevnih izzivov: 74 % zmag bota, vsak dan rešljiv. Nov sklop `ljudstva` v `tools/lane-wars-tune.mjs`.
- Ne drži: stalna taktika smiselnega igralca na Treh prelazih med ljudstvi ni izenačena (21–70 %); AI proti AI je.
- Vsi testi repoja: 1522 od 1525. Dva padca sta bila v tej fazi (ključi dosežkov, dolžina nog lovca in stepskega jezdeca) in sta popravljena, testi igre so zdaj 60 od 60; tretji je znana časovna meja sestavljanja največje karte v Aluminijadi (201 ms, meja 150), ki posebej pognana uspe.
- Meritve in kaj ni preverjeno: dnevnik v `prompts/lane-wars/NACRT.md`. Naslednje: faza 07, kampanja.

## Lane wars: kampanja, 1. poglavje (faza 07, prvi del, 28. 12. 2026)

- `games/lane-wars/` (`missions.js`, `campaign.js`, `kampanja.js`): zemljevid »Skozi dobe« s petimi bitkami kamene dobe, cilji, valovi, šef, karavana, prepovedi, tri zvezdice in »Lažje« po drugem porazu; napredek v `game_saves`. Nov dosežek `poglavje-1` in tedenski nalogi (od 29. 12. 2026).
- Osnovne številke in hash `93bf01db` so nespremenjeni. Meritve in kaj ni preverjeno: dnevnik v `prompts/lane-wars/NACRT.md`; orodje `node tools/lane-wars-tune.mjs --samo kampanja`.
- Vsi testi repoja: 1538 od 1540. En padec je bil v tej fazi (test ni našel mesta, kjer se odklene `poglavje-1`) in je popravljen; drugi je znana časovna meja največje karte v Aluminijadi (191 ms, meja 150).
- Prvo poglavje je uporabnik potrdil 28. 12. 2026; poglavja 2–5 so spodaj.

## Lane wars: kampanja, poglavja 2–5 (faza 07, zaključek, 28. 12. 2026)

- Kampanja »Skozi dobe« ima vseh 25 bitk (5 poglavij, 5 šefov, 75 zvezdic). Nova dosežka `kampanja` in `vse-zvezdice`; »Lažje« da še 2 zlata na sekundo, pri bitkah s časovno omejitvijo pa minuto več.
- Osnovne številke in hash `93bf01db` so nespremenjeni. Vsaka bitka je prehodna tudi z ljudstvi; tabela meritev, odstopanja in kaj ni preverjeno: dnevnik v `prompts/lane-wars/NACRT.md`.
- Vsi testi repoja: 1539 od 1540; edini padec je znana časovna meja največje karte v Aluminijadi (202 ms, meja 150), ki posebej pognana uspe.
- Naslednje: faza 08, drevo znanja.

## Lane wars: drevo znanja (faza 08, 28. 12. 2026)

- `games/lane-wars/tech.js` in `drevo.js`: tri veje (Vojska, Gospodarstvo, Obramba), 18 vozlišč, izbira A ali B, brezplačna ponastavitev. Znanje je število zvezdic. Velja samo za igralca v kampanji in proti AI, z možnostjo »Igraj brez drevesa«; v dnevnem izzivu ga ni. Nov dosežek `ucenjak`.
- **Popravljena napaka iz faze 07:** igra se zaradi sintaktične napake v `kampanja.js` ni naložila; test zdaj nalaga tudi zaslonska modula.
- Osnovne številke, podatki bitk in hash `93bf01db` so nespremenjeni. Vsi cilji drevesa so v mejah; meritve in kaj ni preverjeno: dnevnik v `prompts/lane-wars/NACRT.md`.
- Vsi testi repoja: 1548 od 1548 uspešnih.
- Sklop 3 je končan; naslednje: »napiši sklop 4 (09 dvoboj, 10 zvok, vodič, kozmetika)«.

## Lane wars: prompti sklopa 4 (28. 12. 2026)

- Napisani `prompts/lane-wars/09-dvoboj.md`, `10-zvok.md` in `10b-vodic-kozmetika.md`; faza 10 je razdeljena, ker zvok dvakrat čaka na uporabnika. Samo dokumenti, koda in testi nedotaknjeni.
- Odločitve O20–O25 in kar čaka na uporabnika: `prompts/lane-wars/NACRT.md`. Naslednje: faza 09.

## Lane wars: dvoboj 1 na 1, posnetki in liga (faza 09, 28. 12. 2026)

- `games/lane-wars/`: dvoboj prek sobe (koda ali `?room=`) z gledalci in TV-jem, ena igra ali na dve zmagi, odhod s 30 s čakanja, prenos hosta, pavza na prošnjo, emoti. Vsaka stran vidi svojo bazo levo (`pogled.js`). Pari ljudstev, ki niso izenačeni, se na tistem zemljevidu igrajo brez ljudstev (`pari.js`).
- Posnetki zadnjih 10 partij na napravi s predvajalnikom in deljenjem s povezavo (`replay.js`, `predvajalnik.js`), liga tedna s prvimi 10 dvoboji (`liga.js`), dosežki `dvoboj-zmaga`, `obrat` in `reziser`, naloga »Zmagaj dvoboj v Lane wars«.
- Osnovne številke in hash `93bf01db` so nespremenjeni, sprememb baze ni. Meritve parov, odstopanja in kaj ni preverjeno (tudi dvoboj prek pravega Supabasea): dnevnik v `prompts/lane-wars/NACRT.md`.
- Vsi testi repoja: 1568 od 1569; edini padec je znana časovna meja največje karte v Aluminijadi (203 ms, meja 150), ki posebej pognana uspe.
- Naslednje: faza 10 (zvok) ali 10b (vodič in kozmetika).

## Lane wars: glasba in posnetki zvokov (faza 10, 28. 12. 2026)

- Skupno orodje za AI zvok `tools/zvok.mjs` (seznam, naročilo Codexu, obdelava, stiskanje z ffmpeg, manifest, meritve) in stran za poslušanje `tools/zvok/pregled.html`; uporabno tudi za druge igre. `tools/art.mjs` in `tools/zvok.mjs` si delita `tools/lib/codex.mjs`.
- Lane wars ima 6 skladb (meni in pet dob, s prelivom ob novi dobi) in 28 posnetkov učinkov, skupaj 4,2 MB. Brez datoteke ali ob izbiri »klasični« igra dosedanja sinteza. V »Več možnosti« sta stikalo in glasnost glasbe, glasnost učinkov ter izbira zvoka.
- Hash `93bf01db` je nespremenjen. Meritve, odstopanja in kaj ni preverjeno: dnevnik v `prompts/lane-wars/NACRT.md`; poraba in pogoji uporabe: `PREGLED-ZVOKA.md`.
- Naslednje: faza 10b (vodič, priročnik in kozmetika).

## Lane wars: vodič, priročnik in kozmetika (faza 10b, 28. 12. 2026) — serija končana (14/14)

- Vodena prva partija v sedmih korakih (`vodic.js`): čas stoji, dokler igralec ne naredi prikazanega, izgubiti ni mogoče, preskoči se kadar koli; zapis je v `game_saves`, dosežek »Vajenec na steni«.
- Priročnik (`prirocnik.js`) z vsemi 35 enotami, stolpi, posebnimi napadi, ljudstvi in pravili; številke bere iz podatkov igre. Dostopen iz menija, s pavze in v dvoboju.
- Trgovina: 6 praporjev in 4 učinki nove dobe (`oprema.js`), samo videz; v dvoboju jih vidita tudi nasprotnik in gledalec.
- Vsi testi 1586/1586. `balance.js` in hash `93bf01db` sta nespremenjena. Deset predmetov `lane-wars-…` je vpisanih v pravo bazo (potrdil uporabnik).

# Alu obramba — urejevalnik, nivoji igralcev, Tedenska izmena in trgovina, 4. del (prompt 84, 28. 12. 2026, commit `789d0d7`) — serija končana (4/4)

## Načrt
- [x] Urejevalnik (teren, valovi na časovnici, pravila, objava) za telefon in namizje, preizkus takoj, avtopilot, razveljavi, osnutki online
- [x] Objava šele po lastni zmagi: posnetek ukazov je dokaz, preveri se v brskalniku in v testu
- [x] Nivoji igralcev (novi, všečkani, najtežji, prijatelji, moji, iskanje, oznake, všeček, prijava), povezava `?nivo=` tudi brez objave
- [x] Tedenska izmena z lestvico, 5 dosežkov, 2 nalogi, 23 predmetov v trgovini (samo videz, vidni tudi soigralcem)
- [x] SQL z RLS, migracije, advisorja, testi `tests/alu-obramba-4.js` (16), dokumentacija

## Dnevnik
- **Tabele se imenujejo `alu_obramba_custom_levels` …** in ne `alu_levels` kot v promptu, ker jih po tem vzorcu bere skupni hub API (Krogla, Motorist).
- **Nivoji igralcev ne dajo vijakov, zvezdic in napredka nalog za zmage**, sicer bi si jih igralec izdelal sam. Lasten in neobjavljen nivo ne da ničesar.
- **Strežnik preveri obliko dokaza, odigra pa ga odjemalec** (kot druge lestvice »na časten način«).
- **Dokaz je vezan na `hashState`:** sprememba ravnovesja razveljavi stare dokaze; nivo ostane igralen, izgubi le znak »preverjen«.
- **»Prijatelji«** so vsi drugi igralci, ker hub seznama prijateljev nima. Dosežek »izbran« se odklene, ko avtor v tednu izbora odpre Nivoje.
- **Popravljeno med preverjanjem v brskalniku:** zavihek Objava je bil na telefonu širši od zaslona, časovnica preredka, zastava skrita za karticami,
  zlati sloj olivne barve, sklanjatve (»4 valovi«), vijaki v rezultatu Tedenske izmene, čeprav jih ta ne da.

## Preverjanja
- Brskalnik `?offline=1`: urejanje s kliki in vlečenjem na 375×812, zmaga, objava, odprtje prek povezave kot drugi igralec, zmaga, všeček, iskanje, Tedenska izmena
  do lestvice, nakup in oprema petih predmetov, co-op (vsak vidi opremo drugega), povezava brez objave. Konzola brez napak v igri, trgovini in na nadzorni plošči.
  Zmage je odigral avtopilot (`aluDebug.advance`).
- Testi: `alu-obramba` 84/84, `dosežki advent art teme games`, lokalni hub in katalog trgovine; vseh testov repoja nisem poganjal.
- Avtopilot zmaga 50 od 52 sestavljenih tedenskih izmen; popravljen posnetek je zavrnjen.
- Supabase: objava, ponovna objava, objava brez dokaza, neposreden `update`, lasten všeček, dvojni všeček, izid, tuje brisanje, tri prijave in nivo tedna
  v razveljavljeni transakciji s pravicami `authenticated`; stolpci in RPC-ji odjemalca se ujemajo z bazo, prijava je obvezna. Advisorja brez novih vrst opozoril.

## Ni bilo preverjeno
- Objava in igranje v brskalniku s pravo prijavo (testnih računov v produkciji nisem ustvarjal); menjava nivoja tedna v ponedeljek.
- Pravi telefon; težavnost sestavljenih izmen s pravimi igralci.

# Herodle — nadgradnja Skupin: Mega 5×5, namig, prijatelji, razlaga, prijave (prompt 69, 28. 12. 2026, commit `07542ef`)

## Načrt
- [x] Generator za dve obliki; 4×4 bajtno enak kot prej (50 posnetih seedov), Mega 5×5 z vsaj 2 zavajajočima skupinama (1000 nedelj)
- [x] Mega 🧩 ob nedeljah: zavihek z odštevanjem, lestvica, niz nedelj, statistika, arhiv, vadba, Herodex
- [x] Namig 💡 za življenje, »Prijatelji danes« s 🥇 in najtežjo skupino, razlaga 🔎 in »Zakaj?«, prijava 🚩
- [x] SQL z RLS, migracija `herodle_prompt69_mega_namig_prijave`, 52 nedelj uvoženih, orodji `--mega`/`--revalidate`/`--fixture` in `herodle-reports.mjs`
- [x] 4 dosežki, 2 nalogi, testi `tests/herodle10.js` (13), dokumentacija

## Dnevnik
- **Skupno ogrodje:** `modes/skupine.js` je zdaj `modes/groupsmode.js` (tovarna), načina sta le nastavitvi.
- **Pravila so v SQL ločena v čisto funkcijo** `private.herodle_groups_step`, zato jih fikstura primerja z JS brez igranja.
- **Zadnja nedelja pred objavo (27. 12.)** v bazi nima uganke; arhiv jo sestavi iz javnega seeda.
- **Novi nalogi veljata od 29. 12. 2026,** da se že objavljene naloge dneva ne zamenjajo.
- **Popravljeno med preverjanjem:** sintaktična napaka v zaključku (igra se ni naložila; `node --check` je za `.js` ne ujame, preveri z
  `--input-type=module`), `importSql` je izpustil `mode` (uvoz Mega bi bil zavrnjen), prelom dolgih imen v temi »strip«.

## Preverjanja
- Testi `herodle` in `dosežki advent art teme games`: 158 od 159; edini neuspeh (shema `games.json`) je predolg opis Alu obrambe iz `789d0d7`, ni del tega prompta. Vseh testov repoja nisem poganjal.
- Brskalnik `?offline=1`: Mega z napakami in dvema namigoma, poraz s 5 napakami, osvežitev sredi igre, zavrnjen namig pri 1 življenju, zavihek med tednom, arhiv, vadba,
  statistika, deljenje; 375×812 brez vodoravnega drsenja (žeton 58 px), 1280×800, vseh šest tem.
- Supabase z dvema testnima profiloma (izbrisana): pred koncem ni skupin, članov ne prijateljev, prijava in dvojnik zavrnjena, prvi/najtežja/deleži pravilni. Mega na strežniku
  v razveljavljeni transakciji s pravicami `authenticated`. Pravila JS = SQL: 92 korakov, 0 razlik. Uvoz = izračunane uganke (md5).

## Ni bilo preverjeno
- Prava nedelja z Mega v produkciji (prva bo 3. 1. 2027).
- `--revalidate` in `--resolve` neposredno s service ključem (ga nimam): prvi je preizkušen z izvozom 52 nedelj in 4 dni Skupin (0 neveljavnih), drugi sploh ne.
- Performance advisor ni pognan; edini novi tuji ključ pokriva unikatni indeks. Pravi telefon.
- `../herodle.md` na tem računalniku ne obstaja, zato ni posodobljen.

# Gneča — sklopa Tovarna in Zima, trgovina (prompt 44, 29. 12. 2026, commit `f71e78d`)

## Načrt
- [x] Simulacija: trak, stiskalnica, led, snežna kepa, vrata z urnikom, zamrznjena vrata, menjava vrat, ledeni velikan (`elements.js`, `sim.js`)
- [x] 20 nivojev (`t01`–`t10`, `z01`–`z10`) s šefoma, uglašeni z `tools/gneca-tune.mjs`; Tovarna se odklene po šefu Kanjona, Zima po šefu Tovarne
- [x] Temi, okras iz Factory Kit in Holiday Kit (z rezervo iz kode), zvoki iz kode
- [x] Trgovina: 8 topov in 11 kostumov (5 z dosežki), migracija `gneca_trgovina`; dosežka `tovarna` in `zima`
- [x] Testi `tests/gneca2.js`, dokumentacija

## Dnevnik
- **Uglaševanje:** pričakovane nadgradnje za nova sklopa ne štejejo širokega topa; z njim so bili valovi za ostale igralce premočni.
- **Kepa mora v enem ciklu prikotaliti do konca,** sicer sredi steze izgine; validacija nivoja to zdaj zahteva.
- **Dosežek `sef`** je vezan na Kanjon (prej bi ga dal katerikoli šef). Cev topa je bila obrnjena navzdol, popravljeno.
- **Popravljeno med preverjanjem:** bledi sneg in led, komaj vidna kepa (rdeč krog nevarnosti), povezava do trgovine v meniju igre.

## Preverjanja
- Testi: `gneca` 23/23 (tudi počasni simulaciji), `dosežki advent art teme games trgovina katalog` 34/34. Vseh testov repoja in `tests.html` nisem poganjal (pravilo »Varčno s procesorjem«).
- »Človeški« avtopilot zmaga vse nove nivoje na 6 od 6 seedov.
- Brskalnik `?offline=1`: odklep po šefu Kanjona, zmage nad vsemi tremi šefi in nivojem 3-1 (avtopilot, pri Tovarni in Zimi prek tipk), dosežki,
  napredek po osvežitvi, nakup in oprema topa in kostuma, meni in igra na 375×812 in namizju. Konzola brez napak v igri, trgovini in na nadzorni plošči.
- Izris: ~0,5–0,6 ms na sličico + do 0,08 ms simulacije; 59 FPS (High, enkrat izmerjeno v aktivnem podoknu, sicer ga podokno omeji na 30).
- Supabase: 19 predmetov vpisanih, ostali nespremenjeni; varnostni advisor brez opozoril zaradi te spremembe (sheme nisem spreminjal).

## Ni bilo preverjeno
- Težavnost z živim igralcem: nivojev ni igral človek, vnose prek tipk je pošiljal avtopilot. Od novih nivojev so tako do zmage odigrani 3-1 in oba šefa; ostale je v brskalniku poganjal avtopilot ali pa so bili le pregledani. Nakup s pravo prijavo v produkciji. Pravi telefon.

# Pot v svetišče — 4 nove preizkušnje, izmenični nabor, kozmetika (prompt 57, 29. 12. 2026, commit `b55dbfa`)

## Načrt
- [x] Preizkušnje `slap`, `rov`, `plosce`, `kipi` (logika, izris, zvoki iz kode, drsniki v `?debug=1`)
- [x] Nabor kroga iz semena (`roundOrder`): 1. krog klasična pot, 2. krog vse nove, dnevni pohod 7 izmed 11, finale Vrata mask
- [x] Posnetki `v: 2`; posnetki iz 1. dela (`v: 1`) se predvajajo po klasični poti
- [x] Napredek online: `seen` (vadba) in `done`; dosežka `vse-11` in `tretji-cist`
- [x] Trgovina: 24 predmetov (oblačila, pokrivala, zasloni, sledi), dva z dosežkom, migracija `svetisce_kozmetika`
- [x] Dnevni troboj: izpuščen po odločitvi uporabnika

## Dnevnik
- **Slap:** zamik sosednjih vrvi je 15–42 % periode. Pri 35–65 % je bila v letu (~40 sličic) naslednja vrv pogosto predaleč in bot je rešil le ~60 % semen.
- **Kipi:** skok, začet pred pogledom, je varen tudi v sličici pristanka (test je ujel napako).
- **Opravljene preizkušnje:** končan krog ne pomeni več klasične poti, zato se iz njega sklepa samo enkrat, ob prenosu starega zapisa.
- **Bot** je hitrejši (številski ključi stanj, brez brezpredmetnih pritiskov med vzponom).

## Preverjanja
- Testi `svetisce trgovina dosežki advent teme games`: 41/41 (bot čez vseh 11 preizkušenj); prej še `art skoki patrulja` s `--hitro`. Vsi testi in `tests.html` niso bili pognani (pravilo v CLAUDE.md).
- Brskalnik (`?offline=1`), igra prek tipk po vnosih bota: cel dnevni pohod (6045 točk, enako kot simulacija); Pustolovščina čez 1. krog in 6 od 7 preizkušenj 2. kroga, nato tek prekinjen v meniju pavze (16.045 točk). Prenos starega napredka, trgovina (24 predogledov, nakup, oprema), nadzorna plošča, telefon 375×812. Konzola brez napak.
- Supabase: 24 aktivnih predmetov v `shop_items`. Svetovalci (security, performance) kažejo splošna opozorila o anonimnem dostopu, tabelah brez pravil, neuporabljenih indeksih in izklopljeni zaščiti gesel; migracija je dodala samo vrstice, brez tabel, pravil ali indeksov.

## Ni bilo preverjeno
- Težavnost novih preizkušenj z živim igralcem (igral je bot, v brskalniku prek tipk). Nakup s pravo prijavo v produkciji. Pravi telefon.

# Herodle — sezone in liga tedna (prompt 71, 29. 12. 2026, commit `a2ca4e6`)

## Načrt
- [x] 12 mesečnih tem, sezonski trak, naloge, okno s preteklimi sezonami, oznaka »lik teme«
- [x] Razpored V3 od 30. 12. 2026: rahla prednost likom teme (JS in SQL enako), pretekli in današnji liki zamrznjeni
- [x] Liga tedna: točke za mesto, RPC `herodle_league`, prvak, krona, vrstica pri »Deli vse današnje«
- [x] Dosežki (12 sezonskih in 6 drugih), 12 okvirjev in značka, nalogi `w-season-hero-2` in `w-league-30`
- [x] Migracija `herodle_sezone_liga`, prihodnji razpored znova napolnjen, 13 vrstic v `shop_items`
- [x] Testi `tests/herodle11.js`, dokumentacija

## Dnevnik
- **Pragovi traka** so 30/100/220 namesto predlaganih 30/80/150: simulacija s 3 načini na dan doseže 🥇 med 16. in 20. dnem, z enim na dan ne.
- **Arhiv in vadba:** vsak lik teme šteje enkrat na sezono, največ 15, sicer bi vadba dala 🥇 v enem večeru.
- **Enkratne nagrade** varujejo sinhronizirani ključi, ker `award_coins` ne preverja ponovitve. Velja dnevna meja kovancev; obvestilo pokaže, kar je res prišlo.
- **Imena:** »Prvak lige« je kot dosežek zaseden v dvoboju, zato je dosežek »Zmagovalec tedna«, značka pa »Prvak lige«.
- **Klasika** se pri polnjenju razporeda izogne likom Časovnega traku istega dne.

## Preverjanja
- Testi `herodle dosežki advent art teme games trgovina katalog naloge`: 181/181; `herodle11` tudi v brskalniku 11/11. Vseh testov in celega `tests.html` nisem dokončal (pravilo »Varčno s procesorjem«).
- Razpored v bazi: pretekli in današnji dnevi pred in po migraciji enaki (269 vrstic, isti md5), 60 dni JS = SQL, trkov ni, težavnost 100 %, delež teme 42,5 %.
- Liga: SQL in JS enaka za 14 namišljenih igralcev in cel teden z izenačenji (transakcija razveljavljena); s pravo prijavo prek RPC enako. Tabeli tem in razporeda odjemalcu nista dostopni. Poizvedba lestvic pretečenega tedna ~1 ms, uporabi `game_scores_board`.
- Brskalnik `?offline=1`: stopnje traka, prehod meseca, konec tedna, prvak in krona, nagrade samo enkrat, arhiv, deljenje, trgovina, dvoboj brez traku, barve v 6 temah (na pogled klasična in stripovska), telefon 375×812 in namizje. Konzola brez napak v igri, trgovini in na nadzorni plošči.
- Supabase: testni profil in njegove vrstice izbrisani. Varnostni svetovalec doda le INFO »RLS brez pravil« za `herodle_season_heroes` (namerno), pri hitrosti nič novega.

## Ni bilo preverjeno
- Končno besedilo obvestila stopnje in okna prvaka (popravljena sklanjatev in izpis prejetih kovancev) po popravku ni bilo znova odprto. Konec tedna in nagrada prvaka s pravimi igralci v produkciji, nakup okvirja s pravo prijavo, pravi telefon.

---

# Arkana — draft »vzemi in podaj« (prompt 101, 29. 12. 2026)

- **Kaj:** vadbeni draft z 7 boti brez povezave (3 dvoboji) in draft v sobi za 2–8 igralcev z boti na praznih mestih; vstopnina, tedenska meja in nagrade so iste kot v paketnem turnirju. TV kaže mizo brez kart, nato dvoboje.
- **Strežnik:** migracija `arkana_draft` je pognana v produkciji (tabela `arkana_drafts`, RPC `arkana_draft_begin/state/pick`, `p_kind` pri `arkana_sealed_join`). Igralec dobi samo svoj paketek.
- **Gospodarstvo:** ko je proti botom vedno začel igralec, je šibek igralec dobil 0,76× vstopnine (meja 0,75×). Začetnik je zdaj naključen (tako tudi v vadbi), meje so ostale iste: 0,71× / 0,79× / 0,99×.
- **Popravek ob poti:** TV, ki je host paketnega turnirja, ne zasede več sedeža.

## Preverjanja
- Testi: `arkana` 155/155, po zadnjih popravkih `arkana draft` 8/8 in `dosežki advent art teme games` 27/27. Vseh testov nisem poganjal.
- Izbira botov JS = SQL (48 primerov, isti md5). Simulacije `--draft` (tri težavnosti botov), `--sealed` in celotno gospodarstvo v ciljih.
- RPC na Supabase v razveljavljeni transakciji: enkratna vstopnina, pozni vstop, tuja karta, odsoten igralec, TV brez kart, nagrada, vračilo, tedenska meja. Svetovalca: samo namerni INFO »RLS brez pravil« za `arkana_drafts`.
- Brskalnik `?offline=1`: vadba do konca z nadaljevanjem po osvežitvi; soba z 2 igralcema, TV-jem in 2 botoma do konca (iztek časa, osvežitev, odhod in vrnitev hosta). Namizje in 375×812, konzola brez napak.

## Ni bilo preverjeno
- Cel draft s pravimi prijavami na Supabase v brskalniku, miza z 8 mesti v sobi, pravi telefon.

---

# Arkana — zgodbe kart in rodov iz izročila (prompt 102, 29. 12. 2026, commit `027ec1d`)

- **Kaj:** 62 naših kratkih zgodb po slovenskem izročilu (49 kart super in ultra, Kurentov plesalec, 12 rodov), zavihek »Zgodbe« v albumu, branje s puščicama, gumb »📖 Zgodba« v pregledu karte, odlomek pred šefom kampanje.
- **Odklep:** karta 3× odigrana ali dobljena v paketku, rod z zmago z vsaj 5 kartami rodu, kampanjske z zmago nad šefom; Zlatorog in Kurent takoj. Napredek gre prek `cloud.js` (slot `zgodbe`).
- **Slike:** 62 prizorov 4:3 (Codex). Štirje so šli v popravek: ruta v ledeni dobi, ljudje v goreči kašči, coprnice obrnjene proti oltarju, Argonavti v slovenski noši. Brez slike ostane ilustracija karte.
- **Skupno:** `ui.toast` ima nov neobvezen gumb `action: { label, onClick }`.

## Preverjanja
- Testi `arkana` in `art` (vseh testov nisem poganjal).
- Brskalnik `?offline=1`: odklep v treningu in v sobi z 2 igralcema (tudi po osvežitvi sredi dvoboja), album in branje na namizju in 375×812, pokvarjena in manjkajoča slika → rezerva, konzola brez napak.

## Ni bilo preverjeno
- Odklep iz paketka in kampanje ter sinhronizacija med napravami s pravo prijavo na Supabase (samo testi čistih funkcij), pravi telefon.

---

# Krogla, Hrčkova dirka, Rušilec — glasba po temah (30. 12. 2026, commit `2349c6e`)

- **Kaj:** šest AI skladb za deset tem prog (`games/krogla/glasba.js`), uporabnik jih je poslušal in potrdil. Brez datoteke igra sinteza. Finale Rušilca skladbo pospeši za 8 %.
- **Skupno:** `shared/glasba.js` (`createSkladbe`, jedro `createGlasba`), Lane wars ga uporablja namesto svoje kopije.

## Preverjanja
- Testi po združitvi na `main`: `krogla dirka frnikole lane-wars zvok skupna orodjarna` 193/193 in `rušilec` 15/15. Vseh testov nisem poganjal.
- Brskalnik `?offline=1`: po ena proga v Krogli in dirki, ena arena v Rušilcu in meni Lane wars zaigrajo pravo skladbo; preliv, izklop, rezerva ob napaki in glasnost izmerjeni, konzola iger brez napak.

## Ni bilo preverjeno
- Pravi finale Rušilca, soba z več igralci, pravi telefon.

---

# Skoki, Ladjice, Motorist — AI zvok (30. 12. 2026, commiti `244cfdf`, `2d5cf2e`, `0c69c9f`)

Uporabnik je vse posnetke poslušal in potrdil 30. 12. 2026.

- **Skoki:** 13 posnetkov (1,3 MB): glasba v meniju, zanke vetra, smuči in publike (višina in glasnost po hitrosti), 9 učinkov. Ob padcu publika vzdihne. Brez datotek igra sinteza.
- **Ladjice:** 17 posnetkov (1,4 MB): glasba dvoboja, morje, 15 učinkov. Zvok je iz `fx.js` preseljen v `audio.js`; stikali za glasbo in zvok sta tudi med igro in na TV-ju. Brez datotek igrajo učinki iz sinteze, glasbe in morja ni. Zanka dvoboja je po združitvi popravljena na 26 taktov.
- **Motorist:** 6 skladb po temah (3,9 MB) med vožnjo in v urejevalniku, gumb 🎵 in nastavitev. Motor ostane iz sinteze, brez posnetka je tišina.

## Preverjanja
- Testi po združitvi: `ladjice skoki motorist zvok skupna orodjarna krogla` 165/165. Vseh testov nisem poganjal.
- Brskalnik `?offline=1` (vsaka igra na svoji veji): cel skok z botom, dvoboj Ladjic v dveh zavihkih, vožnja in urejevalnik Motorista, rezerva ob manjkajočih datotekah.

## Ni bilo preverjeno
- Pravi telefon, TV pogled Ladjic, tekma skokov z več igralci, turnir in dirka v živo pri Motoristu.

---

# Gneča, Minigolf 3D, Dirka frnikol — AI zvok (30. 12. 2026, commit `e922725`)

19 posnetkov v 3 zagonih, 3,6 MB. Uporabnik je vse poslušal in potrdil 30. 12. 2026.

- **Gneča:** glasba za meni in igro (ob koncu nivoja utihne, v pavzi tišja), moj in sovražni velikan, padec stolpa, zmaga, poraz. V meniju novi stikali Zvok in Glasba.
- **Minigolf 3D:** glasba, ptiči in veter ter odziv publike (hole-in-one navdušenje, pod parom aplavz, vsaj 2 nad parom ali omejitev vzdih) v `zvok.js` ovojnice; stikalo Glasba. Godot ni spremenjen.
- **Dirka frnikol:** glasba med dirko (v zadnji tretjini 6 % hitrejša), šum tribune, navijanje, stava, cilj, zmaga, poraz; stikalo Glasba v meniju.
- **Skupno:** `createUcinki` v `shared/glasba.js`.

## Preverjanja
- Testi `gneca frnikole minigolf glasba` in `tests/sklop-zvok.js`: vsi uspešni. Vseh testov nisem poganjal.
- Brskalnik `?offline=1`: nivo Gneče do zmage s pavzo, cela dirka frnikol, začetek igrišča Minigolfa z odzivi publike prek mostu; učinki Gneče in Dirke izmerjeni proti sintezi, zanke skladb so celo število taktov, konzola brez napak.

## Ni bilo preverjeno
- Cel krog Minigolfa z zvokom, pravi telefon.

---

# Vražja gostilna — AI zvok (30. 12. 2026, commit `d16f7cd`)

7 posnetkov v enem zagonu, 1,7 MB. Uporabnik je vse poslušal in potrdil 30. 12. 2026.

- **Glasba:** nov valček na plošči (v zadnjem krogu 12 % hitrejši), polka med mini igrami in v vaji; v »Na zdravje!« in »Potegni klop!« glasbe ni. Rezerva je dosedanji valček iz kode.
- **Učinki:** žamor gostilne z ognjem (spada k učinkom), trije vragovi smehi (nikoli isti dvakrat zapored), vrata v »Še eno rundo?«. Rezerva je sinteza.

## Preverjanja
- Testi `vrazja-gostilna orodjarna` 148/148. Vseh testov nisem poganjal.
- Brskalnik `?offline=1`: cela partija botov s tremi krogi (menjave glasbe po stanju), vaja »Še eno rundo?«, manjkajoča datoteka → valček iz kode, glasnosti izmerjene, konzola brez napak.

## Ni bilo preverjeno
- Soba s TV-jem in telefoni z novim zvokom, pravi telefon.

---

# Optikova hiša — AI ambient (30. 12. 2026, commit `8145b90`)

3 posnete zanke, 1,6 MB. Uporabnik je vse poslušal in potrdil 30. 12. 2026.

- **Hiša** (dež na oknih, veter, škripanje lesa) v prvem poglavju, trgovini 1974, zadnji sobi in dnevnih sobah; **klet** (globok zrak, posamezne kaplje) v drugem poglavju; **zimski vrt** (vodnjak, listje, črički) v vrtu in observatoriju.
- Glasba iz kode ostane, ambient teče pod njo na istem stikalu. V kleti posnetek nadomesti vodo iz kode, ki je zdaj rezerva.
- Prvi posnetki so bili skoraj tišina (−65 dB), zato drugi zagon z izrazitejšimi opisi; klet je bila nato narejena še enkrat (tekoča voda je zvenela kot dež); `tools/zvok.mjs` zdaj opozori, če je surov posnetek pretih.

## Preverjanja
- Testi `optikova-hisa orodjarna` 210/210 (pred zamenjavo posnetkov), po njej `zvok` in `lane-wars`. Vseh testov nisem poganjal.
- Brskalnik `?offline=1`: preizkusna soba, menjave ambienta po sobah, utišanje ob zvoncu, voda iz kode brez posnetkov, glasnosti izmerjene, konzola brez napak.

## Ni bilo preverjeno
- Cela partija in skupna igra z ambientom, pravi telefon.

---

# Arkana — klici legendarnih bitij (30. 12. 2026, commit `4fc6a9c`)

17 posnetkov v enem zagonu, 0,35 MB. Uporabnik je vse poslušal in potrdil 30. 12. 2026.

- Vsako ultra redko bitje dobi ob priklicu svoj klic (zmaji, junaki, zveri in duhovi, vode in velikani), brez besed. Zaigra ob pristanku, udarec pristanka je takrat tišji.
- Naložijo se šele v dvoboju; brez posnetka ostane dosedanji zvok. Ambienta po elementih ni, ker ima vsak element že svojo glasbo.

## Preverjanja
- Testi `arkana` 164/164. Vseh testov nisem poganjal.
- Brskalnik `?offline=1`: priklic Trota v treningu (klic ob pristanku), hitri način, izklopljen zvok, glasnosti izmerjene pred okrepitvijo klicev, konzola brez napak.

## Ni bilo preverjeno
- Spletni dvoboj in TV z novimi klici, pravi telefon.

---

# Kazino — AI podlaga in fanfare (30. 12. 2026, commit `eed269a`)

4 posnetki v enem zagonu, 0,8 MB. Uporabnik je vse poslušal in potrdil 30. 12. 2026.

- **Podlaga** (prej je ni bilo): v predsobi tišja, v brezplačnih vrtljajih 8 % hitrejša, med fanfaro se utiša.
- **Fanfare** za mega in epski dobitek ter skupni jackpot; navaden in velik dobitek ostaneta. Brez posnetka zaigra stari zvok.
- **Gumb za zvok** ima tri stopnje: zvoki in glasba → brez glasbe → brez zvoka.

## Preverjanja
- Testi `kazino` 23/23. Vseh testov nisem poganjal.
- Brskalnik z začasnim lažnim strežnikom (pobrisan): mega, epski, jackpot, začetek brezplačnih vrtljajev, gumb za zvok, predsoba, telefon 375 px; glasnosti izmerjene, konzola brez napak.

## Ni bilo preverjeno
- Igranje na pravem strežniku, konec brezplačnih vrtljajev s fanfaro, pravi telefon.

---

# Gneča na three.js 0.187 in skupna grafična osnova (30. 12. 2026)

G1 iz `POPRAVKI.md`; prenova okolja (G2) še ni narejena.

- **Gneča** je na `three@0.187.0`. Uporabnik je primerjavo pred in po menjavi verzije potrdil.
- **`shared/gfx/`**: izrisovalnik s stopnjami kakovosti, merilec FPS s samodejnim zniževanjem, nebo, naknadna obdelava. Brez AO (0.188 odstrani `GTAOPass`).
- **Nova stopnja Ultra** v Gneči: sij, živahnejše barve, vinjeta. Visoka je enaka kot prej. »Samodejno« začne na Ultra pri 12 ali več nitih procesorja.
- **`tools/primerjava.mjs`** in `primerjave/three-187/`: ponovljivi posnetki in stran z drsnikom; ostaneta v repoju.

## Preverjanja
- Testi `gfx` 4/4, `gneca` 26/26. Vseh testov nisem poganjal.
- Brskalnik `?offline=1`: vse štiri stopnje, samodejno zniževanje, hiter preklop, posnetek slike, 7 prizorov primerjave; brez napak izrisa.

## Ni bilo preverjeno
- Pravi telefon, šibkejša grafika, dejanski FPS (brskalnik v ozadju upočasni risanje).


# Gneča: prenova okolic (30. 12. 2026)

- Vse štiri okolice so iz kode: `render/okolica.js` (tla, cesta, robniki, razporejanje, prah, dim) in po ena datoteka na temo. Tovarna in Zima imata ob stezi še modele Kenney.
- Nova utrdba (`render/stolp.js`) in osnovni top v vseh temah. Pravila igre so nespremenjena.
- Testi `gneca` 26/26, `gfx` 4/4. V brskalniku: vse teme na Nizki, Srednji in Ultra, padec stolpa ob zmagi, ponovno nalaganje nivoja brez rasti pomnilnika, vsi topovi iz trgovine se sestavijo.
- Slike: `primerjave/three-187/`, serija »Po prenovi«.

## Ni bilo preverjeno
- Pravi telefon in šibkejša grafika (na Ultra 230–420 tisoč trikotnikov, stres 780 tisoč).


# Skoki: prenova okolice (30. 12. 2026, slike potrjene)

- three.js 0.160 → 0.187 in skupna osnova `shared/gfx/` (izris, nebo, stopnje Ultra/Visoka/Srednja/Nizka, samodejno znižanje); star zapis kakovosti `med` se prebere kot `medium`. Skupne oblike so zdaj v `shared/gfx/oblike.js` (prej v Gneči), `shared/gfx/kakovost.js` prepozna tudi vgrajeno grafiko.
- Novi moduli v `games/skoki/render/`: `gozd.js`, `sneg.js`, `gore.js`, `publika.js`, `objekti.js`. Okolica je skupna vsem skakalnicam; fizika in pravila so nespremenjeni.
- Ob menjavi kakovosti se okolica zgradi šele ob naslednji sličici (prej dvojna gradnja in opozorila WebGL, če je takoj sledila druga skakalnica).
- Orodjarna ima zavihek »Primerjave« (slike pred in po, `primerjave/three-187/`).
- Testi: `skoki` 43/43, `gfx` 4/4, `gneca` 26/26, `orodjarna` 7/7. V brskalniku: osem prizorov na Ultra, izbrane skakalnice na vseh stopnjah, živ skok z menjavo kakovosti, ponovno nalaganje brez rasti pomnilnika.

## Ni bilo preverjeno
- Pravi telefon in šibkejša grafika (na Ultra 0,5–1,5 milijona trikotnikov), vsaka od 37 skakalnic posebej, tekma v živo z več igralci.


# Vse 3D igre na three.js 0.187 (30. 12. 2026, slike potrjene)

- Aluminijada, Optikova hiša, Krogla, Rušilec, Dirka, Frnikole, Motorist (z urejevalnikoma) in Orodjarna so na `three@0.187.0` s pomanjšanim jedrom. Samo verzija: videz naj ostane enak, prenova videza je naslednji korak. Prototipa ostaneta na 0.160.
- Izravnane spremembe knjižnice: moč blooma (stara na kvadrat), jakost odsevov po materialih (`pripniOkolje` v `games/krogla/render/sky.js`), `PCFSoftShadowMap` → `PCFShadowMap`, opozorila nove FXAA. Podrobnosti: `POPRAVKI.md`, »3D igre«.
- Primerjava: 43 prizorov v `primerjave/three-187/`. `ura.js` in `igra.js` igro vodita s krmiljeno uro in semenom (`?ura=1` doda strežnik `tools/primerjava.mjs`), zato je trenutek v obeh verzijah isti.
- Povprečna barva slik se razlikuje za največ 7 od 255, čas izrisa je praktično enak (izmenično merjeno: Motorist 0,49 → 0,52 ms, Dirka 1,17 → 1,19 ms, Krogla 0,61 → 0,70 ms), konzola je brez napak.
- Testi: `krogla` 36/36, `motorist` 54/54, `frnikole` 14/14, `dirka` 15/15, `aluminijada` 277/277, `optikova-hisa` 203/203, `orodjarna` 7/7. Rušilec nima testov (preverjen s petimi prizori).

## Ni bilo preverjeno
- Pravi telefon, šibkejša grafika, vse proge in arene posebej, tekme v živo z več igralci.


# Krogla: prenova okolice (30. 12. 2026, slike potrjene)

- Nov modul `games/krogla/render/tla.js`: tla so gladka mreža, videz nariše shader v svetovnih koordinatah (travnik s potmi, sneg z zamrznjenimi jezeri, keramika, kamen, hala, arena, lava, rudnik). Sence predmetov, stebrov in proge so zapečene v teksturo 256×256.
- Predmeti okolice imajo drobno teksturo in relief, temnejše dno ter obrobno svetlobo; kristali notranje ploskve in bleščice, neonske stolpnice okna, vulkanski stebri tekočo lavo, rastje v vrtu se rahlo ziblje. Po tleh je drobir (`DROBIR` v `props.js`), na Nizki ga ni.
- Morje oblakov (`sky.js`) leži v globini in se premika s kamero. Fizika, proge, barve robov in ovir so nespremenjene: v vseh 24 prizorih Krogle, Rušilca, Dirke in Frnikol je stanje igre enako kot prej.
- Čas izrisa slike (izmenično merjeno proti prejšnji verziji, 6 prizorov Krogle): od 10 % hitreje do 17 % počasneje, Nizka enako. Pomnilnik ob menjavi kakovosti ne raste.
- Testi: `krogla` 36/36, `frnikole` 14/14, `dirka` 15/15, `motorist` 54/54.

## Ni bilo preverjeno
- Pravi telefon, šibkejša grafika, vsaka od 28 prog posebej.


# Motorist: prenova okolice (30. 12. 2026, slike potrjene)

- Nov modul `games/motorist/okolica.js` (prej del `scenery.js`): tla s teksturo in zapečenimi sencami, gore v dveh plasteh (gozd, etaže kamnoloma, zasneženi vrhovi), mesto (Gradbišče podnevi, Neon ponoči) in tovarne z dimniki in dimom, drevesa iz kode (oblike iz `games/skoki/render/gozd.js`), trava, kamni, meglice.
- Vozna površina v Gozdu, Kamnolomu in na Gradbišču je steza s kolesnicami, prerez pod progo pa zemlja s kamni in koreninami, plasti peščenjaka ali led. Slogi so v `games/krogla/render/tla.js` (`steza`, `pesek`, `mesto`, `stena…`). Megla je redkejša, da se gore vidijo. Tovarna in Neon obdržita staro površino in steno.
- Fizika, proge in barvni rob vozne črte so nespremenjeni: v vseh 7 prizorih je stanje enako. Slike Krogle se zaradi skupnih shaderjev niso spremenile.
- Čas izrisa (izmenično proti prejšnji verziji): Viharni gozd Visoka 0,33 → 0,40 ms, Srednja 0,32 → 0,35, Nizka 0,17 → 0,18, ostalo praktično enako. V gozdu je trikotnikov precej več (Srednja 55.000 → 270.000), zato ima telefon redkejšo travo.
- Testi: `motorist` 54/54, `krogla` 36/36, `skoki` 43/43.

## Ni bilo preverjeno
- Pravi telefon, šibkejša grafika, vsaka proga posebej, dirka v živo.


# Aluminijada: prenova okolice (30. 12. 2026, slike potrjene)

- **Teren** (`view/teren.js`): kamni z lomljenimi robovi iz teksture `view/kamni.js` (narejena v kodi, ~20 ms), plasti, koreninice, travne bilke, ki se zibljejo; dvorane (`tla.trava: 0`) imajo namesto gole zemlje betonski estrih. Na strmih stenah ni ne trave ne estriha.
- **Drobno življenje** (`view/okras.js`): trava, rože, grmički, zasneženo rastje ali ostružki in vijaki. Mesta so stalna (iz karte), ob odstreljenih tleh izginejo; stanja igre se ne dotaknejo.
- **Zrak** (`view/ozracje.js`): snopi svetlobe in meglica z barvo prizorišča (na Nizki izklopljeno). **Voda:** svetlobni prameni in lomljene lise. **Dvorišče:** stenske svetilke, cevi, vrata, lestve in opozorilne luči, platno 1,5× ostrejše.
- Oblika terena, trki, orožja in odtisi so nespremenjeni. AI ozadja so ista.
- Čas izrisa (izmenično proti prejšnji verziji): enak na ±0,01 ms (Visoka 0,33 ms, Srednja 0,18 ms, Nizka 0,17 ms). Pomnilnik se ob menjavi kakovosti vrne na isto.
- Testi: `aluminijada` 277/277. Pregledana so vsa prizorišča, 11 kart z eksplozijo (4 prizori na Nizki).

## Ni bilo preverjeno
- Pravi telefon, igra v sobi in na TV-ju.

# Optikova hiša: prenova videza (30. 12. 2026, slike potrjene)

- **Snovi** (novo, `view/snovi.js`): deske, opaž s polji, omet s sledmi vode, tapeta, preproga z resicami; letnice in lise na barvanih ploskvah; medenina z odsevom sobe.
- **Maketa:** podstavek z medeninastim robom na temni mizi, letev na vrhu sten, snop svetlobe pod svetilko (od blizu ugasne). Vse to se vidi samo s prostim očesom in v preteklosti.
- **Končna slika** (`view/lenses.js`): senčenje v kotih iz globine, svetli robovi, sij svetil. Toplota, UV in rentgen teh učinkov nimajo.
- **Predmeti:** naslanjači, naslanjač pod rjuho, peč in delovne halje so zaobljeni. V rentgenu in UV imajo zato manj črt; temperature sedala in naslona so enake.
- Uganke, namigi, prijemi in kamera so nespremenjeni.
- Izris 1280×800 (izmenično proti prejšnji verziji): +0–0,3 ms. Odpiranje sobe je večinoma do 0,1 s daljše. Pomnilnik po petih odpiranjih miruje.
- Testi: `optikova` 203/203. Pregledane so vse redne sobe in ena dnevna, del pogledov od blizu in en par leč.

## Ni bilo preverjeno
- Pravi telefon, igra v dvoje, ostalih pet dnevnih sob.

# Skoki: nov model skakalca (30. 12. 2026, slike potrjene)

- **Telo** (novo, `render/telo.js`): trup, noge in roke so gladke cevi, ki sledijo sklepom, z ohlapnim krojem med nogami. Obroče premika procesor (0,05 ms na skakalca), brez kosti in brez Blenderja.
- **Dres:** stranski vložki, šivi, gube, zadrga, zastava na rokavu in štartna številka 7 (za vse ista, samo okras) so narisani na teksturo.
- **Oprema** (novo, `render/oprema.js`): čelada z zračniki, zastavo in očali, obraz, rokavice s palcem, čevlji z jermeni, vezi, smuči s privihano konico in napisom.
- Drže, fizika in barve opreme iz trgovine so nespremenjene. Prosojni skakalci (ghosti) imajo isto obliko brez risb.
- Izris (Visoka, izmenično proti prejšnji verziji): 1,40 → 1,40 ms. Testi: `skoki` 43/43.
- Primerjava ima dva nova prizora »Skakalec od blizu«; leva slika je posneta iz `aebb179` (nova okolica, star skakalec).

## Ni bilo preverjeno
- Pravi telefon in tekma v sobi. Predogled opreme v trgovini je ločena risba in ostaja star.

# Motorist: nov model motorja in voznika (30. 12. 2026, slike potrjene)

- **Voznik** (novo, `voznik.js`): gladko telo iz cevi, narisana oprema (majica, hlače, ščitniki, številka 7 za okras), čelada z brado, očali in senčnikom, visoki škornji, rokavice.
- **Motor** (novo, `motor.js`): zaobljena plastika z risbo in številko, sedež, agregat z rebri, okvir, izpuh, ščitniki rok, vzmet, veriga, čepaste gume, napere in zavorni kolut. Oblike so združene po materialih.
- **Skupno:** cevi telesa so iz Skokov preseljene v `shared/gfx/cevi.js`; posnetka skakalca od blizu sta po selitvi enaka do piksla.
- Fizika, drže, padec in barve opreme iz trgovine so nespremenjeni. Prosojni tekmeci imajo isto obliko brez risb.
- Izris prizorov od blizu: 0,27 in 0,30 ms prej, 0,26 in 0,31 ms zdaj. Testi: `motorist` 54/54, `skoki` 43/43.
- Primerjava ima dva nova prizora »Motor od blizu«; leva slika je posneta iz `2713bc8` (nova okolica, star motor).

## Ni bilo preverjeno
- Pravi telefon, dirka v živo z več igralci in urejevalnik prog.

# Hrčkova dirka in Dirka frnikol: prenova stez (30. 12. 2026, slike potrjene)

- **Ograje:** ob klancu se dvigajo skupaj s klancem, prej so bile stopničaste. Popravek je samo v izrisu, fizika ostaja po ploščicah.
- **Najdena stara napaka:** stranice ploščic so bile obrnjene navznoter, zato se bližnja stran ograj in stez ni risala (videlo se je skoznje). Popravljeno v `krogla/render/terrain.js`, zato imajo debelino tudi steze v Krogli in Rušilcu.
- **Steza** (novo, `frnikole/steza.js`, skupno obema igrama): robniki, sledi vožnje, startna mesta, vrata START in CILJ, puščice v ostrih ovinkih. Dirka frnikol prej ciljne črte ni imela.
- Izris (Visoka, ista seja): Dirka 0,49–0,93 → 0,57–0,91 ms, Frnikole 0,26–0,78 → 0,29–0,79 ms, Krogla enako.
- Testi: `krogla` 36/36, `dirka` 15/15, `frnikole` 14/14; Rušilec testov nima.
- Pregledanih vseh 8 prog na štirih mestih. Levi posnetki so v mapi `okolica` (iz `693b756`).

## Ni bilo preverjeno
- Pravi telefon in dirka v živo z več igralci.

# 3D igre na three.js 0.187: preizkus na telefonu (30. 12. 2026)

- Uporabnik je Aluminijado, Optikovo hišo, Kroglo, Rušilca, Dirko, Frnikole in Motorista preizkusil na telefonu: v redu. Nadgradnja je s tem končana (`POPRAVKI.md`, točka 4).
- Zgornje opombe »pravi telefon« pri prenovah teh iger s tem ne veljajo več. Novi model skakalca v Skokih (G8) na telefonu še ni potrjen.
