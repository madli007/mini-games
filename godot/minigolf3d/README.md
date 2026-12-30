# Minigolf 3D — Godot projekt

Prva igra v repoju, narejena v **Godotu 4.8** (GL Compatibility, fizika Jolt). Godot dela **samo igro na luknji**:
fiziko, kamero, fračo, zvok, komentatorja. Vse ostalo (meni, lestvice, XP, dosežki, naloge, napredek online,
izmenična igra, kartica rezultatov) je HTML ovojnica v `games/minigolf3d/`. Pogovarjata se prek mostu (JSON sporočila z verzijo).

```
godot/minigolf3d/
  project.godot, export_presets.cfg     Web izvoz brez niti (deluje na GitHub Pages brez COOP/COEP)
  scenes/main.tscn                      glavni prizor (scripts/main.gd: okolje, HUD, ukazi mostu, bot)
  scripts/
    golf_tuning.gd + resources/golf_tuning.tres   VSE fizikalne številke na enem mestu
    golf_hole.gd       luknja iz Kenneyjevih ploščic (vrstice `tiles`), trki, voda, nevarnosti, okras
    golf_ball.gd       krogla (RigidBody3D): kotaljenje po podlagi, veter, odboji
    golf_session.gd    pravila luknje: udarci, luknja, kazni, ustavitev, pretek časa, par + 4, igralci po vrsti, ghost
    golf_mill.gd       mlin (AnimatableBody3D; kot je funkcija takta → determinističen)
    golf_camera.gd     orbitalna kamera in pogled od zgoraj
    aim_input.gd       frača (dotik/miška), dva prsta / desni klik = kamera, tipkovnica
    aim_guide.gd       puščica in črta do prvega odboja
    golf_audio.gd      zvoki (Kenney + sintetiziran pljusk), commentary.gd (slovenski komentator, 40 napisov);
                       glasbo, ptiče in publiko (AI posnetki) predvaja ovojnica games/minigolf3d/zvok.js, ne Godot
    ghost_codec.gd     ghost: 10 vzorcev/s, int16 cm, base64
    bridge.gd          most do JS (games/minigolf3d/bridge.js)
  holes/hole_01..09.tscn, index.json, solutions.json
  models/ (Kenney Minigolf Kit, izbrani), models/nature/ (Nature Kit), audio/ (Impact Sounds, Music Jingles)
  tests/run_tests.gd + *_test.gd        testi brez okna
  tools/solve_holes.gd                  reševalec lukenj (referenčne rešitve, bot, dokaz »≤ par«)
  tools/explore.gd, snapshot.gd, probe_tiles.gd   razvojna orodja
```

## Odpri, igraj, izvozi

- **Urejevalnik:** Godot 4.8 → Import → `godot/minigolf3d/project.godot`. F5 požene luknjo 1 (brez ovojnice).
  Ukazna vrstica: `godot --path godot/minigolf3d -- --hole 3 --bot`.
- **Izvoz + testi:** iz korena repoja
  `powershell -ExecutionPolicy Bypass -File tools/godot-export.ps1` (najde Godot, uvozi, požene teste, izvozi v
  `games/minigolf3d/engine/` in zapiše `engine/manifest.json`). Ob neuspelem testu ne izvozi.
  `-Solve` najprej ponovno reši vse luknje (po spremembi fizike ali lukenj), `-SkipTests` samo izvozi.
- **V brskalniku:** `games/minigolf3d/?offline=1`, razvoj: `?hole=N` (vadba na luknji N), `?bot=1` (udarja referenčna
  rešitev), `?q=low|high` (kakovost), `?lazy` (Godot se naloži šele ob prvi luknji).
- `engine/` je **commitan** (repo nima build koraka, GitHub Pages ga servira takega). `index.wasm` (~31 MB, prek gzip ~9,6 MB)
  se spremeni le ob novi verziji Godota; ob spremembi igre se spremeni le `index.pck` (~0,3 MB).

## Testi (`tests/`, brez okna, `--fixed-fps 120`)

`godot --headless --fixed-fps 120 --path godot/minigolf3d --script res://tests/run_tests.gd [-- test_ime …]`

- `physics_test.gd`: ustavitev na ravnem, brez ustavitve na klancu, počasna krogla v luknjo / prehitra čez (»Prehitro!«),
  voda (+1, nazaj na mesto pred udarcem), izven igrišča, omejitev par + 4, pretek časa → varno mesto, vrstni red igralcev, ghost.
- `input_test.gd`: frača z dotikom prek `Viewport.push_input(event, true)` (smer = kamera, moč = dolžina), preklic, dva
  prsta vrtita kamero, posnemani kliki (`DEVICE_ID_EMULATION`) se ne štejejo in ne zaklenejo kazalca, tipkovnica.
- `bridge_test.gd`: verzija sporočil, oblika `ready` / `shot` / `holeDone` / `ghostFrame` / `holeComplete`.
- `solutions_test.gd`: vsaka luknja je z `holes/solutions.json` rešljiva v ≤ par, vsaj ena ima as.

JS stran (logika ovojnice in most) testira `tests/minigolf3d.js` (`node tests/run-node.mjs`, `tests.html`).

## Nova luknja

1. Kopiraj `holes/hole_09.tscn` → `hole_10.tscn`, spremeni `par`, `title`, `tee_yaw`, `tiles`, `deco`, `route`.
   Vrstica `tiles`: `"<kos> <x> <z> <rot> [y=<višina>] [s=sand|ice]"` (kos = ime .glb iz `models/`, posebej `water`, `mill`;
   celica = 4 m, −z je naprej; `rot` 0/90/180/270; odprt konec ploščic start/end/hole je pri −z). Manjkajoči model kopiraj iz
   Kenneyjevega zipa v `models/`.
2. Dodaj vnos v `holes/index.json` (`id`, `name`, `par`, `tags`).
3. `tools/godot-export.ps1 -Solve` — reševalec najde rešitev (≤ par, robustnost = koliko od 8 sosednjih udarcev tudi pade).
   Če je ne najde, je luknja pretežka ali fizika ne dopušča poti: popravi luknjo ali `route` (hevristika reševalca).
4. `tools/snapshot.gd` (`godot --path . --script res://tools/snapshot.gd -- hole_10`) naredi posnetka od zgoraj in s tee-ja v `.godot/`.

## Fizika (kratko)

- Svet je Kenneyjev ×4 (ploščica 4 m), krogla r = 0,14 m, gravitacija 16 m/s² (hitrejša, »igrača«), 120 korakov/s.
- Kotalni upor po podlagi (trava, pesek, led) v `golf_ball.gd`, ne s trenjem Jolta (to bi kroglo vrtelo nepredvidljivo).
- Tla in robovi so ločeni telesi: robovi odbijejo (0,62), tla skoraj ne (0,12), krogla 0 (Jolt vzame večjo vrednost).
  Navpične stranice plošč na stikih ploščic so izpuščene (sicer krogla na stiku poskoči).
- Jolt `max_angular_velocity` je dvignjen na 600 rad/s (privzetih 47 je hitro kroglo zaviralo).
- Luknja ujame kroglo, če je središče nad luknjo in hitrost < 3,4 m/s; hitrejša preskoči (»Prehitro!«).
- Mlini so kinematični in odvisni le od takta luknje, zato so rešitve in ghosti ponovljivi (rešitev hrani fazo mlina).
- Slow-mo ob robu luknje zniža `Engine.time_scale` in `physics_ticks_per_second` hkrati → korak ostane 1/120 s.

## Primerjava z JS igrami (Krogla, Frnikole)

Glej `PROGRESS.md` (sekcija Minigolf 3D → Primerjava) za meritve. Povzetek:

| | Minigolf 3D (Godot) | Hrčkova krogla (Three.js + lastna fizika) |
|---|---|---|
| Prenos (prvič) | 31,9 MB (wasm 30,5 + pck 0,34 + js 0,28), gzip ≈ 9,9 MB | 2,5 MB, prenešeno 1,4 MB (Three.js s CDN 1,2 MB) |
| Do pripravljenega pogona (localhost, brez predpomnilnika) | 0,68 s | meni takoj, 3D po izbiri kakovosti |
| Ocena pri 10 Mbit/s (izračun) | ≈ 8 s | ≈ 1,2 s |
| FPS namizje 1280×800 / 375×812 emulacija | 240 / 240 (omejitev 240 Hz zaslona), najslabša sličica 4,3 ms | — |
| Ob spremembi igre | 0,3 MB (`index.pck`) | spremenjeni moduli |
| Fizika | Jolt »zastonj«, a past: kotna hitrost, prožnost para, stiki ploščic | lastna, več dela, a popolnoma pod nadzorom |
| Modeli | `.glb` neposredno v Godot, brez pretvorbe | lastni pretvornik v en `.glb` |
| UI | ovojnica ostane HTML (hub, lestvice); Godot le HUD | vse v HTML/Canvas |
| Testi | headless Godot (fizika, dotik, most) + JS za ovojnico; počasnejši zagon | vse v Node, hitro |

Kaj bi naslednjič naredil drugače: ločena tla/robovi in izpust stikov že od začetka; reševalca lukenj bi pognal takoj po
prvi luknji (pokaže, kje fizika ne dovoljuje poti, npr. skakalnica), in manj oblike ploščic izpeljeval iz Kenneyjevih mrež
(lastni preprosti trkalniki bi bili bolj predvidljivi).
