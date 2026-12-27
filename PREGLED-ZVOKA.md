# Pregled zvoka — kje pomaga AI (Codex)

Preizkus 27. 12. 2026 (codex-cli 0.180.0, račun Plus). Stanje: **preizkušeno, v nobeni igri še ni uporabljeno.**

## Kaj zna

- Vgrajeno orodje »Sound« (`sound.generate_audio`), izšlo 23.–24. 12. 2026. **Deluje tudi z `codex exec`**, enako kot slike.
- Učinki, ambient, instrumentalna glasba in govor, do 180 s na klic. Brez petja; govornega dela nismo preizkusili (tudi slovenščine ne).
- Vrne WAV: stereo, 48 kHz, 16 bit, natanko naročena dolžina.
- OpenAI ga v pomoči predstavlja tudi za igre. V posnetkih je po poročanju medijev neslišen vodni žig (SynthID). Pogojev uporabe nismo prebrali.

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

## Kakovost (izmerjeno, ne poslušano; ocena je uporabnikova)

- Nič ni odrezano (vrhovi 0,29–0,74), glasnost med posnetki pa niha, zato jo je treba izenačiti.
- **Zanke:** na spoju ni tišine. Pri dveh skladbah je prehod gladek, pri vesoljski je skok 0,14 (možen pok). Vsako zanko poslušaj na spoju ali dodaj kratek preliv.
- **Učinki imajo na začetku 25–256 ms tišine.** Pred uporabo jo obreži, sicer zvok zamuja za dogodkom.
- Prvi vtis uporabnika po 10-sekundnem vzorcu: »to je dejansko sick«.

## Pred prvo uporabo je treba rešiti

1. **Stiskanje.** WAV ima 11,5 MB na minuto, za splet ga je treba pretvoriti (pri ~96 kb/s približno 0,7 MB na minuto). Na računalniku ni ffmpeg.
2. **Orodje** po vzoru `tools/art.mjs`: seznam, prompti, zagon, manifest, obrez tišine, izenačitev glasnosti, poraba, pregled v Orodjarni.
3. **Pravila kot pri slikah:** sedanji zvok iz kode ostane rezerva, glasba se naloži šele ob predvajanju, vir v `CREDITS.md`.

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

Stanje: ✅ narejeno · ⬜ odprto (ob izvedbi dopiši commit). **Vrednost** = koliko igra pridobi · **Delo** = koliko kode za vključitev ·
**Datotek** = skladbe + učinki · **MB** = ocena po stiskanju (~0,7 MB na minuto glasbe).

| # | Stanje | Kaj | Igra | Datotek | MB | Vrednost | Delo | Zakaj |
|---|:---:|---|---|---:|---:|---|---|---|
| 0 | ⬜ | Skupno orodje za zvok | vse | – | – | pogoj | srednje | Seznam, prompti, zagon, obrez, glasnost, stiskanje, manifest, pregled v Orodjarni. Naredi se s prvo igro. |
| 1 | ⬜ | Glasba za meni in 5 dob, orožja, posebni napadi, dogodki | Lane wars | 6 + 27 | ~5 | visoka | srednje | Glasbe nima, vsi učinki so iz sinteze. Vsaka doba dobi svoj značaj. Seznam: [načrt](prompts/lane-wars/NACRT.md), »Zvok za fazo 10«. |
| 2 | ⬜ | Glasba po temah (najprej vrt, kuhinja, tovarna, led, nebo, arena) | Krogla, Hrčkova dirka, Rušilec | 6 + 0 | ~4 | visoka | majhno | Vse tri igre uporabljajo isti modul (`krogla/audio.js`): kratek vzorec osmih not v treh lestvicah za vse proge. Ena sprememba izboljša tri igre. |
| 3 | ⬜ | Publika (šum, vzklik, razočaranje), kravji zvonci, veter, smuči, pristanek; glasba v meniju | Smučarski skoki | 1 + ~10 | ~1,5 | visoka | srednje | Vzdušje prizorišča je bistvo igre, publika in veter pa sta zdaj oblikovan šum. Višina vetra in smuči sledi hitrosti, zato morata biti posnetka zanki s spremenljivo hitrostjo. |
| 4 | ⬜ | Morje v ozadju, strel, pljusk, zadetek, potop, torpedo, meteor; glasba za dvoboj | Potapljanje ladjic | 2 + ~12 | ~2 | visoka | majhno | Brez glasbe in brez datotek; zvoki so kratki in ločeni, zato jih je lahko zamenjati. |
| 5 | ⬜ | Glasba po temah (kamnolom, gozd, gradbišče, tovarna, zima, neon) in ambient | Motorist | 3–6 + 0 | 2–4 | srednja–visoka | majhno | Glasbe nima; učinki so že posnetki Kenney. Motor ostane iz sinteze, ker sledi vrtljajem. |
| 6 | ⬜ | Glasba za meni in igro, velikan, padec stolpa, zmaga | Gneča | 2 + ~5 | ~1,5 | srednja | majhno | Glasbe nima. Zelo pogosta zvoka (strel, »pop«) naj ostaneta iz kode. |
| 7 | ⬜ | Mirna glasba za igrišče, ambient (ptiči, veter), aplavz | Minigolf 3D | 1–2 + ~3 | ~1,5 | srednja | srednje | Glasbe nima, udarci so posnetki Kenney. Glasbo naj predvaja HTML ovojnica, da ni treba povečati izvoza Godota. |
| 8 | ⬜ | Tribuna, stava, cilj; napeta podlaga dirke | Dirka frnikol | 1 + ~4 | ~1 | srednja | majhno | Navijanje je iz sinteze, glasba je izklopljena. Steklene trke pusti iz kode, ker sledijo moči udarca. |
| 9 | ⬜ | Žamor gostilne in ogenj, vragov smeh, glasba za mini igre | Vražja gostilna | 2 + ~4 | ~1,5 | srednja | majhno | Igra na TV-ju z družbo; ima tiho podlago iz sinteze in nekaj posnetkov. Smeh iz sinteze je najbolj očiten kandidat. |
| 10 | ⬜ | Ambient po poglavjih (delavnica, klet, zimski vrt) | Optikova hiša | 3 + 0 | ~2 | srednja | majhno | Že ima 45 posnetkov in podlago; ambient bi poglobil vzdušje. Ne sme preglasiti zvokov, ki so del ugank. |
| 11 | ⬜ | Klic bitja ob priklicu (legendarna bitja), ambient po elementih | Arkana | 0 + ~15 | ~0,5 | srednja | srednje | Glasba in učinki so že narejeni (prompt 103); posebni klici bi ločili najmočnejša bitja. |
| 12 | ⬜ | Glasba svetov in šefov | Alu obramba | 3–5 + 0 | ~3 | nizka–srednja | majhno | Ima glasbo iz kode s stopnjevanjem in 23 posnetkov. Stopnjevanje je treba ohraniti, kar je s posnetki težje. |
| 13 | ⬜ | Podlaga in jackpot fanfare | Kazino | 1 + ~3 | ~1 | nizka–srednja | majhno | Učinki so Kenney in delujejo; manjka samo podlaga. |

**Predlagani sklopi:** 0 + 1 (orodje in Lane wars) → 2 (tri igre z eno spremembo) → 3 + 4 → 5–8 (igre brez glasbe) → ostalo po želji.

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
~8–10 učinkih na zagon je to 20–25 zagonov, torej **~20–40 % enega 5-urnega okna** brez ponovitev; s popravki računaj na eno okno.
Ocena je iz treh meritev, zato jo po prvi igri popravi.
