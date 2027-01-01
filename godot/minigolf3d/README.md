# Minigolf 3D — Godot projekt

Prva igra v repoju, narejena v **Godotu 4.8** (GL Compatibility). Godot dela **samo igro na luknji**:
fiziko, kamero, fračo, zvok, komentatorja. Vse ostalo (meni, lestvice, XP, dosežki, naloge, napredek online,
izmenična igra, kartica rezultatov) je HTML ovojnica v `games/minigolf3d/`. Pogovarjata se prek mostu (JSON sporočila z verzijo).

Prenova 1. 1. 2027 (»fizika 2«): lastna fizika namesto Jolta, steze iz kode namesto Kenneyjevih ploščic, modeli in teksture
iz Blenderja. Ker so rezultati neprimerljivi, ima igra novo lestvico (`igrisce:f2`) in nove ključe rekordov (`FIZIKA` v `logic.js`).

```
godot/minigolf3d/
  project.godot, export_presets.cfg     Web izvoz brez niti (deluje na GitHub Pages brez COOP/COEP)
  scenes/main.tscn                      glavni prizor (scripts/main.gd: HUD, ukazi mostu, bot, samodejna kakovost)
  scripts/
    golf_tuning.gd + resources/golf_tuning.tres   VSE fizikalne številke na enem mestu
    course_geom.gd     oblika luknje iz opisa: višina tal, robovi, ovire, voda. EN vir za fiziko, izris, merjenje in reševalca
    ball_sim.gd        fizika krogle (brez vozlišč, deterministična): kotaljenje, zdrs, odboji, let, rob in dno jamice
    course_builder.gd  izris luknje iz CourseGeom: tla, leseni robovi, podzidki, ovire, ribnik, trata, okras, šopi trave
    props.gd           modeli iz Blenderja in njihova gradiva (MultiMesh za okras)
    okolje.gd          sonce, nebo, megla in barve treh tem (jutro 1–3, jesen 4–6, večer 7–9)
    golf_hole.gd       luknja: podatki iz .tscn, sestavi geom in izris
    golf_ball.gd       krogla na zaslonu (BallSim + senca + sled)
    golf_session.gd    pravila luknje: udarci, luknja, kazni, ustavitev, pretek časa, par + 4, igralci po vrsti, ghost
    golf_mill.gd       mlin (kot je funkcija takta → determinističen; zbledi, ko je kamera v njem)
    golf_camera.gd     orbitalna kamera, zoom, prelet na začetku luknje, pogled od zgoraj
    aim_input.gd       frača (dotik/miška), dva prsta / desni klik = kamera, kolešček / ščip = zoom, tipkovnica
    aim_guide.gd       palica in pikčasta napoved poti (isti BallSim kot udarec)
    golf_audio.gd      zvoki (Kenney + sintetiziran pljusk), commentary.gd (slovenski komentator, 40 napisov);
                       glasbo, ptiče in publiko (AI posnetki) predvaja ovojnica games/minigolf3d/zvok.js, ne Godot
    ghost_codec.gd     ghost: 10 vzorcev/s, int16 cm, base64
    bridge.gd          most do JS (games/minigolf3d/bridge.js)
  shaders/                              predmet (izreže, kar zakriva kroglo), steza, trata, voda, krogla …
  holes/hole_01..09.tscn, index.json, solutions.json
  models/, textures/                    ustvarjeno z Blenderjem (tools/blender_*.py), audio/ (Kenney)
  tests/run_tests.gd + *_test.gd        testi brez okna
  tools/solve_holes.gd                  reševalec lukenj (referenčne rešitve, bot, dokaz »≤ par«)
  tools/blender_modeli.py, blender_teksture.py   modeli in teksture iz kode
  tools/snapshot.gd, perf.gd, make_ghost.gd      posnetki luknje, čas sličice po sklopih, preizkusni ghost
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
  se spremeni le ob novi verziji Godota; ob spremembi igre se spremeni le `index.pck` (~2,2 MB).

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

1. Kopiraj najbolj podobno `holes/hole_0N.tscn` → `hole_10.tscn`. Oblika je v poljih `celice` (kje je steza), `voda`, `relief`,
   `ovire`, `okras`, `pot`, `tema`, `tee`, `luknja`; zapis vrstic je opisan v glavah `course_geom.gd` in `golf_hole.gd`. −z je naprej.
2. Dodaj vnos v `holes/index.json` (`id`, `name`, `par`, `tags`).
3. `tools/godot-export.ps1 -Solve` — reševalec najde rešitev (≤ par, robustnost = koliko od 8 sosednjih udarcev tudi pade).
   Če je ne najde, je luknja pretežka: popravi jo ali `pot` (hevristika reševalca).
4. `tools/snapshot.gd` (`godot --path . --script res://tools/snapshot.gd -- hole_10`) naredi posnetke v `.godot/`.

## Modeli in teksture

`blender --background --python tools/blender_modeli.py -- drevo_a mlin …` (imena neobvezna) zapiše `models/*.glb`; barva in
senčenje (AO) sta v ogliščih, zato modeli ne potrebujejo tekstur. `blender_teksture.py` naredi filc, les, kamen, šum in nebo.

## Fizika (kratko)

- Steza je v metrih (celica 4 m), krogla r = 0,14 m, 120 korakov/s, korak je vedno 1/120 s.
- `BallSim` računa stik s ploskvijo `CourseGeom` (višina in normala), zato ni stikov med ploščicami, na katerih bi krogla poskočila.
- Ob udarcu krogla najprej drsi, nato se kotali; upor je odvisen od podlage (trava, pesek, led).
- Jamica ima rob in dno: počasna krogla pade vanjo, hitrejša se zavrti ob robu, prehitra jo preleti.
- Mlini in drsniki so odvisni le od takta luknje, zato so rešitve, napoved poti in ghosti ponovljivi (rešitev hrani fazo).
- Slow-mo ob robu luknje zniža `Engine.time_scale` in `physics_ticks_per_second` hkrati.

## Kakovost

Visoka: MSAA 4×, sence, polni šopi trave. V brskalniku se ob počasni sliki sama zniža (`_adapt_quality` v `main.gd`): najprej
ločljivost 3D slike, glajenje in trava, sence šele pod ~30 FPS. Izmerjeno na Intel UHD (1536×1152, luknja 6): prej 29, zdaj 35 FPS.

## Primerjava z JS igrami (Krogla, Frnikole)

Meritve veljajo za prvo različico (Jolt, Kenney), pred prenovo.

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
