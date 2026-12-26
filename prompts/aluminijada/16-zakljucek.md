# Aluminijada 16 — popravki kampanje, glasba in zaključek serije

> **Stanje:** ✅ končano 26. 12. 2026 (`fe8194f`, `d43beb6`, `92188ab`, `30e66b5`, glasba `4c643f9`). Uporabnik je z igro zadovoljen in je serijo zaključil: glasba ostane, DROP TABLE ostane, kot je. Meritve so v dnevniku [`NACRT.md`](NACRT.md). **Ni bilo preverjeno** (ni več pogoj): iPhone s Safarijem, Android in TV, prava Supabase (dve napravi, menjava hosta, objava karte, dnevni izziv, nakup), večer s prijatelji.
>
> Predpogoji: 13 ✅ (`32cb8d0`), [14a](14a-karte-7-12.md) ✅ (`d8e6a4e`), [14b](14b-urejevalnik.md) ✅ (`0330d08`, `2cf01e1`), [15](15-dnevni-trgovina.md) ✅ (`1c852b4`; trgovina je tudi na bazi), **uporabnikov preizkus kampanje** ⬜ in **večer s prijatelji** (januar 2027) ⬜.
>
> Uporaba: v novi seji (delovna mapa je koren repoja) napiši
> **»Preberi prompts/aluminijada/NACRT.md in v celoti izvedi prompts/aluminijada/16-zakljucek.md.«**
>
> **Samo kampanja, prej:** ko so uporabnikove opombe vpisane v tabelo spodaj, lahko razdelek 1 izvedeš takoj, tudi pred 14a:
> **»Preberi prompts/aluminijada/NACRT.md in izvedi samo razdelek 1 iz prompts/aluminijada/16-zakljucek.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (cilji ravnovesja, dnevnik faz 10, 11 in 13, vprašanja za januar) in zemljevid modulov v `games/aluminijada/README.md`. Za razdelek 1 še `data/kampanja/p3.js`, `p4.js`, `p5.js`, `enote.js` in `tools/aluminijada-kampanja.mjs`; za glasbo `games/arkana/music.js` in `games/arkana/music/score.js` ter
`view/zvok.js`.

## Cilj

Igra je končana: kampanja je popravljena po igri človeka, ravnovesje po igri ljudi, glasba spremlja tekmo, deluje gladko na povprečnem telefonu in jo lahko igra tudi kdor slabo vidi barve, slabo sliši ali težko drži gumb.

**Predlagani commiti:** (1) kampanja, (2) ravnovesje, (3) glasba, (4) zmogljivost, (5) dostopnost, (6) dokumenti in zaključek serije. Vsak pusti živo igro celo.

**Če opomb ali izida večera ni,** uporabnika vprašaj enkrat, z vprašanji iz načrta. Kar ostane brez odgovora, ne ureja se na slepo: v tabeli dobi »brez podatkov« in obdrži sedanjo vrednost.

## Obseg

### 1. Popravki kampanje

**Znano iz meritev** (faza 13; Kovinar / Vajenec na mestu igralca, 100 tekem):

| Misija | Izmerjeno | Cilj | Predlagani vzvod (najprej eden, nato meritev) |
|---|---|---|---|
| 4-6 šef Oksidni velikan: prelahek in predolg | 97 / 81 %; 8,8 / 10,6 min | 55–85 %, Vajenec vsaj 20 %; do 10 min | manj zdravja (280 → okoli 230) in hkrati nevarnejši velikan: večja `hoja`, bot stopnjo višje ali prej okrepitev; ne samo eno od tega |
| 3-6 šef Delovodja: predolg | 9,9 / 12,8 min | do 10 min | manj zdravja (180 → okoli 150) ali manj malih v okrepitvi |
| 3-1 Domači trak: predolga | 6,9 / 9,4 min | do 8 min | zdravje nasprotnikov 65 → okoli 55, voda krog prej |
| 5-1 Vsi obrati skupaj: predolga | 9,7 / 10,3 min; 66 / 33 % | do 8 min, uspeh ne pade | šest rjavcev namesto sedmih ali voda prej; popravi tudi besedila, ki omenjajo število |
| 4-6, zvezdica brez izgub | uspe v 2–3 % | vsaj 15 % pri Mojstru | pogoj `brez-izgub` → `izgub` n: 1 |
| 5-6, zvezdica brez izgub | uspe v 11 % | vsaj 15 % pri Mojstru | enako; 5-6 sicer ostane do 12 min in 55–85 % |

Manjše, popravi le, če zadošča ena številka: 2-6 pri Vajencu 11,2 min; 3-3 četrta tarča ima okno −4/+3 moči (cilj ±4); 1-2 in 1-3 malo pod ciljem okna.

**Uporabnikove opombe po preizkusu** (vpiši jih dobesedno, preden karkoli spremeniš; vrstic je lahko več):

| Misija | Kaj je povedal uporabnik | Kaj se spremeni | Izmerjeno prej → potem |
|---|---|---|---|
| cela kampanja, 1-6 | »drugače pa kampanje je ok. ravno prvega bossa premagal« (25. 12. 2026) | nič: potrditev, ne pritožba | – |

Vprašaj predvsem, česar bot ne ve: kje je obtičal, katere naloge ni razumel (3-4, 4-2, 4-5, 5-6), kaj je bilo dolgočasno, je bila zgodba predolga in kako dolgo je trajala cela kampanja.

- **Človek ima prednost pred botom.** Če je uporabniku misija težka, bot pa jo reši v 97 %, velja uporabnik.
- **Napredek je svet:** oznake misij, vrstni red zvezdic (biti 2 in 4) in odklenjene misije se ne spremenijo. Osvojena zvezdica ostane, tudi če je pogoj zdaj drug. Nobena misija ne sme postati težja za ★, razen 4-6, in tudi tam mora Vajenec ostati nad 20 %.
- Spreminjaj samo podatke misije in njene enote; orožij in motorja zaradi kampanje ne. Vrednost v `enote.js` velja povsod, zato raje `hp` v misiji.
- Misija, ki se spremeni: `--boji --n 100` za tri težavnosti, delež zavezniških zmag (do 20 %), pri nebojni nova posneta rešitev. **Nespremenjene misije morajo dati iste odtise.** Zapis napredka iz faze 13 se odpre z vsemi zvezdicami.

### 2. Zadnje ravnovesje

Po odgovorih z večera, največ trije krogi, vsak s simulatorjem (`m1` 300 tekem in vse karte po 60, dolgi teki v ozadju).

| Odprto | Podatek | Kaj narediti |
|---|---|---|
| **DROP TABLE** | ekipa z njim dobi 64 % (cilj do 62); samo iz zabojev, od 4. kroga | **odloči uporabnik** po večeru: ostane, redkejši v zabojih ali odpade. Do takrat se ne dotakni |
| Livarna in Stiskalnica z 2 ekipama | 15,3 in 16,3 min (cilj 15) | voda ali talina krog prej na teh dveh kartah; oblike ne spreminjaj |
| Prednost začetnika | 54 % povsod, Livarna okoli 58 % | najprej 400 tekem v Livarni; če ostane nad 55 %, premakni mesta. Pravilo A-B-B-A samo z uporabnikovo potrditvijo (O11) |
| Stiskalnica, Gasilni aparat, Gorilnik (orožja) | izbira pod 2 % na večini kart | če jih ljudje uporabljajo, pusti; sicer predlagaj uporabniku |
| Karte iz 14a | zgrešeni cilji v dnevniku; najprej New York (začetnik 64 %) in Razvoj (voda 47 %, 17 min) | popravi, kar motijo ljudje |
| Čas poteze, viličar, dron, virus, omarica | vprašanja 1–5 v dnevniku faze 10 | samo po odgovorih |

Vsaka sprememba orožja ali motorja spremeni tudi kampanjo, naloge in dnevni izziv: po njej `--resitve` in `--boji` za vse bojne misije ter test dnevnih izzivov. Zato gre ravnovesje **pred** zadnjo meritvijo kampanje. `VERSION` povečaj enkrat na commit.

### 3. Glasba iz kode (O20)

Vzorec je Arkana: skladba je zapis not, ki se enkrat izriše v posnetek (`OfflineAudioContext`) in nato ponavlja; med igro tečeta največ dva vira. Predvajalnik je `view/glasba.js`, skladbe `data/skladbe.js`. Če je velik del `games/arkana/music.js` splošen, ga ne kopiraj dobesedno, ampak napiši krajšega; Arkane ne spreminjaj.

- **Šest podlag** po 45–75 s: meni, tovarna (hale), narava (mesta, Pohorje, ozemlja na prostem), Alcad, rjavci in šef, podelitev. Zraven **plast napetosti**, ki se vklopi z dvigom vode ali ko ima ena stran zadnjega kovinarja. Kratka napeva za zmago in poraz že obstajata; med njima glasba utihne.
- Značaj: vesela tovarniška godba, tolkala iz pločevine in ključev, bas, harmonika ali trobenta iz oscilatorjev. Tempo 90–120. Melodije so naše; brez znanih pesmi in brez posnemanja glasbe iz iger Worms.
- **V ospredju je igra:** podlaga je vsaj 12 dB tišja od poka, ob namerjanju se še malo umakne, med potezo drugega ni glasnejša. Zanka brez slišnega šiva in poka.
- Ločena nastavitev **Glasba** (0–100, privzeto 40) poleg obstoječe glasnosti; izklop zvoka izklopi oboje. V sobi s TV-jem jo predvaja samo TV, telefoni nikoli. V skritem zavihku, premoru in brez prvega dotika je tišina.
- Izris ene skladbe do 1,5 s na razvojnem računalniku, nikoli med potezo; v pomnilniku največ tri. Brez WebAudio igra deluje naprej.
- Skladb ne moreš poslušati, zato preveri, kar se da izmeriti (vrhunec, povprečna glasnost, šiv, disonance v zapisu), in uporabniku daj stran ali gumb, kjer vseh šest posluša zapored. **Commit glasbe šele po njegovi potrditvi.**

### 4. Zmogljivost

Najprej izmeri, nato popravi največje; brez ugibanja. Meritve zapiši prej in potem.

| Merilo | Cilj |
|---|---|
| Tekma z 10 ekipami na L, »Srednja«, 1280×720, vidno okno | 95 % sličic pod 16,7 ms na razvojnem računalniku |
| Isto z upočasnjenim procesorjem ×4, »Nizka«, 812×375 | povprečno vsaj 30 FPS, brez zastoja nad 200 ms |
| Razmišljanje botov | Mojster 95 % pod 500 ms (faza 10: 510), Vodja pod 600; med tem noben kos nad 8 ms |
| Od menija do prve poteze, topel predpomnilnik | do 2,5 s |
| Prenos pri prvi tekmi brez slik kampanje | izmeri, največje tri datoteke zapiši |
| Deset tekem zapored brez osvežitve | pomnilnik in število tekstur se po tretji tekmi ne večata |
| Izguba in vrnitev konteksta WebGL | tekma teče naprej |

- Naloži samo, kar tekma potrebuje: ozadje svoje karte, zvoke prvega kroga najprej, kampanjo in urejevalnik šele ob odprtju.
- Kjer cilj ni dosežen po dveh poskusih, zapiši vzrok; samodejno znižanje kakovosti ostane varovalo.

### 5. Dostopnost

- **Barve:** barva ni nikoli edini znak (obrat, stran, orožje, veter, dnevne točke). Preglej posnetke zaslona s simulacijo protanopije, devteranopije in tritanopije: ekipi, strani in tla / jeklo / led se morajo ločiti. Kontrast besedila vsaj 4,5 : 1, velikih napisov in ikon 3 : 1.
- **Vid:** nastavitev »Večji napisi« (imena, zdravje, ura, veter, približno 130 %), brez prekrivanja z 10 ekipami.
- **Gibi:** nastavitev **»Ogenj z dvema dotikoma«** za tiste, ki težko držijo gumb: prvi dotik začne nabirati moč, drugi ustreli. Privzeto ostane držanje, ki ga je uporabnik izbral. Vožnja viličarja in drona deluje tudi brez hkratnega držanja dveh gumbov.
- **Tipkovnica:** meni, omarica, izbirnik karte, kampanja in okna so dosegljivi s tabulatorko, z vidnim fokusom, Esc zapre okno in fokus se vrne na gumb, ki ga je odprl.
- **Bralnik zaslona:** gumbi imajo imena; `aria-live` pove, kdo je na vrsti, izid strela (škoda, izločitve) in konec, brez poplave napisov med letom. Igra na slepo ni cilj.
- **Sluh:** vse, kar pove zvok (na vrsti si, zadnje sekunde, bližina mine, dvig vode, piščalka), ima tudi viden znak.
- `prefers-reduced-motion`: preglej vse iz faz 14a–15 (trakovi, led, animirani pokali, urejevalnik). Utripanje nikjer ni hitrejše od 3-krat na sekundo.

### 6. Zaključek serije

- **Na pravih napravah** (naredi uporabnik po kratkem seznamu, ki mu ga daš): iPhone s Safarijem, telefon Android, TV; hoja, »Ogenj«, vrv, zvok in glasba, ležeče in pokonci, zaklep in odklep zaslona sredi poteze. Napake, ki jih najde, popravi v tej fazi; brez poročila ostane »ni preverjeno«.
- **Prava Supabase:** napredek kampanje na dveh napravah istega profila, tekma v sobi z menjavo hosta, objava karte, dnevni izziv, nakup. Testne podatke počisti. Nato še zadnji `get_advisors`; nova opozorila te igre odpravi. Če je potreben SQL, ga pred zagonom potrdi uporabnik.
- **Pospravi:** neuporabljene zvoke in slike, mrtve veje, začasne nastavitve; `?debug=1` ostane. Preglej vire v `CREDITS.md`. Ključi `localStorage`: napredek je v oblaku, lokalne so samo nastavitve.
- **Besedila:** en prebir vseh besedil v igri (šumniki, sklanjatve pri 1, 2, 3–4 in 5, vikanje in tikanje enotno). Pravila v meniju in uvod omenjajo, kar je novega.
- **Dokumenti:** `games/aluminijada/README.md` (stanje, zemljevid), glavni `README.md`, `PROGRESS.md`, [`NACRT.md`](NACRT.md) (tabela, dnevnik, »serija končana«), kazalo in seznam v `prompts/README.md` (vrstica serije se iz seznama odstrani), N29 in točki 5 ter 59 na ✅. Ideje, ki ostanejo, gredo v `POPRAVKI.md`, ne v nove faze.

## Ne spada sem
Nova orožja, karte, misije ali načini, posneta glasba, angleški prevod, lestvica tekem, prenova upravljanja, sprememba skupnega huba (razen napake, ki jo ta igra odkrije).

## Kenney asseti
Kenney: ne, ker glasba nastane iz not v kodi (O20), manjkajočih zvokov pa ni. [Music Jingles](https://kenney.nl/assets/music-jingles) so kratki napevi in ne podlage; napeva za zmago in poraz sta že v `sounds/`.

## Preverjanje
- **Testi:** nov ali spremenjen test za vsako popravljeno misijo in za star zapis napredka; skladbe (veljavne note, dolžina, enak konec in začetek, brez tonov čez obseg); glasba miruje v skritem zavihku, na telefonu ob TV-ju in pri izklopu; »Ogenj z dvema dotikoma« da isti zapis vnosov kot držanje;
  besedila za `aria-live`. Zlati odtisi se spremenijo samo zaradi namernega ravnovesja, z razlogom v dnevniku.
- **Orodja na koncu, na istem commitu:** `--resitve` (kampanja in naloge), `--boji --n 100` za vse bojne misije, simulator na vseh 15 ročnih kartah in šestih ozemljih, 400 dni dnevnega izziva. Končne tabele nadomestijo stare v dnevniku.
- **Brskalnik** (`?offline=1`): cela tekma proti botom, na eni napravi in v sobi 3 zavihkov s TV-jem in odhodom hosta; po ena misija vsakega poglavja in vse spremenjene; dnevni izziv; karta iz urejevalnika; vse nastavitve dostopnosti; samo s tipkovnico od menija do podelitve; 375×812, 812×375, 1280×720; konzola brez napak.
- Vsi testi enkrat pred zadnjim commitom kode in `tests.html` v brskalniku.
- Končno poročilo uporabniku: kaj je narejeno, kateri cilji ostajajo zgrešeni in kaj nikoli ni bilo preverjeno.

## Sprejete odločitve (uporabnik)

1. Glasba je **iz kode**, kot v Arkani (25. 12. 2026).
2. DROP TABLE ostane nespremenjen do večera s prijatelji januarja 2027 (24. 12. 2026).
3. Kampanja se ureja po uporabnikovem preizkusu, ne na slepo (25. 12. 2026).

## Odprte odločitve (odloči uporabnik med izvedbo)

1. **DROP TABLE** po večeru; predlog brez pritožb: ostane, kot je.
2. **Potrditev glasbe** na posluh; brez nje se glasba ne objavi, druge točke pa se.
