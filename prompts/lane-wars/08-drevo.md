# Lane wars 08 — drevo znanja

> **Stanje:** ✅ narejeno 28. 12. 2026 (`612eb23`); meritve in odstopanja: dnevnik v [`NACRT.md`](NACRT.md)
>
> **Priporočen effort:** `medium` (na `low` so ostale napake, ki jih je našel šele ponovni pregled)

**Najprej preberi [`NACRT.md`](NACRT.md)** (O18, »Enaki pogoji«, »Shranjevanje«, dnevnik faze 07) in zemljevid modulov. Če se koda razlikuje od tega prompta, velja koda; razliko zapiši v dnevnik.

## Cilj

Zvezdice iz kampanje dobijo pomen: z njimi igralec izbere majhne trajne prednosti in s tem svoj slog. Drevo pomaga, ni pa pogoj za nobeno bitko.

## Obseg

### Znanje
- **Znanje = število osvojenih zvezdic** (največ 75), izračunano iz zapisa kampanje. Ni posebne valute, zaslužka z igrami proti AI, dnevne omejitve in menjave s kovanci. Kdor že ima zvezdice, ima Znanje takoj.

### Drevo (`tech.js`, čista logika in podatki)
- Tri veje po pet stopenj: **Vojska**, **Gospodarstvo**, **Obramba**. Stopnje v veji se odpirajo po vrsti in stanejo 2, 3, 4, 5 in 6 (vse skupaj 60).
- Tretja stopnja vsake veje je izbira **A ali B**, ne oboje. Zadnja je izrazitejša in da veji značaj.
- Vsak učinek je navaden `mod`, izhodišče 3–8 %. Možnosti: cenejša ali hitreje izdelana elita, začetno zlato, cenejši rudnik ali kovačnica, cenejša mesta in stolpi, HP baze, hitrejši posebni napad, večje vračilo ob prodaji.
- **Dohodka na sekundo ne dodajaj:** 8–14 zlata se pri majhnem odstotku zaokroži v nič, +10 % pa v zrcalni partiji odloči skoraj vse (04).
- Ponastavitev je brezplačna in vrne vse Znanje.

### Kje velja
- Kampanja in igra proti AI, samo za igralčevo stran; stikalo **»Brez drevesa«** v meniju. Nikoli v dnevnem izzivu in pozneje v dvoboju.
- Vrstni red sprememb: bitka ali ljudstvo, nato drevo; kovačnica jih ohrani.

### Zaslon
- Dostop iz menija in zemljevida kampanje. Vozlišče: ikona, ime, učinek v enem stavku s pravo številko iz podatkov, cena, stanje. Na telefonu veje navpično, gumbi vsaj 48 px. Slog iz 04d.
- Po bitki z novimi zvezdicami kratko »+2 Znanje«, z gumbom do drevesa, kadar je kaj mogoče kupiti.

### Napredek in hub
- `cloud.js`: seznam izbranih vozlišč z `rev`, novejši zmaga (`merge.newer` v `shared/progress.js`). Ob branju preveri vrstni red, izbiro A/B in ceno glede na zvezdice; neveljavna vozlišča odpadejo.
- Dosežek `ucenjak` (ena veja do konca). Brez novih nalog.

**Ne spada zraven:** druga valuta, drevo za AI, vozlišča za posamezno ljudstvo, spremembe osnovnih številk in bitk.

**Kenney:** ne, ker gre za pravila in ikone SVG v slogu `znaki.js`.

## Preverjanje

- Testi: cene in vrstni red, A/B, ponastavitev, neveljaven in tuj zapis, **vsako vozlišče res spremeni vsaj eno številko**, drevo ne spremeni dnevnega izziva (enak začetni hash) niti nasprotnika.
- `tools/lane-wars-tune.mjs --samo drevo` (izhodišče, največ trije krogi):

  | Cilj | Meja |
  |---|---|
  | Težko s polnim drevesom proti Težko brez | 65–85 % |
  | Težko s polovico Znanja proti Težko brez | 55–70 % |
  | Najboljša veja sama proti najslabši sami | ≤ 60 % |
  | Izbira A proti B v isti veji | 40–60 % |
  | Kampanja **brez** drevesa | meje iz 07 še veljajo |

  Pri polnem drevesu naj bodo vsaj šefi zadnjih dveh poglavij še vedno izziv (najboljši način zmaga v ≤ 95 %).
- Brskalnik 375×812 in 1280×800: nakup, A/B, ponastavitev, »Brez drevesa«, osvežitev v `?offline=1`, konzola čista.
- Med delom samo testi igre, vsi testi enkrat pred commitom.

**Varna prekinitev:** pravila s testi in meritvijo · zaslon.

Dnevnik, stanja, zemljevid modulov, `README.md`, `PROGRESS.md`, commit brez pusha. S tem je sklop 3 končan; naslednji korak je »napiši sklop 4 (09 dvoboj, 10 zvok, vodič, kozmetika)«.
