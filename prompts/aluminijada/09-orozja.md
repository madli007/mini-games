# Aluminijada 09 — orožja 13–22

> **Stanje:** ✅ 24. 12. 2026, commit `978cdea`. Izmerjeno, zgrešeni cilji in odločitve: dnevnik v [`NACRT.md`](NACRT.md). Predpogoj: 08 ✅ (`5d1b609`, `521f2e7`).
>
> Uporaba: v novi seji (delovna mapa je koren repoja) napiši
> **»Preberi prompts/aluminijada/NACRT.md in v celoti izvedi prompts/aluminijada/09-orozja.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Pravila«, »Orožja«, »Ponovljivost«, dnevnik faz 04, 06 in 08) in zemljevid modulov v `games/aluminijada/README.md`, nato `data/weapons.js`,
`engine/step.js`, `engine/target.js`, `engine/shots.js`, `engine/turn.js`, `engine/bots.js` in `play/vnos.js`. Prikaz (`view/view.js`, `view/deli.js`, `view/hud.js`, `view/zvok.js`) beri po delih.

## Cilj

Omarica ima 22 orožij in vsako novo odpre odločitev, ki je prej ni bilo: kopanje, obramba, napad z neba, popravljanje tal. Boti jih znajo uporabiti, simulator pokaže, da nobeno ne prevlada.

**Igra je v živo.** Po vsakem commitu mora delovati cela. Predlagani koraki: (1) priprava motorja brez novih orožij, (2) Termit, Lonec, Dostava, (3) Stiskalnica, Gorilnik, Gasilnik, (4) Folija, Zid, Ctrl+Z, Padalo,
(5) ravnovesje in dokumenti. `VERSION` povečaj ob prvi spremembi motorja in znova pri vsaki poznejši, če je bila vmesna različica pushana.

## Obseg

### 1. Priprava motorja (brez spremembe igre)
- **Varovalo:** pred prvo spremembo dodaj test, ki odigra 20 naključnih tekem **samo z dosedanjimi 12 orožji** (seznam id-jev je v testu) in primerja odtis iz položajev, zdravja in maske. `GOLDEN` se bo spremenil, ker ima
  stanje nova polja; ta odtis se zaradi priprave **ne sme**. Test `WEAPONS.length === 12` prilagodi.
- **`build` je z več Ctrl+Z eksponenten:** vsak poseg `vrni` znova zgradi masko z vsemi prejšnjimi `vrni`. Izmerjeno na karti M s 40 kraterji: 0 uporab 10 ms, 4 uporabe 62 ms, 7 uporab 428 ms; z 10 ekipami bi bilo več sekund,
  ob vsaki osvežitvi in vrnitvi v sobo. Popravi z enim prehodom, ki si zapomni masko pred potezami, na katere se kak `vrni` sklicuje. Cilj: 10 uporab pod 40 ms, maska bajtno enaka kot prej.
- **Podatki namesto pogojev po `kind`.** Zdaj `tarca` povsod pomeni VPN (preverjanje, predogled kovinarja, gumb »Prijava«). Orožje naj pove:
  - `cilj`: `mesto` (VPN), `nebo` (šteje samo x), `krog` (polmer na karti);
  - `gumb`: napis na gumbu; `nadaljuj`: uporaba ne konča poteze (`place` in `fire` zdaj vedno kličeta `afterFire`).
- **Trajno dejanje** `s.dej = { k, t, … }`: po sprožitvi stopnja ostane `poteza`, ura stoji, tipke dobi dejanje in ne kovinar, `ogenj` ali `konec` ga konča, nato sledi umik. Tu ga rabi Gorilnik, v fazi 10 vozila, zato naj bo splošno.
  Če kovinar med dejanjem dobi škodo ali pade, se dejanje konča.
- **Škoda poznejših potez** (žar tu, virus v fazi 10) se v statistiki pripiše ekipi, ki jo je povzročila, ne ekipi na potezi; po svojih ne šteje.
- `play/dnevnik.js` pozna samo dogodke `strel`, `zarek`, `zamah`, `odlozeno` in drobce prek `drobci.w`. Dopolni ga, da vsako novo orožje šteje kot strel in da se mu pripiše izločitev (tudi paketi in kapljice).
- **Popravek statistike:** kogar strel porine naravnost v vodo, se mu škoda tega strela zdaj ne prišteje (dnevnik faze 08). Prištej jo ob izločitvi. Izid tekme se ne spremeni. *(Odprta odločitev 4.)*

### 2. Deset orožij

Številke so izhodišče; spreminja jih samo simulator. Nova orožja dodaj **na konec** `WEAPONS`, da tipke 1–9 ostanejo iste.

| id | Učinek in številke | Zaloga | Od kroga | Konča potezo |
|---|---|---|---|---|
| `termit` | leti kot sodček (`v` 5,6, brez vetra), ob dotiku pregori navpičen rov polmera 14, do 130 globoko, 65 enot/s; kdor je do 22 enot od rova, dobi 30, vsak največ enkrat; odriv 60 vstran. Reže tudi kovino, ustavita ga jeklo in voda | 2 | 1 | da |
| `lonec` | z neba pade 9 kapljic na širini 112 (razmik 14): škoda 8, krater 8, doseg 14. Kjer pristanejo, tla **žarijo dva obračuna** (tudi obračun te poteze): kdor takrat stoji do 12 enot od žara, dobi 8, enkrat na obračun. Skupaj do ~45 | 1 | 3 | da |
| `stiskalnica` | v smeri namerjanja iztisne profil: dolžina 90, širina 12, škoda 25, odriv 300; odrine **vse** na poti do prve trdne snovi, nato se umakne | 2 | 1 | da |
| `gorilnik` | trajno dejanje do 4 s: koplje rov polmera 14 v smeri namerjanja (največ 45° nad ali pod vodoravno), 40 enot/s, torej do 160; kovinar gre z njim. Kogar doseže, dobi 15 in rahel odriv, enkrat. Kovino reže v polnem premeru, jeklo ga ustavi | 3 | 1 | da |
| `gasilnik` | oblak pred kovinarjem: doseg 70, škoda 5, odriv 280; porine tudi mine in zaboje, pogasi žar in prižgan sod | 2 | 1 | da |
| `folija` | zavije kovinarja na potezi: vsa škoda do prvega obračuna, v katerem jo dobi, se prepolovi (tudi padec), nato se folija strga. Vode ne ustavi. Največ ena naenkrat | 2 | 1 | **ne** (predlog) |
| `dostava` | 5 paketov z neba, razmik 32, zaporedoma na 0,12 s; vsak škoda 15, krater 16, doseg 32, odriv 150; veter nanje ne vpliva, streha ustavi | 1 | 3 | da |
| `zid` | pregrada 96 × 6 v osmih legah, do 140 enot daleč. Do naslednje poteze te ekipe **ustavi izstrelke in žarke obeh strani**: izginejo brez eksplozije. Kovinarji in eksplozije gredo skozi. Ni teren in ni v `s.ops` | 2 | 1 | da |
| `ctrlz` | v krogu polmera 60 kjerkoli na karti so tla taka kot pred prejšnjo potezo (`vrni`, `od: s.turn − 1`). Kovinar ali predmet, ki bi ostal v tleh, se dvigne za največ 40, sicer je mesto zavrnjeno | 1 | 2 | **ne** |
| `padalo` | sproži se v zraku: pada 75 enot/s, veter ga nosi 6 enot/s na točko, ← → popravlja do 40 enot/s; pristane brez škode; skok ga odpne, višina padca se šteje od tam. V roki se pri hitrosti 260 odpre samo | 2 | 1 | **ne** |

- Posegi: rov zapiši po kosih (največ 10 na uporabo), ker gre `s.ops` v posnetek. Polni premer v kovini potrebuje nov neobvezen parameter posega; stari posegi dajo isto masko.
- `zid` preveri na **enem** mestu za vse gibanje izstrelka (let, kotaljenje, plazenje) in v `traceRay`. Okolje leta sestavljajo še `preview`, `bots.js` (`env`) in `reziser.js`: povsod mora biti isti seznam pregrad.
- Prejšnjo masko za Ctrl+Z imej kot skrito lastnost, ki se sestavi po potrebi (predogled jo vpraša vsako sličico, `clone` jo prenese). V odtis ne gre.
- **Zaboji:** orožje dobi `termit`, `stiskalnica`, `dostava`, `lonec` (utež 2, 2, 1, 1), pripomočki `folija`, `zid`, `gorilnik`, `padalo` (po 2) in `ctrlz` (1).

### 3. Upravljanje

Moč na dotik določa samo držanje »Ogenj« (`aa0e752`), poteg po polju samo smer. Gumbov + in − ter »Končaj umik« ni; ne vračaj jih.

| Orožje | Tipkovnica | Miška | Dotik |
|---|---|---|---|
| `termit` | ↑ ↓ kot, drži preslednico | poteg: smer in moč, klik | poteg: smer, drži »Ogenj« |
| `stiskalnica`, `gasilnik` | ↑ ↓ kot, preslednica | premik meri, klik | poteg: smer, tap »Iztisni« / »Pogasi« |
| `gorilnik` | ↑ ↓ kot, preslednica začne in konča | premik meri, klik začne in konča | poteg: smer, tap »Vari«, znova »Ustavi« |
| `lonec`, `dostava` | Shift in ← → premika tarčo, preslednica | klik na mesto | prst premika tarčo, »Izlij« / »Dostavi« |
| `zid` | kot nosilec: Shift in puščice, ↑ ↓ zavrti | klik postavi, ↑ ↓ zavrti | prst, ▲ ▼ zavrti, »Postavi« |
| `ctrlz` | Shift in puščice, preslednica | klik na mesto | prst, »Razveljavi« |
| `folija` | preslednica | klik | »Zavij« |
| `padalo` | preslednica v zraku | klik v zraku | »Odpri« (gumb deluje tudi med skokom) |

- **Omarica z 22 orožji:** skupine po N29 *Osnovna, Impol, Alcad, Gibanje*. Bot loči samo `osnovna`, zato to nanj ne vpliva. Na telefonu 375×812 in 667×375 brez vodoravnega drsenja, ploščica vsaj 44 px; s tipkovnico se po
  omarici premikaš s puščicami, Enter izbere.
- Kratko pojasnilo ob prvi uporabi (`play/uvod.js`): `ctrlz`, `zid`, `padalo`, `gorilnik`, `folija`. Vsa orožja v pravilih.

### 4. Boti

| Orožje | Kako ga bot uporabi |
|---|---|
| `termit` | obstoječa mreža strelov; `strel` po dotiku prišteje škodo ob rovu in bonus, če rov odpre vodo pod nasprotnikom |
| `stiskalnica`, `gasilnik` | kandidati po nasprotnikih kot pri kladivu; vrednost je predvsem rob vode v smeri odriva. Gasilnik še, kadar sam stoji na žaru |
| `lonec`, `dostava` | x nad vsakim nasprotnikom in nad sredino parov; najprej preveri, ali je nad njim streha. Napaka roke premakne x |
| `gorilnik` | napad od blizu; brez dobrega strela pa rov proti nasprotniku, kadar je zaprt (prej samo približevanje) |
| `folija` | pred strelom, če ima manj kot 60 točk ali ga vidita vsaj dva nasprotnika; previdni značaj pogosteje |
| `zid` | namesto slabega strela med sebe in najbližjega nasprotnika, kadar je ranjen; napadalni značaj redko |
| `ctrlz` | če je zadnja poteza nasprotnika odprla tla pod njim ali soigralcem ali če krog odstrani nasprotnikov nosilec; primerja `mesto()` pred in po |
| `padalo` | Mojster in Vodja izmene: skok z roba kot novo mesto v `pot.js`, kjer bi bil padec brez padala drag |

- Bot mora videti tuj zid, žar pod seboj in folijo na tarči. Zapis je navaden zapis vnosov, tako kot doslej.
- Čas razmišljanja: povprečje pod 200 ms, 95 % pod 400 ms na potezo na razvojnem računalniku, kosi po največ 5 ms. Izmeri pred spremembo in po njej.

### 5. Soba in TV
- **Novih sporočil ni.** Vse gre skozi obstoječe ukaze `orozje`, `meri`, `ogenj`, `tarca` in masko tipk; `ocisti` v `net/trak.js` pokrije vse. Vse, kar traja (žar, zidovi, folija, dejanje), je v stanju kot navaden JSON,
  da preživi osvežitev in prenos hosta. Kar gre v odtis, potuje kot besedilo.
- **Prevzem sredi poteze:** če vodja odide med gorilnikom ali na padalu, ju bot varno konča (`play/viri.js` zdaj pozna samo vrv in drugi žebelj).
- **TV pokaže:** pri tarči z neba senco na tleh in puščico na nebu, še preden kaj pade; ob zidu znak in barvo ekipe ter »do poteze ekipe …«; ob Ctrl+Z krog, v katerem se tla vidno sestavijo nazaj; ob foliji svetlečo
  oblogo in znak ob zdravju; žar tako, da se loči od navadnega kraterja tudi brez barve (utripanje, dim). Kamera gleda mesto učinka in ne kovinarja. Berljivo s kavča pri 1280×720.
- Telefon brez pogleda na svet (»Samo gumbi«) pove, da orožje s tarčo potrebuje pogled na karto, tako kot zdaj pri nosilcu.

### 6. Nagrade
- Dosežek `vsa-orozja` (»Cela omarica«) v resnici zahteva **devet** napadalnih orožij iz stalnega seznama `NAPADALNA`, ne dvanajstih. Seznam **ostane**: že prislužen dosežek velja, nedokončan se ne oteži. Nov dosežek pride v fazi 10.
- Statistika `r-` in `o-` nova orožja beleži sama; preveri izločitve z Lončevim žarom.

## Ne spada sem
Orožja 23–30, vozila in veliko ravnovesje (10), pripravljene karte (11), AI slike orožij, trgovina (15). Številk dosedanjih 12 orožij ne spreminjaj, razen če simulator pokaže, da je kakšno zdaj nad mejo; zapiši prej → potem.

## Kenney asseti
Neobvezno, **vsi zipi so že v `kenney/`**; brez njih ostane sinteza (`view/zvok.js`). Imena so preverjena v seznamu datotek, zvokov ni nihče poslušal.
- [Sci-Fi Sounds](https://kenney.nl/assets/sci-fi-sounds): `thrusterFire_*` (gorilnik), `forceField_*` (zid).
- [RPG Audio](https://kenney.nl/assets/rpg-audio): `cloth*` (folija, padalo), `metalPot*` (lonec).
- [Impact Sounds](https://kenney.nl/assets/impact-sounds): `impactPlate_heavy_*` (stiskalnica). [Interface Sounds](https://kenney.nl/assets/interface-sounds): `minimize_*` (Ctrl+Z).
- V repo največ 8 novih datotek, vir v `CREDITS.md`.

## Preverjanje
- **Testi za vsako orožje:** ravna tla, rob karte, ob vodi, proti jeklu in kovini; zavrnjeno mesto ne vzame zaloge. Posebej: zid ustavi vsako vrsto izstrelka, žarek, pakete in kapljice; folija prepolovi vsoto in se strga enkrat;
  Ctrl+Z s kovinarjem v tleh, dvakrat zapored in v prvi potezi tekme; padalo ob vodi in v močnem vetru; žar se ne pripiše napačni ekipi.
- **Ponovljivost:** 30 semen z vsemi 22 orožji, `build(karta, ops)` enak po celi tekmi, posnetek in nadaljevanje sredi gorilnika, padala in padanja paketov; navidezno omrežje z odhodom vodje in hosta. Posnetek z 10 ekipami pod 25 kB.
- **Simulator** (`tools/aluminijada-sim.mjs`; en proces, teki nad 100 tekem v ozadju). Dodaj `--daj id:n` (začetna zaloga za meritve) in stolpec, kolikokrat orožje ni končalo poteze. Izhodišče pred fazo (24. 12. 2026,
  40 tekem, 2 ekipi, Kovinar, `m1`): 8,9 kroga, 10,7 min, 29,5 škode na potezo, 43 % potez brez škode, 49 % izločitev z vodo.

  | Merilo | Cilj | Kako |
  |---|---|---|
  | Delež izločitev | posebno orožje do 15 %, osnovno do 25 % | 100 tekem na `m1`, po 60 na `o:hala:m` in `o:stolpi:m` |
  | Izbira napadalnih (`termit`, `lonec`, `stiskalnica`, `gorilnik`, `gasilnik`, `dostava`) | vsaj 2 % potez, ko ga ima | iste tekme |
  | Izbira podpornih (`folija`, `zid`, `ctrlz`, `padalo`) | vsaj 0,5 % potez, ko ga ima; `padalo` meri z Mojstrom | iste tekme |
  | Povprečna škoda v eni potezi (`--orozja`, 200 položajev) | nobeno novo nad 50; na enega kovinarja brez padca in vode največ 75 | `--orozja` |
  | Krogi in trajanje | 8–14 krogov za 2 ekipi, minute največ 10 % nad izhodiščem | iste tekme |
  | Izločitve z vodo | `m1` do 55 %, Hala, Griči in Zima 15–35 %, Stolpi do 70 % (zdaj 68 %) | po 60 tekem; odrivi ne smejo povečati deleža vode |
  | Prednost začetnika | 50 % je znotraj 95-% intervala | 300 tekem na `m1`; ožje meje 47–53 % iz načrta 300 tekem še ne more potrditi (napaka je ±6 točk) |

  Uglašuj največ v treh krogih. Kar cilja ne doseže, zapiši v dnevnik s številko in ne skrivaj.
- **Brskalnik:** vsako orožje enkrat s tipkovnico, miško in dotikom (vadba); tekma z boti do podelitve; soba v 3 zavihkih `?offline=1` z osvežitvijo med žarom in zidom; TV 1280×720 in telefon; 375×812 in 812×375; konzola brez napak.
- Stara shranjena izbira kart in nastavitev, statistika in dosežki po posodobitvi še delujejo.
- Dokumenti po načrtu (»Za vsako fazo«), v tabeli orožij popravljene številke, vsi testi enkrat pred zadnjim commitom.

## Odprte odločitve (velja predlog, če uporabnik ne reče drugače)

1. **Folija ne konča poteze.** Načrt tega ne določa; če bi jo, je skoraj nikoli ne bi bilo pametno uporabiti.
2. **Požarni zid ustavi tudi tvoje strele** in izstrelek izgine brez eksplozije. Druga možnost: eksplodira ob zidu.
3. **Padalo se odpre z gumbom v zraku**, ob hitrem padcu pa samo. Druga možnost: vedno samo.
4. **Škoda strela, ki porine v vodo, se prišteje** v statistiko in naloge (prej je bila 0).
5. **Skupine v omarici** po N29: Osnovna, Impol, Alcad, Gibanje.
