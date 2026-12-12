# Prompt za AI agenta: Arkana 3/6 — kampanja: zemljevid, nasprotniki z osebnostjo, šefi, nagrade

> **Stanje:** ⬜ čaka — predpogoj 73 ✅ (lahko se požene)

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/74-arkana-kampanja.md in ga v celoti izvedi.«**
>
> Ozadje: 72 je naredil motor, 1. komplet, bota in trening; 73 iskre, zbirko, paketke, album in prah. Preberi
> `PROGRESS.md` (sekcija »Arkana«) in `games/arkana/README.md`. Ta del doda **kampanjo**: glavni enoigralski način, ki
> igralca vodi skozi svet kart, ga uči in nagrajuje s kartami, paketki in iskrami.

---

## Kaj dodati

### 1. Zemljevid
- Ilustriran zemljevid (SVG, naš slog, v duhu ilustracij kart) »Dežela arkan«: 5 pokrajin = 5 poglavij, npr.
  *Pohorski gozd* (Zemlja), *Ljubljansko barje* (Voda/Senca), *Kras* (Zrak), *Triglavsko pogorje* (Svetloba/Ogenj),
  *Morin grad* (finale, Senca). Imena in vrstni red sta tvoja odločitev.
- Vsaka pokrajina: **4 nasprotniki + šef** (skupaj ~25 vozlišč), poti med vozlišči, nekaj **stranskih vozlišč** (neobvezen
  izziv, trgovec s ponudbo dneva, skrinja). Vozlišče se odklene, ko premagaš prejšnje. Zemljevid se pomika na telefonu.
- Vsak nasprotnik ima **3 zvezdice**: zmaga, zmaga z vsaj X vitalnosti, zmaga z dodatnim pogojem (npr. »brez urokov«,
  »v 10 potezah«, »z decki iz zbirke, ne prednastavljenim«). Zvezdice odklepajo stranska vozlišča in skrinje.

### 2. Nasprotniki z osebnostjo
- Vsak ima ime, portret (proceduralni, iz istega generatorja kot ilustracije kart), kratek opis, **tematski deck**
  (iz 1. kompleta + šefi z ekskluzivnimi kartami) in **osebnost bota**: agresiven (napada vedno), previden (gradi obrambo
  in zanke), zankar (veliko zank, blefira z obrnjenimi kartami), kombo (čaka na priklic velikega bitja), kaotičen.
  Osebnost = uteži v oceni stanja + pravila odločanja, ne nova koda za vsakega.
- **Kratki dialogi** (1–2 vrstici v slovenščini): pred dvobojem, ob prvi daritvi, ob porazu/zmagi. Šegavo, pravljično.
- **Šefi:** vsak ima **pravilo pokrajine** (modifikator dvoboja v `rules`, npr. »vsa bitja Vode dobijo +200 OBR«,
  »na začetku vsake poteze oba izgubita 100 vitalnosti«, »zanke se lahko aktivirajo že v isti potezi«) in 1–2
  **ekskluzivni karti**, ki se dobita **samo** kot nagrada šefa (ne v paketkih; v album kot »Kampanja«).
- Težavnost raste po poglavjih (globina iskanja, boljši decki, manj »napak«). Kasnejša poglavja morajo biti s
  prednastavljenim deckom težka, z dobro sestavljenim deckom iz zbirke pa izvedljiva. Uglasi s simulacijo (spodaj).
- Bot dobi izboljšave iz 72, kjer jih je treba (mulligan, varčevanje z daritvami, upoštevanje pravila pokrajine).

### 3. Nagrade (strežnik)
- **Prva zmaga** proti nasprotniku: iskre + pri nekaterih neodprt paketek ali izbrana karta; **šef:** ekskluzivna karta +
  2 paketka. Zvezdice: majhna nagrada za vsako. Skrinje na zemljevidu: paketek ali prah.
- **Ponovne zmage:** skromne iskre, največ npr. 10 nagrajenih ponovnih zmag na dan (vsota z zmagami treninga iz 73 naj
  ostane razumna — uskladi z `tests/arkana-econ-sim.js`).
- RPC `arkana_campaign_win(p_node, p_stars, p_summary jsonb)`: preveri, da je vozlišče odklenjeno (napredek kampanje
  hrani strežnik v svoji tabeli `arkana_campaign`, ne le `game_saves`, ker od njega zavisijo nagrade), da prva nagrada
  še ni bila dana, dnevne meje; podeli nagrade atomarno z vpisom v `arkana_ledger` / `arkana_packs` / `arkana_collection`.
  Dvoboj teče na klientu, zato je to **na časten način** — nagrade omejene na vozlišče in na dan.
- Povzetek dvoboja (`p_summary`: deck hash, število potez, seme, končna vitalnost) se shrani za statistiko; če je
  smiselno in poceni, shrani tudi dnevnik dejanj, da bi se dal dvoboj kasneje preveriti z istim motorjem (ne obvezno).

### 4. Pravila decka v kampanji
- Kampanja dovoli **Moje decke** (iz zbirke) in prednastavljene. Peskovnik ni dovoljen. Neveljaven deck (manjkajoče karte)
  ne more začeti dvoboja — jasno sporočilo, kaj manjka.
- Nekatera vozlišča imajo omejitev decka (»samo bitja ravni ≤ 4«, »samo en element«) — preveri pred dvobojem.

### 5. Offline
- Kampanja potrebuje strežnik (napredek in nagrade): offline pokaže »Kampanja deluje samo s povezavo«. Trening ostane.
  (Alternativa, če je preprosto: offline igranje vozlišč brez nagrad in brez napredka — odloči in zapiši.)

### 6. Hub
- `hub.reportGame({ won, players: 1 })` po vsakem dvoboju; XP (več za šefe). Dosežki: `arkana:poglavje-1` … `-5`,
  `arkana:vse-zvezdice` (vse zvezdice pokrajine), `arkana:finale`. Naloga: »Premagaj šefa v kampanji Arkane«.
- Lestvica (neobvezno): skupno število zvezdic kampanje.

### 7. Simulacija
- Razširi `tests/arkana-sim.js`: za vsako vozlišče bot igralca (Mojster) s prednastavljenim deckom in z »dobrim« deckom
  iz kart, dostopnih do tistega poglavja → delež zmag. Cilj (predlog): 1. poglavje 70–90 % s prednastavljenim,
  finale < 30 % s prednastavljenim in 45–70 % z dobrim deckom. Tabelo zapiši v README.

## Kenney asseti

- Kenney: ne potrebujemo novih paketov (zvoki iz 72/73; zemljevid in portreti so proceduralni). Za fanfaro ob šefu lahko
  uporabiš še neuporabljen zvok iz **Music Jingles** (zip je v `D:/Git/Brainstorm/kenney/`), vpis v `CREDITS.md`.

---

## Fiksni del

**Delaj v enem kosu, do konca.** Ne sprašuj za potrditev vmesnih korakov; vprašaj samo, če si res blokiran. Sproti vodi
`PROGRESS.md` (sekcija »Arkana«).

### Najprej preberi
`CLAUDE.md`, `shared/README.md`, `PROGRESS.md`, `games/arkana/README.md`, `supabase/games/arkana.sql`, motor in bota v
`games/arkana/`.

### Tehnično in varnost
- Nasprotniki, decki, dialogi in pravila pokrajin kot podatki v `games/arkana/campaign/` (en vir; nagrade za SQL iz
  njega prek `tools/arkana-sql.mjs`). Nova pravila pokrajin naj bodo parametri motorja ali JSON učinki, ne posebni
  primeri v jedru.
- Spremembe sheme v `supabase/games/arkana.sql` (idempotentno), migracija prek MCP, `get_advisors`. Poskusi goljufati
  (nagrada za zaklenjeno vozlišče, dvojna prva nagrada, preseganje dnevne meje) — vse zavrnjeno.

### Testi
- Pravila pokrajin v motorju, omejitve deckov vozlišč, odklepanje zemljevida, izračun zvezdic, osebnosti bota (deterministično
  iz semena), katalog kampanje = SQL. Simulacija (glej 7).

### Obvezna preverjanja (pred commitom)
1. Strežnik `mini-games` (port 8124), preizkus na Supabaseu s prijavljenim igralcem; konzola brez napak (tudi offline).
2. `node tests/run-node.mjs`, `tests.html`, simulacija uspešni.
3. Ročno odigraj vsaj prvo poglavje do šefa in enega šefa poznejšega poglavja (lahko z odklepom prek MCP v testnem
   računu); preveri nagrade, ekskluzivno karto v albumu, zvezdice, ponovno igranje, osvežitev sredi dvoboja.
4. Telefon (375×812) in namizje: zemljevid, uvod nasprotnika z dialogom, nagrade. Posnemi, preglej, popravi.
5. Posodobi `PROGRESS.md`, `README.md` igre in **stanje prompta** (vrh → ✅; vrstica in seznam »Kaj lahko poženem zdaj« v
   `prompts/README.md`; oznaka pri točki 77 v `PREDLOGI-IGER.md`).
6. Pospravi (`preview_stop`, zapri zavihke). **Commit** na `main` v slovenščini. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, tabelo težavnosti iz simulacije, kaj moram narediti v Supabaseu in kaj
ni bilo preverjeno.
