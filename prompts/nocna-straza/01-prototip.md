# Nočna straža 01 — prototip ene bitke

> **Stanje:** ✅ izvedeno 19. 12. 2026 (commit `73f75f5`). Uglašene številke in odstopanja: dnevnik v [`NACRT.md`](NACRT.md).
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/nocna-straza/NACRT.md in v celoti izvedi prompts/nocna-straza/01-prototip.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)**, predvsem »Pravila boja«, »Prikaz« in »Arhitektura«. Tukaj je samo, kar je posebno za to fazo.

## Cilj

Ena bitka, 3–5 minut, ki odgovori na eno vprašanje:

> **Ali je porivanje sovražnikov tako zabavno, da takoj hočem še eno bitko?**

Vse, kar ne pomaga odgovoriti na to vprašanje, izpusti. Največ časa po pravilih nameni **občutku udarca**.

## Obseg

### Datoteke
```
prototypes/nocna-straza/
  index.html, game.js, style.css
  rules/    board.js, push.js, cards.js, enemies.js, battle.js   (čista pravila, brez DOM)
  bot.js                                                         (požrešni igralec, čista logika)
  view/     projection.js, board.js, hand.js, fx.js, sound.js
  sounds/   uporabljeni OGG
  tests/    tests.js, run-node.mjs                               (node prototypes/nocna-straza/tests/run-node.mjs)
```
- PRNG uvozi iz `../../../games/arkana/engine/rng.js` (pot iz `rules/`). Drugega iz Arkane ne uvažaj.
- API pravil: `createBattle({ seed, layout })`, `legalActions(s)`, `preview(s, a)`, `applyAction(s, a) → { state, events }`.
- Canvas 2D ali SVG/DOM po tvoji presoji. Brez Three.js in brez knjižnic.

### Bojišče (6 × 7, `x` od leve, `y` od zgoraj)
`#` skala, `S` sod, `H` skladovnica hlodov, `O` vodnjak
```
      x0 1 2 3 4 5
y0     . . . . # .
y1     . S . . . .
y2     # . . O . .
y3     . . H . . S
y4     . S . . . .
y5     . . . . . #
y6     . . . . . .
```
Junaki: Klepec (1,5), Krpan (3,5), Vila (2,6). Tri začetne postavitve sovražnikov, izbere jih seme:
- **A:** vedomci (0,3), (2,1), (4,3), mora (3,0), volkodlak (5,1).
- **B in C** sestavi sam: isti sovražniki, druga mesta. V vsaki mora biti v 1. potezi vsaj ena možnost trka s 3 ali več škode.

Okrepitve: po 2. potezi vedomec in mora, po 3. volkodlak. Polje prihoda je označeno eno potezo prej; če je zasedeno,
okrepitev počaka na naslednjo. Skupaj 8 sovražnikov. Zmaga: vsi premagani, tudi okrepitve.

### Junaki in karte

| Junak | Zdravje | Karta | ★ | Škoda | Porini | Doseg in učinek |
|---|---|---|---|---|---|---|
| **Peter Klepec** | 8 | Pastirska palica | +1 | 1 | 2 | od blizu, pritek 2 |
| | | Zalet s planine | +1 | 1 | 2 | v ravni črti do 4 polja, priteče do prve enote ali soda |
| | | Met čez ramo | +1 | 1 | 1 | od blizu, pritek 2: tarča pristane na polju za Klepcem (prosto ali vodnjak), od tam jo porine naprej |
| | | Izruvani hrast | −3 | 2 | 3 | od blizu, pritek 2: zadene tarčo in obe polji ob njej, prečno na smer |
| **Martin Krpan** | 10 | Krpanov sunek | +1 | 2 | 1 | od blizu, pritek 2 |
| | | Sol v oči | +1 | 0 | 0 | do 3 polj: prekliče napovedani napad |
| | | Udarec ob tla | −2 | 1 | 2 | vsi sovražniki in sodi na 4 sosednjih poljih, stran od Krpana |
| | | Lipova cokla | −2 | 4 | 3 | od blizu, pritek 2 |
| **Vila** | 6 | Sunek vetra | +1 | 0 | 2 | tarča do 4 polj, **poljubna smer** |
| | | Vabeči klic | +1 | 0 | 3 | v ravni črti do 5 polj, prva enota ali sod, proti Vili |
| | | Vilinji ples | −1 | 0 | 0 | zamenja mesti dveh enot do 4 polj od Vile (tudi junaka in sovražnika) |
| | | Zdravilna rosa | −1 | 0 | 0 | junaku do 4 polj vrne 3 zdravja |

- Oddaljenost se šteje v korakih (|dx| + |dy|). Karte s porivanjem lahko ciljajo tudi sod.
- »V ravni črti«: pot do prve enote ali predmeta mora biti prosta.
- Hrast obdela tarče po vrsti: srednja, nato leva in desna glede na smer. Udarec ob tla: gor, desno, dol, levo.
- Pri Zaletu in Vabečem klicu se smer izračuna iz položaja. Vabljena enota se ustavi na polju pred Vilo, brez trka vanjo.

### Sovražniki

| Vrsta | Zdravje | Premik | Napoved |
|---|---|---|---|
| **Vedomec** | 4 | 2 | udarec na sosednje polje, 2 škode |
| **Mora** | 3 | 2 | strel v ravni črti do prve ovire, 2 škode; zadeti sod eksplodira, skladovnica se podre v smeri strela |
| **Volkodlak** (težek) | 7 | 2 | zalet do 3 polj: prvo enoto zadene za 3 in porine za 2, sam se ustavi brez škode |

- Volkodlak, ki v zaletu trči v skalo, rob ali predmet, dobi škodo po istem pravilu trka (`1 + r`, predmet se odzove) in
  v tej sovražnikovi potezi ne napove novega napada. V vodnjak lahko pade. **Ta nesreča je namenoma igralčevo orožje.**
- Sovražnik brez dosegljivega napada se le približa. Sam ne stopi v vodnjak.
- Pred prvo potezo so napovedi že vidne.

### Upravljanje
1. Dotik karte → osvetlijo se veljavne tarče (nedosegljive karte so zatemnjene z razlogom, npr. »predaleč«).
2. Dotik tarče → puščice za možne smeri. Če je smer ena sama, se izbere sama. Poteg s tarče v smer je bližnjica.
3. **Predogled:** pot, končni položaji, številke škode, lobanja pri premaganih, obseg eksplozije, opozorilo ob zadetem junaku
   in spremenjene poti napovedanih napadov.
4. Dotik iste puščice ali gumba »Izvedi« potrdi. Dotik drugam prekliče.
- Premik junaka: dotik junaka, nato polja. **Razveljavi** vrne zadnji premik ali karto, dokler nisi vlekel nove karte ali končal poteze.
- Vidno ves čas: preostale karte, menjave, premik, ★, »Končaj potezo«. Dotik sovražnika pokaže, kaj bo naredil.
- Pred prvo bitko en zaslon pomoči (največ 4 vrstice), kasneje na gumb »?«.

### Občutek udarca (glavni del prikaza)
- Let polje za poljem s pospeškom, nato **kratek zastoj ob trku** (60–100 ms), sploščitev figure, tresljaj bojišča glede
  na škodo, številka škode, prah ali iveri.
- Domino se predvaja po vrsti, tako da ga oko sledi. Vsak naslednji trk ima višji ton.
- Eksplozija, podiranje hlodov in padec v vodnjak imajo vsak svojo animacijo in zvok.
- Zadnji premagani sovražnik: upočasnjen posnetek.
- Cela karta naj traja pod 1,5 s (dolg domino lahko dlje); dotik pospeši. `prefers-reduced-motion`: brez tresljaja in zastojev.
- Vibracija telefona ob močnem trku, če je na voljo. Gumb za izklop zvoka.

### Grafika
- Začasna, a berljiva: nočni travnik, figure kot **preproste SVG lutke** z jasno silhueto (Klepec s palico, Krpan širok s
  coklo, Vila svetla, vedomec prosojen, mora temno ogrinjalo, volkodlak večji). Arkaninih ilustracij ne uporabi (prizori z ozadjem).
- Pogled poševno od spredaj po načrtu, stikalo **»Pogled: poševno / od zgoraj«** zamenja samo `projection.js`.
- **AI grafika:** ne, dokler ni odločitve.

### Kenney asseti

| Paket | Za kaj | Nujno | Brez njega |
|---|---|---|---|
| [Impact Sounds](https://kenney.nl/assets/impact-sounds) | trki: `impactWood_*`, `impactPunch_*`, `impactMining_*`, `impactPlank_*` | ne | sinteza WebAudio |

Zip je že v `D:/Git/Brainstorm/kenney/`. V repo samo uporabljene datoteke in vpis v `CREDITS.md`. Eksplozija in veter sta sinteza.

### Konec bitke
- Zmaga ali poraz, število potez, premagani **z okoljem / z udarci**, najdaljši domino, največja škoda z enim porivanjem.
- Velik gumb **»Še ena bitka«** (novo seme) in manjši »Ista bitka«. Seme je vidno, `?seed=` ga ponovi.
- Ob vrnitvi se vidi »Bitka št. N« (lokalni števec prek `shared/storage.js`). To je edini shranjeni podatek.

## Kaj ne spada sem

Meni, kampanja, dialogi, baza, nagrade, izbira junakov ali kompleta, vnos v `games.json`, hub, XP, napredek online, AI grafika
in več igralcev. Pravil ne posplošuj za kasnejše faze: igra v `games/nocna-straza/` nastane na novo.

## Testi pravil

Prazno bojišče 6 × 7, če ni navedeno drugače. »V« je vedomec, vse porivanje je v desno.

| # | Začetek | Moč | Pričakovano |
|---|---|---|---|
| 1 | V (2,3) | 2 | V na (4,3), brez škode |
| 2 | V (4,3) | 2 | V na (5,3), 2 škode |
| 3 | V (5,3) | 2 | ostane, 3 škode |
| 4 | V1 (2,3), V2 (3,3) | 2 | oba 3 škode, V2 na (4,3), V1 na (2,3) |
| 5 | V1 (2,3), V2 (4,3), V3 (5,3) | 3 | V1 na (3,3) s 3 škode, V2 skupaj 5 (premagan), V3 2 škode |
| 6 | V (2,2), vodnjak (3,2) | 1 | V premagan |
| 7 | V (2,3), sod (3,3), junak (4,4) | 2 | V 3 + 3 = 6, junak 3, sod izgine |
| 8 | V1 (2,3), hlodi (3,3), V2 (5,3) | 2 | V1 3, hlodi padejo na (4,3) in (5,3), V2 3, skladovnica izgine |
| 9 | volkodlak (2,3) | 2 | na (3,3), ker je težek |
| 10 | sod (1,3), V (4,3) | 3 | sod eksplodira na (3,3), V 2 + 3 = 5 |

Poleg tega:
- verižna eksplozija dveh sodov; enota z 0 zdravja še podre naslednjo; trk junaka; premet v vodnjak;
- porinjen sovražnik udari z novega mesta v isto smer in zadene svojega; volkodlak se zaleti v skalo;
- pritek ne gre skozi ovire; nedosegljiva smer ni ponujena; ★ ne gre pod 0 ali nad 8; največ 3 karte, 2 menjavi, 1 premik;
- menjava ob praznem kupu ne vrne iste karte; karte padlega junaka niso igralne;
- zasedeno polje okrepitve; zmaga šele po zadnji okrepitvi; poraz;
- **`preview` = `applyAction`** za vsa dovoljena dejanja v 50 naključnih stanjih; `applyAction` ne spremeni vhodnega stanja;
- isto seme in dejanja dajo isto stanje; 300 bitk z naključnimi dovoljenimi dejanji brez napake in z omejenim številom potez;
- **meja:** datoteke v `rules/` in `bot.js` ne vsebujejo `document`, `window`, `Math.random`, `Date`, časovnikov ali uvoza iz `view/`.

**Simulacija** (`run-node.mjs --sim 200`, požrešni bot, po postavitvah). To so cilji za uglaševanje, ne pogoj za prehod testov:
zmaga 60–90 %, 4–6 potez, vsaj 60 % sovražnikov premaganih z okoljem, vsaj v 70 % potez je na voljo trk s 3 ali več škode.
Če cilj ni dosežen, spremeni številke ali postavitve. Napiši dejanske rezultate, tudi če niso v ciljnem območju.

## Preverjanje

1. `node prototypes/nocna-straza/tests/run-node.mjs` in obstoječi `node tests/run-node.mjs` zelena.
2. Strežnik `mini-games` (port 8124): odigraj vsaj 3 cele bitke, vse postavitve, eno do poraza. Konzola brez napak.
3. Telefon 375×812 in namizje: bojišče, roka in gumbi so vidni brez drsenja, figure in oznake se ne zakrivajo, obe vrsti pogleda.
   Posnemi zaslone, jih preglej in popravi.
4. Na telefonu zadeneš pravo tarčo, tudi kadar figure stojijo druga pred drugo.
5. Iz 3 svojih bitk zapiši, kaj je bilo dolgočasno ali nejasno, in popravi najhujše.

## Na koncu

1. Stanje zgoraj in v tabeli faz → ✅ s commitom (narejeno 1/18). V »Dnevnik sprememb« v `NACRT.md` zapiši uglašene številke, rezultate simulacije in odstopanja.
2. `prompts/README.md`: vrstica serije in »Kaj lahko poženem zdaj« → »čaka odločitev A«. Točka 83 v `PREDLOGI-IGER.md` → 🟡.
   `PROGRESS.md`: kratek vnos z »Ni bilo preverjeno«.
3. Pospravi strežnik in zavihke. Commit na `main` v slovenščini, brez pusha.
4. Uporabniku daj povezavo `http://localhost:8124/prototypes/nocna-straza/` in ga prosi, naj odigra eno bitko in pove:
   **nadaljuj, popravi ali opusti**; ali napovedi napadov pomagajo; poševno ali od zgoraj. Ne odloči namesto njega in ne piši sklopa 2.
