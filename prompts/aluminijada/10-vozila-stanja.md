# Aluminijada 10 — orožja 23–30, vozila, stanja in veliko ravnovesje

> **Stanje:** ✅ 24. 12. 2026, commit `4945cd0`. Izmerjeno, zgrešeni cilji in odločitve: dnevnik v [`NACRT.md`](NACRT.md). Predpogoj: 09 ✅ (`978cdea`).
>
> Uporaba: v novi seji (delovna mapa je koren repoja) napiši
> **»Preberi prompts/aluminijada/NACRT.md in v celoti izvedi prompts/aluminijada/10-vozila-stanja.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Orožja« s pravili za Varnostno kopijo, »Cilji ravnovesja«, dnevnik faze 09) in [`09-orozja.md`](09-orozja.md) (priprava motorja: `cilj`, `gumb`, `nadaljuj`, trajno dejanje, škoda
poznejših potez). Nato zemljevid modulov ter `engine/step.js`, `engine/turn.js`, `engine/items.js`, `engine/bots.js`, `play/vnos.js` in `tools/aluminijada-sim.mjs`. Če je faza 09 kaj naredila drugače, kot piše tukaj, velja koda.

## Cilj

Vseh 30 orožij: dve vozili, ki ju igralec sam vodi, stanja, ki trajajo več potez, in redka orožja iz zabojev. Nato veliko ravnovesje: vsako orožje dokaže svoje mesto ali pa uporabniku predlagaš, da odpade.

**Igra je v živo.** Predlagani commiti: (1) virus, posodobitev, kava, (2) kopija, (3) DROP TABLE, Mainframe in zaboji, (4) vozili, (5) ravnovesje, dosežek, dokumenti. Vsak pusti celo igro delujočo; `VERSION` kot v fazi 09.

## Obseg

### 1. Osem orožij

| id | Učinek in številke | Zaloga | Od kroga | Konča potezo |
|---|---|---|---|---|
| `virus` | izstrelek (`v` 5,8, veter ga nosi), brez kraterja; okuži vse do 26 enot od pristanka, tudi svoje. Okuženi izgubi 8 točk **ob koncu vsakega kroga**, dokler ne pobere malice. Lahko izloči; izločitev šteje ekipi, ki je okužila | 1 | 2 | da |
| `posodobitev` | izstrelek (`v` 5,8, veter ga nosi), škoda 10, doseg 28, brez kraterja: zadeti v svoji naslednji potezi **ne hodi, ne skače in ne uporablja kljuke, padala ali vozil**; strelja in uporabi VPN lahko. Nad njim piše »Ne ugašajte« | 1 | 2 | da |
| `kopija` | shrani kovinarja na potezi na mestu, kjer stoji; oznako vidijo vsi. Ob izločitvi (tudi v vodi) se po obračunu enkrat vrne s 40 točkami. Prostor in voda po pravilu v načrtu | 1 | 1 | da |
| `kava` | v tej potezi dva strela, vsak s 60 % škode, odriva in kraterja; po prvem počaka, da se vse umiri, ura poteze teče naprej | 1 | 2 | **ne** |
| `droptable` | izbriše navpičen pas širine 30 od vrha do dna; ostane samo jeklo. Škodo naredita padec in voda | zaboj | — | da |
| `mainframe` | omara pade z neba na izbrani x: škoda 60, krater 34, doseg 56, odriv 260; prebije tla in eksplodira še drugič in tretjič nižje. Isti kovinar dobi v eni uporabi samo **največjo** od treh škod. Jeklo jo ustavi | zaboj | — | da |
| `vilicar` | vozilo na daljinca: vozi 10 s, 110 enot/s, skoči (190), prečka klance kot kovinar; »Ogenj« ali iztek časa raznese tovor: škoda 50, krater 30, doseg 52, odriv 270. V vodi utone brez eksplozije | zaboj | — | da |
| `dron` | leti 8 s, 105 enot/s v osmih smereh, veter ga ne nosi; eksplodira ob dotiku tal, kovinarja, predmeta ali na »Ogenj«: škoda 45, krater 26, doseg 46, odriv 250. Začne 24 enot nad glavo pilota | 1 | 3 | da |

- **Vozili** sta trajno dejanje iz faze 09: stopnja ostane `poteza`, ura stoji, kovinar miruje, tipke dobi vozilo. Umik (4 s) se začne po eksploziji. Če je pilot med vožnjo zadet, vozilo izgubi krmilo in teče do konca časa.
  Vozilo zadenejo mina, požarni zid (ga ustavi in ugasne) in eksplozija (jo sproži).
- **Krog in virus:** pri neenakih straneh pride manjša stran v krogu večkrat na vrsto, zato virus šteje kroge in ne potez. Odštej ga v stopnji `dogodek` zadnje poteze v krogu, z istim obračunom kot druge škode.
- **Kopija:** vrnitev mora biti **pred** preverjanjem konca tekme, sicer bi zadnji kovinar tekmo izgubil, preden se vrne. Izločitev s kopijo strelcu ne šteje, šteje šele dokončna. Naredi eno funkcijo za vse izločitve (voda, zdravje, virus, talina).
- **Kava** množi škodo na izstrelku, ne na kovinarju; z Žebljalnikom sta dva strela dvakrat dva žeblja. Z orožjem, ki poteze ne konča, se ne porabi. Med streloma se orožje lahko zamenja.
- **Posodobitev** mora ustaviti hojo v motorju (`unit.js`), da velja enako za človeka, bota in napoved poti `hoja`.

### 2. Zaboji
- Orožja z zalogo »zaboj« imajo začetno zalogo 0: omarica in pravila pokažejo »samo iz zaboja«, ne »ni več«; `canUse`, test `ammo !== 0` in vadba (vse na voljo) to upoštevajo.
- Vsebina: orožje dodatno `vilicar` 1, `mainframe` 1, `droptable` 1, `virus` 1, `posodobitev` 2, `dron` 1; pripomočki `kopija` 1, `kava` 2. Redka tri skupaj dobi zaboj z orožjem v 8–15 % primerov; uteži popravi po izračunu iz dejanskega seznama.
- Zaboj z redkim orožjem ima ob pobiranju poseben napis in zvok, prej pa vsebina ni vidna.

### 3. Upravljanje

| Orožje | Tipkovnica | Miška | Dotik |
|---|---|---|---|
| `virus`, `posodobitev` | ↑ ↓ kot, drži preslednico | poteg: smer in moč, klik | poteg: smer, drži »Ogenj« |
| `kopija`, `kava` | preslednica | klik | »Shrani« / »Popij« |
| `droptable`, `mainframe` | Shift in ← →, preslednica | klik na mesto | prst premika tarčo, »Izbriši« / »Spusti« |
| `vilicar` | preslednica začne; ← → ali A D vozi, Enter ali W skoči; preslednica raznese | klik začne in raznese, vožnja s tipkami | ◀︎ ▶︎ ⤒ vozijo, »Vozi«, nato »Raznesi« |
| `dron` | preslednica začne; puščice letijo; preslednica raznese | klik začne in raznese; dokler je gumb pritisnjen, leti proti kazalcu | poteg po polju je smer leta, dokler prst držiš; »Vzleti«, nato »Raznesi« |

- Smer drona iz miške in prsta se pretvori v **iste bite tipk** (`GOR`, `DOL`, `LEVO`, `DESNO`), zato ni novega ukaza. ▲ ▼ morajo biti med letom veliki kot ◀︎ ▶︎.
- Držan »Ogenj« ob začetku vožnje ne sme takoj raznesti vozila: raznese šele nov pritisk.
- Med vožnjo je namesto ure poteze vidna ura vozila. Pojasnila ob prvi uporabi: `vilicar`, `dron`, `kopija`, `kava`.

### 4. Boti

| Orožje | Kako ga bot uporabi |
|---|---|
| `virus` | mreža strelov; vrednost 8 × pričakovani krogi (največ 4), manj, če je ob tarči zaboj z malico; soigralce v dosegu šteje kot lastno škodo |
| `posodobitev` | tarča, ki stoji ob robu vode, na žaru ali tik ob njem; sicer kot šibek strel |
| `kopija` | v prvih treh krogih na varnem mestu (visoko nad vodo) ali ko ima manj kot 50 točk in kopije še ni |
| `kava` | kadar sta s tega mesta dva različna strela z vrednostjo ali je tarča za dva strela od izločitve |
| `droptable` | x pod nasprotnikom, ki stoji nad vodo ali visoko; preizkus v motorju pokaže padec |
| `mainframe` | kot Dostava, eno mesto; raje v nadstropjih, kjer je pod tarčo še kdo |
| `vilicar` | preizkusi vožnjo v obe smeri s skokom ob oviri, vsakih 20 korakov oceni eksplozijo in izbere najboljši trenutek |
| `dron` | pot po grobi mreži (16 enot) med ovirami do tarče, nato po njej vozi kopija drona; brez poti ga ne uporabi |

- Težavnost pri vozilih: Vajenec raznese do 40 korakov prezgodaj ali prepozno, Vodja izmene do 6. Bot upošteva svojo okuženost (zaboj z malico je vreden več) in nasprotnikovo kopijo (mina ali luknja na oznaki je majhen bonus).
- Čas razmišljanja z vsemi 30 orožji: povprečje pod 250 ms, 95 % pod 500 ms, kosi po največ 5 ms. Če je predolg, zmanjšaj število orožij, ki jih bot v potezi preizkusi, ne natančnosti.

### 5. Soba in TV
- **Ponovljivost:** vozilo se premika samo v `step` iz maske tipk; vodja jih že pošilja v paketih po 100 ms. Nobenega novega sporočila, položaja vozila ne pošiljaj. Promet naj ostane pod 12 sporočili in 4 kB na sekundo.
- Vsa stanja (`virus`, `posodobitev`, `kopija`, `kava`, vozilo) so navaden JSON v posnetku. Test: osvežitev in odhod vodje **sredi vožnje**; bot, ki prevzame, vozilo raznese ali konča vožnjo.
- **TV pokaže:** kamera sledi vozilu z nekaj prostora pred njim, ura vozila je velika; okuženi ima znak in »−8 na krog«, posodobljeni vrstico »Ne ugašajte …«, kopija obris kovinarja v barvi in z znakom ekipe; pri DROP TABLE in Mainframe je pas
  vnaprej označen. Vsako stanje ima **znak, ne samo barve**. V napisih ob imenu sta največ dva znaka, tudi z 10 ekipami.
- Komentarji po ozvočenju za nova orožja (`play/komentarji.js`), brez zbadanja podjetij in brez resničnih oseb.

### 6. Nagrade
- `vsa-orozja` ostane pri istih devetih orožjih. **Nov dosežek, predlog:** `polna-omarica`, »Polna omarica« 🗄️: *izloči nasprotnika s 15 različnimi orožji* (mojstrstvo). Šteje vsa orožja, zato ostane dosegljiv, tudi če katero odpade
  ali se doda; računa se iz obstoječih števcev `o-<orožje>`, torej že zbrano velja.
- Izločitev z virusom, vozilom in Mainframom se v `play/dnevnik.js` pripiše pravemu orožju.

### 7. Veliko ravnovesje
- Simulator: tabela za vseh 30 orožij, `--daj` za redka, izločitve po vzroku (škoda, padec, voda, virus) in delež tekem, ki jih zmaga ekipa z dodatnim orožjem (`--daj` samo eni strani).
- Postopek: izmeri vse → spremeni največ 5 orožij hkrati → izmeri znova, največ štirje krogi. Za vsako spremembo v dnevnik prej → potem in razlog.
- Po ravnovesju na novo umeri `SKODA`, `OKOLI` in `BOT` v `play/nastavitve.js` in `play/cakanje.js` ter privzete kroge dviga vode, če se je trajanje premaknilo.
- **Kar po štirih krogih ne doseže ciljev,** predlagaj uporabniku za izločitev z meritvijo in razlogom. Sam ga ne odstrani: do odločitve ostane v igri samo iz zabojev.
- Napiši kratek seznam vprašanj za **preizkus z ljudmi januarja 2027** (3–5): kaj simulator ne ve, npr. ali je vodenje drona na telefonu prijetno in ali je virus zoprn.

## Ne spada sem
Pripravljene karte (11), kampanja (12, 13), nova orožja zunaj seznama, AI slike orožij, dnevni izziv in trgovina (15).

## Kenney asseti
Neobvezno, **zipi so že v `kenney/`**; brez njih sinteza. Imena so preverjena v seznamu datotek, zvokov ni nihče poslušal.
- [Sci-Fi Sounds](https://kenney.nl/assets/sci-fi-sounds): `engineCircular_*` (viličar), `spaceEngineSmall_*` (dron), `computerNoise_*` (Mainframe, posodobitev).
- [Interface Sounds](https://kenney.nl/assets/interface-sounds): `glitch_*` (virus, DROP TABLE), `confirmation_*` (kopija). Kava: sinteza.
- V repo največ 8 novih datotek, vir v `CREDITS.md`. Zvok motorja je zanka: preveri, da se ob eksploziji, premoru in odhodu iz tekme res ustavi.

## Preverjanje
- **Testi za vsako orožje** kot v fazi 09 in še: virus čez več krogov, ozdravitev, neenaki strani in izločitev, ki konča tekmo; posodobitev z drugim kovinarjem iste ekipe vmes; kopija v vodi, v tleh, nad vodo, pri zadnjem kovinarju in pri
  hkratnem koncu; kava z Žebljalnikom, Malico in potekom ure; vozilo v vodi, na robu karte, ob steni, ob mini in z zadetim pilotom.
- **Ponovljivost:** 30 semen z vsemi 30 orožji, `build` enak, navidezno omrežje z odhodi sredi vožnje in dvojnega strela; tekma vedno konča (50 naključnih tekem, tudi z virusom in kopijami). Korak motorja z 20 kovinarji pod 1 ms.
- **Cilji ravnovesja** (Kovinar, privzete nastavitve; en proces, dolgi teki v ozadju):

  | Merilo | Cilj | Tekem |
  |---|---|---|
  | Delež izločitev | posebno orožje do 15 %, osnovno do 25 %, vsa osnovna skupaj vsaj 35 % | 300 na `m1`; po 60 na `l1`, `s1` in vsaki od 6 vrst ozemelj M |
  | Izbira, ko ga ima | napadalno vsaj 2 %, podporno vsaj 0,5 %; redka iz zabojev vsaj 10 % (merjeno z `--daj`) | iste, za redka po 60 |
  | Prednost dodatnega orožja | ekipa z enim dodatnim orožjem (tudi `mainframe` in `vilicar`) zmaga v največ 62 % | 200 na orožje, najprej tri redka |
  | Prednost začetnika | 50 % znotraj 95-% intervala | 300 |
  | Krogi, 2 ekipi | povprečje 8–14 | 300 |
  | Trajanje za ljudi | 2–4 ekipe do 15 min v povprečju, 10 ekip do 20 | 100 za 2 in 4, 30 za 10 ekip |
  | Poteze brez škode | `m1` do 45 % | 300 |
  | Izločitve z vodo | `m1` do 55 %, Hala, Griči in Zima 15–35 %, Stolpi do 70 % | po 60 |
  | Težavnosti | Vodja izmene premaga Vajenca v vsaj 90 %, sosednji stopnji 55–80 % | po 60 |

- **Brskalnik:** vsako orožje enkrat s tipkovnico, miško in dotikom; soba v 3 zavihkih `?offline=1` z osvežitvijo med vožnjo; TV 1280×720; 10 ekip z več stanji hkrati; 375×812, 667×375 in 812×375 (omarica s 30 orožji); konzola brez napak.
- Uporabniku napiši, naj na pravem telefonu preizkusi vožnjo viličarja in drona.
- Dokumenti po načrtu, končna tabela 30 orožij v `NACRT.md`, vsi testi enkrat pred zadnjim commitom.

## Odprte odločitve (velja predlog, če uporabnik ne reče drugače)

1. **Virus lahko izloči.** Druga možnost: pusti eno točko.
2. **Viličar vodiš na daljinca**, kovinar ostane na mestu. Druga možnost: pelje se z njim in pred eksplozijo izskoči.
3. **Izločitev kovinarja z Varnostno kopijo strelcu ne šteje**, dokler ni dokončna.
4. **Nov dosežek »Polna omarica«** (15 različnih orožij); stari »Cela omarica« ostane nespremenjen.
5. **Orožja, ki ciljev ne dosežejo:** po meritvah odloči uporabnik, ali odpadejo ali ostanejo samo v zabojih.
