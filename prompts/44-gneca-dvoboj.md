# Prompt za AI agenta: Gneča — sklopa Tovarna in Zima, trgovina (2. del)

> **Stanje:** ✅ narejeno (commit `f71e78d`, 29. 12. 2026) — sklopa Tovarna in Zima, topovi in kostumi v trgovini; brez multiplayerja

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/44-gneca-dvoboj.md in ga v celoti izvedi.«**
>
> Ozadje: točka 62 v `PREDLOGI-IGER.md`. 1. del (prompt 40) je naredil solo igro: kampanja 20 nivojev, delavnica,
> dnevni nivo, napredek online. Ta del doda dva nova sklopa in kozmetiko. **Ime, liki, nivoji, grafika,
> napisi in zvok ostanejo naši**: ne posnemaj nobene obstoječe igre.
>
> **Brez multiplayerja.** Uporabnik je 26. 12. 2026 odločil, da dvoboja, 2v2 in iger v živo ne bo; igra ostane za enega igralca.
> Ime datoteke (`-dvoboj`) je ostalo zaradi sklicev.

---

## Kaj že obstaja (1. del — preberi, preden začneš)

- `games/gneca/README.md` (kontrole, pravila vrat, format nivoja, moduli, `balance.js`) in sekcija Gneča v `PROGRESS.md`.
- **Simulacija** `sim.js`: `createState(level, { seed, params })`, `step(st, { tx, fire, giant })`, `hashState(st)` (FNV, 8 hex),
  `addUnit(st, 'me'|'en', x, z, hp, kind)`, `timeLeft(st)`. Strani sta `st.me` in `st.en`: gosta tipizirana polja
  (`x, z, r, hp: Float32Array`, `kind: Uint8Array` 0 tekač / 1 velikan, `mask: Uint32Array` uporabljena vrata, `ph`), `n` živih,
  odstranjevanje z zamenjavo z zadnjim (`compact`). Naključje je mulberry32 v `st.rs` (začetek iz `shared/util.js` `rng(seed)`).
  Koordinate: `x` levo–desno, `z` od mojega topa (0) do sovražnega stolpa (`L.length`). Vrata delujejo **samo na `st.me`**.
  Sovražni valovi so urnik v nivoju (`expandWaves`), sovražnik nima topa.
- **Dogodki** `st.events` (`shot, pop, clash, minus, cut, tower, zap, giant, egiant, turretdown, wave, gatechange, gatespent,
  breach, win, lose`) bere `render.js`/`audio.js`; igra jih počisti po sličici.
- `grid.js` (`Grid.build/query`, celice 1×1), `level.js` (`normalizeLevel`, `validateLevel`, `expandWaves`, `MAX_GATES` 32),
  `score.js` (`scoreOf`, `starsOf`, `resultOf`, `gearsFor`), `autopilot.js` (`pathValue`, `createAutopilot`), `daily.js`
  (`dailyLevel(seed)`, `DAILY`), `upgrades.js` (`UPGRADES`, `paramsFor`, napredek: `newProgress`, `sanitizeProgress`,
  `recordLevel`, `isUnlocked`, `newerProgress`), `render.js` (`Renderer`: `load(st)`, `events(st, evs)`, `frame(st, dt)`,
  `setQuality`, `showGrid`, `info`), `render/figures.js` (`Crowd`, `InstancedMesh` telo + oči, `facing` 0 ali π),
  `render/lane.js` (`buildLane`, `Tag`, `labelTexture`), `render/fx.js`, `render/looks.js` (`LOOKS`, `SIDE`), `input.js`
  (`Input.sample(dt)`), `audio.js`, `ui-game.js` (`renderMenu`, `Hud`, `debugPanel`, `resultHtml`, `ACH`), `game.js`.
- **Napredek online:** `hub.loadSave()` / `hub.writeSave(data, { rev })` → skupna tabela `game_saves` (`supabase/schema.sql`).
- Nivoji `levels/index.json` (sklopa `puscava`, `kanjon`) in `levels/<id>.json`. Format:
  `{ id, name, set, theme, length, width, time, towerHp, boss?, hint, gates:[{x,z,w,op:'+'|'x'|'-'|'/',v,move?:{amp,speed,phase},
  change?:{after,to,op?}}], obstacles:[{type:'fence'|'roller'|'saw',x,z,w,d,r,amp,speed,phase}], turrets:[{x,z,hp,rate,range}],
  waves:[{t,n,every,until,grow,giant,hp}], stars:[meja2, meja3] }`. Teme: `puscava`, `kanjon` (`THEMES` v `level.js`).
- **Uglaševanje:** `node tools/gneca-tune.mjs [--write] [id…]` (HP stolpa 200 + 35 × indeks, šef 1200; bisekcija moči valov do
  ciljnega časa avtopilota s pričakovanimi nadgradnjami; meje zvezdic iz istih tekov).
- **Izmerjeno:** simulacija 600 + 600 = 0,27 ms/korak (Node); izris na namizju (RTX 5080) 0,35–0,54 ms/sličico. **Ni izmerjeno:**
  FPS na pravem telefonu in v vidnem podoknu (podokno je bilo skrito). Ročno igranje je bilo le s skriptnim korakanjem.
- Dnevni nivo: avtopilot s fiksnimi nadgradnjami zmaga 195/200 seedov.

---

## Igra (2. del)

### Dva nova sklopa kampanje (vsak 10 nivojev s šefom)
- **3 Tovarna:** tekoči trakovi (nova ovira `belt`: premakne tekače bočno), stiskalnice (ritmično ubijejo), vrata, ki se
  odpirajo in zapirajo; šef: stolp, ki menja vrata pred sabo.
- **4 Zima:** led (tekači drsijo: manj ločevanja, bočni zamah), snežne kepe (valjar, ki raste), zamrznjena vrata (odtajajo se po
  N prehodih); šef: ledeni velikani v valovih.
- Nove teme v `render/looks.js` (`tovarna`, `zima`) in `THEMES`; uglasi z `tools/gneca-tune.mjs` (nadaljuj krivuljo HP stolpa).
  Odklep: sklop 3 po šefu Kanjona.

### Predmeti v trgovini (samo videz)
- `shared/cosmetics.js`: `GAME_SLOTS.gneca = ['cannon', 'runner']`, predmeti v `GAME_ITEMS` (`kind: 'game', game: 'gneca'`):
  vsaj 6 barv/oblik topa in 8 kostumov tekačev (barva telesa, klobuček/čelada, oči), nekaj z odklepom prek dosežkov.
  Opremljanje `hub.equip('gneca.cannon', id)`, branje `hub.gameItem('gneca', 'cannon')`.
  SQL blok: `node tools/shop-sql.mjs --write` (+ migracija).
- Barva strani ostane berljiva (moji/sovražni tekači): kostum spremeni odtenek in dodatke, ne zamenja modre/rdeče.

### Hub
- Nova dosežka: `tovarna`, `zima` (premagaj šefa sklopa). XP, `reportGame` in `reportEvent` delujejo kot v 1. delu,
  tudi za nova sklopa. V `games.json` ostane `single` in en igralec.

### Testi (`tests/gneca.js` ali `tests/gneca2.js`, vključi v `tests/tests.js`)
- Determinizem: isti seed + isti vnosi → isti hash tudi z novimi ovirami; testi 1. dela ostanejo zeleni.
- Nove ovire (trak, stiskalnica, led, kepa, zamrznjena vrata), validacija novih nivojev, avtopilot zmaga vse nove nivoje z
  največjimi nadgradnjami; katalog trgovine = SQL (obstoječi test).

## Kenney asseti (CC0)

| Paket | Za kaj | Nujno | Brez paketa |
|---|---|---|---|
| [Factory Kit](https://kenney.nl/assets/factory-kit) | okras sklopa Tovarna | ne | primitivi |
| [Holiday Kit](https://kenney.nl/assets/holiday-kit) | okras sklopa Zima | ne | primitivi |

- Zipe pripravi uporabnik v `kenney/` v korenu repoja (v `.gitignore`). Kenney.nl zavrača samodejni dostop (403): ne prenašaj
  sam in ne čakaj. Manjkajoč zip ne ustavi dela: uporabi rešitev iz tabele in to napiši v končni odgovor.
- Povezave in vsebina paketov niso preverjene. Najprej preglej zip (tudi `License.txt`, CC0), razširi ga v začasno mapo.
- V repo le uporabljene datoteke (`games/gneca/models/`) in vpis v skupni `CREDITS.md` v korenu. Zipov ne commitaj in ne briši;
  na koncu povej uporabniku, katere lahko izbriše.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija za to igro: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja.
2. `shared/README.md` — API (`hub`, `room`, `ui`) s primeri (tudi `loadSave`/`writeSave`, predmeti za igre).
3. `games/gneca/README.md` in sekcija Gneča v `PROGRESS.md`.

### Tehnično
- Igra v `games/gneca/`, **brez build koraka**, ES moduli, relativne poti, besedila v slovenščini.
- `import { hub, ui } from '../../shared/hub.js'`; Three.js ostane **0.160.0** (isti importmap).
- **Po vsaki odigrani igri pokliči `hub.reportGame({ won, players, score, daily })`** (enkrat na igralca).
- Napredek (nova sklopa, odklepi) ostane v istem zapisu `hub.writeSave` — **nič samo lokalno**.
- Čisto logiko daj v ločene module brez DOM-a in dodaj teste v `tests/tests.js`.
- Telefon (portret, 375 px) in namizje.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni (tudi vsi obstoječi testi).
4. Offline način (`?offline=1`): nova sklopa, odklep po šefu Kanjona, napredek po osvežitvi, nakup in oprema kozmetike.
   Če je podokno brskalnika skrito, prosi uporabnika, naj ga pokaže (rAF v skritem podoknu teče ~1/s).
5. Ročno odigraj vsaj 2 nova nivoja vsakega sklopa in oba šefa; izgled na **telefonu (375×812)** in **namizju**; izmeri FPS.
6. `games.json`: posodobi vnos `gneca` (opis; test sheme mora uspeti).
7. Posodobi `PROGRESS.md`, `games/gneca/README.md` (novi elementi nivoja), korenski `README.md` in
   **stanje prompta**: vrstica na vrhu → ✅ s commitom, vrstica v `prompts/README.md` (in seznam »Kaj lahko poženem zdaj«),
   oznaka pri točki 62 v `PREDLOGI-IGER.md`.
8. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, kaj (če kaj) moram narediti v Supabaseu
in kaj ni bilo preverjeno.
