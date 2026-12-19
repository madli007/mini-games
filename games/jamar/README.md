# Jamar

Platformer s kijem v slogu 16-bitnih klasik: premlati živali in dinozavre, naberi dovolj hrane za vas in odpri izhod.
1. del (prompt `85-jamar.md`): motor ploščic, Pravi gozd in Mračne jame. 2. del (`86-jamar-svetova.md`): Ledena doba, Vulkan, Požeruhov brlog,
DRUGI LOV (2. krog), vaški menjalec, dnevni nivo, ghosti prijateljev, kozmetika. Skupaj 13 nivojev, bonus soba in 5 šefov. Sledi
`87-jamar-urejevalnik-dirka.md`. Vsi liki, imena, nivoji in glasba so naši.

## Načini
- **Pot** — vsi nivoji po vrsti (`levels/index.json`), 3 življenja, dodatno pri 20.000 točkah, nato pri vsakih 50.000
  in za vseh pet črk. Lestvica `seed = 'pot'`. Po Požeruhu: konec zgodbe, špica in 2. krog. **Nadaljuj od nivoja** (tudi v 2. krogu): 0 točk, brez lestvice Poti.
- **Dnevni nivo** — vsak dan nov, za vse enak, 3 življenja, brez nadgradenj. Šteje prvi poskus (poskus je porabljen ob začetku); naslednji so vadba.
- **Izberi nivo** — neskončno življenj, medalje po času, lestvici `nivo:<id>` (čas, manj je bolje) in `tocke:<id>`, do 3 ghosti hkrati.
- **Vadba** — hitrost ×0,75 in nesmrtnost, brez lestvic, dosežkov in kovancev.
- URL: `?replay=zadnji | dnevni | <nivo> | <koda>`, `?demo=<nivo>` (skriptna rešitev), `?debug=1` (izbira mesta, šefa, drsniki, mreža in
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
| plavanje | smeri; skok na gladini | križ + SKOK | enako |
| let (pterozaver) | ↑ ↓, udarec; naprej gre sam | enako | enako |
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
| led | `iceAcc` 4, `iceFric` 1, `iceTurn` 6, `iceMax` 136 | drsenje 143 px namesto 5 px |
| globok sneg | `snowMax` 58, `snowJump` 300 | pol hitrosti, nižji skok |
| plavanje | `swimMax` 72, `swimUp` 84, `swimDown` 88, `air` 720 | sapa 12 s, opozorilo 3 s prej |
| let | `rideV` 96 naprej, `rideVy` 92 | |

**Vrednosti 1. dela se od 85 niso spremenile** (uporabnikova odločitev), zato stari posnetki in ghosti veljajo. Hash nivoja ne vključuje `balance.js`:
kdor spremeni gibanje ali sovražnike, mora dvigniti `VERSION` v `replay.js`.

## Hrana, kvota, točke
- Vsaka hrana ima točke in vrednost za kvoto (`FOOD`). Dosežena **kvota** odpre izhod; presežek gre v **zalogo vasi** (valuta menjalca).
- Premagana žival odvrže hrano, ki izgine po 6 s. Zaporedno pobiranje (do 100 sličic narazen) množi točke ×2 … ×8.
- Ob smrti se svet, hrana in točke vrnejo na stanje ob kontrolni točki (`s.snap`), zato se točk ne da nabirati s smrtmi.
- Seštevanje: hrana nad kvoto, preostali čas, skrivnosti. Medalja: zlato/srebro po `par` nivoja, sicer bron.
- Bonusi: kamnita sekira, vreča kamenčkov (5), želvji oklep, srček, peščena ura (+30 s), zlati zob (10.000).

## Sovražniki (`enemies.js`) in šefi (`bosses/`)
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
| kosmatinček | mali mamut, opozori in se zaleti | 2 udarca |
| kuščar | pingvinski: na trebuhu zdrsi proti tebi | 1 udarec |
| volk | opozori, nato skoči | 1 udarec |
| snetopir | leti v osmici | 1 udarec |
| žerjavček | opozori, nato pljune žarečo kroglico | 1 udarec; kroglico preskoči ali počepni |
| kamenjak | hodi, za kij neranljiv | udarec navzdol ga prevrne, nato kij |
| plamenjak | kroži okoli točke | 1 udarec |
| lavoskok | skače v loku iz lave, pred skokom mehurčki | 1 udarec na vrhu skoka |

- **Rilec** (1-3): koplje → zalet čez areno → trk v drevo → omamljen in ranljiv; padajo storži. Od polovice energije dva zaleta zapored.
- **Godrnjač** (2-3): meče skale → udari v tla (kapniki) → zarjovi s tal vzravnan: ranljiv trebuh. Od polovice energije hitrejši.
- **Sablozob** (3-3): skoči na polico → senca na tleh → skok in dolg zdrs po ledu → omamljen. Od polovice energije padajo ledene sveče.
- **Ognjerog** (4-3): zalet, rogovi se zataknejo v steno → ranljiv je rep. Nato vala lave po tleh in ognjene krogle.
- **Požeruh** (5-1): lov skozi brlog → topot in ugriz, gobec se zatakne → ranljiv. Na koncu pobesni: kij se odbije, nanj zbijaš skale s trt.
- Rilec in Godrnjač imata 6 energije, drugi 8; v 2. krogu vsi +2, v dnevnem nivoju 4. Modul šefa: `make(A)`, `step(s, b, A)`, `hit(s, b)`, `vulnerable(b)`, `touchHurts(b)`; register `bosses/index.js`, izris `<id>.draw.js`.

## Format nivoja (`levels/<id>.json`, vrstni red v `levels/index.json`)
`id, name, world, n, quota, time (s), par {silver, gold} (s), music, bg, dark?, bonus?, w, h, tiles[h] (niz dolžine w), entities[], decor[]`.

**Ploščice** (`engine/tiles.js`, `LEGEND`): `.` prazno · `#` tla · `%` klesan kamen · `L` deblo · `=` enosmerna veja · `|` lijana · `H` lestev ·
`Y` vrh lijane (nanj lahko stopiš) · `~` voda (smrtna) · `^` trnje · `f` lažna stena · `@` razbijna skala (postavi jo entiteta) · `X` nevidna stena (vrata arene) ·
`i` led · `/` `\` klanec 45° · `1` `2` klanec 1:2 navzgor v desno · `3` `4` klanec 1:2 navzdol · `s` globok sneg (nad tlemi) · `w` globoka voda (plavanje) ·
`-` tanek led (udarec navzdol naredi luknjo) · `&` lava. Pod klancem je vedno trdna ploščica; če je led (`i`), klanec drsi.

**Entitete** `{ type, x, y, … }`: koordinate so ploščice, stopala so na spodnjem robu ploščice. `s: true` = skrivno (ne šteje v poštenost kvote).
- `start (dir)`, `izhod`, `kt` (kontrolna točka), `napis (text)`, `kremen`, `odboj` (namig za odboj)
- `hrana (kind)`, `bonus (kind)`, `crka (i 0–4)`, `skrivnost (w, h)` — območje, ki šteje kot skrita soba
- `splav (w, dx, dy, period, phase, mode: 'niha' | 'tok', skin)`, `padajoca (w)`, `skrita (w)`, `skala (w, h, hp)`
- `panj`, `kristal`, `kapnik`, `ribe (h, period, phase, vx)`
- 2. del (`nature.js`): `krhka (w)`, `tone (w)` (skala na lavi), `gejzir (h, period, phase)`, `mehurcki (h)`, `sveca`, `mount` in `pristanek` (pterozaver),
  `dviga (w, h, from, to, v)` (območje sproži dvigajočo se lavo od vrstice `from` do `to`), `lov (w, h, from, to, v)` (Požeruh lovi od stolpca `from` do `to`;
  `from` mora biti > 0), `pepel (w, h, period)`, `dez (w, h)`, `visi` (skala na trti)
- sovražniki: `type` = ključ iz `EN`; neobvezno `dir, range, len, phase`. `round2: true` = samo v 2. krogu (ne vpliva na hash nivoja)
- `sef (kind, arena: [x0, y0, x1, y1])`

`validateLevel(j)` vrne seznam napak, `prepLevel(j)` pa nespremenljivi nivo `L` za simulacijo.

## Orodja in skriptne rešitve
```
node tools/jamar-build.mjs                      nivoji 1. dela iz kode → levels/*.json (PREPIŠE ročne spremembe)
node tools/jamar-build2.mjs                     nivoji 2. dela (enako)
node tools/jamar-round2.mjs                     dodatni sovražniki 2. kroga v vse nivoje (zaženeta ga tudi gradnji)
node tools/jamar-chunks.mjs [--ascii]           kosi za dnevni nivo → chunks/*.json
node tools/jamar-levels.mjs --daily 300 [--bot 100] [--od DATUM]   pošteni dnevni nivoji, delež, ki ga bot konča
node tools/jamar-levels.mjs --solve --round2 [id]   rešitev 2. kroga → solutions/r2-<id>.js
node tools/jamar-levels.mjs --check [id …]      format, dosegljivost, hrana ≥ 1,4 × kvota, obtičala mesta, rešitve (oba kroga)
node tools/jamar-levels.mjs --stats             preglednica
node tools/jamar-levels.mjs --ascii <id>        nivo v terminalu
node tools/jamar-levels.mjs --solve [id] --par --verbose   nova rešitev in cilja medalj
```
- `nav.js` (`buildNav`, `fairness`) zgradi graf dosegljivih ploščic s **pravo** fiziko (`movePlayer`) pri 90 % hitrosti, zato dosegljivo ni na meji možnega.
- `bot.js` `solve()` išče po klonih prave simulacije. Rešitev (`solutions/<id>.js`) so ukazi tipk: `RJ18` = desno in skok 18 sličic, `.12` = nič
  (`compileCmd` → maske). Hrani hash nivoja, sličice, točke in hash končnega stanja; test jo predvaja 1:1.
- Rešitve igrajo namenoma v **človeškem tempu** (premori po ciljih), da trajajo 2–4 min. Hitre rešitve, iz katerih so izračunane medalje, trajajo 67–111 s.
- **Po vsaki spremembi nivoja ali `balance.js`:** `--solve --par`, nato `--check` in testi. Posnetki igralcev za spremenjen nivo prenehajo veljati (hash).

## Dnevni nivo (`daily.js`, `chunks/`)
`buildDaily(dan, lib)` iz semena `jamar-tema:<dan>` izbere temo, nato 8–10 kosov z naraščajočo težavnostjo, totem na 3 kose, mirno sobo in konec
(mala arena s šefom ali zadnji vzpon). Kvota je 70 % hrane. Kosov je 48 (12 na temo) in 8 koncev.

Kos: `{ id, d (1–5), w, h, entry {y, k}, exit {y, k}, food, mech[], mir, tiles, entities, decor }`. `y` je vrstica tal v prvem oziroma zadnjem stolpcu, `k` vrsta
stika; kosi se po višini poravnajo, pri različnem stiku pride vmes most. `mir: 1` = kos se sme zrcaliti.

**Izmerjeno** (`--daily 300 --bot 100`, dnevi od 1. 12. 2026): 300/300 poštenih, najmanj hrane 1,43 × kvota. Bot (3 življenja, brez nesmrtnosti) konča 99/100:
gozd 24/24 (povprečno 78 s), jame 30/30 (97 s), led 29/30 (85 s), vulkan 16/16 (83 s).

Lestvica hrani `dailyBoard` = točke, ob izenačenju krajši čas (`score.js`); igralec vidi samo točke.

## DRUGI LOV (2. krog)
Isti nivoji, dodatni sovražniki (`round2: true`), čas × 0,8, šefi +2 energije, točke × 1,5. Zapis `reach2` odklene »Nadaljuj« v 2. krogu.
Ghosti in časovne lestvice veljajo samo za 1. krog.

## Vaški menjalec (`menjalec.js`, `ui-menjalec.js`)
Zaloga vasi → 6 trajnih nadgradenj (`UPGRADES`, skupaj 1400 🍖), bitna maska `s.up`. Veljajo na Poti, v vadbi in po izbiri pri izbiri nivoja.
Lestvica Poti je skupna. Časovne lestvice, medalje, ghosti in dnevni nivo so **brez nadgradenj**. Zaloga je par števcev `{in, out}`, zato se napravi združita brez izgube.

## Simulacija, posnetek, ghost
- `sim.js`: `simInit({ level, mode: 'pot' | 'nivo' | 'vadba' | 'dnevni', carry, god, up, round })`, `simStep(s, maska)`, `simClone`, `stateHash`, `summary`, `carryOf`.
  Dogodki koraka so v `s.events` (zvok, izris, dosežki). Faze: `intro → play → (dying) → tally | over`. Mreža je copy-on-write, zato je klon poceni.
- `replay.js`: `{ v: 1, id, h, mode, carry?, up?, round?, inputs, frames, score }`; `inputs` je RLE (znak maske + dolžina base36, ločeno s piko).
  Rešitve so do 2,7 kB, meja je 12 kB. `toCode` / `fromCode` za povezavo, `toB64` / `fromB64` za bazo, `asGhost` naredi iz teka s Poti ghosta nivoja
  (le brez nadgradenj in v 1. krogu).
- **Ghosti igralcev:** tabela `jamar_ghosts` (`supabase/games/jamar.sql`): `nivo:<id>` hrani najkrajši čas, `dnevni:<datum>` najvišje točke. Zapis gre samo prek
  `jamar_save_ghost`, ki zavrne čas, krajši od `nav.minFrames`. Ob spremembi nivojev popravi blok `BEGIN LEVELS` (test to preveri) in poženi SQL.
  V igri: moj, najboljši prijatelj in izbrani z lestvice; klik na vrstico lestvice ponudi predvajanje.
- `ghost.js`: `makeGhost(rep, L)` teče kot vzporedna simulacija; drugačen hash nivoja → `null`.
- `cloud.js`: napredek v `game_saves` (sloti `napredek`, `duhovi1`, `duhovi2`) prek `shared/progress.js`. Lokalne so samo nastavitve in zadnji posnetek.

## Kaj je splošno
`engine/tiles.js` (mreža, legenda, zastavice), `engine/physics.js` (AABB proti mreži, premične ploščadi, `wave`, `rnd`) in `engine/camera.js` ne vedo ničesar o
Jamarju; led, sneg, klanci, voda in lava so v njiju kot zastavice ploščic. `player.js` je Jamarjev, a `movePlayer(st, maska)` ne potrebuje cele simulacije.

## Izris in zvok
320 × 200 + HUD 320 × 24 px, celoštevilsko povečanje. `sprites.js` (liki iz kode), `tilesets.js` (ploščice v kosih, paralaksa), `draw.js` (svet, HUD, tema),
`overlay.js` (naslov, zagon KAMEN-DOS, zgodba, seštevanje), `play.js` (zanka, ghost, predvajanje), `ui-game.js` (meni), `audio.js` (skladbe in učinki na
`shared/retro/fm.js`). 2. del: `sprites2.js`, `nature.draw.js`, `looks.js` (kozmetika iz trgovine: krzna, kiji, sledi). Testi: `tests/jamar.js`, `tests/jamar2.js`.
