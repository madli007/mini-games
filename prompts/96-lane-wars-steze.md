# Prompt za AI agenta: Lane wars — več stez, zastava in 2v2 (6. del od 7)

> **Stanje:** ⬜ čaka — predpogoj 95 — 6/7 serije

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/96-lane-wars-steze.md in ga v celoti izvedi.«**
>
> Ozadje: serija Lane wars, načrt v [`prompts/lane-wars/NACRT.md`](lane-wars/NACRT.md). Z eno stezo je igra večinoma
> »katere enote in kdaj«. Z **2–3 stezami** pride še **kje**: kam pošlješ vojsko, kje braniš, kje napadeš, ko je
> nasprotnik zaposlen drugje. 26 je pripravil `st.lanes[]`, `unit.lane` in ekipe (`side.team`, `st.bases[team]`),
> 95 pa lockstep za dve strani. Ta del doda več stez in **2v2** (4 strani, 2 ekipi).

---

## Najprej
- Preberi `prompts/lane-wars/NACRT.md`, `games/lane-wars/README.md`, sekcijo v `PROGRESS.md` in »Spoznanja iz 5. dela«
  spodaj. Najprej preveri, kaj od priprave iz 26 res deluje (testi za 2 stezi in 4 strani), in to dopolni.

## Zemljevidi s stezami
- Zemljevid je podatek (`maps/*.json`): število stez (1–3), dolžina vsake, mesta za stolpe po stezah, posebne točke.
  Obstoječa igra z eno stezo je zemljevid `ena-steza` (privzet, nič se ne spremeni).
- 4–5 zemljevidov, npr. **Dve dolini** (2 stezi enake dolžine), **Trije prelazi** (3 steze, srednja krajša),
  **Most** (2 stezi, ena ima ozko točko, kjer se kolona ustavi), **Razpotje** (3 steze, ki se pred bazo združijo).
- **Ena baza na ekipo**, ki jo lahko napadeš po kateri koli stezi. Stolpi so na stezi (mesta pred bazo na vsaki stezi);
  dodatno mesto za stolp se kupi na izbrani stezi.
- **Pošiljanje:** ukaz `train(unitId, lane)`. Igralec ima izbrano **trenutno stezo** (tipke **↑/↓** ali tap na stezo /
  mini-mapo), ki velja za vse naslednje enote; gumb »razdeli« (izmenično po stezah) je neobvezen.
- **Zastava na sredini** (na zemljevidih, kjer je): točka na srednji stezi; ekipa, ki jo drži (njene enote so ob njej,
  nasprotnih ni), dobiva dodatno zlato. Je deterministična in ima test.
- **Posebne sposobnosti** delujejo na izbrani stezi (ali na vseh z manjšo močjo — odloči z balansom).

## AI na več stezah
- AI razdeli vojsko glede na pritisk po stezah (brani stezo, kjer izgublja, napade, kjer je nasprotnik šibak), zna
  zavzeti zastavo in se odzove, ko igralec preklopi vso vojsko na eno stezo.
- AI proti AI na vsakem zemljevidu: igre se ne zavlečejo čez omejitev, nobena steza ni vedno odločilna.

## 2v2
- 4 strani, 2 ekipi, **skupna baza** ekipe. Vsak igralec ima svoje zlato, XP, dobo, vrsto proizvodnje in ljudstvo;
  stolpi so skupni (kupi jih kdor koli, mesto pokaže barvo lastnika).
- Privzeto vsak igralec »pokriva« svojo stezo (na zemljevidu z 2 stezama), a lahko pošilja povsod.
- **Podari zlato** soigralcu (gumb, npr. 50 naenkrat, ukaz `gift`).
- Lockstep iz 95 razširi na 4 strani (host zbere ukaze vseh). Prenos hosta in ponovna povezava kot v 95; če igralec
  odide, njegove enote ostanejo, AI prevzame njegovo stran (nastavitev v lobbyju: AI prevzame / soigralec prevzame).
- Igranje 2v2 z boti: mešane ekipe (1 človek + 1 AI proti 2 AI ali 2 človeka proti 2 AI), da se da igrati tudi v dveh.
- Lobby: zemljevid, ekipe (vleci ali gumbi), boti, ljudstva.

## Izris
- **Namizje:** steze ena nad drugo, kamera se premika vzdolž vseh hkrati, mini-mapa vseh stez z močjo vojske po stezah.
- **Telefon (portret):** steze kot **navpični stolpci** drug ob drugem (2–3), izbrana steza poudarjena; gumbi spodaj
  ostanejo ≥ 48 px. Preveri berljivost pri 3 stezah in 4 straneh z ločenimi barvami igralcev.
- Zmogljivost: 4 strani × 20 enot + delci ≥ 40 FPS na telefonu (izmeri, zapiši v `PROGRESS.md`; po potrebi zmanjšaj
  omejitev enot pri 4 straneh).

## Kje se uporablja
- Proti AI (izbira zemljevida), 1v1 in 2v2 online, dnevni izziv (seed lahko izbere zemljevid z več stezami).
- Kampanja (če obstaja): dodaj **poglavje Razpotja** s 4 bitkami na več stezah (ali razširi obstoječa poglavja z
  zemljevidom, kjer to bitko izboljša). Napredek online kot doslej.

## Hub
- `hub.reportGame` za vsakega igralca enkrat na igro (tudi v 2v2).
- **Dosežki (3):** `dve-fronti` (zmagaj na zemljevidu s 3 stezami), `zastavonosa` (drži zastavo 3 min skupaj),
  `ekipa` (zmagaj 2v2 online).
- Naloga: »Zmagaj 2v2 v Lane wars«. `games.json`: `players.max` za 2v2 (4, do 10 z gledalci).

## Testi
- Več stez: pošiljanje po stezi, stolpi po stezi, kolona na ozki točki, zastava, sposobnost na stezi.
- 4 strani: skupna baza, skupni stolpi, darilo zlata, AI prevzame odsotnega.
- Lockstep s 4 odjemalci → enak hash; prenos hosta sredi 2v2.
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
5. Multiplayer v **offline načinu** (`?offline=1`) v ločenih oknih: 1v1 na 3 stezah do konca, 2v2 (4 okna ali
   2 okni + 2 bota) do konca, odhod hosta, osvežitev igralca, prevzem odsotnega, **ni razhajanja hasha**.
6. Izgled na **telefonu (375×812)** in **namizju**: posnetki (2 in 3 steze, 2v2), preglej in popravi.
7. Posodobi `PROGRESS.md`, `games/lane-wars/README.md` (zemljevidi, 2v2), `games.json`, korenski `README.md` in
   **stanje prompta**: vrstica na vrhu → ✅ s commitom, `prompts/README.md` in »Kaj lahko poženem zdaj«, tabela in
   dnevnik v `prompts/lane-wars/NACRT.md`, oznaka pri točki 3 v `PREDLOGI-IGER.md`.
8. V `prompts/97-lane-wars-grafika.md` dopiši **»Spoznanja iz 6. dela«** (izris več stez, kaj potrebuje grafiko).
9. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati 2v2, meritve zmogljivosti in kaj ni bilo preverjeno.

---

## Spoznanja iz 5. dela
_(dopiše prompt 95 po izvedbi)_
