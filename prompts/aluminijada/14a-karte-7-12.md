# Aluminijada 14a — pripravljene karte 7–12

> **Stanje:** ✅ narejeno (`d8e6a4e`), zgrešeni cilji in meritve so v dnevniku načrta. AI ozadji Šibenik in Pohorje čakata na uporabnikovo potrditev, ostala štiri se naročijo po njej; do takrat igra kaže rezervo iz kode. Predpogoja: [11](11-karte.md) ✅ (`4f5b442`, `c28696f`) in [13](13-kampanja-3-5.md) ✅ (`32cb8d0`).
>
> Uporaba: v novi seji (delovna mapa je koren repoja) napiši
> **»Preberi prompts/aluminijada/NACRT.md in v celoti izvedi prompts/aluminijada/14a-karte-7-12.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Snovi terena«, odločitve, dnevnik faz 11 in 13), `CLAUDE.md` (»Grafika z AI«) in zemljevid modulov v `games/aluminijada/README.md`. Nato `data/kampanja/mesta.js`, `data/kampanja/karte.js`, `data/maps/index.js`,
`engine/ozemlja.js` (`preveri`), `engine/misija.js` (`postaviMisijo`), `view/prostori.js`, `view/ozadja.js`, `view/okolje.js`, `play/karta.js` in `tests/aluminijada-karte.js`. Zgled za obliko in meritve je [`11-karte.md`](11-karte.md).
Ne izvajaj hkrati s fazo 14b ali 15 v isti mapi: vse spreminjajo `VERSION`.

## Cilj

Še šest prizorišč v izbirniku, skupaj dvanajst: **Sevojno, Šibenik, New York, Razvoj, Menza, Pohorje**. Vsako ima eno posebnost in svoje ozadje. Tovarna s tablo Impola izgine iz ozadja Šibenika in New Yorka, tudi v misijah.

**Igra je v živo, kampanja tudi.** Predlagani commiti: (1) tri mesta v izbirniku z rezervnimi ozadji, (2) Razvoj in Menza, (3) Pohorje, (4) slike po potrditvi. Karta pride v izbirnik šele, ko prestane `preveri` in simulator.

## Obseg

### 1. Tri mesta: kampanja se ne sme premakniti

Karte `k:sevojno`, `k:sibenik` in `k:newyork` uporabljajo misije 3-1, 3-2, 3-4, 3-5 in 3-6. Oznaka karte je v stanju (`s.map`) in zato v odtisu posnetih rešitev; oblika karte odloča, ali rešitev še drži.

- **Zapisi `k:` ostanejo z isto oznako, isto obliko (`oblike`), gladino in trakovi.** Prizorišče je nov zapis v `data/maps/{sevojno,sibenik,newyork}.js`, ki razširi zapis iz `mesta.js`: `{ ...mesto, id: 'sevojno', … }`.
- Če simulator zahteva drugačno obliko, jo spremeni **samo v prizorišču**, v `mesta.js` ne. Test primerja masko vsake karte `k:` z njenim odtisom izpred te faze.
- Videz (`prostor`, `izgled`, `tla`) ni v stanju, zato ga smeš popraviti na skupnem zapisu, da ga dobijo tudi misije. Novo ozadje dobi tudi **`k:burja`** (misija 3-3 v Šibeniku), ki svojega nima.
- `jeKarta('k:…')` ostane `false`: karte misij ne pridejo v izbirnik ali sobo.
- V `mesta.js` ima Sevojno 15, Šibenik 22 in New York 17 mest; dovoljeno število za `preveri` preberi iz testa za karte 1–6.

### 2. Šest kart

Višina sveta je 720. Mere so izhodišče: najprej oblika, nato simulator in ogled.

| id | Ime | Vel. | Ekipe | Mest | Posebnost | Osnova |
|---|---|---|---|---|---|---|
| `sevojno` | Sevojno (Seval) | M | 2–6 | vsaj 15 | trakovi: srednji pelje čez jašek med halama | `mesta.js` |
| `sibenik` | Šibenik (TLM) | M | 2–6 | vsaj 18 | morje na obeh straneh dolgega pomola | `mesta.js` |
| `newyork` | New York | M | 2–6 | vsaj 16 | globoke ulice med strehami, vodni stolpi | `mesta.js` |
| `razvoj` | Razvoj, preskusni poligon | M | 2–6 | 16 | **jeklene celice**: strel moraš odbiti ali najti odprtino | nova |
| `menza` | Menza | S | 2–4 | 12 | **tri malice čakajo na pultih** že ob začetku | nova |
| `pohorje` | Pohorje | L | 4–10 | 26 | **led in sneg**: strma smučišča, po katerih drsiš | nova |

- **Razvoj:** pet preskusnih celic s stenami iz jekla (debelina 12–16), vsaka z dvema odprtinama širine vsaj 60 na različnih straneh; med njimi zemeljski bloki in kovinske police. Rondela, Sodček in Hrošč so tu močnejši, Termit in Gorilnik po jeklu ne gresta.
  Dovoljen delež jekla je 25 % (`meje.jeklo`). Iz vsake celice se da oditi peš ali s skokom, brez kljuke. Imena ali naprave resničnih projektov se ne pojavijo.
- **Menza:** notranjost s stropom (`strop: 1`), mize in klopi iz kovine, dolg pult z vitrinami, zadaj kuhinja v višji etaži. Tla so tanka in spodaj je voda (klet s pomivalnico). Malice so navaden zaboj `v: 'malica'`.
  Karta dobi neobvezno polje `zacetni: [{ k: 'zaboj', v: 'malica', x, y }]`, ki ga `createGame` postavi z obstoječim `addItem`. **Naključja ne porabi**; na kartah brez polja se zaporedje in odtis ne spremenita. Zaboji med tekmo štejejo v isto mejo treh.
- **Pohorje:** trije vrhovi s smučiščem iz ledu (snov 4), gozdni robovi iz zemlje s snegom (`sneg: 1`), koča iz lesa (snov tla), jekleni stebri žičnice, na katere se pripne kljuka, med vrhovi globači z vodo. **Drevesa so samo v ozadju.** Na ledu ni začetnih mest (`dobroMesto` jih že zavrne).
  Pod vsakim smučiščem je ravnina, dolga vsaj 80, da drsenje ne pomeni samodejnega padca v vodo.
- Mesta: razmik vsaj 60, nobeno ob vodi, na ledu ali traku, nobena tretjina nima več kot polovice mest.
- **Brez novih mehanik.** Kar potrebuje novo vejo v `step`, ne spada sem.

### 3. Ozadja: rezerva iz kode, nato slike

- V `view/prostori.js` dodaj `sevojno`, `sibenik`, `newyork`, `razvoj`, `menza`, `pohorje`, vsako z daljno in srednjo plastjo. Šibenik, New York in Pohorje so **zunaj**: nebo, obrisi mesta, morje ali gozd, brez stene hale in brez table Impola. Igra mora biti objavljiva brez ene slike.
- Logotipi: v tujih mestih in na Pohorju jih ni; v Razvoju in Menzi je lahko majhna tabla iz obstoječe datoteke.
- **Slike** v obstoječi `art/ozadja/art.config.js` (1600×900, `webp`, do 260 KB, vseh 12 skupaj do 2,6 MB), isti skupni slog in ista prepoved napisov, ljudi in logotipov. Izkušnja faze 11: v opis dodaj *front elevation view, no signs or lettering, dark*, sicer slike zavrnemo.

  | Karta | Opis za prompt (izhodišče) |
  |---|---|
  | `sevojno` | aluminium rolling hall at dusk, warm brick and steel, long conveyor lines and strip coils in the distance |
  | `sibenik` | calm Adriatic harbour at late afternoon, pale stone houses on a hill, distant islands, small moored boats, cargo crane silhouettes |
  | `newyork` | generic big-city rooftops at sunset, layered anonymous towers, water tanks, haze; no recognisable landmarks or bridges |
  | `razvoj` | clean industrial research hall, tall test frames, glass-walled measuring rooms, cool white and teal light |
  | `menza` | large factory canteen, long rows of tables, hanging lamps, kitchen hoods and steam behind a serving counter, warm light |
  | `pohorje` | snowy rounded mountain ridge with dark spruce forest at blue hour, distant ski lift pylons, soft fog in the valley |

- Potek po `CLAUDE.md`: najprej **dve** (`sibenik`, `pohorje`), pokaži uporabniku v igri, nato ostale štiri. Commit slik šele po njegovi potrditvi. Brez porabe Codexa faza vseeno konča z rezervo.
- Berljivost: rob terena in kovinarji morajo izstopati; preveri svetlost (`SVETLOST` v `view/ozadja.js`), posebno pri snegu in svetlem nebu Šibenika.

### 4. Izbirnik, soba in TV
- `MAPS` in `PRIZORISCA` dobita šest vnosov **na koncu**; vrstni red obstoječih se ne spremeni. Izbirnik ima zdaj 15 ročnih kart: na 375×812 brez vodoravnega drsenja, predogledi naj se rišejo šele, ko so vidni, če odprtje menija traja opazno dlje kot prej.
- »Samodejno« še vedno izbere prizorišče v približno tretjini tekem, zdaj med vsemi primernimi. Ker se izbira iz istega semena spremeni, se `VERSION` poveča (zdaj 9).
- `kodaIz`, stare izbire in kode ozemelj delujejo naprej. Soba in TV novih sporočil ne potrebujeta.

## Ne spada sem
Urejevalnik in objava kart (14b), dnevni izziv (15), glasba (16), sprememba misij, nove številke orožij, nove snovi ali premične ovire.

## Kenney asseti
Kenney: ne, ker je teren narisan s senčilnikom, ozadja so iz kode ali Codexa, zvoki tal, trakov in vode pa so že v `sounds/`.

## Preverjanje

- **Kampanja najprej in na koncu:** `node tools/aluminijada-kampanja.mjs --resitve` mora potrditi vse posnete rešitve z istimi odtisi, brez `--posnemi`. Nato `--boji --n 100` za 3-1, 3-4 in 3-6: rezultat mora biti **enak** kot pred fazo (isto seme, ista karta, isti motor). Vsaka razlika pomeni, da si premaknil karto misije.
- **Testi** (`tests/aluminijada-karte.js`): vseh šest prestane `preveri`; 20 kovinarjev gre na vsako; 50 semen brez napake; zlati odtisi novih kart; odtisi devetih starih kart, naključnih ozemelj in kart `k:` nespremenjeni.
  `zacetni`: malice so na mestu, v posnetku, po Ctrl+Z in pri osvežitvi; karta brez polja da isti `rng`. Led: kovinar s hitrostjo na smučišču se ustavi pred vodo, če ne hodi.
- **Simulator** (Kovinar, privzete nastavitve, 60 tekem z 2 ekipama; Pohorje še 20 s 6 in 20 z 10 ekipami; dolgi teki v ozadju):

  | Karta | Krogi | Poteze brez škode | Izločitve z vodo |
  |---|---|---|---|
  | Sevojno | 8–14 | do 50 % | 30–60 % |
  | Šibenik | 8–14 | do 50 % | 40–65 % |
  | New York | 8–14 | do 50 % | 25–60 % |
  | Razvoj | 8–14 | do 55 % | do 40 % |
  | Menza | 7–13 | do 45 % | do 30 % |
  | Pohorje (6 ekip) | 7–13 | do 60 % | 25–55 % |

  Trajanje: M in S z 2–4 ekipami do 15 min, L z 10 ekipami do 20 min. Začetnik: 50 % znotraj 95-% intervala (v fazi 10 je bil v 3600 tekmah pri 54 %, zato majhno odstopanje zapiši, ne preganjaj). Nobeno orožje nad 30 % izločitev, v Menzi Kladivo do 35 %.
  Bot v Razvoju in Menzi ne obstane več kot dve potezi zapored v isti celici v več kot 2 % potez.
  Največ trije krogi popravkov na karto; kar potem še ni doseženo, zapiši kot zgrešen cilj.
- **Poglej jih:** ena slika s šestimi predogledi, nato vsaka karta v igri z rezervo in s sliko. Uporabnika vprašaj, katera mu ni všeč.
- **Brskalnik** (`?offline=1`): na vsaki karti nekaj potez z boti, Menza in Pohorje do podelitve; misije 3-1, 3-3, 3-4 in 3-6 z novim ozadjem; soba v 2 zavihkih z osvežitvijo gosta; TV 1280×720; 375×812 in 812×375; blokirane slike → rezerva;
  `prefers-reduced-motion`; konzola brez napak. Izris na »Srednja« do 10 % počasnejši kot na `m1`.
- Dokumenti po načrtu, tabela meritev v dnevnik, vir slik v `CREDITS.md`, zemljevid modulov, glavni `README.md`, vsi testi enkrat pred zadnjim commitom kode.

## Odločitve v tem promptu (uporabnik jih lahko spremeni)

1. Prizorišča mest so **ločeni zapisi**, karte misij se ne premaknejo.
2. **Menza** ima malice na začetku, **Razvoj** jeklo, **Pohorje** led: vse troje motor že zna.
3. New York je brez prepoznavnih znamenitosti, zato ozadje ne kaže resničnega kraja.
