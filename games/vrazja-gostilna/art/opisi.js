/* VRAŽJA GOSTILNA — art/opisi.js: opisi AI slik (tools/art.mjs; potek: CLAUDE.md → »Grafika z AI«).
   Trije seznami: vrazja-gostilna/vrag (izrazi, 1:1, prozorno), /ozadja (16:9), /predmeti (1:1, prozorno). Prikaz in rezerva: art/pictures.js.
   Naslovna slika je v games/hub/art. Plošča, poti, oznake in številke so vedno SVG, zato jih na slikah ne sme biti. */

/** Skupni slog, enak v vsakem promptu. */
export const STYLE = 'Painted gouache illustration with visible soft brushwork and slightly grainy paper, one consistent series: a cosy old wooden tavern at night lit by candles, warm honey and amber light, dark walnut wood, deep brick-red and wine-red accents, aged brass, soft brown shadows, bold readable shapes with a thin dark-brown outline, playful storybook mood, mischievous and never scary.';
export const AVOID = 'No text, no letters, no numbers or digits anywhere, no logo, no watermark, no signature, no frame or border. Not photorealistic, not anime, no horror, no gore, no skulls, no fire around the character.';
const CUTOUT = 'Fully transparent background (alpha channel): no backdrop, no tile, no floor, no cast shadow, no glow that reaches the edges.';

/** Lik je opisan enkrat, da so izrazi res isti vrag. */
export const DEVIL = 'Head-and-shoulders portrait of one and the same character: a plump middle-aged cartoon devil innkeeper with smooth brick-red skin, a round face, two short curved cream-coloured horns, small pointed ears, thick black eyebrows, a black handlebar moustache with curled tips, a small pointed black goatee and a black widow\'s-peak hairline. He wears a dark plum-purple waistcoat over a cream shirt with a small golden-yellow bow tie. Front view, centred, same framing, same size and same clothes in every picture of the set; the head with horns fills about 80 % of the height, shoulders cropped by the bottom edge.';
const V = (id, name, face) => ({ id, name, group: 'Vrag', prompt: `${DEVIL} Expression: ${face} ${STYLE} ${AVOID} ${CUTOUT} Must stay readable at 80 px.`, draft: false });
export const VRAG = [
  V('zvit', 'Zvit', 'sly and scheming: one eyebrow raised, half-closed eyes looking slightly sideways, a crooked closed-mouth smirk.'),
  V('smeh', 'Smeh', 'laughing out loud: eyes squeezed into happy arcs, big open mouth with a row of clean white teeth, cheeks lifted.'),
  V('jeza', 'Jeza', 'comically annoyed: eyebrows pulled down into a V, narrowed eyes, tightly pressed downturned mouth, puffed cheeks.'),
  V('vzklik', 'Vzklik', 'shouting a loud toast: eyes wide open, eyebrows high, mouth open in a big round O.'),
  V('poraz', 'Poraz', 'defeated and sulking: eyebrows tilted up in the middle, droopy eyes looking down, a small wobbly frown, moustache tips and horns hanging slightly, bow tie crooked.'),
];

const O = (id, name, scene) => ({ id, name, group: 'Ozadja', prompt: `${scene} Wide 16:9 composition. ${STYLE} ${AVOID} No people, no characters.`, draft: false });
export const OZADJA = [
  O('miza', 'Gostilniška miza', 'Top-down view straight onto a big old dark walnut tavern table used as a backdrop for a board game: the whole centre is empty, calm, evenly dark wooden planks with a subtle grain and very low contrast; only along the outer edges a few candles, a folded wine-red cloth, breadcrumbs and wet mug rings, all cropped by the edges.'),
  O('klet', 'Klet', 'A vaulted stone tavern cellar seen from above at a slight angle: an open, calm, dark flagstone floor in the middle, big wooden barrels and a few round cheeses along the walls, one hanging lantern. Low contrast in the centre.'),
  O('podelitev', 'Podelitev', 'The heavy wooden front door of the tavern standing wide open to a blue early morning, warm candlelight inside, a ring of old brass keys hanging on the door, a tall stack of dirty mugs and a wash tub at one side. The centre and the lower half are calm and dark so that a list can be shown over them.'),
];

const I = (id, name, what) => ({ id, name, group: 'Predmeti', prompt: `A single object as a game item icon: ${what} Gentle 3/4 view, centred, the object fills about 80 % of the square with a small even margin, clean readable silhouette, bright edges so that it reads on dark brown wood. ${STYLE} ${AVOID} ${CUTOUT} Must stay readable at 40 px.`, draft: false });
/** id = ključ predmeta v engine/items.js */
export const PREDMETI = [
  I('kocka', 'Nabita kocka', 'one ivory-coloured wooden die with round dark pips, slightly tilted as if weighted, a small lead plug visible in one corner.'),
  I('krpa', 'Mokra krpa', 'a soaked crumpled wine-red and cream checked bar cloth dripping a few water drops.'),
  I('menjava', 'Zamenjava vrčkov', 'two wooden beer mugs with brass bands, one with a red handle and one with a teal handle, crossing past each other with two curved brass arrows around them.'),
  I('sod', 'Rezervni sod', 'a small stout wooden barrel with dark iron hoops and a brass tap, lying on its side.'),
  I('zep', 'Žeparska rokavica', 'a worn dark leather glove with the fingertips pinching one shiny gold coin.'),
  I('cesen', 'Česen', 'a plump garlic bulb with a purple tint, tied with a small red string.'),
];
