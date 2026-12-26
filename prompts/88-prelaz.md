# Prompt za AI agenta: Obramba prelaza — pot, stolpi, valovi, kampanja in dnevni zemljevid (nova igra, 1. del)

> **Stanje:** ⬜ čaka — 1/2 (sledi 89: co-op in versus, zemljevidi 9–12, neskončni način, kozmetika)

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/88-prelaz.md in ga v celoti izvedi.«**
>
> Ozadje: točka 82 v `PREDLOGI-IGER.md`. Žanr: klasičen tower defense s potjo. Sovražniki gredo po vnaprej
> določeni poti, ti na prosta mesta ob njej postavljaš in nadgrajuješ stolpe. Žanrske mehanike (pot, mesta za stolpe,
> valovi, nadgradnje z vejami, prodaja, klic vala prej) so prosto uporabne. **Ime, svet, enote, sovražniki,
> zemljevidi, grafika, napisi in zvok so naši**: ne posnemaj imen, likov, videza, zemljevidov, drevesa nadgradenj ali
> besedil nobene obstoječe igre (Kingdom Rush, Bloons, Defense Grid …).
> **Ni podvajanje:** Alu obramba (81–84) je mreža z vrstami, Lane wars (serija `lane-wars`) pošiljanje enot. Tu je pot z mesti za stolpe.
> Tema: **gorski prelaz v Alpah**, branimo vas pod prelazom pred **Meglenim rojem** (bitja iz megle, kamna in ledu).
> Brez krvi: zadeti sovražniki utripnejo, ob smrti razpadejo v meglo, kamenčke ali ledene kosmiče.

---

## Igra

- **Ime:** Obramba prelaza
- **id / mapa:** `prelaz` → `games/prelaz/` (nov vnos v `games.json`, ikona 🏔️, barva npr. `#6f8f5a`)
- **Kratek opis:** »Postavi lokostrelce, topove in ledene čarovnike ob gorsko pot in ustavi Megleni roj, preden doseže vas. Kampanja in dnevni zemljevid.«
- **Način:** `single` (co-op in versus prideta v 89) · **Igralci:** 1 · **Oznake:** `strategija`, `daily`, `kampanja`
- **Rezultat:** točke zemljevida (več je bolje, `desc`, enota `točk`).

### Osnovna pravila
- **Pot:** zemljevid ima eno ali več poti (zlepek točk, gladko zaobljen) od vhoda (vrh prelaza) do **vasi**. Sovražniki
  hodijo po poti z rahlim bočnim odmikom (ne v eni vrsti). Nekateri zemljevidi imajo **razcep** (sovražnik izbere vejo po
  pravilu iz vala) ali **dva vhoda**. Leteči sovražniki gredo po svoji (bolj ravni) poti.
- **Mesta za stolpe:** vnaprej določena (krogi ob poti, 8–16 na zemljevid). Tap mesto → kolo z izbiro stolpa (cena,
  premalo zlata = sivo). Tap stolp → doseg (krog), nadgradnja, izbira veje, **prodaja** (vrne 70 %; v istem valu, kot
  je bil postavljen, 100 %) in **cilj** (prvi / zadnji / najmočnejši / najbližji).
- **Zlato:** začetno zlato na zemljevidu, nagrada za vsakega sovražnika, bonus za konec vala. **Klic vala prej**
  (gumb pri vhodu, ko je naslednji val znan): bonus zlata sorazmeren preostalemu času, pokaže sestavo vala.
- **Življenja:** vas ima 20 src. Sovražnik, ki pride v vas, vzame 1 (močnejši več). 0 = poraz (»Megla je prekrila vas«).
- **Valovi:** zemljevid ima 12–20 valov iz JSON (zadnji je lahko šef). Pred valom ikone sovražnikov pri vhodu.
- **Dve sposobnosti z ohlajanjem:** **Plaz** (izbereš mesto na poti, kamenje zadene vse v krogu) in **Vaška straža**
  (3 kmetje z vilami za 15 s zapro pot na izbranem mestu, zadržijo in malo škodujejo). Številke v `balance.js`.
- **Zmaga:** vsi valovi premagani, vas ima vsaj 1 srce. **1–3 zvezdice:** zmaga / ≥ 15 src / 20 src (popolna
  obramba). Na odklenjenih zemljevidih še **Izziv** (posebno pravilo, npr. »samo 2 vrsti stolpov«, »brez sposobnosti«,
  »1 srce«) za značko. Točke = srca + hitrost (klici prej) + neporabljeno zlato (malo). Formula v čistem modulu s testi.

### Stolpi (6 stolpov, 3 stopnje + 2 veji po 2 stopnji; številke v `balance.js`, uglasi jih)
Vsak stolp: cena, doseg, hitrost streljanja, škoda, vrsta škode (**fizična** / **čarobna**), kaj zadene (tla / zrak),
opis v **Knjigi stolpov**. Stopnje 1–3 so linearne, na 3. stopnji izbereš eno od dveh vej (druga se zaklene).

| Stolp | Osnova | Veja A | Veja B |
|---|---|---|---|
| **Lokostrelci** | hitri šibki strele, tla + zrak | **Ostrostrelci**: dolg doseg, kritični zadetki | **Ognjene puščice**: gorenje (škoda skozi čas) |
| **Top** | počasen, škoda na območju, samo tla | **Možnar**: zelo dolg doseg, velik krog | **Verižni top**: hitro streljanje, manjši krog |
| **Ledeni čarovnik** | čarobna škoda, upočasnitev | **Zmrzal**: kratka zamrznitev vsakega n-tega cilja | **Snežni vihar**: upočasni vse v dosegu (aura) |
| **Katapult** | ogromna škoda na območju, počasen, ne strelja blizu | **Skale**: odbijejo se in zadenejo še enkrat | **Smola**: na poti pusti lužo (počasnost + škoda) |
| **Kovačnica** (podpora) | ne strelja; sosednji stolpi +doseg | **Ostrilnica**: sosedi +škoda, prebijejo oklep | **Zakladnica**: + zlato na val, + zlato za uboje v dosegu |
| **Planinska koča** (vojaki) | 3 planinci na poti zadržujejo sovražnike (blokada) | **Gorski vodniki**: več HP, ozdravljanje | **Plezalci z dereze**: napadajo tudi leteče, ki letijo nizko |

Lokostrelci, top, čarovnik in katapult so dostopni od začetka kampanje postopoma (1-1 lokostrelci, 1-2 top, …),
kovačnica in koča se odkleneta kasneje. Vsaka stopnja stolpa ima viden drug videz (večji, zastavica, okras).

### Megleni roj (sovražniki 1. dela: 10 vrst + 2 šefa)
| Sovražnik | Posebnost |
|---|---|
| **Meglenec** | navaden, srednje hiter |
| **Skalnik** | počasen, veliko HP, **fizični oklep** (fizična škoda zmanjšana) |
| **Ledeni škrat** | hiter, malo HP, v skupinah |
| **Meglena vrana** | **leti**, top in katapult je ne zadeneta |
| **Zdravilka iz rose** | občasno ozdravi sosede |
| **Ščitonosec** | **čarobni odpor**; ščit drži, dokler ga ne razbije fizična škoda |
| **Plazovec** | ko umre, razpade na 3 male plazovce |
| **Megleni duh** | **neviden**, dokler ni blizu Kovačnice ali v dosegu Ledenega čarovnika (označi ga) |
| **Kozorog z jahačem** | hiter, preskoči blokado planincev (enkrat) |
| **Snežni ovan** | odporen na upočasnitev, ob trku z vojaki jih odrine |
| **Šef 1 — Kamniti Varuh** (konec 1. pokrajine) | veliko HP; na pol HP prikliče 6 skalnikov, za kratek čas imun na fizično |
| **Šef 2 — Mrakulja, kraljica megle** (konec 2. pokrajine) | leti nizko, vsakih 10 s zamegli stolpe v krogu (ne streljajo 3 s) |

Sovražniki niso grozljivi: okrogli, rahlo smešni, z velikimi očmi. Nad vsakim tanek trak HP, ikona statusa (led,
ogenj, smola). Odpornosti v razpredelnici v Knjigi.

### Kampanja (1. del: 8 zemljevidov v 2 pokrajinah)
- **Pokrajina 1 — Zelena dolina (zemljevidi 1–4):** travniki, potok, lesen most, senik. 1-1 uči postavljanje (1 vrsta,
  vodeni koraki), 1-2 nadgradnje, 1-3 razcep poti, 1-4 šef Kamniti Varuh.
- **Pokrajina 2 — Skalna stena (zemljevidi 5–8):** melišče, serpentine, rov skozi skalo (sovražniki so v rovu
  nevidni in nedotakljivi), dva vhoda, 2-4 Mrakulja.
- **Zemljevid kampanje:** stezica čez hribe s točkami zemljevidov, zvezdice pod vsako, zaklenjene sive. Po 8. napis
  »Nadaljevanje sledi« (zemljevidi 9–12 v 89). Zemljevidi se lahko ponavljajo; zvezdice in Izziv shranjeni posebej.
- **Težavnost** pred zemljevidom: Sprehod / Pohod / Alpinist (HP in hitrost sovražnikov; zvezdice za Alpinista dobijo
  zlato obrobo).
- **Pastir Tone** (naš lik: starejši pastir s klobukom in palico) da eno vrstico pred novim stolpom ali sovražnikom
  (preskočljivo, »ne kaži več«). Kratko, šaljivo, slovensko.
- **Zemljevid v JSON** v `games/prelaz/maps/` (dodajajo se brez spreminjanja kode): ozadje/teren, poti (točke, za
  vsako tla/zrak), mesta za stolpe, začetno zlato, srca, dovoljeni stolpi, valovi (čas, pot, sovražnik, število,
  razmik), šef, cilji zvezdic, Izziv, besedilo pastirja. Validator v čistem modulu (pot ima vhod in vas, mesta niso
  na poti, vsak val je premagljiv z avtopilotom).

### Zvezde in Gorska delavnica
- **Planike ✿** so valuta igre (ločena od kovancev huba, menjave ni): za zvezdice (prvič), Izzive in dnevni zemljevid.
- **Gorska delavnica:** trajne majhne izboljšave, drevo na stolp (npr. lokostrelci +5 % dosega, top −10 % cene,
  Plaz krajše ohlajanje). Ponastavitev brezplačna kadarkoli (vrne vse planike). Majhni učinki: zemljevid mora ostati
  rešljiv brez delavnice (avtopilot v testih teče brez nje).
- **Knjiga stolpov in sovražnikov:** zavihka, kartice (odkriti / neodkriti kot silhueta), statistika, odpornosti,
  šaljiva opomba pastirja.
- **Napredek je online** (pravilo v `CLAUDE.md`): zvezdice, Izzivi, odklepi, planike, delavnica, Knjiga in rekordi gredo
  prek `shared/progress.js` (`cloudSync`, vzorec `games/skoki/cloud.js` ali `games/gneca/`) v `game_saves`;
  `localStorage` je le predpomnilnik. Brez lastnega SQL-a.

### Dnevni zemljevid in prosta igra
- **Dnevni zemljevid:** `hub.dailySeed()` izbere enega od odklenjenih-za-vse zemljevidov (ali generira pot, glej spodaj),
  15 valov iz nabora sovražnikov, **naključno pravilo dneva** iz seznama: »samo 3 vrste stolpov« (izbrane s seedom),
  »brez prodaje«, »dvojno zlato, polovica src«, »vsi sovražniki so hitrejši«, »stolpi stanejo 50 % več, nadgradnje
  pol manj«, »samo leteči v zadnjih 5 valovih«, »megla: doseg −20 %«. Vsi igralci enaki pogoji (delavnica izklopljena).
  Šteje prvi poskus za lestvico (`hub.submitScore`), naslednji so vadba. Avtopilot ga reši na ≥ 95 % od 200 seedov.
- **Generator poti** (čist modul): na mreži zemljevida nariše vijugasto pot od roba do vasi (brez križanja, min.
  dolžina), mesta za stolpe ob ovinkih, okras (smreke, skale) iz seeda. Uporablja ga dnevni zemljevid vsak drugi dan
  in prosta igra.
- **Prosta igra:** izbereš zemljevid ali generiran (seed prikazan, deljiv `?seed=`), število valov (10–40),
  težavnost, katere sovražnike, začetno zlato, »neskončno zlato« (peskovnik, brez točk in nagrad).

### Tehnika
- **Simulacija** (`sim.js`) brez DOM-a, **fiksen korak 30 Hz**, naključje le iz seeda (lasten PRNG), nič
  `Math.random`. `step(state, commands)` je čista funkcija; ukazi: `postavi`, `nadgradi`, `veja`, `prodaj`, `cilj`,
  `sposobnost`, `klic`. `hash(state)` za teste in za 89 (lockstep: vsi vnosi so ukazi s korakom).
- Gibanje po poti z razdaljo vzdolž zlepka (ne po koordinatah), iskanje cilja v dosegu po izbranem pravilu (prostorska
  mreža za hitrost), izstrelki z letom (puščica, krogla, skala v loku) z napovedjo zadetka (zadetek je v simulaciji,
  izris samo sledi). Oklep, odpornosti, statusi (počasnost, gorenje, zamrznitev, smola) se seštevajo po pravilih v `balance.js`.
- Hitrost igre ×1/×2/×3, pavza (P/Esc, gumb, `visibilitychange`). Postavljanje in nadgrajevanje **tudi med pavzo**.
- **Avtopilot** (`autopilot.js`): hevristika (prva mesta ob začetku poti, top na ovinke, čarovnik pred močnimi,
  nadgradnja pred novimi stolpi pozneje). **Mora zmagati vse zemljevide na Pohodu** brez delavnice; `?demo=1` ga pokaže.
- **Izris: Canvas 2D** (brez Three.js), pogled od zgoraj z rahlo perspektivo (stolpi in sovražniki kot sprite-i,
  razvrščeni po y). `devicePixelRatio`, plasti (teren, pot, sence, enote po y, izstrelki, delci, HUD). Animacije s
  transformacijami (nihanje pri hoji, odsun ob strelu, beli blisk ob zadetku, megla ob smrti).
- **Postavitev:** zemljevidi so zasnovani 16:9. Na **telefonu v portretu** je zemljevid zasukan za 90° (preslikava le v
  rendererju in vnosu, simulacija ista), HUD zgoraj (zlato, srca, val), sposobnosti spodaj. Preveri
  `shared/landscape-mode.js` (vklopi ga `hub.init`) in ga ne pokvari. Na telefonu povečaj s pinch/dvojnim tapom, če
  so mesta premajhna (cilj vsaj 44 px).
- `touch-action: none` na platnu, brez hover-only interakcij (doseg se pokaže ob tapu).
- **`?debug=1`:** hitrost, neskončno zlato, dodaj sovražnika na pot, preskoči val, prikaz poti, dosegov in FPS.

### Grafika
- **Rezervna grafika (obvezna, iz kode):** teren (trava, skale, sneg) s Canvas gradienti in šumom, pot s robovi in
  kamenčki, smreke in skale kot okras, stolpi in sovražniki s potmi (preprosti obrazi). Igra mora biti brez slik
  popolnoma igralna in spodobna.
- **Kenney asseti (CC0; pravilo v `CLAUDE.md` → »Prompti«):**
  - **Tower Defense (top-down)** ([kenney.nl/assets/tower-defense-top-down](https://kenney.nl/assets/tower-defense-top-down))
    — ploščice terena in poti, morda stolpi in enote od zgoraj. **Neobvezno, zip še ni prenesen.** Kaj je v paketu,
    preveri v zipu, ne predpostavljaj; uporabi le, kar se ujema s slogom. Brez njega rezervna grafika ali AI slike.
  - **Impact Sounds**, **Interface Sounds**, **Music Jingles** (že v `D:/Git/Brainstorm/kenney/`) — zadetki, top,
    izbira in postavitev, zmaga/poraz/šef. Neobvezno: brez njih WebAudio sinteza.
  V repo le uporabljene datoteke (`games/prelaz/sounds/`, `games/prelaz/img/`), vir v `CREDITS.md`, zipov ne.
- **Grafika z AI (Codex; pravilo v `CLAUDE.md` → »Grafika z AI«):** `games/prelaz/art/` s podmapami: `prelaz/stolpi`
  (6 stolpov × 3 stopnje + 12 končnih vej, 1:1, 512 px, `spec.alpha: true`, WebP), `prelaz/sovrazniki` (12, 1:1,
  `alpha`), `prelaz/zemljevidi` (ozadja 8 zemljevidov 16:9 **brez poti** — pot riše igra po JSON — ali s potjo, če je
  usklajena s točkami; odloči in zapiši). Slog: »svetla risana ilustracija, pogled od zgoraj pod kotom, debele obrobe,
  mehko senčenje, alpski pastelni toni, prijazni smešni sovražniki iz megle in kamna, brez besedila«. Najprej skupina
  6–8 za preverjanje sloga. Nastavitev »Grafika: ilustracije / klasična« (lokalna). Naslovna slika igre v
  `games/hub/art/` (`art.config.js`). Če Codex ni na voljo: stanje v `art/STATUS.md`, nadaljuj z rezervo.

### Zvok
- WebAudio sinteza za vse, Kenney OGG kot nadgradnja. Glasba: preprosta zanka (harmonika/citre v sintezi, počasna med
  pripravo, hitrejša med valom, posebna pri šefu). Ločena drsnika glasba/efekti, utišanje.

### Meni in HUD
- Glavni meni: Kampanja (zemljevid), Dnevni zemljevid, Prosta igra, Gorska delavnica, Knjiga, Nastavitve, lestvica
  (`ui.leaderboard`). Konec zemljevida z `ui.results` (zvezdice, planike, odklepi).
- HUD: zlato, srca, val x/y, gumb Klic vala (z bonusom), sposobnosti z ohlajanjem, hitrost, pavza.

### Hub
- **Dosežki (vsaj 8, v `shared/achievements.js`):** `prvi-val` (končaj 1-1), `zelena-dolina` (končaj pokrajino 1),
  `skalna-stena` (končaj pokrajino 2), `kamniti-varuh` (premagaj šefa 1 brez izgube srca), `mrakulja` (premagaj
  Mrakuljo), `samo-lokostrelci` (zmagaj zemljevid samo z lokostrelci), `nestrpnez` (pokliči 10 valov prej v eni
  igri), `alpinist` (3 zvezdice na Alpinistu), `dnevni-3` (3 zvezdice na dnevnem zemljevidu).
- **XP:** 15 za odigran zemljevid, +25 za zmago, +15 za 3 zvezdice, +40 za dnevni zemljevid.
- **`hub.reportGame({ won, players: 1, score, daily })`** po vsakem zemljevidu (ne v peskovniku).
- `hub.reportEvent`: `prelaz:win`, `prelaz:stars`, `prelaz:kills`, `prelaz:waves`, `prelaz:boss`.
- **Naloge** v `games.json`: e »Zmagaj zemljevid Obrambe prelaza«, m »Premagaj 200 sovražnikov v Obrambi prelaza«,
  h »Na dnevnem zemljevidu dobi 3 zvezdice«, w »Zmagaj 8 zemljevidov ta teden«.

### Moduli (predlog)
`balance.js`, `towers.js`, `enemies.js`, `path.js` (zlepek, razdalja, razcepi), `sim.js`, `waves.js`, `map.js`
(nalaganje + validator), `mapgen.js` (generator poti), `daily.js` (pravila dneva), `score.js`, `autopilot.js`,
`cloud.js` (napredek online), `workshop.js`, `render.js` + `render/` (teren, enote, delci, preslikava portret),
`art.js`, `input.js`, `audio.js`, `ui-game.js`, `game.js`.

### Testi (`tests/prelaz.js`, vključi v `tests/tests.js`)
- Determinizem: isti seed + ukazi → isti `hash` po 5000 korakih.
- Gibanje po poti in razcepi; izbira cilja (prvi/zadnji/najmočnejši/najbližji); oklep in odpornosti; statusi in
  njihovo seštevanje; leteči (top ga ne zadene); nevidni duh; blokada planincev in kozorog; plazovec razpade; šefa.
- Prodaja (70 % / 100 % v istem valu), veje se zaklenejo, klic vala prej (bonus), sposobnosti.
- Validator vseh JSON zemljevidov; generator poti (200 seedov: brez križanja, min. dolžina, mesta niso na poti);
  avtopilot zmaga vse zemljevide na Pohodu in ≥ 95 % dnevnih (200 seedov, vsa pravila dneva).
- Točke in zvezdice; združevanje napredka (lokalno + oblak, planike se ne podvojijo, delavnica se ponastavi pravilno).

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija za to igro: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja (tudi »Grafika z AI« in »Prompti« → Kenney).
2. `shared/README.md` — API (`hub`, `room`, `ui`) s primeri.
3. `games/reakcija/` — referenčna igra; `games/gneca/` (simulacija s fiksnim korakom, nivoji v JSON, avtopilot,
   dnevni generator); če obstaja, `games/alu-obramba/` (obramba, `step`/`hash`, portretna preslikava — uporabi
   preizkušene vzorce, ne kopiraj igre); `games/skoki/cloud.js` in `shared/progress.js` (napredek online);
   `games/arkana/art/` (AI grafika z rezervo).

### Tehnično
- Igra v `games/prelaz/`, **brez build koraka**, ES moduli, relativne poti, besedila v slovenščini.
- `<body class="mg">`, `<link rel="stylesheet" href="../../shared/ui.css">` in `../../shared/cosmetics.css`, svoj CSS le za posebnosti igre.
- `import { hub, ui } from '../../shared/hub.js'`; `await hub.init({ gameId: 'prelaz' })`; `ui.header({ title })`.
- Uporabi `shared/` za profil, XP (`hub.awardXp`), dosežke (`hub.unlock`), lestvice (`hub.submitScore`,
  `ui.leaderboard`), dnevni seed (`hub.dailySeed`, `hub.rng`), konec igre (`ui.results`), `ui.toast`, `ui.modal`, `ui.countdown`.
- **Po vsaki odigrani igri pokliči `hub.reportGame({ won, players, score, daily })`**. Posebne dosežke za naloge
  sporoči s `hub.reportEvent('prelaz:<ime>', vrednost)`; igra v `games.json` doda svoje predloge nalog (`quests`).
- Lastne tabele niso potrebne (napredek gre v `game_saves`). Če jih vseeno potrebuješ: `supabase/games/prelaz.sql`
  (idempotentno, RLS, predpona `prelaz_`), migracija prek Supabase MCP in `get_advisors`; sicer zapiši v `PROGRESS.md`.
- Čisto logiko daj v ločene module brez DOM-a in dodaj teste v `tests/tests.js`.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni (tudi vsi obstoječi testi).
4. Ročno odigraj vsaj 1-1, 1-3 (razcep), 1-4 (šef), 2-3 (dva vhoda) in 2-4, tudi poraz, prodajo, veje, klic vala in
   obe sposobnosti; dnevni zemljevid in prosto igro z generirano potjo; `?debug=1`, `?demo=1`, `?offline=1`;
   napredek preživi osvežitev.
5. Izgled na **telefonu (375×812 portret in 812×375 ležeče)** in **namizju**: posnemi zaslone, sam jih preglej in
   popravi, kar je neurejeno. Izmeri FPS pri 16 stolpih in 80 sovražnikih (cilj 60 namizje, ≥ 40 telefon).
6. V `games.json` dodaj vnos `prelaz` kot **`live`** (opis, oznake, naloge; preveri, da test sheme uspe).
7. Posodobi `PROGRESS.md`, napiši `games/prelaz/README.md` (kontrole, stolpi, sovražniki, format zemljevida, kako
   dodati zemljevid, stolp ali sovražnika, `balance.js`, avtopilot), dodaj igro v korenski `README.md`, vire v
   `CREDITS.md` in **stanje prompta**: vrstica na vrhu → ✅ s commitom, vrstica v `prompts/README.md` (in seznam
   »Kaj lahko poženem zdaj«: 88 ven, 89 noter), oznaka pri točki 82 v `PREDLOGI-IGER.md`.
8. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

### Na koncu: posodobi naslednji prompt
V `prompts/89-prelaz-dvoboj.md` dopiši razdelek **»Spoznanja iz 1. dela«**: dejanska imena modulov in funkcij, format
zemljevida in ukazov, izmerjena zmogljivost, uglašene številke, kaj ni bilo narejeno (to gre v 89 kot prva naloga).

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati, kaj (če kaj) moram narediti v Supabaseu, katere
AI slike so narejene in katere manjkajo, kaj ni bilo preverjeno.
