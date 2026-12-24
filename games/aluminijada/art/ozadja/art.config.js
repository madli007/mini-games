/* Aluminijada — ozadja šestih prizorišč za tools/art.mjs (node tools/art.mjs … aluminijada/ozadja).
   Prikaz: view/ozadja.js · rezerva iz kode: view/prostori.js. Id = id karte (data/maps). */
const STYLE = 'Wide painted 2D game background, calm and slightly blurred, soft painterly shading, muted mid-dark tones, low contrast, warm rim light, flat side view, no foreground objects, lower third simple and dark.';
const AVOID = 'No text, letters, numbers, logos, people, characters, weapons or frame.';
const OZADJA = [
  ['livarna', 'Livarna', 'Interior of an aluminium foundry at night, tall holding furnaces with a soft orange glow, casting pits, overhead crane beams, drifting heat haze.'],
  ['alcad', 'Strežniška soba', 'Server room corridor seen from the side, rows of dark server cabinets with tiny green and cyan lights, overhead cable trays, cold air mist near the floor.'],
  ['stiskalnica', 'Stiskalnica', 'Long aluminium extrusion hall in cool blue light, a huge horizontal extrusion press in the distance, racks of long silver aluminium profiles, skylights.'],
  ['valjarna', 'Valjarna', 'Cold-rolling mill hall, giant rollers and large shiny coils of aluminium strip in rows, pale daylight through high windows.'],
  ['kovacija', 'Kovačija', 'Dark forge shop, silhouettes of tall drop-forging presses, glowing billets far away, a few sparks, brick walls.'],
  ['skladisce', 'Skladišče rondel', 'High-bay warehouse, endless neat stacks of round flat aluminium discs on pallets, violet evening light, thin dust in the light beams.'],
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
