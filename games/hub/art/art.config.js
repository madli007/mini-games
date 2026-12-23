/* =====================================================================
   HUB — naslovne slike iger na kartici nadzorne plošče (index.html, dashboard.js) za tools/art.mjs.
   node tools/art.mjs status|next|prompts|run|review hub …   (potek: CLAUDE.md → »Grafika z AI«)

   Ena slika na igro iz games.json (id slike = id igre): najprej igre »live«, nato neobvezne »soon«.
   Opisi so ročni (po README.md in vsebini igre), v angleščini; skupni slog je en sam niz v vsakem promptu.
   Brez zaščitenih likov in znamk (Herodle: le nevtralen motiv, brez Marvel/DC), brez besedila in logotipov.
   Kartica nadzorne plošče je ~250–360 px široka (2× gostota → 768 px); pas slike na vrhu je 16:9.
   ===================================================================== */

/** Skupni slog (enak v vsakem promptu). */
export const STYLE = [
  'Painted video-game cover key art in one cohesive modern indie style: clean bold shapes, soft painterly shading,',
  'rich saturated colours, gentle bloom on light sources, cinematic lighting.',
  'The scene sits against a deep night-blue / indigo backdrop (around #15183a) that darkens softly toward the edges,',
  'so the image blends into a dark game-launcher card; the game\'s accent colour glows as the main highlight.',
  'One clear focal subject, readable when shown only 320 px wide; centred and fully inside the frame with a generous margin on every side',
  '(the bottom 15 % stays calm and dark). Wide 16:9 landscape composition, simple uncluttered background.',
  'Only the objects described; no extra people, faces, crowds, mascots or decorative ornaments unless the description asks for them.',
].join(' ');

/** Česa ne sme biti. */
export const AVOID = [
  'No text, no letters, no numbers or digits anywhere (not on screens, signs, dials, flags, gates, cards or clothing), no UI, no HUD, no score display,',
  'no logo, no brand name, no trademark, no national insignia, no watermark, no signature, no frame or border.',
  'No copyrighted or trademarked characters, costumes or emblems, no recognisable real people. Not photorealistic, not anime, no gore.',
].join(' ');

const G = (id, name, accent, subject) => ({ id, name, accent, subject });

/** Igre »live« (vrstni red kot v games.json). */
const LIVE = [
  G('reakcija', 'Reakcija', 'neon green',
    'A single large round arcade push-button on a dark console, lit bright neon green at the exact instant it turns on, with a sharp burst of radial speed lines and a small electric spark around it. Minimal, punchy, reaction-speed feeling. No hand, no finger.'),
  G('pinball', 'Alu Pinball', 'molten orange',
    'A modern pinball playfield seen from a low dramatic angle: polished brushed-aluminium rails and ramps, a chrome steel ball flying up a ramp, glowing orange molten-metal channels and round bumpers, the two flippers in the foreground. Industrial aluminium-foundry mood. No company names, no logos, no lettering on the playfield, no dot-matrix screen.'),
  G('bozicni-pinball', 'Božični pinball', 'warm red and gold',
    'A snowy Christmas pinball playfield seen from a low angle: a chrome ball rolling past a small decorated fir tree, a little brick chimney and a wooden sleigh model built into the table, round bumpers shaped like wrapped gift boxes with ribbons, snow drifts on the rails, warm fairy lights, a few small fireworks glowing at the top. No Santa or any other person, no lettering.'),
  G('ladjice', 'Potapljanje ladjic', 'ocean blue',
    'A naval board-game battle at sea: a few small stylised toy-like warships of an original design on a dark blue ocean faintly divided by a glowing grid, a tall white splash where a shell lands, a green radar sweep glowing on the water, a few soft magic sparkles of blue mana rising. No people, no flags, no letters or numbers on the grid.'),
  G('krogla', 'Hrčkova krogla', 'golden yellow',
    'A cute round brown-and-white hamster inside a transparent glass ball, rolling fast along a narrow tiled track that floats in a bright sky among clouds, the track curving ahead toward a glowing golden ring gate (the finish). Light and cheerful, the dark backdrop only at the edges. The hamster is a real hamster, no clothes.'),
  G('rusilec', 'Rušilec', 'hot pink',
    'Four transparent glass balls, each with a cute hamster of a different fur colour inside, crashing into each other on a round floating arena platform above a deep dark chasm; one ball is tipping over the edge, small sparks where they bump. Energetic party chaos seen from slightly above. Hamsters are real hamsters, no clothes.'),
  G('dirka', 'Hrčkova dirka', 'bright cyan',
    'A race of transparent glass balls, each with a cute hamster of a different fur colour running inside, side by side on a wide floating track with low guard rails high above the clouds, leaning into a banked curve; a plain black-and-white chequered finish arch in the distance, motion streaks behind the balls. Fast, sunny and cheerful. Hamsters are real hamsters, no clothes, no lettering on the arch.'),
  G('zaporedje', 'Zaporedje', 'violet',
    'A 2 × 2 grid of rounded-square glowing pads on a dark console, in violet, cyan, magenta and amber; one pad is lit brightly and casts coloured light, the others are dim, faint musical sound-wave rings ripple outward from the lit pad. Clean, minimal, memory-game feeling. Square pads, not a round device.'),
  G('herodle', 'Herodle', 'crimson red',
    'A neutral superhero-mystery motif with no character: a plain crimson cape with no emblem draped over a rooftop ledge at dusk, a plain black domino eye mask lying beside it, a generic city skyline behind under a plain dusk sky with warm comic-book halftone light rays. No person, no costume emblem, no symbol, no bat, no spider, no shield, nothing from Marvel or DC.'),
  G('frnikole', 'Dirka frnikol', 'magenta',
    'Eight colourful glass marbles with swirling coloured cores racing down a long winding glossy track that drops in steep curves, motion streaks behind them, one marble slightly ahead, light glinting through the glass. Fast and fun.'),
  G('skoki', 'Smučarski skoki', 'ice blue',
    'A single small anonymous ski jumper in mid-flight with TWO separate long skis spread in a V shape in front of the body (classic V-style, not a snowboard), seen from the side against a huge sunlit alpine mountain panorama, the long ski-jump landing hill with blue lines below, crisp winter air and long shadows. The jumper wears a plain suit, helmet and goggles covering the face, with no logos, no bib number, no sponsor.'),
  G('ustavi-uro', 'Ustavi uro', 'cyan',
    'A classic silver stopwatch shown large, its single hand frozen exactly at the top; the right half of the watch dissolves into glowing cyan particles as if disappearing, time-counting feeling. The dial has only simple tick marks, no numerals.'),
  G('svetisce', 'Pot v svetišče', 'jungle green and gold',
    'Painted adventure scene (a plain illustration, no title): a narrow jungle path with a rickety rope bridge over a rushing river leads to the dark entrance of an ancient stone temple carved with giant stone masks with glowing eyes, wooden spear traps half-hidden in the foliage, golden light inside the doorway. No people.'),
  G('patrulja', 'Letalska patrulja', 'sky blue',
    'A small silver-and-sky-blue propeller fighter plane of an original fictional design (not a real aircraft model) banking over a turquoise sea with small green tropical islands, a formation of crimson enemy propeller planes approaching in the distance, puffs of cloud, a nostalgic 1980s arcade adventure mood (a plain illustration, no title). No insignia, no numbers, no pilot visible.'),
  G('jamar', 'Jamar', 'warm orange',
    'A big knobbly wooden caveman club leaning against a mossy rock in front of a dark cave entrance, beside it a generous pile of food (a huge roasted drumstick, apples, mushrooms, eggs, a fish, berries), a lush prehistoric forest valley behind and far away the misty silhouette of one enormous dinosaur, warm late-afternoon light. No person, no people.'),
  G('kolo', 'Kamnito kolo', 'stone amber',
    'A chunky stone-age unicycle — one thick round stone wheel with a wooden axle and a leather seat — rolling fast along a dusty prehistoric valley trail with ferns, boulders and a smoking volcano far behind; in the distance a small feathered dinosaur runs away carrying a little stone grill with a wisp of smoke. No rider, no person.'),
  G('arkana', 'Arkana', 'gold',
    'Zlatorog, a slender white Alpine chamois (not a goat, not an ibex: no beard, SHORT golden horns that rise straight and hook backward at the tip; a real chamois, no clothes, no ornaments on its fur), standing on a rocky Julian Alps ridge at dawn; in the lower foreground three small painted fantasy cards float in a fan, face-down, with plain deep-blue backs and a thin golden edge, golden magic sparks drifting from them.'),
  G('motorist', 'Motorist', 'fiery orange',
    'A trial motorcycle with its rider in mid-air, side view, leaping over a stack of wooden crates and logs on a dusty off-road obstacle course, a cloud of dust behind the rear wheel, sunset light. The rider wears a full helmet with a dark visor and plain gear, no logos, no race number.'),
  G('gneca', 'Gneča', 'electric blue',
    'Three-quarter top-down view of a long desert road: a swarm of tiny faceless blue capsule-shaped runners pours through a glowing blue gate, multiplying, and floods toward a red horde of the same tiny figures; at the far end stands a red enemy watchtower. A small cannon at the bottom fires the runners. Toy-like, no faces, no numbers on the gate.'),
  G('kazino', 'Kazino', 'gold and ruby',
    'A shiny retro slot machine with three spinning reels showing cherries, a lemon, a golden bell, a diamond and a star, golden marquee lights around it glowing, a small pile of round colourful plastic play tokens (plain, no currency signs) in front. Playful arcade feel. No sevens, no numbers, no banknotes or coins.'),
  G('minigolf3d', 'Minigolf 3D', 'grass green',
    'A colourful miniature-golf hole like a toy diorama: a little wooden windmill with turning sails, a ramp, a small icy blue patch and a spring bumper along a bright green felt course with wooden borders, a white golf ball rolling toward the cup with a small plain red flag. Sunny and cheerful.'),
  G('alu-obramba', 'Alu obramba', 'silver blue and molten orange',
    'A row of three sturdy friendly cartoon factory machines (a blue extrusion press shooting a square silver aluminium profile, a round icy cooling fan, a stacked sheet-metal block) defending a bright aluminium foundry hall on the left against a few goofy little creatures made of rust flakes and dust waddling in from the right, one wearing a dented steel bucket on its head. Playful, not scary. No people, no plants, no lettering.'),
  G('optikova-hisa', 'Optikova hiša', 'brass and violet',
    'A cosy old optician\'s shop at night seen as a small cutaway diorama: a wooden counter with a lamp, a glass cabinet full of spectacles, a letter chart without readable letters, a wall clock. In front a large brass magnifying glass; through its lens the same room glows in thermal colours and a hidden safe behind the wall panel becomes visible. No people.'),
  G('vrazja-gostilna', 'Vražja gostilna', 'devil red',
    'A cosy dark medieval tavern table lit by candles: a hand-drawn parchment board-game path with round spaces and a tiny wooden plank bridge, colourful beer mugs used as playing pieces, a big old brass key glowing in the middle, two dice mid-roll, and the horned shadow of a friendly cartoon devil innkeeper falling across the table. No text, no numbers on the spaces.'),
];

/** Igre »soon« (neobvezne; riše se jih šele za live). */
const SOON = [
  G('bomba-arena', 'Bomba arena', 'orange',
    'Top-down view of a small square arena of stone blocks and wooden crates, a round black cartoon bomb with a burning fuse in the middle, a cross-shaped burst of flame shooting along the corridors, shattered crates, a couple of glowing power-up orbs. No characters.'),
  G('lane-wars', 'Lane wars skozi dobe', 'teal',
    'A single straight battle lane running from the foreground into the distance, its sides changing through the ages: stone-age huts and a mammoth tusk near the front, a medieval castle tower in the middle, futuristic towers and a starry space sky at the far end. Tiny generic toy units march along it. No faces.'),
  G('aluminijada', 'Aluminijada', 'molten orange',
    'Two small round-bodied cartoon metalworkers in hard hats, one orange helmet and one blue helmet, standing on opposite grassy factory hills with metal beams and a steel bridge between them, a glowing toy-like rocket arcing high between them, a fresh round crater blown into the ground, water below, factory chimneys and saw-tooth roofs in the background at dusk. No logos, no lettering, no worms or animals.'),
  G('pescena-ura', 'Peščena ura', 'sand gold',
    'The interior of an ancient desert fortress slowly filling with golden sand pouring in streams from cracks in the ceiling, stone ledges and a hanging chain to climb, two clay-golem guards standing in the shadows, a large hourglass silhouette in the background light. No hero, no people.'),
  G('kleti', 'Grajske kleti', 'frost blue',
    'A torch-lit castle cellar labyrinth with stone arches, a secret passage in the wall slightly open, an old iron key glowing on the floor, and two small mischievous snowmen with twig arms peeking around a corner. No people.'),
  G('plemena', 'Plemena', 'earth brown',
    'A small prehistoric-to-early-medieval tribal village on a green hill seen from above: wooden huts, a palisade, a campfire, fields and a trade cart on a path, a neighbouring village on another hill across a river at sunset. No visible people.'),
  G('heks-mapa', 'Osvajanje heks mape', 'cyan and magenta',
    'A board-game map made of hexagonal tiles seen at an angle, tiles coloured in two rival glowing colours (cyan and magenta) spreading across plains, forests and mountains, one cyan region encircling a magenta tile, small tokens on the tiles. No letters or numbers.'),
  G('obramba-gradu', 'Obramba gradu', 'royal blue',
    'A small stone castle on a hill at dusk defended by several different defensive towers (archer tower, catapult, magic crystal tower) along a winding dirt path, a wave of tiny generic cartoon monsters approaching on the path, arrows and a glowing magic bolt in the air.'),
  G('kresnik', 'Kresnik', 'sun gold',
    'A glowing orb of warm sunlight floating through a painted Slovenian folk-tale world: a dark forest path with old wooden lanterns, some already lit golden, others dark, the first rays of a rising sun behind distant hills. Folk-art patterns only carved on the wooden lanterns. No people, no dragon.'),
  G('celice', 'Celice arena', 'lime',
    'Microscopic arena: translucent glowing cells of different sizes and colours floating in dark liquid, one big lime-green cell about to engulf smaller ones while another splits into two, tiny food particles drifting. Clean, abstract, bioluminescent. No faces.'),
  G('dirke', 'Avtomobilčki', 'racing red',
    'Tiny remote-control toy cars racing through a cosy living room seen at floor level: across a patterned rug, under a wooden table, one car jumping off a book ramp toward the kitchen counter, a drift trail on the floor. No people, no brand names.'),
  G('risi-ugibaj', 'Riši in ugibaj', 'pink',
    'A smartphone lying on a table with a playful hand-drawn doodle of a cat on its screen, colourful marker strokes and paint splashes bursting out of the screen, a few glowing question-mark-free speech bubbles (empty) floating around. No text, no people.'),
  G('kviz', 'Kviz', 'purple',
    'A TV quiz-show stage: a large glowing screen showing four empty coloured answer panels, spotlights sweeping, confetti in the air, a few smartphones in the foreground glowing as buzzers. No people, no text on the panels.'),
  G('izdajalec', 'Kdo je izdajalec', 'blood red',
    'A party social-deduction scene: a circle of plain playing cards on a dark table, all face-down except one turned over and glowing red, a magnifying glass lying beside them, a single dramatic spotlight from above. No people, no characters.'),
  G('retro-arkada', 'Retro arkada', 'neon magenta',
    'A classic upright arcade cabinet of an original design glowing in a dark room with neon magenta and cyan light, its screen showing an abstract pixel-art pattern of blocks and stars, a joystick and two buttons, a little calendar-like glowing card on top suggesting a daily game. No characters from real games, no text.'),
];

/** Sestavi prompt: motiv + poudarna barva + skupni slog + prepovedi. */
export function promptFor(g) {
  return `Wordless illustration (no title, no game name, no lettering) for the card of the game "${g.name}": ${g.subject} Accent colour: ${g.accent}. ${STYLE} ${AVOID}`;
}

export const GAMES = { live: LIVE, soon: SOON };

export default {
  title: 'Nadzorna plošča — naslovne slike iger',
  imgDir: 'img/',
  exportName: 'HUB_ART',
  manifestNote: 'Naslovne slike iger za kartice nadzorne plošče (ustvari: node tools/art.mjs manifest hub — ne urejaj ročno).',
  sourceHint: 'games/hub/art/art.config.js',
  spec: { w: 768, h: 432, aspect: '16:9', orientation: 'ležeče', maxKB: 90, format: 'webp' },
  style: STYLE,
  avoid: AVOID,
  rules: [
    'Brez besedila, logotipov, okvirja in podpisa (ime in emoji igre nariše kartica). Motiv na sredini z robom — pas se na ozkih karticah obreže.',
    'Vir in licenco orodja vpiši v `CREDITS.md`.',
  ],
  items() {
    return [
      ...LIVE.map(g => ({ id: g.id, name: g.name, group: 'Igre (live)', prompt: promptFor(g), draft: false })),
      ...SOON.map(g => ({ id: g.id, name: g.name, group: 'Kmalu (neobvezno)', prompt: promptFor(g), draft: false })),
    ];
  },
};
