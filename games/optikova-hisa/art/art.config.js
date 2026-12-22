/* OPTIKOVA HIŠA — art.config.js: slike okrog sobe (poglavja in okno konca) za tools/art.mjs. ⚠️ Opisi zadnjih treh povedo, kako se igra konča.
   Imena datotek konca ne povedo ničesar; katera slika je čigava, ve art/pictures.js. */
const STYLE = 'Painted gouache illustration with visible soft brushwork and slightly grainy paper, one consistent series: a warm brass-coloured evening in an old optician\'s house around 1974, honey and amber lamplight, dark walnut wood, aged brass, deep brown shadows, a few cool blue-violet accents, gentle glow, soft edges, cosy and slightly mysterious, never scary. Wide 16:9 composition, one clear focal point near the centre, calm dark edges, readable when shown 340 px wide.';
const AVOID = 'No text, no letters, no numbers or digits anywhere, no logo, no watermark, no signature, no frame or border. No recognisable faces; if a person is described, show them only from behind or as a soft silhouette. Not photorealistic, not anime, no horror.';
const P = (id, name, group, subject) => ({ id, name, group, prompt: `${subject} ${STYLE} ${AVOID}` });

export const ITEMS = [
  P('poglavje-1', '1. poglavje', 'Poglavja', 'A narrow old two-storey optician\'s house on a cobbled street at dusk, seen from the front and slightly below: a warm lit shop window with a few pairs of spectacles on small stands, a wooden front door, a big pair of brass spectacles hanging above the entrance as a shop sign, one round attic window faintly glowing under the roof. Nobody on the street.'),
  P('poglavje-2', '2. poglavje', 'Poglavja', 'A vaulted brick cellar under an old house, seen from the foot of a small wooden dumbwaiter lift: a low arched corridor with copper pipes along the ceiling, wooden barrels and shelves in the shadow, a faint red light spilling out from under a closed door at the far end, one hanging lamp. Nobody there.'),
  P('poglavje-3', '3. poglavje', 'Poglavja', 'The same kind of optician\'s shop interior when it was brand new, in golden late-afternoon light: fresh honey-coloured wood panelling, a clean counter with a round red lens standing on a small brass stand, tall cabinet with many small drawers, a brass bell above the open door, dust sparkling in the sun beam, a thin hourglass on the counter. Nobody there.'),
  P('zadnja-1', 'Zadnja slika 1', 'Zadnje slike', 'A bright quiet morning in an old optician\'s shop: the front door stands wide open and clear daylight floods the wooden floor, blue sky and green trees outside, the counter is empty except for an open ledger with blank pages and three pairs of spectacles, an empty small brass stand without a lens. Peaceful, relieved mood, fresh morning palette inside the warm wood.'),
  P('zadnja-2', 'Zadnja slika 2', 'Zadnje slike', 'Evening outside an old optician\'s shop: seen through the shop window, a single round red lens glows on a small brass stand on the counter; next to the window a wooden door is slightly ajar with warm light behind it, and its brass handle glows faintly as if still warm from a hand. The soft silhouette of a visitor in a grey coat, seen from behind, approaches along the brick wall. Quiet, circular, wistful mood.'),
  P('zadnja-3', 'Zadnja slika 3', 'Zadnje slike', 'Seen from inside a dim warm room: a pale green wooden door that was hidden behind an empty wooden frame now stands open onto a sunlit small-town street in the early morning, pastel houses, golden light pouring in. Two figures seen from behind, an old man with white hair in a beige coat and a younger person in a blue-grey coat, walk side by side away from the house, two trails of softly glowing footprints behind them. Hopeful mood.'),
];
export default {
  title: 'Optikova hiša — slike poglavij in konca',
  imgDir: 'img/', exportName: 'HOUSE_ART',
  manifestNote: 'Slike poglavij in konca (ustvari: node tools/art.mjs manifest optikova-hisa — ne urejaj ročno).',
  sourceHint: 'games/optikova-hisa/art/art.config.js',
  spec: { w: 960, h: 540, aspect: '16:9', orientation: 'ležeče', maxKB: 130, format: 'webp' },
  style: STYLE, avoid: AVOID,
  rules: ['Vir in licenco orodja vpiši v `CREDITS.md`.'],
  items: () => ITEMS,
};
