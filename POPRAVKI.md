# Popravki in izboljšave (pregled 21. 12. 2026)

Pregled Arkane, portala in dela drugih iger ob prehodu na Opus 5.6. Tu so izboljšave **obstoječega**; nove igre so v
[`PREDLOGI-IGER.md`](PREDLOGI-IGER.md), grafični demi v [`TECH-DEMOS.md`](TECH-DEMOS.md), AI slike v
[`PREGLED-GRAFIKE.md`](PREGLED-GRAFIKE.md), prompti v [`prompts/README.md`](prompts/README.md).

**Oznake:** ⬜ odprto · 📝 prompt napisan · 🟡 delno · ✅ narejeno (dopiši commit).

**Obseg pregleda:** offline kot gost, 1440 × 860. Arkana: meni, izbira treninga, začetna roka in začetek dvoboja (ta tudi
375 × 812). Nadzorna plošča; meniji Krogle, Skokov, Ladjic in Gneče; začetek skoka in nivoja 1-1 v Gneči.
**Ni preverjeno:** cel dvoboj, spletni deli (zbirka, kampanja, tržnica, sobe), vožnja v Krogli, ostale igre, pravi telefon.

## Vrstni red

| # | Stanje | Kaj | Kje | Obseg |
|---|:---:|---|---|---|
| 1 | ✅ | Meni (A1), izbira decka (A3), miza (A2) in šumniki (P1) | Arkana, hub | srednje |
| 2 | ✅ | Učinki po elementih (A4) in glasba (prompt 103) | Arkana | srednje–veliko |
| 3 | ✅ | Prenova huba (P4), nato meniji iger (P2) | hub, igre | srednje–veliko |
| 4 | ✅ | Skupna grafična osnova (G1), Gneča (G2) in Skoki (G3); nadgradnja three.js: »3D igre« | `shared/gfx/`, igri | veliko |
| 5 | ⬜ | Pohod (A6) ali Senčno gledališče (`TECH-DEMOS.md`, 5) | Arkana / nova igra | veliko |

Ostale točke (P3, G1a) se lahko naredijo kadarkoli.

## Arkana

- ✅ **A1. Meni.** *Narejeno 21. 12. 2026:* `ui/menu.js` — pokrajina dneva, ploščice s slikami kart (Igraj, Zbirka), pomoč in nastavitve.
  Prej: Neonski gumbi se ne ujemajo s slikanimi kartami. Ilustriran vhod v deželo: glavna dejanja (Kampanja,
  Dvoboj, Trening, Uganka dneva) ločena od zbirke (Paketki, Album, Decki, Tržnica) in nastavitev.
- ✅ **A2. Večja miza na namizju.** *Narejeno 21. 12. 2026 (`a3653a8`):* od širine 1100 px so imeni, faza, gumbi in namig v levem stolpcu;
  širina mesta 75 → 111 px (1440 × 860), 52 → 89 px (1280 × 720), 109 → 144 px (1920 × 1080). Telefon, TV in 2 proti 2 enaki. Prej: Pri 1440 × 860 so mesta za bitja široka ~75 px, ob straneh pa je veliko praznega
  prostora. Velikost omejuje višina (`DuelView.fit()` v `ui/board.js`): glava, trak gosta, vrstica faze in namig jemljejo
  prostor. Predlog: med dvobojem skrčiti glavo, namig in fazo premakniti v stranski stolpec, »Konec poteze« ob mizo.
  Merilo: opazno širša mesta, brez drsenja, telefon 375 × 812 ostane tak ali boljši. TV in 2 proti 2 preveriti posebej.
- ✅ **A3. Izbira decka.** *Narejeno 21. 12. 2026:* skupna kartica (`ui/deckcard.js`) v turnirskem večeru, dvoboju s prijatelji
  (tudi 2 proti 2), treningu in pri začetnem decku: glavna karta, element, slog, krivulja ravni, opis, pri pripravljenih deckih
  zahtevnost. Nasprotnikov deck v treningu je strnjen v eno vrstico. Od 22. 12. 2026 tudi v kampanji (nedovoljen deck je siv, z
  razlogom). Predloge v zaslonu »Decki« so še besedilo.
- ✅ **A4. Učinki po elementih.** *Narejeno 21. 12. 2026 (`74b415e`):* plast WebGL2 `ui/fx.js` + `ui/fx-glsl.js`; stare animacije so
  rezerva. Opis: `games/arkana/README.md`, »Učinki po elementih«. Nastavitev »Učinki« (tudi samodejno znižanje).
  Prej: Napad, urok in uničenje imajo skoraj enako animacijo za vse karte (`animate`,
  `postAnimate`, `bigSummon` v `ui/board.js`). Plast WebGL čez mizo: ogenj, voda, zemlja, veter, svetloba, senca, razpad
  karte; svoj prihod za legendarna bitja. Obvezno: zdajšnje animacije kot rezerva, »Hitro«, `prefers-reduced-motion`, telefon.
- ✅ **A5. 3D odpiranje paketkov.** *Narejeno 22. 12. 2026 (`3f43e04`):* paketek in trganje v WebGL2
  (`ui/pack3d.js`), karte HTML z debelino in močnejšim odsevom, daljši trenutek po elementu; obred s CSS ostane rezerva. Opis:
  `games/arkana/README.md`, »3D odpiranje paketkov«.
- ⬜ **A6. Pohod.** Kampanja, v kateri deck sestavljaš sproti (točka 89 v `PREDLOGI-IGER.md`). Motor, boti in karte
  obstajajo; novi viri isker morajo skozi `tests/arkana-econ-sim.js`.

Od že napisanih promptov sta prednostna **103 glasba** in **100 turnirski večer** narejena; odprta sta 101 draft in 102 zgodbe kart.

### Ne zdaj: močnejši bot

Izmerjeno 21. 12. 2026: Mojster premaga Vešča v 315 od 480 dvobojev (65,6 %); odločitev traja ~0,1 ms (mediana), največ 2,2 ms.
Poskus z botom, ki ugiba skrite karte in vsako potezo 16-krat odigra do konca (Vešč proti Vešču), je proti Mojstru dobil
**55 od 106** (52 %) pri mediani ~150 ms in 95. percentilu ~0,8–1,2 s. Prednosti ni pokazal. Če se kdaj vrnemo k temu: več simulacij za
manj kandidatov ali uglaševanje uteži v `evaluate`, najprej z meritvijo.

## Portal

- ✅ **P1. Šumniki v naslovih.** *Narejeno 21. 12. 2026 (`a3653a8`):* dodatna pisava samo za Č, Ć, Š, Ž (`shared/fonts/mg-sumniki.ttf`,
  `tools/title-font.mjs`). Prej: V pisavi `Press Start 2P` (`--mg-font-title` v `shared/ui.css`) so Č, Š in Ž videti kot
  male črke (»HRčKOVA«, »ZAčETNA ROKA«). Možnosti: druga pikselna pisava s polnimi šumniki ali lastna z dodanimi znaki.
  Vidno v vseh igrah, zato po menjavi preveriti prelome naslovov.
- ✅ **P2. Svoj izgled za vsako igro.** *Narejeno 22. 12. 2026:* `shared/themes.js` (barve 18 iger) in naslovna kartica `mg-cover` s sliko igre v
  desetih menijih in Motoristu. Arkana, Herodle in pinballa imajo svoj izgled; Jamar, Kamnito kolo, Patrulja in Svetišče obdržijo pikselni naslov,
  Skoki, Alu obramba in Kazino pa svojo glavo (dobijo samo barve). Prej: Meniji Krogle, Skokov, Ladjic in Gneče so skoraj enaki (temno modra plošča, neonski
  gumbi). Skupni ostanejo glava, razporeditev in razredi `mg-*`; ozadje, naslov in barve določi igra s CSS spremenljivkami
  (izhodišče so naslovne slike v `games/hub/art/`).
- ⬜ **P3. Prvi obisk.** Nov igralec najprej dobi okno za vzdevek. Predlog: takoj igra kot gost, profil ponudimo po prvi igri.
  **Odločitev pred izvedbo:** napredek gosta se zdaj namenoma ne prenese v profil (prompt 104); za ta tok bi bilo smiselno
  prenesti vsaj zadnji rezultat.
- ✅ **P4. Grafična prenova huba.** *Vsi trije koraki narejeni 22. 12. 2026.* Uporabniku je všeč novi meni Arkane (A1, `games/arkana/ui/menu.js`); podoben pristop za portal, po
  turnirju 22. 12. 2026. Hub ohrani arkadno podobo (brez Arkaninega zlatega okvirja). Koraki, vsak zase:
  1. **Nadzorna plošča:** na vrhu velika slika igre dneva ali zadnje igrane igre z gumbom »Igraj«; igre kot ploščice z naslovno sliko
     čez celo ploščico (`games/hub/art/`, emoji ostane rezerva); jasni razdelki: igre, nato naloge, lestvica in koledar, posebej
     profil in nastavitve.
  2. **Profil in trgovina** v istem slogu.
  3. **Meniji iger** po točki P2, eden po eden.

  Brez novih slik v prvem koraku. Merilo: na telefonu 375 × 812 so igre vidne brez dolgega drsenja, offline in gost delujeta enako.

- ⬜ **Pred deljenjem strani zunaj kroga prijateljev: omejitev multiplayerja.** Brezplačni Supabase prenese skupno 100 realtime sporočil/s in
  2 milijona/mesec (vsako poslano in vsak prejem). Kanal sobe ima `self: true`, zato šteje tudi prejem pri pošiljatelju. Izračun za dvoboj
  Lane wars pri 10 paketih/s (ni izmerjeno): 2 igralca ~30/s, s TV ~40/s, soba z 10 napravami ~110/s, torej čez mejo.
  Zgornje ocene za druge igre so še višje: Rušilec z 2 igralcema do ~105/s, Dirka z duhovi s 3 igralci do ~144/s in s 6 do ~500/s.
  1. **Izbrana rešitev (📝 [prompt 106](prompts/106-streznik-sob.md)): lasten strežnik sob na Cloudflare Durable Objects.** Sporočila `room.send` in presence tečejo
     prek njega, Supabase ostane za prijavo, bazo in lobbyje ter kot rezerva za nove sobe. Poslana sporočila se pri Cloudflare ne štejejo; brezplačni paket
     po izračunu zdrži ~28 ur aktivnih sob na dan (Dirka s 6 igralci ~7–8 ur). Odpade tudi meja 200 povezav. Račun Cloudflare in domena že obstajata (selitev na miniigre.si).
  2. **Opuščeno (30. 12. 2026):** WebRTC ([prompt 105](prompts/105-webrtc.md)), ker na javni strani igralcem razkrije IP-naslove drug drugega, in `self: false`,
     ker z novim strežnikom ne prinese koristi, spremeni pa vrstni red lastnih sporočil.
  3. **Najpreprostejša začasna rešitev:** multiplayer zakleniti za vse razen prijateljev.
  Faza 09 Lane wars je končana, zato se lahko začne.

- ⬜ **Zaščita pred goljufanjem (📝 [prompt 107](prompts/107-zascita-rezultatov.md)).** Iz konzole lahko kdorkoli vpiše poljuben rezultat ali dosežek.
  1. del: meje v bazi in umik sumljivih vpisov z lestvic, brez novega strežnika. 2. del: preverjanje najboljših s ponovitvijo igre. 3. del, po promptu 106: izide v sobah
  potrdijo igralci, ne samo host. Prvi del je smiseln pred širšo objavo strani.
- ✅ **P5. Enoten začetni zaslon iger** (1. 1. 2027). En glavni gumb »Igraj«, pod njim »Drugi načini« z enakimi imeni, ikonami in vrstnim redom.
  Gradnik `shared/meni.js`, pravila v `shared/README.md` (»Začetni zaslon igre«). Kaj začne »Igraj«:
  - **Skoki** trije skoki za rekord · **Hrčkova krogla** pokal (zadnji ali priporočeni) · **Motorist** naslednja proga brez medalje · **Gneča, Alu obramba, Lane wars**
    naslednji nivo kampanje · **Optikova hiša** naslednja soba · **Arkana** kampanja, brez povezave trening · **Kolo, Patrulja, Jamar, Svetišče** pot od začetka
    (»Nadaljuj od nivoja« ne šteje na lestvico, zato je svoj način) · **Minigolf 3D** 9 lukenj.
  - **Ladjice, Aluminijada, Hrčkova dirka, Vražja gostilna** igra proti računalniku z zadnjimi nastavitvami · **Zaporedje, Ustavi uro, Frnikole** solo igra ·
    **Reakcija** dnevni izziv (drugega solo načina nima) · **Rušilec** soba s prijatelji (igra proti botom ne šteje za zmage).
  - Brez sprememb: oba pinballa (že en gumb), Herodle in Kazino (zbirki enakovrednih iger).

## 3D igre

- ✅ **G1. Skupna grafična osnova `shared/gfx/`** (`TECH-DEMOS.md`, točka 0) pred prenovami. Izhodišče je veriga naknadne
  obdelave v Krogli (`games/krogla/render/post.js`).
  **Različica three.js (odločitev 21. 12. 2026): postopna nadgradnja, ne vse igre hkrati.** Krogla, Rušilec, Dirka, Frnikole,
  Skoki, Gneča, Motorist, Aluminijada in Optikova hiša (9 iger; še Orodjarna in prototipa `hrckov-pohod`, `optikova-hisa`) so bile na
  `three@0.160.0` (dec. 2023), ker jo je kot primer navedel prompt 03 in so jo ostali prevzeli.
  - **Nove 3D igre začnejo na `three@0.187.0`** (potrjeno 28. 12. 2026, pravilo v `CLAUDE.md`). Obstoječe: »Vrstni red nadgradnje« spodaj.
  - Obstoječih iger ne nadgrajujemo samo zaradi verzije: slika bi bila drugačna, ne nujno lepša ali hitrejša.
  - `shared/gfx/` začne na **0.187** (WebGL; natančno verzijo pripni ob izvedbi), prvi preizkus je Gneča (G2). Ostale igre
    po spodnjem vrstnem redu, s primerjavo slik pred in po; vsaka ima svoj importmap.
  - Ne 0.188, dokler ostanemo pri WebGL: odstrani `GTAOPass` (Krogla na Ultra), nadomestek je samo za WebGPU.
  - Ob nadgradnji preveri: luči in materiale (odsevi in PMREM r181, r187; r188 še ambientna svetloba), sence
    (`PCFSoftShadowMap` → `PCFShadowMap`, r182), `SMAAPass` brez velikosti v konstruktorju (r175), `onBeforeCompile`.
  - WebGPU in TSL (množice, delci, voda) sta ločena odločitev: predelava lastnih shaderjev in obvezna rezerva WebGL2.
  - Vir: [Migration Guide](https://github.com/mrdoob/three.js/wiki/Migration-Guide).
- **Vrstni red nadgradnje na three.js 0.187 (28. 12. 2026).** Rušilec, Dirka, Frnikole in Motorist uvažajo izris Krogle (`games/krogla/render*`),
  zato gredo **skupaj z njo**, ne po eno. Gneča in Skoki uporabljata samo njeno nebo (Skoki še `post.js`), Aluminijada in Optikova hiša nič.

  | Korak | Stanje | Kaj | Zakaj tu | Obseg |
  |---|:---:|---|---|---|
  | 1 | ✅ | `shared/gfx/` na 0.187 (G1) in Gneča s prenovo okolja (G2). Verzija v Gneči (slike potrjene) in `shared/gfx/` narejena 30. 12. 2026; prenova okolja (G2) istega dne | malo kode za izris, največ vidne koristi; pokaže pravo ceno nadgradnje | srednje–veliko |
  | 2 | ✅ | Skoki s prenovo gozda, snega in gora (G3). Narejeno 30. 12. 2026, slike potrjene in preizkušeno na telefonu | druga uporaba `shared/gfx/` (še naknadna obdelava) | srednje–veliko |
  | — | ✅ | **Odločitev (30. 12. 2026):** gremo naprej z vsemi igrami; najprej samo verzija, prenova videza je naslednji korak | | |
  | 3 | ✅ | Aluminijada, samo verzija. Narejeno 30. 12. 2026, slike potrjene in preizkušeno na telefonu (`25f4bc6`) | samostojna in majhna; ob naslednjem delu na igri | majhno–srednje |
  | 4 | ✅ | Optikova hiša, samo verzija. Narejeno 30. 12. 2026, slike potrjene in preizkušeno na telefonu (`25f4bc6`) | samostojna, veliko lastnega izrisa; ob naslednjem delu na igri | srednje |
  | 5 | ✅ | Krogla, Rušilec, Dirka, Frnikole in Motorist skupaj, samo verzija. Narejeno 30. 12. 2026, slike potrjene in preizkušeno na telefonu (`25f4bc6`) | skupen izris, lastni shaderji in `GTAOPass`; tveganje je največje | veliko (2–3 prompti) |

  - **Kaj je sama verzija spremenila in kako je izravnano:** `UnrealBloomPass` je moč do r181 upošteval dvakrat → stara moč na kvadrat (`post.js`, `naknadno.js`);
    `envMapIntensity` od r163 ne velja za `scene.environment` → `pripniOkolje()` v `krogla/render/sky.js`; `FXAAShader` je nov → dva popravka proti
    opozorilom D3D. Gneča in Skoki sta umerjena že po novem, zato tega ne rabita (`envMapIntensity` v njunih materialih zdaj nima učinka).
  - Do koraka 5 datotek v `games/krogla/render/` ne nadgrajuj in ne premikaj: kar rabita Gneča in Skoki, prekopiraj v `shared/gfx/`.
  - Prompt 44 (nova sklopa Gneče) je narejen pred korakom 1 (29. 12. 2026): prenova okolja (G2) naj zajame tudi Tovarno in Zimo
    (`render/decor.js`, `render/looks.js`). Prompt 31 (fizika Skokov) ne hkrati s korakom 2.
  - Vsak korak: primerjava slik (spodaj), meritev sličic na sekundo pred in po, konzola brez napak, fizika in rekordi nespremenjeni.
  - **Primerjava slik je obvezna** (želja uporabnika, 28. 12. 2026):
    1. **Pred prvo spremembo** posnemi 4–6 prizorov na igro (meni, značilna igra, najbolj prazen in najzahtevnejši prizor) v
       `primerjave/three-187/<igra>/pred/`. Zapiši nivo, seme, trenutek, kamero, kakovost in ločljivost, da se posnetek da ponoviti.
    2. **Iste prizore** posnemi še dvakrat: `verzija/` takoj po menjavi verzije (brez prenove; pokaže, kaj je spremenila sama) in `po/` na koncu.
       Namizje 1280×800, vsaj en prizor tudi telefon 375×812.
    3. Slike WebP do ~150 KB, v repoju, da so na vseh računalnikih. `primerjave/three-187/index.html` jih pokaže eno ob drugi z drsnikom.
       Orodje: `node tools/primerjava.mjs` → `primerjave/three-187/posnemi.html?igra=<id>&vir=@<commit>&v=pred|verzija|osnova|po`; prizori nove igre: `<igra>/prizori.js`.
    4. **Uporabnik primerjavo pogleda in potrdi**, preden gre korak v objavo. Če je kje slabše, se popravi ali korak razveljavi.
  - Orodjarna je na 0.187 (30. 12. 2026); prototip preide na 0.187, ko iz njega nastane igra.
- ✅ **G1a. Pomanjšano jedro.** *Rešeno s prehodom na 0.187 (30. 12. 2026).* Prvotno: V importmapih `three.module.js` → `three.module.min.js` iste verzije 0.160.0:
  prenos 201 → 135 KB. Preveriti vse strani s three.js (tudi urejevalnika Krogle in Motorista): konzola brez napak, enak izgled.
- ✅ **G2. Gneča.** *Narejeno 30. 12. 2026, slike potrjene in preizkušeno na telefonu:* vse štiri okolice (`render/okolica.js` je skupna osnova; `puscava.js`, `kanjon.js`, `tovarna.js`, `zima.js`), utrdba (`stolp.js`) in top. Prvotno: Puščava je zelo prazna: nebo in obzorje, sipine, kanjon, podrobnosti stolpa in topa, prah in učinki množice.
- ✅ **G3. Skoki.** *Narejeno 30. 12. 2026, slike potrjene in preizkušeno na telefonu:* `gozd.js`, `sneg.js`, `gore.js`, `publika.js`, `objekti.js` v `games/skoki/render/`. Prvotno: Gozd iz enostavnih stožcev, prazen sneg: raznolika drevesa, zasnežene veje, sledi in zrnatost snega,
  publika, panorame gora (`PREGLED-GRAFIKE.md`, točka 5).
- ✅ **G4. Krogla.** *Narejeno 30. 12. 2026, slike potrjene in preizkušeno na telefonu:* nova tla po lokacijah (`games/krogla/render/tla.js`), sence predmetov in proge, trava, cvetje, kamni in drug drobir, lava, kristali,
  neonska okna, premikajoče se morje oblakov. Prenese se v Rušilec, Dirko in Frnikole; Motorist ima svojo okolico (`games/motorist/scenery.js`) in ostane nespremenjen.
- ✅ **G5. Motorist.** *Narejeno 30. 12. 2026, slike potrjene in preizkušeno na telefonu:* `games/motorist/okolica.js` (tla, gore, mesti, drevesa, drobir, meglice) ter nova vozna površina in prerez zemlje pod progo.
- ✅ **G6. Aluminijada.** *Narejeno 30. 12. 2026, slike potrjene in preizkušeno na telefonu:* kamni in korenine v zemlji, travne bilke, betonska tla v dvoranah, rastlinje in ostružki (`view/okras.js`), snopi svetlobe in meglica (`view/ozracje.js`), voda in dvoriščna tovarna.
- ✅ **G10. Steze v Hrčkovi dirki in Dirki frnikol.** *Narejeno 30. 12. 2026, slike potrjene in preizkušeno na telefonu:* gladke ograje brez zob in lukenj (`games/krogla/render/terrain.js`, tudi Krogla in Rušilec), robniki, sledi vožnje, startna in ciljna vrata, puščice (`games/frnikole/steza.js`).
- ✅ **G9. Motor in voznik v Motoristu.** *Narejeno 30. 12. 2026, slike potrjene in preizkušeno na telefonu:* `games/motorist/motor.js` in `voznik.js`, gladke cevi so skupne s Skoki (`shared/gfx/cevi.js`).
- ✅ **G8. Skakalec v Skokih.** *Narejeno 30. 12. 2026, slike potrjene, manjka preizkus na telefonu:* gladko telo in risan dres (`games/skoki/render/telo.js`), čelada, čevlji in smuči (`oprema.js`).
- ✅ **G7. Optikova hiša.** *Narejeno 30. 12. 2026, slike potrjene in preizkušeno na telefonu:* risane snovi in podstavek makete (`view/snovi.js`), senčenje v kotih in sij svetil (`view/lenses.js`), novi naslanjači, peč in halje.

## Za prompte z Opus 5.6

- Model brez izrecne zahteve dela preprosto grafiko. V prompt za izgled napiši, da naj bo **vizualno dodelano**, in kaj to pomeni.
- Krepkejši je pri 3D prizorih, simulacijah in animacijah iz kode; slik ne generira, zato ilustracije ostanejo pri Codexu.
- Vir: [Prompting Claude Opus 5.6](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-6).
