# Prompt za AI agenta: Pregledni dashboard, javni profil in katalog dosežkov

> **Stanje:** ✅ narejeno (8. 12. 2026, commit `e6e7b0b`) — predpogoj 01 ✅ (hub), 02 ✅ (trgovina); točka 78 v `PREDLOGI-IGER.md`

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/78-profil-dosezki.md in ga v celoti izvedi.«**
>
> Ozadje: uporabnik (8. 12. 2026) želi preglednejši dashboard: polje »Pridruži se s kodo« naj ne bo več velika
> kartica na vrhu, v ospredju naj bodo igre. Želi **profilno stran**, ki jo lahko odpre vsak (klik na igralca) in
> na kateri so javni podatki in dosežki. Dosežki naj se z dashboarda preselijo na profil, **kategorizirani in lepo
> urejeni**.
>
> Stanje zdaj: `index.html` ima na vrhu `dash-hero` (velika kartica s kodo + kartica `#meCard`), nato advent, dnevne
> naloge, lobbyje, igre ter lestvico in »Moji dosežki« (`#achCard`, `renderAch` v `dashboard.js`, dolg seznam
> značk po igrah). Tabeli `profiles` in `achievements` imata RLS `select ... using (true)` za prijavljene, zato
> lahko vsak bere tuje profile in dosežke brez sprememb politik. **Skupnega kataloga dosežkov ni:** igre kličejo
> `hub.unlock(key, { title, icon })` sproti, nekatere imajo svoje definicije (npr. `achDef` v Herodlu, tudi
> `frnikole`, `gneca`, `kolo`, `krogla`, `ladjice/content.js`, `motorist/cups.js`, `motorist/rules.js`). V bazi so
> samo odklenjeni dosežki, zato se zaklenjenih in »23 / 87« zdaj ne da prikazati.

---

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija »Profil in dosežki«: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

## Najprej preberi
1. `CLAUDE.md`, `shared/README.md`.
2. `index.html`, `dashboard.js`, `dashboard.css`, `shop.html`/`shop.js` (vzorec samostojne strani huba).
3. `shared/ui.js` (`ui.header`, `ui.who`, `ui.avatar`, `ui.name`, `ui.profileModal`, `ui.modal`), `shared/ui.css`,
   `shared/cosmetics.js` (`unlock: { achievement }` pri predmetih).
4. `shared/hub.js` (`unlock`, `getAchievements`, `topXp`, `level`) in oba adapterja v `shared/adapters/`
   (`getProfile(id)`, `getProfiles(ids)`, `getAchievements`).
5. `supabase/schema.sql`: `profiles` (`streak`, `best_streak`, `equipped`), `achievements`, `game_scores`,
   `play_log`, `xp_log`, `shop_items.unlock`.
6. Vse klice `unlock(` v `games/` in `shared/` (`grep -rn "unlock(" games shared`), da zbereš vse dosežke.

## Kaj zgraditi

### 1. Katalog dosežkov: `shared/achievements.js` (čist modul, s testi)
- Seznam vseh dosežkov: `{ game, key, title, desc, icon, cat, hidden?, order? }`.
  - `game`: id iz `games.json` ali `'hub'` (dosežki huba, npr. `hub:pogled-nazaj`).
  - `desc`: kratko, kako ga dobiš (»Skoči čez 200 m.«). Pri `hidden: true` se pred odklepom pokaže le »???«.
  - `cat`: kategorija znotraj igre, kjer ima smisel (npr. `napredek`, `mojstrstvo`, `zbiranje`, `družba`,
    `skrito`). Ne izmišljuj preveč kategorij: igra z 1–3 dosežki naj ima eno.
- Zberi **vse obstoječe** dosežke iz kode (ključ, naslov, ikona naj se ujemajo s tem, kar igre pošiljajo).
  Kjer igra že ima svoj seznam definicij (npr. `achDef`), naj igra **uvozi** naslov/ikono iz kataloga ali naj
  katalog uvozi njen seznam. Podvojenih besedil, ki se lahko razideta, ne sme biti.
- Pomočniki: `byGame()`, `def(game, key)`, `progress(unlockedRows)` → `{ total, unlocked, byGame: [{ game, total,
  unlocked, cats: [...] }] }`. Dosežki v bazi, ki jih katalog ne pozna (stari ključi), se prikažejo v skupini
  »Ostalo« in se ne štejejo v »total«.
- `hub.unlock` naj v dev načinu (`?debug=1` ali lokalni adapter) v konzolo opozori (`console.warn`), če ključa
  ni v katalogu. Igre ne smejo pasti zaradi tega.
- Izvozi katalog prek `shared/hub.js` (kot `cosmetics`), dokumentiraj v `shared/README.md` in v kontrolni seznam
  za novo igro v `CLAUDE.md` dodaj: »nove dosežke vpiši v `shared/achievements.js`«.

### 2. Javni profil: `profile.html` (+ `profile.js`, `profile.css`)
- Naslov: `profile.html?id=<uuid>`. Brez `id` → lasten profil. Neobstoječ `id` → prijazno sporočilo in povezava nazaj.
- **Vizitka** na vrhu: velik `ui.avatar(p, 'lg')` z opremljeno kozmetiko (ozadje/banner kot zdaj v `#meCard`, okvir,
  naziv, značka), vzdevek, nivo z XP vrstico, 🔥 trenutni in najdaljši niz.
- **Statistika** (kartice v mreži): odigrane igre (iz `play_log`; če ga ni, izpusti ali »ocena«), dnevi igranja,
  najljubša igra, dosežki `x / total`, število predmetov kozmetike. Kovancev drugih igralcev **ne** prikazuj
  (zasebno); lasten znesek lahko.
- **Rekordi**: najboljši rezultat po igri iz `game_scores` (z enoto `scoreUnit` in smerjo `scoreOrder` iz
  `games.json`), mesto na lestvici vseh časov, kjer se ga da poceni izračunati.
- Zavihki (`mg-tabs`): **Pregled · Dosežki · Rekordi**. Na telefonu (375 px) en stolpec.
- Lasten profil: gumba »Uredi profil« (`ui.profileModal`) in »Garderoba« (`shop.html`). Tuj profil: samo pogled.
- Če so podatki za statistiko dragi (več poizvedb), dodaj `private.public_profile(p_id uuid)` + `public` ovojnico
  (`security invoker`), ki vrne en JSON (brez kovancev, brez zasebnih podatkov). Idempotentno v `schema.sql`,
  migracija prek Supabase MCP, nato `get_advisors` (security + performance). Lokalni adapter dobi isto metodo.

### 3. Zavihek Dosežki na profilu
- Na vrhu skupni napredek »23 / 87« z vrstico in filtri: **Vsi · Odklenjeni · Manjkajoči**.
- Skupine: najprej **Splošno** (hub), nato igre po vrstnem redu iz `games.json` (samo `live`). Vsaka skupina je
  zložljiva (`<details>`), v glavi ikona igre, ime, `x / y` in mala vrstica napredka; privzeto so odprte skupine
  z vsaj enim odklenjenim dosežkom.
- Znotraj skupine po kategorijah (`cat`), mreža ploščic:
  - odklenjen: barvna ploščica, ikona, naslov, opis, datum odklepa (`sl-SI`);
  - zaklenjen: siva ploščica s 🔒, naslov in opis (kako ga dobiš);
  - skrit in zaklenjen: »???«;
  - če dosežek odklene kozmetiko (`unlock.achievement` v `shared/cosmetics.js`), majhna oznaka
    »→ okvir Strela« s predogledom (`ui.avatar` z opremljenim predmetom, kot v adventu).
- Na tujem profilu ob ploščici pokaži, ali ga imaš tudi ti (majhna kljukica »tudi ti«), če je poceni.
- »Redkost«: odstotek igralcev, ki ga imajo, samo če gre z eno poizvedbo (npr. v `public_profile` ali ločeni
  `achievement_stats`). Sicer izpusti.

### 4. Povezave na profil povsod
- `ui.who(p)` naj, kadar ima `p.id`, ovije ime v povezavo na `profile.html?id=…` (prek `hub.link`, da poti delujejo
  tudi iz `games/<id>/`). Dodaj opcijo `{ link: false }` za mesta, kjer povezava ne sme biti (med igro v živo,
  na TV pogledu party iger, v modalih, kjer bi klik prekinil igro). Preglej vse klice `ui.who` v igrah in tam, kjer
  bi povezava zapustila tekočo igro, jo izklopi.
- Avatar v `ui.header` (zdaj odpre urejanje profila) naj na dashboardu odpre profil; v igrah naj ostane, kot je.

### 5. Prenova dashboarda (`index.html`, `dashboard.js`, `dashboard.css`)
Nov vrstni red:
1. **Glava**: logo; desno **majhno polje za kodo** (4 znaki, gumb »→«, ista validacija in sporočila napak kot zdaj,
   napaka pod poljem ali kot toast) in avatar → profil. Polje za kodo naj bo v skupni glavi (`ui.header`, opcija
   npr. `join: true`), da je dosegljivo tudi s `shop.html` in `profile.html`. Na telefonu: ikona 🔑, ki razpre polje.
   `?room=KODA` na dashboardu mora še vedno takoj preusmeriti v igro.
2. Pasica letnega povzetka in adventni koledar ostaneta (sezonska).
3. **Kompaktna vrstica »jaz«** namesto velike kartice: avatar, ime, nivo + XP vrstica, 🪙, 🔥, gumb Trgovina; klik
   na avatar/ime → profil. Banner ozadje lahko ostane, a nižje.
4. **Igre** takoj zatem, s filtri. Nad seznamom pas **»Nazadnje igrano«** (do 4 igre, iz `play_log` ali lokalnega
   predpomnilnika zadnjih iger; brez podatkov se ne prikaže).
5. **Aktivni lobbyji** samo, ko obstaja vsaj ena soba (prazno stanje skrij). Ob polju za kodo v glavi majhen
   indikator »● 2 sobi« s skokom do razdelka.
6. **Dnevne naloge** in **skupna lestvica** v dveh stolpcih (`mg-grid--2`; na telefonu eno pod drugim). Naloge naj
   imajo strnjen pogled (»Dnevne 2/3 · Tedenske 1/2«, gumb Prevzemi viden takoj, ko je kaj za prevzeti) in razpri.
7. Razdelek »Moji dosežki« **odstrani**; namesto njega v vrstici »jaz« ali pri lestvici povezava
   »🏆 Dosežki 23/87 →« na `profile.html#dosezki`. Ob novem dosežku (toast iz `hub.unlock`) naj bo toast klikljiv
   do profila, če to ne zahteva večjih sprememb.
- Ohrani vso obstoječo funkcionalnost: offline obvestilo, »Ustvari profil«, odštevanje do polnoči, realtime
  osveževanje lobbyjev, igre »samo s povezavo«.

## Testi (`tests/tests.js`)
- Katalog: unikatni `game:key`, vsak `game` obstaja v `games.json` ali je `hub`, vsak `unlock.achievement` iz
  `shared/cosmetics.js` obstaja v katalogu, vsak dosežek ima `title`, `desc`, `icon`.
- **Skladnost s kodo:** test v `tests/run-node.mjs` (Node, bere datoteke) poišče literalne ključe v klicih
  `unlock('…')` po `games/` in preveri, da so v katalogu (dinamične ključe dovoli prek kratkega seznama izjem).
- `progress()`: prazen seznam, delno odklenjeno, neznan stari ključ (»Ostalo«), skriti dosežki.
- `ui.who` z `link` in brez.

## Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124).
2. Konzola brez napak na `index.html`, `profile.html` (lasten in tuj profil, neobstoječ id), `shop.html` in v
   nekaj igrah (vsaj Herodle, Skoki, Reakcija v multiplayerju), kjer se uporablja `ui.who`.
3. `node tests/run-node.mjs` in `tests.html`.
4. `?offline=1`: dva zavihka (`?igralec=2` na Supabaseu), vsak odpre profil drugega; pridruževanje s kodo iz glave
   na dashboardu, v trgovini in na profilu; `?room=KODA`.
5. Telefon (375×812) in namizje: posnemi zaslone dashboarda (pred in po), profila (vsi trije zavihki) in jih sam
   preglej; popravi prelome, prekrivanja in premajhne gumbe.
6. Posodobi `shared/README.md`, `README.md` (»Struktura«: `profile.html`, `shared/achievements.js`), `CLAUDE.md`
   (struktura + kontrolni seznam nove igre), `PROGRESS.md` in stanje prompta (vrh prompta → ✅ s commitom,
   `prompts/README.md` tabela in »Kaj lahko poženem zdaj«, točka 78 v `PREDLOGI-IGER.md`).
7. **Commit** na `main` z opisnim sporočilom v slovenščini. Ne pushaj.

Kenney: ne, ker gre za vmesnik huba (emoji ikone in obstoječi slog `mg-*` zadoščajo).

V končnem odgovoru kratko povzemi: kaj je narejeno, koliko dosežkov je v katalogu (po igrah), kateri dosežki iz
baze niso bili najdeni v kodi, kaj (če kaj) moram narediti v Supabaseu in kaj ni bilo preverjeno.
