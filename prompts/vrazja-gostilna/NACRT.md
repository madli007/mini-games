# Vražja gostilna — načrt serije

> **Stanje:** načrt napisan 22. 12. 2026, narejeno **10/17**. Igra: `games/vrazja-gostilna/` (solo z boti, sobe, TV in telefoni, v živo); prototip (faza 01): `prototypes/vrazja-gostilna/`.
> **Odločitvi A in B: nadaljuj** (22. 12. 2026). Sklop 2 (faze 02–05) je narejen, sklop 3 (06–08) je narejen, igra je **objavljena**. Prompti za sklop 4 (09–13) so napisani, 09 je narejen, **na vrsti je 10**.
>
> Izvor: N25 v [`PREDLOGI-VELIKE-IGRE.md`](../../PREDLOGI-VELIKE-IGRE.md) (uporabnikova ideja). Kjer se razlikujeta, velja ta načrt.
> Pravila za serije: [`prompts/README.md`](../README.md), »Velike serije«. Pravila repoja: [`CLAUDE.md`](../../CLAUDE.md).

## Igra v treh stavkih

Vrag je zaklenil gostilno; kdor do konca večera zbere največ ključev, gre domov, ostali pomivajo posodo. Gostje mečejo kocko po
plošči na gostilniški mizi, po vsakem krogu odigrajo kratko mini igro, zadnji v njej pa spremeni ploščo. Vrag vsak krog doda novo
pravilo, ponuja sumljive stave in vse skupaj zbadljivo komentira.

- **id / mapa:** `vrazja-gostilna` → `games/vrazja-gostilna/` (prototip: `prototypes/vrazja-gostilna/`)
- **Igralci:** 2–8 (TV in telefoni ali vsak na svoji napravi), prazna mesta vodijo boti; tudi 1 z boti
- **Partija:** 7 krogov (pri 7 in 8 igralcih 6), približno 13 minut s 4 igralci, 17 z 8 (ocena iz `tempo.js`, če so vsi ljudje)

## Sprejete odločitve

| # | Odločitev | Kdo | Zakaj |
|---|---|---|---|
| O1 | Najprej prototip z enim človekom in tremi boti, brez sob | uporabnik | preveri glavni krog, preden gradimo mrežo |
| O2 | **2D plošča**; o 3D se odloči po prototipu | načrt | hitrejša, čitljiva na telefonu |
| O3 | **Vrag je glavna posebnost:** pravila, stave, komentarji | načrt | loči igro od običajne namizne igre z mini igrami |
| O4 | Moč spremeniti ploščo dobi **zadnji v mini igri** | izvorna ideja | lovi zaostanek in zaplete načrte vodilnih |
| O5 | Objava s **6 mini igrami**, ostale po objavi | načrt | igra ne čaka na vsebino |
| O6 | Boti so v igri od začetka, ne šele v zadnjih fazah | načrt | igro se da preizkusiti brez družbe |
| O7 | Mreža takoj po prototipu (sklop 2) | načrt | prenos hosta sredi mini igre je največje tveganje |
| O8 | Pravila so čist stroj stanj `act(s, akcija) → { state, events }`, naključje iz semena | načrt | host računa, ostali predvajajo dogodke; testi in simulacija |

## Pravila (veljajo v `games/vrazja-gostilna/`)

- **Krog:** vsi po vrsti mečejo → mini igra → nagrade (pri 4: 8/5/3/1 cekinov, tabela `PRIZES` za 2–8) → zadnji spremeni ploščo → vrag določi pravilo. Boljši v
  mini igri v naslednjem krogu meče prej. Začetek z 8 cekini.
- **Ključ:** 10 cekinov, kupi se samodejno ob prihodu ali mimogrede; nato se preseli na eno od treh polj, ki so najdlje od najbližjega igralca.
- **Druga kocka:** pred metom lahko plačaš 5 cekinov za še eno kocko.
- **Plošča:** 20 polj, zunanji krog, bližnjica z mostom (tri lege), klet z ločenim razcepom. Polja: +3, −3, `?` stava, ⚔ dvoboj
  (kocki, 5 cekinov), 🍺 naslednji met +3, ⌂ pult (+3 vsakič mimo).
- **Moč zadnjega** (razen po zadnjem krogu): most v drugo lego / sod zapre eno pot na razcepu do konca naslednjega kroga / ključ na
  eno od dveh ponujenih polj. Izenačenje na zadnjem mestu dobi revnejši.
- **Gostilničar pri pultu:** kdor pride na ⌂ ali gre mimo, lahko kupi en predmet od treh (vsak krog drugi, za vse enaki). Največ 2 predmeta; igra ga ne ustavi, če
  si ne more privoščiti nobenega. Pred metom uporabi največ enega. Nabita kocka 6, mokra krpa 4, zamenjava vrčkov 8, rezervni sod 5, žeparska rokavica 6, česen 4 (deluje sam).
- **Vragove stave** (ponudi tri od šestih, vedno lahko zavrneš): dvojno ali nič (±5), stava nase (plačaš 3, zmaga v mini igri +10), posojilo (+8 zdaj, −12 na koncu; kdor
  ne more plačati, izgubi ključ), napoved (plačaš 3, zmaga izbranega +8; ne pri dveh), zastavljalnica (ključ za 13 cekinov), slepi stol (menjava z naključnim).
- **Vragova pravila** (12, od 2. kroga, brez ponavljanja): dvojna kocka, rikverc, prekleta šestica, razprodaja, žeparji, zamenjava
  stolov, dvojne nagrade, gneča, davek na bogastvo, obrnjena gostilna, kratke noge, ključ beži.
- **Konec:** obračun dolgov, nato vrag podeli dva ključa: *Kralj mize* (največ dobljenih mini iger) in *Zlati podplat* (najdaljša pot); ob
  izenačenju ga dobi revnejši. Zmaga največ ključev, nato cekini.

**Mini igre v prototipu:** *Na zdravje!* (refleks z lažnimi vzkliki), *Toči do črte* (drži in spusti), *S pladnja!* (vrčki se
izrivajo s krčečega se pladnja). Pokrivajo refleks, občutek in izrivanje v realnem času.

**Dodane v fazi 06:** *Grabi vrč!* (blef: vrč dobi samo, kdor ga je edini izbral), *Potegni klop!* (ekipi, ritem; od 4 igralcev), *Mačka v kleti*
(vodilni sam proti vsem; od 3). Člani strani dobijo povprečje nagrad zasedenih mest, zaokroženo navzdol; moč zadnjega dobi najrevnejši poraženec.

## Arhitektura

- `rules/` (v pravi igri `engine/`): `board.js` graf, `game.js` stroj stanj, `bots.js`, logika mini iger. Brez DOM in ure.
- `mini/`: vsaka mini igra izvozi `{ title, how, show, run(ctx) → točke }`; okvir skrbi za razlago, odštevanje in vrstni red.
- `view/`: plošča v SVG, vrag, zvok. Prikaz samo predvaja dogodke in pravil ne računa.
- **Mreža:** samo host kliče `act`; drugi pošljejo namero, host po vsaki akciji pošlje vsem celotno stanje in dogodke z zaporedno številko.
  Zato lahko vsak prevzame partijo ob `hostChanged`. Omejitev je 20 sporočil na sekundo na napravo. Mini igre v dveh vrstah: *vzporedna*
  (isti seed, vsak meri na svoji napravi in pošlje rezultat, zakasnitev ne šteje) in *skupna* (host simulira, telefoni pošiljajo poteze).
  Če host odide sredi vzporedne, se nadaljuje, sredi skupne pa se ta enkrat ponovi. Podrobno v fazah 03 in 04.
- **TV:** plošča in skupne mini igre na TV-ju, telefon je upravljalnik. Vloga iz `hub.device` / `hub.tvView()`, sedeži iz
  `room.seatPlayers()`. Gost (`hub.guest`) v sobo ne more kot igralec; to je pravilo huba.

## Faze

Podroben prompt obstaja samo za napisani sklop. Ostale vrstice so smer in se popravijo po vsakem sklopu.

| # | Faza | Cilj | Predpogoj | Na koncu mora delovati | Stanje | Commit |
|---|---|---|---|---|---|---|
| **Sklop 1: prototip** | | | | | | |
| 01 | [prototip](01-prototip.md) | cela partija z boti v `prototypes/vrazja-gostilna/` | — | 6 krogov, 3 mini igre, telefon in namizje, testi pravil | ✅ | `0c76ec1` |
| | **Odločitev A** | nadaljuj / popravi / opusti; 2D ali 3D plošča | 01 | | ✅ nadaljuj | |
| **Sklop 2: igra v družbi** | | | | | | |
| 02 | [motor in plošča](02-motor.md) | pravila na novo v `games/vrazja-gostilna/engine/` za 2–8 igralcev, prava grafika plošče | A = nadaljuj | solo partija v novi mapi, `"soon"` | ✅ | `dffabc2` |
| 03 | [sobe](03-sobe.md) | lobby, 2–8 igralcev vsak na svoji napravi, boti na praznih mestih, prenos hosta na plošči | 02 | partija v 3 zavihkih, odhod hosta | ✅ | `8e9e99f` |
| 04 | [mini igre v živo](04-mini-v-zivo.md) | okvir za vzporedne in skupne mini igre, vse tri v živo, prenos hosta sredi mini igre | 03 | odhod hosta v vsaki mini igri | ✅ | `8bd6d04` |
| 05 | [TV in telefon](05-tv.md) | plošča na TV-ju, telefon kot upravljalnik | 04 | TV in 3 telefoni | ✅ | `9ef1971` |
| | **Odločitev B** | preizkus s prijatelji: tempo, čakanje, število krogov | 05 | | ✅ nadaljuj | |
| **Sklop 3: objava** | | | | | | |
| 06 | [mini igre 4–6](06-mini-igre.md) | Grabi vrč (blef), Potegni klop (ekipi), Mačka v kleti (eden proti vsem) | B | 6 mini iger | ✅ | `71a9079` |
| 07 | [gostilničar in vrag](07-gostilnicar.md) | trgovina s predmeti, več pravil in stav, več zbadljivk | 06 | 6 predmetov, 12 pravil, 6 stav | ✅ | `7f1bef6` |
| 08 | [grafika in **objava**](08-objava.md) | AI grafika z rezervo, zvok, hub (kovanci, XP, dosežki, naslovna slika) | 07 | pogoj objave (spodaj) | ✅ | `c7d6cc7` |
| **Sklop 4: širitev** | | | | | | |
| 09 | [mini igre 7–9](09-mini-igre.md) | različica igre v sobi; Naročilo (spomin), Kdo je še notri (štetje), Cekin na tarčo (ciljanje) | 08 | 9 mini iger, pri dveh igralcih 7 | ✅ | `1248d5b` |
| 10 | [mini igre 10–12](10-mini-igre.md) | Še eno rundo (tveganje), Zamašek v gol (ekipi), Kotaljenje sodov (eden proti vsem); raznolik izbor | 09 | 12 mini iger, v partiji brez ponavljanja | ✅ | `COMMIT10` |
| 11 | [druga plošča: Klet](11-klet.md) | plošča kot podatek; osmica, po kateri hodi vrag in polni mošnjo | 08 (najbolje po 10) | izbira plošče, Gostilna nespremenjena | ⬜ | |
| 12 | [gostje](12-gostje.md) | izbira gosta, portreti, vrčki in kocke v trgovini | 08 (najbolje po 11) | 8 gostov, 12 predmetov | ⬜ | |
| 13 | [boti z značajem](13-boti.md) | tri težavnosti, značaj v mini igrah, ravnovesje celote | 10, 11 (gostje iz 12, če so) | ravnovesje s simulacijo | ⬜ | |
| **Sklop 5: dokončanje** | | | | | | |
| 14 | mini igre 13–16 | štiri nove | 10 | 16 mini iger | ⬜ | |
| 15 | tretja plošča: Podstrešje | nova oblika in mehanika | 11 | tri plošče | ⬜ | |
| 16 | hitra igra in turnir | samo mini igre, lestvica večera | 14 | oba načina | ⬜ | |
| 17 | zaključek | ravnovesje, zvok, dostopnost, pravi telefoni | 16 | brez napak in zastojev | ⬜ | |

**Objava (faza 08):** cela partija 2–8 igralcev od začetka do konca, 6 mini iger, TV in telefoni, prenos hosta, solo z boti in
offline, konzola brez napak, uporabnik potrdi. Do takrat `"soon"` in brez oddajanja v hub.

## Po objavi (velja za faze 09–17)

- **Igra je v živo.** Vsak push jo takoj spremeni vsem, zato mora biti `main` po vsaki fazi igralen. Push samo na uporabnikovo željo; nedokončano fazo pusti brez commita ali na veji.
- **Različica:** naprave v isti sobi imajo lahko različno staro kodo. Od faze 09 je v nastavitvah sobe in v `koraku` `VERSION`; poveča jo vsaka faza, ki doda mini igro, ploščo ali polje v stanju. Različni napravi ne igrata skupaj.
- **Napredek igralcev ostane:** ključev statistike v `game_saves` in ključev dosežkov ne preimenuj. Dosežek naj z novo vsebino ne postane težji.
- **Prava baza** (vrstice v `shop_items`, preizkus s profili) samo po dovoljenju uporabnika. Testne račune nato izbriši po id-ju in preveri, da ni ostankov.
- Faze 09–13 posegajo v iste datoteke (`engine/game.js`, `engine/minis.js`, `net/`), zato tečejo **ena za drugo**, ne vzporedno. Priporočen vrstni red je po številkah.

## Odločitev po prototipu

**Vprašanje:** ali je krog *kocka → polje → mini igra → sprememba plošče* zabaven?

| Odločitev | Kdaj |
|---|---|
| **Nadaljuj** | po koncu sam začneš še eno partijo in se spomniš trenutka, ko je sprememba plošče ali vrag obrnil igro |
| **Popravi** (največ 2 kroga) | zamisel je zabavna, motijo pa tempo, čakanje na bote, premalo odločitev ali posamezna mini igra |
| **Opusti** | plošča je samo čakanje med mini igrami |

Ob odločitvi povej tudi: katera mini igra je najboljša in katera najslabša, ali je 6 krogov prav in ali plošča ostane 2D.
**Odločitev in razlog:** **nadaljuj** (uporabnik, 22. 12. 2026). O najboljši in najslabši mini igri, številu krogov in 2D/3D ni povedal nič, zato
plošča ostane 2D (O2), število krogov pa določi simulacija v fazi 02.

**Odločitev B (po fazi 05, preizkus s prijatelji):** Ali je čakanje na druge predolgo in pri koliko igralcih? Katera mini igra je najboljša in
katera najslabša? Ali kdo namenoma izgublja zaradi moči zadnjega? Ali bi igrali še eno?
**Odločitev:** **nadaljuj** (uporabnik, 22. 12. 2026), brez odgovorov na ta vprašanja. Število krogov, roki in moč zadnjega zato ostanejo, kot so;
odgovore, če pridejo, upošteva naslednja faza.

## Tveganja

| Tveganje | Preveri v fazi |
|---|---|
| Čakanje, ko mečejo drugi (pri 8 igralcih je lahko predolgo) | 01 z boti, 03 in B z ljudmi; rezerva: hkratno metanje |
| Sreča prevlada nad odločitvami | 01 (simulacija), B |
| Odhod hosta sredi mini igre, zakasnitev v skupni mini igri | 04 |
| Poraz v mini igri se splača (moč zadnjega) | 01, B; nagrada za 1. mesto mora biti vredna več |
| Količina mini iger | objava s 6, okvir iz faze 04 |

## Dnevnik sprememb

- **01 (22. 12. 2026):** v prvi simulaciji so se cekini nabirali brez pomena (povprečno 32 na koncu), zato je dodana **plačljiva druga
  kocka** (5 cekinov): ključev na partijo 4,5 → 6,0, cekinov na koncu 21. Pladenj se je končal v 11 s, zato manjši sunek in več trenja (19 s).
- **01, simulacija 500 partij z boti:** zmagovalec 2,5 ključa, razlika ≤ 1 v 86 %, izenačeno po ključih 40 %, brez ključa vsaj eden v 42 %,
  zmage 22/33/20/26 %. Menjav vodstva je malo (0,6 na partijo): v fazi 02 preveri 7–8 krogov ali končne nagrade.
- **01:** boti kot zadnji največkrat prestavijo ključ, mostu pa redko. Če je pri ljudeh enako, naj bo most močnejši.
- **01:** posamezna partija s človekom še ni bila izmerjena; 10 minut je ocena.

- **02, izbira po simulaciji (4 igralci, 300–500 partij):** brez končnih nagrad je pri 6 krogih 0,40 menjave vodstva in 44 % izenačenj; z obema
  nagradama 0,68 in 32 %. Izbrano: **7 krogov, obe nagradi**, začetek z 8 cekini (prej 5), ključ na 2 ponujeni polji (prej 3; delež ključa 53 → 45 %).
  8 krogov da 1,01 menjave, a pri 8 igralcih preseže 18 minut.
- **02, končno stanje (500 partij):** pri 4 igralcih izenačenih po ključih 29 % (cilj ≤ 30), ključ je 45 % sprememb plošče (cilj ≤ 50), pri enakih botih
  nima noben sedež več kot 28 % zmag (cilj ≤ 32). **Malo pod ciljem:** menjav vodstva 0,90 (cilj 1,0; pri enakih botih 0,98) in razlika ≤ 1 v 68 % (cilj 70;
  pri enakih botih 70). Pri 6 in 8 igralcih je menjav 1,26 in 1,52. Trajanje, če so vsi ljudje: 2 → 8,5, 4 → 11,2, 6 → 14,1, 8 → 17,0 min.
- **02:** poraz se ne splača: pri 4 igralcih zmaga vedno prvi v mini igri v 83 % partij, vedno zadnji v 1 %. Tveganje za B je zdaj obratno: mini
  igre morda odločijo preveč.
- **02:** pri 2 igralcih je razlika pogosto velika (razlika ≤ 1 v 40 % partij). Cekinov na koncu ostane 23–29; porabila jih bo trgovina (07).
- **02:** človek je lahko na katerem koli sedežu (`?sedez=`), značaj bota je v stanju, stanje ima največ 1,6 kB pri 8 igralcih (cilj faze 03 je 4 kB).

- **03, mandat:** samo naraščajoč `seq` ne zadošča: host, ki izgubi povezavo in se vrne, še misli, da vodi. Zato ima vsak prevzem višji `term`, ki vedno velja;
  naprave sprejemajo od nosilca najvišjega mandata, `room.hostId` pa samo sproži prevzem. Faza 04 naj mini igre veže na isti mandat.
- **03, meritve:** največji `korak` 3,2 kB (8 sedežev, 4 ljudje s kozmetiko; cilj 4), v povprečju manj kot 1 sporočilo na sekundo na vso sobo. 100 partij z 8 % izgube, 10 %
  podvojitev in do 350 ms zakasnitve, kjer host odide, se konča z enakim stanjem. Na pravem Supabase je prevzem po zaprtju zavihka trajal 6,7 s.
- **03:** kratka partija ima 4 kroge. Kdor zapusti sobo z ✕, dobi bota takoj in se v to partijo ne more vrniti (soba ga ne sprejme več); osvežitev in prekinitev sta v redu.
- **03, za B:** 20 s na potezo in 60 s za mini igro sta oceni; preveri z ljudmi.

- **04, en sodnik za vse:** `net/mini.js` vodi mini igro v solo igri in v sobi, posamezna igra opiše le logiko (`engine/minis.js`) in prikaz. Nova mini igra omrežja ne spreminja.
- **04, napoved je potrebna:** brez nje bi se lasten vrček pri 120 ms v eno smer premaknil šele po ~340 ms (pot tja in nazaj + interpolacija). Zato je napovedan, drugi so interpolirani.
- **04, prednost hosta (4 enako dobri igralci, 400 iger, napaka ±2 %, pošteno 25 %):** ping 80 ms: 27 % brez izravnave, 22 % s pol pinga; 150 ms: 28 % in 28 %. Prednost je v mejah šuma; pol pinga ostane.
- **04, meritve:** host pladnja 16,5 sporočila na sekundo (vrh v testu 18), igralec do 5, posnetek do 291 B. Prevzem po zaprtju zavihka 5 s, nato ponovitev.
- **04:** kdor čaka na točenje, ima po odštevanju 8 s (prej 12). Med čakanjem na prevzem pladenj 5 s stoji. Za B: ali ponovitev pladnja koga moti?

- **05, zamik na TV-ju** (poteg → premik, navidezno omrežje, ping 20 / 80 ms): TV vodi 33 / 59 ms, vodi telefon 136 / 200 ms. Zato TV kot host kaže simulacijo brez zamika interpolacije;
  če je ocena nad 200 ms, je pladenj samodejno tudi na telefonu. Na pravem omrežju še ni izmerjeno. Najbolje je, da sobo ustvari TV.
- **05, črke:** izbire zadnjega imajo enolične črke A–H, ker TV ne ve, ali igralec gleda most, sod ali ključ. Nova vrsta spremembe plošče (07, 11) mora ostati pri največ 8 možnostih.
- **05, stikalo:** navaden profil je lahko TV s stikalom v lobbyju, brez menjave vloge; gumb huba (`tvDevice`) bi ustvarjalca vrgel iz sobe in s tem predal hosta.
- **05, za B:** po zmagi se TV vrne v lobby po 40 s ali s klikom, novo rundo začne host. Če je host TV, mora nekdo klikniti na njem; preveri, ali to moti.

- **06, strani:** `s.sides` izračuna motor (`engine/sides.js`), sodnik jih samo nosi. Povprečje nagrad je zaokroženo **navzdol**, zato ekipna igra nikoli ne prinese več
  cekinov od navadne. Zmaga množice nad enim ne šteje za Kralja mize. Skupna igra ni več vezana na pladenj: like, pripravljenost in dogodke opiše vnos v `LOGIC`.
- **06, Grabi vrč pri dveh:** po osnovnem pravilu najvišji vrč nikoli ne izgubi. Zato pri dveh velja še: kdor izbere **točno enega manj**, izpije oba. Najboljša stalna izbira
  zmaga pri 2, 3, 4, 6 in 8 igralcih v 58, 39, 28, 20 in 14 % (pošteno 50, 33, 25, 17, 13), torej je prednost majhna, a pri 2 in 3 ni nič.
- **06, Mačka v kleti (250 iger z boti):** mačka zmaga pri 3, 4, 6 in 8 igralcih v 51, 48, 49 in 52 % (cilj 40–60), mediana 15–19 s. Prvi poskus je trajal 4,5 s, zato so liki manjši in
  počasnejši, luknji sta dve, ujeti sir pa se vrne. Posnetek največ 278 B, 16,5 sporočila na sekundo. Z ljudmi je razmerje lahko drugačno: nastavitve so v `LEVELS`.
- **06, simulacija (500 partij; v oklepaju faza 02):** menjav vodstva pri 4, 6, 8: 0,95 (0,90), 1,23 (1,26), 1,49 (1,52); pri 6 in 8 za 0,03 manj, kar je v mejah šuma. Izenačenih po ključih
  25, 35, 38 %. Trajanje, če so vsi ljudje: 4 → 11,6, 6 → 14,5, 8 → **17,5 min** (cilj ≤ 18), zato za trgovino v 07 ostane pol minute.
- **06:** poraz se še vedno ne splača: vedno prvi zmaga pri 2, 4 in 8 igralcih v 86, 81 in 67 % partij, vedno zadnji v 13, 2 in 1 %.
- **06:** odgovorov na vprašanja odločitve B (tempo, čakanje) uporabnik še ni sporočil, zato časi niso spremenjeni.

- **07, simulacija (500 partij; v oklepaju prej):** pri 4 igralcih cekinov na koncu 16,3 (23,9; cilj ≤ 18 ✓), izenačenih po ključih 29 % (25; cilj ≤ 30 ✓), **menjav vodstva 0,87 (0,95; cilj ≥ 1,0 ni dosežen)**.
  Vzrok: cekini gredo za predmete, zato je ključev na partijo manj (9,3 → 7,8). Spreminjanje cen, pravil in botov ga premakne le med 0,81 in 0,90, zato so cene ostale iz prompta. Pri 2, 6 in 8 je menjav 0,52, 1,13 in 1,10.
  Če bo z ljudmi premalo preobratov, je naslednji poskus cenejši ključ ali 8. krog pri 4, ne cene predmetov.
- **07, predmeti pri 4 (delež nakupov; cilj 5–40 %):** kocka 19, krpa 20, menjava 22, sod 7, rokavica 17, česen 14 %; pri vseh velikostih 7–26 %. Kupci zmagajo v 24–34 % (pošteno 25), porabljenih je 94–100 %, česen se sproži v 20 %.
  Izjema: pri dveh se porabi le 65 % zamenjav. Stave zavrnejo v 45 %, zastavljalnico vzamejo v ~1 %.
- **07, 6 krogov za 7–8 igralcev:** s 7 krogi bi partija z 8 ljudmi trajala 19,5 min, s 6 traja 16,7 (cilj ≤ 18). Pri 4 traja 12,8 min.
- **07:** poraz se še vedno ne splača: vedno prvi zmaga pri 2, 4 in 8 v 92, 87 in 84 %, vedno zadnji v 6, 1 in 0 %.
- **07, odločitve:** napovedi pri dveh ni, ker bi se splačalo izgubiti mini igro. V ekipah lahko napoved nasprotnika še malo nagradi poraz; za zdaj je to sprejeto. Česen ustavi tudi pravilo Žeparji,
  vragovih menjav (stoli, slepi stol) pa ne. Zbadljivke (127) izbere motor iz semena in jih nosi v dogodku, zato so na vseh napravah enake.
- **07, telefon:** pas gostov z ikonami predmetov je pri 8 igralcih razširil zaslon čez rob, izbire pa so segle pod njega. Pravilo je zdaj v svoji vrstici, plošča se umakne izbiram.
- **07, za 08:** največji `korak` 3,0 kB. Preizkus z ljudmi, pravim telefonom in pravo Supabase še manjka.

- **08, slike:** 14 slik (vrag 5, predmeti 6, ozadja 3; 586 KB) in naslovna; brez njih igra ostane pri SVG in emoji. Ozadja so zatemnjena v CSS, da sta plošča in besedilo berljiva.
- **08, nagrade:** kratka partija da polovico XP, partija z manj kot 4 krogi nič. Oznaka oddane partije je v `localStorage` po uporabniku (načrt je predvidel `sessionStorage`), ker mora preživeti tudi zaprtje zavihka.
  Polja `tops`, `buys` in `loan` so v stanju partije, zato dosežke pravilno izračuna tudi igralec, ki se je vrnil po osvežitvi.
- **08, dosežki:** predlagani »trije ključi v enem krogu« se v 750 partijah z boti ni zgodil niti enkrat, zato je dosežek »dva ključa v enem krogu« (1,7–2,5 %). Skrita: Drobni tisk (0,1–0,4 %) in Dolžnik (1,4–6,6 %).
- **08, podelitev:** najboljših trenutkov pri dveh igralcih ni v ~10 % partij (pri 4 in 8 v 0–5 %); vrstni red je takrat na sredini.
- **08, preizkus v brskalniku (offline):** solo 2, 4 in 8 (telefon pokončno in ležeče, namizje), soba s TV-jem in dvema telefonoma do konca, osvežitev telefona, zaprt TV kot host, igra brez slik. Vsaka naprava nagrado odda enkrat; v sobi se je en zapis zaradi omejitve spodaj izgubil.
  Brskalnik zavihek v ozadju po ~5 minutah zamrzne: sedež prevzame bot, ob vrnitvi ga igralec takoj dobi nazaj.
- **08, prava Supabase (dva profila in TV):** soba s TV-jem do konca, TV kot host odšel sredi partije in se vrnil kot zaslon, telefona končala hkrati; vsak ima natanko en zapis partije, XP, kovancev, dosežkov in statistike (tudi po osvežitvi), TV nobenega. Preizkusni računi so izbrisani.
- **08, znana omejitev huba (ne te igre):** če v offline načinu dva zavihka istega brskalnika končata v isti milisekundi, lahko lokalni adapter en zapis nagrade izgubi (branje in pisanje brez ključavnice). Supabase tega nima.

- **Priprava sklopa 4 (23. 12. 2026):** pregled kode pred pisanjem je pokazal štiri stvari, ki jih načrt ni predvidel. (1) Sporočila v sobi ne nosijo različice igre; po objavi je to tveganje, odpravi ga 09.
  (2) Pri dveh igralcih so dovoljene samo 4 mini igre za 7 krogov, zato so vse tri iz 09 primerne za dva. (3) Dosežek `vse-mini` bi se z vsako novo mini igro oddaljil; v 09 postane »šest različnih«.
  (4) Plošča je vpisana v pet modulov, zato je prvi del 11 preureditev z dokazom, da se Gostilna ni spremenila. Izbira gosta uporabi `equipped`, ker soba nima lastnih podatkov igralca.
- **Priprava sklopa 4, odločitve:** nova mehanika Kleti je vrag, ki lovi najbogatejšega, ker je vrag glavna posebnost igre (O3) in ker menjav vodstva pri 4 še vedno manjka (0,87; cilj 1,0). Gostje in kozmetika so samo videz.
  Sklop ima pet faz namesto priporočenih 3–4, ker so 11–13 že pregledane v kodi; če faza 09 ali 10 kaj spremeni, najprej popravi naslednji prompt.
- **Izhodišče za sklop 4 (300 partij z boti, 2 / 4 / 8 igralcev):** menjav vodstva 0,53 / 0,91 / 1,10, izenačenih po ključih 16 / 28 / 40 %, trajanje, če so vsi ljudje, 9,7 / 12,8 / 16,6 min.

- **09, različica:** `VERSION` = 9. Naprave s kodo izpred te faze preverjanja ne poznajo in tega ni mogoče popraviti za nazaj: če v sobo pride tak zavihek, ga nova koda prezre, on pa se lahko obnaša po starem, dokler se ne osveži.
- **09, mini igre (bot 0,8 proti 0,2):** Naročilo 84 %, Kdo je še notri 85 %, Cekin 72 % zmag. Trajanje 25–31, 26–29 in 20 s. Posnetek Cekina je največ 254 B, napaka napovedi največ 0,018 polmera mize.
- **09, ravnovesje (300 partij z boti, 2 / 4 / 6 / 8 igralcev):** menjav vodstva prej 0,53 / 0,91 / 1,12 / 1,10, zdaj 0,55 / 0,85 / 1,08 / 1,14 (pri 4 s 1500 partijami 0,85 in 0,84, torej enako). Izenačenih po ključih 18 / 30 / 35 / 37 %,
  trajanje, če so vsi ljudje, 9,7 / 12,8 / 16,2 / 16,8 min. Poraz se še vedno ne splača (`--moc`: vedno prvi 92 / 89 / 82 %, vedno zadnji 6 / 1 / 0 % pri 2 / 4 / 8).
- **09, velikost:** ob prevzemu sredi Naročila pri 8 igralcih ima `korak` 4,3 kB (navadno pod 4).
- **09, preizkus v brskalniku (offline, navidezni igralci):** vsaka nova igra solo na 375×812, 812×375 in 1280×720; soba treh, host zaprt sredi igre in osvežen igralec; TV z dvema telefonoma (tudi »S pladnja!«); napačna različica in vrnitev v sobo. Ni preverjeno: ljudje, pravi telefon in TV, prava Supabase.
- **09, omejitvi huba (ne te igre):** pri hkratnem vstopu dveh zavihkov (offline) lokalni adapter včasih izgubi članstvo enega, ki se po osvežitvi ne more vrniti v začeto igro. Če se partija konča, preden novi host sobo prevzame v bazi, `setStatus` samo opozori in soba v bazi ostane »playing«.

- **10, izbor (`engine/izbor.js`):** čista funkcija semena, mize, krogov in prejšnjega izbora (`prev`, zapisan v stanju). Druga partija iste sobe dobi pri 4+ igralcih in 6 krogih samo igre, ki jih v prvi ni bilo; pri 3 vsaj 4, pri 2 vsaj 2 nove. Solo si izbor zapomni na napravi.
- **10, Še eno rundo?:** če je večina znakov pravih, zmaguje »odidi ob prvem znaku« (65 % proti enemu botu). Zdaj je pravih približno polovica prizorov, lažni so pogostejši. Najboljši stalen čas (2,5 s) zmaga pri 2, 4 in 8 v 50, 20 in 11 % (pošteno 50, 25, 13).
- **10, Zamašek v gol:** prvi boti so se postavljali za zamašek tako počasi, da je bilo slepo zaletavanje boljše in spretnost ni štela. Zdaj boljša ekipa (0,8 proti 0,2) zmaga v 59–80 %. Manjša ekipa suva močneje (`HELP`): pri 5 in 7 igralcih zmaga v 47 in 51 %, leva stran v 51–52 %. Posnetek 233 B (zvok trka je omejen na enega na 0,15 s, prej 344 B).
  Prednost hosta (100 iger, ±5 odstotnih točk, pošteno 50 %): ping 80 / 150 ms z izravnavo 0,5: 55 in 48 %, brez nje 57 in 65 %.
- **10, Kotaljenje sodov:** sodar zmaga pri 3–8 igralcih v 49–57 % (300 iger), mediana 22–25 s. Po prvem zadetku ima le še 20 s, zato prvi izpadli ne čaka dlje. Posnetek 254 B.
- **10, simulacija (200 partij; 2 / 4 / 6 / 8, v oklepaju pred fazo):** menjav vodstva 0,59 / 0,83 / 1,13 / 1,08 (0,55 / 0,85 / 1,08 / 1,14), izenačenih po ključih 19 / 30 / 37 / 35 %, trajanje, če so vsi ljudje, 9,8 / 12,9 / 16,4 / 16,8 min. Vedno prvi zmaga pri 2 / 4 / 8 v 93 / 91 / 80 %, vedno zadnji v 7 / 1 / 0 %.
- **10, dosežka:** »Stalni gost« (dvanajst različnih mini iger; število ostane 12) in »Zadnji hip« (v eni igri trikrat oditi v zadnji sekundi; bot ga doseže v ~5 %). `VERSION` = 10.
- **10, preizkus v brskalniku (offline, skriptni igralci):** vsaka nova igra solo na 375×812, 812×375 in 1280×720; soba štirih in TV s štirimi telefoni, host zaprt sredi vsake igre, enak izid na vseh; druga partija v isti sobi dobi drug izbor. Ni preverjeno: ljudje, pravi telefon in TV, prava Supabase.

- **Priprava sklopa 3 (22. 12. 2026):** `net/mini.js` je za skupne igre še vezan na pladenj (`mugs`, `fall`), to odpravi 06. Zbadljivke izbira vsaka naprava sama, zato se
  TV in telefon razlikujeta; to odpravi 07. Trajanje pri 8 igralcih je že 17 min, zato trgovina ustavi le tistega, ki lahko kaj kupi. Pri eden proti vsem je sam
  vodilni, nagrade ekip pa so povprečje zasedenih mest, da ekipne igre ne prinesejo več cekinov.
- **Priprava sklopa 2 (22. 12. 2026):** načrt je za fazo 05 predvideval gosta brez računa, a hub gostu ne dovoli v sobo kot igralcu; popravljeno.
  Prototip ima človeka trdo vpisanega kot igralca 0 in nagrade za 4 igralce; oboje odpravi faza 02. Vzkliki v »Na zdravje!« bodo pri TV-ju
  samo na telefonu, ker bi zakasnitev TV-ja dajala napačen znak (05).
