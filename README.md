# MINI GAMES

Hub za zbirko spletnih iger, ki jih igramo s prijatelji (do 10 ljudi): **dashboard** s seznamom iger,
profilom, skupno lestvico in aktivnimi lobbyji, **skupna infrastruktura** (`shared/`) za vse igre
(prijava, profil, XP, lestvice, dosežki, lobby z room kodo, realtime, dnevni seed, skupni UI),
**kovanci, dnevne naloge in trgovina s kozmetiko** (`shop.html`) ter **register iger** (`games.json`).

- [Mini Games](https://miniigre.si/) deluje na Cloudflare Workers. [GitHub Pages](https://madli007.github.io/mini-games/) je začasno na voljo za prenos profilov.
- Igre: **Reakcija** (demo: dnevni izziv + dvoboj do 10 igralcev), **Alu Pinball** (motor + miza kot modul), **Božični pinball**
  (»Trije dobri možje«: druga miza na istem motorju — 6 načinov, 3 mini-wizardi, wizard Polnoč, adventni koledar), **Potapljanje ladjic**
  (kapitani, mana, powerupi; solo proti AI, dnevni izziv, dvoboj, battle royale do 10, TV pogled), **Hrčkova krogla**
  (3D, 28 prog — od ~10-sekundnih sprintov do dvominutnega maratona, težavnost ★–★★★★★ izmerjena z meritvami;
  7 turnirjev/pokalov s prenosom časa in svojimi lestvicami — Klasični, Hrčkov, Sprint, Svetovna turneja, Maraton, Peklenski,
  Tedenski; Na čas z ghosti in filtri po dolžini, zrcalni turnir, dnevni izziv), **Rušilec**
  (party arena Hrčkove krogle za 2–8 igralcev v realnem času: izrivanje čez rob, 9 aren, boti, ekipe, TV pogled),
  **Hrčkova dirka** (dirka hrčkov v kroglah za 2–8 igralcev na PC-ju ali telefonu: 5 širokih prog z razcepi, ghosti ali trki,
  sunek, turnir treh prog, boti, lestvica časov, TV pogled),
  **Zaporedje**, **Herodle** (dnevna uganka: ugani junaka ali zlobca Marvel + DC po namigih — Klasika, Emoji, Kostum,
  Dosje, Opis, Silhueta, uganke Skupine (ob nedeljah Mega 5×5), Vsiljivec in Časovni trak, arhiv, popolni, super in ultra dan, zbirka Herodex, vadba, statistika dneva, mesečne sezone, liga tedna, teme v trgovini ter
  dvoboj za 2–10 igralcev v živo s TV pogledom), **Ustavi uro** (štoparica, ki izgine: dnevni izziv s 7 modifikatorji, dvoboj, Zadnji stoji),
  **Dirka frnikol**, **Smučarski skoki** (2,5D, deterministična fizika, 3 skakalnice, prava pravila
  točkovanja, veter, trening z ghosti in rekord skakalnice), **Gneča** (3D »crowd« strelec: top, vrata ×2/×3/−/÷, horde,
  velikani in stolp; 40 nivojev v štirih sklopih s tremi šefi, tudi Tovarna in Zima, delavnica z nadgradnjami, dnevni nivo s fiksnimi nadgradnjami;
  topovi in kostumi v trgovini; napredek se shranjuje online prek `hub.writeSave`), **Kazino** (avtomati za žetone brez pravega denarja, samo s povezavo:
  »Zlatorogov zaklad« z brezplačnimi vrtljaji, bonusom z izbiro in skupnim jackpotom, izid izračuna strežnik), **Motorist** (fizikalni
  trial s strani: 27 prog v 5 sklopih, razcepi poti A/B/C, medalje, ghosti, dnevna proga, urejevalnik, proge skupnosti, proga tedna, turnirji s tedenskim pokalom, generator naključnih prog s preverjanjem z botom, dirka v živo do 10 igralcev s serijo treh prog in TV pogledom, mesečna sezona in oprema motorja v trgovini), **Pot v svetišče** (enajst
  preizkušenj v slogu C64: kopja, stopnice, most, reka, dvorišče, hodnik pasti, vrata mask, slap, rov, drseča tla in kipi; izmenični nabor in oprema v trgovini; krogi, življenja, dnevni pohod,
  vadba, posnetki vnosov, SID zvok), **Letalska patrulja** (navpični strelec v slogu C64: formacije od vseh strani,
  salto, nadgradnje iz označenih formacij, 16 nivojev s štirimi šefi in finalom, 2. krog, dnevni nivo, vadba, co-op za dva,
  dvoboj in Patruljna tekma do 10 v živo, posnetki najboljših z lestvice, kozmetika letala v trgovini), **Kamnito kolo** (jamski kolar na kamnitem enokolesu v slogu C64: 5 stopenj hitrosti,
  skok, dolg toliko, kolikor hitro pelješ, sklon; trije svetovi z 18 odseki — Kamniška dolina, Ledena doba z ledom in plazom,
  Pradavna močvirja z lianami in gejzirji —, šefi Grabež, Mrazoklun in Grabež v gnezdu, konec z odjavno špico in 2. krog, moderna vožnja,
  dnevna proga iz vseh svetov, ghosti prijateljev in z lestvice, dirka v živo do 10 s TV načinom, kozmetika kolesa, SID zvok), **Jamar** (platformer s kijem v slogu 16-bitnih klasik: hrana in kvota za izhod,
  skrivne sobe, črke J-A-M-A-R, 13 nivojev od gozda do vulkana s plavanjem in letom na pterozavru, 5 šefov, 2. krog, vaški menjalec, dnevni nivo, medalje, ghosti prijateljev, kozmetika, vadba, FM zvok), **Alu obramba**
  (obramba po vrstah v tovarni aluminija: 33 strojev, 22 rjavcev, kampanja petih svetov s 50 nivoji — tudi na vodi, v dimu in na
  strehi —, šef Rjasti kolos in konec, Nadurno delo, Preživetje, osem mini-iger, uganke Razbij zaboje in Obrnjena izmena, dnevni izziv z
  modifikatorjem, prosta igra s semenom, nadgradnje, obrnjena mreža za telefon, co-op Skupna izmena do 4 na mreži do 7 vrst, versus Tovarna proti koroziji 1 na 1 in 2 na 2 na dve zmagi v živo z lockstepom, boti treh težavnosti, TV način in gledalci, urejevalnik nivojev s preverjenim posnetkom zmage, nivoji igralcev, Tedenska izmena, oprema v trgovini), **Minigolf 3D**
  (prva igra v **Godotu 4.8**: 9 lukenj iz Kenneyjevih ploščic s fiziko Jolt — mlini, klanci, led, pesek, voda in skakalnica;
  dnevno igrišče s 5 luknjami in dodatkom dneva, izmenično do 4 na enem telefonu, vadba, ghost rekorda), **Vražja gostilna**
  (namizna igra z mini igrami za 2–8, tudi solo z boti: vrag vsak krog doda pravilo in ponuja stave, zadnji v mini igri spremeni ploščo; 12 mini iger, trgovina s predmeti, plošča na TV-ju in telefoni kot upravljalniki), **Lane wars skozi dobe**
  (pošiljanje enot po stezi od kamene dobe do vesolja: pet dob s 35 enotami, tri ljudstva s svojimi enotami, stolpi, posebni napadi, kovačnica in rudnik, trije značaji in tri težavnosti nasprotnika, zemljevidi z eno do tremi stezami in zastavo, kampanja s 25 bitkami in šefi, drevo znanja z zvezdicami iz kampanje, dnevni izziv z lestvico, dvoboj 1 na 1 z gledalci in TV-jem, posnetki partij z deljenjem in liga tedna, glasba in zvoki za vsako dobo, vodena prva partija, priročnik z vsemi enotami ter praporji in učinki za bazo v trgovini), **Optikova hiša**
  (escape room v 3D maketi: štiri stekla pokažejo isto sobo vsako drugače; kampanja 12 sob v treh poglavjih, premešane sobe, dnevna soba z lestvico, sam ali v družbi 2–4 z razdeljenimi stekli), **Aluminijada**
  (potezna topniška bitka obratov Impola in Alcada z uničljivim terenom: 30 orožij z vozili, stanji in redkimi najdbami v zabojih, dvanajst prizorišč (Livarna s talino, Valjarna s tekočimi trakovi, Menza z malicami, Pohorje z ledenimi smučišči …) in naključna ozemlja šestih vrst s kodo, proti 1–9 botom, za 2–10 ekip na eni napravi ali v sobi vsak na svoji, TV pogled;
  kampanja s 30 misijami v petih poglavjih, zvezdicami, pogovori in petimi šefi; dnevni izziv petih strelov z lestvico in 12 nalog z enim strelom; urejevalnik, v katerem igralec nariše svojo karto in jo igra s prijatelji), **Arkana**
  (zbirateljska igra s kartami iz slovenskih pripovedk: 178 kart v dveh kompletih z lastnimi proceduralnimi ilustracijami, bitja, uroki in zanke,
  daritve in odzivni sklad, 8 prednastavljenih deckov, bot Vajenec/Vešč/Mojster, trening, peskovnik za decke, interaktivni vodič;
  zbirka na strežniku z iskrami ✦, paketki z obredom odpiranja in javnimi verjetnostmi, holo redkosti, album in prah;
  kampanja »Dežela arkan« s 6 pokrajinami, 29 nasprotniki z osebnostjo in dialogi, šefi s pravili pokrajine in ekskluzivnimi kartami,
  zvezdicami in nagradami na strežniku; dvoboj 1v1 online s commit-reveal in zaklepom decka na strežniku, najboljši iz 3, Elo,
  paketni turnir sealed solo in v sobi do 8, draft »vzemi in podaj« (vadba z boti in soba 2–8); menjava med igralci z zaklepom in protiponudbo, tržnica s provizijo 5 %, grafom cen in pošto; ekipni dvoboj 2 proti 2 z boti na praznih mestih, turnirski večer za 3–10 igralcev s TV semaforjem, finalom in podelitvijo, uganka dneva z lestvico, 62 ilustriranih zgodb kart iz izročila, hrbtišča, podloge in ovitki v trgovini) in napovedane igre (npr. **Kresnik**, klasični 2D platformer v duhu starih platformerjev — prompti 36–39 v
  [`prompts/README.md`](prompts/README.md)).
- Čisti HTML/CSS/JS z ES moduli. **Brez build koraka, brez npm odvisnosti.** Izjema: Godot igre (Minigolf 3D) imajo
  izvoz commitan v `games/<id>/engine/`; ponovno ga ustvari `tools/godot-export.ps1` (glej `godot/minigolf3d/README.md`).
- Backend: Supabase (anonimna prijava, RLS, realtime). Brez njega vse razen Kazina deluje v **offline načinu**.

## Zagon lokalno

ES moduli zahtevajo strežnik (dvoklik na `index.html` ne deluje):

```
npx --yes http-server@14.1.1 . -p 8124 -c-1
```

Odpri http://localhost:8124/. Uporabni parametri:

| URL parameter | Učinek |
|---|---|
| `?offline=1` | vsili offline način (localStorage + BroadcastChannel) |
| `?room=ABCD` | pridruži se sobi (na dashboardu preusmeri v pravo igro) |
| `?igralec=2` | ločena identiteta v istem brskalniku (testiranje več igralcev s Supabase) |

**Multiplayer brez Supabasea:** odpri igro z `?offline=1` v dveh ali treh zavihkih. Vsak dodatni hkrati
odprt zavihek dobi gostujoči profil, sporočila gredo prek `BroadcastChannel`.

Testi: `node tests/run-node.mjs` ali http://localhost:8124/tests.html. Pinball (obe mizi): `node games/pinball/tests/run-node.mjs`.
Merilec strelov in bot pinballa: `node tools/pinball-shots.mjs bozic`, `node tools/pinball-bot.mjs bozic 200` (ali `alu`).

## Nastavitev Supabase (korak za korakom)

Projekt `mini-games` (ref `ygdjxwchjfvzigasmayg`, eu-west-1) je že povezan v `shared/config.js`.
Shema huba (`supabase/schema.sql`) je na projektu **že pognana**; pinball tabele `scores` se ne dotika.

1. **Vklopi anonimno prijavo** — *Authentication → Sign In / Providers → Anonymous sign-ins → Enable*.
   **Vklopljeno 20. 11. 2026.** Če je izklopljeno, hub zazna napako (»Anonymous sign-ins are disabled«)
   in teče v offline načinu (v konzoli je ena napaka 422 od Supabase).
2. *(Če shemo spremeniš ali preklopiš projekt)* **SQL Editor → New query** → prilepi `supabase/schema.sql` → *Run*.
   Shema je idempotentna (lahko jo poženeš večkrat).
3. **Magic link** (»Shrani profil za drugo napravo«) — *Authentication → URL Configuration*:
   - *Site URL*: `https://miniigre.si/`
   - *Redirect URLs*: `https://madli007.github.io/mini-games/**`, `https://miniigre.si/**` in za lokalni razvoj `http://localhost:8124/**`
   - *Authentication → Sign In / Providers → Email* naj bo vklopljen (privzeto je).
   Brez tega deluje vse razen povezovanja profila z emailom.
4. *(Priporočeno)* *Authentication → Rate Limits*: omejitev anonimnih prijav na IP (privzeto 30/h) je za
   skupino prijateljev dovolj.
5. **Hrčkova krogla (ghosti)**: `supabase/games/krogla.sql` (tabeli `krogla_levels`, `krogla_ghosts`, RPC `krogla_save_ghost`).
   **Pognano 21. 11. 2026** (migracija `krogla_ghosts`). Po spremembi prog (`node tools/krogla-levels.mjs`) ga poženi znova
   (proge 13–28 iz prompta 35 so v `krogla_levels` — pognano 27. 11. 2026).
6. **Kazino**: `supabase/games/kazino.sql` (žetoni, motor, bonus, jackpot, lestvica, RPC). **Pognano 2. 12. 2026** (migracije `kazino_*`).
   Menjava in predmeti za žetone (prompt 48): **pognano 3. 12. 2026** (migracija `kazino_exchange_shop_currency`).
7. **Motorist (ghosti, proge skupnosti)**: `supabase/games/motorist.sql`. **Pognano 3. 12. 2026** (migraciji `motorist`, `motorist_skupnost`). Po spremembi prog
   (`node tools/motorist-tracks.mjs`) ga poženi znova.
8. **Jamar (ghosti)**: `supabase/games/jamar.sql` (`jamar_levels`, `jamar_ghosts`, RPC `jamar_save_ghost`). **Pognano 19. 12. 2026** (migraciji `jamar_ghosts`, `jamar_shop_items`).
9. **Alu obramba (nivoji igralcev, nivo tedna)**: `supabase/games/alu-obramba.sql`. **Pognano 28. 12. 2026** (migracije `alu_obramba_nivoji_tabele`, `alu_obramba_nivoji_funkcije`, `alu_obramba_trgovina`).
10. **Čiščenje starih sob**: `pg_cron` je vklopljen in vsako uro pobriše sobe, starejše od 24 h
   (opravilo `mg_cleanup_rooms`). Ročno: `select private.cleanup_old_rooms();`. Stare sobe se brišejo
   tudi sproti ob ustvarjanju nove.

### Preklop na drug Supabase projekt
1. V novem projektu poženi `supabase/schema.sql`, `supabase/games/krogla.sql`, `supabase/games/motorist.sql`, `supabase/games/jamar.sql`, `supabase/games/alu-obramba.sql` (in po želji `games/pinball/supabase/scores.sql`).
2. Ponovi korake 1, 3 in 4 zgoraj.
3. V `shared/config.js` vpiši `SUPABASE_URL` in `SUPABASE_ANON_KEY` (*Project Settings → API Keys →
   publishable*). **Nikoli ne vpiši `service_role` ključa.**
4. Pinball (obe mizi) uporablja lestvico huba (`game_scores`, `seed = miza:<id>:f<verzija fizike>`); stara tabela `scores` je le arhiv za branje.
5. Prazni vrednosti v `config.js` = vedno offline način.

## Varnost in »časten« način

Portal deluje v brskalniku, zato je publishable/anon ključ javen. Vsa zaščita je v **RLS**:

- profile, lestvice, dosežke in javne sobe berejo vsi prijavljeni; pišeš lahko samo svoje vrstice;
- **XP se ne da pisati neposredno** (pravice na stolpcih) — samo prek RPC `award_xp` z omejitvijo
  500 XP na klic in 5000 XP na dan (po Europe/Ljubljana);
- sobe ustvarjaš in se jim pridružiš prek RPC (`create_room`, `join_room`: polna soba, že začeta igra);
  sobo ureja samo host; `room_state` in `moves` pišejo le člani sobe;
- **kovanci, nakupi, oprema in naloge** gredo samo prek RPC z omejitvami (dnevna meja igranja 120, en prevzem na
  nalogo, cene in pogoji na strežniku);
- `security definer` funkcije so v neizpostavljeni shemi `private`. Supabase advisors: performance le
  »unused index« (INFO), security le »Anonymous Access Policies« (namerno — vsi igralci so anonimni
  uporabniki) in »Leaked Password Protection« (gesel ne uporabljamo).

**Lestvice so »na časten način«.** Brez lastnega strežnika, ki bi sam izračunal rezultat, ni mogoče
preprečiti, da si kdo iz konzole brskalnika vpiše izmišljen rezultat. Za igro med prijatelji je to
sprejemljivo: vsi se poznamo, goljufanje je očitno (in nesmiselno), XP pa je omejen na strani baze.
Podobno je pri realtime igrah host tisti, ki preverja pravila; kanali `room:<KODA>` so javni broadcast
kanali (kdor pozna kodo, lahko posluša).

## Objava na Cloudflare Workers

Push na `main` sproži [objavo portala](docs/selitev.md). Stari naslov naj do konca selitve ostane dostopen brez preusmeritve.

### Začasna objava na GitHub Pages

Repo: `madli007/mini-games`, veja `main`.

1. `git push origin main`
2. GitHub → *Settings → Pages → Build and deployment → Source: **Deploy from a branch*** → veja **`main`**, mapa **`/ (root)`** → *Save*.
3. Po minuti je stran na https://madli007.github.io/mini-games/. Vse poti so relativne, zato deluje iz podmape.

## Struktura

```
index.html  dashboard.js  dashboard.css   dashboard (izbrane igre z veliko sliko, danes, lobbyji, igre, adventni koledar, naloge, lestvica, profil)
profile.html  profile.js  profile.css     javni profil igralca (?id=…): vizitka, statistika, dosežki, rekordi
shop.html  shop.js  shop.css              trgovina in garderoba
recap.html  recap.js  recap.css           letni povzetek »Tvoje leto v mini igrah« (pasica na dashboardu 26. 12.–15. 1.)
games.json  games.schema.json             register iger + JSON Schema
shared/                                   skupni API (dokumentacija: shared/README.md)
  hub.js room.js ui.js ui.css util.js storage.js config.js progress.js (napredek iger online)
  themes.js                                barve menijev in naslovne slike iger
  economy.js quests.js cosmetics.js cosmetics.css   kovanci, naloge, katalog kozmetike
  achievements.js                          katalog dosežkov (vse igre, kategorije, skriti)
  advent.js advent.json                    adventni koledar (izzivi 1.–24. 12., mejniki)
  retro/                                   retro moduli: palette, font, gfx, crt, sid (Svetišče, Patrulja, Kamnito kolo), fm (Jamar)
  recap.js                                 letni povzetek: izračun (offline), diapozitivi, kartica za deljenje
  adapters/local.js adapters/supabase.js adapters/types.js
games/reakcija/                           demo igra (index.html, game.js, logic.js, game.css)
games/ladjice/                            Potapljanje ladjic (logic.js, ai.js, content.js, fx.js, game.js)
games/motorist/                           Motorist (physics, bike, track, forks, rules, ghost, view … · editor.html + editor/ · daily · cups · generate + gen-verify + gen-worker · live + race + net · season · gear · tracks/*.json, tracks/cups.json · README.md)
games/krogla/                             Hrčkova krogla (physics, level, rules, ghost, render, … · levels/*.json · README.md)
games/rusilec/                            Rušilec (match, collide, net, bots, arena, view · arenas/*.json · README.md)
games/dirka/                              Hrčkova dirka (track, race, bots, net, view, logic · tracks/*.json · README.md)
games/ustavi-uro/                         Ustavi uro (logic.js, audio.js, game.js, game.css)
games/vrazja-gostilna/                    Vražja gostilna (engine/ pravila, predmeti in boti, mini/ mini igre, view/ prikaz, net/ sobe; solo z boti, 2–8 v sobi, plošča na TV-ju s telefoni; rewards.js nagrade in dosežki, view/music.js glasba, art/ vrag, predmeti in ozadja)
games/aluminijada/                         Aluminijada (engine/ ponovljiv motor, data/ orožja, obrati in karte, play/ potek, vnos, ponovitev, uvod in nagrade, view/ prikaz Three.js in zvok, sounds/; net/ sobe; proti 1–9 botom, 2–10 ekip na eni napravi ali vsak na svoji, tudi s TV-jem kot skupnim zaslonom; editor/ in editor.html urejevalnik kart igralcev; dnevni izziv petih strelov in 12 nalog z enim strelom; čelade in pokali iz trgovine; petnajst ročnih kart, med njimi dvanajst prizorišč, in naključna ozemlja šestih vrst; art/ozadja/ AI ozadja prizorišč z rezervo iz kode; data/kampanja/ kampanja s 30 misijami v petih poglavjih kot podatki, izvaja jih engine/misija.js; art/zgodba/ slike zgodbe z rezervo iz kode)
games/lane-wars/                          Lane wars skozi dobe (sim.js ponovljiva simulacija, balance.js številke, maps.js zemljevidi s stezami in zastavo, factions.js ljudstva, ai.js nasprotnik, gibi.js in art/ liki iz delov, daily.js dnevni izziv, missions.js in campaign.js kampanja, tech.js drevo znanja, net.js/session.js/dvoboj.js dvoboj 1v1, replay.js posnetki, liga.js liga tedna, audio.js in glasba.js zvok, sounds/ AI posnetki, zvok/ njihov seznam, vodic.js vodena prva partija, prirocnik.js podatki o enotah, oprema.js praporji in učinki iz trgovine; solo proti AI in 1v1)
games/optikova-hisa/                      Optikova hiša (engine/ splošen motor ugank in reševalnik, rooms/ sobe kot podatki, view/ maketa v 3D s štirimi lečami; net/ skupna igra; igralna cela kampanja, 12 sob v treh poglavjih z več konci, obiski rešenih sob, premešanimi šiframi in dnevno sobo (daily/): Trgovina, Delavnica, Otroška soba, Jedilnica, Temnica, Kurilnica, Vinska klet, Arhiv stekel, Trgovina 1974, Zimski vrt, Observatorij, Soba, ki je ni na načrtu, dve leči hkrati, sam ali 2–4 z razdeljenimi lečami; rewards.js nagrade, lestvica in dosežki, view/music.js glasba, art/ slike poglavij in koncev; preizkusni ?soba=preizkus in ?soba=vzorec)
games/herodle/                            Herodle (heroes.js, hints.js, logic.js, daily.js, duel/ dvoboj · README.md)
games/pinball/                            pinball: motor (src/engine/) + Alu miza (src/tables/alu/) · README.md
games/bozicni-pinball/                    Božični pinball: miza v table/, uvaža motor iz ../pinball/src/engine/ · README.md
games/gneca/                              Gneča (sim, elements, grid, level, daily, score, autopilot, upgrades, oprema, render/ · levels/*.json, models/ · README.md)
games/kazino/                             Kazino (engine, machines, render, sounds · README.md), samo s povezavo
games/svetisce/                           Pot v svetišče (run, trials/<id>.js + .draw.js, engine, bot, replay, audio, oprema · README.md)
games/patrulja/                           Letalska patrulja (sim, levels/, bosses/, bot, replay, net/coop/mp — co-op in tekme v živo, skins · README.md)
games/alu-obramba/                        Alu obramba (sim, balance, level, modes, puzzles, daily, autopilot, net, session, coop, versus, mp, editor, custom, replay, share, community, teden, oprema, render/, art/ · levels/*.json, levels/coop/ · README.md)
games/minigolf3d/                         Minigolf 3D: HTML ovojnica (game.js, logic.js, bridge.js) + engine/ (commitan Godotov izvoz)
godot/minigolf3d/                         Godot projekt Minigolfa 3D (scripts/, holes/, tests/, tools/ · README.md)
games/kolo/                               Kamnito kolo (sim, patterns, track, sections/, daily, bosses/, bot, replay, ghost · README.md)
games/jamar/                              Jamar (engine/ splošen motor ploščic, sim, player, enemies, bosses/, nav + bot, replay, ghost, daily · levels/*.json, chunks/ kosi dnevnega nivoja, solutions/ · README.md)
games/arkana/                             Arkana (engine/ motor + besednjak učinkov + hidden.js, cards/, decks/, bot/, online/, sealed/, draft/, vecer/, market/, puzzle/, art/, ui/, cloud, sound · README.md)
tests/arkana-sim.js                       simulacija ravnotežja deckov Arkane (node tests/arkana-sim.js --n 200; --campaign težavnost kampanje)
tests/arkana-econ-sim.js                  gospodarstvo zbirke Arkane (node tests/arkana-econ-sim.js; --sealed paketni turnir; --draft draft; --market tržnica)
tools/arkana-sql.mjs, arkana-golden.mjs   karte/paketki Arkane → SQL, enakost žreba JS = SQL
tools/arkana-puzzles.mjs                  uganke dneva Arkane (izdelava, --check po spremembi kart)
tools/art.mjs                             AI grafika iger: seznam, prompti, Codex, manifest, pregled
tools/zvok.mjs                            AI zvok iger: seznam, naročilo Codexu, obdelava, manifest; poslušanje v tools/zvok/pregled.html
orodjarna.cmd                             dvoklik: zažene Orodjarno in jo odpre v brskalniku
tools/orodjarna.mjs                       Orodjarna (http://localhost:8125/): napredek testov, AI slik, Godota in simulacij v živo, poraba Codexa in Clauda ter pregled slik, zvokov, glasbe iz kode in 3D modelov po igrah; zavihek Primerjave: slike pred in po prenovi grafike
supabase/schema.sql                       shema huba (idempotentna)
supabase/games/                           SQL posameznih iger (če ga potrebujejo; napredek iger je v skupni game_saves v schema.sql)
tests/  tests.html                        testi brez build koraka (+ simulacija ekonomije)
tools/shop-sql.mjs                        SQL blok kataloga (shop_items) za schema.sql
tools/kazino-sql.mjs, kazino-golden.mjs   avtomati kazina → SQL, enakost motorja JS = SQL
tools/motorist-tracks.mjs                 proge Motorista (gradnja, bot, medalje, SQL zlatih časov; --check; --random=N meritve generatorja)
tools/godot-export.ps1                    Godot igre: testi brez okna + spletni izvoz v games/<id>/engine/
tools/alu-obramba-tune.mjs                Alu obramba: avtopilot čez vse nivoje in dnevne izzive (uglaševanje)
tools/krogla-levels.mjs                   generator prog Hrčkove krogle (+ autopilot, medalje, SQL zlatih časov)
tools/rusilec-arenas.mjs                  generator aren Rušilca (arenas/*.json + index.json)
tools/dirka-tracks.mjs                    generator prog Hrčkove dirke in preverjanje z boti (--check; --sims=N)
tools/frnikole-tracks.mjs                 generator prog Dirke frnikol; želvica prog je skupna: tools/lib/track-turtle.mjs
tools/pinball-shots.mjs, pinball-bot.mjs  merilec strelov in bot statistika pinball miz
prompts/README.md                         kazalo vseh promptov (stanje, vrstni red, naslednja prosta številka)
prompts/NN-*.md                           prompti, s katerimi so nastale igre (01 hub, 02 trgovina …) in čakajoči
prompts/TEMPLATE-igra.md                  predloga prompta za novo igro
CLAUDE.md                                 pravila repoja za AI agente
PROGRESS.md                               dnevnik dela
PREDLOGI-IGER.md                          ideje za igre in njihovo stanje (✅ 🟡 📝 ⬜)
PREDLOGI-VELIKE-IGRE.md                   ideje za velike igre (večinoma 15–20 promptov, N1–N30)
TECH-DEMOS.md                             grafično impresivni demi (sence, svetloba, odsevi, sledenje žarkom)
```

Ideje za nove igre: [`PREDLOGI-IGER.md`](PREDLOGI-IGER.md) in, za večje projekte (15–20 promptov),
[`PREDLOGI-VELIKE-IGRE.md`](PREDLOGI-VELIKE-IGRE.md). Grafični demi: [`TECH-DEMOS.md`](TECH-DEMOS.md).

## Kako dodati igro

1. Preberi [`CLAUDE.md`](CLAUDE.md) (pravila) in [`shared/README.md`](shared/README.md) (API).
2. Kopiraj [`prompts/TEMPLATE-igra.md`](prompts/TEMPLATE-igra.md), izpolni del »Igra« in ga daj agentu:
   »Preberi prompts/NN-igra.md in ga v celoti izvedi.«
3. Ročno: mapa `games/<id>/`, `import { hub, ui } from '../../shared/hub.js'`, vnos v `games.json`
   (`status: "live"`), testi, preverjanje v brskalniku (tudi offline multiplayer v več zavihkih).

Najmanjša igra:

```html
<!doctype html><html lang="sl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="../../shared/ui.css"><link rel="stylesheet" href="../../shared/cosmetics.css"></head>
<body class="mg"><main class="mg-container"><button class="mg-btn mg-btn--primary" id="b">Klikni</button></main>
<script type="module">
  import { hub, ui } from '../../shared/hub.js';
  await hub.init({ gameId: 'moja-igra' });
  ui.header({ title: 'Moja igra' });
  let n = 0;
  document.getElementById('b').onclick = async () => {
    if (++n === 10) { await hub.submitScore(n); await hub.awardXp(20, 'klik'); await hub.reportGame({ score: n }); ui.toast('Bravo!'); }
  };
</script></body></html>
```

## Kovanci, naloge in trgovina

- **Kovanci (🪙)** se služijo z igranjem (vsaka igra kliče `hub.reportGame`): odigrana igra 4 (20 iger na dan),
  zmaga v multiplayerju +8 (10 na dan), dnevne naloge 15/25/40 + 25 za vse tri, tedenski nalogi 100/150,
  nov nivo 5 × nivo (največ 100), prvi odklep dosežka 15, niz zaporednih dni 5 × dan (največ 35).
  **Dnevna meja igranja: 120 kovancev** (igre, zmage, niz, nivoji, dosežki, bonusi iger); **naloge niso pod mejo**
  (omejene so z enim prevzemom na nalogo). Uglasitev in simulacija 30 dni: `PROGRESS.md`, `tests/economy-sim.js`.
- **Naloge**: 3 dnevne (lahka, srednja, težka) in 2 tedenski, za vse igralce isti dan enake (generator
  `shared/quests.js` iz dnevnega seeda in iger `live`). Napredek beleži klient (»na časten način«),
  nagrado prevzameš na dashboardu (RPC `claim_quest`, enkrat na nalogo).
- **Adventni koledar** (1.–24. 12., dashboard nad nalogami): vsak dan okence z mini izzivom v eni od iger
  (`shared/advent.json`, 815 🪙 skupaj, 20–50 na okence, ni pod dnevno mejo). Zamujenih okenc ni mogoče odpreti.
  Za 6/12/18/24 odprtih okenc božična kozmetika, ki je drugače ni (Smrečica, Snežni metež, Lučke, Adventni mojster +
  Sneženje). Prevzem: RPC `claim_advent`. Test: `?offline=1&datum=2026-12-05`. Podrobno: `shared/README.md`.
- **Dnevnik iger** (`play_log`): vsak `reportGame` zapiše igro, igralce, zmago, rezultat in sobo (za letni povzetek).
- **Trgovina** (`shop.html`): 108 kozmetičnih predmetov, od tega 6 samo za žetone kazina (okvirji, emoji, ozadja, barve vzdevka, naslovi, značke,
  učinki ob zmagi, pasice), vse iz CSS/emoji. Redkosti: navadno (≤150), redko (≤450), epsko (600–1000),
  legendarno (3500–4500). Nekateri se odklenejo z nivojem, dosežkom ali nizom dni. Vsak dan 4 predmeti s 25 %
  popustom. Zavihek **Moje** je garderoba.
- Opremljena kozmetika se vidi povsod, kjer hub nariše igralca (`ui.who`, `ui.avatar`): glava, lobby,
  lestvice, stopničke; zmagovalčev učinek se pokaže na končnem zaslonu.
- **Pravi denar ni del projekta.** »Plačljivo« pomeni plačljivo s kovanci. Plačila (Stripe ipd.) bi zahtevala
  lasten strežnik, obračun davkov in pogoje uporabe, kar za igro med prijatelji ni smiselno.
- Cene in pogoje pozna strežnik (`public.shop_items`); kovancev in opreme ni mogoče pisati neposredno
  (samo RPC `report_game`, `award_coins`, `buy_item`, `unlock_item`, `equip`, `claim_quest`). Katalog v
  `shared/cosmetics.js` se mora ujemati s tabelo: po spremembi `node tools/shop-sql.mjs` → blok `SHOP_ITEMS`
  v `supabase/schema.sql` (test »katalog = SQL« to preveri) → poženi shemo.

## Profil

Ob prvem obisku izbereš vzdevek (2–16 znakov, unikaten) in avatar (emoji + barva) — brez emaila in gesla
(anonimna prijava). V urejanju profila lahko profil povežeš z emailom (magic link) in se nanj prijaviš na
drugi napravi. Med selitvijo lahko anonimno prijavo brez e-pošte prestaviš z enkratno kodo.
Glej [prenos profila in objavo na Workers](docs/selitev.md). Oba postopka sta bila 1. 1. 2027 preizkušena v živo.
