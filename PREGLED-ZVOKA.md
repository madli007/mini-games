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

## Katere igre najprej

Razvrstitev je predlog po popisu kode (kaj igra ima zdaj), ne po poslušanju vseh iger.

| # | Stanje | Igra | Kaj | Zakaj |
|---|:---:|---|---|---|
| 1 | ⬜ | Lane wars | glasba po dobah in meni, ~20 učinkov | glasbe še nima, učinki so sintetizirani; sodi v fazo 10 serije, dobe dajo jasno razliko |
| 2 | ⬜ | Motorist, Gneča, Minigolf 3D | glasba (učinki po potrebi) | brez glasbe |
| 3 | ⬜ | Potapljanje ladjic | morje, streli, zadetki, potop | samo sinteza, brez glasbe |
| 4 | ⬜ | Smučarski skoki | publika, veter, pristanek | vzdušje prizorišča je iz sinteze težko prepričljivo |
| 5 | ⬜ | Krogla, Rušilec, Dirka, Frnikole | glasba po temah, trki po materialih | vse iz sinteze |
| 6 | ⬜ | Alu obramba, Vražja gostilna, Optikova hiša, Aluminijada, Arkana, Kazino | posamezne skladbe ali ambient | del zvokov je že posnet, zato je pridobitev manjša |
| – | – | Pot v svetišče, Letalska patrulja, Kamnito kolo, Jamar, pinball | pusti | retro zvok iz kode je del sloga |
