# Vražja gostilna 04 — mini igre v živo

> **Stanje:** ✅ narejeno 22. 12. 2026, commit `8bd6d04`.
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/vrazja-gostilna/NACRT.md in v celoti izvedi prompts/vrazja-gostilna/04-mini-v-zivo.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Mreža«), `net/` in `mini/` v `games/vrazja-gostilna/` ter `games/rusilec/net.js` (posnetki,
interpolacija, zanesljivi dogodki). To je tehnično najtežja faza serije; najprej naredi pladenj.

## Cilj

Vse tri mini igre igrajo vsi hkrati in vidijo isti izid. Okvir je tak, da nova mini igra (faze 06, 09, 10, 14) ne potrebuje novega
omrežnega dela.

## Obseg

### 1. Skupni potek (host)
- `uvod` (razlaga, vsi »Pripravljen« ali 15 s) → `start` z `{ mid, id, seed, delay }` → `igra` → `izid` (mesta, 5 s) → `act({ type: 'mini' })`.
  Stopnja je del stanja, ki ga host pošilja, zato jo dobi tudi kdor pride sredi igre.
- Vsaka ponovitev ima nov `mid`; sporočila s starim `mid` se zavržejo.
- Bote računa host iz semena.

### 2. Vzporedne: Na zdravje!, Toči do črte
- Vsi začnejo `delay` ms po prejemu `start` in vsebino izračunajo iz `seed`. Uro vsak meri **sam**, zato zakasnitev na reakcijski čas
  ne vpliva. Po vsakem krogu pošljejo surov rezultat (`ms`, prezgodaj, nivo piva), točke izračuna host z obstoječimi funkcijami.
- Naslednji krog začne host, ko so prispeli vsi ali poteče rok. Host rezultate preveri (meje: reakcija pod 80 ms = prezgodaj).
- Prenos hosta: nov host prosi za rezultate trenutnega kroga, naprave jih ponovno pošljejo. Mini igra se nadaljuje.

### 3. Skupna: S pladnja!
- Host simulira s fiksnim korakom (`DT`), pošilja kvantizirane posnetke 15× na sekundo in dogodke (trk, padec). Omejitev je **20 sporočil
  na sekundo na napravo**, skupaj z vsem ostalim. Igralci pošljejo samo sunek `{ mid, dx, dy }`.
- Tujim vrčkom interpolacija ~100 ms. Lastnemu se sunek pokaže takoj (napoved s popravkom kot v Rušilcu); najprej preveri, ali je brez
  napovedi dovolj dobro, in napoved dodaj le, če ni.
- Prednost hosta (ima 0 ms) izmeri pri 80 in 150 ms zakasnitve. Če jo čutiš, zadrži tudi hostove sunke za polovico povprečnega pinga.
- **Prenos hosta: mini igra se ponovi** z novim `mid`, z napisom »Pladenj je padel z mize, še enkrat!«. Največ ena ponovitev, nato mesta
  po številu preživelih do zadnjega posnetka.

### 4. Odsotni in pozni
- Kdor med mini igro izpade, dobi zadnje mesto med izpadlimi, ne bota. Kdor se vrne ali pride vmes, gleda do konca.
- Skrit zavihek hosta ne sme ustaviti simulacije. Wake Lock med partijo (vzorec v `games/arkana/ui/vecer.js`), napaka se tiho prezre.

### 5. Vaja in orodje
- `?mini=<id>&zamik=120&izguba=5` doda umetno zakasnitev in izgubo v lokalnem adapterju **samo te igre** (ovojnica nad `room.send` in
  `room.on`, brez sprememb v `shared/`). Uporabijo ga vse poznejše mini igre.
- V README igre kratko poglavje »Kako dodam mini igro« s kontrolnim seznamom za obe vrsti.

## Ne spada sem
Nove mini igre in ekipne igre (06), TV prikaz in krmilnik (05).

## Kenney asseti
Kenney: ne, faza ne doda grafike ali zvoka.

## Preverjanje
- Testi: enak `seed` da enake vzklike in vrčke; zakodiran in odkodiran posnetek se ujema; navidezno omrežje s 150 ms in 5 % izgube, kjer
  se vse tri mini igre končajo z enakimi mesti na vseh napravah; odhod hosta v **vsaki** stopnji vsake mini igre.
- 4 zavihki `?offline=1`, partija do konca z zamikom 120 ms; host odide sredi pladnja in sredi točenja; 8 sedežev (4 ljudje, 4 boti).
- Izmeri sporočila na sekundo hosta (cilj ≤ 18) in sličice na sekundo na 375×812. Uporabi ločena okna, ne
  zavihkov v ozadju. Konzola brez napak.
