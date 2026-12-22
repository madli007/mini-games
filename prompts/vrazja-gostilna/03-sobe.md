# Vražja gostilna 03 — sobe: vsak na svoji napravi

> **Stanje:** ✅ narejeno 22. 12. 2026, commit `8e9e99f`.
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/vrazja-gostilna/NACRT.md in v celoti izvedi prompts/vrazja-gostilna/03-sobe.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Mreža«), zemljevid modulov v `games/vrazja-gostilna/README.md`, »Sobe in realtime« v
`shared/README.md` ter kot vzorec `games/reakcija/game.js` (`hostChanged`) in `wireNet` v `games/rusilec/game.js`.

## Cilj

2–8 ljudi igra ploščo vsak na svoji napravi, prazna mesta vodijo boti. Partija preživi odhod hosta, osvežitev strani in odsotnega
igralca. Mini igre so v tej fazi še začasne (spodaj).

## Obseg

### 1. Protokol (`net/protocol.js`, čista logika s testi)
- **Host je edini, ki kliče `act`.** Drugi pošljejo namero, host jo preveri z `legal()` in pošlje rezultat.

| Sporočilo | Kdo | Vsebina |
|---|---|---|
| `akcija` | igralec na potezi | `{ gid, seq, a }`; `seq` = zadnje znano stanje, zastarele host zavrže |
| `korak` | host | `{ gid, seq, state, events, roster }`; celotno stanje ob vsaki akciji (izmeri velikost, cilj ≤ 4 kB) |
| `daj` | kdor se vrne ali opazi vrzel v `seq` | host odgovori s `korak` brez dogodkov |
| `utrip` | host | `{ gid, seq }` vsaki 2 s, da se izgubljen `korak` opazi |

- Sprejmi samo sporočila od `room.hostId` in z večjim `seq`. Zamenjan host nadaljuje iz zadnjega `korak`; igralec na potezi po
  `hostChanged` ponovno pošlje nepotrjeno akcijo. Dvakrat poslana akcija se izvede enkrat.
- Seme je v stanju, zato bi ga kdo lahko prebral in poznal prihodnje mete. To sprejmemo (igra na časten način); zapiši v README.

### 2. Sedeži
- Roster se zaklene ob začetku iz **`room.seatPlayers()`** (nikoli iz vseh prisotnih), nato se doda izbrano število botov. Sedež ima
  `{ uid | null, name, bot }`.
- Igralec, ki odide ali je odsoten več kot 20 s, dobi na sedež bota; ko se vrne, sedež spet prevzame. Njegove cekine in ključe obdrži.
- Kdor je prisoten, a ne igra: po 20 s na potezi host izbere namesto njega (met brez doplačila, sicer izbira bota). Odštevanje zadnjih
  8 s vidijo vsi.

### 3. Tempo
- Vsaka naprava dogodke predvaja sama. Host bota in naslednjo potezo sproži po trajanju iz `tempo.js`, ne po lastni animaciji; kdor
  zaostane za več kot dva koraka, preskoči na zadnje stanje.
- Host mora teči tudi v skritem zavihku (vzorec `setInterval` v Rušilcu), ne samo z `requestAnimationFrame`.
- Kdor ni na potezi, naj ima kaj početi: na telefonu pogled na ploščo, razdalje do ključa in hitri vzkliki (4 emoji, največ 1 na 3 s).

### 4. Lobby in začasne mini igre
- `ui.lobby` z `minPlayers: 1`, `settingsForm`: skupno mest 2–8 (prazna dobijo boti), dolžina partije (kratka / običajna). Ob koncu
  »Še ena runda« v isti sobi.
- Mini igra v sobi: **vsak jo odigra zase** proti botom, host zbere točke (rok 60 s, manjkajoči 0). Pladenj je tako začasno ločen za
  vsakega; pravo skupno igro naredi faza 04. Koda naj bo majhna in označena, ker bo zamenjana.

## Ne spada sem
Skupne mini igre in prenos hosta sredi njih (04), TV in krmilnik (05), nagrade huba (08), javne lestvice.

## Kenney asseti
Kenney: ne, faza ne doda grafike ali zvoka.

## Preverjanje
- Testi protokola brez brskalnika z navideznim omrežjem: zakasnitev, izguba in podvojitev sporočil; 100 partij, kjer host odide na
  naključnem koraku, se konča z enakim stanjem na vseh napravah.
- `?offline=1` v 3 zavihkih (`?igralec=2`, `3`): koda in `?room=`, partija do konca; odhod hosta na razcepu, pri stavi in med izbiro
  zadnjega; osvežitev igralca na potezi; vrnitev po 30 s.
- Enkrat na pravem Supabase z dvema profiloma. Če to ni mogoče, zapiši v »Ni preverjeno«.
- Telefon 375×812 in namizje, konzola brez napak.
