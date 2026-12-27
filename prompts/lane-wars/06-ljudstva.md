# Lane wars 06 — tri ljudstva

> **Stanje:** ✅ narejeno 27. 12. 2026, commit `20a6d87` in zaključni commit (napisano 27. 12. 2026)
>
> **Priporočen effort:** `medium`

**Najprej preberi [`NACRT.md`](NACRT.md)** (O15, O16, »Odprte točke ravnovesja«, dnevnik faze 05) in zemljevid modulov. Če se koda po 05 razlikuje od tega prompta, velja koda; razliko zapiši v dnevnik.

## Cilj

Izbira pred partijo, ki spremeni način igranja: tri ljudstva z bonusom in po eno svojo enoto v vsaki dobi. Nobeno ni močnejše. To je tudi **zadnja faza, ki sme spreminjati osnovne številke**.

## Kaj že deluje in kaj ne

`side.faction` je samo prazen podatek: simulacija ga nikjer ne bere. `mods` za stran delujejo in jih kovačnica ohrani, zato bonus **ne** potrebuje nove kode v simulaciji.
Ponudba enot je povsod `ERAS[doba].units`. Uvedi en sam pogled (npr. `unitsOf(stran, doba)` v `mods.js`) in ga uporabi v `commands.js`, `ai.js`, `ui-bar.js`, `stats.js`, `hints.js`, `render.js` in orodjih.

## Obseg

### Ljudstva (`factions.js`, čisti podatki; številke so izhodišče)
| Ljudstvo | Slog | Bonus |
|---|---|---|
| **Gorjani** | trdni in počasni | baza +15 % HP, stolpi 10 % cenejši, oklep +5 % HP; enote 5 % počasnejše |
| **Brodarji** | strelci in posebni napad | strelci +10 % dosega, posebni napad se polni 20 % hitreje; pehota −5 % HP |
| **Stepnjaki** | hiter napad | enote 10 % hitrejše, več zlata za uboje; baza −10 % HP |

Pazi na zaokroževanje: `killGold` je 10, zato +15 % da samo 11. Test naj za vsak bonus preveri, da številko res spremeni.

### 15 unikatnih enot
Vsaka zamenja eno enoto dobe, **obdrži njen razred in vlogo** ter ima eno posebnost. Imena in razporeditev lahko izboljšaš, a ostani izviren.

| Doba | Gorjani | Brodarji | Stepnjaki |
|---|---|---|---|
| Kamena | Ježar (za želvarja) · odboj | Ribič (za pračarja) · mreža | Volčji lovec (za kijaša) · plen |
| Srednji vek | Oklepni oven (za viteza) · odboj | Harpunar (za lokostrelca) · prebod | Stepski jezdec (za viteza) · bes |
| Smodnik | Rudar (za grenadirja) · popravilo | Ladijski top (za poljski top) · prebod | Konjenik (za sabljača) · bes |
| Moderna | Snežni plug (za vozilo) · odboj | Potapljač (za ostrostrelca) · mreža | Motorist (za pešaka) · plen |
| Vesolje | Kristalni golem (za plazma ščitnika) · popravilo | Ionski harpunar (za laserskega strelca) · prebod | Kiborg jurišnik (za droida) · bes |

Šest novih lastnosti v `traits`, splošnih, ne za posamezno enoto:
**odboj** (del škode udarca od blizu vrne) · **popravilo** (soborcem ob sebi počasi vrača HP, ne nad polno) · **mreža** (zadeti je kratek čas počasnejši) · **prebod** (strel zadene še naslednjega v koloni) · **plen** (njen uboj prinese več zlata) · **bes** (pod polovico HP udari močneje).
Vse je celoštevilsko, škoda se še vedno uveljavi hkrati za obe strani.

### Slike in izris
- Po poteku iz `CLAUDE.md` in razdelku »Naslikani liki« v README-ju igre: listi z deli v `art/liki`, obstoječi tipi gibov, brez novih ozadij, baz in stolpov.
- **⏸ Najprej Gorjani (5 enot):** pošlji pregled in počakaj na uporabnika, nato ostali dve ljudstvi. Slike commitaj šele po potrditvi. Vse slike igre skupaj ostanejo pod 6 MB.
- Rezerva v `sprites.js`: risba zamenjane enote z znakom in barvo ljudstva ter enim razločevalnim delom.
- Ljudstvo ima znak in barvo poudarka na bazi in kartah; barva strani mora ostati prva berljiva.

### Kje se uporablja
- **Proti AI:** izbira zase in za nasprotnika, tudi »naključno« in »brez ljudstva«, je pod **»Več možnosti«** (O19): na vrhu menija ostanejo samo težavnost, zemljevid in »Začni«. Privzeto je »brez«, da začetnik ne izbira na slepo; izbor je lokalna nastavitev, od privzetega različna izbira je izpisana ob zaprtem »Več možnosti«.
  Kartica nasprotnika pred bojem (`meet` v `game.js`) pokaže tudi njegovo ljudstvo, kadar ga ima; ena kartica, ne dve zaporedoma. Kartica: ime, slog v enem stavku, prednosti in slabost, slike petih enot (kartica ljudstva je v »Več možnosti«).
- **Dnevni izziv:** seme določi ljudstvi obeh strani, enako za vse, od dneva po izvedbi naprej. Starejši dnevi se ne spremenijo.
- Vse enote so odklenjene povsod; odklepanja s kampanjo ni.
- AI igra vsa tri z majhnim popravkom želene sestave na ljudstvo, brez posebne kode za enoto.
- Podatki o enoti, nasvet ob porazu in nasprotnikova vrstica poznajo nove enote in ime ljudstva.
- Hub: dosežki `zmaga-gorjani`, `zmaga-brodarji`, `zmaga-stepnjaki` (Srednje ali Težko) in vsako svoje ime dogodka; naloga za zmago s katerim koli ljudstvom.

**Ne spada zraven:** drevo, bitke, ljudstva s svojimi stolpi ali posebnimi napadi, četrto ljudstvo.

**Kenney:** ne, ker so liki naslikani iz delov v slogu igre in paket se z njimi ne bi ujel.

## Preverjanje

- **Brez ljudstva** se partija ne spremeni: pred uglaševanjem osnovnih številk hash ostane `cd640501`. Če osnovo namenoma spremeniš, zapiši novega in razlog.
- Testi: vsaka lastnost, vsak bonus, vsaka unikatna enota samo pri svojem ljudstvu, zrcalni izid in hash s kopijo stanja za vsa ljudstva.
- Orodje, nov sklop `ljudstva`: vsak par **45–55 %**, vsako proti »brez« 45–55 %, na eni stezi in na Treh prelazih. Vsaj **400 partij na par** z menjavo strani (pri 100 je šum okoli ± 5 točk in meja nič ne pove).
  Ponovi s smiselnim igralcem, ker AI posebnosti ne izkorišča. Nobena unikatna enota ne sme biti mrtva: igralec jo kupi in z njo ne zmaga manj kot brez nje.
- Ponavljanje iste unikatne enote proti Težko ≤ 50 %.
- **Zaključno ravnovesje pred kampanjo:** celoten zagon orodja in odločitev za vsako vrstico iz »Odprte točke ravnovesja«. Nato so osnovne številke zamrznjene.
- 200 dnevnih izzivov: 60–95 %, vsak dan rešljiv. Brskalnik v treh velikostih, partija z vsakim ljudstvom, slike in klasična grafika, konzola čista.
- Med delom samo testi igre (in `art` ob slikah), vsi testi enkrat pred zadnjim commitom.

**Varna prekinitev:** lastnosti in bonusi z rezervno grafiko · po vsakem ljudstvu slik · meni in dnevni izziv · zaključno ravnovesje. Ob zmanjkanju porabe Codexa ostane rezerva, igra je igralna.

Dnevnik, stanja, zemljevid modulov, `CREDITS.md`, `README.md`, `PROGRESS.md`, commit brez pusha.
