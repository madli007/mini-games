# Optikova hiša 05 — co-op za 2–4 igralce

> **Stanje:** ✅ izvedeno 22. 12. 2026, commit `@@HASH@@`. Odstopanja in meritve: dnevnik v [`NACRT.md`](NACRT.md).
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/optikova-hisa/NACRT.md in v celoti izvedi prompts/optikova-hisa/05-co-op.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Co-op«), »Sobe in realtime« v `shared/README.md` ter kot vzorec `games/vrazja-gostilna/net/protocol.js`
in njegove teste. Od tam prevzemi zamisel (mandat `term`, `korak` s celim stanjem, `daj`, `utrip`), ne pa potez: tu lahko **vsi delajo hkrati**.

## Cilj

2–4 igralci vsak na svoji napravi rešijo katerokoli sobo poglavja 1. Vsak vidi drug del resnice, zato se morajo pogovarjati. Soba preživi
odhod hosta, osvežitev strani in odhod igralca.

## Obseg

### 1. Delitev leč (`net/lenses.js`, čista logika)
- `deal(leče sobe, igralci, zamik)`: vsak ima vsaj eno, vsaka leča je pri nekom, razlika med igralci je največ ena. Štiri leče: 2+2, 2+1+1, 1+1+1+1.
- **V sobah 1 in 2 je leč manj kot štiri.** Kadar je igralcev več kot leč, isto lečo dobita dva. V 1. sobi se začne brez leč: ko kdo vzame steklo, se
  delitev izračuna na novo.
- `zamik` je številka sobe, da nima isti igralec vedno iste leče.
- **Menjava:** igralec predlaga »moja X za tvojo Y«, drugi potrdi ali zavrne (15 s). Host izvede oboje hkrati.
- Tuje leče so v izbirniku vidne z avatarjem imetnika in jih ni mogoče vklopiti.

### 2. Protokol (`net/protocol.js`, čista logika)

| Sporočilo | Kdo | Vsebina |
|---|---|---|
| `dejanje` | kdorkoli | `{ gid, id, a }`; `id` je enoličen, host vsakega izvede enkrat |
| `korak` | host | `{ gid, term, seq, t, state, events, holders, done }`; `t` = ms od začetka sobe, `done` = zadnji izvedeni id-ji |
| `daj` | kdor se vrne ali opazi vrzel | host odgovori s `korak` brez dogodkov |
| `utrip` | host | `{ gid, term, seq, t }` vsaki 2 s |

- Samo host kliče `applyAction`. Zastarelega dejanja ne zavrže zaradi `seq`: o veljavnosti odloči motor (rešena ključavnica premik prezre). Kolesca
  se pošiljajo kot premik `d`, zato se dva hkratna zasuka seštejeta.
- Lasten premik se na zaslonu pokaže takoj in se ob `korak` uskladi s stanjem. Vlečenje pošlji največ 10× na sekundo, končno lego vedno.
- Nov host nadaljuje iz zadnjega `korak` in njegovega `t` (premor po napakah teče pravilno). Nepotrjena dejanja igralci pošljejo znova.
- Podatki sobe so v stanju, zato bi jih radovednež lahko prebral. To sprejmemo in zapišemo v README.

### 3. Potek
- `ui.lobby` z `minPlayers: 2`; host izbere sobo med tistimi, ki jih ima odprte sam. Igralci iz `room.seatPlayers()`; med sobo se nov igralec ne more pridružiti,
  med dvema sobama pa lahko. Po koncu »Naslednja soba« v istem lobbyju.
- Odsoten več kot 20 s: njegove leče se razdelijo med ostale, ob vrnitvi se delitev izračuna na novo. Ko ostane eden, dobi vse in nadaljuje kot solo.
- **Rešena soba** se vsakemu prisotnemu zapiše v njegov `napredek`. Igralec, ki prejšnje sobe še nima, dobi zvezdice za to sobo, kampanja pa se mu odpira
  po običajnem pravilu (soba je odprta, če je rešena ona sama ali prejšnja). Co-op ne prepiše njegove solo sobe v teku.
- Namig porabi vsa skupina: eden ga zahteva, host ga odpre vsem. Zvezdice so skupne.
- TV naprava (`hub.device`): gledalec brez leč in brez dejanj, vidi sobo s prostim očesom in inventar.

### 4. Sporazumevanje
- Vsak ima svojo kamero, pogled in beležko; beležka se ne deli. Klepeta ni: igra je mišljena za klic ali isti prostor. To lobby pove z enim stavkom.
- **»Poglej sem«:** dolg pritisk na predmet vsem za 4 s pokaže obroč v barvi igralca (največ 1 na 2 s). Pokaže mesto, **ne pove pa leče ali podatka**.
- Diskretno je vidno, kdo je pri kateri ključavnici in kdo je kaj vzel ali rešil.

### 5. Ali imajo vsi kaj početi?
Za vsako sobo in 2, 3 in 4 igralce izpiši tabelo: katere uganke so odprte hkrati in katere leče rabijo. Če kdo v katerem delu sobe nima nobene uporabne
leče, popravi delitev ali vrstni red ugank (z reševalnikom, da rešljivost ostane) in to zapiši v dnevnik.

## Ne spada sem
Dve leči hkrati (06), nove sobe, javne lestvice, nagrade huba (10), glasovni ali besedilni klepet, TV kot glavni zaslon.

## Kenney asseti
Kratek zvok za »Poglej sem« in menjavo leč iz Interface Sounds. Drugo ne.

## Preverjanje
- Testi brez brskalnika v `tests/optikova-hisa-net.js` z navideznim omrežjem (zakasnitev, izguba, podvojitev): vse 4 sobe z 2, 3 in 4 igralci, host odide na naključnem
  koraku; na koncu imajo vsi enako stanje in noben predmet ni podvojen ali izgubljen. `deal` za vsako kombinacijo 1–4 leč in 1–4 igralcev.
- `?offline=1` v 2, 3 in 4 zavihkih: soba 1 in soba 4 do konca; odhod hosta sredi sefa in med premorom; osvežitev igralca; menjava leč; vrnitev po 30 s.
- Solo potek ostane nespremenjen (testi faz 02–04 in ena soba v brskalniku).
- Enkrat na pravem Supabase z dvema profiloma. Če ni mogoče, zapiši v »Ni preverjeno«.
- Telefon 375×812 in namizje; konzola brez napak.
- **Na koncu prosi uporabnika za odločitev B:** poglavje 1 solo in vsaj ena soba v družbi. Vprašaj: je kdo čakal? Je bil pogovor zabaven? Je obseg poglavij 2 in 3 (8 sob) še
  pravi? Sklopa 3 ne piši pred odgovorom.
