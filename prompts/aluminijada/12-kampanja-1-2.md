# Aluminijada 12 — kampanja 1–2: okvir misij, Prvi šiht in Livarna

> **Stanje:** ✅ `64af594`, `4a07f07` (25. 12. 2026; meritve in zgrešeni cilji so v dnevniku načrta). Predpogoja: 10 ✅ (`4945cd0`) in 11 ✅ (`4f5b442`, `c28696f`). Odklene [13](13-kampanja-3-5.md).
>
> Uporaba: v novi seji (delovna mapa je koren repoja) napiši
> **»Preberi prompts/aluminijada/NACRT.md in v celoti izvedi prompts/aluminijada/12-kampanja-1-2.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Kampanja«, »Poteza«, »Ponovljivost«, odločitve O7 in O13–O16) in zemljevid modulov v `games/aluminijada/README.md`. Nato `engine/state.js`, `engine/turn.js`, `engine/step.js`, `engine/items.js`,
`data/maps/index.js`, `play/potek.js`, `play/nagrade.js`, `play/uvod.js`, `game.js` in `play/meni.js`; iz `play/tekma.js` in `engine/bots.js` samo dele, ki jih spreminjaš. Če koda ni taka, kot piše tukaj, velja koda.

## Cilj

Nov zavihek **Kampanja**: okvir, v katerem je misija **podatek in ne koda**, ter prvi dve poglavji z **12 misijami; šesta misija vsakega poglavja je šef** (torej 10 misij in 2 šefa). Napredek se shrani v `game_saves` in dela tudi offline.
Faza 13 mora zatem dodati 18 misij skoraj brez sprememb okvira.

**Igra je v živo.** Predlagani commiti: (1) okvir v motorju s testi, (2) zavihek, pogovori, napredek in misije 1-1 do 1-3, (3) 1-4 do 1-6 s šefom, (4) poglavje Livarna, (5) nagrade, dosežka, dokumenti. Do commita 5 je zavihek viden samo z `?kampanja=1`.

## Obseg

### 1. Misija kot podatek (`data/kampanja/`)

`index.js` (poglavja, vrstni red, `misija(id)`), `p1.js` in `p2.js` (misije), `karte.js` (karte samo za misije), `enote.js` (vrste enot). Oznake misij so `1-1` … `5-6` in se **pozneje ne spreminjajo**, ker so ključi napredka.

```js
{ id: '2-3', ime: 'Kokile na varno', karta: 'k:kokile', seme: 'k23', opis: '…', namig: '…',
  jaz: { enote: [{ x, y, hp }], zaloga: { kljuka: -1, nosilec: 2 } },
  drugi: [{ obrat: 'ft', stran: 1, bot: { t: 'vajenec', z: 'napadalen' }, zaloga: { … }, enote: [{ x, y, hp, vr: 'kovinar' }] }],
  predmeti: [{ k: 'zaboj', x, y, cilj: 1 }], pravila: { cas: 60, veter: [0, 0], voda: 0, zaboji: 0, najPotez: 6 },
  cilj: [{ k: 'poberi', n: 4 }], zvezdici: [{ k: 'brez-izgub' }, { k: 'potez', n: 4 }],
  skripte: [{ ko: { krog: 2 }, naredi: [{ k: 'gladina', n: 24 }, { k: 'napis', txt: '…' }] }],
  pogovor: { prej: [['joze', '…'], ['jaz', '…']], potem: […] } }
```

Imena polj lahko izboljšaš, zgradba pa naj ostane: test `preveriMisijo` zavrne neznano orožje, enoto, cilj, pogoj ali dejanje, mesto v tleh ali tekočini in poseben cilj brez predmeta.

### 2. Okvir v motorju (`engine/misija.js`, čista logika)

- `createGame(karta, { …, misija })` napolni `s.misija` (JSON: števci ciljev, že sprožene skripte, izid). **Polja `s.misija`, `u.vr`, `u.hpm` in nova polja v `cfg` obstajajo samo v misijah**, tako kot `s.trak` samo na kartah s trakovi.
  Zlati odtisi vseh dosedanjih tekem in `tests/aluminijada-orozja.js` ostanejo **nespremenjeni**. `VERSION` se poveča.
- **Točna postavitev:** enote stojijo na mestih iz podatkov, brez žreba; igralec začne, ekipe so na vrsti po vrstnem redu v podatkih. Zaloga je natanko navedena, `od` in prepoved VPN v prvi potezi ne veljata. Veter je v podanem razponu.
- **Kovičnik ni samoumeven.** Zdaj ga kot rezervo zapišejo `vRoko` (`step.js`), `startTurn` in `afterFire` (`turn.js`), `mislec` v `bots.js` pa ga preizkusi in lahko izbere, **ne da bi preveril zalogo**. Naredi eno funkcijo `privzetoOrozje(s, ekipa)`; v navadni tekmi vedno
  vrne Kovičnik. Bot brez Kovičnika oceni mesta s svojim prvim orožjem. Ekipa brez vsega orožja sme hoditi in končati potezo, prikaz pa pri tem ne sme pasti.
- **Največje zdravje enote:** `u.hpm ?? s.cfg.hp` skozi eno funkcijo na vseh petih mestih: malica (`items.js`), kopija (`turn.js`), ekipe v `hud.js`, `napisi.js` in izgled v `view.js`.
- **Mirujoča ekipa** (`miruje: 1`): tarče, ujeti sodelavci in stroji nikoli niso na potezi in ne podaljšajo kroga (`startTurn`, pogoj za konec kroga v `event`, `play/vrsta.js`).
- **Cilji:** `izloci` (vse sovražne enote ali določeno), `poberi` (posebni zaboji), `pridi` (enota stoji v območju; lahko več območij po vrsti), `resi` (dotakni se ujetega, ta odide na varno in ne šteje za izgubo), `varuj` (enota preživi `n` krogov), `prezivi`. Misija ima lahko več ciljev.
- **Pogoji za zvezdici** (samo ob uspehu, iz stanja motorja): izgube, porabljene poteze, krog, čas v stopnji `poteza`, škoda ob padcu, izločeni v tekočino, zdravje enote, pobrani zaboji, izločena dodatna enota, počeni sodi.
- **Neuspeh:** ni več igralčevih kovinarjev, varovana enota je izločena ali so porabljene poteze (`najPotez`, štejejo samo igralčeve). Uspeh in neuspeh v isti potezi pomenita **uspeh**.
- **Konec gre po eni poti:** ko so cilji med potezo izpolnjeni, se poteza konča (`umiritev` → `obracun`) in odloči ga `over()`. Misija samo z eno stranjo se ne sme končati takoj. `s.winner` ostane veljavna stran ali −1, da se stara podelitev in ponovitev ne pokvarita.
- **Poseben zaboj** eksplozija ne uniči; če pade v tekočino ali s karte, se vrne na začetno mesto. Tako misije ni mogoče nehote zakleniti.
- **Skripte** se sprožijo **samo med potezami** (stopnja `dogodek`), po vrsti v seznamu; vsaka enkrat, z `vsak: k` pa znova na vsakih `k` krogov, odkar je pogoj izpolnjen.
  Pogoji: krog, izločenih, rešenih, zdravje enote pod mejo, cilj dosežen. Dejanja: napis, zaboj na mestu, dodatna zaloga ekipe, okrepitev, gladina, konec z izidom. Okrepitev doda enote na konec `s.units`
  (indeks je id); preveri napise, atlas in spomin botov.
- **Boti:** mirujoče tarče in ujetih ne štejejo za soigralce v nevarnosti; varovano enoto napadajo kot vsakega nasprotnika. Drugega znanja o ciljih ne potrebujejo.
- Karte misij so v istem zapisu kot `m1.js`, oznaka je `k:<ime>`. Vrne jih `karta()`, **`jeKarta` in izbirnik pa jih ne poznata**, da ne pridejo v nastavitve ali v sobo.

### 3. Posebne ekipe in enote

`data/obrati.js`: seznam `POSEBNE` (`joze`, `tarce`, `stroji`, `roboti`) je v iskalniku `OBRAT`, **ne pa v `OBRATI`**. `net/razpored.js` in `play/nastavitve.js` izbiro obrata zdaj preverita z `OBRAT`; preveriti morata `OBRATI`, sicer bi ju spremenjeno sporočilo sprejelo.

| Vrsta (`vr`) | Zdravje | Posebnost | Videz (v kodi, `view/deli.js`) |
|---|---|---|---|
| `kovinar` | 100 | kot doslej | nespremenjen |
| `tarca` | 1–30 | miruje, izloči jo tudi padec v tekočino | lesena tarča na stojalu |
| `ujet` | 60 | miruje, čaka na rešitev | kovinar, ki maha |
| `stroj` | 150 | miruje, odriv 0 | talilna peč z merilnikom |
| `robot` | 60 | hodi, brez vrvi | majhen tovarniški robot z rjastim madežem |
| `sef` | 150–260 | odriv × 0,3; tekočina ga **ne izloči**, ampak vzame 80 in ga po obračunu vrne na začetno mesto | do 1,35-krat večji, svoj lik |

Telo za trke in zadetke ostane pri vseh 12 × 22, tudi pri šefu, zato se `bodyDist` in `free` ne spremenita. Vrnitev šefa uporabi isto pot kot `vrniKopije`.

### 4. Dvanajst misij

Številke so izhodišče: najprej misija, ki jo odigraš, nato uglaševanje. Trajanje je 2–8 minut na misijo, šef do 10.

**Poglavje 1: Prvi šiht** (nov kovinar v izmeni, vodi ga mojster Jože)

| id | Ime | Vrsta | Vsebina | Orožja | ★★ / ★★★ |
|---|---|---|---|---|---|
| 1-1 | Prvi dan | pot | hoja, skok in visok skok do izhoda, na poti 2 zaboja | brez | pobrana oba zaboja / do 2 potezi |
| 1-2 | Na tarčo | streljanje | 3 tarče, vsaka naslednja dlje; pri tretji piha veter 5 | Kovičnik | do 5 / do 3 strele |
| 1-3 | Čez zid | streljanje | 3 tarče za zidom in v jami: časovnik in odboj | Sodček, Rondela | do 5 / do 3 strele |
| 1-4 | Žerjavna proga | dirka na vrvi | s kljuko čez jašek do konca hale; med pripetji so varne police | Kljuka ∞ | brez padca / do 45 s hoje in vrvi |
| 1-5 | Prva tekma | boj | 2 proti 2, PCP, Vajenec, karta `m1` | 5 osnovnih | brez izgub / do 7. kroga |
| 1-6 | **Šef: Izpit** | šef | mojster Jože na viličarju, 150 zdravja; vsak tretji krog pripelje viličar | osnovna, Malica, Nosilec | brez izgub / do 8. kroga |

**Poglavje 2: Livarna** (prva gostujoča tekma pri LLT; na koncu prva rja)

| id | Ime | Vrsta | Vsebina | Orožja | ★★ / ★★★ |
|---|---|---|---|---|---|
| 2-1 | Vroča tla | boj | 3 proti 3 nad talino, FT, Vajenec, karta `livarna` | osnovna, Kolut, Kljuka | izguba največ enega / vsaj 2 v talino |
| 2-2 | En strel | uganka | en sam Kolut, trije sodi v verigi in 3 tarče; po zgrešenem strelu se postavitev takoj ponovi | Kolut 1 | počijo vsi sodi / pade tudi skrita četrta tarča |
| 2-3 | Kokile na varno | zbiranje | 4 posebni zaboji, talina se od 2. kroga dviga za 24 | Kljuka ∞, Nosilec 2, Padalo | do 5 / do 4 poteze |
| 2-4 | Ujeta izmena | reševanje | dva sodelavca za zasutimi stenami, en rov napačno odprt spusti sod | Gorilnik, Termit, Nosilec | brez škode sodelavcem / do 4 poteze |
| 2-5 | Varuj peč | obramba | peč preživi 5 krogov proti podivjanim robotom, okrepitev v 3. krogu | osnovna, Požarni zid, Gasilni aparat | peč nad 75 / izločeni vsi roboti |
| 2-6 | **Šef: Zajemalka** | šef | livarski robot, 220 zdravja; lije Livarski lonec, pod 110 se začne talina dvigati | osnovna, Kolut, Ostružki, Folija, Kljuka | brez izgub / do 9. kroga |

- **Nasprotniki v 1. in 2. poglavju so športni.** Roboti v 2-5 in 2-6 so pokvarjeni zaradi rje, **krivda ni na LLT ali kom drugem**. Po 2-6 Jože najde sled rje in košček zelenega plašča; kdo je to, pove šele 13.
- Uvod za prvi obisk (`play/uvod.js`) ostane. Kdor ga je končal, dobi v menijih predlog »Nadaljuj v kampanji«.

### 5. Zaslon, pogovori in izid

- **Zavihek Kampanja** za »Proti botom« (`play/kampanja.js`): poglavja kot pot z 6 postajami, zvezdice, zaklenjene misije s pojasnilom, izbira **svojega obrata** (kadarkoli). Če je nasprotnik isti obrat, ga zamenja prvi prosti. Sedem zavihkov mora na 375 px ostati brez vodoravnega drsenja strani.
- **Kartica misije:** opis, cilj, pogoja za zvezdici, orožja z ikonami, največ potez, gumb **Začni**. Brez predaje naprave.
- **Vrstica cilja med igro** (`view/misijabar.js`): cilj s števcem, preostale poteze, na dotik pogoja za zvezdici. Posebni zaboji, izhod in varovana enota imajo puščico ob robu zaslona, če niso v kadru. Barva ni edini znak.
- **Pogovor** (`view/pogovor.js`): 2–5 kratkih vrstic pred misijo in po njej; portret nariše koda iz delov v `deli.js` (Jože: siv brk, očala, moder plašč, kot v Alu obrambi). Dotik ali tipka gre naprej, »Preskoči« konča. Že videnega ob ponovitvi ne pokaže. Med potezo pogovora ni.
- **Izid:** uspeh pokaže tri zvezdice in kaj manjka, gumbi »Naprej«, »Še enkrat«, »Kampanja«. Neuspeh pove **razlog** (»Peč je ugasnila«) in ponudi takojšnjo ponovitev iste postavitve. Po treh neuspehih se pokaže `namig`: samo besedilo, **brez preskoka in brez skritega lajšanja** (O14).
- V premoru sta »Začni znova« in »Kampanja«. Osvežitev sredi misije jo začne znova; misije so kratke, zato se vmesno stanje ne shrani.
- `?debug=1&misija=2-3` odpre misijo neposredno in napredka ne zapiše.

### 6. Napredek (`play/napredek.js`)

- Ključ `aluminijada:kampanja:<uid>`, vrednost `{ v: 1, obrat, m: { '1-1': { z: 0–7, n: poskusov, p: najmanj potez } }, vid: ['1-1', …] }`. `z` so trije biti: cilj, prva in druga dodatna zvezdica; dodatni zvezdici lahko osvojiš v ločenih poskusih, a vsakič le, če je dosežen tudi cilj.
- **Svoj slot:** `cloudSync(hub, { slot: 'kampanja', … })`. Obstoječega slota `napredek` ne razširi: `mergeBags` zavrže imena, ki jih ne pozna, zato bi starejša odprta stran pri naslednjem zapisu kampanjo **izbrisala**.
- Pravilo ima `check` (neznane misije ohrani, neveljavne vrednosti zavrže) in `merge` (po misiji `z` z ALI, `n` največ, `p` najmanj; `vid` unija; `obrat` lokalni). Dve napravi nikoli ne izgubita zvezdic.
- Zagon zdaj ne čaka na oblak (`game.js`, `hub.games().then(…)`). Kampanja se nariše šele po `cloud.ready` (največ 4 s, prej »Nalagam napredek …«), pozna sprememba z druge naprave pa jo osveži prek `onRemote`. Gost ima samo lokalni zapis in obvestilo o tem; TV naprava zavihka nima.
- **Odklepanje:** naslednja misija se odpre z **eno zvezdico** prejšnje, naslednje poglavje s šefom. Izračuna se iz `m`, ne shrani se posebej.

### 7. Nagrade

- Nova čista funkcija `nagradaMisije` v `play/nagrade.js`, oddaja po isti vrsti (`zapisi`/`placaj`), da se nič ne odda dvakrat. `awardXp` samo ob uspehu: 15, za prvo opravljeno misijo še +25 (šef +60) in +10 za vsako novo zvezdico.
- `reportGame({ won, players: 1 })` brez `score` po vsakem uspehu, po neuspehu pa le, če je igralec odigral vsaj 3 poteze (sicer bi 2-2 oddala igro za vsak zgrešen strel). Dogodki `aluminijada:izlocen`, `:poteza`, `:zmaga`, statistika in dosežki tekem **se iz misij ne oddajo**: orožja in nasprotniki so prirejeni, naloga »Zmagaj tekmo« pa mora ostati tekma.
- Dosežka v `shared/achievements.js`: `prvi-siht` (končano 1. poglavje) in `ogenj-v-peci` (končano 2. poglavje). Predmetov in čelad ni (15); po O7 kampanja nikoli ne odklene orožij za igro z drugimi.

## Ne spada sem
Poglavja 3–5, rjavci in Mojster Oksid kot enote, AI slike zgodbe (13), karte 7–12 in urejevalnik misij (14), dnevni izziv, trgovina in čelade (15), glasba (16), kampanja v sobi ali za dva, izbira težavnosti, nova orožja, spremembe številk orožij.

## Kenney asseti
Neobvezno, **zipi so že v `kenney/`** (preveri; manjkajoči zip dela ne ustavi), brez njih sinteza iz `view/zvok.js`:
- [Music Jingles](https://kenney.nl/assets/music-jingles): kratek napev za uspeh, neuspeh in poraženega šefa.
- [Interface Sounds](https://kenney.nl/assets/interface-sounds): zvezdica, naslednja vrstica pogovora, odklenjena misija.

Imena datotek preveri v zipu. V repo največ 6 datotek, vir v `CREDITS.md`. Modeli in slike: ne, ker so enote narisane v kodi v istem slogu kot kovinarji.

## Preverjanje

**Preskoka ni, zato je prehodnost vsake misije treba dokazati.** Novo orodje `tools/aluminijada-kampanja.mjs`:
- `--boji --n 100`: v misijah z bojem, obrambo in šefom igralčevo ekipo vodi bot. Za `varuj` in `prezivi` šteje dosežen cilj.
- `--resitve`: za pot, streljanje, zbiranje, uganke in reševanje predvaja posnete rešitve (zapis vnosov iz `engine/zapis.js`, shranjen v `tests/aluminijada-misije/`), po eno za eno zvezdico in eno za vse tri. Rešitev je treba po spremembi motorja posneti znova; orodje pove, katera ne drži več.
- `--okno`: pri strelskih misijah in 2-2 preizkusi kote in moči okoli rešitve.

| Merilo | Cilj |
|---|---|
| Rešitve | vsaka nebojna misija ima posneto rešitev za ★ in za ★★★, dva zagona dasta isti odtis |
| Boj v 1. poglavju (1-5) | Kovinar na mestu igralca uspe v vsaj 85 %, Vajenec v vsaj 50 % |
| Boj in obramba v 2. poglavju (2-1, 2-5) | Kovinar vsaj 75 %, Vajenec vsaj 35 % |
| Šefa (1-6, 2-6) | Kovinar 60–85 %, Vajenec vsaj 25 % |
| Okno strela | uspeh pri odmiku vsaj ±6 enot kota in ±4 moči; pri 1-2 vsaj ±10 in ±6 |
| ★★★ | v bojih jo Mojster osvoji v 15–60 % uspehov |
| Trajanje | ocena za človeka do 8 min, šef do 10; čakanje na bote med potezama v povprečju do 30 s |

100 tekem ima napako do ±10 točk, zato tesne rezultate ponovi z drugim semenom. Dolge teke poženi v ozadju, v enem procesu.

- **Testi** (`tests/aluminijada-kampanja.js`, vpis v `tests/tests.js`): `preveriMisijo` za vseh 12; vsak cilj, pogoj, skripta in razlog neuspeha posebej; uspeh in neuspeh hkrati; ekipa brez Kovičnika (človek in bot); mirujoča ekipa in štetje krogov; poseben zaboj v talini; okrepitev;
  šef v talini; največje zdravje pri malici; ponovljivost in nadaljevanje iz posnetka sredi misije; kode `k:` nastavitve zavrnejo; posebnega obrata soba ne sprejme.
- **Napredek:** združevanje dveh naprav v obe smeri, pokvarjen zapis, neznana misija iz novejše različice, odklepanje, nagrada natanko enkrat tudi po osvežitvi na podelitvi. Nespremenjeno: slot `napredek`, zlati odtisi, tekme v sobi.
- **Brskalnik** (`?offline=1`): vseh 12 misij od kartice do izida, vsaj ena vsake vrste tudi z dotikom; neuspeh, trikratni neuspeh in namig; osvežitev sredi misije in po njej; dva zavihka istega igralca; gost; `prefers-reduced-motion`; 375×812, 812×375 in 1280×720;
  vrstica cilja in pogovor ne prekrivata gumbov ali kovinarja; navadna tekma in soba v 2 zavihkih delujeta kot prej; konzola brez napak.
- Zapiši, česa nisi preveril (pravi telefon, Safari, prava Supabase, ljudje). Uporabniku napiši, naj sam odigra **1-1 do 1-6** in pove, kje je obtičal: bot ne ve, ali je misija razumljiva.
- Dokumenti po načrtu (»Za vsako fazo«), tabela rezultatov misij v dnevnik, `README.md` igre (zapis misije in orodje), glavni `README.md`, vsi testi enkrat pred zadnjim commitom. Nove teste čez 3 s dodaj v `SLOW`.

## Sprejete odločitve (uporabnik, 25. 12. 2026)

1. Za naslednjo misijo zadošča ena zvezdica; **preskoka ni**.
2. Igralec vodi svoj izbrani obrat, ki ga lahko zamenja.
3. V tej fazi je zgodba samo v besedilu in likih iz kode; AI slike pridejo v 13.

## Odprte odločitve (velja predlog, če uporabnik ne reče drugače)

1. **Šef je šesta misija poglavja**, skupaj torej 30 misij in ne 35.
2. **Šefa tekočina ne izloči**, vzame mu 80 točk. Druga možnost: padec ga izloči, kar boj lahko konča z enim samim odrivom.
3. **Misije ne štejejo v statistiko in dosežke tekem.**
