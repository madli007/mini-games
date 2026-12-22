# Optikova hiša 10 — peta leča: osem drobcev in skriti konec

> **Stanje:** ✅ izvedeno 22. 12. 2026, commit `COMMIT10`. Odstopanja in meritve: dnevnik v [`NACRT.md`](NACRT.md). ⚠️ Ta datoteka vsebuje **mesta drobcev in skriti konec**. Kdor želi igrati brez predznanja, naj je ne bere.
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/optikova-hisa/NACRT.md in v celoti izvedi prompts/optikova-hisa/10-peta-leca.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** in dnevnik faz 06–09 (prostor za drobce), nato v `games/optikova-hisa/README.md` »Izbira konca« in »Kako dodaš sobo«.

## Cilj

Kdor je videl katerikoli konec, se lahko vrne v sobe 1–8, v vsaki najde drobec stekla, iz osmih sestavi peto lečo in z njo odpre tretji konec. Vse gre solo (O11). Podatki sob 1–8, njihova različica `v` in rezultati ostanejo nespremenjeni.

## 1. Obisk rešene sobe

- **Kdaj:** soba je rešena in `progress.ends` ni prazen. Na začetnem zaslonu je nad prerezom hiše kartica **»Prazen okvir«**: »V okvirju v zadnji sobi še vedno manjka steklo. Drobci so ostali po hiši.«, 0–8 in za vsako sobo Vidov stavek
  (spodaj) z gumbom »Obišči«. Pred prvim koncem kartice ni. **Tretjega konca nikjer ne obljubi.**
- **Kaj:** soba stoji tik pred izhodom, vse uganke so rešene, igralec ima **vsa štiri stekla in dvojno držalo**, tudi tam, kjer jih prvič še ni imel. V motorju za to ni treba spreminjati ničesar: `beforeExit({ ...room, lenses: [...LENSES], pairs: vseh šest }, room.seed)`
  deluje za vseh osem sob (preverjeno). Izpeljano sobo dobi tudi prikaz.
- Obisk je kot »Zadnja izbira« (`lastChoice` v `game.js`): nič se ne shrani v `soba`, zvezdice, čas in druga soba v teku ostanejo. Spremenljivko `replay` zamenjaj z načinom (`'igra' | 'izbira' | 'obisk'`), da se pogoji ne razlezejo.
- Izhod v obisku je »Nazaj v hišo«, brez prizora in okna konca. Čas in zvezdice se ne kažejo. V skupni igri obiska ni.
- **Preglej sobe 1–3 skozi stekla, ki jih tam še nihče ni videl** (Trgovina: rentgen in preteklost; Delavnica: preteklost; pari povsod). Vsak predmet mora imeti smiselno podobo; popravi, kar manjka, ne da bi se spremenili pogledi, ki jih vidi običajna igra.

## 2. Drobci

Vsak drobec je **majhna uganka v enem koraku, ne iskanje pike** (O4): Vidov stavek pove mesto, dve stekli skupaj pa, katera od enakih stvari je prava. Dotik prave drobec pobere, napačna reče »Tu ni ničesar.«; po treh napačnih je premor 5 s kot pri ključavnicah.

| Soba | Vidov stavek | Mesto | Izbira | Stekli | Pravilo | Brez enega ostane |
|---|---|---|---|---|---|---|
| Trgovina | »Tega okvirja nisem nikoli prodal.« | vitrina z očali (stena S) | 9 okvirjev | rentgen + preteklost | leta 1974 je na vitrini kartonček z znakom; rentgen pokaže znak, vtisnjen v kovino vsakega okvirja | 9 / 9 |
| Delavnica | »Nekdo mi je premešal kozarce.« | polica s šaro (S) | 8 kozarcev | preteklost + toplota | trije kozarci danes ne stojijo na mestu iz leta 1974; trije so topli; samo eden je oboje | 3 / 3 |
| Otroška soba | »Od lune do zaklada ni daleč.« | nebo nad posteljo (W) | 20 zvezd, 5 × 4 | UV + preteklost | leta 1974 je bila na enem mestu luna; UV pokaže otroški napis, npr. »3 desno, 2 dol« | 20 / 4 |
| Jedilnica | »Vsega je za šest. Skoraj.« | vitrina s posodo (E) | 19 kosov na 3 policah | rentgen + UV | vratca so zastrta: rentgen pokaže, na kateri polici jih je sedem; UV na vsaki polici en kos brez monograma | 3 / 7 |
| Temnica | »Ena od njih laže.« | nad vrvjo (E), 2,0 × 0,5 m | 6 fotografij | UV + preteklost | preteklost pokaže sliko, UV njen negativ; pri eni se ne ujemata | 6 / 6 |
| Kurilnica | »Toplo je tudi tam, kjer ni razloga.« | nad klopjo (S), 1,5 × 1,2 m | 12 plošč, 4 × 3 | toplota + rentgen | pet plošč je toplih; za štirimi teče cev, za eno ne | 5 / 5 |
| Vinska klet | »Najstarejšega nisem nikoli spil.« | desni del stene E | 12 steklenic, 4 × 3 | UV + rentgen | UV pokaže letnik, rentgen, katere so še polne; najstarejša polna (dve starejši sta prazni) | 6 / 12 |
| Arhiv | »Ostane tisto, česar ne prečrta nobeno steklo.« | desni del stene S | 16 predalčkov, 4 × 4 | vsa štiri | vsako steklo prečrta svojih 3–4; eden ostane | 4–5 |

- Zadnji stolpec je najmanj možnosti brez vsake od leč v stolpcu »Stekli«, po istem vrstnem redu (izračun, 200 semen). Vedno je pravilna natanko ena.
- **`rooms/shards.js`** (čista logika): `{ id, line, spot, n, uses, data(seme), clues: [{ lenses, ok(i, data) }], hints }`, eno stalno seme na drobec. Pravilna je izbira, ki ustreza vsem namigom, kot v motorju. Na uganko so trije namigi (kam, kako, rešitev), brez vpliva na zvezdice.
- **`view/shards.js`** doda stvari in mesto v že zgrajeno sobo **samo v obisku**; kar je tam za okras (škatle na polici, zvezde na steni), se v obisku umakne. Datotek `view/rooms/` se dotakni le, kjer mora okras postati odstranljiv. Vsaka stvar je na 375 px vsaj 44 px.
- Zaprti drobec se skozi nobeno steklo ne vidi in se ne sveti: razlika je samo v podatkih iz tabele.
- Pobran drobec se takoj zapiše v `progress.shards` (id sobe; `cloud.js` polje že pozna, združitev je unija). Ob ponovnem obisku je mesto prazno.
- Osmi drobec: kratek prizor (do 6 s, preskočljiv), v katerem se kosi zložijo v lečo; na kartici nato piše »Peta leča je cela. Okvir čaka.« in gumb odpre »Zadnjo izbiro«.

## 3. Peta leča v 12. sobi

- Novo dejanje motorja `{ t: 'glass' }`: dovoljeno v sobi, ki ima izbiro s pogojem (`needs: 'glass'`), ko je `okvir` rešen; v stanju nastavi `glass: true`, dogodek `glass`. Staro shranjeno stanje brez polja velja kot `false` (različice sobe zato **ne** povečaj). `restoreState` polje danes zavrže, dopolni ga.
- Gumb »Vstavi peto lečo« je na mestu `okvir`, vidi ga samo, kdor ima vseh osem drobcev. `choiceOf` (motor, gumbi v `view/play.js`, glasovanje v `net/protocol.js`) mora izbiro s pogojem brez leče zavrniti, kot da je ni.
- **V družbi** jo vstavi katerikoli prisotni, ki jo ima; tretja izbira se nato pokaže vsem in vsem prisotnim se zapiše isti konec. Drobci se ne delijo. Tako deluje tudi, kadar je host TV.
- Peta leča **ni peti pogled za igranje**: slika v okvirju kaže 12. sobo skozi vsa štiri stekla hkrati (štirje izrisi v majhno sliko, osvežitev največ 10-krat na sekundo). Drugod je ni.
- Predelaj besedilo izhoda tako, da pred vstavitvijo ni videti, da kaj manjka.

## 4. Skriti konec

- `{ id: 'odpri', label: 'Daj peto lečo Vidu', icon: '🗝️', name: 'Vrata, ki jih ni na načrtu', needs: 'glass' }`.
- **Pomen:** drugi dve izbiri odločita, kaj bo s krogom; ta odpre sobo, ki je krog ni imel. Vid je skozi razbito lečo videl samo ponavljanje, skozi celo vidi izhod.
- **Prizor** (do 25 s, preskočljiv, tudi »Manj gibanja«; `endings` v `view/rooms/soba12.js`): Vid prvič vstane in vzame lečo. Prazna stena za okvirjem ima v njej vrata. Skoznje se vidi ulica pred trgovino, zjutraj. Oba stopita ven, zvonec. Zadnji pogled skozi toploto:
  dva para toplih stopinj, ki vodita **stran** od vrat (doslej so sledi vedno vodile v hišo).
- Besedilo konca do 25 besed, brez razlage. Nova melodija iz Music Jingles. Znak na začetnem zaslonu kot pri drugih koncih; povzetek kampanje dobi vrstico »Drobci 8 od 8«, a šele, ko je kateri pobran.
- Dosedanja konca ostaneta enakovredna: skriti konec ne odvzame ničesar in ni označen kot »pravi«.

## Ne spada sem
Premešane sobe in dnevna soba (11), dosežki, nagrade in AI grafika (12), obisk v družbi, drobci v 3. poglavju, nova ključavnica.

## Kenney asseti
Glass in Impact Sounds za drobce, Music Jingles za konec: uporabi, kar je že v `D:/Git/Brainstorm/kenney/` (Impact Sounds, Interface Sounds, Music Jingles). Nov zip ni potreben. 3D modeli: ne (glej 06).

## Preverjanje
- Testi: vseh osem drobcev z 200 semeni (natanko ena izbira, vsako steklo nujno), obisk vsake od osmih sob, `glass` (brez rešenega okvirja, v drugi sobi, dvakrat), izbira `odpri` brez leče zavrnjena v motorju in v protokolu, staro stanje 12. sobe se obnovi. Celoten test igre do 13 s.
- Navidezno omrežje: lečo vstavi drugi igralec, host odide po vstavitvi, vsi izberejo `odpri`.
- Sobe 1–8 v običajni igri: primerjava pogledov pred spremembo in po njej kot v fazi 08 (razlika v mejah šuma).
- V brskalniku: profil z rešeno kampanjo → osem drobcev → konec, samo iz posnetkov; polovica z dotikom (375×812), polovica z miško (1280×800). Osvežitev med obiskom, soba v teku ostane, drobci na drugi napravi. Dva igralca do skritega konca.
- Obisk brez rasti pomnilnika, konzola brez napak. Poženi `node tools/module-map.mjs optikova-hisa`; README igre dobi »Obisk in drobci«.
- Uporabniku daj povezavo brez opisa mest in konca. Opomb ne čakaj: naslednja je faza 11.
