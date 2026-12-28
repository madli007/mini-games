# Prompt za AI agenta: Alu obramba — urejevalnik nivojev, nivoji skupnosti, tedenska izmena in trgovina (4. del)

> **Stanje:** ✅ narejeno 28. 12. 2026 (commit `789d0d7`) — 4/4, predpogoji 81 ✅, 82 ✅ in 83 ✅

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/84-alu-obramba-urejevalnik.md in ga v celoti izvedi.«**
>
> Ozadje: točka 58 v `PREDLOGI-IGER.md`. Igra ima kampanjo, načine in (če sta 82/83 narejena) multiplayer. Ta del doda
> vsebino, ki jo delajo igralci sami, tedenski skupni izziv in predmete v trgovini huba — da igra živi naprej.

---

## Najprej
- Preberi `games/alu-obramba/README.md`, sekcijo igre v `PROGRESS.md` in razdelke »Spoznanja« spodaj.
- Vzorci v repoju: urejevalnik in proge skupnosti v Krogli (`prompts/06-krogla-urejevalnik.md`, `games/krogla/`),
  urejevalnik Motorista (`prompts/33-motorist-urejevalnik.md`) — objava s preverjanjem, glasovanje, nivo tedna.
  Uporabi njihove tabele/vzorce, kjer se da; ne podvajaj.

## Urejevalnik nivojev
- **Teren:** svet (Livarna, Nočna izmena, Kanal, Dimna hala, Streha — glede na to, kaj obstaja), število vrst (1–7),
  vrste vode, kupi odpadkov, sled rje, zaklenjena polja, začetni stroji (vnaprej postavljeni, tudi poškodovani).
- **Pravila:** začetni ingoti, ingoti s stropa, dovoljeni/prepovedani stroji ali **fiksen nabor**, število rež,
  viličarji da/ne, modifikator (iz dnevnega izziva 2. dela), cilji zvezdic.
- **Valovi:** časovnica valov (vleci rjavce na vrsto in čas, kopiraj val, »naključno iz nabora« s seedom), veliki valovi,
  vodja vala, šef (če obstaja). Predogled gostote po času (graf).
- **Preizkus:** igraj takoj; **avtopilot preveri** rešljivost (prikaže, ali zmaga in v koliko poskusih).
- **Objava:** nivo se da objaviti šele, ko ga avtor **sam premaga** — shrani se posnetek ukazov (`step` je deterministična,
  posnetek je dokaz) in strežnik/odjemalec ob objavi preveri, da posnetek res pripelje do zmage (preveri v Node testu in
  ob objavi v brskalniku). Ime, opis, težavnost (avtor oceni), oznake.
- **Deljenje prek URL-ja** (`?nivo=<koda>`, stisnjen JSON v URL, če je kratek) tudi brez objave in offline.
- Urejevalnik deluje na namizju in na telefonu (tap orodje → tap polje, časovnica z drsenjem).

## Nivoji skupnosti
- Seznam objavljenih: najnovejši, najbolj priljubljeni (všečki), najtežji (delež zmag), moji, prijatelji. Iskanje po
  imenu in oznakah. Igranje šteje v statistiko nivoja (poskusi, zmage), všeček in prijava (skrije po N prijavah).
- Shranjevanje: tabela `alu_levels` (+ `alu_level_votes`, `alu_level_plays`) v `supabase/games/alu-obramba.sql`
  (idempotentno, RLS vklopljen: pisanje le svojih vrstic, glasovanje enkrat na uporabnika, `security definer` funkcije v
  shemi `private`, v `public` le `security invoker` ovojnice). Če imaš Supabase MCP: migracija + `get_advisors`
  (security + performance); sicer v `PROGRESS.md` zapiši, kaj mora uporabnik pognati.
- **Offline:** lokalni adapter hrani nivoje v `localStorage` (prek `shared/storage.js`); objava in seznam skupnosti v
  offline načinu delujeta lokalno (vzorec Krogle).

## Tedenska izmena
- Vsak teden (ponedeljek 00:00 po slovenskem času) nov **izbrani nivo**: ali najbolj všečkan objavljen nivo prejšnjega
  tedna ali (če ga ni) generiran iz `hub.dailySeed`-podobnega tedenskega seeda. Lestvica tedna (`hub.submitScore`, seed =
  `teden:<leto>-<teden>`), poskusi neomejeni, šteje najboljši. Avtor izbranega nivoja dobi dosežek in omembo.

## Predmeti v trgovini huba (samo videz)
- Prek `GAME_ITEMS` / `hub.gameItem('alu-obramba', …)` (glej `shared/README.md`, `shared/cosmetics.js`, SQL blok z
  `node tools/shop-sql.mjs` → `schema.sql`): **barva viličarja**, **sloj strojev** (eloksirano zlato, črno, modro, »retro
  zelena tovarna«), **izstrelki** (profili z bleščico, zvezdice), **plošče tal hale**, **zastava ob vhodu**.
  Fizika in balans ostanejo enaki za vse. V multiplayerju se vidi oprema drugih (`cosmetics.gameItemOf`).
- Predmeti se kupijo s kovanci huba; nekaj jih lahko odklene kampanja/dosežki (`unlock_item`, kot pri drugih igrah).
- Ob vsaki spremembi kataloga: `node tools/shop-sql.mjs`, test enakosti kataloga in `schema.sql`, migracija.

## Hub
- **Dosežki (vsaj 5):** `urednik` (objavi prvi nivo), `priljubljen` (tvoj nivo dobi 10 všečkov), `izbran` (tvoj nivo je
  tedenska izmena), `skupnost-10` (premagaj 10 nivojev skupnosti), `tedenski-vrh` (1. mesto tedenske izmene).
- `hub.reportGame` tudi za nivoje skupnosti in tedensko izmeno; naloge: »Odigraj nivo skupnosti Alu obrambe«,
  »Odigraj tedensko izmeno«.

## Testi
- Validacija nivoja iz urejevalnika (meje, neveljavni stroji/rjavci, prazni valovi), stiskanje/razširjanje URL kode,
  preverjanje posnetka zmage (pravi posnetek → OK, spremenjen → zavrnjen), tedenski seed in izbira nivoja tedna,
  ujemanje kataloga trgovine z `schema.sql`.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija igre: načrt s kljukicami, dnevnik, »Ni bilo preverjeno«).

- Preberi `CLAUDE.md` (tudi »Supabase in varnost«), `shared/README.md`, `games/alu-obramba/README.md`.
- Pravila repoja veljajo v celoti.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri, v trgovini in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni (tudi vsi obstoječi testi).
4. Ročno: naredi nivo v urejevalniku, preizkusi, premagaj, objavi, odpri prek URL-ja v drugem zavihku (`?igralec=2`),
   všečkaj, tedenska izmena, nakup in opremljanje predmeta (viden v igri in pri drugem igralcu v co-opu, če 83 obstaja);
   vse tudi z `?offline=1`.
5. Izgled na **telefonu (375×812)** in **namizju**: posnetki zaslonov urejevalnika in seznama, preglej in popravi.
6. Posodobi `PROGRESS.md`, `games/alu-obramba/README.md` (urejevalnik, format, tedenska izmena), `games.json`,
   korenski `README.md` in **stanje prompta**: vrstica na vrhu → ✅ s commitom, vrstica v `prompts/README.md` in seznam
   »Kaj lahko poženem zdaj« (igro odstrani, če ni več promptov), oznaka pri točki 58 v `PREDLOGI-IGER.md` (✅, če so
   narejeni vsi štirje).
7. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, kaj moram narediti v Supabaseu (če kaj), kaj ni bilo preverjeno.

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
- **Posnetek zmage:** shrani seme, kartice in pare `[korak, ukazi]`; preverjanje = `createState` + `step` do `st.over`, nato `st.over.won` in `hashState`.
  Odigran nivo (~9.000 korakov) se v Node preveri v nekaj 10 ms.
- **`validateLevel`** že vrne seznam berljivih napak in ga urejevalnik lahko pokaže; `rows` podpira 1–5 vrstic, ne 7.
- Prosta igra se že deli prek naslova (`?seed=…&hala=…`), `?nivo=1-7` odpre nivo kampanje: za kodo nivoja skupnosti izberi drugo ime parametra
  ali loči po obliki (`N-N`).
- Barve viličarja iz skladišča (`SKINS` v `progress.js`) se kupijo z vijaki igre, ne s kovanci huba; predmeti iz trgovine naj bodo drugi.

## Spoznanja iz 2. dela
**Stanje:** 2. del je narejen (`db189d6`, 16. 12. 2026). Kjer se razlikuje od »Spoznanj iz 1. dela«, velja ta razdelek.

- **Format nivoja** je dobil: `world` 1–5, `water` [vrstice od 1], `roof`, `fog`, `storm`, `boss`, `locked`, `hpMul`, `rate`, `noMowers`, `prep`, `repairs`,
  `dark`, `bowl`, `hunt`. Vse preveri `validateLevel`, opis je v `games/alu-obramba/README.md`. Teren sveta je samo privzeta vrednost (`TERRAINS`).
- **Podloge v `pre`:** stroj na vodi ali strehi dobi podlago sam (v 5-10 so celice in žerjavi vpisani brez nosilcev); urejevalnik naj jih tudi pokaže.
- **Uganki kot nivo:** `crates: [[r, c, stroj|rjavec, označen?]]` in `reverse: { cards, rja }` s stroji v `pre`; obe brez `waves`. Navodilo za zgled: `CRATES`, `REVERSE` v `puzzles.js`.
- **Preverjanje rešljivosti uganke:** `solveCrates(L)` (~9 ms) in `solveReverse(L)` (70–280 ms, vrne `cost` = najmanjša začetna rja). Reševalnik je omejen
  na skupine za eno vrsto naenkrat, zato lahko zavrne tudi rešljivo uganko; ročni posnetek zmage naj velja enako.
- **Posnetek zmage** deluje na vseh terenih; ukazi imajo tudi `razbij`, `poslji`, `popravi`, `zacni`.
- **Meja `game_saves`** je 60.000 znakov: poln napredek kampanje in Nadurnega dela je pod 20.000, izmena Preživetja pod 6.000. Osnutke nivojev shrani v ločen slot.
- **Kozmetika:** videz kartic (`CARDS` v `progress.js`) in barve viličarja se kupijo z vijaki; predmeti huba naj se z njima ne podvajajo.
- **Ni narejeno:** uganke in mini-igre nimajo povezave za deljenje; prosta igra ima le seme in drsnike.

## Spoznanja iz 3. dela
- **Mreža ima lahko 5–7 vrst** (`size` v nivoju, `B.maxRows`); urejevalnik naj ponudi velikost in co-op oznako (`coop: 2`), validacija to že pozna.
- **Stanje za več igralcev:** igralec 0 ima denarnico v korenu stanja, ostali v `st.pl`; stroji in ingoti imajo lastnika `o`.
  Za posnetek zmage v urejevalniku zadošča solo (`createState` brez `players`), stari zapisi ukazov ostanejo veljavni.
- **Ukaz nosi `p`** samo v igri z drugimi; posnetki zmage iz urejevalnika naj ga ne vsebujejo (sim ga brez `st.mp` ignorira).
- `viewFor(st, p)` je pogled za HUD in avtopilot; avtopilot gradi samo v vrstah, kjer `mayBuild` dovoli.
- Lockstep (`net.js`, `session.js`) je splošen: tedenska izmena ali nivo skupnosti se lahko igra v co-opu tako, da mp.js dobi nivo
  (zdaj `levelRaw` v `mp.js` pozna co-op, Preživetje in kampanjo).
- Co-op nivoji so v `levels/coop/` (svoj `index.json`), naložijo se ob zagonu; nivoje skupnosti je smiselno nalagati enako.
- Versus ni nivo iz datoteke (`versusLevel(world)`); urejevalnik ga ne potrebuje.
- Dosežki 3. dela so v `shared/achievements.js` (kategoriji `druzba`, `tekme`); nove naloge v `games.json` imajo `from: 2026-12-21`.
- Preverjanje v brskalniku: `?debug=1` → `aluDebug.net` (seja), `aluDebug.net.speed = () => 20` pospeši igro (samo host), boti na hostu
  (`aluDebug.net.bots.set(sedež, botFor(...))`) odigrajo celo serijo v pol minute.
