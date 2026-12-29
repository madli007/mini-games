# Arkana za družbo 03 (prompt 101) — Draft »vzemi in podaj«

> **Stanje:** ✅ izvedeno 29. 12. 2026 (commit COMMITNO). Razlike od prompta: dnevnik v [`NACRT.md`](NACRT.md).
>
> Uporaba: **»Preberi prompts/arkana-druzba/NACRT.md in v celoti izvedi prompts/arkana-druzba/03-draft.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (O3, O4). Nato zemljevid modulov in samo: `sealed/logic.js`, `ui/sealed.js`,
`cards/packs.js` (žreb paketka), del `supabase/games/arkana.sql` z `arkana_sealed_*` in `tests/arkana-econ-sim.js` (samo kako
je sealed vključen). Če je 01 narejen, še njegov TV pogled.

## Cilj

Igralci odprejo paketke, iz vsakega vzamejo eno karto in ostanek podajo sosedu, dokler ne zmanjka kart. Iz izbranih kart
sestavijo deck in se pomerijo. Vsak večer je drugačen, nihče ne potrebuje zbirke. Draft je **različica paketnega turnirja**:
ista vstopnina, ista tedenska meja, iste nagrade (O3) — samo gradnja bazena je drugačna.

## Obseg

### Logika (`draft/logic.js`, čista, testi)
- Krogi: 3 paketki na igralca (po 10 kart iz `cards/packs.js`, brez varovalke kot sealed), smer podajanja levo, desno, levo.
  Na igralca 30 izbranih kart; deck 20–40 kart z Osnovo (enako kot `SEALED_RULES` in `OSNOVA`).
- Bot drafter: oceni karto (redkost, raven, element, ki ga že zbira, krivulja ravni) — tri težavnosti, test, da bot sestavi
  veljaven deck in se drži 1–2 elementov.
- Deterministično iz semena (vsi paketki, vse izbire botov) → ponovljivo in testabilno. Za sobo: paketke odpre strežnik kot
  pri sealed (semena na strežniku), da nihče ne vidi vnaprej.

### Vadbeni draft (offline, `?offline=1`)
- 1 igralec + 7 botov (ali 3 + boti v zavihkih), paketki iz lokalnega semena, karte **ne gredo v zbirko**, ni vstopnine in
  nagrad v iskrah (le `reportGame`, XP). Po draftu 3 dvoboji proti botom, ki so draftali ob tebi.

### Draft v sobi (online)
- 2–8 igralcev, prazna mesta zapolnijo boti. Vstopnina, tedenska meja (`perWeek`, skupaj s sealed) in nagrade po zmagah iz
  `SEALED` — zapiši na strežniku kot nov `p_kind: 'draft'` obstoječih `arkana_sealed_*` RPC-jev (ne nova valuta, ne nova
  meja). Izbrane karte gredo v zbirko ob koncu, kot sealed. Supabase advisors po spremembi sheme.
- Časovnik izbire (npr. 40 s, krajši za zadnje karte); ob izteku samodejna izbira kot bot. Odhod igralca → bot prevzame.
- Zaslon: trenutni paketek (velike karte, tap za pregled, dvojni tap ali gumb »Vzemi«), vrstica izbranih kart po ravneh,
  števec elementov, kdo še izbira. Po draftu gradnja decka (obstoječi `builder` iz `ui/sealed.js`) in turnir kot sealed.
- Če je 01 narejen: TV pokaže mizo drafta (krog paketkov med igralci, kdo je že izbral — ne katere karte), nato dvoboje.

### Codex (neobvezno)
- Ena slika »miza drafta« 1280×720 v `art/mize` ali `art/vecer`, rezerva gradient.

## Ne spada sem
- Pohod z draftom (roguelike iz točke 89), nove karte ali kompleti.

## Kenney asseti
Kenney: ne, ker draft uporablja obstoječe zvoke odpiranja paketkov (`tear`, `flip`, `reveal-*`).

## Preverjanje
- Testi: deterministični draft iz semena, vsak igralec dobi 30 kart, nobena karta ne izgine ali se podvoji, boti sestavijo
  veljavne decke, časovnik izbere. `tests/arkana-econ-sim.js` z draftom kot sealed: meje isker ostanejo (poženi celoten
  test ekonomije). Golden SQL, če se spremeni žreb (`tools/arkana-golden.mjs`).
- `?offline=1`: vadbeni draft do konca 3 dvobojev; soba v 3 oknih (2 človeka + boti), odhod igralca med draftom; 375×812.
