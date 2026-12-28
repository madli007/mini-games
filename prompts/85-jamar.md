# Prompt za AI agenta: Jamar — platformer s kijem v slogu 16-bitnih klasik (nova igra, 1. del)

> **Stanje:** ✅ narejeno (18. 12. 2026, commit `ffb1223`; po želji uporabnika brez vnosa v adventni koledar) — sledi prompt 86 (svetova, menjalec, dnevni nivo, ghosti prijateljev); 87 (urejevalnik, dirka v živo) je opuščen

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/85-jamar.md in ga v celoti izvedi.«**
>
> Ozadje: točka 60 v `PREDLOGI-IGER.md`. Igre `jamar` v `games.json` še ni (dodaj jo).
> **Navdih je igralni občutek DOS/Amiga platformerjev z začetka 90. let (npr. Prehistorik, 1991):** jamski človek
> s kijem teče skozi pisane 16-bitne nivoje, mlati živali in dinozavre, ki se spremenijo v **hrano**, in mora
> nabrati **dovolj hrane, da se odpre izhod**. Polno skrivnih prehodov, bonus predmetov in točk, časovna omejitev,
> življenja, šef na koncu sklopa. Tempo, »teža« lika, pisana paleta in FM zvok v slogu AdLib naj bodo **čim bližje
> temu občutku**. **Ime, junak, liki, zgodba, svet, sovražniki, nivoji, grafika, glasba in napisi pa so naši**: ne
> posnemaj imen, sprite-ov, nivojev, melodij, naslovnice ali postavitve zaslonov originala.
>
> **Razmejitev s Kresnikom (prompti 36–39, še ni narejen):** Kresnik je poslikan, mehak platformer s svetlobno
> kroglo in zemljevidom (Rayman). Jamar je **arkadni** platformer: točke, čas, kvota hrane, kij, življenja, pikselna
> grafika 320×200. Skupen jima je lahko **motor ploščic** — zato ga piši splošno (glej »Tehnika«), da ga Kresnik
> kasneje prevzame. Če `games/kresnik/` ob izvedbi že obstaja, najprej preberi njegov motor in ga uporabi kot osnovo
> (premakni skupni del v `shared/platform/`), namesto da pišeš drugega.
>
> **Povezava s Kamnitim kolesom (`games/kolo/`):** Jamar je iz iste jamske vasi **Kamnišče** kot kolar Kremen.
> Kremen se pojavi kot kameo (uvod, konec nivoja), brez skupne kode za igro.

---

## Igra

- **Ime:** Jamar
- **id / mapa:** `jamar` → `games/jamar/`
- **Kratek opis (za kartico):** »Jamski lovec s kijem: premlati dinozavre, naberi dovolj hrane za vas in odpri izhod.
  Skrivne jame, bonusi in šefi v 16-bitnem slogu.«
- **Način:** `single` (dirka v živo pride v prompt 87) · **Igralci:** 1 · **Oznake:** `platformer`, `arkada`, `retro`
- **Rezultat:** točke (več je bolje, `desc`, enota `točk`). Za lestvice posameznih nivojev: čas (`asc`).
- **Ikona / barva:** 🍖, toplo oranžna (npr. `#d9822b`).

### Zgodba (naša)
- **Jamar**, lovec iz vasi **Kamnišče**: kosmati lasje, krzno čez ramo, velik grčast kij, bose noge. Silhueta mora biti
  prepoznavna v 24×32 pikslih in ne sme spominjati na junaka nobene obstoječe igre.
- Prihaja dolga zima. Noč pred praznikom prve snežinke je velikanski dinozaver **Požeruh** s svojo tolpo izpraznil
  vaško **shrambo**. Jamar gre na lov: v vsakem nivoju mora nabrati **toliko hrane, kot je vas potrebuje** (kvota), in
  jo odnesti skozi izhod (vaški voziček na koncu nivoja). Na koncu poti (prompt 86) najde Požeruhov brlog.
- 1. del: sklopa **1 Pravi gozd** (3 nivoji, šef **Rilec**) in **2 Mračne jame** (3 nivoji, šef **Godrnjač**),
  med njima **bonus soba**. Napisi med nivoji v slogu starih iger (»SKLOP 1 · NIVO 2 — DIVJA REKA«), kratka uvodna
  sekvenca (Kremen pripelje novico na enokolesu) in vmesna slika po sklopu 2 (»Nadaljevanje sledi …«).

### Gibanje (jedro igre — najprej uglasi to)
Lik je **težji** kot pri sodobnih platformerjih (zalet, drsenje ob ustavljanju), a pošten.
- **Tek:** pospešek do najvišje hitrosti v ~0,25 s, ob spustu tipke kratko drsenje (~0,1 s), obrat na mestu hitrejši
  od zaleta. Vrednosti v `balance.js`.
- **Skok:** višina glede na to, kako dolgo držiš (spust tipke odreže vzpon, najnižji skok ~1,5 ploščice, najvišji
  ~4 ploščice), dolžina odvisna od hitrosti. Rahel nadzor v zraku (manjši kot na tleh). **Coyote time** 6 sličic,
  **buffer skoka** 6 sličic. Brez dvojnega skoka.
- **Počep** (↓): nižji hitbox, na enosmerni ploščadi ↓ + skok = spust skozi.
- **Plezanje** po lijanah in lestvah iz vej (↑/↓), skok z lijane v stran.
- **Udarec s kijem:** zamah spredaj (aktivni hitbox ~18×14 px, nekaj sličic zagona, nekaj aktivnih, nekaj
  povratka; številke v `balance.js`), deluje na tleh in v zraku. **Udarec navzdol v zraku** (↓ + udarec) = kij pod
  nogami: sovražnika zadene in te **odbije** navzgor (tako dosežeš višje ploščadi in premagaš oklepne).
- **Poškodba:** 3 **srčki**; zadetek = −1 srček, odriv nazaj, 60 sličic neranljivosti (utripanje; pri
  `prefers-reduced-motion` prosojnost namesto utripanja). Padec v prepad / vodo brez splava / trnje = izguba življenja.
- **Življenja: 3**, dodatno pri 20.000 točkah in nato vsakih 50.000 ter za vseh pet črk **J-A-M-A-R** v nivoju.
  Izguba življenja → začetek nivoja ali zadnja **kontrolna točka** (kamniti totem, ki zasveti); nabrana hrana do
  kontrolne točke ostane. Ob 0 življenjih je konec igre (»Nadaljuj od nivoja N« z 0 točkami, ne gre na lestvico).

### Hrana, kvota in izhod
- **Sovražnik po zadnjem udarcu odskoči, se zavrti in se spremeni v hrano** (stegno, jajce, riba, klobasa iz mesa …
  glede na žival), ki pade s kratko parabolo in **izgine po 6 s** (zadnji 2 s utripa). Pobereš jo z dotikom.
- **Hrana v svetu:** jagode, gobe, orehi, jabolka (visijo nad prepadi, na skritih mestih); **satovje** v drevesu
  (udari panj — čebele te kratko lovijo); **ptičja gnezda** z jajci na vejah; ribe, ki skačejo iz vode.
- Vsaka hrana ima **točke** in **vrednost za kvoto** (meso več, jagoda malo). **Merilec hrane** v HUD-u se polni proti
  kvoti nivoja. Zaporedno pobiranje v kratkem času da **niz** (×2, ×3 … točk, zvok z naraščajočim tonom).
- **Izhod** (vaški voziček / jamska vrata) je zaprt, dokler kvota ni izpolnjena: puščica nad njim je siva, ob polni
  kvoti zaigra fanfara, puščica zasveti, kratek napis »DOVOLJ ZA VAS!«. Hrana nad kvoto je **zaloga** → bonus točke
  ob seštevanju (v promptu 86 postane tudi valuta za menjalca — zato jo že zdaj shranjuj v napredek).
- **Kvote morajo biti poštene:** v vsakem nivoju je dosegljive hrane vsaj **1,4 × kvota** brez skrivnosti
  (preverja orodje, glej »Poštenost«).

### Skrivnosti in bonusi
- **Skrivnosti:** lažne stene (prehod skozi, rahlo drugačna ploščica, a ne očitna), razbijne skale (2 udarca, razpoka),
  skrite ploščadi, ki se pokažejo, ko stopiš nanje, skrite lijane nad zaslonom. Vsak nivo ima **2–4 skrivnosti**;
  ob odkritju zvok in »SKRIVNOST 2/3«. Štejejo se v napredku.
- **Črke J-A-M-A-R:** pet črk na nivo (vsaj dve v skrivnostih); vse v enem poskusu = dodatno življenje + 5.000 točk.
- **Bonus predmeti** (trajanje v `balance.js`): **kamnita sekira** (dvojna škoda, daljši zamah, 20 s), **vreča
  kamenčkov** (5 metov po ravni črti, ← → smer), **želvji oklep** (zaščiti pred enim zadetkom), **srček** (+1 do
  največ 3), **peščena ura** (+30 s), **zlati zob** (10.000 točk, redek, le v skrivnostih).
- **Bonus soba** (po sklopu 1): 30 s, s pečine padajo hrana in bonusi, Jamar lovi z malho; samo točke in zaloga, brez
  smrti. Zapisana kot nivo z zastavico `bonus: true`.

### Sovražniki (1. del; vedenje v `enemies.js`, vse deterministično)
| Sovražnik | Sklop | Vedenje | Udarcev |
|---|---|---|---|
| **Rilček** (mlad merjasec) | gozd | hodi sem in tja, ko te vidi v isti vrsti, pospeši | 1 |
| **Skakavček** (mali dinozaver) | gozd | poskakuje v loku proti tebi | 1 |
| **Zaletavec** (mlad tri-rogi dino) | gozd, jame | ko te vidi, se zaleti; spredaj neranljiv, ranljiv od zadaj, od zgoraj ali po trku v steno (omamljen 1,5 s) | 2 |
| **Pajek na niti** | gozd, jame | spušča se in dviga; udari, ko je spodaj | 1 |
| **Ptiček kamenometec** (mali leteči kuščar) | gozd | leti v valu, na vrhu spusti kamenček (senca na tleh) | 1 |
| **Netopir** | jame | visi, ko si blizu, napade v loku in se vrne | 1 |
| **Oklepnik** (oklepni hrošč) | jame | od spredaj in od strani oklep (kij odbije) — samo udarec navzdol ali kamenček | 2 |
| **Sluzavec** (jamski polž) | jame | počasen, pušča sluz, na kateri drsiš (manj oprijema 2 s) | 1 |

**Šefa** (arena na koncu nivoja 1-3 in 2-3; faze v `bosses/rilec.js`, `bosses/godrnjac.js`):
- **Rilec** — velik merjasec. Zaleti se čez areno; ko trči v drevo, je omamljen in ranljiv; trk strese drevo in s
  krošnje padejo storži (senca). Po polovici energije se zaletava dvakrat zapored in vmes poskoči. 6 udarcev.
- **Godrnjač** — jamski medved. Meče skale v loku, udari v tla → s stropa padajo kapniki (tresenje pred padcem).
  Ko se postavi na zadnje noge in zarjovi, je ranljiv trebuh (okno ~1 s). Druga faza: hitreje, skale se odbijejo.
  6 udarcev. Vrstica energije šefa na vrhu zaslona; po zmagi šef pobegne in pusti **velik kos hrane** (kvota arene).

### Nivoji (6 + bonus soba)
Vsak nivo je **JSON v `games/jamar/levels/`** (`index.json` s seznamom in vrstnim redom). Velikost ~180–320 ploščic
široko, 15–40 visoko (tudi navpični deli in jame pod površjem), igralni čas 2–4 min pri dobri igri, časovna omejitev
(npr. 300 s; ob 30 s pospešena glasba).
1. **1-1 Robnik gozda** — uvod z napisi (»SKOK«, »UDAREC«, »↓ + UDAREC«), prvi sovražniki, prva lažna stena.
2. **1-2 Divja reka** — splavi po toku (premične ploščadi), skakajoče ribe, lijane nad vodo, satovje.
3. **1-3 Stari hrast** — navpičen vzpon po drevesu (lijane, veje kot enosmerne ploščadi), na vrhu arena **Rilec**.
4. **2-1 Vhod v jamo** — temneje; Jamar nosi baklo (svetel krog okrog njega), netopirji, pajki, razbijne skale.
5. **2-2 Podzemna reka** — padajoče ploščadi (zamaje se, nato pade, se vrne), slap, sluzavci, kapniki.
6. **2-3 Kristalna dvorana** — svetleči kristali (osvetlijo okolico, ko jih udariš), oklepniki, na koncu **Godrnjač**.

**Medalje po nivoju:** bron = končan, srebro = čas ≤ cilj in kvota, zlato = čas ≤ strožji cilj; **100 %** = vse
skrivnosti in vse črke (posebna oznaka). Cilji v JSON nivoja (`par: { silver, gold }`), umeri jih po skriptni rešitvi.

### Načini
- **Pot (kampanja):** nivoji zapored, 3 življenja, točke se seštevajo. Lestvica `pot`. »Nadaljuj od nivoja N«
  (najvišji dosežen, točke od 0) ne gre na lestvico.
- **Izbira nivoja:** odklenjen nivo posebej, neskončna življenja; lestvica nivoja = najkrajši čas s polno kvoto
  (`asc`, ločeno po nivoju), ločeno še največ točk. Tu je **ghost tvojega najboljšega teka** (vklopljiv).
- **Vadba:** kot izbira nivoja, plus počasnejša igra (×0,75) in nesmrtnost; brez lestvic in kovancev.
- **Napredek online** (pravilo v `CLAUDE.md`): odklenjeni nivoji, medalje, najboljši časi in točke, najdene skrivnosti
  in črke po nivoju, premagani šefi, skupna zaloga hrane, posnetki najboljših tekov → `shared/progress.js`
  (`cloudSync`, vzorec `games/kolo/cloud.js`). Lokalno samo zvok, CRT, postavitev gumbov.

### Tehnika
- **Logika ločena od izrisa.** `sim.js`: `simInit({ level, mode, lives, god, seed }) → s`, `simStep(s, maska)`
  (**fiksen korak 60 Hz**, maska bitov: LEFT, RIGHT, UP, DOWN, JUMP, ATTACK), `s.events` (skok, udarec, zadetek,
  hrana, kvota polna, skrivnost, črka, poškodba, smrt, kontrolna točka, šef, konec) za točke, zvok in dosežke,
  `s.phase` (`intro/play/dying/boss/tally/over`). Brez DOM-a, brez `Math.random` → testi v Node.
- **Motor ploščic** (splošen, da ga lahko prevzame Kresnik): `engine/tiles.js` (mreža, lastnosti ploščic: trdna,
  enosmerna, lijana, voda, trnje, led* — *led šele v 86), `engine/physics.js` (AABB proti mreži, ločeno po oseh,
  celoštevilsko s podenotami — npr. `SUB = 64` kot v Kolesu, premične ploščadi nosijo igralca), `engine/camera.js`
  (mrtva cona, pogled naprej v smeri teka, navpično sledenje le ob pristanku ali hitrem padcu, meje nivoja).
  Nič Jamar-specifičnega v `engine/`; stvari junaka (kij, hrana) so v `player.js`, `food.js`.
- **Format nivoja** (zapiši v README): `{ id, name, world, w, h, tiles: ["....##..", …], legend?, entities: [{ type,
  x, y, …param }], quota, time, par, checkpoints, music, bg }`. Ploščice kot vrstice znakov (berljiv diff, preprosto
  ročno urejanje; legenda znakov v `engine/tiles.js`). Entitete: sovražniki, hrana, bonusi, črke, lijane, splavi,
  padajoče ploščadi, razbijne skale, lažne stene, kontrolne točke, izhod, šef.
- **Orodje `tools/jamar-levels.mjs`:** `--check` preveri vse nivoje (format, legenda, entitete v trdni steni,
  dosegljivost — glej »Poštenost«), `--stats` izpiše za vsak nivo hrano, kvoto, razmerje, skrivnosti, ocenjeni čas,
  `--ascii <id>` izriše nivo v terminal (za pregled brez brskalnika).
- **Skriptne rešitve:** `solutions/<id>.js` — zaporedje ukazov (»teci do x=…«, »skoči pri …«, »udari«, »počakaj
  n sličic«), prevedeno v vnose. Test jih poženi: vsak nivo mora biti končan s polno kvoto pod časovno omejitvijo in
  brez izgube življenja (pri šefih tudi). Iz rešitev izmeri cilje za medalje. `?demo=<id>` predvaja rešitev.
- **Posnetek vnosov** (RLE po korakih, vzorec `games/kolo/replay.js`): tek = nivo + vnosi. **Ghost** = vzporedna
  simulacija iz posnetka, izriše se samo prosojen Jamar (sovražnikov ghosta ne riši). `?replay=<koda>`; velikost
  teka < 12 kB; test, da posnetek da enak rezultat in hash.
- **Izris:** Canvas 2D, polje **320×200** (+ HUD), celoštevilsko povečano, `image-rendering: pixelated`. Slog
  **16-bitnih DOS/Amiga iger**: **lastna paleta ~32 barv** (bogatejša od C64; `palette.js` igre), nebo v pasovih
  (`shared/retro/gfx.js` → `bands`), **3–4 plasti paralakse** po sklopu (gore, drevesa, jamske stene s kapniki,
  kristali), ploščice 16×16 narisane v kodi (trava z robom, zemlja, kamen, lubje, jamska skala, kristal, voda z
  animirano gladino). Sprite-i kot matrike pikslov v kodi (`sprites.js`): Jamar ~24×32 (mirovanje z dihanjem,
  tek 6 sličic, skok gor/dol, zamah 3, udarec navzdol, počep, plezanje 2, poškodba, zmaga), vsi sovražniki z vsaj
  2 sličicama in sličico »omamljen«, hrana, bonusi, šefa iz več delov. HUD: točke, srčki, življenja, **merilec hrane
  s kvoto**, čas, črke J-A-M-A-R (sive/zlate), sklop-nivo. Bitna pisava iz `shared/retro/font.js`.
- **Zvok: FM v slogu AdLib** — nov skupni modul **`shared/retro/fm.js`** (2-operatorska FM sinteza z ADSR, nekaj
  »instrumentov« (bas, pihala, zvonček, godala), bobni iz šuma), API kot `sid.js` (`unlock`, `setMuted`, `note`,
  `playSong`, `stopSong`); dokumentiraj ga v `shared/README.md` (»Retro moduli«). Lastne melodije v `audio.js`:
  naslovna, gozd (poskočna), jame (odmevna), šef, bonus soba, seštevanje, konec igre, malo časa (pospešena).
  Zvoki: zamah, zadetek, žival → hrana (»puf«), pobiranje hrane (ton raste z nizom), kvota polna, skrivnost, črka,
  poškodba, smrt, skok, pristanek, razbita skala. **Ne posnemaj melodij nobene obstoječe igre.**
- **Kontrole:** **← → tek, Space / Z / K skok, X / J / Ctrl udarec, ↓ počep, ↑ / ↓ plezanje**, tudi WASD (W = gor);
  **P / Esc** premor. Nastavitev »↑ je skok« za igralce starih iger. **Telefon:** levo smerni križ (◀ ▶ velika, ▲ ▼
  manjša), desno **SKOK** in **UDAREC** (min. 64 px, `touch-action: none`, zdrs prsta med ◀ in ▶ brez dvigovanja).
  Pokrajinsko je priporočeno (namig ob vstopu), portret 375×812 mora delovati. Igralni plošček (Gamepad API).
- **Retro učinki** (vklopljivo): CRT (`shared/retro/crt.js`), kratek »zagon iz DOS-a« pred naslovnim zaslonom
  (preskočljiv). Upoštevaj `prefers-reduced-motion` (brez tresenja zaslona in utripanja).
- **Zmogljivost:** brez alokacij v zanki, izris le vidnih ploščic (predizrisani kosi ozadja v offscreen canvas),
  stabilnih 60 fps na srednjem telefonu; skrit zavihek = premor.
- **Stran `?debug=1`:** izbira nivoja in položaja (skok na šefa), hitrost ×0,5/×1/×2, nesmrtnost, hitboxi, mreža
  ploščic, prikaz dosega skoka (parabole pri polni hitrosti in iz mirovanja), drsniki za vrednosti iz `balance.js`
  (pospešek, gravitacija, višina skoka, coyote, buffer, zamah) z gumbom »kopiraj kot JSON«.

### Poštenost (testirano)
- `tools/jamar-levels.mjs --check` (in test): za vsak nivo **dosegljivost** izhoda, kontrolnih točk, vse hrane, ki
  šteje v 1,4 × kvoto, vseh črk in skrivnosti — iskanje po mreži z ovojnico skoka iz `balance.js` (največja višina
  in dolžina skoka iz mirovanja in z zaletom), upoštevaj udarec navzdol kot dodaten odboj, kjer ga nivo zahteva
  (označen v JSON, da je namerno).
- **Skriptna rešitev** vsakega nivoja uspe (polna kvota, pod časom, brez izgube življenja).
- Sovražnik ali past se pojavi na zaslonu vsaj **0,5 s**, preden te lahko zadene, pri teku s polno hitrostjo
  (kamera s pogledom naprej); padajoči kamni in kapniki imajo senco/tresenje vsaj 0,4 s.
- Noben skok čez prepad ne zahteva več kot 90 % največje dolžine skoka (razen označenih »izzivov« do skrivnosti).

### Postavitev zaslona
- **Telefon (375×812 portret):** polje čez celo širino zgoraj, HUD, spodaj levo križ, desno SKOK in UDAREC.
  **Pokrajinsko:** polje čez višino, kontrole ob straneh (prosojne, ne zakrivajo Jamarja).
- **Namizje:** polje na sredini, kar se da veliko v celoštevilskem merilu.
- Meni v retro slogu (naslovni zaslon z Jamarjem na skali in paralakso): Pot, Nadaljuj od nivoja, Izberi nivo,
  Vadba, Lestvica (`ui.leaderboard`; zavihki pot / po nivoju čas / po nivoju točke), Nastavitve (CRT, zvok,
  postavitev gumbov, »↑ je skok«). Med nivoji **seštevanje** v slogu starih iger (hrana, zaloga, čas, skrivnosti,
  črke, medalja). Konec igre z `ui.results`.

### Hub
- **Dosežki (vsaj 10, v `shared/achievements.js`):** `prvi-lov` (končaj 1-1), `polna-shramba` (nivo s 2 × kvoto),
  `iskalec` (vse skrivnosti v enem nivoju), `jamar` (vse črke J-A-M-A-R v enem nivoju), `rilec` (premagaj Rilca),
  `godrnjac` (premagaj Godrnjača), `brez-praske` (nivo brez poškodbe), `pogo` (5 sovražnikov zapored z udarcem
  navzdol brez dotika tal), `niz` (niz ×8 pri hrani), `zlati-zob` (najdi zlati zob), `100` (vsi nivoji 1. dela na 100 %).
  Imena in pogoje lahko izboljšaš; zapiši jih v README igre.
- **XP (`hub.awardXp`):** 10 za odigran tek, +10 za končan nivo, +40 za šefa, +20 za nivo na 100 %.
- **`hub.reportGame({ won, players: 1, score, daily: false })`** po vsakem teku (`won` = končan vsaj en nivo).
- `hub.reportEvent`: `jamar:level`, `jamar:boss`, `jamar:secret`, `jamar:food` (pobrana hrana), `jamar:letters`,
  `jamar:score`.
- **Naloge** v `games.json`: e »Odigraj Jamarja«, m »V Jamarju najdi 3 skrivnosti«, h »Premagaj šefa v Jamarju«,
  w »V Jamarju naberi 500 kosov hrane ta teden«.

### Kenney asseti
**Kenney: ne za grafiko**, ker je bistvo 16-bitni pikselni slog s pisano paleto, narisan v kodi (Kenneyjevi 2D
paketi so sodobni in čisti, jamskega lovca s kijem in dinozavrov v tem slogu nimajo). **Neobvezno:** udarec kija in
razbijanje skale iz [Impact Sounds](https://kenney.nl/assets/impact-sounds) in klik v meniju iz
[Interface Sounds](https://kenney.nl/assets/interface-sounds) — oba zipa sta že v `D:/Git/Brainstorm/kenney/`. Preglej
ju in vzemi le zvok, ki se res sklada s FM zvokom; sicer vse sintetiziraj. Novih zipov ni treba prenesti.

### Grafika z AI (Codex)
- **Obvezno (sicer test pade):** opis igre `jamar` v `games/hub/art/art.config.js` (naslovna slika kartice, ročni opis
  v angleščini po vzoru `kolo`: npr. velik grčast kij naslonjen na skalo pred vhodom v jamo, kup hrane, v daljavi
  silhueta velikega dinozavra; brez osebe). Sliko naroči z `node tools/art.mjs run hub` za ta en element, če ima
  Codex porabo; sicer ostane rezerva in to zapiši v `PROGRESS.md`.
- **V igri ne** — pikselna grafika iz kode je bistvo sloga; AI slike bi razbile enoten 16-bitni videz.

### Moduli (predlog)
`balance.js`, `palette.js`, `engine/tiles.js`, `engine/physics.js`, `engine/camera.js`, `player.js`, `food.js`,
`enemies.js`, `items.js`, `bosses/rilec.js`, `bosses/godrnjac.js` (+ `.draw.js`), `levels/*.json` + `levels/index.json`,
`levels.js` (nalaganje, legenda, validacija), `solutions/*.js`, `sim.js`, `score.js`, `replay.js`, `ghost.js`,
`input.js` (tipke, dotik, plošček → maska), `sprites.js`, `tilesets.js`, `draw.js`, `audio.js`, `cloud.js`,
`ui-game.js` (meni, HUD, seštevanje, konec), `game.js` (vstop); skupno `shared/retro/fm.js` (nov), `font.js`, `gfx.js`,
`crt.js`; orodje `tools/jamar-levels.mjs`.

### Testi (`tests/jamar.js`, vključi v `tests/tests.js`)
- Determinizem: isti nivo + isti vnosi → isti hash stanja (vsak nivo, cela Pot).
- Gibanje: pospešek in drsenje, višina skoka glede na držanje (najnižji/najvišji), coyote time in buffer (na meji
  sličic), spust skozi enosmerno ploščad, plezanje, premična ploščad nosi igralca, trk s stropom med skokom.
- Kij: hitbox in sličice zamaha, udarec navzdol odbije, oklepnik odbije udarec od spredaj, omamljen zaletavec.
- Hrana: žival → hrana, izginotje po 6 s, niz, kvota odpre izhod, zaloga v seštevanju; lažna stena, razbijna skala,
  črke in dodatno življenje, bonusi (trajanje), poškodba in neranljivost, kontrolne točke, konec igre.
- Šefa: faze in okna ranljivosti, zmaga po 6 udarcih, deterministično.
- Poštenost (zgoraj) za vse nivoje; skriptne rešitve uspejo; vsak nivo 2–4 min po rešitvi.
- Posnetek: snemanje → predvajanje da enak rezultat; ghost sledi istemu teku; velikost pod mejo.
- `shared/retro/fm.js`: brez napake brez `AudioContext` (Node) in z utišanjem.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija za to igro: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

**Vrstni red dela:** najprej motor in gibanje z enim testnim nivojem in stranjo `?debug=1` — dokler skok, tek in
udarec nista prijetna (preizkusi v brskalniku na tipkovnici in z dotikom), ne riši nivojev. Šele nato sovražniki,
hrana, nivoji, šefa, zvok, hub.

### Najprej preberi
1. `CLAUDE.md` — pravila repoja.
2. `shared/README.md` — API (`hub`, `room`, `ui`) s primeri, »Retro moduli«; `shared/progress.js`.
3. `games/kolo/` in njen `README.md` — celoštevilska fizika, posnetek vnosov, ghost, retro moduli, napredek online
   (najbližji vzor); `games/svetisce/` — skriptne rešitve, bot.
4. `prompts/36-kresnik.md` — kaj bo Kresnik potreboval od motorja ploščic (da `engine/` ostane splošen);
   `games/kresnik/`, če že obstaja.

### Tehnično
- Igra v `games/jamar/`, **brez build koraka**, ES moduli, relativne poti, besedila v slovenščini.
- `<body class="mg">`, `<link rel="stylesheet" href="../../shared/ui.css">` in `../../shared/cosmetics.css`, svoj CSS le za posebnosti igre.
- `import { hub, ui } from '../../shared/hub.js'`; `await hub.init({ gameId: 'jamar' })`; `ui.header({ title })`.
- Uporabi `shared/` za profil, XP (`hub.awardXp`), dosežke (`hub.unlock`), lestvice (`hub.submitScore`,
  `ui.leaderboard`), konec igre (`ui.results`), `ui.toast`, `ui.modal`, `ui.countdown`.
- **Po vsaki odigrani igri pokliči `hub.reportGame({ won, players, score, daily })`**. Posebne dosežke za naloge
  sporoči s `hub.reportEvent('jamar:<ime>', vrednost)`; igra v `games.json` doda svoje predloge nalog (`quests`).
- Lastne tabele v tem delu niso potrebne (napredek in posnetki v `game_saves`, lestvice prek huba). Če jih vseeno
  rabiš: `supabase/games/jamar.sql` (idempotentno, RLS vklopljen, predpona `jamar_`). Če imaš Supabase MCP orodja,
  ga poženi kot migracijo in preveri `get_advisors` (security + performance); sicer napiši v `PROGRESS.md`, kaj mora
  uporabnik pognati.
- Čisto logiko daj v ločene module brez DOM-a in dodaj teste v `tests/tests.js`.
- Telefon (portret 375 px in pokrajinsko) in namizje.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri in na dashboardu (ter v Kamnitem kolesu, Svetišču in Patrulji, če si spreminjal
   `shared/retro/`).
3. `node tests/run-node.mjs`, `node tools/jamar-levels.mjs --check` in `tests.html` uspešni (tudi vsi obstoječi testi).
4. Ročno odigraj vsaj 1-1 in 1-2 do konca; z `?debug=1` preveri vse nivoje in oba šefa, Pot do konca igre,
   »Nadaljuj od nivoja«, izbiro nivoja z ghostom, vadbo; `?offline=1`, `?replay=`, `?demo=`.
5. Izgled na **telefonu (375×812 portret in 812×375 pokrajinsko)** in **namizju**: posnemi zaslone, sam jih
   preglej in popravi, kar je neurejeno. Preveri, da so gumbi dosegljivi s palci in da prsti ne zakrivajo Jamarja.
6. Dodaj vnos `jamar` v `games.json` kot **`live`** (opis, ikona, barva, oznake, `scoreUnit`, naloge; preveri, da
   test sheme in test naslovnih slik huba uspeta).
7. Posodobi `PROGRESS.md`, napiši `games/jamar/README.md` (kontrole, tabela gibanja in skoka, kij, hrana in kvota,
   sovražniki, šefa, format nivoja in legenda ploščic, skriptne rešitve, orodje, posnetek in ghost, `balance.js`,
   kaj je v `engine/` splošno), posodobi korenski `README.md`, `CREDITS.md` (če si uporabil Kenney zvok) in
   **stanje prompta**: vrstica na vrhu → ✅ s commitom, vrstica v `prompts/README.md` (in seznam »Kaj lahko poženem
   zdaj«: odstrani 85, dodaj 86 in 87 pod »Nadaljuj začete igre«; popravi stolpec »Predpogoj«), oznaka pri točki 60 v
   `PREDLOGI-IGER.md`.
8. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

### Na koncu: posodobi naslednja prompta
**`prompts/86-jamar-svetova.md`** in **`prompts/87-jamar-urejevalnik-dirka.md`** sta že napisana. Dopolni ju s
spoznanji iz tega dela (na vrh, pod »Ozadje«): dejanska imena modulov in funkcij, format nivoja in legenda, maska
vnosov, format posnetka in ghosta, končne vrednosti gibanja, kako delujejo skriptne rešitve in `--check`, kaj ni bilo
narejeno ali je bilo spremenjeno. V `prompts/36-kresnik.md` dodaj kratko opombo pod »Ozadje«, kje je motor ploščic
Jamarja in kaj od njega lahko prevzame.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati, kaj (če kaj) moram narediti v Supabaseu,
kaj ni bilo preverjeno in kaj si dopolnil v promptih 86, 87 in 36.
