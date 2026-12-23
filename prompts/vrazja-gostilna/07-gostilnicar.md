# Vražja gostilna 07 — gostilničar in vrag: trgovina, 12 pravil, nove stave

> **Stanje:** ✅ narejeno 23. 12. 2026, commit `7f1bef6`. Cilj »menjav vodstva ≥ 1,0« ni dosežen (0,87), razlog v dnevniku načrta.
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/vrazja-gostilna/NACRT.md in v celoti izvedi prompts/vrazja-gostilna/07-gostilnicar.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Pravila«, »Dnevnik sprememb«), nato `engine/game.js`, `engine/bots.js`, `engine/marks.js`,
`engine/tempo.js`, `view/choose.js` in `view/play.js`.

## Cilj

Cekini dobijo več pomena in vsaka partija je drugačna. Zdaj jih na koncu ostane 23–29 na igralca, menjav vodstva pa je pri 4 le 0,9.

## Obseg

### 1. Gostilničar pri pultu
- Kdor pride na pult (⌂) ali gre mimo, lahko kupi **en** predmet. Na voljo so trije, enaki za vse v tem krogu, izbrani iz semena. Če si ne more
  privoščiti nobenega ali ima že dva predmeta, ga igra ne ustavi. Po izteku časa velja »nič, hvala«.
- Predmet se uporabi na začetku svoje poteze, pred metom, največ eden na potezo. Česen deluje sam.

| Predmet | Cena | Učinek |
|---|---|---|
| Nabita kocka | 6 | sam izbereš, koliko pokaže kocka (1–6) |
| Mokra krpa | 4 | izbrani igralec v naslednjem metu naredi 3 korake manj (najmanj 1) |
| Zamenjava vrčkov | 8 | zamenjaš mesto na plošči z izbranim igralcem |
| Rezervni sod | 5 | takoj zapreš eno pot na razcepu, kot zadnji v mini igri |
| Žeparska rokavica | 6 | izbranemu igralcu vzameš do 5 cekinov |
| Česen | 4 | prepreči naslednjo krajo, krpo ali zamenjavo proti tebi |

- Cene so izhodišče, določi jih simulacija. Noben predmet ne da ključa neposredno. Predmeti so vidni vsem.
- V stanju so predmeti kratki id-ji; `korak` pri 8 igralcih ostane pod **4 kB** (zdaj največ 3,2).

### 2. Dvanajst vragovih pravil (7 obstoječih in 5 novih)

| Pravilo | Učinek |
|---|---|
| Gneča | kdor pristane na zasedenem polju, plača 3 cekine enemu od tistih, ki že stojijo tam (najrevnejšemu) |
| Davek na bogastvo | na začetku kroga najbogatejši plača 5 cekinov najrevnejšemu |
| Obrnjena gostilna | polja +3 vzamejo, polja −3 dajo |
| Kratke noge | vse nad 3 na kocki šteje kot 3 |
| Ključ beži | po vsakem nakupu ali na začetku kroga ključ pobegne na polje, ki je najdlje od najbližjega igralca |

Preveri vse pare pravilo × predmet, zlasti rikverc, dvojno kocko, prekleto šestico in nabito kocko.

### 3. Šest vragovih stav (3 obstoječe in 3 nove)
Vrag ponudi **tri od šestih** (iz semena, zapisano v stanju), vedno lahko zavrneš.
- **Napoved:** plačaš 3 in izbereš drugega igralca; če ta dobi naslednjo mini igro, dobiš 8.
- **Zastavljalnica:** prodaš en ključ za 13 cekinov (samo, če ga imaš).
- **Slepi stol:** vrag te zamenja z naključnim igralcem na plošči.

### 4. Vrag se ne ponavlja
- Vsaj 80 zbadljivk (zdaj približno 30). Nekaj naj jih pozna položaj: tretji poraz zapored, prehiteno vodstvo, zadnji krog, prazen
  mošnjiček, zavrnjena tretja stava. Zbadajo dejanje v igri, nikoli videza ali človeka.
- V partiji se ista ne ponovi, dokler so še druge. Zdaj jih vsaka naprava izbere sama (`Math.random` v `view/devil.js`), zato TV in telefoni kažejo različne;
  izbor naj pride iz semena in številke dogodka.

### 5. Prikaz
- Telefon: moji predmeti kot dva velika gumba na začetku poteze; izbira cilja kot pri dvoboju. TV: predmeti ob igralcu, nakup in uporaba sta
  vidna s kratko animacijo. Oznake na plošči ostanejo A–H, največ 8.
- Pravila v meniju dobijo tabelo predmetov in vseh dvanajst pravil (iz podatkov, ne prepisano).

### 6. Boti
Kupujejo in uporabljajo predmete po značaju (zamerljiv krpo in rokavico, previden česen). Nobenega predmeta ne kupujejo, da bi ga nikoli uporabili.

## Ne spada sem
Nove mini igre (06, 09), AI grafika, glasba, kozmetika in objava (08), druga plošča (11).

## Kenney asseti
Zadoščajo obstoječi zvoki (Casino, Interface). Novih zipov ni treba prenesti.

## Preverjanje
- Testi: vsak predmet in vsako pravilo posebej, vsi pari z naključnimi partijami (2–8 igralcev, najmanj 300 partij: nihče pod 0 cekinov, partija se konča,
  stanje preživi JSON), česen, omejitev dveh predmetov, velikost `koraka`, enaka zbadljivka na vseh napravah.
- Simulacija 500 partij pri 2, 4, 6 in 8, prej in potem. Cilji pri 4: menjav vodstva **≥ 1,0**, cekinov na koncu **≤ 18**, izenačenj po ključih ≤ 30 %.
  Dopolni jo z izpisom na predmet: delež nakupov in delež zmag tistih, ki so ga kupili. Predmet, ki ga kupi manj kot 5 % ali je nad 40 % vseh
  nakupov, popravi. Kar ni doseženo, zapiši s številkami.
- Trajanje: pri 8 igralcih ≤ 18 min. Če ga trgovina preseže, naj bo za 7–8 igralcev privzetih 6 krogov.
- Brskalnik z `?offline=1`: solo in soba s TV-jem in 3 telefoni do konca, nakup in uporaba vsakega predmeta, odhod hosta med nakupom; telefon
  375×812 brez pomikanja v potezi; konzola brez napak.
