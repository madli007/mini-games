# Vražja gostilna 06 — mini igre 4–6: ekipe, eden proti vsem in blef

> **Stanje:** ✅ narejeno 22. 12. 2026, commit `71a9079`.
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/vrazja-gostilna/NACRT.md in v celoti izvedi prompts/vrazja-gostilna/06-mini-igre.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)**, nato `games/vrazja-gostilna/README.md` (»Kako teče v sobi«, »TV in telefoni«, »Kako dodam mini igro«),
`engine/minis.js`, `net/mini.js`, `mini/frame.js` in za vzorec `engine/tray.js` z `mini/pladenj.js`. Če je uporabnik medtem sporočil
odgovore za odločitev B, jih najprej upoštevaj in zapiši v dnevnik načrta.

## Cilj

Šest mini iger namesto treh. Vsaka nova doda nekaj, česar še ni: sodelovanje v ekipi, enega proti vsem in branje soigralcev.

## Obseg

### 1. Strani (ekipe) v motorju
- Ko partija pride v fazo `mini`, `act` zapiše v stanje, kdo je na kateri strani (`s.sides`, npr. `[0,1,0,1]`, ali `null`). Določeno je iz
  stanja in semena, zato ga ima vsaka naprava in ga dobi tudi nov host. Sodnik strani poda logiki in prikazu (`ctx.sides`).
- **2 proti 2** (oz. 3:3, 4:4; pri lihem številu ena stran z enim manj): ekipi čim bolj izenačeni po stanju na mizi. Rezultat ekipe je
  povprečje na člana, da manjša ekipa ni v slabšem.
- **Eden proti vsem:** sam je trenutno vodilni; pri izenačenju odloči seme.
- **Nagrade:** člani iste strani dobijo enako: vsota nagrad mest, ki jih zasedejo, deljeno s številom članov, zaokroženo. Tako mini igra z
  ekipami ne prinese več cekinov od običajne. Moč zadnjega dobi najrevnejši s poražene strani. Za nagrado *Kralj mize* zmaga množice nad
  enim ne šteje, zmaga ekipe pa šteje vsem članom. Preveri s simulacijo in po potrebi popravi.
- **Izpad:** kdor izpade iz ekipe, je zadnji sam, ekipa igra naprej. Če izpade sam proti vsem, zmagajo drugi.
- **Izbor:** igra z ekipami zahteva vsaj 4 igralce, eden proti vsem vsaj 3 (`min` v `LOGIC`). V partiji s 7 krogi pride vsaka dovoljena
  igra na vrsto vsaj enkrat; ista nikoli dvakrat zapored.

### 2. Skupna igra naj ne bo vezana na pladenj
README trdi, da nova igra omrežja ne spreminja. Za skupne igre to še ne drži: `net/mini.js` ima vpisane `mugs`, `x`/`y`, `cool` in dogodek `fall`.
Prestavi to v opis igre v `LOGIC` (seznam likov, kateri del je napovedan, zapis in branje dogodkov). Pladenj mora delovati enako kot prej:
obstoječi testi ostanejo nespremenjeni. Nato popravi README.

### 3. Nove mini igre
Imena so predlog. Vse imajo bote s spretnostjo 0–1 in vsebino samo iz semena.

| id | Ime | Vrsta | Igra |
|---|---|---|---|
| `vrc` | **Grabi vrč!** | vzporedna, vsi proti vsem, blef | Na mizi so vrči vrednosti 1–6 (pri 6–8 igralcih 1–8). Vsak na skrivaj izbere enega v 8 s. Kdor je edini izbral ta vrč, dobi toliko točk, kolikor je vreden; če ga hočeta dva, se polije in nihče ne dobi nič. 5 krogov, zadnji šteje dvojno. |
| `klop` | **Potegni klop!** | vzporedna, ekipi | Ekipi vlečeta klop vsaka na svojo stran. Tapni, ko se krog na telefonu zapre; bliže ko si, močneje potegneš. 4 potegi po 5 udarcev, ritem je vsak hitrejši. Klop se premakne po vsakem potegu. |
| `misi` | **Mačka v kleti** | skupna, eden proti vsem | Mačka lovi, miši kradejo sir. Premikanje je poteg in spust kot na pladnju. Miši zmagajo, če odnesejo dovolj sira ali če po 35 s ostane katera živa; mačka zmaga, če polovi vse. Sodi so ovire. |

- **Grabi vrč:** med izbiranjem se vidi samo, kdo je že izbral. Razkritje je glavni trenutek: vsi vrči hkrati, polita pijača, smeh vraga.
  Igra mora biti smiselna tudi pri 2 igralcih; preveri, da ena stalna izbira ne zmaguje.
- **Potegni klop:** znak za tap je samo na telefonu (TV zamuja), TV kaže klop in obe ekipi. Merjenje je lokalno, zato zakasnitev ne šteje.
- **Mačka v kleti:** število potrebnih sirov in hitrost mačke sta odvisna od števila miši. S simulacijo z boti doseži, da mačka zmaga
  v **40–60 %** pri 3, 4, 6 in 8 igralcih. Posnetek največ 300 B. Uporabi ploščad za poteg iz pladnja (skupen modul, ne kopija).
  Kdor je ujet, naj ima do konca kaj početi ali naj igra traja kratko.
- Vse tri upoštevajo `ctx.screen` (`tv`, `krmilnik`, `oboje`), gledalca in najmanj 56 px velike gumbe. Stran igralca je
  jasna z barvo **in** besedo ali znakom, ne samo z barvo.

### 4. Povezava
- Vaja mini iger v meniju pokaže vseh šest; `?mini=vrc|klop|misi` tudi s `&soba=1`. `tempo.js` dobi izmerjena trajanja.
- Pred mini igro z ekipami razlaga pokaže, kdo je s kom.

## Ne spada sem
Trgovina in nova pravila (07), AI grafika, glasba, kovanci in objava (08). Slike so narisane v SVG ali canvasu. Igra ostane `"soon"`.

## Kenney asseti
Zadoščajo že prenešeni zvoki (Casino, Impact, Interface v `D:/Git/Brainstorm/kenney/`). Novih zipov ni treba prenesti.

## Preverjanje
- Testi: vsi vnosi v `LOGIC` gredo skozi obstoječe teste; dodaj strani pri 3–8 igralcih, vsoto nagrad, izpad člana ekipe in samega,
  izbor iger, blef (enaka izbira = 0). Navidezni človek v `tests/vrazja-gostilna-net.js` mora znati igrati vse tri.
- Odhod hosta sredi vsake nove igre: vzporedni se nadaljujeta, Mačka se enkrat ponovi. 8 % izgube paketov, isto končno stanje.
- `tools/vrazja-gostilna-sim.mjs` pri 2, 4, 6 in 8: menjav vodstva in izenačenj ne sme biti slabše kot v dnevniku (02), trajanje pri 8 ≤ 18 min.
  `--moc`: poraz se še vedno ne splača. Izpiši delež zmag mačke.
- Brskalnik z `?offline=1`: vsaka nova igra solo, v sobi s 4 okni in s TV-jem; 375×812, 812×375, 1280×720; konzola brez napak.
- Uporabniku napiši, kako vsako od treh takoj preizkusi, in ga vprašaj, katera je najslabša.
