# Arkana — prompti za ilustracije kart

Ustvari: `node tools/arkana-art.mjs prompts --pilot` (ne urejaj ročno; opise popravi v `games/arkana/art/prompts.js`).

## Zahteve za sliko

- Razmerje **4:3 (ležeče)**, izvozi **768 × 576 px**, WebP (kakovost ~80); PNG/JPG gre, a je večje, največ **150 KB**.
- Ime: `<id karte>.webp v games/arkana/art/img/`. Potem `node tools/arkana-art.mjs manifest` in osveži igro.
- Brez besedila, okvirja in podpisa (okvir, ime in holo nariše igra). Glavni motiv na sredini z robom — na majhnih kartah se slika obreže.
- Vir in licenco orodja vpiši v `CREDITS.md`.

## Skupni slog (je že v vsakem promptu)

> Painted fantasy trading-card illustration, flat gouache look with a limited palette, visible soft brush texture, bold readable silhouette, gentle warm rim light, Slovenian / Slavic folk-tale atmosphere with subtle folk-art ornament motifs. One clear subject, centered, with generous empty margin on all sides (the image is cropped to a wider or taller window on small cards). Landscape 4:3 composition. Simple atmospheric background, no clutter.
>
> No text, no letters, no numbers, no card frame, no border, no logo, no watermark, no signature; not photorealistic, not a 3D render, not anime.

## Karte

### Kresna noč · `kresna-noc`

Ogenj · super

```text
Midsummer night (kres): a tall bonfire on a hilltop, sparks spiralling into a starry sky, other small bonfires glowing on distant hills, a ring of wildflower wreaths on the grass around the fire. No people in focus. Setting: summer night with bonfires, glowing embers and sparks. Epic, legendary presence. Painted fantasy trading-card illustration, flat gouache look with a limited palette, visible soft brush texture, bold readable silhouette, gentle warm rim light, Slovenian / Slavic folk-tale atmosphere with subtle folk-art ornament motifs. One clear subject, centered, with generous empty margin on all sides (the image is cropped to a wider or taller window on small cards). Landscape 4:3 composition. Simple atmospheric background, no clutter. No text, no letters, no numbers, no card frame, no border, no logo, no watermark, no signature; not photorealistic, not a 3D render, not anime.
```

### Povodni mož iz Ljubljanice · `povodni-moz`

Voda · ultra

```text
Povodni mož, the Slovenian water man, rising waist-deep from a dark river: tall, blue-green skin, long dripping beard of river weed, fins on the forearms, a crown of shells and river pebbles, pale cyan glowing eyes, a swirling current around him, one hand reaching out invitingly. Regal and menacing. Setting: river, lake or marsh with mist, reeds and reflections. Palette hint: main colour #2a6f8f, accent #9be8ff. Epic, legendary presence. Painted fantasy trading-card illustration, flat gouache look with a limited palette, visible soft brush texture, bold readable silhouette, gentle warm rim light, Slovenian / Slavic folk-tale atmosphere with subtle folk-art ornament motifs. One clear subject, centered, with generous empty margin on all sides (the image is cropped to a wider or taller window on small cards). Landscape 4:3 composition. Simple atmospheric background, no clutter. No text, no letters, no numbers, no card frame, no border, no logo, no watermark, no signature; not photorealistic, not a 3D render, not anime.
```

### Škrat Perkmandeljc · `perkmandeljc`

Zemlja · redka

```text
Perkmandeljc, the mine gnome of Idrija: a small old miner with a long white beard, red pointed cap and leather miner's apron, holding a little oil lamp, standing in a timber-propped mine tunnel with red cinnabar veins in the rock; a piece of bread left on a rock ledge as an offering. Setting: beech forest, mossy rocks, mine tunnels or mountain stone. Palette hint: main colour #a13b2f, accent #e8d6a8. Painted fantasy trading-card illustration, flat gouache look with a limited palette, visible soft brush texture, bold readable silhouette, gentle warm rim light, Slovenian / Slavic folk-tale atmosphere with subtle folk-art ornament motifs. One clear subject, centered, with generous empty margin on all sides (the image is cropped to a wider or taller window on small cards). Landscape 4:3 composition. Simple atmospheric background, no clutter. No text, no letters, no numbers, no card frame, no border, no logo, no watermark, no signature; not photorealistic, not a 3D render, not anime.
```

### Orel s Triglava · `orel-s-triglava`

Zrak · navadna

```text
A golden eagle seen from the side, gliding with wings fully spread across the frame, close to the viewer. Behind it, clearly recognisable, Mount Triglav in the Julian Alps: one massive grey limestone mountain with a broad, slightly rounded summit flanked by two lower shoulders (three "heads"), a huge steep rock wall on its north face and patches of snow in the gullies. Far below, three green glacial valleys meet in light haze. Clear open sky with a few wind-torn clouds; the sky is empty of any symbols, ornaments or decorations. Setting: windswept karst plateau or high sky with the bora wind and fast clouds. Palette hint: main colour #6b4a2e, accent #f2d9a6. Painted fantasy trading-card illustration, flat gouache look with a limited palette, visible soft brush texture, bold readable silhouette, gentle warm rim light, Slovenian / Slavic folk-tale atmosphere with subtle folk-art ornament motifs. One clear subject, centered, with generous empty margin on all sides (the image is cropped to a wider or taller window on small cards). Landscape 4:3 composition. Simple atmospheric background, no clutter. No text, no letters, no numbers, no card frame, no border, no logo, no watermark, no signature; not photorealistic, not a 3D render, not anime.
```

### Zlatorog · `zlatorog`

Svetloba · ultra

```text
Zlatorog, a white Alpine chamois (Rupicapra rupicapra), NOT a goat: slender, sure-footed body, short smooth white coat without a beard or long fur, a slim neck and a small head with a dark facial stripe softened to pale grey; two short horns that rise straight up and hook sharply backwards at the tips, made of shining gold. He stands on a narrow limestone ledge below Triglav at dawn, looking out over the valley; small pink Triglav roses (alpine cinquefoil) grow from cracks in the rock where drops of his blood once fell; a soft golden glow comes from the horns only. Setting: Julian Alps at dawn, golden morning light, alpine flowers. Palette hint: main colour #f5f2e8, accent #ffcc33. Epic, legendary presence. Painted fantasy trading-card illustration, flat gouache look with a limited palette, visible soft brush texture, bold readable silhouette, gentle warm rim light, Slovenian / Slavic folk-tale atmosphere with subtle folk-art ornament motifs. One clear subject, centered, with generous empty margin on all sides (the image is cropped to a wider or taller window on small cards). Landscape 4:3 composition. Simple atmospheric background, no clutter. No text, no letters, no numbers, no card frame, no border, no logo, no watermark, no signature; not photorealistic, not a 3D render, not anime.
```

### Mora · `mora`

Senca · super

```text
Mora, the nightmare spirit: a gaunt shadowy woman in a long dark veil with glowing magenta eyes, crouching over a sleeping person in a dim old farmhouse bedroom; moonlight through a small window; wisps of dreams drawn out like smoke toward her. Setting: moonlit night, fog and dark forest. Palette hint: main colour #3b2a52, accent #ff6ad5. Epic, legendary presence. Painted fantasy trading-card illustration, flat gouache look with a limited palette, visible soft brush texture, bold readable silhouette, gentle warm rim light, Slovenian / Slavic folk-tale atmosphere with subtle folk-art ornament motifs. One clear subject, centered, with generous empty margin on all sides (the image is cropped to a wider or taller window on small cards). Landscape 4:3 composition. Simple atmospheric background, no clutter. No text, no letters, no numbers, no card frame, no border, no logo, no watermark, no signature; not photorealistic, not a 3D render, not anime.
```
