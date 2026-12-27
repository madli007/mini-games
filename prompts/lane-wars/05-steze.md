# Lane wars 05 — zemljevidi z več stezami in zastava

> **Stanje:** 🔄 v delu (27. 12. 2026): simulacija, zastava, AI, testi in orodje so narejeni; izris treh stez čaka na potrditev uporabnika, nato meni, dnevni izziv in hub
>
> **Priporočen effort:** `medium`

**Najprej preberi [`NACRT.md`](NACRT.md)** (odločitve O12–O14, »Odprte točke ravnovesja«) in zemljevid modulov v `games/lane-wars/README.md`.

## Cilj

Poleg »koga« in »kdaj« igralec izbira še **»kam«**: kje brani, kje napade in kdaj preklopi. Igra z eno stezo ostane natanko taka, kot je.

## Kaj že deluje in kaj ne

- **Deluje** (`sim.js`, `commands.js`): `opts.lanes` z različnimi dolžinami, `train {u, lane}`, `special {lane}`, kolona, boj, eksplozija in Ščit po stezi; stolpi že streljajo na sovražnika, ki je bazi najbližji na kateri koli stezi.
- **Pozna samo stezo 0:**
  - `ai.js`: `specialHits` kliče brez steze, `train` in `special` ju ne podata, nevarnost šteje skupaj;
  - `render.js`: `len`, `gy`, `front()`, `razmakni`, učinki, zemljevidek;
  - `moments.js` (`lanes[0]`), `hints.js` (`R.length`) in `tools/lib/lane-wars-igralec.mjs` (zapisana meja 6500);
  - dogodek `special` nima polja `lane`.

## Obseg

### Zemljevidi (`maps.js`, čisti podatki)
| id | Steze | Zastava |
|---|---|---|
| `ena` (privzeto) | 10000 | — |
| `dolini` Dve dolini | 10000, 10000 | — |
| `bliznjica` Bližnjica | 7500, 11000 | na daljši |
| `prelazi` Trije prelazi | 3 × 10000 | na srednji |

- Ena baza na stran, dosegljiva po vsaki stezi. Stolpi ostanejo na bazi (O8), mest po stezah ni. Omejitev 20 enot velja skupaj.
- Posebni napad deluje s polno močjo na izbrani stezi.
- **Prazne steze so glavno tveganje:** že na eni stezi je bilo v 04c premalo zlata za boj. Zemljevid sme imeti `mods` za obe strani (najprej `startGold` in `income`); osnovnih številk v `balance.js` ne spreminjaj. Dohodek popravi z `add`, ker se majhen odstotek od 8–14 zaokroži v nič.

### Zastava
Enote se nikoli ne ustavijo (O5), zato pravilo »drži jo, kdor stoji ob njej« ne deluje. Velja: zastavo na sredini steze **prevzame stran, katere enota pride do nje**, ko v bližini ni nasprotnikove; njena ostane, dokler je ne prevzame druga stran.
Nagrada je majhna, izhodišče +1 zlata na sekundo do 5:00: v 04 je že +10 % dohodka odločilo skoraj vsako zrcalno partijo. Če odloča preveč, poskusi enkratno nagrado ob prevzemu.
Lastnik je v stanju samo na zemljevidih z zastavo, sicer se spremeni hash.

### AI
- Brani stezo, kjer izgublja pred bazo; sicer napade tam, kjer je nasprotnik najšibkejši, ali gre po zastavo. Skupino pošlje po isti stezi, posebni napad tja, kjer zadene največ enot.
- Lahko se drži steze in jo menja počasi, Težko se odzove na preklop vojske. Osebnosti ostanejo iste tri.
- Na eni stezi ne sme porabiti nobenega dodatnega naključnega števila.
- Enako razširi smiselnega igralca v `tools/lib/lane-wars-igralec.mjs`.

### Izris in upravljanje
- **Vse steze ena nad drugo, tudi na telefonu v portretu** (uporabnik), z eno skupno vodoravno kamero. Navpični stolpci iz starega prompta odpadejo: liki so naslikani od strani.
- Vse steze so narisane enako široke. Krajša se pozna po tem, da enote prej pridejo; dosegi in učinki se računajo po dolžini svoje steze.
- Baza je ena in stoji ob vseh stezah. Zemljevidek ima vrstico za vsako stezo; ogrožena utripne.
- **Izbira steze:** dotik steze ali vrstice zemljevidka, tipki ↑/↓. Vlečenje še vedno premika kamero. Izbrana steza je jasno označena, tudi brez barv, in velja za nove enote in posebni napad. Enota v vrsti izdelave kaže svojo stezo. Kamera sledi boju na izbrani stezi.
- Lik naj bo visok vsaj 40 px. Če tri steze v ležečem telefonu ne gredo, se polje navpično premakne k izbrani.
- Meni: izbira zemljevida (zadnji izbor je lokalna nastavitev), naslov `?zemljevid=prelazi`. Ob prvi partiji z več stezami kratko sporočilo, kako se izbere steza; šestega namiga ne dodajaj.

### Dnevni izziv in hub
- Zemljevid določi seme dneva, a šele **od dneva po izvedbi naprej** (konstanta z datumom); starejši dnevi ostanejo enaki.
- Dosežka `dve-fronti` (zmaga na Treh prelazih) in `zastavonosa` (v eni partiji skupaj 3 minute lastnik zastave).

**Ne spada zraven:** ozke točke in steze, ki se združijo (v eni koloni prvo nima pomena, drugo zahteva drugačno gibanje), stolpi po stezah, gumb »razdeli«, ljudstva (06), bitke (07).

**Kenney:** ne, ker se uporabijo obstoječa ozadja in liki, zastava pa je preprosta risba v kodi.

## ⏸ Najprej predlog

Po simulaciji in AI naredi izris treh stez v pravi igri, pošlji posnetka 375×812 in 1280×800 ter **počakaj na uporabnika**. Šele nato dokončaj meni, dnevni izziv in podrobnosti.

## Preverjanje

- **Ena steza je nespremenjena:** hash vzorčne partije ostane `cd640501` (`node tools/lane-wars-tune.mjs --samo hash`).
- Testi: ukaz in posebni napad po stezi, različni dolžini, prevzem in izguba zastave, zrcalni izid in hash s kopijo stanja na vsakem zemljevidu, stari dnevi dnevnega izziva.
- Orodje: nov sklop `zemljevidi`. Cilji za vsak zemljevid (izhodišče, največ trije krogi):

  | Cilj | Meja |
  |---|---|
  | Baza pade pred 10:00 · srednje trajanje (Srednje, Težko) | ≥ 90 % · 5–8 min |
  | Težko proti Srednje | 70–90 % |
  | Stran, ki prva prevzame zastavo, zmaga | ≤ 65 % |
  | Igralec, ki stezo izbira, proti istemu, ki vedno pošilja po eni | ≥ 60 % |
  | Vsaka steza dobi delež poslanih enot | ≥ 20 % (dve stezi), ≥ 12 % (tri) |
  | AI z naložbami proti AI brez njih | izmeri in zapiši za 06 |

- 200 dnevnih izzivov z novimi zemljevidi: 60–95 %, vsak dan rešljiv.
- Brskalnik 375×812, 812×375, 1280×800: cela partija na treh stezah z dotikom in s tipkami, konzola čista. Vsaj 40 sličic na sekundo pri 2×20 enotah in 4× upočasnjenem procesorju, tudi klasična grafika.
- Med delom samo `node tests/run-node.mjs lane-wars`, vsi testi enkrat pred zadnjim commitom.

**Varna prekinitev:** simulacija z AI · izris po potrditvi · meni, dnevni izziv in hub.

Dnevnik (tudi meritve, ki jih potrebuje 06), stanja, zemljevid modulov, `README.md`, `PROGRESS.md`, commit brez pusha.
