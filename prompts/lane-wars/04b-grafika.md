# Lane wars 04b — osnovna grafika in animacije

> **Stanje:** ✅ 26. 12. 2026 (odločitev C = potrjena; `1e36754`, `a7ebed2`, `4bd8c13`, `139c2cb`, `df62308`, `2252b3d`, `fec488d`)
>
> **Priporočen effort:** `medium`; samo za ogrodje animacij (poskus) `high`, če se gib po dveh poskusih še vedno ne poveže.

**Najprej preberi [`NACRT.md`](NACRT.md)**, zemljevid modulov v `games/lane-wars/README.md` in `CLAUDE.md`, »Grafika z AI (Codex)«. Simulacije in številk ne spreminjaj; hash mora ostati enak kot na začetku faze.

## Cilj

Igra pred objavo dobi risano grafiko in **tekoče, prepričljive animacije**. Animacija je enako pomemben del faze kot slike: lepa slika, ki samo drsi po stezi, ni dovolj.

## Kako nastane gib

AI ne zna zanesljivo narisati istega lika v zaporednih sličicah, zato gib ne pride iz slik. Slika lika je razdeljena na **dele**, ki jih koda vrti okoli sklepov:
- **vojak:** telo z glavo, sprednja roka z orožjem, zadnja roka, sprednja in zadnja noga;
- **zver ali vozilo:** telo, noge oziroma kolesa ali gosenice, jezdec ali kupola, orožje.

Deli in sklepi so podatki (`games/lane-wars/art/liki.js`), gibi so skupni po vrsti lika. Sestavljene sličice se zapečejo v obstoječi predpomnilnik v `sprites.js`, zato je med igro izris enako hiter.

| Gib | Kaj mora biti vidno |
|---|---|
| hoja | noge stopajo v ritmu premika, stopalo ne drsi; telo se ziblje; oklep hodi težje od pehote |
| mirovanje | dihanje, nihče ne stoji kot kip; enaki liki niso usklajeni v koraku |
| napad | priprava, hiter udarec, povratek; **zadetek na sliki sovpada z zadetkom v simulaciji** |
| zadetek | kratek sunek nazaj in posvetlitev |
| padec | lik se zruši po svoje (vojak, zver, vozilo), nato izgine |
| nova doba, posebni napad | baza se vidno spremeni, napad ima svoj prizor |

## Potek: najprej poskus, nato ostalo

### 1. Poskus in ⏸ odločitev C
Štirje liki kamene dobe (kijaš, pračar, želvar, mamutji jezdec), ozadje in baza kamene dobe, vsi gibi v pravi igri. Naredi tudi stran za ogled `games/lane-wars/art/pregled.html`: vsak lik, vsak gib, normalna in četrtinska hitrost, obe strani, velikost kot na telefonu.

Slike in stran pokaži uporabniku in **počakaj**: slog in gib *potrjena*, *popravi* (največ 2 kroga) ali *ostane zdajšnja grafika*. Brez potrditve ne riši ostalih dob. To varčuje s porabo Codexa in Clauda.

Če se deli iz AI slik ne sestavijo dobro, poskusi en lik ročno razrezan iz cele slike. Če tudi to ne uspe, obdrži narisane like iz kode, jim izboljšaj gibe po zgornji tabeli in slike uporabi samo za ozadja, baze in ikone. To povej uporabniku, preden nadaljuješ.

### 2. Ostale štiri dobe
Po ena doba naenkrat (commit po vsaki): 4 liki, ozadje v 2–3 plasteh, baza, 2 stolpa. Nato ikone za gumbe iz istih slik.

## Pravila za slike
- `art.config.js` po podmapah (`lane-wars/liki`, `lane-wars/ozadja`, `lane-wars/zgradbe`), vpis v `CONFIGS` v `tests/art-tools.js`, en skupen slog v vseh promptih. Liki s prozornim ozadjem, pogled s strani, obrnjeni desno.
- Vsebina je naša: nič, kar bi posnemalo Age of War ali drugo igro. V promptih ne omenjaj drugih iger ali umetnikov.
- Razred ostane prepoznaven po obliki, stran po barvi **in** svetlosti ali znaku. Barva strani je ločen sloj, ne dve sliki.
- **Rezerva je obvezna:** zdajšnji izris iz kode ostane, uporabi se ob manjkajoči sliki ali napaki in z lokalno nastavitvijo »Grafika: slike / klasična«.
- Slike se naložijo po dobah; prva partija ne čaka na poznejše. Skupna velikost vseh slik igre do 6 MB, doba do 1,2 MB.

**Kenney:** ne za like in ozadja, ker bi se slog razlikoval. Kenney zvoki so v fazi 10.

**Ne spada zraven:** ljudstva (06), pokrajine kampanje (07), glasba, poln vodič in kozmetika (10).

## Preverjanje
- Testi igre, `tests/art-tools.js`, enak hash; igra brez mape s slikami dela s klasično grafiko.
- Test, da sta trenutek udarca v animaciji in v simulaciji narazen največ en korak simulacije (50 ms) pri vseh 20 enotah.
- Pregled vsakega giba pri četrtinski hitrosti: stopala ne drsijo, deli se v sklepih ne ločijo, nič ne preskoči med gibi. Najdeno popravi ali zapiši.
- Vsaj 40 sličic na sekundo pri 2×20 enotah in štirikrat upočasnjenem procesorju; `prefers-reduced-motion` upoštevan.
- Posnetki vsake dobe pri 375×812, 812×375 in 1280×800; ločljivost razredov in strani tudi v sivinah. Konzola brez napak.

## Na koncu
`CREDITS.md`, `PREGLED-GRAFIKE.md`, zemljevid modulov, dnevnik, stanja, `PROGRESS.md`, commit brez pusha. Slike commitaj šele po uporabnikovi potrditvi. Nato sledi [04c, ravnovesje in preverjanje](04c-ravnovesje.md), šele po njej objava.
