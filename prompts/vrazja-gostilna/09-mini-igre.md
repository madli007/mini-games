# Vražja gostilna 09 — mini igre 7–9: spomin, štetje in ciljanje

> **Stanje:** ✅ izvedeno 23. 12. 2026, commit `1248d5b`.
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/vrazja-gostilna/NACRT.md in v celoti izvedi prompts/vrazja-gostilna/09-mini-igre.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (tudi »Po objavi«), nato `games/vrazja-gostilna/README.md` (»Kako teče v sobi«, »Kako dodam mini igro«),
`engine/minis.js`, `mini/frame.js` in za vzorec `engine/vrc.js` z `mini/vrc.js` (vzporedna) ter `engine/tray.js` z `mini/pladenj.js` (skupna).

## Cilj

Devet mini iger. Vse tri nove delujejo **že pri dveh igralcih**: zdaj so zanju na voljo samo štiri, zato se v sedmih krogih tri ponovijo.

## Obseg

### 1. Različica igre v sobi (najprej)
Igra je v živo, naprave v isti sobi pa imajo lahko različno staro kodo. Sporočila zdaj ne nosijo različice, zato bi stara naprava ob neznani mini igri odpovedala.
- Konstanta `VERSION` v `engine/`; poveča jo vsaka faza, ki doda mini igro, ploščo ali polje v stanju. Host jo zapiše v nastavitve ob začetku, nosi jo tudi vsak `korak`.
- Naprava z drugačno ali manjkajočo različico partije ne odpre, ampak pokaže »Igra je bila posodobljena« z gumbom, ki osveži stran in ohrani sobo. Ne sme prevzeti vodenja.
- Shranjena partija v `sessionStorage` z drugo različico se zavrže brez napake.
- Stare različice (pred to fazo) ne poznajo preverjanja in jih ne moremo popraviti; zapiši to v dnevnik.

### 2. Nove mini igre
Imena so predlog. Vsebina je samo iz semena, boti imajo spretnost 0–1.

| id | Ime | Vrsta | Igra |
|---|---|---|---|
| `narocilo` | **Naročilo!** | vzporedna, spomin | Omizje naroča: na zaslonu se zvrstijo jedi in pijače (6 različnih). Nato jih v istem vrstnem redu natipkaš na velikih gumbih. 4 naročila, dolga 3, 4, 5 in 6. Točke so za pravilni začetek zaporedja, za celo še dodatek za hitrost. |
| `vrata` | **Kdo je še notri?** | vzporedna, štetje | V gostilno vstopajo in iz nje odhajajo gostje, včasih dva hkrati. Na koncu vpišeš, koliko jih je notri. 3 krogi, vsak hitrejši; v zadnjem kdo uide skozi okno. Točke po razliki do pravega števila. |
| `cekin` | **Cekin na tarčo** | skupna, ciljanje | Vsi hkrati s potegom zadrsajo cekin po mizi proti tarči. Trije valovi: 5 s za met, nato se cekini ustavijo. Izrivanje je dovoljeno. Štejejo vsi trije cekini, ki na koncu ležijo na tarči; čez rob je nič. |

- **Naročilo in Vrata:** prizor gledajo vsi, tudi na TV-ju. Odgovor se odpre šele, ko je prizor gotovo končan tudi na TV-ju (upoštevaj `TV_PACE` in `ctx.delay()`). Hitrost šteje od trenutka, ko se gumbi odprejo
  na tej napravi. Rezultat Naročila je seznam pritisnjenih in čas; `clean` naj zavrne nemogoče.
- **Vrata:** ne odloča samo sreča ob izenačenju: pravilno število naj doseže približno polovica botov s spretnostjo 0,5. Vsak gost je dobro viden tudi na 375 px, barva ni edina oznaka.
- **Cekin:** uporabi `mini/poteg.js`. `bodies` pozna en lik na sedež, zato je to cekin trenutnega vala, že vrženi pa so del sveta. Pri osmih igralcih je na mizi do 24 cekinov: zapisuj cela števila, da posnetek
  ostane pod **300 B**. Kdor v valu ne vrže, zamudi samo ta val.
- Vsaka traja največ približno 30 s in upošteva `ctx.screen`, gledalca ter gumbe, visoke najmanj 56 px.

### 3. Povezava
- Vaja v meniju pokaže vseh devet, `?mini=narocilo|vrata|cekin` deluje tudi s `&soba=1`. V `MINI` (`tempo.js`) gredo izmerjena trajanja.
- **Dosežek `vse-mini`** zdaj zahteva vsako mini igro in bi se z vsako fazo oddaljil. Spremeni ga v »dobi šest različnih mini iger«; kdor ga že ima, ga obdrži. Popravi pogoj, besedilo in test.
- Statistika v `game_saves` mora sprejeti nove ključe `m-…` in ohraniti stare.

## Ne spada sem
Izbor brez ponavljanja iz prejšnje partije in igre z ekipami (10), nova plošča (11), kozmetika (12), značaj botov (13). Slike so v SVG ali na platnu; AI slik ni.

## Kenney asseti
Zadoščajo zvoki v `games/vrazja-gostilna/sounds/` in že preneseni paketi (Casino, Impact, Interface). Novih zipov ni treba prenesti.

## Preverjanje
- Testi: novi vnosi v `LOGIC` gredo skozi obstoječe teste; dodaj točkovanje vsake igre, meje `clean`, konec Cekina v časovni meji, velikost posnetka pri 8 in napačno različico (partija se ne odpre, vodenja ne prevzame).
  Navidezni človek v `tests/vrazja-gostilna-net.js` mora znati igrati vse tri.
- Odhod hosta sredi vsake: vzporedni se nadaljujeta, Cekin se enkrat ponovi. 8 % izgube, enako končno stanje.
- `tools/vrazja-gostilna-sim.mjs` pri 2, 4, 6 in 8 pred in po. Izhodišče (300 partij, 23. 12. 2026) za 2 / 4 / 8: menjav vodstva 0,53 / 0,91 / 1,10, trajanje 9,7 / 12,8 / 16,6 min. Menjav naj ne bo opazno manj, pri 8 največ 18 min. `--moc`: poraz se še vedno ne splača.
- Boljši bot (0,8) mora v vsaki novi igri premagati slabšega (0,2) v vsaj 65 % iger ena na ena, sicer odloča sreča.
- Brskalnik z `?offline=1`: vsaka nova solo, v sobi in s TV-jem in telefonoma; 375×812, 812×375, 1280×720; konzola brez napak. »S pladnja!« ob tem preveri še na telefonu ob TV-ju, ker ga v fazi 08 v brskalniku nismo ujeli.
- Uporabniku napiši, kako vsako novo takoj preizkusi.
