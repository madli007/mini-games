# Kazino

Avtomati za **žetone 🎰** (ločena valuta, brez pravega denarja). Izid vedno izračuna strežnik, igra ga samo prikaže.

- Dnevni dvig: ob prvem obisku dneva (ljubljanski čas) se stanje dvigne na 1.000, če je nižje.
- Menjava: 20 kovancev → 1.000 žetonov, največ 3-krat na dan (`kazino_exchange`, pravila tudi v `shared/economy.js`: `EXCHANGE`).
- Z žetoni se kupi 6 predmetov v trgovini (zavihek »Kazino«). S kovanci jih ni mogoče kupiti.
- **Žetoni → kovanci ne obstaja in ne sme obstajati**, niti posredno.
- **Brez offline načina:** z `?offline=1` ali brez strežnika se pokaže »Kazino deluje samo s povezavo«.
- XP: 5 na 25 plačanih vrtljajev (takrat tudi en `reportGame`), 25 na brezplačne vrtljaje in 25 na bonus.

## Datoteke

| Pot | Vsebina |
|---|---|
| `engine/core.js` | čista logika: PRNG, žreb mreže, linije, `evalSpin`, `validateConfig` |
| `engine/features.js` | funkcije kot vtičniki: `freeSpins`, `stickyWilds`, `expandingWild`, `pickBonus`, `jackpot` |
| `machines/<id>.js`, `machines/index.js` | konfiguracije avtomatov (en vir resnice) |
| `render/reels.js`, `render/themes.js` | izris kolutov (poljubna velikost mreže), grafika simbolov |
| `render/bonus.js` | zaslon bonusa z izbiro |
| `render/art.js`, `art/` | AI slike (simboli, wild čez kolut, ozadja) čez SVG rezervo; opisi `art/opisi.js`, pregled `art/pregled.html` |
| `sound.js`, `sounds/` | Kenney (CC0) + sinteza WebAudio; AI podlaga (`scene`: predsoba, igra, prosti) in fanfare (`fanfare`: mega, epic, jackpot; brez posnetka stari zvok), stikalo vse → brez glasbe → nič |
| `zvok/zvok.config.js` | seznam AI posnetkov (`tools/zvok.mjs`), v `sounds/index.js` so le ti |
| `game.js`, `game.css`, `index.html` | predsoba, kontrole, zasloni |
| `../../supabase/games/kazino.sql` | tabele, motor v plpgsql, RPC `kazino_state`, `kazino_spin`, `kazino_bonus_reveal`, `kazino_jackpot`, `kazino_leaderboard` |
| `../../tools/kazino-sql.mjs`, `kazino-golden.mjs` | konfiguracija → SQL, preverjanje enakosti JS = SQL |
| `../../tests/kazino.js`, `kazino-sim.js`, `kazino-golden.json` | testi, simulacija RTP, potrjeni izidi |

## Zlatorogov zaklad (v2)

5 × 3, 20 linij, dobitki od leve. Plačila so v konfiguraciji v **desetinah vložka** (24 = 2,4 × vložek), zato je vse celoštevilsko.

- **Zlatorog (wild)** na kolutih 2–4 se vedno razširi čez cel kolut. Nadomesti vse razen zlatega roga.
- **Zlati rog (scatter):** 3 / 4 / 5 → 2× / 10× / 50× vložek in 10 / 15 / 20 brezplačnih vrtljajev.
- **Brezplačni vrtljaji:** množitelj ×1, po vsakem dobitku +1, do ×10. Zlatorogi ostanejo do konca. 3+ rogovi dodajo 5 vrtljajev.
  Vložek je zaklenjen. Zgornja meja ene funkcije je 5.000 × vložek. Svoji, daljši trakovi (wildi so redkejši, ker ostanejo).
- **Skrinja** (simbol 9, samo osnovna igra, koluti 1, 3 in 5): ena na vsakem od teh kolutov odpre bonus.
- Koluti so pošteni: vsaka ustavitev na traku je enako verjetna. »Skoraj zadetkov« ni.
  Napetost na zadnjem kolutu se pokaže le, ko res manjka en rog.

### Bonus »Zakladi Triglava« (`pickBonus`)

- Izbereš 3 od 12 kamnov. Nagrade v × vložek: 6 × 0,5, 2 × 1, 2 × 1,5 in 10. En kamen ne porabi izbire in doda še eno.
- **Izbira je kozmetična:** strežnik ob sprožitvi premeša kamne iz semena vrtljaja; k-ta izbira razkrije k-to nagrado, ne glede na
  to, kateri kamen klikneš. Znesek je določen vnaprej, zato ga prek konzole ni mogoče izboljšati.
- Nerazkritih nagrad RPC-ji ne vračajo. Igralec jih lahko prebere iz svoje vrstice v `kazino_machine_state`, a mu to nič ne pomaga.
- Čakajoč bonus je v stanju avtomata, zato preživi osvežitev. Dokler čaka, `kazino_spin` vrne `bonus_pending`.
- **V brezplačnih vrtljajih bonusa ni** (na njihovih trakovih ni skrinj): tam je vložek zaklenjen in se zmaga ne meša z drugo funkcijo.
  Bonus in brezplačni vrtljaji se ne moreta sprožiti hkrati, ker je v enem oknu največ en poseben simbol.

### Skupni jackpot (`jackpot`)

- 1 % vsakega plačanega vložka gre v `kazino_jackpot` (v stotinkah žetona; začetek 10.000 žetonov).
- Možnost zadetka je vložek × 429 / 2³²: 1 na 200.000 pri vložku 50, 1 na 20.000 pri 500. RTP je pri vseh vložkih enak.
- Vrtljaj zaklene denarnico, nato vrstico bazena (`for update`), vse v isti transakciji. Drugi hkratni zadetek zato počaka in dobi že
  ponastavljen bazen.
- Obvestilo: `postgres_changes` (INSERT) na `kazino_jackpot_wins`. Klient te tabele ne more pisati; sporočilo je le znak, podatke
  vedno prebere RPC `kazino_jackpot`. Rezerva: osvežitev na 30 s.

### Lestvica, dosežki, naloge

- `kazino_leaderboard()`: profil, žetoni in največji dobitek / množitelj / stanje (zdaj, ta teden, ves čas). Teden = ponedeljek v Ljubljani.
  »Največ žetonov« se meri ob vrtljajih in bonusih. Množitelj je brez jackpota.
- Dosežki: `prvi-vrtljaj`, `brezplacni`, `mega`, `x10`, `bonus`, `polna-skrinja`, `jackpot`.
- Naloge (`games.json`): dogodka `kazino:free` (dnevna, od 3. 12. 2026) in `kazino:bonus` (tedenska, od 7. 12. 2026). Nikoli za količino žetonov.

### Simulacija (40.000.000 vrtljajev, seme 2026)

| Mera | Vrednost |
|---|---|
| **RTP** | **95,4 %** (± 0,2 standardni odmik) |
| linije (osnovna igra) | 54,5 % |
| zlati rogovi (plačilo) | 1,6 % |
| brezplačni vrtljaji | 35,5 % |
| bonus | 2,7 % |
| jackpot (izračunan: 1 % + začetna vrednost) | 1,1 % |
| dobitek | 1 na 3,90 vrtljaja |
| brezplačni vrtljaji | 1 na 152, povprečno 54 × vložek, mediana 13 × |
| bonus | 1 na 199, povprečno 5,3 × vložek; najvišja nagrada v 1 od 3,4 bonusa |
| jackpot | 1 na 200.000 pri vložku 50 (v simulaciji 213 zadetkov) |
| največ (brez jackpota) | 5.050 × vložek |

Drugo seme, 20 mio.: 95,9 %. Test teče s 3 mio. vrtljaji (94,9 %, standardni odmik 0,8 o. t.). Varianca je visoka, zato za uglaševanje
vedno uporabi vsaj 20 mio. vrtljajev.

## Grafika

Simboli in ozadja so slike iz Codexa (`node tools/art.mjs … kazino/simboli|kazino/visoki|kazino/ozadja`, potek v `CLAUDE.md` → »Grafika z AI«).
SVG v `render/themes.js` in CSS prelivi ostanejo **rezerva**: slika se pokaže šele, ko se naloži. Simboli imajo prozorno ozadje
(`spec.alpha`, `tools/art.mjs` opozori, če alfe ni). Napisa WILD in BONUS ter okvir razširjenega wilda nariše igra čez sliko.
Igralec v »Pravilih« izbere **Slike / Klasična** (lokalno, `kazino:art`). Pregled brez prijave: `art/pregled.html`.
Nov avtomat: svoje podmape v `art/`, `art: '<id>'` v temi in vnos v `SETS` v `render/art.js`.

## Trgovina za žetone

Predmeti so v `shared/cosmetics.js` z `currency: 'chips'`. Nikoli niso v dnevni ponudbi. Kupi jih isti RPC `buy_item`, ki žetone
odšteje prek `private.kazino_spend`. Menjave in nakupi se zapišejo v `kazino_ledger`, ki se ne briše (`kazino_log` se po 7 dneh).

Dan, ko lahko igralec kupi predmet, če varčuje samo zanj (mediana, 400 ponovitev, 200 vrtljajev na dan;
`node tests/kazino-sim.js`):

| Predmet | Cena 🎰 | vložek 10, 3 menjave | **vložek 20, 3 menjave** | vložek 50, 3 menjave | vložek 20, 1 menjava | samo menja, ne vrti |
|---|---|---|---|---|---|---|
| značka Avtomat | 10.000 | 4 | **4** | 4 | 12 | 3 |
| ozadje Kazino noč | 15.000 | 5 | **6** | 7 | 19 | 5 |
| pasica Zlatorogov zaklad | 20.000 | 7 | **8** | 9 | 25 | 7 |
| učinek Dež zlatnikov | 25.000 | 9 | **10** | 11 | 31 | 8 |
| okvir Zlati rog | 35.000 | 12 | **14** | 15 | 46 | 12 |
| naslov High roller | 45.000 | 16 | **17** | 19 | 58 | 15 |

Aktiven igralec porabi 60 kovancev na dan za menjavo. Brez menjave najcenejši predmet vzame približno en mesec, najdražjega
v 60 dneh večina ne doseže. Razpon pri vložku 20 in 3 menjavah: High roller med 11. in 23. dnem (10.–90. percentil).

## Varnost

- Klient pošlje le avtomat in vložek. `kazino_spin` zaklene denarnico, preveri vložek, vzame seme iz `extensions.gen_random_bytes`,
  izračuna izid ter v isti transakciji shrani žetone, stanje funkcij, statistiko in dnevnik.
- Tabele `kazino_*`: igralec bere le svoje vrstice (konfiguracije so javne), piše nihče. Največ 5 vrtljajev na sekundo in 5.000 na dan.
- Stanje brezplačnih vrtljajev je na strežniku, zato preživi osvežitev. Drug vložek med njimi je zavrnjen (`bad_bet`).
- Dnevnik se briše po 7 dneh (`pg_cron`: `kazino_cleanup`).

## Kako dodam nov avtomat

1. `machines/<id>.js` s `CONFIG` in `META` (vzorec `zlatorog.js`), vpis v `machines/index.js`.
2. Tema v `render/themes.js` (simboli 100 × 100 v vrstnem redu `symbols`, `tall` za razširjeni wild).
   Barvni prelivi s predpono `kz` so v `DEFS`.
3. `validateConfig` zahteva: v enem oknu traku največ en poseben simbol (wild ali scatter); vložki so večkratniki 10.
4. `node tests/kazino-sim.js 20000000` in uglaševanje trakov/plačil do 94,5–96,5 %.
5. `node tools/kazino-sql.mjs --write`, blok `KAZINO_MACHINES` poženi v Supabaseu.
6. Golden test (spodaj).

## Kako dodam novo funkcijo

1. **JS:** nov vtičnik v `engine/features.js` s kavlji `before`, `afterGrid`, `evaluate`, `afterSpin` (vsi neobvezni).
   Stanje hrani v `ctx.state[<tip>]` (vedno ga zamenja), naključje jemlje samo iz `ctx.rng`, dogodke dodaja v `ctx.events`.
2. **SQL:** `private.kazino_f_<tip z malimi črkami>(p_hook, ctx, feat, cfg)` v `kazino.sql` z isto logiko in z istim vrstnim redom
   naključnih števil (`private.kazino_next(ctx.a)`, novo stanje zapiši v `ctx.a`). Ne pozabi `revoke … from public, anon, authenticated`.
   Jedro (`kazino_eval`, `evalSpin`) se ne spremeni: funkcije kliče po imenu iz `cfg.features`.
3. Vpis v `features` avtomata. Vrstni red v seznamu je vrstni red klicev (`freeSpins` pred `stickyWilds`, da ta ve, ali se je končalo).
4. Če funkcija potrebuje odločitev igralca ali skupni bazen, doda svoj RPC in preverjanje v `kazino_spin`.
5. Prikaz dogodka v `game.js`, test na ročni mreži v `tests/kazino.js`.

## Golden test (JS = SQL)

1. Povečaj `v` v konfiguraciji, poženi SQL v Supabaseu.
2. `node tools/kazino-golden.mjs` izpiše poizvedbo in pričakovan md5. Poženi jo v Supabaseu.
3. Če se število primerov in md5 ujemata, so vsi izidi enaki znak za znakom: `node tools/kazino-golden.mjs --write`.
