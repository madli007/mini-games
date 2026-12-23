# Aluminijada 03 — cela tekma in 12 orožij

> **Stanje:** ✅ narejeno 23. 12. 2026 (`cd1e60d`). Kaj je drugače in kaj ni preverjeno: dnevnik v [`NACRT.md`](NACRT.md), »Faza 03«.
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/aluminijada/NACRT.md in v celoti izvedi prompts/aluminijada/03-pravila.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Pravila«, »Orožja«, dnevnik) in zemljevid modulov v `games/aluminijada/README.md`.

## Cilj

Popolna tekma za 2–10 ekip na eni napravi: nastavitve, zaboji, mine in sodi, konec šihta, podelitev. Orožij je 12 in vsako ima svoj namen.

## Obseg

### 1. Orožja
- `rondela`, `ostruzki`, `malica`, `kolut`, `nosilec`, `hrosc`, `vpn` po tabeli v načrtu. Najprej preglej, katere **vrste obnašanja** motor že ima, in dodaj
  samo manjkajoče: odloženo, kotaljenje, plazilec, tarča na karti, gradnja. Vsako mora biti splošno, ker jih bo uporabilo še 18 orožij.
- **Rondela** se od kovine in jekla odbije do 3×, v zemljo se zarije in eksplodira. **Kolut** pospešuje po klancu, škoda raste s hitrostjo.
  **Hrošč** leze po površini (tudi po stropu) največ 8 s ali do kovinarja v 14 enotah. **Nosilec** ima 8 leg in ne sme prekriti kovinarja; seže do 220 enot.
  **VPN** prestavi na prosto mesto, ne v tla ali vodo.
- Omarica: 12 orožij v skupinah, zaloga, od katerega kroga je na voljo, kratek opis ob držanju ali prehodu z miško. Tipke 1–9 za pogosta.

### 2. Tekma
- **2–10 ekip**, 1–4 kovinarji, največ 20 skupaj; privzetki iz načrta. Začetna mesta: ekipe premešane po karti, razmik vsaj 60 enot, nihče ob vodi.
- Zaboji (padajo s padalom, poberejo se z dotikom, uniči jih eksplozija), mine, sodi, konec šihta z dvigom vode in opozorilom krog prej.
- Stolpec »od kroga« velja za vse ekipe. Ekipa, ki začne tekmo, v svoji prvi potezi nima VPN (O11).
- Nastavitve: ekipe in obrati, imena, kovinarji, zdravje, čas poteze (15 / 20 / 30 / 45 / 60), zaboji, mine, krog dviga vode. Shranijo se lokalno.
- **Ekipna igra** po načrtu (»Ekipna igra (strani)«): polje `stran` pri ekipi, zmaga strani, izmenični vrstni red, izravnava števila kovinarjev, oznaka strani v
  prikazu. Meni ponudi postavitve; podelitev pokaže zmagovalno stran in prispevek vsakega igralca. Oznake na karti pridejo v fazi 07.

### 3. Karte
- Še dve ročni karti v istem zapisu: S (dva stolpa, malo prostora) in L (za 6–10 ekip). Meni pokaže predogled iz zapisa karte.

### 4. Meni in konec
- Meni po pravilih huba: `<body class="mg">`, `hub.init`, `ui.header`; Na eni napravi, Vadba (en sam kovinar, vsa orožja, brez ure), Pravila z orožji.
- Podelitev: vrstni red ekip, največ škode v eni potezi, najboljši strelec, najdaljši let, »največ škode sebi«. Statistiko zbira motor iz dogodkov.
- Kratki komentarji ob dogodkih v slogu obvestil v tovarni, iz semena, brez ponavljanja in brez zbadanja podjetij.

## Ne spada sem
Boti (04), sobe (05), naključna ozemlja (06), ostala orožja (09, 10), nagrade huba (08).

## Kenney asseti
Zvoki novih orožij iz že prenesenih paketov Impact Sounds in Interface Sounds; brez ustreznega zvoka sinteza. Novi zipi niso potrebni.

## Preverjanje
- Strani: testi za 2 proti 2, 2 proti 2 proti 2 in 3 proti 1 (vrstni red, izravnava, zmaga izločenega igralca, hkratni konec); tekma 2 proti 2 v brskalniku.
- Vsako orožje ima test: učinek na ravnih tleh, na robu karte, ob vodi in proti jeklu; nosilec in VPN zavrneta neveljavno mesto brez izgube zaloge.
- Ponovljivost s seznamom vseh 12 orožij (30 semen); `build(karta, ops)` enak po celi tekmi; 20 kovinarjev na karti L, korak motorja pod 1 ms.
- Tekma vedno konča: 50 tekem z naključnimi vnosi se konča najpozneje v krogu, ko voda prekrije karto.
- Ocena trajanja iz trajanj stopenj (igralec porabi 60 % časa) za 2, 4, 6 in 10 ekip. Cilj: 2–4 do 15 min, 10 do 20 min. Če ni doseženo, predlagaj
  drugačne privzetke in jih zapiši v načrt.
- Brskalnik: tekma 2 ekip do podelitve in začetek z 10 ekipami; telefon ležeče in pokonci (omarica in nastavitve brez pomikanja čez rob), namizje, konzola brez napak.
