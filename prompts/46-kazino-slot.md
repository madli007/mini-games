# Prompt za AI agenta: Kazino — žetoni in prvi avtomat (slot) z brezplačnimi vrtljaji

> **Stanje:** ⬜ čaka

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/46-kazino-slot.md in ga v celoti izvedi.«**
>
> Ozadje: hub ima uglašeno ekonomijo **kovancev** (`shared/economy.js`, dnevna meja igranja 120, trgovina s kozmetiko).
> Kazino dobi **ločeno valuto — žetone**, da varianca avtomatov ne poruši ravnovesja kovancev. Ta prompt naredi
> **samo avtomate (slot)**: denarnico žetonov, en avtomat z zabavnimi funkcijami in brezplačnimi vrtljaji, skupni
> jackpot, lestvico in nekaj kozmetike za žetone. Motor mora biti **odprt za nove avtomate** (nov avtomat = nova
> konfiguracija, po potrebi nova funkcija), drugih kazino iger (blackjack, ruleta …) zdaj ne delaj.

---

## Igra

- **Ime:** Kazino
- **id / mapa:** `kazino` → `games/kazino/` (avtomati v `games/kazino/machines/<id>.js`)
- **Kratek opis:** »Avtomati za žetone: brezplačni vrtljaji, bonus igre in skupni jackpot med prijatelji. Brez pravega denarja.«
- **Način:** `single` · **igralcev:** 1 · **oznake:** `kazino`, `sreča`
- **Rezultat / lestvica:** največji posamezen dobitek (v žetonih) in največ žetonov — **iz strežnika**, ne prek `hub.submitScore`
  (glej »Varnost«).

### Žetoni (🎰) — ločena valuta
- Denarnica v tabeli `kazino_wallets` (glej SQL). Kovanci in žetoni se **nikoli** ne seštevajo.
- **Dnevni dvig:** ob prvem obisku dneva (po `private.mg_today()`) se stanje dvigne na **1.000**, če je nižje. Nihče ne
  more zares bankrotirati. Ob dvigu kratek prikaz »Dnevni žetoni«.
- **Menjava kovanci → žetoni (samo v to smer):** npr. 20 kovancev → 1.000 žetonov, največ 3-krat na dan. Gre prek RPC,
  vpis v `coin_ledger` z razlogom `kazino`. **Žetoni → kovanci ne obstaja** (ne dodajaj nikjer, tudi ne posredno, npr. prek
  nalog z nagrado v kovancih za »dobi X žetonov«).
- Prikaz stanja žetonov v glavi kazina; formatiraj kot `fmtCoins` (1.240).

### Prvi avtomat (predlog — tema in številke so tvoja odločitev, zapiši jih v README)
**»Zlatorogov zaklad«** (slovenska pripovedka, lastna grafika, brez posnemanja obstoječih avtomatov ali znamk).
- 5 kolutov × 3 vrstice, 20 linij (ali 243 načinov — izberi, kar je lažje razložiti in razširiti).
- Simboli (predlog): nizki — planika, lectovo srce, potica, kranjska klobasa; visoki — kozolec, Triglav, zlatnik;
  **Wild = Zlatorog**; **Scatter = zlati rog**; **Bonus = skrinja**.
- **Zabavne funkcije (vse obvezne):**
  1. **Razširjeni wild:** Zlatorog na kolutih 2–4 se razširi čez cel kolut (animacija skoka).
  2. **Brezplačni vrtljaji:** 3 / 4 / 5 scatterjev → 10 / 15 / 20 vrtljajev z **naraščajočim množiteljem** (×1, ob vsakem
     dobitku +1, največ ×10) in **lepljivimi wildi** (ostanejo do konca). Ponovna sprožitev (+5 vrtljajev) ob 3+ scatterjih.
     Vložek je zaklenjen na vložek, ki je sprožil funkcijo. Ob koncu povzetek »Skupaj v brezplačnih vrtljajih: X«.
  3. **Bonus »Zakladi Triglava«:** 3 skrinje na kolutih 1, 3, 5 → izbiraš 3 od 12 kamnov (×vložek nagrade, eden je
     »+ dodatna izbira«). **Izid izračuna strežnik ob sprožitvi**, klik je le razkritje (zapiši v README, da je izbira kozmetična).
  4. **Skupni jackpot med prijatelji:** 1 % vsakega vložka gre v skupen bazen (`kazino_jackpot`, začetek npr. 10.000).
     Zelo redka naključna sprožitev (verjetnost raste z vložkom). Ob zadetku toast vsem, ki so v kazinu (realtime kanal ali
     prikaz »Zadnji jackpot: <ime>, X žetonov, pred 2 h« ob odprtju). Bazen se ponastavi na začetno vrednost.
- **Občutek:** animirano vrtenje s postopnim ustavljanjem kolutov, poudarek dobitnih linij, stopnje velikih dobitkov
  (»Velik dobitek« ×15, »Mega« ×40, »Epski« ×100) s števcem, ki teče, zvok (WebAudio, gumb za izklop), `prefers-reduced-motion`.
- **Kontrole:** vložek 10 / 20 / 50 / 100 / 200 / 500, gumb Vrti (tudi preslednica), **samodejno vrtenje** 10 / 25 / 50, ki se
  ustavi ob funkciji ali velikem dobitku, »Hitro« (krajše animacije). Paytable/pravila v `ui.modal`.
- **Uglasitev:** ciljni RTP **95–96 %** (vključno z jackpotom in funkcijami), dobitek na ~1 od 4 vrtljajev, brezplačni vrtljaji
  v povprečju na ~150 vrtljajev, bonus na ~200. Preveri s simulacijo (glej Testi). Brez umetnih »skoraj zadetkov«: koluti
  so pošteni trakovi/uteži, ne nameščamo scatterjev tik nad linijo za učinek. Napetost na zadnjem kolutu (počasnejše ustavljanje
  ob 2 scatterjih) je OK, ker odraža resnično možnost.

### Odprtost za nove avtomate
- `games/kazino/` je **predsoba** s karticami avtomatov (zdaj ena, plus »Kmalu …« kartica), vsak avtomat je
  `games/kazino/machines/<id>.js` (podatki: koluti/uteži, linije, izplačilna tabela, seznam funkcij s parametri, tema).
- Skupni **motor** `games/kazino/engine/` (čista logika): izžreb mreže iz semena, ocenitev linij, funkcije kot imenovani
  vtičniki (`expandingWild`, `freeSpins`, `stickyWilds`, `pickBonus`, `jackpot` …). Nov avtomat ponovno uporabi obstoječe
  funkcije ali doda novo (JS + SQL).
- Izris (`games/kazino/render/`) je ločen od motorja; tema avtomata določi simbole/barve, postavitev mreže je parametrizirana
  (5×3 zdaj, naj ne bo trdo zakodirano, da kasneje deluje tudi 5×4 ali 6×5).
- V `games/kazino/README.md` razdelek **»Kako dodam nov avtomat«** (koraki, kaj mora biti v SQL, kako poženem simulacijo RTP).

### Kozmetika za žetone (majhen obseg)
- 4–6 predmetov, ki jih **ni mogoče kupiti s kovanci**: npr. okvir »Zlati rog« (epsko), naslov »High roller« (legendarno),
  značka 🎰, ozadje »Kazino noč«, učinek ob zmagi »Dež zlatnikov«. Cene tako, da jih aktiven igralec dobi v 1–3 tednih.
- V `shop_items` dodaj stolpec `currency text not null default 'coins' check (currency in ('coins','chips'))` (idempotentno),
  `buy_item` za `chips` odšteje iz `kazino_wallets` (in vpiše v dnevnik žetonov), dnevna ponudba naj žetonskih predmetov ne
  vključuje. Katalog v `shared/cosmetics.js` dobi polje `currency`, `tools/shop-sql.mjs` in test »katalog = SQL« ga upoštevata.
- V trgovini (`shop.js`) ločen razdelek/zavihek »Kazino« s ceno v 🎰 in stanjem žetonov.

### Dosežki (vsaj 5), naloge, XP
- Npr. `kazino:prvi-vrtljaj`, `kazino:brezplacni` (sproži brezplačne vrtljaje), `kazino:mega` (Mega dobitek),
  `kazino:x10` (množitelj ×10 v brezplačnih vrtljajih), `kazino:jackpot` (zadeni skupni jackpot).
- `hub.reportGame({ won: false, players: 1 })` **ne po vsakem vrtljaju**, ampak enkrat na 25 vrtljajev (sicer kazino postane
  kmetija kovancev); dnevne meje v `report_game` ostanejo, kot so.
- Naloge v `games.json` samo za dogodke, ne za količino žetonov (npr. »Sproži brezplačne vrtljaje v Kazinu«).
- XP skromno (npr. 5 XP na 25 vrtljajev, 25 za funkcijo) prek `hub.awardXp`.

---

## Varnost (najpomembnejši del)

Stran je še naprej statična na GitHub Pages; **ves izračun teče v Supabaseu (Postgres funkcije)**, ki ga hub že uporablja —
noben nov strežnik ni potreben. Klient izida **ne izračuna in ne pošlje**, samo prikaže, kar vrne RPC.

- `supabase/games/kazino.sql` (idempotentno, RLS vklopljen, tabele s predpono `kazino_`):
  - `kazino_wallets` (user_id pk, chips, refill_day, exchanges_today/day, stats jsonb: spins, wagered, won, biggest_win,
    biggest_mult), `kazino_sessions` ali stolpec s stanjem funkcij na avtomat (preostali brezplačni vrtljaji, zaklenjen vložek,
    množitelj, lepljivi wildi, čakajoč bonus), `kazino_jackpot` (en bazen), `kazino_log` (dnevnik vrtljajev z omejenim
    hranjenjem, npr. zadnjih 7 dni — za preverjanje in statistiko), `kazino_machines` (id, config jsonb, active).
  - Branje: igralec vidi svojo denarnico in stanje; lestvica prek `security invoker` ovojnice ali pogleda z le imenom in
    statistiko (ne celotnega dnevnika drugih).
  - **Pisanja v te tabele s klienta ni.** Vse prek `private.*` `security definer` funkcij z `public` ovojnicami, kot drugje v shemi:
    `kazino_state()` (stanje + dnevni dvig), `kazino_spin(p_machine, p_bet)`, `kazino_bonus_reveal(p_machine)`,
    `kazino_exchange()`, `kazino_leaderboard()`.
- `kazino_spin`: zaklene vrstico denarnice (`for update`), preveri vložek (dovoljene vrednosti, dovolj žetonov; v brezplačnih
  vrtljajih vložek iz stanja), **seme iz `extensions.gen_random_bytes`** (pgcrypto), izračuna izid, posodobi stanje, jackpot in
  statistiko v isti transakciji in vrne celoten izid (mreža, dobitne linije, dogodki funkcij, novo stanje).
  Preprosta omejitev hitrosti (npr. ne več kot ~5 vrtljajev na sekundo, X na dan) proti skriptam.
- **En motor, dve izvedbi, preverjeno enaki:** izračun je **determinističen iz semena** (lasten PRNG, npr. mulberry32 prek
  obstoječega `private.mg_imul`). JS motor (`games/kazino/engine/`) je referenčna izvedba za simulacijo in teste; plpgsql
  `private.kazino_eval(p_config jsonb, p_seed bigint, p_state jsonb)` počne isto. Konfiguracija avtomata je **en vir resnice**
  v `machines/<id>.js`; `tools/kazino-sql.mjs` iz nje ustvari SQL blok za `kazino_machines` (kot `tools/shop-sql.mjs`).
  Test enakosti: za ~200 fiksnih semen primerjaj JS izid in `kazino_eval` (prek Supabase MCP `execute_sql`; rezultat
  shrani kot `tests/kazino-golden.json`, da node test potem preverja JS proti njemu).
- Po spremembi sheme poženi `get_advisors` (security + performance) in popravi opozorila.

### Brez offline načina (izjema od pravila v CLAUDE.md)
Kazino **ne podpira** `?offline=1` (žetoni brez strežnika nimajo smisla in bi bili goljufija). V offline načinu ali brez
prijave pokaži prijazno sporočilo »Kazino deluje samo s povezavo« (in kartica na dashboardu enako). Lokalni adapter naj
ob klicu kazino RPC-jev vrže jasno napako, ne tiho ponareja izidov. Izjemo zapiši v `CLAUDE.md` (razdelek Pravila) in v
`shared/README.md`. Dashboard in testi morajo v offline načinu še vedno delovati brez napak v konzoli.

---

## Fiksni del

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov. Vprašaj samo, če si
res blokiran. Sproti vodi `PROGRESS.md` (sekcija »Kazino«: načrt s kljukicami, dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md`, `shared/README.md`, `shared/economy.js`, `PROGRESS.md` (ekonomija, trgovina).
2. `supabase/schema.sql` — `grant_coins`, `buy_item`, `report_game`, `mg_imul`/`mg_hash`, vzorec `private`/`public` funkcij.
3. `shared/cosmetics.js`, `tools/shop-sql.mjs`, `shop.js` — kako dodati predmete in drugo valuto.
4. `games/reakcija/` kot referenčno igro za `hub.init`, `ui.header`, `ui.modal`, `ui.toast`.

### Tehnično
- Brez build koraka, ES moduli, relativne poti, besedila v slovenščini, `<body class="mg">`, `../../shared/ui.css` in
  `cosmetics.css`. Grafika simbolov: SVG ali canvas (lastna), brez zunanjih slik z neznano licenco.
- Telefon (portret 375 px: mreža čez širino, velik gumb Vrti spodaj) in namizje.
- Vnos v `games.json` (`status: "live"`, ikona 🎰) in v glavni `README.md` (seznam iger, »Struktura«).

### Testi
- Čisti motor v `tests/tests.js`: ocenitev linij, wild/scatter, vsaka funkcija na ročno sestavljenih mrežah, determinizem
  semena, primerjava z `tests/kazino-golden.json`.
- `tests/kazino-sim.js` (kot `economy-sim.js`): ≥ 1.000.000 vrtljajev v nodu → RTP, pogostost dobitkov, pogostost in povprečje
  funkcij, največji dobitek, delež RTP po virih (linije / brezplačni / bonus / jackpot). Test pade, če RTP ni v 94,5–96,5 %.
  Rezultate zapiši v `games/kazino/README.md`.
- Simulacija ekonomije: preveri, da menjava kovanci → žetoni in kozmetika za žetone ne spremenita kovančne ekonomije
  (kovanci samo odtekajo v kazino, nikoli ne pritekajo).

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); preizkusi na Supabaseu (prijavljen igralec, `?igralec=2`
   za drugega igralca: jackpot in lestvica se vidita pri obeh).
2. Konzola brez napak v kazinu, trgovini in na dashboardu; tudi z `?offline=1` (sporočilo, brez napak).
3. `node tests/run-node.mjs`, `tests.html` in simulacija uspešni.
4. Ročno: dnevni dvig, vrtenje, samodejno vrtenje, sprožitev brezplačnih vrtljajev in bonusa (za test lahko začasno
   uporabiš `kazino_eval` s fiksnim semenom prek MCP — **ne** dodajaj klientske »debug« poti, ki bi obšla strežnik), menjava,
   nakup žetonskega predmeta, oprema. Poskusi goljufati iz konzole (neveljaven vložek, `update` na `kazino_wallets`, spin brez
   žetonov) — vse mora biti zavrnjeno.
5. Telefon (375×812) in namizje: posnemi zaslone, sam jih preglej in popravi.
6. Posodobi `PROGRESS.md` in **stanje prompta** (vrh prompta → ✅ s commitom, vrstica in seznam »Kaj lahko poženem zdaj« v
   `prompts/README.md`, oznaka pri točki »Kazino« v `PREDLOGI-IGER.md`).
7. Pospravi: `preview_stop`, zapri zavihke. **Commit** na `main` z opisnim sporočilom v slovenščini. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, RTP iz simulacije, kaj moram (če kaj) narediti v Supabaseu in kaj ni
bilo preverjeno.
