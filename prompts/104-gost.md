# 104 — Način gost in TV naprava (hub)

> **Stanje:** ⬜ čaka — predpogoji izpolnjeni (01 ✅). Izvedi **pred 99** (Arkana TV način), ki gradi na tem.
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši **»V celoti izvedi prompts/104-gost.md.«**

Najprej preberi `CLAUDE.md`, `shared/README.md` (»Offline način«, sobe, profil), nato samo: `shared/hub.js` (`init`, profil,
`reportGame`, `awardXp`, `unlock`, lestvice), `shared/adapters/supabase.js` (prijava `signInAnonymously`, profil, sobe),
`shared/adapters/local.js` (identitete zavihkov), del `supabase/schema.sql` s `profiles`, `room_players`, lestvicami,
`report_game`, `award_xp`, nalogami. Igre s TV-jem: `Grep "tv') === '1'"` v `games/` (alu-obramba, dirka, herodle, kolo,
ladjice, motorist, patrulja, rusilec, skoki) — beri le ta mesta, ne cele igre.

## Zakaj

Ob prvem obisku se naprava v ozadju prijavi anonimno in **takoj zahteva vzdevek**. Za TV, tuj računalnik ali prijatelja, ki bi
samo poskusil, je to ovira, nastali profil pa se pojavi na lestvicah in v statistiki. Hočemo dve vlogi brez vzdevka:

| Vloga | Za kaj | Baza | Sobe |
|---|---|---|---|
| **Gost** | trening, preizkus, tuj računalnik | nič (lokalni adapter) | ne kot igralec; lahko kot gledalec, če igra to podpira |
| **Naprava (TV)** | skupni zaslon: miza, semafor, trak dirke | anonimna seja + profil `kind = 'naprava'` | da, kot zaslon / gledalec, nikoli sedež |

## Obseg

### 1. Gost
- V oknu za vzdevek gumb **»Igraj kot gost«** in povezava `?gost=1` (ohrani se pri navigaciji kot `?offline`, `ui.profileHref` in
  povezave huba). Izbira se zapomni v `sessionStorage` (zavihek), ne trajno.
- Gost teče na **lokalnem adapterju** z ločenim imenskim prostorom ključev (npr. `gost:`), da ne pomeša podatkov z offline
  profilom brskalnika. Ob zaprtju zavihka se lahko izgubi; to je namen.
- `hub.guest === true`. `reportGame`, `awardXp`, `unlock`, lestvice: delujejo lokalno (igra ne ve razlike, kot offline), toda
  v UI huba ni kovancev, nalog, trgovine (le sporočilo »Za kovance in trgovino ustvari profil«).
- Na vrhu (`ui.header`) diskreten trak: »Igraš kot gost — rezultati se ne shranjujejo · Ustvari profil«. »Ustvari profil«
  odpre obstoječe okno za vzdevek; po potrditvi gre na pravi adapter. Prenos gostovega napredka **ni** potreben (napiši v
  README, da je namerno: brez prenosa ni goljufanja z lokalnimi rezultati).
- Igre z `"online": true` (Kazino) in samo online deli (zbirka Arkane, kampanja, tržnica) pokažejo obstoječe sporočilo
  (»… deluje samo s povezavo«) z dodatkom »in profilom«.
- Online sobe: gost **ne more biti igralec** (drugi ne vedo, kdo je). Ob poskusu ustvarjanja / pridružitve: okno »Za igro v sobi
  izberi vzdevek ali odpri kot TV«.

### 2. Naprava (TV)
- `?tv=1` (ali gumb »📺 Ta naprava je samo zaslon« v oknu za vzdevek in v lobbyju) → `hub.device === true`. Okno za vzdevek se
  **ne odpre**.
- Supabase: anonimna prijava kot zdaj + profil s `kind = 'naprava'` (nov stolpec `profiles.kind text not null default 'igralec'
  check (kind in ('igralec','naprava'))`) in samodejnim vzdevkom, ki ustreza obstoječim omejitvam (2–16 znakov, enoličen), npr.
  `TV-4821`. Ustvari ga `security definer` funkcija v `private` z ovojnico v `public` (vzorec sheme), ne neposreden insert.
- Naprava **ne sme** dobiti XP, kovancev, nalog, dosežkov, mest na lestvicah ali v `play_log`: strežniške funkcije
  (`award_xp`, `report_game`, `claim_quest`, vpis rezultatov, `unlock`) za `kind = 'naprava'` vrnejo napako ali nič; branje
  lestvic in profila (`top`, javni profil, recap) jih izloči. Testi za oba adapterja.
- Sobe: naprava se lahko pridruži (`room_players`), v `room.players` ima `device: true`. `hub` doda pomočnika
  (`room.seatPlayers()` ali filter v dokumentaciji), da igre naprave ne štejejo v sedeže, `minPlayers` in voznika botov.
  `ui.who` prikaže »📺 TV«. Naprava je lahko host sobe; prenos hosta deluje kot zdaj.
- Čiščenje: profili naprav brez sobe starejši od 30 dni se brišejo (obstoječi čistilni mehanizem v shemi, če obstaja; sicer
  funkcija + navodilo v `supabase/README` ali shemi, brez pg_cron, če ni vklopljen — preveri). Anonimni `auth.users` brez
  profila ostanejo, kot so zdaj.
- Offline (lokalni adapter): `?tv=1` da zavihku identiteto naprave z enakim obnašanjem (brez XP, lestvic), da se TV testira v zavihkih.

### 3. Obstoječe igre s TV-jem
- Vseh 9–10 iger s `?tv=1` naj vlogo prebere iz `hub.device` (namesto lastnega branja URL-ja) in naprave ne šteje kot
  igralca. Ne spreminjaj, kako TV v igri izgleda; samo vir resnice. Kjer igra TV izbere s stikalom v lobbyju (Kolo), stikalo
  ostane, a TV naprava ga ima vklopljenega vnaprej.
- `shared/README.md`: razdelek »Gost in TV naprava« (API, pravila, kaj igra sme in ne sme). `CLAUDE.md`: ena vrstica v
  »Pravila« (nova igra s TV-jem uporablja `hub.device`).

### 4. Varnost
- RLS: naprava piše le v svoje vrstice in sobe kot član, nič drugega kot zdaj. `profiles.kind` lahko nastavi **samo** strežniška
  funkcija (brez `grant update (kind)`), da si igralec ne more nastaviti »naprava« in nazaj zaradi lestvic, ali obratno.
- Po spremembi sheme Supabase advisors (security + performance) brez novih opozoril.

## Ne spada sem
- Arkana TV miza (prompt 99), prenos gostovega napredka v profil, prijava z e-pošto.

## Kenney
Kenney: ne, ker gre za hub in shemo.

## Preverjanje
- `node tests/run-node.mjs` (vsi, enkrat pred commitom): novi testi za gosta (lokalni ključi ločeni, `hub.guest`), napravo
  (brez XP/kovancev/lestvic v obeh adapterjih, sedeži brez naprave).
- Brskalnik: nova seja brez profila → »Igraj kot gost« → trening Arkane in ena igra z lestvico (rezultat ni na pravi
  lestvici); `?tv=1` → brez okna, ustvari sobo Kolo / Herodle, telefon (drug zavihek z `?igralec=2` na Supabase ali
  `?offline=1`) se pridruži, igra do konca, TV ni na lestvici; osvežitev TV-ja; gost poskusi vstopiti v sobo kot igralec → okno.
- Supabase: v bazi preveri, da ima profil naprave `kind = 'naprava'` in nič v `play_log`, `game_scores`, XP = 0.
- 375×812 (trak gosta ne povzroči drsenja) in namizje; konzola brez napak.
