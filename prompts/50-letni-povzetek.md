# Prompt za AI agenta: Letni povzetek »Tvoje leto v mini igrah«

> **Stanje:** ⬜ čaka — predpogoj 49 ✅ (dnevnik `play_log`, `hub.getPlayLog`); narejeno naj bo **do ~20. 12. 2026**, prikaz od 26. 12. (točka 65 v `PREDLOGI-IGER.md`)

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/50-letni-povzetek.md in ga v celoti izvedi.«**
>
> Ozadje: uporabnik (29. 11. 2026) želi ob koncu leta zgodbo v slogu »Wrapped«: kaj je kdo igral, rekordi, nizi,
> s kom je največ igral, in skupni pregled za celo družbo. Prompt 49 je dodal tabelo `play_log` (vsaka odigrana igra);
> za čas pred njo so na voljo le `game_scores`, `coin_ledger`, `achievements`, `xp_log`, `inventory`, `profiles`.

---

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija »Letni povzetek«: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

## Najprej preberi
1. `CLAUDE.md`, `shared/README.md`.
2. `supabase/schema.sql`: `play_log` (iz prompta 49), `game_scores`, `coin_ledger` (pozor: vrstice `reason = 'game'`
   so le do dnevne meje, zato niso popoln seznam iger), `achievements`, `xp_log`, `inventory`, `profiles`
   (`streak`, `best_streak`), `rooms`/`room_players` (se čistijo — niso zanesljiv vir).
3. `dashboard.js`, `shared/ui.js` (`ui.avatar`, `ui.who`, `ui.modal`), `games.json` (imena in ikone iger).

## Viri podatkov in pošteni približki
- **Od uvedbe `play_log`:** natančno število iger, igre po igri, ure, dnevi, zmage, soigralci (ista `room` koda).
- **Pred tem:** število iger ≈ `game_scores` + `coin_ledger.game` (vzemi večje po dnevu in igri, ne seštevaj obeh),
  najljubša igra iz istega približka; soigralcev za to obdobje ni — povej to v besedilu (»od decembra …«), ne izmišljuj.
- Na vsakem diapozitivu, ki temelji na približku, majhna opomba »ocena«. Raje izpusti diapozitiv kot pokaži napačen podatek.

## Kaj zgraditi

### 1. SQL (`supabase/schema.sql`, idempotentno)
- `private.year_recap(p_year int)` + `public` ovojnica: vrne JSON **samo za klicatelja** (`auth.uid()`):
  `games`, `days_played`, `by_game` (top 5: igra, število, rekord), `best_streak`, `top_hour`, `top_weekday`,
  `wins_mp`, `coins_earned`, `coins_spent`, `items_bought`, `achievements` (število + najredkejši: najmanj igralcev ga ima),
  `xp_gained`, `level_start/level_end`, `best_scores` (najboljše mesto na lestvici vseh časov po igri),
  `mates` (top 3 soigralci po skupnih sobah iz `play_log`; vrni `id`, vzdevek, avatar, `equipped`, število),
  `first_game` (datum in igra), `estimated: true|false` po poljih.
- `private.group_recap(p_year int)` + ovojnica: skupni pregled brez zasebnih podrobnosti: skupaj iger, najbolj priljubljena
  igra, »najbolj zagnan« (največ dni), »nočna ptica« (največ iger po 22:00), »rekorder« (največ prvih mest), igralci z
  `equipped` za prikaz. Samo igralci, ki so v letu igrali vsaj 5 iger.
- Funkciji naj bosta hitri (indeksi že obstajajo ali jih dodaj); preizkusi z `explain` in `get_advisors`.
- Migracijo poženi prek Supabase MCP.

### 2. Logika: `shared/recap.js` (čista, s testi)
- `buildSlides(recap, group, games)` → seznam diapozitivov `{ id, title, big, sub, note, color }` z besedili v
  slovenščini (pravilne sklanjatve: 1 igra, 2 igri, 3 igre, 5 iger — dodaj `plural()` v `shared/util.js`, če ga ni).
- Izpusti diapozitive brez podatkov; igralec z manj kot 5 igrami dobi kratko različico (»Komaj si začel …«).
- Offline adapter: izračun istih podatkov iz lokalnega `db:play_log`, lokalnih lestvic in dosežkov.

### 3. Stran `recap.html` (+ `recap.js`, `recap.css`)
- Celozaslonska zgodba: **tap/klik desno = naprej, levo = nazaj**, puščice na tipkovnici, progresne črtice na vrhu,
  samodejno naprej po ~6 s (pavza ob držanju). Velike številke z animacijo štetja, barvno ozadje po diapozitivu,
  spoštuje `prefers-reduced-motion`.
- Predlagani diapozitivi (vrstni red po presoji): uvod z avatarjem (`ui.avatar` s kozmetiko) → število iger in dni →
  najljubša igra (+ top 5) → najboljši rekord / mesto na lestvici → najdaljši niz dni → tvoja ura in dan v tednu →
  soigralci (avatarji top 3) → kovanci in najdražji nakup → dosežki in najredkejši → nivo na začetku in koncu →
  **skupni pregled družbe** (nagrade »najbolj zagnan«, »nočna ptica«, »rekorder«) → zaključna kartica.
- **Zaključna kartica za deljenje:** canvas → PNG (1080×1920), z avatarjem, petimi ključnimi številkami in letom;
  gumb »Shrani sliko« (prenos) in »Deli« (`navigator.share` s sliko, kjer obstaja). Brez zunanjih knjižnic.
- Leto: privzeto tekoče; `?leto=2026`. Testni datum `?datum=…` samo z `?offline=1`.

### 4. Dashboard in nagrada
- Od **26. 12. do 15. 1.** na vrhu dashboarda pasica »🎁 Tvoje leto 2026 je pripravljeno« → `recap.html`.
  Pred 26. 12. nič (ali skrito z `?offline=1&datum=` za test).
- Ob prvem ogledu do konca: dosežek huba »Pogled nazaj« (`hub.unlock`, +15 kovancev po obstoječem pravilu) in
  kozmetika **»Letnik 2026«** (značka, `price: 0`, `unlock: { achievement: 'hub:pogled-nazaj' }` — preveri, kako se
  imenujejo dosežki huba, in uskladi `cosmetics.js` + `node tools/shop-sql.mjs --write`).

## Testi (`tests/tests.js`)
- `buildSlides` za: novega igralca (0–4 igre), povprečnega, igralca samo s podatki pred `play_log` (ocene), igralca
  brez soigralcev; sklanjatve števil; izpuščanje praznih diapozitivov.
- Lokalni adapter: `yearRecap` iz fiksnega dnevnika vrne pričakovane vrednosti (najljubša igra, niz, ura).
- Determinističen izris kartice (velikost canvasa, ni napak brez pisav).

## Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124).
2. Konzola brez napak na dashboardu in v `recap.html`.
3. `node tests/run-node.mjs` in `tests.html`.
4. `?offline=1&datum=2026-12-27` z umetno napolnjenim lokalnim dnevnikom (napiši pomočnika za testne podatke v
   `tests/` ali za `?debug=1`) in brez podatkov; na Supabaseu (če imaš MCP) poženi `year_recap` za svoj račun.
5. Telefon (375×812) in namizje: posnemi zaslone vseh diapozitivov in kartice, sam jih preglej in popravi.
6. Posodobi `shared/README.md`, `README.md` (»Struktura«), `PROGRESS.md` in stanje prompta (vrh prompta → ✅ s commitom,
   `prompts/README.md` tabela in »Kaj lahko poženem zdaj«, točka 65 v `PREDLOGI-IGER.md`).
7. **Commit** na `main` z opisnim sporočilom v slovenščini. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, kateri podatki so ocene, kaj (če kaj) moram narediti v
Supabaseu in kaj ni bilo preverjeno.
