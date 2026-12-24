# Aluminijada 05 — sobe: vsak na svoji napravi

> **Stanje:** ✅ izvedeno 24. 12. 2026 (commit `c171cef`).
>
> Uporaba: v novi seji (delovna mapa je koren repoja) napiši
> **»Preberi prompts/aluminijada/NACRT.md in v celoti izvedi prompts/aluminijada/05-sobe.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Mreža«, »Vnos in posnetek poteze«, dnevnik), zemljevid modulov v `games/aluminijada/README.md`, v
`shared/README.md` »Sobe in realtime« in kot vzorec `games/vrazja-gostilna/net/` (`protocol.js`: mandat in prevzem; `clock.js`: ura v skritem zavihku in slabo
omrežje; `update.js`: stara različica). Od obstoječe igre se spremeni predvsem `play/tekma.js`.

## Cilj

2–10 ljudi igra isto tekmo vsak na svoji napravi, prazna mesta vodijo boti. Tekma preživi odhod igralca na potezi, odhod hosta in osvežitev strani,
na vseh napravah pa je teren enak do zadnje celice.

## Obseg

### 1. Najprej: tekma brez vezi na eno napravo (brez spremembe igre)
- `Tekma` zdaj sama vzorči vnos, vodi bote, predaja napravo in riše. Loči **vir vnosa** od zanke: `človek tukaj`, `bot`, `omrežje`. Igra na eni napravi in
  proti botom mora delovati natanko kot prej; zlati odtis ostane enak.
- `engine/version.js` z `VERSION`. Nosi jo vsako sporočilo, ki začne ali nadaljuje tekmo. Naprava z drugo različico ne igra in ne more prevzeti; pokaže
  »Igra je bila posodobljena«. Vsaka naslednja faza, ki spremeni motor, orožja, karte ali sporočila, številko poveča.

### 2. Protokol (`net/protokol.js`, čista logika; čas in omrežje dobi od zunaj)

| Sporočilo | Kdo | Vsebina |
|---|---|---|
| `zacetek` | host | `{ v, gid, mandat, cfg, sedezi }`; vsaka naprava sama kliče `createGame` |
| `vnos` | vodja poteze | `{ gid, poteza, epoha, od, m, c }`: koraki od `od` naprej v zapisu iz `zapis.js`, ~10× na sekundo |
| `izid` | vodja poteze | `{ gid, poteza, epoha, n, odtis }` ob koncu poteze: število korakov in `hashGame` |
| `prevzem` | host | `{ gid, mandat, poteza, epoha, zapis, vodi }`: potrjeni začetek poteze in kdo jo nadaljuje |
| `daj` / `posnetek` | kdor ima vrzel / host | stanje na začetku poteze in dosedanji zapis te poteze |
| `utrip` | host | `{ v, gid, mandat, poteza, epoha, korakov }` vsaki 2 s |

- **Meja poteze** je dogodek `poteza` v motorju. Vodja pošilja vnose do naslednjega takega dogodka, tudi med umikom, obračunom in dogodkom, da je
  število korakov povsod enako. Naslednji vodja začne, ko njegova naprava odigra celo prejšnjo potezo.
- **Vrzeli:** vsak paket ponovi še zadnjih nekaj korakov, zato ena izguba ne zahteva ponovnega pošiljanja. Večja vrzel → `daj`.
- **Predvajanje** ostalih teče ~300 ms za vodjo; ko paketov zmanjka, svet mirno počaka, ko jih je preveč, teče do 1,25× hitreje, pri zaostanku nad 3 s pa preskoči brez
  učinkov. Kratek zamrznjen kader ob zadetku je samo prikaz in ne sme ustvariti zaostanka.
- **Prevzem poteze:** če 5 s ni vnosa ali vodja odide, host poveča epoho in razglasi `prevzem` s tistim, kar je sam prejel. Kdor je odigral več, se vrne na posnetek z začetka
  poteze in jo odigra znova do potrjenega koraka. Če strel še ni oddan, nadaljuje bot; če je, se poteza izteče s praznimi vnosi. Pozni paketi stare epohe ne veljajo.
- **Prenos hosta:** nov host poveča `mandat` in nadaljuje iz svojega stanja; višji mandat vedno velja, tudi če se dva hkrati štejeta za hosta.
- **Odtis:** ob razliki naprava zahteva posnetek in zapiše opozorilo v konzolo s potezo in obema odtisoma. Tiho popravljanje bi skrilo napako v motorju.
- **Preverjanje:** `vnos` velja samo od naprave, ki ima trenutni sedež ali prevzem. Ukaze očisti ena sama funkcija (kot celo število 0–1023, moč 0–100, znano orožje, končne
  koordinate); uporabi jo tudi vodja pri sebi, da vsi odigrajo isto.
- **Pogostost:** `meri` pride zdaj do 60× na sekundo. V sobi ga vodja zapiše največ 20× na sekundo; `ogenj` kot in moč nosi sam, zato je strel enako natančen.

### 3. Sedeži, lobby in strani
- Igralce šteje `room.seatPlayers()`. Host ob začetku zaklene sedeže: `{ uid | null, ime, obrat, stran, bot }`; ime je vzdevek.
- Host v `settingsForm` izbere postavitev, število mest, težavnost botov in pravila tekme (uporabi `play/nastavitve.js`, ne novega obrazca).
- **Vsak igralec sam izbere obrat in stran.** Soba nima podatkov igralca, zato izbira potuje hostu (`izbira`), host jo potrdi in razpošlje celoten razpored; pri sporu velja prva.
  Nov host in nov igralec dobita zadnji razpored. Kdor ne izbere, dobi prosto mesto; host lahko strani premeša.
- **Odsotni:** kdor odide ali ga 20 s ni, dobi na sedež bota Kovinar; po vrnitvi sedež prevzame z naslednjo svojo potezo. Prisotnemu, ki nič ne naredi, se poteza izteče.
- Soba ima `settings.watch: true`, da se lahko kdo vrne ali gleda.

### 4. Potek v sobi
- Brez kartice za predajo. »Na vrsti si« z zvokom in vibriranjem; ostali vidijo, kdo igra in čez koliko potez so na vrsti.
- **Bote računa samo host** in pošilja njihov zapis kot vodja, tudi v skritem zavihku. Pospešitev in preskok ponudi samo, če je v tekmi en sam človek.
- Gumb **»Končaj umik«** (ukaz `konec` motor že pozna), da čakanje ni daljše, kot mora biti; velja tudi na eni napravi.
- Premor ustavi samo pogled in zvok na tej napravi, tekme ne. Meni v premoru: zvok, kakovost, zapusti tekmo.
- Štirje hitri vzkliki (največ 1 na 3 s), dokler čakaš.
- Podelitev vidijo vsi; »Še ena tekma« v isti sobi, vrstni red se izžreba znova.

## Ne spada sem
Naključna ozemlja (06), TV, krmilnik in oznake za soigralce (07), nagrade, dosežki in javna objava (08). Igra ostane `"soon"`.

## Kenney asseti
Kenney: ne, za »na vrsti si« uporabi obstoječe zvoke.

## Preverjanje
- **Testi z navideznim omrežjem** (brez brskalnika, umetna ura): 3 naprave, zakasnitev 50–400 ms, 10 % izgube, podvojena in zamenjana sporočila. 30 tekem, v katerih na naključnem koraku
  odide vodja, host ali oba; vse preostale naprave končajo z istim odtisom. Poseben test za odhod **med letom izstrelka**.
- Testi: osvežitev sredi poteze, dva hosta hkrati, paket stare epohe, paket tujega igralca, pokvarjen ukaz (`NaN`, neznano orožje), druga različica.
- Dolge teste razdeli in dodaj v `SLOW` v `tests/run-node.mjs`.
- Velikost: celo stanje je po meritvi 4,7 kB pri 2 in 13,5 kB pri 10 ekipah, zato posnetek po kosih ni potreben. Izmeri sporočila na sekundo in bajte vodje; cilj do 12 sporočil in 3 kB na sekundo.
- `?offline=1` v 3 zavihkih (`?igralec=2`, `3`): vstop s kodo in prek `?room=`, 2 proti 1 z botom do podelitve, odhod vodje sredi poteze, odhod hosta sredi leta, osvežitev, vrnitev po 30 s, druga tekma.
- Odtis med brskalniki: ista tekma v Chromu in Firefoxu, če je na voljo; na telefonu preveri uporabnik. Kar ni bilo preizkušeno (pravi telefon, Safari, prava Supabase), zapiši v dnevnik.
- Igra na eni napravi in proti botom po preureditvi: tekma do konca. 812×375, 375×812 in namizje, konzola brez napak.
