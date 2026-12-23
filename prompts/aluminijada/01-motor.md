# Aluminijada 01 — motor in prva tekma

> **Stanje:** ✅ narejeno — commit `COMMIT01` (23. 12. 2026)
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/aluminijada/NACRT.md in v celoti izvedi prompts/aluminijada/01-motor.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Pravila«, »Arhitektura«, »Upravljanje«).

## Cilj

Dva človeka na eni napravi odigrata tekmo 3 proti 3 na eni karti: hodita, skačeta, se zanihata na vrvi, namerita, razstrelita teren in
vržeta nasprotnika v vodo. Prikaz je začasen, **občutek gibanja in namerjanja pa mora biti dober**: v tej fazi mu nameni največ časa.

## Obseg

### 1. Motor (`engine/`, čista logika)
- `trig` (tabela 1024 kotov), `rng`, `hash` (stanje in maska terena), `terrain` (maska, posegi, `build`, trk, normala tal), `step`.
- **Kovinar:** hoja po klancu do približno 50°, samodejni korak čez stopnico do 4 enot, skok naprej in visok skok (dvojni pritisk), padec s škodo,
  odriv ob eksploziji (drsi in se odbija, dokler se ne umiri), voda = izločen. Izhodišče: hoja 55 enot/s, skok ~45 visoko in ~60 daleč,
  težnost 420 enot/s². Vse v `data/balance.js`.
- **Vrv:** kljuka v smeri namerjanja do 260 enot, prime se tal; ← → niha, ↑ ↓ krajša in daljša, ovije se okoli vogalov in se odvije, skok jo spusti in
  ohrani hitrost. Ena uporaba dovoli do 5 zaporednih pripetij, dokler se ne dotakneš tal. Z vrvi se v tej fazi ne strelja.
- **Hitri izstrelki** se premikajo v podkorakih po največ 2 enoti, da ne preskočijo tankih tal.
- Pot izstrelka naj bo funkcija, ki jo uporabita `step` in napoved poti (v fazi 04 tudi boti): brez stranskih učinkov.
- **Orožja:** `kovicnik`, `sodcek` (vžigalnik 1–5 s, odboj), `zebljalnik`, `kladivo` in `kljuka`, kot vrstice v `data/weapons.js`.
- **Stopnje poteze** iz načrta, brez zabojev, min in dviga vode. Dogodki za prikaz: strel, odboj, eksplozija, škoda, padec, voda, izločitev, konec.

### 2. Karta
- Ena ročna karta velikosti M: dva griča, jama, jeklena polica, most in dovolj roba, da se da koga vreči v vodo. Zapis v `data/maps/` naj bodo oblike
  (mnogokotniki, krogi, pravokotniki s snovjo) in mesta za začetek, ne slika: isti zapis bodo uporabljali generator, urejevalnik in kampanja.

### 3. Igranje (`play/`, `view/`)
- Začasen prikaz s Canvas 2D: barvna tla, kovinar iz preprostih oblik s čelado, pikčasta napoved, številke škode, voda, veter, ura, zdravje ekip.
  Modul naj ima vmesnik (`draw(state, events, camera)`), ki ga faza 02 v celoti zamenja.
- Kamera sledi kovinarju in izstrelku, ročni pogled in povečava, vrnitev na kovinarja.
- Vnos za tipkovnico, miško in dotik po tabeli v načrtu. Oba načina dasta iste ukaze motorju. Omarica z orožji in zalogo.
- **Igranje na eni napravi:** med potezama napis »Na vrsti: LLT« s tapom za začetek, da se naprava preda. Konec: zmagovalec, »Še enkrat«.
- `?debug=1`: drsniki za hojo, skok, težnost in vrv, prikaz trkov, preskok poteze. Izbrane vrednosti zapiši v `balance.js`.

### 4. Register
- V `games.json` vnos `topovi` **zamenjaj** z `aluminijada` (»Aluminijada«, `"soon"`, 1–10, `turn`, `party` in `strategija`, brez `quests`).
- Enako v `games/hub/art/art.config.js` (nov opis: tovarniški griči, mali kovinarji s čeladami, raketa v loku; brez logotipov in besedila). Stara
  slika `topovi` ne velja več: odstrani jo iz `art/img/`, `review.json` in manifesta (test zavrne neznane id-je). Nove še ne naročaj.
- V `shared/themes.js` igre še ne dodaj; barve so v `game.css` do objave.
- `README.md` igre z zemljevidom modulov, `tests/aluminijada.js` v `tests/tests.js`.

## Ne spada sem
Three.js in zvok (02), zaboji, mine, dvig vode in več kot dve ekipi (03), boti (04), sobe (05), nagrade huba (08).

## Kenney asseti
Kenney: ne, prikaz je začasen, zvok pride v 02.

## Preverjanje
- **Ponovljivost:** posneta tekma z naključnimi vnosi (20 semen, po 10 potez) da dvakrat isti hash; stanje po `JSON.parse(JSON.stringify())` in
  `build(karta, ops)` se nadaljuje enako; test prebere izvorno kodo `engine/` in zavrne prepovedane funkcije; kontrolna vsota tabele kotov.
- **Fizika:** kovinar ne obtiči in ne pade skozi tla (naključna hoja, 50 semen); izstrelek ne preskoči 3 enote debelih tal; jeklo ostane celo; vrv nikoli
  ne potegne kovinarja v tla; padec s 60 enot brez škode, s 120 s škodo 20.
- **Tekma:** od začetka do zmage, izenačenje ob hkratni izločitvi, konec poteze ob lastni škodi.
- **Brskalnik:** cela tekma s tipkovnico in cela tekma z dotikom; 812×375, 375×812, 1280×800; konzola brez napak. Na telefonu mora biti mogoče
  zadeti isto točko trikrat zapored s fino nastavitvijo ±.
- Čas: en korak motorja pod 0,5 ms na namizju, kopija stanja in hash na konec poteze pod 20 ms.
