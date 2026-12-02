# Prompt za AI agenta: Kazino 2/3 — bonus igra, skupni jackpot, lestvica in dosežki

> **Stanje:** ✅ narejeno (2. 12. 2026, commit `093d406`); preizkus z dvema igralcema na Supabaseu še ni narejen (glej `PROGRESS.md`)

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/47-kazino-bonus-jackpot.md in ga v celoti izvedi.«**
>
> Ozadje: 1. del (`prompts/46-kazino-slot.md`) je naredil žetone, motor (JS + plpgsql z golden testom), predsobo in avtomat
> »Zlatorogov zaklad« z razširjenim wildom in brezplačnimi vrtljaji. Preberi `PROGRESS.md` (sekcija »Kazino«) in
> `games/kazino/README.md` (»Kako dodam novo funkcijo«), da veš, kaj obstaja. Ta del doda dve novi funkciji kot vtičnika
> motorja in družabni del (lestvica, dosežki, naloge). Neodvisen od 48 (trgovina).

---

## Kaj dodati

### 1. Bonus »Zakladi Triglava« (vtičnik `pickBonus`)
- 3 skrinje na kolutih 1, 3 in 5 → bonus zaslon: izbiraš 3 od 12 kamnov; za kamni so nagrade (× vložek), eden je
  »+ dodatna izbira«. Animacija razkritja, na koncu razkrij še neizbrane.
- **Izid izračuna strežnik ob sprožitvi** (vse nagrade za kamne iz istega semena), shrani ga v stanje avtomata kot čakajoč
  bonus; nov RPC `kazino_bonus_reveal(p_machine, p_pick)` razkrije izbiro in ob zadnji izplača. Med čakajočim bonusom
  `kazino_spin` vrne napako. Bonus preživi osvežitev strani. V README zapiši, da je izbira kozmetična (končni znesek je
  določen ob sprožitvi) — to je pošteno in preprečuje »izbiranje« prek konzole.
- Ali se bonus lahko sproži med brezplačnimi vrtljaji — odloči in zapiši.

### 2. Skupni jackpot med prijatelji (vtičnik `jackpot`)
- 1 % vsakega vložka (ne v brezplačnih vrtljajih) gre v skupen bazen `kazino_jackpot` (začetek npr. 10.000).
- Zelo redka naključna sprožitev ob vrtljaju (verjetnost sorazmerna z vložkom, da je pričakovan delež RTP enak pri vseh
  vložkih). Ob zadetku: izplačilo bazena, ponastavitev na začetno vrednost, zapis zmagovalca.
- Bazen poveča **vrstico z zaklepom** (`for update`) v isti transakciji kot vrtljaj; preveri, da dva hkratna zadetka ne
  izplačata bazena dvakrat.
- Prikaz: animiran števec bazena v glavi avtomata (osveži ob vsakem vrtljaju in npr. vsakih 30 s), ob odprtju kazina
  »Zadnji jackpot: <ime prek `ui.who`>, X žetonov, pred 2 h«. Ob zadetku **toast vsem**, ki so takrat v kazinu
  (Supabase realtime: broadcast kanal `kazino` ali `postgres_changes` na `kazino_jackpot` — izberi, kar se lepše ujema s
  `shared/`; sporočilo mora priti s strežniškim podatkom, klient ga ne sme moči ponarediti za druge — pri broadcastu
  prikaži le kot obvestilo in podatke vedno preberi iz tabele).

### 3. Uglasitev
- Bonus in jackpot vzameta del RTP. Na novo uglasi trakove/tabelo tako, da je **skupaj spet 95–96 %**. Razširi
  `tests/kazino-sim.js` (deleži po virih: linije / brezplačni / bonus / jackpot; pogostost bonusa ~1 na 200 vrtljajev,
  jackpota npr. ~1 na 200.000 pri povprečnem vložku) in obnovi `tests/kazino-golden.json` (tudi semena, ki sprožijo bonus
  in jackpot). Spremembo konfiguracije spusti skozi `tools/kazino-sql.mjs`.

### 4. Lestvica (iz strežnika)
- `kazino_leaderboard()` (`security invoker` ovojnica ali pogled): **največji posamezen dobitek** (žetoni in množitelj) in
  **največ žetonov** zdaj, tedensko in ves čas — samo javna polja (ime, statistika), ne dnevnik drugih.
- Prikaz v kazinu z `ui.who` / `ui.avatar`. **Ne uporabljaj `hub.submitScore`** (ta je »na časten način«; tukaj podatek
  pride s strežnika).

### 5. Dosežki in naloge
- Dosežki (skupaj z 46 vsaj 6): npr. `kazino:mega` (Mega dobitek), `kazino:x10` (množitelj ×10 v brezplačnih vrtljajih),
  `kazino:bonus` (odigraj bonus), `kazino:polna-skrinja` (najvišja nagrada v bonusu), `kazino:jackpot` (zadeni jackpot).
  Odklep prek `hub.unlock` na podlagi dogodkov, ki jih vrne RPC.
- Naloge v `games.json` samo za dogodke, **ne za količino žetonov** (npr. »Sproži brezplačne vrtljaje v Kazinu«,
  »Odigraj bonus v Kazinu«), prek `hub.reportEvent`.

## Kenney asseti (CC0)

| Paket | Za kaj | Nujno | Brez paketa |
|---|---|---|---|
| [Casino Audio](https://kenney.nl/assets/casino-audio) | bonus in jackpot (isti zip kot v 46) | ne | sinteza (WebAudio) |
| [Music Jingles](https://kenney.nl/assets/music-jingles) | dobitek jackpota (isti zip kot v 46) | ne | sinteza (WebAudio) |

- Zipe pripravi uporabnik v `D:/Git/Brainstorm/kenney/` (zunaj repoja). Kenney.nl zavrača samodejni dostop (403): ne prenašaj
  sam in ne čakaj. Manjkajoč zip ne ustavi dela: uporabi rešitev iz tabele in to napiši v končni odgovor.
- Povezave in vsebina paketov niso preverjene. Najprej preglej zip (tudi `License.txt`, CC0), razširi ga v začasno mapo.
- V repo le uporabljene datoteke (`games/kazino/sounds/`) in vpis v skupni `CREDITS.md` v korenu. Zipov ne commitaj in ne briši;
  na koncu povej uporabniku, katere lahko izbriše.

---

## Fiksni del

**Delaj v enem kosu, do konca.** Ne sprašuj za potrditev vmesnih korakov; vprašaj samo, če si res blokiran. Sproti vodi
`PROGRESS.md` (sekcija »Kazino«).

- Pravila repoja (`CLAUDE.md`), izjema »brez offline načina« za kazino velja še naprej.
- SQL v `supabase/games/kazino.sql` (idempotentno, RLS), samo `private.*` `security definer` + `public` ovojnice; po spremembi
  `get_advisors` (security + performance).
- Testi: novi vtičniki v `tests/tests.js` na ročnih mrežah, golden test, simulacija (RTP 94,5–96,5 %).

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); preizkus na Supabaseu z dvema igralcema (`?igralec=2`,
   ločeni okni): bazen raste pri obeh, toast ob jackpotu pride drugemu, lestvica kaže oba.
2. Konzola brez napak v kazinu in na dashboardu; `?offline=1` še vedno le sporočilo.
3. `node tests/run-node.mjs`, `tests.html` in simulacija uspešni.
4. Ročno: bonus do konca in osvežitev sredi bonusa; jackpot (seme poišči prek MCP s `kazino_eval`, brez klientske debug poti).
   Goljufanje iz konzole: `kazino_bonus_reveal` brez čakajočega bonusa, dvojno razkritje, spin med bonusom, `update` na
   `kazino_jackpot` — vse zavrnjeno.
5. Telefon (375×812) in namizje: posnemi zaslone, preglej in popravi.
6. Posodobi `PROGRESS.md`, `games/kazino/README.md` in **stanje prompta** (vrh → ✅ s commitom, vrstica in seznam »Kaj lahko
   poženem zdaj« v `prompts/README.md`, oznaka pri točki »Kazino« v `PREDLOGI-IGER.md`).
7. Pospravi: `preview_stop`, zapri zavihke. **Commit** na `main` v slovenščini. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, RTP in deleži po virih, kaj moram narediti v Supabaseu in kaj ni bilo
preverjeno.
