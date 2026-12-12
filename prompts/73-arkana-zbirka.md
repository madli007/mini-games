# Prompt za AI agenta: Arkana 2/6 — iskre, zbirka, paketki z redkostmi, album in prah

> **Stanje:** ✅ narejeno (`845b085`, 12. 12. 2026) — gospodarstvo v `games/arkana/README.md`, »Ni bilo preverjeno« v `PROGRESS.md`; naslednji deli: 74, 75, 76

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/73-arkana-zbirka.md in ga v celoti izvedi.«**
>
> Ozadje: 1. del (`prompts/72-arkana.md`) je naredil motor pravil, 1. komplet, prednastavljene decke, trening proti botu
> in deckbuilder v peskovniku. Preberi `PROGRESS.md` (sekcija »Arkana«) in `games/arkana/README.md`.
> Ta del doda **srce igre — zbiranje**: ločeno valuto, zbirko na strežniku, paketke z obredom odpiranja, redkosti z
> vizualnimi učinki, album in prah. Vzorec za strežniški del je **Kazino** (`supabase/games/kazino.sql`,
> `prompts/46-kazino-slot.md`, `prompts/48-kazino-trgovina.md`): ves RNG in vse, kar ima vrednost, je v Postgres
> funkcijah; klient samo prikazuje.

---

## Kaj dodati

### 1. Valuta igre: iskre ✦
- Tabela `arkana_wallets` (user_id pk, iskre, pity števci jsonb, dnevni števci, stats jsonb). Iskre se **nikoli** ne
  seštevajo s kovanci ali žetoni. **Iskre → kovanci ne obstaja** (ne neposredno ne posredno).
- Viri isker (vse prek RPC, z dnevnimi mejami, da ne nastane kmetija):
  - **Prvi obisk:** začetni paket (glej 4.) + npr. 300 ✦.
  - **Dnevna nagrada** ob prvem obisku dneva (npr. 50 ✦, po `private.mg_today()`).
  - **Zmaga v treningu:** npr. 20 ✦ (Vajenec 10, Mojster 30), največ 5 nagrajenih zmag na dan. Na časten način (dvoboj
    teče na klientu) — zato skromno in omejeno. RPC `arkana_reward('training', p_level)`.
  - **Menjava kovanci → iskre** (kot `kazino_exchange`): npr. 20 🪙 → 100 ✦, največ 3-krat na dan, zapis v `coin_ledger`.
  - Kampanja (74), dvoboji (75) in tržnica (76) dodajo svoje vire kasneje — pusti prostor v dnevniku (`reason`).
- Dnevnik `arkana_ledger` (user_id, delta, reason, ref, created_at). Stanje isker v glavi igre.

### 2. Zbirka
- `arkana_cards` (id, set, rarity, data jsonb) — **en vir resnice ostane `games/arkana/cards/set1.js`**; `tools/arkana-sql.mjs`
  iz njega ustvari SQL blok (kot `tools/shop-sql.mjs`), test preveri, da se ujemata.
- `arkana_collection` (user_id, card_id, finish, qty, first_at), pk `(user_id, card_id, finish)`;
  `finish` ∈ `osnovna | ultimativna | duh` (vizualna različica, ne vpliva na igro).
- Igralec bere svojo zbirko; **zbirke drugih igralcev so berljive** (za menjavo v 76 in »poglej zbirko prijatelja«) —
  odloči v RLS in zapiši. Pisanja s klienta ni: vse prek `private.*` `security definer` funkcij z `public` ovojnicami.

### 3. Paketki in odpiranje
- **Paketek kompleta »Zora arkan«:** 9 kart = 7 navadnih, 1 reža »redka ali boljša«, 1 **zlata reža** z večjo možnostjo
  za super/ultra. Predlog verjetnosti (uglasi s simulacijo): redka reža 75 % redka / 20 % super / 5 % ultra; zlata reža
  50 % redka / 32 % super / 18 % ultra. **Različice** se žrebajo za vsako karto posebej: ultimativna ~1 na 40 paketkov,
  duh ~1 na 300 paketkov (le za karte redkosti super ali ultra — odloči in zapiši).
- **Varovalka sreče:** najkasneje vsak 10. paketek vsebuje ultra redko (števec v `arkana_wallets`, ponastavi se ob vsaki
  ultra). Števec pokaži igralcu (»ultra najkasneje čez 4 paketke«).
- **Verjetnosti so javne:** gumb »Verjetnosti« v trgovini igre pokaže tabelo (pravilo poštenosti).
- Cena npr. 100 ✦; nakup 1 ali 5 naenkrat. RPC `arkana_open_pack(p_set, p_count)`: zaklene denarnico (`for update`),
  preveri iskre, izžreba s `extensions.gen_random_bytes` (pgcrypto), vpiše karte v zbirko, posodobi varovalko, zapiše v
  `arkana_pack_log` in `arkana_ledger` v isti transakciji, vrne karte **v vrstnem redu razkritja** (najboljša zadnja).
  Omejitev hitrosti proti skriptam.
- **Neodprti paketki** (iz nagrad: začetni paket, kampanja v 74) — `arkana_packs` (user_id, set, qty, source);
  `arkana_open_pack` najprej porabi neodprte, šele nato iskre (ali dva ločena gumba — odloči).

### 4. Začetni paket (novinec)
- Ob prvem obisku izbere **enega od 6 prednastavljenih deckov** → vse njegove karte gredo v zbirko + 3 neodprti paketki.
  RPC `arkana_starter(p_deck)`, le enkrat. Brez prijave ali offline: trening s prednastavljenimi decki deluje kot prej.

### 5. Obred odpiranja
- Ovitek paketka (naš dizajn, barve kompleta) se **raztrga** (poteg čez ovitek ali dotik), karte se pahljačasto razprejo
  hrbtno navzgor; dotik obrne karto, **zadnja z zamikom** in napetostjo, če je super ali boljša (ovitek zažari že prej v
  barvi najboljše redkosti — namig). Sij, delci in zvok glede na redkost; ultra in duh: celozaslonski trenutek.
- Gumb **»Odpri vse«** (in pri 5 paketkih »Preskoči na povzetek«). Povzetek: nove karte označene z »NOVO«, podvojene s
  številom, »Razstavi odvečne« neposredno iz povzetka.
- `prefers-reduced-motion`: brez tresenja in delcev, le prelivi.

### 6. Redkosti — videz (CSS, brez slikovnih datotek za sij)
- **navadna** — osnovni okvir; **redka** — ime v srebrni foliji; **super** — holo ilustracija; **ultra** — zlato ime + holo
  ilustracija; različica **ultimativna** — reliefni okvir (bevel, svetloba po robovih); različica **duh** — bel, prosojen
  hologram cele karte, najredkejša.
- Holo s CSS (`mask`/`mask-image`, ponavljajoči gradienti, `mix-blend-mode`), **nagib z miško in žiroskopom**
  (`deviceorientation`, z gladenjem; na napravah brez senzorja počasno samodejno nihanje). Na polju med dvobojem učinek
  zmanjšan (zmogljivost), polno v pregledu karte in albumu. Na šibkih napravah izklopljivo (nastavitev »Holo učinki«).
- Redkost/različica se vidi tudi na majhni karti (rob ali drobna ikona), da igralec ve, s čim se baha.

### 7. Album
- Mreža vseh kart kompleta po številki (`001/090`), manjkajoče kot temne silhuete z imenom (ali brez — odloči), odstotek
  zbranega po kompletu in po redkosti, posebej števec različic (ultimativne, duh). Filtri kot v deckbuilderju.
- Pregled karte: vse različice, ki jih imaš, število izvodov, »Izdelaj« / »Razstavi«.
- **Poglej album prijatelja** (izbira igralca iz huba) — samo za branje.

### 8. Prah
- **Razstavi** karte v prah (predlog: navadna 5, redka 20, super 80, ultra 300; različice ultimativna ×4, duh ×20).
  »Razstavi odvečne« = vse nad 3 izvode (ohrani različice, razen če igralec izrecno izbere).
- **Izdelaj** manjkajočo karto s prahom samo za **navadne in redke** (npr. 40 / 150), osnovna različica. Super, ultra in
  različic ni mogoče izdelati (lov ostane).
- RPC `arkana_dismantle(p_items jsonb)` in `arkana_craft(p_card)`, oba atomarno, z dnevnikom.

### 9. Deckbuilder in decki po tem delu
- Deckbuilder kaže **lastništvo** (imaš 2/3, manjkajoče posivljene). Dva tipa deckov:
  - **Moji decki** — samo iz zbirke; uporabni za kampanjo (74), dvoboje (75) in vse prihodnje načine.
  - **Peskovnik** — vse karte, samo za trening proti botu (ostane iz 72, jasno označen).
  Ob shranjevanju decka, ki ni več veljaven (karta razstavljena, prodana kasneje v 76), pokaži opozorilo in kaj manjka.
- Prednastavljeni decki ostanejo uporabni povsod, kjer jih način dovoli.

### 10. Offline in brez prijave
- Trening, prednastavljeni decki, peskovnik in vodič delujejo kot prej (`?offline=1`).
- Zbirka, paketki, album, prah in iskre so **samo online** (kot Kazino): v offline načinu pokaži »Zbirka deluje samo s
  povezavo«, lokalni adapter `arkana_*` RPC-je zavrne z `online_only` in **ničesar ne ponareja**. Vnos v `games.json`
  ostane brez `"online": true` (igra v osnovi deluje offline); to izjemo zapiši v `CLAUDE.md` in `shared/README.md`.

### 11. Hub
- Dosežki: `arkana:prvi-paketek`, `arkana:ultra` (prva ultra), `arkana:duh` (prva karta duh), `arkana:album-50`
  (50 % kompleta), `arkana:album-100`. Naloge: »Odpri paketek v Arkani«, »Razstavi 10 kart«.
- `hub.reportGame` ostaja vezan na dvoboje (ne na odpiranje paketkov).

### 12. Uglasitev ekonomije (simulacija)
- `tests/arkana-econ-sim.js`: tipičen igralec (dnevna nagrada, 5 zmag treninga, 1 menjava na dan) → paketkov na teden;
  čas do 50 % / 90 % / 100 % kompleta (s prahom); pričakovano število paketkov do prve ultimativne in duha;
  vpliv varovalke. Cilj (predlog): ~1–2 paketka na dan, 90 % kompleta v ~4–6 tednih, 100 % brez različic v ~2–3
  mesecih. Rezultate zapiši v README; test pade, če so izven dogovorjenih razponov.
- Test enakosti verjetnosti: simulacija na klientu uporablja **isto konfiguracijo** kot SQL (en vir v
  `games/arkana/cards/packs.js` → `tools/arkana-sql.mjs`); za ~200 fiksnih semen primerjaj JS in plpgsql
  `private.arkana_roll(p_config, p_seed)` prek Supabase MCP (`tests/arkana-golden.json`, vzorec `kazino-golden`).

## Kenney asseti (CC0)

| Paket | Za kaj | Nujno | Brez paketa |
|---|---|---|---|
| [Casino Audio](https://kenney.nl/assets/casino-audio) | trganje ovitka, obračanje kart | ne | sinteza |
| [Music Jingles](https://kenney.nl/assets/music-jingles) | razkritje super / ultra / duh | ne | sinteza |
| [Interface Sounds](https://kenney.nl/assets/interface-sounds) | razstavi, izdelaj, album | ne | sinteza |

- Zipi so v `D:/Git/Brainstorm/kenney/`. Ne prenašaj sam (403). Pred uporabo preglej zip in `License.txt`.
- V repo le uporabljene datoteke (`games/arkana/sounds/`) in vpis v `CREDITS.md`. Ponovno uporabi zvoke iz 72, kjer gre.

---

## Fiksni del

**Delaj v enem kosu, do konca.** Ne sprašuj za potrditev vmesnih korakov; vprašaj samo, če si res blokiran. Sproti vodi
`PROGRESS.md` (sekcija »Arkana«).

### Najprej preberi
1. `CLAUDE.md`, `shared/README.md`, `shared/economy.js`, `PROGRESS.md`, `games/arkana/README.md`.
2. `supabase/schema.sql` (`grant_coins`, `report_game`, `mg_today`, vzorec `private`/`public`), `supabase/games/kazino.sql`,
   `tools/kazino-sql.mjs`, `tools/kazino-golden.mjs`, `shared/adapters/` (kako lokalni adapter zavrne kazino RPC-je).

### Varnost
- `supabase/games/arkana.sql` (idempotentno, RLS vklopljen, tabele s predpono `arkana_`). Poženi ga kot migracijo prek
  Supabase MCP in preveri `get_advisors` (security + performance); popravi opozorila. Brez MCP: v `PROGRESS.md` napiši,
  kaj mora uporabnik pognati.
- Poskusi goljufati iz konzole: `update`/`insert` na `arkana_collection`/`arkana_wallets`, odpiranje brez isker,
  izdelava super karte, razstavljanje karte, ki je nimaš, dvojni `arkana_starter`, preseganje dnevnih meja — vse zavrnjeno.

### Testi
- `tests/tests.js`: konfiguracija paketkov (vsote verjetnosti = 1), varovalka, prah (razstavi/izdelaj vrednosti),
  veljavnost decka glede na zbirko, katalog `set1.js` = SQL blok, golden test.
- `tests/arkana-econ-sim.js` (glej 12).

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); preizkus na Supabaseu s prijavljenim igralcem in z
   `?igralec=2` (drug igralec, ogled njegovega albuma).
2. Konzola brez napak v igri in na dashboardu; z `?offline=1` trening deluje, zbirka pokaže sporočilo brez napak.
3. `node tests/run-node.mjs`, `tests.html` in simulacija uspešni.
4. Ročno: začetni paket, odpiranje 1 in 5 paketkov (tudi »Odpri vse«), varovalka (za preizkus lahko prek MCP nastaviš
   števec — **ne** dodajaj klientske debug poti), razstavi/izdelaj, album, deckbuilder z lastništvom, trening z decki iz
   zbirke, osvežitev sredi odpiranja (karte so že v zbirki, povzetek se da odpreti znova iz »Zadnji paketek«).
5. Telefon (375×812) in namizje: posnemi zaslone (ovitek, razkritje vsake redkosti in različice, album), preglej in
   popravi. Preveri holo na telefonu z nagibom (če ni naprave, vsaj samodejno nihanje).
6. Posodobi `PROGRESS.md`, glavni `README.md` in **stanje prompta** (vrh → ✅ s commitom; vrstica in seznam »Kaj lahko
   poženem zdaj« v `prompts/README.md` — odklenejo se 74, 75, 76; oznaka pri točki 77 v `PREDLOGI-IGER.md`).
7. Pospravi: `preview_stop`, zapri zavihke. **Commit** na `main` v slovenščini. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, rezultate simulacije ekonomije (paketki na dan, čas do 90 %),
kaj moram narediti v Supabaseu in kaj ni bilo preverjeno.
