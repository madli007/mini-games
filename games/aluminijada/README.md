# Aluminijada

Potezna topniška bitka malih kovinarjev iz obratov Impola in Alcada: uničljiv teren, veter, vrv, voda. Načrt serije in pravila:
[`prompts/aluminijada/NACRT.md`](../../prompts/aluminijada/NACRT.md). Igra je od 24. 12. 2026 `"live"`.

**Stanje (serija končana 26. 12. 2026):** popravljena kampanja in ravnovesje, hitrejši boti, dostopnost (večji napisi, ogenj z dvema dotikoma, tipkovnica, bralnik zaslona); glasba iz kode. Dnevni izziv petih strelov z lestvico, 12 nalog z enim strelom, čelade in pokali; urejevalnik kart in karte igralcev; dvanajst prizorišč; cela kampanja (pet poglavij, 30 misij, pet šefov, konec zgodbe); uvod za prvi obisk, nagrade, dosežki in statistika; cela tekma proti 1–9 botom ali za 2–10 ekip na eni napravi (vsi proti vsem, po straneh, skupaj proti botom; prazna mesta lahko vodijo boti) ali v sobi vsak na svoji napravi, tudi s TV-jem kot skupnim zaslonom, 30 orožij (tri redka samo iz zabojev), zaboji, mine, sodi, dvig vode, tri karte
(Stolpa S, Dvorišče M, Tovorna postaja L) in naključna ozemlja šestih vrst, nastavitve, vadba in podelitev. Prikaz je Three.js 0.187.0 (import map v `index.html`), brez slik: vse je narisano v kodi, le napis Impol je datoteka.

- **Motor** (`engine/`) je ponovljiv: `step(s, { m: tipke, c: ukaz }) → dogodki`, 60 korakov na sekundo, brez `Math.sin`, `Math.random` in ure.
  Stanje je JSON; `s.T` (maska terena) in `s.karta` sta skriti lastnosti, `attach(stanje, karta)` ju sestavi iz karte in `s.ops`.
- **Koti** so 0–1023 (0 desno, 256 gor), moč 0–100. `s.teams[].p` in `u.a` hranita zadnjo namero.
- **Strani:** `s.strani` in `team.stran`; pri igri vsi proti vsem je vsaka ekipa svoja stran. Potezo menja `engine/turn.js`, zmago odloča `sidesAlive`.
- **Predmeti** (zaboj, mina, sod) so v `s.items` (`engine/items.js`), prosta mesta zanje išče `engine/spots.js`. Orožja s poljem `cilj` (nosilec, VPN, lonec, dostava, zid, Ctrl+Z) preverja
  `targetError` v `engine/target.js`; ukaz je `{ k: 'tarca', x, y, a }`, neveljavno mesto vrne dogodek `zavrnjeno` brez izgube zaloge.
- **Nastavitve** (`play/nastavitve.js`): `veljavne(surovo)` popravi shranjen zapis in vrne `tekma()` za `createGame` ter oceno trajanja.
- **Karta** (`data/maps/`) je seznam oblik in mest za začetek, ne slika. **Orožje** je vrstica v `data/weapons.js` (polja so opisana na vrhu datoteke).
- **Orožja, ki trajajo:** dejanje na potezi `s.dej` (`engine/dejanje.js`, gorilnik; novo = vnos v `DEJANJA`), žareča tla `s.zar`, požarni zidovi `s.zidovi`, folija `u.fol`, padalo `u.m = 'pada'`. Vse je JSON, zato preživi osvežitev in prenos hosta; bot zna dejanje varno končati.
- **Vozili** (`engine/vozila.js`): viličar in dron sta dejanje `s.dej` s telesom v `s.dej.v`; premikajo ju tipke v `step`, zato novih sporočil v sobi ni. Med vožnjo stoji ura poteze in teče ura vozila; raznese šele nov pritisk, ne držan »Ogenj«.
- **Stanja:** virus `u.vir` (jemlje ob koncu kroga, tudi izloči; malica ozdravi), posodobitev `u.pos` (1 čaka na potezo zadetega, 2 med njo), varnostna kopija `u.kop` (vrnitev po obračunu), kava `s.kava` (preostala strela).
- **Redka orožja** (`zaboj: true`: DROP TABLE, Mainframe, viličar) imajo zalogo 0 in pridejo samo iz zabojev; `od` velja tudi zanje.
- **Varovalo:** `tests/aluminijada-orozja.js` primerja tekme s prvimi 12 orožji s stalnim odtisom; spremeni se samo, če namerno spremeniš staro pravilo.
- **Prizorišča** (`data/maps/{livarna,stiskalnica,valjarna,kovacija,skladisce,alcad,sevojno,sibenik,newyork,razvoj,menza,pohorje}.js`): podatki karte določajo vse posebnosti — `tekocina: 'talina'`, `trakovi`, `strop`, `nadstropja`, `prostor` (hala iz `view/prostori.js`), `izgled`, `tla`, `ekipe`, `meje` (za `preveri`). `zacetni` [{ k, v, x, y }] so predmeti ob začetku (Menza). Led (snov 4) drsi samo pri naklonu pod približno 0,5. Po spremembi oblike ali mest posodobi zlate odtise v `tests/aluminijada-karte.js` in povečaj `VERSION`.
- **Trakovi** (`engine/trakovi.js`): stečejo za 240 korakov po strelu, `s.trak` obstaja samo na kartah s `trakovi`. Umiritev počaka nanje.
- **AI ozadja** (`art/ozadja/`, `view/ozadja.js`): `node tools/art.mjs next aluminijada/ozadja`. Brez slike, ob napaki ali z nastavitvijo »Ozadja: Klasična« ostane hala iz kode.
- **Naključno ozemlje** (`engine/ozemlja.js`) določa koda `o:<vrsta>:<s|m|l>:<seme>`; `karta(id)` (`data/maps/index.js`) vrne ročno ali naključno karto, `null` za neveljavno kodo. Zavrnjena karta dobi naslednji poskus
  iz istega semena, po 12 poskusih varno obliko. Nova vrsta: vrstica v `VRSTE` in funkcija v `DELAJ`. Sprememba oblik spremeni stare kode: posodobi zlate odtise v `tests/aluminijada-ozemlja.js` in povečaj `VERSION`.
- **Preizkus:** `?debug=1` (drsniki fizike, trki, preskok poteze, `window.alu`), `&seme=…` izbere seme. Izbrane vrednosti zapiši v `data/balance.js`.
- **Prikaz** (`view/`) stanje samo bere: `draw(state, events, camera, info)`. `polje.js` iz maske izračuna rob, globino, travo in snovi po kosih 256 × 256
  (po posegu samo zadete), `teren.js` je senčilnik; `gib.js` izračuna pozo, `lik.js` jo nariše iz delov v `deli.js` (nov videz lika = `deli.js`);
  `serija.js` nariše vse sličice v enem klicu. Imena in zdravje so HTML (`napisi.js`), zato so čitljiva pri vsaki povečavi.
- **Kakovost** (`view/kakovost.js`): Nizka, Srednja, Visoka, privzeto samodejno. Če nižja stopnja ne pomaga (zaslon je omejen na 30 sličic), se vrne prejšnja.
- **Ponovitev** (`play/ponovitev.js`) z motorjem znova odigra zapis poteze iz posnetka; tekme se ne dotakne. Pri `prefers-reduced-motion` je ni, prav tako ne tresenja.
- **Zvok** (`view/zvok.js`): Kenney iz `sounds/`, streli in poki sintetizirani; brez datotek ostane sinteza.
- **Glasba** (`data/skladbe.js` zapis not, `view/sinteza.js` izris, `view/glasba.js` predvajalnik): šest podlag s plastjo napetosti, nastavitev `glasba` 0–100 (privzeto 40). V sobi s TV-jem igra samo TV. Vse skladbe zapored: `glasba.html`.
- **Boti** (`engine/bots.js`, poti v `engine/pot.js`, težavnosti in značaji v `data/boti.js`): `mislec(stanje, { t, z }, spomin)` je generator po kratkih kosih in vrne
  `{ zapis, opis }`; zapis se predvaja od prvega koraka stopnje »poteza«. `potezaBota` naredi isto naenkrat, `odigrajPotezo` pa potezo še odigra. Stanja ne spremeni,
  naključje je iz `s.rng` in številke poteze. `spomin` (navaden objekt ekipe) hrani zadnjo tarčo za popravek napake. `teams[i].bot` v nastavitvah motor prezre.
- **Potek in viri:** `Tekma` samo riše; korake dela `this.potek` — `Krajevna` (`play/potek.js`, ena naprava) ali seja sobe. Vir vnosa (`play/viri.js`) je človek, bot ali omrežje.
- **Sobe** (`net/`): vodja poteze simulira takoj in vsakih 100 ms pošlje vnose, drugi jih predvajajo ~300 ms za njim; ob koncu poteze vsi primerjajo odtis. Host vodi bote in prevzeme,
  `epoha` (en števec za celo tekmo) razveljavi pozne pakete, `mandat` odloča med hosti. `net/protokol.js` ne pozna brskalnika (čas in pošiljanje dobi od zunaj), `net/razpored.js` računa sedeže, obrate in strani.
- **TV in telefoni** (`net/vloge.js`, videz v `tv.css`): zaslon naprave je `tv` (samo svet, brez sedeža in gumbov), `krmilnik` (telefon, ko je v sobi TV) ali `oboje`. Vlogo določa `hub.tvView()`, nikoli URL; ob prihodu in odhodu TV-ja se zamenja sredi poteze.
  Ko je host TV, nastavitve, začetek in preskok vodi prvi igralec na telefonu (`odloca`, sporočilo `zelja`). TV predvaja z manjšo zalogo (`ZAMIK`), ki se ob zastojih podaljša.
- **Oznake za soigralce** (🎯, ⚠️, 👣; največ dve na igralca, do konca poteze) so **»na časten način«**: sporočilo pride vsem v sobi, nasprotnikova naprava in TV ga le ne pokažeta. V odtis stanja ne gredo.
- **Čakanje** (`play/cakanje.js`): ocena do tvoje poteze iz trajanja dosedanjih potez, orožje za naslednjo potezo vnaprej; ko so vsi ljudje izločeni, boti tečejo 2× in tekmo lahko preskočiš na podelitev.
- **Meritev zamika:** `?debug=1` na TV-ju in telefonih pokaže zamik za vodjo poteze, zalogo in zastoje.
- **Odtis in Supabase:** Realtime preuredi ključe objektov, `hashGame` pa je odvisen od vrstnega reda, zato stanje v `posnetek` potuje kot besedilo JSON. Test `svet()` v `tests/aluminijada-mreza.js` ključe namenoma obrne.
- **Različica** (`engine/version.js`): **povečaj `VERSION` ob vsaki spremembi motorja, orožij, kart ali sporočil.** Naprave z različno različico ne igrajo skupaj; igralec dobi okno »Igra je bila posodobljena«.
- **Preizkus sobe:** `?offline=1&igralec=2` v več zavihkih, slabo omrežje `&zamik=200&izguba=10`, `&debug=1` pokaže `window.alu`. TV je `?offline=1&tv=1`. Brskalnik v skritem oknu ne riše, zato TV preizkušaj v ločenem vidnem oknu.
- **Ravnovesje in trajanje:** `node tools/aluminijada-sim.mjs` (tekme, `--orozja`, `--zadetki`, `--daj id:n` za začetno zalogo, `--procesov k` za vzporeden tek); po spremembi orožij, pravil, kart ali botov. Privzetki in ocena v `play/nastavitve.js` so umerjeni z njim.
- **Nagrade** (`play/nagrade.js`, dnevnik potez `play/dnevnik.js`): `zapisi()` ob koncu tekme shrani klice huba pod ključem tekme, `placaj()` jih odda ob podelitvi (ali po 9 s, ali ob naslednjem zagonu); vsak klic se odčrta pred izvedbo, zato se ne ponovi.
  Hub kliče samo ta modul. TV, gledalec, vadba, uvod in tekma brez lastnega strela ne oddajo ničesar. Preizkus pred objavo: `?offline=1&nagrade=1` (**brez `offline=1` piše v pravo bazo**).
- **Dvig vode po karti:** `vodaPo` v zapisu karte (Livarna, Stiskalnica, Razvoj, New York, Menza) velja, dokler igralec vode ne nastavi sam (`vodaKarte` v `play/nastavitve.js`).
- **Dostopnost:** nastavitvi `veliki` (razred `is-veliki`) in `dva` (`Vnos.dva`: prvi pritisk polni, drugi ustreli; smer vozila se zapne). Okna: `view/fokus.js` drži tabulatorko v oknu in vrne fokus. `view/bralnik.js` pove eno sporočilo na potezo v `#bralnik` (`aria-live`); novo obvestilo naj ne govori med letom.
- **Prvi obisk** (`play/uvod.js`, okvir `view/uvodbar.js`): štirje koraki na karti M s stalnim semenom (sprememba karte ali motorja ga lahko pokvari, varuje test). Nov korak = vrstica v `KORAKI`, pogoj v `po()` in besedilo za dotik in tipkovnico.
- **Objava:** v živo od 24. 12. 2026; nagrade oddaja samo, dokler je v `games.json` `"live"` (zadnje znano stanje hrani lokalno).
- Testi: `node tests/run-node.mjs aluminijada` (z `--hitro` brez dolgih testov botov in mreže); mreža je v `tests/aluminijada-mreza.js`, TV in čakanje v `tests/aluminijada-tv.js`, ozemlja v `tests/aluminijada-ozemlja.js`, nagrade in uvod v `tests/aluminijada-nagrade.js`.
- Simulator na naključnih ozemljih: `--karta o:grici:m` (vsaka postavitev novo seme).

## Kampanja

Misija je podatek v `data/kampanja/p1.js`, `p2.js` …; izvaja jo `engine/misija.js` (stanje v `s.misija`, v navadni tekmi ga ni), zavihek in potek vodi `play/kampanja.js`.
Ena zvezdica odpre naslednjo misijo, preskoka ni. **Oznak misij (`1-1`) ne spreminjaj**, ker so ključi napredka.

| Polje | Pomen |
|---|---|
| `id`, `ime`, `opis`, `namig`, `seme` | oznaka, besedila (namig po treh neuspehih) in seme tekme |
| `vrsta` | `pot`, `streljanje`, `uganka`, `zbiranje`, `resevanje` (posneta rešitev) ali `boj`, `obramba`, `sef` (preveri jih bot) |
| `karta` | navadna karta (`m1`, `livarna`) ali karta samo za misije `k:<ime>` iz `data/kampanja/karte.js` |
| `jaz` | igralčeva ekipa: `enote` [{ x, y, smer }] in `zaloga` { orožje: število, −1 = neomejeno } |
| `drugi` | druge ekipe: `obrat`, `stran` (0 = igralčeva), `bot` { t, z, zna } ali `miruje: 1`, `zaloga`, `enote` (`vr` vrsta iz `enote.js`, `hp`, `oz` oznaka za cilje in skripte, `ime`) |
| `predmeti` | `zaboj`, `mina`, `sod`; `cilj: 1` = posebni zaboj, ki ga pobere samo igralec |
| `pravila` | `cas` poteze v sekundah, `veter` [od, do], `najPotez`, `zaboji`, `voda`, `tema` (luči so ugasnjene) |
| `cilj` | izpolnjeni morajo biti vsi: `izloci` (vse ali `kdo`), `poberi` n, `pridi` mesta, `resi` n (`vsi`: šteje na koncu zadnje poteze), `varuj` kdo in n krogov, `prezivi` n krogov, `zgoraj` (toliko enot nad višino) |
| `zvezdici` | natanko dva dodatna pogoja: `brez-izgub`, `izgub`, `potez`, `krog`, `cas`, `brez-padca`, `tekocina`, `zdravje`, `zaboji`, `izlocen`, `izloceni`, `sodi`, `brez-skode` |
| `skripte` | med potezama: `ko` (en pogoj: `krog`, `izlocenih`, `resenih`, `zdravje` { kdo, pod }, `cilj`), neobvezno `vsak` n krogov, `naredi` [`napis`, `zaboj`, `zaloga`, `okrepitev`, `gladina`, `veter`, `konec`] |
| `pogovor` | `prej` in `potem`, vsak 2–5 vrstic [govorec, besedilo]; govorci so v `besedila.js` |

- **Rjavci** (`vr` v `enote.js`): mali, navadni, kislina, plavalec in šefi delovodja, velikan, kolos ter Mojster Oksid. Riše jih `view/rjavci.js`. Bot dobi `cilj` (oznaka enote), da napada varovano stvar, `hoja` v `enote.js` omeji, koliko prehodi.
- **Zgodba:** besedila diapozitivov in zahval so v `data/kampanja/zgodba.js`, okna v `view/zgodba.js`. Slika (`art/zgodba/`) nadomesti samo ozadje, ob napaki ali počasnem nalaganju ostane prizor iz kode. Karte `k:sevojno`, `k:sibenik` in `k:newyork` (`mesta.js`) so osnova istoimenskih prizorišč, a imajo svoj zapis: oznake, oblike in gladine ne spreminjaj, ker so na njih posnete rešitve (varuje test).
- **Preverjanje zapisa:** `preveriMisijo` (`data/kampanja/preveri.js`) vrne seznam napak; uporabljajo ga testi.
- **Napredek** (`play/napredek.js`): svoj oblačni zapis (slot `kampanja`), gost ga ima samo na napravi. `z` so biti zvezdic: 1 = končana, 2 in 4 = dodatni zvezdici.
- **Nova misija:** zapis v poglavju, po potrebi karta, za nebojno misijo še navodili za ★ in ★★★ v `tools/lib/aluminijada-resitve.mjs`.

Prehodnost dokazuje `node tools/aluminijada-kampanja.mjs`:

| Ukaz | Kaj naredi |
|---|---|
| `--resitve` | predvaja posnete rešitve iz `tests/aluminijada-misije/` in pove, katera ne drži več |
| `--posnemi [1-1,…]` | znova posname rešitve po navodilih; po spremembi motorja, kart ali misij |
| `--boji [--n 100] [--misija 1-5,2-1] [--tezavnost kovinar,vajenec,mojster] [--procesov 4]` | igralčevo ekipo vodi bot: uspeh, zvezdice, krogi in ocena trajanja |
| `--okno` | strelske misije: za koliko se smeta spremeniti kot in moč, da strel še uspe |

## Izzivi in oprema

- **Strelišče:** `pravila.strelisce = { veter: [po strelih], cas?: [vžigalnik po strelih] }` v zapisu misije. Ni hoje (← → samo obrneta), ure in škode igralcu; strel je odvisen le od kota in moči. Navadne misije polja nimajo, zato je njihov odtis enak.
- **Dnevni izziv** (`engine/dnevni.js`): `dnevni(datum)` iz semena sestavi karto, pet tarč, orožja in veter; `stevec()` šteje točke iz dogodkov motorja (do 100 za bližino v krogu `BLIZU`, 100 za podrto tarčo). Izid se vedno izračuna iz petih shranjenih strelov.
- **En poskus:** `play/dnevni.js` vsak strel takoj zapiše (slot `dnevni`); pri dveh napravah velja zapis z več streli. Lestvica: `seed` = datum, `meta` = `{ v, strel }`. Strele drugih je mogoče pogledati po svojem poskusu in samo pri isti `VERSION`.
- **Spremembe motorja, ki vplivajo na izziv, pushaj zvečer:** po spremembi `VERSION` posnetkov istega dne ni več mogoče pogledati, igralci istega dne pa lahko dobijo drugačno postavitev.
- **Naloge z enim strelom** (`data/naloge.js`, `n-1` … `n-12`) so misije z `najPotez: 1`; potek in napredek (slot `izzivi`) sta v `play/naloge.js`, iskanje strelov in okna v `tools/lib/aluminijada-naloge.mjs`. Po spremembi besedila ali cilja znova posnemi rešitev (`--posnemi n-5`), ker so cilji del odtisa.
- **Čelade in pokali** (`view/oprema.js`): vse je narisano v kodi. Oprema je samo videz: bere se iz `equipped`, nikoli iz stanja, nastavitev ali odtisa. Nov dodatek = risba v `CELADE` ali `POKALI`, vnos v `shared/cosmetics.js` in `node tools/shop-sql.mjs --write`.
- **Preizkus drugega dne:** `?offline=1&nagrade=1&debug=1&dan=2026-12-31`. Preverjanje dni: `node tools/aluminijada-dnevni.mjs --dni 50 --od 2026-12-25` (`--tocke` izmeri točke, `--vrsta jama`). Testi: `node tests/run-node.mjs "aluminijada izzivi"`.

## Karte igralcev

**Navodilo.** V izbirniku kart pod »Karte igralcev« pritisni »Nariši karto«. En prst ali levi gumb riše, dva prsta ali desni gumb premikata pogled, kolesce povečava. Tipke 1–8 izberejo orodje, 9 pokaže celo karto, Ctrl+Z in Ctrl+Y razveljavita in uveljavita, Delete izbriše izbrano. Spodnja vrstica pove, kaj karti še manjka; dotik napake pokaže mesto.
»Predlagaj mesta« postavi začetna mesta, »Zrcali« prepiše levo polovico na desno. »Preizkusi« odpre karto v vadbi ali proti botu (brez nagrad), »Objavi« pa jo po tekmi dveh botov pokaže drugim. V sobi karto izbere host, drugi jo dobijo samodejno.

**Zapis** (`engine/lastna.js`): `{ v: 1, map, size: [W / 20, 36], ime, vel, voda, talina, strop, videz, mine, sodi, trakovi: [[x, y, w, smer]], mesta: [[x, y]] }`. Oblike so seznami: `['p', snov, x, y, w, h]`, `['k', snov, x, y, r]`, `['m', snov, gladko, x1, y1, …]`, `['c', snov, r, x1, y1, …]` (čopič); snov 0 izreže. Meje so v `MEJE`.
- **Tuj vnos:** karta iz baze, sobe ali datoteke gre vedno skozi `preveriZapis()` (register: `dodajLastno`). Ime in vzdevek sta samo besedilo (`esc`, `textContent`).
- **Oznaka** `u:<8 hex>` je odtis vsebine brez imena. `jeKarta('u:…')` velja le, če je karta v registru te naprave. Sprememba pretvorbe v `izZapisa` spremeni že objavljene karte: povečaj `VERSION` in zapis `v`.
- **Soba** (`net/karte.js`): `karta` nosi zapis kot besedilo JSON, `dajkarto` ga zahteva; odgovori host, sicer naslednji, ki ga ima. Karta tekoče tekme je do konca v `sessionStorage`.
- **Osnutki** (`editor/osnutki.js`): `game_saves`, slot `karta-<n>`; ob sporu dveh naprav ostaneta oba. Karta brez objave ne da dosežkov.
- Preizkus: `editor.html?offline=1&debug=1` pokaže `window.ured`. Testi: `node tests/run-node.mjs "aluminijada karte igralcev"` in `"aluminijada mreza karte"`.

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (141 modulov, 11775 vrstic). Preberi to, nato samo module, ki jih spreminjaš
(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs aluminijada`.

| Modul | Vrstic | Vloga | Glavni izvozi |
|---|---|---|---|
| `data/balance.js` | 41 | vse številke fizike in pravil (enote, sekunde). | `B`, `B0` |
| `data/boti.js` | 19 | težavnosti in značaji botov kot podatki. | `TEZAVNOSTI`, `TEZAVNOST`, `ZNACAJI`, `botOf` |
| `data/kampanja/besedila.js` | 68 | kampanja z besedami — cilji, pogoji za zvezdici, razlogi za neuspeh in govorci v pogovorih. | `potez`, `cilj`, `cilji`, `kratko`, `pogojBesedilo`, `razlog` … (+2) |
| `data/kampanja/enote.js` | 29 | vrste enot v kampanji (zdravje, mirovanje, odriv, tekočina, orožja). | `ENOTE`, `delezOdriva` |
| `data/kampanja/index.js` | 40 | poglavja in misije po vrsti, iskanje po oznaki, nastavitve za createGame in odklepanje. | `POGLAVJA`, `MISIJE`, `misija`, `poglavje`, `naslednja`, `odprta` … (+5) |
| `data/kampanja/karte.js` | 115 | karte samo za misije (oznaka k:<ime>), v istem zapisu kot data/maps/m1.js. | `KARTE` |
| `data/kampanja/mesta.js` | 66 | karte treh mest iz 3. poglavja (Sevojno, Šibenik, New York), velikost M, v istem zapisu kot data/maps. | `sevojno`, `coln`, `sibenik`, `newyork` |
| `data/kampanja/p1.js` | 78 | 1. poglavje kampanje »Prvi šiht« (misije 1-1 do 1-6). | — |
| `data/kampanja/p2.js` | 89 | 2. poglavje kampanje »Livarna« (misije 2-1 do 2-6). | — |
| `data/kampanja/p3.js` | 89 | 3. poglavje kampanje »Po svetu« (misije 3-1 do 3-6): Sevojno, Šibenik in New York; v Šibeniku se prvič pokažejo rjavci. | — |
| `data/kampanja/p4.js` | 97 | 4. poglavje kampanje »Izpad v Alcadu« (misije 4-1 do 4-6). | — |
| `data/kampanja/p5.js` | 106 | 5. poglavje kampanje »Velika rja« (misije 5-1 do 5-6) in konec zgodbe. | — |
| `data/kampanja/preveri.js` | 45 | preveriMisijo — seznam napak v zapisu misije (neznano orožje, enota, cilj, pogoj ali dejanje, mesto v tleh ali tekočini, cilj brez predmeta). | `preveriMisijo` |
| `data/kampanja/zgodba.js` | 18 | diapozitivi zgodbe (uvodi v poglavja, razkritje, konec) in zaključni napisi. | `DIAPOZITIVI`, `PRED_MISIJO`, `KONEC`, `NAPISI` |
| `data/maps/alcad.js` | 21 | prizorišče »Alcad, strežniška soba« (velikost S): strop, dve etaži ozkih hodnikov med omarami in hladilni bazen pod tlemi; boj od blizu. | — |
| `data/maps/index.js` | 50 | seznam pripravljenih kart in karta(oznaka), ki pozna ročne karte, naključna ozemlja in karte igralcev iz registra. | `MAPS`, `primerna`, `PRIZORISCA`, `register`, `dodajLastno`, `jeKarta` … (+4) |
| `data/maps/kovacija.js` | 27 | prizorišče »Kovačija« (Stampal, velikost M): mirujoče jekleno kladivo z vrha sveta nad nakovalom razdeli karto; mimo gre raven strel, lok čez ali … | — |
| `data/maps/l1.js` | 32 | ročna karta »Tovorna postaja« (velikost L) za 6–10 ekip: trije otoki, žerjavne proge, skladišče in dolga dvorana pod zemljo. | — |
| `data/maps/livarna.js` | 29 | prizorišče »Livarna« (LLT, velikost M): talina namesto vode, dve ploščadi s pečema, otok s kokilami in jeklena žerjavna proga čez sredino. | — |
| `data/maps/m1.js` | 29 | ročna karta »Dvorišče« (velikost M): dva griča, jama, jeklena polica, most in voda na obeh straneh. | — |
| `data/maps/menza.js` | 26 | prizorišče »Menza« (velikost S): jedilnica s stropom, mizami in dolgim pultom, zadaj kuhinja v višji etaži; tla so tanka, pod njimi je poplavljena … | — |
| `data/maps/newyork.js` | 11 | prizorišče »New York« (velikost M): pet streh z vodnimi stolpi nad globokimi ulicami; tri ulice so poplavljene. | — |
| `data/maps/pohorje.js` | 35 | prizorišče »Pohorje« (velikost L): trije zasneženi vrhovi z ledenimi smučišči, koča, stebri žičnice in globače z vodo med vrhovi. | `PROGE` |
| `data/maps/razvoj.js` | 27 | prizorišče »Razvoj, preskusni poligon« (velikost M): pet jeklenih celic, vsaka z odprtinama na dveh straneh; strel moraš odbiti ali najti odprtino. | — |
| `data/maps/s1.js` | 25 | ročna karta »Stolpa« (velikost S): dva stolpa z nadstropji, ozek jašek z vodo na sredini in malo prostora. | — |
| `data/maps/sevojno.js` | 7 | prizorišče »Sevojno« (Seval, velikost M): pet trakov, srednji pelje čez jašek med halama. | — |
| `data/maps/sibenik.js` | 6 | prizorišče »Šibenik« (TLM, velikost M): dolg pomol z morjem na obeh straneh, čolna in otoček s svetilnikom. | — |
| `data/maps/skladisce.js` | 21 | prizorišče »Skladišče rondel« (Rondal, velikost L): sedem visokih stolpov iz tankih plasti; en krater odpre luknjo v spodnje nadstropje, spodkopan … | — |
| `data/maps/stiskalnica.js` | 28 | prizorišče »Stiskalnica« (PCP, velikost M): štiri nadstropja dolgih profilov z zamaknjenimi odprtinami; raven strel gre skozi celo nadstropje. | — |
| `data/maps/valjarna.js` | 23 | prizorišče »Valjarna« (FT, velikost L): šest tekočih trakov na treh višinah, ki stečejo po strelu, in zvitki pločevine kot zaklon. | — |
| `data/maps/videz.js` | 18 | videzi za karte igralcev — dvanajst prizorišč in dvorišče; iz karte prizorišča vzame samo ozadje, odtenek in tla. | `VIDEZI` |
| `data/naloge.js` | 34 | dvanajst nalog z enim strelom — karte (oznaka n:<številka>) in zapisi v obliki misije (n-1 … n-12). | `NALOGE`, `naloga`, `KARTE_NALOG` |
| `data/obrati.js` | 29 | ekipe (kratko in polno ime, barva, znak na čeladi, vzdevki kovinarjev). | `OBRATI`, `STRANI`, `POSEBNE`, `OBRAT`, `jeObrat` |
| `data/skladbe.js` | 96 | zapis šestih skladb (melodija, akordi, bas, tolkala) in plasti napetosti; compose(id) iz njega naredi seznam not. | `SKLADBE`, `VRSTNI_RED`, `midi`, `akord`, `akordi`, `melodija` … (+2) |
| `data/weapons.js` | 68 | orožja kot podatki; vrsta (kind) pove, katero obnašanje jih izvede (engine/step.js). | `SKUPINE`, `WEAPONS`, `DRUGO`, `jeOd`, `WEAPON`, `KAVA` … (+3) |
| `editor/delavec.js` | 6 | Web Worker za naloge urejevalnika (naloge.js), da risanje ne zastane. | — |
| `editor/model.js` | 132 | urejanje zapisa karte — dodaj, premakni, izbriši, zrcali, začetna mesta, iskanje oblike pod kazalcem in zgodovina korakov. | `sirina`, `Zgodovina`, `okvir`, `tocke`, `poenostavi`, `pravokotnik` … (+17) |
| `editor/naloge.js` | 59 | počasno delo urejevalnika — preverjanje karte, predlog mest, naključno ozemlje in pogoj za objavo. | `createIzvajalec`, `createNaloge` |
| `editor/objava.js` | 43 | pogoj za objavo karte — brez napak, 30 postavitev z največ kovinarji in tekma dveh botov, ki se konča v 25 krogih (ena od treh). | `POSTAVITEV`, `NAJVEC`, `pogoj`, `besediloObjave` |
| `editor/okna.js` | 88 | okna urejevalnika — moje karte, nova karta (prazna, kopija, naključna, datoteka), preizkus v igri in objava s preverjanjem. | `PREIZKUS`, `createOkna` |
| `editor/osnutki.js` | 92 | osnutki kart (do 20) — lokalni predpomnilnik in po en oblačni zapis (game_saves, slot karta-<n>) na osnutek; ob sporu dveh naprav ostaneta oba. | `NAJ_OSNUTKOV`, `kljucOsnutkov`, `preveriOsnutek`, `kopijaImena`, `uskladi`, `Osnutki` |
| `editor/platno.js` | 88 | risanje karte v urejevalniku — pogled (premik, povečava), sloj terena z vektorskimi oblikami, mreža, gladina, mesta, izbor in kovinar v pravem merilu. | `barvaSnovi`, `narisiObliko`, `Platno` |
| `editor/urejevalnik.js` | 174 | stran urejevalnika kart — orodja, bližnjice, lastnosti, preverjanje v živo, samodejno shranjevanje osnutka. | — |
| `editor/vnos.js` | 38 | kazalec na platnu — en prst ali levi gumb riše, dva prsta premikata in povečata, desni ali srednji gumb premika, kolesce povečava. | `createVnos` |
| `engine/bots-vozila.js` | 113 | kako bot načrtuje orožja faze 10 — vožnja viličarja, pot drona med ovirami, omara in izbris z neba ter vrednost virusa, posodobitve in kopije. | `vrednostVirusa`, `vrednostPosodobitve`, `izbris`, `omara`, `voznja`, `let_` … (+1) |
| `engine/bots.js` | 483 | bot izbere mesto, orožje, kot in moč ter vrne zapis poteze (iste vnose kot človek). | `kotProti`, `mislec`, `potezaBota`, `odigrajPotezo` |
| `engine/dejanje.js` | 51 | trajno dejanje na potezi — orožje, ki po sprožitvi teče samo (Gorilnik; vozili sta v engine/vozila.js). | `omeji`, `zacniDejanje`, `koncajDejanje`, `korakDejanja` |
| `engine/dnevni.js` | 113 | dnevni izziv petih strelov — iz datuma naredi karto in zapis v obliki misije (orožje, veter in vžigalnik po strelih), prešteje točke in odigra … | `STRELOV`, `BLIZU`, `ORODJE`, `VRSTE_DNI`, `jeDan`, `jeDnevna` … (+3) |
| `engine/hash.js` | 12 | odtis stanja in maske terena (FNV-1a) za primerjavo med napravami in v testih. | `hashText`, `hashMask`, `hashGame` |
| `engine/items.js` | 93 | predmeti na karti — zaboji (padalo, pobiranje), mine (bližina, 3 s) in sodi; padanje in odziv na zadetek. | `VIS`, `inItem`, `itemDist`, `addItem`, `dropCrate`, `hitItem` … (+2) |
| `engine/lastna.js` | 171 | karta igralca — kratek zapis, preverjanje tujega vnosa, oznaka u:<odtis>, pretvorba v zapis karte za motor in nazaj. | `RAZLICICA`, `MEJE`, `KOVINARJEV`, `PRAZNA`, `cistoIme`, `jeOznakaLastne` … (+8) |
| `engine/misija.js` | 189 | okvir misij kampanje — postavitev iz podatkov (tudi vrste enot, zavezniki in okrepitve), cilji, pogoja za zvezdici, skripte med potezami, razlogi … | `prostoMesto`, `postaviMisijo`, `napredek`, `pogoj`, `izidMisije`, `sproziSkripte` … (+4) |
| `engine/ozemlja.js` | 271 | naključna ozemlja iz semena (šest vrst, tri velikosti), izbira začetnih mest in preverjanje karte. | `VRSTE`, `VRSTA`, `VELIKOSTI`, `oznaka`, `beri`, `izberiMesta` … (+4) |
| `engine/posebna.js` | 81 | izvedba orožij, ki niso navaden pok: Termit (rov navzdol), pošiljke z neba, Stiskalnica (profil), Gasilnik (oblak), stanja kovinarja (Folija, … | `vname`, `zge`, `zNeba`, `odZgoraj`, `dolzinaProfila`, `naProfilu` … (+5) |
| `engine/pot.js` | 96 | kam lahko pride kovinar — hoja s skoki, zamahi z vrvjo in skoki s padalom, preizkušeni na kopiji kovinarja z istim gibanjem kot v igri. | `okolje`, `hoja`, `hodi`, `zamahi`, `spadalom` |
| `engine/rng.js` | 24 | naključje s stanjem v navadnem številu (mulberry32), da je stanje tekme čist JSON. | `seedOf`, `next`, `int`, `shuffle` |
| `engine/rope.js` | 90 | žerjavna kljuka — pripetje, nihanje, navijanje, ovijanje okoli vogalov in spust s hitrostjo. | `hookPoint`, `attach`, `release`, `moveRope` |
| `engine/shots.js` | 272 | pot izstrelka (ista funkcija za igro, napoved in bote; tudi odboji, kotaljenje in plazenje), žarek, udarec od blizu in eksplozija. | `bodyDist`, `launch`, `drop`, `spawn`, `flyShot`, `preview` … (+9) |
| `engine/spots.js` | 49 | začetna mesta kovinarjev, min in sodov — mesta iz karte, po potrebi dopolnjena s tlemi, ki jih najde sam. | `surfaces`, `landed`, `unitSpots`, `itemSpots` |
| `engine/state.js` | 73 | začetek tekme, posnetek stanja in nadaljevanje iz njega. | `attach`, `clone`, `MAX_UNITS`, `unitCounts`, `createGame` |
| `engine/step.js` | 147 | en korak igre (1/60 s): vnos { m: tipke, c: ukaz } → dogodki. | `step` |
| `engine/target.js` | 61 | orožja z mestom na karti — preverjanje mesta in izvedba po polju cilj (nosilec, Požarni zid, VPN, pošiljke z neba, Ctrl+Z). | `legKot`, `targetError`, `useTarget` |
| `engine/terrain.js` | 152 | maska terena, oblike karte, posegi (krog, rov, pravokotnik, pas, vrni), žarek in normala tal. | `ZRAK`, `at`, `smooth`, `eachInCircle`, `apply`, `build` … (+4) |
| `engine/trakovi.js` | 33 | tekoči trakovi (Valjarna) — po strelu stečejo za natanko 4 s in peljejo kovinarje na tleh, mirujoče izstrelke, zaboje, mine in sode. | `TEK`, `pozeni`, `podNogami`, `pelji`, `korakTrakov` |
| `engine/trig.js` | 19 | sinus in kosinus iz tabele za kote 0–1023 (polni krog; 0 = desno, 256 = gor). | `SIN`, `sin`, `cos`, `mirror`, `facesRight` |
| `engine/turn.js` | 196 | potek tekme — stopnje poteze (priprava, poteza, umik, umiritev, obracun, dogodek, konec), vrstni red po straneh, veter, zaboji, dvig vode, … | `secs`, `alive`, `teamAlive`, `activeUnit`, `sideOf`, `sidesAlive` … (+10) |
| `engine/unit.js` | 187 | gibanje kovinarja — hoja po klancu, skoki, padec s škodo in odriv ob eksploziji. | `LEVO`, `BODY_W`, `nedotakljiv`, `free`, `novaEnota`, `najHp` … (+4) |
| `engine/version.js` | 3 | različica igre za sobe. | `VERSION` |
| `engine/vozila.js` | 87 | vozili, ki ju igralec vodi (Viličar po tleh, Dron po zraku) — gibanje iz maske tipk, trki, mine, zid in razstrelitev. | `ZAMIK_POKA`, `novoVozilo`, `sredina`, `voziKorak`, `zacniVoznjo`, `ukazVozila` … (+1) |
| `engine/zapis.js` | 19 | zapis poteze — vnosi stisnjeni v [tipke, število korakov] in ukazi s korakom; isti za ponovitev, teste, bote in mrežo. | `createZapis`, `zapisi`, `vnosi` |
| `engine/zar.js` | 25 | žar na tleh (Livarski lonec) — nastane ob zadetku kapljice, škoduje ob obračunu in ugasne; pogasi ga gasilnik. | `zazari`, `naZaru`, `opeci` |
| `engine/zid.js` | 22 | Požarni zid — pregrada v zraku, ki ustavi izstrelke in žarke obeh strani; ni teren. | `vZidu`, `prestrezi` |
| `game.js` | 176 | vstop — meni (play/meni.js), prvi obisk (play/uvod.js), začetek tekme ali vadbe, nagrade (play/nagrade.js). | — |
| `net/karte.js` | 57 | pošiljanje kart igralcev po sobi. | `CAS_KARTE`, `createKarte` |
| `net/posodobitev.js` | 16 | okno »Igra je bila posodobljena« in osvežitev strani s svežo kodo, ki ohrani sobo. | `oknoHTML`, `osvezi` |
| `net/protokol.js` | 421 | tekma v sobi na eni napravi. | `CAS`, `VZKLIKI`, `createSeja` |
| `net/razpored.js` | 78 | sedeži v lobbyju — kdo je v kateri ekipi in na kateri strani. | `prazen`, `privzeteNast`, `postavitevZa`, `izbiraStrani`, `potrdi`, `uredi` … (+2) |
| `net/soba.js` | 231 | igra v sobi — vstop s kodo, lobby z izbiro obrata in strani, začetek, tekma na tej napravi, vrnitev po osvežitvi in nova tekma. | `createSoba` |
| `net/trak.js` | 61 | vnosi ene poteze v sobi — čiščenje ukazov, dodajanje korakov, stisnjeni paketi in sprejem z vrzelmi. | `NAJ_KORAKOV`, `ocisti`, `Trak` |
| `net/ura.js` | 20 | ura, ki teče tudi v skritem zavihku (Web Worker; brez njega setInterval), in slabo omrežje za preizkus (?zamik=ms&izguba=%). | `ura`, `slaboOmrezje`, `poslusaj` |
| `net/vloge.js` | 22 | kaj kaže zaslon naprave (TV, krmilnik ali oboje), kdo odloča, kadar je host TV, medpomnilnik predvajanja in oznake za soigralce. | `zaslon`, `odloca`, `ZAMIK`, `OZNAKE`, `NAJ_OZNAK`, `dodajOznako` … (+1) |
| `play/cakanje.js` | 52 | kaj velja za igralca, ki čaka — ocena časa do poteze iz dejanskih trajanj te tekme, vnaprej izbrano orožje in ali igrajo samo še boti. | `Trajanja`, `potezBeseda`, `cakanjeNapis`, `zaNaprej`, `ukazVnaprej`, `samoBoti` |
| `play/dnevni.js` | 185 | dnevni izziv petih strelov — zapis poskusov (oblačni slot 'dnevni'), nadaljevanje po osvežitvi, vrstica med igro, izid, deljenje izida, lestvica … | `SLOT`, `lepDan`, `veljavniStreli`, `koncan`, `preveriDnevne`, `zdruziDneva` … (+10) |
| `play/dnevnik.js` | 68 | dnevnik lastnih potez za nagrade in dosežke — kdo je ustrelil, s čim in kaj je s tem naredil; iz korakov in dogodkov motorja, stanja ne spreminja. | `Dnevnik`, `povzemi` |
| `play/izzivi.js` | 8 | zavihek Izzivi v meniju — zgoraj dnevni izziv (play/dnevni.js), spodaj naloge z enim strelom (play/naloge.js). | `Izzivi` |
| `play/kampanja.js` | 104 | zavihek Kampanja (poglavja, kartica misije, izbira svojega obrata) in potek misije — pogovor, igra, izid, ponovitev, namig po treh neuspehih. | `zvezdeHTML`, `Kampanja` |
| `play/karta.js` | 58 | izbira karte (samodejno, vrsta ozemlja, ročna karta ali koda), novo seme, HTML izbirnika s predogledom in koda karte za kopiranje. | `SKUPINE_KART`, `opozoriloKarte`, `kodaIz`, `drugo`, `avtorKarte`, `nakljucna` … (+8) |
| `play/komentarji.js` | 81 | kratka obvestila po ozvočenju tovarne ob dogodkih; izbor je iz semena, brez ponavljanja. | `KOMENTARJI`, `Komentator` |
| `play/meni.js` | 167 | meni igre — začetni zaslon z »Igraj« in ploščicami načinov, proti botom ali na eni napravi (postavitev strani, ekipe, karta, pravila tekme, ocena … | `Meni` |
| `play/nagrade.js` | 157 | nagrade huba (XP, oddaja igre, dogodki nalog, dosežki) in lastna statistika iz končane tekme; vsaka tekma natanko enkrat. | `XP`, `NAPADALNA`, `OMARICA`, `DALEC`, `kljucOddaje`, `jeKratka` … (+13) |
| `play/naloge.js` | 80 | dvanajst nalog z enim strelom v zavihku Izzivi — napredek (svoj oblačni zapis, slot 'izzivi'), seznam, kartica, takojšnja ponovitev in izid. | `SLOT`, `preveriNaloge`, `zdruziNaloge`, `vpisiNalogo`, `vseNaloge`, `Naloge` |
| `play/napredek.js` | 48 | napredek v kampanji — oblika zapisa, preverjanje, združevanje dveh naprav in vpis izida; shrani se v svoj oblačni zapis (slot 'kampanja'). | `SLOT`, `prazen`, `preveriKampanjo`, `zdruziKampanji`, `vpisi`, `Napredek` |
| `play/nastavitve.js` | 99 | nastavitve tekme (ekipe, strani, kovinarji, čas, zaboji, mine, voda, karta), privzetki po številu ekip in ocena trajanja. | `POSTAVITVE`, `IZBIRE`, `OPISI`, `MAX_IME`, `jeIzbiraKarte`, `jeSeme` … (+7) |
| `play/podelitev.js` | 23 | lestvica strani in nagrade tekme iz statistike motorja (čista logika). | `imeEkipe`, `lestvica`, `nagrade` |
| `play/ponovitev.js` | 38 | počasna ponovitev zadnjega zadetka iz posnetka stanja in zapisa vnosov poteze (motor jo odigra znova, tekme ne spreminja). | `odlocilni`, `Ponovitev` |
| `play/potek.js` | 50 | potek tekme na eni napravi — motor s fiksnim korakom, vir vnosa poteze (človek ali bot), zapis in posnetek poteze. | `STEP`, `Krajevna` |
| `play/predogled.js` | 23 | slika karte za meni, narisana iz zapisa karte (platno 2D). | `vSpominu`, `predogled` |
| `play/skupnost.js` | 98 | karte igralcev v izbirniku — moji osnutki in objave, objavljene karte drugih (novo, največ igrane), predogledi po vidnosti, umik objave. | `zapomniIzbrano`, `naloziIzbrane`, `Skupnost` |
| `play/tekma.js` | 325 | prikaz tekme ali vadbe — izris, zvok, premor, predaja naprave, obvestila, ponovitev zadnjega zadetka in podelitev. | `Tekma` |
| `play/uvod.js` | 82 | prvi obisk — štirje koraki v pravi igri (premik, namerjanje, veter, umik), besedila za dotik in tipkovnico, list z gumbi in kratka pojasnila orožij. | `KORAKI`, `uvodnaTekma`, `prvaTekma`, `Uvod`, `besedilo`, `ZA_POJASNILO` … (+2) |
| `play/viri.js` | 53 | viri vnosa za potezo — človek na tej napravi ali bot; oba vrneta en vnos { m, c } na korak. | `NIC`, `clovek`, `Mirna`, `Bot` |
| `play/vnos.js` | 244 | tipkovnica, miška in dotik → isti vnosi za motor { m, c }. Namerjanje: smer potega = smer strela; z miško je dolžina moč, na dotik moč določi … | `smerLeta`, `Vnos` |
| `play/vrsta.js` | 22 | katere ekipe so naslednje na vrsti in čez koliko potez je izbrana; vrstni red odigra pravi motor na majhni kopiji, zato se z njim vedno ujema. | `naslednje`, `doVrste`, `doPoteze` |
| `view/bralnik.js` | 36 | besedila za bralnik zaslona (aria-live) — izid strela in kdo je na vrsti v enem stavku ob menjavi poteze, na koncu zmagovalec. | `vetrovno`, `Bralnik` |
| `view/camera.js` | 46 | pogled na svet — mirno sledenje, samodejna in ročna povečava, ročni premik, tresenje. | `Camera` |
| `view/deli.js` | 261 | risbe delov kovinarja, orožij in učinkov (platno 2D, brez gibanja); AI slike lahko pozneje zamenjajo posamezen del. | `ton`, `SKUPNI`, `EKIPNI` |
| `view/enote.js` | 98 | videz posebnih enot kampanje (tarča, peč, roboti, Zajemalka, ujeti sodelavec, mojster Jože) ter oznake izhoda, stikal in posebnih zabojev; rjavci … | `MISIJSKI`, `napisIzlocen`, `jeRobot`, `visina`, `posebna`, `dopolni` … (+2) |
| `view/fokus.js` | 23 | okno čez igro in tipkovnica — tabulatorka ostane v oknu, ob zaprtju se fokus vrne na gumb, ki ga je odprl. | `Fokus` |
| `view/gib.js` | 100 | gibanje kovinarja — iz stanja enote izračuna držo (stopala, roki, glava, orožje); ničesar ne riše in stanja ne spreminja. | `KORAK`, `spomin`, `korak`, `nagib`, `poza`, `MALICA` … (+2) |
| `view/glasba.js` | 84 | predvajalnik glasbe. | `PRIVZETO`, `jakost`, `skladbaZa`, `jeRja`, `jeNapeto`, `Glasba` … (+1) |
| `view/hud.js` | 123 | ura, veter, zdravje ekip, orožje, omarica, gumbi in okna med igro (DOM nad platnom). | `znakStrani`, `Hud`, `esc` |
| `view/kakovost.js` | 51 | stopnje kakovosti prikaza, privzeta po napravi in samodejno znižanje pod 45 FPS. | `KAKOVOST`, `VRSTNI`, `zaznaj`, `Merilnik`, `Samodejna` |
| `view/kamni.js` | 30 | ponovljiva tekstura kamnov v zemlji 1024 × 1024 iz kode (RG normala, B odtenek kamna, A pokritost). | `KAMNI`, `kamni` |
| `view/lik.js` | 50 | sestavi kovinarja iz delov (deli.js) po drži (gib.js) in ga doda v sveženj ploščic. | `lik` |
| `view/misijabar.js` | 57 | vrstica cilja med misijo (števec, preostale poteze, na dotik pogoja za zvezdici) in puščice ob robu zaslona za cilje zunaj kadra. | `kazala`, `MisijaBar` |
| `view/naknadno.js` | 42 | naknadna obdelava — sij (bloom), odsev v vodi, popačenje udarnega vala in vinjeta. | `Naknadno` |
| `view/napisi.js` | 81 | imena in zdravje nad kovinarji ter leteči napisi (HTML nad platnom: ostri pri vsaki povečavi). | `znakiStanja`, `Napisi` |
| `view/okolje.js` | 159 | nebo, tri plasti tovarne s paralakso (risane v kodi, napis Impol iz datoteke) in voda z valovi ter krogi pljuskov. | `Okolje` |
| `view/okras.js` | 49 | drobno življenje na tleh (trava, rože, grmički, sneg ali ostružki in vijaki v dvoranah). | `OKRAS`, `Okras` |
| `view/oprema.js` | 86 | dodatki na čeladi in pokali iz trgovine (samo videz) — risbe delov za atlas, izbira iz opreme profila in predogled za trgovino. | `CELADE`, `POKALI`, `opremaOd`, `deliOpreme`, `narisi`, `kapaNaPlatno` … (+2) |
| `view/ozadja.js` | 30 | slika ozadja prizorišča (art/ozadja) z zrcaljenim ponavljanjem in paralakso; dokler se ne naloži ali ob napaki ostane rezerva iz kode. | `imaSliko`, `naloziOzadje` |
| `view/ozracje.js` | 23 | zrak med ozadjem in terenom — poševni snopi svetlobe, počasna meglica pri tleh in topel nadih prizorišča. | `ozracje` |
| `view/pogovor.js` | 43 | pogovor pred misijo in po njej — portret govorca iz delov lika (deli.js), ena vrstica naenkrat; dotik ali tipka naprej, »Preskoči« konča. | `portret`, `Pogovor` |
| `view/polje.js` | 136 | iz maske terena izračuna glajen rob, globino, travo, ožganost in deleže snovi za senčilnik; po posegu samo v zadetem delu. | `KOS`, `Polje` |
| `view/prostori.js` | 176 | rezervna ozadja prizorišč iz kode (daljna stena hale ali obzorje in srednja plast s stroji, mestom ali gozdom); slika z AI (art/ozadja) ju le … | `PROSTORI` |
| `view/razmik.js` | 20 | razmakne napise nad kovinarji, da se ne prekrivajo, tudi ko jih deset stoji skupaj (čista logika). | `razmakni` |
| `view/reziser.js` | 75 | kam gleda kamera — kovinar na potezi, izstrelek skupaj s predvideno tarčo, najpomembnejša eksplozija, izločeni. | `Reziser` |
| `view/rjavci.js` | 123 | risbe rjavcev, šefov 3.–5. poglavja in predmetov, ki jih varuješ (deli za atlas, platno 2D), ter njihova animacija. | `RJAVCI`, `vrstaRisbe`, `visinaRjavca`, `rjavecNarisi` |
| `view/serija.js` | 92 | skupni uniformi pogleda in luči, atlas delov ter sveženj ploščic (en izris za like, izstrelke in delce). | `U`, `VERT`, `LUCI`, `material`, `plosca`, `Atlas` … (+1) |
| `view/sinteza.js` | 59 | note skladbe → posnetek (Float32Array) v čistem JS. | `RATE`, `ton`, `sestavi` |
| `view/sobabar.js` | 50 | vrstica v sobi med čakanjem — kdo igra, kdaj si na vrsti, orožje za naslednjo potezo in hitri vzkliki; na TV-ju kdo je na vrsti in kdo naslednji. | `SobaBar` |
| `view/sum.js` | 32 | ponovljiva tekstura šuma 512 × 512 iz kode (R oblaki, G ščetkane črte, B celice, A drobno zrno). | `sum` |
| `view/tema.js` | 20 | zatemnitev misije v temi (pravila.tema): temna plast z mehkimi krogi svetlobe okoli enot, izstrelkov in luči. | `Tema` |
| `view/teren.js` | 138 | teren iz tekstur po kosih 256 × 256 in senčilnik (gladek rob, trava, zemlja, brušena kovina, jeklo z zakovicami, led, žareči kraterji). | `Teren` |
| `view/trakovi.js` | 19 | izris tekočih trakov — valji, vedno vidne puščice smeri in lučki; med tekom (s.trak) se guma in valji premikajo. | `trakovi` |
| `view/ucinki.js` | 83 | delci s skupno mejo, luči (najmočnejše štiri), žarki, udarni valovi; vse nastane iz dogodkov motorja, stanja ne spreminja. | `Ucinki` |
| `view/uvodbar.js` | 16 | okvir pod zgornjo vrstico za korake uvoda in kratka pojasnila orožij. | `UvodBar` |
| `view/view.js` | 404 | prikaz s Three.js — sestavi okolje, teren, kovinarje, učinke in naknadno obdelavo. | `View` |
| `view/vozila.js` | 80 | prikaz orožij faze 10 — viličar in dron med vožnjo, virus, posodobitev, omara, pas izbrisa ter znaki okužbe, posodobitve in kopije na kovinarjih. | `vozilo`, `izstrelek`, `pas`, `namera`, `znaki`, `kopija` … (+2) |
| `view/zgodba.js` | 85 | diapozitivi zgodbe čez cel zaslon, podelitev pokala s konfeti in zaključni napisi kampanje. | `moz`, `prizor`, `diapozitivi`, `pokal`, `podelitev`, `pokaziKonec` |
| `view/zvok.js` | 154 | zvoki iz dogodkov motorja: vzorci Kenney (sounds/) in sintetizirani poki, izstrelek, voda, vrv; brez vzorca ostane sintetični ton. | `PRVI`, `Zvok` |

**Testi:** `tests/aluminijada-boti.js`, `tests/aluminijada-dostopnost.js`, `tests/aluminijada-glasba.js`, `tests/aluminijada-izzivi.js`, `tests/aluminijada-kampanja.js`, `tests/aluminijada-kampanja2.js`, `tests/aluminijada-karte.js`, `tests/aluminijada-mreza.js`, `tests/aluminijada-nagrade.js`, `tests/aluminijada-orozja.js`, `tests/aluminijada-ozemlja.js`, `tests/aluminijada-pravila.js`, `tests/aluminijada-tv.js`, `tests/aluminijada-urejevalnik.js`, `tests/aluminijada-vozila.js`, `tests/aluminijada.js` (`node tests/run-node.mjs aluminijada`).
**Orodja:** `tools/aluminijada-dnevni.mjs`, `tools/aluminijada-kampanja.mjs`, `tools/aluminijada-sim.mjs`.
<!-- ZEMLJEVID-MODULOV:END -->
