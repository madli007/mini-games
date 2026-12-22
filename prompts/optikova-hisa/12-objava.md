# Optikova hiša 12 — grafika, zvok in objava

> **Stanje:** 🟡 izvedeno 23. 12. 2026 (commit: `db4c379`), razen preklopa v `"live"`, spremembe trgovine in preizkusa na pravi Supabase ter pusha: ti čakajo na uporabnikovo potrditev. Rešitev ugank ni; omenja pa, da so konci trije.
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/optikova-hisa/NACRT.md in v celoti izvedi prompts/optikova-hisa/12-objava.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Pogoj objave«, dnevnik faz 10 in 11), `CLAUDE.md` (»Grafika z AI«, »Nova igra — kontrolni seznam«) in v `shared/README.md` »Lestvice«, »XP in nivoji«, »Dosežki«, »Kovanci, naloge«, »Predmeti za posamezne igre« ter »Tema igre«.

## Cilj

Igra izgleda dokončano, nagrajuje kot druge igre in je pripravljena za nadzorno ploščo. **V `"live"` jo prestavi šele, ko uporabnik potrdi**; do takrat pripravi in preveri vse drugo. Opomb po igranju ne bo, zato jih ne čakaj in jih ne zahtevaj (NACRT, O12).

## 1. Slepi preizkus (najprej, ker lahko spremeni uganke)

Igre ni odigral nihče, ki rešitev ne pozna, in tega preizkusa tudi ne bo. Namesto njega:
- Poženi podagenta, ki igra **samo iz posnetkov zaslona in s kliki** v brskalniku. V navodilu mu prepovej branje `games/optikova-hisa/`, `prompts/`, `tests/`, `NACRT.md` in uporabo `__optik()`. Dobi pravila z začetnega zaslona in nič drugega.
- Sobe: Delavnica, Vinska klet, Zimski vrt in ena dnevna. Zapiše čas, porabljene namige, napačne poskuse in **vsako mesto, kjer je ugibal ali ni vedel, kaj naj naredi**.
- Kjer je potreboval 2. ali 3. namig, izboljšaj povezavo v sobi ali 1. namig; pravila uganke spremeni le, če je res dvoumna (takrat povečaj `v` sobe).
- To ni nadomestek za človeka: v dnevnik in v sporočilo uporabniku zapiši, da igra pred objavo ni bila preizkušena z ljudmi.

## 2. Grafika

- Soba ostane narisana v 3D; slike so samo okrog nje. `games/optikova-hisa/art/` z `art.config.js` in vpisom v `CONFIGS` v `tests/art-tools.js`. Slog je en sam niz: topel medeninast večer, stara optika, mehka svetloba, gvaš.

| Skupina | Slike | Razmerje | Kje |
|---|---|---|---|
| naslovna slika | `optikova-hisa` v `games/hub/art` (opis že obstaja, slike še ni) | 16:9 | nadzorna plošča, naslovna kartica |
| poglavja | Hiša, Klet, Leto 1974 | 16:9 | začetek in konec poglavja |
| konci | trije | 16:9 | okno konca |

- **Najprej naslovna slika in ena slika poglavja**; pokaži ju uporabniku, nato ostale. Commit po potrditvi. Brez ljudi z razločnim obrazom, brez besedila na sliki. Slika konca se naloži šele, ko igralec konec vidi; ime datoteke ga ne izda.
- Rezerva je obvezna: brez slik ostanejo sedanji SVG in emoji. Če Codexu zmanjka porabe, objava ne čaka.
- V 3D popravi, kar je po dnevnikih ostalo: prazne stene S in E, enake drobnarije v sosednjih sobah. Največ dve drobnariji na sobo, brez novih namigov.

## 3. Zvok

Tiha podlaga za vsako poglavje (sinteza v zanki: tiktakanje in godala, pretakanje vode, isto kot prvo, a toplejše), z lastnim stikalom in glasnostjo; med poslušanjem zvonca ali melodije se utiša. Privzeto vklopljena, v družbi izklopljena, da se igralci slišijo.

## 4. Hub

- **Vse skozi en modul `rewards.js`** (čista tabela pravil in tanek klic huba). Kliče se iz `solved()` in iz `onDaily` (faza 11), nikoli iz prikaza.

| Dogodek | XP | `reportGame` |
|---|---|---|
| soba kampanje, prvič rešena | 60 (velika 90) | `{ won: true, players }` |
| soba kampanje, ponovno | 10 | enako |
| premešana soba | 40 | enako |
| dnevna soba, prvi poskus | 50 | `{ won: true, players: 1, score: sekunde, daily: true }` |
| dnevna, naslednji poskusi; obisk; »Zadnja izbira« | 0 | ne |

- `players` je v družbi število igralcev na sedežih ob koncu; skupna rešitev je zmaga za vse. Vsaka naprava odda zase **natanko enkrat**, tudi po osvežitvi, prevzemu hosta ali ponovnem dogodku `end` (ključ igre `gid` ali `soba:seme:rev` v `sessionStorage`). TV in gledalec ne oddata ničesar.
- **Lestvica dnevne sobe:** `hub.submitScore(sekunde, { seed: '<datum>', meta: { hints, soba } })`, sekunde vključujejo 60 s na namig. V `games.json` `"scoreOrder": "asc"`, `"scoreUnit": "s"`. Oddaj samo prvi poskus. Prikaz `ui.leaderboard` z zavihkoma »Danes« in »Včeraj« v obliki m:ss, na kartici »Podstrešje« in po koncu.
  Kampanja lestvice nima (O10).
- **Dosežki** (12–14) v `shared/achievements.js`: prva soba, vsako poglavje, kampanja, tri zvezdice v velikih štirih, vse zvezdice, soba v družbi, soba v četvero, prva dnevna, dnevna brez namiga, sedem dnevnih zapored, premešana soba, premešana soba brez namiga.
  Skriti (`{ hidden: true }`): peta leča, vsi trije konci. Naslovi ne izdajo ugank ali koncev. Kdor je kaj dosegel pred objavo, dobi dosežek ob prvem zagonu iz `napredek`.
- **Naloge** v `games.json` (`quests`, 7–8 v stopnjah e/m/h/w; vzorec `ustavi-uro`): reši sobo, reši dnevno, dnevna brez namiga, dnevna pod 5 minut (`score:optikova-hisa`, `cmp: lte`, samo dnevna oddaja `score`), soba v družbi, premešana, tedenski tri dnevne in tri sobe.
  Dodaj `"from"` z dnem po objavi, da že objavljene naloge ostanejo.
- **Trgovina:** en slot `drzalo` (okvir gumbov s stekli in rob zaslona ob menjavi stekla): privzeto medenina, še štirje v različnih cenah in eden za dosežek kampanje. Samo videz; barve in ikone stekel ostanejo berljive. `GAME_ITEMS`, `GAME_SLOTS`, `GAME_NAMES`, `GAME_ICONS`, nato `node tools/shop-sql.mjs --write`.
  Spremembo na pravi Supabase poženi **šele po uporabnikovi potrditvi**, nato preveri svetovalce.
- `THEMES` v `shared/themes.js`, naslovna kartica `mg-cover`, v `HUB_GAMES` (`games/hub/art/art.config.js`) prestavi igro iz `soon` v `live` hkrati s statusom, sicer test pade.
- Dokler je igra `"soon"`, `rewards.js` ničesar ne odda. Preklop je status igre iz registra, ne ločena zastavica.

## 5. Pred objavo

- **Prvi obisk:** nov igralec je v 1. sobi v največ dveh dotikih. Okna s pravili pred igro ni; pravila ostanejo na začetnem zaslonu.
- **Začetni zaslon** ima po fazah 10 in 11 veliko delov: prva stvar je vedno »Nadaljuj« ali »Začni«, nato današnja soba, hiša, ostalo. Na 375 px je prvi gumb viden brez drsenja.
- Dostopnost: tipkovnica skozi celo sobo, fokus v oknih, sivinski pogled vseh ugank, »Manj gibanja«, napisi na gumbih za bralnik.
- Brez povezave (`?offline=1`) deluje vse razen skupnih lestvic. Ob nedosegljivem CDN-u (Three.js) pokaži razumljivo sporočilo.
- Preizkus na pravi Supabase z dvema testnima profiloma (`?igralec=2`): soba skupaj do konca, prevzem hosta, nadaljevanje na drugi napravi, dnevna soba, nagrade enkrat. To ustvari prave zapise, zato uporabnika **prej vprašaj**. Ker igra ostane `"soon"`, nagrade v tem preizkusu vklopi začasno samo lokalno.
- `README.md` (seznam iger, »Struktura«), `CREDITS.md`, zemljevid modulov, `PROGRESS.md`, N28 v `PREDLOGI-VELIKE-IGRE.md` (✅ po objavi). Preizkusni sobi ostaneta dosegljivi samo prek naslova.

## 6. Objava

Uporabniku napiši, kaj je preverjeno in kaj ni (pravi telefon, zvok na posluh, igra z ljudmi), ter ga vprašaj, ali gre igra v `"live"`. Po potrditvi spremeni status, poženi vse teste in commitaj. **Push samo na uporabnikovo željo.**

## Ne spada sem
Nove sobe in uganke, TV pogled, dnevna soba v družbi, urejevalnik sob, predmeti za druge slote.

## Kenney asseti
Zadoščajo prenešeni Impact Sounds, Interface Sounds in Music Jingles. **Neobvezno:** [UI Audio](https://kenney.nl/assets/ui-audio) za drobne zvoke menija; brez njega ostanejo Interface Sounds.

## Preverjanje
- **Pogoj objave iz načrta** v celoti, točka za točko, z zapisom v dnevnik.
- Testi: nagrada natanko enkrat (osvežitev, prevzem hosta, dvakratni `end`), nič pri `"soon"`, obisku, »Zadnji izbiri« in TV-ju; samo prvi dnevni poskus na lestvico; vsak `hub.unlock` je v katalogu; vsaka naloga ima dogodek, ki ga igra res pošlje; katalog trgovine se ujema s `schema.sql`.
- Brez slik (blokirana `art/img`) je igra uporabna. Prvo nalaganje slik na telefonu pod 1 MB.
- Cela kampanja z botom prek igre na praznem profilu, vsi trije konci, dnevna, premešana; 375×812, 812×375 in 1280×800. Nadzorna plošča pokaže kartico, naloge, dosežke in lestvico. Konzola brez napak.
- Vsi testi (`node tests/run-node.mjs`) enkrat pred zadnjim commitom.
