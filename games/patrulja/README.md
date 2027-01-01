# Letalska patrulja (`games/patrulja/`)

Navpični strelec v slogu C64: propelersko letalo **Lastovka** Obalne patrulje nad Sinjim otočjem proti Škrlatni armadi.
Igralni občutek je navdihnjen s C64 različico arkadne klasike iz 40-ih let (formacije, napadi od zadaj, salto,
nadgradnje iz posebne formacije); ime, svet, letala, šefi, nivoji, sprite-i in melodije so naši. Prompt:
`prompts/58-patrulja.md` (1. del), nadaljevanje `prompts/59-patrulja-coop.md`.

## Igranje

| | Tipkovnica | Igralni plošček | Dotik |
|---|---|---|---|
| Letenje | puščice / WASD | levi ploščnik, smerni gumbi | vleci kjerkoli po polju (relativno, občutljivost v nastavitvah) |
| Streljanje | preslednica ali J (drži) | A ali RT | samodejno, dokler vlečeš |
| Salto | K ali Shift | B, X ali LT | gumb **SALTO** spodaj desno |
| Pavza | P ali Esc | Start | gumb ⏸ |

- **Salto** (3 na nivo, največ 9): 72 sličic nedotakljivosti, letalo se zavrti nad sabo; neporabljeni salti na pristanku dajo po 1000 točk.
- **Nadgradnje:** sestreli **celo označeno formacijo** (5 os z rumenim robom) → pade značka. Vrstni red v nivoju je določen
  (`badges`): **2× strel** (dvojni), **Spremljevalca** (krilni letali, vsak prestreže en zadetek), **Pahljača** (3-smerni strel).
  Ob zadetku izgubiš eno stopnjo (pahljača → spremljevalca → dvojni), šele brez nadgradenj izgubiš letalo.
- **Življenja:** 3 na začetku, dodatno pri 20.000 in nato vsakih 50.000 točk.
- **Opozorila:** letala, ki pridejo od strani ali od zadaj, napove utripajoča puščica (36 sličic na 1. nivoju, nikoli manj kot 22).
- **Pristanek:** po vsakem nivoju letalo pristane na nosilki; seštevanje (delež sestreljenih, salti, brez zadetka) se da preskočiti.

## Načini

- **Kampanja** — nivoji 1–16, 3 življenja; po finalu zaključna sekvenca (potapljanje trdnjave, nosilka, ognjemet, statistika)
  in **2. krog** od 1. nivoja (`ROUND` v `balance.js`: izstrelki +18 %/krog do ×1,45, gostota valov +18 %/krog do ×1,4,
  točke ×2). Lestvici `kampanja` (točke) in `najdlje` (vrednost `(krog − 1)·16 + nivo`, prikaz »krog K · nivo N«).
- **Nadaljuj od nivoja N** — od najvišjega doseženega nivoja; ne gre na lestvico kampanje, šteje pa za lestvice nivojev (`nivo:N`).
- **Dnevni izziv** — generiran iz `hub.dailySeed()` (`daily.js`), enak za vse; šteje samo **prvi poskus** (označen ob začetku
  v `hub.writeSave`, torej na vseh napravah). Nadaljnji poskusi so vadba.
- **Trening** — izbran nivo (tudi dnevni), brez lestvice in kovancev, po želji neskončni salti.
- **Co-op (2, v živo)** — skupna kampanja od izbranega nivoja (≤ najvišji nivo hosta) ali dnevni nivo; lestvica `coop`
  (skupne točke), vsak vidi tudi svoje. Vsak ima svoja življenja in salte; kdor izgubi vsa, gleda in se vrne, ko drugi pobere
  značko **R** (rešitev, pade iz naslednje sestreljene formacije) ali na začetku naslednjega nivoja z 1 življenjem.
  Nadgradnje dobi, kdor pobere značko. Gostov hitbox je ×0,8 (`COOP.guestHit`) zaradi zakasnitve.
- **Dvoboj (2)** — isti seed (izbran nivo ali dnevni), vsak igra zase; nasprotnikov rezultat, odstotek in življenja 3 Hz,
  radar zgoraj desno. Zmaga več točk (+20 XP).
- **Patruljna tekma (3–10)** — isti nivo za vse, lestvica v živo ob strani; kdor izgubi vsa letala, gleda lestvico.
  Host lahko izbere **📺 Samo zaslon** (`?tv=1`): velika lestvica in ime vodilnega, host ne igra.
- **Posnetki z lestvice** — klik na vrstico lestvice *Dnevni* ali *Kampanja* predvaja ghost tega igralca (×1/×2, »Na šefa«).

## Nivoji

| # | Ime | Tema | Dolžina | Novo |
|---|---|---|---|---|
| 1 | Domači zaliv | zaliv | 66 s | ose v formacijah, sršen |
| 2 | Laguna svetilnikov | laguna | 72 s | galebi od zadaj, skupine sršenov |
| 3 | Ribiški otoki | otoki | 82 s | čmrlji, mini-šef **Kragulj** na koncu |
| 4 | Meglica | meglica | 70 s | čmrlji od zadaj, nizke ose; šef **Velikan** (4 motorji → kabina, 75 s) |
| 5 | Koralni greben | greben | 86 s | topovnjače na morju |
| 6 | Nevihta | nevihta | 88 s | dež in bliski (brez bliskov pri zmanjšanem gibanju) |
| 7 | Vulkanski otok | vulkan | 100 s | najdaljši nivo, Kragulj |
| 8 | Pred trdnjavo | trdnjava | 72 s | šef **Leteča trdnjava** (4 stolpi → hangar z osami → jedro, 100 s); trdnjava pobegne |
| 9 | Ledeno morje | led | 84 s | **Albatros** (hidroplan, odvrže mine), plavajoče **mine** |
| 10 | Nočna patrulja | noč | 88 s | temno polje, ladje z **reflektorji** (ko te ujame snop, pokliče sršene), svetleči izstrelki |
| 11 | Kanjon otokov | kanjon | 86 s | skalne stene ožijo prostor (`walls`), napadi od zadaj |
| 12 | Konvoj | konvoj | 78 s | **oklepnica** (pahljača); šef **Morski orel** (hidroplan: v zraku motorji in krila, na vodi kabina, 85 s) |
| 13 | Viharni pas | vihar | 86 s | **veter** zanaša letalo, **strele** z opozorilom (54 sličic) |
| 14 | Zračna luka armade | luka | 90 s | **baloni** z vrvmi (vrv ustavi strel), **ploščadi**, s katerih vzletajo ose |
| 15 | Nad oblaki | oblaki | 92 s | **Jastreb** (hiter lovec, en prelet), roji |
| 16 | Leteča trdnjava — finale | finale | 66 s | finale v 3 fazah (stolpi + hangarja → top, ki cilja → jedro s spiralami, 150 s) |

Sovražniki (`enemies.js`): **osa** (lahka, formacije), **sršen** (cilja), **galeb** (hidroplan, pride od zadaj in te prehiti), **čmrlj** (bombnik, pahljača),
**Kragulj** (mini-šef, 20 HP, 25 s), **topovnjača** (ladja s kupolo); od 2. dela še albatros, mina, reflektor, oklepnica,
balon, ploščad in jastreb. Šef ali Kragulj, ki mu poteče čas, »pobegne« (brez bonusa za sestrel).

### Format nivoja (`levels/0N.js`)

```js
{ n, name, theme, length /* s */, diff /* 1–16 */, boss: null | 'velikan' | 'trdnjava' | 'orel' | 'finale', hint?,
  walls?: [[s, širina], …], wind?: true, bolts?: true,   // kanjon / vihar
  badges: ['dbl', 'wing', 'fan'],             // vrstni red značk označenih formacij
  waves: [{ t /* s */, w /* id vala */, m /* zrcalno */, x /* zamik */, k /* označena formacija */ }, …] }
```

Vali (`waves.js`, 17 vzorcev): `{ type, path, n, gap, dx, mode: 'path'|'chase'|'ship'|'kragulj', diff, weight }`.
Poti (`paths.js`) so verige kubičnih Bezierjevih krivulj s tabelo dolžine loka (enakomerna hitrost); formacija je ista pot z zamikom.

### Dnevni izziv (`daily.js`)

`rng(seed + ':patrulja:daily')` izbere temo, šefa (Velikan ali Kragulj; pri Velikanu je Kragulj na sredini; od 7. 12. 2026
(`V2_FROM`) tudi nove teme, nove vale in Morskega orla — starejši dnevi ostanejo enaki), vale vsakih
2,5–4,2 s in 3 označene formacije (18 %, 45 %, 72 % dolžine). 90 s, težavnost 5, HP sovražnikov × 0,75.
Lestvica dneva je `desc`; izenačenja razreši odstotek: vse točke so večkratniki 50, zato gre na lestvico
`score + min(49, floor(pct / 2,05))`, prikaz pa pokaže `v − v % 50`.

## Tehnika

- **Simulacija** (`sim.js`): fiksni korak 60 Hz, brez DOM-a in `Math.random`; RNG (mulberry32) je v stanju (`s.rs`), zato je
  stanje čist JSON (< 40 kB), primerno za hash, posnetek in co-op (2. del). Bazeni objektov: 48 sovražnikov, 96 krogel, 32 strelov.
- **Vnos** je bitna maska: L=1, R=2, U=4, D=8, FIRE=16, LOOP=32 (`IN` v `sim.js`).
- **Posnetek** (`replay.js`): RLE segmenti `<2 hex maska><dolžina base36>` ločeni s piko; objekt
  `{ v:2, seed, mode, level, inf, inputs, score, frames }`, koda za deljenje je base64url (≤ 10 kB; posnetki `v:1` iz 1. dela
  se zavrnejo, ker se tek z 16 nivoji ne predvaja več enako). `?replay=zadnji|dnevni|kampanja|<koda>`; po koncu preveri
  ujemanje točk. V predvajalniku sta gumba ×1/×2 in »Na šefa« (hitro naprej do šefa ali Kragulja).
- **Poštenost** (testirano na 200 semenih): sovražnik se pojavi ≥ 24 px od igralca, ne strelja bližje kot 40 px,
  gostota krogel ≤ 4–11/s glede na težavnost, vsi prihodi od strani/zadaj imajo opozorilo.
- **Izris** (`draw.js`, `sprites.js`, `bosses/draw.js`): polje 160×224 s celoštevilskim povečanjem; na namizju plošča 64×224 desno,
  na telefonu trak 160×12 nad poljem. Šefa sta izrisana v skupnem `bosses/draw.js` (namesto ločenih `.draw.js`).
  Hitbox igralca r = 3 (manjši od sprite-a, kot v klasikah).
- **Zvok** (`audio.js`): `shared/retro/sid.js` — 5 lastnih melodij (naslov, pohod, šef, pristanek, konec) in zvočni učinki.
- **Retro moduli** so v `shared/retro/` (`palette`, `font`, `gfx`, `crt`, `sid`), skupni s Potjo v svetišče.
- **Uravnoteženje**: vse številke so v `balance.js`; `?debug=1` ima drsnike, izbiro nivoja, »Na šefa«, hitrost, nesmrtnost,
  hitboxe, poti in `window.__pt`.
- **Demo**: `?demo=1` (bot igra 1. nivo).

### Izmerjena težavnost (bot brez izogibanja, povprečno zadetkov na nivo, 200 semen)

1: 0,7 · 2: 1,9 · 3: 2,1 · 4: 7,2 · 5: 4,9 · 6: 7,1 · 7: 4,5 · 8: 4,2 · (30 semen) 9: 5,9 · 10: 7,8 · 11: 4,9 · 12: 3,9 · 13: 9,6 ·
14: 8,5 · 15: 4,5 · 16: 6,5. Bot z izogibanjem preživi vse nivoje 9–16 v 30/30 semenih. Bot z izogibanjem preživi 1. nivo v 200/200 in dnevni
v 50/50 semenih; nesmrtni bot z osnovnim strelom premaga vse štiri šefe v časovni omejitvi.

## Co-op v živo (`net.js`, `coop.js`, `mp.js`)

**Host-authoritative.** Host poganja `sim.js` z dvema letaloma (`simInit({ players: 2, hitMul: [1, 0.8] })`,
`simStep(s, [m0, m1])`); gost samo pošilja vnose in riše. Lockstep ni bil potreben, ker so posnetki majhni.

| Sporočilo | Smer | Vsebina | Pogostost |
|---|---|---|---|
| `pt:in` | gost → host | `{ s: seq prve, m: [maske] }` | paketno vsake 3 sličice (20 Hz) |
| `pt:snap` | host → vsi | zmanjšano stanje (`snapOf`): letala, sovražniki (8 števil/kos), krogle, učinki, značke, nevarnosti, točke, `ack` | 15 Hz (`SNAP_EVERY` 4) |
| `pt:full` | host → vsi / enemu | `{ st: packState(s), slots, to }` — **celotno stanje** (RNG, časovnica valov, bazeni brez praznih mest) | 2 Hz in na `pt:hello` |
| `pt:hello` | gost → host | ob (ponovni) povezavi ali novem nivoju | — |
| `pt:pause` | kdorkoli | `{ on }` — premor za oba | — |

- **Izmerjeno** (bot, 90 s): posnetek povprečno ~450 B, največ ~1 kB; celotno stanje ≤ ~7,5 kB. Test: `packState → JSON → unpackState`
  da enak `stateHash` in enako nadaljevanje (1800 korakov z istimi vnosi).
- **Host** (`InputQueue`): gostove maske uredi po `seq`, dvojnike zavrže; brez novih ponovi zadnjo (brez salta); več kot 6 čakajočih
  združi (salto se ne izgubi). `ack` v posnetku = zadnja porabljena maska.
- **Gost** (`Predictor`): svoje letalo premika takoj z istim `moveXY` kot sim, ob posnetku vzame hostov položaj in ponovi
  nepotrjene maske (`seq > ack`), prikaz gladko sledi; sovražnike in krogle interpolira med zadnjima posnetkoma.
  Zadetke gosta presoja host (po hostovem stanju, z manjšim hitboxom gosta).
- **Prenos hosta:** ob `hostChanged` na gosta se `guestPlay` razreši z zadnjim celotnim stanjem (≤ 0,5 s staro), gost zažene
  `engine.play({ state })` kot host; letalo odsotnega igralca dobi `away` (ne igra, ne dobi bonusov) in se vrne, ko igralec
  pošlje `pt:hello`. **Ponovna povezava:** osvežitev → `joinRoom(hub.roomFromUrl())` → status `playing` in letalo v `slots`
  → gost pošlje `pt:hello` in dobi celotno stanje.
- **Ozadje:** v večigralskem načinu igra ne gre v premor ob skritem zavihku; če `requestAnimationFrame` ne pride 200 ms,
  zanko poganja časovnik in dohiti zamujene korake (host v ozadju še vedno simulira za oba).
- **Dvoboj/tekma:** brez skupnega stanja — vsak simulira svoj tek z istim seedom, `pt:st` `{ sc, pct, lv, x, y, al, done, lvl }`
  3 Hz; konec, ko so vsi `done` ali odšli (ali 15 s brez novic). `reportGame` enkrat na igralca.

## Ghosti (posnetki najboljših)

- Najboljši **dnevni** tek (prvi poskus) → `hub.saveGhost({ level: 'dnevni:<datum>', timeMs: točke, data: toCode(rep), order: 'desc' })`.
- Najboljša **kampanja**, če je koda ≤ `MAX_CODE` (~13,3 kB) → `level: 'kampanja'`; lokalno tudi v `camprep` (cloud).
- Supabase: `supabase/games/patrulja.sql` — `patrulja_ghosts` + RPC `patrulja_save_ghost` (le večji rezultat; zavrne level, ki ni
  `dnevni:YYYY-MM-DD` ali `kampanja`, točke, ki niso večkratnik 50 ali presežejo 1.000.000 / 20.000.000, podatke > 14.000 znakov
  ali ne-base64url). Klik na vrstico lestvice → `hub.getGhost` → predvajalnik (videz letala iz opreme tega igralca).

## Kozmetika (`skins.js`, `shared/cosmetics.js`)

`GAME_SLOTS.patrulja = ['plane', 'trail', 'loop']`. **Letala** (7): Obalna Lastovka (brezplačna), Otoška zelena, Koralna, Ledena,
Sončna, Nočna, **Zlata Lastovka** (dosežek »Konec armade«). Barve so imena iz 16-barvne palete (`value.plane` = { w, a, L, y, b }).
**Sledi** (5): brez, dim, iskre, mehurčki, mavrica (dosežek »Drugi krog«). **Salto** (5): klasika, zvezdice, mavrica, srčki,
ognjemet (dosežek »Zmagovalec tekme«). Videz se vidi v igri, pri drugem letalu v co-opu (enaka oprema → P2 shema), na radarju
dvoboja in v posnetkih z lestvice. SQL: `node tools/shop-sql.mjs --write` (blok `GAME_ITEMS` v `schema.sql`).

## Napredek in hub

- Online prek `cloud.js` (`cloudSync`, slot `napredek`): dosežen nivo (1–16), rekordi, nivoji, šefi, statistika, dnevni poskus,
  posnetek dnevnega teka, najdlje (`far`: krog + nivo), posnetek najboljše kampanje (`camprep`).
  Lokalno so le nastavitve (zvok, CRT, nalaganje s kasete, občutljivost).
- Dosežki (15): prvi-let (1. nivo), velikan, trdnjava, ostrostrelec (100 % na nivoju), nedotaknjen (nivo brez zadetka),
  brez-salta (šefovski nivo brez salta), eskadrilja (spremljevalca in pahljača hkrati), dnevni, as (1000 sestrelov skupaj),
  morski-orel, finale, drugi-krog, krilni-par (co-op nivo brez zadetka), resitelj (rešitev v co-opu), zmagovalec-tekme (≥ 3 igralci).
- XP: `10 + 10·nivoji + 40·šefi + 30·dnevni + 60·finale + 20·zmaga v dvoboju/tekmi` (co-op kot solo). `reportGame` po vsaki
  igri (ne pri vadbi in ponovitvah), v večigralskih načinih enkrat na igralca.
- Dogodki: `patrulja:kill` (×število), `patrulja:landed` (×pristali nivoji), `patrulja:level`, `patrulja:boss`,
  `patrulja:perfect`, `patrulja:pct`, `patrulja:score`, `patrulja:finale`, `patrulja:coop`, `patrulja:duel-win`, `patrulja:race-win`.
  Naloge v `games.json` (tudi »Končaj nivo v co-opu«, »Zmagaj Patruljno tekmo«), adventni dan 13 (75 % na nivoju).

## Datoteke

`balance.js` · `paths.js` · `enemies.js` · `waves.js` · `levels/` · `daily.js` · `bosses/` (velikan, trdnjava, orel, finale, draw) · `score.js` ·
`sim.js` · `replay.js` · `bot.js` · `sprites.js` · `skins.js` · `draw.js` · `audio.js` · `input.js` · `engine.js` · `net.js` · `coop.js` · `mp.js` ·
`cloud.js` · `ui-game.js` · `game.js` · `index.html` · `game.css`. Testi: `tests/patrulja.js`. SQL: `supabase/games/patrulja.sql`.
