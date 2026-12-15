# Prompt za AI agenta: Alu obramba — co-op do 4 in versus 1v1 / 2v2 v živo (3. del)

> **Stanje:** ⬜ čaka — 3/4, predpogoja 81 ✅ in 82 ✅ (Obrnjena izmena in več enot za versus)

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/83-alu-obramba-dvoboj.md in ga v celoti izvedi.«**
>
> Ozadje: točka 58 v `PREDLOGI-IGER.md`. Simulacija iz 1. dela je deterministična (`step(state, commands)`, `hash`),
> ves vnos so ukazi s korakom. Ta del na tem zgradi multiplayer: **pošiljajo se samo ukazi**, ne stanje vsak tick.

---

## Najprej
- Preberi `games/alu-obramba/README.md`, sekcijo igre v `PROGRESS.md`, razdelka »Spoznanja« spodaj in referenco za
  lockstep: `games/gneca/` (dvoboj, če je prompt 44 narejen), sicer `games/patrulja/net.js` / `mp.js` in
  `games/reakcija/` (sobe, prenos hosta). Uporabi obstoječe vzorce, ne izumljaj novega omrežnega sloja.
- Če 82 še ni narejen: Obrnjeno izmeno (ukaz `poslji(vrsta, rjavec)`) naredi tu v minimalni obliki za versus.

## Omrežni model (skupen vsem načinom)
- **Lockstep z zamikom ukazov:** vsak odjemalec pošlje svoje ukaze z oznako koraka `t + D` (D ≈ 6 korakov pri 30 Hz,
  prilagodljivo glede na ping), host jih zbere in razpošlje paket korakov; vsi izvajajo isto simulacijo. Brez paketa
  za korak simulacija počaka (kratek »čakam na …« po 1 s).
- **Hash stanja** vsakih 30 korakov; ob razhajanju odjemalec zahteva **posnetek stanja** od hosta (`room.send`),
  ga naloži in nadaljuje. Razhajanje zapiši v `PROGRESS.md`/konzolo (`console.warn`), ne kot napako.
- **Prenos hosta** (`room.on('hostChanged')`): nov host nadaljuje iz zadnjega potrjenega koraka.
  **Ponovna povezava** (osvežitev → `joinRoom(hub.roomFromUrl())`) → zahteva posnetek, nadaljuje.
- Pobiranje ingotov je ukaz: ingot dobi tisti, čigar ukaz je v paketu prvi (host odloči vrstni red), kar je deterministično.
- **Pavza** v multiplayerju: vsak lahko zahteva, host potrdi (največ 3 na igro), sicer igra teče.

## Co-op (2–4 igralci): »Skupna izmena«
- **Ena mreža, deljene vrste:** pri 2 igralcih ima vsak svoj del vrst (2 + 3, srednja izmenično ali skupna), pri 3–4
  pa si delite vrste po dogovoru v lobbyju (privzeto enakomerno, barva roba vrste = barva igralca). Vsak gradi le
  v svojih vrstah (nastavitev »Prosto po celi mreži«).
- **Ločeni ingoti** (vsak pobira le svoje, označene z barvo) ali **skupni** (nastavitev). Igralec lahko **podari**
  ingote drugemu (gumb, 25 naenkrat).
- **Ločen nabor strojev:** v lobbyju vsak izbere svoje kartice (iz odklenjenih; nastavitev »Vsi stroji odklenjeni«
  za prijatelje, ki šele začenjajo). Na zaslonu se vidijo kazalci drugih igralcev (kje bodo gradili).
- **Nivoji:** 12 co-op nivojev (širša mreža 6–7 vrst za 3–4 igralce, več rjavcev) + **co-op Preživetje** (lestvica ekip:
  `hub.submitScore` z `seed` = `coop:<število igralcev>`) + vsi nivoji prostega igranja.
- Napredek: co-op nagradi vijake vsem (manj kot solo), XP, zvezdice za co-op nivoje se shranijo vsakemu.

## Versus: »Tovarna proti koroziji«
- **1v1:** en igralec **brani** (stroji, ingoti), drugi je **korozija** (pošilja rjavce za **rjo**, ki mu jo prinaša
  **»rjasti kotel«**, ki ga postavi na svoji strani: desni 2–3 stolpci so njegovi, tam postavi kotle, cilje in
  ovire — npr. »lijak rje«, ki pošlje dodaten rjavec). Kartice rjavcev imajo ceno in ohlajanje kot stroji.
- **Zmaga korozije:** rjavec doseže levi rob v **3 od 5 vrst** (ali uniči viličarje in pride čez). **Zmaga branilca:**
  uniči **3 od 5 ciljnih tarč** (»rjasti sodi«) na desni strani ali zdrži npr. 6 min. Pravila in številke v
  `balance.js`, uglaši z dvema botoma (avtopilot branilca iz 1. dela + **bot korozije**) do ~50 % zmag.
- **Najboljši iz 3 (zamenjava strani)**, izbira kartic hkrati in skrito (obe strani razkrijeta naenkrat; zaklep v
  stanju sobe), časovnik izbire 30 s.
- **2v2:** dva branilca (vsak svoje vrste) proti dvema korozijama (vsak svoje vrste za pošiljanje).
- **Solo proti botu** (3 težavnosti, obe strani), da se versus da igrati brez prijateljev in offline.
- Brez trajnih nadgradenj v versusu: vsi enaki pogoji (samo osnovni in nadgrajeni stroji, odklenjeni za vse).

## Lobby, TV in gledalci
- `ui.lobby`: način (Co-op / Versus 1v1 / 2v2), nivo ali teren, težavnost, delitev vrst, ingoti ločeni/skupni,
  »vsi stroji odklenjeni«, izbira strani. Igralci z `ui.who(p)`.
- **TV način** (`?tv=1` ali gumb v lobbyju): host na velikem zaslonu prikazuje celo mrežo, igralci na telefonih imajo
  svoje vrste povečane (ali celo mrežo z zoomom) in kartice spodaj. Telefon → portretna obrnjena mreža iz 1. dela.
- **Gledalci** (do 10 v sobi, preostali gledajo): vidijo celo mrežo in imena.
- Klepet z **emoti** (6 hitrih: 👍 😅 🔥 🛠️ 😱 🧯), brez prostega besedila.

## Hub
- `hub.reportGame({ won, players, score })` za vsakega igralca enkrat na igro; XP: 20 za odigrano, +30 za zmago v versusu.
- **Dosežki (vsaj 6):** `skupna-izmena` (co-op nivo), `cela-ekipa` (co-op s 4), `korozija-zmaga` (zmaga kot korozija),
  `branilec-zmaga`, `obrat` (zmaga v versusu po 0 : 1), `bot-tezek` (premagaj težkega bota na obeh straneh).
- Naloge: »Odigraj co-op Alu obrambe«, »Zmagaj versus v Alu obrambi«.
- `games.json`: `players.max` (4 za co-op, do 10 z gledalci, kot je navada), `mode` ustrezno (`realtime`), oznake `party`, `coop`.

## Testi
- Lockstep: dva simulirana odjemalca z enakimi paketi → enak hash; zamik in ponovno pošiljanje; posnetek po razhajanju;
  prenos hosta sredi igre; vrstni red pobiranja ingotov.
- Pravila versusa (zmaga obeh strani, rja, kotli, ohlajanja), bot proti botu 200 iger → razmerje zmag v mejah.
- Delitev vrst za 2–4 igralce, podarjanje ingotov.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija igre: načrt s kljukicami, dnevnik, »Ni bilo preverjeno«).

- Preberi `CLAUDE.md`, `shared/README.md` (sobe: `hub.createRoom`, `hub.joinRoom`, `hub.roomFromUrl`, `ui.lobby`,
  `room.send`, `hostChanged`), `games/alu-obramba/README.md`.
- Pravila repoja veljajo v celoti; realtime stanje samo prek `room.send`, nič v bazo za vsak tick.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni (tudi vsi obstoječi testi).
4. Multiplayer v **offline načinu** (`?offline=1`) v 2–4 zavihkih/oknih: ustvari sobo, pridruži se s kodo in prek
   `?room=`, odigraj co-op nivo do konca, versus 1v1 do konca (najboljši iz 3), 2v2 vsaj en krog, odhod hosta sredi
   igre, osvežitev igralca, TV način, gledalec. Solo versus proti botu.
5. Izgled na **telefonu (375×812)** in **namizju** (in TV 1920×1080): posnetki zaslonov, preglej in popravi.
6. Posodobi `PROGRESS.md`, `games/alu-obramba/README.md` (omrežni model, versus pravila), `games.json`, korenski
   `README.md` in **stanje prompta**: vrstica na vrhu → ✅ s commitom, vrstica v `prompts/README.md` in seznam
   »Kaj lahko poženem zdaj«, oznaka pri točki 58 v `PREDLOGI-IGER.md`.
7. **Commit** na `main` z opisnim sporočilom. Ne pushaj.
8. V `prompts/84-alu-obramba-urejevalnik.md` dopiši **»Spoznanja iz 3. dela«**.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati z prijatelji, kaj ni bilo preverjeno (npr. pravi
Supabase z več napravami).

---

## Spoznanja iz 1. dela
**Stanje:** 1. del je narejen (`475a09e`, 15. 12. 2026). Podrobnosti: `games/alu-obramba/README.md`, sekcija v `PROGRESS.md`.

- **Simulacija** (`sim.js`, 30 Hz, brez DOM-a): `createState(level, { seed, cards, allowed, slots, helper })`, `step(st, ukazi)`,
  `hashState(st)`, `progressOf(st)`; pomožne `addUnit`, `addEnemy`, `addDrop`, `canPlaceAt`, `cardBlocked`. Stanje je čist JSON
  (kopija sredi igre teče enako, test). `st.events` velja le za zadnji korak, zato ga preberi po **vsakem** `step`.
- **Ukazi:** `{t:'izberi',u:[…]}`, `{t:'postavi',u,r,c}` (trak: `i` namesto `u`), `{t:'odstrani',r,c}`, `{t:'poberi',id|ids}`; `r` 0–4, `c` 0–8.
- **Nivoji:** `levels/sN-NN.json` + `levels/index.json`; `validateLevel`, `normalizeLevel`, `loadIndex` v `level.js`. V JSON vrstice in
  stolpci štejejo od 1, v simulaciji od 0. Valovi: `{ t, e: ["celada*2:3"], big, pool, pts }`.
- **Mreža je zdaj fiksna 5 × 9** (`B.rows`, `B.cols`, `ROWS/COLS` v `render/view.js`, regex vrstice 1–5 v `waves.js`, `world` 1–2 v `validateLevel`).
- **Avtopilot** (`createAutopilot()` → `ap(st)` vrne ukaze; `chooseLoadout`): kampanja 20/20, dnevni 195–196/200 (97,5–98 %). Orodje
  `tools/alu-obramba-tune.mjs`; kontrola nivojev in 200 dnevnih traja ~5 s.
- **Zmogljivost:** polna mreža in 40 rjavcev 0,6–0,8 ms na sličico (namizje in telefon @3x), s ×6 upočasnjenim procesorjem 3,1 ms.
- **Za lockstep:** `step(st, ukazi)` izvede ukaze po vrstnem redu seznama, zato naj host določi vrstni red. Vsak odjemalec dobi enako seme in
  kartice v `createState`. Posnetek stanja je `JSON.stringify(st)` (pred pošiljanjem izprazni `st.events`).
- **Še ni v simulaciji:** lastnik stroja ali ingota, več skladov ingotov (`st.ingots` je en), več naborov kartic (`st.cards` je en),
  ukaz `poslji`, 6–7 vrstic. To je prvi korak tega dela; testi v `tests/alu-obramba.js` morajo ostati zeleni.
- **Zanka igre** je v `game.js` (`tick`), hitrost ×2 in pavza sta tam in ne v simulaciji; v multiplayerju ju mora upravljati host.

## Spoznanja iz 2. dela
**Stanje:** 2. del je narejen (`db189d6`, 16. 12. 2026). Kjer se razlikuje od »Spoznanj iz 1. dela«, velja ta razdelek.

- **Pošiljanje rjavcev že obstaja:** ukaz `{t:'poslji', r, k}` (r 0–4, k id rjavca). Cene so v `B.send`, razmik med pošiljkama `B.reverse.cd` (0,6 s),
  proračun `st.rja`, pojedena celica vrne rjo. `canSend(st, r, k)` vrne '' ali razlog. Deluje samo, če ima nivo `reverse: { cards, rja }`;
  za versus bo treba dodati **prihodek rje s časom** in dovoliti `reverse` hkrati z ingoti in karticami (zdaj je obramba v uganki fiksna).
- **Cilj napadalca** je `st.goals` (prebite vrste); Obrnjena izmena nima viličarjev (`noMowers`). Za versus odloči, ali jih tovarna ima.
- **Streli in ukazi ostanejo deterministični** na vseh terenih (test: posneti ukazi in kopija stanja sredi igre dajo isti hash na 3-7, 4-7, 5-9 in 5-10).
- **Dve stvari na polju:** podloga (splav, nosilec) in stroj; `unitAt` vrne zgornjega, `baseAt` podlago. Omejitev »en stroj na polje« ni več prava.
- **Co-op Preživetje:** `survivalLevel(world, round, seed)` da naslednjih pet valov, `nextRound(st, nivo, seme)` začne krog, faza `premor` je med njima.
  `packRun`/`unpackRun` shranita izmeno v manj kot 6 kB; isti zapis je primeren za posnetek ob prenosu hosta **samo v premoru**, sicer pošlji celo stanje.
- **Bot za napad:** `solveReverse(L)` najde najcenejše skupine po vrstah (70–280 ms na nivo). Za bota v živo je prepočasen na vsak korak, za načrt ob začetku runde zadošča.
- **Avtopilot:** kampanja 50/50, dnevni 190/200, Preživetje 29–43 valov. Na strehi in vodi igra slabše kot človek, zato je meritev težavnosti približna.
- **Skrit zavihek** ustavi risanje; za lockstep potrebuješ nadomeščanje zamujenih korakov (`step` stane 0,01–0,03 ms).
- **Ni narejeno:** prihodek rje s časom, izbira rjavcev pred rundo in ločen pogled za napadalca (zdaj vidi isto mrežo kot obramba).
