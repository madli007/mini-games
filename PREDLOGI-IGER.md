# Predlogi iger za skupni hub (GitHub Pages + Supabase)

## Pregled stanja (posodobljeno 5. 12. 2026)

**Oznake pri točkah:** ✅ narejeno · 🟡 delno narejeno · 📝 prompt napisan, čaka · ⬜ samo ideja.
Vsi prompti, njihovo stanje in vrstni red: **[`prompts/README.md`](prompts/README.md)**.
Popravki obstoječih iger in portala (pregled 21. 12. 2026): **[`POPRAVKI.md`](POPRAVKI.md)**.

| Igra | Stanje | Kje |
|---|---|---|
| Hub, trgovina, kovanci, naloge | ✅ | prompta 01, 02 |
| Reakcija (demo) | ✅ | `games/reakcija/` |
| Alu Pinball (kopija) | ✅ | `games/pinball/` |
| 8. Potapljanje ladjic | ✅ | `games/ladjice/` |
| 15. Hrčkova krogla (+ urejevalnik, proge skupnosti, naključne proge) | ✅ (dirka v živo: `games/dirka/`) | `games/krogla/` |
| Rušilec (party arena Krogle) | ✅ | `games/rusilec/` |
| 19. Zaporedje | ✅ | `games/zaporedje/` |
| Herodle (izven tega seznama, `../herodle.md`) | 🟡 faze 1–3 ✅, novi MCU liki in težavnost tedna ✅ (41), ✅ dvoboj in TV pogled (15), ✅ Herodex + vadba + statistika dneva + trgovina (42), ✅ način Skupine (43), ✅ novi dnevni načini (67, 68), ✅ nadgradnja Skupin (69), ✅ zgodbe ekip in holo karte (70, 1. del ideje 71), ✅ sezone in liga tedna (71) | `games/herodle/` |
| 40. Dirka frnikol | 🟡 1. del ✅, 📝 2.–4. del | `games/frnikole/` |
| 36. Smučarski skoki | ✅ vse tri faze (tekma, dnevni izziv, letalnica, svetovni pokal, kariera, oprema v trgovini), prave skakalnice ✅ | `games/skoki/`, prompti 11, 12, 29, 13 |
| 37. Hrčkov minigolf | 🟡 | prompt 10 (JS); Godot različica Minigolf 3D ✅ (prompt 80) |
| 41. Druga pinball miza (Božični pinball) + več igralcev | 🟡 | prompti 22 ✅ (motor), 23 ✅ (miza), 24 ✅ (pravila), 25 (več igralcev) čaka |
| 3. Lane wars skozi dobe | ✅ | velika serija, 14/14 ([načrt](prompts/lane-wars/NACRT.md)); igra proti AI čez pet dob s kovačnico, rudnikom in dnevnim izzivom v `games/lane-wars/` je v živo, z zemljevidi z 1–3 stezami in zastavo, tremi ljudstvi, kampanjo s 25 bitkami, drevesom znanja, dvobojem 1v1, glasbo in posnetki zvokov, vodičem, priročnikom in kozmetiko |
| 16. Tarče (aim trainer) | 📝 | prompt 27 |
| 6. Motorist (fizikalni trial) | ✅ 1.–3. del (dirka v živo, sezona, trgovina), turnirji, naključne proge | `games/motorist/` (prompti 32, 33, 34, 54, 55) |
| 61. Kresnik (klasični 2D platformer) | 📝 | prompti 36–39 |
| 62. Gneča (top, vrata z množitelji, horde) | ✅ (tudi Tovarna, Zima, trgovina; brez multiplayerja) | `games/gneca/` (prompta 40 in 44) |
| 18. Ustavi uro | ✅ | `games/ustavi-uro/` (prompt 28) |
| 64. Adventni koledar (+ dnevnik iger) | ✅ | prompt 49 (`d2d3102`) |
| 65. Letni povzetek | ✅ | `recap.html` (prompt 50, `965d691`) |
| 10. Avtomobilčki (RC dirke po stanovanju) | 📝 | prompti 51–53 |
| 73. Pot v svetišče (C64 slog) | ✅ (11 preizkušenj, kozmetika; brez multiplayerja in ghostov) | `games/svetisce/` (prompta 56 in 57) |
| 58. Alu obramba (aluminijasta tovarna) | ✅ (`475a09e`, `db189d6`, `02134d4`, `789d0d7`) | `games/alu-obramba/` (prompti 81–84) |
| 74. Letalska patrulja (C64 slog, izvedba točke 29) | ✅ 1. in 2. del (`aa3c06c`, `445eb3f`) | `games/patrulja/` (prompta 58, 59) |
| 72. Kamnito kolo (C64 slog) | ✅ 1. del (`4dd3b93`), 2. del (`fe8bd82`) | `games/kolo/` (prompt 60), prompt 61 |
| 77. Arkana (zbirateljska igra s kartami, paketki, trgovanje) | ✅ | `games/arkana/` (72–77 ✅) |
| 83. Nočna straža (taktika s kartami, samo za enega igralca) | 🟡 prototip (`73f75f5`), čaka odločitev | [`prompts/nocna-straza/NACRT.md`](prompts/nocna-straza/NACRT.md) (velika serija), `prototypes/nocna-straza/` |
| 5 in 59. Aluminijada (N29, prej Topovi na terenu) | ✅ | `games/aluminijada/`, [načrt](prompts/aluminijada/NACRT.md), 17/17 (30 orožij, dvanajst prizorišč, cela kampanja s 30 misijami); urejevalnik kart, dnevni izziv, naloge, trgovina in glasba |
| Vse ostale točke | ⬜ | — |

## Osnova: hub repo

```
/index.html            ← dashboard (seznam iger, profil, skupna lestvica, aktivni lobbyji)
/shared/supabase.js    ← prijava, nickname/avatar, leaderboard, lobby/room code, realtime kanali
/shared/ui.css         ← skupen retro izgled
/games.json            ← register iger (ime, slika, št. igralcev, tag)
/games/pinball/index.html
/games/ladjice/index.html
...
```

- **Prvi prompt** naredi samo hub in `shared/`. Vsak naslednji prompt se potem glasi nekako tako: »naredi igro X v `/games/x/`, en HTML, brez build koraka, uporabi `shared/supabase.js`, dodaj vnos v `games.json`«. Tako ostane vsaka igra res »single prompt«.
- **Supabase**: za vse do 10 igralcev v realnem času sta dovolj Realtime *broadcast* in *presence*. Za poteze, lestvice in persistentne igre pa uporabiš tabele.
- **Pomembno**: GitHub Pages je statičen, zato je anon key javen. RLS mora biti obvezno vklopljen. Pri igrah v realnem času je eden od igralcev host in preverja pravila, ker strežnika ni.
- **Skupen profil**: XP, ki se nabira čez vse igre, in dosežki. To da hubu občutek, da je ena celota.

## Predlogi iger

Zahtevnost: ★ = lahko v enem promptu, ★★ = en prompt z multiplayerjem, ★★★ = bolje 2–3 prompti.

### Strategije v stilu Travian / Tribal Wars

1. ⬜ **Plemena (persistentna strategija)** ★★★
   - Vsak ima vas na skupni mapi. Surovine se ne štejejo s timerjem, ampak se izračunajo iz časa (`proizvodnja × pretečen čas`), zato strežnik ni potreben.
   - Zgradbe se gradijo v realnem času (minute ali ure). Vojske potujejo po mapi s časom potovanja, poleg tega so tu še plemena/alianse in chat.
   - Bitke razrešuje Supabase edge function ali `pg_cron`.
   - Igra se v **sezonah** po 1–2 tedna za skupino prijateljev, ob koncu je zmagovalec sezone. To bi bila glavna igra huba.
   - **Velika različica (18. 12. 2026, ~18 promptov):** 1–3 mapa, vas, surovine in gradnja; 4–6 vojske, potovanje, bitke na
     strežniku; 7–9 alianse, diplomacija, chat; 10–12 raziskave, junak, barbarske vasi; 13–15 sezone in čudo sveta za
     konec; 16–18 boti za prazna mesta, ravnovesje (avtopilot), poročila in trgovina.
2. ⬜ **Osvajanje heks mape (asinhrono, 2–10 igralcev)** ★★
   - Ena poteza na dan ali takrat, ko so vsi odigrali (Risk meets Tribal Wars).
   - Precej lažje kot Plemena, a ima isti občutek osvajanja.

### Stil Age of War / Miniclip

3. ✅ **Lane wars skozi dobe** ★★ — velika serija v 14 fazah, [načrt](prompts/lane-wars/NACRT.md): [prototip](prompts/lane-wars/01-prototip.md) ✅, [motor in AI](prompts/lane-wars/02-motor.md) ✅, [videz in zvok](prompts/lane-wars/03-videz.md) ✅, [ekonomija in dnevni izziv](prompts/lane-wars/04-ekonomija-objava.md) ✅, [grafika in animacije](prompts/lane-wars/04b-grafika.md) ✅, [ravnovesje](prompts/lane-wars/04c-ravnovesje.md) ✅, objava ✅, [vmesnik](prompts/lane-wars/04d-vmesnik.md) ✅, [steze](prompts/lane-wars/05-steze.md) ✅, [ljudstva](prompts/lane-wars/06-ljudstva.md) ✅, [kampanja](prompts/lane-wars/07-kampanja.md) ✅, [drevo znanja](prompts/lane-wars/08-drevo.md) ✅, [dvoboj 1v1](prompts/lane-wars/09-dvoboj.md) ✅, [glasba in zvok](prompts/lane-wars/10-zvok.md) ✅, [vodič, priročnik in kozmetika](prompts/lane-wars/10b-vodic-kozmetika.md) ✅; brez 2v2
   - Dve bazi, po stezi pošiljaš enote, z XP napreduješ iz kamene dobe v srednji vek, nato v moderno dobo in na koncu v futur.
   - Lahko igraš proti AI ali 1v1 online. Ker igralca pošiljata samo ukaze »pošlji enoto X«, se igra lepo sinhronizira.
4. ⬜ **Obramba gradu** ★
   - Stickmani napadajo, ti jih z miško vlečeš in mečeš, med valovi pa nadgrajuješ zidove in strelce. Ima skupno lestvico.
5. ✅ **Topovi na terenu** → združeno s točko 59 v **Aluminijada (N29)**, [`PREDLOGI-VELIKE-IGRE.md`](PREDLOGI-VELIKE-IGRE.md)
6. ✅ **Motorist (fizikalni trial)** ★★★ — 1., 2. in 3. del ✅ (dirka v živo do 10, sezona, oprema v trgovini), turnirji ✅, naključne proge ✅ (`games/motorist/`) — prompti [`32-motorist`](prompts/32-motorist.md), [`33-motorist-urejevalnik`](prompts/33-motorist-urejevalnik.md), [`34-motorist-dirka`](prompts/34-motorist-dirka.md), [`54-motorist-turnirji`](prompts/54-motorist-turnirji.md), [`55-motorist-nakljucne-proge`](prompts/55-motorist-nakljucne-proge.md)
   - **Žanr:** motoristični trial s strani: plin, zavora in nagibanje telesa po progi z ovirami (skakalnice,
     hlodi, zaboji, gugalnice, stopnice, strmine). Ime, proge in videz so naši, ne kopija nobene obstoječe igre.
   - **Fizika:** motor sta **dve kolesi in šasija z vzmetenjem**, voznik premika težišče naprej in nazaj. Plin
     poganja zadnje kolo, zavora obe. Nagib je glavni vhod: pristanek na kolesih, zamah na stopnico, sprednje kolo
     na tleh pri strmem vzponu.
     - Priporočeno: **Planck.js** (port Box2D, CDN s pripeto verzijo) za zglobe, vzmeti in dinamične predmete
       (hlodi, zaboji, mostovi, ki se podrejo). Alternativa je lastna fizika kot pri pinballu (več kontrole, veliko več dela).
     - **Fiksen korak** (npr. 120 Hz), da so časi pošteni. Ghost se snema kot **položaji** (kot `ghost.js` v Krogli),
       ne kot vnosi, ker se Box2D med napravami lahko rahlo razide.
     - Voznik je ob padcu **ragdoll** (zglobi), kar je polovica zabave.
     - **Stran z drsniki** (`?debug=1`) za moč motorja, vzmetenje, trenje gum in moč nagiba.
   - **Grafika 2,5D:** fizika je 2D, izris 3D s Three.js. Kamera s strani rahlo sledi in se pri skokih oddalji,
     ozadje ima globino. Uporabi dele rendererja Krogle (nebo, teksture, post-processing, samodejna kakovost).
   - **Proge:** JSON s terenom (lomljena črta ali krivulje) in objekti: zaboji, hlodi, gugalnice, eksplozivni sodi,
     mostovi, ki se podrejo, dvigala, kontrolne točke. Teme: kamnolom, gozd s hlodi, gradbišče, **aluminijasta
     tovarna** (crossover s pinballom: valjarna, tekoči trakovi, žerjavi), zimska proga z ledom, nočna z neonom.
     Urejevalnik je veliko lažji kot pri Krogli (2D: rišeš črto terena, postavljaš objekte), zato so skupnostne
     proge realne že v drugem promptu.
   - **Točkovanje:** čas in **napake**. Vsak padec je +1 napaka in vrnitev na kontrolno točko. Medalje so odvisne
     od časa in napak (zlato = 0 napak in pod časom). Povzetek: »Padci: 3 · Čas 1:12,40 · Srebro«.
   - **Kontrole:** tipkovnica ↑ plin, ↓ zavora, ←/→ nagib. Telefon: levi palec nagib (dve tipki ali drsnik),
     desni palec plin in zavora; opcijsko nagib telefona.
   - **Načini:**
     - **proge v sklopih** (lahke, srednje, težke, ekstremne) z ghostom svojega in prijateljevega rekorda;
     - **dnevna proga** (generirana iz seeda ali izbrana iz nabora, šteje prvi poskus);
     - **dirka do 10 prijateljev:** vsi hkrati na isti progi, drugi so prosojni ghosti v živo prek `room.send`
       (brez trkov), zmaga prvi v cilju z najmanj napakami;
     - **turnirji (pokali)** po zgledu Krogle: več prog zapored, skupni čas s kaznijo, omejene napake, tedenski pokal (prompt 54);
     - **naključne proge:** generator s težavnostjo, dolžino in temo, prevoznost preveri bot, deljenje s semenom (prompt 55);
     - kasneje **skupnostne proge** (»proga tedna«) in predmeti v trgovini (barva motorja, čelada, dres, sled;
       fizika je za vse enaka).
     - ✅ **razcepi poti A / B / C** (8. 12. 2026, narejeno 9. 12. 2026, commit `1ac677d`): proga se razcepi na 2–3 vzporedne poti (hitra in tvegana, varna,
       skrita bližnjica), nov sklop 6–8 prog, bot in medalje po vsaki poti, dosežki za raziskovanje poti — prompt
       [`79-motorist-razcepi`](prompts/79-motorist-razcepi.md) (po popravku nagiba nazaj brez plina).
   - **Tveganje:** vse je v občutku vožnje. Če je motor »plavajoč« ali preveč nervozen, igra ni zabavna, zato naj prvi
     prompt res izdela drsnike in progo, ki samo preizkuša kontrole.
   - **Predlog razdelitve:** prompt 1 = fizika, voznik z ragdollom, kontrole, 2,5D izris, 10 prog v dveh sklopih,
     napake, medalje, ghost, drsniki; prompt 2 = urejevalnik, skupnostne proge v Supabase, dnevna proga, še 10 prog;
     prompt 3 = dirka do 10 igralcev v živo, sezona, predmeti v trgovini.
   - ✅ **3. del** (prompt 34, 14. 12. 2026, commit `47ad315`): dirka v živo do 10 s serijo treh prog, prenosom hosta,
     ponovno povezavo in TV pogledom; mesečna sezona s postajami; 27 predmetov motorja v trgovini.
     Ni narejeno (možni naslednji koraki):
     - naključno generirana proga (generator s semenom) kot proga dirke — zdaj host izbere naključno uradno progo;
     - preverjanje cilja s ponovno simulacijo vnosov (zdaj samo čas proti zlatemu in kontrolne točke).

### Multiplayer arene

7. ⬜ **Bomba arena (bomberman varianta, 2–8 igralcev)** ★★
   - Powerupi: domet, več bomb, hitrost, brcanje bomb, ščit, teleport.
   - Twisti, da ni le kopija:
     - arena se po 2 minutah krči;
     - »prekletstvo«, ki ga z dotikom predaš drugemu (obrnjene kontrole, samodejno odlaganje bomb);
     - izločeni igralci kot duhovi mečejo bombe z roba.
   - Host-authoritative, broadcast okoli 15–20 tickov na sekundo.
8. ✅ **Potapljanje ladjic s powerupi** ★★
    - **Stanje:** ✅ narejeno → `games/ladjice/` (prompt 04)
   - Vsak igralec izbere »kapitana« s posebno sposobnostjo:
     - **Sonar**: razkrije 3×3, ali je ladja;
     - **Torpedo**: zadene prvo ladjo v vrstici;
     - **Vaba**: lažna ladja;
     - **Popravilo**: obnovi eno polje;
     - **EMP**: nasprotnik preskoči potezo;
     - **Kasetna bomba**: 4 naključna polja.
   - Mana se nabira za vsak zgrešen ali zadet strel.
   - **Battle royale način do 10 igralcev**: vsak ima manjšo mrežo, strelja na kogarkoli, zadnji preživeli zmaga. Potezno, zato je za Supabase idealno.
9. ⬜ **Celice arena (agar-style, do 10 igralcev)** ★★
   - Rasteš, ješ manjše igralce, se deliš. Preprosta grafika, zelo zabavno v družbi.
10. 📝 **Top-down dirke (do 8 igralcev)** ★★ → **Avtomobilčki** (3D RC dirke po stanovanju, `games/dirke/`)
    - Mikro avtomobilčki na mizi ali v kuhinji, powerupi na progi, ghost časi asinhrono.
    - Prompti [`51-dirke`](prompts/51-dirke.md) (vožnja, dnevna soba, ghost), [`52-dirke-kariera`](prompts/52-dirke-kariera.md)
      (boti, powerupi, kariera, nadgradnje), [`53-dirke-v-zivo`](prompts/53-dirke-v-zivo.md) (do 8 v živo, urejevalnik, trgovina).

### Party igre za do 10 ljudi

11. ⬜ **Riši in ugibaj** ★★
    - En igralec riše, ostali ugibajo v chatu, besede so slovenske.
12. ⬜ **Kviz z room kodo (Kahoot-stil)** ★★
    - Host pokaže vprašanja na TV-ju, ostali odgovarjajo na telefonih. Lahko imaš svoje sete vprašanj v Supabase.
13. ⬜ **Kdo je izdajalec** ★★
    - Socialna dedukcija: vsi dobijo isto besedo razen enega, opisujejo jo, nato glasujejo.

### Retro singleplayer z dnevnim izzivom (kot pinball)

14. ⬜ **Asteroidi, breakout, padajoči bloki, raketna obramba** ★
    - Ključni twist je **dnevni seed**: vsi igrajo isto različico dneva, rezultate pa primerjajo na skupni lestvici. Tako postane tudi singleplayer igra družabna.

### Spretnostne igre s fiziko

15. ✅ **Hrčkova krogla (Hamsterball varianta)** ★★★
    - **Stanje:** ✅ narejeno → `games/krogla/` (prompti 03, 05, 06, 30 — generator naključnih prog) in Rušilec `games/rusilec/` (07); okolica prog (20) ✅; proge in turnirji (35) ✅; Hrčkova dirka `games/dirka/` (19) ✅
    - **Kako deluje original** (Hamsterball, Raptisoft, 2004): hrčka v prozorni krogli s fiziko kotališ skozi
      progo do cilja. **Življenj ni.** Imaš skupno uro: na začetku vsake proge se ji prišteje nekaj časa,
      preostanek pa se prenese v naslednjo progo, zato se hitrost na lahkih progah obrestuje na težkih.
      Ko čas poteče, je igre konec. Turnir ima 15 prog, vsaka je težja in bolj zapletena. Tri težavnosti
      določajo, koliko časa dobiš (na najlažji se nič ne odklene in točke so polovične). Poleg turnirja ima še
      **Time Trial** (vsaka proga posebej, bronasta/srebrna/zlata medalja), **zrcalni turnir** (odklene se, ko
      končaš turnir) in **party način** (arena, kjer se igralci izrivajo čez rob).
    - **Naša različica (ime in proge svoje, ne kopija):**
      - Kontrole: tipke/WASD ali miška; na telefonu **nagib telefona** (`deviceorientation`) ali virtualna palica.
      - Kamera izometrična od zgoraj; Three.js z CDN-ja ali 2.5D canvas. Fizika s fiksnim korakom,
        da so časi in ghosti ponovljivi.
      - **Padec čez rob** te vrne na zadnjo kontrolno točko z izgubo nekaj sekund (ni življenj, kot v originalu).
      - **Ovire:** ozke poti brez ograj, premične in padajoče ploščice, vrtljive plošče, led, lepilo, vzmeti,
        ventilatorji, dvigala, vrata na stikalo, cevi, ozki mostovi, valovita tla.
      - **Sovražniki:** večja krogla »nasilnež«, ki te lovi in izriva; kladiva in žage na tirnicah; sesalec,
        ki vleče k robu; ose, ki letijo po vzorcu; magneti.
      - **Pobiralke:** ura (+5 s), kovanci za hub, skrite bližnjice.
    - **Nivoji:** vsaj **12 prog v treh sklopih** (npr. Ogrevanje → Vrtnarija → Kuhinja → Steklena pot →
      Stolp → Tovarna → Neon → Nebo → Nemogoče). Vsak sklop doda novo mehaniko. Proge so JSON datoteke
      v `games/krogla/levels/`, da se dodajajo brez spreminjanja kode. Kasneje lahko še preprost urejevalnik prog.
    - **Načini:**
      - **Turnir**: vse proge zapored s prenosom časa (glavni način, lestvica po skupnem času/točkah).
      - **Na čas**: posamezna proga, medalje in **ghost** najboljšega časa iz Supabase (kot pri motoristu).
      - **Zrcalni turnir**: odklene se, ko končaš turnir.
      - **Dnevni izziv**: dnevni seed izbere 3 proge in en dodatek dneva (npr. led povsod, dvojna hitrost
        sovražnikov). Ena lestvica za vse.
      - **Rušilec (party, 2–8 igralcev)**: arena, izrivaš druge čez rob, točka za vsak izriv, na čas (prompt: `prompts/07-krogla-rusilec.md`).
        Host-authoritative kot Bomba arena. To naj bo drugi prompt, ko je singleplayer gotov.
    - **Povezava s hubom:** `hub.reportGame` po vsaki progi/turnirju, dosežki (zlato na vseh progah,
      turnir brez padca, zrcalni turnir), naloge v `games.json` (»Osvoji zlato medaljo«, »Končaj sklop 1«).
    - **Predlog razdelitve:** prompt 1 = motor, fizika, kamera, 6 prog, turnir in na čas;
      prompt 2 = še 6+ prog, zrcalni turnir, dnevni izziv, ghosti; prompt 3 = party arena.

### Trgovina: predmeti za posamezne igre (razširitev obstoječe trgovine)

**Stanje:** ✅ osnova narejena v `13-skoki-pokal` (splošno za vse igre: `GAME_ITEMS`, `equipped.games`, `hub.gameItem`, zavihek »Za igre«) — predmeti za skoke; Krogla in Pinball ⬜ (dodata le predmete).

Trgovina (`prompts/02-trgovina.md`) je že narejena, vendar ima samo kozmetiko profila (`emoji`, `bg`, `frame`,
`name`, `title`, `badge`, `win`, `banner` v `shared/cosmetics.js`). Predmetov, ki se vidijo **v sami igri**,
še ni. To spada v ločen prompt za trgovino (npr. `03-trgovina-igre.md`) in ne v prompt posamezne igre:

- **Nova vrsta predmetov, vezanih na igro**, npr. `kind: 'ball'`, `game: 'krogla'` ali `game: 'pinball'`.
  `equipped` dobi pod-objekt po igrah (`equipped.games.krogla.ball`), trgovina pa zavihek **»Za igre«**
  s filtrom po igri.
- **Krogla:** različne krogle (steklena, dimljena, neonska, pikselna, disko, lubenica, milni mehurček)
  in lik v njej (hrček, želva, pingvin, ježek …).
- **Pinball:** žogice (krom kot privzeto, zlata, »talina« iz peči, steklena, 8-bit), morda barva sledi
  in učinek ob izgubi žogice.
- **Pravilo: samo videz.** Enaka velikost, masa in fizika za vse, sicer lestvice niso več poštene.
- Igra prebere opremljen predmet prek `hub` (npr. `hub.gameItem('krogla', 'ball')`), da je enako za vse igre.
  V multiplayerju gre to v presence, da drugi vidijo tvojo kroglo; ghosti se rišejo z isto kroglo.
- Nekaj predmetov naj se odklene z dosežki v igri (npr. zlata krogla za zlato na vseh progah).

### Preproste igre v stilu Reakcije

En zaslon, kratka runda in en jasen rezultat. Vsaka ima **dnevni seed** za skupno lestvico in **dvoboj z room
kodo do 10 igralcev**, tako kot Reakcija. Vse so ★ (en prompt).

**Hitrost in refleksi**

16. 📝 **Tarče (aim trainer)** ★ — prompt [`27-tarce`](prompts/27-tarce.md)
    - Na zaslonu se pojavljajo krogi, ki se hitro manjšajo, ti pa jih moraš klikniti. Runda ima 30 tarč.
    - Rezultat je povprečni čas na tarčo, zgrešeni kliki pa dodajo kazen.
    - Twist: rdečih tarč ne smeš klikniti, kar je hkrati test samokontrole.
17. ⬜ **Barva ali beseda (Stroop)** ★
    - Napis »RDEČA« je obarvan modro, ti pa moraš čim hitreje tapniti pravo barvo.
    - Runda traja 30 sekund, šteje število pravilnih odgovorov. Ob napaki se za trenutek ustaviš.
    - V družbi je zelo smešna, ker se vsi zmotijo.
18. ✅ **Ustavi uro** ★
    - **Stanje:** ✅ narejeno → `games/ustavi-uro/` (prompt [`28-ustavi-uro`](prompts/28-ustavi-uro.md))
    - Štoparica teče, ti pa jo moraš ustaviti točno pri 10,00 s. V naslednjih krogih ura po 3 sekundah
      izgine in štej v glavi.
    - Rezultat je odstopanje v milisekundah.

**Spomin**

19. ✅ **Zaporedje (Simon)** ★
    - **Stanje:** ✅ narejeno → `games/zaporedje/` (prompt 08)
    - Štiri polja zasvetijo v zaporedju, ti pa ga ponoviš. Vsak krog doda en korak.
    - Rezultat je najdaljše zaporedje, ki si ga ponovil. Pri dnevnem izzivu vsi dobijo isto zaporedje.
20. ⬜ **Številčni spomin** ★
    - Za kratek čas se pokaže število, nato ga natipkaš. Vsak krog dobi eno števko več.
    - Varianti: številke na mreži po vrsti (šimpanzji test) ali vizualni spomin (zapomni si osvetljena polja).
21. ⬜ **Pari (memory)** ★
    - Klasično obračanje kartic, rezultat pa sta čas in število potez.
    - V multiplayerju ima vsak svojo mrežo z istim seedom in zmaga tisti, ki prvi najde vse pare.

**Glava in logika**

22. ⬜ **Hitro računanje** ★
    - V 60 sekundah rešuješ račune, kot je 7 × 8, težavnost pa se postopoma veča.
    - Twist »Res ali ne?«: prikazan je že rešen račun (npr. 23 + 19 = 41), ti pa le tapneš ✓ ali ✗.
23. ⬜ **Višje-nižje** ★
    - Igra izbere številko od 1 do 1000, ti jo ugibaš, odgovor pa je samo »višje« ali »nižje«.
      Manj poskusov je boljše.
    - Party varianta: vsi ugibajo hkrati in vidijo ugibe drugih.

**Spretnost in občutek**

24. ⬜ **Stolp (stacker)** ★
    - Blok se premika levo in desno, ti pa tapneš, da ga spustiš na stolp. Kar štrli čez rob, se odreže.
    - Rezultat je višina stolpa. Ena tipka, zelo zasvojljivo.
25. ⬜ **Na oko** ★
    - Mešanica nalog: »nariši čim bolj okrogel krog«, »razpolovi to črto«, »koliko pik je na zaslonu?«,
      »nastavi barvo, ki se ujema s prikazano«.
    - Rezultat je natančnost v odstotkih. Vsak dan je izbor nalog drugačen.

**Za začetek** so najboljše **Stroop, Simon in Stolp**: vsaka preizkusi nekaj drugega, vse pa so zabavne
kot dvoboj. Ostale lahko kasneje združiš v **»Možganski trening«**, kjer je vsaka igra en dnevni test,
skupni dnevni rezultat pa gre na lestvico.

### Retro igre (dopolnilo k točki 14)

Retro žanri s svojimi twisti, da niso kopije znanih iger. Vse imajo dnevni seed in skupno lestvico.

**Arkadna klasika**

26. ⬜ **Kača** ★
    - Twist: hrana ima različne učinke (pospeši, obrne smer, skrajša rep), zidovi pa se vsak dan premaknejo
      glede na seed.
    - **Multiplayer do 10 igralcev:** vsi so na isti mreži, kdor se zaleti v drugega, izpade. Mreža je
      diskretna, zato je sinhronizacija prek broadcasta preprosta.
27. ⬜ **Čez cesto** ★
    - Žabica, kokoš ali Slovenec s kolesom prečka ceste, reke in železniške proge. Vsaka vrstica je novo polje.
    - Rezultat je število prečkanih vrstic. Vsak dan je proga ista za vse, zato je to tekma za rekord dneva.
28. ⬜ **Labirint lovljenja** ★★
    - V labirintu pobiraš pike, štirje preganjalci pa imajo vsak svojo osebnost (lovi, prestreza, tava, straši).
    - Labirint je vsak dan nov, generiran iz seeda.
    - Party varianta: en igralec je lovljen, ostali (do 4) igrajo preganjalce na telefonih.
29. ✅ **Vesoljski strelec (shmup)** ★★
    - Ladja na dnu zaslona, valovi sovražnikov v formacijah, boss vsakih 5 valov, nadgradnje orožja.
    - Dvoboj: oba igrata isti seed, med igro vidiš nasprotnikov rezultat v živo.
    - Konkretna izvedba v slogu C64 klasike: točka 74 (Letalska patrulja, `games/patrulja/`; 1. del ✅ prompt 58, 2. del ✅ prompt 59 —
      16 nivojev, co-op, dvoboj na istem seedu z rezultatom v živo, Patruljna tekma do 10).

**Retro šport in dvoboji**

30. ⬜ **Tenis s ploščkoma (pong)** ★★
    - Dva na enem telefonu (vsak drži svojo polovico zaslona) ali online 1v1.
    - Powerupi: dve žogici, krajši plošček nasprotnika, ukrivljen strel.
    - Turnirski način do 8 igralcev z drevesom izločanja.
31. ⬜ **Svetlobni motorji** ★★
    - Vsak igralec za sabo vleče steno, zadnji preživeli zmaga. Preprosto, a zelo napeto.
    - Do 10 igralcev na eni areni, ki se po 60 sekundah začne krčiti.
32. ⬜ **Tanki v labirintu** ★★
    - Top-down tanki, krogle se odbijajo od sten. Igra se do 5 zmag.
    - Deluje tudi lokalno (dva na eni tipkovnici).

**Platforme in akcija**

33. ⬜ **Neskončni tekač** ★
    - Pikselni lik teče, ti samo skačeš čez ovire (ena tipka). Hitrost se počasi povečuje.
    - Ghosti prijateljev tečejo poleg tebe.
34. ⬜ **Skakalec v višino** ★
    - Lik samodejno skače po platformah navzgor, ti ga premikaš levo-desno z nagibom telefona ali tipkami.
    - Platforme se lomijo, premikajo ali te izstrelijo. Rezultat je dosežena višina.
35. ⬜ **Rudar** ★★
    - Kopaš navzdol skozi pikselno zemljo, pobiraš rude in se izogibaš padajočim skalam in podzemnim pošastim.
    - Med poskusi rude prodaš za nadgradnje (svedri, gorivo, luč), zato igra deluje kot kratek roguelite.

**Retro izgled za ves hub**

- **Skupni CRT filter** v `shared/`: scanlines, rahla ukrivljenost in barvne palete (zelen terminal,
  4-barvni handheld, 8-bit). Vklopiš ga v profilu in deluje v vseh retro igrah.
- Palete in filtri so lahko tudi predmeti v trgovini, ker gre samo za videz.

**Za začetek** sta najboljši **Kača z multiplayerjem** in **Svetlobni motorji**: obe sta enostavni za
izdelavo in delujeta z do 10 igralci. Za solo igranje je dober **Neskončni tekač** z ghosti, saj se na
dnevni lestvici takoj vidi rivalstvo.

### Šport

36. ✅ **Smučarski skoki** ★★★ (vse tri faze in prave skakalnice ✅ `games/skoki/`)
    - **Stanje:** ✅ narejeno (`11-skoki`, `12-skoki-tekma`, `29-skoki-prave-skakalnice`, `13-skoki-pokal`): svetovni pokal (sezona = mesec, Supabase/offline), Turneja 4 skakalnic, kariera v treh ligah, oprema v trgovini (»Za igre«). Ni narejeno: sled v zraku, zasebni pokal.
    - **Žanr:** 2D pogled od strani, precizen tajming in balansiranje v letu z miško. Ime, skakalnice in
      grafika so naši (ne kopija nobene obstoječe igre).
    - **Faze skoka:**
      1. **Zalet:** klik za štart; hitrost na mizi je odvisna od zaletnega mesta in drže.
      2. **Odriv:** klik na koncu mize. Prezgodaj/prepozno = manjša hitrost in slabši kot, popoln odriv dobi »✨«.
      3. **Let:** z miško (na telefonu nagib ali vlečenje) uravnavaš kot telesa in smuči. Preveč naprej = padec,
         preveč nazaj = zavora. Veter in sunki te premetavajo, zato ves čas popravljaš.
      4. **Pristanek:** klik tik pred tlemi za telemark ali držanje za pristanek z obema nogama (varnejši, manj
         sodniških točk). Prepozen klik = padec.
    - **Fizika:** 2D model z vzgonom in uporom glede na napadni kot, fiksen časovni korak, zato je skok
      determinističen. Igralci si pošiljajo samo vnose, zato so replayi in ghosti skoraj zastonj (kot pri krogli).
    - **Točkovanje po pravih pravilih:**
      - daljava: 60 točk na K-točki (120 na letalnici), ± meter × faktor;
      - 5 sodnikov za slog, najvišja in najnižja ocena se ne štejeta (mirnost leta, telemark, padec);
      - kompenzacija za veter in zaletno mesto.
    - **Skakalnice:** JSON datoteke v `games/skoki/hills/` (profil zaleta, miza, doskočišče, K in HS), dodajajo
      se brez kode. Od male (K60) prek srednje in velike do **letalnice** (HS240). Lahko svoja »domača«
      letalnica pod Poncami in izmišljene: nočna pod reflektorji, puščavska, na Luni z nizko gravitacijo.
      Pikselna ali vektorska grafika s publiko, zastavami in semaforjem za daljavo.
    - **Načini:**
      - **Tekma s prijatelji (do 10):** dve seriji, v drugi skačejo v obratnem vrstnem redu. Enak veter za vse
        po seedu. Potezno (`room.setState`), med skokom drugi gledajo **replay v živo** iz vnosov.
      - **Svetovni pokal:** sezona čez teden ali mesec, točke 100-80-60… v tabeli `skoki_*`, zmagovalec sezone.
      - **Dnevni izziv:** skakalnica in veter dneva, trije poskusi, šteje najboljši.
      - **Trening:** ghost svojega rekorda in rekordov prijateljev na vsaki skakalnici.
      - **Kariera (kasneje):** začneš na mali skakalnici, s kovanci odklepaš skakalnice in kozmetiko.
    - **Trgovina:** dresi, čelade, barve smuči, zastava. Samo videz, brez vpliva na fiziko.
    - **Tveganje:** ravnotežje v letu (prelahko je dolgočasno, pretežko frustrira). Prvi prompt naj zato
      vključi stran z drsniki za fiziko (`?debug=1`).
    - **Predlog razdelitve:** prompt 1 = fizika, kontrole, 3 skakalnice, točkovanje, trening z ghostom;
      prompt 2 = tekma do 10 igralcev z replayem v živo, dnevni izziv, več skakalnic in letalnica;
      prompt 3 = svetovni pokal (sezona v Supabase), kariera, predmeti v trgovini.
    - Prompti: `prompts/11-skoki.md`, `prompts/12-skoki-tekma.md`, `prompts/13-skoki-pokal.md`.

### Fizikalne igre v slogu Krogle in pinballa

Igre v istem duhu kot Hrčkova krogla in Alu Pinball: fizika s fiksnim korakom, proge ali mize v JSON-u,
ghosti, dnevni seed in party način. Največja prednost je **ponovna uporaba obeh motorjev**: fizike, rendererja
in urejevalnika prog iz `games/krogla/` ter 2D fizike, flipperjev in DMD-ja iz `games/pinball/`. Kodo uvažaj
(kot Rušilec), ne kopiraj.

**A) Na motorju Hrčkove krogle**

37. 🟡 **Hrčkov minigolf** ★★
    - **Stanje:** 📝 prompt napisan, čaka: `10-minigolf`
    - Uporablja isto fiziko krogle in isti urejevalnik prog. Namesto kotaljenja z vlečenjem nastaviš smer in moč udarca.
    - Luknje imajo mline na veter, zanke, vzmeti, premične ploščice in led, torej mehanike, ki jih Krogla že pozna.
    - **Do 10 igralcev potezno** (`room.setState`): vsi igrajo isto luknjo, ostali med udarcem gledajo replay.
      Dnevna luknja gre na skupno lestvico. Rezultat je število udarcev (manj je bolje).
    - Najboljše razmerje med vloženim delom in zabavo, ker je večina kode že napisane.
    - Prompt: `prompts/10-minigolf.md`.
    - **Godot različica (ločena igra »Minigolf 3D«, `minigolf3d`):** ✅ narejeno (prompt `80-minigolf-godot`). Je prva
      igra v Godotu in primerjava z JS (9 lukenj iz Kenney Minigolf Kita, dnevno, izmenično do 4 na enem telefonu).
38. ⬜ **Balinanje** ★★
    - Slovenska gostilniška klasika v 3D: najprej vržeš balinček, nato krogle, lahko pa tudi »izbiješ« nasprotnikovo kroglo.
    - Twisti: steze s klancem, peskom ali ledom, veter po seedu, »nori« način z vzmetmi na stezi.
    - Potezno, 2–8 igralcev v ekipah. Idealno za TV in telefone.
39. ⬜ **Nagibni labirint** ★
    - Ne kotališ krogle, ampak **nagibaš celo ploščo** (nagib telefona je v Krogli že narejen). Lesena plošča,
      luknje in kroglica.
    - Kasnejši nivoji dodajo dve kroglici hkrati, vrtljive dele in magnete. Dnevni labirint je generiran iz seeda.
    - Majhna, hitra igra, odlična za telefon.
40. 🟡 **Dirka frnikol (party za gledanje in stave)** ★★
    - **Stanje:** 🟡 1. del narejen → `games/frnikole/` (prompt 16); čakajo 📝 `17-frnikole-multiplayer`, `18-frnikole-stave`, `21-frnikole-kaos`
    - Na TV-ju se 8–16 frnikol spusti po dolgi progi s fiziko. Igralci pred štartom **stavijo kovance iz huba**
      (prek RPC, z omejitvijo), med dirko pa imajo 2–3 »sunke«, s katerimi zrinejo svojo ali tujo frnikolo.
    - Proge so iz urejevalnika Krogle. Slovenski komentator: »Rdeča prehiteva v zadnjem zavoju!«
    - Zelo družabno, saj zabava tudi tiste, ki niso spretni.
    - **Solo »Dirkalni dan«:** 5 dirk proti 3–7 botom stavnikom z osebnostmi (tudi oni sunkajo), dnevni seed za
      vse enak. Prompt za 1. del: `prompts/16-frnikole.md` (ob koncu napiše še `17-frnikole-multiplayer.md` in
      `18-frnikole-stave.md`). **1. del je narejen** (`games/frnikole/`, 23. 11. 2026); naslednja: `prompts/17-frnikole-multiplayer.md`,
      `prompts/18-frnikole-stave.md`.

**B) Na motorju pinballa**

41. 🟡 **Druga miza in več igralcev v pinballu** ★★
    - **Stanje:** 🟡 `22-pinball-motor` ✅ (`89d8a4c`: motor, miza kot modul, lestvica po uporabniku, debug, merilec strelov, fizika f3); `23-pinball-bozic-miza` ✅ (`47e79b6`: igra `bozicni-pinball`, miza, pravila multiballa, grafika); čakata `24-pinball-bozic-pravila`, `25-pinball-vec-igralcev`
    - `table.js` naj postane podatkovna datoteka, da so mize JSON (kot proge v Krogli).
    - Druga miza z drugo temo, npr. **»Hrčkova tovarna«** (crossover: multiball s hrčki, krogla kot misija na DMD-ju).
    - **2–4 igralci izmenično** (igralec 1, 2, 3 … kot pri pravih avtomatih) prek room kode, drugi gledajo v živo.
    - **Pinball dvoboj:** vsak na svoji mizi, določeni streli pošljejo nasprotniku »napad« (nagnjena miza,
      krajši flipper, dodatna žogica).
    - Tabele `public.scores` ne spreminjaj; nove mize dobijo svoje lestvice prek huba.
    - **Druga miza = Božični pinball »Trije dobri možje«** (Miklavž, Božiček, Dedek Mraz; dimnik z vidnim lockom,
      ledene rampe, jelka kot glavna igrača, adventni koledar kot mystery, wizard »Polnoč«). Prompti:
      `prompts/22-pinball-motor.md` (miza kot modul, novi elementi, merilec strelov, zlati test),
      `23-pinball-bozic-miza.md` (postavitev, puščice, grafika, občutek), `24-pinball-bozic-pravila.md` (načini,
      wizard, DMD, glasba), `25-pinball-vec-igralcev.md` (hot-seat in online za obe mizi).
42. ⬜ **Žebljički (strelec na kline)** ★★
    - Od zgoraj izstreliš kroglico, ta se odbija od klinov, cilj pa je podreti vse oranžne kline v omejenem številu strelov.
    - Fizika odboja je ista kot v pinballu. Nivoji so JSON, dnevni nivo je enak za vse.
    - Twisti: posebni klini (bomba, multiball, portal), premično korito na dnu za dodatno kroglico.
43. ⬜ **Verižna reakcija (fizikalna uganka)** ★★
    - Na mizo postaviš omejen nabor kosov (rampe, vzmeti, flipper, bumper, ventilator), pritisneš ▶,
      kroglica pa mora priti do cilja.
    - Uporablja dele iz pinballa. Ena uganka na dan, lestvica šteje **najmanj uporabljenih kosov** in čas.
    - Rešitve drugih vidiš kot replay, ko uganko rešiš sam.

**C) Nove fizikalne igrače**

44. ⬜ **Zračni hokej** ★★
    - 2D fizika plošček–palica. Dva igrata na enem telefonu (vsak ima svojo polovico) ali 1v1 online, host je avtoritativen.
    - Powerupi: dva ploščka, ožji gol, »magnet«. Turnir do 8 igralcev z drevesom izločanja.
45. ⬜ **Biljard s twistom** ★★
    - Potezno 1v1, zato je sinhronizacija enostavna. Poleg klasične mize so tu še **nore mize** z ovirami,
      portali in premičnimi luknjami.
    - Dnevni izziv: »spravi vse krogle v čim manj udarcih«.
46. ⬜ **Namizni nogomet** ★★
    - Vsak telefon upravlja eno ali dve palici (poteg = premik, hiter švig = strel). 2v2 realtime, TV kaže mizo.
47. ⬜ **Pikado** ★
    - Met s potegom prsta, rahlo tresenje roke in veter. Igri 501 in »okoli ure«, potezno do 10 igralcev.

**D) Razširitve Hrčkove krogle**

- ✅ **Dirka dveh:** online realtime na isti progi (original ima deljen zaslon), z ghosti ostalih.
  Prompt: `prompts/19-krogla-dirka.md` (✅ narejeno → `games/dirka/`, 2–8 igralcev). Okolica prog: `prompts/20-krogla-okras.md` (✅ narejeno).
- ✅ **Nove proge in več turnirjev:** 16 novih prog različnih dolžin (sprinti ~10 s do maratonov ~2 min) in težavnosti,
  pokali (Hrčkov, Sprint, Svetovna turneja, Maraton, Peklenski, Tedenski) s svojimi lestvicami in odklepi, izmerjen balans.
  Prompt: `prompts/35-krogla-proge-turnirji.md` (narejeno, commit `72588a7`).
- ✅ **Skrite ključavnice** na progah, ki odklenejo skrivne arene v Rušilcu (narejeno s promptom 07, `games/krogla/secrets.js`).
- ✅ **Skupnostne proge:** urejevalnik shrani progo v Supabase (`krogla_*` tabela), drugi jo igrajo in ocenijo,
  »proga tedna« gre na lestvico (narejeno, commit `c0011e0`).

**Za začetek:** **Hrčkov minigolf** (največ ponovne uporabe in do 10 igralcev), nato **druga miza in več igralcev
v pinballu** (pinball iz igre za enega postane družabna igra), potem **Balinanje** ali **Dirka frnikol** kot party
igri za TV.

### Šport (nadaljevanje skokov)

Igre v slogu Smučarskih skokov (36): jasne faze, deterministični replayi iz vnosov, prava pravila točkovanja,
tekma med prijatelji in sezona.

**Skupna osnova: športni okvir.** ✅ `shared/sport/` (tekma v serijah, replay v živo, sezona pokala, KO/turneja, kariera — `shared/sport/README.md`). Prvotni predlog: ko bodo narejeni skoki, iz njih izlušči skupni modul (npr. `games/skoki/sport/`
ali `shared/sport.js`): tekma v serijah (v drugi obraten vrstni red), replay v živo iz vnosov, sezona svetovnega
pokala s točkami 100-80-60…, dnevno prizorišče in vreme po seedu, kariera z odklepanjem prizorišč. Vsaka spodnja
igra potem vse to dobi skoraj zastonj.

**Zimski športi**

48. ⬜ **Biatlon** ★★★
    - **Tek:** ritem pritiskanja levo-desno. Prehiter ritem dvigne srčni utrip, prepočasen izgubi čas. Na klancih
      in spustih se odločaš, kdaj počivati.
    - **Strelišče:** merek niha glede na utrip in veter, zadržiš dih (tipka), a le za kratek čas. Pet tarč, za vsako
      zgrešeno kazenski krog.
    - Napetost je v odločitvi: na strelišče prehiter ali izgubljati čas za počitek.
    - **Do 10 igralcev hkrati** (skupinski štart), ostali so ghosti na progi. Prizorišče npr. izmišljena »Pokljuka«.
49. ⬜ **Veleslalom / slalom** ★★
    - Pogled od zadaj ali od zgoraj. Smučar zavija z nagibom, ti izbiraš linijo: ožji zavoj je počasnejši,
      preširok pomeni zgrešena vratca.
    - Proge so JSON (vratca, naklon, led ali južni sneg), teren in vratca se dnevno spremenijo po seedu.
    - Dva teka, seštevek časa, ghost najboljšega.
50. ⬜ **Bob in sankanje** ★★
    - **Štart:** ritem tipk za porivanje. **Kanal:** izbiraš linijo v zavojih (visoko ali nizko). Zaletiš se v steno
      = izguba hitrosti, previsoko v zavoju = prevrnitev.
    - Kratki teki po ~50 s, zato odlično za party z »še en poskus«.

**Poletni in »slovenski« športi**

51. ⬜ **Kolesarska etapna dirka** ★★★
    - Ni igra refleksov, ampak **taktike**: energija, zavetrje v skupini, napadi na klancih, šprint na koncu.
    - Etape so profili v JSON-u (ravnina, gorska etapa, kronometer), skupni seštevek kot »Dirka po Sloveniji«
      z majicami (rumena, pikčasta, zelena).
    - **Do 10 prijateljev v istem pelotonu**, realtime ali z odločitvami ob kontrolnih točkah, ostale kolesarje vodi AI.
    - Najbolj družabna od teh, ker vsi razumejo trenutek »zdaj napadem«.
52. ⬜ **Športno plezanje** ★★
    - **Balvan:** kombiniraš prijeme (katera roka, kam). Moč podlakti pada, dinamični skok je tveganje s tajmingom.
    - **Težavnost:** smer na čas; počitek na dobrem oprimku obnovi moč, a vzame čas.
    - Smeri so JSON (prijemi, kakovost, razdalje), smer dneva je enaka za vse.
53. ⬜ **Kajak na divjih vodah** ★★
    - Tok reke z valji in povratnimi tokovi, vratca zgoraj in spodaj (spodnja proti toku). Dotik vratc +2 s,
      izpuščena +50 s.
    - Prizorišče npr. izmišljen »Tacen«. Tok je lahko preprosto 2D polje sil (kot ventilatorji v Krogli).
54. ⬜ **Atletski mnogoboj (metanja)** ★★
    - **Kladivo:** ritem vrtenja, spust ob pravem kotu. **Kopje:** zalet, odmet, kot. **Krogla:** moč in kot.
    - Vsaka disciplina traja eno minuto, skupaj **mnogoboj** s točkovno tabelo.
55. ⬜ **Koš: prosti meti in »Konj«** ★
    - Met z vlečenjem, prava parabola, odboj od obroča in table (fizika žogice iz pinballa).
    - Party igra **»Konj«**: kdor zadene, določi met, drugi ga morajo ponoviti; zgrešen met = črka K-O-N-J.
      Potezno do 10 igralcev.

**Krovna ideja**

56. ⬜ **Zimske in poletne igre** ★★ (ko obstajajo vsaj 3–4 športi)
    - Vikend dogodek za prijatelje: več disciplin zapored (skoki, biatlon, bob, slalom …) in skupna **tabela medalj**.
    - Sezona se poveže z dosežki in nagradami v trgovini (dresi, zastave).

**Za začetek:** najprej **skoki** (postavijo okvir), nato **kolesarska dirka** (najbolj družabna) ali **biatlon**
(najbolj podoben skokom).

### Klasike s twistom (Motherload, Plants vs Zombies, Worms, Prehistorik)

Žanri znanih iger, a z **lastnim imenom, grafiko, nivoji in pravili**, ne kopija. Vse štiri se ujemajo z obstoječo
arhitekturo brez sprememb v `shared/`: ena mapa `games/<id>/`, čista logika v `logic.js` s testi, offline način,
`hub.reportGame` po vsaki igri.

57. ⬜ **Rudar: boksitni rudnik (v stilu Motherloada)** ★★ — razširitev točke 35
    - **Igra:** z vrtalnikom kopaš navzdol, paziš na **gorivo**, **trup** in **prostor za tovor**. Rudo pelješ na
      površje in jo prodaš, z denarjem nadgrajuješ sveder, motor, rezervoar, trup, tovorni prostor in hladilnik.
      Globlje je več toplote, žepi plina, lava in trde skale. Na površju so postaja za gorivo, servis in odkup.
    - **Alu povezava:** glavna ruda je **boksit**, odkupuje ga topilnica; redkejše rude in fosili prinesejo bonus.
    - **Svet:** mreža ploščic iz `hub.dailySeed` → **dnevni rudnik**, enak za vse. Lestvica: največ denarja v
      15 minutah ali najgloblje doseženo. Deterministična logika (kopanje, gorivo, odkup) je preprosta za teste.
    - **Kontrole:** tipke ali smerni gumbi na zaslonu (dobro deluje na telefonu).
    - **Multiplayer (2. prompt):** 2–4 igralci v istem rudniku v realnem času; pošilja se le izkopane ploščice in
      položaji (`room.send`), zelo lahko za omrežje. Tekma: kdo prvi zasluži X.
    - **Predlog za začetek:** najlažja od štirih in dobra za dnevni izziv.
58. ✅ **Alu obramba (v stilu Plants vs Zombies, tematika aluminijaste tovarne)** ★★ — prompt 81 ✅ (`475a09e`, svetova 1–2, prosta igra, dnevni izziv), prompt 82 ✅ (`db189d6`, svetovi 3–5, šef in konec, Nadurno delo, Preživetje, mini-igre, uganke, nadgradnje), prompt 83 ✅ (`02134d4`, co-op do 4, versus 1v1/2v2 v živo, boti, TV), prompt 84 ✅ (`789d0d7`, urejevalnik, nivoji igralcev, Tedenska izmena, trgovina)
    - **Igra:** mreža 5 vrst × 9 stolpcev, z leve braniš tovarno pred valovi **»rjavcev«** (rja, korozija,
      umazanija, oksidi). Kar pride do konca vrste, ustavi proizvodnjo.
    - **Vir energije** namesto sonca: **ingoti iz elektrolizne celice** (proizvodni stroj, ki ga postaviš).
    - **Stroji:** stiskalnica (strelja profile), valjarna (zid), ekstruder (prebojni strel skozi vrsto),
      hladilni ventilator (upočasni), kad z anodno oksidacijo (bomba na območje), viličar (enkratni »kosilnik« vrste).
    - **Sovražniki:** navadni rjavec, rjavec z vedrom (oklep), hitri prašni vrtinec, oksidni velikan, ki razbija
      stroje, letečo listje/umazanija, ki preleti zid.
    - **Logika:** simulacija s fiksnim korakom v `logic.js` (valovi, streli, trki) → testi; **dnevni izziv** je dnevni
      nabor valov iz seeda. Tap na mrežo je idealen za telefon.
    - **Multiplayer:** co-op (vsak ima svoje vrste) ali **versus** (en igralec pošilja rjavce, drugi brani, kot pri
      Lane wars). Pošiljajo se samo ukazi, zato je sinhronizacija lahka.
    - **Opomba:** tematika aluminijaste tovarne je v redu; za Impolovo ime in logotip v javni igri je bolje dobiti
      dovoljenje (pinball ga že uporablja v `assets/logos/impol.png`). Ne podvaja točke 4 (Obramba gradu je metanje
      stickmanov z miško, tu gre za mrežo in postavljanje strojev).
59. ✅ **Topovi na terenu (v stilu Worms)** ★★★ → združeno s točko 5 v **Aluminijada (N29, Impol × Alcad)**, 16 faz: [`PREDLOGI-VELIKE-IGRE.md`](PREDLOGI-VELIKE-IGRE.md)
60. ✅ **Jamar (platformer v stilu Prehistorika)** ★★★ — 1. in 2. del narejena (13 nivojev, 5 šefov, 2. krog, dnevni nivo, ghosti), 3. del (87: urejevalnik in dirka v živo) opuščen 28. 12. 2026; prompti [`85-jamar`](prompts/85-jamar.md),
    [`86-jamar-svetova`](prompts/86-jamar-svetova.md), [`87-jamar-urejevalnik-dirka`](prompts/87-jamar-urejevalnik-dirka.md)
    - **Igra:** platformer s strani. Jamski človek s kijem nabira hrano (točke), premaga dinozavre in živali, na koncu
      nivoja mora imeti dovolj hrane, da odpre izhod. Skrivne sobe, bonus predmeti, šefi na koncu sklopa.
    - **Nivoji:** JSON v `games/jamar/levels/` (kot proge v Krogli), sklopi: gozd, jame, ledena doba, vulkan.
    - **Hub:** ghost najboljšega časa (vzorec `ghost.js` iz Krogle), dnevni nivo, dirka z ghosti v živo prek `room.send`.
    - **Tveganje:** občutek skakanja (pospešek, »coyote time«, buffer skoka) in kontrole na dotik na telefonu; za
      več nivojev potreben urejevalnik → 2–3 prompti (1: gibanje, sovražniki, 6 nivojev, ghost; 2: urejevalnik,
      še nivoji, šefi; 3: dirka v živo).

**Vrstni red teh štirih:** Rudar → Alu obramba → Topovi (zdaj N29) → Jamar.

> Jamar (60) se žanrsko prekriva s Kresnikom (61). Razmejitev v promptih 85–87: Jamar je **arkadni** 16-bitni
> platformer (točke, čas, kvota hrane, kij, življenja, piksli 320×200, FM zvok), Kresnik poslikan platformer z
> zemljevidom. Skupen jima je motor ploščic (`games/jamar/engine/`, pisan splošno); kdor je narejen drugi, ga prevzame.

### Klasični platformer

61. 📝 **Kresnik (klasični platformer v duhu starih 2D platformerjev, npr. prvega Raymana)** ★★★ — prompti
    [`36-kresnik`](prompts/36-kresnik.md), [`37-kresnik-svetova`](prompts/37-kresnik-svetova.md),
    [`38-kresnik-finale`](prompts/38-kresnik-finale.md), [`39-kresnik-urejevalnik`](prompts/39-kresnik-urejevalnik.md)
    - **Žanr in občutek:** singleplayer 2D platformer s stranskim pogledom, **ročno »poslikanimi« svetovi** z globino
      (več plasti paralakse, mehke barve, svetloba), živahne animacije s stiskom in raztegom (squash & stretch),
      sposobnosti se odklepajo med igro, zemljevid sveta s potjo med nivoji, šefi na koncu svetov. Navdih je
      občutek starih platformerjev (Rayman 1995), **ne** njihovi liki, imena, nivoji ali grafika: junak, svetovi,
      sovražniki, glasba in zgodba so naši (slovenske pripovedke in pokrajine).
    - **Junak:** Kresnik, majhen svetlobni duh iz slovenskih pripovedk. Coprnica Mora je ukradla **Sonce** in ga
      razbila na drobce. Kresnik mora zbrati drobce in vrniti svetlobo deželi.
    - **Gibanje:** tek, skok z višino glede na to, kako dolgo držiš tipko, coyote time, buffer skoka, oprijem roba,
      kasneje lebdenje (listni plašč), prijem in zamah na kavljih (lijane, lučke) ter šprint.
    - **Napad:** **svetlobna krogla**, ki jo nabiješ (dlje držiš, dlje leti) in se vrne k tebi kot bumerang.
      Z njo omamiš sovražnike, prižigaš svetilke in zadevaš stikala.
    - **Zbiranje:** **iskrice** (100 = dodatno življenje oz. točke), v vsakem nivoju **6 ugaslih svetilk** (nekatere
      skrite), ki jih prižgeš; drobci Sonca so nagrada za šefe. Za finalni svet morajo biti prižgane vse svetilke
      (stara trda zasnova) ali vsaj 80 % (milejša nastavitev, odloči se ob uglaševanju).
    - **Svetovi (5 + finale):** 1 Pravljični gozd (Pohorje, jase, gobe, lijane), 2 Kraške jame (kapniki, podzemna
      reka, človeška ribica kot prijazen lik), 3 Planine (oblaki, veter, sneg, led), 4 Mlinska dolina (vodna kolesa,
      zobniki, žage, vodni tokovi), 5 Barje (megla, kolišča, močvirne luči), finale Morin grad. Šefi: Gobji kralj,
      Jamski rak, Ledeni orel, Mlinar-stroj, Vešča z Barja, Mora.
    - **Življenja:** klasično (3 življenja, več z iskricami, ob koncu »Konec igre« → nazaj na zemljevid) ali moderen
      način brez življenj (smrti se le štejejo). Izbereš ob začetku shranjene igre.
    - **Hub:** medalje glede na čas in svetilke, lestvica po nivoju in za celo igro (speedrun), ghost prijatelja v
      načinu »Na čas«, dosežki (100 %, vsi šefi brez poškodb), kasneje kozmetika (barva svetlobe, plašč, sled),
      urejevalnik nivojev in dnevni nivo.
    - **Tehnika:** lastna deterministična fizika na mreži ploščic (AABB, fiksen korak 120 Hz, brez knjižnice), izris
      v **Canvas 2D** (proceduralno narisani in v repoju ročno narisani SVG liki, brez tujih slik), Web Audio zvok.
      Ker je fizika lastna in čista, je posnetek vnosov determinističen tudi v Node → nivoje preverja posnetek vnosov.
    - **Razdelitev (4 prompti):** 36 = motor, gibanje, Kresnik, 1. svet (6 nivojev + šef), zemljevid, svetilke,
      življenja, medalje, ghost, drsniki; 37 = svetova 2–3, lebdenje, kavlji, voda, veter, led, nova sovražnika in šefa;
      38 = svetova 4–5, finale z Moro, šprint, način »Na čas« za celo igro, kozmetika v trgovini; 39 = urejevalnik
      nivojev, nivoji skupnosti, nivo tedna, dnevni nivo.

### Množične igre (top, vrata in horde)

62. ✅ **Gneča (top, vrata z množitelji in horde)** ★★–★★★ — 1. del ✅ [`40-gneca`](prompts/40-gneca.md) (`games/gneca/`), 2. del ✅ [`44-gneca-dvoboj`](prompts/44-gneca-dvoboj.md) (nova sklopa in trgovina; dvoboj in 2v2 opuščena 26. 12. 2026)
    - **Žanr:** mobilni »crowd« strelec. Spodaj je top, ki ga vlečeš levo in desno, in dokler držiš, strelja majhne
      tekače. Ti tečejo naprej po stezi skozi **vrata** (`+5`, `×2`, `×3`, `−10`, `÷2`), ki se lahko premikajo, in se
      zaletijo v **sovražno hordo**, ki prihaja z drugega konca (ena na ena, oba izgineta). Kdor pride do konca, ruši
      sovražni stolp. Ime, liki, nivoji, grafika in zvok so **naši**, ne kopija nobene obstoječe igre.
    - **Ali se da v tem repoju:** da. Three.js 0.160.0 že teče v Krogli. Stotine tekačev se izriše z enim
      `InstancedMesh`. Simulacija je 2D (x, z) s fiksnim korakom in prostorsko mrežo za trke, brez knjižnice in brez
      DOM-a, zato se da testirati v Node. Kamera 2,5D za topom, kot na mobilnih igrah tega žanra.
    - **Tveganje:** zmogljivost na telefonu (cilj 600 živih tekačev pri ≥ 40 FPS, nad mejo se tekači združujejo v
      »težje« z več življenji) in občutek vrat (vsak tekač gre skozi ista vrata samo enkrat, sicer se množica
      eksponentno napihne). Zato sta v prvem promptu stran z drsniki `?debug=1` in merjenje FPS.
    - **Glavne mehanike:**
      - **Polnilec velikana:** vsak izstreljen tekač polni merilec; ko je poln, top izstreli **velikana** (več HP,
        počasnejši, ruši vrata `−`). Kasneje še drugi posebni tekači (hitri, oklepni, bombaš).
      - **Sovražniki:** valovi horde, sovražni velikani s HP-jem nad glavo, stolpi, ki streljajo, ovire (ograje,
        valjarji, žage), **šef** na koncu sklopa.
      - **Nadgradnje med nivoji** s kovanci v igri (hitrost streljanja, začetni bonus, polnilec velikana, tip topa),
        ločeno od kovancev huba.
    - **Načini:** kampanja (nivoji v JSON, sklopi s temami: puščava, kanjon, tovarna, zima, neon), **dnevni nivo**
      iz `hub.dailySeed` (šteje prvi poskus), kasneje **dvoboj 1v1** (vsak top na svojem koncu iste steze, vrata
      na sredini, determinističen lockstep kot pri Lane wars) in **2v2**.
    - **Predlog razdelitve:** prompt 1 (`40-gneca`) = simulacija, izris, top, vrata, horde, velikani, stolpi,
      20 nivojev v dveh sklopih, nadgradnje, dnevni nivo, drsniki; prompt 2 (`41-gneca-dvoboj`, napiše ga prompt 40
      na koncu) = dvoboj 1v1/2v2 online, še dva sklopa, šefi, predmeti v trgovini (barva topa, kostumi tekačev).

### Kazino (ločena valuta)

63. ✅ **Kazino: avtomati za žetone** ★★ — prompti ✅ [`46-kazino-slot`](prompts/46-kazino-slot.md) (jedro, brezplačni vrtljaji), ✅ [`47-kazino-bonus-jackpot`](prompts/47-kazino-bonus-jackpot.md) (bonus, jackpot, lestvica), ✅ [`48-kazino-trgovina`](prompts/48-kazino-trgovina.md) (menjava, kozmetika za žetone) (`games/kazino/`)
    - **Ločena valuta (žetoni 🎰)**, da varianca ne poruši kovančne ekonomije: dnevni dvig na 1.000, menjava samo
      kovanci → žetoni, nikoli nazaj. Z žetoni se kupuje posebna kozmetika, ki je s kovanci ni.
    - **Izid računa strežnik** (Postgres funkcije v Supabaseu, seme iz pgcrypto), klient le prikazuje — brez goljufanja,
      brez offline načina. Motor determinističen iz semena (JS za simulacijo RTP, plpgsql za resnico, golden test).
    - Prvi avtomat »Zlatorogov zaklad«: razširjeni wild, brezplačni vrtljaji z naraščajočim množiteljem in lepljivimi
      wildi, bonus z izbiro, skupni jackpot med prijatelji. Motor odprt za nove avtomate (konfiguracija + vtičniki funkcij).
    - **Kasneje (brez prompta):** več avtomatov, blackjack/ruleta za več igralcev v lobbyju, poker med prijatelji.

### Dogodki v hubu in dnevne igre

Ideje, ki krepijo **obstoječe igre** (več razlogov za vsakodnevni obisk), in dve manjši igri, ki stojita na že
narejeni kodi (Herodle, skoki).

64. ✅ **Adventni koledar** ★ (hub, sezonsko 1.–24. 12.) — prompt [`49-adventni-koledar`](prompts/49-adventni-koledar.md)
    - Na dashboardu koledar s 24 okenci; vsak dan se odpre eno (po lokalnem datumu, zamujenih okenc **ni** mogoče
      odpreti za nazaj, lahko pa jih dokončaš isti dan do polnoči).
    - Za vsakim okencem je **mini izziv v eni od obstoječih iger** (npr. »skok čez 120 m na Planici«, »Božični pinball
      nad 50.000«, »Zaporedje dolžine 12«, »uganka Herodla v 4 poskusih«). Izzivi so v JSON-u
      (`shared/advent.json`: dan, igra, pogoj, nagrada), igra pogoj preveri sama ob `hub.reportGame`.
    - **Nagrade:** kovanci za vsako okence, 24. dan (ali za vseh 24) **božična kozmetika** (okvir avatarja, kapa,
      sled), ki je drugače ni mogoče kupiti. Na koledarju se vidi, koliko prijateljev je že odprlo današnje okence.
    - Napredek (odprta okenca) v `game_saves` prek `hub.writeSave`, ne samo lokalno. Nagrade samo prek RPC
      (`claim_quest` ali nova funkcija po vzoru nalog).
    - Isti mehanizem se da kasneje ponoviti za druge dogodke (velikonočni lov na jajca, poletni teden).
65. ✅ **Letni povzetek »Tvoje leto v mini igrah«** ★ (hub, zadnji teden decembra) — prompt [`50-letni-povzetek`](prompts/50-letni-povzetek.md)
    - Zgodba z diapozitivi (tap za naprej, kot na družbenih omrežjih): število odigranih iger, **najljubša igra**,
      najdaljši niz dni, najboljši rekord in mesto na lestvici, **prijatelj, s katerim si največkrat igral**,
      zasluženi in porabljeni kovanci, najredkejši dosežek, »tvoja ura« (ob kateri uri največ igraš).
    - Zadnji diapozitiv: kartica za deljenje (canvas → PNG) z avatarjem in kozmetiko (`ui.avatar`).
    - **Skupni pregled za družbo:** kdo je odigral največ, najbolj priljubljena igra skupine, skupno število iger.
    - Podatki iz obstoječih tabel (`game_scores`, poročila `report_game`, dosežki, nakupi), izračun v SQL funkciji
      (`security invoker` ovojnica), offline različica iz lokalnih podatkov z opombo, da je nepopolna.
66. ⬜ **Dnevni troboj** ★ (hub)
    - Vsak dan **3 naključne majhne igre** iz seeda dneva (npr. Reakcija, Ustavi uro, Zaporedje, kasneje Tarče,
      Stroop, Hitro računanje …), igrajo se zapored brez vmesnih menijev, **en poskus na dan**.
    - Rezultat vsake igre se pretvori v točke 0–1000 (normalizacija po igri, tabela v `shared/troboj.js`), seštevek
      gre na dnevno in tedensko lestvico troboja.
    - Igre morajo imeti **način vstavitve** (`?troboj=1` ali modul `play(opts) → Promise<rezultat>`), da jih troboj
      pokliče kot del zaporedja; dober razlog, da imajo vse majhne igre enak vmesnik.
    - Niz dni troboja in značka »troboj tedna« za zmagovalca; poskus dneva v `game_saves`.
67. ⬜ **Besedle (slovenski Wordle)** ★
    - Ugani slovensko besedo s **5 črkami** v 6 poskusih; abeceda s **č, š, ž** (tipkovnica na zaslonu po slovenski
      razporeditvi), barve zeleno/rumeno/sivo s pravilnim štetjem podvojenih črk.
    - **Dnevna beseda** iz `hub.dailySeed` (enaka za vse), statistika in niz, deljenje rezultata z emoji mrežo
      brez razkritja besede. Neomejena vadba z naključnimi besedami.
    - **Dvoboj:** ista beseda za dva igralca, kdo jo ugane v manj poskusih / hitreje (vzorec dvoboja iz Herodla).
    - Kasneje: 6- in 7-črkovni način, težki način (namigi se morajo uporabiti).
    - **Seznama besed:** ožji seznam rešitev (pogoste, brez lastnih imen in redkih sklonov) in širši seznam
      dovoljenih ugibanj; oba v repoju kot JSON. Logiko barvanja deli s Herodlom ali je v svojem `logic.js` s testi.
68. ⬜ **Nordijska kombinacija** ★★ — nadgradnja Smučarskih skokov (36), del točke 56
    - **Skok** iz obstoječe igre `skoki` (ista fizika in skakalnice), nato **tek** po Gundersenovi metodi: zaostanek
      v točkah po skoku se pretvori v zaostanek na štartu teka (npr. 1 točka = 4 s).
    - **Tek:** ritem pritiskanja levo-desno kot pri biatlonu (48): prehiter ritem dvigne utrip, prepočasen izgubi
      čas, na spustih počitek, v **zavetrju** za tekačem pred sabo porabiš manj moči. Kdor prvi pride v cilj, zmaga,
      zato je konec napet tudi za gledalce.
    - **Do 10 prijateljev** v istem teku (skupinski zasledovalni štart), ostali so AI ali ghosti.
    - Uporabi `shared/sport/` (tekma, sezona, kariera); tekaški modul naj bo ločen, da ga kasneje uporabi biatlon.

### Herodle — nadgradnje (ideje, 29. 11. 2026)

Vse uporabljajo obstoječe podatke (`heroes.js`, `hints.js`, kategorije Skupin v `groups.js`) in vmesnik načina iz
`games/herodle/README.md`. Kot Skupine: online lik ali uganka dneva na strežniku, offline javni seed, arhiv in vadba.

69. ✅ **Herodle: novi dnevni načini** ★★ — prompta 67 ✅ (Opis, Silhueta, `0ec2a78`) in 68 ✅ (Vsiljivec, Časovni trak, ultra dan, `8426cb5`)
    - **Opis brez imena:** kratek opis prizora ali lastnosti lika z **našimi besedami** (brez pravih citatov), namigi od
      splošnega do konkretnega; podobno kot Dosje, a v enem stavku na korak.
    - **Siluleta:** preprosta SVG oblika lika, sestavljena iz podatkov (ogrinjalo, rogovi, ušesa, čelada, krila; brez
      uradnih slik), vsak napačen poskus doda podrobnost (barva kostuma, simbol).
    - **Kdo ne sodi zraven:** 5 likov, eden je vsiljivec; uporabi kategorije Skupin (4 iz iste kategorije + 1, ki je
      v nobeni). Hiter način, rezultat = čas + pravilnost, po izboru se pokaže ime kategorije.
    - **Časovni trak:** razvrsti 5 likov po letu prvega stripa ali debija v MCU (povleci ali gumba ↑↓); po potrditvi
      barve kot v Klasiki (pravilno mesto / blizu), 3 poskusi.
    - Vsak način: svoj niz, lestvica, deljenje brez imen; popolni dan ostane nespremenjen (lahko »ultra dan«).
70. ✅ **Herodle: nadgradnja Skupin** ★ — prompt 69 (`07542ef`)
    - **Nedeljski mega izziv:** mreža 5×5 s 5 skupinami, 5 življenj, ločena lestvica.
    - **Namig za življenje:** razkrije ime ene (najlažje še nenajdene) skupine, stane 1 življenje; v deljenju 💡.
    - **Skupine prijateljev:** kdo je katero skupino našel prvi, porazdelitev napak, »najtežja skupina dneva« (najmanj
      igralcev jo je našlo pred koncem).
    - **Razlaga po koncu:** pri zavajajoči skupini pokaži, zakaj peti lik ne sodi zraven (npr. »iz Gothama, a ni
      antijunak«) — generator to že ve (`decoys`).
    - **Prijava sporne skupine:** gumb po koncu, prijave v tabeli (`herodle_group_reports`), da se hitro popravijo
      `ids`/`unsure` v `groups-curated.js`.
71. ✅ **Herodle: zbiranje in napredek** ★★ — prompta [`70-herodle-zgodbe-karte`](prompts/70-herodle-zgodbe-karte.md)
    (1. del ✅: zgodbe ekip, značke, grb, holo karte), [`71-herodle-sezone-liga`](prompts/71-herodle-sezone-liga.md) (2. del ✅: sezone, liga tedna)
    - **Herodex zgodbe:** ko odkriješ vse like ene ekipe, se odklene kratek naš opis ekipe in značka na profilu.
    - **Karte likov z redkostjo:** lik na 🥇 dobi »holo« kartico (animacija, ob `prefers-reduced-motion` mirna), ki jo
      lahko deliš (slika iz canvasa brez uradnih slik).
    - **Sezone:** mesečna tema (npr. december zlobci, poletje Netflix junaki) s posebnimi dosežki, nalogami in
      okvirjem za avatar v trgovini; razpored dneva rahlo daje prednost likom teme.
    - **Liga tedna:** točke za mesto v vsakem dnevnem načinu, tedenska lestvica čez vse načine, zmagovalec dobi značko.
    - Napredek prek `game_saves` / `herodle_state` (nikoli samo lokalno).

### Ideje sodelavca: C64 klasike (4. 12. 2026)

Tri igre z Commodora 64, ki jih je predlagal sodelavec. Cilj je **čim bližje igralnemu občutku** (kontrole, tempo,
zgradba nivojev, ena napaka = smrt, retro izgled), **ime, liki, grafika, glasba in nivoji pa so naši** (ne kopija
originala). Vse tri lepo pašejo k skupnemu CRT filtru (»Retro izgled za ves hub«) in dnevnemu seedu.

72. ✅ **Kamnito kolo (v stilu B.C.'s Quest for Tires)** ★★ — 1. del ✅ (`games/kolo/`, commit `4dd3b93`), 2. del ✅ (commit `fe8bd82`), prompta [`60-kamnito-kolo`](prompts/60-kamnito-kolo.md),
    [`61-kamnito-kolo-svetovi`](prompts/61-kamnito-kolo-svetovi.md) (`kolo` v `games.json` je `live`)
    - **Občutek originala:** jamski človek na **kamnitem enokolesu** se pelje s strani skozi samodejno drseč svet.
      Hitrost nadziraš (←/→ = počasneje/hitreje), skačeš čez skale, luknje in debla, se **skloniš** pod nizkimi
      vejami, preskakuješ po hrbtih **želv** čez jezero, bežiš pred valečimi kamni in vulkanskimi izbruhi. Vsak
      odsek ima svojo oviro, ki zahteva pravo hitrost (prepočasi = te dohiti, prehitro = ne ujameš tajminga).
    - **Naša različica:** junak in svet sta lastna (lahko kar **Jamar** iz točke 60 ali crossover z njim), cilj
      nivoja je npr. rešiti ukradeno kolo ali prijatelja. Odseki: gozd, reka z želvami/splavi, jama, vulkan, ledena
      doba, na koncu »šef« (velik dinozaver, ki ga moraš preskočiti ob pravem trenutku).
    - **Točkovanje:** razdalja in čas, bonus za preskočene ovire brez zaviranja. Življenja (3) kot v originalu ali
      moderen način (vrnitev na kontrolno točko, štetje padcev).
    - **Hub:** dnevna proga iz seeda (zaporedje odsekov), ghost najboljše vožnje, dirka z ghosti prijateljev v živo
      prek `room.send` (brez trkov).
    - **Tehnika:** Canvas 2D, pikselna grafika (16–32 px), lastna deterministična fizika (fiksen korak), ena roka na
      telefonu: gumbi Skok, Skloni se, drsnik hitrosti. Nivoji kot JSON zaporedje odsekov → lahek generator.
    - **Razdelitev:** en prompt za 6 odsekov in dnevno progo, drugi za več svetov, šefe in dirko v živo.

73. ✅ **Pot v svetišče (v stilu Aztec Challenge)** ★★ — 1. in 2. del ✅ (`games/svetisce/`) — prompta [`56-svetisce`](prompts/56-svetisce.md),
    [`57-svetisce-dvoboj`](prompts/57-svetisce-dvoboj.md) (`svetisce` v `games.json` je `live`; 2. del: nove preizkušnje in kozmetika, dvoboj in ghosti opuščeni 26. 12. 2026)
    - **Občutek originala:** zaporedje **sedmih zelo različnih preizkušenj** na enem zaslonu, vsaka s svojo
      mehaniko, ena napaka in začneš preizkušnjo znova (ali izgubiš življenje). Npr.: tek proti svetišču med
      letečimi kopji (skok/sklon ob pravem času), vzpon po stopnicah piramide med valečimi kamni, prehod čez most
      z luknjami, skakanje po kamnih v vodi s piranjami, dvorišče s padajočimi kamni, hodnik s pastmi. Zahtevno in
      hitro, a kratko — idealno za »še en poskus«.
    - **Naša različica:** lastno okolje in junak (npr. pot na skrivnostno goro ali v pozabljeno svetišče v džungli,
      ki ga izmislimo sami; brez uporabe imena in grafike originala). 7 preizkušenj, vsaka s 3 stopnjami hitrosti;
      po vseh sedmih se krog ponovi hitreje (kot arkadne klasike).
    - **Točkovanje:** točke za vsako preizkušnjo + bonus za čas; lestvica »najdlje prišel« in »najhitreje skozi
      vseh 7«.
    - **Hub:** dnevni izziv (vrstni red in hitrost pasti iz seeda), dvoboj z room kodo (oba igrata isti seed, rezultat
      nasprotnika v živo), dosežki za vsako preizkušnjo brez napake.
    - **Tehnika:** vsaka preizkušnja je svoj majhen modul z enakim vmesnikom (`start`, `update`, `draw`, izid) →
      dobro se testira v Node, kasneje se lahko posamezne preizkušnje uporabijo v Dnevnem troboju (66).
      Kontrole: 2–4 gumbi (levo, desno, skok, sklon), primerno za telefon.
    - **Razdelitev:** en prompt (★★), ker so preizkušnje majhne; drugi po potrebi za nove preizkušnje.

74. ✅ **Letalska patrulja (v stilu C64 1942)** ★★ — 1. in 2. del ✅ (`games/patrulja/`) — konkretna izvedba točke 29 (Vesoljski strelec) — prompta
    [`58-patrulja`](prompts/58-patrulja.md), [`59-patrulja-coop`](prompts/59-patrulja-coop.md) (`patrulja` v `games.json` je `live`; 2. del: nivoji 9–16, 2. krog, co-op, dvoboj, Patruljna tekma,
    ghosti z lestvice, kozmetika letala)
    - **Občutek originala:** navpično drseč strelec, propelersko letalo nad **morjem in otoki**, sovražna letala v
      formacijah z vseh strani (tudi od zadaj), **salto/luping** (omejeno število na nivo), med katerim si
      nedotakljiv, nadgradnje orožja iz rdeče formacije (dvojni strel, spremljevalni letali ob boku), na koncu
      nivoja velik bombnik ali letalonosilka. Ozek nabor barv in »čopast« C64 zvok.
    - **Naša različica:** izmišljen svet in strani (brez resničnih držav, zastav in zgodovinskih bitk), lastna
      letala in šefi; ena bojna kampanja s ~16 kratkimi nivoji (1–2 min) in pristankom na nosilki po vsakem.
    - **Točkovanje:** točke, odstotek sestreljenih, neporabljeni salti = bonus (kot v originalu). Življenja 3.
    - **Hub:** dnevni nivo iz seeda (valovi), dvoboj na istem seedu z rezultatom v živo, **co-op 2 igralcev**
      (dve letali, host-authoritative prek `room.send`), ghost ni smiseln → lestvica in replay iz vnosov.
    - **Tehnika:** Canvas 2D, pikselna grafika (lastni sprite-i v kodi ali SVG), fiksen korak za ponovljive
      valove, valovi in poti sovražnikov v JSON (Bezierjeve poti). Kontrole: tipke/WASD + streljanje, salto na
      ločeno tipko; telefon: vlečenje letala s prstom, samodejno streljanje, gumb za salto.
    - **Razdelitev:** prompt 1 = letenje, streljanje, salto, nadgradnje, 8 nivojev, šef; prompt 2 = še 8 nivojev,
      co-op, dnevni nivo, kozmetika letala v trgovini.

75. 📝 **Peščena ura (v stilu DOS Prince of Persia)** ★★★ — kinematografski platformer v ječi pod časovnim pritiskom — prompti
    [`62-pescena-ura`](prompts/62-pescena-ura.md), [`63-pescena-ura-vrh`](prompts/63-pescena-ura-vrh.md),
    [`64-pescena-ura-urejevalnik`](prompts/64-pescena-ura-urejevalnik.md) (`pescena-ura` v `games.json` je `soon`)
    - **Občutek originala:** lik ima težo in vztrajnost. Tek, previden korak do roba, skok z mesta in z zaletom, oprijem
      roba, plezanje, spust z roba. Vsak gib je animacija, ki jo moraš izpeljati do konca (ni obračanja sredi skoka).
      Ječa je sestavljena iz zaslonov (preklop zaslona, brez drsenja). Pasti: bodice iz tal, rezila v stenah, tla, ki se
      podrejo, vrata na stikala v tleh in padci, ki ranijo ali ubijejo. Dvoboji z mečem: parada, udarec, umik. Čez vse
      teče **ura** (npr. 30 min za celo pot), zato je vsaka napaka draga.
    - **Naša različica:** izmišljen svet, liki in zgodba (brez sultanov, princes in orientalskih kopij). Npr. peščena trdnjava,
      kjer junak lovi uro, ki se izteka. Lastna grafika: »rotoskop« silhuete, risane v kodi iz skeletnih poz
      (gladka animacija brez sprite listov), omejena paleta in tople barve bakel.
    - **Struktura:** ~8 nivojev (ječa, cisterne, stolp, strehe …), napitki (zdravje, več življenjskih točk), ključ za
      vrata na koncu, šef na zadnjem nivoju. Shranjevanje na začetku nivoja s preostalim časom (kot original).
    - **Hub:** lestvica preostalega časa (speedrun), ghost najhitrejšega prijatelja po nivoju, **dnevni stolp**
      (en kratek nivo iz seeda, enak za vse, prvi poskus šteje), dosežki (brez napitkov, brez dvoboja, pod X min).
      Napredek (nivo, čas, življenja) online prek `cloudSync`. Kasneje urejevalnik ječ in ječe skupnosti
      (infrastruktura iz Krogle/Motorista).
    - **Tehnika:** Canvas 2D, fiksen korak (determinizem za ghoste in posnetke), mreža ploščic na zaslon (npr. 10×3
      »nadstropij«), stanja lika kot avtomat (animacija določa, kdaj je vnos sprejet). Kontrole: puščice + Shift
      (previdno / meč), telefon: plošček levo, gumbi skok, akcija, meč.
    - **Razdelitev:** prompt 1 = gibanje, pasti, 4 nivoji, ura, napitki, dvoboj; prompt 2 = še 4 nivoji, šef, ghosti,
      dnevni stolp; prompt 3 (neobvezno) = urejevalnik in ječe skupnosti.

76. 📝 **Grajske kleti (raycaster v stilu Wolfenstein 3D)** ★★★ — psevdo-3D labirint za do 10 igralcev v živo — prompta
    [`65-kleti`](prompts/65-kleti.md), [`66-kleti-kepanje`](prompts/66-kleti-kepanje.md) (`kleti` v `games.json` je `soon`)
    - **Občutek originala:** hiter pogled iz prve osebe v labirintu pravokotnih hodnikov, vrata, ki se odprejo,
      skrivni prehodi za stenami, ključi, zakladi. Vse na mreži, raycasting na platnu (brez WebGL), pikselne teksture.
    - **Naša različica:** grajske kleti in brez nasilja. Igralci se obmetavajo s **snežnimi kepami / barvnimi puščicami**,
      zadetek pomeni »zamrznjen 3 s« ali točko nasprotniku. Lastne teksture in liki (v kodi ali SVG).
    - **Načini:** *Lov na zaklad* (vsi iščejo zaklade v istem labirintu iz seeda, kdo več v 5 min), *Kepanje*
      (deathmatch na točke, 2–10), *Ujemi zastavo* (2 ekipi), solo *Pobeg iz kleti* (najti izhod in ključe na čas,
      dnevni labirint iz seeda, lestvica časov).
    - **Hub:** lobby z room kodo, `room.send` pozicij ~15×/s (host preverja zadetke in točke), prenos hosta,
      `ui.results`, `reportGame` enkrat na igralca. Kozmetika: barva kape, tekstura kep, sled.
    - **Tehnika:** DDA raycaster, ena tekstura na steno, sprite-i (igralci, zakladi) z z-bufferjem po stolpcih,
      generator labirintov iz seeda + ročni zemljevidi v JSON. Kontrole: WASD + miška (pointer lock) ali puščice;
      telefon: dva navidezna ploščka (hoja / obračanje) in gumb za met.
    - **Razdelitev:** prompt 1 = raycaster, solo Pobeg iz kleti, dnevni labirint, lestvica; prompt 2 = multiplayer
      (Kepanje, Lov na zaklad, zastava), kozmetika.

**Vrstni red teh treh:** Pot v svetišče (najmanjša, dober dnevni izziv) → Letalska patrulja (zapolni točko 29) →
Kamnito kolo (lahko skupaj z Jamarjem).

### Zbirateljska igra s kartami (5. 12. 2026)

77. ✅ **Arkana (zbirateljska igra s kartami v duhu Yu-Gi-Oh)** — 1. del narejen (prompt 72, `9f9a58e`: motor, set 1, decki, trening, peskovnik), 2. del (prompt 73, `845b085`: iskre, zbirka, paketki, album, prah), 3. del (prompt 74, `9fa864b`: kampanja »Dežela arkan«), 4. del (prompt 75, `a5dac1f`: dvoboj online, paketni turnir), 5. del (prompt 76, `4d5d6f0`: menjava in tržnica), 6. del (prompt 77: 2 proti 2, uganka dneva, 2. komplet »Mrak nad Barjem«, kozmetika) — ★★★ (delovno ime; drugi predlogi: *Karte usode*,
    *Dvoboj senc*) — dvoboji s kartami, **odpiranje paketkov**, zbirka, deckbuilding, trgovanje in tržnica
    - **Občutek:** dvoboj dveh igralcev s **pošastmi** (napad/obramba, položaj napad ali obramba, karta lahko leži
      obrnjena), **uroki** in **pastmi** (odziv v nasprotnikovi potezi), žrtvovanje šibkejših pošasti za priklic
      močnih, življenjske točke (npr. 4000 za krajše dvoboje), deck 30–40 kart. Mehanike so splošne za žanr, **imena,
      karte, liki, grafika in pravila v podrobnostih pa so naši** (nobene karte, imena ali okvirja iz Yu-Gi-Oh).
    - **Zbiranje (srce igre):**
      - **Paketki** v trgovini igre (npr. 9 kart: 7 navadnih, 1 redka ali boljša, 1 »zlata reža« z možnostjo za
        višjo redkost). Odpiranje kot obred: trganje ovitka, karte se obračajo ena za drugo, zadnja z zamikom,
        sij in zvok glede na redkost, hitri gumb »odpri vse« za stare roke.
      - **Redkosti (lastna imena, vsaka s svojim videzom):** navadna → redka (srebrno ime) → super redka (holo slika) →
        ultra redka (zlato ime + holo) → **ultimativna** (reliefni okvir) → **duh** (bel, prosojen hologram, najredkejša).
        Holo učinek s CSS (`mask`, gradienti, nagib z miško/žiroskopom), brez slikovnih datotek za sij.
      - **Kompleti (edicije)** po ~80–100 kart, album z odstotkom zbranega, »varovalka sreče« (najkasneje vsak
        N-ti paketek zagotovljena ultra redka), podvojene karte se lahko razstavijo v **prah**, s prahom izdelaš
        manjkajočo navadno/redko karto (ne pa najvišjih redkosti, da ostane lov).
    - **Načini:**
      - **Kampanja:** zemljevid nasprotnikov (boti z lastnimi tematskimi decki in osebnostjo), poglavja s šefi,
        nagrade so karte, paketki in valuta igre. Kasnejša poglavja zahtevajo boljši deck.
      - **Trening proti botu:** izbereš bota (težavnost) in deck — svojega ali **prednastavljenega**.
      - **Prednastavljeni decki** (4–6 tematskih): za trening in za dvoboj, kjer imata oba enak deck ali vsak izbere
        svojega. Novinec lahko igra takoj, brez zbirke.
      - **Paketni turnir (sealed):** vsak dobi npr. 6 svežih paketkov (samo za ta način), odpre, iz tega sestavi deck
        in igra proti botom ali prijateljem; po koncu karte (ali del) obdrži kot nagrado.
      - **Dvoboj 1v1 online** z room kodo (lastni decki, enak deck ali prednastavljeni) in **2v2 ekipno**: vsak igralec
        ima svoje polje, ekipa si deli življenjske točke, vrstni red potez A1 → B1 → A2 → B2, pasti lahko ščitijo
        soigralca.
      - **Uganka dneva** iz `hub.dailySeed`: dano stanje polja, zmagaj v tej potezi (lestvica, kdo jo reši, prvi
        poskus šteje).
    - **Ekonomija in trgovanje:**
      - **Ločena valuta igre** (kot žetoni v Kazinu): služiš jo v kampanji, dnevnih nalogah in dvobojih, menjava
        kovanci huba → valuta samo v eno smer. Tako paketki ne porušijo kovančne ekonomije.
      - **Menjava med igralci:** ponudba (moje karte + valuta ↔ tvoje karte), druga stran sprejme ali zavrne;
        zamenjava je atomična v eni Postgres funkciji.
      - **Interna tržnica:** oglas karte za ceno, nakup kupi takoj, provizija ~5 % izgine (odtok valute), zgodovina
        cen in »povprečna cena zadnjih 7 dni« pri vsaki karti, oglasi potečejo po 7 dneh.
    - **Ali se da v tem repoju:** da, a je to največji projekt na seznamu.
      - **Strežnik je obvezen za vse, kar ima vrednost:** odpiranje paketkov (RNG s `pgcrypto` na strežniku, kot v
        `kazino.sql`), zbirka (`tcg_collection`), valuta (`tcg_wallet` + dnevnik), tržnica in menjave so Postgres
        funkcije z RLS; klient samo prikazuje. Nagrade kampanje omejene na dan in na zmago (`report_game`). Napredek je
        tako ali tako online (glej pravilo *napredek mora biti online*).
      - **Offline način (pravilo repoja):** trening, prednastavljeni decki, uganka dneva in dvoboj v več zavihkih
        delujejo z `?offline=1`; zbirka, paketki, kampanjske nagrade, menjava in tržnica pa so kot Kazino
        `"online": true` (lokalni adapter RPC-je zavrne, paketkov ne ponareja).
      - **Motor pravil** v čistem JS (brez DOM-a), determinističen iz semena → testi v Node, isti motor za bote,
        uganko dneva in online. Učinki kart kot majhen **JSON jezik** (sprožilec, pogoj, dejanje, tarča), zato se
        nove karte dodajajo brez nove kode.
      - **Online dvoboji:** poteze so na vrsto, zato zadošča obstoječi `push_move`/`room_state` (brez realtime
        fizike). **Skrita informacija** (roka, vrstni red decka) je težava, ker ni strežnika, ki bi deljal: za
        prijatelje je dovolj zaupanje + *commit-reveal* (vsak na začetku pošlje hash svojega mešanja, na koncu ga
        razkrije in drugi preveri, da je deck res iz njegove zbirke in ni bil prirejen). Strožje = dvoboj kot
        Postgres funkcije (počasneje, kasneje po potrebi).
      - **Boti:** hevristika (vrednost polja, grožnja, varnost pred pastmi) + iskanje 1–2 potez naprej; težavnost
        kot globina in »napake«.
      - **Grafika je glavno tveganje:** 80–100 ilustracij na komplet. Predlog: enoten okvir v SVG/CSS, ilustracije
        **proceduralno iz delov** (telo, glava, oči, rogovi, krila, element, barva iz semena karte) v istem slogu, kar
        da poln komplet takoj; kasneje lahko uporabnik doda lastne slike za najredkejše karte. Kenney **Playing Cards
        Pack**, **Casino Audio** (mešanje, polaganje kart) in **Interface Sounds** za zvok.
    - **Predlog razdelitve (6 promptov):** 1 = motor pravil, JSON učinki, 1. komplet (~90 kart), prednastavljeni
      decki, trening proti botu, deckbuilder; 2 = strežnik: zbirka, valuta, paketki, odpiranje z redkostmi in
      holo učinki, album, prah; 3 = kampanja (zemljevid, ~20 botov, šefi, nagrade); 4 = dvoboj 1v1 online
      (commit-reveal, enak/lastni deck) + paketni turnir; 5 = menjava in tržnica; 6 = 2v2 ekipno, uganka dneva,
      2. komplet, kozmetika (ovitki kart, podloge, avatarji) v trgovini huba.
    - **Prompti (6. 12. 2026):** [72](prompts/72-arkana.md) motor in trening · [73](prompts/73-arkana-zbirka.md) zbirka in paketki ·
      [74](prompts/74-arkana-kampanja.md) kampanja · [75](prompts/75-arkana-dvoboj.md) dvoboj online in sealed ·
      [76](prompts/76-arkana-trznica.md) menjava in tržnica · [77](prompts/77-arkana-2v2-komplet.md) 2v2, uganka dneva, 2. komplet, kozmetika.

### Hub: preglednost in profil (8. 12. 2026)

78. ✅ **Pregledni dashboard, javni profil in katalog dosežkov** ★★ (hub) — prompt [`78-profil-dosezki`](prompts/78-profil-dosezki.md) (`e6e7b0b`)
    - Dashboard: igre v ospredje, polje za kodo sobe majhno v glavi (na vseh straneh huba), kompaktna vrstica »jaz«,
      lobbyji samo, ko obstajajo, naloge in lestvica v dveh stolpcih, pas »Nazadnje igrano«.
    - `profile.html?id=…`: vizitka s kozmetiko, statistika, rekordi, dosežki; klik na igralca (`ui.who`) povsod odpre profil.
    - Dosežki se z dashboarda preselijo na profil: skupni katalog `shared/achievements.js` (tudi zaklenjeni in skriti),
      skupine po igrah in kategorijah, napredek »x / y«, filtri, oznaka kozmetike, ki jo dosežek odklene.

### Nove ideje: roguelike, dirka, izbire, tower defense (14. 12. 2026)

Vse štiri so izvedljive na obstoječi arhitekturi (ena mapa `games/<id>/`, čista logika v `logic.js` s testi, offline
način, `hub.reportGame`, napredek prek `shared/progress.js`). Ime, svet in pravila so naši, ne kopija obstoječe igre.

79. ⬜ **Roguelike: Spust v brezno** ★★–★★★
    - **Igra:** potezni roguelike na mreži (premik = poteza, sovražniki se premaknejo za tabo). Vsak spust je nov,
      generiran iz seeda: sobe, hodniki, pasti, skrinje, trgovec; vsakih 5 nadstropij šef. Smrt = konec spusta.
    - **Gradnja med spustom:** ob vsakem nadstropju izbereš 1 od 3 nagrad (relikvije s sinergijami, npr. »vsak 3. udarec
      zažge«), napitki in zvitki, ki jih ne poznaš, dokler jih ne preizkusiš.
    - **Svet:** jame in podzemlje iz slovenskih pripovedk (škratje, Vile, Pehtra, zmaj v breznu); ne podvaja Kresnika
      (ta je platformer, tu gre za potezno taktiko).
    - **Hub:** **dnevni spust** (isti seed za vse, en poskus, lestvica po globini in točkah), med spusti trajni odklepi
      (novi liki, relikvije v nabor) v `game_saves`. Ghost: na lestvici si ogledaš posnetek poteze za potezo.
    - **Multiplayer (2. prompt):** co-op za 2–4 v istem breznu, potezno prek `room.pushMove` (krog: vsi odigrajo, nato
      pošasti) — sinhronizacija trivialna, ker je vse deterministično iz seeda in potez.
    - **Zakaj izvedljivo:** potezna logika je majhna in odlično testabilna; največ dela je v vsebini in ravnovesju.
      Kenney: **Tiny Dungeon** / **1-Bit Pack** (2D ploščice in liki) kot možnost, rezerva so emoji/SVG.
    - **Predlog razdelitve:** 1 = generator, gibanje, boj, 10 nadstropij, relikvije, dnevni spust; 2 = odklepi, šefi,
      več likov, co-op; 3 (neobvezno) = urejevalnik izzivov.
80. 📝 **Dirka: Cesta čez prelaz (psevdo-3D arkadna dirka)** ★★ — prompta [`90-cesta`](prompts/90-cesta.md), [`91-cesta-kariera-dirka`](prompts/91-cesta-kariera-dirka.md)
    - **Igra:** retro cestna dirka s pogledom izza avta (psevdo-3D cesta iz segmentov kot v arkadah poznih 80.),
      ovinki, klanci, promet, kontrolne točke s časom. Izbiraš razcepe ceste (kot razcepi v Motoristu).
    - **Proge:** izmišljene slovenske ceste (prelaz s serpentinami, obala, avtocesta ponoči, snežna cesta); proga
      je JSON segmentov, dnevna proga iz seeda.
    - **Ni podvajanje:** Avtomobilčki (10) so 3D RC dirke po stanovanju, Krogla in Motorist sta fizikalni spretnosti;
      to je hitra arkadna vožnja s preprosto fiziko in občutkom hitrosti. Zelo lahka za telefon (nagib ali dva gumba).
    - **Hub:** ghost najboljšega časa, **dirka do 10 v živo** (drugi so prosojni avti, položaj prek `room.send`),
      kariera z nadgradnjami (motor, gume, menjalnik) v `game_saves`, barve in nalepke v trgovini (samo videz v dirkah
      v živo in na dnevni lestvici, nadgradnje le v karieri, da so lestvice poštene).
    - **Zakaj izvedljivo:** psevdo-3D cesta je znana in poceni tehnika na canvasu (brez Three.js), deluje tudi na šibkih
      telefonih. Kenney: **Racing Pack** (2D) za avte in ovire kot možnost, rezerva narisana s canvasom.
    - **Predlog razdelitve:** 1 = cesta, vožnja, promet, 6 prog, ghost, dnevna proga; 2 = kariera, dirka v živo, trgovina.
81. ⬜ **Igra izbir: Župan (zgodba z odločitvami)** ★–★★
    - **Igra:** si župan izmišljene slovenske vasi. Prihajajo karte s prošnjami (»Gasilci hočejo nov kombi«,
      »Medved v koruzi«), ti povlečeš levo ali desno. Vsaka izbira premakne 4 kazalnike (blagajna, ljudje, narava,
      cerkev/društva); če kateri pade na 0 ali preseže 100, je mandata konec. Rezultat: število let na položaju.
    - **Globina:** verige dogodkov (odločitev danes odklene karto čez 3 leta), liki, ki se vračajo, več koncev, zbirka
      odkritih koncev in likov (»Kronika«) v `game_saves`.
    - **Party način (do 10, za TV):** TV pokaže karto, vsi na telefonih glasujejo, večina odloči; po vsaki izbiri
      se vidi, kdo je glasoval kako. Zelo družabno, ker se vsi prepirajo.
    - **Dnevni mandat:** isti seed kart za vse, lestvica po letih.
    - **Zakaj izvedljivo:** logika je najpreprostejša od štirih (stanje + seznam kart v JSON); večina dela je pisanje
      kart (150+ za prvi del). Slike kart so dobra priložnost za AI grafiko (Codex, `art.config.js`), rezerva emoji.
    - **Predlog razdelitve:** 1 = motor kart, kazalniki, 150 kart, konci, dnevni mandat, party glasovanje;
      2 = drugo obdobje (npr. »Župan v prihodnosti«) in Kronika.
82. 📝 **Tower defense: Obramba prelaza (klasičen TD s potjo)** ★★ — prompta 88–89
    - **Igra:** sovražniki gredo po vnaprej določeni poti, ti na prosta mesta postavljaš in nadgrajuješ stolpe
      (lokostrelec, top, čarovnik z ledom, katapult), vsak stolp ima 2 veji nadgradnje. 20 valov, med valovi ekonomija.
    - **Ni podvajanje:** Alu obramba (58) je mreža z vrstami (PvZ), Obramba gradu (4) metanje z miško, Lane wars (3)
      pošiljanje enot; tu je klasična pot z mesti za stolpe. Če bo narejena le ena obramba, izberi med 58 in 82.
    - **Načini:** kampanja 12 zemljevidov (zvezdice za težavnost), **dnevni zemljevid** z naključnimi pravili
      (»samo 3 vrste stolpov«), **neskončni način** za lestvico.
    - **Multiplayer:** co-op 2–4 na istem zemljevidu (vsak ima svoje zlato, skupna življenja) ali versus, kjer
      nasprotnik kupuje dodatne sovražnike v tvoj naslednji val. Pošiljajo se samo ukazi (postavi, nadgradi, pošlji),
      simulacija je deterministična s fiksnim korakom.
    - **Zakaj izvedljivo:** simulacija valov in stolpov je čista logika za teste; tap na mesto je idealen za telefon.
      Kenney: **Tower Defense Kit** (3D) ali **Tower Defense (top-down)** (2D) — eden od njiju, rezerva SVG.
    - **Predlog razdelitve:** 1 = motor, 6 stolpov, 8 zemljevidov, kampanja, dnevni; 2 = co-op/versus, še zemljevidi,
      neskončni način, trgovina.

**Vrstni red teh štirih:** Župan (81, najmanj kode, takoj party igra) → Tower defense (82) → Roguelike (79) →
Dirka (80).

### Velik projekt: taktika s kartami in bazo (17. 12. 2026)

Prva igra, zasnovana za **~18 promptov** (ne 2–4): dolga kampanja, ki se igra več dni. Zvrst: taktični boj s kartami
na majhnem bojišču + baza med misijami z odnosi med junaki (uporabniku je bila všeč ta zvrst). Svet, liki, imena in
pravila so naši, ne kopija obstoječe igre.

83. 🟡 **Nočna straža (taktika s kartami, baza, kampanja)** ★★★ — načrt serije [`prompts/nocna-straza/NACRT.md`](prompts/nocna-straza/NACRT.md)
    - **Velja načrt, ne spodnji opis, kjer se razlikujeta (19. 12. 2026):** izključno za enega igralca (brez sodelovalne misije,
      dnevnega izziva, lestvic in ghostov), najprej prototip ene bitke, nato eno poglavje s 5 misijami, baza šele za njim.
    - **Svet:** junaki iz slovenskega izročila (Peter Klepec, Martin Krpan, Vila, Kurent, Desetnica, trentarski
      lovec …) proti temnim bitjem (vedomci, volkodlaki, more, povodni mož, Pehtra kot šefica poglavja). Liki iz
      izročila so prosti, slog in opisi naši.
    - **Boj (jedro):** v misijo gredo 3 junaki, vsak s svojim kompletom kart (napad, sposobnost, junaštvo). Na potezo
      3 odigrane karte in 2 menjavi; navadne karte nabirajo **junaštvo**, ki ga porabijo močne karte. Bojišče z
      okoljem (soda, stebri, ograje): odbijanje sovražnikov v stene in drug v drugega. Različni cilji misij (preživi
      N potez, zaščiti vaščana, prekini obred, šef).
    - **Baza (drugi pol igre):** dan in noč (ponoči misija, podnevi baza). **Prijateljstvo** z junaki (pogovori, darila,
      skupne dejavnosti) odklepa pasivne bonuse in kombinirane napade. Kovačija/zeliščarna: izdelava in nadgradnja
      kart, združevanje dvojnikov. Raziskovanje okolice baze (skrivnosti, viri, delčki zgodbe).
    - **Kampanja:** 4 poglavja (vas, gozd, gore, podzemlje), ~25 glavnih misij + stranske, zgodba z dialogi, glavni
      zlobnež, odločitve, ki spremenijo konec. Ves napredek (misije, karte, prijateljstva, viri) v `game_saves` prek
      `shared/progress.js`; offline deluje lokalno.
    - **Party (kasnejši prompti):** sodelovalna misija, vsak prijatelj vodi enega junaka, potezno prek
      `room.setState`/`room.pushMove`; dnevni izziv (isti seed misije, lestvica po potezah in točkah).
    - **Ni podvajanje:** Arkana (77) je zbirateljska kartaška igra 1v1 brez bojišča in baze; Spust v brezno (79) je
      roguelike na mreži brez kart in brez trajne baze; Kresnik (61) je platformer. Morda se da ponovno uporabiti del
      Arkaninega kartaškega motorja (komplet, roka, vlečenje) — preveri v 1. promptu.
    - **Struktura:** `games/nocna-straza/` z moduli v slogu Arkane (`engine/`, `cards/`, `campaign/`, `base/`, `ui/`,
      `data/`); podatki (karte, misije, dialogi) v tabelah, da kasnejši prompti večinoma dodajajo vsebino. Čista
      logika boja v testih, avtopilot za ravnovesje (vzorec `tools/alu-obramba-tune.mjs`).
    - **Grafika:** portreti junakov in sovražnikov ter pokrajine poglavij so dobra priložnost za AI grafiko
      (`art.config.js`, podmape kot pri kampanji Arkane); rezerva SVG/emoji.
    - **Predlog razdelitve (~18 promptov):**
      1–4 = bojišče, 3 junaki, karte, junaštvo, sovražniki in njihov AI, okolje in odbijanje;
      5 = vadnica in prva misija, zmaga/poraz, shranjevanje;
      6–8 = baza: dan in noč, prijateljstva in dialogi, izdelava in nadgradnja kart;
      9–12 = 4 poglavja kampanje (nova bitja, mehanika in šef v vsakem);
      13–14 = 8 junakov skupaj, kombinirani napadi, odklepi;
      15 = zgodba, odločitve, konci;
      16–17 = sodelovalna misija s prijatelji, dnevni izziv, lestvica, trgovina;
      18 = AI grafika, zvok, ravnovesje (avtopilot čez kampanjo).

### Veliki projekti: nove igre in razširitve (18. 12. 2026)

Ideje za 8–18 promptov vsaka (po obsegu kot Nočna straža, 83). Razdelitve so okvirne; pred prvim promptom naredi načrt
serije. Vsak prompt naj pusti igro igralno. Imena, svet in pravila so naši.

**Nove igre**

84. ⬜ **Liga prijateljev (športni menedžer, nogomet ali hokej)** ★★★ (~18 promptov)
    - **Igra:** vsak prijatelj vodi svoj izmišljen klub v skupni ligi, proste klube vodi AI. Ureja postavo, taktiko,
      trening, mladinsko šolo in finance. Krog se odigra ob določeni uri (npr. vsak dan ob 20h), tudi če nihče ni prijavljen.
    - **Tekma:** deterministična simulacija iz semena, 2D posnetek s komentarjem v slovenščini; izmišljeni igralci in klubi.
    - **Prestopi:** prestopni rok, ponudbe in protiponudbe; vzorec menjave in tržnice iz Arkane (prompt 76).
    - **Sezona:** pokal, napredovanje in izpad, novinarske konference z izbirami, dosežki.
    - **Glavno tveganje:** kdo izračuna krog. Simulacija mora teči na strežniku (`pg_cron` + plpgsql ali edge function) ali
      pa jo izračuna prvi klient po uri in jo ostali preverijo iz semena. Odloči v 1. promptu. Offline: solo liga z AI.
    - **Razdelitev:** 1–3 simulacija tekme in ravnovesje; 4–6 klub, igralci, trening; 7–9 liga in urnik krogov;
      10–12 prestopi in mladinci; 13–15 posnetek tekme in komentar; 16–18 pokal, sezone, dosežki, trgovina.
    - **Ni podvajanje:** Namizni nogomet (46) je spretnostna igra s fiziko. Kenney: preveri športne pakete (neobvezno).
85. ⬜ **Dolina (kmetija in vas s prijatelji)** ★★★ (~18 promptov)
    - **Igra:** kmetija, obrt in vas v slovenskem podeželju; letni časi sledijo koledarju. Pridelki, živali, ribolov,
      rudnik, kuhanje, sejem, vaščani z odnosi in zgodbami, prazniki (pust, trgatev, koline).
    - **S prijatelji:** obiski kmetij, menjava pridelkov, skupni projekti vasi (»obnovimo gasilski dom«: vsak prispeva).
    - **Glavno tveganje:** količina vsebine in dolgoročno ravnovesje; podatki naj bodo v tabelah, da kasnejši prompti
      večinoma dodajajo vsebino.
    - **Razdelitev:** 1–4 svet, gibanje, njive, čas; 5–7 živali, ribolov, obrt; 8–10 vaščani in zgodbe; 11–12 rudnik;
      13–15 obiski, menjava, skupni projekti; 16–18 prazniki, zbirke, grafika in ravnovesje.
    - Kenney: Nature, Food in Survival Kit so že preneseni.
86. ⬜ **Brezno pod gradom (potezni dungeon crawler iz prve osebe)** ★★★ (~15 promptov)
    - **Igra:** skupina 4 junakov, korak po mreži, razredi, uroki, oprema, uganke s stikali, samodejni zemljevid,
      10 nadstropij s šefi; co-op, kjer vsak vodi enega junaka; dnevno nadstropje iz semena.
    - **Temelj:** izris iz Grajskih kleti (65, še čaka). Kleti imajo svoj koncept (zvezno gibanje, snežaki, čas pobega), zato
      prompta 65–66 **ostaneta**; to je ločena igra, ki prevzame raycaster.
    - **Razdelitev:** 1–3 gibanje, skupina, boj; 4–6 razredi, uroki, oprema; 7–11 nadstropja, uganke, šefi;
      12–13 co-op; 14–15 dnevno nadstropje, zgodba, grafika, ravnovesje.
    - **Ni podvajanje:** Spust v brezno (79) je roguelike od zgoraj z enim junakom in smrtjo kot koncem spusta.
87. ⬜ **Zvezdna pot (vesoljsko trgovanje in raziskovanje)** ★★★ (~18 promptov)
    - **Igra:** skupna galaksija za vse prijatelje; cene na postajah se odzivajo na trgovanje vseh. Misije, nadgradnje
      ladje, frakcije, pirati in 2D boj v realnem času.
    - **Glavno tveganje:** skupno gospodarstvo na strežniku in povezava trgovanja z bojem; najbolj tvegana od novih iger.
    - **Razdelitev:** 1–4 let in boj; 5–7 trgovanje in postaje; 8–10 ladje in misije; 11–13 skupna galaksija;
      14–16 frakcije in zgodba; 17–18 dogodki, grafika, ravnovesje.

Sem spadajo še **Plemena (1)**, razširjena na ~18 promptov (razdelitev pri točki 1).

**Razširitve obstoječih iger**

88. ⬜ **Zimske igre (Skoki → večdisciplinska zimska kariera)** ★★★ (~15 promptov)
    - Združi ideje Biatlon (48), Veleslalom (49), Bob in sankanje (50), Nordijska kombinacija (68) in zimski del točke
      56 v eno serijo na obstoječem `shared/sport/` (tekma, sezona, kariera, KO, replay).
    - **Kariera:** več sezon, zimske igre vsake 4 sezone, sponzorji, forma in poškodbe, oprema, skupna tabela medalj.
    - **Razdelitev:** 1–3 tekaški modul in nordijska kombinacija; 4–6 biatlon (strelišče je nov modul, Tarče (27) še
      niso narejene); 7–8 veleslalom in smuk; 9–10 bob; 11–13 skupna kariera in zimske igre; 14–15 vikend dogodek do 10
      v živo, trgovina.
    - Skoki ostanejo samostojna igra z nedotaknjenimi lestvicami; pred tem je smiseln prompt 31 (odriv in let).
89. ⬜ **Arkana: 2. leto** ★★★ (~12 promptov, po promptu 77)
    - **Del je v serijah:** TV način z gledalci, turnirski večer, draft, zgodbe kart, glasba → [`prompts/arkana-druzba/`](prompts/arkana-druzba/NACRT.md) (prompti 99–103; 99 TV način ✅ 09a8da6, 100 turnirski večer ✅ 66e8a5a, 101 draft ✅ 037ab66, 103 glasba ✅ e94c417, 102 zgodbe ✅ 027ec1d).
    - Pohod z draftom (roguelike: komplet sestavljaš sproti), rangirana sezona z ligami, klani in klanski boji, skupinski
      boj 2–4 proti šefu, kompleta 3 in 4, kampanja 2, turnirji z drevesom in gledalci, ponovitve dvobojev.
    - **Zakaj:** najdražji del (motor pravil, strežniška zbirka, tržnica, dvoboj) že obstaja.
    - **Pazi:** novi viri isker morajo skozi simulacijo ekonomije (`tests/arkana-econ-sim.js`); nagrade določa strežnik.
    - **Razdelitev:** 1–2 pohod; 3–4 rangirana sezona; 5–6 klani; 7–8 skupinski boj; 9–10 komplet 3 in kampanja 2;
      11–12 turnirji, gledalci, ponovitve, komplet 4.
90. ⬜ **Kresnik kot povezan svet (metroidvania)** ★★★ (~15 promptov namesto 36–39)
    - Namesto ločenih nivojev en povezan svet: sposobnosti odpirajo stara območja, zemljevid, bližnjice, skrivnosti,
      liki s stranskimi nalogami, šefi, speedrun in 100 %.
    - **Odločitev pred začetkom:** prompti 36–39 so napisani za nivoje in **ostajajo veljavni**, dokler se ne odločiš za
      to različico; potem jih je treba prepisati (urejevalnik nivojev iz 39 bi postal urejevalnik sob).
    - **Jamar (85–87) ostane svoja igra** z nivoji; Kresnik prevzame njegov splošni motor ploščic, zato je Jamar (85) prej.
    - **Razdelitev:** 1–2 gibanje, povezane sobe, zemljevid; 3–10 območja s sposobnostmi in šefi; 11–12 liki, naloge,
      konci; 13–15 speedrun, urejevalnik sob, grafika.
91. ⬜ **Alu obramba: Tovarna (meta plast)** ★★★ (~10 promptov; 83 in 84 ✅)
    - Med nivoji gradiš tovarno: tekoči trakovi, proizvodne verige, naročila. Proizvaja ingote in stroje za obrambo in teče
      tudi v odsotnosti (izračun iz časa, z zgornjo mejo).
    - **Pazi:** bonusi iz tovarne ne smejo vplivati na dnevne nivoje, lestvice in versus (tam enaki pogoji za vse).
    - **Razdelitev:** 1–3 trakovi in verige; 4–5 naročila in raziskave; 6–7 povezava z obrambo; 8–10 obiski prijateljev,
      dogodki, ravnovesje.
92. ⬜ **Dirkaški svet (skupna garaža in prvenstvo)** ★★★ (~10 promptov, po 51–53 in 90–91)
    - Skupen profil voznika za Motorista, Avtomobilčke in Cesto čez prelaz: garaža, sponzorji, koledar dirk in prvenstvo
      prijateljev s točkami iz vseh treh iger.
    - Nadgradnje ostanejo v posamezni igri (različna fizika), skupni so točke, ugled in kozmetika.
    - **Razdelitev:** 1–2 profil in garaža; 3–5 koledar in prvenstvo; 6–7 sponzorji in izzivi; 8–10 skupni vikend v živo.

**Vrstni red:** Zimske igre (88, največ ponovne uporabe) → Liga prijateljev (84, najbolj družabna) → Arkana: 2. leto (89, po
promptu 77). Plemena (1) in Dolina (85) sta obetavni, a zahtevata največ ravnovesja oziroma vsebine.

### Igre z »vau« učinkom (21. 12. 2026)

Grafično impresivne ideje (sence, svetloba, odsevi, sledenje žarkom) so v ločeni datoteki [`TECH-DEMOS.md`](TECH-DEMOS.md).

93. ⬜ **Miza telefonov (ena igra čez več zaslonov)** ★★–★★★ (~6–8 promptov)
    - **Ideja:** 3–6 ljudi položi telefone drug ob drugem na mizo, ti postanejo ena velika igralna ploskev. Žogica,
      avtomobilček ali voda se zapelje z enega zaslona na drugega; vsak igralec upravlja svoj del, a vsi vidijo celoto.
    - **Umerjanje:** en poteg s prstom čez vse zaslone (od prvega do zadnjega) pove, kako ležijo: vrstni red, zamik in
      kot. Zaslon pokaže mrežo in puščice; ponovno umerjanje kadarkoli. Velikost zaslona iz `devicePixelRatio` in mm na piksel
      (ocena, popravek z drsnikom »poravnaj črto«). Razmiki med telefoni so »mrtva cona«, ki jo igra preskoči ali pa izkoristi
      (luknja, tunel).
    - **Mreža:** soba v hubu (`room.send`), eden je host in poganja simulacijo, ostali dobijo stanje predmetov, ki so na
      njihovem zaslonu ali blizu roba (napoved gibanja, da prehod čez rob ne zatika). Ura poravnana s pingom.
    - **Mini-igre na mizi:** *Fliper čez mizo* (vsak telefon je svoj del mize, flipperja na robovih), *Labirint* (nagibanje
      telefona z giroskopom premakne žogico, ki mora čez vse zaslone), *Vodovod* (vsak obrača cevi na svojem zaslonu, voda teče
      čez vse), *Hokej na zraku* (dva igralca na koncih, vmes telefoni kot »teren« z ovirami), *Domine* (sproži verigo, ki
      se podira čez mizo).
    - **Zakaj vau:** v živo tega skoraj nihče še ni videl; na zabavi vsi takoj vzamejo telefone ven.
    - **Tveganja:** natančnost umerjanja (različne velikosti in razmerja zaslonov), zakasnitev pri prehodu čez rob,
      zaslon se ugaša (Wake Lock API), iOS dovoljenje za giroskop (Safari ni cilj, a iPhone s Chromom uporablja isti motor).
    - **Razdelitev:** 1–2 umerjanje in skupen koordinatni sistem, testna žogica čez vse zaslone; 3–4 prva mini-igra
      (Fliper ali Labirint) in lobby; 5–6 še dve mini-igri, točke, nagrade v hubu; 7–8 ostale mini-igre, urejevalnik postavitve.

### Razno: orodja in razvoj (25. 12. 2026)

94. ⬜ **Krajši testi brez gretja** ★★ (orodja, ni igra; začne se šele na uporabnikovo željo)
    - **Zakaj:** polni zagon je 25. 12. 2026 trajal čez 10 minut (1457 testov, deloma ob drugih meritvah), računalnik pa se
      greje. **Nič vzporedno:** testi, simulacije in meritve tečejo eno za drugo, en proces naenkrat.
    - **Kaj:** možnost, ki požene samo teste iger, spremenjenih v gitu (sprememba v `shared/` požene
      vse), nizka prioriteta procesa in hitrejša koda najdaljših testov z enakimi izidi: »jamar 2: dnevni nivo« ~120 s,
      »alu 2: generator ugank« ~85 s, »aluminijada boti: Mojster« ~56 s, »gneca: dnevni nivo« ~47 s. Obseg preverjanja se
      ne zmanjša brez potrditve. Orodja `tools/` s simulacijami naj privzeto tečejo na enem procesu.

95. ✅ **Dashboard napredka in pregled assetov** ★★ (orodja, ni igra; ločena naloga od 94) — 26. 12. 2026,
    `node tools/orodjarna.mjs`
    - **Napredek:** lokalna stran, ki v živo kaže, kaj teče: testi (koliko od koliko, trenutni, neuspeli, preostali
      čas), Godot izvoz, AI slike (kateri asseti se rišejo, poraba), simulacije in QA. Orodja pišejo stanje v mapo v
      `.gitignore`, stran ga bere prek lokalnega strežnika; brez nje orodja delajo kot prej. Najprej skica in potrditev.
    - **Pregled assetov po igrah:** izbereš igro in vidiš vse njene slike (mreža, povečava, prozorno
      ozadje, velikost datoteke, stanje pregleda iz `art/review.json`), predvajaš vse zvoke in glasbo (tudi tiste, ki
      nastanejo v kodi, npr. glasba Aluminijade), po možnosti obrneš 3D modele. Pri vsakem: ime, pot, velikost, vir iz
      `CREDITS.md`, oznaka neuporabljenih in manjkajočih; iskanje in filter po vrsti. Izhodišči: `games/hub/art/pregled.html`
      in `games/aluminijada/glasba.html`.

### Asseti s Kenney.nl (za preizkus, 2. 12. 2026)

[Kenney](https://kenney.nl/assets) ima 3D pakete pod **CC0** (brez obvezne navedbe; vir vseeno v `CREDITS.md`),
modeli so low-poly v slogu igrač (GLB). Ne nadomeščajo igralnih elementov (berljivost, proceduralni PBR videz), ampak
dopolnjujejo **okras v ozadju**. Nalaganje z `GLTFLoader` (CDN, ista pripeta verzija kot Three.js), risanje z
`InstancedMesh`, na kakovosti Nizka ostane proceduralni okras (fallback, če se model ne naloži). V repo samo potrebni
GLB-ji (ne celi paketi).

- **Krogla** (`render/decor.js`, lokacije v `render/looks.js`) — ✅ pilot vrta narejen 2. 12. 2026 in potrjen; ostale lokacije v promptu 20 (Food, Factory, Holiday, Castle, Survival Kit):
  - Vrt → **Nature Kit** (drevesa, skale, rože, gobe na lebdečih otokih namesto golih ikozaedrov).
  - Kuhinja → **Food Kit** + **Furniture Kit** (lebdeče sadje, krožniki, skodelice).
  - Tovarna → **Factory Kit** (tekoči trakovi, cevi, stroji namesto dimnikov; ima animacije).
  - Ledena dvorana → **Holiday Kit** (zasnežene smreke, koče).
  - Rudnik → **Modular Cave Kit** + **Survival Kit** (stene jame, svetilke, zaboji).
  - Vse proge → **Platformer Kit** (zastavice, kovanci, zvezdice, obroči) za morebiten drug videz cilja/zvezdic.
  - **Marble Kit** le za okrasno progo daleč v ozadju ali navdih za urejevalnik (proge so iz ploščic).
- **Kazino** (prompti 46–48) — najboljše ujemanje, vgradi že ob izdelavi:
  - **Casino Audio** (50: žetoni, karte, kocke) za stave in izplačila; **Music Jingles** (85) za fanfare »Velik / Mega /
    Epski dobitek«; **Interface Sounds** (100) za gumbe; **Particle Pack** (80) za iskrice ob dobitkih.
  - **Boardgame Pack** (490) in **Playing Cards Pack** (270) za kasnejši blackjack/ruleto.
  - Simboli »Zlatorogovega zaklada« ostanejo lastni (SVG/canvas), Kenney jih nima.
- **Gneča** → **Tower Defense Kit** (top, sovražni stolp), Castle Kit, Nature Kit (okras puščave in kanjona).
- **Skoki** → Holiday Kit, Nature Kit (zasnežene smreke ob skakalnici, koče, okras ob doskočišču).
- **Frnikole** → **Marble Kit**, Coaster Kit (okrasne proge in konstrukcije v ozadju; tema se ujema najbolje).
- **Rušilec** → nič posebej; uporablja render Krogle, okras dobi od tam.
- **Ladjice** → **Pirate Pack** (190, 2D ladje in ploščice morja), **Impact Sounds** (zadetki, pljuski).
- **Reakcija, Zaporedje, Ustavi uro** → Interface Sounds, UI Audio, Music Jingles (pravi zvoki namesto sintetiziranih).
- **Hub / dosežki** → Medals (27), Emotes Pack (ikone medalj in dosežkov).
- **Avtomobilčki** (prompti 51–52, že prilagojena) → **Furniture Kit** (dnevna soba), **Toy Car Kit** / Car Kit
  (avtomobilčki, lastna imena), **Racing Kit** (stožci, ograje, rampe); v 52 Food, Nature, Factory/Survival Kit za nove
  prostore; Impact/Interface Sounds, Music Jingles. Motorček in gume ostanejo sintetizirani. Največji pridobitek od vseh iger.
- **Motorist** (prompt 32, prilagojen) → samo dekor ozadja (Nature, Building/Factory, Racing Kit) in zvoki; motor in
  voznik ostaneta iz primitivov (ujemanje s fiziko in ragdollom).
- **Kresnik** (prompt 36, prilagojen) → samo zvoki (RPG Audio, Impact Sounds, Music Jingles); poslikana grafika ostane lastna.
- **Pinball, Božični pinball, Herodle** → ne (namenoma brez slikovnih datotek oz. brez slik).
- **Zvok:** vse igre imajo zdaj sintetiziran WebAudio. Kenney zvoki (**OGG**) gredo v repo kar taki (Safari ni cilj).
  Zvoki ostanejo izklopljivi z obstoječim gumbom.

## Predlagan vrstni red (posodobljeno 23. 11. 2026)

Hub, Ladjice, Krogla, Rušilec, Zaporedje, Herodle (1–3) in Dirka frnikol (1. del) so narejeni. Naprej:

1. **Prompti, ki že čakajo** (vrstni red in predpogoji v [`prompts/README.md`](prompts/README.md)): nadaljevanja
   Frnikol, Herodle (nadgradnja Skupin, sezone), Krogla dirka in okolica, Minigolf, Skoki, Božični pinball.
2. **Majhne igre ★** (16–34), ko je malo porabe: npr. Stolp, Tarče, Kača.
3. **Party igre** (11–13) za večjo družbo: Kdo je izdajalec, Kviz.
4. **Večje nove igre:** Rudar (57) → Alu obramba (58) → Aluminijada (N29, prej Topovi 59) → Bomba arena (7) → Plemena (1).
   Nove ideje (14. 12. 2026): Župan (81) → Obramba prelaza (82) → Spust v brezno (79) → Cesta čez prelaz (80).
   **Velik projekt (17. 12. 2026):** Nočna straža (83), 18 faz, prototip narejen (`prototypes/nocna-straza/`), čaka uporabnikova odločitev.
   **Veliki projekti (18. 12. 2026):** Zimske igre (88) → Liga prijateljev (84) → Arkana: 2. leto (89); ostali v razdelku
   »Veliki projekti: nove igre in razširitve«.
   **Kresnik (61)** ima prompte že napisane (36–39) in se lahko začne kadarkoli.
5. **Sezonsko:** Adventni koledar (64) mora biti narejen pred 1. 12., Letni povzetek (65) pred koncem decembra.
   Dnevni troboj (66) in Besedle (67) sta majhna in primerna, ko je malo porabe; Nordijska kombinacija (68) po
   Biatlonu (48) ali skupaj z njim (skupni tekaški modul).

## Kako dodati novo igro ali prompt

- Predloga: `prompts/TEMPLATE-igra.md`. Številko vzemi iz [`prompts/README.md`](prompts/README.md) (naslednja prosta)
  in prompt takoj vpiši v kazalo, da se številke ne podvajajo.
- Ko je prompt izveden: stanje na vrhu prompta → ✅, vrstica v `prompts/README.md`, oznaka pri točki tukaj.
