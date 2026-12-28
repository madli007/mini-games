# Lane wars 09 — dvoboj 1 na 1

> **Stanje:** ✅ izvedeno 28. 12. 2026 (`7e3549f` (omrežje), `23a964a` (soba in pari), `3e76f16` (posnetki), zaključni commit (liga)). Meritve, odstopanja in kaj ni preverjeno: dnevnik v [`NACRT.md`](NACRT.md).

**Najprej preberi [`NACRT.md`](NACRT.md)** (O2, O10, O16, O20–O22, »Enaki pogoji«, »Hub«, dnevnika faz 06 in 08), zemljevid modulov v `games/lane-wars/README.md` ter v `shared/README.md` razdelka »Sobe in realtime« in »Gost in TV naprava«. Vzorec za omrežje je Alu obramba: `net.js`, `session.js` in razdelek »Mrežni model« v njenem README-ju. Če se koda razlikuje od tega prompta, velja koda; razliko zapiši v dnevnik.

## Cilj

Dva prijatelja odigrata pošten dvoboj, vsak na svoji napravi, drugi pa ga lahko gledajo. Prekinjena povezava, osvežitev ali odhod hosta partije ne pokvari. Po partiji si jo lahko ogledata še enkrat.

## Kaj že deluje in kaj manjka

Preverjeno v kodi 28. 12. 2026.

**Deluje:**
- Simulacija nima naključja in ne bere ničesar zunaj stanja. Partija dveh AI z ljudstvi, tudi na treh stezah, da po kopiji stanja sredi igre v vsakem koraku isti `hashState`.
- Obe strani sta enakovredni (test z zamenjavo strani), zato zamenjava strani med igrami ni potrebna.
- `check()` v `commands.js` zavrne neveljaven ukaz; `step()` ga na vseh napravah prezre enako.
- Podatkov je malo: celotno stanje do 10 kB, ukazi cele partije dveh AI 7–8 kB (130–150 ukazov), hash 0,1 ms.

**Manjka ali ne ustreza:**
- V igri ni sob ali omrežja. V `games.json` je `"mode": "single"` in največ 1 igralec.
- **Vmesnik predpostavlja, da sem jaz stran 0:** `game.js`, `render.js`, `moments.js`, `ui-bar.js`, `stats.js`, `hints.js` in `report.js`. Kdor vodi stran 1, bi gledal nasprotnikovo bazo.
- `net.js` Alu obrambe je vezan nanjo: `st.step`, `st.events` in 30 Hz. Tu so `st.t`, dogodki kot rezultat `step()` in 20 Hz.
- Zanka v `game.js` stoji med zaustavitvijo ob udarcu (`view.holdUntil`), po 10 s v skritem zavihku pa igro ustavi. V dvoboju ure ne sme ustaviti nič od tega.
- `requestAnimationFrame` v skritem zavihku ne teče; host na telefonu bi z njim ustavil oba igralca.
- Predaje v simulaciji ni. `reportOf` odklepa dosežke igre proti AI (»Premagaj AI«).

## Obseg

### 1. Omrežje (`net.js`, `session.js`)
- Lockstep po vzorcu Alu obrambe, v svojih modulih; Alu obrambe ne spreminjaj. Pošiljajo se samo ukazi, host je ura in potrjuje korake, hash na sekundo, ob razhajanju posnetek stanja.
- **Stran vpiše host** po pošiljatelju, polju `side` iz omrežja ne verjame. Skozi pridejo samo znana polja ukaza. Zamik ukazov je za hosta enak kot za gosta, da host nima prednosti.
- **Ista različica:** `VERZIJA` v `sim.js`. Ob vstopu se primerjata; če se razlikujeta, igra prosi za osvežitev strani in ne začne. Test veže `VERZIJA` na hash dveh vzorčnih partij (ena steza; tri steze z ljudstvi), da številka ne ostane pozabljena.
- **Predaja** je nov ukaz `predaj` (konec z razlogom `predaja`), da je tudi v posnetku. Hash obstoječih partij se ne spremeni (`93bf01db`).
- **Odhod:** partija počaka 30 s z vidnim odštevanjem. Kdor se vrne (osvežitev, `?room=`), nadaljuje iz posnetka stanja. Če se ne vrne, host zanj odda predajo; če je odšel host, to naredi novi host po `hostChanged`.
- **Povezava stoji, oba pa sta prisotna:** po 1 s »Čakam na povezavo …«, po 30 s še gumb »Končaj brez zmagovalca« (nič se ne odda).
- **Skrit zavihek:** ura hosta teče naprej s časovnikom, gost zamujeno nadoknadi. Hitrost je vedno ×1. Pavzo prosi vsak, potrdi drugi, največ trikrat na partijo.

### 2. Pogled strani 1 (`pogled.js`)
- Čista funkcija iz stanja in dogodkov naredi zrcaljen pogled: zameni strani, lastnika zastave, `side` v dogodkih in posebnih napadih ter zmagovalca. Vsi obstoječi moduli prikaza ostanejo pri »stran 0 sem jaz«. Simulacija vedno dobi izvirnik.
- Prikaz stanja ne spreminja. Test: pogled strani 1 je enak pogledu strani 0 v zrcalno odigrani partiji.

### 3. Soba
- Gumb »Dvoboj« v meniju: ustvari sobo ali vpiši kodo; `?room=` vodi naravnost v lobby. `hub.createRoom` za do 10 oseb, `ui.lobby` z dvema sedežema, gledalci (`watch`) in TV. Sedeže določi `room.seatPlayers()`; TV je lahko host, nikoli igralec.
- Host izbere zemljevid in »ena igra« ali »na dve zmagi«. Ljudstvo izbere vsak na svoji napravi, nasprotnik ga vidi šele ob začetku.
- Šest kratkih emotov brez prostega besedila, z omejitvijo pogostosti.
- **Gledalec in TV** vidita obe strani z imeni (`ui.who`), brez gumbov in brez besed »ti« in »njegov«.
- Drevesa znanja ni. Namigi so v dvoboju izklopljeni.

### 4. Pošteni pari
- Znano iz 06: na eni stezi so pari izenačeni. Na Treh prelazih pri stalni taktiki Brodarji proti Stepnjakom zmagajo v 21 %, proti »brez« v 30 %, Gorjani proti Stepnjakom v 70 %; AI proti AI je tam izenačen. **Dve dolini in Bližnjica z ljudstvi nista bili izmerjeni.**
- Sklop `--samo dvoboj` v `tools/lane-wars-tune.mjs`: vsi zemljevidi, vsi trije pari in »brez«, z vsaj štirimi različnimi taktikami na vsaki strani. Šteje **najboljša taktika enega proti najboljšemu odgovoru drugega**, ne ista taktika na obeh straneh.
- Par zunaj 40–60 % na nekem zemljevidu: tam lobby ponudi samo partijo brez ljudstev, z enim stavkom razlage (O21). Osnovnih številk in bonusov ljudstev ne spreminjaj.

### 5. Posnetki in liga
- **Posnetek** (`replay.js`) = `VERZIJA`, začetni pogoji kot sklici (zemljevid, ljudstvi, seme, dan ali bitka, drevo) in ukazi s korakom. Zadnjih 10 partij, tudi proti AI, ostane na napravi (ogled, ne napredek).
- Predvajalnik: pavza, ×1, ×2, ×4, skok na novo dobo ali posebni napad, zamenjava strani pogleda. Deljenje s povezavo; kode v delu naslova za `#`, da ne gre na strežnik. Če je daljša od 2000 znakov, »Kopiraj kodo«.
- Koda od zunaj ni zaupanja vredna: preveri polja, število ukazov in velikost, preden karkoli zaženeš. Stara `VERZIJA` pokaže razumljivo sporočilo.
- **Liga tedna:** zmaga 3 točke, odigran poraz ali neodločeno 1, predaja 0; šteje prvih 10 dvobojev v tednu. Seštevek gre v `submitScore` s `seed` `liga:<teden>` (`isoWeek` iz `shared/quests.js`), seznam odigranih dvobojev v `cloud.js` z združevanjem dveh naprav. Brez lastne tabele.

### 6. Hub
- Ločeno poročilo dvoboja v `report.js`: `players: 2`, XP 20 in še 60 za zmago, uboji. Vsak odda enkrat na partijo, tudi po osvežitvi; gledalec in TV nič.
- Dosežki `dvoboj-zmaga`, `obrat` (na dve zmagi po izgubljeni prvi) in `reziser` (posnetek do konca). Naloga »Zmagaj dvoboj v Lane wars« z `from`.
- `games.json`: `realtime`, 1–10 oseb, oznaka `duel` (že v rabi), opis; `README.md` igre in korenski.

**Ne spada zraven:** 2 na 2, bot namesto odsotnega, klepet, iskanje neznanih nasprotnikov, posnetki v oblaku, prestavljanje locksteppa v `shared/`, spremembe enot, ljudstev ali bitk.

**Kenney:** ne, ker faza ne dodaja grafike ali zvoka.

## Merila in preverjanje

| Merilo | Meja |
|---|---|
| Dva odjemalca v testu, vsi zemljevidi in pari ljudstev, izguba paketov, zakasnitev 0–400 ms | 0 razhajanj do konca partije |
| Namerno pokvarjeno stanje pri gostu | po posnetku spet isti hash v 2 s |
| Prenos hosta in osvežitev gosta sredi partije | noben potrjen ukaz izgubljen ali podvojen |
| Gost pošlje ukaz za nasprotnikovo stran ali z neznanimi polji | se ne izvede na nobeni napravi |
| Posnetek partije, tudi po kodiranju in dekodiranju | isti končni hash |
| Pari ljudstev, ki jih lobby dovoli | 40–60 % |
| Hash ene steze in obstoječi dnevni izziv | nespremenjena |

- **Nalaganje:** test uvozi vse module v `games/lane-wars/` razen `game.js`, zanj požene `node --check`. V fazi 07 je napaka v zaslonskem modulu prišla do objavljene strani, ker je ni nalagal nihče.
- **Brskalnik,** `?offline=1`, dve ločeni okni in tretje kot gledalec: soba s kodo in prek `?room=`, partija do konca, »na dve zmagi«, predaja, osvežitev gosta, odhod hosta sredi igre, odhod brez vrnitve, skrit zavihek hosta, pavza, posnetek in koda v drugem oknu. Telefon 375×812 in namizje 1280×800, gledalec tudi 1920×1080. Konzola čista.
- Prav tako igra proti AI, dnevni izziv in ena bitka: vsaka se mora začeti in končati kot prej.
- **Tik pred commitom** na novo odpri igro v brskalniku in začni partijo. Med delom samo testi igre, vsi testi enkrat pred commitom.
- Dvoboj prek pravega Supabasea je zaželen, ni pa pogoj; če ni opravljen, to napiši.

**Varne prekinitve** (vsaka je svoj commit in pusti igro delujočo):
1. omrežje, predaja in pogled s testi, brez gumba v meniju;
2. soba, gledalci in pošteni pari, gumb »Dvoboj« in hub: **od tu je dvoboj igralen**;
3. posnetki;
4. liga.

Posnetki in liga lahko počakajo na naslednjo sejo; v tem primeru ostane faza 🟡.

Na koncu dnevnik, stanja, zemljevid modulov, `README.md`, `PROGRESS.md`, commit brez pusha. Naslednja je faza [10](10-zvok.md).
