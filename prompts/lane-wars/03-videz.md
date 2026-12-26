# Lane wars 03 — videz, zvok in vmesnik

> **Stanje:** ⬜ čaka na 02
>
> **Pozor (26. 12. 2026):** po predelavi prototipa velja ena kolona s pogledom od strani, **brez** Naprej / Drži in brez skupnih izkušenj (O4–O6, O8 v [`NACRT.md`](NACRT.md)). Omembe treh vrst, ukaza Drži in porabe izkušenj za sposobnost spodaj ne veljajo; popravi jih pred izvedbo.
>
> **Priporočen effort:** `medium` — veliko dela, malo negotovih odločitev.

**Najprej preberi [`NACRT.md`](NACRT.md)** in zemljevid modulov v `games/lane-wars/README.md`. Simulacije v tej fazi ne spreminjaj; posneta igra iz 02 mora dati isti hash.

## Cilj

Igra je videti in zveni dokončana, boj pa je berljiv tudi na telefonu: igralec ve, kaj se dogaja, kaj ga ogroža in kaj lahko stori.

## Obseg

- **Izris (Canvas 2D, brez zunanjih slik):** vsaka doba ima svojo paleto, ozadje s paralakso, bazo in stolpa. Enote so proceduralne z jasno silhueto, hojo, napadom in padcem.
  Razred se prepozna po **obliki**, stran po barvi in oznaki (ne samo po barvi). Vse gre skozi `sprites.js`, da faza 10 lahko doda slike.
- **Občutek:** zadetek, izstrelki, eksplozije, prah, rahel stresljaj, kratka zaustavitev ob velikem udarcu. Učinki berejo dogodke simulacije. `prefers-reduced-motion` jih umiri.
- **Trenutki, ki morajo izstopati:** nova doba, sposobnost, izpolnjen val ob ukazu Naprej, baza pod 25 %, začetek zaostritve, padec baze.
- **Vmesnik:**
  - zlato in dohodek; ena vrstica izkušenj z oznakama »sposobnost« in »nova doba«, da je izbira vidna;
  - gumbi enot z razredom, ceno in razlogom, zakaj niso na voljo; velik preklop Naprej / Drži; vrsta proizvodnje; ura z zaostritvijo;
  - mini-mapa z močjo obeh vojsk, kamera sledi fronti ali prstu;
  - info enote na dolg pritisk ali desni klik: razred, koga premaga, posebnost.
- **Telefon:** steza navpično, gumbi ≥ 48 px v dveh vrsticah, steza zasede vsaj polovico zaslona. Preveri tudi ležeče (hub ob obratu ponudi cel zaslon).
- **Zvok:** WebAudio sinteza po dobah z omejitvijo hkratnih zvokov, gumb za utišanje. Glasba pride v fazi 10.
- **Namigi:** v prvi igri največ pet kratkih namigov ob pravem trenutku (enota, protiukrep, Drži in Naprej, izkušnje, stolp), preskočljivi. Poln vodič je v fazi 10.
- **Konec igre** z `ui.results`: trajanje, uboji, doba, porabljeno zlato, najkoristnejša enota in »Še enkrat« z enim dotikom. Tema igre v `shared/themes.js`, naslovna kartica `mg-cover`.

**Kenney:** ne, ker je izris proceduralen, zvok pa sintetiziran. Kenney zvoki so v fazi 10.

**Ne spada zraven:** kovačnica, rudnik, dnevni izziv, oddaja v hub (04), AI slike (10).

## Preverjanje

- Testi igre; isti hash kot pred fazo. Posnetki vsake dobe pri 375×812, 812×375 in 1280×800, tudi z 2×20 enotami.
- Sličice na sekundo pri 2×20 enotah z učinki: cilj je 60 na namizju in vsaj 40 pri štirikrat upočasnjenem procesorju (orodja brskalnika); izmerjeno zapiši.
- Test berljivosti: na posnetku telefona brez besedila ločiš tri razrede in obe strani, tudi v sivinah.
- Partija do konca samo z dotikom in ena samo s tipkovnico; konzola brez napak.

## Na koncu
Zemljevid modulov, dnevnik in stanja, `PROGRESS.md`, commit brez pusha. Preveri, ali prompt 04 še drži. Uporabniku pošlji povezavo in posnetke.
