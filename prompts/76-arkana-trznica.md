# Prompt za AI agenta: Arkana 5/6 — menjava med igralci in tržnica

> **Stanje:** ⬜ čaka — predpogoj 73 ✅ (74 in 75 nista potrebna; lahko se požene)

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/76-arkana-trznica.md in ga v celoti izvedi.«**
>
> Ozadje: 73 je naredil iskre ✦ (`arkana_wallets`, `arkana_ledger`), zbirko (`arkana_collection`, ključ
> `(card_id, finish)`), paketke in prah. Preberi `PROGRESS.md` (sekcija »Arkana«) in `games/arkana/README.md`.
> Ta del doda **gospodarstvo med igralci**: neposredno menjavo kart in interno tržnico. Vse, kar premika karte ali iskre,
> je **ena atomarna Postgres funkcija** — klient samo prikazuje.

---

## Kaj dodati

### 1. Menjava (ponudba igralcu)
- Izberi igralca (seznam igralcev huba, ki imajo zbirko Arkane; ob vsakem njegov album, iz katerega izbiraš), sestavi
  ponudbo: **moje karte (+ iskre) ↔ tvoje karte (+ iskre)**, največ npr. 10 kart na stran, kratko sporočilo iz nabora
  (brez prostega besedila ali z omejeno dolžino — odloči glede na moderacijo; prijatelji so, a raje preprosto).
- Druga stran **sprejme**, **zavrne** ali pošlje **protiponudbo** (nova ponudba, stara se zapre). Pošiljatelj lahko ponudbo
  prekliče, dokler ni sprejeta. Ponudba poteče po 3 dneh.
- **Zaklep (escrow):** ob oddaji ponudbe se ponujene karte in iskre pošiljatelja **zaklenejo** (iz zbirke se odštejejo v
  `arkana_escrow`), da ne more iste karte ponuditi dvakrat ali je razstaviti. Ob zavrnitvi, preklicu ali poteku se vrnejo.
  Ob sprejemu `arkana_trade_accept(p_offer)` v eni transakciji preveri, da ima prejemnik zahtevane karte (in iskre),
  zamenja vse in zapiše v dnevnik (`arkana_trades`, `arkana_ledger`). Če prejemnik karte nima več → napaka, ponudba ostane.
- Opozorilo, če menjava vzame karto iz katerega od tvojih deckov (deck postane neveljaven — kaj manjka).
- Različice (`finish`) so del ponudbe in jasno vidne (ultimativna, duh).

### 2. Tržnica
- **Oglas:** karta (+ različica) in cena v iskrah; ob oddaji se karta zaklene. Največ 20 odprtih oglasov na igralca.
  Oglas **poteče po 7 dneh** in se karta vrne (leno: ob vsakem branju tržnice/stanja potečene oglase zapri v funkciji;
  `pg_cron` ne uporabljaj, če ga projekt nima).
- **Nakup:** »Kupi« kupi takoj (`arkana_market_buy(p_listing)`): zaklene oglas in denarnico kupca, prenese iskre prodajalcu
  **minus provizija 5 %** (izgine — odtok valute), karto kupcu, zapiše v `arkana_market_history`. Svojega oglasa ne moreš
  kupiti. Hkratna nakupa istega oglasa: uspe samo en (test).
- **Meje cen** po redkosti (npr. navadna 5–200 ✦, redka 10–600, super 30–2.000, ultra 100–8.000; različice večje), da
  tržnica ne postane skrit kanal za prenos velikih količin isker med igralci. Uglasi z ekonomijo iz 73 in zapiši.
- **Iskanje in filtri:** ime, komplet, redkost, različica, element, tip, »samo karte, ki mi manjkajo«, razvrsti po ceni ali
  času. Pri vsaki karti: **najnižja ponudba**, **povprečna cena zadnjih 7 dni**, število prodaj, mini graf cen (30 dni,
  SVG). Iz albuma in pregleda karte: »Na tržnici od X ✦« in »Prodaj«.
- **Moji oglasi**, **zgodovina** (kupljeno, prodano, provizija), **Pošta** (zaprte ponudbe, prodani oglasi, potečeni).

### 3. Obvestila
- Ob vstopu v igro: toast »Prodano: Lintvern za 450 ✦« / »Nova ponudba od …«, značka na zavihku Pošta.
- Preveri, ali ima hub mehanizem za obvestila ali značko na kartici igre na dashboardu (`shared/README.md`, `dashboard.js`).
  Če ga ima, ga uporabi; če ne, ostani znotraj igre (ne gradi novega sistema obvestil huba v tem promptu).

### 4. Varnost in poštenost
- Vse funkcije v `private` (`security definer`) z `public` ovojnicami; RLS: oglasi so berljivi vsem prijavljenim, ponudbe
  le obema stranema, zaklep in dnevniki le lastniku. Pisanja s klienta ni.
- Omejitve hitrosti (npr. 30 dejanj tržnice na minuto) in dnevne meje (npr. 50 nakupov na dan).
- **Iskre → kovanci ne obstaja** tudi tu (nobena kozmetika za kovance iz prodaje kart ipd.).
- Brez prijave ali offline: menjava in tržnica pokažeta »Deluje samo s povezavo«, lokalni adapter RPC-je zavrne.

### 5. Hub
- Dosežki: `arkana:prva-menjava`, `arkana:prva-prodaja`, `arkana:trgovec` (10 prodaj), `arkana:zbiratelj-duhov`
  (kupi ali zamenjaj karto duh). Naloga (tedenska): »Zamenjaj ali prodaj karto v Arkani«.
- `tests/arkana-econ-sim.js`: dodaj odtok provizije in preveri, da tržnica ob tipični aktivnosti ne poruši ritma paketkov.

## Kenney asseti

- Kenney: ne, ker gre za obrazce in sezname; za »prodano« in »menjava sprejeta« zadošča zvok iz **Casino Audio** /
  **Interface Sounds**, ki ga igra že ima (iz 72/73).

---

## Fiksni del

**Delaj v enem kosu, do konca.** Ne sprašuj za potrditev vmesnih korakov; vprašaj samo, če si res blokiran. Sproti vodi
`PROGRESS.md` (sekcija »Arkana«).

### Najprej preberi
`CLAUDE.md`, `shared/README.md`, `PROGRESS.md`, `games/arkana/README.md`, `supabase/games/arkana.sql`, `supabase/schema.sql`
(vzorec `private`/`public`, `coin_ledger`).

### Varnost (preveri ročno prek konzole in MCP)
- Spremembe v `supabase/games/arkana.sql` (idempotentno), migracija prek MCP, `get_advisors` (security + performance).
- Poskusi goljufati: ponudba s kartami, ki jih nimaš ali so že zaklenjene; sprejem ponudbe, ko prejemnik karte nima več;
  nakup brez isker; nakup svojega oglasa; cena izven meja; dvojni nakup istega oglasa iz dveh zavihkov hkrati; neposreden
  `update` na `arkana_escrow`/oglase; branje tujih ponudb — vse zavrnjeno, iskre in karte se ohranijo (vsota pred = po +
  provizija).

### Testi
- Čista logika na klientu (veljavnost ponudbe, meje cen, povprečje 7 dni, filtri) v `tests/tests.js`.
- SQL scenariji prek MCP (`execute_sql` v transakciji z `rollback`): menjava, protiponudba, potek, nakup, hkratni nakup,
  ohranitev vsote kart in isker. Scenarije zapiši v `tools/arkana-market-check.sql` (ali podobno), da se jih da ponoviti.

### Obvezna preverjanja (pred commitom)
1. Strežnik `mini-games` (port 8124), Supabase z dvema igralcema (`?igralec=2` v ločenem oknu): ponudba → protiponudba →
   sprejem; oglas → nakup; potek oglasa (prek MCP prestavi `created_at`); obvestila ob vstopu.
2. Konzola brez napak (tudi `?offline=1`); `node tests/run-node.mjs`, `tests.html` uspešni.
3. Telefon (375×812) in namizje: sestavljanje ponudbe, tržnica s filtri, graf cen, Pošta. Posnemi, preglej, popravi.
4. Posodobi `PROGRESS.md`, `README.md` igre in **stanje prompta** (vrh → ✅; vrstica in seznam »Kaj lahko poženem zdaj« v
   `prompts/README.md`; oznaka pri točki 77 v `PREDLOGI-IGER.md`).
5. Pospravi (`preview_stop`, zapri zavihke). **Commit** na `main` v slovenščini. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, meje cen in provizijo, kaj moram narediti v Supabaseu in kaj ni bilo
preverjeno.
