# Prompt za AI agenta: Arkana 1/6 — motor pravil, prvi komplet, prednastavljeni decki, trening proti botu (nova igra)

> **Stanje:** ✅ narejeno (`9f9a58e`, 12. 12. 2026) — matrika simulacije v `games/arkana/README.md`, »Ni bilo preverjeno« v `PROGRESS.md`; naslednji del: prompt 73

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/72-arkana.md in ga v celoti izvedi.«**
>
> Ozadje: točka 77 v `PREDLOGI-IGER.md`. Vnos `arkana` v `games.json` je zdaj `soon`.
> **Arkana je zbirateljska igra s kartami v duhu žanra, ki ga je populariziral Yu-Gi-Oh:** dvoboj dveh igralcev z
> **bitji** (napad/obramba, položaj napad ali obramba, karta lahko leži obrnjena), **uroki** in **zankami** (odziv v
> nasprotnikovi potezi), daritev šibkejših bitij za priklic močnejših, življenjske točke. Te mehanike so splošne za žanr.
> **Vse ostalo je naše:** imena, karte, liki, ilustracije, okvir, barve, izrazi in pravila v podrobnostih. Nobene karte,
> imena, lika, okvirja, simbola, izraza (npr. »Duel Monsters«, »Life Points«, »Tribute«, »Graveyard«) ali ilustracije iz
> Yu-Gi-Oh in nobenega posnemanja njihovega videza (rumen/oranžen/zelen/magenta okvir, oblika polja zvezdic ipd.).
> Svet kart je **slovenska mitologija in pravljice, pomešane s fantazijo** (vile, škrati, povodni mož, kurenti, zmaji,
> vedomci, Kresnik, Mora, Zlatorog, Lintvern …) — enako kot Kazino in Kresnik v tem repoju.
>
> Arkana je razdeljena na 6 delov:
> - **72 (ta)** — motor pravil (čisti JS), učinki kart kot JSON, 1. komplet (~90 kart), proceduralne ilustracije in okvir,
>   6 prednastavljenih deckov, trening proti botu (3 težavnosti), deckbuilder (peskovnik), napredek online.
> - **73** — strežnik: valuta iskre ✦, zbirka, paketki, odpiranje z redkostmi in holo učinki, album, prah.
> - **74** — kampanja (zemljevid, ~20 botov z osebnostjo, šefi, nagrade).
> - **75** — dvoboj 1v1 online (commit-reveal, preverjen deck) + paketni turnir (sealed).
> - **76** — menjava med igralci in tržnica.
> - **77** — 2v2 ekipno, uganka dneva, 2. komplet, kozmetika v trgovini huba.
>
> V tem delu **ni** valute, paketkov, zbirke, redkosti kot vizualnih učinkov (le oznaka redkosti na karti), kampanje ali
> online dvoboja. Motor pa naj bo že zdaj pripravljen nanje (glej »Odprtost«).

---

## Igra

- **Ime:** Arkana
- **id / mapa:** `arkana` → `games/arkana/`
- **Kratek opis (kartica):** »Zbirateljska igra s kartami: prikliči bitja iz slovenskih pravljic, nastavi zanke in
  premagaj nasprotnika v dvoboju.« (do 160 znakov)
- **Način:** `turn` · **igralcev:** 1–2 (v tem delu le solo proti botu) · **oznake:** `karte`, `strategija`, `zbiranje`
- **Ikona:** 🃏 (ali lastna), barva po izbiri (ne rumena/oranžna Yu-Gi-Oh).

### Pravila (predlog — številke uglasi s simulacijo in zapiši v `games/arkana/README.md` kot »Pravila Arkane«)
- **Vitalnost** 4000 na igralca (krajši dvoboji, ~8–12 minut). Zmaga: nasprotnikova vitalnost na 0 ali nasprotnik mora
  vleči iz praznega decka. Predaja kadarkoli.
- **Deck** 30–40 kart, največ 3 izvodi iste karte (karte z oznako *Edinstvena* največ 1). Začetna roka 5, **enkratni
  mulligan** (zamenjaj poljubne karte, premešaj, vleci enako število). Prvi igralec v 1. potezi ne vleče in ne napada.
- **Polje:** 5 rež za bitja, 4 reže za uroke/zanke, kup **Pozaba** (odvržene/uničene karte, javen), **Izgnanstvo**
  (karte, ki so odstranjene iz igre), deck. Največ 8 kart v roki ob koncu poteze (odvečne v Pozabo).
- **Faze poteze:** Zora (vlek, sprožilci »na začetku poteze«) → Glavna (priklic, uroki, nastavljanje zank, menjava
  položaja) → Boj → Mrak (sprožilci »ob koncu poteze«, omejitev roke). Druga glavna faza ni potrebna (preprosteje).
- **Bitja:** napad (NAP), obramba (OBR), **raven** 1–8 (prikaz s simbolom luninih men ali kristalov, ne z zvezdicami),
  **element** (Ogenj, Voda, Zemlja, Zrak, Svetloba, Senca) in **rod** (npr. Vila, Škrat, Zver, Zmaj, Duh, Velikan, Vodni).
  - **En navaden priklic na potezo.** Raven 1–4: brez pogojev. Raven 5–8: **daritev** svojih bitij na polju, katerih
    **vsota ravni je vsaj raven novega bitja** (naš obrat: dve bitji ravni 3 prikličeta bitje ravni 6). Darovana bitja
    gredo v Pozabo.
  - Bitje prikličeš v napad (odkrito) ali ga **položiš obrnjeno v obrambo**. Obrnjeno bitje se razkrije, ko je napadeno,
    ko ga lastnik obrne v svoji glavni fazi (sproži učinke »ob razkritju«) ali z učinkom.
  - Menjava položaja: enkrat na potezo na bitje, ne v potezi priklica in ne po napadu.
  - **Posebni priklic** samo prek učinkov (ne porabi navadnega priklica).
- **Boj:** vsako bitje v napadu napade enkrat na potezo. Napad na bitje v napadu: šibkejše je uničeno, lastnik izgubi
  razliko; enako = obe uničeni, brez škode. Napad na bitje v obrambi: NAP > OBR → uničeno, brez škode (razen
  *Prebojnost*); NAP < OBR → napadalec izgubi razliko, nihče ni uničen. Brez bitij pri nasprotniku → neposreden napad.
- **Uroki:** *navadni* (učinek in v Pozabo), *trajni* (ostanejo v reži), *hitri* (lahko jih nastaviš in odigraš tudi kot
  odziv, tudi v nasprotnikovi potezi, od naslednje poteze dalje). Uroke igraš v svoji glavni fazi.
- **Zanke:** položiš jih obrnjene v režo; aktivirati jih je mogoče **šele od nasprotnikove naslednje poteze** in le ob
  svojem sprožilcu (npr. »ko nasprotnik napade«, »ko nasprotnik prikliče bitje ravni 5+«, »ko nasprotnik odigra urok«).
- **Odzivni sklad:** ob vsakem dejanju, ki ima lahko odziv, dobi nasprotnik priložnost (zanka ali hitri urok), nato spet
  prvi igralec itd.; sklad se razreši od zadnjega proti prvemu. UI mora to narediti preprosto: odziv se ponudi **le, ko
  obstaja veljaven odziv**, z gumboma »Odzovi se« / »Naprej« in časovnikom (v treningu brez časa). Bot odgovori takoj.
- **Ključne besede** (lastne, kratke, z razlago ob dotiku): *Straža* (nasprotnik mora najprej napasti to bitje),
  *Prebojnost* (presežek napada na obrambo gre v vitalnost), *Odmev* (učinek se sproži tudi ob uničenju), *Krinka*
  (ne more biti tarča urokov, dokler je obrnjeno), *Edinstvena*. Dodaj ali spremeni, kar se izkaže pri uglaševanju.

### Učinki kart kot JSON (en vir resnice)
- Vsaka karta je podatek, **ne koda**: `{ id, set, name, type: 'bitje'|'urok'|'zanka', subtype, rarity:
  'navadna'|'redka'|'super'|'ultra', level, atk, def, element, rod, keywords, effects: [...], flavor, art: {...} }`.
- Učinek: `{ trigger, condition?, cost?, action, target?, amount?, duration?, optional? }`, npr.
  `{ trigger: 'onSummon', action: 'damage', target: 'opponent', amount: 300 }`,
  `{ trigger: 'onOpponentAttack', action: 'destroy', target: { zone: 'attacker' } }`,
  `{ trigger: 'onActivate', cost: { discard: 1 }, action: 'draw', amount: 2 }`.
  Nabor sprožilcev, pogojev, dejanj in izbirnikov tarč naj pokrije ves 1. komplet in naj bo zapisan v
  `games/arkana/engine/effects.md` (tabela). Nova karta z obstoječimi gradniki = nova vrstica podatkov, brez kode.
- **Besedilo karte se ustvari iz JSON-a** (`describe(card)` → slovenski stavki s pravilnimi skloni in šumniki), da se
  besedilo in učinek nikoli ne razideta. Ročni prepis besedila (`textOverride`) le izjemoma, s testom, da obstaja.

### Motor (`games/arkana/engine/`, čist JS brez DOM-a, deterministično iz semena)
- `createGame({ seed, players: [{ deck, name }], rules })` → stanje; `legalActions(state, playerId)` → seznam dejanj;
  `applyAction(state, action)` → novo stanje + seznam **dogodkov** (za animacije, dnevnik in zvok);
  `viewFor(state, playerId)` → stanje s skrito informacijo (nasprotnikova roka, vrstni red deckov, obrnjene karte).
- Vse naključje (mešanje, naključne tarče) iz semena prek PRNG v stanju. Isto seme + ista dejanja = isti dvoboj
  (posnetek, testi, kasneje online in uganka dneva).
- **Dnevnik dvoboja** (seznam dejanj) se shrani ob koncu: »Ponovi dvoboj« pokaže posnetek; pri napaki ga lahko izvoziš
  (kopiraj v odložišče) za razhroščevanje.
- Pravila (vitalnost, velikost roke, deck) so parametri `rules`, ker jih rabijo kasnejši načini (sealed 20 kart, 2v2).

### Bot (`games/arkana/bot/`)
- Ocena stanja (vitalnost, vsota NAP/OBR na polju, karte v roki, grožnje, nastavljene zanke kot »tveganje«) + iskanje
  1–2 dejanj naprej po `legalActions`; bot vidi le `viewFor` (ne goljufa z nasprotnikovo roko).
- Težavnosti: **Vajenec** (plitko, ~25 % naključnih odločitev), **Vešč** (1 dejanje naprej, pazi na zanke), **Mojster**
  (2 dejanji naprej, mulligan, varčuje z daritvami). Odločitev naj traja < 300 ms na telefonu (Web Worker, če je treba).
- Bot igra z zamikom ~0,6 s med dejanji (gumb »Hitro«), da igralec vidi, kaj se dogaja.

### 1. komplet: »Zora arkan« (~90 kart; ime lahko spremeniš)
- Razmerje približno 54 bitij, 20 urokov, 16 zank; redkosti ~45 navadnih, 25 redkih, 13 super, 7 ultra.
  Redkost je v tem delu le oznaka (in vpliva na moč), vizualni učinki pridejo v 73.
- 6 elementov × tematski rodovi, vsak element s svojim slogom igre (npr. Ogenj = agresija in neposredna škoda, Voda =
  vračanje v roko in obramba, Zemlja = visoka obramba in Straža, Zrak = hitri uroki in vlek, Svetloba = zdravljenje in
  zaščita, Senca = Pozaba, posebni priklici in zanke). Nekaj nevtralnih kart.
- Imena slovenska in izvirna (Kurent iz Ptuja ni nujen — raje *Kurentov ples*, *Vila s Pohorja*, *Povodni mož iz
  Ljubljanice*, *Lintvern*, *Mora*, *Škrat Perkmandeljc*, *Zlatorogov rog*, *Kresna noč* …). Kratek *flavor* stavek pri
  večini kart. Brez resničnih živih oseb in blagovnih znamk.
- Kartni podatki v `games/arkana/cards/set1.js`. Validator (test): unikatni id-ji, vsi učinki uporabljajo znane gradnike,
  NAP/OBR v razponu za raven, vsaka karta ima ilustracijo in besedilo.

### Grafika kart (glavno tveganje — vzemi si čas)
- **Okvir** v SVG/CSS, naš: barva in vzorec glede na tip (bitja v barvi elementa, uroki npr. modro-srebrni, zanke npr.
  temno bakreni), ime zgoraj, ilustracija, simbol elementa, raven, rod, besedilo, NAP/OBR spodaj. Berljivo pri treh
  velikostih: **velika** (pregled karte), **srednja** (polje in deckbuilder), **majhna** (roka na telefonu: dovolj ime,
  raven, NAP/OBR in barva).
- **Ilustracije proceduralno iz delov** (SVG, `games/arkana/art/`): za bitja telo glede na rod (vila, škrat, zver, ptica,
  kača/zmaj, duh, velikan, vodno bitje …), glava, oči, rogovi/krila/rep, oprema, element (plameni, valovi, kristali,
  vrtinci, žarki, megla), paleta in ozadje iz polja `art` + semena karte. Uroki in zanke: simbolne kompozicije
  (predmet + učinek, npr. rog, svitek, ogledalo, verige, sod, ogenj). Vse v enem slogu (npr. ploski »gvaš« z omejeno
  paleto in mehkimi sencami). **Ne smejo izgledati kot naključne packe:** posnemi zaslone celega kompleta (album/tabela
  vseh 90), preglej in popravi najslabše; ilustracije, ki jih generator ne zmore lepo, uredi ročno v `art` (parametri).
- Ilustracija se nariše enkrat in predpomni (`<symbol>` ali canvas → `ImageBitmap`), da je roka/polje gladko.
- Hrbtna stran karte: lasten motiv (npr. lunin krog z vozlom), ne posnemaj obstoječih iger.

### Prednastavljeni decki (6 × 30 kart)
- En za vsak element (z dodatki), z imenom in kratkim opisom slogu igre (»Kresni ogenj«, »Globine Ljubljanice«,
  »Pohorski škrati«, »Vetrovi Nanosa«, »Straža svita«, »Nočna mora« — predlog). Novinec lahko igra takoj.
- **Uglasitev s simulacijo:** `tests/arkana-sim.js` — bot (Vešč) proti botu, vsak par deckov ≥ 200 dvobojev v nodu →
  matrika zmag. Cilj: vsak par 40–60 %, prednost prvega igralca 48–56 %, povprečno 8–14 potez na igralca. Rezultat
  zapiši v README. Test pade, če kateri par pade izven 35–65 %.

### Zasloni in UI
- **Glavni meni igre:** Trening, Decki, Pravila (kratek interaktiven vodič: 5 korakov na pripravljenem polju),
  Statistika. Prostor za kasnejše: Kampanja, Paketki, Album, Dvoboj, Tržnica (zdaj skriti ali »Kmalu«).
- **Trening:** izbira nasprotnika (bot + težavnost + njegov deck: prednastavljen ali naključen) in svojega decka
  (prednastavljen ali svoj iz peskovnika). Po koncu: zmaga/poraz, statistika (poteze, škoda, najmočnejše bitje),
  »Znova«, »Ponovi dvoboj«.
- **Polje:** nasprotnik zgoraj, ti spodaj, roka kot pahljača na dnu. **Telefon (portret 375 px):** 5 rež mora biti
  vidnih brez drsenja (manjše karte), dotik karte → velik pregled z besedilom in gumbi dejanj (Prikliči, Položi,
  Napadi …); vleka (drag) za priklic/napad je dodatna možnost na namizju, **ne edina** (brez hover-only interakcij).
  Veljavne tarče se osvetlijo. Vitalnost z animiranim števcem, dnevnik dogodkov (zložljiv).
- Animacije: vlek, priklic (karta pade na polje), napad (sunek proti tarči, tresljaj), uničenje (razpad v Pozabo),
  škoda (številka odleti). `prefers-reduced-motion` in »Hitro« skrajšata animacije.
- **Deckbuilder (peskovnik):** v tem delu so na voljo **vse karte kompleta** (oznaka »Peskovnik«, ker zbirke še ni).
  Filtri (tip, element, raven, redkost, iskanje po imenu in besedilu), krivulja ravni, števec 30–40, opozorila
  (preveč izvodov, premalo bitij nizke ravni), kopiraj prednastavljeni deck kot osnovo, ime decka, izvoz/uvoz kot koda
  (base64 niz). Najmanj 10 shranjenih deckov.
- Zvok: WebAudio sinteza + Kenney (spodaj); gumb za izklop kot v drugih igrah.

### Napredek online (pravilo repoja)
- Decki, statistika treninga, opravljen vodič in odklepi gredo prek `hub.loadSave` / `hub.writeSave` (najlažje
  `shared/progress.js` → `cloudSync`, slot npr. `napredek` in `decki`), `localStorage` je le predpomnilnik.
  Lokalne so samo nastavitve (zvok, hitrost animacij).

### Hub
- `hub.reportGame({ won, players: 1 })` po vsakem dvoboju treninga; XP prek `hub.awardXp` (npr. 15 za dvoboj, +20 za
  zmago, +15 za Mojstra). Dosežki (vsaj 5): `arkana:prvi-dvoboj`, `arkana:prva-zmaga`, `arkana:mojster` (premagaj
  Mojstra), `arkana:daritev-8` (prikliči bitje ravni 8), `arkana:vsi-decki` (zmagaj z vsemi 6 prednastavljenimi).
- Naloge v `games.json` (`quests`, z `from` = dan izvedbe): npr. »Zmagaj 2 dvoboja v Arkani« (`arkana:win`), »Prikliči
  bitje ravni 6+« (`arkana:big`), sporoči z `hub.reportEvent`.
- Lestvice v tem delu ni (pride z dvoboji in uganko dneva).

### Odprtost (za dele 73–77)
- Karta ima `set` in `rarity`; zbirka bo v 73 ključ `(card_id, finish)`, kjer je `finish` ∈ `osnovna | ultimativna | duh`
  (vizualna različica, **ne vpliva na igro**). Motor ne pozna `finish`.
- Igra z več kot dvema igralcema (2v2 v 77): `players` je seznam, ekipe kot parameter, vrstni red potez iz `rules`.
  Ni treba narediti 2v2, a **ne trdo kodiraj dveh igralcev** v strukturah stanja.
- Skrita informacija mora biti izolirana v `viewFor`, ker bo 75 delil le javni del stanja.

## Kenney asseti (CC0)

| Paket | Za kaj | Nujno | Brez paketa |
|---|---|---|---|
| [Casino Audio](https://kenney.nl/assets/casino-audio) | mešanje, vlek in polaganje kart | ne | sinteza (WebAudio) |
| [Impact Sounds](https://kenney.nl/assets/impact-sounds) | napad, uničenje bitja | ne | sinteza |
| [Interface Sounds](https://kenney.nl/assets/interface-sounds) | gumbi, izbira tarče | ne | sinteza |
| [Music Jingles](https://kenney.nl/assets/music-jingles) | zmaga / poraz | ne | sinteza |

- Vsi štirje zipi so že v `D:/Git/Brainstorm/kenney/` (zunaj repoja). Kenney.nl zavrača samodejni dostop (403): ne
  prenašaj sam. Najprej preglej zip (tudi `License.txt`, CC0), razširi ga v začasno mapo, izberi zvoke s posluhom glede
  na ime in dolžino. Kazino že uporablja nekaj zvokov iz Casino Audio (`games/kazino/sounds/`) — izberi druge ali jih
  ponovno uporabi z relativno potjo, brez podvajanja datotek.
- V repo le uporabljene datoteke (`games/arkana/sounds/`, OGG) in vpis v `CREDITS.md`. Zipov ne commitaj in ne briši.
- Kenney nima ilustracij za to igro — ilustracije in okvir so naši (proceduralni SVG).

---

## Fiksni del

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov. Vprašaj samo, če si
res blokiran. Sproti vodi `PROGRESS.md` (sekcija »Arkana«: načrt s kljukicami, dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md`, `shared/README.md`, `PROGRESS.md`.
2. `games/reakcija/` (referenčna igra), `shared/progress.js` in vzorec `games/skoki/cloud.js` (napredek online).
3. Točko 77 v `PREDLOGI-IGER.md` (celoten načrt Arkane).

### Tehnično
- Brez build koraka, ES moduli, relativne poti, besedila v slovenščini s šumniki, `<body class="mg">`,
  `../../shared/ui.css` in `cosmetics.css`; `await hub.init({ gameId: 'arkana' })`, `ui.header({ title: 'Arkana' })`.
- Struktura (predlog): `engine/` (state, rules, effects, describe), `cards/set1.js`, `decks/presets.js`, `bot/`, `art/`,
  `ui/` (polje, roka, pregled karte, deckbuilder), `sounds/`, `README.md`.
- Igralce prikazuj z `ui.who(p)` / `ui.avatar(p)`.

### Testi (`tests/tests.js`, node in `tests.html`)
- Pravila na ročno sestavljenih stanjih: priklic z daritvijo (vsota ravni), boj (vse kombinacije položajev, enakost,
  Prebojnost, neposreden napad), zanke (ne v isti potezi, le ob sprožilcu), odzivni sklad (vrstni red razrešitve),
  Straža, omejitev roke, prazen deck, mulligan.
- Vsaka karta kompleta: odigraj jo v pripravljenem stanju, motor ne vrže napake in naredi, kar pravi `describe` (vsaj
  smiselni »smoke« test za vsak gradnik učinka).
- Determinizem (isto seme + dejanja = isto stanje), `viewFor` ne razkrije nasprotnikove roke ali vrstnega reda decka,
  validator kompleta, `describe` za vse karte brez `undefined`.
- `tests/arkana-sim.js` (glej Prednastavljeni decki).

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku, tudi z `?offline=1`.
2. Konzola brez napak v igri in na dashboardu.
3. `node tests/run-node.mjs`, `tests.html` in simulacija uspešni.
4. Ročno odigraj vsaj 3 cele dvoboje (različni decki in težavnosti) in vodič; preveri zanko, hitri urok kot odziv,
   priklic ravni 7 z daritvijo, mulligan, predajo, ponovitev dvoboja, osvežitev strani sredi dvoboja (dvoboj naj se
   nadaljuje iz shranjenega stanja ali pa jasno zaključi kot predaja — odloči in zapiši).
5. Telefon (375×812) in namizje: posnemi zaslone (polje, roka, pregled karte, deckbuilder, tabela vseh kart), sam jih
   preglej in popravi, kar je neurejeno ali neberljivo.
6. `games.json`: `arkana` iz `soon` v **`live`** (test sheme uspe). Igro dodaj v glavni `README.md` (seznam, »Struktura«).
7. Posodobi `PROGRESS.md` in **stanje prompta** (vrh prompta → ✅ s commitom; vrstica in seznam »Kaj lahko poženem zdaj«
   v `prompts/README.md` — odklene se 73; oznaka pri točki 77 v `PREDLOGI-IGER.md`).
8. Pospravi: `preview_stop`, zapri zavihke. **Commit** na `main` z opisnim sporočilom v slovenščini. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati, matriko zmag iz simulacije, katere Kenney zvoke si
uporabil (in katere zipe lahko uporabnik izbriše) in kaj ni bilo preverjeno.
