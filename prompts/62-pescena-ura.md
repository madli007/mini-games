# Prompt za AI agenta: Peščena ura — kinematografski platformer v peščeni trdnjavi (nova igra, 1. del)

> **Stanje:** ⬜ čaka — predpogoj 01 ✅ (56 ✅ priporočen: posnetek vnosov, bot, napredek online); naslednja dela:
> prompta 63 in 64

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/62-pescena-ura.md in ga v celoti izvedi.«**
>
> Ozadje: točka 75 v `PREDLOGI-IGER.md`. Vnos `pescena-ura` v `games.json` je zdaj `soon`.
> **Navdih je igralni občutek DOS klasike Prince of Persia (1989)** in žanra »kinematografskih platformerjev«:
> lik ima **težo in vztrajnost**, vsak gib je animacija, ki se izpelje do konca, zaslon se preklaplja (brez drsenja),
> pasti so smrtne, dvoboji z mečem so počasni in taktični, **čez vse pa teče ura**. Ta občutek (tempo, »trdi«
> skoki, previden korak do roba, oprijem roba, padci, ki bolijo) naj bo **čim bližje originalu**.
> **Ime, junak, liki, zgodba, svet, nivoji, grafika, glasba, HUD in napisi pa so naši**: ne posnemaj imena, likov
> (princ, princesa, vezir, senca, miška), orientalskega okolja, postavitve nivojev, sprite-ov, palete, melodij ali
> prikaza zdravja (trikotniki) originala. Nobenega nivoja ne preriši po originalu.

---

## Igra

- **Ime:** Peščena ura
- **id / mapa:** `pescena-ura` → `games/pescena-ura/`
- **Kratek opis:** »Trdnjava se polni s peskom. Teci, skači, visi z robov in se bori z glinastimi stražarji — preden ura izteče.«
- **Način:** `single` · **Igralci:** 1 · **Oznake:** `platformer`, `retro`, `speedrun`
- **Rezultat:** **preostali čas** ure ob koncu poti (več je bolje, `desc`, enota `s`). Lestvice posameznih nivojev:
  čas nivoja (`asc`, `ms`).

### Zgodba in svet (naše)
- Mesto **Sipe** živi ob robu puščave pod veliko **Peščeno uro** na vrhu trdnjave **Zrnograd**: dokler pesek teče
  enakomerno, sipine ostanejo za obzidjem. Urar **Mojster Prah** (izmišljen; visok, zavit v plašč iz peska, maska iz
  stekla) je uro **obrnil in razbil zaporo** — pesek zdaj teče vse hitreje in čez slabo uro bo mesto zasuto.
- Junakinja **Ila**, vajenka v urarski delavnici (izmišljena; prepoznavna silhueta: kratka tunika, ruta, usnjen pas z
  orodjem, bosa), se zbudi v **ječi pod trdnjavo**, kamor jo je Mojster Prah zaprl, in se mora prebiti do vrha in
  ustaviti uro. V 1. delu pride do **Stolpa ure** (nivo 4); vrh in Mojster Prah sta v 2. delu (prompt 63).
- Nasprotniki niso ljudje: **glinasti stražarji** (golemi iz žgane gline s pečatom na čelu), ki jih Mojster Prah
  oživlja s peskom. Ob porazu razpadejo v prah (brez krvi). Ila meč najde na 1. nivoju (do takrat se boju izogiba).
- Med nivoji kratek napis v slogu starih iger (»NIVO 2 — CISTERNE · OSTALO 38:12«) in po potrebi 2–3 vrstice zgodbe
  na črni podlagi (preskočljivo).

### Ura (jedro igre)
- Celotna pot ima **en časovni proračun** (`balance.js`): v 1. delu **25 min za nivoje 1–4** (2. del ga razširi).
  Ura teče ves čas igranja nivoja (tudi med dvobojem), stoji le v premoru, med napisi in v meniju.
- **Smrt nima življenj**: Ila se pojavi na **začetku nivoja** (ali pri kontrolni točki, glej spodaj), ura teče naprej.
  Vsaka napaka torej stane čas. Ob izteku ure: kratka sekvenca (pesek zasuje zaslon), konec igre.
- **Shranjevanje** (kot original): ob začetku vsakega nivoja se samodejno shrani **nivo + preostali čas + največje
  zdravje**. »Nadaljuj« naloži to stanje. Shranjena pot **ne gre na glavno lestvico**, če je bila naložena po
  izhodu iz igre več kot enkrat (zapiši pravilo in ga pokaži v UI-ju: »Pot brez prekinitev« vs. »Pot s shranjevanjem«).
- HUD: velika **peščena ura** (naš simbol) v kotu, ki se prazni, in čas mm:ss; v zadnjih 2 minutah utripa rdeče
  in tiho tiktaka.

### Gibanje (»kinematografsko«, avtomat stanj)
Lik je **avtomat stanj**; vsako stanje ima animacijo s fiksno dolžino v korakih in **okna, v katerih je vnos sprejet**
(npr. obrat je mogoč šele na koncu koraka, ne sredi skoka). Vrednosti v `balance.js`, vse merjeno v ploščicah.
- **Stoja, obrat** (krajša animacija), **začetek teka → tek → ustavljanje** (zdrs nekaj korakov; ob obratu med tekom
  »obratni zdrs«).
- **Previden korak** (Shift + ←/→): en kratek korak; če bi naslednji korak šel čez rob, se Ila **ustavi na robu**
  (prvi pritisk), drugi pritisk jo prestavi čisto na rob. Tako se pride natančno do roba.
- **Skok z mesta** (↑ + smer v stoji): kratek, ~2 ploščici daleč. **Skok z zaletom** (↑ med tekom): ~4 ploščice,
  odriv šele na naslednji »nogi« teka (kot v originalu: nekaj sličic zamika, ki se ga igralec nauči).
- **Skok navzgor** (↑ v stoji): pod robom zgornjega nadstropja → **oprijem roba**; sicer skok v prazno (in pristanek).
- **Oprijem roba**: med padcem ali skokom se Ila samodejno oprime roba, če drži **Shift** (ali ↑, nastavljivo:
  »samodejni oprijem« za telefon). **Visenje** → ↑ **plezanje** gor (dolga animacija), ↓ / spust Shift = spust.
- **Spust z roba** (↓ ob robu, obrnjena stran): Ila se obrne, spusti in visi na robu (varen spust za eno nadstropje).
- **Počep** (↓) in **počasen premik v počepu** (pod nizkimi oviram ni treba — ni jih; počep služi za izogib rezilom
  na višini glave in za pobiranje predmetov). **Pitje/pobiranje**: ↓ pred predmetom.
- **Padec**: 1 nadstropje = brez škode (pristanek v počep), 2 nadstropji = −1 zdravje in daljši pristanek,
  3 ali več = smrt. Padec na bodice = smrt.
- **Trki z zidom**: tek v zid → odboj in kratka omama; skok v zid → odboj in padec.
- Vsako stanje in prehod naj bo v tabeli (`states.js`): ime, trajanje, okna vnosa, premik po sličicah, hitbox,
  naslednje stanje. To je **specifikacija igre** — zapiši jo pregledno, ker iz nje bereta tudi bot in urejevalnik.

### Zdravje in napitki
- Zdravje: **3 enote** na začetku (prikaz: naše **kapljice vode** v HUD-u), največ 10.
- **Moder vrč** (+1 zdravje, do maksimuma), **velik zlat vrč** (+1 maksimum in polno zdravje; enkrat na nivo največ),
  **moten vrč** (−1 zdravje — past za nepozorne; razločen po barvi in mehurčkih). Pitje je animacija (~1 s), med
  katero si ranljiv. Barve in oblike so naše (ne rdeča/modra stekleničk originala).

### Pasti in elementi nivoja (podatki v `tiles.js`)
| Element | Vedenje |
|---|---|
| **Tla / zid / steber** | osnovne ploščice (steber je ozadje, za izris globine) |
| **Rahla tla** | ko stopiš nanje, se zatresejo (~0,5 s) in padejo; padejo tudi, če nanje pade nekaj od zgoraj; padajoča ploščica rani (−1) |
| **Bodice** | skrite v tleh, izstrelijo se, ko si blizu; **tek ali skok** čez = smrt, **previden korak** = varno (kot v žanru); po nekaj s se skrijejo |
| **Rezila** (kremenčeva čeljust v steni) | periodično se zapirajo (vzorec in zamik na ploščici); zadetek = smrt; vidno odpiranje opozarja |
| **Stikalo v tleh** (dvig / spust) | odpre ali zapre vrata (povezava v podatkih nivoja); vrata se po času zapirajo (tik-tak) |
| **Vrata** (rešetka) | odpirajo/zapirajo se postopno; pod zapirajočimi lahko še zdrsneš; zapiranje na tebi = smrt |
| **Izhodna vrata** | odpre jih posebno stikalo nivoja ali ključ; vstop = konec nivoja |
| **Peščeni slap** (naše) | curek peska s stropa: pri prehodu skozi te upočasni (tek → hoja), meč v njem ne deluje |
| **Sipka tla** (naše) | počasi se pogrezajo, ko stojiš na njih (2 s), nato padejo kot rahla tla |
| **Bakla, okno, napis** | dekoracija (bakle oživijo z utripanjem; okno kaže sipine zunaj) |
| **Kontrolna točka** (naš: **ura na steni**) | največ ena na nivo, aktivira se ob dotiku; smrt po njej te vrne nanjo |

Vse je **determinično** (periode in zamiki iz podatkov nivoja), brez naključja razen v AI stražarjev (iz seeda nivoja).

### Dvoboji z mečem
- Ko je stražar blizu in ima Ila meč, gre samodejno v **bojno držo** (Shift/meč jo tudi izvleče, ↓ ga pospravi).
  V drži: **← / →** korak nazaj/naprej, **meč (Shift)** = udarec, **↑** = parada. Brez skakanja v drži.
- **Parada v oknu** (nekaj sličic pred zadetkom) odbije udarec in odpre kratko okno za protinapad (»ripost«).
  Udarec, ki zadene, vzame −1 zdravje. Med udarcem si ranljiv; zamah traja dlje kot parada → igra je ritem
  »paraj–udari«, ne divje klikanje.
- **Stražarji (1. del):** **Vajenec** (2 zdravja, počasen, redko parira), **Stražar** (3, parira ~40 %, udari v
  serijah), **Kapitan** (4–5, finta: zamah, ki ga prekine; nivo 4). AI je **avtomat z istimi stanji kot Ila**
  (enaka tabela premikov), odločitve iz `hub.rng(seed nivoja)` + stanje boja — deterministično za posnetke.
- **Brez meča** (začetek 1. nivoja) Ila ne more v bojno držo; stražar ob prvem nivoju je za rešetko ali ga obideš.
- **Robovi in pasti v boju:** stražarja lahko potisneš v prepad ali na rezila (in on tebe). Stražar ne gre čez
  rob zaslona, razen kjer to dovoli nivo (zapiši pravilo).

### Štirje nivoji (1. del)
Vsak nivo je **mreža zaslonov** (vsak zaslon **10 ploščic × 3 nadstropja**, povezave levo/desno/gor/dol) in traja
**3–6 min** pri dobri igri (prvič več). Opis kot podatki (`levels/01-jeca.js` …). Nivoje **načrtuj sam** (ne po
originalu): vsak naj ima jasno zamisel in vsaj eno »aha« mesto.
1. **Ječa** (~10 zaslonov) — uvod brez besedila (ali minimalni napisi na steni: »SHIFT = PREVIDNO«), rahla tla,
   prvi skoki z zaletom, oprijem roba, **meč v celici na koncu slepe ulice**, prvi Vajenec, izhod na stikalo.
2. **Cisterne** (~14) — vlažne obokane dvorane (modrikasta paleta), **vrata in stikala** (tek proti zapirajočim se
   vratom), bodice, dva Stražarja, peščeni slap, izbirna stranska pot do zlatega vrča.
3. **Skladišča peska** (~14) — sipka in rahla tla, rezila v ozkih hodnikih, navpični del (spust po nadstropjih),
   **past z verižno reakcijo** (padajoča tla odprejo pot spodaj), tri stražarji.
4. **Stolp ure** (~16) — **navpično** gor (plezanje, skoki navzgor, oprijemi), časovno stikalo z dolgim tekom čez
   več zaslonov, mehanizmi ure v ozadju (zobniki), **Kapitan** pred izhodom. Konec: Ila vidi vrh trdnjave in Mojstra
   Praha, ki obrne uro še hitreje (napovednik 2. dela).

### Načini
- **Pot:** nivoji 1–4 z uro. Lestvica `pot` (preostali čas; ločeno »brez prekinitev«). Vsak končan nivo zapiše
  **čas nivoja** v lestvico nivoja (`asc`), če je bil odigran v Poti.
- **Vadba:** izbereš odklenjen nivo, **brez ure** (ali z uro samo za ta nivo), neobvezno nesmrtnost in »zdravje
  polno«. Brez lestvic in kovancev.
- **Ghost:** v vadbi in Poti se lahko prikaže **tvoj najboljši tek nivoja** kot prosojna silhueta (iz posnetka
  vnosov). Ghosti prijateljev, dnevni stolp in šef so v 2. delu.
- **Napredek online** (pravilo v `CLAUDE.md`): shranjena pot (nivo, preostali čas, maksimum zdravja), odklenjeni
  nivoji, najboljši čas nivoja, posnetki najboljših tekov po nivoju → `shared/progress.js` (`cloudSync`, vzorec
  `games/svetisce/cloud.js`). Lokalno samo zvok, kontrole, postavitev gumbov, »samodejni oprijem«.

### Tehnika
- **Logika ločena od izrisa.** `sim.js`: `simInit({ level, clockMs, health, maxHealth, seed, god }) → s`,
  `simStep(s, maska)` (fiksen korak **60 Hz**; maska: LEFT, RIGHT, UP, DOWN, SHIFT), `s.events` (korak, skok,
  pristanek, oprijem, padec, škoda, smrt, past, stikalo, vrata, udarec, parada, poraz stražarja, pitje, konec
  nivoja) za zvok in statistiko, `s.phase` (`play/dead/exit/timeout`). Brez DOM-a in `Math.random` → testi v Node.
  Izris v `draw.js` stanje samo bere.
- **Fizika ni fizika:** premiki so **tabelirani po sličicah animacije** (kot v žanru), trki z mrežo ploščic
  (rob, zid, tla), celoštevilsko. Gravitacija pri padcu je tabela hitrosti.
- **Format nivoja** (zapiši v README; urejevalnik iz prompta 64 bo pisal isti format):
  `{ id, name, theme, screens: { [id]: { tiles: [30 kod], links: { l, r, u, d }, objects: [...] } }, start: { screen,
  col, floor, dir }, guards: [...], links: [{ plate, gate }], checkpoint, exit, parTime }`. Validator
  `validateLevel(L)` → seznam napak (povezave obojestranske, stikala vežejo obstoječa vrata, start in izhod obstajata …).
- **Posnetek vnosov** (RLE po korakih, vzorec `games/svetisce/replay.js`): tek je določen z nivojem, seedom in vnosi;
  ghost se predvaja iz posnetka. `?replay=<koda>` predvaja posnetek. Test: posnetek → enak rezultat.
- **Rešitve nivojev** (`solutions/01-jeca.js` …): za vsak nivo napiši **skriptno rešitev** v preprostem makro jeziku
  (npr. `run 3, step, step, jump-run, hang, climb, fight, …`), ki se prevede v vnose. Testi jo poženejo v simulaciji:
  dokaz, da je nivo rešljiv, in meritev **par časa** (nivo mora biti končljiv pri ~70 % časovnega proračuna, da je
  prostor za napake — kalibriraj in zapiši). Ta makro jezik uporabljata tudi `?demo=1` in prompt 64.
- **Izris (»rotoskop«):** Canvas 2D, polje **320×200** (10 ploščic × 32 px; 3 nadstropja × 63 px + HUD), celoštevilsko
  povečano, `image-rendering: pixelated` za ozadje; **liki pa niso sprite-i**: Ila in stražarji so **skeleti s
  pozami** (ključne poze na sličico animacije, interpolacija), narisani kot polnjene oblike udov (trup, glava,
  roke, noge, ruta/tunika kot mehka oblika, ki zaostaja) z robom → gladka, »rotoskopska« animacija brez sprite
  listov. Poze so podatki (`poses.js`), urejevalnik poz na `?debug=1` (drsniki kotov) je zelo priporočen.
- **Paleta:** omejena (16–24 barv), tople barve kamna in bakel, globoke sence; vsak nivo ima svojo temo (ječa
  oker/rjava, cisterne modro-siva, skladišča peščeno rumena, stolp bakreno rdeča). Bakle mečejo utripajočo svetlobo
  (preprost radialni gradient, brez dragih učinkov). Preklop zaslona je takojšen (kot v žanru), neobvezno 1 sličica
  zatemnitve.
- **Zvok:** WebAudio, sintetiziran (ne SID — bližje PC speakerju / zgodnji AdLib zvočni kartici, a lastne melodije):
  naslovna tema, kratka fanfara ob najdenem meču, tema dvoboja, konec nivoja, iztekanje ure (tiktak, pospešuje),
  zvoki koraka (na pesku/kamnu), skoka, oprijema, padca (»tresk«), rahlih tal, bodic, rezil, vrat (verige), pitja,
  meča (udarec, parada, zadetek). **Ne posnemaj melodij nobene obstoječe igre.** Gumb za utišanje (lokalno).
- **Kontrole:** puščice + **Shift** (previdno / oprijem / meč), tudi WASD + Space kot Shift; **P/Esc** premor,
  **Ctrl+R** ponovi nivo (stane čas, potrditev). **Telefon:** plošček levo (4 smeri, velik), desno **AKCIJA**
  (= Shift) in **SKOK** (= ↑), min. 64 px, `touch-action: none`; nastavitev »samodejni oprijem«. Pokrajinsko je na
  telefonu priporočeno, portret (375×812) mora delovati. Neobvezno: igralni plošček (Gamepad API).
- **Zmogljivost:** brez alokacij v zanki, 60 fps na srednjem telefonu; skrit zavihek = premor (ura stoji).
- **Stran `?debug=1`:** izbira nivoja in zaslona, teleport s klikom, hitrost ×0,25/×1/×2, nesmrtnost, hitboxi,
  ime stanja in sličice nad Ilo, mreža ploščic, AI stanje stražarja, urejevalnik poz, seme.

### Poštenost (testirano)
- Vsak nivo reši skriptna rešitev (brez nesmrtnosti) v ≤ 70 % proračuna nivoja; vsi štirje skupaj v ≤ 70 % od 25 min.
- **Ni slepih smrti:** past, ki ubije, je vidna na istem zaslonu ali najava (zvok, prah s stropa, tresenje) traja
  vsaj 0,4 s. Pred skokom v neznano spodnje nadstropje vedno obstaja način, da pogledaš (spust z roba).
- Ni stanja »zaklenjen za vedno« (npr. vrata zaprta, stikalo nedosegljivo) — validator to preveri z iskanjem po
  grafu (stanja vrat × položaji), kolikor je izvedljivo; sicer test s skriptnimi rešitvami in ročna preverba.
- AI stražarjev je pošten: ne udari med lastno animacijo parade, ne zadene čez zid, okna parade so enaka za oba.

### Postavitev zaslona
- **Telefon (portret 375×812):** polje čez celo širino zgoraj, pod njim HUD (ura, zdravje, nivo), spodaj plošček in
  gumba. **Pokrajinsko:** polje čez višino, kontrole ob straneh.
- **Namizje:** polje na sredini v največjem celoštevilskem merilu, HUD pod njim.
- Meni v slogu igre (peščena ura se obrača): Nova pot, Nadaljuj (nivo, preostali čas), Vadba, Lestvica
  (`ui.leaderboard`; zavihki pot / po nivoju), Kontrole (animirana razlaga gibov), Nastavitve. Konec poti z
  `ui.results` (preostali čas, smrti, poraženi stražarji, popiti vrči, čas po nivojih).

### Hub
- **Dosežki (vsaj 8):** `meč` (najdi meč), `rob` (oprijem roba po skoku z zaletom), `brez-prask` (nivo brez izgube
  zdravja), `mojster-parade` (5 parad zapored v enem dvoboju), `cisterne` (končaj nivo 2), `stolp` (končaj nivo 4),
  `pescena-zrna` (nivoje 1–4 končaj z več kot 10 min ure), `zejna` (nivoje 1–4 brez enega vrča). Imena in pogoje lahko
  izboljšaš, zapiši jih v README igre. Ključi brez šumnikov (`mec`).
- **XP (`hub.awardXp`):** 10 za začeto pot, +15 za vsak končan nivo, +30 za konec 4. nivoja.
- **`hub.reportGame({ won, players: 1, score, daily: false })`** ob koncu poti (izteku ure, koncu 4. nivoja ali
  izhodu v meni po vsaj enem končanem nivoju); `won` = končan vsaj en nivo; `score` = preostali čas v s (ali 0).
- `hub.reportEvent`: `pescena-ura:level` (končan nivo), `pescena-ura:guard` (poražen stražar), `pescena-ura:parry`,
  `pescena-ura:clean` (nivo brez škode), `pescena-ura:time` (preostali čas ob koncu 4. nivoja).
- **Naloge** v `games.json`: e »Odigraj Peščeno uro«, m »Porazi 3 glinaste stražarje«, h »Končaj nivo brez izgube
  zdravja«, w »Končaj 6 nivojev Peščene ure ta teden«.

### Kenney asseti
**Kenney: ne**, ker so liki risani iz skeletnih poz v kodi (to je bistvo »rotoskop« sloga) in nobeden od paketov nima
kinematografskega platformerja v tem slogu. **Neobvezno:** zvoki menija iz
[Interface Sounds](https://kenney.nl/assets/interface-sounds) in koraki iz
[Impact Sounds](https://kenney.nl/assets/impact-sounds) (udarci meča, padci) — oba zipa sta že v
`D:/Git/Brainstorm/kenney/`; brez njiju sintetizirani zvoki. Novih zipov ni treba prenesti.

### Moduli (predlog)
`balance.js` (ura, zdravje, škoda padcev, trajanja), `states.js` (tabela stanj in prehodov), `player.js`,
`guard-ai.js`, `combat.js`, `tiles.js` (vedenje ploščic in pasti), `level.js` (format, nalaganje, `validateLevel`),
`levels/01-jeca.js`–`04-stolp.js`, `solutions/*.js` + `macro.js` (makro jezik → vnosi), `sim.js`, `replay.js`,
`ghost.js`, `poses.js`, `skeleton.js` (interpolacija in izris udov), `draw.js`, `hud.js`, `audio.js`, `input.js`
(tipke, dotik, maska), `cloud.js`, `ui-game.js` (meni, napisi, konec), `game.js` (vstop).

### Testi (`tests/pescena-ura.js`, vključi v `tests/tests.js`)
- Determinizem: isti nivo + seme + vnosi → isti hash stanja (vsak nivo, cela pot).
- Gibanje: dolžina skoka z mesta in z zaletom, oprijem roba (s Shift in brez), plezanje, spust, previden korak se
  ustavi na robu, padci (1 / 2 / 3 nadstropja), odboj od zida, okna vnosa (obrat sredi skoka ni mogoč).
- Pasti: rahla tla (tresenje, padec, škoda spodaj), bodice (tek = smrt, previden korak = varno), rezila (vzorec),
  stikala in vrata (časovno zapiranje, smrt pod vrati), sipka tla, peščeni slap, kontrolna točka.
- Boj: parada v oknu odbije, izven okna ne; ripost; škoda; potisk čez rob; AI determinističen s seedom.
- Ura: teče med igro in ne v premoru; smrt vrne na začetek/kontrolno točko z istim časom; shranjevanje ob začetku
  nivoja; iztek ure = konec.
- `validateLevel` za vse nivoje (tudi namerno pokvarjen nivo → pričakovane napake).
- **Skriptne rešitve** končajo vse 4 nivoje (brez nesmrtnosti) in časi so pod mejo; par časi zapisani.
- Posnetek: snemanje → predvajanje da enak rezultat; ghost sledi istemu teku.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija za to igro: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja.
2. `shared/README.md` — API (`hub`, `room`, `ui`) s primeri; `shared/progress.js`.
3. `games/svetisce/` in njen `README.md` — posnetek vnosov, bot, retro meni, napredek online (najbližji vzor);
   `games/kolo/`, `games/patrulja/` in `shared/retro/`, če že obstajajo (pisava, CRT, zvok — uporabi, kar paše).
4. `games/reakcija/` — referenčna igra; `games/krogla/` ali `games/motorist/` — ghost (vzorec `ghost.js`).

### Tehnično
- Igra v `games/pescena-ura/`, **brez build koraka**, ES moduli, relativne poti, besedila v slovenščini.
- `<body class="mg">`, `<link rel="stylesheet" href="../../shared/ui.css">` in `../../shared/cosmetics.css`, svoj CSS le za posebnosti igre.
- `import { hub, ui } from '../../shared/hub.js'`; `await hub.init({ gameId: 'pescena-ura' })`; `ui.header({ title })`.
- Uporabi `shared/` za profil, XP (`hub.awardXp`), dosežke (`hub.unlock`), lestvice (`hub.submitScore`,
  `ui.leaderboard`), seed (`hub.rng`), konec igre (`ui.results`), `ui.toast`, `ui.modal`, `ui.countdown`.
- **Po vsaki odigrani igri pokliči `hub.reportGame({ won, players, score, daily })`** (kovanci, niz dni, dnevne
  naloge). Posebne dosežke za naloge sporoči s `hub.reportEvent('pescena-ura:<ime>', vrednost)`; igra v `games.json`
  doda svoje predloge nalog (`quests`). Igralce prikazuj z `ui.who(p)` / `ui.avatar(p)`.
- Lastne tabele v tem delu niso potrebne (napredek in posnetki v `game_saves`, lestvice prek huba). Če jih vseeno
  rabiš: `supabase/games/pescena-ura.sql` (idempotentno, RLS vklopljen, predpona `pescena_`). Če imaš Supabase MCP
  orodja, ga poženi kot migracijo in preveri `get_advisors` (security + performance); sicer napiši v `PROGRESS.md`,
  kaj mora uporabnik pognati.
- Čisto logiko daj v ločene module brez DOM-a in dodaj teste v `tests/tests.js`.
- Telefon (portret 375 px in pokrajinsko) in namizje.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri in na dashboardu (ter v igrah, katerih skupne module si premaknil, če si jih).
3. `node tests/run-node.mjs` in `tests.html` uspešni (tudi vsi obstoječi testi).
4. Ročno odigraj vsaj 1. nivo do konca (brez debug načina) in preveri, da se gibi **čutijo** kot v žanru (teža,
   previden korak, skok z zaletom, oprijem) — zapiši, kaj si po igranju popravil v `balance.js`/`states.js`.
   Z `?debug=1` in `?demo=1` preveri vse 4 nivoje, vse pasti in vse tri stražarje, iztek ure, Nadaljuj, vadbo z
   ghostom; preveri `?offline=1` in `?replay=`.
5. Izgled na **telefonu (375×812 portret in 812×375 pokrajinsko)** in **namizju**: posnemi zaslone, sam jih
   preglej in popravi, kar je neurejeno. Preveri, da so kontrole dosegljive s palci in da prsti ne zakrivajo polja.
6. V `games.json` spremeni vnos `pescena-ura` iz `soon` v **`live`** (opis, oznake, `scoreOrder`, `scoreUnit`, naloge;
   preveri, da test sheme uspe).
7. Posodobi `PROGRESS.md`, napiši `games/pescena-ura/README.md` (kontrole, tabela stanj, ura in shranjevanje, pasti,
   boj, format nivoja, makro jezik rešitev, posnetek in ghost, `balance.js`), posodobi korenski `README.md` in
   **stanje prompta**: vrstica na vrhu → ✅ s commitom, vrstica v `prompts/README.md` (in seznam »Kaj lahko poženem
   zdaj«: odstrani 62, dodaj 63 in 64), oznaka pri točki 75 v `PREDLOGI-IGER.md`.
8. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

### Na koncu: posodobi naslednja prompta
**`prompts/63-pescena-ura-vrh.md`** in **`prompts/64-pescena-ura-urejevalnik.md`** sta že napisana. Dopolni ju s
spoznanji iz tega dela (razdelek »Spoznanja iz 1. dela« na vrhu): dejanska imena modulov in funkcij, format nivoja in
validator, tabela stanj, maska vnosov, makro jezik rešitev, format posnetka in ghosta, par časi in proračun ure, kaj ni
bilo narejeno ali je bilo spremenjeno. Popravi stolpec »Predpogoj« v kazalu (62 ✅).

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati, kaj (če kaj) moram narediti v Supabaseu,
kaj ni bilo preverjeno in kaj si dopolnil v promptih 63 in 64.
