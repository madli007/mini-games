# Aluminijada — ozadja prizorišč — prompti

Ustvari: `node tools/art.mjs prompts aluminijada/ozadja --next 2` (ne urejaj ročno; opise popravi v `games/aluminijada/art/ozadja/art.config.js`).

## Zahteve za sliko

- 16:9 (ležeče), **1600 × 900 px**, WEBP ~80, največ **260 KB**.
- Ime: `games/aluminijada/art/ozadja/img/<id>.webp`. Potem `node tools/art.mjs manifest aluminijada/ozadja`.
- Levi in desni rob mirna: slika se vodoravno ponovi zrcaljeno. Sredina brez močnih svetlih lis, čeznjo tečejo kovinarji in izstrelki.
- Brez napisov in znakov podjetij. Vseh šest slik skupaj do 1,5 MB.
- Vir in licenco orodja vpiši v `CREDITS.md`.

## Skupni slog (je že v vsakem promptu)

> Wide painted 2D game background, calm and slightly blurred, soft painterly shading, muted mid-dark tones, low contrast, warm rim light, flat side view, no foreground objects, lower third simple and dark.
>
> No text, letters, numbers, logos, people, characters, weapons or frame.

## Slike

### Livarna · `livarna`

Ozadja

```text
Interior of an aluminium foundry at night, tall holding furnaces with a soft orange glow, casting pits, overhead crane beams, drifting heat haze.
```

### Strežniška soba · `alcad`

Ozadja

```text
Server room corridor seen from the side, rows of dark server cabinets with tiny green and cyan lights, overhead cable trays, cold air mist near the floor.
```
