/* =====================================================================
   KAZINO — opisi AI slik avtomatov (tools/art.mjs; potek: CLAUDE.md → »Grafika z AI«).
   Trije seznami z različnim razmerjem:
     kazino/simboli  simboli kolutov 1:1, prozorno ozadje (id = ime simbola iz cfg.symbols)
     kazino/visoki   razširjeni wild čez cel kolut (1:3)
     kazino/ozadja   ozadje avtomata: osnovna igra, brezplačni vrtljaji, bonus (3:2)
   Prikaz: render/art.js. Brez slike (ali ob napaki nalaganja) ostane SVG iz render/themes.js.
   Besedilo (WILD, BONUS) in okvirje nariše igra, zato jih na slikah ne sme biti.
   ===================================================================== */

/** Skupni slog simbolov (enak v vsakem promptu). */
export const SYMBOL_STYLE = [
  'Premium slot-machine reel symbol in one cohesive painted style: a single bold object with a clean readable silhouette,',
  'a thick dark-brown outline, glossy painterly shading, rich saturated colours, soft warm rim light and golden highlights;',
  'Slovenian Alpine folk-art theme. Gentle 3/4 view, centred, the object fills about 80 % of the square with a small even margin',
  'and nothing touches the edges; must stay readable at 64 px. Shown on dark purple slot reels, so it has bright edges.',
  'Fully transparent background (alpha channel): no backdrop, no tile, no floor, no cast shadow, no glow that reaches the edges.',
].join(' ');

/** Skupni slog ozadij in visokega wilda. */
export const SCENE_STYLE = [
  'Painted slot-machine artwork in one cohesive modern casino-game style: clean bold shapes, soft painterly shading,',
  'rich saturated jewel colours (deep indigo, violet, magenta, gold), gentle bloom on light sources, magical night mood,',
  'Slovenian Julian Alps theme. Not photorealistic.',
].join(' ');

/** Česa ne sme biti. */
export const AVOID = [
  'No text, no letters, no numbers or digits anywhere, no logo, no watermark, no signature, no frame or border, no UI.',
  'No people, no extra objects beyond the description. Not photorealistic, not anime.',
].join(' ');

const S = (id, name, subject) => ({ id, name, subject });

/** Simboli v vrstnem redu cfg.symbols avtomata Zlatorogov zaklad (id = ime simbola). */
export const SYMBOLS = [
  S('planika', 'Planika',
    'An edelweiss flower seen from the front: a star of eight white woolly, felt-textured pointed petals with soft grey-green shading, a dense cluster of small golden-yellow florets in the centre, two small silvery-green leaves behind it.'),
  S('srce', 'Lectovo srce',
    'A traditional Slovenian gingerbread heart (lect): glossy deep-red iced heart with a white piped-icing border of dots and little swirls, colourful sugar flowers and a small round mirror in the middle.'),
  S('potica', 'Potica',
    'A whole round Slovenian potica ring cake baked in a fluted ring mould, golden-brown crust lightly dusted with powdered sugar, with one slice cut out showing the tight dark walnut spiral inside.'),
  S('klobasa', 'Kranjska klobasa',
    'A glossy smoked Carniolan sausage (kranjska klobasa), reddish-brown with visible coarse texture, bent in a gentle U shape, both ends tied with a short piece of string.'),
  S('kozolec', 'Kozolec',
    'A Slovenian double hayrack (toplar kozolec): an open wooden structure with a steep dark shingle roof, sturdy posts and horizontal laths with golden hay drying between them, standing on a small tuft of green grass.'),
  S('triglav', 'Triglav',
    'Mount Triglav as a compact standalone mountain: a grey limestone massif with three summits, the middle one highest, snow on the peaks and ridges, a little green alpine meadow at its foot. Only the mountain, no sky.'),
  S('zlatnik', 'Zlatnik',
    'One large shiny gold coin, slightly tilted, with a beaded rim and a raised five-pointed star in the centre, bright specular highlight and a small sparkle. No letters or numbers on the coin.'),
  S('zlatorog', 'Zlatorog (wild)',
    'Zlatorog, the legendary white chamois buck of Slovenian folklore: head-and-neck portrait of a pure white chamois facing the viewer, with large glowing golden horns that hook backward at the tips, calm proud eyes. It sits on a round medallion of night sky (deep indigo fading to violet, a few small stars, a warm pink-orange glow low down) with a thick polished gold rim; the medallion fills the square. The lower fifth of the medallion is calm and plain, because the game places a label there.'),
  S('rog', 'Zlati rog (scatter)',
    'A curved golden horn (a drinking horn of a chamois) gleaming bright gold, with engraved decorative bands near the mouth and the tip, the wide mouth to the right, little golden sparkles around it. Keep the lower fifth of the square mostly empty, because the game places a label there.'),
  S('skrinja', 'Skrinja (bonus)',
    'A wooden treasure chest with dark iron and gold bands and a gold lock, its rounded lid slightly open with warm golden light, gold coins and a few small blue and red gems peeking out of the gap.'),
];

export const symbolPrompt = s => `${s.subject} ${SYMBOL_STYLE} ${AVOID}`;

/** Razširjeni wild (čez cel kolut). */
export const TALL = [
  { id: 'zlatorog', name: 'Zlatorog čez cel kolut',
    subject: 'A very tall, narrow vertical scene: Zlatorog, the legendary pure white chamois buck with large glowing golden horns that hook backward, standing full-body on a rocky limestone ledge and looking at the viewer, golden light radiating from the horns. Behind it a snowy Alpine peak under a deep indigo-to-violet starry night sky with a warm orange glow near the horizon. The chamois stays inside the central third of the width (the sides are cropped away). The top sixth is plain night sky, because the game places a label there; the bottom tenth is dark rock.' },
];

export const tallPrompt = t => `${t.subject} ${SCENE_STYLE} ${AVOID}`;

/** Ozadja avtomata (id = način, ki ga ozadje pokrije). */
export const BACKGROUNDS = [
  { id: 'osnovna', name: 'Osnovna igra',
    subject: 'A wide panorama of the Julian Alps at night: Triglav\'s three peaks in the distance under a deep violet starry sky, a soft golden glow on the horizon, a calm alpine lake reflecting the stars, dark pine forest at the sides. The middle of the image is calm, dark and uncluttered, because slot reels cover it; the interesting detail is near the top and the edges.' },
  { id: 'brezplacni', name: 'Brezplačni vrtljaji',
    subject: 'The same Julian Alps panorama at a magical golden dawn: the sky blazes orange, magenta and gold, the three peaks of Triglav glow with warm light, golden sparkles drift through the air like falling light. The middle of the image is calmer and darker, because slot reels cover it; the bright detail is near the top and the edges.' },
  { id: 'bonus', name: 'Bonus »Zakladi Triglava«',
    subject: 'Inside a hidden treasure cave deep under Triglav: dark blue-grey limestone walls and arches, glowing golden veins in the rock, a faint warm treasure glow from piles of gold coins at the far sides, blue crystals. The middle of the image is calm, dark and uncluttered, because a grid of stones is drawn over it.' },
];

export const backgroundPrompt = b => `${b.subject} ${SCENE_STYLE} Wide 3:2 landscape composition. ${AVOID}`;
