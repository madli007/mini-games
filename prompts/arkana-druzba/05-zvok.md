# Arkana za družbo 05 (prompt 103) — Glasba in glasovi

> **Stanje:** ✅ narejeno 21. 12. 2026 (`e94c417`). Glasba je proceduralna (v paketih Kenney so samo kratki jingli); uporabnik je še ni poslušal.
>
> Uporaba: **»Preberi prompts/arkana-druzba/NACRT.md in v celoti izvedi prompts/arkana-druzba/05-zvok.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (O6). Nato zemljevid modulov in samo: `sound.js`, mesta v `ui/board.js`, kjer se
kliče `SND.play` (Grep), `art/dvoboj.js` (`BOTS`: imena in elementi botov), `ui/campaign.js` (`sayBubble`, dialogi).

## Cilj

Dvoboj ima zdaj dobre animacije, a je tih: samo kratki zvoki. Dodaj **glasbeno podlago po elementu mize**, ki se
stopnjuje v napetih trenutkih, **vzklike botov** (besedilo + zvočni znak) in boljši zvočni odziv na pomembne dogodke.
Vse z rezervo: brez datotek igra zveni kot zdaj.

## Obseg

### Glasba (`music.js`)
- Ena podlaga na element (6) + meni + kampanja (zemljevid) + konec (zmaga / poraz). Viri, po vrsti:
  1. **CC0 glasba** (Kenney ali drug CC0 vir, ki ga uporabnik prenese). Na disku je `D:/Git/Brainstorm/kenney/kenney_music-jingles.zip`
     — **najprej preglej vsebino**; to so kratki jingli (dobri za zmago, poraz, žreb, odklep), ne dolge podlage.
  2. Za dolge podlage, če ni CC0 datotek: **proceduralna glasba WebAudio** (zanka 8–16 taktov po elementu: Ogenj hiter
     boben in kvinte, Voda počasni arpeggi, Zemlja globok bordun, Zrak flavta z odmevom, Svetloba zvončki, Senca nizki
     drone), prepoznavna »ljudska« lestvica, nič agresivnega. Čista logika (zaporedja not) v ločenem modulu s testi.
- Stopnjevanje: ko je vitalnost igralca pod 1000 ali je na polju bitje ravni 7+, se podlagi doda plast (tolkala / višja
  oktava); ob koncu dvoboja se glasba umakne jinglu.
- Glasnost: ločeni drsniki **Glasba** in **Zvoki** (lokalni nastavitvi, `shared/storage.js`), glasba privzeto **izklopljena na
  telefonu** in vklopljena na namizju / TV-ju (O6). Glasba se začne šele po prvem dotiku (pravila brskalnikov), se ustavi,
  ko je zavihek skrit, in ne troši procesorja, ko je izklopljena.

### Vzkliki botov in nasprotnikov v kampanji
- Za vsakega bota iz `BOTS` (8) in šefe kampanje: 3–5 kratkih vrstic za dogodke (začetek, velik priklic, uničenje
  njegovega bitja, zmaga, poraz), npr. Kurent: »Zvonci zvonijo, zima beži!«. Prikaz kot oblaček ob njegovi strani
  (ponovna uporaba `sayBubble`), največ 1 na 8 s, izklopljivo skupaj z emote.
- Zvočni znak namesto posnetega glasu: kratek sintetiziran »glas« (višina in barva po botu, kot mrmranje v pravljičnih
  igrah). Neobvezno: `speechSynthesis` z `sl-SI`, samo če naprava ima slovenski glas, privzeto izklopljeno (nastavitev
  »Bot govori na glas«).
- Vrstice so podatki v `art/dvoboj.js` ali `bot/vzkliki.js`; test, da ima vsak bot vrstice za vse dogodke.

### Zvočni odziv dogodkov
- Preglej, kateri dogodki iz `b4b85ac` še nimajo zvoka (vleka, velik priklic, karta v Pozabo, Straža, omama, odziv), in
  jim dodaj zvok iz obstoječih datotek ali sinteze. Velik priklic: nizek udarec + »zbor« (sinteza).

## Ne spada sem
- Glasba za druge igre (le, če se `music.js` naravno premakne v `shared/`, kar odloči ta seja in zapiše v dnevnik).
- Posneti glasovi ljudi, AI glasovi (Codex ne dela zvoka).

## Kenney asseti
- **Music Jingles** (`kenney_music-jingles.zip`, že na disku): jingli za zmago, poraz, odklep, žreb — neobvezno, rezerva je sinteza.
- **Interface Sounds** in **Impact Sounds** (oba že na disku): manjkajoči odzivni zvoki (Straža, omama, odziv) — neobvezno.
- Dolge glasbene podlage: Kenney jih v prenesenih paketih nima; brez CC0 datotek ostane proceduralna glasba.
- V repo le uporabljene datoteke (OGG, kratke), vir v `CREDITS.md`, zipov ne.

## Preverjanje
- Testi: zaporedja not so deterministična in v lestvici, stopnjevanje se vklopi ob pogojih, vsak bot ima vrstice.
- Brskalnik: glasba se začne po dotiku, se ustavi v skritem zavihku, drsnika delujeta in se zapomnita, telefon privzeto
  brez glasbe; dolg dvoboj (10 min) brez rasti pomnilnika (WebAudio vozlišča se sproščajo); konzola brez napak.
