# Prompt za AI agenta: Arkana 4/6 — dvoboj 1v1 online in paketni turnir (sealed)

> **Stanje:** ✅ narejeno (13. 12. 2026, commit `a5dac1f`) — naslednji del: 77 (76 neodvisen)

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/75-arkana-dvoboj.md in ga v celoti izvedi.«**
>
> Ozadje: 72 je naredil motor (`createGame`, `legalActions`, `applyAction`, `viewFor`, deterministično iz semena), 73
> zbirko in paketke na strežniku. Preberi `PROGRESS.md` (sekcija »Arkana«) in `games/arkana/README.md`.
> Ta del doda **dvoboj med prijatelji** z room kodo in **paketni turnir**, kjer vsi začnejo z enakimi možnostmi.

---

## Kaj dodati

### 1. Dvoboj 1v1 online
- Lobby prek `hub.createRoom` / `hub.joinRoom` / `ui.lobby` (koda sobe in `?room=`). Nastavitve v lobbyju (host):
  - **Vrsta decka:** *lastni* (vsak izbere svoj deck iz zbirke), *prednastavljeni* (vsak izbere enega od 6),
    *zrcalni* (oba isti prednastavljeni deck), *peskovnik* (vsak svoj deck iz vseh kart — prijateljski, brez nagrad).
  - Čas za potezo (60 / 90 / 180 s / brez), vitalnost (4000 / 6000), najboljši iz 1 ali 3.
- Poteze so na vrsto → `room.setState(..., { expectedVersion })` in `room.pushMove` (glej `shared/README.md`); brez
  pošiljanja vsakega ticka. Odzivi (zanke, hitri uroki) so prav tako dejanja z oknom za odziv.
- **Ponovna povezava:** osvežitev strani → `joinRoom(hub.roomFromUrl())` → stanje iz `room_state` + premiki; igra se
  nadaljuje. Odhod nasprotnika: odštevanje (npr. 2 min) → zmaga s predajo.
- Animacije nasprotnikovih dejanj enako kot pri botu (isti tok dogodkov iz `applyAction`).
- **Emote** (4–6 vnaprej določenih: »Dobra poteza!«, »Hm …«, »Ups«, »Dober dvoboj«), z izklopom; brez prostega klepeta.

### 2. Skrita informacija: commit-reveal
Strežnika, ki bi delil karte, ni. Za prijatelje zadošča zaupanje + preverjanje po koncu:
- Javno stanje (polje, vitalnost, Pozaba, število kart v roki/decku) je skupno in ga oba izračunata z istim motorjem.
- **Zasebni del** (roka, vrstni red decka) ima vsak sam. Ob začetku vsak pošlje `commit = sha256(seed_i | deck_i)`
  (Web Crypto). Vsak meša svoj deck s svojim `seed_i`. Ko karta postane javna (priklic, urok, razkritje, Pozaba), dejanje
  nosi **razkritje** (id karte + njen indeks v premešanem decku). Nasprotnik ne ve, kaj je v roki, dokler karta ni odigrana.
- Učinki, ki potrebujejo **skupno** naključje (npr. »uniči naključno bitje«, kdo začne), ne smejo uporabiti zasebnih
  `seed_i` (ti se razkrijejo šele po koncu). Skupno seme sestavi iz ločenih javnih prispevkov: vsak najprej pošlje
  `sha256(r_i)`, ko imata oba, razkrijeta `r_A`, `r_B` → `skupno = sha256(r_A | r_B)` (nihče ne more izbrati svojega
  prispevka glede na nasprotnikovega). Rešitev zapiši v README (razdelek »Online in skrita informacija«).
- **Po koncu** oba razkrijeta `seed_i` in deck; drug drugega klient preveri: hash se ujema, vse razkrite karte so bile
  res na razkritih indeksih, deck je veljaven (30–40, izvodi). Neskladje → dvoboj se označi »neveljaven«, brez nagrad,
  opozorilo obema.
- `motor`: ločitev na javno/zasebno stanje mora delati z obstoječim `viewFor`. Če je treba motor razširiti (npr. dejanje
  »vleci« pri nasprotniku ve le, da je vlekel), to naredi čisto in z testi; trening proti botu mora ostati enak.

### 3. Lastništvo decka (strežnik)
- Pri *lastnih* deckih vsak ob začetku pokliče `arkana_lock_deck(p_room, p_deck_hash, p_deck jsonb)`: strežnik preveri, da
  igralec vse karte ima v zbirki, in shrani deck za to sobo (`arkana_match_decks`). Nasprotnik prebere deck šele po koncu
  (`arkana_match_reveal(p_room)` vrne decke, ko sta oba označila konec ali po časovni meji) in ga primerja z razkritim.
- Tako nihče ne more igrati s kartami, ki jih nima, in nihče ne vidi nasprotnikovega decka med igro.

### 4. Nagrade dvoboja
- Zmaga v *lastnem* ali *prednastavljenem* dvoboju: iskre, največ npr. 5 nagrajenih zmag na dan in **največ 2 proti istemu
  nasprotniku na dan** (proti kmetovanju med prijatelji). RPC `arkana_reward('duel', p_room)`: preveri, da je soba
  obstajala z obema igralcema in da obstaja zaklenjen deck (pri lastnih); na časten način, omejeno. Peskovnik: brez nagrad.
- `hub.reportGame({ won, players: 2 })` za oba. Lestvica: **zmage v dvobojih ta teden** (`hub.submitScore`, seed tedna)
  in preprost **rating** (Elo, na časten način, prikaz v profilu igre) — odloči, ali je rating vreden zapletov.
- Dosežki: `arkana:prvi-online`, `arkana:zmaga-online`, `arkana:10-zmag`, `arkana:3-0` (najboljši iz 3 brez poraza).

### 5. Paketni turnir (sealed)
- **Solo:** vstopnina (npr. 300 ✦ ali 1 vstopnica iz nagrad); strežnik odpre **6 svežih paketkov** v ločen bazen
  (`arkana_sealed`, ne v zbirko). Igralec sestavi deck **iz bazena + neomejeno osnovnih kart** (izberi majhen nabor
  navadnih kart »Osnova«, ki je vedno na voljo) z **najmanj 20 kartami** (pravila sealed: `rules` 20 kart, vitalnost 4000).
  Nato 3 dvoboji proti vedno močnejšim botom (konec ob 2 porazih).
- **S prijatelji:** host ustvari sealed sobo (2–8 igralcev), vsak dobi svoj bazen iz strežnika (`arkana_sealed_join(p_room)`),
  enak čas za gradnjo (npr. 10 min, odštevanje), nato **švicarski sistem** ali vsak z vsakim (do 4) / izločanje (5–8),
  manjkajoče zapolnijo boti. Tabela turnirja v lobbyju.
- **Nagrada:** vse karte iz bazena gredo **v zbirko** + iskre glede na zmage (0/1/2/3). Uglasi s simulacijo: vstopnina ≈
  vrednost 3 paketkov, pričakovana vrednost za povprečnega igralca nekoliko pod vstopnino + karte, za 3 zmage jasno nad.
  Rezultat zapiši v README in `tests/arkana-econ-sim.js`.
- Izhod sredi gradnje/turnirja: bazen ostane, turnir se nadaljuje ob vrnitvi (solo) ali se šteje kot poraz (soba).

### 6. Offline
- Z `?offline=1` mora delovati **dvoboj v več zavihkih** s prednastavljenimi, zrcalnimi in peskovnik decki (pravilo repoja);
  *lastni* decki in sealed potrebujejo strežnik (jasno sporočilo, možnost ni ponujena). Commit-reveal teče tudi offline.

## Kenney asseti

- Kenney: ne potrebujemo novih paketov (zvoki iz 72/73). Za emote in odštevanje časa poteze lahko uporabiš neuporabljene
  zvoke iz **Interface Sounds** (zip v `D:/Git/Brainstorm/kenney/`), vpis v `CREDITS.md`.

---

## Fiksni del

**Delaj v enem kosu, do konca.** Ne sprašuj za potrditev vmesnih korakov; vprašaj samo, če si res blokiran. Sproti vodi
`PROGRESS.md` (sekcija »Arkana«).

### Najprej preberi
`CLAUDE.md`, `shared/README.md` (sobe, `setState`, `pushMove`, `getMoves`, `hostChanged`), `PROGRESS.md`,
`games/arkana/README.md`, motor v `games/arkana/engine/`, `supabase/games/arkana.sql`, referenčno igro `games/reakcija/` in
potezno igro z več igralci v repoju (npr. Ladjice).

### Varnost
- Spremembe v `supabase/games/arkana.sql` (idempotentno), migracija prek MCP, `get_advisors`. Poskusi goljufati: zaklep
  decka s kartami, ki jih nimaš; branje nasprotnikovega decka med igro; nagrada brez sobe ali čez mejo; dvojni vstop v
  sealed z istim bazenom; vpis bazena v zbirko pred koncem — vse zavrnjeno.

### Testi
- Commit-reveal: pošten dvoboj se preveri, prirejen vrstni red / zamenjana karta / napačen hash se zazna.
- Sinhronizacija: dva motorja (A in B) iz istih premikov pridejo do enakega javnega stanja; `viewFor` ne pušča zasebnega.
- Sealed: generator bazena (deterministično iz semena v testu), pravila decka 20 kart z Osnovo, švicarski pari/izločanje.

### Obvezna preverjanja (pred commitom)
1. Strežnik `mini-games` (port 8124). Offline (`?offline=1`) v 2 zavihkih: ustvari sobo, pridruži se s kodo in prek `?room=`,
   odigraj dvoboj do konca, osvežitev igralca sredi poteze, odhod igralca, najboljši iz 3, zrcalni deck.
2. Supabase z `?igralec=2`: dvoboj z lastnima deckoma (zaklep, razkritje po koncu, nagrada), sealed solo do konca, sealed
   soba s 3 igralci (en bot).
3. Konzola brez napak; `node tests/run-node.mjs`, `tests.html`, simulaciji uspešni.
4. Telefon (375×812) in namizje: lobby, polje z nasprotnikom, okno za odziv s časovnikom, gradnja sealed decka, tabela
   turnirja. Posnemi, preglej, popravi.
5. Posodobi `PROGRESS.md`, `README.md` igre in **stanje prompta** (vrh → ✅; vrstica in seznam »Kaj lahko poženem zdaj« v
   `prompts/README.md` — odklene se 77, če je 73 ✅; oznaka pri točki 77 v `PREDLOGI-IGER.md`).
6. Pospravi (`preview_stop`, zapri zavihke). **Commit** na `main` v slovenščini. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako poteka commit-reveal (2–3 stavki), simulacijo sealed nagrad, kaj
moram narediti v Supabaseu in kaj ni bilo preverjeno.
