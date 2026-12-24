/* Aluminijada — ozadja šestih prizorišč za tools/art.mjs (node tools/art.mjs … aluminijada/ozadja).
   Prikaz: view/ozadja.js · rezerva iz kode: view/prostori.js. Id = id karte (data/maps). */
const STYLE = 'Hand-painted digital illustration for a 2D side-scrolling game background, visible soft brush strokes, simplified stylised shapes, clearly a painting and not a photograph or 3D render. Strict flat side elevation: the far wall is parallel to the picture plane, no vanishing point, no corridor, no perspective floor. Calm, slightly blurred, muted mid-dark tones, low contrast, gentle rim light, no foreground objects, lower third simple and dark, left and right edges quiet.';
const AVOID = 'No text, letters, numbers, labels, signs, plates, screens, logos, people, characters, weapons or frame; every machine surface is plain and unmarked. Not photorealistic.';
const OZADJA = [
  ['livarna', 'Livarna', 'Interior wall of an aluminium foundry at night: a row of three tall plain cylindrical furnaces with a soft orange glow at their openings, an overhead crane beam with a hanging ladle, dark roof trusses, drifting heat haze.'],
  ['alcad', 'Strežniška soba', 'One long straight row of dark server cabinets seen frontally, tiny blurred green and cyan lights, overhead cable trays running horizontally, cold blue air mist near the floor.'],
  ['stiskalnica', 'Stiskalnica', 'Dim aluminium extrusion hall at night in dark steel-blue moonlight seen frontally: one huge plain dark horizontal extrusion press standing against the far wall, low wall racks holding long thin aluminium profiles lying parallel to the wall behind it, a band of dark blue high windows above, empty dark floor in front, nothing near the viewer.'],
  ['valjarna', 'Valjarna', 'Cold-rolling mill hall in muted grey-green tones seen frontally: two large plain rolling stands with stacked rollers, a row of big aluminium coils along the far wall, dim pale daylight through high windows.'],
  ['kovacija', 'Kovačija', 'Dark forge shop seen frontally: silhouettes of three tall plain drop-forging presses against a dark brick wall, small dim glowing billets on the anvils, a few sparks, deep red-brown shadows.'],
  ['skladisce', 'Skladišče rondel', 'High-bay warehouse seen frontally: tall plain racks along the far wall filled with neat stacks of round flat aluminium discs on pallets, violet evening light, thin dust in soft light beams.'],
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
    'Brez napisov in znakov podjetij. Vseh šest slik skupaj do 1,5 MB.',
    'Vir in licenco orodja vpiši v `CREDITS.md`.',
  ],
  items() { return OZADJA.map(([id, name, prompt]) => ({ id, name, group: 'Ozadja', prompt, draft: false })); },
};
