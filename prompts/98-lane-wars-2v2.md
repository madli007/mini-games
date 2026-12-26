# Prompt za AI agenta: Lane wars — 2v2 online z boti (8. del od 8)

> **Stanje:** 🚫 opuščeno 26. 12. 2026 (odločitev uporabnika) — **ne izvajaj**; Lane wars ne bo imel 2v2 ([načrt](lane-wars/NACRT.md)).

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/98-lane-wars-2v2.md in ga v celoti izvedi.«**
>
> Ozadje: serija Lane wars, načrt v [`prompts/lane-wars/NACRT.md`](lane-wars/NACRT.md). 26 je pripravil ekipe
> (`side.team`, `st.bases[team]`), 95 lockstep za dve strani, 96 več stez. Ta del doda **2v2**: 4 strani, 2 ekipi,
> skupna baza ekipe. Ločen prompt je zato, ker posega v simulacijo, AI in omrežje hkrati in ima drago testiranje
> v 4 oknih.

---

## Najprej
- Preberi `prompts/lane-wars/NACRT.md`, **zemljevid modulov** v `games/lane-wars/README.md`, sekcijo v `PROGRESS.md`
  in »Spoznanja iz 6. dela« spodaj. Beri samo module, ki jih spreminjaš (`CLAUDE.md`, »Varčno s kontekstom«).
- Najprej test v simulaciji: 4 strani, 2 ekipi, skupna baza — in šele nato UI in omrežje.

## Pravila 2v2
- 4 strani, 2 ekipi, **skupna baza** ekipe. Vsak igralec ima svoje zlato, XP, dobo, vrsto proizvodnje in ljudstvo
  (če 94 obstaja); stolpi so skupni (kupi jih kdor koli, mesto pokaže barvo lastnika), prodaja le lastnik.
- Privzeto vsak igralec »pokriva« svojo stezo (na zemljevidu z 2 stezama), a lahko pošilja povsod. Na zemljevidu z
  1 stezo si delita stezo.
- **Podari zlato** soigralcu (gumb, npr. 50 naenkrat, ukaz `gift`, z odmorom).
- Posebne sposobnosti: vsak igralec ima svojo; odmor ni skupen.
- Omejitev živih enot na stran prilagodi tako, da 4 × N enot ostane tekoče na telefonu (meri).
- Uboj in XP dobi stran, katere enota je zadala zadnji udarec (ali delitev po škodi — odloči, zapiši v `README.md`).

## Omrežje
- Lockstep iz 95 razširi na 4 odjemalce (host zbere ukaze vseh in razpošlje paket). Prenos hosta in ponovna povezava
  kot v 95.
- Če igralec odide: njegove enote ostanejo, njegovo stran prevzame **AI** (ali soigralec — nastavitev v lobbyju).
  Če se vrne v igro, stran dobi nazaj.
- Gledalci kot v 95.

## Boti in lobby
- **Mešane ekipe:** 1 človek + 1 AI proti 2 AI, 2 človeka proti 2 AI, 2 + 2 ljudi — da se da igrati tudi v dveh ali sam.
- AI kot soigralec: pokriva svojo stezo, pomaga, ko je ekipna baza v nevarnosti, in se odzove na emote (npr. 🔥 = »napadi
  z mano«, 🛡️ = »brani«).
- Lobby: zemljevid, ekipe (gumbi za premik), boti s težavnostjo, ljudstva, hitrost.

## Izris
- 4 barve strani, ki so ločljive tudi za barvno slepe (oblika oznake ali vzorec, ne le barva).
- Telefon: na zaslonu je poudarjena igralčeva steza; soigralčeva in nasprotne so vidne v mini-mapi in v stolpcih.
- TV pogled za gledalce: vse steze in vsi štirje igralci z `ui.who(p)`.

## Hub
- `hub.reportGame` za vsakega igralca enkrat na igro.
- **Dosežka (2):** `ekipa` (zmagaj 2v2 online), `rešitelj` (podari zlato, ko je baza pod 20 %, in zmagaj).
- Naloga: »Zmagaj 2v2 v Lane wars«. `games.json`: `players.max` 4 (do 10 z gledalci, kot je navada), oznaka `party`.

## Testi
- Simulacija: skupna baza, skupni stolpi, darilo zlata, uboji in XP pri 4 straneh, konec igre ekipe.
- Lockstep s 4 odjemalci → enak hash; prenos hosta sredi 2v2; AI prevzame odsotnega in mu stran vrne.
- AI proti AI 2v2 na vseh zemljevidih (počasen test v `SLOW`).

## Kenney
Kenney: ne, ker 2v2 uporablja obstoječo grafiko in zvok.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija »Lane wars«). Pravila repoja (`CLAUDE.md`) veljajo
v celoti; realtime stanje samo prek `room.send`.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni.
4. Multiplayer v **offline načinu** (`?offline=1`) v ločenih oknih: 2v2 z 2 okni + 2 bota do konca, nato 4 okna vsaj
   en del igre, odhod hosta, osvežitev igralca, prevzem odsotnega in vrnitev, gledalec, **ni razhajanja hasha**.
5. Solo 1 + AI proti 2 AI do konca.
6. Izgled na **telefonu (375×812)** in **namizju** (in TV za gledalca): posnetki, preglej in popravi.
7. Posodobi `PROGRESS.md`, `games/lane-wars/README.md` (2v2, zemljevid modulov), `games.json`, korenski `README.md` in
   **stanje prompta**: vrstica na vrhu → ✅ s commitom, `prompts/README.md` in »Kaj lahko poženem zdaj«, tabela in
   dnevnik v `prompts/lane-wars/NACRT.md`, oznaka pri točki 3 v `PREDLOGI-IGER.md` (✅, če so vsi prompti narejeni).
8. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati 2v2, meritve zmogljivosti in kaj ni bilo preverjeno
(npr. pravi Supabase s 4 napravami).

---

## Spoznanja iz 6. dela
_(dopiše prompt 96 po izvedbi)_
