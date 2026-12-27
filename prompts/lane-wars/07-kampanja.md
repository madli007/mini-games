# Lane wars 07 — kampanja »Skozi dobe«

> **Stanje:** 🟡 mehanika bitk, zemljevid, shranjevanje in **1. poglavje** narejeni 28. 12. 2026; čaka, da uporabnik poglavje potrdi, nato poglavja 2–5
>
> **Priporočen effort:** `medium`; dodajanje bitk po vzorcu `low`

**Najprej preberi [`NACRT.md`](NACRT.md)** (O17, »Shranjevanje«, »Hub: pravila za vse faze«, dnevnika 05 in 06) in zemljevid modulov. Če se koda razlikuje od tega prompta, velja koda; razliko zapiši v dnevnik.

## Cilj

25 kratkih bitk, ki zahtevajo različne odločitve, ne vedno »podri bazo«: 5 poglavij po dobah, v vsakem 4 bitke in šef. Osnovnih številk **ne spreminjaš**; uglašuješ samo podatke bitk.

## Kaj že deluje in kaj ne

- **Deluje:** `goals` v stanju, `mods` za vsako stran, `spawn()` za enote na stezi, začetna doba.
- **Manjka:** edini cilj je `baza`; brez njega bi igra tekla dalje tudi po padcu baze. `opts.era` velja za obe strani hkrati. Ni začetnih enot in stolpov, valov ob določenem času, prepovedi in časovne omejitve bitke.

## Obseg

### Bitka kot podatek (`missions.js`, preverja `validateMission`)
Zemljevid, doba vsake strani, začetno zlato, enote in stolpi, `mods`, nasprotnik (osebnost, težavnost, ljudstvo), cilj, valovi `{čas, enota, steza, število}`, prepovedi, dodatni zvezdici, 2–3 vrstice besedila pred bitko in po njej. Modul JS namesto JSON, da deluje brez nalaganja in v testih.

### Cilji
Padec lastne baze je **vedno** poraz.

| Cilj | Zmaga |
|---|---|
| `baza` | padec nasprotnikove baze |
| `prezivi` | baza stoji ob izteku časa |
| `pod-casom` | nasprotnikova baza pade pred iztekom, sicer poraz |
| `ubij` | padec označene enote (šef) |
| `karavana` | karavana pride čez stezo; njen padec je poraz |

- **Karavana** potrebuje svojo splošno lastnost: ne napada in **ne ovira svoje kolone**, svoje enote jo smejo prehiteti. Brez tega bi počasen voz zaprl stezo in ga ne bi mogel braniti nihče. Ko je najbolj spredaj, je tarča.
- **Prepoved** (stolpi, elita, posebni napad) ni cilj: ukaz zavrne `check` z razlogom, gumb pa je viden kot zaprt. Velja tudi za AI, če jo bitka določi zanj.

### Poglavja
- Bitka se začne v dobi poglavja; največ en prehod naprej, trajanje 3–7 minut. Prvo poglavje uči eno stvar na bitko in ima eno stezo.
- Vsako poglavje ima nasprotno ljudstvo ali njihov spopad in vsaj eno bitko na več stezah (od 2. dalje). Vsak cilj se pojavi vsaj dvakrat.
- **Vsaka elita dobi bitko, v kateri je res dosegljiva** (zlasti poljski top in tank: več začetnega zlata ali daljše zatišje).
- **Šef** je večja in močnejša enota z obstoječimi lastnostmi in valovi ob znanih časih. Izris: povečan obstoječi lik s krono in imenom, vrstica zdravja na vrhu. Novih slik ni.
- Svoje ljudstvo igralec izbere pred vsako bitko, tudi »brez«.

### Zvezdice, pomoč, zemljevid
- Zmaga prinese prvo zvezdico, dodatna pogoja (npr. baza nad 70 %, pod 5 min, brez stolpa) vsak svojo. Pogoja sta vidna pred bitko in med njo; zvezdice se seštevajo čez več poskusov.
- Bitke se odpirajo po vrsti, poglavje odpre šef prejšnjega.
- Ena težavnost na bitko. Po drugem porazu igra ponudi **»Lažje«** (več začetnega zlata in HP baze); takšna zmaga odpre naslednjo bitko in prinese samo prvo zvezdico.
- Zemljevid kampanje: pot čez pet dob iz obstoječih ozadij, vozlišča z zvezdicami, na telefonu navpično drsenje. Slog iz 04d (temna kovina, medenina, Barlow Condensed).
- Meni: »Kampanja« postane glavni gumb, igra proti AI in dnevni izziv ostaneta en dotik stran. Konec bitke ponudi »Naslednja«, »Še enkrat« in »Zemljevid«.

### Napredek in hub
- `cloud.js`: na bitko bitna maska zvezdic in najboljši čas. Združevanje dveh naprav: unija zvezdic, krajši čas; tuj ali pokvarjen zapis se zavrže.
- Vsaka bitka odda `reportGame` in XP enako kot igra proti AI; »Lažje« kot Lahko. Dosedanji dosežki (`zgodnja-doba`, `brez-stolpov`, `vesolje` …) se v kampanji **ne** odklepajo, ker so pogoji tam drugačni.
- Dosežki `poglavje-1`, `kampanja`, `vse-zvezdice`. Nalogi: zmagaj bitko kampanje; osvoji tri zvezdice v eni bitki.

**Ne spada zraven:** drevo in Znanje (08; zvezdice shrani tako, da se Znanje izračuna iz njih), nove slike, zgodba z liki, urejevalnik, dodatne težavnosti.

**Kenney:** ne, ker zemljevid uporabi obstoječa ozadja in SVG; zvoki za zvezdice pridejo z ostalimi v fazi 10.

## ⏸ Najprej prvo poglavje

Naredi cilje, zemljevid, shranjevanje in **samo 1. poglavje**, commitaj, pošlji povezavo in počakaj na uporabnika. Štiri poglavja po napačnem vzorcu bi bilo drago popravljati.

## Preverjanje

- Hash navadne partije ostane tak, kot ga je zapisala 06.
- Testi: vsak cilj (zmaga in poraz), padec baze pri vsakem cilju, karavana v koloni, valovi, prepovedi, `validateMission` čez vse bitke, zvezdice, odklepanje, združevanje dveh naprav, hash s kopijo stanja sredi bitke.
- `tools/lane-wars-tune.mjs --samo kampanja`: vsako bitko igra pet načinov (smiseln igralec v dveh različicah, Težko z vsemi tremi osebnostmi). Najboljši naj zmaga v 60–95 %, pri šefu v 45–85 %. Ponavljanje enega vrstnega reda pri šefu ≤ 50 %, razen če je to namen bitke.
  Vsaka dodatna zvezdica mora biti dosežena vsaj v enem poskusu. »Lažje« je vedno lažje. Dolg test dodaj v `SLOW`.
- Brskalnik: 1. poglavje v celoti in ena bitka vsakega cilja, 375×812 in 1280×800; zvezdice ostanejo po osvežitvi v `?offline=1`; konzola čista.
- Med delom samo testi igre, vsi testi enkrat pred zadnjim commitom.

**Varna prekinitev:** cilji in 1. poglavje · po vsakem poglavju. Nedokončanih poglavij v igri ni videti.

Dnevnik (tabela bitk z izmerjenimi zmagami), stanja, zemljevid modulov, opis v `games.json`, korenski `README.md`, `PROGRESS.md`, commit brez pusha.
