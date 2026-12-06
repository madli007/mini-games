# Prompt za AI agenta: Herodle — zgodbe ekip in holo karte 📖✨

> **Stanje:** ⬜ čaka — predpogoj 42 ✅ (1. del točke 71 v `PREDLOGI-IGER.md`). Neodvisen od 67, 68, 69 in 71; če so že
> narejeni, upoštevaj njihove načine (vsi načini iz `EVERY_MODE_IDS` polnijo Herodex).

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/70-herodle-zgodbe-karte.md in ga v celoti izvedi.«**
>
> Ozadje: Herodex 📖 (prompt 42) ima stopnje 👁️ / 🥉 / 🥈 / 🥇, polnjenje iz zgodovine, mejnike, filtre, razdelek »Ekipe«
> (`byTeam`), dosežek `zlata-ekipa` in tabelo `herodle_collection` (pisanje le prek `herodle_collect`). Zbirka zdaj le šteje.
> Ta prompt ji doda **cilj in nagrado**:
> 1. **Zgodbe ekip** — ko odkriješ vse like ene ekipe, se odklene kratek opis ekipe (naše besedilo) in grb ekipe,
> 2. **značke na profilu** za število odklenjenih ekip,
> 3. **holo karte** — lik na 🥇 dobi bleščečo kartico, ki jo lahko deliš kot sliko (canvas, brez uradnih slik).
>
> **Obstoječe se ne spremeni**: stopnje, mejniki, kovanci za mejnike, `zlata-ekipa`, filtri in prikaz neodkritih ostanejo
> enaki; nič od tega ne izda imena neodkritega lika.

---

## Kaj se spremeni pri vnosu igre
- Novi dosežki (spodaj) in naloga v `games.json`; kratek opis lahko omeni zgodbe ekip.
- Nove značke v `shared/cosmetics.js` (hub, slot `badge`).

---

## 1. Zgodbe ekip 📜

- Nova datoteka `games/herodle/teams.js`: za **vsako ekipo z vsaj 3 liki** (trenutno 20: Avengers 30, Justice League 20,
  X-Men 12, Defenders 11, Guardians 10, Thunderbolts 9, Sinister Six 8, Bratovščina 7, Suicide Squad 7, Eternals 6,
  Teen Titans 6, Legion of Doom 6, Black Order 4, Fantastic Four 4, Young Avengers 4, Batova družina 4, Justice Society 4,
  Hydra 3, X-Force 3, Green Lantern Corps 3 — preveri s kodo, seznam se izračuna iz `heroes.js`) vnos:
  `{ team, emoji, color, story: [3 kratki stavki], unsure?: true }`.
  - **Besedilo je naše**: 2–3 stavki (do ~280 znakov) o tem, kdo so, kaj jih povezuje, kakšen je njihov slog. Brez citatov,
    brez uradnih sloganov in opisov iz wikijev, brez spojlerjev novejših filmov/serij (nič »umre v …«). Pri dvomu raje splošno.
    Pisano za slovenskega igralca, v sedanjiku, z lahkim humorjem kot komentator igre.
  - `emoji` = grb ekipe (en emoji, ne zastava, ne logotip), `color` = barva grba (kontrast v vseh temah).
- Pod zgodbo **dejstva iz podatkov** (ne ročno): število likov, univerzum, razpon prvih stripov (»1963–2008«), koliko jih je v
  MCU, najbolj prepoznaven član (`fame`), skupni glavni nasprotnik, če ga ima več članov. Nič, česar podatki ne vedo.
- **Odklep:** ekipa je »odklenjena«, ko so **vsi** njeni liki vsaj 🥉 (odkriti). Funkcija v `collection.js`
  (`unlockedTeams(coll, heroes)`, poleg `goldTeams`); test.
- Prikaz v Herodexu: razdelek »Ekipe« postane mreža **kartic ekip** (grb, ime, `n/of`, trak napredka). Zaklenjena kartica:
  siv grb, »Odkrij še 3 like«, brez imen manjkajočih. Odklenjena: klik odpre zgodbo, dejstva in mrežo članov (žetoni, klik odpre
  »Dosje razkrit«). Ekipa z vsemi na 🥇 dobi zlat rob (obstoječi `zlata-ekipa`).
- **Trenutek odklepa:** po uganki, ki odklene ekipo, kratka animacija »📜 Nova zgodba: X-Men« (komentator + zvok iz `sound.js`,
  ob `prefers-reduced-motion` brez gibanja) z gumbom »Preberi«. Ob prvem zagonu po izvedbi (ko se zbirka dopolni iz zgodovine)
  se odklenjene ekipe zabeležijo **tiho** (en toast »Odklenil si 5 zgodb ekip«, ne 5 animacij).
- Ekipe, ki jih ima lik v `teams` kot drugotne, štejejo enako (lik je v več ekipah). Lik z `unsure` za ekipo: preveri, ali
  `heroes.js` to označuje; če je ekipa dvomljiva, lik ne šteje v pogoj (zapiši pravilo v README).

## 2. Značke na profilu 🏅

- Dosežki: `zgodba-1` »Prva zgodba« (1 ekipa), `zgodbe-5` »Kronist« (5), `zgodbe-10` »Arhivar ekip« (10), `zgodbe-vse`
  »Vse zgodbe« (vse ekipe z ≥ 3 liki). XP 15 na odklenjeno ekipo, kovanci prek mejnikov le pri `zgodbe-5/10/vse`
  (20 / 40 / 80, `hub.awardCoins(…, 'herodle-zgodbe', 'zgodbe-<n>')`, nagrada le enkrat — kot `herodex-ms`).
- Hub značke v `shared/cosmetics.js` (kind `badge`, `price: 0`, `unlock: { achievement: 'herodle:…' }`): npr. 📜 »Kronist«
  (`zgodbe-5`), 🛡️ »Arhivar ekip« (`zgodbe-10`), 🦸 »Legenda ekip« (`zgodbe-vse`). SQL blok prek `node tools/shop-sql.mjs --write`.
- **Grb v igri:** v Herodexu »Nastavi za moj grb« pri odklenjeni ekipi. Grb se pokaže ob imenu v »Prijatelji danes«, v primerjavi
  Herodexa s prijatelji in na holo karti. Shrani v sinhronizirano stanje igre (ne samo `localStorage`); prijateljem ga vrne
  razširjen `herodle_herodex_counts()` (dodaj polji `teams` = število odklenjenih in `emblem` = id ekipe; strežnik **ne** vrne
  seznama likov). Ker je vse »na časten način«, strežnik ne preverja, ali je ekipa res odklenjena.
- Naloga (preveri `shared/quests.js`, `from` = dan izvedbe): `w` »Odkleni novo zgodbo ekipe v Herodlu« →
  `herodle:team-story`, target 1. Dogodek `herodle:team-story` (times = število novih).

## 3. Holo karte ✨

- Lik na **🥇** ima v Herodexu in na kartici »Dosje razkrit« **holo različico**: prelivajoč sijaj (CSS `conic-gradient` /
  maska, premik po kazalcu ali nagibu naprave, kjer je na voljo brez dovoljenj), barve iz `palette` lika (`hints.js`).
  Ob `prefers-reduced-motion` je karta **mirna** (statičen preliv, brez sledenja). Liki pod 🥇 ostanejo navadni.
- **Redkost karte** iz podatkov (ne ročno): `fame 3` = ★★★ redka, `fame 2` = ★★ ne-pogosta, `fame 1` = ★ pogosta — obrnjeno od
  prepoznavnosti (manj znan lik = redkejša karta). Redkost se vidi kot okvir in je del deljenja.
- **Deli karto:** gumb »🖼️ Deli karto« nariše karto v `<canvas>` (npr. 600×840): ime, alter ego, univerzum, ekipe, prvi strip,
  paleta, simbol/emoji iz `hints.js`, redkost, datum in način, ko je bil lik uganjen na 🥇, grb igralca, »Herodle« in ime hub-a.
  **Brez uradnih slik, logotipov in citatov**; portret = stiliziran abstrakten motiv iz palete (in, če obstaja, SVG silhueta
  iz prompta 67 — ne pogojuj s tem). Deljenje prek `navigator.share({ files })`, kjer gre, sicer prenos PNG in kopija v odložišče.
  Pisava in emoji naj se izrišeta enako na Windows/Android (preveri; po potrebi emoji nadomesti z narisanim simbolom).
- Galerija: v Herodexu filter »✨ Holo« (samo 🥇) in števec »Holo karte 37/254«. Dosežek `holo-10` »Bleščeča zbirka« (10 holo),
  `holo-redka` »Redka najdba« (holo karta ★★★).
- Karta za deljenje **ne sme izdati** lika današnje uganke, ki ga igralec še ni rešil (karto lahko deli le za like na 🥇,
  torej že rešene — preveri tudi, da današnji dnevni lik ni v predlogih ali predogledih).

### Prioritete, če zmanjkuje časa
`unlockedTeams` + test → `teams.js` (20 zgodb, pregledane) → mreža ekip v Herodexu → odklep z animacijo in tiho dopolnjevanje
→ dosežki, značke, kovanci → holo karta v CSS → deljenje iz canvasa → grb (stanje + RPC) → naloga. Kar ne gre, zapiši v
`PROGRESS.md` pod »Ni narejeno«.

## Kenney asseti
Kenney: ne — grbi so emoji, karte se rišejo iz kode (canvas, CSS).

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija za ta prompt: načrt s kljukicami,
dnevnik, »Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja.
2. `shared/README.md` — API (`hub`, `ui`, kozmetika, dosežki, `progress.js`).
3. `games/herodle/README.md` (Herodex, trgovina) in kodo (`collection.js`, `herodex.js`, `heroes.js`, `hints.js`, `bonus.js`
   (kartica »Dosje razkrit«), `store.js`, `main.js`, `themes.css`, `game.css`, `supabase/games/herodle.sql` (prompt 42),
   `tests/herodle4.js`).
4. `prompts/42-herodle-zbirka.md` in v `PROGRESS.md` sekcijo prompta 42.

### Tehnično
- Vse v `games/herodle/` (+ značke v `shared/cosmetics.js`), **brez build koraka**, ES moduli, relativne poti, besedila v
  slovenščini. Uporabi obstoječe komponente (žeton lika, kartica, komentator, zvok, teme, `prefers-reduced-motion`). Dotik:
  veliki gumbi, `touch-action: manipulation`, brez hover-only (holo se odziva tudi na dotik/nagib, a deluje tudi brez).
- Napredek (odklenjene ekipe, nagrajeni mejniki, grb) **nikoli samo v `localStorage`** — prek obstoječe sinhronizacije
  (`herodle_state` / `game_saves`), odklepi se dajo vedno izračunati iz `herodle_collection`.
- SQL v `supabase/games/herodle.sql` (idempotentno, RLS, `security definer` s `set search_path = ''`, `revoke` od
  `public, anon`). Pri zamenjavah v SQL ne uporabljaj PowerShell `-replace` ali JS `replace` z nizom (pokvari `$$`); uporabi
  Edit. Če imaš Supabase MCP orodja, poženi kot migracijo in preveri `get_advisors` (security + performance); sicer v
  `PROGRESS.md` napiši, kaj mora uporabnik pognati.
- Testi (nova `tests/herodle7.js` ali naslednja prosta, vključena v `tests/tests.js`): vse ekipe z ≥ 3 liki imajo vnos v
  `teams.js` (in nobena drugega), zgodba ≤ 280 znakov in ne vsebuje imena člana, ki bi bil v zaklenjenem prikazu; `unlockedTeams`
  (meja 🥉, več ekip na lik, dvomljivi); redkost iz `fame`; mejniki se nagradijo enkrat; karta za deljenje se ustvari za vsak
  🥇 lik brez napake (canvas v `tests.html`). **Vsi obstoječi testi ostanejo zeleni.**

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni.
4. Offline (`?offline=1`, lokalni profil z zgodovino): tihi odklep ob prvem zagonu, odklep z animacijo po uganki (pripravi
   profil, ki mu manjka en lik ekipe), zaklenjena kartica ne izda imen, holo karta (tudi z `prefers-reduced-motion`), deljenje
   karte (PNG pregledaš sam), grb v »Prijatelji danes«.
5. S Supabaseom (testni profil): grb in število ekip vidi drug profil; `herodle_herodex_counts` ne vrne likov; značke se
   pojavijo v garderobi po dosežku.
6. Izgled na **telefonu (375×812)** in **namizju**, vse teme; posnemi zaslone, sam jih preglej in popravi, kar je neurejeno.
   Preberi vseh 20 zgodb na glas — naj zvenijo naravno in so pravilne.
7. Posodobi `games.json` (dosežki, naloga; test sheme uspe), `PROGRESS.md`, `games/herodle/README.md` (zgodbe, značke, grb,
   holo, pravilo odklepa) in `../herodle.md`.
8. Testne profile in njihove vrstice v produkcijski bazi na koncu **izbriši**.
9. Stanje tega prompta v `prompts/README.md` (tudi »Kaj lahko poženem zdaj«), na vrhu prompta in v `PREDLOGI-IGER.md`
   (točka 71: 1. del ✅).
10. **Commit** na `main` z opisnim sporočilom. Ne pushaj. Po koncu ustavi strežnik in zapri zavihke.

V končnem odgovoru kratko povzemi: kaj je narejeno, koliko zgodb je odklenjenih na testnem profilu, kako se deli karta, kaj
moram narediti v Supabaseu in kaj ni bilo preverjeno.
