# Tehnični demi: grafično impresivne igre (21. 12. 2026)

Ideje za igre, pri katerih je glavni adut grafika: sence, svetloba, šopi svetlobe, odsevi, lom svetlobe.
Vsaka mora biti tudi **igra**, ne samo demo (dnevni izziv, lestvica, napredek v `game_saves`, `hub.reportGame`).
Splošne ideje iger so v [`PREDLOGI-IGER.md`](PREDLOGI-IGER.md).

**Oznake:** ⬜ samo ideja · 📝 prompt napisan · 🟡 delno · ✅ narejeno.

## Kaj brskalnik zmore

- **Pravega strojnega RTX-a v brskalniku ni.** Podobne učinke dosežemo na dva načina:
  - *triki rasterizacije* (WebGL2, three.js): senčne mape z mehkim robom, planarni odsev vode (zrcalna kamera),
    odsevi iz slike zaslona (SSR), zatemnitev kotov (SSAO), volumetrični šopi svetlobe, sij (bloom), megla po višini;
  - *pravo sledenje žarkom v shaderju* za scene iz matematičnih oblik (SDF raymarching): resnične mehke sence, odsevi,
    lom, kavstike. Deluje v WebGL2; WebGPU (Chrome) je hitrejši, a mora imeti WebGL2 rezervo.
- **Godot za splet ne pride v poštev** za te demo-je: na spletu teče samo GL Compatibility (brez SDFGI, SSR, volumetrične megle).
- **Knjižnica:** three.js iz CDN z natančno pripeto verzijo (`three@0.x.y`, `three/addons/...`), brez build koraka.
- **Obvezno pri vseh:** nastavitev kakovosti (Nizka / Srednja / Visoka / Ultra; lokalna nastavitev), samodejni predlog
  po prvih sekundah FPS, ločljivost izrisa (render scale), delovanje na telefonu (375 px) vsaj na Nizki,
  rezerva, če WebGL2/WebGPU ni (sporočilo ali poenostavljen izris), način za posnetek zaslona (skrij UI).

## Skupna osnova (1 prompt, pred prvim demom 2–4)

0. ✅ **`shared/gfx/` — grafična osnova** (30. 12. 2026, `shared/gfx/README.md`; prvič v Gneči)
   - Nalaganje three.js (pripeta verzija), ovojnica izrisovalnika z nastavitvami kakovosti, merilec FPS, samodejno
     zniževanje kakovosti, render scale, post-procesna veriga (bloom, tonska preslikava, barvna korekcija), način posnetka.
   - Testi čiste logike (izbira kakovosti iz FPS, nastavitve). Uporabijo jo demi 2, 3, 4 in 5; demo 1 ima svoj 2D shader.

## Demi

1. ⬜ **Svetilka v temi (2D z globalno osvetlitvijo)** ★★ (~5 promptov)
   - **Igra:** 2D uganke v popolni temi. Svetilka, ogledala, prizme, barvna stekla; žarek speljaj do senzorja. Svetloba se
     odbija in obarva okolico, sence so mehke. Kasneje premikajoče se luči, sovražniki, ki se bojijo svetlobe, dnevna uganka.
   - **Tehnika:** 2D globalna osvetlitev (radiance cascades ali jump flood → SDF → sledenje žarkom v 2D), WebGL2 shaderji.
   - **Razdelitev:** 1 izris svetlobe (SDF, kaskade, kakovost, telefon); 2 mehanika ugank (ogledala, prizme, senzorji) in
     prvih 10 nivojev; 3 urejevalnik in reševalnik nivojev; 4 dnevna uganka, lestvica, napredek; 5 dodatni svet, zvok, polish.
   - **Zakaj prvi:** najboljše razmerje med učinkom in delom, ne potrebuje skupne osnove.
2. ⬜ **Jezero ob mraku (voda, odsevi, sončni zahod)** ★★ (~6 promptov + osnova)
   - **Igra:** izmišljeno jezero z otokom in gorami. Ribolov, veslanje, čas dneva teče (jutro, opoldne, zahod, noč, zvezde),
     vreme (megla, dež). Dnevni izziv »ujemi največjo«, tekma prijateljev v živo (soba), zbirka rib.
   - **Tehnika:** three.js voda s planarnim odsevom, Fresnel, normalne mape valov, fizikalno nebo, šopi svetlobe skozi meglo,
     senčne mape, odsev sonca na vodi. Kenney: narava in čolni (preveri pakete, neobvezno).
   - **Razdelitev:** 1 scena, voda, nebo, čas dneva; 2 čoln in kamera, telefon; 3 ribolov (mehanika, ribe, zbirka);
     4 vreme in noč; 5 dnevni izziv, lestvica, napredek; 6 tekma v živo, polish.
3. ⬜ **Kristalna jama (pravo sledenje žarkom)** ★★★ (~7 promptov + osnova)
   - **Igra:** steklena frnikola se kotali skozi jame iz kristalov, kovine in vode. Lahko samostojna igra ali »premium« svet
     Krogle / Frnikol (ista fizika, drug izris).
   - **Tehnika:** SDF raymarching v fragment shaderju: mehke sence, odsevi, lom skozi steklo, kavstike pod vodo, AO.
     Progresivno izboljševanje slike, ko kamera miruje. WebGPU, če je na voljo, sicer WebGL2 z nižjo ločljivostjo.
   - **Glavno tveganje:** zmogljivost na šibkih telefonih. 1. prompt naj najprej izmeri FPS na telefonu in prenosniku.
   - **Razdelitev:** 1 prototip izrisa in meritev; 2 materiali (steklo, kovina, voda) in luči; 3 fizika frnikole proti SDF;
     4 nivoji in kamera; 5 urejevalnik ali generator prog; 6 dnevna proga, lestvica, duhovi; 7 kakovost, polish.
4. ⬜ **Neonska noč (dirka po mokrem mestu)** ★★★ (~7 promptov + osnova)
   - **Igra:** arkadna dirka ponoči v dežju, proge po izmišljenem mestu, duhovi in dirka v živo. Kasneje del Dirkaškega
     sveta (točka 92 v `PREDLOGI-IGER.md`).
   - **Tehnika:** SSR na mokrem asfaltu, neonski sij, stožci žarometov v megli, dež in kapljice, odsevi v lužah.
     Kenney: avtomobili in mesto (preveri pakete, neobvezno).
   - **Razdelitev:** 1 scena in mokri asfalt; 2 vožnja in kamera; 3 proge (generator iz `tools/lib/track-turtle.mjs`?);
     4 dež, megla, luči; 5 duhovi, lestvica, dnevna proga; 6 dirka v živo; 7 polish, telefon.
5. ⬜ **Senčno gledališče (uganke iz senc)** ★–★★ (~3 prompti + osnova)
   - **Igra:** pod svetilko vrtiš kup predmetov, dokler senca na steni ne postane prava oblika. Kasneje več barvnih luči
     in več senc hkrati. Dnevna uganka, čas in število potez na lestvici.
   - **Tehnika:** kakovostne mehke sence (PCSS), barvne luči, prepoznava oblike sence (primerjava maske z rešitvijo).
   - **Razdelitev:** 1 scena, sence, vrtenje (miška in dotik), preverjanje oblike; 2 nivoji in generator; 3 dnevna uganka,
     barvne luči, napredek.

## Obseg skupaj

| Demo | Promptov | Zahtevnost |
|---|---:|---|
| Skupna osnova (`shared/gfx/`) | 1 | ★★ |
| 1. Svetilka v temi | 5 | ★★ |
| 2. Jezero ob mraku | 6 | ★★ |
| 3. Kristalna jama | 7 | ★★★ |
| 4. Neonska noč | 7 | ★★★ |
| 5. Senčno gledališče | 3 | ★–★★ |

Za prvi vtis zadošča manj: **igralen demo** (scena, ena mehanika, kakovost, telefon) je pri vsaki 1–2 prompta,
ostalo je igra okoli njega (nivoji, napredek, lestvice, multiplayer).

**Predlagan vrstni red:** Svetilka v temi (1, brez osnove) → osnova (0) → Senčno gledališče (5, hitro na osnovi) →
Jezero ob mraku (2) → Kristalna jama (3) in Neonska noč (4), ko je osnova preizkušena.
