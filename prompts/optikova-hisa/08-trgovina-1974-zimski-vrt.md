# Optikova hiša 08 — sobi 9 in 10: Trgovina 1974 in Zimski vrt

> **Stanje:** ✅ izvedeno 22. 12. 2026, commit `4c431ba`. Odstopanja in meritve: dnevnik v [`NACRT.md`](NACRT.md). ⚠️ Ta datoteka vsebuje **rešitve ugank**. Kdor želi sobi igrati brez predznanja, naj je ne bere.
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/optikova-hisa/NACRT.md in v celoti izvedi prompts/optikova-hisa/08-trgovina-1974-zimski-vrt.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** in dnevnik faz 06–07, nato `rooms/trgovina.js`, `rooms/tablica.js` in `view/rooms/trgovina.js`: soba 9 je ista trgovina.

## Cilj

Igralec je v letu 1974. Rumena leča zdaj kaže **prihodnost**. V prvi sobi pripravi ključavnice, ki jih je sam odprl v 1. sobi, v drugi pa njegovo dejanje spremeni sedanjost.

## 1. Sobe v letu 1974 (splošno)

- Soba dobi `era: 1974`. Leča ostane `preteklost` (shranjeno stanje, delitev, `uses`), samo njeno **ime in razlaga** sta »Prihodnost«. Ikona in barva ostaneta; ob vstopu v 9. sobo se peščena ura enkrat obrne in izpiše »Steklo je isto. Čas je drug.«
- V `view/stage.js` je danes svet očesa, toplote, UV in rentgena vedno sedanjost. Pri `era: 1974` te štiri kažejo predmete leta 1974, rumena pa sedanje. Naredi to na enem mestu (kateri `era` velja za kateri pogled), ne v vsaki sobi posebej; isto velja za luči in senčilnik
  (zdaj je »stara fotografija« običajni pogled brez okvirja in prask, prihodnost pa hladna in prašna).
- **Posledice:** kar je v prihodnosti odvisno od dejanja, je odvisno od **rešenih ugank in predmetov v stanju** (`refresh(state)`), zato motor ne potrebuje nove vrste stanja. Ob rešeni uganki rumena leča za hip utripne, da igralec ve, kje pogledati.

## 2. Soba 9: Trgovina 1974 (`trgovina74`)

`vary(seed)` uporabi **iste podatke kot 1. soba**: `trgovina.vary(seed)`; seme kampanje je enako kot v `rooms/trgovina.js` (beri ga od tam, ne prepisuj). Razpored je `layout` iz 1. sobe. `pairs`: preteklost + toplota.

| Uganka | Odprta | Leče | Ključavnica | Da |
|---|---|---|---|---|
| `zapahi` | od začetka | preteklost + rentgen | `switches`: 12, `pick: 3` (220) | prostor za vijolično steklo |
| `geslo` | od začetka | preteklost + UV | `wheels`: 4 × 10 (10.000) | kljuka je v predalu |
| `sledi` | po obeh | toplota + preteklost, **par** | `order`: 4 od 9 (3.024) | izhod |

- **`zapahi`:** omara je nova, zadaj ima 12 zatičev. Rumena leča pokaže, kateri trije predalčki bodo čez petdeset let izvlečeni; rentgen, kateri zatič drži kateri predalček (žice se križajo). Nastavi te tri zatiče. Brez ene od leč ostane 220 možnosti.
- **`geslo`:** ključavnica v predalu pulta še nima gesla, nastavi ga igralec. Prihodnost pokaže, katera vrstica tablice velja, UV pa Vidov osnutek vrstnega reda črk. Brez rumene leče 5, brez UV 24 možnosti. Geslo je **isto kot v 1. sobi**: kdor si ga je zapomnil, ga lahko vpiše takoj. To je namerno.
- **`sledi` (samo tu, »aha« celega poglavja):** toplota zase pokaže današnje sledi, rumena zase prihodnjo sobo; **zloženi** pokažeta toplo v prihodnosti: štiri predmete z različno stopnjo. Dotakni se jih v istem vrstnem redu, od najhladnejšega.
  Ob vsakem dotiku na predmetu ostane igralčev odtis. Besedila, da so bile sledi iz 1. sobe njegove, **ni**; pove ga prizor: v prihodnosti nekdo vstopi, vzame rdeče steklo s pulta in se ozre.
- Rdeče steklo mora pred odhodom ostati na pultu. To je del `sledi`, igralec pa odslej toploto uporablja prek rezervnega stekla iz omare (v motorju se nič ne spremeni, pojasni ga listek).

## 3. Soba 10: Zimski vrt (`vrt`)

Steklena streha, grede, sončna ura, zaprta loputa v tleh. `pairs`: toplota + rentgen.

| Uganka | Odprta | Leče | Ključavnica | Da |
|---|---|---|---|---|
| `soncna` | od začetka | preteklost + UV | `wheels`: 2 × 12 (144) | semena |
| `cvetovi` | od začetka | UV + toplota | `order`: 4 od 8 (1.680) | zalivalka |
| `grede` | po obeh | toplota + rentgen | `place`: 3 na 7 (210) | izhod |

- **`soncna`:** rumena leča pokaže na kamnu obledelo sled kazalca (ura), UV znak meseca ob robu; znake mesecev razloži koledar na steni. Brez ene od leč 12 možnosti.
- **`cvetovi`:** cvetovi imajo v UV obroče, ki jih vidijo čebele (1–8, vsi različni). Nekateri so topli, kar v naravi res obstaja; oboje razloži listek ob čebeljem hotelu. Pritisni štiri tople od najmanj do največ obročev. Brez toplote 70, brez UV 24 možnosti.
- **`grede` (samo tu):** tri semena (lipa, bršljan, vrba), na vrečkah je narisano, koliko toplote in koliko globine rabi vsako (1–3). Toplota pokaže stopnjo tople cevi pod gredo, rentgen globino zemlje. Vsako seme ima natanko eno pravo gredo, vsaj dve gredi pa ustrezata le po eni lastnosti.
  `vary` zagotovi vsaj 2 možnosti brez vsake od leč.
- **Posledice v prihodnosti:** po `soncna` je na kamnu nova sled; po `cvetovi` raste ob steni cvetoča vzpenjalka; po `grede` je lipa dvignila loputo, bršljan je lestev, vrba senca. Izhod je zato v prihodnosti: igralec pogleda skozi rumeno lečo in stopi v loputo.
  Pred rešitvijo rumena leča pri gredah ne pove, ali je razpored pravilen (pravilo 5).
- **Zgodba:** pod lipo je v prihodnosti klopca z dvema vrezanima črkama: Vidova in ena, ki jo igralec pozna z merila v 3. sobi.

## Skupno
- Na začetnem zaslonu se po 2. poglavju pod hišo ali ob njej odpre **ista hiša leta 1974** s štirimi sobami; sobi 11 in 12 sta »v pripravi«.
- V družbi velja `era` za vse; preimenovana leča je povsod »Prihodnost« (izbirnik, obvestila, predlog menjave).
- Dopolni razdelek »Kako dodaš sobo« z `era` in posledicami.

## Ne spada sem
Observatorij in zadnja soba (09), drobci in peta leča (10), premešane sobe (11), nagrade huba (12), AI grafika.

## Kenney asseti
Zatiči, zemlja in loputa: Impact Sounds (zip je že v `D:/Git/Brainstorm/kenney/`). Nature Kit (tudi že prenesen) je **neobvezen**: rastline narišemo sami, ker rabi vsaka podobo za pet pogledov in tri stopnje rasti.

## Preverjanje
- Testi: obe sobi z 200 semeni; podatki 9. sobe so za vsako seme enaki 1. sobi; geslo je enako; noben namig v sobi 1974 ne pokaže prihodnosti skozi napačno lečo.
- Sobe 1–8 so po posegu v `stage.js` slikovno enake: posnetki vseh petih pogledov ene sobe pred spremembo in po njej.
- `node tools/optikova-hisa-delitev.mjs`: nihče brez dela. Soba 9 v družbi z 2 igralcema (par iz dveh naprav pri `sledi`).
- Obe sobi samo iz zaslonskih slik (dotik 375×812, miška 1280×800), z osvežitvijo med ugankama (posledice ostanejo); »Manj gibanja«; konzola brez napak.
- Uporabniku daj povezavo brez opisa ugank.
