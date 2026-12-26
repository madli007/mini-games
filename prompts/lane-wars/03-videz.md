# Lane wars 03 — videz, zvok in vmesnik

> **Stanje:** ✅ narejeno 26. 12. 2026 (`c12afaf`, `ed48dfc` in zaključni popravki); meritve in kaj ni preverjeno: dnevnik v [`NACRT.md`](NACRT.md)
>
> **Priporočen effort:** `medium` — veliko dela, malo negotovih odločitev.

**Najprej preberi [`NACRT.md`](NACRT.md)** in zemljevid modulov v `games/lane-wars/README.md`. Simulacije v tej fazi ne spreminjaj; `node tools/lane-wars-tune.mjs --samo hash` mora še vedno izpisati `640c2ece` (če uporabnik prej naroči spremembo številk, vzemi nov hash na začetku).
Iz 02 že obstajajo preprosti liki vseh 20 enot, 10 stolpov in 5 baz (`sprites.js`), učinki posebnih napadov (`render.js`) in izbira stolpa (`ui-bar.js`).

## Cilj

Igra je videti in zveni dokončana, boj pa je berljiv tudi na telefonu: igralec ve, kaj se dogaja, kaj ga ogroža in kaj lahko stori.

## Obseg

- **Izris (Canvas 2D, brez zunanjih slik):** vsaka doba ima svojo paleto, ozadje s paralakso, bazo in stolpa. Enote so proceduralne z jasno silhueto, hojo, napadom in padcem.
  Razred se prepozna po **obliki**, stran po barvi in oznaki (ne samo po barvi). Vse gre skozi `sprites.js`, da faza 10 lahko doda slike.
- **Občutek:** zadetek, izstrelki, eksplozije, prah, rahel stresljaj, kratka zaustavitev ob velikem udarcu. Učinki berejo dogodke simulacije. `prefers-reduced-motion` jih umiri.
- **Trenutki, ki morajo izstopati:** nova doba, posebni napad, prihod elitne enote, baza pod 25 %, začetek zaostritve, padec baze.
- **Vmesnik:**
  - zlato in dohodek; izkušnje do nove dobe; polnjenje posebnega napada;
  - gumbi enot z razredom, ceno in razlogom, zakaj niso na voljo; stolpi z nakupom mesta in prodajo; vrsta proizvodnje; ura z zaostritvijo;
  - mini-mapa z močjo obeh vojsk, kamera sledi fronti ali prstu;
  - info enote na dolg pritisk ali desni klik: razred, koga premaga, posebnost.
- **Telefon:** pogled od strani kot v prototipu, kamera sledi boju; gumbi ≥ 48 px v dveh vrsticah, steza zasede vsaj polovico zaslona. Preveri tudi ležeče (hub ob obratu ponudi cel zaslon).
- **Zvok:** WebAudio sinteza po dobah z omejitvijo hkratnih zvokov, gumb za utišanje. Glasba pride v fazi 10.
- **Namigi:** v prvi igri največ pet kratkih namigov ob pravem trenutku (enota, protiukrep, stolp, nova doba, posebni napad), preskočljivi. Poln vodič je v fazi 10.
- **Konec igre** z `ui.results`: trajanje, uboji, doba, porabljeno zlato, najkoristnejša enota in »Še enkrat« z enim dotikom. Tema igre v `shared/themes.js`, naslovna kartica `mg-cover`.

**Kenney:** ne, ker je izris proceduralen, zvok pa sintetiziran. Kenney zvoki so v fazi 10.

**Ne spada zraven:** kovačnica, rudnik, dnevni izziv, oddaja v hub (04), AI slike (10).

## Preverjanje

- Testi igre; isti hash kot pred fazo. Iz 02 ostaja nepreverjeno: ležeče 812×375, tipkovnica v brskalniku, zvok na posluh, sličice na sekundo v vidnem oknu. Posnetki vsake dobe pri 375×812, 812×375 in 1280×800, tudi z 2×20 enotami.
- Sličice na sekundo pri 2×20 enotah z učinki: cilj je 60 na namizju in vsaj 40 pri štirikrat upočasnjenem procesorju (orodja brskalnika); izmerjeno zapiši.
- Test berljivosti: na posnetku telefona brez besedila ločiš tri razrede in obe strani, tudi v sivinah.
- Partija do konca samo z dotikom in ena samo s tipkovnico; konzola brez napak.

## Na koncu
Zemljevid modulov, dnevnik in stanja, `PROGRESS.md`, commit brez pusha. Preveri, ali prompt 04 še drži. Uporabniku pošlji povezavo in posnetke.
