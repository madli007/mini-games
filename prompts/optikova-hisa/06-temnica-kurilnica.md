# Optikova hiša 06 — sobi 5 in 6: Temnica in Kurilnica, dve leči hkrati

> **Stanje:** ✅ izvedeno 22. 12. 2026, commit `05c8285`. Odstopanja in meritve: dnevnik v [`NACRT.md`](NACRT.md). ⚠️ Ta datoteka vsebuje **rešitve ugank**. Kdor želi sobi igrati brez predznanja, naj je ne bere.
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/optikova-hisa/NACRT.md in v celoti izvedi prompts/optikova-hisa/06-temnica-kurilnica.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (pravila ugank, dnevnik faz 03–05, odločitev B) in `games/optikova-hisa/README.md` (»Kako dodaš sobo«, »Skupna igra«).

## Cilj

Igralec pride z dvigalom v klet. Najde držalo za dve stekli in prvič gleda skozi obe hkrati. Sobi 5 in 6 sta igralni solo in v družbi.

## 1. Dve leči hkrati (splošno, ne le za ti sobi)

- **Motor:** namig dobi neobvezno `pair: true`: viden je samo skozi **zloženi** leči iz `lenses` (natanko dve). `visible(room, s, lens)` sprejme tudi par; posamezna leča takega namiga ne pokaže.
  Soba našteje dovoljene pare v `pairs: [['uv', 'rentgen'], …]`; `checkRoom` preveri, da ima vsak `pair` namig svoj par in da je par iz leč sobe. Reševalnika ni treba spreminjati (`lenses` že zdaj pomeni »skupaj«).
- **Držalo:** predmet z `pair: true` (`dvojno`, Dvojno držalo) leži v 5. sobi. Dokler ni vzeto, se leči ne dasta zložiti; od 6. sobe naprej ga igralec prinese s seboj. Uganka s `pair` namigom ne sme biti odprta, preden je držalo dosegljivo.
- **Upravljanje:** ob vključeni leči dotik druge leče kot doslej **zamenja** lečo; **dolg pritisk** (ali Shift + številka) jo **zloži** čez prvo. V izbirniku je med zloženima lečama vidna spona, tretji dotik spone par razdruži.
  Prvič pokaže kratko razlago ob držalu. Par, ki ga soba nima v `pairs`, se vseeno zloži, a pokaže samo mešanico obeh pogledov.
- **Slika:** prizor se izriše dvakrat (vsaka leča v svoj render target), končni senčilnik ju zmeša; predmeti, vidni samo v paru, imajo svoj material. Za prehod med pari rabiš tretji target ali kratek preliv.
  Izris ostane **samo ob spremembi**. Izmeri sličice s telefonsko upočasnitvijo in pomnilnik po petih menjavah sob.
- **V družbi:** kadar igralca z lečama iz istega para gledata **isto mesto** in ima vsak svojo vključeno, zloženo sliko vidita **oba**. Sporočilo `kje` zato nosi še vključeno lečo; pri vsakem je izpis, čigava leča je zraven.
  Kdor ima obe leči sam, dela kot solo. `net/protocol.js` ostane sicer nespremenjen. `useful`/`share` naj `pair` namig štejeta za obe leči.

## 2. Soba 5: Temnica (`temnica`)

Rdeča varnostna luč, vrv s ščipalkami, tri kadi, povečevalnik, zazidana odprtina. Vse štiri leče; `pairs`: UV + rentgen, preteklost + toplota.

| Uganka | Odprta | Leče | Ključavnica | Da |
|---|---|---|---|---|
| `negativi` | od začetka (rabi `dvojno`) | UV + rentgen, **par** | `wheels`: 3 × 10 (1.000) | ročica |
| `kadi` | od začetka | toplota + UV | `wheels`: 3 × 10 (1.000) | fotografija stene |
| `opeke` | po obeh | preteklost + toplota, **par** | `switches`: 12, `pick: 4` (495) | izhod |

- **`negativi`:** v povečevalniku so trije stekleni negativi, na vsakem števka iz sedmih črtic. UV pokaže del prižganih črtic, rentgen ostale; šele zloženi leči dasta števko.
  Namiga posameznih leč: števka mora vsebovati vidne črtice; `pair` namig: črtice so natanko te. Izračun na 2.000 semenih: brez ene leče ostane najmanj 8 možnosti (sredina približno 100); `vary` semena z manj kot 8 zavrne.
- **`kadi`:** tri kadi (razvijalec, prekinjevalec, fiksir) in ob vsaki števčnik minut. Toplota pokaže temperaturo kadi s **številom črt** (1–6), UV pa na steni razpredelnico: vrstica = kad (risba posode), stolpec = število črt → minute.
  Vrednosti v razpredelnici so v isti vrstici različne in niso urejene po vrsti.
- **`opeke` (samo tu):** v steni je leta 1974 odprtina s šestimi opekami manj, danes je zazidana. Preteklost pokaže, katerih šest opek je novih, toplota sedem toplih (za steno teče cev); pritisni štiri, ki so **oboje**. Brez toplote 15, brez preteklosti 35 možnosti.
  Fotografija iz kadi pove le, da je treba pritisniti štiri opeke. V paru se presek pokaže kot svetel obris.
- **Zgodba:** na vrvi je ena sveža fotografija: igralčeva dlan v dvigalu. Posneta je bila 1974.

## 3. Soba 6: Kurilnica (`kurilnica`)

Kotel, cevi po steni, vrsta ročajev, tri plošče. Novost: **toplota se ohlaja**, zato pove tudi vrstni red. `pairs`: toplota + UV (pomoč pri `rocaji`, noben namig ni samo v paru).

| Uganka | Odprta | Leče | Ključavnica | Da |
|---|---|---|---|---|
| `rocaji` | od začetka | toplota + UV | `order`: 4 od 8 (1.680) | ključ kotla |
| `cevi` | od začetka | rentgen + preteklost | `wheels`: 4 × 4 (256) | segreta plošča |
| `pec` | po obeh | toplota + UV | `order`: 4 od 9 (3.024) | izhod |

- **`rocaji`:** šest ročajev je toplih, vsak drugače (stopnjo pokaže število obročev, ne le barva). UV na njih pokaže odtis prstov: na štirih je vrtinec, na dveh zanka. Pritisni ročaje z vrtincem od **najhladnejšega do najtoplejšega** (najtoplejši je bil zadnji).
  Brez UV 15, brez toplote 24 možnosti. Pravilo »kar je bilo prijeto prej, je že hladnejše« pove listek.
- **`cevi` (samo tu):** štirje razdelilniki na ceveh, vsak ima štiri izhode in ročico, ki jo obračaš po 90°. Ročica **ne kaže**, kam teče voda: to pokaže šele rentgen (kanal v razdelilniku je glede na ročico zamaknjen, pri vsakem drugače). Ob vsaki od treh plošč je tablica,
  kateri izhod mora biti odprt na katerem razdelilniku (gola oko); preteklost pokaže, katera plošča je bila priklopljena. Tablice se razlikujejo vsaj pri dveh razdelilnikih. Brez preteklosti 3, brez rentgena 256 možnosti. Ob rešitvi steče voda in plošča se segreje.
  (Prava napeljava, kjer bi vse tri poti šle skozi ista štiri kolena, geometrijsko ni mogoča; zato tablice.)
- **`pec`:** na segreti plošči toplota pokaže štiri znake, vsakega z drugačno stopnjo toplote; UV pokaže, kateri znak je na kateri od devetih tipk kotla. Vrstni red kot pri `rocaji`. Brez ene od leč 3.024 možnosti.
- **Zgodba:** odtisi z zanko so igralčevi. Igra tega ne pove; pokaže samo, da se njegova dlan ob dotiku kotla sveti z istim vzorcem.

## 4. Skupno

- **Prerez hiše** na začetnem zaslonu dobi klet s štirimi sobami; sobi 7 in 8 sta »v pripravi«. Prehod iz 4. v 5. sobo gre prek dvigala.
- Preveri, da `kadi` in `pec` nista občutno enaki ugankam iz poglavja 1 (»toplota izbere, druga leča uredi«); če sta, spremeni predstavitev in to zapiši.
- Drobcev pete leče še ne postavljaj (faza 10), v obeh sobah pa pusti eno prosto, dovolj veliko mesto zanj in ga vpiši v dnevnik.

## Ne spada sem
Vinska klet in Arhiv (07), poglavje 3 (08, 09), drobci (10), premešane sobe (11), nagrade huba (12), AI grafika.

## Kenney asseti
Voda, cevi in ventili: Impact Sounds; klik spone in povečevalnika: Interface Sounds (oba zipa sta že v `D:/Git/Brainstorm/kenney/`). 3D modeli: ne, ker vsak predmet rabi podobo za pet pogledov in pare.

## Preverjanje
- Testi zajamejo obe sobi (200 semen) in splošni del: `pair` namig se s posamezno lečo ne vidi, par brez držala ni mogoč, `checkRoom` zavrne napačne pare. Celoten test igre naj ostane do 8 s.
- `node tools/optikova-hisa-delitev.mjs`: nihče brez dela. V družbi z 2 in 3 igralci: par iz dveh naprav, eden med tem odide ali ugasne lečo.
- Obe sobi reši samo iz zaslonskih slik (dotik 375×812, miška 1280×800); zlaganje leč z dolgim pritiskom in s tipkovnico; »Manj gibanja«.
- Sobe 1–4 delujejo kot prej. Pomnilnik in sličice (zgoraj), konzola brez napak.
- Uporabniku daj povezavo brez opisa ugank.
