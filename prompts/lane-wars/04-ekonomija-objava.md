# Lane wars 04 — kovačnica, rudnik, dnevni izziv in objava

> **Stanje:** ✅ narejeno 26. 12. 2026 (`5a951d4`, `5d05d5c` in zaključni popravki); od razdelka »Objava« samo 1. korak, koraka 2 in 3 sledita po [04b](04b-grafika.md). Rudnik se ob 5:00 izčrpa; zgrešeni cilji so v dnevniku v `NACRT.md`
>
> **Priporočen effort:** `medium` — vzorci za dnevni izziv in hub že obstajajo, ravnovesje preveri orodje iz 02.

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Enaki pogoji«, »Hub: pravila za vse faze«, »Pogoj objave«) in zemljevid modulov v `games/lane-wars/README.md`.

Iz 03: gumbi so v `ui-bar.js` (kartici `#pick` in `#info` se odpreta nad bojem, enako naj se odpre 🔨), pasice in zvoki dogodkov v `moments.js`, števci partije v `stats.js`, konec igre v `finish()` v `game.js`. Namigov je že pet, šestega ne dodajaj.

## Cilj

Dodatna odločitev »vojska zdaj ali naložba za pozneje«, dnevni izziv kot razlog za vrnitev in igra, pripravljena za objavo.

## Obseg

### Kovačnica in rudnik (v vseh načinih)
- **Kovačnica:** tri stopnje za vsak razred, izhodišče +8 % HP in škode na stopnjo; ostanejo tudi v novi dobi. Ukaz `smith(cls)`.
- **Rudnik:** tri stopnje dohodka, naložba se povrne v približno 90 s in se po 5:00 ne sme več izplačati. Ukaz `mine`.
- Na telefonu en gumb 🔨, ki odpre štiri velike gumbe; boj ostane viden. Tipke `Z/X/C` in `M`.
- AI uporablja oboje: osebnost določa, koliko vlaga, Težko pa izbere razred, ki nasprotniku škodi.

### Dnevni izziv
- `hub.dailySeed()` določi osebnost AI, začetno dobo in **en** modifikator iz `mods.js` (vsaj 8, npr. dvojna nagrada za uboje, dražji stolpi, počasnejši posebni napad). Vsi imajo iste pogoje.
- Šteje prvi poskus; porabi se ob začetku in se shrani online (`cloud.js`, vzorec `games/alu-obramba/cloud.js`). Naslednji so vadba.
- Točke v `daily.js`: zmaga, preostali HP baze, hitrost; ob porazu škoda bazi in dosežena doba. Vsaka zmaga prinese več kot vsak poraz.

### Hub (vklopi se šele ob objavi)
- `hub.reportGame`, `hub.awardXp` (20 za odigrano, +40 za zmago ×1/×1,5/×2 po težavnosti), `hub.submitScore` za dnevni izziv.
- Dosežki (6–8): `prva-zmaga`, `vesolje`, `tezko`, `brez-stolpov`, `zgodnja-doba` (zmaga v prvih dveh dobah), `nedotaknjen` (≥ 90 % HP), `kovac`, `prodano` (zmagaj, potem ko si prodal vse stolpe).
- Naloge v `games.json`: odigraj igro, premagaj 50 enot, doseži Vesolje, tri zmage na teden. Način štetja je v načrtu.

**Ne spada zraven:** drevo in trajne nadgradnje (08), steze (05), ljudstva (06). Brez gumbov »kmalu«.

**Kenney:** ne, ker gre za pravila in vmesnik.

## Preverjanje

- **Peta doba:** Težko brez laserskega strelca zmaga v 77 %, brez plazma ščitnika v 64 % (meja 53), torej se jima nakup ne izplača; uglasi ju skupaj z rudnikom.
- **Pozne elite** (vitez, top, tank, mech): pred to fazo jih AI skoraj ni kupoval (≤ 0,08 na partijo). Z rudnikom preveri, ali postanejo dosegljive, in jih po potrebi uglasi (`node tools/lane-wars-tune.mjs --samo vzorci,enote`).

- Testi: cene, učinki in meje kovačnice in rudnika, neveljavni ukazi, vsak modifikator, točke (zmaga vedno nad porazom), porabljen poskus po osvežitvi in v `?offline=1`.
- Vsi cilji ravnovesja iz 02 še držijo. Dodatno: AI z naložbami proti AI brez njih **50–65 %**; »najprej poln rudnik« proti zgodnjemu napadu nima nad 55 %.
- 200 dnevnih izzivov: Težko na mestu igralca zmaga v 60–95 %; noben dan ni brez poti do zmage. Dan brez zmage preveri z drugimi osebnostmi, šele nato popravi generator.
- V brskalniku proti AI in dnevni izziv; 375×812 in 1280×800; konzola brez napak tudi na nadzorni plošči. Vsi testi repoja **enkrat** pred commitom.

## Objava (odločitev B) — šele po fazah [04b](04b-grafika.md) in [04c](04c-ravnovesje.md)

V fazi 04 naredi samo 1. korak brez vprašanja za objavo; uporabniku povej, da je naslednja 04b. Koraka 2 in 3 sledita po 04c.

1. Pripravi vse, a pusti `"soon"` in oddajo v hub izklopljeno. Commit. Uporabniku daj povezavo in vprašaj, ali igro objavi in ali vrstni red faz 05–10 še drži.
2. **Po potrditvi:** `"live"`, `mode: single`, `players` 1–1, opis, oznake, `scoreOrder`, naloge; vklop oddaje; korenski `README.md`; test sheme. Nov commit, brez pusha.
3. Dnevnik, stanja, `PROGRESS.md`. Naslednji korak je »napiši sklop 3« po dejanski kodi.
