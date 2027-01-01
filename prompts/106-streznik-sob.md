# Prompt za AI agenta: Hub — sporočila sob prek lastnega strežnika (Cloudflare Durable Objects)

> **Stanje:** ⬜ čaka — predpogoj izpolnjen (Lane wars 09 ✅, dvoboj je prva preizkusna igra)

> Uporaba: v novi seji (delovna mapa = koren repoja) napiši
> **»Preberi prompts/106-streznik-sob.md in ga v celoti izvedi.«**
>
> Nadomešča [105-webrtc](105-webrtc.md). WebRTC je odpadel, ker bo stran javna, neposredna povezava pa igralcem razkrije IP-naslove drug drugega.
> Poleg tega ena nepovezana naprava izniči večino prihranka v sobi. Pri strežniku je pot sporočil ena sama, IP vidi le ponudnik.
>
> **Popravljeno 1. 1. 2027 po selitvi na [miniigre.si](../docs/selitev.md):** stran že teče na Cloudflare Workers (korenski `wrangler.jsonc`, Worker `mini-games`),
> račun in domena obstajata. Strežnik sob je **ločen Worker**, da napaka ali objava enega ne ustavi drugega. Stari GitHub Pages do izklopa deluje vzporedno.

## Zakaj
Vse igre si delijo brezplačni Supabase Realtime: 100 sporočil/s, 2 milijona/mesec, 200 povezav; šteje vsako poslano sporočilo in vsak prejem.
Izračun iz kode (ni izmerjeno, zgornje ocene): Lane wars 2 igralca ~30/s, Rušilec 2 igralca do ~105/s, Dirka z duhovi 3 igralci do ~144/s,
6 igralcev do ~500/s. Mejo lahko torej preseže že ena soba.

Cloudflare Durable Objects (dokumentacija, preverjeno 30. 12. 2026): poslana sporočila se ne štejejo, 20 prejetih šteje kot ena zahteva.
Brezplačno 100.000 zahtev/dan in 13.000 GB-s/dan, kar je ~28 ur aktivnih sob na dan (128 MB na sobo); pri Dirki s 6 igralci prej zmanjka zahtev,
po ~7–8 urah. Ob preseženi meji klici odpovejo do 00:00 UTC. Plačljivo od 5 $/mesec.

## Cilj
`room.send` in presence tečeta prek strežnika `server/sobe/`. Supabase ostane za prijavo, bazo, seznam lobbyjev, `setState`, `pushMove` in kot
rezerva za **nove** sobe, kadar strežnik ni dosegljiv. **Igre se ne spremenijo** in nobena ne ve, po kateri poti gre sporočilo.

**Ne spada sem:** pravila iger na strežniku (še naprej računa host), zaščita pred goljufanjem (načrt: [107](107-zascita-rezultatov.md)), govor, nova igra, selitev baze ali prijave,
preklop že odprte sobe na drugo pot, plačljiv paket Cloudflare.

## Najprej preberi
- `shared/adapters/types.js` (`Transport`), `shared/adapters/supabase.js` (`channel()`, `SupabaseTransport`, `createRoom`), prenos v `shared/adapters/local.js`,
  `shared/room.js` v celoti, `shared/hub.js` (`createRoom`, `joinRoom`, `createSideRoom`, `joinSideRoom`).
- `supabase/schema.sql`, razdelek ROOMS + ROOM_PLAYERS; `shared/README.md`, »Sobe in realtime«; `games/lane-wars/net.js` in `session.js`.
- Uradna dokumentacija: Durable Objects (WebSocket Hibernation API, Pricing, Limits, Data location, Alarms), `ratelimits` binding in Wrangler.
  Številk in API-jev ne povzemaj po spominu; če se od zapisanih razlikujejo, popravi ta prompt in `POPRAVKI.md`.

## Zasnova

### Strežnik `server/sobe/`
- `src/index.js` (Worker), `src/soba.js` (razred `Soba`, en objekt na kodo sobe), `src/pravila.js` (čista logika brez Cloudflara, da jo testira Node),
  `wrangler.jsonc`, `package.json` s pripeto različico Wranglerja, `README.md`. To je edina mapa z npm odvisnostjo (samo za razvoj in objavo);
  stran ostane brez build koraka. V `.gitignore` dodaj `.wrangler/` in `.dev.vars*`.
- **Poti:** `GET /zdravje` pokliče tudi en Durable Object, da zazna porabljeno dnevno mejo; `GET /soba/KODA` je nadgradnja v WebSocket. Koda mora ustrezati
  `^[A-HJ-NP-Z2-9]{4}$`. Dovoljen `Origin`: `https://miniigre.si` in do izklopa
  GitHub Pages še `https://madli007.github.io` (seznam v nastavitvah, natančno ujemanje); `www` ne potrebuje vnosa, ker preusmeri. `localhost` in `127.0.0.1` samo v razvojni nastavitvi. Omeji poskuse povezav na IP z
  `ratelimits` (preveri, ali je na voljo v brezplačnem paketu).
- **Naslov:** predlog `sobe.miniigre.si` (custom domain v `server/sobe/wrangler.jsonc`), `workers_dev` in `preview_urls` izklopljena kot pri portalu. Stran in
  strežnik sta na različnih izvorih, zato `/zdravje` vrne `Access-Control-Allow-Origin` samo za dovoljen izvor in `Vary: Origin`.
- **Skupna kvota:** preveri, ali se dnevne zahteve brezplačnega paketa štejejo na račun. Če se, si jih strežnik deli s portalom (minigolfov WASM, neobstoječi
  naslovi) in Živo Bistrico; upoštevaj to v izračunu in preveri, kaj ob porabljeni kvoti neha delovati na portalu.
- **Hibernacija:** uporabi `ctx.acceptWebSocket`, podatke povezave hrani v `serializeAttachment` (največ 16 kB). Brez `setInterval` in dolgih `setTimeout`,
  ker preprečijo hibernacijo. Po prebujanju se konstruktor požene znova, zato mora presence nastati iz `getWebSockets()`, ne iz spomina.
- **Lokacija:** igralci so v Sloveniji. Uporabi evropsko območje (`jurisdiction('eu')`; če v brezplačnem paketu ni na voljo, `locationHint`). Izmeri odzivni čas.
- Vsebine sporočil, žetonov in IP-naslovov ne zapisuj v dnevnik ali shrambo.

### Prijava v sobo
1. Povezava se odpre brez žetona v naslovu (naslovi končajo v dnevnikih). Prvo sporočilo je `{ k: 'auth', v: 1, token, meta }`.
2. Strežnik z **igralčevim žetonom** in javnim ključem prebere `room_players` prek Supabase REST za to kodo in `sub` iz žetona. Supabase s tem preveri podpis in
   veljavnost, vrstica pa članstvo. Skrivni ključ ni potreben in `service_role` ne sme nikamor. `sub` velja šele po uspešnem odgovoru.
3. Neprijavljena povezava ne prejema in ne pošilja ničesar; po ~10 s jo zapri. Napake imajo ločene kode zapiranja (neveljaven žeton, ni član,
   nedosegljiv Supabase, preveč prometa), da odjemalec ve, ali naj poskusi znova. Pri neveljavnem žetonu naj ga osveži in poskusi enkrat.

### Protokol (JSON)
- Odjemalec → strežnik: `auth`, `m` (`type`, `payload`), `track` (`meta`), »ping« prek `setWebSocketAutoResponse`.
- Strežnik → odjemalec: `ok` (seznam prisotnih), `m` (`type`, `payload`, `from`), `p` (celoten seznam prisotnih).
- `from` in `meta.id` vedno določi strežnik iz prijave; odjemalčeva vrednost ne velja.
- Sporočilo gre **vsem, tudi pošiljatelju**, v vrstnem redu prihoda. Vsi tako vidijo isti vrstni red kot danes pri `self: true`, poslana sporočila pa ne stanejo.
  Zato `self: false` iz prompta 105 **ne delaj**: pri Reakciji in Ustavi uro bi po nepotrebnem spremenil vrstni red.
- **Presence:** en vnos na uporabnika, tudi pri več zavihkih; igralec odide, ko se zapre njegova zadnja povezava. Mrtve povezave (telefon brez signala)
  odkrij po času zadnjega samodejnega odgovora, ob prihodu sporočila in z redkim alarmom. Zapri jih po ~40 s; alarm naj ne teče v prazni sobi.
- **Omejitve** (začetne vrednosti, uskladi z meritvijo): sporočilo 256 kB (kot Supabase, ker `__state` nosi celo stanje), `meta` 4 kB, 60 sporočil/s na povezavo
  s kratkim izbruhom 120, 3 povezave na uporabnika, 32 na sobo. Ob trajnem preseganju povezavo zapri z razlogom; sporočil ne izpuščaj potiho,
  ker to pokvari lockstep.

### Stran
- Nov `shared/adapters/cf.js` z razredom `CfTransport` in istim vmesnikom `Transport`. Naslov strežnika in seznam iger sta v `shared/config.js`.
- **Pot je lastnost sobe, ne naprave**, sicer bi se igralci iste sobe razšli. Tabela `rooms` dobi stolpec
  `transport text not null default 'supabase' check (transport in ('supabase', 'cf'))`, `create_room` pa parameter `p_transport` s privzeto `'supabase'`.
  Staro podpisano funkcijo izrecno odstrani (`drop function`), sicer sta za PostgREST dvoumni; znova nastavi `revoke` in `grant`. Stolpca se po nastanku sobe ne da spremeniti.
- `Room` poda `row.transport` v `backend.channel(code, transport)`. Lokalni adapter ga prezre. Offline in gost ostaneta brez omrežja.
- **Izbira ob ustvarjanju sobe:** igra je na seznamu in `/zdravje` odgovori v ~1,5 s (rezultat velja eno minuto) → `'cf'`, sicer `'supabase'`. Za preizkus `?sobe=cf` in
  `?sobe=supabase`, ki vplivata samo na novo sobo.
- Kdor se v sobo `'cf'` ne more povezati, dobi jasno napako `realtime_unavailable`, ne prazne sobe. Preveri tudi, da ne ostane zapisan kot član.
- **Prekinitev:** ponovna povezava z naraščajočim razmikom in naključnim zamikom (0,5 s do 10 s), nato znova `auth` s svežim žetonom in zadnjim `meta`. Med prekinitvijo hrani
  `__*` in sporočila zadnjih ~2 s (omejeno), starejša zavrzi. Preveri, kako se zdaj obnaša supabase-js, in ne bodi slabši. Po objavi nove različice strežnika se povezave
  lahko prekinejo, zato mora igra to preživeti.
- Dokler je igralec v sobi `'cf'`, naj ne ostaja odprta povezava s Supabase Realtime (seznam lobbyjev odjavi). Tako odpade tudi meja 200 povezav.
- Stara različica strani v predpomnilniku bi se v sobo `'cf'` povezala prek Supabasea in ne bi videla nikogar. Zato igro vklopi na seznamu šele nekaj časa po
  objavi kode, ki `transport` razume.

## Vrstni red dela
1. **Strežnik lokalno** (`npx wrangler dev`, vnos v `.claude/launch.json`) in `tests/sobe.js` za `pravila.js` ter `CfTransport` z lažnim WebSocketom: vrstni red in lastno
   sporočilo natanko enkrat, ponarejen `from`, neprijavljen in nečlan, dva zavihka, osvežitev strani, mrtva povezava, prebujanje iz hibernacije, omejitve,
   ponovna povezava, `close()`. Commit.
2. **Shema:** spremembo zapiši v `supabase/schema.sql`. Preden jo poženeš na pravi bazi, vprašaj uporabnika. Po njej preveri, da stari klic brez `p_transport` še deluje. Commit.
3. **Stran:** `cf.js`, izbira poti, napake. Seznam iger ostane prazen. Lane wars z `?sobe=cf` in `?igralec=2` prek lokalnega strežnika: cel dvoboj, 0 razhajanj
   hasha, osvežitev, odhod hosta, TV, ugasnjen in znova zagnan strežnik sredi igre. Commit.
4. **Objava strežnika (ustavi se in vprašaj).** Račun Cloudflare in domena že obstajata; uporabnik sam izvede `npx wrangler login`. Plačljivega paketa in kartice ne
   dodajaj. Po dovoljenju `npx wrangler deploy` **iz mape `server/sobe`** (v korenu bi objavil portal), naslov vpiši v `shared/config.js`, preveri `/zdravje`, zavrnjen tuj `Origin`, zavrnjenega nečlana in
   povezavo z obeh dovoljenih strani.
5. **Meritev prek pravega strežnika:** odzivni čas (primerjaj s Supabase), prejeta sporočila in GB-s na uro za Lane wars ter Rušilca ali Dirko, čas do hibernacije v
   mirnem lobbyju. Izračunaj, koliko ur sob na dan zdrži brezplačni paket, in rezultat zapiši v `POPRAVKI.md`.
6. **Druga vrsta igre:** Rušilec ali Dirka v 3 zavihkih, nato še ena potezna s `setState` (npr. Ladjice) in stranske sobe (Arkana večer).
7. **Vklop:** potreben je push, ki takoj objavi portal na miniigre.si, zato vprašaj. Uporabnik preizkusi na dveh napravah v različnih omrežjih (Wi-Fi in mobilni podatki). Do potrditve je stanje 🟡 in
   seznam prazen. Nato najprej Lane wars, zatem Rušilec in Dirka, na koncu ostale.
8. **Neobvezno: samodejna objava strežnika (Workers Builds).** Šele ko strežnik v živo deluje stabilno in uporabnik to želi; do takrat objavljaj z Wranglerjem.
   - Uporabnik v nadzorni plošči Cloudflare pri obstoječem Workerju odpre Settings → Builds → Connect in poveže repo. Če GitHub ponudi izbiro, naj dovoli
     samo `mini-games`. Ime Workerja se mora ujemati z `name` v `wrangler.jsonc`.
   - Nastavitve: korenska mapa `server/sobe`, produkcijska veja `main`, »build watch paths« samo za `server/sobe`, da push igre strežnika ne objavi. Portal se ob pushu na
     `main` že objavlja sam; preveri, ali je treba iz njegovih poti izključiti `server/`. Obliko zapisa
     poti, privzeti ukaz za objavo in dovoljenja za GitHub preveri v dokumentaciji. Brezplačno je 3.000 minut gradnje na mesec (preverjeno 30. 12. 2026).
   - Push spremembe v `server/sobe` je odtlej takojšnja objava v živo. Zapiši v `CLAUDE.md` in pred takim pushom uporabnika na to opozori; testi `sobe` morajo prej uspeti.
   - Stran in strežnik se ne objavita hkrati: nov strežnik mora nekaj časa podpirati tudi prejšnjo različico protokola (`v` v `auth`).
   - Preveri: push izven `server/sobe` ne sproži gradnje, push v njej jo, odprta soba objavo preživi. V `server/sobe/README.md` opiši še vrnitev na prejšnjo različico.
   - Ta korak ni pogoj za ✅.

## Merilo
- V sobi `'cf'` gre prek Supabase Realtime 0 sporočil in 0 povezav.
- Izklopljen strežnik: nove sobe delujejo prek Supabasea, igre za enega igralca in offline pa kot prej.
- Kratka prekinitev ali nova objava strežnika partije ne konča.
- Nečlan ne more brati ali pošiljati, nihče se ne more izdati za drugega in noben igralec ne dobi tujega IP-naslova.
- Nobena igra ne uvaža `cf.js`; v repoju ni nobene skrivnosti.

## Preverjanje in zaključek
- Testi eden za drugim, samo prizadeti: `sobe`, `gost` in igre, ki si jih preizkusil. Vseh testov ne poganjaj.
- Konzola brez napak, telefon 375 × 812 in namizje. Na koncu ustavi strežnika in zapri zavihke.
- Posodobi `server/sobe/README.md` (zagon, objava, omejitve, kaj narediti ob porabljeni meji), `shared/README.md`, `CLAUDE.md` (struktura, stavek o deljenih omejitvah,
  `docs/selitev.md` z drugim izvorom in njegovo odstranitvijo ob izklopu GitHub Pages,
  objava strežnika samo z dovoljenjem), `POPRAVKI.md`, `PROGRESS.md`, `prompts/README.md` in stanje na vrhu tega prompta.
- V predlog obvestila o zasebnosti zapiši, da povezavo sobe obdeluje Cloudflare (tudi IP-naslov). Commit v slovenščini, brez pusha.

Kenney: ne, ker gre samo za prenos sporočil. AI slike in zvok: ne.
