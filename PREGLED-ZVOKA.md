# Pregled zvoka — kje pomaga AI (Codex)

Preizkus 27. 12. 2026 (codex-cli 0.180.0, račun Plus). Stanje: **prva igra je Lane wars (28. 12. 2026), orodje je `tools/zvok.mjs`.**

## Kaj zna

- Vgrajeno orodje »Sound« (`sound.generate_audio`), izšlo 23.–24. 12. 2026. **Deluje tudi z `codex exec`**, enako kot slike.
- Učinki, ambient, instrumentalna glasba in govor, do 180 s na klic. Brez petja; govornega dela nismo preizkusili (tudi slovenščine ne).
- Vrne WAV: stereo, 48 kHz, 16 bit, natanko naročena dolžina.
- OpenAI ga v pomoči predstavlja tudi za igre. V posnetkih je po poročanju medijev neslišen vodni žig (SynthID); uradna pomoč ga ne omenja.

## Izmerjena poraba (5-urno okno, števec kaže samo cele odstotke)

| Naročilo | Zvoka | Čas | Poraba |
|---|---:|---:|---:|
| 1 posnetek glasbe | 10 s | ~1,5 min | ~2 % * |
| 3 skladbe po 60 s | 180 s | ~3 min | ~1 % |
| 8 kratkih učinkov (1–4 s) | 14 s | 2:47 | ~1 % |
| **Skupaj** | **204 s, 12 posnetkov** | | **16 → 21 %, največ ~5 %** |

\* Codex je posnetek po nepotrebnem izpisoval kot base64 (264.000 vhodnih žetonov). Navodilo spodaj to prepreči.

- **Strošek je predvsem seja, ne dolžina zvoka:** naročaj v skupinah. 10 s glasbe v skupini stane pod 0,1 %, samostojno 1–2 %.
- Ocena za eno igro (3 skladbe in 15–20 učinkov, z nekaj popravki): **3–6 % okna**. Tedenski števec je ves čas ostal pri 3 %.
- Za primerjavo: 97 slik Arkane je porabilo ~53 % okna.
- Napaka je ±1 % na vrstico. Števec se osveži z zamikom, zato je poraba serije vidna šele ob naslednjem zagonu.
- Ne vemo, ali ima zvok še svojo ločeno omejitev; nanjo nismo naleteli.

### Lane wars, 28. 12. 2026 (prava igra)

| Zagon | Posnetkov | Čas | Števec 5 h po zagonu |
|---|---:|---:|---:|
| srednji vek: skladba in 7 učinkov | 8 | 2,4 min | 1 % |
| 5 skladb po 66 s | 5 | 2,7 min | 3 % |
| 11 orožij | 11 | 2,8 min | 4 % |
| 10 posebnih napadov in dogodkov | 10 | 3,1 min | 5 % |
| ponovitev dveh (čreda, salva) | 2 | 1,3 min | 6 % |

**Cela igra: 34 posnetkov, 5 zagonov, ~6 % 5-urnega okna in ~1 % tedna**, po stiskanju 4,2 MB. Ponoviti je bilo treba 2 od 34.

## Kakovost (izmerjeno, ne poslušano; ocena je uporabnikova)

- Nič ni odrezano (vrhovi 0,29–0,74), glasnost med posnetki pa niha, zato jo je treba izenačiti.
- **Zanke:** na spoju ni tišine. Pri dveh skladbah je prehod gladek, pri vesoljski je skok 0,14 (možen pok). Vsako zanko poslušaj na spoju ali dodaj kratek preliv.
- **Učinki imajo na začetku 25–256 ms tišine.** Pred uporabo jo obreži, sicer zvok zamuja za dogodkom.
- Prvi vtis uporabnika po 10-sekundnem vzorcu: »to je dejansko sick«.

## Orodje in obdelava

`node tools/zvok.mjs <ukaz> <igra>` (opis na vrhu datoteke), seznam v `games/<id>/zvok/zvok.config.js`, vzorec `games/lane-wars/zvok/`.

1. `run <igra> --ids a,b` naroči skupino in jo obdela. Ko zmanjka porabe, se konča z izhodom 3; isti ukaz pozneje nadaljuje.
2. `obdelaj` obreže tišino, izenači glasnost (BS.1770), sklene zanko, stisne v ogg (Vorbis, ~80 kb/s za glasbo) in izpiše opozorila. Surovi WAV ostanejo v `.zvok/` (ni v gitu), zato nova obdelava ne potrebuje novega naročila.
3. Uporabnik posluša na `tools/zvok/pregled.html?igra=<id>` (posnetek, dosedanji zvok, samo spoj zanke), nato `review <id> ok` ali `popravi "opomba"`.

- **ffmpeg:** `winget install Gyan.FFmpeg.Essentials` (nameščen 28. 12. 2026, 113 MB). Brez njega `poskus` omogoči poslušanje v lokalni igri.
- **Zanke:** za ~60 s naroči 66 s s stalnim tempom (BPM), brez uvoda in konca. Codex tempo drži: vseh šest zank je po obdelavi dolgih celo število taktov.
- **Preveri, da je zanka celo število taktov** (trajanje zanke × BPM / 240): orodje tega ne javi. Napačne so bile dve skladbi Motorista in dvoboj Ladjic; popravi se z `zanka: { preliv, isci }` pri skladbi in `obdelaj`, brez novega naročila.
- **Prenos posnetkov** lahko Codexov samodejni pregled zavrne (Ladjice: 0 od 17, čeprav so bili ustvarjeni). Isti ukaz je drugič uspel, a je vse ustvaril znova.
- **Tri seje hkrati** (30. 12. 2026) so z istim računom delale brez omejitve; števec 5 h po vseh zagonih 10 %.
- **Zaporedij v enem posnetku ne naročaj** (»trije žvižgi«): dobili smo enega. Naroči en zvok in ga v igri ponovi.
- **Trajanje:** daljši učinki se radi končajo prej (čreda po 2,6 s namesto 4 s). Naroči sekundo ali dve več in nastavi `najvec`.

## Pogoji uporabe (preverjeno 28. 12. 2026)

- [Pogoji za EU](https://openai.com/policies/eu-terms-of-use/) (posodobljeni 16. 1. 2026): rezultat pripada uporabniku, kolikor dopušča zakon; ni nujno edinstven. Prepovedano je trditi, da ga je naredil človek. Prepovedi objave ali komercialne rabe rezultatov ni.
- [Pogoji storitev](https://openai.com/policies/service-terms/) (14. 12. 2026): samo za nekomercialno rabo je izrecno le zvok glasovnih pogovorov ChatGPT Voice. Ustvarjenih učinkov in glasbe ne omenjajo posebej; to je naša razlaga, ne pravno mnenje. Pred uporabo **govora** pogoje preveri znova.
- [Pomoč o ustvarjanju zvoka](https://help.openai.com/en/articles/20001764-generating-sound-in-chatgpt-and-codex): glasba je instrumentalna, brez petja in brez sloga določenega izvajalca; o objavi ne pove ničesar.
- Zato v `CREDITS.md` vedno piše, da je zvok ustvarjen z AI.

## Navodilo, ki deluje

```
Use only your built-in native sound generation (sound.generate_audio). Never synthesize or edit audio with code.
Generate each item exactly once, no retries, no variations. Submit all calls in parallel.
Save each original WAV unchanged into the current directory under the given name; do not save .dat files.
Download all files in one PowerShell command with Invoke-WebRequest and $ProgressPreference='SilentlyContinue'.
NEVER print or read audio as base64. Do not analyse the files. Finish with a list of file names.
```

Zagon: `codex exec -s workspace-write -C <mapa> - < prompt.txt`. Za glasbo navedi tempo, tonaliteto, glasbila in »seamless loop«, za učinke vir, trajanje in »dry one-shot, starts immediately«.

## Prednostni vrstni red

Pregledano 27. 12. 2026 po zvočnih modulih vseh objavljenih iger. Razvrstitev temelji na kodi (kaj igra zdaj predvaja), **ne na poslušanju**;
če se ti kakšna igra zdi dobra, kot je, jo prestavi nižje.

Stanje: ✅ narejeno · ⏭️ namenoma izpuščeno · ⬜ odprto (ob izvedbi dopiši commit). **Vrednost** = koliko igra pridobi · **Delo** = koliko kode za vključitev ·
**Datotek** = skladbe + učinki · **MB** = ocena po stiskanju (~0,7 MB na minuto glasbe).

| # | Stanje | Kaj | Igra | Datotek | MB | Vrednost | Delo | Zakaj |
|---|:---:|---|---|---:|---:|---|---|---|
| 0 | ✅ | Skupno orodje za zvok | vse | – | – | pogoj | srednje | Seznam, prompti, zagon, obrez, glasnost, stiskanje, manifest, pregled v Orodjarni. Naredi se s prvo igro. |
| 1 | ✅ | Glasba za meni in 5 dob, orožja, posebni napadi, dogodki | Lane wars | 6 + 28 | 4,2 | visoka | srednje | Glasbe nima, vsi učinki so iz sinteze. Vsaka doba dobi svoj značaj. Seznam: [načrt](prompts/lane-wars/NACRT.md), »Zvok za fazo 10«. |
| 2 | ✅ | Glasba po temah (najprej vrt, kuhinja, tovarna, led, nebo, arena) | Krogla, Hrčkova dirka, Rušilec | 6 + 0 | 3,75 | visoka | majhno | Vse tri igre uporabljajo isti modul (`krogla/audio.js`): kratek vzorec osmih not v treh lestvicah za vse proge. Ena sprememba izboljša tri igre. Narejeno 30. 12. 2026 (`2349c6e`): vrt, kuhinja, tovarna, led (tudi steklo), nebo (tudi stolp), arena (tudi neon in nemogoče); 1 zagon, 2,7 min, števec 5 h po zagonu 2 %. Predvajalnik je zdaj skupen: `shared/glasba.js`. |
| 3 | ✅ | Publika (šum, vzklik, razočaranje), kravji zvonci, veter, smuči, pristanek; glasba v meniju | Smučarski skoki | 1 + 12 | 1,3 | visoka | srednje | Vzdušje prizorišča je bistvo igre, publika in veter pa sta zdaj oblikovan šum. Višina vetra in smuči sledi hitrosti, zato morata biti posnetka zanki s spremenljivo hitrostjo. Posnetki 30. 12. 2026 (`244cfdf`), uporabnik potrdil: glasba v meniju, zanke vetra, smuči in publike, 9 učinkov; 1 zagon, 3,2 min. Zanka ambienta je v seznamu `vrsta: 'glasba'` z lastnim `slog`, hitrost predvajanja določa igra. |
| 4 | ✅ | Morje v ozadju, strel, pljusk, zadetek, potop, torpedo, meteor; glasba za dvoboj | Potapljanje ladjic | 2 + 15 | 1,4 | visoka | majhno | Brez glasbe in brez datotek; zvoki so kratki in ločeni, zato jih je lahko zamenjati. Posnetki 30. 12. 2026 (`2d5cf2e`), uporabnik potrdil: glasba dvoboja, morje in 15 učinkov; 3 zagoni (prvi brez izplena, torpedo in popravilo ponovljena). |
| 5 | ✅ | Glasba po temah (kamnolom, gozd, gradbišče, tovarna, zima, neon) in ambient | Motorist | 6 + 0 | 3,9 | srednja–visoka | majhno | Glasbe nima; učinki so že posnetki Kenney. Motor ostane iz sinteze, ker sledi vrtljajem. Skladbe 30. 12. 2026 (`0c69c9f`), uporabnik potrdil: ena na temo, brez ambienta; 1 zagon, 2,6 min. Glasba je 6–8 dB pod motorjem ob plinu. |
| 6 | ✅ | Glasba za meni in igro, velikan, padec stolpa, zmaga | Gneča | 2 + ~5 | ~1,5 | srednja | majhno | Glasbe nima. Zelo pogosta zvoka (strel, »pop«) naj ostaneta iz kode. Posnetki 30. 12. 2026 (`e922725`), uporabnik potrdil: glasba za meni in igro, 5 učinkov (tudi sovražni velikan in poraz), 1,4 MB; 1 zagon, 2,7 min. |
| 7 | ✅ | Mirna glasba za igrišče, ambient (ptiči, veter), aplavz | Minigolf 3D | 1–2 + ~3 | ~1,5 | srednja | srednje | Glasbe nima, udarci so posnetki Kenney. Glasbo naj predvaja HTML ovojnica, da ni treba povečati izvoza Godota. Posnetki 30. 12. 2026 (`e922725`), uporabnik potrdil: glasba, zanka ptičev in vetra, aplavz, navdušenje in vzdih, 1,1 MB; 1 zagon, 2 min. Izvoz Godota je nespremenjen. |
| 8 | ✅ | Tribuna, stava, cilj; napeta podlaga dirke | Dirka frnikol | 1 + ~4 | ~1 | srednja | majhno | Navijanje je iz sinteze, glasba je izklopljena. Steklene trke pusti iz kode, ker sledijo moči udarca. Posnetki 30. 12. 2026 (`e922725`), uporabnik potrdil: glasba dirke, zanka tribune, 5 učinkov, 1,1 MB; 1 zagon, 2,3 min, števec 5 h po vseh treh igrah 4 %. |
| 9 | ✅ | Žamor gostilne in ogenj, vragov smeh, glasba za mini igre | Vražja gostilna | 2 + ~4 | ~1,5 | srednja | majhno | Igra na TV-ju z družbo; ima tiho podlago iz sinteze in nekaj posnetkov. Smeh iz sinteze je najbolj očiten kandidat. Posnetki 30. 12. 2026 (`d16f7cd`), uporabnik potrdil: glasba plošče (namesto valčka iz kode) in mini iger, žamor z ognjem, trije smehi, vrata, 1,7 MB; 1 zagon, števec 5 h po zagonu 6 %. |
| 10 | ✅ | Ambient po poglavjih (delavnica, klet, zimski vrt) | Optikova hiša | 3 + 0 | ~2 | srednja | majhno | Že ima 45 posnetkov in podlago; ambient bi poglobil vzdušje. Ne sme preglasiti zvokov, ki so del ugank. Posnetki 30. 12. 2026 (`8145b90`), uporabnik potrdil: 3 zanke, 1,6 MB; 4 zagoni (prvi posnetki so bili skoraj tišina, klet je zvenela kot dež), števec 5 h 10 %. Ambient je 11–16 dB pod podlago. Pri ambientu ne piši »quiet«, »room tone« ali »faint«: Sound vrne le brnenje; `obdelaj` zdaj na to opozori. |
| 11 | ✅ | Klic bitja ob priklicu (legendarna bitja), ambient po elementih | Arkana | 0 + ~15 | ~0,5 | srednja | srednje | Glasba in učinki so že narejeni (prompt 103); posebni klici bi ločili najmočnejša bitja. Posnetki 30. 12. 2026 (`4fc6a9c`), uporabnik potrdil: 17 klicev (vsa ultra redka bitja), 0,35 MB; 1 zagon, števec 5 h 12 %. Ambienta po elementih ni: vsak element ima že svojo glasbo. |
| 12 | ⏭️ | Glasba svetov in šefov | Alu obramba | 3–5 + 0 | ~3 | nizka–srednja | majhno | Ima glasbo iz kode s stopnjevanjem in 23 posnetkov. Stopnjevanje je treba ohraniti, kar je s posnetki težje. **Izpuščeno** (odločitev uporabnika, 30. 12. 2026): glasba iz kode ostane. |
| 13 | ✅ | Podlaga in jackpot fanfare | Kazino | 1 + ~3 | ~1 | nizka–srednja | majhno | Učinki so Kenney in delujejo; manjka samo podlaga. Posnetki 30. 12. 2026 (`eed269a`), uporabnik potrdil: podlaga (28 taktov) in fanfare mega, epski, jackpot, 0,8 MB; 1 zagon, števec 5 h 13 %. |

**Predlagani sklopi:** 0 + 1 ✅ (orodje in Lane wars) → 2 ✅ (tri igre z eno spremembo) → 3 + 4 + 5 ✅ → 6–8 ✅ (igre brez glasbe) → 9 ✅ → 10 ✅ → 11 ✅ → 13 ✅; 12 izpuščena.

## Kjer AI zvok ne pomaga

| Igra | Zakaj ne |
|---|---|
| Pot v svetišče, Letalska patrulja, Kamnito kolo, Jamar | Namerni retro zvok (SID, FM) z lastnimi melodijami; posnetki bi pokvarili slog. |
| Alu Pinball, Božični pinball | Glasba in učinki se v kodi sproti odzivajo na igro, božična miza pa uporablja ljudske melodije v lastnih priredbah. |
| Aluminijada | Šest lastnih skladb s plastjo napetosti in 49 posnetkov; največ posamezen učinek orožja. |
| Zaporedje | Toni ploščic so del igre in morajo biti uglašeni ter takojšnji. |
| Reakcija, Ustavi uro, Herodle | Kratki, minimalistični zvoki; pri merjenju časa šteje takojšen odziv. |

**Splošno iz kode ostanejo:** zvoki gumbov, zelo pogosti zvoki ter vse, kar sproti sledi hitrosti, vrtljajem ali moči udarca.

## Govor (še nepreizkušeno)

Napovedovalec na skokih, komentator dirke frnikol ali vrag v gostilni bi bili zabavni, vendar mora govor zveneti **dobro v slovenščini**.
Pred načrtovanjem naroči en kratek preizkus (dva stavka) in ga daj uporabniku v poslušanje.

## Nove igre

V promptu nove igre se odloči tudi o AI zvoku: katere skladbe in učinki, rezerva brez njih in ocena velikosti.

## Ocena porabe za celoto

Točke 1–13: približno 30–40 skladb in 80–85 učinkov, skupaj ~25–30 MB (naloži se samo zvok igre, ki jo igralec odpre). Ob ~3 skladbah ali
~8–10 učinkih na zagon je to 20–25 zagonov. Lane wars je za 34 posnetkov porabila ~6 % okna, torej za celoto računaj **~20–30 % enega 5-urnega okna** s popravki vred.
