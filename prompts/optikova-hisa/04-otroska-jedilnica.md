# Optikova hiša 04 — sobi 3 in 4: Otroška soba in Jedilnica

> **Stanje:** ✅ izvedeno 22. 12. 2026, commit `COMMIT04` (odstopanja in meritve: dnevnik v `NACRT.md`). ⚠️ Ta datoteka vsebuje **rešitve ugank**. Kdor želi sobi igrati brez predznanja, naj je ne bere.
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/optikova-hisa/NACRT.md in v celoti izvedi prompts/optikova-hisa/04-otroska-jedilnica.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)**, posebej dnevnik faze 03 in uporabnikove opombe po igranju sob 1 in 2. Kar je tam motilo, tu upoštevaj
že pri postavitvi in namigih.

## Cilj

Poglavje 1 je celo: štiri sobe, zadnja večja, z zaključkom, ki odpre vprašanje za klet.

## Soba 3: Otroška soba (`otroska`, še preteklost)

Rumeno steklo prinese igralec iz 2. sobe. Prvi pogled skozenj mora biti presenečenje: prazna, zaprašena soba je leta 1974 polna in obljudena.

| Uganka | Odprta | Leče | Ključavnica | Namigi | Da |
|---|---|---|---|---|---|
| `igrace` | od začetka | preteklost + rentgen | `place`: 5 zavitih škatel na 8 mest (6.720) | spodaj | lokomotiva |
| `merilo` | od začetka | preteklost + UV | `wheels`: 3 × 10 (1.000) | ob merilu na podboju stojijo leta 1974 trije otroci, vsak s svojim predmetom (kapa, pentlja, žoga); UV ob kolescih nariše, čigava višina gre kam | ključ za navijanje |
| `vlakec` | po obeh | preteklost + toplota | `order`: 4 od 6 postaj (360) | table na postajah so danes prazne, leta 1974 je na vsaki slika tovora; vozni red na steni našteva tovore po vrsti; topli so štirje, ki veljajo | izhod |

- **`igrace` (samo tu):** igrače so danes zavite v enake škatle. Rentgen pokaže, kaj je v kateri, preteklost pa, kje je katera stala. Brez rentgena
  ostane 120 možnosti. Tri mesta ostanejo prazna.
- `vlakec`: vozni red je viden s prostim očesom. Ob pravem vrstnem redu vlak odpelje krog in odrine vrata; to je nagrada, zato naj bo vredna ogleda.
- **Zgodba:** ena od treh otroških podob je mali Vid. V sedanjosti je na podboju še ena, sveža oznaka v višini odraslega.

## Soba 4: Jedilnica (`jedilnica`, vse štiri, velika)

| Uganka | Odprta | Leče | Ključavnica | Namigi | Da |
|---|---|---|---|---|---|
| `miza` | od začetka | preteklost + UV + toplota | `place`: 6 obročkov na 6 krožnikov, dva ostaneta prazna | spodaj | plošča z živalmi za sef |
| `ura` | od začetka | rentgen + preteklost | `wheels`: 1 × 144 | ura iz prototipa (tri mesta, žica) | odkrije sef |
| `sef` | po obeh | vse štiri | `order`: 4 od 9 (3.024) | sef iz prototipa; zvonec se oglasi šele po celi šifri | ročica dvigala |

- **`miza` (samo tu):** leta 1974 za mizo sedi šest ljudi, vsak s prepoznavnim predmetom. UV pokaže monograme na obročkih in ob portretih na steni, kjer
  ima vsak portret svoj predmet. Tako veš, čigav obroček gre kam. Dva stola sta danes topla: »Kdor je vstal, ne je več« (listek na mizi), zato njuna
  krožnika ostaneta prazna. Brez katerekoli od treh leč ostane več rešitev; reševalnik naj to pokaže s številkami, zapiši jih v dnevnik.
- `ura` in `sef` nista kopiji: podatke in postavitev prilagodi jedilnici (druge risbe na slikah, ročica je že na uri). Pravila ostanejo.
- `sef` rabi vse štiri leče, zato je to v co-opu trenutek, ko sodelujejo vsi.
- Izhod je jedilno dvigalo v klet. **Zaključek poglavja:** prizor do 20 s, preskočljiv: v dvigalu so topli odtisi dlani, natanko tam, kamor igralec
  položi svoji. Nič ni razloženo.

## Skupno

- Soba 4 je večja (do 1,5-kratna površina), a na telefonu mora vsak pomembni predmet ostati dosegljiv z enim dotikom iz pogleda na celo sobo.
- Ljudje v preteklosti so **obrisi, ujeti sredi giba**, brez obrazov; razpoznavni so po predmetu in drži. Risbe naj bodo v `view/kit.js`, ker jih rabijo poglavja 2 in 3.
- Uganke, ki se v poglavju 1 podobajo (toplota izbere, druga leča uredi): preglej vseh 12 skupaj. Če sta v sosednjih sobah dve občutno enaki, eni
  spremeni predstavitev ali ključavnico in to zapiši.
- Preveri namige 1 za vse uganke: povedo, **kam** pogledati, in ne imenujejo leče, če jih je mogoče poiskati brez tega.

## Ne spada sem
Co-op (05), klet in dve leči hkrati (06), drobci (08), nagrade huba (10), AI grafika.

## Kenney asseti
Zvoki vlakca, krožnikov in dvigala iz Impact Sounds ali Interface Sounds; kratka melodija ob koncu poglavja iz Music Jingles. 3D modeli: ne (glej fazo 03).

## Preverjanje
- Testi zajamejo obe sobi. Pri `igrace` in `miza` (veliko možnosti) izmeri čas reševalnika; celoten test igre do 5 s.
- Obe sobi reši samo iz zaslonskih slik (z dotikom pri 375×812, z miško pri 1280×800). Nato celo poglavje na praznem profilu: 1 → 4, zvezdice, prerez hiše, »Nadaljuj«.
- Prvi pogled v preteklost, vlakec in dvigalo še z `prefers-reduced-motion`. Pomnilnik po petih menjavah sob ne raste.
- Sličice na sekundo v sobi 4 s telefonsko upočasnitvijo; konzola brez napak.
- Uporabniku daj povezavo brez opisa ugank.
