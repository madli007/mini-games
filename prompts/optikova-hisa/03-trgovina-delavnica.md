# Optikova hiša 03 — sobi 1 in 2: Trgovina in Delavnica

> **Stanje:** ✅ izvedeno 22. 12. 2026 (commit `cc7187b`). Odstopanja in meritve: dnevnik v [`NACRT.md`](NACRT.md). ⚠️ Ta datoteka vsebuje **rešitve ugank**. Kdor želi sobi igrati brez predznanja, naj je ne bere.
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/optikova-hisa/NACRT.md in v celoti izvedi prompts/optikova-hisa/03-trgovina-delavnica.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Leče«, »Pravila ugank«, »Kampanja«, dnevnik) in `games/optikova-hisa/README.md` (»Kako dodaš sobo«).

## Cilj

Prvi dve pravi sobi. Nov igralec se brez dolgih navodil nauči toplote, UV in rentgena ter dobi začetek zgodbe. Po tej fazi sta sobi
igralni od začetnega zaslona do konca 2. sobe.

## Soba 1: Trgovina (`trgovina`, toplota in UV)

Rdeče steklo leži na pultu na vidnem mestu; ko ga vzameš, se prvič prikaže izbirnik leč.

| Uganka | Odprta | Leče | Ključavnica | Namigi | Da |
|---|---|---|---|---|---|
| `omara` | od začetka | toplota (učna, edina z eno lečo) | `switches`: izvleci 3 od 12 predalčkov, nato ročica (220) | topli so natanko trije | UV steklo |
| `tablica` | po `omara` | toplota + UV | `wheels`: 4 × 10 | tablica za vid iz prototipa: topla vrstica, UV vrstni red črk | kljuka |
| `recept` | po `omara` | toplota + UV | `wheels`: okvir (3) × levo steklo (6) × desno steklo (6) = 108 | spodaj | zapah vrat |

- **`recept` (samo tu):** na žeblju visijo štirje recepti. S prostim očesom na vsakem vidiš obliko okvirja, toplota pove, kateri recept je imel
  nekdo pravkar v roki, UV pa na receptu pokaže simbola za levo in desno oko. Stekla v škatlicah so na pogled enaka, njihove simbole pokaže UV.
  Očala sestaviš na poskusnem okvirju. Brez toplote ostanejo 4 možnosti, brez UV 36.
- `tablica` in `recept` sta odprti hkrati. Vrata potrebujejo kljuko in odpahnjen zapah.
- **Zgodba:** Vidov listek na vratih (največ 2 stavka). Topli odtisi so sveži, hiša pa naj bi bila prazna; igra na to opozori z enim stavkom šele
  po prvi rešeni uganki.
- Postavitev, položaj ključavnic in podatki 1. sobe se v 9. sobi ponovijo, zato naj bodo v podatkih sobe in ne v prikazu.

## Soba 2: Delavnica (`delavnica`, še rentgen)

Zeleno steklo je v odprtem etuiju na delovni mizi. Ob prvem pogledu je v zaprti omari jasno vidno kolesje, da igralec takoj razume, čemu služi.

| Uganka | Odprta | Leče | Ključavnica | Namigi | Da |
|---|---|---|---|---|---|
| `zobniki` | od začetka | rentgen + UV | `wheels`: 3 gumbi × 8 leg (512) | spodaj | surovo steklo |
| `elektrika` | od začetka | rentgen + toplota | `switches`: 8 stikal (256) | žice v steni vežejo stikalo s strojem (rentgen); stroji, ki so nedavno delali, so topli | tok za brus |
| `brus` | po obeh | rentgen + UV | `wheels`: 3 × 6 (216) | štiri zaprte škatle: v eni je celo steklo, v drugih počeno (rentgen); nastavitve brusa so na pokrovih (UV) | rumeno steklo |

- **`zobniki` (samo tu):** gumbi so zunaj zaprte omarice, zobniki v njej. Rentgen kaže, kje je zareza na vsakem zobniku, UV pa na vratcih, kje mora
  biti. Gumbi so povezani: lega 1. zobnika je `a`, 2. `b − a`, 3. `c − b` (mod 8), zato je rešitev ena. Začetna lega ni nikoli rešena.
- `elektrika`: toplih je 3–5 strojev, žice se križajo, a so v pogledu od blizu sledljive. Brez rentgena in brez toplote mora ostati več rešitev.
- Izhod: rumeno steklo vstaviš v okroglo okence na vratih. **Zgodba:** skoznje za hip vidiš delavnico leta 1974 in človeka pri isti mizi, obrnjenega stran.

## Skupno za obe sobi

- **Začetni zaslon kampanje:** prerez hiše, v njem sobe poglavja 1 (sobi 3 in 4 še zaklenjeni), zvezdice, »Nadaljuj«. Poglavji 2 in 3 le kot temna klet in
  podstrešje. SVG ali CSS, brez AI slik.
- **Učenje brez besedil:** predmet utripne, ko igralec 20 s nič ne naredi (iz prototipa); ob novi leči en kratek stavek. Ne razloži uganke.
- Vsaka soba ima svojo paleto in vsaj tri prizore, ki niso del uganke, a so v lečah zanimivi (mačja sled na tleh, okostje v škatli …). Nikoli naj ne
  dajejo vtisa, da so namig.
- Kampanja uporabi stalno seme. Izberi takega, pri katerem so rešitve lepo berljive, in ga zapiši v podatke sobe.
- Preizkusna soba ostane dosegljiva samo prek `?soba=preizkus`.

## Ne spada sem
Sobi 3 in 4 (04), co-op (05), drobci pete leče (08; mesto zanje lahko pustiš), nagrade huba (10).

## Kenney asseti
Zvoki strojev, stikal in stekla iz Impact Sounds in Interface Sounds (zipi v `D:/Git/Brainstorm/kenney/`). 3D modeli: ne; vsak predmet
potrebuje podobo za vsako lečo, zato ostanejo lastni iz `view/kit.js`. Dopolni `CREDITS.md`.

## Preverjanje
- Testi faze 02 samodejno zajamejo obe sobi (200 semen, nujnost vsake leče). Dodaj: vse lege `zobniki` imajo natanko eno rešitev, `elektrika` nima dveh
  enakih žic, štirje recepti se razlikujejo.
- Obe sobi reši **samo iz zaslonskih slik**, vsako z drugim semenom kot v testih: eno z dotikom pri 375×812, drugo z miško pri 1280×800. Vsako mesto, kjer
  bi moral ugibati, popravi in zapiši v dnevnik.
- Od praznega profila do konca 2. sobe brez neposrednih naslovov; osvežitev sredi vsake uganke; pogled v odtenkih sive (barva ni edini nosilec).
- Izmeri čas nalaganja sobe in sličice na sekundo; konzola brez napak. Kar ni bilo preverjeno na pravem telefonu, zapiši.
- Uporabniku daj povezavo **brez opisa ugank** in ga prosi, naj sobi odigra (ali ju da nekomu, ki ju ne pozna), preden začneš fazo 04.
