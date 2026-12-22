# Optikova hiša 11 — premešane sobe in dnevna soba na podstrešju

> **Stanje:** ✅ izvedeno 22. 12. 2026, commit `COMMIT11`. Odstopanja in meritve: dnevnik v [`NACRT.md`](NACRT.md). ⚠️ Ta datoteka vsebuje **pravila ugank dnevnih sob** (rešitve so vsak dan druge). Kdor želi igrati brez predznanja, naj je ne bere.
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/optikova-hisa/NACRT.md in v celoti izvedi prompts/optikova-hisa/11-premesane-dnevna.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Ponovno igranje«), dnevnik faze 10 in v `games/optikova-hisa/README.md` »Kako dodaš sobo«.

## Cilj

Razlog za vrnitev po kampanji in vsak dan: vsaka soba kampanje z novimi šiframi, sam ali s prijateljem, ter pet minut dolga dnevna soba, za vse enaka. Generatorja sob ni (O2).

## 1. Premešane sobe

- **Podatki že delujejo:** `vary` vseh 12 sob je izračunan na 2.000 semenih na sobo; vsa so različna, najdaljši izračun je bil 6 ms, od 100 preverjenih ni bilo nerešljivega. Uganke se ne spreminjajo.
- **Berljivost ni preverjena:** semena kampanje so bila pregledana na posnetkih, naključna niso. S skripto odpri vsako sobo s 6 naključnimi semeni in poglej vsa mesta z namigi (375×812). Kjer podatki slabo izpadejo (prekrivanje, preveč podobni znaki, očitno urejen vrstni red), dodaj sobi neobvezno
  `fair(data)`; izbira semena poskusi naslednje, dokler ni izpolnjena. **`vary` in semena kampanje ostanejo, kot so**, da shranjene igre veljajo naprej. Izmeri delež zavrnjenih.
- **Kje:** po katerem koli koncu je pri vsaki rešeni sobi na začetnem zaslonu izbira »Znova« (iste šifre) ali »Premešaj« (nove). Naslov `?seme=` in preizkusni sobi delujeta kot doslej.
- **Rezultat se ne meša s kampanjo.** Danes `solved()` v `game.js` zapiše zvezdice za katerokoli seme. Odslej v `rooms` šteje samo stalno seme sobe; drugo gre v novo polje `mixed: { [soba]: { n, ms, stars } }` v `napredek` (`checkProgress` neznana polja zavrže, zato ga dopolni; združitev: največ, najmanj, največ).
  To velja tudi za skupno igro in za `?seme=`.
- **V družbi:** v lobbyju potrditveno polje »Premešaj šifre«, kadar ima host videni konec. `settings.seme` že obstaja. Tako lahko igra s prijateljem, ki sobe še ne pozna, tudi tisti, ki jo pozna. Napiši to pod polje.
- Premešana 9. soba ima podatke 1. sobe z istim semenom, ki ga igralec ni videl: preveri, da nobeno besedilo ne trdi drugače. Premešana 12. soba ima izbiro konca kot običajno.

## 2. Dnevna soba: podstrešje

Podstrešje je na prerezu hiše že narisano kot »zaklenjeno«; po rešeni 1. sobi se odpre. Vsak dan je na njem druga od šestih stvari, ki jih je Vid pospravil. Skupna lupina je majhna (poševna streha, okroglo okno, ena luč, `half` okoli 1,7); menja se le glavna stvar.
Vsaka soba ima **dve uganki, obe odprti od začetka**, vsaka da pol ključa, izhod rabi obe polovici. Vsa štiri stekla so na voljo takoj, **parov in dvojnega držala ni**, ker jih igralec po 1. sobi še ne pozna.

| Soba | Uganka | Leči | Ključavnica | Pravilo | Brez leče najmanj |
|---|---|---|---|---|---|
| **Kovček** | `nalepke` | UV + preteklost | `wheels` 3 × 10 (1.000) | UV pokaže števko na vsaki od šestih nalepk, preteklost, katere tri so bile na kovčku prve, od leve | UV 1.000, preteklost 120 |
| | `zaponke` | toplota + rentgen | `order` 4 od 8 (1.680) | rentgen: štiri zaponke imajo vzmet; toplota: vrstni red po obročih | 24, 15 |
| **Radio** | `postaji` | UV + preteklost | `wheels` 2 × 12 (144) | preteklost: spored z dvema postajama (zjutraj, zvečer); UV: imena na lestvici | 132, 144 |
| | `elektronke` | toplota + rentgen | `switches` 4 od 10 (210) | prave so tople in imajo celo nitko | 15, 15 |
| **Skrinja** | `gumbi` | UV + preteklost | `order` 5 od 9 (15.120) | preteklost: plašč s petimi gumbi različnih oblik, od zgoraj; UV: oblika na vsakem gumbu v škatli | 15.120, 15.120 |
| | `cevlji` | toplota + rentgen | `place` 4 na 7 (840) | rentgen: čevelj v vsaki škatli; toplota: odtisi podplatov na polici | 840, 24 |
| **Popotna miza** | `pot` | UV + preteklost | `order` 4 od 12 (11.880) | UV: tri poti po zemljevidu, vsaka čez štiri kraje, brez smeri; preteklost: buciko na začetku prave | 990, 6 |
| | `kompas` | toplota + rentgen | `wheels` 16 in 12 (192) | rentgen: igla v zaprtem kompasu; toplota: zadnja topla oznaka na sveči z urami | 12, 16 |
| **Lutke** | `vrvice` | rentgen + preteklost | `switches` 8 (256) | preteklost: katere lutke imajo dvignjeno roko; rentgen: katera vrvica vodi h kateri | 56, 256 |
| | `kulise` | UV + toplota | `wheels` 3 × 8 (512) | UV: znak lune na valju, od tam toliko zasukov, kolikor je toplih odtisov ob ročici | 512, 512 |
| **Tehtnica** | `utezi` | UV + rentgen | `switches` 3 od 10 (120) | rentgen: teža v vsaki škatlici (1–20); UV: ciljna teža; samo ena trojica da pravo vsoto | 120, 120 |
| | `bucke` | toplota + preteklost | `order` 4 od 7 (840) | preteklost: katere štiri bučke so bile na mizi; toplota: vrstni red po obročih | 24, 35 |

- Zadnji stolpec je po vrsti leč v stolpcu »Leči« (izračun, 200 semen); vedno je natanko ena rešitev. Samo `utezi` zavračajo semena, v povprečju 18 poskusov in največ 2 ms na seme.
- **Nič se ne zanaša na kampanjo.** Pravilo o obročih (manj jih je, prej je bilo dotaknjeno), znak lune in branje sveče razloži listek ob stvari. Ob prvi dnevni sobi eno okno v štirih vrsticah pove, kaj pokaže vsako steklo.
- Podatki v `daily/<id>.js`, postavitve v `view/daily/`, seznam in izbira dneva v `daily/index.js`. Sobe dodaj v `ROOMS` (z oznako `daily`), da jih splošni testi sami preverijo, v `CAMPAIGN` pa ne. Obstoječe ključavnice in prikazi zadoščajo; novi so samo zemljevid, vrvice in škatlice na tehtnici.

## 3. Dan, čas in poskus

- **Dan je `hub.today()`**, ne `hub.dailySeed()`: vrneta isti ljubljanski datum, samo prvi pa v offline načinu upošteva `?datum=`, zato se dnevi dajo preizkusiti. Seme je `dnevna:<datum>`.
- **Katera soba:** v vsakih šestih zaporednih dneh je vsaka natanko enkrat; vrstni red šesterice premeša seme, prva v novi ni ista kot zadnja v prejšnji.
- **Čas** teče kot pri sobah (samo ob vidni strani), vsak namig doda 60 s; oboje se vidi sproti. Zvezdic ni (O10).
- **Šteje prvi poskus.** Lasten slot `dnevna` v `cloud.js`: `{ rev, day, state, ms, done, last: { … } }`, ločen od `soba`, da soba kampanje v teku ostane. Začeti poskus se nadaljuje, tudi na drugi napravi; »Začni znova« ga ne zbriše. Končan se da odigrati še enkrat **brez zapisa**.
- Poskus, začet pred polnočjo, šteje za svoj dan. Včerajšnji nedokončan poskus se naslednji dan umakne novemu.
- Shrani zadnjih 60 dni (`{ day, ms, hints }`), pri združitvi za isti dan ostane **prej končan** zapis. Kartica »Podstrešje« pokaže današnjo sobo (»Danes: radio«), svoj čas, niz dni in čas do nove. Gost jo igra lokalno.
- **Rezultatov še ne oddajaj:** igra je `"soon"`. Lestvica, naloge in kovanci pridejo v 12; klic pripravi na enem mestu (`onDaily(rezultat)`).

## Ne spada sem
Lestvica, dosežki, naloge (12), dnevna soba v družbi, arhiv preteklih dni, premešani drobci, novi motorji ugank.

## Kenney asseti
Zadoščajo prenešeni Impact Sounds in Interface Sounds (`D:/Git/Brainstorm/kenney/`); ropot radia in lutk je sinteza. 3D modeli: ne (glej 06).

## Preverjanje
- Testi: šest novih sob gre skozi splošne teste z 200 semeni; izbira dneva za 400 dni (vsaka šesterica cela, brez ponovitve čez mejo), prehod poletnega časa, dan čez polnoč, druga naprava, drugi poskus brez zapisa, premešan rezultat ne spremeni `rooms`. Celoten test igre do 15 s, nov test čez 3 s v `SLOW`.
- Vsaka dnevna soba rešena samo iz posnetkov; izmeri čas. Cilj je okoli 5 minut; če je katera pod 2 ali nad 9, popravi podatke, ne časa. Vsaj tri z dotikom (375×812).
- Premešane: 12 sob × 6 semen pregledanih, tri rešene do konca, ena s 3 igralci v družbi.
- Hitrost odpiranja, pomnilnik ob menjavah, »Manj gibanja«, konzola brez napak. Zemljevid modulov in README igre (»Dnevna soba«, »Premešane sobe«).
- Uporabniku daj povezavo in povej, kaj je na voljo; pravil dnevnih sob ne razkrij. Opomb ne čakaj: naslednja je faza 12.
