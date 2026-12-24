# Aluminijada 08 — nagrade, uvod in objava

> **Stanje:** 🟡 koda, testi in preizkusi `?offline=1` so narejeni 24. 12. 2026 (`5d1b609`). Naslovna slika je potrjena (`c8321a0`). Preizkus na pravi Supabase je narejen, najdena napaka popravljena. Manjka: pravi telefon in odločitev za `"live"`.
> Koraki ob objavi so v `games/aluminijada/README.md`, »Objava«. Preizkus z ljudmi je prestavljen na januar 2027.
>
> Uporaba: v novi seji (delovna mapa je koren repoja) napiši
> **»Preberi prompts/aluminijada/NACRT.md in v celoti izvedi prompts/aluminijada/08-objava.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Objava«, »Hub«, dnevnik), `CLAUDE.md` (»Nova igra — kontrolni seznam«, »Grafika z AI«) in v `shared/README.md` »XP in nivoji«, »Dosežki«,
»Shranjen napredek«, »Kovanci, naloge« ter »Tema igre«. Vzorec oddaje natanko enkrat: `games/vrazja-gostilna/rewards.js`.

## Cilj

Nekdo, ki igre še ni videl, jo odpre z nadzorne plošče, v minuti razume in odigra tekmo, za katero dobi nagrado. **V `"live"` gre šele, ko uporabnik potrdi**; do takrat pripravi vse drugo.

## Obseg

### 1. Nagrade (`play/nagrade.js`)
- Po vsaki končani tekmi vsaka naprava zase in **natanko enkrat** (tudi po osvežitvi in prenosu hosta) kliče `hub.reportGame({ won, players, score })`: `players` so **samo ljudje**, `won` je zmaga
  svoje strani, `score` je število izločenih nasprotnikov.

| Način | Kaj se odda |
|---|---|
| Proti botom | zmaga ali poraz, `players: 1` |
| Soba | vsak igralec zase; v igri »Skupaj proti botom« je zmaga skupna |
| Na eni napravi, več ljudi | odigrana igra brez zmagovalca, ker igra ne ve, kdo je lastnik profila |
| Vadba, zapuščena tekma, TV, gledalec | nič |

- **XP:** 40 za tekmo, +60 za zmago proti strani, na kateri je vsaj en človek, +20 za zmago proti botom; »Krajša tekma« polovico. Tekma, v kateri igralec ni oddal nobenega strela, ne šteje.
- Kdor zapusti sobo in ga zamenja bot, nagrade ne dobi, razen če se vrne pred koncem.

### 2. Dosežki, naloge, statistika
- **8–10 dosežkov** v `shared/achievements.js`, vsaj dva skrita. Izhodišče: prva zmaga, zmaga proti Vodji izmene, dva izločena z enim strelom, nasprotnik v vodo s kladivom, zmaga z zadnjim kovinarjem pod 10 točkami,
  strel čez več kot 900 enot, izločitev z vsakim od 12 orožij, zmaga z 10 ekipami na karti, sam sebe v vodo (skrit). Izračunaj jih iz dogodkov in statistike motorja; motorja zaradi njih ne spreminjaj, če ni nujno.
- **Naloge** v `games.json` (`quests`, 6–8 v stopnjah e, m, h, w; vzorec `vrazja-gostilna`), vse izvedljive tudi proti botom. Dogodki prek `hub.reportEvent`.
- **Statistika** v meniju: tekme, zmage, izločeni, najboljša poteza, najljubše orožje. Shrani jo `shared/progress.js`, ne samo lokalno. Lestvice ni, ker je izid odvisen od družbe in težavnosti.

### 3. Prvi obisk
- Največ 4 kratki koraki (premik, namerjanje, veter, umik) v **pravi igri**: kovinar na vadbeni karti in mirna tarča, ločeno besedilo za dotik in tipkovnico. Vsak korak se zaključi, ko ga igralec naredi. »Preskoči« je
  vedno na voljo, »Ponovi uvod« je v pravilih. Nato igra predlaga tekmo proti enemu Vajencu.
- Kdor pride prek povezave v sobo, uvoda ne vidi; dobi en list z gumbi.
- Kratko pojasnilo ob prvi uporabi kljuke, nosilca in VPN-ja.

### 4. Videz in dostopnost
- **Naslovna slika** `aluminijada` v `games/hub/art` (opis že obstaja, slika manjka): `node tools/art.mjs run hub …`, pokaži uporabniku, commit po potrditvi. Brez Codexa objava ne čaka, kartica ima rezervo.
- `THEMES` v `shared/themes.js`, kartica `mg-cover` v meniju; preveri kontrast.
- `prefers-reduced-motion`, fokus in napisi na gumbih, barva nikoli edini znak (obrat ima simbol, stran črko), nastavitev glasnosti.
- Meni in pravila delujejo, tudi če Three.js s CDN ni dosegljiv; sporočilo pove, kaj storiti.

### 5. Telefon
- 812×375, 667×375, 375×812 in 360×640: gumbi ne prekrivajo kovinarja, omarica in podelitev brez vodoravnega pomikanja, zarezo in domačo vrstico upošteva `safe-area`.
- Uporabniku napiši **kratek seznam za pravi telefon** (hitrost, namerjanje, vrv, zvok, obrat zaslona, vrnitev iz ozadja, Safari, če ga ima kdo) in počakaj na odgovor. To je zadnja stvar, ki je iz razvojnega
  brskalnika ni mogoče potrditi.

### 6. Objava
- Prava Supabase: soba z dvema profiloma (`?igralec=2`) in TV-jem do konca, prevzem hosta, nagrade zapisane enkrat. To ustvari prave zapise, zato **uporabnika prej vprašaj**.
- Vpisi: `README.md` (seznam iger, »Struktura«), `CREDITS.md`, `HUB_GAMES` iz `soon` v `live`, `LATE` v `tests/advent.js` (igra je prišla po sestavi koledarja), test za število iger `soon`, zemljevid modulov, `PROGRESS.md`,
  `PREDLOGI-VELIKE-IGRE.md`.
- Uporabniku povej, kaj je preverjeno in kaj ni, in vprašaj, ali gre v `"live"`. Po potrditvi spremeni status, poženi vse teste in commitaj. **Push samo na uporabnikovo željo.**

## Ne spada sem
Nova orožja (09, 10), pripravljene karte in ozadja (11), kampanja (12, 13), dnevni izziv, lestvica in trgovina (15), glasba (16).

## Kenney asseti
Kenney: ne, zvoki iz faz 02 in 03 zadoščajo.

## Preverjanje
- **Pogoj objave iz načrta** po točkah, vsaka z opombo, kako je bila preverjena.
- Testi: nagrada natanko enkrat (osvežitev, prenos hosta, vrnitev), TV in gledalec brez nagrade, boti niso šteti kot igralci, tabela načinov zgoraj, vsak `hub.unlock` ima vnos v katalogu, vsaka naloga ima dogodek, ki ga
  igra res pošlje, dokler je `"soon"`, ne gre v hub nič.
- Brskalnik: prvi obisk z dotikom in s tipkovnico, solo do nagrade, soba treh v `?offline=1` do nagrade na vseh, nadzorna plošča s kartico, nalogami in dosežki, konzola brez napak.
- Vsi testi (`node tests/run-node.mjs`) enkrat pred zadnjim commitom.
