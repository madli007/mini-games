# Prompt za AI agenta: Alu obramba — svetovi 3–5, šef, nadgradnje strojev, Preživetje, mini-igre in uganke (2. del)

> **Stanje:** ✅ narejeno (`db189d6`, 16. 12. 2026) — 2/4 (sledita 83 co-op in versus, 84 urejevalnik in trgovina); meritve in »Ni bilo preverjeno« v `PROGRESS.md`

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/82-alu-obramba-svetovi.md in ga v celoti izvedi.«**
>
> Ozadje: točka 58 v `PREDLOGI-IGER.md`, 1. del (prompt 81) je naredil jedro, 13 strojev, 11 rjavcev, svetova 1–2,
> prosto igro in dnevni izziv. Ta del igro naredi **celo**: konec kampanje, nadgradnje in načini za ponovno igranje.
> Enako kot v 1. delu: mehanike žanra so proste, **imena, liki, nivoji, grafika in besedila so naši**.

---

## Najprej
- Preberi `games/alu-obramba/README.md`, sekcijo igre v `PROGRESS.md` in spodnji razdelek »Spoznanja iz 1. dela«.
- Kar je 1. del pustil nedokončano (»Ni bilo preverjeno«, manjkajoče), naredi **prvo**.
- Ne lomi shranjenega napredka iz 1. dela: shranjen zapis dobi `version`, nova polja z privzetimi vrednostmi (test).

## Kampanja: svetovi 3–5 (po 10 nivojev, vsak s posebnim nivojem 5 in zaključnim 10)

### Svet 3 — Hladilni kanal
- Srednji dve vrsti sta **kanal s hladilno vodo**. Tam lahko gradiš samo na **plavajoči paleti** (nov stroj, 25, podloga:
  stroj stoji na njej, rjavci najprej uničijo stroj, nato paleto). Dnevna hala, ingoti padajo.
- Novi stroji: **Plavajoča paleta**, **Vodna črpalka** (v kanalu: potegne prvega rjavca pod vodo, enkratno),
  **Trojna stiskalnica** (strelja v svojo in sosednji vrsti), **Hladilni stolp** (zamrzne vse rjavce na zaslonu za 4 s,
  enkraten), **Odsesovalnik** (odpihne vse leteče rjavce z zaslona, enkraten).
- Novi rjavci: **Plavalec** (v kanalu, pod vodo ga strel ne zadene, dokler se ne pokaže), **Potapljač z masko**
  (zaobide prvi stroj pod vodo), **Leteča vreča smeti** (leti nad stroji, ustavi jo le odsesovalnik ali stroj, ki
  strelja navzgor), **Rjasti valjar** (zmečka stroje pred sabo, pusti sled rje, na kateri se 30 s ne da graditi).

### Svet 4 — Dimna hala (nočna izmena)
- Ponoči, brez ingotov s stropa, **dim** pokrije desne stolpce (vidiš le obrise; strelja se normalno). Dim se premika
  z valom in ga razkrije reflektor ali odpihne odsesovalnik za nekaj sekund.
- Novi stroji: **Reflektor** (razkrije dim v polmeru 1, malo HP), **Iskrilnik** (strele odbijajo na sosednjega rjavca),
  **Bodičasti brusni valj** (nadgradnja brusnega traku: prebode kolesa, uniči valjar).
- Novi rjavci: **Skrivač v dimu** (neviden, dokler ni blizu), **Rjavec z balonom** (preleti stroje, dokler mu kaj ne
  poči balona), **Delovodja korozije s piščalko** (ob vstopu in nato vsakih
  ~15 s pokliče 3 male rjavce v sosednje vrste; prednostna tarča).

### Svet 5 — Streha hale
- Streha je **poševna**: ravni streli zadenejo prvi greben, zato delujejo le **metalci** (strel po loku). Graditi se
  da samo na **nosilcih** (podloga, 25), ingoti padajo.
- Novi stroji: **Mostni žerjav** (meče kos pločevine po loku, zadane ščite od zgoraj), **Livarska zajemalka** (meče
  staljen aluminij po loku, škoda na območju 1 polja), **Kovičar** (meče kovice, ki za kratek čas ustavijo rjavca),
  **Nosilec** (podloga), **Strelovod** (zaščiti stroje na 3×3 pred strelami šefa).
- Novi rjavci: **Rjavec z dežnikom** (blokira lobe na sosednjih poljih), **Plezalec po žlebu**, **Rjasti skakač
  na vzmeti** (preskoči stroje, ustavi ga visoka paleta).
- **Šef: Rjasti kolos** (naš lik: ogromen zarjavel robot iz starih strojnih delov, ki ga upravlja Mojster Oksid —
  nasprotnik Mojstra Jožeta). Zaseda zadnje 3 stolpce vseh vrst. Faze: pošilja rjavce, meče sode z rjo (uniči stroj),
  bruha kislinsko kroglo, ki se kotali po vrsti (ugasne jo hladilni stolp), ima stopnjo »preobremenjen« (odprt
  za 5 s, dvojna škoda). Ima HP vrstico na vrhu. Konec kampanje: kratka zgodba (diapozitivi z ilustracijami ali
  risbo iz kode), napis mojstra, odjavna špica (ustvarjalci: »ti in prijatelji« + viri iz `CREDITS.md`).
- **Druga kampanja (»Nadurno delo«):** po koncu se odklene ponovni prehod vseh 50 nivojev z višjo težavnostjo in
  izbiro **nekaterih** strojev namesto daljših nivojev; vijaki ×1,5. Zvezdice se štejejo ločeno.

## Nadgradnje strojev (v skladišču za vijake)
- **Nadgrajeni stroji** se postavijo **na obstoječi stroj** (kot višja stopnja): Štirikratna stiskalnica (na dvojno),
  Velika elektrolizna celica (na celico, ×2 proizvodnja), Ojačan blok (popravi in poveča HP bloka), Krožni ventilator
  (na hladilni ventilator, strelja v 4 smeri), Ekstruder (na stiskalnico: prebojni strel skozi vso vrsto), Avtomatski
  kalup (se sam ponovno napolni po 30 s). Vsak ima svojo kartico v izbiri (zasede režo), visoko ceno in dolgo ohlajanje.
- **Trajne izboljšave** (malo, da ne pokvari ravnotežja; v dnevnem izzivu in versusu ne veljajo): +25 začetnih ingotov,
  hitrejše pobiranje, dodatna reža do 10, drugačne kartice (samo videz).
- Vse cene in učinki v `balance.js`, simulacija ekonomije v testih: koliko nivojev do vseh nadgradenj (cilj: ~kampanja
  + Nadurno delo, brez grindanja).

## Načini za ponovno igranje (meni »Izzivi«)
- **Preživetje:** neskončni valovi, vsakih 5 valov premor, v katerem ponovno izbereš stroje (postavljeni ostanejo).
  Teren po izbiri (Livarna, Kanal, Dimna hala, Streha). Težavnost narašča po krivulji v `balance.js`. Lestvica:
  največ preživetih valov (ločeno po terenu, seed = teren). Shranjevanje med premori (nadaljuj kasneje, online).
- **Mini-igre** (8, odklepajo se s kampanjo; vsaka 1–3 zvezdice):
  1. **Tekoči trak** — stroji prihajajo po traku, ingotov ni.
  2. **Velikanska pošiljka** — samo oksidni velikani, a veliko termita.
  3. **Hitra izmena** — vse ×2,5, valovi brez premora.
  4. **Izpad elektrike** — tema, mreža se osvetli le ob blisku vsakih nekaj sekund.
  5. **Kegljanje s koluti** — kotališ aluminijaste kolute po vrstah, ki se odbijajo od rjavcev (lastna mini fizika).
  6. **Lov na ingote** — ingoti padajo hitro in na naključna mesta, rjavci jih kradejo.
  7. **Popravilo linije** — začneš s poškodovanimi stroji in omejenim številom popravil.
  8. **Zadnja izmena** — pred začetkom imaš veliko ingotov in postaviš vse, med igro ne dobiš ničesar.
- **Uganke:**
  - **Razbij zaboje** — mreža zabojev s skritimi stroji in rjavci; razbiješ zaboj, dobljeni stroj takoj postaviš.
    Ročno narejenih 9 ugank + neskončni način z generatorjem (preverjeno rešljiv).
  - **Obrnjena izmena** — **ti si korozija**: proti postavljenim strojem pošiljaš rjavce za »rjo« (vir energije), cilj je
    doseči levi rob v vsaki vrsti. 9 ugank + neskončni način. Pošiljanje rjavcev pripravi tako, da ga 3. del uporabi za
    versus (isti ukaz `poslji(vrsta, rjavec)`).
- **Dnevni izziv** dobi dnevni **modifikator** (npr. »samo metalci«, »dim«, »dvojni ingoti«, »velikan ob vsakem
  velikem valu«), ki ga pokaže pred začetkom. Ostaja prvi poskus za lestvico.

## Priročnik, dosežki, hub
- Priročnik dopolni z vsemi novimi stroji, rjavci in šefom; zavihek **Statistika** (uničeni rjavci po vrsti,
  najljubši stroj, najdaljše preživetje).
- **Dosežki (vsaj 10 novih):** `kanal`, `dimna-hala`, `streha`, `kolos` (premagaj Rjastega kolosa), `nadurno` (končaj
  Nadurno delo), `prezivetje-20` / `prezivetje-50` (valov), `mini-vse` (vse mini-igre), `uganke-vse`, `obrnjena`
  (vse uganke Obrnjene izmene), `nadgradnja` (postavi vse nadgrajene stroje), `brez-strela` (zmagaj nivo samo s
  talnimi in enkratnimi stroji).
- XP in `hub.reportGame` za vsak način (Preživetje: score = valovi). Naloge: »Preživi 10 valov v Preživetju«,
  »Odigraj mini-igro Alu obrambe«.

## Grafika in zvok
- Rezervna grafika iz kode za vse nove stroje, rjavce, šefa in terene (voda z valovanjem, dim kot plasti
  polprosojnih oblakov, streha s strešniki in naklonom). AI slike (Codex) za nove enote in hale v obstoječih podmapah
  `art/enote` in `art/hale` + šef (večja slika, lahko svoja podmapa `art/sef`), diapozitivi konca (`art/zgodba`, 16:9).
  Isti skupni slog kot v 1. delu. Codex: skupine 6–8, pregled, stanje v `art/STATUS.md`.
- **Kenney (CC0):** isti zipi kot v 1. delu (Impact Sounds, Interface Sounds, Music Jingles) — novi zvoki za vodo,
  dim, šefa. Neobvezno **Particle Pack** (če ga je uporabnik prenesel). Brez novih nujnih paketov.
- Glasba: vsaka hala svoj motiv iz iste WebAudio zanke (drug ritem in tembri), šef svoj.

## Testi
- Vse nove mehanike (podloge, voda, dim, lobi in streha, valjar in sled, balon, dežnik, šef po fazah, nadgradnja
  na obstoječ stroj, mini-igre, uganke rešljive, Obrnjena izmena).
- Avtopilot zmaga vse nivoje kampanje in Nadurnega dela (z odklenjenimi stroji), doseže ≥ 15 valov v Preživetju na
  vsakem terenu; generator ugank vrne rešljive uganke na 200 seedih.
- Migracija shranjenega napredka iz 1. dela.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija igre: načrt s kljukicami, dnevnik, »Ni bilo preverjeno«).

- Preberi `CLAUDE.md`, `shared/README.md`, `games/alu-obramba/README.md`.
- Pravila repoja veljajo v celoti: brez build koraka, relativne poti, slovenščina, `hub.reportGame` po vsaki igri,
  napredek online (`shared/progress.js`), offline način, rezervna grafika.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni (tudi vsi obstoječi testi).
4. Ročno: po en nivo vsakega novega sveta, šef do konca (`?debug=1` za hitrejši dostop), Preživetje 10 valov,
   2 mini-igri, 2 uganki (tudi Obrnjena izmena), nadgradnja stroja, napredek iz 1. dela se pravilno naloži, `?offline=1`.
5. Izgled na **telefonu (375×812 portret in ležeče)** in **namizju**: posnetki zaslonov, preglej in popravi.
   FPS pri šefu in polnem zaslonu dima.
6. Posodobi `PROGRESS.md`, `games/alu-obramba/README.md`, `games.json` (opis, naloge), `CREDITS.md` in **stanje prompta**:
   vrstica na vrhu → ✅ s commitom, vrstica v `prompts/README.md` in seznam »Kaj lahko poženem zdaj«, oznaka pri točki 58
   v `PREDLOGI-IGER.md`.
7. **Commit** na `main` z opisnim sporočilom. Ne pushaj.
8. V `prompts/83-alu-obramba-dvoboj.md` in `84-alu-obramba-urejevalnik.md` dopiši **»Spoznanja iz 2. dela«**
   (ukaz za pošiljanje rjavcev, format ugank, kaj ni bilo narejeno).

V končnem odgovoru kratko povzemi: kaj je narejeno, kaj ni bilo preverjeno, katere AI slike manjkajo.

---

## Spoznanja iz 1. dela
**Stanje:** 1. del je narejen (`475a09e`, 15. 12. 2026). Podrobnosti: `games/alu-obramba/README.md`, sekcija v `PROGRESS.md`.

- **Simulacija** (`sim.js`, 30 Hz, brez DOM-a): `createState(level, { seed, cards, allowed, slots, helper })`, `step(st, ukazi)`,
  `hashState(st)`, `progressOf(st)`; pomožne `addUnit`, `addEnemy`, `addDrop`, `canPlaceAt`, `cardBlocked`. Stanje je čist JSON
  (kopija sredi igre teče enako, test). `st.events` velja le za zadnji korak, zato ga preberi po **vsakem** `step`.
- **Ukazi:** `{t:'izberi',u:[…]}`, `{t:'postavi',u,r,c}` (trak: `i` namesto `u`), `{t:'odstrani',r,c}`, `{t:'poberi',id|ids}`; `r` 0–4, `c` 0–8.
- **Nivoji:** `levels/sN-NN.json` + `levels/index.json`; `validateLevel`, `normalizeLevel`, `loadIndex` v `level.js`. V JSON vrstice in
  stolpci štejejo od 1, v simulaciji od 0. Valovi: `{ t, e: ["celada*2:3"], big, pool, pts }`.
- **Mreža je zdaj fiksna 5 × 9** (`B.rows`, `B.cols`, `ROWS/COLS` v `render/view.js`, regex vrstice 1–5 v `waves.js`, `world` 1–2 v `validateLevel`).
- **Avtopilot** (`createAutopilot()` → `ap(st)` vrne ukaze; `chooseLoadout`): kampanja 20/20, dnevni 195–196/200 (97,5–98 %). Orodje
  `tools/alu-obramba-tune.mjs`; kontrola nivojev in 200 dnevnih traja ~5 s.
- **Zmogljivost:** polna mreža in 40 rjavcev 0,6–0,8 ms na sličico (namizje in telefon @3x), s ×6 upočasnjenim procesorjem 3,1 ms.
- **Napredek:** `progress.js` (`VERSION = 1`, polje `v`; `sanitize` briše neznana polja, zato jih dodaj tja **in** v `mergeProgress`). Vijaki
  se ne hranijo, ampak računajo (`earned − spent`); nadgradnje strojev dodaj v `buy` / `spent`.
- **Uglašeno:** celica da ingot na 18 s, čakanje med valovi skrajša `B.wave.early` 7 s, škarje počivajo 40 s. Najtežja nivoja sta 1-10 in 2-10 (robot in avtopilot: 1 zvezdica, viličar je zapeljal).
- **Slike:** `art/opisi.js` + `art/enote|hale/art.config.js`; nov stroj ali rjavec = opis tja in klasična slika v `render/machines.js` /
  `render/rusters.js`. `art.js` sam poravna slike na tla (`visibleBox`). Codex: 30 slik z naslovno, brez popravkov.

**Najprej v tem delu (1. del ni naredil ali preveril):**
1. Igranje na pravem telefonu (dotik, zvok, baterija) in s pravo prijavo (napredek med dvema napravama v Supabaseu).
2. Težavnost z ljudmi: uglašena je z avtopilotom in samodejnim igralcem, ne s pravimi igralci. Po potrebi popravi 1-9, 1-10, 2-9, 2-10.
3. Adventni koledar: Alu obramba je dobila okence 18 (prej kratka proga Hrčkove krogle).
