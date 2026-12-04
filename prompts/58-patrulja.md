# Prompt za AI agenta: Letalska patrulja — navpični strelec v slogu C64 (nova igra, 1. del)

> **Stanje:** ⬜ čaka — predpogoj 01 ✅ (56 ✅ priporočen: retro moduli Svetišča); naslednji del: prompt 59

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/58-patrulja.md in ga v celoti izvedi.«**
>
> Ozadje: točka 74 v `PREDLOGI-IGER.md` (konkretna izvedba točke 29, Vesoljski strelec). Vnos `patrulja` v
> `games.json` je zdaj `soon`.
> **Navdih je igralni občutek C64 različice arkadne klasike 1942:** navpično drseč strelec, propelersko letalo nad
> morjem in otoki, sovražniki v formacijah z vseh strani (tudi od zadaj), salto, med katerim si nedotakljiv, in
> nadgradnje iz posebne formacije. Tempo, »trdo« gibanje, ozka paleta in čopast SID zvok naj bodo **čim bližje temu
> občutku**. **Ime, svet, strani, letala, šefi, nivoji, grafika, glasba in napisi pa so naši**: ne posnemaj imena,
> naslovnice, sprite-ov, melodij, točnih valov ali postavitve nivojev originala. **Brez resničnih držav, zastav,
> oznak, letal (tipov in imen) in zgodovinskih bitk.**

---

## Igra

- **Ime:** Letalska patrulja
- **id / mapa:** `patrulja` → `games/patrulja/`
- **Kratek opis:** »Propelersko letalo nad otoki: sestreli formacije, izmikaj se s saltom in premagaj leteče trdnjave.«
- **Način:** `single` (co-op, dvoboj in tekma v živo pridejo v 2. delu, prompt 59) · **Igralci:** 1 ·
  **Oznake:** `arkada`, `retro`, `daily`
- **Rezultat:** točke (več je bolje, `desc`, enota `točk`).

### Zgodba in svet (naše)
- **Sinje otočje** — izmišljen arhipelag z lagunami, svetilniki, ribiškimi vasmi in vulkanskim otokom. Napada ga
  **Škrlatna armada**, flota zračnih piratov z leteče trdnjave. Igralec je pilot **Obalne patrulje** v letalu
  **Lastovka** (lasten dizajn: dvokrilnik ali enokrilnik z enim propelerjem, prepoznavna silhueta, ne kopija
  resničnega letala).
- Sovražniki imajo izmišljene, živalske vzdevke (spodaj) in enoten videz armade (škrlatne lise, okrogla oznaka s
  stiliziranim krokarjem — izmisli sam, brez podobnosti z resničnimi oznakami).
- Med nivoji kratek napis v slogu starih iger (»NIVO 3 — LAGUNA SVETILNIKOV«), po vsakem nivoju **pristanek na
  nosilki** Obalne patrulje s statistiko.

### Osnovna pravila (»arkadni« občutek)
- Zaslon se **ves čas premika navzgor** (konstantna hitrost, ozadje: morje z valovi, otoki, oblaki v dveh plasteh).
  Letalo se giblje v 8 smereh s **konstantno hitrostjo brez pospeška** (trdo kot na C64), ostane v polju.
- **Streljanje:** drži tipko → samodejni ogenj v ritmu; **največ N izstrelkov hkrati** na zaslonu (C64 omejitev,
  v `balance.js`), zato bližnje streljanje hitreje strelja. Sovražni izstrelki so počasnejši od igralca in dobro vidni.
- **Salto (luping):** ločena tipka, **3 na nivo** (prikazani v HUD-u). Traja ~1,2 s, letalo se animirano dvigne
  in obrne (večji sprite, senca na morju se oddalji), med njim si **nedotakljiv** in ne streljaš; po saltu kratek
  zamik. Neporabljeni salti = bonus ob pristanku.
- **Življenja:** 3. Zadetek ali trk = −1 življenje, eksplozija, kratka nedotakljivost ob ponovnem prihodu, izgubiš
  **eno stopnjo nadgradnje**. Dodatno življenje pri 20.000 in nato vsakih 50.000 točk. Ob 0 je konec igre.
- **Nadgradnje iz posebne formacije:** vsak nivo ima nekaj **označenih formacij** (5 letal lastne, izrazite barve).
  Če sestreliš **vse**, zadnje pusti značko, ki počasi lebdi navzdol:
  1. **Dvojni strel** (dva vzporedna izstrelka),
  2. **Spremljevalca** — dve majhni letali ob boku, streljata z njim in vsak prestreže en zadetek (nato odpadeta),
  3. **Pahljača** (trije izstrelki pod kotom; le, če že imaš dvojni strel),
  4. **+1 salto**, 5. **Bonus točke** (ko je vse na maksimumu).
  Vrstni red značk je določen v nivoju (ne naključen), da je tek ponovljiv in učljiv.
- **Sovražniki prihajajo z vseh strani:** od zgoraj, s strani in **od zadaj (spodaj)**. Prihod od zadaj ali s
  strani ima **opozorilo** na robu zaslona (utripajoča puščica vsaj 0,5 s), da je pošteno.
- **Kontrole:** **puščice / WASD** gibanje, **Space ali J** strel (drži), **K ali Shift** salto, **P/Esc** premor.
  **Telefon:** vlečenje letala s prstom (relativno: letalo sledi premiku prsta, prst ni čez letalo), **samodejno
  streljanje**, velik gumb **SALTO** (min. 72 px) spodaj desno. Neobvezno: igralni plošček (Gamepad API).

### Sovražniki (naši, podatki v `enemies.js`)
| Vzdevek | Opis | Zadetkov |
|---|---|---|
| **Osa** | majhen lovec, leti v formacijah po Bezierjevih poteh, redko strelja | 1 |
| **Sršen** | lovec, ki se zavije proti igralcu in strelja usmerjeno | 1 |
| **Galeb** | hidroplan, ki pride od zadaj in prehiti igralca | 2 |
| **Čmrlj** | srednji bombnik, počasen, strelja pahljačo, pride od zgoraj ali od zadaj | 6 |
| **Kragulj** | velik bombnik sredi nivoja (mini šef), dva stolpa s strelci | 20 |
| **Topovnjača** | ladja na morju, strelja navzgor (od 5. nivoja), uničljiva | 4 |

Točke po tipu v `balance.js`. Sestrel cele formacije (tudi navadne) = majhen bonus.

### 8 nivojev (1. del)
Vsak nivo **60–120 s**, opisan kot podatki (`levels/01.js` …): ozadje (zaporedje otokov in plasti), časovnica
valov po sličicah (tip, pot, formacija, zamik, ali je označena), kje je mini šef, kateri šef je na koncu.
1. **Domači zaliv** — samo Ose in en Sršen, uvod v salto (napis »SALTO = K«), prva označena formacija.
2. **Laguna svetilnikov** — Sršeni, prvi Galebi od zadaj.
3. **Ribiški otoki** — Čmrlji, Kragulj kot mini šef.
4. **Meglica** — oblaki čez polje (zakrivajo del zaslona); **šef: Velikan** — ogromen štirimotorni bombnik čez
   pol zaslona, motorje uničuješ posamično (vsak uničen motor spremeni vzorec streljanja), na koncu kabina.
5. **Koralni greben** — Topovnjače na morju, mešane formacije.
6. **Nevihta** — temnejša paleta, bliski (brez utripanja pri `prefers-reduced-motion`), močnejši valovi od zadaj.
7. **Vulkanski otok** — pepel, gosti valovi, dva Kragulja.
8. **Pred trdnjavo** — **šef: Leteča trdnjava** (kos, ki ga vidiš v 1. delu) — dolga zračna ladja, ki se pomika
  čez zaslon v več fazah: stolpi, hangar, ki izpušča Ose, na koncu jedro. Po zmagi napis, da trdnjava pobegne
  (nadaljevanje v 2. delu).
Šefi imajo časovno omejitev; če poteče, šef odleti (brez bonusa, nivo je kljub temu končan).

### Točkovanje in pristanek
- Po vsakem nivoju **pristanek na nosilki** (kratka animacija, preskočljiva) in tabela: sestreljenih / vseh
  (**odstotek**), bonus za odstotek (stopničasto: 50 %, 75 %, 90 %, 100 %), **neporabljeni salti × 1000**,
  bonus »brez zadetka«, šef. Animirano seštevanje kot na starih igrah.

### Načini
- **Kampanja:** nivoji 1–8 zapored s 3 življenji, brez nadaljevanja. Lestvica `kampanja` (vse čase).
  Ko izgubiš, lahko z »**Nadaljuj od nivoja N**« začneš pri najvišjem doseženem nivoju (3 življenja, točke od 0) —
  ta tek **ne gre** na lestvico kampanje, šteje pa za lestvico posameznega nivoja.
- **Dnevni nivo:** seme `hub.dailySeed()` → generator sestavi nivo (~90 s) iz knjižnice valov (`waves.js`, ki jo
  uporabljajo tudi ročni nivoji) in izbere ozadje ter šefa (Kragulj ali Velikan na nižji težavnosti). Vsi imajo
  enak nivo; **šteje prvi poskus** (shranjen prek `hub.writeSave`, velja na vseh napravah), nadaljnji so vadba.
  Rezultat: točke; pri enakih točkah višji odstotek.
- **Vadba:** izbereš odklenjen nivo (odklepi online), neobvezno »neskončni salti«. Brez lestvice in kovancev.
- **Napredek online** (pravilo v `CLAUDE.md`): odklenjeni nivoji, najboljši rezultat in odstotek po nivoju,
  premagani šefi, dnevni poskus in posnetek najboljšega dnevnega teka → `shared/progress.js` (`cloudSync`, vzorec
  `games/skoki/cloud.js` in `games/svetisce/cloud.js`). Lokalno samo zvok, CRT filter in občutljivost vlečenja.

### Tehnika
- **Logika ločena od izrisa.** `sim.js`: `simInit({ seed, level, mode, lives, god }) → s`, `simStep(s, maska)`
  (fiksen korak **60 Hz**, maska bitov: L, R, U, D, FIRE, LOOP), `s.events` (sestrel, zadetek, salto, značka,
  šef, konec) za točke in zvok, `s.phase` (`intro/play/dead/boss/landing/over`). Brez DOM-a in brez `Math.random`
  (samo `hub.rng` iz seeda) → testi v Node. Izris v `draw.js` bere stanje, nikoli ga ne spreminja.
- **Telefon v masko:** vlečenje s prstom se pretvori v smer v maski (letalo vedno leti s konstantno hitrostjo
  proti cilju prsta), da sim ostane enak za tipke, dotik in posnetek. Samodejni ogenj = FIRE vedno vklopljen.
- **Poti sovražnikov:** Bezierjeve krivulje (kubične, verige) v `paths.js`, parametrizirane po dolžini loka
  (enakomerna hitrost); formacije = ista pot z zamikom. Trki z AABB ali krogi (hitbox igralca manjši od sprite-a,
  kot je običajno v žanru; zapiši vrednost).
- **Posnetek vnosov** (RLE po korakih, kot `games/svetisce/replay.js`): tek je določen s seedom + vnosi.
  `?replay=<koda>` predvaja posnetek; test, da posnetek da enak rezultat; velikost dnevnega teka < 10 kB.
- **Izris:** Canvas 2D, **pokončno igralno polje** (npr. 192×256 ali 160×224 — odloči ob preizkusu na telefonu,
  zapiši) celoštevilsko povečano, `image-rendering: pixelated`. Na namizju ob polju **stranska plošča** v slogu C64
  (točke, najboljši, življenja, salti, nivo, nadgradnja); na telefonu tanek HUD nad poljem. **Paleta 16 barv**,
  sprite-i kot matrike pikslov v kodi (letalo 16×16 ali 24×21, šefi sestavljeni iz več delov), 2–4 sličice,
  senca letala na morju. Eksplozije iz pikslov, morje s premikajočimi se valovi (2 plasti paralakse).
- **Retro moduli:** `games/svetisce/` že ima paleto, bitno pisavo, SID zvok, CRT filter in vnos. Če so dovolj
  splošni, jih **premakni v `shared/retro/`** in Svetišče preusmeri nanje (vsi testi Svetišča ostanejo zeleni,
  igra deluje enako; če se poti spremenijo, popravi `prompts/57-svetisce-dvoboj.md`). Če bi bil premik velik ali
  tvegan, jih skopiraj in to zapiši v `PROGRESS.md`.
- **Retro učinki (vklopljivo):** CRT (scanlines, vinjeta), »nalaganje s kasete« ob začetku (barvne proge, preskočljivo).
  Upoštevaj `prefers-reduced-motion` (brez bliskov, tresenja zaslona in utripanja).
- **Zvok:** WebAudio v slogu **SID** (pulz, trikotnik, šum, ADSR). Lastne melodije: naslovna, koračnica med
  nivojem (tiha, ne utrujajoča), šef, pristanek, konec igre. Zvoki: strel, zadetek, eksplozija majhna/velika,
  salto (vzpenjajoč ton), značka, opozorilo od zadaj, motor (tiho brnenje, neobvezno). Gumb za utišanje (lokalno).
  **Ne posnemaj melodij nobene obstoječe igre.**
- **Zmogljivost:** brez alokacij v zanki (bazen izstrelkov in sovražnikov), stabilnih 60 fps na srednjem telefonu;
  če je zavihek skrit, igra gre v premor.
- **Stran `?debug=1`:** izbira nivoja in časa v nivoju (preskoči na šefa), hitrost ×0,5/×1/×2, nesmrtnost,
  hitboxi, prikaz poti sovražnikov, seme, vrednosti iz `balance.js`.

### Poštenost (testirano)
- Noben sovražnik ali izstrelek se ne pojavi znotraj razdalje X od igralca; prihod od zadaj/strani ima opozorilo
  ≥ 0,5 s (v dnevnem nivoju in višjih nivojih nikoli pod 0,35 s).
- Šefa je mogoče premagati v časovni omejitvi z **osnovnim** strelom (izračun DPS + bot z nesmrtnostjo).
- Gostota sovražnih izstrelkov na sekundo ima zgornjo mejo po nivoju (`balance.js`), generator dnevnega nivoja jo
  upošteva.

### Postavitev zaslona
- **Telefon (375×812, portret):** polje čez celo širino, tanek HUD nad njim, spodaj prostor za prst in gumb SALTO.
  `touch-action: none` na polju in gumbu. Igra mora biti igralna z eno roko (palec vleče, drug palec salto).
- **Namizje:** polje na sredini, kar se da veliko v celoštevilskem merilu, stranska plošča desno.
- Meni v retro slogu: Kampanja, Nadaljuj od nivoja, Dnevni nivo, Vadba, Lestvica (`ui.leaderboard`; zavihki
  kampanja / dnevni / po nivoju), Nastavitve (CRT, zvok, občutljivost vlečenja). Konec igre z `ui.results`
  (točke, nivo, odstotek, sestreli po tipih).

### Hub
- **Dosežki (vsaj 8):** `prvi-let` (končaj 1. nivo), `velikan` (premagaj Velikana), `trdnjava` (premagaj Letečo
  trdnjavo), `ostrostrelec` (100 % sestreljenih na nivoju), `nedotaknjen` (nivo brez zadetka), `brez-salta`
  (končaj nivo 4 ali 8 brez salta), `eskadrilja` (imej oba spremljevalca in pahljačo hkrati), `dnevni` (končaj
  dnevni nivo), `as` (1000 sestrelov skupaj — števec online). Imena in pogoje lahko izboljšaš, zapiši jih v README igre.
- **XP (`hub.awardXp`):** 10 za odigran tek, +10 za vsak končan nivo, +40 za premaganega šefa, +30 za dnevni nivo.
- **`hub.reportGame({ won, players: 1, score, daily })`** po vsakem teku (`won` = končan vsaj en nivo; v dnevnem
  = končan dnevni nivo).
- `hub.reportEvent`: `patrulja:kill` (sestreli), `patrulja:level` (dosežen nivo), `patrulja:boss`,
  `patrulja:perfect` (100 % na nivoju), `patrulja:score`.
- **Naloge** v `games.json`: e »Odigraj Letalsko patruljo«, m »Na enem nivoju sestreli vsaj 90 %«, h »Premagaj
  Velikana ali Letečo trdnjavo«, w »Sestreli 500 sovražnikov ta teden«.

### Kenney asseti
**Kenney: ne**, ker je bistvo C64 občutek: lastni pikselni sprite-i v 16 barvah in SID zvok iz kode sta bližje cilju
kot katerikoli paket (tudi 2D shmup paketi imajo drugačen, sodoben slog). **Neobvezno:** klik v meniju iz
[Interface Sounds](https://kenney.nl/assets/interface-sounds) — zip je že v `D:/Git/Brainstorm/kenney/`; brez njega
sintetiziran klik. Novih zipov ni treba prenesti.

### Moduli (predlog)
`balance.js`, `enemies.js`, `paths.js` (Bezier), `waves.js` (knjižnica valov), `levels/01.js`–`08.js`,
`daily.js` (generator dnevnega nivoja), `bosses/velikan.js`, `bosses/trdnjava.js` (+ `.draw.js`), `sim.js`,
`score.js`, `replay.js`, `bot.js` (testi, `?demo=1`), `input.js` (tipke, vlečenje, gumb, maska), `sprites.js`,
`draw.js`, `audio.js`, `cloud.js`, `ui-game.js` (meni, HUD, pristanek, konec), `game.js` (vstop);
skupno v `shared/retro/` (ali kopija): `palette.js`, `font.js`, `sid.js`, `crt.js`.

### Testi (`tests/patrulja.js`, vključi v `tests/tests.js`)
- Determinizem: isti seed + isti vnosi → isti hash stanja (vsak nivo, dnevni nivo, cel tek).
- Bezier: enakomerna hitrost po loku (napaka < 2 %), formacije ne prekrivajo letal.
- Salto: nedotakljivost točno v oknu, števec saltov, bonus ob pristanku.
- Nadgradnje: označena formacija → značka v pravem vrstnem redu; izguba stopnje ob zadetku; spremljevalca
  prestrežeta po en zadetek.
- Točke, odstotek, bonusi, dodatna življenja, konec igre.
- Poštenost (zgoraj) za vseh 8 nivojev in 200 dnevnih semen; vsak nivo traja 60–120 s.
- **Bot z nesmrtnostjo** konča vsak nivo in premaga šefa v omejitvi z osnovnim strelom; **bot brez nesmrtnosti**
  (preprosto izmikanje z iskanjem nekaj korakov naprej) preživi 1. nivo na vsaj 90 % od 100 semen dnevnega
  generatorja (kalibracija težavnosti; izmerjene številke zapiši).
- Posnetek: snemanje → predvajanje da enak rezultat; velikost pod mejo.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija za to igro: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja.
2. `shared/README.md` — API (`hub`, `room`, `ui`) s primeri; `shared/progress.js`.
3. `games/svetisce/` in njen `README.md` — C64 slog, SID zvok, posnetek vnosov, bot, napredek online (najbližji vzor).
4. `games/reakcija/` — referenčna igra (solo z dnevnim seedom); `games/skoki/cloud.js` — napredek online.

### Tehnično
- Igra v `games/patrulja/`, **brez build koraka**, ES moduli, relativne poti, besedila v slovenščini.
- `<body class="mg">`, `<link rel="stylesheet" href="../../shared/ui.css">` in `../../shared/cosmetics.css`, svoj CSS le za posebnosti igre.
- `import { hub, ui } from '../../shared/hub.js'`; `await hub.init({ gameId: 'patrulja' })`; `ui.header({ title })`.
- Uporabi `shared/` za profil, XP (`hub.awardXp`), dosežke (`hub.unlock`), lestvice (`hub.submitScore`,
  `ui.leaderboard`), dnevni seed (`hub.dailySeed`, `hub.rng`), konec igre (`ui.results`), `ui.toast`, `ui.modal`, `ui.countdown`.
- **Po vsaki odigrani igri pokliči `hub.reportGame({ won, players, score, daily })`** (kovanci, niz dni, dnevne
  naloge). Posebne dosežke za naloge sporoči s `hub.reportEvent('patrulja:<ime>', vrednost)`; igra v `games.json`
  doda svoje predloge nalog (`quests`). Igralce prikazuj z `ui.who(p)` / `ui.avatar(p)`.
- Lastne tabele v tem delu niso potrebne (napredek v `game_saves`, lestvice prek huba). Če jih vseeno rabiš:
  `supabase/games/patrulja.sql` (idempotentno, RLS vklopljen, predpona `patrulja_`). Če imaš Supabase MCP orodja,
  ga poženi kot migracijo in preveri `get_advisors` (security + performance); sicer napiši v `PROGRESS.md`, kaj mora
  uporabnik pognati.
- Čisto logiko daj v ločene module brez DOM-a in dodaj teste v `tests/tests.js`.
- Telefon (portret, 375 px) in namizje.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri, na dashboardu in v Poti v svetišče (če si premaknil module v `shared/retro/`).
3. `node tests/run-node.mjs` in `tests.html` uspešni (tudi vsi obstoječi testi).
4. Ročno odigraj vsaj nivoja 1 in 4 do konca, z `?debug=1` preveri vse nivoje in oba šefa, kampanjo do konca igre,
   »Nadaljuj od nivoja«, dnevni nivo (prvi poskus šteje, drugi je vadba), vadbo; preveri `?offline=1` in `?replay=`.
5. Izgled na **telefonu (375×812)** in **namizju**: posnemi zaslone, sam jih preglej in popravi, kar je neurejeno.
   Preveri, da je vlečenje s prstom natančno, prst ne zakriva letala in da je gumb SALTO dosegljiv.
6. V `games.json` spremeni vnos `patrulja` iz `soon` v **`live`** (opis, oznake, naloge; preveri, da test sheme uspe).
7. Posodobi `PROGRESS.md`, napiši `games/patrulja/README.md` (kontrole, sovražniki, nivoji in format nivoja,
   valovi, dnevni generator, posnetek, `balance.js`), posodobi korenski `README.md` in **stanje prompta**: vrstica
   na vrhu → ✅ s commitom, vrstica v `prompts/README.md` (in seznam »Kaj lahko poženem zdaj«: odstrani 58, dodaj 59),
   oznaka pri točkah 74 in 29 v `PREDLOGI-IGER.md` in vrstica v pregledu stanja na vrhu.
8. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

### Na koncu: posodobi naslednji prompt
**`prompts/59-patrulja-coop.md`** je že napisan. Dopolni ga s spoznanji iz tega dela (na vrh, pod »Ozadje«):
dejanska imena modulov in funkcij, format nivoja in vala, maska vnosov, format posnetka, velikost stanja simulacije
(za posnetke stanja v co-opu), izmerjena težavnost, kaj ni bilo narejeno ali je bilo spremenjeno. Popravi stolpec
»Predpogoj« v kazalu (58 ✅).

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati, kaj (če kaj) moram narediti v Supabaseu,
kaj ni bilo preverjeno in kaj si dopolnil v promptu 59.
