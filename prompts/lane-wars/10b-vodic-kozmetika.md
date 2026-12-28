# Lane wars 10b — vodič, priročnik in kozmetika

> **Stanje:** ✅ izvedeno 28. 12. 2026 (commit »Lane wars: vodič, priročnik in kozmetika …, faza 10b«) — izid in odstopanja: dnevnik v [`NACRT.md`](NACRT.md)

**Najprej preberi [`NACRT.md`](NACRT.md)** (pravila igre, O19, O25, dnevnika 04d in 07), zemljevid modulov v `games/lane-wars/README.md` in v `shared/README.md` razdelek »Predmeti za posamezne igre«. Če se koda razlikuje od tega prompta, velja koda; razliko zapiši v dnevnik.

## Cilj

Kdor igro odpre prvič, v treh minutah razume, kaj dela. Kdor jo že pozna, hitro najde podatek o enoti in si bazo okrasi po svoje. S tem je serija končana.

## Kaj že deluje in kaj manjka

Preverjeno v kodi 28. 12. 2026.

**Deluje:**
- `hints.js`: največ pet namigov v prvi partiji (enota, protiukrep, stolp, nova doba, posebni napad), vsak osvetli svoj gumb. Opravljeni se izklopijo **samo na tej napravi**.
- Navodilo za izbiro steze, podatki o enoti na dolg pritisk, nasvet ob porazu.
- `missions.js`: bitka zna prepovedi, valove, začetno zlato in postavljene enote.
- Trgovina ima predmete za posamezne igre (`GAME_ITEMS`, `GAME_SLOTS`), `equipped` drugih igralcev je v sobi.

**Manjka:**
- Kovačnice, rudnika, zastave in ljudstev ne razloži nihče. Priročnika ni.
- Lane wars nima predmetov v trgovini.

## Obseg

### Vodič (`vodic.js`)
- Kratka vodena partija na eni stezi, 2–3 minute, začeta iz menija. Ob prvem obisku jo igra ponudi, ne vsili.
- Koraki: pošlji enoto, odgovori s pravim razredom, postavi stolp, nova doba, posebni napad, kovačnica, podri bazo. Vsak korak ima en stavek in osvetljen gumb ter se konča z dejanjem igralca. Kadar igralec bere, čas stoji.
- Nasprotnik so valovi, ne AI; vodiča ni mogoče izgubiti. Začetne pogoje nastavi s spremembami pravil kot pri bitkah. **Vodič ni v `MISSIONS`**, ker bi spremenil število zvezdic in Znanje.
- Preskok kadar koli. Opravljen ali preskočen vodič se shrani prek `cloud.js`, da se na drugi napravi ne ponudi znova.
- Kdor vodič opravi, petih namigov ne dobi; za ostale delujejo kot zdaj.
- Zaporedje korakov je čista logika s testi.

### Priročnik (`prirocnik.js`)
- Iz menija in s pavze (v dvoboju brez ustavljanja igre). Zavihki: enote po dobah, stolpi in posebni napadi, ljudstva, pravila.
- **Vse številke in imena iz `balance.js`, `factions.js` in `maps.js`**, nič prepisano na roko. Lastnosti enot (`traits`) dobijo razlago v enem stavku; test pade, če je katera brez nje.
- Slog iz 04d, slike enot kot na gumbih, na telefonu brez vodoravnega drsenja.

### Kozmetika
- Osem predmetov v dveh skupinah: **prapor** na bazi (5) in **učinek nove dobe** (3), ob vsaki še brezplačen privzeti. Redkost in cene po vzoru drugih iger; vsaj en predmet se odklene z dosežkom kampanje.
- Samo videz. Barva strani, znak razreda in znak ljudstva morajo ostati jasno vidni; noben predmet ne prebarva enot.
- Moj predmet se vidi v vseh načinih, nasprotnikov v dvoboju, če je faza 09 narejena. AI ima privzeta.
- Predmeti so narisani v kodi (`buildings.js`, `fx.js`), delujejo pri slikah in klasični grafiki in upoštevajo `prefers-reduced-motion`.
- `shared/cosmetics.js` in blok v `schema.sql` (`node tools/shop-sql.mjs --write`) se morata ujemati. **V pravo bazo zapiši šele po uporabnikovi potrditvi;** do takrat nakup preveri v `?offline=1` in to napiši.

### Hub
- Dosežek `vajenec` (vodič do konca). Vodič ne oddaja partije, XP ali dogodkov za naloge.

**Ne spada zraven:** nove slike ljudstev in pokrajin za kampanjo (O25), spremembe številk in bitk, novi načini igre, vodič za dvoboj.

**Kenney:** ne, ker praporji in učinki nastanejo v kodi v slogu igre.

## Merila in preverjanje

| Merilo | Meja |
|---|---|
| Vodič, igran brez obotavljanja | 2–3 minute, ≤ 8 korakov, vsako besedilo ≤ 110 znakov |
| Vodič, kjer igralec 60 s ne naredi ničesar | ni poraza, korak čaka |
| Priročnik | vseh 35 enot, 10 stolpov, 5 napadov, 3 ljudstva; številke enake podatkom (test) |
| Besedila pri 375 px | nič odrezano |
| Hash ene steze, 25 bitk in 75 zvezdic | nespremenjeno |

- Test uvozi vse module igre razen `game.js`, zanj `node --check`. Test »katalog = SQL« ostane zelen.
- Brskalnik, `?offline=1`, 375×812 in 1280×800: nov profil od ponudbe do konca vodiča, preskok, osvežitev; priročnik iz menija in med igro; nakup, oprema in videz v igri, tudi pri klasični grafiki; trgovina in garderoba. Konzola čista.
- Prav tako igra proti AI, dnevni izziv in ena bitka: vsaka se mora začeti kot prej.
- **Tik pred commitom** na novo odpri igro v brskalniku in začni partijo. Med delom samo testi igre in trgovine, vsi testi enkrat pred commitom.

**Varne prekinitve:** vodič · priročnik · kozmetika.

Na koncu dnevnik, stanja, zemljevid modulov, `README.md`, `PROGRESS.md`, commit brez pusha. Če sta narejeni tudi 09 in 10, je serija končana: v kazalu ✅, vrstica iz »Kaj lahko poženem zdaj« odpade, oznaka v `PREDLOGI-IGER.md` → ✅.
