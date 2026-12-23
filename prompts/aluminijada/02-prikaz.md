# Aluminijada 02 — prikaz

> **Stanje:** ✅ narejeno 23. 12. 2026 (`836a14f`). Kaj je drugače in kaj ni preverjeno: dnevnik v [`NACRT.md`](NACRT.md), »Faza 02«.
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/aluminijada/NACRT.md in v celoti izvedi prompts/aluminijada/02-prikaz.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Prikaz«, »Obrati«, dnevnik), zemljevid modulov v `games/aluminijada/README.md` in kot vzorec
kakovosti `games/gneca/render.js` (samodejno znižanje) ter `games/motorist/view.js` (2D fizika, prikaz z globino).

## Cilj

Igra dobi svoj pravi videz: tovarniška pokrajina z brušeno kovino, žarečimi robovi in globino. Pravila in motor se **ne spremenijo**; hashi
testov iz faze 01 ostanejo enaki.

## Obseg

### 1. Teren
- Maska gre v teksture po kosih 256 × 256; ob posegu se osvežijo samo zadeti kosi.
- Senčilnik: gladek rob iz glajene maske, svetel zgornji rob, temnejša notranjost, tekstura po snovi (zemlja, brušena kovina z usmerjenim odsevom, jeklo z
  zakovicami, led). Svež krater nekaj sekund žari. Teksture so iz kode, brez slikovnih datotek.
- Do 4 svetlobe hkrati (eksplozija, izstrelek) osvetlijo teren in kovinarje.

### 2. Kovinar
- Lik iz delov (telo, čelada, roki, nogi, orožje), narisan v kodi: hoja, skok, let, vrv, namerjanje z orožjem v roki, zadetek, veselje, odhod na malico.
  Čelada v barvi obrata z znakom, manj zdravja = več prahu in obližev. Glej vzorec delov v `games/alu-obramba/render/walk.js`; AI slike delov so možne pozneje,
  zato naj bo risanje dela ločeno od gibanja.
- Nad njim ime in zdravje, čitljivo tudi pri oddaljenem pogledu in na telefonu.

### 3. Okolje in učinki
- Tri plasti ozadja s paralakso (nebo, silhueta tovarne z dimniki, bližnja konstrukcija), voda z valovi in pljuski.
- Dim, iskre, drobci v barvi zadete snovi, udarni val, sled izstrelka, kratek zamrznjen kader ob močnem zadetku, tresenje kamere. Delci imajo skupno mejo.
- **Kamera:** mirno sledi, pri letu pokaže izstrelek in tarčo, ob več eksplozijah izbere najpomembnejšo. Ob zadnjem zadetku tekme počasna ponovitev iz
  zapisa poteze (obstoječi zapis vnosov, ne posnetek slik); s tapom se preskoči.
- **HUD:** ura, veter (puščica in številka), zdravje ekip, orožje z zalogo, moč strela. V slogu nadzorne plošče stroja, z `mg-*` razredi, kjer obstajajo.

### 4. Zvok
- Streli, eksplozije treh velikosti, odboj ob kovini in zemlji, koraki, vrv, voda, odštevanje zadnjih 5 s, zmaga. Gumb za zvok kot drugod.

### 5. Kakovost
- Nizka (brez naknadne obdelave, manj delcev, ena plast ozadja), Srednja, Visoka (bloom, odsevi); privzeta po napravi, samodejno znižanje pod 45 FPS.
- Canvas 2D prikaz iz faze 01 odstrani; dveh prikazov ne vzdržujemo. Izguba in povrnitev konteksta WebGL ne konča tekme.

## Ne spada sem
AI slike in ozadja pripravljenih kart (11), nova orožja in pravila (03), glasba (16).

## Kenney asseti
Zipi so že v `D:/Git/Brainstorm/kenney/`: [Impact Sounds](https://kenney.nl/assets/impact-sounds) (udarci, koraki; priporočeno),
[Interface Sounds](https://kenney.nl/assets/interface-sounds) (meni, odštevanje), [Music Jingles](https://kenney.nl/assets/music-jingles) (zmaga),
[Particle Pack](https://kenney.nl/assets/particle-pack) (dim, iskre; neobvezno). Vsebino najprej poglej. Brez njih: sintetiziran WebAudio in delci iz kode.
Vir v `CREDITS.md`.

## Preverjanje
- Testi iz faze 01 zeleni z istimi hashi. `view/` ne kliče ničesar, kar spremeni stanje (test: hash pred izrisom in po njem).
- Brskalnik: cela tekma na 1280×800, 812×375 in 375×812; vse tri kakovosti; `prefers-reduced-motion`; konzola brez napak.
- FPS v vidnem oknu: Visoka na namizju 60, Srednja pri 3 eksplozijah hkrati vsaj 50. Pravi telefon, če ga ni, zapiši kot nepreverjeno.
- Teren pri največji povečavi nima vidnih kvadratkov. Uporabniku pokaži posnetke zaslona: pogled na celo karto, eksplozija, telefon.
