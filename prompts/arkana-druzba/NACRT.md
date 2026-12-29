# Arkana za družbo — načrt serije

> **Stanje:** načrt napisan 21. 12. 2026, narejeno **4/5**. Prompti 99–103 v [`prompts/README.md`](../README.md).
>
> Izvor: pogovor po prenovi dvoboja (commit `b4b85ac`) in točka 89 »Arkana: 2. leto« v
> [`PREDLOGI-IGER.md`](../../PREDLOGI-IGER.md) (turnirji z gledalci, draft). Kjer se razlikujeta, velja ta načrt.
> Pravila repoja: [`CLAUDE.md`](../../CLAUDE.md). Pravila serij: [`prompts/README.md`](../README.md), »Velike serije«.

Vsak prompt serije najprej prebere ta načrt, nato **zemljevid modulov** v `games/arkana/README.md` in samo module, ki jih
spreminja (`CLAUDE.md`, »Varčno s kontekstom«). Kjer se koda razlikuje od načrta, velja koda, razlika pa gre v
**dnevnik sprememb** na dnu.

## Cilj serije v treh stavkih

Arkana že ima dober dvoboj, kampanjo, zbirko in online sobe; manjka ji **večer s prijatelji pred enim zaslonom**.
TV pokaže mizo v velikem (karte v roki ostanejo skrite), telefoni so krmilniki, ostali gledajo, turnir teče čez cel večer.
Za igro brez TV-ja serija doda draft, zgodbe kart iz izročila ter glasbo in glasove, da igra »živi«.

## Faze

| # | Prompt | Cilj | Predpogoj | Na koncu deluje | Stanje | Commit |
|---|---|---|---|---|---|---|
| 01 | [99 · TV način](01-tv.md) | TV kot miza + gledalci, telefon kot krmilnik | [104](../104-gost.md) ✅ (gost in TV naprava v hubu) | dvoboj 1v1 in 2v2 na TV-ju, gledalci s kodo, roke skrite, telefon v načinu krmilnika | ✅ | 09a8da6 |
| 02 | [100 · Turnirski večer](02-vecer.md) | turnir 3–10 igralcev z lastnimi decki, TV kot semafor | 01 | krožni / izločanje / švicarski, vzporedni dvoboji, finale na TV-ju, lestvica večera | ✅ | 66e8a5a |
| 03 | [101 · Draft](03-draft.md) | »vzemi in podaj« iz paketkov, nato dvoboji | — (idealno po 01) | vadbeni draft offline z boti, draft v sobi 2–8 online, TV pokaže mizo drafta | ✅ | 037ab66 |
| 04 | [102 · Zgodbe kart](04-zgodbe.md) | izročilo za vsako legendarno karto + ilustracija | — | zgodbe v albumu in pregledu karte, odklep z igranjem, slike Codexa z rezervo | ✅ | 027ec1d |
| 05 | [103 · Glasba in glasovi](05-zvok.md) | glasbena podlaga po elementih, vzkliki botov, odzivni zvoki | — (idealno po 01) | glasba v dvoboju in meniju, stopnjevanje v napetih trenutkih, vzkliki, nastavitve glasnosti | ✅ | e94c417 |

Vrstni red: **01 → 02** (02 gradi na gledanju iz 01). 03, 04 in 05 so neodvisni in se lahko izvedejo kadarkoli, tudi vzporedno
(različne datoteke: 03 `sealed/` + nov `draft/`, 04 `cards/` + `ui/album.js` + `art/zgodbe/`, 05 `sound.js` + `music/`).
Edini skupni datoteki sta `ui/board.js` in `game.css` — dve seji naj ju ne spreminjata hkrati.

## Sprejete odločitve

| # | Odločitev | Kdo | Zakaj |
|---|---|---|---|
| O1 | **Karte v roki ostanejo skrite tudi na TV-ju.** TV je član sobe brez sedeža in brez zasebnih semen; vidi samo javni trak (enako kot nasprotnik) | uporabnik | sicer TV razkrije roke vsem v sobi |
| O2 | TV in gledalci **ne vplivajo** na dvoboj: ne pišejo v `room_state`, ne štejejo v `minPlayers`, niso voznik bota | načrt | dvoboj mora delovati enako z ali brez TV-ja |
| O3 | Brez novih virov isker ✦. Turnirski večer daje XP, kovance (`reportGame`), dosežke in pokal večera (kozmetika ali značka), iskre le prek obstoječe dnevne meje dvobojev. Draft deli vstopnino, tedensko mejo in nagrade s paketnim turnirjem | načrt | ekonomija je uglašena v `tests/arkana-econ-sim.js` |
| O4 | Offline ostane obvezen: TV, gledalci, večer in vadbeni draft delujejo z `?offline=1` v več zavihkih. Samo nagrade in karte v zbirko so online | CLAUDE.md | |
| O5 | Zgodbe kart so **naše besedilo po slovenskem izročilu** (ne prepis knjig); vir motiva se navede v `CREDITS.md`. Slike riše Codex, rezerva je obstoječa ilustracija karte | načrt | avtorske pravice, enoten slog |
| O7 | **TV je naprava iz huba** (prompt 104): odpre se s `?tv=1` brez računa in vzdevka, ne dobi XP, kovancev, lestvic. Arkana ne izumlja svoje identitete za TV | uporabnik | TV pri prijatelju ne sme zahtevati profila |
| O6 | Glasba je lahko izklopljena posebej od zvokov; privzeto tiha na telefonu, glasna na TV-ju | načrt | telefoni v družbi ne smejo igrati vsak svoje glasbe |

## Arhitektura (kar velja za več faz)

- **Gledalec** (TV = `hub.device` iz 104, ali igralec, ki izbere »Gledam«): član sobe, ki ga `online.js` izloči iz sedežev (`M.seats`). Iz `room_state` bere
  trak potez in z motorjem v skritem načinu sestavi javni pogled (karte, ki jih nihče še ni razkril, so hrbti).
  Ključ: gledalec ne sme nikoli dobiti `seed_i`, `r_i` ali decka igralca — preveri v `engine/hidden.js`, da ga za javni
  pogled ne potrebuje (orakelj vpraša le za karte, ki postanejo javne; te so na traku).
- **TV prikaz** = `DuelView` z `mode: 'tv'`: brez roke in gumbov, obe (ali štiri) strani enako veliki, večje animacije in
  napisi, imena igralcev z `ui.who`, časovnik poteze, emote igralcev v velikem. Postavitev za 16:9, berljiva z 3 m.
- **Telefon kot krmilnik** (`layout: 'krmilnik'`, lokalna nastavitev, privzeto vklopljena, ko je v sobi TV): roka čez pol
  zaslona, velika dejanja, majhno polje samo za izbiro tarče. Isti `DuelView`, drugačna postavitev v `game.css`.
- **Soba večera** (02) je nadrejena soba z razporedom; posamezni dvoboji tečejo **vsak v svoji sobi**
  (popravek 21. 12. 2026, razlogi v `02-vecer.md`). Vodenje krogov po vzoru `ui/sealed.js`, ki že ima `roundRobin`, `swissPairs`, `knockoutFirst/Next`, `standingsOf` v `sealed/logic.js`.
- Napredek (dosežki večera, odklenjene zgodbe, nastavitve glasbe ne) gre prek `cloud.js` / `hub.writeSave`.

## Glavna tveganja

| Tveganje | Kje se preveri |
|---|---|
| Javni pogled iz traku brez zasebnih podatkov morda ne obstaja v `hidden.js` (motor ga potrebuje za nasprotnika, ki pa ima svoje seme) | 01, prvi korak; če ne gre, TV sestavi pogled iz razkritij na traku + števcev, brez motorja |
| Gledalec, ki se pridruži sredi dvoboja, mora ujeti stanje (ponovi trak od začetka) | 01 |
| Sobe imajo `max_players` 1–16; dvoboj je ustvarjen z 2 / 4 → gledalci potrebujejo višjo mejo, sedeži pa ostanejo 2 / 4 | 01 |
| Vzporedni dvoboji v eni sobi (02) pišejo v isto `room_state` → konflikti verzij | 02 (rešitev: vsak dvoboj v svoji sobi, v sobi večera le razpored in rezultati) |
| Draft zahteva hkratne izbire vseh; počasen igralec ustavi mizo | 03 (časovnik izbire, samodejna izbira bota) |
| Glasba na mobilnih napravah (samodejno predvajanje, baterija) | 05 |

## Dnevnik sprememb

- 21. 12. 2026 — načrt napisan.
- 21. 12. 2026 — TV identiteta premaknjena v hub (prompt 104, način gost in TV naprava); 99 čaka nanj.
- 21. 12. 2026 — 01 (99) narejen. Razlike od načrta: gledalec pozna karte, ki so bile **javno razkrite** (ne le tiste na
  polju) — enako kot nasprotnik; javni pogled je `publicView` = `viewFor(state, -1)` nad trakom z `watchGame` (orakelj je vedno
  na traku, zato zasebnih semen ne potrebuje). Gledalec med tekmo vstopi prek `join_room(p_code, p_watch)` in `settings.watch`
  (sicer `room_started`). Ko je host TV, prvi sedež sproži začetek (`ak-start`) in revanšo (`ak-again`); host potrdi. Gost
  lahko gleda le kot »odpri kot TV« (gost nima sobe). Za 02: `room.watchers()`, `startWatch`/`bindWatch` v `ui/online.js`.
- 21. 12. 2026 — 02 (100) narejen. Dvoboji tečejo v stranskih sobah (`hub.createSideRoom` / `joinSideRoom`), shema baze ista.
  Razlike od načrta: kdor na začetku kroga manjka, izgubi šele po **4 min** (telefon z ugasnjenim zaslonom med čakanjem), sredi
  dvoboja ostaneta 2 min; vodja lahko z ⚖ zataknjen dvoboj ponovi ali odloči. Slike Codexa in Kenney jingle izpuščeni (CSS, 🏆 in
  obstoječi `win.ogg`). Popravljena tudi stara napaka: »zadana škoda« ni štela napadov, na katere se je nasprotnik odzval.
  Preizkušeno offline in na pravem Supabase (3 profili + TV); pravi telefoni in več kot 3 igralci na Supabase še ne. Za 03: `vecer/logic.js` (krogi, lestvica) in stranske sobe so splošni.
- 29. 12. 2026 — 03 (101) narejen. Razlike: paketek ima 10 kart (v trgovini 9), dodana je ena navadna; poleg `p_kind: 'draft'` so potrebne
  še RPC `arkana_draft_begin/state/pick` in tabela `arkana_drafts`, ker paketke odpira strežnik. Miza ima 4 ali 8 mest, prazna zapolnijo boti.
  Začetnik dvobojev je naključen: ko je vedno začel igralec, je šibek igralec v simulaciji dobil preveč isker. Nezačet draft vrne vstopnino.
  Slika mize s Codexom izpuščena (preliv). Preizkušeno offline (2 igralca + TV + boti, odhod hosta, vrnitev) in RPC na Supabase v razveljavljeni
  transakciji; cel draft s pravimi prijavami v brskalniku še ne.
- 29. 12. 2026 — 04 (102) narejen, serija končana (5/5). Razlike: »duh« ni svoja redkost, zato je zgodb 62 (49 kart super in ultra, Kurentov
  plesalec, 12 rodov). Album se odpre tudi brez povezave, a takrat pokaže samo zgodbe. Odigrane karte se štejejo ob koncu dvoboja.
  `ui.toast` ima nov neobvezen gumb (`action`). Sinhronizacija s pravo prijavo še ni preizkušena.
