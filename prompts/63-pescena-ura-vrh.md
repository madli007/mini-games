# Prompt za AI agenta: Peščena ura — nivoji 5–8, Mojster Prah, ghosti prijateljev, dnevni stolp, trgovina (2. del)

> **Stanje:** ⬜ čaka — predpogoj 62

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/63-pescena-ura-vrh.md in ga v celoti izvedi.«**
>
> Ozadje: točka 75 v `PREDLOGI-IGER.md`. 1. del (prompt 62) naredi igro `games/pescena-ura/`: Ila v trdnjavi
> Zrnograd, kinematografsko gibanje kot avtomat stanj (previden korak, skok z mesta in z zaletom, oprijem roba,
> plezanje, padci), pasti (rahla in sipka tla, bodice, rezila, stikala in vrata, peščeni slap), dvoboji z glinastimi
> stražarji (parada, ripost), ura 25 min za nivoje 1–4, shranjevanje ob začetku nivoja, vadba, lastni ghost, skriptne
> rešitve nivojev, posnetek vnosov, »rotoskop« liki iz skeletnih poz in napredek online. Pravilo iz 1. dela velja
> še naprej: občutek DOS klasike Prince of Persia, a **vse naše** (ime, junakinja, liki, svet, nivoji, grafika,
> glasba, HUD). Brez zrcal, senc-dvojnikov, princes in drugih prepoznavnih prizorov originala.
>
> **Spoznanja iz 1. dela:** _(dopolni jih izvajalec prompta 62: moduli in funkcije, format nivoja in validator, tabela
> stanj, maska vnosov, makro jezik rešitev, format posnetka in ghosta, par časi in proračun ure, odstopanja od prompta.)_
> Pred začetkom preberi `games/pescena-ura/README.md` in sekcijo igre v `PROGRESS.md`; če se kaj spodaj ne ujema z
> dejansko kodo, velja koda in to zapiši.

---

## Kaj dodaš

### 1. Nivoji 5–8 in konec zgodbe
Pot ima zdaj **8 nivojev** in **en proračun ure** za vse (predlog: **50 min**; kalibriraj s skriptnimi rešitvami, da je
cela pot končljiva pri ~70 % proračuna, in zapiši). Shranjena pot iz 1. dela (nivo ≤ 4, preostali čas) se pretvori:
prištej razliko proračuna k preostalemu času (zapiši pravilo in test). Lestvica `pot` za 8 nivojev je **nova**
(stara iz 1. dela ostane kot `pot-1-4` za arhiv).

Nove mehanike (vse deterministične, v tabeli stanj oziroma `tiles.js`, s testi):
- **Premične ploščice** (naše): kamnite plošče, ki jih poganja kolesje ure, se pomikajo levo-desno ali gor-dol po
  fiksni poti; na njih stojiš/visiš, premik se prišteje. Edina nova »fizika« — drži jo preprosto (ploščica = premik
  celih pikslov na korak).
- **Tehtnica** (naše): ploščica, ki se spusti pod težo (Ila, padajoča tla, stražar) in dvigne drugo ploščico drugje.
- **Veter na strehah**: sunki (najava: pesek leti, zvok) potiskajo Ilo za pol ploščice; skoki z zaletom proti vetru
  so krajši (tabela).
- **Rastoči pesek** (naše): v enem nivoju se nadstropje polni s peskom od spodaj — beg navzgor po časovnici.

Nivoji (načrtuj jih sam, ne po originalu; vsak 4–7 min pri dobri igri):
5. **Strehe** — noč, zunaj trdnjave: široki prepadi med kupolami, veter, okna kot vhodi nazaj noter, dva Stražarja
   na ozkih robovih (potisk v prepad).
6. **Kolesje** — notranjost mehanizma ure: premične ploščice, tehtnice, rezila v ritmu kolesja; **ugankarski nivo**
   z dvema potema (hitra in nevarna / počasna in varna).
7. **Peščeni vodnjak** — rastoči pesek, navpičen beg, sipka tla, nov stražar **Peščenjak** (razpade in se sestavi
   znova, če ga ne dokončaš v 3 s — porazi ga ob robu ali na bodicah).
8. **Vrh ure** — kratek nivo do steklene dvorane z uro in **šef: Mojster Prah**.

**Šef Mojster Prah** (`bosses/prah.js` + `.draw.js`, vse deterministično):
- **Faza 1 — dvoboj:** hiter, parira pogosto, po treh zadetkih odskoči.
- **Faza 2 — pesek:** ostane zunaj dosega na zgornjem nadstropju in kliče peščene slapove in sipka tla (najava),
  Ila mora po dvorani do treh **zapor ure** (stikala) in jih zapreti → vsaka upočasni pesek in odpre pot do njega.
- **Faza 3 — zadnji dvoboj** na mostu iz stekla, ki poka (rahla tla): pravi ritem parad zmaga, panika izgubi.
- Poraz → Mojster Prah se razsuje v pesek, Ila **obrne uro nazaj** (preostali čas se pokaže kot »ure za mesto«),
  zaključna sekvenca s prikazom statistike (smrti, parade, vrči, čas po nivojih) in odjavna špica z imeni prijateljev
  z lestvice (neobvezno, a lepo).
- **2. krog** (»Hitri pesek«): po koncu se odklene pot z 2/3 proračuna in hitrejšimi stražarji; lestvica `pot-2`.

### 2. Ghosti prijateljev in posnetki
- Najboljši tek vsakega igralca **po nivoju** (čas nivoja, `asc`) in **dnevni tek** se objavi prek `hub.saveGhost`
  (preberi `shared/README.md`; vzorec `games/motorist/` ali `games/krogla/`). Če obstoječi RPC-ji ne zadoščajo, dodaj
  `supabase/games/pescena-ura.sql` po vzoru `motorist.sql` (tabela `pescena_ghosts`, RPC `pescena_save_ghost`, zavrni
  nemogoče čase — krajše od par časa skriptne rešitve × 0,5 — in prevelike posnetke). Če imaš Supabase MCP orodja, ga
  poženi kot migracijo in preveri `get_advisors` (security + performance); sicer napiši v `PROGRESS.md`, kaj mora
  uporabnik pognati.
- V vadbi in Poti izbereš ghosta: **svoj najboljši**, **najhitrejši prijatelj** ali **igralec z lestvice** (do 3
  hkrati, vsak v svoji barvi z imenom, prosojni, brez trkov; ghost je viden le, ko je na istem zaslonu — na robu
  zaslona puščica s smerjo in razdaljo v zaslonih).
- Na lestvici nivoja ob vsakem času gumb **»Poglej tek«** (`?replay=`), predvajanje s hitrostjo ×1/×2/×4 in
  premikom po časovnici.

### 3. Dnevni stolp
- `hub.dailySeed()` → **generator** sestavi kratek nivo (**6–8 zaslonov**, 2–4 min) iz **knjižnice sob**
  (`rooms.js`: ročno narejeni zasloni z oznakami vhodov/izhodov, težavnosti, teme in potrebnih gibov; vzemi jih tudi
  iz nivojev 1–8). Na koncu kratek dvoboj ali stikalo izhoda. Stražarji in vrči iz seeda.
- Vsak generiran stolp mora preveriti **bot** (iskanje po makro ukazih ali po grafu stanj sob) — če ga ne reši,
  generator vzame naslednje seme podseme (deterministično, enako za vse). Test: 300 semen → vsi rešljivi, trajanje
  v mejah.
- Ura: lasten proračun (par × 1,5). Rezultat: **čas** (`asc`); šteje **prvi poskus** (shranjen prek `hub.writeSave`,
  velja na vseh napravah), nadaljnji so vadba. `hub.reportGame({ daily: true, … })`.
- Kartica dnevnega stolpa na vrhu menija z najboljšim časom prijateljev danes in ghostom najhitrejšega.

### 4. Kozmetika v trgovini
- Nov vnos v `GAME_SLOTS`, `GAME_NAMES` in `GAME_ICONS` (`shared/cosmetics.js`) za `pescena-ura` (npr.
  `['outfit', 'blade', 'trail']`): **oblačilo Ile** (vsaj 6 barvnih shem tunike in rute), **meč** (vsaj 5: bron,
  obsidian, steklo, kost, zlati zobnik), **sled** (pesek, iskre, cvetni listi — tanka, le pri teku in skoku).
  `GAME_ITEMS` z `value.swatch` / `value.icon` za predogled v trgovini; v igri jih nariši v paleti igre.
  Opremljeni predmeti so vidni pri ghostih in v predvajanih posnetkih (`cosmetics.gameItemOf`).
- SQL katalog: `node tools/shop-sql.mjs --write` (blok GAME_ITEMS v `schema.sql`), preveri test kataloga.

### 5. Hub
- **Dosežki (novi):** `strehe` (končaj nivo 5), `kolesje` (končaj nivo 6 po nevarni poti), `pesek-premagan` (porazi
  Mojstra Praha), `ura-obrnjena` (končaj pot 1–8), `pol-ure` (pot 1–8 z več kot 15 min ure), `hitri-pesek` (končaj
  2. krog), `dnevni-stolp` (končaj dnevni stolp), `lovec-ghostov` (premagaj ghosta prijatelja na nivoju).
- **XP:** +15 za vsak nov končan nivo 5–8, +60 za Mojstra Praha, +25 za dnevni stolp, +10 za premaganega ghosta
  prijatelja (največ 3 na dan).
- `hub.reportEvent`: `pescena-ura:boss`, `pescena-ura:finish`, `pescena-ura:daily`, `pescena-ura:ghost-beat`; nove
  naloge v `games.json` (npr. m »Končaj dnevni stolp Peščene ure«, h »Porazi Mojstra Praha«).

### Testi (dopolni `tests/pescena-ura.js`)
- Nove mehanike: premične ploščice (nosijo Ilo in stražarje, oprijem roba premične ploščice), tehtnica, veter, rastoči
  pesek; Peščenjak; vse faze Mojstra Praha (z nesmrtnostjo in s skriptno rešitvijo brez nje).
- Skriptne rešitve za nivoje 5–8 in celo pot (1–8) pod mejo proračuna; 2. krog rešljiv.
- Pretvorba starih shranjenih poti; lestvice `pot`, `pot-2`, `pot-1-4`.
- Dnevni stolp: determinizem iz semena, 300 semen rešljivih, trajanje v mejah, prvi poskus šteje.
- Ghost API: kodiranje/dekodiranje, preverjanje velikosti, zavrnitev nemogočih časov (če si dodal SQL).

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija igre: načrt s kljukicami, dnevnik,
»Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja.
2. `shared/README.md` — API, zlasti ghosti, `game_saves` in »Predmeti za posamezne igre«.
3. `games/pescena-ura/README.md` in kodo 1. dela.
4. `games/motorist/` ali `games/krogla/` — ghosti prijateljev in z lestvice; `supabase/games/motorist.sql` — vzorec RPC-ja.

### Tehnično
- Ista pravila kot v 1. delu: brez build koraka, ES moduli, relativne poti, slovenščina, `shared/` za vse hub stvari,
  logika brez DOM-a s testi, `hub.reportGame` po vsaki odigrani igri (pot, vadba ne, dnevni stolp da).
- Offline način mora delovati (ghosti prijateljev v offline adapterju, dnevni stolp iz semena).
- Kenney: ne (enako kot v 1. delu); zvoki iz `kenney_impact-sounds.zip`, če so bili v 1. delu uporabljeni, ostanejo.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri, v trgovini in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni (tudi vsi obstoječi testi).
4. Ročno odigraj vsaj nivo 5 in fazo 1 šefa; z `?debug=1`/`?demo=1` preveri nivoje 5–8, vse faze Mojstra Praha,
   zaključno sekvenco, 2. krog, dnevni stolp (prvi poskus šteje, drugi je vadba), pretvorbo stare shranjene poti.
5. Ghosti: svoj, prijateljev in z lestvice (offline ghost adapter); »Poglej tek« z lestvice; kozmetika se vidi v
   trgovini, v igri, pri ghostih in v posnetku.
6. Izgled na **telefonu (375×812 portret in 812×375 pokrajinsko)** in **namizju**: posnemi zaslone, preglej in popravi.
7. Posodobi `games.json` (naloge), `PROGRESS.md`, `games/pescena-ura/README.md` (nivoji 5–8, nove mehanike, šef,
   dnevni stolp in knjižnica sob, ghosti, kozmetika), korenski `README.md` in **stanje prompta**: vrstica na vrhu → ✅
   s commitom, vrstica v `prompts/README.md` (in seznam »Kaj lahko poženem zdaj«), oznaka pri točki 75 v `PREDLOGI-IGER.md`.
8. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

### Na koncu: posodobi naslednji prompt
Dopolni **`prompts/64-pescena-ura-urejevalnik.md`** (razdelek »Spoznanja«): knjižnica sob in generator, nove ploščice in
mehanike v formatu nivoja, SQL ghostov (ključi nivojev), kaj ni bilo narejeno.

V končnem odgovoru kratko povzemi: kaj je narejeno, kaj moram narediti v Supabaseu (`pescena-ura.sql`, `schema.sql`
za trgovino), kaj ni bilo preverjeno in kaj si dopolnil v promptu 64.
