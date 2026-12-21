# Arkana za družbo 02 (prompt 100) — Turnirski večer

> **Stanje:** ⬜ čaka — predpogoji izpolnjeni (01 = prompt 99 ✅).
>
> Uporaba: **»Preberi prompts/arkana-druzba/NACRT.md in v celoti izvedi prompts/arkana-druzba/02-vecer.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (O2–O4, »Arhitektura«, tveganje vzporednih dvobojev) in dnevnik sprememb faze 01.
Nato zemljevid modulov in samo: `ui/sealed.js` (turnir v sobi: razpored, krogi, rezultati), `sealed/logic.js`
(`formatFor`, `roundRobin`, `swissPairs`, `knockoutFirst`, `knockoutNext`, `standingsOf`), `ui/online.js` (zaklep decka,
`bindMatch`, `recordMatch`) in kar je 01 dodal za TV.

## Cilj

En večer, 3–10 igralcev, vsak s svojim deckom. Host na TV-ju ustvari večer, igralci se pridružijo s telefoni, izberejo deck,
turnir teče v krogih. Dvoboji enega kroga tečejo hkrati na telefonih, TV je **semafor**: razpored, lestvica, dvoboj v živo
po izbiri. Finale gledajo vsi na TV-ju. Na koncu podelitev s pokalom.

## Obseg

### Logika (čista, testi)
- `vecer/logic.js`: format po številu igralcev in izbiri hosta — **vsak z vsakim** (3–6), **švicarski** (4–10, 3–4 krogi),
  **izločanje** (4–10, prost krog za liho število), neobvezno **finale najboljši iz 3** za prva dva. Ponovno uporabi funkcije iz
  `sealed/logic.js` (ne podvajaj; po potrebi jih posploši, testi sealed morajo ostati zeleni).
- Točke in lestvica: zmaga 3, poraz 0; ob enakosti medsebojni dvoboj, nato razlika vitalnosti. Odstop / odhod igralca = poraz
  vseh njegovih preostalih dvobojev (po `LEAVE_MS` kot v dvoboju).
- Liho število in odhodi: prost krog (zmaga brez igre) ali bot, ki ga izbere host (bot ne more zmagati večera, šteje le za
  pare).

### Soba večera
- Nov tip sobe `kind: 'vecer'` (do 10 igralcev + TV + gledalci, `maxPlayers` 16). Stanje: igralci, zaklenjeni decki (hash kot v
  dvoboju), format, krogi, dvoboji kot podobjekti (vzorec sealed) z `expectedVersion`.
- Nastavitve hosta: format, čas poteze, vitalnost, »Samo prednastavljeni decki« (za nove igralce) ali »Lastni decki«,
  najdaljši čas kroga (opozorilo, nato odločitev hosta: konec z razliko vitalnosti).
- Igralec med krogi lahko zamenja deck samo, če host dovoli (privzeto: deck je zaklenjen za cel večer).

### TV semafor
- Lobby: koda, igralci z avatarji in deckom (element, ne seznam kart).
- Med krogom: mreža dvobojev kroga (vitalnosti v živo, kdo je na potezi), tap/klik ali samodejno vrtenje na en dvoboj v
  velikem (TV pogled iz 01), lestvica ob strani.
- Med krogi: razpored naslednjega kroga z animacijo žreba, »najboljša poteza kroga« (največ škode v eni potezi iz dnevnika).
- Izločanje: drevo turnirja.
- Finale: celozaslonski TV pogled, vsi telefoni gledalcev in izločenih igralcev preidejo v gledanje.
- Podelitev: oder 1.–3. mesto z `ui.who`, statistika večera (največ škode, najmočnejše bitje, najhitrejša zmaga), konfeti.

### Nagrade (O3)
- `hub.reportGame` za vsak dvoboj (kot dvoboj online). Iskre samo prek obstoječe dnevne meje dvobojev, **brez novih isker**.
- Dosežki: »Prvak večera«, »Neporažen večer«, »Organizator« (host večera z vsaj 4 igralci). Pokal večera kot značka na
  profilu (če `shared/` značke že podpira; sicer samo dosežek).
- Zgodovina večerov (zadnjih 10) prek `hub.writeSave`: datum, igralci, zmagovalec, lestvica.

### Codex (neobvezno)
- `art/vecer/`: 3 slike (oder s pokalom, TV ozadje lobbyja, ozadje drevesa turnirja) 1280×720, slog kot `art/mize`. Rezerva:
  CSS gradient in emoji 🏆.

## Ne spada sem
- Draft (03), rangirane sezone med večeri, klani.

## Kenney asseti
Kenney: neobvezno `kenney_music-jingles.zip` (že v `D:/Git/Brainstorm/kenney/`) za kratek jingle žreba in podelitve, če ga
faza 05 še ni dodala; brez njega obstoječi `win.ogg`. Pred uporabo preglej vsebino zipa.

## Preverjanje
- Testi `vecer/logic.js`: vsi formati za 3–10 igralcev (vsak igra enako krat v krožnem, ni ponovljenih parov v švicarskem
  dokler je mogoče, drevo izločanja do konca), odstop sredi večera, enakost točk. Sealed testi zeleni.
- `?offline=1`: TV + 4 igralci v ločenih oknih (ne zavihkih, `CLAUDE.md`), švicarski 3 krogi do podelitve; en igralec odide
  sredi 2. kroga; osvežitev TV-ja med krogom; 375×812 in 1920×1080; konzola brez napak.
