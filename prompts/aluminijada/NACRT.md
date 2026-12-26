# Aluminijada — načrt serije

> **Stanje:** ✅ **serija končana** (17/17, 26. 12. 2026), igra je **v živo** od 24. 12. 2026. Sklopi 1–3 so končani: 30 orožij ([09](09-orozja.md), [10](10-vozila-stanja.md)) in dvanajst prizorišč ([11](11-karte.md), [14a](14a-karte-7-12.md)). Kampanja je cela: pet poglavij s 30 misijami ([12](12-kampanja-1-2.md), [13](13-kampanja-3-5.md)). Prompti za sklop 5 so napisani; urejevalnik in karte igralcev ([14b](14b-urejevalnik.md)) so narejeni, tudi na bazi; dnevni izziv, naloge in trgovina ([15](15-dnevni-trgovina.md)) so narejeni, tudi na bazi; faza 16 ([16](16-zakljucek.md)) je končana: kampanja, ravnovesje, glasba, zmogljivost in dostopnost.
>
> Izvor: točka N29 v [`PREDLOGI-VELIKE-IGRE.md`](../../PREDLOGI-VELIKE-IGRE.md). Kjer se razlikujeta, velja ta načrt.
> Pravila za serije: [`prompts/README.md`](../README.md), »Velike serije«. Pravila repoja: [`CLAUDE.md`](../../CLAUDE.md).

## Igra v treh stavkih

Letne igre med obrati Impola in Alcadom: ekipe malih kovinarjev se po potezah obstreljujejo z vsem, kar najdejo v tovarni. Teren je
uničljiv, veter nagaja, kdor pade v vodo, je izločen. Zadnja ekipa na nogah odnese pokal.

- **id / mapa:** `aluminijada` → `games/aluminijada/`
- **Igralci:** 1–10 (boti, na eni napravi, vsak na svoji, TV s telefoni) · **Oznake:** `party`, `strategija`
- **Tekma:** cilj 10–15 minut za 2–4 igralce, največ 20 za 10. Izmerjeno v fazi 04: v povprečju 11 min za 2–4 ekipe in 19,5 min za 10 (dnevnik)

## Sprejete odločitve

| # | Odločitev | Kdo | Zakaj |
|---|---|---|---|
| O1 | **Klasična igra te zvrsti**, brez posebnih novih mehanik (brez topljenja in ulivanja terena, brez sočasne poteze) | uporabnik | |
| O2 | Od posebnosti ostaneta orožji **Ctrl+Z** in **Varnostna kopija** | uporabnik | |
| O3 | Tema je **Impol in Alcad s pravimi imeni**; dovoljenje za imena in logotipe velja tudi za to igro | uporabnik | |
| O4 | Ime **Aluminijada** | uporabnik | |
| O5 | Kampanja, multiplayer, boti, naključna in pripravljena ozemlja, 30 orožij, videz visoke kakovosti | uporabnik | |
| O6 | **Brez prototipa** | načrt | zvrst je znana in brez novosti; faza 01 je že igralna, zato se občutek preveri v pravi igri |
| O7 | V igri z drugimi imajo **vsi enaka orožja**; kampanja in trgovina dasta samo videz | načrt | pošteno; zato tudi ni nakupa orožij med krogi |
| O8 | **Naprava igralca na potezi vodi potezo** in pošilja vnose, ostale jih predvajajo | načrt | gibanje in namerjanje sta brez zakasnitve |
| O9 | Teren se ne pošilja: vsaka naprava ga sestavi iz **karte in seznama posegov** | načrt | majhen posnetek za vrnitev, prenos hosta in Ctrl+Z |
| O10 | **Objava po fazi 08**, vsebina (orožja 13–30, kampanja, karte) sledi v živi igri | načrt | s prijatelji se igra prej, ne šele na koncu |
| O12 | **Ekipna igra** (strani) je del jedra: na eni napravi od faze 03, z boti od 04, v sobah od 05 | uporabnik | |
| O11 | Ekipe so na vrsti krožno (A, B, C, A …). Močna orožja se vsem odprejo šele v 2. ali 3. krogu, ekipa, ki začne, v prvi potezi nima VPN. A-B-B-A iz predloga samo, če simulator pokaže prednost začetnika. **Faza 04: ostane krožno**, prednosti ni (50 : 50 v 300 tekmah) | načrt | dve potezi istega igralca zapored sta zoprni |
| O13 | **Zgodba:** za rjavci stoji **Mojster Oksid** iz Alu obrambe; najprej nagaja iz ozadja, v Alcadu povzroči izpad, na koncu je zadnji šef. Obrati se združijo in Aluminijada se dokonča | uporabnik (25. 12. 2026) | podjetja niso nikoli krivec |
| O14 | **Ena zvezdica odpre naslednjo misijo, preskoka ni.** Prehodnost vsake misije zato dokaže orodje (posneta rešitev ali delež uspehov bota) | uporabnik (25. 12. 2026) | vsak pride do konca, izziv sta druga in tretja zvezdica |
| O15 | Igralec v kampanji vodi **svoj izbrani obrat**; AI slike zgodbe pridejo šele v fazi 13, z rezervo iz kode | uporabnik (25. 12. 2026) | |
| O16 | Kampanja je za enega igralca, 30 misij, **šef je šesta misija** poglavja. Napredek ima svoj slot `kampanja` v `game_saves`, misije ne štejejo v statistiko in dosežke tekem | načrt | starejša odprta stran bi v skupnem slotu neznano ime izbrisala |
| O17 | **Faza 14 je razdeljena** na 14a (karte 7–12) in 14b (urejevalnik in objava), zato ima serija 17 promptov; številki 15 in 16 ostaneta | načrt | karte so delo z obliko, simulatorjem in slikami, urejevalnik pa tuj vnos, nova sporočila v sobi in SQL na živi bazi; skupaj ne gre v eno sejo |
| O18 | **Dnevni izziv ima en poskus na dan** (pet strelov), vadba po oddaji je prosta | uporabnik (25. 12. 2026) | lestvica primerja prvi poskus vseh |
| O19 | **Čelade in pokali so večinoma za kovance**, približno tretjina z dosežki; samo videz | uporabnik (25. 12. 2026) | enako kot pri Skokih in Motoristu |
| O20 | **Glasba nastane iz not v kodi**, po vzoru Arkane | uporabnik (25. 12. 2026) | brez datotek in licenc, napetost se lahko doda med tekmo |
| O21 | Karte igralcev so **samo za tekme**, brez misij, ocen in odobritve; v sobo jih pošlje naprava, ki jih ima | načrt | gost v bazi ne išče, zato delajo tudi osnutki in igra brez povezave |

## Pravila

### Tekma
- **Ekipe:** 2–10, vsaka je en obrat. Kovinarjev na ekipo privzeto: 2 ekipi → 3, 3–10 → 2 (nastavljivo 1–4, skupaj največ 20).
- **Zdravje:** 100 (nastavljivo 50 / 100 / 150). Zmaga zadnja ekipa z živim kovinarjem; če zadnji izginejo hkrati, je izenačeno.
- **Ekipna igra (strani):** vsak igralec vodi svoj obrat in svoje kovinarje, več obratov pa je lahko na isti **strani** in si deli zmago. Postavitve:
  vsi proti vsem, 2 proti 2, 3 proti 3, 4 proti 4, 5 proti 5, 2 proti 2 proti 2 in **skupaj proti botom**. Prazna mesta na strani vodijo boti.
  - Na vrsti so izmenično po straneh (A1, B1, A2, B2 …). Pri neenakih straneh dobi manjša več kovinarjev, da je skupno število enako.
  - Strel zadene tudi soigralce. Škoda po soigralcu ne šteje v statistiko strelca. Kdor izgubi vse kovinarje, zmaga s stranjo, če ta zmaga.
  - Stran je vidna povsod: skupni obroč pod kovinarjem in znak strani ob zdravju, barva čelade ostane barva obrata.
  - Soigralec med čakanjem lahko na karti označi mesto (`room.send`), vidi ga samo njegova stran.
- **Vrstni red** ekip se izžreba. Kovinarji v ekipi se menjajo po stalnem vrstnem redu. **Krog** = vsaka živa ekipa je bila enkrat na potezi.
- **Veter** −10 … +10, nov ob vsaki potezi, vpliva samo na orožja z oznako `wind`.

### Poteza (stopnje v motorju)

| Stopnja | Trajanje | Kaj |
|---|---|---|
| `priprava` | 2 s | kamera na kovinarja, ime, veter |
| `poteza` | 45 s (4 ljudje 30 s, 5–10 ljudi 20 s) | hoja, skok, vrv, izbira, namerjanje; ura se ob strelu ustavi |
| `umik` | 4 s (orožje lahko določi drugače, malica 5 s; ukaz `konec` ga konča prej, uporabljajo ga boti) | po strelu se še premakneš, streljati ne moreš |
| `umiritev` | dokler se kaj premika, največ 12 s | izstrelki, padci, predmeti |
| `obracun` | ~2 s | odštejejo se točke, izločeni odidejo »na malico« |
| `dogodek` | ~1,5 s | zaboj ali dvig vode, če je na vrsti |

- Poteza se konča tudi, če kovinar na potezi dobi škodo, pade v vodo ali izgubi zavest pri padcu. Vrv, padalo in Ctrl+Z je ne končajo.
- **Padec:** prvih 60 enot brez škode, nato 1 točka na 3 enote, največ 40. Pri vrvi in padalu se višina šteje od trenutka, ko ju spusti.
- **Zaboj:** možnost 35 % po potezi (od 2. kroga): orožje, malica (+25 zdravja, čez 100 ne) ali pripomočki. Na karti so največ 3.
- **Predmeti:** mine (sprožijo se ob bližini, 3 s) in sodi (zadeti eksplodirajo). Število določi karta.
- **Konec šihta:** po 12. krogu (5–6 ljudi po 8., 7–10 po 3.) se voda po vsaki potezi dvigne za 12 enot.

### Snovi terena

| Koda | Snov | Lastnost |
|---|---|---|
| 0 | zrak | |
| 1 | tla | uničljiva |
| 2 | kovina | uničljiva, krater je za tretjino manjši |
| 3 | jeklo | neuničljivo |
| 4 | led | uničljiv, drseč |

Barva in tekstura sta stvar karte (»izgled«), ne snovi. Pod spodnjim robom je voda ali, na nekaterih kartah, talina (enako smrtonosna).

### Eksplozija
`škoda = dmg × (1 − razdalja / reach)`, zaokroženo; razdalja se meri do najbližje točke kovinarja, do 6 enot je polna. Odriv kaže od
središča in rahlo navzgor. Krater ima polmer `crater`, ki je manjši od `reach`.

## Orožja

Podatki so v `data/weapons.js`, **vsako orožje je ena vrstica podatkov** in ena od nekaj vrst obnašanja; novo orožje naj praviloma ne doda nove
kode v `step`. Številke so izhodišče; po fazi 04 jih spreminja samo simulator.

| Orožje | id | Vrsta | Škoda | Krater / doseg | Zaloga | Od kroga | Faza |
|---|---|---|---|---|---|---|---|
| Kovičnik (raketa, veter) | `kovicnik` | izstrelek | 45 | 28 / 50 | ∞ | 1 | 01 |
| Sodček (granata, 1–5 s) | `sodcek` | izstrelek | 45 | 28 / 50 | ∞ | 1 | 01 |
| Žebljalnik (dva strela) | `zebljalnik` | žarek | 2 × 24 | 5 / — | ∞ | 1 | 01 |
| Kovaško kladivo (Stampal) | `kladivo` | bližina | 32 | — / 22 | ∞ | 1 | 01 |
| Žerjavna kljuka (vrv) | `kljuka` | gibanje | — | — | 4 | 1 | 01 |
| Rondela (Rondal, odbije se do 3×) | `rondela` | izstrelek | 40 | 18 / 38 | ∞ | 1 | 03 |
| Ostružki (FinAl, 5 drobcev) | `ostruzki` | izstrelek | 5 × 18 | 12 / 30 | 2 | 2 | 03 |
| Pozabljena malica (dinamit, 5 s) | `malica` | odloženo | 65 | 45 / 72 | 1 | 3 | 03 |
| Kolut (FT, kotali se) | `kolut` | izstrelek | 15–48 | 24 / 42 | 2 | 2 | 03 |
| Nosilec (most ali zid) | `nosilec` | gradnja | — | — | 3 | 1 | 03 |
| Hrošč (Alcad, leze po stenah) | `hrosc` | plazilec | 48 | 24 / 48 | 2 | 2 | 03 |
| VPN (Alcad, teleport) | `vpn` | tarča | — | — | 1 | 1 | 03 |
| Termit (rov navzdol) | `termit` | izstrelek | 35 | rov 14 | 2 | 1 | 09 |
| Livarski lonec (LLT, vroče kapljice z neba) | `lonec` | tarča | do 45 | 8 / 14 | 1 | 3 | 09 |
| Stiskalnica (PCP, profil odrine) | `stiskalnica` | bližina | 25 | — | 3 | 1 | 09 |
| Varilni gorilnik (rov naprej) | `gorilnik` | kopanje | 30 | rov 14 | 4 | 1 | 09 |
| Gasilni aparat (Servis, odrine) | `gasilnik` | bližina | 12 | — | 3 | 1 | 09 |
| Folija (naslednji udarec polovičen) | `folija` | stanje | — | — | 2 | 1 | 09 |
| Dostava iz oblaka (Alcloud, 5 paketov) | `dostava` | tarča | 5 × 15 | 16 / 32 | 1 | 3 | 09 |
| Požarni zid (Alcad, ustavi izstrelke) | `zid` | gradnja | — | — | 2 | 1 | 09 |
| Ctrl+Z (Alcad, vrne tla izpred zadnje poteze) | `ctrlz` | tarča | — | polmer 60 | 1 | 2 | 09 |
| Padalo | `padalo` | gibanje | — | — | 2 | 1 | 09 |
| Viličar (voziš ga 10 s) | `vilicar` | vozilo | 60 | 32 / 56 | zaboj | 1 | 10 |
| Dron (Alcad, voziš ga po zraku) | `dron` | vozilo | 45 | 26 / 46 | 1 | 3 | 10 |
| Virus (Alcad, 8 točk na krog do malice) | `virus` | izstrelek | 8 / krog | — | 1 | 2 | 10 |
| Posodobitev sistema (Alcad, tarča eno potezo ne hodi) | `posodobitev` | izstrelek | 16 | — / 32 | 1 | 2 | 10 |
| Varnostna kopija (Alcad, enkrat se vrne s 40) | `kopija` | stanje | — | — | 1 | 1 | 10 |
| DROP TABLE (Alcad, navpičen pas tal izgine) | `droptable` | tarča | padec | pas 22 | zaboj | 4 | 10 |
| Mainframe (Alcad, omara trikrat prebije tla) | `mainframe` | tarča | 60 | 34 / 56 | zaboj | 1 | 10 |
| Kava iz avtomata (dva strela po 60 %) | `kava` | stanje | — | — | 1 | 2 | 10 |

- **Ctrl+Z:** na izbranem krogu so tla spet taka kot pred zadnjo potezo. Kovinar, ki bi ostal v tleh, se dvigne na najbližje prosto mesto;
  če ga v 40 enotah ni, orožja ni mogoče uporabiti. Poteze ne konča.
- **Varnostna kopija:** kovinar se shrani na mestu, kjer stoji (oznako vidijo vsi). Ko je izločen, se po obračunu tja vrne s 40 točkami.
  Če tam ni več prostora, pade na prva tla pod oznako; če je pod oznako voda, kopija propade.

**Cilji ravnovesja** (`tools/aluminijada-sim.mjs`, enako dobri boti): nobeno orožje nima več kot 15 % vseh izločitev (osnovna največ 25 %);
vsako napadalno orožje bot izbere vsaj v 2 % potez, ko ga ima; prva ekipa zmaga v 47–53 % tekem dveh; tekma dveh ekip traja 8–14 krogov.

## Obrati (ekipe)

Vsa imena so v **`data/obrati.js`** (kratko ime, polno ime, barva, znak na čeladi, imena kovinarjev). Vrstni red: LLT, PCP, FT, Stampal SB, Rondal,
FinAl, Servis, Seval, TLM, Alcad. Barva ni nikoli edini znak: čelada ima tudi simbol. Dejstva o podjetjih so v `../pinball/PREDLOGI-FIRME.md`
(zunaj repoja); logotip Impola je v `games/pinball/assets/logos/impol.png`, za Alcad je samo besedilo, dokler ga uporabnik ne da.
- Podjetja so ekipe, prizorišča in orožja, **nikoli krivec ali tarča posmeha**. Brez resničnih oseb, imena kovinarjev so vzdevki.
- Brez krvi. Izločen kovinar se usede, pomaha in ga odpeljejo »na malico«.
- Videz, imena in zvoki so naši: brez črvov, brez ovc in brez prepoznavnih orožij ali vzklikov iz iger Worms.
- AI slikam logotipov in imen podjetij ne naročamo (`CLAUDE.md`); logotip se doda iz datoteke.

## Arhitektura

```
games/aluminijada/
  engine/    čista logika brez DOM, ure in Math.random: state, step, terrain, unit, rope, shots, turn, trig, rng, hash, zapis, pot, bots; pozneje generate
  data/      weapons, obrati, balance (vse številke fizike in pravil), maps/
  view/      prikaz: kamera, teren, kovinar, učinki, HUD, zvok; motorja ne spreminja, bere stanje in dogodke
  play/      potek: lokalna tekma, vnos, posnetek poteze; pozneje net/ (sobe)
  game.js    meni in vstop
tests/aluminijada.js · tools/aluminijada-sim.mjs (od faze 04)
```

### Ponovljivost (najpomembnejše pravilo)
- `step(state, input) → events`, 60 korakov na sekundo. Isti začetek in isti vnosi dajo na vsaki napravi isto stanje.
- V `engine/` so dovoljeni `+ − × ÷`, `Math.sqrt`, `floor`, `round`, `abs`, `min`, `max`, `imul`. **Prepovedani** so `sin`, `cos`, `tan`, `atan2`, `pow`,
  `**`, `exp`, `log`, `hypot`, `Math.random`, `Date` in `performance`, ker se med brskalniki lahko razlikujejo. Test to preveri v izvorni kodi.
- Koti so cela števila **0–1023** (polni krog), sinus in kosinus prideta iz tabele, zaokrožene na 1/65536. Smer iz vektorja (za prikaz) računa samo `view/`.
- Naključje: `rng` s stanjem v navadnem številu (vzorec `games/alu-obramba/rng.js`).
- Stanje je čist JSON, razen maske terena. Vrstni red obdelave je vrstni red v seznamih, nikoli vrstni red ključev iz omrežja.

### Teren
- Maska `Uint8Array`, 1 celica = 1 enota. Velikosti sveta: **S 1200, M 1600, L 2400** × 720. Kovinar je širok 12 in visok 22 enot.
- Teren se spreminja **samo s posegi**: `krog`, `rov`, `pravokotnik` (nosilec), `pas`, `vrni`. Vsak se zapiše v `state.ops` z oznako poteze.
  `build(karta, ops)` na drugi napravi da bajtno enako masko. Za `vrni` (Ctrl+Z) motor hrani masko izpred zadnje poteze.
- Prikaz dobi seznam spremenjenih pravokotnikov in osveži samo te dele.

### Vnos in posnetek poteze
- Vnos koraka: maska tipk (levo, desno, skok, gor, dol) in neobvezen ukaz: `orozje`, `cas` (vžigalnik), `meri { a, p }`, `ogenj { a, p }`,
  `tarca { x, y }`, `zamenjaj smer`. Kot in moč (0–100) sta del ukaza, zato tipkovnica in dotik dasta isto.
- Poteza je zaporedje vnosov (stisnjeno: maska × število korakov, ukazi posebej). Isti zapis uporabijo ponovitev zadetka, boti, testi in mreža.

### Mreža (faza 05; zasnova velja že zdaj)
- **Vodja poteze** je naprava igralca na potezi: simulira takoj in ~10× na sekundo pošlje pakete vnosov. Ostali jih predvajajo približno 300 ms za njim.
- Ob koncu poteze vsi primerjajo **hash** stanja in terena. Kdor se razlikuje, zahteva posnetek (stanje z `ops`; izmerjeno 4,7 kB pri 2 in 13,5 kB pri 10 ekipah, zato v enem kosu).
- **Različica:** `engine/version.js` (`VERSION`) od faze 05. Poveča jo vsaka faza, ki spremeni motor, orožja, karte ali sporočila; napravi z različno različico ne igrata skupaj.
- **Host** vodi vrstni red, bote in rok poteze. Če vodja izgine ali prekorači rok za 5 s, host potezo prevzame od zadnjega prejetega koraka z
  novo epoho; poznejši paketi stare epohe ne veljajo. Kdor je odigral več, potezo ponovi od njenega začetka. Prenos hosta: nov host nadaljuje iz svojega stanja z višjim mandatom.
- Vzorci: paketi, luknje, epoha in posnetek v `games/alu-obramba/net.js` in `session.js`; ura v skritem zavihku, slabo omrežje za preizkus in
  različica sobe v `games/vrazja-gostilna/net/`. Omejitev je 20 sporočil na sekundo na napravo.

### Prikaz (od faze 02)
- Three.js **0.160.0** z importmapom kot druge igre, pravokotna kamera. Fizika je 2D, globina pride iz ozadja, svetlobe in robov terena.
- Teren riše senčilnik iz maske: gladek rob, plast ob robu, tekstura snovi, svetloba eksplozij. Ostati mora oster pri vsaki povečavi.
- Telefon: **ležeče je glavni položaj** (`shared/landscape-mode.js` se vklopi sam); pokonci igra deluje, svet je zgoraj, gumbi spodaj.
- Kakovost Nizka / Srednja / Visoka s samodejnim znižanjem (vzorec `games/gneca/render.js`). `prefers-reduced-motion`: brez tresenja in počasnih ponovitev.

### Upravljanje

| Dejanje | Tipkovnica in miška | Telefon |
|---|---|---|
| Hoja, skok | ← → ali A D, Enter ali W | gumbi levo spodaj |
| Namerjanje | ↑ ↓ ali premik miške | poteg kjerkoli po polju: samo smer strela |
| Strel | drži preslednico (moč raste) in spusti, ali miška: poteg in klik | drži gumb »Ogenj« (moč raste, polna po ~1,3 s) in spusti; orožja brez moči ustreli tap |
| Orožje | Q ali desni klik, 1–9 | gumb z orožjem → omarica |
| Pogled | kolesce, vlečenje z desno | dva prsta |

Pred strelom je vidnih prvih ~20 % poti brez vetra. Cele poti igra ne pokaže nikoli.

### Hub
Napredek (kampanja, statistika) prek `shared/progress.js` v `game_saves`. Dokler je igra `"soon"`, ne kliče `reportGame`, XP, dosežkov in lestvic (faza 08).

## Faze

Podroben prompt obstaja samo za napisani sklop. Ostale vrstice so smer in se popravijo po vsakem sklopu.

| # | Faza | Cilj | Predpogoj | Na koncu mora delovati | Stanje | Commit |
|---|---|---|---|---|---|---|
| **Sklop 1: jedro** | | | | | | |
| 01 | [motor in prva tekma](01-motor.md) | teren, gibanje, vrv, veter, 4 orožja, poteze | — | tekma v dvoje na eni napravi, tudi na telefonu; ponovljivost v testih | ✅ | `9b999bc` |
| 02 | [prikaz](02-prikaz.md) | senčilnik terena, animiran kovinar, kamera, učinki, zvok | 01 | pravi videz, 60 FPS na namizju | ✅ | `836a14f` |
| 03 | [pravila in 12 orožij](03-pravila.md) | zaboji, mine, dvig vode, 7 novih orožij, nastavitve, 2–10 ekip | 02 | cela tekma od menija do podelitve | ✅ | `cd1e60d` |
| 04 | [boti in simulator](04-boti.md) | štiri težavnosti, ravnovesje s številkami | 03 | **solo proti botom** | ✅ | `a24a51b` |
| | **Odločitev A** | nadaljuj / popravi: gibanje, vrv, namerjanje, tempo | 04 | | ✅ nadaljuj | |
| **Sklop 2: v družbi in objava** | | | | | | |
| 05 | [sobe](05-sobe.md) | vsak na svoji napravi, boti na praznih mestih, izbira strani v lobbyju, prenos hosta, vrnitev | A | tekma v 3 zavihkih, odhod vodje in hosta sredi poteze | ✅ | `c171cef` |
| 06 | [generator ozemelj](06-ozemlja.md) | 6 vrst iz semena (griči, otoki, jama, stolpi, hala, zima), preverjanje poštenosti, deljenje semena | 04 | 200 semen na vrsto brez zavrnjene karte pri igralcu | ✅ | `f45e3ea` |
| 07 | [TV in do 10 igralcev](07-tv.md) | svet na TV-ju, telefon kot krmilnik s svojim pogledom na potezi, oznake za soigralce, pogled med čakanjem | 05 | TV in 3 telefoni | ✅ | `80d63a7` |
| 08 | [**objava**](08-objava.md) | nagrade huba, dosežki, naloge, uvod, naslovna slika, telefon | 06, 07 | pogoj objave (spodaj) | ✅ | `5d1b609`, `521f2e7` |
| **Sklop 3: orožja in karte** | | | | | | |
| 09 | [orožja 13–22](09-orozja.md) | 10 novih, med njimi Dostava, Požarni zid in Ctrl+Z | 08 | cilji ravnovesja | ✅ (zgrešeni cilji v dnevniku) | `978cdea` |
| 10 | [orožja 23–30](10-vozila-stanja.md) | vozila, stanja, zaboji; veliko ravnovesje | 09 | vseh 30 | ✅ (zgrešeni cilji v dnevniku) | `4945cd0` |
| 11 | [pripravljene karte 1–6](11-karte.md) | Livarna, Stiskalnica, Valjarna (trakovi), Kovačija, Skladišče rondel, Alcad; AI ozadja z rezervo | 08 | 6 kart, tudi v sobi | ✅ (zgrešeni cilji v dnevniku) | `4f5b442`, `c28696f` |
| **Sklop 4: kampanja** | | | | | | |
| 12 | [kampanja 1–2](12-kampanja-1-2.md) | okvir misij (cilji, skripte, zvezdice), 12 misij, od tega 2 šefa | 10, 11 | napredek v `game_saves` | ✅ (zgrešeni cilji v dnevniku) | `64af594`, `4a07f07` |
| 13 | [kampanja 3–5](13-kampanja-3-5.md) | 18 misij, od tega 3 šefi, rjavci, konec | 12 | cela kampanja | ✅ (zgrešeni cilji v dnevniku) | `32cb8d0` |
| **Sklop 5: dokončanje** | | | | | | |
| 14a | [pripravljene karte 7–12](14a-karte-7-12.md) | Sevojno, Šibenik, New York (osnova iz misij faze 13), Razvoj, Menza, Pohorje; nova ozadja z rezervo, tudi v misijah | 11, 13 | 12 prizorišč v izbirniku, posnete rešitve kampanje nespremenjene | ✅ (AI slike potrjene, zgrešeni cilji v dnevniku) | `d8e6a4e` |
| 14b | [urejevalnik in karte skupnosti](14b-urejevalnik.md) | risanje, preverjanje, osnutki, objava (`hub.publishLevel`, lasten SQL), prenos karte v sobi | 14a | karta od risanja do tekme v sobi | ✅ | `0330d08`, `2cf01e1` |
| 15 | [dnevni izziv in trgovina](15-dnevni-trgovina.md) | pet strelov na dan, lestvica, 12 nalog z enim strelom, čelade in pokali | 10, 13 | dnevni izziv enak za vse, en poskus tudi po osvežitvi | ✅ | `1c852b4` |
| 16 | [popravki kampanje in zaključek](16-zakljucek.md) | kampanja po uporabnikovem preizkusu, zadnje ravnovesje, glasba, zmogljivost, dostopnost | 14a, 14b, 15, preizkus kampanje in večer s prijatelji (razdelek 1: samo opombe o kampanji) | brez napak in zastojev | ✅ | `fe8194f`, `d43beb6`, `92188ab`, `30e66b5`, `4c643f9` |

**Objava (faza 08):** cela tekma za 2–10 igralcev od začetka do konca, 12 orožij, naključna ozemlja, boti, sobe, TV in telefoni, prenos hosta,
offline, telefon ležeče in pokonci, konzola brez napak, **uporabnik potrdi**.

**Kampanja:** pet poglavij po šest misij, šesta je šef. Igre med obrati prekinejo **rjavci** iz Alu obrambe. Misije niso samo boji: en strel, zbiranje, reševanje, obramba, dirka na vrvi.

| # | Poglavje | Šef | Faza |
|---|---|---|---|
| 1 | Prvi šiht (učenje) | mojster Jože na viličarju | 12 |
| 2 | Livarna | robot Zajemalka | 12 |
| 3 | Po svetu (Sevojno, Šibenik, New York) | Delovodja korozije | 13 |
| 4 | Izpad v Alcadu | Oksidni velikan | 13 |
| 5 | Velika rja | Rjasti kolos in Mojster Oksid | 13 |

## Odločitev A (po fazi 04)

> **Nadaljuj** (uporabnik, 24. 12. 2026): »dober občutek je«. O orožjih, 45 s na potezo, velikosti sveta, vodi in težavnosti botov ni bilo pripomb, zato veljajo številke simulatorja.

| Odločitev | Kdaj |
|---|---|
| **Nadaljuj** | po izgubljeni tekmi proti botu sam začneš novo |
| **Popravi** (največ 2 kroga) | igra je zabavna, moti pa gibanje, vrv, namerjanje na telefonu ali tempo |

Povej tudi: katero orožje je najboljše in katero odveč, ali je 45 s prav in ali je svet prevelik. Če odgovorov ni, veljajo številke simulatorja.

**Kaj simulator že ve (faza 04) in česa ne:**

| Vprašanje | Simulator | Mora povedati človek |
|---|---|---|
| Najboljše orožje | po škodi na uporabo Malica (~77), Kladivo (~70, a le od blizu) in Hrošč (~60); največ izločitev Kovičnik (17–20 %) | katero je zabavno |
| Odveč | nobeno; najredkejše je Kladivo (3 % potez, na Stolpih 1,2 %) | katerega nikoli ne vzameš |
| 45 s na potezo | ne ve, ocena računa 60 % časa | ali si imel čas ali si čakal |
| Velikost sveta | na veliki karti (L) z 2 ekipama 63 % potez brez škode, na M 45 % | ali se predolgo iščete |
| Voda | polovica izločitev je padec v vodo (na M in L 48–55 %, na Stolpih 71 %) | ali je to smešno ali krivično; če krivično, se zniža odriv |
| Boti | zadenejo 28 / 46 / 68 / 84 % mirnih tarč | katera težavnost je izenačena s tabo |

## Tveganja

| Tveganje | Preveri v fazi |
|---|---|
| Hoja, skok in vrv niso prijetni; namerjanje na telefonu ni natančno | 01, A |
| Naprave se razidejo | 01 (testi), 05 (hash ob vsaki potezi), 05 na telefonu in namizju |
| Senčilnik in učinki so prepočasni na telefonu | 02 |
| Predolgo čakanje pri 7–10 igralcih | 03 (ocena), 07; rezerva: 15 s in 1 kovinar |
| Bot je preveč natančen ali neumen | 04 |
| Naključna karta ujame ali preveč pomaga eni ekipi | 06 |
| Misija brez preskoka ustavi igralca | 12 in 13: posneta rešitev, delež uspehov bota, igra človeka |
| Trideset orožij je preveč | 10; kar ne doseže ciljev, odpade |
| Odhod vodje poteze sredi leta izstrelka | 05 |

## Za vsako fazo

- Med delom samo testi te igre v enem procesu: `node tests/run-node.mjs aluminijada 2>&1 | grep -v '^✔'`. Nikoli vzporedno. Simulator privzeto največ 100 tekem.
- Zemljevid modulov (`node tools/module-map.mjs aluminijada`), `PROGRESS.md`, tabela in dnevnik tukaj, kazalo v `prompts/README.md`, oznaka pri N29.
- Kar ni bilo preizkušeno (pravi telefon, ljudje, prava Supabase), zapiši izrecno.

## Dnevnik sprememb

- **Serija končana (26. 12. 2026):** uporabnik je z igro zadovoljen in jo je zaključil. Glasba ostane, DROP TABLE in ostale vrednosti brez podatkov ostanejo, kot so. **Ni bilo preverjeno** (ni več pogoj): iPhone s Safarijem, Android in TV, prava Supabase (dve napravi, menjava hosta, objava karte, dnevni izziv, nakup), večer s prijatelji. Kar se pokaže pri igranju, gre v `POPRAVKI.md`.
- **Faza 16: zaključek — prvi del (25. 12. 2026)**, `fe8194f`, `d43beb6`, `92188ab`, `30e66b5`, `45a87cd`. `VERSION = 13` (potisni zvečer: posnetkov dnevnega izziva istega dne po tem ni več mogoče pogledati). Zaključek serije je v vnosu zgoraj.
  - **Kampanja, ciljane misije** (100 tekem na polje; Kovinar / Vajenec / Mojster):

    | Misija | Prej: uspeh · minute | Potem: uspeh · minute | Sprememba |
    |---|---|---|---|
    | 3-1 | 96 / 69 / 100 % · 6,9 / 9,4 / 5,0 | 98 / 81 / 100 % · 5,6 / 8,3 / 4,2 | nasprotniki 50 zdravja, voda po 6. krogu |
    | 3-6 | 80 / 61 / 96 % · 9,9 / 12,8 / 7,6 | 88 / 76 / 99 % · 7,7 / 9,8 / 5,6 | Delovodja 130 zdravja |
    | 4-6 | 97 / 81 / 97 % · 8,8 / 10,6 / 7,0 | 84 / 63 / 95 % · 6,2 / 8,2 / 5,1 | velikan 200 zdravja, bot Kovinar, en sodček manj; zvezdica »največ 1 izgubljen«: 2 / 0 / 3 % → 54 / 13 / 60 % |
    | 5-1 | 66 / 33 / 83 % · 9,7 / 10,3 / 9,3 | 72 / 38 / 80 % · 8,0 / 8,5 / 7,6 | šest rjavcev s po 20 zdravja |
    | 5-6 | zvezdica brez izgub 11 % | 35 / 27 / 57 % | zvezdica »največ 1 izgubljen« |
    | 2-6 | Vajenec 37 % · 11,2 | 48 % · 10,4 | šef 185 zdravja |

    Brez igralca zavezniki zmagajo v 0–8 %. Oznake misij, vrstni red zvezdic in napredek so nespremenjeni. **Malo nad ciljem ostanejo pri Vajencu:** 3-1 in 5-1 (8,3 in 8,5 min, cilj 8) ter 2-6 (10,4, cilj 10).
  - **Končna meritev vseh bojnih misij** (isti commit motorja, 100 tekem na polje); nadomesti tabelo iz faze 13:

| Misija | Kovinar | Vajenec | Mojster | ★★★ (vse tri) pri Mojstru | Minut (Kovinar / Vajenec / Mojster) |
    |---|---|---|---|---|---|
    | 1-5 | 91 % | 53 % | 93 % | 46 % | 3,2 / 4,5 / 3,1 |
    | 1-6 | 89 % | 71 % | 92 % | 55 % | 3,9 / 4,6 / 3,4 |
    | 2-1 | 85 % | 47 % | 89 % | 54 % | 6,2 / 7,8 / 4,5 |
    | 2-5 | 93 % | 96 % | 99 % | 57 % | 3,3 / 3,5 / 3,1 |
    | 2-6 | 83 % | 48 % | 98 % | 55 % | 7,2 / 10,4 / 4,6 |
    | 3-1 | 98 % | 81 % | 100 % | 86 % | 5,6 / 8,3 / 4,2 |
    | 3-4 | 70 % | 56 % | 83 % | 51 % | 4,3 / 4,5 / 4,2 |
    | 3-6 | 88 % | 76 % | 99 % | 72 % | 7,7 / 9,8 / 5,6 |
    | 4-3 | 99 % | 98 % | 87 % | 80 % | 3,0 / 3,2 / 2,8 |
    | 4-6 | 84 % | 63 % | 95 % | 60 % | 6,2 / 8,2 / 5,1 |
    | 5-1 | 72 % | 38 % | 80 % | 89 % | 8,0 / 8,5 / 7,6 |
    | 5-4 | 79 % | 59 % | 94 % | 30 % | 4,1 / 4,2 / 3,9 |
    | 5-6 | 62 % | 44 % | 79 % | 57 % | 7,3 / 8,5 / 6,6 |

    `--resitve`: vse nebojne misije in naloge držijo za ★ in ★★★. Okno 3-3, četrta tarča, ostane −4/+3 moči (cilj ±4).
  - **Ravnovesje:** samo voda krog ali več prej na petih počasnih kartah (Livarna po 9., Stiskalnica, Razvoj po 6., New York po 8., Menza po 10. krogu). Orožja so nespremenjena.
  - **Končni simulator** (Kovinar, 2 ekipi, 60 tekem na karto; Menza 4 ekipe; nihanje zmag ±13 odstotnih točk):

    | Karta | Minute | Krogov | Izločitve z vodo | Zmage po vrsti |
    |---|---|---|---|---|
    | Dvorišče (M) | 11,2 | 9,4 | 61 % | 54 / 46 (300 tekem; 11,8 min) |
    | Stolpa (S) | 15,3 | 12,7 | 69 % | 48 / 52 |
    | Tovorna postaja (L) | 18,0 | 15,0 | 55 % | 61 / 39 (200 tekem; 16,6 min) |
    | Livarna | 14,4 | 11,7 | 61 % | 45 / 55 |
    | Stiskalnica | 14,4 | 11,9 | 54 % | 53 / 47 |
    | Valjarna | 18,1 | 14,4 | 43 % | 50 / 48 |
    | Kovačija | 12,0 | 10,0 | 38 % | 58 / 42 |
    | Skladišče | 21,8 | 17,9 | 52 % | 43 / 55 |
    | Alcad | 14,5 | 12,0 | 14 % | 52 / 48 |
    | Sevojno | 13,2 | 10,5 | 42 % | 58 / 40 |
    | Šibenik | 11,2 | 9,2 | 51 % | 45 / 55 |
    | New York | 14,0 | 11,5 | 50 % | 55 / 43 |
    | Razvoj | 14,8 | 12,1 | 49 % | 50 / 50 |
    | Pohorje | 17,0 | 13,9 | 49 % | 43 / 57 |
    | Menza (4 ekipe) | 13,6 | 10,4 | 25 % | 28 / 30 / 13 / 28 |
    | Griči · Hala · Otoki | 11,3 · 15,2 · 11,3 | 9,3 · 12,6 · 9,4 | 32 · 29 · 55 % | 53 · 58 · 52 % za prvega |
    | Jama · Stolpi · Zima | 13,4 · 15,7 · 12,5 | 11,2 · 13,1 · 10,3 | 40 · 71 · 32 % | 57 · 60 · 40 % za prvega |

    Valjarna, Skladišče, Pohorje in Tovorna postaja so karte za 4–10 ekip; z dvema trajajo dlje od cilja 15 min, izbirnik jih za dve ekipi označi kot tesne ali prevelike. **Zgrešeno:** New York (začetnik 57 % na več tekmah, cilj 55), Razvoj (izločitve z vodo okoli 50 %, cilj 40).
  - **Brez podatkov, ostane kot je** (odloči večer s prijatelji): DROP TABLE, čas poteze, viličar, dron, virus, omarica, orožja z izbiro pod 2 %, pravilo A-B-B-A.
  - **Zmogljivost, prej → potem:** razmišljanje botov v 95 % do: Kovinar 291 → 263 ms, Mojster 585 → 485 (cilj 500), Vodja 592 → 503 (cilj 600), najdaljši kos 5,9 ms. Tekma z 10 ekipami na L, Srednja, 1280×720: 95 % sličic pod 7,4 ms (cilj 16,7). Nizka, 812×375, procesor ×4 počasnejši: 89 FPS, najdaljša sličica 83 ms.
    Meni → prva poteza ~0,5 s (topel predpomnilnik). Prva tekma prenese 2293 KB (prej 2425; lokalni strežnik brez stiskanja), največje: three.js 197 KB, `cosmetics.js` 60, `hub.js` 54. 30 tekem zapored brez puščanja pomnilnika; izguba konteksta WebGL preživeta. Vse na razvojnem računalniku z vgrajeno grafiko Intel v Chromu brez okna.
    Podatki misij (~15 KB stisnjeno) se še naložijo z menijem; odlog bi zahteval predelavo menija za majhen dobiček.
  - **Dostopnost:** »Večji napisi«, »Ogenj z dvema dotikoma« (tudi za viličar in dron), cela tekma od menija do podelitve samo s tipkovnico, okna vračajo fokus, bralnik zaslona dobi en stavek na potezo. Znak ekipe ostane viden tudi v gneči, prepovedano mesto ima križec, mina utripa največ 3-krat na sekundo. Pregledano s simulacijo treh vrst barvne slepote; kontrast besedila vsaj 4,5 : 1.
    Popravljena napaka: oznaka strani je v oddaljenem pogledu prekrila prvo števko zdravja. Okna `ui.modal` (skupni hub) fokusa ne vračajo; huba ta faza ne spreminja.
  - **Glasba:** šest skladb s plastjo napetosti je povezanih z igro. Uporabnik je 25. 12. 2026 naročil push, da jih preizkusi; **potrditev na posluh še manjka**. Glasba je v svojem commitu, da jo je mogoče umakniti posebej. Izmerjeno: 48–65 s, izris ene ~0,1 s (cilj 1,5), kosi do ~10 ms, 13 dB tišje od srednjega poka, stik zanke brez skoka, brez dolgih not, ki se tepejo z akordom.
  - **V brskalniku** (`?offline=1`, Chrome brez okna): devet misij (vsako poglavje in vse spremenjene) in tri velikosti zaslona, dnevni izziv do izida, ena naprava do podelitve, vadba, karta iz urejevalnika v tekmi proti botu, soba računalnik + telefon + TV z odhodom hosta in osvežitvijo telefona (stanji enaki), konzola brez napak. Testi: 1456 od 1457 v enem polnem zagonu (z glasbo); edini neuspeh je bila meja 150 ms pri sestavi največje karte ob polno obremenjenem procesorju, sam test trikrat zapored 63–70 ms. V brskalniku `tests.html` brez drugih neuspehov, dolga simulacija Patrulje ni bila počakana do konca.
  - **Ob koncu prvega dela je bilo odprto** (zaprto 26. 12. 2026, vnos zgoraj): potrditev glasbe na posluh; iPhone s Safarijem, Android in TV; prava Supabase (napredek na dveh napravah, soba z menjavo hosta, objava karte, dnevni izziv, nakup, `get_advisors`) — čaka uporabnikovo dovoljenje; opombe človeka na misije 2-1 do 5-6; večer s prijatelji januarja 2027 in odločitev o DROP TABLE; push.
- **Faza 15: dnevni izziv, naloge z enim strelom in trgovina (25. 12. 2026)**, `1c852b4`. `VERSION = 12`. **Baza je posodobljena** (migracija `aluminijada_trgovina` 25. 12. 2026, po uporabnikovi potrditvi): dodanih 21 predmetov trgovine, ostalih 135 je nespremenjenih, baza se ujema s katalogom.
  - **Dnevni izziv:** 400 dni od 25. 12. 2026, 2000 tarč, nobena brez okna ±6 kota in ±4 moči. Točke (40 dni): sredina okna 857, Mojster 806 (cilj 600–850), naključno 120 (cilj pod 150).
  - **Krog bližine je 50 enot, ne 120:** pri 120 je naključno streljanje dobilo preveč točk.
  - **Strelišče** je novo polje misije (`pravila.strelisce`); brez njega je stanje enako kot prej, zato so vse posnete rešitve kampanje in zlati odtisi nespremenjeni.
  - **Naloge:** vseh 12 ima posneti rešitvi za ★ in ★★★ (okno ±6/±4 in ±2/±2) in je bilo odigranih tudi v brskalniku. Pri nalogah je priprava poteze 0,4 s namesto 2 s, zato »Ponovi« traja 0,9 s.
  - **Oprema** ne gre v stanje, nastavitve ali odtis; v sobi jo vsaka naprava prebere iz profila igralca na sedežu.
  - **Trgovina, samo branje baze:** 135 obstoječih predmetov iger je enakih katalogu (enak odtis), novih 21 ne zadene nobenega, `public.scores` ni vključena.
  - **Ni preverjeno:** oddaja rezultata, nadaljevanje na drugi napravi in nakup na pravi Supabase, pravi telefon, Safari, `prefers-reduced-motion` v brskalniku. Uporabnik naj izziv odigra tri dni in pove, ali je prelahek.

- **Faza 14b: urejevalnik in karte igralcev (25. 12. 2026)**, `0330d08`. Igralec nariše karto z miško ali prstom, jo preizkusi, objavi in jo igra v sobi. `VERSION = 11`. **Baza je posodobljena** (migracija `aluminijada_karte_igralcev` 25. 12. 2026, uporabnik je SQL potrdil).
  - **Pravice preizkušene na pravi bazi** z začasnimi profili v razveljavljeni transakciji: objava, posodobitev, zamenjava, meja 20, neveljavni zapisi, tuja karta, števec igranj, neposredno pisanje, TV naprava, brez profila, anon. Ostankov ni. Opozorila: za novi tabeli samo običajno »Anonymous Access Policies« (kot pri vseh igrah) in dva še neuporabljena indeksa.
  - **Najdena napaka v skupnem adapterju:** `profiles(...)` je bil pri `_custom_levels` dvoumen (PGRST201), ker `_custom_plays` naredi drugo pot do `profiles`. Seznam skupnosti v živo ni deloval tudi v Krogli in Motoristu. Povezava je zdaj poimenovana (`2cf01e1`).
  - **Nespremenjeno:** posnete rešitve kampanje dajo enak izpis kot prej, zlati odtisi so enaki; vsi testi (1423) so uspešni.
  - **Meritve:** največja možna karta (200 oblik, 1500 točk) ima 20.826 znakov in se sestavi v 61 ms. Pokvarjen zapis je zavrnjen v povprečno 0,3 ms. Karta 15 kB pri 200–260 ms zamika in 10 % izgube: začetek po 0,85 s, najdlje 1,8 s (cilj 3 s). Izris 200 oblik z rastrom do 6,5 ms, torej pri ×4 približno 26 ms (izračunano, ne posnemano).
  - **Pogoj za objavo ima tri poskuse** tekme botov: ena sama se zatakne po naključju (1 od 20 kart). Zadošča, da se konča ena.
  - **Meja v bazi je 32.000 bajtov, ne 24.000:** `jsonb::text` za vsako vejico doda presledek in bi zavrnil tudi veljavne karte. Igra sama dovoli 24.000 znakov.
  - **Razpored mest:** če je karta igralca pretesna za izbrano število kovinarjev, se razmik zmanjša (40, 24, 13, 0); drugje pravilo ostane.
  - **Posebnosti ročnih kart se ne prenesejo** (začetni predmeti ipd.); Sevojno se zaradi traku čez jašek ne da prepisati popolnoma enako.
  - **Ni preverjeno:** igra v brskalniku s prijavljenim igralcem na pravi Supabase (objava, seznam, soba), pravi telefon in tablica, Safari, posnemanje ×4 počasnejšega procesorja, zvok na posluh, tekma človeka na svoji karti do konca (do konca tečejo le testi z boti).
  - **Dnevni izziv (15)** mora svojo karto izbrati sam: `Samodejno` kart igralcev ne izbira.

- **Faza 14a: karte 7–12 (25. 12. 2026)**, `d8e6a4e`. Sevojno, Šibenik, New York, Razvoj, Menza in Pohorje v izbirniku, vsaka z rezervnim ozadjem iz kode; skupaj dvanajst prizorišč in 15 ročnih kart. `VERSION = 10`.
  - **Kampanja se ni premaknila:** vseh 34 posnetih rešitev da enak izpis kot prej, boji 3-1, 3-4 in 3-6 (100 tekem na težavnost) so enaki do zadnje številke, maske kart `k:` varuje test. Misije 3-1 do 3-6 so dobile samo nova ozadja, tudi `k:burja`.
  - **New York ima svojo obliko:** z obliko iz misije so tekme trajale 16 krogov in 19 min. V prizorišču so ulice poplavljene, sobe pod strehami zazidane in najvišjih opor ni; karta misije ostane. Sevojno ima dve mesti več, Šibenik je enak karti misije.
  - **`zacetni`** na zapisu karte (Menza: tri malice) postavi `createGame` brez naključja; mine in sodi se jim izognejo.
  - **Led:** motor led zazna samo pri naklonu pod približno 0,5. Na bolj strmem stojijo stopala z robom na tleh in kovinar ne drsi. Smučišča na Pohorju so zato položnejša, kot jih je opisal prompt; motor je ostal nedotaknjen. To velja tudi za urejevalnik (14b).
  - **Meritve** (Kovinar, privzete nastavitve; 60 tekem, New York 120, Pohorje s 6 in 10 ekipami 20; krepko = zunaj cilja):

    | Karta (ekip) | Krogi | Brez škode | Izločitve z vodo | Minut | Začetnik |
    |---|---|---|---|---|---|
    | Sevojno (2) | 10,5 | 43 % | 42 % | 13,2 | 58 % |
    | Šibenik (2) | 9,2 | 38 % | 51 % | 11,2 | 45 % |
    | New York (2) | 13,0 | 48 % | 42 % | **15,8** | **64 %** |
    | Razvoj (2) | 13,9 | 50 % | **47 %** | **16,9** | 57 % |
    | Menza (2) | 11,5 | 37 % | 22 % | 14,0 | 58 % |
    | Pohorje (2) | 13,9 | 53 % | 49 % | 17,0 | 43 % |
    | Pohorje (6) | 12,3 | 36 % | 44 % | 16,4 | – |
    | Pohorje (10) | 9,8 | – | – | 19,1 | – |

    S 4 ekipami (20 tekem): Sevojno 12,6, Šibenik 9,9, **New York 16,2**, Razvoj 13,1, **Menza 15,3** min. Najmočnejše orožje nikjer ne preseže 19 % izločitev.
  - **Zgrešeno po treh krogih popravkov:** Razvoj ima preveč izločitev z vodo (47 %, cilj 40) in traja 16,9 min; New York 15,8 min in **prednost začetnika 64 %** (120 tekem, prej 63 % v 60), to je največ od vseh kart; Menza s 4 ekipami 15,3 min. Bot tri ali več potez zapored ne naredi škode in ostane na mestu v Razvoju v 4,4 % in v Menzi v 2,3 % potez (cilj 2 %; `m1` 1,5 %, Kovačija 1,9 %).
  - **New York z 10 ekipami** (priporočenih je do 6) nima prostora za mine in sode; tekma teče brez njih. Test to zdaj dopušča samo nad priporočenim številom ekip.
  - **Izbirnik:** predogledi se rišejo, ko pridejo v bližino zaslona; na telefonu sta dva stolpca.
  - **V brskalniku** (`?offline=1`): poteze z boti na vseh šestih, Menza in Pohorje do konca, misije 3-1, 3-3, 3-4 in 3-6, soba v 2 zavihkih z osvežitvijo gosta (enako stanje in malice), TV 1280×720 s telefonom, 375×812, 812×375, blokirane slike (rezerva), zmanjšano gibanje (podtaknjen `matchMedia`). Izris na Srednji je največ 2 % počasnejši od `m1` (7,2–7,4 ms).
  - **AI slike:** prvi, skoraj fotografski sliki Šibenika in Pohorja je uporabnik zavrnil, ker ne pašeta k risanemu terenu; nova ozadja so zato v ploskem risanem slogu (`STYLE` v `art.config.js`), vsako se v igri primerja z različico iz kode in ostane le, če je boljše. Šibenik in Pohorje (drugi poskus, z gondolami in kočo) ter Sevojno, New York, Razvoj in Menza so potrjeni 25. 12. 2026; svetlejše so v igri potemnjene (`SVETLOST` v `view/ozadja.js`). Prvih šest ozadij (faza 11) je na novo narisanih v istem slogu in potrjenih (`d1264a0`).
  - **Testi:** 1398/1398 (v 16 vzporednih delih), pet novih v `tests/aluminijada-karte.js`.
  - **Ni preverjeno:** igra človeka na novih kartah, pravi telefon, Safari, prava Supabase.
- **Priprava sklopa 5 (25. 12. 2026):** pregled kode pred pisanjem promptov 14a–16; igra ni spremenjena.
  - **Odločitve uporabnika:** O18–O20. Opomb o kampanji še ni, zato ima 16 prazno tabelo zanje; razdelek 1 se lahko izvede sam, ko pridejo.
  - **Oznaka karte je v odtisu** (`s.map`), zato bi preimenovanje `k:sevojno` podrlo posnete rešitve. 14a naredi prizorišča kot ločene zapise, karte misij ostanejo. Videz karte ni v stanju, zato se ozadje lahko popravi za oboje; brez svojega ozadja je tudi `k:burja` (3-3).
  - **Objava brez spremembe huba:** offline adapter in RPC po vzoru Krogle zahtevata `map` (seznam) in `size` (do 120 × 160). Svet v celicah po 20 enot (60, 80 ali 120 × 36) gre v te meje.
  - **`jsonb` in Realtime preuredita ključe,** zato so oblike v zapisu karte seznami, oznaka karte pa odtis kanoničnega zapisa.
  - **Soba pozna karto samo po oznaki** (`jeKarta` zavrne neznano), zato 14b doda pošiljanje karte.
  - **Nadzorna plošča** bere dnevno lestvico s semenom natanko `hub.dailySeed()`; naloga `score-3` posluša `score:aluminijada`, zato dnevni izziv v `reportGame` ne sme podati točk.
  - **Vrstni red:** 14a → 14b → 15 → 16. 15 od 14 ni odvisna, a naj ne tečeta hkrati v isti mapi (`VERSION`, meni, nagrade).

- **Priprava sklopa 4 (25. 12. 2026):** pregled kode pred pisanjem promptov 12 in 13; igra ni spremenjena.
  - **Odločitve uporabnika:** O13–O15. Pri odklepanju je izrecno izbral različico brez preskoka.
  - **Zgodba:** Oksid je metlo dobil že na koncu Alu obrambe, zato je predlog, da ga na Aluminijado niso povabili in na koncu dobi še vabilo.
  - **Kovičnik je v kodi samoumeven:** `vRoko`, `startTurn` in `afterFire` ga zapišejo kot rezervo, bot ga izbere brez preverjanja zaloge. Misije z omejeno zalogo bi zato odpovedale; popravi 12.
  - **Največje zdravje** je povsod `s.cfg.hp` (pet mest), zato šef z več točkami potrebuje svoje polje.
  - **Izbiro obrata** soba in nastavitve preverita z iskalnikom `OBRAT`; ko pridejo vanj posebne ekipe, morata preveriti `OBRATI`.
  - **Napredek:** `mergeBags` zavrže neznana imena, zato dobi kampanja svoj slot.
  - **Vrstni red:** kampanja potrebuje Sevojno, Šibenik in New York že v 13, karte pa so v 14. 13 naredi karte za misije, 14 jih dopolni v prizorišča.

- **Faza 11 (24. 12. 2026), pripravljene karte 1–6:**
  - **Odločitve uporabnika:** trakovi tečejo 4 s po strelu; v Kovačiji so ekipe premešane na obeh straneh kladiva; spodkopani stolpi iz rondel ostanejo v zraku; »Samodejno« izbere prizorišče v približno tretjini tekem (samo, če je primerno za število ekip); ozadja najprej dve, nato ostala. **DROP TABLE ostane, kot je** (samo iz zabojev); januarja uporabnik vpraša prijatelje.
  - **Karte:** `data/maps/{livarna,stiskalnica,valjarna,kovacija,skladisce,alcad}.js`. Livarna ima talino namesto vode (ista pravila, svoj videz, zvok in obvestila), Valjarna šest trakov, Alcad strop in dve etaži z zaboji v obeh.
  - **AI ozadja:** vseh šest je uporabnik potrdil 24. 12. 2026 (skupaj 0,58 MB). Prvi poskusi Livarne, Alcada in Stiskalnice so bili zavrnjeni (napisi, fotografska perspektiva, presvetlo); pomagal je opis »čelni pogled, brez napisov, temno«. Valjarna in Skladišče sta v igri dodatno potemnjena (`SVETLOST` v `view/ozadja.js`), ker so bili svetli zvitki videti kot police. Blokirana slika pusti halo iz kode.
  - **Trakovi** (`engine/trakovi.js`): 240 korakov po 0,5 enote (120 enot). Peljejo kovinarje na tleh, mirujoče izstrelke, zaboje, mine in sode; ob steni obstanejo, čez rob padejo. Umiritev počaka nanje, boti jih pri izbiri mesta upoštevajo. Stanje `s.trak` obstaja samo na kartah s trakovi, zato so stari zlati odtisi enaki. `VERSION = 7`.
  - **Izbirnik:** tri skupine (samodejno, prizorišča s predogledom, naključna ozemlja) v meniju in sobi, opozorilo ob neprimernem številu ekip, ob začetku se karta predstavi. Nastavitev »Ozadja: Slike / Klasična«.
  - **Popravljeno med delom:** na kakovosti »Nizka« je hala ostala brez stene; kovinar je na koncu traku obvisel na robu; karte so bile sprva predolge, zato so začetna mesta nižje in bližje sredini.
  - **Simulator** (Kovinar, privzete nastavitve; 60 tekem z 2 ekipama, 6 ekip: 20 tekem v Valjarni in 40 v Skladišču; ❌ = zgrešen cilj):

    | Karta (ekipe) | krogi | cilj | poteze brez škode | cilj | voda ali talina | cilj | ljudje, min | začetnik | ista stran |
    |---|---|---|---|---|---|---|---|---|---|
    | Livarna (2) | 12,8 | 8–14 | 49 % | do 50 | 54 % | 35–60 | 15,3 | 67 % ¹ | 40 % |
    | Stiskalnica (2) | 13,7 | 8–14 | 51 % ❌ | do 50 | 55 % | 30–55 | 16,3 ❌ | 53 % | 53 % |
    | Kovačija (2) | 9,2 | 8–14 | 33 % | do 50 | 30 % | 20–45 | 11,2 | 53 % | 53 % |
    | Alcad (2) | 12,6 | 7–13 | 38 % | do 45 | 14 % | do 20 | 15,1 | 58 % | 70 % |
    | Valjarna (6) | 13,7 ❌ | 7–13 | 41 % | do 60 | 39 % | 25–50 | 18,9 | — | — |
    | Skladišče rondel (6) | 14,7 ❌ | 7–13 | 45 % | do 60 | 40 % | 30–60 | 20,4 | — | — |
    | Valjarna (2) | 15,3 | — | 55 % | — | 41 % | — | 19,5 | 40 % | 37 % |
    | Skladišče rondel (2) | 18,5 | — | 60 % | — | 50 % | — | 22,5 | 50 % | 53 % |

    ¹ V dodatnih 120 tekmah z drugim semenom 57 % (znotraj 95-% intervala 41–59 %), ista stran 52 %, vse drugo enako (12,8 kroga, 50 %, 53 %). V vseh 220 tekmah skupaj ~58 %: majhna prednost začetnika ostaja, na drugih kartah je bila v fazi 10 54 %. Cilj torej v Livarni **ni zanesljivo dosežen**.
  - **Trajanje:** 4 ekipe na M: Livarna 15,2, Stiskalnica 14,3, Kovačija 11,6 min (cilj do 15; Livarna malo čez). 10 ekip na L: Valjarna 17,9, Skladišče 17,7 min (cilj do 20 ✅). Z 2 ekipama sta Livarna (15,3) in Stiskalnica (16,3) malo čez 15 min, L karti pa sta za dva počasni (19,5 in 22,5), zato je priporočenih 4–10 ekip.
  - **Orožja:** na nobeni karti nobeno nima več kot 30 % izločitev; največ Kovičnik v Livarni 22 %, Žebljalnik v Alcadu 20 %, Kolut v Stiskalnici in Pozabljena malica v Kovačiji 19 %.
  - **Boti:** samoizločitev je 0,2–1,3 % potez (največ v Valjarni s 6 ekipami). V Alcadu je kovinar tri svoje poteze zapored brez škode in brez premika obstal 2-krat v 1100 potezah (`m1` 4-krat v 614, Valjarna 14-krat v 684, najdaljši niz 5), torej v hodnikih ne obtiči; v Valjarni je to pogostejše.
  - **Testi:** 1350/1350, 11 novih ali spremenjenih (`tests/aluminijada-karte.js`): preverjanje kart, zlati odtisi vseh devetih, 50 semen, trakovi (120 ± 2, stena, rob, brez strela, posnetek sredi teka), zaboji v obeh etažah Alcada, delež prizorišč.
  - **V brskalniku:** vseh šest kart, Valjarna in Livarna do podelitve, soba v 2 zavihkih z osvežitvijo gosta in odhodom hosta med tekom trakov, TV 1280×720, 375×812 in 812×375, zmanjšano gibanje (posnemano), konzola brez napak. Izris na »Srednja«: m1 8,9, Livarna 8,5, Valjarna 9,0 ms.
  - **Ni preverjeno:** pravi telefon in TV, Safari, prava Supabase, zvoki na posluh, igra ljudi.
- **Faza 10 (24. 12. 2026), orožja 23–30 in veliko ravnovesje:**
  - **Zgradba:** novi `engine/vozila.js` (viličar in dron kot dejanje `s.dej` s telesom v `s.dej.v`), `engine/bots-vozila.js` in `view/vozila.js`. Stanja so navaden JSON: `u.vir`, `u.pos`, `u.kop`, `s.kava`. Novih sporočil v sobi ni. `VERSION = 6`, zlati odtis `4293688104`;
    odtis tekem s prvimi 12 orožji je nespremenjen.
  - **Odločitve (uporabnik je sprejel predloge):** virus lahko izloči; viličar se vozi na daljinca, kovinar ostane na mestu; izločitev kovinarja z Varnostno kopijo strelcu ne šteje, dokler ni dokončna; nov dosežek »Polna omarica« (15 različnih orožij), »Cela omarica« ostane; o orožjih, ki ciljev ne dosežejo, odloči uporabnik.
  - **Krogi uglaševanja** (vsak po 304 tekme na `m1`, 64 z redkimi orožji, 200 z enim dodatnim):

    | Krog | Prej → potem | Razlog |
    |---|---|---|
    | 1 | DROP TABLE pas 30 → 22; Viličar škoda 50 → 60, krater 30 → 32, doseg 52 → 56, odriv 270 → 300, hitrost 110 → 125; Gorilnik škoda 20 → 26; Gasilni aparat škoda 10 → 12, doseg 70 → 82; Posodobitev škoda 10 → 16, doseg 28 → 32. Boti: Kovinar uporablja Padalo, Posodobitev je vrednejša | dodaten DROP TABLE dobi 69 % tekem; viličar 4 % in Padalo 0,1 % izbire |
    | 2 | DROP TABLE pas 22 → 18; Viličar skok 190 → 230; Gorilnik škoda 26 → 30; Gasilni aparat doseg 82 → 92. Boti: Posodobitev še vrednejša, viličar tudi z drugega najboljšega mesta | DROP TABLE 66 %, viličar 6 % |
    | 3 | DROP TABLE pas 18 → 22 in šele od 3. kroga; Gorilnik hitrost 40 → 48; Gasilni aparat odriv 220 → 260 | ožji pas ni pomagal (72 %), zato raje poznejši krog |
    | 4 | DROP TABLE od 4. kroga; Gorilnik zaloga 3 → 4; Gasilni aparat in Stiskalnica zaloga 2 → 3 | DROP TABLE 64 %; orožja ob vodi redko dobijo priložnost |

  - **Tekme po uglaševanju** (2 ekipi, Kovinar; minute so ocena za ljudi):

    | Karta | Tekem | Krogi | Minute | Brez škode | Voda | Osnovna skupaj | Zmage začetnika |
    |---|---|---|---|---|---|---|---|
    | `m1` | 1200 | 10,0 (prej 7,9) | 12,1 | 43 % | 53 % | 38 % | 53 % |
    | Griči | 600 | 9,7 | 11,7 | 37 % | 30 % | 41 % | 54 % |
    | Hala | 600 | 11,5 | 14,0 | 42 % | 28 % | 42 % | 54 % |
    | Zima | 600 | 10,6 | 12,9 | 40 % | 31 % | 42 % | 54 % |
    | Stolpi | 600 | 13,2 | 15,9 | 52 % | 64 % | 43 % | 54 % |
    | `l1` | 60 | 13,4 | 16,2 | 50 % | 58 % | 43 % | 48 % |
    | `s1` | 60 | 12,1 | 14,7 | 50 % | 72 % | 43 % | 50 % |
    | Otoki | 60 | 9,5 | 11,5 | 38 % | 50 % | 37 % | 58 % |
    | Jama | 60 | 11,7 | 13,9 | 50 % | 40 % | 48 % | 57 % |

    4 ekipe (100 tekem) 12,5 min, 10 ekip (30 tekem) 18,3 min. Vodja izmene premaga Vajenca v 98 %, Kovinar Vajenca v 75 %, Mojster Kovinarja v 67 % (po 60 tekem), Vodja Mojstra v 57 % (240 tekem; v prvih 60 50 %).
  - **Vseh 30 orožij.** Karte kažejo izbiro, ko ga bot ima (krepko = pod ciljem: napadalno 2 %, podporno 0,5 %); izločitve in škoda na potezo na `m1`; zadnji stolpec je delež zmag ekipe z enim kosom več (200 tekem, napaka ±7 točk, cilj do 62 %):

    | Orožje | `m1` | Griči | Hala | Zima | Stolpi | Izločitve | Škoda | En kos več |
    |---|---|---|---|---|---|---|---|---|
    | Kovičnik | 18 % | 20 % | 20 % | 19 % | 17 % | 11 % | 18,6 | — |
    | Sodček | 13 % | 11 % | 11 % | 11 % | 12 % | 8,5 % | 21,6 | — |
    | Žebljalnik | 5,7 % | 11 % | 9,1 % | 10 % | 3,7 % | 6,5 % | 37,8 | — |
    | Kovaško kladivo | 2,5 % | 2,7 % | 2,2 % | 2,4 % | **1,8 %** | 8,3 % | 59,9 | — |
    | Žerjavna kljuka | — | — | — | — | — | — | — | 48 % |
    | Rondela | 8,7 % | 7,1 % | 7,3 % | 7,7 % | 9,5 % | 4,1 % | 12,9 | — |
    | Nosilec | 1,8 % | 1,2 % | 1,1 % | 1,4 % | 2,5 % | 0 % | — | 48 % |
    | Pozabljena malica | 5,6 % | 11 % | 7,8 % | 9,2 % | **1,7 %** | 10 % | 69,8 | 50 % |
    | Kolut | 5,7 % | 5,1 % | 5 % | 5,6 % | 4,1 % | 8,3 % | 45,1 | 48 % |
    | Ostružki | 5,5 % | 7,2 % | 7,5 % | 7 % | 5,1 % | 2,8 % | 23,5 | 51 % |
    | Hrošč | 3,6 % | 3,1 % | 3,4 % | 3,4 % | 5,6 % | 8 % | 58,3 | 47 % |
    | VPN | 4,9 % | 3,5 % | 4,5 % | 3,7 % | 7,8 % | 0 % | — | 45 % |
    | Termit | 2,3 % | 2,7 % | 3,8 % | 2,6 % | 5,6 % | 1,4 % | 15,9 | 46 % |
    | Livarski lonec | 5,5 % | 4,4 % | 4,4 % | 3,7 % | 6,2 % | 2,3 % | 23,4 | 50 % |
    | Stiskalnica | 2,1 % | **1,4 %** | **1,1 %** | **1,5 %** | **0,8 %** | 7,8 % | 76,9 | 47 % |
    | Varilni gorilnik | **1,9 %** | **1,5 %** | **1 %** | **1,4 %** | 2,6 % | 2,7 % | 24,9 | 48 % |
    | Gasilni aparat | 2 % | **1,2 %** | **0,7 %** | **1 %** | **0,7 %** | 7,2 % | 81,4 | 48 % |
    | Folija | 14 % | 16 % | 15 % | 17 % | 12 % | 0 % | — | 50 % |
    | Dostava iz oblaka | 6,6 % | 4,8 % | 4,6 % | 4,7 % | 6,8 % | 3,8 % | 30,9 | 49 % |
    | Požarni zid | 3,7 % | 3 % | 3,7 % | 3,5 % | 5 % | 0 % | — | 48 % |
    | Ctrl+Z | 2,3 % | 1,2 % | 1,2 % | 1,3 % | 2 % | 0 % | — | 48 % |
    | Padalo | 1,8 % | 1,2 % | 2,4 % | 1,3 % | 3 % | 0 % | — | 47 % |
    | Virus | 2,7 % | 2,6 % | 3,1 % | 2,9 % | 2,4 % | 0,1 % | 0,8 | 46 % |
    | Posodobitev sistema | 2,2 % | 2,8 % | 3,2 % | 2,9 % | 3 % | 0,3 % | 4,5 | 49 % |
    | Varnostna kopija | 7,2 % | 5,7 % | 6,4 % | 6,9 % | 10 % | 0 % | — | 55 % |
    | Kava iz avtomata | 17 % | 21 % | 22 % | 19 % | 15 % | 0 % | — | 51 % |
    | DROP TABLE | 32 % ¹ | — | — | — | — | 0,3 % | 49 | **66 %** |
    | Mainframe | 38 % ¹ | — | — | — | — | 0,2 % | 54,2 | 57 % |
    | Viličar | 11 % ¹ | — | — | — | — | 0 % | 30,8 | 55 % |
    | Dron | 15 % | 13 % | 17 % | 14 % | 16 % | 6,5 % | 41,5 | 50 % |

    ¹ Merjeno v 120 tekmah na `m1`, kjer imata obe ekipi po en kos (`--daj`). Žerjavno kljuko uporabljata samo Mojster in Vodja izmene. Škoda šteje tudi padec v vodo.
  - **Doseženo:** krogi na `m1`; izločitve (posebno največ 10 %, osnovno 11 % na `m1`); poteze brez škode; voda na kartah s ciljem; trajanje na `m1` (Stolpi 15,9 in `l1` 16,2 min so malo čez 15); izbira redkih; prednost Mainframa in viličarja; težavnosti; Padalo povsod nad 0,5 %.
  - **Ni doseženo:**
    - **DROP TABLE:** ekipa z njim dobi 62 % in 66 % v dveh merjenjih po 200 tekem, skupaj 64 % (cilj do 62). Po štirih krogih ostaja v igri samo iz zabojev; **odloči uporabnik**.
    - **Stiskalnica, Gasilni aparat, Gorilnik:** izbira na skoraj vseh kartah razen `m1` pod 2 % (0,7–1,9 %). Ko jih bot uporabi, naredijo v povprečju 77, 81 in 25 škode, zato so močni ob vodi in redki drugje; dodaten kos ne daje prednosti (47–48 %).
    - Pod 2 % so v manjših tekih še Kovaško kladivo (`l1`, `s1`, Otoki, Stolpi), Malica (`s1`, Stolpi), Posodobitev (`l1`) ter v Jami Termit, Lonec in Virus. Malica ima v Jami 16 % izločitev (60 tekem, cilj 15).
    - **Prednost začetnika je majhna, a resnična:** v 3600 tekmah na petih kartah 54 % (±1,6 točke). Prejšnjih 55–62 % je bilo večinoma naključje. A-B-B-A ni uveden (odločitev O11).
    - **Čas botov:** Kovinar povprečno 124 ms (95 % 178), Mojster 260 (510), Vodja 354 ms (588); cilj 250 in 500 je dosežen samo pri Kovinarju. Kosi nad 5 ms so do 4 na 10.000 in se pri treh ponovitvah istega položaja ne ponovijo (najdaljši 2,8 ms), torej jih povzroča okolje, ne bot.
  - **Ocena trajanja:** `SKODA` 28 → 26 (umerjeno na 2, 4 in 10 ekip); `OKOLI`, `BOT` in krogi dviga vode ostanejo.
  - **Preverjeno v brskalniku (offline):** vseh 8 orožij s tipkovnico, dron z miško in dotikom, viličar z gumbi na dotik; TV 1280×720 z 10 ekipami in več stanji; omarica 375×812, 667×375 in 812×375 brez vodoravnega drsenja; soba v 3 zavihkih, kjer sta se gledalec in host, ki je vozil, po osvežitvi vrnila v isto vožnjo; konzola brez napak. Testi 1340/1340.
  - **Ni preverjeno:** pravi telefon in TV, igra ljudi, Safari in Firefox, zvoki na posluh (tudi ustavitev zanke motorja), prava Supabase; nova orožja razen drona z miško in vsa razen vozil z dotikom.
  - **Vprašanja za preizkus z ljudmi januarja 2027:**
    1. Je vožnja viličarja in drona na telefonu prijetna in ali 10 oziroma 8 sekund zadošča?
    2. Je virus zabaven ali zoprn in ali igralci razumejo, da ga malica ozdravi?
    3. Se DROP TABLE zdi kot sreča iz zaboja ali kot krivica?
    4. Je pri Varnostni kopiji jasno, kdo se bo vrnil, kam in zakaj izločitev še ne šteje?
    5. Je omarica s 30 orožji na telefonu še pregledna in katerih orožij nihče ne uporabi?

- **Faza 09 (24. 12. 2026), orožja 13–22:**
  - **Zgradba:** novi `engine/zid.js`, `zar.js`, `posebna.js` in `dejanje.js` (trajno dejanje `s.dej`, ki ga 10 uporabi za vozili). Kaj orožje potrebuje, piše v podatkih: `cilj` (lega, mesto, nebo, krog), `gumb`, `nadaljuj` (ne konča poteze).
    `s.zar`, `s.zidovi` in `u.fol` so navaden JSON v stanju. Novih sporočil v sobi ni. `VERSION = 5`, zlati odtis `3388426251`. Varovalo v `tests/aluminijada-orozja.js` potrdi, da se tekme s prvimi 12 orožji odigrajo enako kot prej.
  - **Odločitve (uporabnik je sprejel predloge):** Folija ne konča poteze; Požarni zid ustavi tudi lastne strele in izstrelek izgine brez eksplozije; Padalo se odpre z gumbom v zraku, ob hitrem padcu pa samo. Po prvem navedenem predlogu:
    škoda strela, ki porine v vodo, se prišteje strelcu (statistika, naloge); skupine v omarici so Osnovna, Impol, Alcad, Gibanje.
  - **Prej → potem (trije krogi uglaševanja):** Stiskalnica odriv 300 → 240; Gasilni aparat škoda 5 → 10, odriv 280 → 220; Varilni gorilnik škoda 15 → 20; Termit škoda 30 → 35; paketi in kapljice 0,6 s pred padcem pokažejo senco na tleh. Prvih 12 orožij je nespremenjenih.
  - **Tekme** (2 ekipi, Kovinar; minute so ocena za ljudi). »Prej« je motor pred fazo:

    | Karta | Tekem prej / zdaj | Krogi | Minute | Izločitve z vodo | Zmage začetnika |
    |---|---|---|---|---|---|
    | `m1` | 300 / 300 | 9,0 → **7,9** | 10,8 → 9,5 | 50 → 55 % | 59 → 55 % |
    | Hala | 60 / 60 | 10,8 → 10,1 | 13,1 → 12,2 | 24 → 26 % | 52 → 58 % |
    | Stolpi | 60 / 60 | 11,9 → 9,5 | 14,6 → 11,3 | 66 → 64 % | 47 → 62 % |
    | Griči | 60 / 60 | 8,7 → 8,4 | 10,6 → 10,2 | 29 → 31 % | 55 → 58 % |
    | Zima | 60 / 60 | 8,9 → 9,0 | 10,7 → 10,9 | 29 → 30 % | 62 → 57 % |

  - **Nova orožja** (izbira = delež potez, ko ga bot ima; izločitve na `m1`; škoda = povprečje v 200 naključnih položajih):

    | Orožje | Izbira `m1` | Hala | Stolpi | Izločitve | Škoda |
    |---|---|---|---|---|---|
    | Termit | 2,6 % | 3,5 % | 7,0 % | 2,2 % | 22,1 |
    | Livarski lonec | 6,1 % | 6,2 % | 6,7 % | 2,6 % | 21,9 |
    | Stiskalnica | 2,8 % | **0,9 %** | **1,5 %** | 8,0 % | 20,8 |
    | Varilni gorilnik | 2,0 % | **0,3 %** | 2,8 % | 1,6 % | 8,3 |
    | Gasilni aparat | **1,6 %** | **0,4 %** | **1,0 %** | 5,1 % | 15,6 |
    | Dostava iz oblaka | 9,1 % | 8,1 % | 8,8 % | 5,5 % | 25,6 |
    | Folija | 13 % | 13 % | 9,1 % | — | — |
    | Požarni zid | 0,8 % | 1,3 % | 2,2 % | — | — |
    | Ctrl+Z | 1,7 % | 1,2 % | 1,9 % | — | — |
    | Padalo (Mojster, 100 tekem) | **0,2 %** | — | — | — | — |

  - **Doseženo:** delež izločitev (posebno največ 14 %, osnovno največ 24 %), povprečna škoda novih (največ 25,6), minute, voda na vseh kartah (na `m1` točno na meji 55 %), prednost začetnika na `m1` (55 % v 300 tekmah, 50 % je še v intervalu).
  - **Ni doseženo (krepko v tabelah), za veliko ravnovesje v fazi 10:** krogi na `m1` 7,9 (cilj 8–14); izbira Gasilnega aparata povsod, Stiskalnice na Hali in Stolpih ter Gorilnika na Hali pod 2 %; Padalo pod 0,5 %. Stiskalnica in Gasilnik sta orožji za rob vode, zato ju bot
    drugje skoraj ne vzame. Na enega kovinarja sta v `--orozja` pri 85, a stolpec vključuje padec in vodo; neposredna škoda je 25 in 10. V vseh petih tekih začetnik zmaga v 55–62 %: posamezen tek je v okviru naključja, na `m1` je bilo prej enako, smer pa naj faza 10 preveri z več tekmami.
  - **Čas botov** (isti položaji, Mojster in Vodja): povprečje 96 → 117 ms, 95 % 209 → 260 ms (cilj 200 in 400 ✅). Kosi: 99,9 % 4,5 ms, najdaljši 9,3 ms (prej 5,3), torej cilj 5 ms pri redkih kosih **ni dosežen**.
  - **Popravljena napaka iz žive igre:** bot na vrvi je lahko ustavil igro (`moveRope` po tem, ko se je vrv že spustila). **Ctrl+Z:** `build` ne sestavlja več maske znova za vsak poseg `vrni`.
  - **V brskalniku (offline):** vsako od 10 orožij s tipkovnico, miško in dotikom; tekma s 3 boti do podelitve; soba s hostom, igralcem in TV-jem, osvežitev igralca med zidom in med žarom (stanja enaka); »Samo gumbi« pri orožju s tarčo sam pokaže karto;
    omarica 375×812, 667×375, 812×375 in 1280×720 brez vodoravnega drsenja, ploščice vsaj 61×51; konzola brez napak. Testi 1319/1319 (en dolg test je v skupnem teku padel zaradi zastarelega pričakovanja in po popravku uspel).
  - **Ni preverjeno:** igra ljudi, pravi telefon in TV, Safari in Firefox, novi zvoki na posluh, prava Supabase (oblika sporočil je enaka).

- **Priprava sklopa 3 (24. 12. 2026):** pregled kode pred pisanjem promptov 09–11; igra ni spremenjena.
  - **Ctrl+Z podvaja čas:** `build` za vsak poseg `vrni` znova zgradi masko z vsemi prejšnjimi. Izmerjeno na `m1` s 40 kraterji: 10 ms brez njega, 62 ms s štirimi, 428 ms s sedmimi. Popravi ga 09, preden pride orožje v igro.
  - **Dosežek »Cela omarica«** zahteva devet orožij iz stalnega seznama `NAPADALNA`, ne dvanajstih. Seznam ostane, 10 predlaga nov dosežek za 15 različnih orožij.
  - **Orožje s tarčo pomeni v kodi zdaj samo VPN** (preverjanje mesta, predogled, gumb) in vsako orožje razen kljuke konča potezo. 09 to prestavi v podatke in doda splošno trajno dejanje, ki ga 10 uporabi za vozili.
  - **Merilo za prednost začetnika** v promptih je »50 % znotraj 95-% intervala«: pri 300 tekmah je napaka ±6 točk, zato meje 47–53 % ni mogoče potrditi. Nov tek 40 tekem na `m1` (2 ekipi, Kovinar): 8,9 kroga, 10,7 min,
    29,5 škode na potezo, 43 % potez brez škode, 49 % izločitev z vodo; zmage po vrstnem redu 68 : 30, kar je pri 20 postavitvah lahko naključje (300 tekem v fazi 04: 50 : 50). Preveri ga 09.
  - **Teren ne pade:** spodkopan stolp ostane v zraku, zato ima Skladišče rondel tanke plasti namesto rušenja. Novi mehaniki kart sta samo talina (enaka vodi) in trakovi (tečejo 4 s po strelu).
  - 09 in 11 sta neodvisni, a naj ne tečeta hkrati v isti mapi, ker obe spreminjata motor in `VERSION`. Odprte odločitve za uporabnika so na koncu vsakega prompta; brez odgovora velja predlog.

- **Faza 08 (24. 12. 2026), 🟡 čaka uporabnika:**
  - **Preizkus z ljudmi je prestavljen na januar 2027** (uporabnik prijateljev do novega leta ne vidi). Vprašanja za večer pod fazo 07 ostanejo odprta.
  - **Zgradba:** `play/dnevnik.js` iz korakov in dogodkov motorja beleži lastne poteze (kdo je ustrelil, s čim, izločeni, razdalja), `play/nagrade.js` iz končnega stanja sestavi klice huba in jih po enega odčrta iz lokalne vrste, `play/uvod.js` in `view/uvodbar.js`
    vodita prvi obisk. Motor in podatki so nespremenjeni.
  - **Nagrade:** XP 40 za tekmo, +60 za zmago proti strani z vsaj enim človekom, +20 proti botom. Krajša tekma (ocena vsaj desetino pod privzeto) da polovico. Brez lastnega strela tekma ne šteje, tudi če je bil igralec izločen pred svojo prvo potezo.
    Kdor je odšel in ga do konca ni bilo nazaj, ne dobi nič in ne šteje kot igralec. Več ljudi na eni napravi: odigrana tekma brez zmagovalca in brez statistike.
  - **Dosežki (10, dva skrita):** prva-zmaga, v-hladilno, vodja, dva-na-mah, dalec, na-nitki, vsa-orozja, polno-igrisce; skrita sam-v-vodo in vsi-na-malici. **Naloge (8):** vse izvedljive proti botom, `from` 2026-12-25 (ob poznejši objavi popravi datum).
  - **Uvod:** karta M s stalnim semenom, mirna tarča na ~250 enot, veter 5. Korak se zaključi z dejanjem; kdor ustreli prej, preskoči naprej. Kdor pride prek povezave sobe, dobi en list z gumbi. Prvi izbor kljuke, nosilca in VPN pokaže kratko pojasnilo.
  - **Pogoj objave, točka po točki:** cela tekma za 2–10: testi in v brskalniku 2, 3 in 10 ekip do podelitve ✅ · 12 orožij, naključna ozemlja, boti: testi iz faz 03–06, nespremenjen motor ✅ · sobe in prenos hosta: soba treh do nagrade, osvežitev gosta, odhod hosta sredi tekme ✅
    · TV in telefoni: preverjeno v fazi 07, tu samo s testom, da TV ne odda ničesar ✅ · offline ✅ · telefon ležeče in pokonci: 812×375, 667×375, 375×812, 360×640 v emulaciji ✅, pravi telefon ⬜ · konzola brez napak ✅ · uporabnik potrdi ⬜.
  - **Izmerjeno:** gumbi v štirih velikostih ne prekrijejo kovinarja na potezi (3–5 potez na velikost), omarica in podelitev sta brez vodoravnega drsenja, gumbi podelitve so vedno vidni. Nedosegljiv CDN: meni in pravila delata, okno pove, kaj narediti. Testi 1303/1303 (16 novih).
  - **Opaženo, ni spremenjeno:** kdor nasprotnika porine naravnost v vodo, dobi izločitev, škoda tega strela pa se ne prišteje (motor jo šteje ob obračunu). Zmagovalec ima zato lahko »Škoda 0, Izločil 3«. Popravek bi spremenil motor in `VERSION`.
  - **Prava Supabase (24. 12. 2026):** dve tekmi z dvema profiloma, TV-jem in dvema botoma. V prvi se host po vrnitvi ni ujel z ostalimi: **Supabase Realtime med prenosom preuredi ključe objektov**, odtis (`hashGame`) pa je odvisen od njihovega vrstnega reda, zato je vsak `posnetek` padel.
    Offline in navidezno omrežje v testih vrstni red ohranita, zato napake nista pokazala. Popravek: `stanje` v `posnetek` potuje kot besedilo JSON, navidezno omrežje v testih ključe vedno obrne (brez popravka pade 8 testov), `VERSION = 4`.
    V drugi tekmi (35 potez) je po odhodu hosta vodenje prevzel drugi igralec, prvi se je vrnil na isto potezo in zmagal. XP, kovanci, dosežki in statistika so zapisani enkrat na igralca, tudi po osvežitvi, TV nima ničesar. Testni uporabniki in sobi so izbrisani. **Pravilo za naprej:** kar gre v odtis, potuje kot besedilo.
  - **Ni preverjeno:** igra ljudi (januar 2027), pravi telefon in TV, Safari, zvok na napravah, kartica z nalogami na nadzorni plošči v stanju `"live"`.
- **Faza 07 (24. 12. 2026):**
  - **Zgradba:** `net/vloge.js` določi zaslon (`tv`, `krmilnik`, `oboje`) in kdo odloča, `play/cakanje.js` oceni čakanje, `view/razmik.js` razmakne napise. Nova sporočila: `oznaka`, `tempo`, `odmev` (tekma) in `zelja` (lobby). `VERSION = 3`, motor in zlati odtis sta nespremenjena.
  - **Odločitve, ki jih prompt ni določal:** ko je host TV, nastavitve in začetek vodi **prvi igralec na svojem telefonu** (TV nima gumbov); enako odloča o »Preskoči na podelitev«. Ko TV izgine, telefoni po 3 s preidejo v pogled `oboje`; TV se 45 s po podelitvi
    sam vrne na kodo sobe. Oznako postaviš s klikom ali pol sekunde držanja prsta. Telefon v sobi s TV-jem v lobbyju najprej pokaže začetek in ekipe, šele nato kodo.
  - **Zamik strel → TV:** TV predvaja z 9 koraki zaloge namesto 18. V štirih oknih Chroma na istem računalniku 158–166 ms (povprečje 162 ms, 8 strelov, brez zastojev); telefoni drugih 318–401 ms. V navideznem omrežju s 15–45 ms
    povprečje 147 ms, s 40–160 ms in 3 % izgube pa 314 ms (95 % 450 ms, 7 zastojev v testu): na slabem omrežju cilj 250 ms **ni dosežen**, zaloga se podaljša sama. Ob močno obremenjenem računalniku je bil en strel pri 414 ms. Meritev pokaže `?debug=1`.
  - **Promet, 10 igralcev in TV (navidezno omrežje, 54 potez, 17,4 min, povsod enak odtis):** naprava največ 13,2 sporočila/s, soba povprečno 11,2 in največ 15,6 sporočila/s (2,9 kB/s).
  - **Trajanje (simulator, ljudje, 2 kovinarja, 20 s, povprečje po kartah):** 10 ekip 17,7–19,9 min (skupaj ~18,8), 8 ekip 15,2–16,7, 6 ekip 13,1–18,4 (najdlje stolpi). Povprečje je pod 20 min, zato rezerva »15 s in 1 kovinar« **ni uvedena**.
    To so boti z oceno časa za ljudi; pravo čakanje pokaže šele večer.
  - **Popravek iz faze 05:** ob koncu tekme med svojo potezo je igralec dobil lažno sporočilo »Povezava je zastala«.
  - **Preverjeno v brskalniku (offline, Chrome brez okna, vsaka naprava svoj aktiven zaslon):** TV kot host in 3 telefoni, 2 proti 2 z botom do ponovitve in podelitve, nova tekma s telefona; odhod TV-ja (hosta) sredi poteze in sredi leta, vrnitev TV-ja, osvežitev vseh štirih; tekma brez TV-ja; samo boti in preskok (0,4 s);
    oznake (nasprotnik in TV jih ne dobita), orožje vnaprej, »Samo gumbi« z dotiki; proti botom, ena naprava, vadba, gost; TV 1280×720 in 1920×1080 z 10 ekipami, telefon 375×812 in 812×375; konzola brez napak. Testi 1287/1287.
  - **Ni preverjeno:** domače omrežje in prava Supabase, pravi telefoni in TV, Safari, zvok na posluh, vibriranje, igra ljudi (dolžina čakanja, berljivost s kavča).
  - **Vprašanja za večer s prijatelji (odgovori sem pred fazo 08):** Je čakanje predolgo? Je na TV-ju vse berljivo? Je kdo uporabil »Samo gumbi« in oznake?

- **Priprava sklopa 2 (24. 12. 2026):** pregled kode pred pisanjem je spremenil štiri stvari. (1) Različica igre v sobi pride že v 05 in ne po objavi, ker je Vražji gostilni manjkala.
  (2) Posnetek stanja ni po kosih: največje izmerjeno stanje je 13,5 kB (55 potez, 10 ekip), zapis poteze bota 1,1 kB, odtis 3–9 ms, sestava maske ~21 ms (razvojni računalnik).
  (3) Namerjanje zapiše `meri` do 60× na sekundo, zato ga vodja v sobi redči na 20. (4) Telefon ob TV-ju na potezi vseeno pokaže svet: slika na TV-ju je za njim ~300 ms, kar je preveč za vrv.
  `Tekma` združuje vnos, bote, predajo in izris, zato se 05 začne s preureditvijo brez spremembe igre. Led je v motorju, a ga še nobena karta ne uporablja; preveri ga 06. Naslovna slika manjka, doda jo 08.
  05 in 06 sta neodvisni; 07 potrebuje 05, 08 pa obe.

- **Ekipna igra (23. 12. 2026, uporabnik):** prej predvidena kot zavezništva šele v fazi 07, zdaj del faz 03 (pravila in meni), 04 (boti) in 05 (sobe).
- **Načrt (23. 12. 2026):** glede na predlog N29 so spremenjeni objava (po fazi 08 namesto na koncu), vrstni red ekip (krožno namesto A-B-B-A) in
  posnetek terena (seznam posegov namesto stisnjene maske).
- **Faza 01 (23. 12. 2026):**
  - Stanje je JSON, maska (`s.T`) in karta (`s.karta`) sta skriti lastnosti; `attach(stanje, karta)` ju sestavi iz karte in `s.ops`.
  - `vrni` (Ctrl+Z) ne potrebuje shranjene stare maske: sestavi jo iz karte in posegov pred potezo `od`. Vseh pet posegov že dela in je v testih.
  - Številke v `balance.js`: skok 44 visoko in 60 daleč, visok skok 89; težnost izstrelkov je enaka kot za kovinarje; domet pri moči 100 in 45° ~900 enot.
    Zaobljena stopala prestopijo oviro do 9 enot (načrt: 4), klanec se ustavi točno pri 50°.
  - Pri lastnem skoku se padec šteje od mesta odskoka, ne od vrha, sicer bi visok skok na ravnem vzel zdravje.
  - Žebljalnik med streloma dovoli hojo, ne pa menjave orožja. Po hitrem pristanku z vrvi kovinar zdrsi in takrat ne more vreči kljuke.
  - Miška: premik samo namerja; po potegu kot in moč ostaneta, klik ustreli. Orožja brez moči ustreli navaden klik. Na vrvi s tipkovnico gre naslednja kljuka
    pod 45° v smeri gibanja, ker ↑ ↓ navijata.
  - Test ima zlati odtis 20 naključnih tekem (`GOLDEN`); faza 02 ga ne sme spremeniti.
  - Meritve: korak motorja ~0,001 ms, kopija stanja in odtis ~1 ms, izris 0,1 ms. Skriptirani tekmi 3 proti 3: 18 potez s tipkovnico, 27 z dotikom.
  - **Ni preverjeno:** občutek gibanja, vrvi in namerjanja s človekom, pravi telefon, Firefox in Safari (odtis je preverjen samo v V8), FPS v vidnem oknu.
    V razvojnem brskalniku je bilo okno zadušeno.
- **Faza 02 (23. 12. 2026):**
  - Motor, `data/` in zlati odtis so nespremenjeni. Prikaz bere stanje, dogodke in `s.T.dirty`; test primerja odtis pred izračuni prikaza in po njih.
  - Vse sličice (liki, delci, izstrelki, vrv) gredo v en klic iz ene slike z deli, ki jo ob zagonu nariše `deli.js`. Nov obrat potrebuje samo barvo in znak,
    novo orožje pa svoj del v `deli.js` in vrstico v `view.js` (izstrelek).
  - Nizka stopnja ima eno plast ozadja; to je srednja (tovarna z napisom Impol), ker sama daljna deluje prazno.
  - Samodejno znižanje pod 45 FPS: če nižja stopnja ne pomaga, je omejen zaslon (30 Hz, varčevanje), zato se vrne prejšnja.
  - Ponovitev zadnjega zadetka traja nekaj sekund pred kartico s koncem; tap ali tipka jo preskoči. Kartica je spodaj, da so zmagovalci vidni.
  - Izguba konteksta WebGL ustavi uro in motor, po povrnitvi tekma teče naprej iz istega koraka.
  - Kenney: Impact Sounds, Interface Sounds, Music Jingles (18 datotek, 150 KB). Particle Pack ni potreben (dim in iskre so iz kode).
  - Meritve (RTX 5080, 1280×800, izris z branjem slike): Visoka ~1,0 ms, Srednja ~0,6 ms, Nizka ~0,5 ms na sličico; sličica s tremi eksplozijami hkrati
    5,6 ms v Srednji in 17,5 ms v Visoki (prvi zagon), nato spet ~1 ms.
  - **Ni preverjeno:** pravi telefon, šibkejša grafična kartica, dejanskih 60 FPS v oknu (razvojni brskalnik omeji sličice na 30), Firefox in Safari,
    zvok na posluh in občutek pri igri z ljudmi. Zmanjšano gibanje je preizkušeno s podtaknjeno nastavitvijo v strani, ne v sistemu.
- **Faza 03 (23. 12. 2026):**
  - Vrstni red: strani se menjajo, znotraj strani se menjajo ekipe, znotraj ekipe kovinarji. Krog se konča, ko je bila na vrsti vsaka živa ekipa; pri neenakih
    straneh pride manjša stran v krogu večkrat na vrsto in zato dobi več kovinarjev (skupaj na stran približno enako, na karti največ 20).
  - Orožja zdaj: Kovičnik, Sodček, Žebljalnik, Kovaško kladivo, Žerjavna kljuka, Rondela, Nosilec, Pozabljena malica, Kolut, Ostružki, Hrošč, VPN
    (tipke 1–9 so prvih devet). Ekipa, ki začne tekmo, v prvi potezi nima VPN. Nosilec se vrti v osmih smereh (po 22,5°).
  - Karte: `s1` Stolpa, `m1` Dvorišče, `l1` Tovorna postaja; »Samodejno« izbere po številu ekip. Zaboj pristane samo na ravnih tleh, sicer bi drsel v vodo.
  - Zlati odtis je namerno nov (`1076800099`), ker ima stanje strani, predmete in nova pravila. Faza 04 ga sme spremeniti le z razlogom.
  - **Trajanje** (ocena, ne meritev: 28 škode na potezo, igralec porabi 60 % časa): privzetki iz načrta dajo 2 ekipi 14 min, 4 ekipe 24, 6 ekip 26, 10 ekip 27.
    Cilj (15 in 20 min) je od štirih ekip naprej **zgrešen**. Predlog je gumb »Krajša tekma« v meniju: 14, 13, 16 in 17 min
    (3–4 ekipe: 2 kovinarja in 30 s; 5–6: 2 in 20 s, voda po 8. krogu; 7–10: 2 in 15 s, voda po 3. krogu). Privzetki ostanejo iz načrta;
    simulator v fazi 04 naj izmeri resnično škodo na potezo, nato se odloči, ali predlog postane privzet.
  - »Skupaj proti botom« je v meniju viden in izklopljen, vklopi ga faza 04.
  - Meritve: korak motorja 0,002 ms z 20 kovinarji na karti L; v vidnem oknu na razvojnem računalniku 240 FPS (812×375), izris ~0,8 ms.
  - Past pri preizkušanju: v skritem podoknu brskalnik sličice zaduši na ~1 na sekundo in ob pospešeni zanki obvisi; podokno mora biti vidno.
  - **Ni preverjeno:** igra z ljudmi (ravnotežje novih orožij, trajanje), pravi telefon, Firefox in Safari, zvok na posluh. V brskalniku je bila do podelitve
    odigrana tekma 2 proti 2 s samodejnim igralcem; tekma z 10 ekipami je bila v brskalniku samo začeta, do konca pa odigrana v motorju.
- **Faza 04 (24. 12. 2026):**
  - Bot (`engine/bots.js`) potezo načrtuje na kopiji stanja in vrne običajen zapis vnosov; motor zanj nima posebnih poti. `zapis.js` je zato v `engine/`.
    Napako roke dobi šele končni strel, umik pa izbere po tem, kaj se po strelu res zgodi. Računanje je ~0,1 s na potezo na razvojnem računalniku, po največ 5 ms na sličico.
  - Vrv uporabljata Mojster in Vodja izmene. Nov ukaz `konec` med umikom skrajša poteze botov; gumba za ljudi še ni.
  - Meni: zavihek »Proti botom« (1–9 botov, težavnost za vsakega ali vse, vse postavitve), na eni napravi lahko vsako ekipo vodi bot, »Skupaj proti botom« dela. Sam proti
    botom igraš brez kartice za predajo. Potezo bota pospešiš (2×, tudi s preslednico) ali preskočiš do obračuna.
  - **Orožja prej → potem:** Žebljalnik 2 × 20 → 2 × 24; Kladivo 25 → 32; Rondela 35 → 40, doseg 34 → 38; Malica 70 → 65, doseg 75 → 72, odriv 340 → 290;
    Kolut 55 → 48, doseg 44 → 42, odriv 250 → 170; Ostružki in drobec 13 → 18, doseg 26 → 30; Hrošč 40 → 48, doseg 45 → 48, odriv 240 → 260, hitrost 70 → 85.
    Kovičnik in Sodček sta nespremenjena. Prej (Mojster, 50 tekem na M): Malica 17 % in Kolut 16 % izločitev, Hrošč pa le okoli 2 %.
    Vmes so se izboljšali tudi boti, zato razlika ni samo posledica številk orožij.
  - **Tekme (boti Kovinar, privzete nastavitve; »ljudje« je ocena s 60 % časa poteze):**

    | Ekipe, karta | Tekem | Krogi | Minute ljudje (90 % pod) | Sami boti | Zmage po vrstnem redu |
    |---|---|---|---|---|---|
    | 2, M (privzeto) | 300 | 9,3 | 11,3 (17,6) | 3,0 | 50 / 50 |
    | 2, S | 100 | 12,8 | 15,5 (24,7) | 3,7 | 53 / 47 |
    | 2, L | 100 | 13,4 | 16,1 (25,0) | 3,8 | 55 / 44 |
    | 3, M | 51 | 7,2 | 10,5 (16,4) | 2,9 | 31 / 41 / 27 |
    | 4, M | 100 | 8,3 | 10,9 (16,2) | 3,9 | 32 / 20 / 22 / 26 |
    | 2 proti 2, M | 40 | 8,2 | 11,7 (18,2) | 4,1 | 45 / 55 |
    | 6, L | 20 | 10,6 | 14,7 (17,9) | 6,6 | premalo tekem |
    | 10, L | 30 | 9,3 | 19,5 (22,7) | 8,8 | premalo tekem |

  - **Trajanje:** s prejšnjimi privzetki je simulator izmeril 16 min (2 ekipi), 25,6 (4) in 26,5 (10), torej se ocena iz faze 03 potrdi. Novi privzetki: 2 ekipi 3 kovinarji in 45 s;
    3 ekipe 2 in 45 s; 4 ekipe 2 in 30 s; 5–6 ekip 2, 20 s, voda po 8. krogu; 7–10 ekip 2, 20 s, voda po 3. krogu. Čas in voda sledita številu **ljudi**, ker boti porabijo ~10 s.
    Povprečje doseže cilj, **najdaljša desetina tekem ga preseže** (na karti M do ~18 min pri 2–4 ekipah, na L do ~23 pri 10). **Dve ekipi na ročno izbranih kartah S in L cilj zgrešita že v povprečju** (15,5 in 16,1 min, najdaljša desetina 25 min); samodejna karta za dve ekipi je M. Če ljudje zadevajo slabše od Kovinarja, bo daljše.
    »Krajša tekma« je zdaj še približno pol krajša od privzetih.
  - **Prednost začetnika:** prvi teki so kazali 56–59 % zmag, a so vsi uporabljali ista začetna mesta. Simulator zdaj vsako postavitev odigra z vsako stranjo kot prvo in prednost
    izgine. Poskusno pravilo »polovična škoda v prvi potezi« je zato odstranjeno. Tek na karti S je bil izmerjen še z njim (vpliva samo na prvo potezo).
  - **Cilji ravnovesja:** nobeno posebno orožje nima čez 15 % izločitev, osnovna največ 24 %. Kladivo je na S izbrano v 1,2 % potez (cilj 2 %), drugje 2,4–3,7 %.
    Povprečje krogov pri 3 ekipah (7,2) je pod 8, cilj 8–14 pa velja za dve ekipi. Pri 2 ekipah na L je začetnik na 55 % v 100 tekmah, kar je v okviru naključja.
  - Zadetki Kovičnika proti mirni tarči na srednji razdalji (200 strelov): Vajenec 28 %, Kovinar 46 %, Mojster 68 %, Vodja izmene 84 %. Vodja premaga Vajenca v 40 od 40 tekem.
  - Zlati odtis je nov (`3865122020`) zaradi številk orožij. Testi igre 57/57 (celotni testi repoja niso bili pognani, po navodilu samo ta igra).
  - Brskalnik (samodejni igralec na mestu človeka): tekme z 1, 3 in 9 boti do konca, 9 botov tudi skupaj proti eni ekipi; med razmišljanjem nobene sličice nad 50 ms (najdaljša 17 ms).
    Poteza s pravimi tipkami je preizkušena v 2 proti 2.
  - **Ni preverjeno:** ali se boti zdijo človeški in ali so težavnosti prave (človek), dejansko trajanje z ljudmi, pravi telefon (hitrost računanja), Firefox, zvok na posluh.
- **Faza 05 (24. 12. 2026):**
  - **Zgradba:** `Tekma` riše in bere stanje, potek pa vodi `play/potek.js` (ena naprava) ali seja iz `net/protokol.js` (soba); viri vnosa so v `play/viri.js`. Motor je nespremenjen, zlati odtis je isti.
    Različica je `VERSION = 1` v `engine/version.js`: poveča jo vsaka faza, ki spremeni motor, orožja, karte ali sporočila.
  - **Odločitve, ki jih načrt ni določal:** epoha je en sam naraščajoč števec za celo tekmo (ne za vsako potezo posebej); pri enakem mandatu dveh hostov velja manjši uid; če host molči 8 s, ga
    prevzame naslednji prisotni, vsak nadaljnji 3 s pozneje; paket ponovi zadnjih 12 korakov; ukaze čisti samo `ocisti` v `net/trak.js`. Kdor pride med tekmo, gleda in dobi sedež v naslednji.
    Vodja poteze, ki med svojo potezo osveži stran, jo dobi nazaj, če se vrne pred prevzemom (4–5 s); sicer jo dokonča bot in igralec dobi naslednjo.
  - **Meritve:** vodja poteze pošlje največ 11,2 sporočila in 2,7 kB na sekundo (cilj 12 in 3 kB). Navidezno omrežje: 3 naprave, 50–400 ms, 10 % izgube, podvojena in premešana sporočila,
    30 tekem z odhodom vodje, hosta ali obeh na naključnem koraku (skupaj 211 prevzemov): v vseh isti odtis in nobenega opozorila o razliki.
  - **Odtis med brskalniki:** tri tekme botov z 2, 3 in 4 ekipami na treh kartah dajo v Firefoxu 150 in v V8 (Node) enak odtis po vsaki potezi.
  - **V brskalniku** (3 zavihki, offline): vstop s kodo in s povezavo, 2 proti 2 (trije ljudje in bot) do podelitve in druga tekma v isti sobi. Odhod vodje sredi poteze: bot prevzame po 4 s. Odhod hosta in vodje med
    letom izstrelka: »Čakam na povezavo …« po 2 s, nov host po 5,5 s, let se konča povsod enako. Vrnitev po več kot 30 s in osvežitev sredi svoje poteze delujeta. Tekmo je namesto ljudi igral samodejni igralec.
  - **Past pri preizkušanju:** zavihek v ozadju ne dobi niti prve sličice, zato je do prve vidne slike prazen; tekma (ura v delavcu) medtem teče.
  - **Ni preverjeno:** pravi telefon, Safari, prava Supabase (zakasnitev, omejitev sporočil, presence), igra ljudi na več napravah, FPS v sobi, zvok in vibriranje ob »Na vrsti si«.
- **Faza 06 (24. 12. 2026):**
  - **Zgradba:** `engine/ozemlja.js` sestavi karto iz obstoječih oblik (nova oblika v `terrain.js` ni bila potrebna), izbere začetna mesta in jo preveri. `karta(id)` in `jeKarta(id)` v `data/maps/index.js` poznata
    ročne karte in kode `o:<vrsta>:<s|m|l>:<seme>`; zadnjih 16 ozemelj ostane v spominu. Izbira karte (`play/karta.js`, `izberiKarto` v `play/nastavitve.js`) je »Samodejno«, vrsta, ročna karta ali koda. `VERSION = 2`.
  - **Odločitve, ki jih načrt ni določal:** velikost je M do 4 ekip in L od 5 naprej (S samo prek kode); če na ozemlje iz kode vsi kovinarji ne gredo, dobi isto seme večjo velikost. Vsaka nova tekma dobi novo ozemlje,
    na podelitvi je »Isto ozemlje«. Zima ima vedno vsaj dva ledena klanca in belo »travo«. Nad jamo je do roba slike zemlja.
  - **Meja zapolnjenosti** je po vrstah: griči in zima 25–60 %, otoki, stolpi in hala 20–55 %, jama 30–68 % (spodnja meja 25 % je bila za otoke in halo previsoka).
  - **Popravek motorja:** zaboji so tla iskali z vrha sveta in v jami ne bi nikoli padli; zdaj iščejo pod stropom. Na ročnih kartah se nič ne spremeni (isti zlati odtis). Led deluje: počasen zagon, drsenje, skok, boti.
  - **Zanesljivost:** 200 semen na vrsto (1200 kart) prestane preverjanje brez varne oblike. Prvi poskus uspe pri jami in stolpih skoraj vedno, pri hali v ~98 %, pri gričih, otokih in zimi v 80–88 %; najslabše je bil
    potreben sedmi poskus. Izdelava s preverjanjem traja v povprečju 25–45 ms, najdlje ~170 ms (cilj 150 ms redko preseže karta z več poskusi), zato je ni treba deliti na kose.
  - **Simulator (Kovinar, 2 ekipi po 3, M, po 40 tekem; v oklepaju 4 ekipe, po 12 tekem):**

    | Karta | krogov | poteze brez škode | izločitve z vodo | ljudje, min |
    |---|---|---|---|---|
    | Dvorišče (M, ročna) | 8,9 (8,4) | 43 % (43 %) | 49 % (51 %) | 10,7 (11,0) |
    | Tovorna postaja (L, ročna) | 14,9 | 64 % | 56 % | 18,0 |
    | Griči | 8,3 (7,8) | 35 % (27 %) | 27 % (14 %) | 10,1 (11,0) |
    | Otoki | 8,6 (7,7) | 42 % (32 %) | 52 % (29 %) | 10,4 (10,6) |
    | Jama | 9,4 (7,2) | 43 % (26 %) | 36 % (25 %) | 11,2 (9,7) |
    | Stolpi | 11,9 (11,2) | 58 % (56 %) | 68 % (72 %) | 14,5 (15,4) |
    | Hala | 10,9 (7,7) | 44 % (27 %) | 20 % (20 %) | 13,3 (10,4) |
    | Zima | 10,5 (8,4) | 45 % (31 %) | 30 % (15 %) | 12,6 (11,7) |

    Krogi in poteze brez škode so med ročnima M in L ali malo pod M, zato oblik po simulatorju nismo spreminjali. **Odstopa delež vode:** stolpi 68–72 % (kdor pade s stolpa, pristane v vodi), hala, griči in zima pa precej manj kot ročne karte.
    Meritev Zime je izpred zadnjega popravka, ki je zagotovil vsaj dva ledena klanca.
  - **Začetno mesto tekme ne odloči:** ista stran dobi obe tekmi iste postavitve v 25–60 % parov (po 20 parov, dve semeni na vrsto; čista sreča 50 %). Kdor začne, zmaga pri teh vrstah v 40–68 % (skupaj 57 %, ročna M v istem merjenju 49 %).
  - **V brskalniku:** vse vrste v igri z boti, otoki do podelitve, »Isto ozemlje« in »Novo ozemlje«, koda v meniju, premoru in na podelitvi; soba v 2 zavihkih z enako masko, tudi po osvežitvi gosta s kraterji; 375×812 (meni) in 812×375 (igra), konzola brez napak.
  - **Ni preverjeno:** igra ljudi na teh ozemljih, pravi telefon, Safari, soba s staro in novo različico, odtis ozemlja v Firefoxu.
- **Po preizkusu na telefonu (24. 12. 2026):** uporabnik je moč s potegom in gumboma + in − zavrnil: na dotik je zdaj držanje »Ogenj«, poteg je samo smer. Gumb »Končaj umik« je bil odveč in je odstranjen, umik se izteče sam (tipka K ostane). Drugih pripomb ni bilo; za `"live"` še ni izrecne potrditve.
- **Objava (24. 12. 2026):** uporabnik je po preizkusu na telefonu potrdil `"live"`. Držanja »Ogenj« po popravku na pravem telefonu še ni potrdil. Ostaja nepreverjeno: Safari, pravi TV, igra ljudi (januar 2027). Naslednje: prompti za sklop 3 (faze 09–11).
- **Faza 12: kampanja 1–2 (25. 12. 2026)**, `64af594`, `4a07f07`. Okvir misij, 12 misij z 2 šefoma, napredek v slotu `kampanja`, nagrade in dosežka Prvi šiht ter Ogenj v peči. `VERSION = 8`; zlati odtisi navadnih tekem so nespremenjeni.
  - **Nebojne misije:** vse imajo posneto rešitev za ★ in ★★★, dva zagona data isti odtis. Potez za ★ / ★★★: 1-1 2/1, 1-2 4/3, 1-3 5/3, 1-4 3/1, 2-2 1/1, 2-3 7/3, 2-4 5/4.
  - **Boji** (100 tekem na vrstico, igralčevo ekipo vodi bot; 1-5 in 1-6 po zaostritvi z drugim semenom):

    | Misija | Kovinar | Vajenec | Mojster | ★★★ pri Mojstru | Minut (Kovinar / Vajenec) |
    |---|---|---|---|---|---|
    | 1-5 Prva tekma | 94 % | 58 % | 96 % | 58 % | 3,4 / 4,0 |
    | 1-6 Šef: Izpit | 86 % | 67 % | 95 % | 54 % | 3,9 / 4,6 |
    | 2-1 Vroča tla | 85 % | 47 % | 89 % | 54 % | 6,2 / 7,8 |
    | 2-5 Varuj peč | 93 % | 96 % | 99 % | 56 % | 3,3 / 3,5 |
    | 2-6 Šef: Zajemalka | 77 % | 37 % | 95 % | 53 % | 8,3 / 11,2 |

    Čakanje na bote je v povprečju 7–9 s.
  - **Zgrešeno:** 2-6 pri Vajencu traja 11,2 min (cilj 10); 1-6 pri Kovinarju 86 % (cilj do 85, v okviru napake). Okno strela: 1-2 tretja tarča −6/+5 moči (cilj ±6), 1-3 druga tarča ±3 moči (cilj ±4), rondela −6/+5 kota. Pri 2-2 je okno za ★ široko, za ★★★ ozko (v okolici izbrane rešitve −9/+2 kota, −4/+1 moči).
  - **Popravljeno med preverjanjem:** atlas sličic je bil pri misijah poln in je zadnje dele izpustil; platno se zdaj po potrebi podaljša. Pri 2-2 je tretji sod v jami, zato ★★★ uspe pri 62 od 290 uspešnih strelov (prej 6 od 285).
  - **V brskalniku** (`?offline=1`): vseh 12 misij od kartice do izida (nebojne s posnetimi rešitvami, boji z botom na mestu igralca), namig po treh neuspehih, osvežitev sredi misije, gost, premor, dva zavihka istega igralca, 1-2 v celoti z dotikom (★★★), zmanjšano gibanje za učinke v igri, navadna tekma in soba v 2 zavihkih, 375×812, 812×375 in 1280×720.
  - **Ni preverjeno:** dotik pri ostalih vrstah misij, zmanjšano gibanje pri animaciji zvezdic, pravi telefon, Safari, zvok na posluh, prava Supabase, ali so misije ljudem razumljive.
- **Faza 13: kampanja 3–5 (25. 12. 2026)**, `32cb8d0`. Še 18 misij s tremi šefi, rjavci, Mojster Oksid in konec zgodbe; skupaj 30 misij in 90 zvezdic. `VERSION = 9`; zapis napredka iz faze 12 ostane veljaven. Uporabnikovih pripomb na misije 1-1 do 1-6 do izvedbe ni bilo.
  - **Vseh 30 misij.** Nebojne: posneta rešitev za ★ / ★★★ v potezah, dva zagona data isti odtis. Boji: 100 tekem na polje, igralčevo ekipo vodi bot; »sami« pove, kolikokrat zmagajo zavezniki, če igralec nič ne naredi. Minute so ocena za en poskus (Kovinar / Vajenec).

    | Misija | Potez ★ / ★★★ | Kovinar | Vajenec | Mojster | Sami | Minut |
    |---|---|---|---|---|---|---|
    | 1-1 · 1-2 · 1-3 · 1-4 | 2/1 · 4/3 · 5/3 · 3/1 | | | | | |
    | 1-5 Prva tekma | | 94 % | 58 % | 96 % | | 3,4 / 4,0 |
    | 1-6 Šef: Izpit | | 86 % | 67 % | 95 % | | 3,9 / 4,6 |
    | 2-1 Vroča tla | | 85 % | 47 % | 89 % | | 6,2 / 7,8 |
    | 2-2 · 2-3 · 2-4 | 1/1 · 7/3 · 5/4 | | | | | |
    | 2-5 Varuj peč | | 93 % | 96 % | 99 % | | 3,3 / 3,5 |
    | 2-6 Šef: Zajemalka | | 77 % | 37 % | 95 % | | 8,3 / 11,2 |
    | 3-1 Domači trak | | 96 % | 69 % | 100 % | 1 % | 6,9 / 9,4 |
    | 3-2 · 3-3 · 3-5 | 5/3 · 5/4 · 4/1 | | | | | |
    | 3-4 Nekaj iz morja | | 70 % | 56 % | 83 % | 18 % | 4,3 / 4,5 |
    | 3-6 Šef: Delovodja korozije | | 80 % | 61 % | 96 % | 0 % | 9,9 / 12,8 |
    | 4-1 · 4-2 · 4-4 · 4-5 | 7/3 · 5/3 · 4/3 · 5/3 | | | | | |
    | 4-3 Požarni zid | | 99 % | 98 % | 87 % | 13 % | 3,0 / 3,2 |
    | 4-6 Šef: Oksidni velikan | | 97 % | 81 % | 97 % | 0 % | 8,8 / 10,6 |
    | 5-1 Vsi obrati skupaj | | 66 % | 33 % | 83 % | 0 % | 9,7 / 10,3 |
    | 5-2 · 5-3 · 5-5 | 1/1 · 6/11 · 6/6 | | | | | |
    | 5-4 Obramba pokala | | 79 % | 59 % | 94 % | 4 % | 4,1 / 4,2 |
    | 5-6 Šef: Rjasti kolos in Oksid | | 62 % | 44 % | 79 % | 0 % | 7,3 / 8,5 |

    Vrstice poglavij 1 in 2 so iz faze 12 in niso ponovno merjene; posnete rešitve držijo tudi z `VERSION = 9`.
  - **Zgrešeno:** 4-6 je pri Kovinarju prelahek (97 %, cilj do 85) in pri Vajencu predolg (10,6 min, cilj 10); 3-6 pri Vajencu 12,8 min; 3-1 (Vajenec 9,4) in 5-1 (9,7 / 10,3) čez 8 min. »Brez izgubljenega kovinarja« je pri 4-6 (2–3 %) in 5-6 (11 %) za bota skoraj nedosegljiv, zato je teh dveh zvezdic malo. Okno strela 3-3: četrta tarča −4/+3 moči (cilj ±4). Trajanje cele kampanje (cilj 2,5–4 h) je le ocena: en poskus vseh 13 bojev traja okoli 80 min.
  - **Odstopanja od prompta:** 4-1 ima svojo karto `k:tema` (Alcad s tremi stopnicami, sicer zgornja etaža ni bila dosegljiva); pri 5-5 zadnji ujeti šteje na koncu zadnje poteze; velikan ima 280 zdravja in krajšo hojo; tretji val pri 3-4 je en rjavec manj.
  - **Slike zgodbe:** osem slik (Codex, 1,1 MB) je uporabnik potrdil 25. 12. 2026; brez slik igra pokaže prizore iz kode. `uvod-1` je bila naročena trikrat (napis na tovarni, manjkajoči čevlji), `uvod-4` dvakrat (napis na znački).
  - **V brskalniku** (`?offline=1`): vseh 18 misij od kartice do izida (nebojne s posnetimi rešitvami, boji z botom na mestu igralca), konec, podelitev in napisi; pri 3-6, 4-6 in 5-6 po dve potezi z navideznim dotikom (hoja, smer, držanje »Ogenj«); tema 4-1 pri nizki kakovosti in na telefonu; manjkajoče slike pokažejo rezervo; zmanjšano gibanje (podelitev brez konfetov, blažja tema); soba v 2 zavihkih z enakim stanjem po petih potezah; 375×812, 812×375 in 1280×720. Izris 5-1 na Srednji: rjavci niso počasnejši od kovinarjev (razlika v okviru šuma, okoli 6,5 ms).
  - **Ni preverjeno:** igra človeka (težavnost, razumljivost, trajanje), cele misije z dotikom, pravi telefon, Safari, zvok na posluh, prava Supabase. V ozadju Šibenika in New Yorka je še tovarna s tablo Impola; prizorišči naredi faza 14.
