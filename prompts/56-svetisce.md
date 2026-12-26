# Prompt za AI agenta: Pot v svetišče — sedem preizkušenj v slogu C64 (nova igra, 1. del)

> **Stanje:** ✅ izvedeno 4. 12. 2026 (commit `85cc83f`); 2. del (prompt 57) opuščen

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/56-svetisce.md in ga v celoti izvedi.«**
>
> Ozadje: točka 73 v `PREDLOGI-IGER.md` (ideja sodelavca). Vnos `svetisce` v `games.json` je zdaj `soon`.
> **Navdih je igralni občutek C64 klasike Aztec Challenge (1983):** zaporedje kratkih, zelo različnih preizkušenj
> na enem zaslonu, vsaka s svojo mehaniko, ena napaka = smrt in preizkušnja znova, po zadnji se vse ponovi hitreje.
> Kontrole, tempo, zgradba in retro videz naj bodo **čim bližje temu občutku**. **Ime, svet, junak, preizkušnje,
> grafika, glasba in napisi pa so naši**: ne posnemaj imena, naslovnice, likov, sprite-ov, melodij ali točnega
> zaporedja in postavitve zaslonov originala. Brez sklicevanja na Azteke, resnična ljudstva ali verske simbole.

---

## Igra

- **Ime:** Pot v svetišče
- **id / mapa:** `svetisce` → `games/svetisce/`
- **Kratek opis:** »Sedem preizkušenj do vrat svetišča: kopja, kamni, most, reka, pasti. Ena napaka in greš znova.«
- **Način:** `single` (dvoboj in party prideta v 2. delu, prompt 57) · **Igralci:** 1 · **Oznake:** `arkada`, `retro`, `daily`
- **Rezultat:** točke (več je bolje, `desc`, enota `točk`).

### Zgodba in svet (naše)
- Na otoku v megli stoji pozabljeno **Svetišče kamnitih mask**. Junak ali junakinja (**Iskalec**, izbira med dvema
  pikselnima likoma, enaka hitbox) mora po poti skozi dolino, po stopnicah, čez prepad in reko do vrat svetišča.
- Videz: izmišljena kultura z geometrijskimi kamnitimi maskami, mahom, slapovi, tropskim rastlinjem. Brez resničnih
  simbolov in pisav.

### Osnovna pravila (»arkadni« občutek)
- Igra je **zaporedje 7 preizkušenj** (spodaj). Vsaka je en zaslon (ali kratko pomikanje), traja 15–40 s.
- **Življenja:** 3. Vsaka napaka (zadetek, padec, ujet) = −1 življenje, kratka animacija smrti (kot na starih
  računalnikih: utripanje, padec iz zaslona) in **preizkušnja se začne znova**. Ob 0 je konec igre.
  Dodatno življenje pri 10.000 in nato vsakih 20.000 točk.
- **Točke:** vsak uspešen korak/izmik (npr. preskočeno kopje, prečkana deska) majhno število točk; bonus za končano
  preizkušnjo = preostali čas × faktor kroga; bonus »brez napake« za preizkušnjo.
- **Krogi:** po 7. preizkušnji se pokaže kratek »Vrata se odpro … a pot se ponovi« in začne **2. krog**: vse pasti so
  hitrejše in gostejše, faktor točk ×2, nato ×3 … (hitrost raste do zgornje meje v `balance.js`).
- **Časovna omejitev** na preizkušnjo (prikazana kot gorljiva bakla/trak): ko poteče, je to napaka.
- **Kontrole** (vse preizkušnje uporabljajo isti nabor): **← → gibanje, ↑ skok, ↓ sklon/počep** (+ WASD, Space = skok).
  Na telefonu štirje veliki gumbi (min. 64 px) spodaj: levo, desno, sklon, skok; brez potegov.
  Občutek mora biti »trd« kot na C64: skok ima fiksno parabolo (smeri med skokom ne spremeniš), hoja konstantna
  hitrost brez pospeška. To je namerno, ker na tem temelji tajming.

### Sedem preizkušenj (naše, vsaka svoj modul)
1. **Dolina kopij** — Iskalec hodi proti desni (ali stoji), z desne in leve priletijo kopja na **dveh višinah**
   (nizko → skoči, visoko → skloni se); kasneje dvojna (nizko + visoko z zamikom) in kopje, ki pade od zgoraj (umik).
   Pred metom kratek namig (metalec dvigne roko na robu zaslona), da je pošteno.
2. **Stopnice mask** — pogled s strani na stopnišče piramide, Iskalec se vzpenja stopnico za stopnico. Z vrha se
   kotalijo kamni: **majhne preskočiš**, **velike ne** — umakneš se v nišo ob stopnišču (vsakih nekaj stopnic) in
   počakaš. Kamni odskakujejo z različnim ritmom.
3. **Viseči most** — most iz desk nad prepadom; deske v vzorcu **počijo in padejo** (nekaj sličic prej se tresejo),
   vrnejo se po času. Nad mostom letijo ptice na višini glave (sklon). Tajming hoje in preskokov lukenj.
4. **Reka kamnov** — skakanje po kamnih v reki, ki se **potapljajo in dvigajo** v ritmu; iz vode skačejo ribe
   (zadetek = padec). Tok nosi plavajoče hlode, na katere lahko stopiš.
5. **Dvorišče padajočih kamnov** — z vrha zidu padajo kamni na dvorišče; **senca** na tleh pokaže, kam bo padel,
   in raste, dokler ne pade. Prečkaj dvorišče do vrat; kasneje kotaleči se kamni po tleh.
6. **Hodnik pasti** — notranjost svetišča: bodice iz tal, rezila iz sten in nihajoče kladivo, vse v svojih ritmih
   (deterministične periode z zamikom iz seeda). Treba je opazovati in iti v pravem trenutku.
7. **Vrata mask** — finale: pred vrati so **plošče s simboli**. Maska nad vrati pokaže zaporedje simbolov
   (3 + krog), ti stopiš na plošče v pravem vrstnem redu, medtem ko se strop počasi spušča (časovni pritisk).
   Napačna plošča = puščica iz stene (napaka).

### Načini
- **Pustolovščina:** cel arkadni tek (krogi, življenja), seme iz časa → vsakič malo drugačni ritmi.
  Lestvica »vse čase« (`hub.submitScore` s seedom npr. `pustolovscina`).
- **Dnevni pohod:** seme `hub.dailySeed()`, vsi imajo enake pasti in ritme; **en krog** (7 preizkušenj, 3 življenja).
  Šteje **prvi poskus** dneva (shranjen prek `hub.writeSave`, da velja na vseh napravah), nadaljnji so vadba.
  Rezultat: točke; pri enakih točkah krajši čas.
- **Vadba:** izbereš katerokoli preizkušnjo, ki si jo **že dosegel** (odklepi online), in izbereš krog (hitrost).
  Brez lestvice, brez kovancev (le XP za prvo uspešno opravljeno preizkušnjo na novi hitrosti).
- **Napredek online** (pravilo v `CLAUDE.md`): odklenjene preizkušnje za vadbo, najvišji dosežen krog, najboljši
  rezultat, statistika napak po preizkušnji in dnevni poskus → `shared/progress.js` (`cloudSync`, vzorec
  `games/skoki/cloud.js`). Lokalno samo zvok, CRT filter in izbira lika.

### Tehnika
- **Logika ločena od izrisa.** Vsaka preizkušnja je modul `trials/<id>.js` z enakim vmesnikom:
  `init({ rng, round, speed }) → state`, `step(state, input) → state` (fiksen korak 60 Hz, `input` = bitna maska
  tipk), `state.status ∈ 'play' | 'fail' | 'done'`, `state.events` (za točke in zvok), `draw(ctx, state, t)` v
  ločenem `trials/<id>.draw.js`. Logika brez DOM-a, brez `Math.random` (samo `hub.rng` iz seeda) → testi v Node.
- **Vmesnik za vstavitev:** `play(opts) → Promise<rezultat>` za posamezno preizkušnjo ali cel tek, da jo lahko
  kasneje uporabi Dnevni troboj (točka 66) in 2. del (dvoboj). Opiši v `games/svetisce/README.md`.
- **Posnetek vnosov:** celoten tek je določen s seedom + zaporedjem vnosov. Snemaj vnose (RLE po korakih) za najboljši
  dnevni tek in ga shrani (velikost < 10 kB). V 2. delu bo to ghost in preverjanje; v tem delu dodaj vsaj
  `?replay=` predvajanje lastnega posnetka in test, da posnetek da enak rezultat.
- **Izris:** Canvas 2D, notranja ločljivost **320×200** (razmerje kot C64, široki slikovni točki ali kvadratne —
  odloči ob preizkusu, zapiši), celoštevilsko povečan, `image-rendering: pixelated`. **Paleta 16 barv** v slogu
  domačih računalnikov iz 80. let (določi jo sam v `palette.js`). Sprite-i so v repoju kot nizi/matrike pikslov v
  kodi (`sprites.js`, npr. 16×21 za lik), brez zunanjih slik. Animacije s 2–4 sličicami. Zgoraj vrstica HUD z
  velikimi pikselnimi številkami (lastna bitna pisava 8×8 v kodi): točke, krog, življenja, čas, ime preizkušnje.
- **Retro učinki (vklopljivo):** CRT (scanlines, rahla vinjeta, opcijsko ukrivljenje) — ločeno od nežnih črt v
  `ui.css`; »nalaganje« ob začetku (barvne proge ob robu 1 s, preskočljivo) kot pomežik nalaganju s kasete.
  Upoštevaj `prefers-reduced-motion` (brez utripanja in tresenja).
- **Zvok:** WebAudio sinteza v slogu **SID čipa** (3 glasovi: pulz s spremenljivo širino, trikotnik, šum; ADSR).
  Lastne kratke melodije: naslovna, med preizkušnjo tih ritem, fanfara za uspeh, »smrt«, konec igre. Zvoki: skok,
  korak, kopje, kamen, pok deske, pljusk, klik plošče. Gumb za utišanje (shrani lokalno). **Ne posnemaj melodij
  nobene obstoječe igre.**
- **Stran z drsniki** `?debug=1`: izbira preizkušnje in kroga, hitrost igre ×0,5/×1/×2, nesmrtnost, prikaz hitboxov,
  seme, vrednosti iz `balance.js` (hitrosti, periode, okna za tajming).
- **Poštenost:** vsaka pasti ima vidno opozorilo vsaj 0,4 s (v 1. krogu; v višjih manj, a nikoli pod 0,2 s).
  Generator ritmov ne sme ustvariti nerešljivega stanja — preveri ga **bot** (glej Testi).

### Postavitev zaslona
- **Telefon (375×812, portret):** igralno polje zgoraj čez celo širino (320×200 povečano), pod njim HUD, spodaj
  4 gumbi. `touch-action: none` na gumbih in platnu. Ležeče: polje na sredini, gumbi levo (← →) in desno (↓ ↑).
- **Namizje:** polje na sredini, kar se da veliko v celoštevilskem merilu.
- Meni v retro slogu: Pustolovščina, Dnevni pohod, Vadba, Lestvica (`ui.leaderboard`), Nastavitve (CRT, zvok, lik).
  Konec igre z `ui.results` (točke, krog, preizkušnja, kjer si padel, napake po preizkušnjah).

### Hub
- **Dosežki (vsaj 7):** `pot` (končaj prvo preizkušnjo), `vrata` (končaj vseh 7), `drugi-krog` (pridi v 2. krog),
  `brez-napake` (končaj krog brez izgubljenega življenja), `most-hitro` (prečkaj most v manj kot 10 s), `spomin` (Vrata mask v 3. krogu brez napake), `dnevni` (končaj dnevni pohod).
  Imena in pogoje lahko izboljšaš, zapiši jih v README igre.
- **XP (`hub.awardXp`):** 10 za odigran tek, +5 za vsako opravljeno preizkušnjo (največ 35), +30 za končan krog,
  +30 za dnevni pohod.
- **`hub.reportGame({ won, players: 1, score, daily })`** po vsakem teku (`won` = končan vsaj 1. krog).
- `hub.reportEvent`: `svetisce:trial` (opravljene preizkušnje), `svetisce:round` (dosežen krog), `svetisce:clean`
  (krog brez napake), `svetisce:score`.
- **Naloge** v `games.json`: e »Odigraj Pot v svetišče«, m »Opravi 5 preizkušenj v enem teku«, h »Končaj dnevni
  pohod brez izgubljenega življenja«, w »Opravi 30 preizkušenj ta teden«.

### Kenney asseti
**Kenney: ne za grafiko in glasbo**, ker je bistvo C64 občutek (lastni pikselni sprite-i in SID-zvok iz kode sta bližje
cilju kot katerikoli paket). **Neobvezno:** [Interface Sounds](https://kenney.nl/assets/interface-sounds) za klike v
meniju — samo če zip obstaja v `D:/Git/Brainstorm/kenney/`, sicer sintetiziran klik. Brez zipa delo ne čaka.

### Moduli (predlog)
`balance.js` (vse številke po krogih), `palette.js`, `font.js` (bitna pisava), `sprites.js`, `trials/` (7 × logika +
izris), `run.js` (zaporedje preizkušenj, življenja, krogi, točke), `score.js`, `replay.js` (snemanje/predvajanje
vnosov), `bot.js` (za teste in `?demo=1`), `input.js` (tipke, gumbi, bitna maska), `audio.js` (SID-slog), `crt.js`,
`cloud.js` (napredek), `ui-game.js` (meni, HUD, konec), `game.js` (vstop).

### Testi (`tests/svetisce.js`, vključi v `tests/tests.js`)
- Determinizem: isti seed + isti vnosi → isti hash stanja (vsaka preizkušnja in cel tek).
- Vsaka preizkušnja: brez vnosa pride do napake ali časovne omejitve (ni »zastonj« prehoda); ročno sestavljeni
  zaporedji vnosov uspeh in neuspeh.
- **Bot** (pozna prihodnje stanje iz simulacije, išče vnose korak naprej) opravi vsako preizkušnjo v 1.–3. krogu na
  vsaj 98 % od 200 seedov → ritmi so rešljivi. Opozorila pasti ≥ najmanjšega časa.
- Točke, bonusi, dodatna življenja, prehod v naslednji krog, konec igre.
- Posnetek: snemanje → predvajanje da enak rezultat; velikost posnetka pod mejo.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija za to igro: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja.
2. `shared/README.md` — API (`hub`, `room`, `ui`) s primeri; `shared/progress.js`.
3. `games/reakcija/` — referenčna igra (solo z dnevnim seedom + multiplayer s prenosom hosta).
4. `games/ustavi-uro/` — majhna igra z dnevnim izzivom; `games/skoki/cloud.js` — napredek online.

### Tehnično
- Igra v `games/svetisce/`, **brez build koraka**, ES moduli, relativne poti, besedila v slovenščini.
- `<body class="mg">`, `<link rel="stylesheet" href="../../shared/ui.css">` in `../../shared/cosmetics.css`, svoj CSS le za posebnosti igre.
- `import { hub, ui } from '../../shared/hub.js'`; `await hub.init({ gameId: 'svetisce' })`; `ui.header({ title })`.
- Uporabi `shared/` za profil, XP (`hub.awardXp`), dosežke (`hub.unlock`), lestvice (`hub.submitScore`,
  `ui.leaderboard`), dnevni seed (`hub.dailySeed`, `hub.rng`), konec igre (`ui.results`), `ui.toast`, `ui.modal`, `ui.countdown`.
- **Po vsaki odigrani igri pokliči `hub.reportGame({ won, players, score, daily })`** (kovanci, niz dni, dnevne
  naloge). Posebne dosežke za naloge sporoči s `hub.reportEvent('svetisce:<ime>', vrednost)`; igra v `games.json`
  doda svoje predloge nalog (`quests`). Igralce prikazuj z `ui.who(p)` / `ui.avatar(p)`.
- Lastne tabele niso potrebne (napredek v `game_saves`, lestvice prek huba). Če jih vseeno rabiš:
  `supabase/games/svetisce.sql` (idempotentno, RLS vklopljen, predpona `svetisce_`). Če imaš Supabase MCP orodja,
  ga poženi kot migracijo in preveri `get_advisors` (security + performance); sicer napiši v `PROGRESS.md`, kaj mora
  uporabnik pognati.
- Čisto logiko daj v ločene module brez DOM-a in dodaj teste v `tests/tests.js`.
- Telefon (portret, 375 px) in namizje.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni (tudi vsi obstoječi testi).
4. Ročno odigraj vseh 7 preizkušenj (z `?debug=1` tudi 2. in 3. krog), dnevni pohod (prvi poskus šteje, drugi je
   vadba), vadbo in konec igre; preveri `?offline=1` in `?replay=`.
5. Izgled na **telefonu (375×812)** in **namizju**: posnemi zaslone, sam jih preglej in popravi, kar je neurejeno.
   Preveri, da so gumbi na telefonu dovolj veliki in da se tajming na dotik zdi pošten.
6. V `games.json` spremeni vnos `svetisce` iz `soon` v **`live`** (opis, oznake, naloge; preveri, da test sheme uspe).
7. Posodobi `PROGRESS.md`, napiši `games/svetisce/README.md` (kontrole, preizkušnje, vmesnik preizkušnje in
   `play(opts)`, posnetek, `balance.js`), posodobi korenski `README.md` in **stanje prompta**: vrstica na vrhu → ✅
   s commitom, vrstica v `prompts/README.md` (in seznam »Kaj lahko poženem zdaj«: odstrani 56, dodaj 57), oznaka pri
   točki 73 v `PREDLOGI-IGER.md`.
8. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

### Na koncu: posodobi naslednji prompt
**`prompts/57-svetisce-dvoboj.md`** je že napisan. Dopolni ga s spoznanji iz tega dela: dejanska imena modulov in
funkcij, vmesnik preizkušnje, format posnetka, izmerjene hitrosti po krogih, kaj ni bilo narejeno ali je bilo
spremenjeno. Popravi stolpec »Predpogoj« v kazalu (56 ✅).

V končnem odgovoru kratko povzemi: kaj je narejeno, kako igrati, kaj (če kaj) moram narediti v Supabaseu,
kaj ni bilo preverjeno in kaj si dopolnil v promptu 57.
