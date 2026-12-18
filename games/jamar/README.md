# Jamar

Platformer s kijem v slogu 16-bitnih klasik: premlati živali in dinozavre, naberi dovolj hrane za vas in odpri izhod.
1. del (prompt `85-jamar.md`): motor ploščic, 6 nivojev v dveh sklopih (Pravi gozd, Mračne jame), bonus soba, šefa Rilec in
Godrnjač. Sledita `86-jamar-svetova.md` in `87-jamar-urejevalnik-dirka.md`. Vsi liki, imena, nivoji in glasba so naši.

## Načini
- **Pot** — vsi nivoji po vrsti (1-1, 1-2, 1-3, bonus-1, 2-1, 2-2, 2-3), 3 življenja, dodatno pri 20.000 točkah, nato pri vsakih 50.000
  in za vseh pet črk. Lestvica `seed = 'pot'`. **Nadaljuj od nivoja:** 0 točk, brez lestvice Poti.
- **Izberi nivo** — neskončno življenj, medalje po času, lestvici `nivo:<id>` (čas, manj je bolje) in `tocke:<id>`, lastni ghost.
- **Vadba** — hitrost ×0,75 in nesmrtnost, brez lestvic, dosežkov in kovancev.
- URL: `?replay=zadnji | <nivo> | <koda>`, `?demo=<nivo>` (skriptna rešitev), `?debug=1` (izbira mesta, šefa, drsniki, mreža in
  hitboxi; v konzoli `window.__jm`), `?debug=1&dotik=1` (gumbi za dotik na namizju), `?offline=1`.

## Kontrole
| | Tipke | Dotik | Plošček |
|---|---|---|---|
| hoja, počep, plezanje | smerne tipke / WASD | križ (prst lahko drsi med smermi) | D-pad / palica |
| skok | preslednica, Z, Y, K | SKOK | A / B |
| udarec | X, J, Ctrl | UDAREC | X / Y / RB / RT |
| udarec navzdol | ↓ + udarec v zraku | ↓ + UDAREC | enako |
| spust skozi vejo | ↓ + skok | ↓ + SKOK | enako |
| met kamenčka | ↑ + udarec | ↑ + UDAREC | enako |
| premor | Esc, P | ⏸ | |

Vnos je maska 6 bitov: `LEFT 1, RIGHT 2, UP 4, DOWN 8, JUMP 16, ATTACK 32` (`IN` v `player.js`).

## Gibanje (`balance.js`, `player.js`)
Celoštevilska fizika: **64 podenot na piksel** (`SUB`), ploščica 16 px = 1024 (`T`), **60 korakov na sekundo**. Telo 10 × 26 px, počep 15 px.

| | Vrednost | Izmerjeno |
|---|---|---|
| tek | `runMax` 112 (1,75 px/sličico), `runAcc` 8 | do najvišje hitrosti 14 sličic |
| drsenje, obrat | `runFric` 16, `runTurn` 20 | 7 oziroma 6 sličic |
| skok | `jumpV` 350, `jumpCut` 205, `gravUp` 14, `gravDown` 19 | 27 px (dotik tipke) do 66 px (držanje), ~4 ploščice |
| coyote, buffer | 6 in 6 sličic | 0,1 s |
| kij | zagon 4, aktivno 6, povratek 7 sličic; 18 × 14 px | sekira +8 px, 20 s |
| odboj od udarca navzdol | 320, z držanjem skoka 395 | |
| poškodba | 3 srčki, 60 sličic neranljivosti | |

## Hrana, kvota, točke
- Vsaka hrana ima točke in vrednost za kvoto (`FOOD`). Dosežena **kvota** odpre izhod; presežek gre v **zalogo vasi** (valuta menjalca v 2. delu).
- Premagana žival odvrže hrano, ki izgine po 6 s. Zaporedno pobiranje (do 100 sličic narazen) množi točke ×2 … ×8.
- Ob smrti se svet, hrana in točke vrnejo na stanje ob kontrolni točki (`s.snap`), zato se točk ne da nabirati s smrtmi.
- Seštevanje: hrana nad kvoto, preostali čas, skrivnosti. Medalja: zlato/srebro po `par` nivoja, sicer bron.
- Bonusi: kamnita sekira, vreča kamenčkov (5), želvji oklep, srček, peščena ura (+30 s), zlati zob (10.000).

## Sovražniki (`enemies.js`) in šefa (`bosses/`)
| | Vedenje | Kako ga premagaš |
|---|---|---|
| rilček | hodi, steče, ko te vidi | 1 udarec |
| skakavček | skače proti tebi, v prepad ne skoči | 1 udarec |
| zaletavec | opozori 28 sličic, nato zalet | spredaj neranljiv; omamljen po trku v steno ali od zgoraj |
| pajek | se spušča po niti | 1 udarec |
| ptiček | spušča kamne, ko letiš pod njim | 1 udarec |
| netopir | spi, nato napade v loku | 1 udarec |
| oklepnik | hodi | kij se odbije; udarec navzdol ali kamenček |
| sluzavec | pušča drseč sled | 1 udarec |

- **Rilec** (1-3): koplje → zalet čez areno → trk v drevo → omamljen in ranljiv; padajo storži. Od polovice energije dva zaleta zapored.
- **Godrnjač** (2-3): meče skale → udari v tla (kapniki) → zarjovi s tal vzravnan: ranljiv trebuh. Od polovice energije hitrejši.
- Oba imata 6 energije. Modul šefa: `make(A)`, `step(s, b, A)`, `hit(s, b)`, `vulnerable(b)`, `touchHurts(b)`; register `bosses/index.js`, izris `<id>.draw.js`.

## Format nivoja (`levels/<id>.json`, vrstni red v `levels/index.json`)
`id, name, world, n, quota, time (s), par {silver, gold} (s), music, bg, dark?, bonus?, w, h, tiles[h] (niz dolžine w), entities[], decor[]`.

**Ploščice** (`engine/tiles.js`, `LEGEND`): `.` prazno · `#` tla · `%` klesan kamen · `L` deblo · `=` enosmerna veja · `|` lijana · `H` lestev ·
`Y` vrh lijane (nanj lahko stopiš) · `~` voda · `^` trnje · `f` lažna stena · `@` razbijna skala (postavi jo entiteta) · `X` nevidna stena (vrata arene).

**Entitete** `{ type, x, y, … }`: koordinate so ploščice, stopala so na spodnjem robu ploščice. `s: true` = skrivno (ne šteje v poštenost kvote).
- `start (dir)`, `izhod`, `kt` (kontrolna točka), `napis (text)`, `kremen`, `odboj` (namig za odboj)
- `hrana (kind)`, `bonus (kind)`, `crka (i 0–4)`, `skrivnost (w, h)` — območje, ki šteje kot skrita soba
- `splav (w, dx, dy, period, phase, mode: 'niha' | 'tok', skin)`, `padajoca (w)`, `skrita (w)`, `skala (w, h, hp)`
- `panj`, `kristal`, `kapnik`, `ribe (h, period, phase, vx)`
- sovražniki: `type` = ključ iz `EN`; neobvezno `dir, range, len, phase`
- `sef (kind, arena: [x0, y0, x1, y1])`

`validateLevel(j)` vrne seznam napak, `prepLevel(j)` pa nespremenljivi nivo `L` za simulacijo.

## Orodja in skriptne rešitve
```
node tools/jamar-build.mjs                      nivoji 1. dela iz kode → levels/*.json (PREPIŠE ročne spremembe)
node tools/jamar-levels.mjs --check [id …]      format, dosegljivost, hrana ≥ 1,4 × kvota, obtičala mesta, rešitev
node tools/jamar-levels.mjs --stats             preglednica
node tools/jamar-levels.mjs --ascii <id>        nivo v terminalu
node tools/jamar-levels.mjs --solve [id] --par --verbose   nova rešitev in cilja medalj
```
- `nav.js` (`buildNav`, `fairness`) zgradi graf dosegljivih ploščic s **pravo** fiziko (`movePlayer`) pri 90 % hitrosti, zato dosegljivo ni na meji možnega.
- `bot.js` `solve()` išče po klonih prave simulacije. Rešitev (`solutions/<id>.js`) so ukazi tipk: `RJ18` = desno in skok 18 sličic, `.12` = nič
  (`compileCmd` → maske). Hrani hash nivoja, sličice, točke in hash končnega stanja; test jo predvaja 1:1.
- Rešitve igrajo namenoma v **človeškem tempu** (premori po ciljih), da trajajo 2–4 min. Hitre rešitve, iz katerih so izračunane medalje, trajajo 67–111 s.
- **Po vsaki spremembi nivoja ali `balance.js`:** `--solve --par`, nato `--check` in testi. Posnetki igralcev za spremenjen nivo prenehajo veljati (hash).

## Simulacija, posnetek, ghost
- `sim.js`: `simInit({ level, mode: 'pot' | 'nivo' | 'vadba', carry, god, seed })`, `simStep(s, maska)`, `simClone`, `stateHash`, `summary`, `carryOf`.
  Dogodki koraka so v `s.events` (zvok, izris, dosežki). Faze: `intro → play → (dying) → tally | over`. Mreža je copy-on-write, zato je klon poceni.
- `replay.js`: `{ v: 1, id, h, mode, carry?, inputs, frames, score }`; `inputs` je RLE (znak maske + dolžina base36, ločeno s piko).
  Rešitve 1. dela so do 2,7 kB, meja je 12 kB. `toCode` / `fromCode` za povezavo.
- `ghost.js`: `makeGhost(rep, L)` teče kot vzporedna simulacija; drugačen hash nivoja → `null`.
- `cloud.js`: napredek v `game_saves` (sloti `napredek`, `duhovi1`, `duhovi2`) prek `shared/progress.js`. Lokalne so samo nastavitve in zadnji posnetek.

## Kaj je splošno
`engine/tiles.js` (mreža, legenda, zastavice), `engine/physics.js` (AABB proti mreži, premične ploščadi, `wave`, `rnd`) in `engine/camera.js` ne vedo ničesar o
Jamarju. Klancev in ledu še ni (2. del). `player.js` je Jamarjev, a `movePlayer(st, maska)` ne potrebuje cele simulacije.

## Izris in zvok
320 × 200 + HUD 320 × 24 px, celoštevilsko povečanje. `sprites.js` (liki iz kode), `tilesets.js` (ploščice v kosih, paralaksa), `draw.js` (svet, HUD, tema),
`overlay.js` (naslov, zagon KAMEN-DOS, zgodba, seštevanje), `play.js` (zanka, ghost, predvajanje), `ui-game.js` (meni), `audio.js` (skladbe in učinki na
`shared/retro/fm.js`). Testi: `tests/jamar.js`.
