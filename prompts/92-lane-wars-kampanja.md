# Prompt za AI agenta: Lane wars — kampanja (2. del od 8)

> **Stanje:** 🔁 nadomeščeno 26. 12. 2026 — **ne izvajaj**; gradivo za fazo 07 [načrta](lane-wars/NACRT.md). Kjer se razlikujeta, velja načrt (popravki: »Gradivo za poznejše faze«).

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/92-lane-wars-kampanja.md in ga v celoti izvedi.«**
>
> Ozadje: serija Lane wars, načrt v [`prompts/lane-wars/NACRT.md`](lane-wars/NACRT.md). Po 26 je igra cela, a ima
> samo prosto igro proti AI in dnevni izziv. Ta del doda **kampanjo**: igralec dobi razlog, da se vrača, in bitke, ki
> zahtevajo različne strategije (ne vedno »uniči bazo«).

---

## Najprej
- Preberi `prompts/lane-wars/NACRT.md`, `games/lane-wars/README.md`, sekcijo »Lane wars« v `PROGRESS.md` in
  »Spoznanja iz 1. dela« spodaj. Kjer se koda razlikuje od tega prompta, prilagodi prompt kodi in razliko zapiši v
  dnevnik `NACRT.md`.
- Vzorec kampanje z zemljevidom in zvezdicami: `games/arkana/` (kampanja) in `games/alu-obramba/` (nivoji v JSON).

## Kampanja »Skozi dobe«
- **5 poglavij = 5 dob**, vsako ima **4 bitke + šefa** (skupaj 25). Igralec v poglavju začne v tisti dobi (ali z
  vnaprej določenim stanjem) — tako se kampanja ne vleče, ker vsaka bitka ne gre od kamene dobe naprej.
- Bitke so podatki: `missions/<poglavje>-<n>.json` + `missions/index.json` (validacija `validateMission`, test).
  Polja: začetna doba obeh strani, začetno zlato, `mods` za vsako stran, `goals`, AI (osebnost + težavnost),
  časovna omejitev, besedilo pred bitko in po njej (2–3 vrstice, naše).
- **Cilji (`goals`, v simulaciji):** poleg `baza` še npr.:
  - `prezivi` — zdrži N minut (nasprotnik je močnejši),
  - `pod-casom` — uniči bazo v N minutah,
  - `ubij` — uniči določeno nasprotno enoto (npr. »oblegovalni stroj«, ki počasi gre proti tvoji bazi),
  - `brez` — zmagaj brez stolpov / brez elitnih enot / brez posebne sposobnosti,
  - `stolp` — tvoji stolpi ne smejo pasti (ali: obrani karavano, ki gre po tvoji strani steze).
  Cilji so deterministični, vsak ima test. Dodaj le toliko vrst, kolikor jih bitke res uporabijo (6–8).
- **Šef poglavja:** posebna nasprotna baza ali enota z lastnimi pravili (npr. Kamena: »vodja črede« pošilja valove
  živali; Vesolje: »matična ladja« z ščitom, ki ga je treba podreti s strelci). Pravila šefa so `mods` + posebna enota v
  `balance.js`, ne posebna koda v izrisu.
- **Zvezdice (1–3):** zmaga + 2 dodatna cilja na bitko (npr. »baza nad 70 %«, »pod 8 min«). Poglavje se odklene s
  šefom prejšnjega; bonus bitke v poglavju za vse 3 zvezdice v njem (neobvezno, največ 1 na poglavje).
- **AI osebnosti** z imeni in kratkim opisom (naše, npr. »Grmeči Brod, ki varčuje za dobo«). Vsaka ima uteži iz 26 in
  eno navado, ki jo igralec lahko izkoristi. Težavnost kampanje (Lahko / Srednje / Težko) se izbere ob začetku in
  vpliva na zvezdice.
- **Zemljevid:** pot čez 5 pokrajin (po dobah), vozlišča bitk z zvezdicami, zaklenjena vozlišča. Na telefonu navpičen
  drsni seznam. Brez zunanjih slik (97 lahko doda ilustracije).

## Napredek (online)
- Zvezdice, odklenjena poglavja in najboljši čas bitke: `cloud.js` prek `shared/progress.js` (`hub.loadSave` /
  `hub.writeSave`), `localStorage` le kot predpomnilnik. Prijava na drugi napravi pokaže isti napredek.
- Brez novih valut v tem delu (Znanje pride v 93). Nagrada za bitko je XP (`hub.awardXp`) in `hub.reportGame`.

## Balans
- Vsako bitko preveri **avtopilot** (AI na strani igralca, Težko): mora jo zmagati v večini poskusov na Srednje, šef
  pa ne sme biti zmagljiv z enim samim trikom. Orodje `tools/lane-wars-tune.mjs` (vzorec `tools/alu-obramba-tune.mjs`):
  `--campaign` požene vse bitke, izpiše delež zmag in povprečni čas. Rezultate zapiši v `PROGRESS.md`.

## Hub
- **Dosežki:** `poglavje-1` … ali en `kampanja` (vsa poglavja), `vse-zvezdice`, `sef-vesolje`, `brez-praske`
  (bitka s 3 zvezdicami na Težko). Ne pretiravaj — 3–5.
- **Naloge:** »Zmagaj bitko kampanje Lane wars«, »Osvoji 3 zvezdice v Lane wars«.
- `hub.reportEvent('lane-wars:campaign', zvezdice)`.

## Testi
- `validateMission` za vse misije, vsak cilj (zmaga in poraz), šefi, zvezdice, odklepanje poglavij.
- Determinizem misije: isti ukazi → isti hash in isti izid.
- Avtopilot čez kampanjo (počasen test → dodaj v `SLOW` v `tests/run-node.mjs`).

## Kenney
Kenney: ne, ker kampanja ne potrebuje novih sredstev (zemljevid je CSS/SVG). Grafika in zvok sta v 97.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija »Lane wars«: načrt s kljukicami, dnevnik, »Ni bilo preverjeno«).
Pravila repoja (`CLAUDE.md`) veljajo v celoti.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni (tudi obstoječi testi Lane wars).
4. Odigraj vsaj prvo poglavje do šefa in eno bitko iz vsakega poglavja (z `?debug=1` hitrost ×4), preizkusi vsak cilj.
5. Napredek: zvezdice ostanejo po osvežitvi in v offline načinu (`?offline=1`).
6. Izgled na **telefonu (375×812)** in **namizju**: posnetki zaslonov (zemljevid, bitka, konec bitke), preglej in popravi.
7. Posodobi `PROGRESS.md`, `games/lane-wars/README.md`, `games.json` (opis, oznake, naloge), korenski `README.md` in
   **stanje prompta**: vrstica na vrhu → ✅ s commitom, vrstica v `prompts/README.md` in »Kaj lahko poženem zdaj«,
   tabela in dnevnik v `prompts/lane-wars/NACRT.md`, oznaka pri točki 3 v `PREDLOGI-IGER.md`.
8. V `prompts/93-lane-wars-nadgradnje.md` dopiši **»Spoznanja iz 2. dela«** (oblika misij in ciljev, `mods`, cloud, balans).
9. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati kampanjo, rezultati avtopilota in kaj ni bilo preverjeno.

---

## Spoznanja iz 1. dela
_(dopiše prompt 26 po izvedbi)_
