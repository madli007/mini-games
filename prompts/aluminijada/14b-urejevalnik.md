# Aluminijada 14b — urejevalnik in karte skupnosti

> **Stanje:** 🟡 koda narejena (`0330d08`), **baza še ni posodobljena**: `supabase/games/aluminijada.sql` čaka na uporabnikovo potrditev. Po njej: migracija prek MCP, `get_advisors`, preizkus pravic z dvema profiloma, nato ✅. Do takrat kode ne pushaj. Meritve in odstopanja so v dnevniku načrta. Predpogoj: [14a](14a-karte-7-12.md) ✅ (`d8e6a4e`) (izbirnik in videz dvanajstih prizorišč).
>
> Uporaba: v novi seji (delovna mapa je koren repoja) napiši
> **»Preberi prompts/aluminijada/NACRT.md in v celoti izvedi prompts/aluminijada/14b-urejevalnik.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Ponovljivost«, »Teren«, »Mreža«, dnevnik faz 05, 08 in 14a), `CLAUDE.md` (»Supabase in varnost«) in zemljevid modulov v `games/aluminijada/README.md`. Nato `engine/terrain.js` (`build`, `drawShape`), `engine/ozemlja.js` (`izberiMesta`, `preveri`),
`data/maps/index.js`, `play/karta.js`, `net/protokol.js` in `net/soba.js`. Za objavo: `shared/README.md`, »Objavljene proge igralcev«, `supabase/games/krogla.sql` in urejevalnik Motorista (`games/motorist/editor.html`, `editor/`), ki je tudi pogled s strani.
Ne izvajaj hkrati s fazo 15 v isti mapi.

## Cilj

Igralec na telefonu ali računalniku nariše karto, jo preizkusi, objavi in jo še isti večer odigra s prijatelji v sobi. Deluje tudi brez povezave (osnutki, igra na eni napravi, soba v zavihkih).

**Igra je v živo.** Predlagani commiti: (1) zapis karte, preverjanje in igra na eni napravi, (2) urejevalnik z osnutki, (3) sobe in TV, (4) SQL, objava in seznam skupnosti. Gumb »Moje karte« se pokaže šele s commitom 2, »Karte skupnosti« s commitom 4.

## Obseg

### 1. Zapis karte (`engine/lastna.js`, čista logika)

Karta je **tuj vnos**: pride iz baze, sobe ali datoteke. Zato ima svoj kratek zapis in en sam vhod.

```
{ v: 1, map: [oblika, …], size: [W / 20, 36], ime, vel: 's'|'m'|'l', voda, talina: 0|1, strop: 0|1,
  videz: <id prizorišča ali 'dvorisce'>, mine, sodi, trakovi: [[x, y, w, smer], …], mesta: [[x, y], …] }
```

- `map` in `size` sta obvezna, ker ju zahtevata offline adapter in RPC po vzoru Krogle (`size` 60, 80 ali 120 krat 36). Skupnega adapterja zato **ni treba spreminjati**.
- Oblike so **seznami, ne objekti**: `['p', snov, x, y, w, h]`, `['k', snov, x, y, r]`, `['m', snov, gladko, x1, y1, …]`, `['c', snov, r, x1, y1, …]` (poteza čopiča). `jsonb` in Realtime preuredita ključe objektov, vrstnega reda v seznamih pa ne.
- `izZapisa(q)` vrne karto v istem zapisu kot `data/maps/m1.js`. Čopič se razširi v obstoječe kroge na razdalji r / 2; motor nove oblike ne dobi.
- `preveriZapis(q)` zavrže vse, kar ni v tabeli, in vrne `{ karta, napake }`. Nikoli ne vrže izjeme in nikoli ne sestavi maske, preden so meje preverjene.

  | Kaj | Meja |
  |---|---|
  | vsa števila | cela, x −100 … W + 100, y −100 … 820 |
  | oblik / točk skupaj / krogov po razširitvi | 200 / 1500 / 1200 |
  | polmer kroga / čopiča | 4–200 / 6–60 |
  | snov | 0–4; jekla največ 25 % trdnega |
  | gladina | 560–690 |
  | trakovi | največ 6, dolžine 120–360, `v` samo ±30 |
  | mine, sodi | 0–8 |
  | mesta | 6–28 po pravilih `preveri` |
  | cel zapis | največ 24.000 znakov |

- **Oznaka** je `u:<8 hex>`, odtis kanoničnega zapisa (`hashText`): obliko in vsa polja, ki vplivajo na igro ali videz, zapiši v **stalnem vrstnem redu**, brez imena. Ista karta ima povsod isto oznako.
- Register v `data/maps/index.js`: `dodajLastno(zapis)` preveri in shrani karto, `karta('u:…')` jo vrne, dokler je v registru (zadnjih 16; karta tekoče tekme se ne izloči). `jeKarta('u:…')` je `true` **samo**, če je karta v registru, zato stare poti (nastavitve, prilepljena koda) neznane karte ne sprejmejo.

### 2. Urejevalnik (`editor.html`, `editor.css`, `editor/`)

Svoja stran, da se meni in tekma ne upočasnita. Platno 2D (vzorec `play/predogled.js`), brez Three.js; videz v igri pokaže »Preizkusi«.

- **Orodja:** čopič (tri debeline), pravokotnik, krog, mnogokotnik (točke, neobvezno gladek), radirka (snov 0), trak, začetno mesto, premakni in izbriši obliko. **Snov:** zemlja, kovina, jeklo, led.
- **Lastnosti karte:** velikost S / M / L, gladina, voda ali talina, strop, videz (12 prizorišč in dvorišče), mine, sodi. Zrcaljenje levo ↔ desno z enim gumbom, ker je najhitrejša pot do poštene karte.
- **Pomoč:** mreža po 20 (izklopljiva), obris kovinarja v pravem merilu, črta višine skoka (44) ob kazalcu, razveljavi in uveljavi (vsaj 50 korakov), začni iz: prazno, kopija ročne karte ali naključno ozemlje.
- **Mesta:** gumb »Predlagaj mesta« uporabi `izberiMesta`; ročno dodana dobijo takoj znak, ali so dobra, in razlog, če niso.
- **Preverjanje v živo** (zamik 300 ms): seznam napak iz `preveri` v razumljivih stavkih (»Mesto pri desnem robu je preblizu vode«), dotik napake premakne pogled tja. Sporočila naj ne bodo tehnični nizi iz `preveri`.
- **Dotik (375×812 in 812×375):** en prst riše, dva premikata in povečata, orodja so spodaj z gumbi vsaj 44×44; nehoteno drsenje strani je izklopljeno. Miška: kolesce povečava, desni gumb premik. Bližnjice: Ctrl+Z, Ctrl+Y, Delete, 1–9.
- **Osnutki:** do 20, samodejno shranjevanje. Osnutek je igralčevo delo, zato gre v `game_saves` (`hub.writeSave`, svoj slot na osnutek `karta-<n>`, ker ima en zapis mejo 60.000 znakov), lokalno je predpomnilnik; gost samo lokalno.
  Ob sporu dveh naprav ostaneta oba osnutka, drugi dobi v imenu »(kopija)«.
- **Izvoz in uvoz** kot datoteka JSON. Povezave s celo karto v naslovu ni; deli se objavljena karta.

### 3. Preizkus in pogoj za objavo

- »Preizkusi« odpre igro na tej karti: vadba ali tekma proti botu, »Nazaj v urejevalnik« vrne na isti osnutek. Za preizkus ni nagrad, statistike in dosežkov.
- Objaviš lahko, ko: (1) `preveri` nima napak, (2) 30 postavitev z največjim številom kovinarjev za to velikost (S 8, M 12, L 20) uspe brez napake, (3) **tekma dveh botov** (Kovinar, `odigrajPotezo`) se konča v največ 25 krogih. Tretja točka teče po kosih s prikazom napredka in preklicem; `devMs` je njen čas motorja
  (`s.t` pretvorjen v ms, 1–599.999).
- Karto, ki ne konča, naj sporočilo razloži: »Ekipi se ne dosežeta. Dodaj prehod ali zmanjšaj razdaljo.«

### 4. Skupnost (seznam v meniju)
- V izbirniku karte četrta skupina **»Karte igralcev«**: moje in objavljene; »Novo« in »Največ igrane«, avtor z `ui.who`, predogled, število igralcev, velikost. Karta se naloži s `hub.getLevel`, gre skozi `preveriZapis` in šele nato v register. Neveljavna ali novejšega zapisa (`v`) dobi miren napis, seznam deluje naprej.
- Predogledi v seznamu potrebujejo podatke karte: naloži jih po vidnosti, največ 4 hkrati, in obdrži v spominu.
- Objava ponudi posodobitev lastne starejše (`replace`), umik je v »Moje karte« s potrditvijo. `hub.levelPlayed` po odigrani tekmi (ne po preizkusu). Napake `invalid_level`, `level_too_big`, `too_many_levels`, `no_profile` imajo slovenska besedila.
- »Samodejno« kart igralcev **ne** izbira. Všečkov, ocen in lestvice karte ni: pri desetih igralcih zadošča število igranih.
- Ime karte in vzdevek sta tuj vnos: povsod `textContent` ali `esc`, tudi v predstavitvi karte in na TV-ju.

### 5. Soba, TV in vrnitev

Gost karte nima in je ne sme iskati v bazi (offline, zasebni osnutek). Pošlje jo host.

- V lobbyju host pošlje izbrano karto enkrat (novo sporočilo `karta`, zapis kot **besedilo JSON**) in znova na zahtevo; predogled in ime vidijo vsi. `zacetek` in `posnetek` nosita samo oznako; če je naprava nima, jo zahteva (`dajkarto`) in tekmo začne, ko pride. Odgovori lahko vsaka naprava, ki jo ima, ne le host.
- Prejemnik karto preveri s `preveriZapis` in primerja oznako z izračunano; ob neujemanju jo zavrže in to pove. Novi sporočili dodaj v `SPOROCILA` v `net/soba.js`.
- Prenos hosta v lobbyju in med tekmo, osvežitev gosta in hosta ter pozen gledalec morajo dobiti karto od kogar koli v sobi. Karto tekoče tekme zato naprava shrani tudi lokalno do konca tekme.
- Izmeri velikost sporočila in čas do začetka pri slabem omrežju (`&zamik=200&izguba=10`): karta 24.000 znakov naj začetka ne zadrži za več kot 3 s. Omejitev 20 sporočil na sekundo velja.
- `VERSION` se poveča. Naprava s staro različico dobi obstoječe okno za posodobitev.

### 6. SQL (`supabase/games/aluminijada.sql`)

Po vzoru `krogla.sql`, idempotentno, imena s predpono `aluminijada_`:

- **`aluminijada_custom_levels`**: `id`, `user_id` (tuj ključ na `profiles`, `on delete cascade`), `name` 2–40, `hash` (`^[0-9a-f]{8}$`), `data jsonb` (objekt, do 24.000 bajtov), `dev_ms`, `width`, `depth`, `plays`, `created_at`, `updated_at`, `unique (user_id, hash)`; indeksa za »novo« in »največ igrane«.
- **`aluminijada_custom_plays`**: en zapis na igralca in karto, indeks na `user_id`.
- **RLS vklopljen na obeh.** Karte berejo prijavljeni, avtor sme brisati svoje; `insert` in `update` nimata pravila. Zapise o igranju vidi vsak samo svoje. Najprej `revoke all` za `anon` in `authenticated`, nato samo potrebni `grant`.
- **RPC** `aluminijada_publish_level(p_name, p_hash, p_data, p_dev_ms, p_replace)` in `aluminijada_level_played(p_id)`: `security definer` v shemi `private` s `set search_path = ''`, v `public` samo `security invoker` ovojnici, `execute` samo za `authenticated`.
  - Preverja: prijavo, profil, da klicatelj ni TV naprava (`private.is_device`), ime, odtis, velikost, `width` ∈ {60, 80, 120}, `depth` = 36, `map` je seznam z 1–200 elementi, `mesta` z 6–28, `v` = 1. Največ **20 kart na igralca**; ob `p_replace` briše samo lastno.
  - Števec `plays` se poveča samo ob prvem igranju tega igralca.
  - Poštenosti karte strežnik ne presoja; to naredi vsaka naprava, ki karto naloži.
- **Prava baza je v živo:** SQL najprej pokaži uporabniku in počakaj na njegovo potrditev, nato migracija prek Supabase MCP. Obstoječih tabel, posebno `public.scores`, se ne dotakne. Brez MCP v `PROGRESS.md` zapiši, kaj naj požene uporabnik.
- Po migraciji **`get_advisors`** za varnost in zmogljivost; nova opozorila odpravi ali razloži. Nato v bazi z dvema testnima profiloma preveri: tuje karte ne moreš izbrisati ali spremeniti; neposreden `insert` pade; `anon` ne bere; 21. karta je zavrnjena; prevelik in pokvarjen zapis sta zavrnjena. Testne vrstice in profila pobriši.
- Vrstni red objave: migracija pred pushem kode. Vpis v `supabase/games/README.md`.

### 7. Hub
- Tekma na karti igralca šteje v XP, `reportGame` in statistiko kot vsaka druga (O7: orožja so enaka). **Izjema:** karta, ki je ni nihče objavil (osnutek), ne da dosežkov, sicer bi si vsak narisal lahko.
- Dosežka v `shared/achievements.js`: `arhitekt` (objavi svojo prvo karto) in `domaci-teren` (na svoji objavljeni karti odigraj tekmo s še vsaj enim človekom). Naloge ni.

## Ne spada sem
Urejevalnik misij, nove snovi in mehanike, skupno urejanje v sobi, všečki in ocene, generator po opisu, AI ozadja za karte igralcev, dnevni izziv (15).

## Kenney asseti
Neobvezno, **zip je že v `kenney/`** (preveri): [Interface Sounds](https://kenney.nl/assets/interface-sounds), `drop_*` (oblika postavljena) in `scratch_*` (radirka). Brez njih obstoječi `klik` in `izbris`. Največ 2 novi datoteki, vir v `CREDITS.md`. Ikone orodij: ne, narisane so v SVG.

## Preverjanje
- **Testi** (`tests/aluminijada-urejevalnik.js`): zapis → karta → zapis brez izgube; ista karta s premešanimi ključi da isto oznako in isto masko; vsaka meja iz tabele (tik pod, tik nad); 500 naključno pokvarjenih zapisov brez izjeme in v povprečju pod 5 ms; vse ročne karte brez posebnosti, prevedene v zapis,
  dajo isto masko; čopič; zrcaljenje; razveljavi in uveljavi; osnutki, meja in spor dveh naprav; pogoj za objavo (dobra, nedosegljiva in premajhna karta).
- **Mreža** (vzorec `tests/aluminijada-mreza.js`, kjer navidezno omrežje obrne ključe): začetek s karto, ki je gost nima; izgubljeno sporočilo `karta`; odhod hosta pred pošiljanjem in po njem; vrnitev med tekmo; pokvarjena in podtaknjena karta; 10 tekem s po 3 napravami, povsod enak odtis.
- **Nespremenjeno:** zlati odtisi vseh kart, ozemelj in navadnih tekem; `node tools/aluminijada-kampanja.mjs --resitve`.
- **Hitrost:** risanje na telefonu (posnemano ×4 upočasnjen procesor) brez sličic nad 50 ms pri 200 oblikah; karta z največjimi dovoljenimi mejami se sestavi v do 150 ms na razvojnem računalniku.
- **Brskalnik** (`?offline=1`): nariši karto od praznega platna do tekme v sobi 3 zavihkov (vmes osvežitev gosta in odhod hosta), enkrat z miško in enkrat samo z navideznim dotikom; talina, trak, strop in led na svoji karti; objava, seznam pri drugem igralcu (`&igralec=2`), posodobitev in umik; TV;
  ime z `<img onerror>` se izpiše kot besedilo; 375×812, 812×375 in 1280×720; konzola brez napak. **Prava Supabase:** objava, seznam in soba z dvema profiloma.
- Zapiši, česa nisi preveril (pravi telefon in tablica, Safari). Uporabnika prosi, naj eno karto nariše s prstom.
- Dokumenti po načrtu (tudi navodilo in zapis karte v `games/aluminijada/README.md`), zemljevid modulov, vsi testi enkrat pred zadnjim commitom kode.

## Odločitve v tem promptu (uporabnik jih lahko spremeni)

1. **Objava je takojšnja, brez odobritve,** kot pri Krogli in Motoristu; vidijo jo samo prijavljeni igralci. Neprimerno karto odstrani uporabnik v bazi.
2. **Urejevalnik dela tudi na telefonu,** vendar je polno udobje na tablici ali računalniku.
3. Avtorju pred objavo karte ni treba sam odigrati do konca; preveri jo tekma botov.
4. Karte igralcev so samo za tekme; misij z njimi ni.
