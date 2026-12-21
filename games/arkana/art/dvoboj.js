/* =====================================================================
   ARKANA — slike dvoboja za tools/art.mjs: portreti botov v treningu, ozadja mize, ikone, sliki konca.
   Trije seznami (različno razmerje):
     node tools/art.mjs status|next|prompts|run|review arkana/boti     (1:1, portreti nasprotnikov v treningu)
     node tools/art.mjs status|next|prompts|run|review arkana/mize     (16:9, ozadja mize po elementu + zmaga/poraz)
     node tools/art.mjs status|next|prompts|run|review arkana/ikone    (1:1, prozorno: Pozaba, deck, faze poteze)
   Id portreta = id prednastavljenega decka (decks/), id mize = element, id ikone = ključ v ui/board.js.
   Brez slike ostane rezerva (emoji, vijolična miza, znaki 🜂 🂠) — slike so le nadgradnja.
   ===================================================================== */
import { STYLE_BASE, PORTRAIT_STYLE, AVOID } from './kampanja.js';

export { PORTRAIT_STYLE, AVOID };

/** Nasprotniki v treningu: ime bota in opis portreta (id = prednastavljeni deck). */
export const BOTS = [
  { id: 'kresni-ogenj', name: 'Kurent', element: 'Ogenj', desc: 'A Kurent from Slovenian carnival folklore: a shaggy sheepskin costume, a tall horned mask with a long red tongue and big round eyes, cowbells on a belt, glowing embers drifting around, a fiery orange night.' },
  { id: 'globine-ljubljanice', name: 'Povodni mož', element: 'Voda', desc: 'Povodni mož, the water man of the Ljubljanica river: an old man with green-blue skin, a long beard of wet water-weed, a crown of reeds, water dripping from his hair, a calm but dangerous smile, dark green river water behind him.' },
  { id: 'pohorski-skrati', name: 'Perkmandeljc', element: 'Zemlja', desc: 'Perkmandeljc, a mischievous mine gnome from Slovenian legends: a small bearded man with a red pointed hood, a miner\'s lamp and a tiny pickaxe on his shoulder, clever squinting eyes, a warm-lit mine tunnel with rough stone behind.' },
  { id: 'vetrovi-nanosa', name: 'Vila z Nanosa', element: 'Zrak', desc: 'A mountain vila (fairy) of Nanos: a young woman with long pale hair blowing in a strong wind, a simple white linen dress with small embroidery at the collar, serene light-blue eyes, windswept clouds over a karst ridge behind her.' },
  { id: 'straza-svita', name: 'Rojenica', element: 'Svetloba', desc: 'A Rojenica, one of the fate-spinning women of Slovenian folklore: a kind old woman with a white headscarf, holding a glowing golden thread, soft dawn light on her face, wise gentle expression, a pale golden sunrise behind her.' },
  { id: 'nocna-mora', name: 'Mora', element: 'Senca', desc: 'Mora, the nightmare spirit: a gaunt pale woman with long black tangled hair and dark hollow eyes, a thin unsettling smile, wisps of dark mist around her shoulders, a deep violet moonlit night behind her (eerie, not gory).' },
  { id: 'coprniski-zbor', name: 'Coprnica', element: 'Senca', desc: 'A coprnica (folk witch) from Slovenian tales: a sly middle-aged woman with a dark embroidered headscarf, a crooked grin, holding a small glowing herb bundle, a crescent moon and a broom shadow behind her, purple and green night tones.' },
  { id: 'zivo-barje', name: 'Barjanka', element: 'Zemlja', desc: 'Barjanka, a spirit of the Ljubljana Marsh: a woman whose hair is made of reeds and cattails, skin with a faint moss-green tint, small will-o\'-the-wisp lights floating around her, misty marshland at dusk behind her.' },
];
export const BOT_NAME = Object.fromEntries(BOTS.map(b => [b.id, b.name]));

export const TABLE_STYLE = STYLE_BASE + ' ' + [
  'Wide 16:9 background for the playing table of a card game, with no characters, no people, no creatures and no animals.',
  'Cards are laid over the whole middle of the picture, so the centre is calm, dark and low-contrast (almost like a soft mat or ground texture seen from slightly above),',
  'with gentle atmospheric details only toward the edges and corners. Evenly lit, no single bright focal point, overall dark enough that white text on top stays readable.',
].join(' ');

/** Ozadja mize: element → opis. */
export const TABLES = [
  { id: 'Ogenj', name: 'Miza ognja', desc: 'A dark scorched clearing at night during a midsummer bonfire festival: glowing embers and faint orange smoke along the edges, charred earth with warm cracks in the middle.' },
  { id: 'Voda', name: 'Miza vode', desc: 'The calm dark surface of a deep river or lake seen from above at night: soft ripples, a few water lilies and reeds only at the edges, deep blue-green tones.' },
  { id: 'Zemlja', name: 'Miza zemlje', desc: 'A mossy forest floor in an old Pohorje forest: dark soil, roots and stones at the edges, ferns and mushrooms in the corners, deep brown and green tones.' },
  { id: 'Zrak', name: 'Miza zraka', desc: 'A high windy karst ridge above the clouds at dusk: pale grey limestone and thin grass at the edges, drifting cloud wisps, cool light-blue and grey tones.' },
  { id: 'Svetloba', name: 'Miza svetlobe', desc: 'A quiet alpine meadow at dawn: soft golden light, dew on the grass at the edges, a few white flowers in the corners, warm cream and gold tones, still darkened in the centre.' },
  { id: 'Senca', name: 'Miza sence', desc: 'A misty night clearing under a crescent moon: dark violet fog, bare tree silhouettes only along the edges, faint will-o\'-the-wisp lights in the corners, deep purple and black tones.' },
];
export const ENDINGS = [
  { id: 'zmaga', name: 'Zmaga', desc: 'A triumphant scene: a glowing golden laurel wreath and scattered trading cards floating upward in warm golden light over a festive night sky with fireworks-like sparks, a sense of celebration. The centre third is a bit calmer for a big title.' },
  { id: 'poraz', name: 'Poraz', desc: 'A melancholic scene: a dying campfire with grey smoke under a dark blue night, a few trading cards lying face down in the ashes, a lonely crescent moon. Quiet and sad but not grim; the centre third is a bit calmer for a title.' },
];

export const ICON_STYLE = [
  'Game UI icon in the same painted gouache fantasy style as Slovenian folk-tale trading cards: one simple, bold object with a thick dark outline,',
  'warm rim light, limited palette, clearly readable even at 24 px. Centred with a small margin, on a TRANSPARENT background (keep the alpha channel), no shadow box, no circle badge behind it.',
].join(' ');
/** Ikone na mizi (Pozaba, deck, faze poteze). */
export const ICONS = [
  { id: 'pozaba', name: 'Pozaba', desc: 'A small dark stone cairn / grave mound with a wisp of pale violet mist rising from it (the discard pile, called Oblivion).' },
  { id: 'deck', name: 'Deck', desc: 'A neat stack of face-down trading cards with violet backs and a golden moon knot symbol on top.' },
  { id: 'zora', name: 'Zora', desc: 'A sun rising over a green hill with a few golden rays (the dawn phase: draw a card).' },
  { id: 'glavna', name: 'Glavna faza', desc: 'An open hand holding a single glowing trading card (the main phase: summon and cast).' },
  { id: 'boj', name: 'Boj', desc: 'Two crossed swords with a small spark where they meet (the battle phase).' },
  { id: 'mrak', name: 'Mrak', desc: 'A crescent moon with two small stars over a dark blue hill (the dusk phase: end of turn).' },
];

export const botPrompt = b => `Wordless illustration (no title, no name, no lettering): ${b.desc} ${PORTRAIT_STYLE} ${AVOID}`;
export const tablePrompt = t => `Wordless illustration (no title, no lettering, no cards drawn): ${t.desc} ${TABLE_STYLE} ${AVOID}`;
export const endingPrompt = t => `Wordless illustration (no title, no lettering, no words like WIN or VICTORY): ${t.desc} ${STYLE_BASE} Wide 16:9 composition, no characters. ${AVOID}`;
export const iconPrompt = i => `Wordless icon (no lettering): ${i.desc} ${ICON_STYLE} ${AVOID}`;
