# Prompt za AI agenta: Arkana 6/6 — 2v2 ekipno, uganka dneva, 2. komplet, kozmetika v trgovini huba

> **Stanje:** ✅ narejeno 20. 12. 2026 (commit: glej `prompts/README.md`) — vsi štirje deli; slike kart 2. kompleta se dodajajo posebej
> (`node tools/art.mjs status arkana`), do takrat ima karta risbo SVG

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/77-arkana-2v2-komplet.md in ga v celoti izvedi.«**
>
> Ozadje: Arkana ima motor (72), zbirko in paketke (73), dvoboj 1v1 online s commit-reveal in sealed (75), morda tudi
> kampanjo (74) in tržnico (76). Preberi `PROGRESS.md` (sekcija »Arkana«) in `games/arkana/README.md`, da veš, kateri
> deli so narejeni. Ta del zaključi načrt iz točke 77 v `PREDLOGI-IGER.md`.

---

## Kaj dodati

### 1. 2v2 ekipno
- Soba za 4 (manjkajoče zapolnijo boti, izbira težavnosti). Vsak igralec ima **svoje polje, roko in deck**; ekipa si deli
  **vitalnost** (npr. 6000). Vrstni red potez **A1 → B1 → A2 → B2**; v prvem krogu nihče ne napada.
- Napad na katerokoli nasprotno polje (izbira tarče med obema nasprotnikoma); *Straža* velja za polje, na katerem stoji.
- **Zanke in hitri uroki lahko ščitijo soigralca** (sprožilec »ko je napaden soigralec« / tarča »zavezniško bitje«);
  okno za odziv dobi vsak, ki ima veljaven odziv, v vrstnem redu od igralca na potezi naprej.
- Soigralca vidita drug drugemu **število kart** v roki, ne pa kart (ali pa lahko z gumbom »Pokaži roko soigralcu« —
  odloči). Hitri **znaki za soigralca** (4–6: »Napadi levo«, »Imam zanko«, »Varuj me«, »Čakam«).
- Motor: `players` z ekipami in vrstnim redom iz `rules` (72 je to predvidel); commit-reveal iz 75 razširi na 4 igralce.
  Testi za 2v2: vrstni red, skupna vitalnost, ščitenje soigralca, izpad igralca (bot prevzame ali predaja ekipe — odloči).
- Offline (`?offline=1`) v 4 zavihkih ali 2 zavihka + 2 bota s prednastavljenimi decki. Nagrade kot v dvoboju (omejene).

### 2. Uganka dneva
- Iz `hub.dailySeed` **generator** postavi stanje: tvoje polje, roka (3–6 kart), nasprotnikovo polje (tudi obrnjene karte,
  ki so lahko zanke — razkrite v opisu uganke ali skrite kot del izziva), nasprotnikova vitalnost. Naloga: **zmagaj v tej
  potezi**.
- **Reševalnik** (DFS po `legalActions` motorja) preveri, da rešitev obstaja, da ni trivialna (najmanj 3 dejanja, ni
  rešitve v 1–2) in da ni preveč rešitev. Generator poskuša semena, dokler ne najde dobre uganke (determinističen izbor iz
  dnevnega semena, da imajo vsi isto). Za stabilnost lahko uganke **vnaprej izbereš** z orodjem
  `tools/arkana-puzzles.mjs` (npr. za 60 dni naprej, shranjeno v `games/arkana/puzzles.json`) — odloči in zapiši.
- **Prvi poskus šteje** za lestvico (rešil / ni rešil, čas); nato lahko poskušaš znova (vadba), gumb »Pokaži rešitev« po
  koncu. Rezultat online (`game_saves` + `hub.submitScore` z dnevnim seedom, kot druge dnevne igre); niz dni.
- **Deluje offline** (motor in generator sta na klientu). Arhiv preteklih ugank (zadnjih 30 dni, brez lestvice).
- `hub.reportGame({ won, players: 1, daily: true })`. Dosežki: `arkana:uganka`, `arkana:uganka-7` (7 zapored v prvem
  poskusu). Naloga: »Reši uganko dneva v Arkani«.

### 3. 2. komplet (~80 kart)
- Nova tema in ime (npr. *»Mrak nad Barjem«* — tvoja odločitev), 6 elementov ostane. **1–2 novi mehaniki**, ki jih motor
  podpre kot nove gradnike učinkov, npr.:
  - *Zveza* — učinek, ki se okrepi, če ima soigralec (2v2) ali drugo bitje istega rodu (1v1) določeno bitje na polju;
  - *Prebujenje* — bitje se ob pogoju zamenja z močnejšo obliko iz decka (posebni priklic brez daritve).
  Nove gradnike dodaj v `engine/effects.md`, `describe` in teste. Stari komplet ostane v ravnovesju (simulacija).
- Paketek 2. kompleta v trgovini igre (ista pravila redkosti, svoja varovalka), album z zavihkom kompleta, 2 nova
  prednastavljena decka, ki mešata oba kompleta. Katalog v SQL prek `tools/arkana-sql.mjs`, golden test.
- Če je 74 narejen: **6. pokrajina** kampanje s 3 nasprotniki in šefom (ekskluzivna karta 2. kompleta). Če je 76 narejen:
  meje cen tržnice veljajo tudi za nov komplet (preveri).
- Grafika: proceduralni generator dobi **nove dele** (vsaj 3 nove rodove/oblike in nov motiv ozadja), da 2. komplet ne
  izgleda kot 1. Posnemi tabelo vseh kart in preglej. **Proceduralna SVG ilustracija je obvezna za vsako novo karto** —
  je rezerva brez slike in »klasični« videz, ki ga igralec izbere s stikalom »🖼 Ilustracije: slike / klasične« v meniju
  (preveri, da stikalo deluje tudi za nove karte in da `cardHTML(card, { art: 'svg' })` pokaže SVG).
- **Grafika z AI** (`CLAUDE.md` → »Grafika z AI«, vzorec: 97 kart 1. kompleta, `games/arkana/art/`): po SVG-ju dobi vsaka
  nova karta še sliko, ki jo nariše Codex.
  - Nove karte vključi v `art/art.config.js` (skupina = komplet + element, da `STATUS.md` loči komplete), za vsako
    bitje in vsako posebno karto **ročni opis** v `art/prompts.js` `SUBJECTS` (osnutki iz podatkov so le za preproste
    uroke in pasti). Skupni slog (`STYLE`) ostane isti, tema kompleta gre v opise in v `ELEMENT`-ov prizor, ne v slog.
  - Pravila, ki so se pri 1. kompletu izkazala: živali brez oblačil, uroki in pasti brez ljudi, vsaka karta svoj motiv
    (preveri podvajanja, npr. dva vala ali dva vrtinca), nič nasilnega ali neprimernega (npr. vislice), folklorni liki
    natančno opisani (kaj ima, česa nima).
  - Risanje: `node tools/art.mjs run arkana --next 8`, po vsakem paketu slike preglej (mreža v brskalniku), slabe
    označi z `review … popravi "opomba"` in jih nariše naslednji paket. Po vsakem paketu poročaj porabo Codexa (`Poraba
    Codexa` v izpisu). Če zmanjka porabe, se ustavi, zapiši stanje v `PROGRESS.md` (`art/STATUS.md` je ažuren) in povej
    uporabniku; nadaljuje se z istim ukazom. Slike niso pogoj za commit kompleta — brez njih velja SVG.
  - `CREDITS.md`: posodobi vrstico z ilustracijami (število kart, oba kompleta).
- Simulacija (`tests/arkana-sim.js`): vsi prednastavljeni decki (8) med seboj 40–60 %, novi decki ne dominirajo.

### 4. Kozmetika v trgovini huba
- Igra dobi svoje sloti v `shared/cosmetics.js` po vzorcu `kind: 'game'` (`GAME_SLOTS`, `GAME_NAMES`, `GAME_ICONS`, glej
  Skoke, Herodle, Patruljo): npr. `arkana: ['back', 'mat', 'sleeve']` = **hrbet kart**, **podloga polja**, **ovitek
  paketka** (videz pri odpiranju). 8–12 predmetov, CSS/SVG brez slikovnih datotek, `prefers-reduced-motion`.
- Cene: večina v kovancih, 2–3 posebni predmeti v **iskrah** — razširi obstoječi mehanizem `currency` (`'coins' | 'chips'`
  → dodaj `'iskre'`): `shop_items` check, `private.buy_item` (odšteje iz `arkana_wallets`, dnevnik `arkana_ledger`),
  dnevna ponudba jih ne vključuje, `tools/shop-sql.mjs`, test »katalog = SQL«, `shop.js` (cena v ✦, offline nakup ni mogoč).
  Nekaj predmetov odklenjenih z dosežki Arkane (`unlock: { achievement: 'arkana:…' }`).
- Opremljena kozmetika se vidi **tudi nasprotniku** v dvoboju (hrbet kart, podloga) — `equipped` prek `ui.who(p)` /
  podatkov igralca v sobi.

### 5. Zaključek načrta
- `games/arkana/README.md`: pregled vseh načinov, pravila, ekonomija (viri in odtoki isker, verjetnosti paketkov),
  kako dodati nov komplet (koraki: kartni podatki → gradniki → grafika → SQL → simulacija).
- Točka 77 v `PREDLOGI-IGER.md` → ✅, če so narejeni vsi deli 72–77; sicer 🟡 z navedbo, kaj manjka.

## Kenney asseti (CC0)

| Paket | Za kaj | Nujno | Brez paketa |
|---|---|---|---|
| [Music Jingles](https://kenney.nl/assets/music-jingles) | rešena uganka, zmaga ekipe | ne | sinteza / obstoječi zvoki |
| [Interface Sounds](https://kenney.nl/assets/interface-sounds) | znaki za soigralca | ne | sinteza |

- Zipi so v `D:/Git/Brainstorm/kenney/`; ne prenašaj sam (403). Ponovno uporabi zvoke iz prejšnjih delov, kjer gre.
  V repo le uporabljene datoteke in vpis v `CREDITS.md`.

---

## Fiksni del

**Delaj v enem kosu, do konca.** Ne sprašuj za potrditev vmesnih korakov; vprašaj samo, če si res blokiran. Sproti vodi
`PROGRESS.md` (sekcija »Arkana«). Če je prompt prevelik za eno sejo, naredi po vrsti 2 → 1 → 3 → 4 in jasno zapiši, kaj
ostane (stanje prompta 🟡).

### Najprej preberi
`CLAUDE.md`, `shared/README.md`, `PROGRESS.md`, `games/arkana/README.md`, `shared/cosmetics.js`, `shop.js`,
`tools/shop-sql.mjs`, `supabase/schema.sql` (`buy_item`, `shop_items`), `supabase/games/arkana.sql`,
`prompts/48-kazino-trgovina.md` (vzorec druge valute v trgovini).

### Varnost
- Spremembe v `supabase/games/arkana.sql` in `supabase/schema.sql` (idempotentno; pazi na `$$` pri zamenjavah besedila —
  uporabi Edit, ne regex zamenjav), migracija prek MCP, `get_advisors`. Poskusi goljufati: nakup kozmetike v iskrah brez
  isker, iskre v dnevni ponudbi, odpiranje paketka 2. kompleta pred objavo — zavrnjeno.

### Testi
- 2v2 v motorju, generator in reševalnik ugank (vsaj 30 dni: vsaka ima rešitev, nobena trivialna), novi gradniki
  učinkov, validator 2. kompleta, katalog kozmetike = SQL, golden test paketkov, simulacija.

### Obvezna preverjanja (pred commitom)
1. Strežnik `mini-games` (port 8124). Offline: 2v2 v 2 zavihkih + 2 bota do konca (odhod igralca, osvežitev), uganka dneva.
2. Supabase (`?igralec=2`): 2v2 z dvema človekoma, odpiranje paketka 2. kompleta, nakup kozmetike v kovancih in iskrah,
   kozmetika vidna nasprotniku v dvoboju, lestvica uganke.
3. Konzola brez napak (igra, dashboard, trgovina); `node tests/run-node.mjs`, `tests.html`, simulacije uspešni.
4. Telefon (375×812) in namizje: 2v2 polje (4 polja na telefonu — preveri berljivost; po potrebi prikaz enega
   nasprotnega polja naenkrat z zavihki), uganka, album 2. kompleta, trgovina. Posnemi, preglej, popravi.
5. Posodobi `PROGRESS.md`, glavni `README.md`, `README.md` igre in **stanje prompta** (vrh → ✅ ali 🟡; vrstica in seznam
   »Kaj lahko poženem zdaj« v `prompts/README.md`; oznaka pri točki 77 v `PREDLOGI-IGER.md`).
6. Pospravi (`preview_stop`, zapri zavihke). **Commit** na `main` v slovenščini. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno (po razdelkih), kaj manjka, kaj moram narediti v Supabaseu in kaj ni
bilo preverjeno.
