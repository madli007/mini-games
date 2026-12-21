# Arkana za družbo 02 (prompt 100) — Turnirski večer

> **Stanje:** ✅ narejeno 21. 12. 2026 (razlike v dnevniku sprememb [`NACRT.md`](NACRT.md)); preizkušeno tudi na pravem Supabase (3 profili + TV).
>
> Uporaba: **»Preberi prompts/arkana-druzba/NACRT.md in v celoti izvedi prompts/arkana-druzba/02-vecer.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (O2–O4, »Arhitektura«, tveganje vzporednih dvobojev) in dnevnik sprememb faze 01.
Nato zemljevid modulov in samo: `ui/sealed.js` (turnir v sobi: razpored, krogi, rezultati), `sealed/logic.js`
(`formatFor`, `roundRobin`, `swissPairs`, `knockoutFirst`, `knockoutNext`, `standingsOf`), `ui/online.js` (zaklep decka,
`bindMatch`, `recordMatch`) in kar je 01 dodal za TV.

## Najprej (dopolnjeno 21. 12. 2026)

Uporabnik turnir **nujno rabi 22. 12. 2026**. Število igralcev ni znano vnaprej (3–10), igrajo na telefonih in računalnikih,
TV je neobvezen. Zato v dveh korakih:

1. **Jedro:** soba večera, razpored in krogi, vzporedni dvoboji, lestvica, prost krog, odhod in vrnitev igralca, osvežitev
   strani, prenos hosta, finale, končna razvrstitev. TV: razpored, lestvica in finale. Razpored in lestvico vidi vsak tudi pri sebi.
2. **Dodatki, ko jedro dela:** animacija žreba, vrtenje dvobojev na TV-ju, najboljša poteza kroga, drevo, statistika,
   dosežki, zgodovina, slike.

Format in število krogov se samodejno prilagodita številu igralcev; host ju lahko spremeni.

### Preverjeno v kodi (velja pred ostalim besedilom)

- **Vsak dvoboj ima svojo sobo**, soba večera hrani le igralce, razpored, kode sob in rezultate. Skupna soba ne gre:
  `arkana_match_end` in nagrada za nasprotnika vzameta drug deck iz iste sobe, zato bi pri vzporednih dvobojih lahko
  izbrala napačnega; `room_state` ima mejo 256 KB; `setState` vsakič pošlje celotno stanje vsem v sobi.
- **Shema se ne spremeni:** `lock_deck`, `match_end`, `match_reveal` in nagrada za dvoboj že delujejo po sobi.
- **Dve sobi hkrati zdaj nista mogoči:** `hub.createRoom` in `hub.joinRoom` najprej zapustita `hub.room` in zamenjata
  `?room=` v naslovu. V `shared/hub.js` dodaj stransko sobo (brez `hub.room` in brez spremembe naslova), s testom in opisom v
  `shared/README.md`. Obstoječe obnašanje ostane enako.
- Sobo dvoboja ustvari eden od igralcev para (`isPublic: false`, da ni med lobbyji; `settings.watch: true` za TV in gledalce) in
  kodo zapiše v stanje večera. Po koncu dobi status `finished`: strežnik dovoli največ 10 nedokončanih sob na hosta v eni uri.
- `join_room` med igro spusti novega člana samo kot gledalca, zato dvoboj začni šele, ko sta v sobi oba igralca.
- Zapis rezultata v sobo večera mora biti ponovljiv: oba igralca lahko javita isti dvoboj, vrednost se zapiše enkrat.
- `swissPairs` in `knockoutFirst` pričakujeta sodo število (izločanje potenco 2): dodaj proste kroge.
- `bindMatch` izbere deck in vrsto zaklepa po `cfg.mode`; za deck, izbran enkrat za cel večer, uporabi `pickDeck`
  (zdaj mu vedno zapiše `kind: 'sealed'`).
- Lastni decki delujejo samo s povezavo, zato offline preizkus teče s prednastavljenimi. Gost ne more v sobo: igralci
  potrebujejo profil.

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
  dvoboju), format, krogi, za vsak dvoboj koda njegove sobe in rezultat; zapisi z `expectedVersion`. Dvoboji tečejo v svojih sobah
  (razdelek »Preverjeno v kodi«).
- Nastavitve hosta: format, čas poteze, vitalnost, »Samo prednastavljeni decki« ali »Lastni ali prednastavljeni« (privzeto: nov igralec brez
  svojega decka lahko igra; vsak se zaklene s svojo vrsto),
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
- `?offline=1`: 3, 4, 5 in 8 igralcev do končne razvrstitve; odhod hosta sredi kroga; igra brez TV-ja.
- `?offline=1`: TV + 4 igralci v ločenih oknih (ne zavihkih, `CLAUDE.md`), švicarski 3 krogi do podelitve; en igralec odide
  sredi 2. kroga; osvežitev TV-ja med krogom; 375×812 in 1920×1080; konzola brez napak.
- Na koncu povej, kaj ni bilo preizkušeno na pravem Supabase. Pred commitom pokaži posnetke; push šele na uporabnikovo besedo.
