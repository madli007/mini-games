# Prompt za AI agenta: Lane wars — več stez in zastava (6. del od 8)

> **Stanje:** 🔁 nadomeščeno 26. 12. 2026 — **ne izvajaj**; gradivo za fazo 05 [načrta](lane-wars/NACRT.md). Kjer se razlikujeta, velja načrt (popravki: »Gradivo za poznejše faze«).

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/96-lane-wars-steze.md in ga v celoti izvedi.«**
>
> Ozadje: serija Lane wars, načrt v [`prompts/lane-wars/NACRT.md`](lane-wars/NACRT.md). Z eno stezo je igra večinoma
> »katere enote in kdaj«. Z **2–3 stezami** pride še **kje**: kam pošlješ vojsko, kje braniš, kje napadeš, ko je
> nasprotnik zaposlen drugje. 26 je pripravil `st.lanes[]` in `unit.lane`, 95 pa lockstep za dve strani.
> Ta del doda več stez za vse načine z dvema stranema (proti AI, dnevni, kampanja, 1v1). **2v2 je prompt 98.**

---

## Najprej
- Preberi `prompts/lane-wars/NACRT.md`, **zemljevid modulov** v `games/lane-wars/README.md`, sekcijo v `PROGRESS.md`
  in »Spoznanja iz 5. dela« spodaj. Beri samo module, ki jih spreminjaš (`CLAUDE.md`, »Varčno s kontekstom«).
- Najprej preveri, kaj od priprave iz 26 res deluje (test z 2 stezama), in to dopolni.

## Zemljevidi s stezami
- Zemljevid je podatek (`maps/*.json`): število stez (1–3), dolžina vsake, mesta za stolpe po stezah, posebne točke.
  Obstoječa igra z eno stezo je zemljevid `ena-steza` (privzet, nič se ne spremeni).
- 4–5 zemljevidov, npr. **Dve dolini** (2 stezi enake dolžine), **Trije prelazi** (3 steze, srednja krajša),
  **Most** (2 stezi, ena ima ozko točko, kjer se kolona ustavi), **Razpotje** (3 steze, ki se pred bazo združijo).
- **Ena baza na stran**, ki jo lahko napadeš po kateri koli stezi. Stolpi so na stezi (mesta pred bazo na vsaki stezi);
  dodatno mesto za stolp se kupi na izbrani stezi.
- **Pošiljanje:** ukaz `train(unitId, lane)`. Igralec ima izbrano **trenutno stezo** (tipke **↑/↓** ali tap na stezo /
  mini-mapo), ki velja za vse naslednje enote; gumb »razdeli« (izmenično po stezah) je neobvezen.
- **Zastava na sredini** (na zemljevidih, kjer je): točka na srednji stezi; stran, ki jo drži (njene enote so ob njej,
  nasprotnih ni), dobiva dodatno zlato. Je deterministična in ima test.
- **Posebne sposobnosti** delujejo na izbrani stezi (ali na vseh z manjšo močjo — odloči z balansom).
- Oblika podatkov naj ostane pripravljena na 4 strani in skupno bazo ekipe (98), a brez UI za to.

## AI na več stezah
- AI razdeli vojsko glede na pritisk po stezah (brani stezo, kjer izgublja, napade, kjer je nasprotnik šibak), zna
  zavzeti zastavo in se odzove, ko igralec preklopi vso vojsko na eno stezo.
- AI proti AI na vsakem zemljevidu: igre se ne zavlečejo čez omejitev, nobena steza ni vedno odločilna.

## Izris
- **Namizje:** steze ena nad drugo, kamera se premika vzdolž vseh hkrati, mini-mapa vseh stez z močjo vojske po stezah.
- **Telefon (portret):** steze kot **navpični stolpci** drug ob drugem (2–3), izbrana steza poudarjena; gumbi spodaj
  ostanejo ≥ 48 px. Preveri berljivost pri 3 stezah.
- Zmogljivost: 3 steze, 2 × 20 enot + delci ≥ 40 FPS na telefonu (izmeri, zapiši v `PROGRESS.md`).

## Kje se uporablja
- Proti AI (izbira zemljevida), 1v1 online (izbira v lobbyju), dnevni izziv (seed lahko izbere zemljevid z več stezami).
- Kampanja (če obstaja): dodaj **poglavje Razpotja** s 4 bitkami na več stezah (ali razširi obstoječa poglavja z
  zemljevidom, kjer to bitko izboljša). Napredek online kot doslej.
- Posnetki (95) delujejo z vsemi zemljevidi (zemljevid je del začetnih nastavitev posnetka).

## Hub
- **Dosežka (2):** `dve-fronti` (zmagaj na zemljevidu s 3 stezami), `zastavonosa` (drži zastavo 3 min skupaj).

## Testi
- Pošiljanje po stezi, stolpi po stezi, kolona na ozki točki, zastava, sposobnost na stezi, `ena-steza` se ne spremeni
  (isti hash kot pred tem delom za posnet test iz 26).
- Lockstep 1v1 na 3 stezah → enak hash.
- AI proti AI na vseh zemljevidih (počasen test v `SLOW`).

## Kenney
Kenney: ne, ker zemljevidi uporabljajo obstoječi proceduralni izris (ozadja po dobah). Grafika je v 97.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija »Lane wars«). Pravila repoja (`CLAUDE.md`) veljajo
v celoti; realtime stanje samo prek `room.send`.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni.
4. Proti AI na vsakem zemljevidu (z `?debug=1` hitrost ×4), dnevni izziv z več stezami, bitka Razpotij (če obstaja).
5. Multiplayer v **offline načinu** (`?offline=1`) v ločenih oknih: 1v1 na 3 stezah do konca, odhod hosta, osvežitev
   igralca, **ni razhajanja hasha**.
6. Izgled na **telefonu (375×812)** in **namizju**: posnetki (2 in 3 steze), preglej in popravi.
7. Posodobi `PROGRESS.md`, `games/lane-wars/README.md` (zemljevidi, zemljevid modulov), `games.json`, korenski `README.md`
   in **stanje prompta**: vrstica na vrhu → ✅ s commitom, `prompts/README.md` in »Kaj lahko poženem zdaj«, tabela in
   dnevnik v `prompts/lane-wars/NACRT.md`, oznaka pri točki 3 v `PREDLOGI-IGER.md`.
8. V `prompts/98-lane-wars-2v2.md` dopiši **»Spoznanja iz 6. dela«** (oblika zemljevidov, izris več stez, kaj manjka za
   4 strani). Kratko vrstico dodaj tudi v `prompts/97-lane-wars-grafika.md`.
9. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, zemljevidi, meritve zmogljivosti in kaj ni bilo preverjeno.

---

## Spoznanja iz 5. dela
_(dopiše prompt 95 po izvedbi)_
