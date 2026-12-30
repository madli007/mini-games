# Prompt za AI agenta: Hub — sporočila med igro neposredno med napravami (WebRTC) z rezervo prek Supabasea

> **Stanje:** 🔁 nadomeščeno s [106-streznik-sob](106-streznik-sob.md) (30. 12. 2026) — ne izvajaj. Stran bo javna, WebRTC pa igralcem razkrije IP-naslove drug drugega.

> Uporaba: v novi seji (delovna mapa = koren repoja) napiši
> **»Preberi prompts/105-webrtc.md in ga v celoti izvedi.«**
>
> Ozadje: `POPRAVKI.md`, »Pred deljenjem strani zunaj kroga prijateljev: omejitev multiplayerja«. Vse igre si delijo brezplačni Supabase:
> 100 realtime sporočil/s, 2 milijona/mesec, 200 hkratnih povezav. Šteje vsako poslano sporočilo in še vsak prejem. Izračun (ni izmerjeno):
> dvoboj Lane wars ~30/s, s TV ~40/s, soba z 10 napravami ~110/s.

## Cilj
`room.send` med igro teče neposredno med napravami. Supabase ostane za prijavo, bazo, lobby, presence, vzpostavitev povezav in kot rezerva.
**Igre in `shared/room.js` se praviloma ne spremenijo**: igra ne ve, po kateri poti je sporočilo prišlo.

**Ne spada sem:** govor in video, nova multiplayer igra, spremembe pravil iger, strežnik TURN, sprememba sheme baze. WebRTC ne odpravi meje
200 povezav, ker vsaka naprava v sobi ostane povezana s Supabase.

## Najprej preberi
- `shared/adapters/supabase.js`: `channel()` in razred `SupabaseTransport`; `shared/adapters/types.js`: `Transport`; `shared/room.js` v celoti.
- `shared/adapters/local.js`: samo prenos (`channel()`), predvsem **kdaj dostavi lastno sporočilo**.
- `shared/README.md`, »Sobe in realtime«; `games/lane-wars/net.js` in `session.js` (prva preizkusna igra).
- Uradna dokumentacija Supabase Realtime za verzijo iz `shared/config.js` in MDN za `RTCPeerConnection` / `RTCDataChannel`. Omejitev in
  štetja sporočil ne povzemaj po spominu; če se od zgornjih številk razlikujejo, popravi `POPRAVKI.md`.

## Zasnova
Nov modul **`shared/adapters/p2p.js`**: `P2PTransport` ovije obstoječi prenos (`base`) in ima isti vmesnik `Transport`. Ker ovije katerikoli
adapter, se pravi WebRTC lahko preizkusi tudi med zavihki z `?offline=1&p2p=1`, brez porabe Supabasea. Brez knjižnice (PeerJS ipd.).

**Povezave**
- Vsaka naprava z vsako (mreža), ne zvezda prek hosta: prenos hosta tako ne prekine povezav. En zanesljiv in urejen podatkovni kanal na par.
- `track(meta)` doda v presence `rtc: { v: 1, s: <naključna oznaka seje> }`. Naprava brez tega polja (stara različica v predpomnilniku, izklopljeno,
  brez `RTCPeerConnection`) dobiva vse prek `base`. Po osvežitvi strani je `s` nov: staro povezavo zapri in odpri novo.
- Isti uporabnik v dveh zavihkih: oba imata isti ključ presence. Zanj ne odpiraj P2P, uporabi `base`.
- Kdo ponudi povezavo, določi primerjava id-jev, da ne ponudita oba hkrati.
- Dogovarjanje teče kot rezervirano sporočilo `__rtc` prek `base` (`Room` neznane `__` tipe že zavrže). **Pazi na izbruh:** pri 10 napravah je
  45 parov in vsako sporočilo prejmejo vsi. Zato brez pošiljanja vsakega kandidata ICE posebej (počakaj na zbrane, največ ~1,5 s), ponudbe
  več napravam združi v eno sporočilo in odgovore naključno razmakni (do ~1 s). Izračunaj in izmeri število za 10 naprav; ob osvežitvi enega
  igralca in ob skupnem začetku mora ostati pod 100/s. Če ne gre, preveri v dokumentaciji naslovljen kanal na napravo.
- Povezave se odpirajo že v lobbyju. Igra nanje **nikoli ne čaka**: dokler ni povezave, gre promet prek `base`.
- STUN: dva javna strežnika v `shared/config.js`. TURN samo kot prazno mesto v nastavitvah (podatki zanj so skrivnost in ne smejo v repo).

**Pošiljanje in vrstni red**
- Vsako sporočilo dobi sejo pošiljatelja `s` in zaporedno številko `n`. `base` naj ju prenese kot dodatni polji ob `type`, `payload`, `from`, da
  jih stara različica mirno prezre.
- Ko imajo povezavo vsi prisotni, gre sporočilo samo prek P2P. Če manjka vsaj en, gre vsem povezanim prek P2P in enkrat prek `base` za ostale;
  dvojnike prejemnik izloči po (`from`, `s`, `n`).
- Rezervirana sporočila `__*` (start, status, host, state, move, kick) gredo **vedno po obeh poteh**; redka so in ne smejo manjkati.
- Prejemnik dostavlja po vrsti `n` za vsakega pošiljatelja. Zgled: ukaz igre prek P2P ne sme prehiteti `__start` prek Supabasea. Ob luknji počaka
  kratek čas (začni z 250 ms), nato gre naprej; čakalnica je omejena. Novinec začne pri prvi prejeti številki.
- Ob prekinitvi pošiljatelj zadnji ~2 s sporočil pošlje še prek `base`; dvojniki odpadejo.
- Sporočila nad 16 kB gredo prek `base` (ali jih razdeli, če meritev pokaže, da so pogosta). Preverjaj `bufferedAmount`; pri zamašenem kanalu
  uporabi rezervo, ne kopiči.
- **Lastno sporočilo** dostavi lokalno, natanko enkrat, asinhrono in v vrstnem redu pošiljanja. V `SupabaseTransport` hkrati nastavi `self: false`
  z isto lokalno dostavo; to velja za vse igre tudi brez P2P.

**Prekinitve**
- `disconnected`: takoj vključi rezervo, povezavo pusti, ker se lahko vrne. `failed` ali zaprt kanal: ponovi z naraščajočim razmikom, največ 3-krat,
  nato do konca sobe ostani na rezervi.
- Prisotnost in prenos hosta še naprej določa samo presence. Zavihek v ozadju ima upočasnjene časovnike, zato tišina ni dokaz za prekinitev.
- `close()` zapre vse povezave in časovnike. Stranske sobe (`createSideRoom`) imajo svoj `P2PTransport`.

**Varnost**
- Podatki iz kanala so tuji: preveri obliko in velikost ovojnice, `from` pa vzemi iz povezave, ne iz sporočila.
- Neposredna povezava napravam v sobi razkrije IP-naslov drug drugega. Zapiši v `shared/README.md`; pred vklopom za vse to povej uporabniku in ga
  vprašaj, ali naj javne sobe (`isPublic`) ostanejo na Supabase.

**Vklop**
- `shared/config.js`: seznam iger s P2P, na začetku **prazen**. `?p2p=1` vklopi, `?p2p=0` izklopi na tej napravi.
- `?p2p=debug` vklopi P2P in pokaže majhen izpis: za vsako napravo pot (neposredno / rezerva), odzivni čas, poslano in prejeto prek P2P in prek `base` na sekundo.

## Vrstni red dela
1. **`self: false`.** Preglej vse igre, ki kličejo `room.send` (`grep`), ali se katera zanaša na to, da lastno sporočilo pride z zamikom ali v istem
   vrstnem redu kot tuja (npr. »kdo je bil prvi« v Reakciji in Ustavi uro). Lokalni adapter je dobra primerjava. Najdeno popravi v igri. Svoj commit.
2. **`p2p.js` s testi** v `tests/p2p.js` (lažni `base` in lažni WebRTC z zamikom, brez omrežja): vrstni red čez obe poti, `__start` pred ukazom,
   dvojniki, luknja, prekinitev sredi pošiljanja, mešana soba (ena naprava brez P2P), osvežitev z novo sejo, dva zavihka istega uporabnika,
   veliko sporočilo, lastno sporočilo enkrat, `close()`, število dogovornih sporočil pri 10 napravah.
3. **Lane wars v brskalniku**, najprej `?offline=1&p2p=1`, nato Supabase z `?igralec=2`: cel dvoboj, 0 razhajanj hasha, osvežitev igralca, odhod hosta,
   prisilna prekinitev P2P sredi igre, gledalec oziroma TV. Izmeri sporočila/s prek Supabasea pred spremembo in po njej ter ju zapiši v `POPRAVKI.md`.
4. **Druga vrsta igre:** še ena s hostom in več igralci (npr. Vražja gostilna ali Dirka) v 3 zavihkih, vključno z mešano sobo (`?p2p=0` v enem).
5. **Navodilo za uporabnika:** kratek preizkus na dveh napravah v različnih omrežjih (domači Wi-Fi in mobilni podatki), z `?p2p=debug`.
   Za preizkus prek GitHub Pages je potreben push; brez izrecnega dovoljenja ne pushaj.
6. **Vklop:** dokler uporabnik ne potrdi preizkusa iz točke 5, ostane seznam iger prazen in stanje prompta 🟡. Po potrditvi najprej Lane wars, nato
   ostale. Če se veliko naprav ne poveže neposredno, uporabniku predlagaj TURN (preveri aktualne cene in omejitve), ne dodajaj ga sam.

## Merilo
- Dva povezana igralca med igro prek Supabasea ne pošiljata igralnih sporočil; ostane presence, `__*` in dogovarjanje.
- Pri izklopljenem P2P in pri napravi brez podpore vse deluje kot prej. Izpad P2P sredi igre partije ne prekine.
- Nobena igra ne uvaža `p2p.js`.

## Preverjanje in zaključek
- Testi eden za drugim, samo prizadeti: `p2p`, testi sob oziroma `gost` in igre, ki si jih spremenil ali preizkusil. Vseh testov ne poganjaj.
- Konzola brez napak, telefon 375 × 812 in namizje. Na koncu ustavi strežnik in zapri zavihke.
- Posodobi `shared/README.md` (tabela adapterjev, »Sobe in realtime«, IP-naslovi, `?p2p=`), `CLAUDE.md` (stavek o deljenih omejitvah), `POPRAVKI.md`,
  `PROGRESS.md`, `prompts/README.md` in stanje na vrhu tega prompta. Commit v slovenščini, brez pusha.

Kenney: ne, ker gre samo za prenos sporočil. AI slike in zvok: ne.
