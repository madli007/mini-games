# Optikova hiša 09 — sobi 11 in 12: Observatorij in soba, ki je ni na načrtu

> **Stanje:** ✅ izvedeno 22. 12. 2026, commit `a9aa4b2`. Odstopanja in meritve: dnevnik v [`NACRT.md`](NACRT.md). ⚠️ Ta datoteka vsebuje **rešitve ugank in oba konca**. Kdor želi sobi igrati brez predznanja, naj je ne bere.
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/optikova-hisa/NACRT.md in v celoti izvedi prompts/optikova-hisa/09-observatorij-zadnja-soba.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** in dnevnik faz 06–08.

## Cilj

Kampanja je igralna od začetka do konca, solo in v družbi, z **dvema koncema**. Tretji (skriti) konec pride s peto lečo v fazi 10; zanj pusti prostor, igralcu pa ga še ne obljubi.

## 1. Soba 11: Observatorij (`observatorij`, 1974)

Kupola, teleskop, vrtljiva zvezdna karta, svetlobna miza. `pairs`: UV + preteklost.

| Uganka | Odprta | Leče | Ključavnica | Da |
|---|---|---|---|---|
| `karta` | od začetka | rentgen + UV + toplota | `wheels`: `sizes: [12, 24]` (288) | odpre kupolo |
| `zarek` | od začetka | UV + rentgen | `wheels`: 7 × 3 (2.187) | okular |
| `ozvezdje` | po obeh | UV + preteklost (**par**) + toplota | `order`: 5 od 9 (15.120) | izhod |

- **`karta`:** kupola je zaprta, rentgen pa skoznjo pokaže vzorec zvezd. UV na karti poveže zvezde v dvanajst ozvezdij; prvi obroč nastaviš na to, ki je zdaj nad kupolo. Drugi obroč (ura) pove toplota: zadnja topla oznaka na kamnitem robu.
  Brez rentgena ali UV 12, brez toplote 24 možnosti.
- **`zarek` (samo tu):** svetlobna miza 6 × 6 s sedmimi zrcali. Vsako zrcalo ima tri lege: `/`, `\` in **zloženo** (žarek gre naravnost). Žarek vstopi na znani strani; UV pokaže, kateri sprejemnik na robu je pravi, rentgen svinčene plošče v mizi, ki žarek ustavijo.
  Pravilo na listku: **zrcalo, ki ga žarek ne zadene, mora biti zloženo.** Brez tega pravila rešitev ni ena sama; ključavnica z le dvema legama se je v izračunu izkazala za neuporabno (nobene dobre postavitve).
  - `vary`: naključno postavi zrcala, izberi rešitev z vsaj štirimi uporabljenimi, nato s ploščami zapri druge poti do istega sprejemnika. Izračun (200 semen): približno 35 poskusov in 6 ms na seme, brez UV 7–13, brez rentgena 2–4 možnosti, 1–2 plošči.
    Rezultat za isto seme shrani v pomnilnik, ker testi `vary` kličejo večkrat.
  - Pot žarka je živa in vidna z očesom; žarek, ki izgine v ploščo, je dovoljen namig, ker pokaže le eno ploščo naenkrat. Na telefonu je polje vsaj 48 px.
- **`ozvezdje`:** skozi teleskop je devet zvezd. Črte ozvezdja so na pol: UV pokaže prvo polovico, rumena (premaknjene v prihodnosti) drugo; zloženi leči pokažeta pet zvezd. Toplota pokaže njihovo temperaturo s številom žarkov: pritisni od najhladnejše do najbolj vroče.
  Da je modra zvezda toplejša od rdeče, ni treba vedeti; listek pove, da šteje število žarkov. Brez toplote 120 možnosti.
- **Zgodba:** v prihodnosti ob teleskopu stoji Vidov stol, še topel. Ozvezdje ima obliko tlorisa hiše.

## 2. Soba 12: Soba, ki je ni na načrtu (`soba12`, velika)

Zunaj časa: polovica sobe je leto 1974, polovica danes, meja teče po sredini. Na sredini je **maketa hiše**, taka, kot jo igralec vrti od 1. sobe. Leča ima spet ime »Preteklost«. `pairs`: vsi štirje sosednji pari iz `okvir`.

| Uganka | Odprta | Leče | Ključavnica | Da |
|---|---|---|---|---|
| `maketa` | od začetka | rentgen + preteklost | `place`: 6 na 6 (720) | ključ okvirja |
| `dlan` | od začetka | toplota + UV | `order`: 5 od 5 (120) | odpre ploščo |
| `okvir` | po obeh | vse štiri, **štirje pari** | `wheels`: 4 × 6 (1.296) | izbira |

- **`maketa`:** šest sob iz hiše (vsaka prepoznavna po enem predmetu, ki ga igralec pozna) postavi v šest praznih mest makete. Rentgen pokaže cevi in žice, ki se morajo na mejah sob nadaljevati; preteklost, kje so bila vrata. Vsaka leča zase naj pusti vsaj 2 možnosti, skupaj natanko eno; `vary` semena,
  ki temu ne ustrezajo, zavrne. Izmeri delež zavrnjenih.
- **`dlan`:** plošča z odtisom dlani. Toplota pokaže dva odtisa z različno ohlajenimi prsti, UV pa, kateri ima zanke (igralčev, glej 6. sobo). Pritisni prste v vrstnem redu ohlajanja igralčevega odtisa. Brez UV 2, brez toplote 120 možnosti.
- **`okvir` (samo tu):** prazen okvir za peto lečo. Štiri kolesca, za vsako en par leč (toplota + UV, UV + rentgen, rentgen + preteklost, preteklost + toplota); vsaka leča pokaže polovico znaka, par cel znak. Vsaka leča zase dopušča vsaj 2 od šestih znakov.
  V družbi si pari podajajo delo od kolesca do kolesca.

## 3. Izbira in konca

- Vid sedi v polovici, ki je še topla. Ne govori; na mizi so rdeče steklo, listek in vrata na vsaki strani.
- `exit.choice: [{ id: 'prekini', … }, { id: 'nadaljuj', … }]`; dejanje je `{ t: 'exit', choice }`, v stanju ostane `end`. Brez veljavne izbire motor vrne dogodek `choose`, soba se ne konča. `restoreState`, reševalnik (vzame prvo izbiro) in test to upoštevajo; sobe brez izbire delujejo kot doslej.
  - **Nadaljuj krog:** rdeče steklo ostane na pultu trgovine. Prizor: vrata 1. sobe z zunanje strani, zvonec, topel odtis na kljuki.
  - **Prekini krog:** steklo vzameš s seboj. Prizor: trgovina danes, odprta, sončna, brez sledi; Vid zapira pult.
- Noben konec ni »slab« in ne odvzame zvezdic. Rešen konec se zapiše v `ends` (`cloud.js` ga že pozna); na začetnem zaslonu se ob 12. sobi pokaže znak za vsak videni konec. Izbiro lahko igralec ponovi brez ponovnega reševanja: »Zadnja izbira« odpre sobo tik pred koncem.
- **V družbi** morajo vsi prisotni izbrati **isto**; kdo je izbral kaj, je vidno, izbiro lahko vsak spremeni. Kdor manjka več kot 20 s, ne šteje. Vsem prisotnim se zapiše isti konec. To je dogovor v `net/protocol.js` (kot menjava leč), motor dobi šele skupno dejanje.
- Prizora do 25 s, preskočljiva. Nato kratek seznam: čas kampanje, namigi, zvezdice (iz `napredek`).

## Ne spada sem
Drobci, peta leča in skriti konec (10), premešane in dnevna soba (11), dosežki in nagrade (12), AI grafika.

## Kenney asseti
Kupola, zrcala in maketa: Impact Sounds in Interface Sounds; melodija za vsak konec: Music Jingles (zipi so že v `D:/Git/Brainstorm/kenney/`). 3D modeli: ne (glej 06).

## Preverjanje
- Testi: obe sobi z 200 semeni, `zarek` posebej (sled žarka, pravilo o zloženih zrcalih, natanko ena rešitev), izbira konca, obnova stanja tik pred izbiro. Celoten test igre do 12 s; če je `zarek` predolg, semena zmanjšaj **samo** zanj in to zapiši.
- Navidezno omrežje: skupna izbira z 2–4 igralci, eden se premisli, eden odide, host odide med izbiro.
- **Cela kampanja 1–12 na praznem profilu** (sme jo reševati bot prek igre, sobi 11 in 12 pa samo iz zaslonskih slik; dotik 375×812, miška 1280×800), oba konca, nadaljevanje na drugi napravi.
- Sobi 11 in 12 v družbi s 3 igralci do konca. Sličice in pomnilnik v 12. sobi; »Manj gibanja«; konzola brez napak.
- Uporabniku daj povezavo brez opisa ugank in koncev. Predlagaj, naj vsaj poglavje 2 nekdo odigra, preden se napiše sklop 4.
