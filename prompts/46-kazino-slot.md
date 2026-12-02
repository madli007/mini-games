# Prompt za AI agenta: Kazino 1/3 — žetoni, motor in prvi avtomat z brezplačnimi vrtljaji

> **Stanje:** ✅ narejeno (2. 12. 2026, commit `COMMIT46`)

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/46-kazino-slot.md in ga v celoti izvedi.«**
>
> Ozadje: hub ima uglašeno ekonomijo **kovancev** (`shared/economy.js`, dnevna meja igranja 120, trgovina s kozmetiko).
> Kazino dobi **ločeno valuto — žetone**, da varianca avtomatov ne poruši ravnovesja kovancev. Kazino je razdeljen na 3 dele:
> - **46 (ta)** — denarnica žetonov, motor (JS + plpgsql, preverjeno enaka), predsoba, prvi avtomat z razširjenim wildom in
>   **brezplačnimi vrtljaji**, izris, zvok, samodejno vrtenje, simulacija RTP.
> - **47** (`47-kazino-bonus-jackpot.md`) — bonus igra z izbiro, skupni jackpot med prijatelji, lestvica, dosežki, naloge.
> - **48** (`48-kazino-trgovina.md`) — menjava kovanci → žetoni, kozmetika za žetone v trgovini.
>
> Drugih kazino iger (blackjack, ruleta …) ne delaj. Motor pa naj bo že zdaj **odprt za nove avtomate in nove funkcije**,
> ker jih 47 doda (bonus, jackpot).

---

## Igra

- **Ime:** Kazino
- **id / mapa:** `kazino` → `games/kazino/` (avtomati v `games/kazino/machines/<id>.js`)
- **Kratek opis:** »Avtomati za žetone: razširjeni wildi in brezplačni vrtljaji z množiteljem. Brez pravega denarja.«
- **Način:** `single` · **igralcev:** 1 · **oznake:** `kazino`, `sreča`

### Žetoni (🎰) — ločena valuta
- Denarnica v tabeli `kazino_wallets` (glej Varnost). Kovanci in žetoni se **nikoli** ne seštevajo; **žetoni → kovanci ne
  obstaja** in ne sme obstajati nikjer, tudi ne posredno.
- **Dnevni dvig:** ob prvem obisku dneva (po `private.mg_today()`) se stanje dvigne na **1.000**, če je nižje. Ob dvigu kratek
  prikaz »Dnevni žetoni«.
- Prikaz stanja žetonov v glavi kazina, formatirano kot `fmtCoins` (1.240).

### Prvi avtomat (predlog — tema in številke so tvoja odločitev, zapiši jih v README)
**»Zlatorogov zaklad«** (slovenska pripovedka, lastna grafika, brez posnemanja obstoječih avtomatov ali znamk).
- 5 kolutov × 3 vrstice, 20 linij (ali 243 načinov — izberi, kar je lažje razložiti in razširiti).
- Simboli (predlog): nizki — planika, lectovo srce, potica, kranjska klobasa; visoki — kozolec, Triglav, zlatnik;
  **Wild = Zlatorog**; **Scatter = zlati rog**. Simbol **skrinja** (bonus) pusti na trakovih za 47 (zdaj se ne pojavlja ali
  nima učinka — odloči in zapiši).
- **Funkcije v tem delu (obvezne):**
  1. **Razširjeni wild:** Zlatorog na kolutih 2–4 se razširi čez cel kolut (animacija skoka).
  2. **Brezplačni vrtljaji:** 3 / 4 / 5 scatterjev → 10 / 15 / 20 vrtljajev z **naraščajočim množiteljem** (×1, ob vsakem
     dobitku +1, največ ×10) in **lepljivimi wildi** (ostanejo do konca). Ponovna sprožitev (+5) ob 3+ scatterjih.
     Vložek je zaklenjen na tistega, ki je sprožil funkcijo. Uvodni zaslon, števec preostalih vrtljajev in množitelja,
     ob koncu povzetek »Skupaj v brezplačnih vrtljajih: X«. Stanje preživi osvežitev strani (je na strežniku).
- **Občutek:** animirano vrtenje s postopnim ustavljanjem kolutov, poudarek dobitnih linij, stopnje velikih dobitkov
  (»Velik dobitek« ×15, »Mega« ×40, »Epski« ×100) s števcem, ki teče, zvok (WebAudio, gumb za izklop), `prefers-reduced-motion`.
- **Kontrole:** vložek 10 / 20 / 50 / 100 / 200 / 500, gumb Vrti (tudi preslednica), **samodejno vrtenje** 10 / 25 / 50, ki se
  ustavi ob funkciji ali velikem dobitku, »Hitro« (krajše animacije). Izplačilna tabela in pravila v `ui.modal`.
- **Uglasitev:** ciljni RTP **95–96 %**, dobitek na ~1 od 4 vrtljajev, brezplačni vrtljaji v povprečju na ~150 vrtljajev.
  V 47 se dodata bonus in jackpot — zapiši v README, koliko RTP bosta predvidoma vzela (npr. 3 % + 1 %), in pusti prostor
  (npr. osnovna igra + brezplačni ~91–92 % po 47; zdaj lahko ciljaš 95–96 %, 47 pa uglasi trakove na novo).
  Brez umetnih »skoraj zadetkov«: koluti so pošteni trakovi/uteži. Napetost na zadnjem kolutu ob 2 scatterjih je OK.

### Odprtost za nove avtomate
- `games/kazino/` je **predsoba** s karticami avtomatov (zdaj ena, plus »Kmalu …« kartica).
- Vsak avtomat je `games/kazino/machines/<id>.js` (koluti/uteži, linije, izplačilna tabela, seznam funkcij s parametri, tema).
- Skupni **motor** `games/kazino/engine/` (čista logika): izžreb mreže iz semena, ocenitev linij, funkcije kot imenovani
  vtičniki (zdaj `expandingWild`, `freeSpins`, `stickyWilds`; 47 doda `pickBonus`, `jackpot`). Vmesnik vtičnika naj bo
  takšen, da nova funkcija ne zahteva sprememb v jedru (kavlji npr. `afterGrid`, `evaluate`, `afterSpin`, stanje funkcije v jsonb).
- Izris (`games/kazino/render/`) ločen od motorja; postavitev mreže parametrizirana (5×3 zdaj, naj deluje tudi 5×4 ali 6×5).
- V `games/kazino/README.md` razdelek **»Kako dodam nov avtomat / novo funkcijo«** (koraki JS + SQL, simulacija RTP, golden test).

### Igra v hubu
- `hub.reportGame({ won: false, players: 1 })` **ne po vsakem vrtljaju**, ampak enkrat na 25 vrtljajev (sicer kazino postane
  kmetija kovancev). Skromen XP (npr. 5 XP na 25 vrtljajev, 25 za brezplačne vrtljaje) prek `hub.awardXp`.
- Dosežki, lestvica in naloge so v 47 (tu lahko dodaš 2 osnovna dosežka: `kazino:prvi-vrtljaj`, `kazino:brezplacni`).
- Vnos v `games.json` (`status: "live"`, ikona 🎰) in v glavni `README.md` (seznam iger, »Struktura«).

---

## Varnost (najpomembnejši del)

Stran ostane statična na GitHub Pages; **ves izračun teče v Supabaseu (Postgres funkcije)**, ki ga hub že uporablja —
noben nov strežnik ni potreben. Klient izida **ne izračuna in ne pošlje**, samo prikaže, kar vrne RPC.

- `supabase/games/kazino.sql` (idempotentno, RLS vklopljen, tabele s predpono `kazino_`):
  - `kazino_wallets` (user_id pk, chips, refill_day, stats jsonb: spins, wagered, won, biggest_win, biggest_mult),
  - stanje funkcij na avtomat (npr. `kazino_machine_state`: user_id, machine, state jsonb — preostali brezplačni vrtljaji,
    zaklenjen vložek, množitelj, lepljivi wildi),
  - `kazino_log` (dnevnik vrtljajev, hranjenje npr. 7 dni), `kazino_machines` (id, config jsonb, active).
  - Igralec bere le svoje vrstice. **Pisanja s klienta ni**: vse prek `private.*` `security definer` funkcij z `public`
    ovojnicami, kot drugje v shemi: `kazino_state()` (stanje + dnevni dvig), `kazino_spin(p_machine, p_bet)`.
- `kazino_spin`: zaklene vrstico denarnice (`for update`), preveri vložek (dovoljene vrednosti, dovolj žetonov; v brezplačnih
  vrtljajih vložek iz stanja), **seme iz `extensions.gen_random_bytes`** (pgcrypto), izračuna izid, posodobi denarnico,
  stanje funkcij in statistiko v isti transakciji in vrne celoten izid (mreža, dobitne linije, dogodki funkcij, novo stanje).
  Preprosta omejitev hitrosti (npr. ~5 vrtljajev na sekundo, zgornja meja na dan) proti skriptam.
- **En motor, dve izvedbi, preverjeno enaki:** izračun je **determinističen iz semena** (lasten PRNG, npr. mulberry32 prek
  obstoječega `private.mg_imul`). JS motor je referenčna izvedba za simulacijo in teste; plpgsql
  `private.kazino_eval(p_config jsonb, p_seed bigint, p_state jsonb)` počne isto. Konfiguracija avtomata je **en vir resnice**
  v `machines/<id>.js`; `tools/kazino-sql.mjs` iz nje ustvari SQL blok za `kazino_machines` (kot `tools/shop-sql.mjs`).
  Test enakosti: za ~200 fiksnih semen (tudi takih, ki sprožijo brezplačne vrtljaje) primerjaj JS izid in `kazino_eval`
  (prek Supabase MCP `execute_sql`) in rezultat shrani kot `tests/kazino-golden.json`, da node test potem preverja JS proti njemu.
- Po spremembi sheme poženi `get_advisors` (security + performance) in popravi opozorila.

### Brez offline načina (izjema od pravila v CLAUDE.md)
Kazino **ne podpira** `?offline=1` (žetoni brez strežnika bi bili goljufija). V offline načinu ali brez prijave pokaži
»Kazino deluje samo s povezavo« (kartica na dashboardu enako). Lokalni adapter ob kazino RPC-jih vrže jasno napako, ne
ponareja izidov. Izjemo zapiši v `CLAUDE.md` (Pravila) in `shared/README.md`. Dashboard in testi morajo v offline načinu
še vedno delovati brez napak v konzoli.

## Kenney asseti (CC0)

| Paket | Za kaj | Nujno | Brez paketa |
|---|---|---|---|
| [Casino Audio](https://kenney.nl/assets/casino-audio) | žetoni, stave, izplačila | ne | sinteza (WebAudio) |
| [Music Jingles](https://kenney.nl/assets/music-jingles) | Velik / Mega / Epski dobitek | ne | sinteza (WebAudio) |
| [Interface Sounds](https://kenney.nl/assets/interface-sounds) | gumbi | ne | sinteza (WebAudio) |

- Zipe pripravi uporabnik v `D:/Git/Brainstorm/kenney/` (zunaj repoja). Kenney.nl zavrača samodejni dostop (403): ne prenašaj
  sam in ne čakaj. Manjkajoč zip ne ustavi dela: uporabi rešitev iz tabele in to napiši v končni odgovor.
- Povezave in vsebina paketov niso preverjene. Najprej preglej zip (tudi `License.txt`, CC0), razširi ga v začasno mapo.
- V repo le uporabljene datoteke (`games/kazino/sounds/`) in vpis v skupni `CREDITS.md` v korenu. Zipov ne commitaj in ne briši;
  na koncu povej uporabniku, katere lahko izbriše.

---

## Fiksni del

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov. Vprašaj samo, če si
res blokiran. Sproti vodi `PROGRESS.md` (sekcija »Kazino«: načrt s kljukicami, dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md`, `shared/README.md`, `shared/economy.js`, `PROGRESS.md`.
2. `supabase/schema.sql` — `grant_coins`, `buy_item`, `report_game`, `mg_imul`/`mg_hash`, vzorec `private`/`public` funkcij.
3. `tools/shop-sql.mjs` (vzorec za `tools/kazino-sql.mjs`), `games/reakcija/` (referenčna igra).

### Tehnično
- Brez build koraka, ES moduli, relativne poti, besedila v slovenščini, `<body class="mg">`, `../../shared/ui.css` in
  `cosmetics.css`. Grafika simbolov: lastna (SVG ali canvas), brez zunanjih slik z neznano licenco. Zvoki: gl. »Kenney asseti«.
- Telefon (portret 375 px: mreža čez širino, velik gumb Vrti spodaj) in namizje.

### Testi
- Čisti motor v `tests/tests.js`: ocenitev linij, wild, scatter, razširjeni wild, brezplačni vrtljaji (množitelj, lepljivi
  wildi, ponovna sprožitev) na ročno sestavljenih mrežah, determinizem semena, primerjava s `tests/kazino-golden.json`.
- `tests/kazino-sim.js` (kot `economy-sim.js`): ≥ 1.000.000 vrtljajev v nodu → RTP, pogostost dobitkov, pogostost in povprečje
  brezplačnih vrtljajev, največji dobitek, delež RTP po virih. Test pade, če RTP ni v 94,5–96,5 %. Rezultate zapiši v README.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); preizkusi na Supabaseu s prijavljenim igralcem.
2. Konzola brez napak v kazinu in na dashboardu; tudi z `?offline=1` (sporočilo, brez napak).
3. `node tests/run-node.mjs`, `tests.html` in simulacija uspešni.
4. Ročno: dnevni dvig, vrtenje, samodejno vrtenje, brezplačni vrtljaji do konca in osvežitev sredi njih (za sprožitev lahko
   prek MCP poiščeš seme s `kazino_eval` — **ne** dodajaj klientske »debug« poti, ki bi obšla strežnik). Poskusi goljufati iz
   konzole (neveljaven vložek, `update` na `kazino_wallets`, spin brez žetonov, drug vložek med brezplačnimi) — vse zavrnjeno.
5. Telefon (375×812) in namizje: posnemi zaslone, sam jih preglej in popravi.
6. Posodobi `PROGRESS.md` in **stanje prompta** (vrh prompta → ✅ s commitom, vrstica in seznam »Kaj lahko poženem zdaj« v
   `prompts/README.md` — odkleneta se 47 in 48 —, oznaka pri točki »Kazino« v `PREDLOGI-IGER.md`).
7. Pospravi: `preview_stop`, zapri zavihke. **Commit** na `main` z opisnim sporočilom v slovenščini. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, RTP iz simulacije, kaj moram (če kaj) narediti v Supabaseu in kaj ni
bilo preverjeno.
