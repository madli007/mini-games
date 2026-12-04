# Prompt za AI agenta: Peščena ura — urejevalnik ječ, ječe skupnosti, ječa tedna (3. del)

> **Stanje:** ⬜ čaka — predpogoj 62 (63 priporočen: knjižnica sob, nove ploščice, ghosti prijateljev)

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/64-pescena-ura-urejevalnik.md in ga v celoti izvedi.«**
>
> Ozadje: točka 75 v `PREDLOGI-IGER.md`. Igra `games/pescena-ura/` (prompt 62, po možnosti tudi 63) ima nivoje kot
> podatke (mreža zaslonov 10 × 3, povezave, ploščice, stražarji, stikala ↔ vrata, kontrolna točka, izhod),
> `validateLevel`, skriptne rešitve v makro jeziku, posnetek vnosov in ghoste. Ta del doda **urejevalnik**, s katerim
> igralci delajo svoje ječe, in **ječe skupnosti** v Supabaseu (infrastruktura po vzoru Krogle in Motorista).
> Pravilo velja še naprej: vse naše, nobene ječe ne preriši po originalu (tudi primeri v urejevalniku ne).
>
> **Spoznanja iz 1. in 2. dela:** _(dopolnita jih izvajalca promptov 62 in 63: format nivoja, validator, ploščice in
> objekti, makro jezik, knjižnica sob, ključi ghostov, odstopanja.)_ Pred začetkom preberi `games/pescena-ura/README.md`
> in sekcijo igre v `PROGRESS.md`; če se kaj spodaj ne ujema z dejansko kodo, velja koda in to zapiši.

---

## Kaj dodaš

### 1. Urejevalnik (`games/pescena-ura/editor.html` ali način `?edit=1`)
- **Zemljevid zaslonov** (levo/zgoraj): mreža zaslonov ječe, dodaj/briši zaslon, povezave se nastavijo samodejno po
  sosedstvu na zemljevidu (ročni izjemi: enosmerni padec, skrivni prehod — če format to dovoli). Največ **24 zaslonov**.
- **Urejanje zaslona:** paleta ploščic in objektov (tla, zid, steber, rahla/sipka tla, bodice, rezila z zamikom,
  stikala, vrata, izhod, peščeni slap, vrči, meč, kontrolna točka, start, stražarji z vrsto in smerjo; iz 63 tudi
  premične ploščice, tehtnice, veter — če obstajajo). Klik/dotik postavi, desni klik / dolg pritisk briše, čopič in
  polnjenje vrstice. **Povezovanje stikalo → vrata** z vlečenjem (črta med njima, tudi čez zaslone).
- **Lastnosti objekta** (panel): zamik rezil, čas zapiranja vrat, zdravje/vrsta stražarja, vsebina vrča.
- **Razveljavi/uveljavi** (Ctrl+Z/Y, gumba na telefonu), kopiraj/prilepi zaslon, zrcaljenje zaslona.
- **Preizkusi** (gumb ali T): igranje od izbranega zaslona ali od starta, z nesmrtnostjo ali brez, vrnitev v
  urejevalnik na isto mesto. Prikaz napak validatorja na zemljevidu (rdeč zaslon, opis napake ob kliku).
- Model urejevalnika (operacije, razveljavi, serializacija) je **modul brez DOM-a** s testi.
- Telefon: urejevalnik mora biti uporaben na tablici in v pokrajinskem telefonu (veliki gumbi, povečava zaslona);
  v portretu telefona je dovolj, da pokaže sporočilo »Obrni telefon« in ostane brez napak.

### 2. Objava in preverjanje
- **Objava je mogoča le, ko avtor ječo sam prepleza** od starta do izhoda **brez nesmrtnosti** v urejevalnikovem
  preizkusu: shrani se **posnetek vnosov** tega teka (`dev` posnetek) in njegov čas (`dev_ms`). Ob nalaganju igra
  posnetek predvaja v simulaciji in preveri, da res pripelje do izhoda (če ne — ječa je neveljavna, npr. ob spremembi
  fizike; prikaži jo kot »potrebuje popravek«).
- Ura ječe skupnosti: `dev_ms × 2` (najmanj 2 min, največ 15 min).
- **Deljenje brez strežnika:** ječa kot koda v URL-ju (`?jeca=<base64url stisnjen JSON>`, kompresija s
  `CompressionStream` kjer obstaja, sicer brez); omejitev dolžine, preverjanje validatorja ob nalaganju.

### 3. Ječe skupnosti (Supabase)
- Razširi `supabase/games/pescena-ura.sql` (ali ga ustvari) po vzoru »PROGE SKUPNOSTI« v `supabase/games/krogla.sql`
  in `motorist.sql`:
  - `pescena_custom_levels` (id, avtor, ime, opis, hash, podatki `jsonb`, `dev_ms`, `dev` posnetek, težavnost po
    oceni avtorja, čas objave, število preplezanj, všečki), berejo prijavljeni, avtor briše svoje; objava/posodobitev
    **samo prek RPC** `pescena_publish_level` (omejitev velikosti, število objav na dan, ime 3–40 znakov, preverjanje
    oblike).
  - `pescena_custom_plays` (en zapis na igralca in ječo: najboljši čas, končano da/ne) → števec in lestvica ječe;
    neobvezno `pescena_custom_likes`.
  - Ghost najboljšega na ječi prek ghostov iz 63 (ključ `custom:<id>`) — preveri, da RPC to dopušča, sicer ga razširi.
  - Če imaš Supabase MCP orodja, poženi kot migracijo in preveri `get_advisors` (security + performance); sicer napiši
    v `PROGRESS.md`, kaj mora uporabnik pognati.
- **Brskalnik ječ** v meniju igre (»🏺 Ječe skupnosti«): seznam s filtri (novo, priljubljeno, najbolj igrano, moje,
  prijateljev), predogled zemljevida zaslonov, ime avtorja z `ui.who`, rekord, všeček, »Igraj«, »Uredi kopijo«.
- **Ječa tedna:** izbere jo seed tedna (ISO teden, Europe/Ljubljana) med ječami z vsaj N preplezanji in veljavnim
  `dev`; lastna lestvica tedna (`seed = 'week:<leto-teden>'`), kartica na vrhu menija. Offline: ječa tedna iz uradnih
  nivojev ali knjižnice sob.
- Offline način: ječe skupnosti v lokalnem adapterju (lastne objavljene ječe in nekaj vzorčnih, ki jih **narediš
  sam** v urejevalniku in priložiš kot podatke).

### 4. Hub
- **Dosežki:** `arhitekt` (objavi ječo), `priljubljena-jeca` (tvojo ječo je preplezalo 5 drugih), `tedenski-mojster`
  (najboljši čas ječe tedna ob tvojem zadnjem ogledu — brez strežnika »top 3«), `raziskovalec` (prepleza 10 ječ
  skupnosti).
- **XP:** +20 za prvo objavo, +5 za vsako preplezano tujo ječo (največ 5 na dan).
- `hub.reportGame` po vsakem preplezanju ječe skupnosti (`daily: false`); `hub.reportEvent`: `pescena-ura:publish`,
  `pescena-ura:custom` (preplezana ječa skupnosti); naloge v `games.json` (m »Prepleza ječo skupnosti«, w »Prepleza
  5 ječ skupnosti ta teden«).

### Testi (dopolni `tests/pescena-ura.js`)
- Model urejevalnika: postavi/briši, povezave stikal, razveljavi/uveljavi, serializacija ↔ format nivoja.
- Validator na ječah iz urejevalnika (napačne povezave, manjkajoč izhod, nedosegljiva vrata).
- `dev` posnetek: predvajanje pripelje do izhoda; pokvarjen posnetek → »potrebuje popravek«.
- Deljenje prek URL-ja: kodiranje ↔ dekodiranje, omejitev dolžine, zavrnitev neveljavnih podatkov.
- Ječa tedna: izbor je determinističen iz tedna in seznama.
- Vzorčne ječe so veljavne in njihovi `dev` posnetki pridejo do izhoda.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca.** Ne ustavljaj se po fazah in ne sprašuj za potrditev vmesnih korakov.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija igre: načrt s kljukicami, dnevnik,
»Ni bilo preverjeno«).

### Najprej preberi
1. `CLAUDE.md` — pravila repoja.
2. `shared/README.md` — API, ghosti, `game_saves`.
3. `games/pescena-ura/README.md` in kodo 1. (in 2.) dela.
4. `games/krogla/` in `games/motorist/` — urejevalnik, deljenje, skupnostne proge, proga tedna;
   `supabase/games/krogla.sql` in `motorist.sql` (razdelek »PROGE SKUPNOSTI«) — vzorec, ne kopiraj kode, kjer jo lahko uvoziš.

### Tehnično
- Ista pravila kot prej: brez build koraka, ES moduli, relativne poti, slovenščina, `shared/` za vse hub stvari,
  logika brez DOM-a s testi, RLS na vseh novih tabelah, `security definer` le v shemi `private`.
- Offline način mora delovati (urejevalnik, deljenje prek URL-ja, ječe skupnosti v lokalnem adapterju).
- Kenney: ne (urejevalnik riše ploščice iz istih funkcij kot igra).

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri, urejevalniku in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni (tudi vsi obstoječi testi).
4. V urejevalniku sam naredi ječo z vsaj 6 zasloni (stikala, vrata, stražar, pasti), jo preizkusi, prepleza, objavi
   (offline in, če je mogoče, na Supabase z `?igralec=2` za drugega igralca), odpri prek `?jeca=`, prepleza kot drug
   igralec, preveri lestvico ječe, všeček, ghost in ječo tedna.
5. Izgled urejevalnika na **namizju**, **tablici (768×1024)** in **telefonu pokrajinsko (812×375)**; portret telefona
   pokaže sporočilo brez napak. Posnemi zaslone, preglej in popravi.
6. Posodobi `games.json` (naloge), `PROGRESS.md`, `games/pescena-ura/README.md` (urejevalnik, deljenje, ječe
   skupnosti, ječa tedna, SQL), korenski `README.md` in **stanje prompta**: vrstica na vrhu → ✅ s commitom, vrstica v
   `prompts/README.md` (in seznam »Kaj lahko poženem zdaj«), oznaka pri točki 75 v `PREDLOGI-IGER.md`.
7. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, kako uporabljati urejevalnik, kaj moram narediti v Supabaseu
(`pescena-ura.sql`) in kaj ni bilo preverjeno.
