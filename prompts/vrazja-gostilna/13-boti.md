# Vražja gostilna 13 — boti z značajem in težavnost

> **Stanje:** ⬜ pripravljeno 23. 12. 2026.
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/vrazja-gostilna/NACRT.md in v celoti izvedi prompts/vrazja-gostilna/13-boti.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** in dnevnike faz 09–12, nato `engine/bots.js`, `engine/minis.js`, `engine/auto.js`, `engine/lines.js`, `net/protocol.js` in `tools/vrazja-gostilna-sim.mjs`.

## Cilj

Solo igra je zanimiva tudi desetič: izbereš težavnost, gostje pa se med seboj ločijo tudi v mini igrah in ne samo pri predmetih.

## Obseg

### 1. Težavnost
- **Lahka, srednja, težka** za vso mizo, v solo meniju in v lobbyju; izbira se zapomni lokalno, prvič je srednja. Srednja je današnja raven.
- Vpliva na dvoje: spretnost v mini igrah in kakovost odločitev na plošči (manj naključja, bolje oceni ključ, sod in predmete). Bot nikoli ne pozna prihodnjih metov ali vsebine mini igre, tudi če je seme v stanju.
- Bot, ki nadomesti odsotnega človeka, je vedno srednji.

### 2. Značaj v mini igrah
- Zdaj mini igra dobi samo število spretnosti. Dodaj podatek o gostu: spretnost za posamezno igro (vsak ima eno dobro in eno slabo, npr. Berta toči brez napake, Franc pozabi naročilo) in značaj v igrah z odločitvijo:
  hazarder v »Še eno rundo?« ostane dlje in pri »Grabi vrč!« seže višje, previden obratno, zamerljiv v »Cekinu na tarčo« cilja vodilnega.
- Oblika vmesnika naj ostane preprosta: obstoječi `bot(…)` in `step(…)` brez značaja delujeta kot prej.

### 3. Gostje oživijo
- Bot občasno pošlje vzklik (`EMOTES`) ob dogodkih, ki ga zadevajo: ukraden ključ, dobljena mini igra, žepar. Največ en na krog na bota in največ dva na krog za mizo; izbor iz semena, enak na vseh napravah.
- Kratek opis vsakega gosta (dobra in slaba stran v enem stavku) je v izbiri gosta in pravilih. Pri človeku ta opis nima učinka in to je tam jasno napisano.

### 4. Uravnoteženje celote
Zadnja faza sklopa: preveri igro z vsemi 12 mini igrami in obema ploščama.
- Popravljaj samo številke in vedenje botov, pravil ne. Če cilja brez spremembe pravil ni mogoče doseči, zapiši predlog v dnevnik in vprašaj uporabnika.

## Ne spada sem
Učenje botov iz igralcev, boti z govorom, nove nagrade za težavnost (XP ostane, kot je), nove mini igre in plošče.

## Kenney asseti
Ne: ni nove grafike ali zvoka.

## Preverjanje
- **Simulacija z navideznim človekom** (spretnost 0,5, miren), 500 partij pri 4 igralcih; delež njegovih zmag: lahka 35–45 %, srednja 22–28 %, težka 12–18 %. Pri 2 in 8 igralcih izpiši in zapiši.
- Pri isti težavnosti noben gost ne zmaga v manj kot 18 % ali več kot 32 % partij pri 4 (vsi pari sedežev). Tak razpon velja na obeh ploščah.
- Mini igre: »Mačka« in »Sodi« pri srednji težavnosti ostaneta pri 40–60 % za vodilnega.
- Testi: izbor vzklikov (omejitve, enakost na vseh napravah), bot brez značaja, prevzem hosta ohrani težavnost, nadomestni bot je srednji. Povečaj `VERSION`.
- Cela tabela ravnovesja (2, 4, 6, 8 × dve plošči) v dnevnik načrta, skupaj s primerjavo s fazo 08.
- Brskalnik z `?offline=1`: solo na vseh treh težavnostih, soba s TV-jem, 2 človekoma in 2 botoma; konzola brez napak.
- Uporabnika prosi, naj odigra po eno solo partijo na lahki in težki, in vprašaj, ali je razlika prava: spretnost pravih ljudi je v simulaciji samo ocena.
- Na koncu povej, da je sklop 4 končan in da je naslednji korak »napiši sklop 5 (faze 14–17)«.
