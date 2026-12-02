# Kazino

Avtomati za **žetone 🎰** (ločena valuta, brez pravega denarja). Izid vedno izračuna strežnik, igra ga samo prikaže.

- Dnevni dvig: ob prvem obisku dneva (ljubljanski čas) se stanje dvigne na 1.000, če je nižje.
- **Žetoni → kovanci ne obstaja in ne sme obstajati**, niti posredno.
- **Brez offline načina:** z `?offline=1` ali brez strežnika se pokaže »Kazino deluje samo s povezavo«.
- XP: 5 na 25 plačanih vrtljajev (takrat tudi en `reportGame`), 25 na brezplačne vrtljaje. Dosežka `prvi-vrtljaj`, `brezplacni`.

## Datoteke

| Pot | Vsebina |
|---|---|
| `engine/core.js` | čista logika: PRNG, žreb mreže, linije, `evalSpin`, `validateConfig` |
| `engine/features.js` | funkcije kot vtičniki: `freeSpins`, `stickyWilds`, `expandingWild` |
| `machines/<id>.js`, `machines/index.js` | konfiguracije avtomatov (en vir resnice) |
| `render/reels.js`, `render/themes.js` | izris kolutov (poljubna velikost mreže), grafika simbolov |
| `sound.js`, `sounds/` | Kenney (CC0) + sinteza WebAudio |
| `game.js`, `game.css`, `index.html` | predsoba, kontrole, zasloni |
| `../../supabase/games/kazino.sql` | tabele, motor v plpgsql, RPC `kazino_state`, `kazino_spin` |
| `../../tools/kazino-sql.mjs`, `kazino-golden.mjs` | konfiguracija → SQL, preverjanje enakosti JS = SQL |
| `../../tests/kazino.js`, `kazino-sim.js`, `kazino-golden.json` | testi, simulacija RTP, potrjeni izidi |

## Zlatorogov zaklad (v1)

5 × 3, 20 linij, dobitki od leve. Plačila so v konfiguraciji v **desetinah vložka** (24 = 2,4 × vložek), zato je vse celoštevilsko.

- **Zlatorog (wild)** na kolutih 2–4 se vedno razširi čez cel kolut. Nadomesti vse razen zlatega roga.
- **Zlati rog (scatter):** 3 / 4 / 5 → 2× / 10× / 50× vložek in 10 / 15 / 20 brezplačnih vrtljajev.
- **Brezplačni vrtljaji:** množitelj ×1, po vsakem dobitku +1, do ×10. Zlatorogi ostanejo do konca. 3+ rogovi dodajo 5 vrtljajev.
  Vložek je zaklenjen. Zgornja meja ene funkcije je 5.000 × vložek. Svoji, daljši trakovi (wildi so redkejši, ker ostanejo).
- **Skrinja** (simbol 9) je v seznamu, na trakovih je še ni — doda jo prompt 47.
- Koluti so pošteni: vsaka ustavitev na traku je enako verjetna. »Skoraj zadetkov« ni.
  Napetost na zadnjem kolutu se pokaže le, ko res manjka en rog.

### Simulacija (20.000.000 vrtljajev, `node tests/kazino-sim.js 20000000`)

| Mera | Vrednost |
|---|---|
| **RTP** | **95,5 %** (± 0,3; meritev z drugimi 60 mio. vrtljaji istega generatorja: 95,6 %) |
| linije (osnovna igra) | 58,3 % |
| zlati rogovi (plačilo) | 1,6 % |
| brezplačni vrtljaji | 35,6 % |
| dobitek | 1 na 3,77 vrtljaja |
| brezplačni vrtljaji | 1 na 152 vrtljajev, povprečno 54 × vložek, mediana 13 × |
| dolžina funkcije | 10,3 vrtljaja; ponovna sprožitev v 0,24 % funkcij |
| največ | 5.050 × vložek (zgornja meja funkcije + sprožitveni dobitek) |
| v osnovni igri: Velik / Mega / Epski | 1 na 254 / 2.863 / 47.393 |

Test teče s 3 mio. vrtljaji in fiksnim semenom (94,55 %, standardni odmik 0,8 o. t.). Varianca je visoka, zato za uglaševanje vedno
uporabi vsaj 20 mio. vrtljajev.

**Načrt za 47:** bonus približno 3 %, jackpot 1 %. Osnovna igra in brezplačni skupaj naj takrat padejo na 91–92 %.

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
