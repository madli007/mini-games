/* Aluminijada — ozadja prizorišč za tools/art.mjs (node tools/art.mjs … aluminijada/ozadja).
   Prikaz: view/ozadja.js · rezerva iz kode: view/prostori.js. Id = id karte (data/maps). */
/* Risan slog velja od faze 14a (uporabnik: realistične slike ne pašejo k risanemu terenu). Prvih šest slik je še v prejšnjem, slikarskem slogu. */
const STYLE = 'Flat 2D cartoon background art for a side-scrolling platform game, like a hand-drawn animated TV series backdrop: big simple rounded shapes, flat colour fills with one soft shadow tone, slightly wonky playful proportions, no outlines, no texture, very few details, limited palette of five or six colours. Built from two or three clearly separated flat silhouette layers with atmospheric haze between them. Strict flat side view, no perspective, no vanishing point. Muted medium-dark dusk tones, low contrast inside the layers, no bright white areas, no horizontal platform-like ledges, lower third simple, left and right edges quiet.';
const AVOID = 'Not photorealistic, not a photograph, not a 3D render, no realistic lighting, no realistic materials, no stone, brick, bark or snow texture. No text, letters, numbers, labels, signs, plates, screens, logos, people, characters, weapons or frame.';
const OZADJA = [
  ['livarna', 'Livarna', 'Interior wall of an aluminium foundry at night: a row of three tall plain cylindrical furnaces with a soft orange glow at their openings, an overhead crane beam with a hanging ladle, dark roof trusses, drifting heat haze.'],
  ['alcad', 'Strežniška soba', 'One long straight row of dark server cabinets seen frontally, tiny blurred green and cyan lights, overhead cable trays running horizontally, cold blue air mist near the floor.'],
  ['stiskalnica', 'Stiskalnica', 'Dim aluminium extrusion hall at night in dark steel-blue moonlight seen frontally: one huge plain dark horizontal extrusion press standing against the far wall, low wall racks holding long thin aluminium profiles lying parallel to the wall behind it, a band of dark blue high windows above, empty dark floor in front, nothing near the viewer.'],
  ['valjarna', 'Valjarna', 'Cold-rolling mill hall in muted grey-green tones seen frontally: two large plain rolling stands with stacked rollers, a row of big aluminium coils along the far wall, dim pale daylight through high windows.'],
  ['kovacija', 'Kovačija', 'Dark forge shop seen frontally: silhouettes of three tall plain drop-forging presses against a dark brick wall, small dim glowing billets on the anvils, a few sparks, deep red-brown shadows.'],
  ['skladisce', 'Skladišče rondel', 'High-bay warehouse seen frontally: tall plain racks along the far wall filled with neat stacks of round flat aluminium discs on pallets, violet evening light, thin dust in soft light beams.'],
  // faza 14a; Šibenik, New York in Pohorje so na prostem
  ['sibenik', 'Šibenik', 'A cheerful old Adriatic harbour town at dusk. Back layer: a soft violet-to-peach sky with two or three big simple clouds and low blue island silhouettes. Middle layer: a hill packed with small simple cartoon houses, plain beige-grey blocks with muted terracotta triangle roofs and a few tiny warm window squares, one round-topped bell tower. Front layer: a few chunky dark cypress shapes and one simple harbour crane silhouette. Flat calm dark blue sea in the lower third.'],
  ['pohorje', 'Pohorje', 'A cosy cartoon ski resort mountain at blue hour, rich in depth: five clearly separated layers, each nearer layer darker. 1) Deep indigo evening sky filling only the top quarter, with a few soft flat cloud wisps and small stars. 2) A wide range of three or four gentle rounded snowy ridges in light slate blue across the whole width, not one single big peak. 3) A nearer rolling ridge in medium slate blue with a small wooden mountain hut with two tiny warm yellow windows and a thin curl of chimney smoke. 4) A gondola lift crossing the whole picture: three slim tall pylons, one gently sagging cable and four small rounded muted red cabins with pale windows hanging from it. 5) A dense uneven forest of many slim layered cartoon spruces of different heights in two shades of dark blue, standing in the middle of the picture height, with pale blue fog between the trunks. The lower quarter is plain foggy blue snow. Everything is small in scale so that many elements fit in. The snow is slate blue, never white.'],
  ['sevojno', 'Sevojno', 'Front elevation view, no signs or lettering, dark: aluminium rolling hall at dusk with a warm brick and steel far wall, long horizontal conveyor lines with aluminium strip coils in the distance, dim amber lamps, deep brown shadows.'],
  ['newyork', 'New York', 'Outdoor scene, front elevation view, no signs or lettering, dark: generic anonymous big-city rooftops just after sunset, layered plain rectangular towers of similar height with a few small lit windows, wooden rooftop water tanks, violet haze between the layers; no recognisable landmark, no spire, no bridge, no billboard.'],
  ['razvoj', 'Razvoj', 'Front elevation view, no signs or lettering, dark: clean industrial research hall, a row of tall plain steel test frames, glass-walled measuring rooms glowing softly in cool teal, muted cool white and teal light, dark floor.'],
  ['menza', 'Menza', 'Front elevation view, no signs or lettering, dark: large empty factory canteen in the evening, one long row of plain tables and chairs along the far wall, hanging lamps with warm dim light, kitchen hoods and thin steam behind a long serving counter, brown shadows.'],
];

export default {
  title: 'Aluminijada — ozadja prizorišč',
  imgDir: 'img/',
  exportName: 'OZADJA',
  manifestNote: 'Ozadja prizorišč (ustvari: node tools/art.mjs manifest aluminijada/ozadja — ne urejaj ročno).',
  sourceHint: 'games/aluminijada/art/ozadja/art.config.js',
  spec: { w: 1600, h: 900, aspect: '16:9', orientation: 'ležeče', maxKB: 260, format: 'webp' },
  style: STYLE,
  avoid: AVOID,
  rules: [
    'Levi in desni rob mirna: slika se vodoravno ponovi zrcaljeno. Sredina brez močnih svetlih lis, čeznjo tečejo kovinarji in izstrelki.',
    'Brez napisov in znakov podjetij. Vseh dvanajst slik skupaj do 2,6 MB.',
    'Vir in licenco orodja vpiši v `CREDITS.md`.',
  ],
  items() { return OZADJA.map(([id, name, prompt]) => ({ id, name, group: 'Ozadja', prompt, draft: false })); },
};
