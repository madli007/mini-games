# `shared/` — API za igre

Vse, kar igra potrebuje od huba: prijava, profil, XP, lestvice, dosežki, dnevni seed,
sobe z room kodo, realtime in skupni UI. **Igra uvozi samo `hub.js`.**

```html
<link rel="stylesheet" href="../../shared/ui.css">
<body class="mg">
  ...
  <script type="module" src="game.js"></script>
</body>
```

```js
import { hub, ui } from '../../shared/hub.js';

await hub.init({ gameId: 'moja-igra' });   // prijava + modal za vzdevek, če ga še ni
ui.header({ title: 'Moja igra' });          // »← Hub«, ime igre, profil
```

Igre **ne vedo**, ali teče Supabase ali offline način — API je isti.
**Izjema je Kazino** (samo s povezavo): `hub.kazinoState()`, `hub.kazinoSpin(avtomat, vložek)`, `hub.kazinoBonusReveal(avtomat, kamen)`,
`hub.kazinoExchange()` (kovanci → žetoni), `hub.kazinoJackpot()` in `hub.kazinoLeaderboard()` offline vržejo napako `online_only`; `hub.onKazinoJackpot(cb)` offline ne naredi nič. Takšna igra ima v `games.json` `"online": true` (kartica offline pokaže obvestilo, samodejnih nalog »Odigraj igro …« ni).
**Delna izjema je zbirka Arkane**: `hub.arkana(fn, args)` kliče RPC `arkana_<fn>` (`state`, `starter`, `open_pack`, `reward`,
`dismantle`, `craft`, `album`, `campaign_*`; dvoboj: `lock_deck`, `match_end`, `match_reveal`; paketni turnir: `sealed_state`, `sealed_start`,
`sealed_join` (`p_kind`: `sealed` ali `draft`), `sealed_deck`, `sealed_result`, `sealed_finish`; draft: `draft_begin`, `draft_state`, `draft_pick`; `supabase/games/arkana.sql`; seznam dovoljenih je `ARKANA_RPC` v `adapters/supabase.js`) in offline vrže `online_only`. Arkana v `games.json`
**nima** `"online": true` — trening, predloge, peskovnik in vodič delujejo offline; zbirka (iskre ✦, paketki, album, prah) pokaže
»Zbirka deluje samo s povezavo«. Iskre so zaprt sistem: s kovanci se ne menjajo v nobeno smer.

| Datoteka | Vsebina |
|---|---|
| `hub.js` | glavni vhod: `hub` (profil, XP, lestvice, dosežki, seed, sobe) in re-export `ui`, `Room`, `util` |
| `room.js` | razred `Room` (lobby, broadcast, presence, prenos hosta, stanje, poteze) |
| `ui.js`, `ui.css` | skupni gradniki in izgled |
| `themes.js` | barve menija za vsako igro in naslovne slike iger (glej »Tema igre«) |
| `util.js` | čista logika (PRNG, dnevni seed, kode sob, nivoji, validator sheme) |
| `economy.js` | kovanci: viri, omejitve, niz dni, popust (čista logika) |
| `quests.js` | generator dnevnih/tedenskih nalog in napredek (čista logika) |
| `recap.js` | letni povzetek: `yearRecapLocal` / `groupRecapLocal` (offline), `buildSlides`, kartica `drawCard` (čista logika) |
| `achievements.js` | **katalog dosežkov** (vir resnice: naslov, ikona, opis, kategorija, skriti), `gameAch(game)`, `def`, `isKnown`, `progress(rows)` za profil |
| `advent.js`, `advent.json` | adventni koledar 1.–24. 12. (izzivi, stanja okenc, mejniki — čista logika) |
| `cosmetics.js`, `cosmetics.css` | katalog kozmetike (108 predmetov; `currency: 'chips'` = samo za žetone kazina), dnevna ponudba, pogoji; izgled |
| `storage.js` | varen `localStorage` (vse v `try/catch`) |
| `landscape-mode.js` | cel zaslon ob ležečem položaju na telefonu (ob prvem dotiku); vklopi ga `hub.init({ gameId })` sam |
| `sport/` | športni okvir: tekma v serijah, replay v živo, sezona pokala, KO/turneja, kariera (glej `sport/README.md`) |
| `glasba.js` | predvajalnik posnetih zank: `createSkladbe` (igraj, ustavi, vklopi; vzorec `games/krogla/audio.js`), kratki učinki `createUcinki` (`predvajaj` vrne false, dokler posnetka ni → sinteza; vzorec `games/gneca/audio.js`) in jedro `createGlasba`, ki ga igra osvežuje sama (Lane wars); igra ga uvozi neposredno |
| `gfx/` | grafična osnova za 3D igre na three.js 0.187: kakovost, nebo, naknadna obdelava, posnetek (glej `gfx/README.md`) |
| `config.js` | Supabase URL in javni ključ (prazno = offline) |
| `adapters/local.js` | offline: `localStorage` + `BroadcastChannel` |
| `adapters/supabase.js` | Supabase: anonimna prijava, RPC, realtime |
| `adapters/types.js` | JSDoc tipi vmesnika adapterjev |

---

## `hub` — osnovno

### `await hub.init({ gameId, scoreOrder, requireProfile })`
- `gameId` — id iz `games.json` (male črke, številke, `-`).
- `scoreOrder` — `'desc'` (privzeto, več je bolje) ali `'asc'` (manj je bolje, npr. čas).
- `requireProfile` — `false` = ne pokaži modala za vzdevek (npr. igra, ki hub rabi le za XP).

Večkratni klici vrnejo isto obljubo. Po `init`:

| Lastnost | Pomen |
|---|---|
| `hub.profile` | `{ id, nickname, avatar: { emoji, color }, xp, coins, equipped, streak, best_streak, streak_day }` ali `null` |
| `hub.coins` | stanje kovancev |
| `hub.userId` | id prijavljenega |
| `hub.mode` | `'supabase'` ali `'local'` |
| `hub.offline` | `true`, če teče offline način |
| `hub.room` | trenutna soba ali `null` |

### Profil
```js
await hub.updateProfile({ nickname: 'Ana', avatar: { emoji: '🦊', color: '#ff4fd8' } });
// napaka: err.code === 'nickname_taken' | 'invalid'
const off = hub.onProfile(p => console.log(p.nickname, p.xp));   // pokliče se takoj in ob spremembah
ui.profileModal();                                               // okno za urejanje
```

### Lestvice (»na časten način«)
```js
await hub.submitScore(1234, { seed: hub.dailySeed(), meta: { level: 3 } });
const top = await hub.getLeaderboard({ seed: hub.dailySeed(), limit: 10, period: 'today' });
// [{ user_id, nickname, avatar, score, created_at }] — najboljši rezultat vsakega igralca
const top10 = await hub.getTopScores({ seed: 'rekord:orlova', limit: 10 }); // posamezni rezultati (isti igralec večkrat), z meta
const mine = await hub.getTopScores({ seed: 'rekord:orlova', mine: true }); // samo moje igre (vse, ne le najboljša)
const best = await hub.getMyBest({ seed: hub.dailySeed() });   // število ali null
```
- `seed: null` (privzeto) = vsi rezultati igre, ne glede na seed.
- `period`: `'all'` | `'today'` (od ljubljanske polnoči) | `'week'` (zadnjih 7 dni).
- `order` povozi `scoreOrder` iz `init`.

### XP in nivoji
```js
const { xp, granted } = await hub.awardXp(50, 'zmaga');   // največ 500 na klic, 5000 na dan
hub.level();        // { level, current, next, progress } za trenutni profil
hub.level(1234);    // za poljuben XP
```
Krivulja: nivo 1→2 stane 100 XP, vsak naslednji 75 XP več (100, 175, 250, …).
Ob novem nivoju se pokaže toast. Priporočilo: 20–50 XP za odigrano igro, 50–150 za zmago.

### Dosežki
```js
await hub.unlock('pod-200');                                          // naslov in ikona iz kataloga; toast samo ob prvem odklepu
const mine = await hub.getAchievements();                             // te igre
const all = await hub.getAchievements({ game: null });                // vseh iger
const his = await hub.getAchievements({ game: null, userId: id });    // tujega igralca (za profil)
const { profile, stats } = await hub.getPublicProfile(id);            // javni profil (RPC public_profile); null = ga ni
```
**Vsak dosežek mora biti v `shared/achievements.js`** (vrstica `[key, naslov, ikona, opis, kategorija]`, skriti z
`{ hidden: true }`). Igra seznam za svoj UI dobi z `achievements.gameAch('<id>')` (`import { achievements } from '../../shared/hub.js'`).
`hub.unlock` vzame naslov in ikono iz kataloga; podana `{ title, icon }` velja le za neznane ključe (v offline načinu ali z
`?debug=1` izpiše `console.warn`). Dinamični ključi (npr. `skoki:odklep-<skakalnica>`) so v `DYNAMIC` in ne štejejo v »x / y«.
Test `tests/achievements.js` preveri skladnost kataloga in kode v obe smeri. Toast dosežka je povezava na `profile.html#dosezki`.
`key`: male črke, številke, `-`, `_` (do 40 znakov).

Prvi odklep dosežka prinese tudi **15 kovancev** in šteje za naloge (»Odkleni nov dosežek«).

### Ghosti (posnetki voženj)
Za igre z dirkanjem na čas (Hrčkova krogla, Motorist): en ghost na (igralec, proga, zrcalo);
shrani se **le boljši čas**. `data` je niz base64 (≤ 60.000 znakov) — kodiranje izbere igra (npr. `games/krogla/ghost.js`).
```js
await hub.saveGhost({ level: '03-skodelice', mirror: false, timeMs: 18820, data });   // { saved: true|false } ali null
const list = await hub.getGhosts({ level: '03-skodelice', limit: 10 });
// [{ user_id, nickname, avatar, equipped, time_ms, created_at }] — brez podatkov, urejeno po času
const g = await hub.getGhost({ level: '03-skodelice', userId: list[0].user_id });       // { user_id, time_ms, data } ali null
```
- Offline: `localStorage` (`db:ghosts`). Supabase: tabela **`<igra>_ghosts`** (`user_id`, `level`, `mirror`, `time_ms`, `data`,
  `created_at`; pk `(user_id, level, mirror)`, branje za vse prijavljene) in RPC **`<igra>_save_ghost(p_level, p_mirror, p_time_ms, p_data)`**
  (preveri velikost in nemogoče čase). Nova igra skopira `supabase/games/krogla.sql` in zamenja predpono.
- **Več je bolje** (npr. točke skoka, Smučarski skoki): `order: 'desc'` pri `saveGhost` in `getGhosts`. Rezultat (celo
  število) gre v isto polje `timeMs`/`time_ms`; offline adapter shrani le večji rezultat in uredi padajoče, na Supabase to
  uveljavi RPC igre (`skoki_save_ghost`: `where g.time_ms < excluded.time_ms`, glej `supabase/games/skoki.sql`).
  Privzeto `order: 'asc'` — obstoječe igre (Krogla) so nespremenjene.
  ```js
  await hub.saveGhost({ level: 'orlova', timeMs: encodeBoard(142.3, 131.5), data, order: 'desc' });
  const best = await hub.getGhosts({ level: 'orlova', order: 'desc' });
  ```
- Lestvica z izbiro vrstice: `ui.leaderboard(el, { …, onRow: (row, tr) => …, rowHint: row => ' 👻' })` (npr. klik → ghost tega igralca).
  `nameHint: row => html` doda HTML takoj za imenom (npr. grb igralca v Herodlu: `herodex.emblemHtml(row.user_id)`).

### Objavljene proge igralcev (»proge skupnosti«)
Za igre z urejevalnikom prog (Hrčkova krogla, Motorist). Igralec objavi progo, vsi prijavljeni jo vidijo in igrajo; lestvica proge
je navaden `submitScore` s seedom `'custom:<id>'` (brez spremembe sheme huba).
```js
const { id, updated } = await hub.publishLevel({ name, hash, data, devMs, replace });   // vrže napako z e.code
const list = await hub.listLevels({ sort: 'new' | 'popular', limit: 50, userId });       // brez data, z nickname/avatar/equipped
const L = await hub.getLevel(id);                                                         // { …, data } ali null
await hub.deleteLevel(id);                                                                // samo svojo → true/false
const all = await hub.listLevels({ sort: 'likes', extra: ['theme', 'likes'] });              // dodatni stolpci igre (Motorist)
await hub.likeLevel(id, true); const ids = await hub.myLikes(); const week = await hub.weeklyLevel();   // všečki, proga tedna (Motorist, Alu obramba)
await hub.levelResult(id, won); await hub.reportLevel(id);                                   // poskus/zmaga, prijava (Alu obramba); sort: 'hard' = najmanj zmag
await hub.levelPlayed(id);                                                                // vsak igralec šteje enkrat (plays)
```
- Omejitve (oba adapterja): ime 2–40 znakov, `hash` 8 hex znakov (ista proga istega igralca = posodobitev), `data` ≤ 60.000 znakov
  JSON z `map` in `size` (Motorist: `terrain`, `objects`, `start`, `finish`), `devMs` (0, 600.000), največ 20 prog na igralca. Kode napak: `invalid_level`, `level_too_big`, `too_many_levels`.
- Offline: `localStorage` (`db:levels`, `db:levelPlays`). Supabase: tabeli **`<igra>_custom_levels`** (branje za vse prijavljene, brisanje
  le svojih) in **`<igra>_custom_plays`**, RPC **`<igra>_publish_level(p_name, p_hash, p_data, p_dev_ms, p_replace)`** in
  **`<igra>_level_played(p_id)`** (`security definer` v shemi `private`, glej `supabase/games/krogla.sql`).
- `data` je tuj vnos: igra ga mora pred igranjem validirati, ime prikazati kot besedilo (`textContent`).

### Shranjen napredek igre (kariera, nadgradnje, odklepi) — **online**
Napredek igralca (kariera, nadgradnje, zvezdice, odklepi …) **ne sme biti samo v `localStorage`**: shrani ga prek huba,
da sledi igralcu na vse naprave. En JSON zapis na (igralec, igra, slot).
```js
const s = await hub.loadSave();                       // { data, rev, updated_at } ali null (ni zapisa / napaka)
await hub.writeSave(prog, { rev: prog.rev });         // true ob uspehu, false ob napaki (npr. brez povezave)
await hub.loadSave({ slot: 'kariera' });              // več neodvisnih zapisov igre (slot: a-z0-9_-, do 24 znakov)
```
- `rev` je števec različic (igra ga poveča ob vsaki spremembi). Ročni vzorec (`games/gneca/game.js`): lokalna kopija
  v `shared/storage.js` kot predpomnilnik, ob nalaganju vzemi novejšega (večji `rev`), ob spremembi zapiši oboje.
- `data` ≤ 60.000 znakov kot JSON (sicer napaka `invalid`). Igra mora prebrani zapis **validirati** (tuj vnos).
- Offline: `localStorage` (`db:saves`). Supabase: **ena skupna tabela `game_saves`** v `supabase/schema.sql`
  (`user_id`, `game`, `slot`, `data jsonb`, `rev`, `updated_at`; pk `(user_id, game, slot)`, RLS: branje in pisanje le svojih
  vrstic). Nova igra **ne potrebuje** svojega SQL-a za napredek.

#### Najlažje: `shared/progress.js` (`cloudSync`) — obstoječi lokalni ključi gredo sami online
Igra še naprej bere in piše `S.load` / `S.save` kot doslej, le opiše, kateri ključi so napredek:
```js
import { cloudSync, merge as M } from '../../shared/progress.js';
const cloud = cloudSync(hub, { slot: 'napredek', rules: [
  { name: 'best', key: u => `igra:best:${u}`, check: v => (Number.isFinite(v) ? v : undefined), merge: M.max },
  { name: 'daily:', prefix: u => `igra:daily:${u}:`, re: /^\d{4}-\d{2}-\d{2}$/, check: v => (v === true || undefined), merge: M.or, cap: 40 },
] });
await cloud.ready;     // takoj po hub.init in PRED branjem napredka (največ ~4 s, nato igra teče lokalno)
```
- Ob zagonu prebere zapis s strežnika, ga po pravilih združi z lokalnimi ključi in rezultat zapiše lokalno in (če se razlikuje)
  na strežnik. **Star lokalni napredek se ob prvem zagonu sam preseli.** Vsak kasnejši `S.save`/`S.remove` ujetega ključa
  sproži sinhronizacijo (zamik 1,5 s; ob skritju strani takoj) — `shared/storage.js` ima zato `S.onChange(fn)`.
- `check(v)` validira (tudi lokalno) in vrne vrednost ali `undefined` (zavrženo). `merge(lokalno, strežnik)` je čista funkcija
  za konflikt: `M.max`, `M.min`, `M.or`, `M.union(cap)`, `M.minBy`/`M.maxBy` (objekt števil), `M.longer`, `M.latest` (polje `t`),
  `M.newer(score)` (večji `rev` v vrednosti, ob enakem več napredka — za stanja, ki jih ni mogoče združiti, npr. kariera).
- **Tristransko:** lokalno se hrani osnova (zgoščene vrednosti zadnjega skupnega stanja, `progress:<igra>:<slot>:<uid>`).
  Če se je spremenila le ena stran, zmaga ta (tudi urejanje in **brisanje** z druge naprave); `merge` odloči le, ko sta se
  spremenili obe ali osnove še ni (selitev). Napaka pri branju (brez povezave) ne spremeni ničesar.
- Prevelik zapis: `shrink(bag, max)` igre (npr. odreže ghoste) ali samodejno najstarejša predponska imena.
- Primeri: `games/skoki/cloud.js` (4 sloti: kariera, skakalci, rekordi, napredek), `games/krogla/cloud.js`; testi: `tests/progress.js`.

### Kovanci, naloge, trgovina, kozmetika
**Vsaka igra po vsaki odigrani igri pokliče `hub.reportGame`** (solo in multiplayer, enkrat na igralca):
```js
await hub.reportGame({ won: true, players: 4, score: 231, daily: true });
//   won: zmaga (šteje le pri players ≥ 2) · players: število igralcev · score: rezultat (za naloge)
//   daily: odigran dnevni izziv · vrne { coins, granted, streak, streak_bonus } ali null
await hub.reportEvent('reakcija:avg', 231);   // poseben dogodek za naloge (ime 'igra:ime')
await hub.reportEvent('zaporedje:steps', 1, { times: 55 });   // isti dogodek večkrat v enem klicu (≤ 100)
await hub.awardCoins(20, 'bonus');            // bonus iz igre: ≤100 na klic, skozi dnevno mejo
hub.coins                                     // trenutno stanje (tudi hub.profile.coins)
```
**Dnevnik iger (`play_log`):** vsak `reportGame` zapiše vrstico (`day` po Ljubljani, `game`, `players`, `won`, `score`
— celo število ali null, `room` — koda trenutne sobe `hub.room`, če obstaja), **tudi ko je dnevna meja kovancev dosežena**.
Supabase: tabela `public.play_log` (vsak bere samo svoje vrstice, pisanje samo prek RPC `report_game(p_game, p_won,
p_players, p_score, p_room)`); offline: `db:play_log` (zadnjih 5000 vrstic). Branje: `await hub.getPlayLog({ from: '2026-01-01' })`
(za letni povzetek). Stare vrstice se ne brišejo.

### Letni povzetek (»Tvoje leto v mini igrah«, `recap.html`)
```js
const r = await hub.getYearRecap({ year: 2026 });   // samo moji podatki ali null
// { year, log_start, games, days_played, by_game: [{ game, n, best }] (top 5), best_streak, top_hour, top_weekday (1 = pon),
//   wins_mp, coins_earned, coins_spent, items_bought, top_item: { id, price }, achievements, rarest: { game, key, title, icon, holders },
//   players_total, xp_gained, level_start, level_end, best_scores: [{ game, best, rank, total }], mates: [{ id, nickname, avatar, equipped, n }],
//   first_game: { day, game }, estimated: { games, days_played, by_game, best_streak, top_hour, top_weekday, wins_mp, first_game, mates } }
const g = await hub.getGroupRecap({ year: 2026 });   // { players, games, top_game, grinder, night_owl, record_holder, list } — le igralci z ≥ 5 igrami
hub.today();                                          // ljubljanski datum ali (samo offline) ?datum=
```
- Supabase: RPC **`year_recap(p_year, p_asc)`** in **`group_recap(p_year, p_asc)`** (`p_asc` = igre s `scoreOrder: 'asc'`, hub ga poda sam).
  Od uvedbe `play_log` natančno; prej **približek** (po dnevu in igri večje od `game_scores` in `coin_ledger 'game'`), zato `estimated`.
  Soigralci (ista koda sobe, dan in igra) le iz `play_log`. Offline: isti izračun v `shared/recap.js` (brez zgodovine XP → `level_start: null`).
- Diapozitivi: `buildSlides(recap, group, games, { profile })` → `[{ id, title, big, sub, note, color, count?, items?, people? }]`; brez podatkov
  se diapozitiv izpusti, pod 5 igrami kratka različica. Kartica: `drawCard(canvas, cardData(recap, games, profile))` (1080×1920 PNG).
- Ogled do konca: dosežek `hub:pogled-nazaj` (+15 🪙) in značka **Letnik 2026** (`badge-letnik-2026`). Pasica na dashboardu od 26. 12.
  do 15. 1. (`recapYearFor`). Test: `recap.html?offline=1&debug=1&datum=2026-12-27` (umetni podatki iz `tests/recap-fixture.js`).

Kovanci: igra 4 (20/dan), zmaga v MP +8 (10/dan), naloge e15 · m25 · h40 · tedenski 100/150, vse 3 dnevne +25,
nov nivo 5 × nivo (≤100), dosežek 15, niz dni 5 × dan (≤35, ob prvi igri dneva). **Dnevna meja igranja 120** (strežnik;
naloge in bonus za vse 3 dnevne niso pod mejo in se vanjo ne štejejo). Ko meja ustavi nagrado za igro, vrne
`reportGame` `capped: true` in hub enkrat na dan pokaže obvestilo.
Številke: `shared/economy.js` (`COINS`) — iste so v `schema.sql` in `adapters/local.js`.

```js
const quests = await hub.getQuests();
// [{ id: 'h.win-1', slot: 'e'|'m'|'h'|'w1'|'w2', text, target, progress, done, claimed, reward, period }]
await hub.claimQuest('h.win-1');               // napake: claimed, not_done, expired, invalid
hub.onQuests(() => refresh());                 // napredek se je spremenil

const shop = await hub.getShop();
// { items: [{ id, kind, name, desc, rarity, price, priceToday, offer, owned, locked, reason, equipped, free }],
//   offer: [4 id-ji dnevne ponudbe], coins, equipped, state: { level, achievements, streak } }
await hub.buy('frame-neon-pink');              // napake: not_enough_coins, locked, owned, unavailable
await hub.equip('frame', 'frame-neon-pink');   // null sname; napake: not_owned, invalid
await hub.getInventory();                      // [{ item_id, acquired_at, source }]
```
- **Naloge** (`quests.js`): 3 dnevne (lahka/srednja/težka) + 2 tedenski (ISO teden po Ljubljani), za vse enake.
  Igra lahko v `games.json` doda svoje predloge: `"quests": [{ "id": "avg-260", "tier": "h", "text": "…",
  "event": "reakcija:avg", "target": 1, "cmp": "lte", "goal": 259 }]` (`tier` e/m/h/w; `event` je
  `play:<igra>`, `daily:<igra>`, `score:<igra>` ali ime iz `hub.reportEvent`; `cmp`/`goal` = prag vrednosti).
  Neobvezno `"from": "YYYY-MM-DD"` (predloga velja šele od tega dne, tedenska od tedna, ki se začne ta dan ali pozneje —
  nova predloga tako ne spremeni že objavljenih nalog) in `"days": [0, 6]` (dnevna samo na te dni v tednu, 0 = nedelja).
  Splošni dogodki iz `reportGame`: `play`, `play:<igra>`, `mp` (≥2), `win`, `party` (≥4), `daily`, `distinct`, `ach`.
- **Sloti opreme** (`profile.equipped`): `emoji`, `bg`, `frame`, `name`, `title`, `badge`, `win`, `banner`
  (id-ji iz `cosmetics.js`) in `games` (predmeti za igre, spodaj). `equipped` je tudi v `room.players[i]`, v vrsticah `getLeaderboard`, `topXp`
  in `listLobbies` (`host_equipped`).
- **Prikaz:** `ui.who(p)` in `ui.avatar(p, size)` sama narišeta okvir, ozadje, premium emoji, barvo vzdevka,
  značko in naslov — **podaj celega igralca** (`{ nickname, avatar, equipped }`), ne le `p.avatar`.
  `ui.results` pokaže zmagovalčev učinek (`players[0].equipped.win`); `ui.winFx('confetti')` ga sproži ročno.
  Animacije spoštujejo `prefers-reduced-motion`. CSS: `cosmetics.css` (naloži za `ui.css`; hub ga doda sam).

### Adventni koledar (1.–24. december)
Na dashboardu nad nalogami (od 1. do 26. 12.; v novembru napovednik). Vsak dan se odpre eno okence z izzivom iz
**`shared/advent.json`** (`{ day, game, text, event, cmp?, goal?, target?, coins }` — ista polja kot predloge nalog).
Izziv uporablja **iste dogodke kot naloge** (`play:<igra>`, `daily:<igra>`, `score:<igra>`, `mp`, `win`, `party`, imena iz
`hub.reportEvent`); splošni dogodki (`mp`, `win`, `party`, `play`, `daily`) štejejo le iz igre izziva. **Igre ne spreminjaš:**
napredek se posodobi sam ob `reportGame` / `reportEvent`, ob izpolnitvi hub pokaže toast.
```js
const adv = await hub.getAdvent();
// { year, today, phase: 'soon'|'active'|'after'|'hidden', day, opened, friends,
//   days: [{ day, game, text, target, progress, coins, state: 'locked'|'open'|'done'|'claimed'|'missed' }],
//   milestones: [{ n: 6, items: ['badge-smrecica'], reached, left }, …] }
await hub.claimAdvent(adv.day);   // napake: claimed, not_done, not_today, invalid → { coins, granted, reward, opened, unlocked }
hub.onAdvent(() => refresh());
```
- **Pravila:** okence se odpre le na svoj dan (00:00–23:59 po Europe/Ljubljana); zamujenih ni mogoče odpreti za nazaj
  (`missed`); prihodnja (`locked`) ne razkrijejo izziva (`game`/`text`/`coins` = null).
- **Shranjevanje:** napredek v `game_saves` (`game: 'hub'`, `slot: 'advent-<leto>'`, `{ days: { [dan]: { progress, data } } }`);
  prevzem je RPC **`claim_advent(p_day)`**: preveri `mg_today()` (december, dan = `p_day`) in enkratnost (`coin_ledger`
  `reason = 'advent'`, `ref = 'advent:2026-12-05'`, unikatni delni indeks), kovance vzame iz tabele v funkciji
  (`ADVENT_COINS` v `advent.js` = SQL = `advent.json`, test). **Niso pod dnevno mejo** (kot naloge). Izpolnitev je »na časten način«.
- **Prijatelji:** `advent_today_count()` vrne le število drugih, ki so danes že odprli okence (brez imen).
- **Mejniki** (prevzeta okenca tega leta): 6 → značka 🎄 Smrečica, 12 → ozadje Snežni metež, 18 → okvir Lučke,
  24 → naslov Adventni mojster + učinek Sneženje. Pogoj `unlock: { advent: N, year: 2026 }` (`mg_meets`, `checkUnlock`
  z napredkom »(5/12)«); `claimAdvent` jih ob mejniku odklene sam (`unlock_item`), sicer se odklenejo v trgovini.
  Štejejo le okenca leta 2026, zato jih po 24. 12. 2026 ne more odkleniti nihče nov (kdor je mejnik dosegel, ga obdrži).
- **Testni datum:** `?offline=1&datum=2026-12-05` (samo offline; na Supabaseu se `datum` ignorira, datum preveri strežnik).
  `hub.link` ga ohrani pri prehodu v igro.

### Predmeti za posamezne igre (»Za igre« v trgovini)
Predmeti, ki se vidijo **v sami igri** (samo videz — fizika enaka za vse). V `cosmetics.js` so v `GAME_ITEMS`
(`{ id, kind: 'game', game, slot, name, desc, rarity, price, unlock, value }`), sloti po igrah v `GAME_SLOTS`
(`{ skoki: ['suit', 'helmet', 'skis', 'flag'], herodle: ['theme', 'reveal'] }`). Opremljeni so v `equipped.games.<igra>.<slot>` (zato so v presence,
lestvicah, ghostih …). Nova igra (npr. Krogla) doda vnos v `GAME_SLOTS` in predmete — hub in trgovina ostaneta nespremenjena. Povezava `shop.html#igre:<igra>` odpre trgovino samo s predmeti te igre (predogled rišeta Aluminijada v `games/aluminijada/view/oprema.js` in Lane wars v `games/lane-wars/oprema.js`).
```js
await hub.equip('skoki.suit', 'skoki-suit-neon');       // slot '<igra>.<slot>'; null sname · napake: invalid, not_owned
hub.gameItem('skoki', 'suit');                          // moj opremljen predmet ({ value: { suit, suit2 } … }) ali null
cosmetics.gameItemOf(player.equipped, 'skoki', 'suit'); // drug igralec (room.players[i], vrstica lestvice, ghost)
```
Nakup kot pri kozmetiki (`hub.buy`, RPC `buy_item` / `unlock_item`), opremljanje prek RPC `equip`. SQL: blok GAME_ITEMS v
`schema.sql` (`node tools/shop-sql.mjs --write`; stolpca `game`, `slot`). Niso v dnevni ponudbi.
Predogled v trgovini: Skoki imajo svojega (skakalec); za druge igre trgovina pokaže `value.swatch` (CSS ozadje) in
`value.icon` (emoji; tudi v garderobi, sicer `value.emoji`). Brezplačen privzeti predmet: `price: 0, unlock: { free: true }`.

### Pokal (sezona, asinhrono)
Splošen API za športne igre (svetovni pokal skokov, kasneje npr. biatlon). Koledar izračuna igra (`sport/season.js`); hub hrani zapise.
```js
await hub.cupSubmit({ season: '2026-12', event: 4, round: 1, points: 128.4, dist: 131.5, inputs, paramsVersion: 6,
  window: { opens, r2, closes }, now });   // window/now/cut/maxPoints uporabi le offline adapter
const rows = await hub.cupStandings({ season: '2026-12' });   // [{ user_id, event, round, points, dist, nickname, avatar, equipped }]
const j = await hub.cupJump({ season, event, round, userId }); // { …, inputs } za replay / ghost
```
- Napake (`e.code`): `cup_closed` (serija ni odprta), `cup_already` (serija že skočena), `cup_no_r1`, `cup_cut` (ni med najboljših 30),
  `cup_too_big` (vnosi > 6000 znakov ali ne base64), `cup_impossible` (točke/daljava nad mejo), `cup_unknown`, `no_profile`.
- Offline: `localStorage` (`db:cup`), okno preveri iz podanega `window` in `now` (podpira simuliran datum).
- Supabase: tabele `<igra>_cup_events` (okna postaj), `<igra>_cup_jumps` (branje vsi prijavljeni, pisanje le prek RPC),
  pogled `<igra>_cup_board` (security invoker, s profilom) in RPC `<igra>_cup_submit(p_season, p_event, p_round, p_points, p_dist,
  p_inputs, p_params_version)` — glej `supabase/games/skoki.sql`.

### Dnevni seed in naključnost
```js
const seed = hub.dailySeed();          // '2026-11-20' po Europe/Ljubljana — isti za vse cel dan
const rand = hub.rng(seed + ':moja-igra');
rand();             // [0, 1)
rand.int(1, 6);     // kocka
rand.range(1.5, 3); // decimalno
rand.pick(['a', 'b']);
rand.shuffle([1, 2, 3]);
```
Vedno dodaj id igre v seed, da imajo različne igre različna zaporedja.

---

## Sobe in realtime (`room.js`)

```js
// host
const room = await hub.createRoom({ maxPlayers: 8, settings: { rounds: 5 }, isPublic: true });
// ostali (koda ali ?room=KODA v URL-ju)
const code = hub.roomFromUrl();
const room = await hub.joinRoom(code);
// napake (err.code): room_not_found, room_full, room_started, wrong_game (err.game = prava igra)
```
**Stranska soba** (turnir: vsak dvoboj v svoji sobi, soba večera ostane odprta):
```js
const duel = await hub.createSideRoom({ maxPlayers: 8, settings: { … } });   // hub.room in ?room=… v URL-ju se ne spremenita
const duel2 = await hub.joinSideRoom(code, { watch: true });                 // ista soba dvakrat vrne isti objekt
await duel.leave();                                                          // zapusti le stransko sobo
```
Stranska soba je običajen `Room` (presence, host, `setState`). Aplikacija jo mora zapustiti sama; po osvežitvi strani se
vrne le glavna soba, kode stranskih sob naj zato hrani njeno stanje (vzor: `games/arkana/ui/vecer.js`).

`createRoom`/`joinRoom` v URL zapišeta `?room=KODA`, zato se igralec po **osvežitvi strani
vrne v isto sobo** z istim profilom (tudi med igro: pokliči `joinRoom(hub.roomFromUrl())`).

| Lastnost | Pomen |
|---|---|
| `room.code` | 4-znakovna koda (brez O/0, I/1) |
| `room.players` | prisotni: `[{ id, nickname, avatar, equipped, isHost, ready, joinedAt }]`, po času pridružitve |
| `room.me`, `room.isHost`, `room.hostId` | jaz / ali sem host / id hosta |
| `room.status` | `'lobby'` · `'playing'` · `'finished'` |
| `room.settings`, `room.maxPlayers` | nastavitve iz `createRoom` / `start` |

### Sporočila (broadcast — brez pisanja v bazo)
```js
room.send('shot', { x: 3, y: 5 });                     // vsem, TUDI sebi
const off = room.on('shot', (payload, fromId) => {});  // vrne odjavo
room.on('*', (type, payload, fromId) => {});           // vsa sporočila
```
Imena z `__` so rezervirana. Sporočila naj bodo majhna (JSON). Za igre v realnem času pošiljaj
stanje ~10–20× na sekundo, ne za vsak frame.

### Lobby in začetek
```js
room.onPlayers(players => render(players));   // takoj + ob vsaki spremembi
await room.setReady(true);
room.onStart(settings => startGame(settings)); // vsi (tudi host)
if (room.isHost) await room.start({ rounds: 5 });
await room.setStatus('lobby');                 // host: nova runda
await room.leave();
```
Ali kar `ui.lobby(...)` (spodaj), ki naredi vse to.

### Dogodki
| `room.on(...)` | Kdaj |
|---|---|
| `'start'` (settings) | host je začel igro |
| `'status'` (status) | sprememba statusa |
| `'hostChanged'` ({ hostId, previous }) | host je odšel; nov host je igralec z najstarejšim `joinedAt` |
| `'playerJoined'` / `'playerLeft'` (player) | prihod / odhod |
| `'state'` ({ state, version, from }) | nekdo je zapisal `setState` |
| `'move'` ({ seq, move, user_id }) | nekdo je dodal potezo |
| `'kicked'` | host te je odstranil |

### Prenos hosta
Ko host odide (zapre zavihek, izgubi povezavo za več kot 5 s ali pokliče `leave()`), vsi klienti
izračunajo istega novega hosta (prisotni igralec z najstarejšim `joinedAt`). Nov host dobi
`'hostChanged'` in mora **nadaljevati igro**. Zato naj host stanje igre redno pošilja vsem
(npr. ob koncu vsakega kroga), da ga lahko kdorkoli prevzame:

```js
room.on('hostChanged', ({ hostId }) => {
  if (hostId === hub.userId && room.status === 'playing') resumeAsHost(lastKnownState);
});
```

### Potezne in asinhrone igre (stanje v bazi)
```js
const { state, version } = await room.getState();          // { state: null, version: 0 } na začetku
try {
  await room.setState(next, { expectedVersion: version }); // optimistično zaklepanje
} catch (e) {
  if (e.code === 'version_conflict') { /* nekdo je bil hitrejši: ponovno preberi */ }
}
room.onState(({ state, version }) => render(state));

const seq = await room.pushMove({ from: 'a2', to: 'a4' });  // zaporedna številka se dodeli sama
room.onMove(({ seq, move, user_id }) => apply(move));
const history = await room.getMoves(0);                      // replay / ponovna povezava
```
`setState` in `pushMove` lahko kličejo le igralci v sobi (RLS).

### Seznam lobbyjev
```js
const lobbies = await hub.listLobbies();   // javne sobe v statusu 'lobby', host aktiven v zadnjih 3 min
const off = hub.onLobbiesChange(() => refresh());
const info = await hub.findRoom('ABCD');   // { code, game, status, max_players, players, host_nickname } ali null
```

---

## `ui` — skupni gradniki

### Tema igre
`ui.header()` sam nastavi temo iz `THEMES` v `shared/themes.js` (poudarek `--gt`, odtenek plošč `--gt-tint`); igra brez vnosa obdrži svoj izgled.
Naslovna kartica menija: `<div class="mg-card mg-card--glow mg-cover">` z `<h1 class="mg-title">`; slika iz `games/hub/art` je na računalniku desno, na telefonu
zgoraj. Emoji z razredom `mg-cover__icon` je rezerva in se ob sliki skrije. Slika igre drugje: `ui.gameArt(igra, await ui.loadArt())`
v starša s `position: relative; overflow: hidden`.

```js
ui.header({ title: 'Moja igra' });                    // back: false = brez gumba »← Hub«
ui.header({ title: 'Trgovina', join: true, chip: 'profile' }); // strani huba: polje za kodo sobe (🔑 na telefonu), čip → profil
ui.toast('Shranjeno', { icon: '💾', duration: 2500 });
ui.toast('Dosežek', { href: hub.link('profile.html#dosezki') }); // klikljiv toast
ui.toast('Nova zgodba', { duration: 7000, action: { label: 'Preberi', onClick: () => {} } }); // toast z gumbom
const v = await ui.modal({ title: 'Naslov', html: '<p>…</p>',
  actions: [{ label: 'Ne', value: false }, { label: 'Da', value: true, kind: 'primary' }] });
if (await ui.confirm('Res?', { danger: true })) { … }
await ui.countdown(3);                                // 3, 2, 1, START
ui.leaderboard(el, { seed: hub.dailySeed(), period: 'today', format: s => s + ' ms' });
ui.leaderboard(el, { tabs: [{ label: 'Danes', seed: hub.dailySeed() }, { label: 'Vseh časov' }] });
// zavihek lahko povozi vrstni red in obliko (npr. točke padajoče, časi naraščajoče — Kamnito kolo):
ui.leaderboard(el, { tabs: [{ label: 'Točke', seed: 'pot' }, { label: 'Čas', seed: 'moderna', order: 'asc', format: fmtMs }] });
ui.lobby(el, room, {
  minPlayers: 2,                                      // maxSeats: 10 — meja sedežev, ko ima soba še mesta za TV in gledalce
  onStart: settings => startGame(settings),
  onLeave: () => showMenu(),
  settingsForm: el => { el.innerHTML = '<select …>'; return () => ({ rounds: +el.querySelector('select').value }); },
});
const choice = await ui.results(sortedPlayers.map(p => ({ ...p, scoreText: p.score + ' točk', xp: 50 })),
  { again: 'Še enkrat' });                            // 'again' | 'hub' | null; onOpen: (box, close) — zapri od zunaj
ui.profileModal();
ui.avatar(p, 'sm' | '' | 'lg' | 'xl');                // HTML: avatar z okvirjem, ozadjem, emojijem (p = igralec ali {emoji,color})
ui.who(p);                                            // HTML: avatar + vzdevek + značka + naslov (z opremo); povezava na profile.html?id=…
ui.who(p, 'sm', { link: false });                     // brez povezave (gumbi, kartice; v aktivni sobi samodejno brez)
ui.profileHref(id);                                   // povezava na profil (ohrani ?offline / ?igralec)
ui.name(p); ui.coins(1240);                           // vzdevek z barvo · '1.240'
ui.esc(text);                                         // escape za HTML
```

### Začetni zaslon igre (`shared/meni.js`)
Vsaka igra z več načini ima isti začetni zaslon: **en** glavni gumb »▶ Igraj« s kratkim opisom, kaj se zgodi ob kliku, pod njim »Drugi načini«.
- Glavni gumb je viden brez drsenja (375 × 812) in je edini `mg-btn--primary` na začetnem zaslonu. Takoj začne običajno igro, **nikoli treninga**; nastavitve vzame
  iz zadnje igre. Če je igra v teku ali kampanja začeta, je to »Nadaljuj«. Nadaljevanje, ki ne šteje na lestvico, je svoj način (`nadaljuj`), ne glavni gumb.
- Isti način ima povsod isto ime, ikono in vrstni red (`NACINI`). Ime spremeni samo pravo lastno ime (»Sezona«, »Vsi turnirji«); »Dnevni nivo«, »Dnevna proga«,
  »Uganka dneva« in »Vadba« so Dnevni izziv in Trening. Način, ki ga ima samo ena igra, je `poseben` (ikono, ime in opis poda igra).
- Nastavitve in izbire so za klikom: kartica načina (`panel`) ali zložena vrstica pod glavnim gumbom (`igraj.nastavitve`). Lestvice, dosežki, pomoč in nastavitve so pod načini.

```js
import { postaviMeni } from '../../shared/meni.js';
const meni = postaviMeni($('#nacini'), {
  igraj: { id: 'btnSolo', klik: startSolo, nastavitve: { ime: 'Težavnost', panel: '#pSolo' } },            // pod: '#myBest' = element tik pod gumbom
  nacini: [
    { nacin: 'dnevni', panel: '#pDnevni', stanje: 'prvi poskus šteje', novo: true },                       // panel = obstoječa kartica, odpre se pod ploščico
    { nacin: 'trening', klik: () => start('vadba') },                                                      // klik = način se začne takoj
    imaUrejevalnik && { nacin: 'urejevalnik', klik: odpriUrejevalnik },                                    // false se preskoči
  ],
});
meni.igraj({ opis: 'Dvoboj proti računalniku: Kapitan' });      // opis = kaj se zgodi ob kliku
meni.stanje('dnevni', 'danes 31 strelov');                       // naknadno, npr. po branju s strežnika
```
Kartice za `panel` imajo v HTML `hidden` in so kjerkoli na strani; `postaviMeni` jih prestavi v mrežo. Ob ponovnem izrisu ostane odprt isti način. Za meni, ki ga igra
izpiše kot niz in ima en skupen poslušalec klikov, sta `igrajHtml({ opis, podatki: { go: 'karta' } })` (atributi `data-*`) in `naciniHtml([...])`.

### CSS razredi (`ui.css`)
- postavitev: `mg-container`, `mg-stack`, `mg-row`, `mg-row--between`, `mg-spacer`, `mg-grid`, `mg-grid--2`
- `mg-card` (`--glow`, `--flat`), `mg-title` (pikselna pisava, `h1/h2/h3`), `mg-muted`, `mg-small`, `mg-center`, `mg-hidden`
- gumbi: `mg-btn` + `--primary` `--pink` `--cyan` `--green` `--danger` `--ghost` · `--big` `--small` `--block`
- vnos: `mg-input` (`--code` za kode), `mg-select`, `mg-label`, `mg-field`, `mg-error`, `mg-check`
- `mg-badge` (`--yellow` `--pink` `--cyan` `--green` `--red`), `mg-tabs` + `mg-tab[aria-selected]`
- `mg-table` (+ `mg-rank`, `mg-num`, `tr.mg-me`), `mg-empty`, `mg-avatar`, `mg-xpbar > i`, `mg-kbd`, `mg-spin`, `mg-pulse`
- spremenljivke: `--mg-bg`, `--mg-panel`, `--mg-line`, `--mg-text`, `--mg-dim`, `--mg-yellow`, `--mg-pink`, `--mg-cyan`,
  `--mg-green`, `--mg-red`, `--mg-orange`, `--mg-accent`, `--mg-font`, `--mg-font-title`, `--mg-s1…s7`, `--mg-r1…r3`

---

## Offline način

Če sta `SUPABASE_URL`/`SUPABASE_ANON_KEY` prazna, Supabase ni dosegljiv ali je v URL-ju `?offline=1`:
- profil, XP, lestvice, dosežki, sobe, stanje in poteze so v `localStorage`;
- realtime gre prek `BroadcastChannel` → **multiplayer deluje med zavihki istega brskalnika**;
- vsak zavihek ima svojo identiteto v `sessionStorage` (preživi osvežitev). Prvi zavihek dobi
  glavni profil brskalnika, vsak naslednji hkrati odprt zavihek pa **gostujoči profil** — tako lahko
  multiplayer preizkusiš sam v dveh ali treh zavihkih;
- `?igralec=2` (v obeh načinih) vsili ločeno identiteto — uporabno za testiranje s Supabase.

Omejitve XP (500/klic, 5000/dan), kovancev (dnevna meja igranja 120, naloge izvzete, števci iger in zmag, en prevzem na nalogo),
pravila nakupa/opreme in pravila sob (polna, začeta, prevzem hosta) so v obeh adapterjih enaka (testi).

## Gost in TV naprava (prompt 104)

Dve vlogi brez vzdevka; vloga velja za **zavihek** (`sessionStorage`, `shared/role.js`), URL ima prednost in se ohrani pri
navigaciji (`hub.link`, `ui.profileHref`), kot `?offline`. Okno za vzdevek ima gumba »Igraj kot gost« in
»📺 Ta naprava je samo zaslon«; `ui.lobby(…, { tvDevice: true })` doda gumb, ki igralca vrne v sobo kot TV.

| | Gost (`?gost=1`, `hub.guest`) | Naprava (`?tv=1`, `hub.device`) |
|---|---|---|
| Adapter | vedno lokalni; **vsa shramba** pod predpono `mg:gost:` (`storage.js` jo nastavi ob nalaganju) | Supabase z ločeno anonimno sejo (`mg-auth-tv`), offline lokalni (`tv-<uuid>` na zavihek) |
| Profil | samodejni `Gost` (lokalno) | `kind = 'naprava'`, vzdevek `TV-1234` (RPC `device_profile`) |
| XP, kovanci, naloge, dosežki, lestvice | delujejo lokalno (igra ne ve razlike); UI huba ne kaže kovancev, nalog, trgovine | **ne**: hub jih ne kliče, strežnik in lokalni adapter jih zavrneta (`device_forbidden`) ali vrneta 0 |
| Sobe | **ne kot igralec**: `createRoom`/`joinRoom` pokažeta okno »izberi vzdevek ali odpri kot TV« in vržeta `guest` | da, kot zaslon: član sobe, lahko host (prenos hosta kot zdaj), **nikoli sedež** |
| Online deli (Kazino, zbirka/kampanja/tržnica Arkane) | »… deluje samo s povezavo **in profilom**« (`withProfileNote`) | Kazino: sporočilo; Arkana zbirka: `device_forbidden` |

API:
- `hub.guest`, `hub.device` — vloga (določena ob nalaganju modula, pred `init`).
- `hub.switchRole('gost' | 'naprava' | null)` — preklop in ponovno nalaganje (`null` = običajni igralec; brez profila se
  odpre obstoječe okno za vzdevek). Trak gosta »Ustvari profil« in gumb »Igram na tej napravi« kličeta `switchRole(null)`.
- `hub.tvView()` / `hub.setTvView(on)` — ali zavihek kaže TV pogled igre: naprava vedno, sicer stikalo »samo zaslon« v lobbyju
  igre (velja za zavihek in pot igre, **ne** piše `?tv=1` v URL — ta pomeni napravo). Naprava stikala ne more izklopiti.
- `room.players[i].device` (iz presence) · `room.seatPlayers()` / `hub.seats(players)` — igralci brez naprav.
  `ui.lobby` šteje le sedeže (števec, `minPlayers`, »vsi pripravljeni«); naprava nima gumba »Pripravljen«.
- `ui.who(p)` za napravo prikaže »📺 TV« (brez kozmetike in povezave na profil).
- **Gledalci** (prompt 99): `room.setWatching(on)` (presence `watching`, `room.players[i].watching`), `room.watchers()`;
  `seatPlayers()` / `hub.seats()` izpustita tudi gledalce. `ui.lobby(…, { watch: true, onWatch })` doda gumb »👀 Gledam / 🎮 Igram«
  in značko »👀 Gleda«. Pridružitev med igro: soba z `settings.watch: true` sprejme `hub.joinRoom(code, { watch: true })`
  in napravo tudi po začetku (RPC `join_room(p_code, p_watch)`, lokalni adapter enako), sicer `room_started`.

Kaj igra **sme / mora**: vlogo bere iz `hub.device` / `hub.tvView()` (nikoli sama iz URL-ja); roster, sedeže, `minPlayers`
in voznika botov računa s `room.seatPlayers()`; napravi pokaže TV pogled (ali pogled gledalca, če ni host); `reportGame`,
`awardXp`, `unlock`, `submitScore` lahko kliče kot zdaj (hub jih za napravo preskoči). Igra **ne sme** napravi dati sedeža
ali je šteti v rezultate, niti gosta pustiti v sobo mimo `hub.joinRoom`.

Prenos gostovega napredka v profil **namenoma ne obstaja**: lokalnih rezultatov ni mogoče preveriti, prenos bi bil
odprta pot za goljufanje z lestvicami. Ob zaprtju zavihka se lahko podatki gosta izgubijo — to je namen.

Supabase: `profiles.kind` (`igralec` | `naprava`) nastavi le `private.device_profile` (ni v `grant insert/update`).
Zapore: `award_xp`, `report_game` (pred `play_log`), `claim_quest`, `claim_advent` → `device_forbidden`; `grant_coins` → 0;
RLS `game_scores_insert`, `achievements_insert`, `quest_progress_insert` → `not private.is_device(...)`; `get_leaderboard`,
`public_profile.players` in `topXp` le igralci; `join_room`: naprava ne šteje v `max_players`. Čiščenje: `private.cleanup_devices()`
(profili naprav brez sobe, ki jih 30 dni ni nihče odprl) — pg_cron `mg_cleanup_devices` vsak dan, sproti tudi v `device_profile`.
Anonimni `auth.users` brez profila ostanejo kot doslej.

## Retro moduli (`shared/retro/`)

Skupni gradniki retro iger (C64: Pot v svetišče, Letalska patrulja, Kamnito kolo; 16-bitni slog: Jamar). Brez DOM-a razen `crt.js`.

- `palette.js` — 16-barvna paleta (`PAL`, imena barv v `C`).
- `font.js` — bitna pisava 8×8 (`drawText(ctx, str, x, y, barva, { scale, shadow, align })`, `textWidth`, šumniki, `∞`, `·`, puščice `↑ ↓ → ←`, `—`, `\`).
  Barva je indeks palete ali CSS barva (niz), za igre z lastno paleto.
- `gfx.js` — pikselni izris (`sprite` iz nizov, `rect`, `px`, `disc`, `ellipse`, `line`, `bands(ctx, y, list, w = 320)` za pasove neba/morja).
- `crt.js` — `applyCrt(stage, { crt, curve }, prefix = 'sv')`: CSS razred za črte in vinjeto.
- `sid.js` — sintetizator v slogu SID (pulzni valovi, šum): `unlock`, `setMuted`, `note`, `playSong(name, song)`, `stopSong`.
  Melodije in zvočni učinki ostanejo v igri (`games/<id>/audio.js`).
- `fm.js` — sintetizator v slogu kartic AdLib (dvooperatorski FM, 6 instrumentov v `INSTRUMENTS`, bobni, odmev): `unlock`, `setMuted`, `isMuted`,
  `ready`, `note`, `drum`, `playSong(name, song, { tempo })`, `stopSong`, `songName`. Skladba: `{ bpm, vol, echo, tracks: [{ ins, vol, gate, notes: [['C4', osminke], …] }],
  drums }` (`null` = pavza, polje not = akord). Brez AudioContext (Node) vse tiho ne naredi nič. Vzorec: `games/jamar/audio.js`.
