# Vražja gostilna 10 — mini igre 10–12: tveganje, ekipi in eden proti vsem

> **Stanje:** ✅ izvedeno 23. 12. 2026 (commit `COMMIT10`).
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/vrazja-gostilna/NACRT.md in v celoti izvedi prompts/vrazja-gostilna/10-mini-igre.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (tudi »Po objavi«) in dnevnik faze 09, nato README igre (»Kako dodam mini igro«, »Strani«), `engine/minis.js`, `engine/sides.js`,
`engine/tray.js`, `engine/misi.js` in `mini/poteg.js`.

## Cilj

Dvanajst mini iger, od tega po dve za ekipi in dve za enega proti vsem. Mini igra se v partiji ne ponovi, dve partiji zapored pa nista enaki.

## Obseg

### 1. Nove mini igre

| id | Ime | Vrsta | Igra |
|---|---|---|---|
| `runda` | **Še eno rundo?** | vzporedna, tveganje, od 2 | Vrag toči na račun hiše in znesek raste. Tapneš »Grem domov«, ko imaš dovolj. Ko vrag zaloputne vrata, tisti, ki so še notri, ostanejo brez vsega. 4 krogi, zadnji šteje dvojno. |
| `zamasek` | **Zamašek v gol** | skupna, ekipi, od 4 | Vrčki obeh ekip s potegom zbijajo velik zamašek v gol na nasprotni strani mize. Zmaga, kdor prvi da 3 gole ali vodi po 40 s; pri izenačenju odloči zadnji gol, brez golov stran, na kateri zamašek ni. |
| `sodi` | **Kotaljenje sodov** | skupna, eden proti vsem, od 3 | Vodilni z vrha hodnika kotali sode in jim s potegom določi smer in hitrost. Drugi se umikajo; koga sod zadene, izpade. Vodilni zmaga, če v 30 s podre vse. |

- **Še eno rundo?:** trenutek odhoda meri vsaka naprava sama, zato zakasnitev ne šteje. Med krogom se vidi, kdo je že odšel (`ctx.got()`), ne pa koliko ima. Trenutek zaloputnjenih vrat je iz semena in ne sme biti
  predvidljiv: noben stalen čas odhoda naj ne zmaguje (merilo kot pri »Grabi vrč!« v fazi 06). Opozorilni znaki so dovoljeni, tudi lažni. Rezultat je čas odhoda ali »ostal«.
- **Zamašek:** trk vzemi iz `engine/tray.js`, ne prepisuj ga. Vrčki ne izpadajo. Pri 5 in 7 igralcih ima ena stran enega manj; s spretnostjo 0,5 naj zmaga v 40–60 %, po potrebi z močnejšim potegom.
- **Sodi:** od »Mačke« se loči po tem, da vodilni stoji in cilja. S simulacijo doseži, da zmaga v **40–60 %** pri 3, 4, 6 in 8 igralcih; nastavitve po številu ostalih, kot `LEVELS` v `misi.js`. Kdor izpade prvi, čaka največ 20 s.
- Skupni posnetek največ 300 B. Stran igralca je vidna z barvo **in** besedo ali znakom.

### 2. Izbor mini iger
Zdaj pridejo vse dovoljene na vrsto, preden se katera ponovi. Z dvanajstimi to ne določa več, kako raznolika je partija.
- V partiji se nobena ne ponovi (pri dveh igralcih jih je po tej fazi osem, krogov pa sedem).
- Pri štirih ali več: vsaj ena in največ tri igre s stranmi, nikoli dve zapored. V kratki partiji natanko ena. Pri treh največ dve.
- Za naslednjo partijo iste sobe (»Še ena runda«) in solo igre imajo prednost tiste, ki jih v prejšnji ni bilo. Host jih poda ob `createGame` in so v stanju, da jih ima tudi nov host.
- Izbor ostane čista funkcija semena, velikosti mize, števila krogov in prejšnjega izbora.

### 3. Povezava
- Vaja pokaže vseh dvanajst; na 375×812 naj bodo pregledno razporejene (npr. po skupinah vsi, ekipi, eden proti vsem).
- Nov dosežek »dobi vseh dvanajst« in eden za novo igro (npr. v »Še eno rundo?« štirikrat odideš v zadnji sekundi pred vragom; preveri, da ni nemogoč). Povečaj `VERSION`.

## Ne spada sem
Nova plošča (11), kozmetika (12), značaj botov v mini igrah (13), mini igre 13–16 (14).

## Kenney asseti
Zadoščajo že preneseni zvoki (Casino, Impact, Interface). Novih zipov ni treba prenesti.

## Preverjanje
- Testi: točkovanje in konec vsake igre, izpad člana ekipe in vodilnega, navidezni človek zna igrati vse tri. Izbor: 2–8 igralcev × 4, 6 in 7 krogov × 200 semen, vsa pravila zgoraj; dve partiji zapored.
- Odhod hosta sredi vsake igre, 8 % izgube, enako končno stanje. Prednost hosta v »Zamašku«: `tools/vrazja-gostilna-ping.mjs`.
- `tools/vrazja-gostilna-sim.mjs --mini`: delež zmag vodilnega v »Sodih«, delež zmag manjše ekipe v »Zamašku«, stalni časi v »Še eno rundo?«. Cela partija pri 2, 4, 6 in 8: trajanje pri 8 največ 18 min, menjave vodstva glede na dnevnik 09, `--moc`.
- Brskalnik z `?offline=1`: vsaka nova solo, v sobi s 4 okni in s TV-jem; 375×812, 812×375, 1280×720; konzola brez napak.
- Uporabniku napiši, kako vsako novo takoj preizkusi, in ga vprašaj, katere tri od dvanajstih so najslabše. Odgovor upošteva faza 14.
