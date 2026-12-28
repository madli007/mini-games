# Lane wars 10 — glasba in zvok

> **Stanje:** ✅ izvedeno 28. 12. 2026 (commit »Lane wars: glasba in posnetki …, faza 10«) — izid in odstopanja: dnevnik v [`NACRT.md`](NACRT.md)

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Zvok za fazo 10«, O23, O24), v `CLAUDE.md` razdelek »Zvok z AI (Codex)« in [`PREGLED-ZVOKA.md`](../../PREGLED-ZVOKA.md). Vzorec za orodje je `tools/art.mjs`. Če se koda razlikuje od tega prompta, velja koda; razliko zapiši v dnevnik.

## Cilj

Vsaka doba dobi svojo glasbo, orožja in dogodki pa prave zvoke. Ob tem nastane orodje, s katerim bodo AI zvok dobile tudi druge igre.

## Kaj že deluje in kaj manjka

Preverjeno v kodi 28. 12. 2026.

**Deluje:**
- `audio.js`: 32 zvokov iz sinteze, omejitev hkratnih glasov (`VOICES`, `GAP`), levo in desno po mestu na stezi, utišanje. Od tega jih 26 čaka na posnetek, 6 vmesniških ostane iz kode.
- `moments.js` že kliče zvoke po imenih ob pravih dogodkih, zato posnetek samo zamenja istoimensko sintezo.
- `tools/art.mjs` zna zagon Codexa, branje porabe, manifest, pregled in stanje. Orodjarna popisuje datoteke `sounds/*.ogg`.

**Manjka:**
- Glasbe ni. Gumb za zvok izklopi vse, ločenih glasnosti ni.
- Orodja za zvok in kodirnika ni (`ffmpeg` ni nameščen). Pogoji uporabe OpenAI za objavo zvoka niso preverjeni.

## Pred začetkom vprašaj uporabnika

1. **Namestitev ffmpeg** (npr. `winget install Gyan.FFmpeg`): povej vir in velikost ter počakaj na odgovor. Brez njega pripravi orodje in vzorce, v repo pa ne gre noben posnetek.
2. **Pogoji uporabe:** preberi veljavne pogoje OpenAI za ustvarjeni zvok, uporabniku povej v dveh stavkih s povezavo. Če objava ni jasno dovoljena, se ustavi pred prvim commitom zvoka.

## Obseg

### Orodje (`tools/zvok.mjs`)
- Ukazi kot pri slikah: `next`, `prompts`, `run`, `obdelaj`, `review`, `status`. Seznam je v `games/<id>/zvok/zvok.config.js` (id, vrsta `glasba` ali `ucinek`, trajanje, navodilo), skupni slog en sam niz.
- Skupne dele iz `art.mjs` (zagon Codexa, poraba) premakni v `tools/lib/`, če se pri slikah nič ne spremeni; njihovi testi morajo ostati zeleni.
- Navodilo Codexu iz `PREGLED-ZVOKA.md`, cel sklop v enem zagonu. Surovi WAV v mapo, ki je v `.gitignore`. Prekinjen zagon nadaljuje pri prvi manjkajoči, ob koncu porabe se ustavi in to zapiše.
- **Obdelava:** obrez tišine na začetku učinkov, izenačena glasnost, pri glasbi vgrajen preliv konca v začetek, nato stiskanje v `ogg` kot pri ostalih zvokih v repoju. Obdelava PCM je čista logika s testi na umetnem signalu.
- Manifest s hashem vsebine, napredek v Orodjarni (`tools/lib/napredek.mjs`), stran za poslušanje: posnetek ob sintezi, pri glasbi tudi samo spoj zanke.

### Zvok v igri
- **Učinki:** posnetek, če je naložen, sicer sinteza. Omejitve glasov, panorama in utišanje veljajo za oba. `udarec` dobi tri različice po dobah, ostala imena po eno, skupaj 28 posnetkov. Trajanje posebnih napadov uskladi s tem, kar je na zaslonu.
- **Glasba:** šest zank (meni in pet dob) iz načrta. Doba je moja doba, ob novi dobi preliv 2–3 s, na pavzi in v skritem zavihku se utiša. V zaostritvi se le malo okrepi.
- Glasba se naloži šele, ko jo igra predvaja, naslednja doba pa vnaprej. V pomnilniku sta največ dve skladbi, ker minuta razpakiranega stereo zvoka zasede približno 23 MB.
- **Nastavitve** (lokalne): ločeni glasnosti glasbe in učinkov ter izbira »Zvok: posnetki / klasični«. Obstoječi gumb še vedno utiša vse, stara shranjena nastavitev velja naprej.

### Vrstni red z uporabnikom
1. Orodje in **ena doba: srednji vek** (skladba, `udarec`, `puscica`, `kamen`, `boom`, `padec`, `olje`, `doba`). Pošlji posnetke in povezavo do igre ter **počakaj na potrditev**. Popravi največ dvakrat.
2. Šele nato ostalih pet skladb in ostali učinki, spet v poslušanje pred commitom.

Claude zvoka ne sliši: v odgovoru loči, kaj je izmerjeno, in kaj mora presoditi uporabnik.

**Ne spada zraven:** govor, petje, glasba za posamezno ljudstvo ali bitko, zvok drugih iger, spremembe simulacije.

**Kenney:** neobvezno, samo kadar AI učinek po dveh poskusih ni dober. V `kenney/` so 28. 12. 2026 `kenney_impact-sounds.zip`, `kenney_rpg-audio.zip`, `kenney_sci-fi-sounds.zip` in `kenney_music-jingles.zip`. Brez njih ostane sinteza, zato zipi niso pogoj.

## Merila in preverjanje

| Merilo | Meja |
|---|---|
| Tišina na začetku učinka | ≤ 10 ms |
| Razlika glasnosti med skladbami · med učinki iste skupine | ≤ 2 dB · ≤ 3 dB |
| Spoj zanke | skok vzorca ≤ 0,02, brez tišine |
| Velikost vseh zvokov igre · posamezne skladbe | ≤ 5 MB · ≤ 0,9 MB |
| Glasba izklopljena | nobene zahteve za skladbo v omrežju |
| Datoteka manjka, se ne naloži ali je brskalnik ne zna odpreti | sliši se sinteza, konzola brez napak igre |
| Hash ene steze | še vedno `93bf01db` |

- Testi: obdelava, konfiguracija (vsako ime obstaja v `audio.js`), manifest, rezerva brez posnetkov. Test uvozi vse module igre razen `game.js`, zanj `node --check`.
- Brskalnik, 375×812 in 1280×800: partija čez vsaj tri dobe z glasbo, preliv, pavza, skrit zavihek, obe drsni nastavitvi, »klasični«, bitka in dnevni izziv; `prefers-reduced-motion` na zvok ne vpliva.
- **Tik pred commitom** na novo odpri igro v brskalniku in začni partijo. Med delom samo testi igre in orodja, vsi testi enkrat pred commitom.
- Vir v `CREDITS.md`. V `PREGLED-ZVOKA.md` označi točki 0 in 1 ter popravi oceno porabe z izmerjeno; v `CLAUDE.md` dodaj orodje in ukaze.

**Varne prekinitve:** orodje s testi, brez posnetkov · predvajalnik in nastavitve, ki brez posnetkov igrajo sintezo · potrjena prva doba · ostalo.

Na koncu dnevnik, stanja, zemljevid modulov, `PROGRESS.md`, commit brez pusha. Naslednja je faza [10b](10b-vodic-kozmetika.md).
