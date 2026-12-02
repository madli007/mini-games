# Prompt za AI agenta: Kazino 3/3 — menjava kovancev in kozmetika za žetone

> **Stanje:** 🟡 koda narejena (3. 12. 2026, commit `COMMIT48`); manjka izvedba SQL na Supabaseu in preizkus tam (glej `PROGRESS.md`)

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/48-kazino-trgovina.md in ga v celoti izvedi.«**
>
> Ozadje: 1. del (`prompts/46-kazino-slot.md`) je naredil žetone (`kazino_wallets`, dnevni dvig na 1.000) in prvi avtomat.
> Preberi `PROGRESS.md` (sekcija »Kazino«) in `games/kazino/README.md`. Ta del da žetonom namen zunaj avtomatov:
> **menjava kovanci → žetoni** (samo v to smer) in **kozmetika, ki se kupi samo z žetoni**. Neodvisen od 47.

---

## Kaj dodati

### 1. Menjava kovanci → žetoni
- RPC `kazino_exchange()`: npr. 20 kovancev → 1.000 žetonov, **največ 3-krat na dan** (števec v `kazino_wallets`).
  Odšteje kovance v `profiles` in vpiše v `coin_ledger` (razlog `kazino`, negativen znesek), v isti transakciji doda žetone.
- **Žetoni → kovanci ne obstaja** — ne dodajaj nikjer, tudi ne posredno (naloge z nagrado v kovancih za količino žetonov,
  prodaja predmetov za kovance …). To zapiši tudi v `PROGRESS.md` pri ekonomiji.
- Gumb v glavi kazina (»Zamenjaj 20 🪙 → 1.000 🎰«, preostanek danes), potrditev v `ui.modal`.

### 2. Druga valuta v trgovini
- `shop_items`: stolpec `currency text not null default 'coins' check (currency in ('coins','chips'))` (idempotentno,
  `add column if not exists`).
- `private.buy_item`: za `chips` zaklene in odšteje iz `kazino_wallets` (napaka `not_enough_chips`), zapis nakupa v dnevnik
  žetonov (`kazino_log` ali ločen dnevnik — odloči), `inventory.source = 'buy'`. Kovančna pot ostane nespremenjena.
  **Dnevna ponudba** (`mg_daily_offer`) žetonskih predmetov ne vključuje.
- `shared/cosmetics.js`: polje `currency` (privzeto `coins`), `tools/shop-sql.mjs` in test »katalog = SQL« ga upoštevata.
- `shop.js` / `shop.css`: ločen razdelek ali filter **»Kazino«**, cena v 🎰, stanje žetonov v glavi trgovine; brez prijave
  ali v offline načinu so žetonski predmeti vidni, a nakup ni mogoč (»Kazino deluje samo s povezavo«). Lokalni adapter
  (`adapters/local.js`) za `chips` vrže jasno napako.

### 3. Kozmetika za žetone (4–6 predmetov)
- Predmeti, ki jih **ni mogoče kupiti s kovanci**, v duhu avtomata »Zlatorogov zaklad«: npr. okvir »Zlati rog« (epsko,
  animiran), naslov »High roller« (legendarno), značka 🎰, ozadje »Kazino noč«, učinek ob zmagi »Dež zlatnikov«, pasica.
- Izgled v `shared/cosmetics.css` (razredi `mgc-<id>`, `prefers-reduced-motion`).
- Cene uglasi s simulacijo: aktiven igralec (npr. 200 vrtljajev na dan s povprečnim vložkom, dnevni dvig, menjava) naj
  najdražji predmet dobi v ~2–3 tednih, najcenejšega v nekaj dneh. Dodaj to v `tests/kazino-sim.js` ali `economy-sim.js`
  in rezultate zapiši v README.

---

## Fiksni del

**Delaj v enem kosu, do konca.** Ne sprašuj za potrditev vmesnih korakov; vprašaj samo, če si res blokiran. Sproti vodi
`PROGRESS.md` (sekcija »Kazino« in »Trgovina«).

- Pravila repoja (`CLAUDE.md`): katalog v `shared/cosmetics.js` se mora ujemati s `shop_items` (`node tools/shop-sql.mjs`),
  kovanci/nakupi samo prek RPC. SQL spremembe v `supabase/schema.sql` (trgovina) in `supabase/games/kazino.sql` (menjava),
  idempotentno; po spremembi `get_advisors` (security + performance).
- Testi: katalog = SQL (z `currency`), simulacija ekonomije (kovanci samo odtekajo v kazino, nikoli ne pritekajo).

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); preizkus na Supabaseu s prijavljenim igralcem.
2. Konzola brez napak v trgovini, kazinu in na dashboardu; tudi z `?offline=1` (trgovina deluje za kovance).
3. `node tests/run-node.mjs` in `tests.html` uspešni.
4. Ročno: menjava (tudi 4. poskus v dnevu → zavrnjen), nakup žetonskega predmeta, oprema in prikaz povsod (`ui.who`),
   nakup kovančnega predmeta še vedno deluje, dnevna ponudba brez žetonskih. Goljufanje iz konzole: nakup brez žetonov,
   `update` na `kazino_wallets` ali `shop_items` — vse zavrnjeno.
5. Telefon (375×812) in namizje: posnemi zaslone, preglej in popravi.
6. Posodobi `PROGRESS.md`, `games/kazino/README.md` in **stanje prompta** (vrh → ✅ s commitom, vrstica in seznam »Kaj lahko
   poženem zdaj« v `prompts/README.md`, oznaka pri točki »Kazino« v `PREDLOGI-IGER.md`).
7. Pospravi: `preview_stop`, zapri zavihke. **Commit** na `main` v slovenščini. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, cene in čas do nakupa iz simulacije, kaj moram narediti v Supabaseu
in kaj ni bilo preverjeno.
