/* =====================================================================
   ARKANA — prompti za slikovni model (ilustracije kart kot slike).
   promptFor(card) → { id, name, prompt, draft } · PILOT: 6 poskusnih kart (ena na element).
   Prompti so v angleščini (slikovni modeli jo razumejo najbolje); imena in pregovori ostanejo slovenski.
   Karta s ročnim opisom v SUBJECTS ima draft: false; ostale dobijo samodejni osnutek iz podatkov karte
   (rod, element, dodatki, barve, pregovor) — pred risanjem ga preglej in raje dopiši opis v SUBJECTS.
   Seznam slik za tools/art.mjs: art.config.js (node tools/art.mjs prompts arkana …). Brez DOM-a.
   ===================================================================== */

import { SUBJECTS2 } from './prompts2.js';

/** Skupni slog za vse karte (en sam vir: enak v vsakem promptu, sicer slog med kartami leze narazen). */
export const STYLE = [
  'Painted fantasy trading-card illustration, flat gouache look with a limited palette, visible soft brush texture,',
  'bold readable silhouette, gentle warm rim light, Slovenian / Slavic folk-tale atmosphere.',
  'Folk-art ornament appears only where it would really exist: embroidered on clothing or carved on objects a character wears or holds.',
  'Never put ornaments, symbols or decorative patterns in the sky or background, and never on an animal\'s fur, feathers or skin. Animals are drawn as real animals and never wear clothing.',
  'One clear subject, centered and fully inside the frame (no wings, horns or limbs touching or cut by the edge), with generous empty margin on all sides (the image is cropped to a wider or taller window on small cards).',
  'Landscape 4:3 composition. Simple atmospheric background, no clutter.',
].join(' ');

/** Česa ne sme biti. */
export const AVOID = 'No text, no letters, no numbers, no card frame, no border, no logo, no watermark, no signature; not photorealistic, not a 3D render, not anime.';

/** Tehnične zahteve (za človeka in za README). */
export const SPEC = {
  aspect: '4:3 (ležeče)',
  export: '768 × 576 px',
  format: 'WebP (kakovost ~80); PNG/JPG gre, a je večje',
  maxKB: 150,
  name: '<id karte>.webp v games/arkana/art/img/',
};

const ELEMENT = {
  Ogenj: { en: 'fire', scene: 'summer night with bonfires, glowing embers and sparks' },
  Voda: { en: 'water', scene: 'river, lake or marsh with mist, reeds and reflections' },
  Zemlja: { en: 'earth', scene: 'beech forest, mossy rocks, mine tunnels or mountain stone' },
  Zrak: { en: 'air', scene: 'windswept karst plateau or high sky with the bora wind and fast clouds' },
  Svetloba: { en: 'light', scene: 'Julian Alps at dawn, golden morning light, alpine flowers' },
  Senca: { en: 'shadow', scene: 'moonlit night, fog and dark forest' },
};

const ROD = {
  Duh: 'spirit', Zver: 'beast', 'Škrat': 'gnome', Junak: 'hero', Vila: 'fairy (vila)', Ptica: 'bird',
  Zmaj: 'dragon', Vodni: 'water creature', Velikan: 'giant', 'Mrčes': 'insect', Coprnica: 'witch', Rastje: 'living plant',
};

const EXTRA = {
  plamen: 'flames', rep: 'long tail', kapa: 'pointed cap', rogovi: 'horns', zvonec: 'large cowbells', krila: 'wings',
  greben: 'big comb', krona: 'crown', sulica: 'spear', 'soncni-sij': 'sun halo', klesce: 'big claws', plavuti: 'fins',
  kristali: 'ice crystals', proga: 'striped face', kramp: 'pickaxe', luc: 'small lantern', brada: 'long beard',
  kamni: 'stone body', drevo: 'uprooted tree', smreke: 'spruces growing on the shoulders', mec: 'sword', prstan: 'stolen ring',
  griva: 'flowing mane', tancica: 'veil', scit: 'shield', nit: 'thread of fate', 'zlati-rogovi': 'golden horns',
  zvezda: 'morning star', ovratnica: 'spiked collar',
};

const OBJ = {
  kres: 'a tall bonfire', plamen: 'a burst of flame', zvonec: 'kurent cowbells', val: 'a great wave', megla: 'drifting fog',
  skala: 'a falling rockslide', skrinja: 'a buried treasure chest', kamen: 'a solid boulder', vrtinec: 'a whirlwind',
  pero: 'a feather in the wind', krilo: 'a single great wing', vrc: 'a clay jug of spring water', roza: 'a mountain flower',
  scit: 'a glowing shield', svitek: 'an old scroll', sveca: 'a black candle', oko: 'an evil eye', rog: 'a golden horn',
  napoj: 'a potion bottle with herbs', razpoka: 'a cracking ground', 'zid-ognja': 'a wall of fire', slama: 'a straw bale catching a spark',
  'vrtinec-vode': 'a river whirlpool', jama: 'a cave entrance', zid: 'a stone wall', sonce: 'a blinding sun', zanka: 'a noose of shadow',
  mreza: 'a spider web', ogledalo: 'an ornate mirror', verige: 'heavy chains', sod: 'an empty wooden barrel',
};

/** Ročni opisi (najboljši rezultat). Ključ = id karte. */
export const SUBJECTS = {
  'kresna-noc': 'Midsummer night (kres): a tall bonfire on a hilltop, sparks spiralling into a starry sky, other small bonfires glowing on distant hills, a ring of wildflower wreaths on the grass around the fire. No people in focus.',
  'povodni-moz': 'Povodni mož, the Slovenian water man, rising waist-deep from a dark river: tall, blue-green skin, long dripping beard of river weed, fins on the forearms, a crown of shells and river pebbles, pale cyan glowing eyes, a swirling current around him, one hand reaching out invitingly. Regal and menacing.',
  perkmandeljc: 'Perkmandeljc, the mine gnome of Idrija: a small old miner with a long white beard, red pointed cap and leather miner\'s apron, holding a little oil lamp, standing in a timber-propped mine tunnel with red cinnabar veins in the rock; a piece of bread left on a rock ledge as an offering.',
  'orel-s-triglava': 'A golden eagle seen from the side, gliding with wings fully spread across the frame, close to the viewer. Behind it, clearly recognisable, Mount Triglav in the Julian Alps: one massive grey limestone mountain with a broad, slightly rounded summit flanked by two lower shoulders (three "heads"), a huge steep rock wall on its north face and patches of snow in the gullies. Far below, three green glacial valleys meet in light haze. Clear open sky with a few wind-torn clouds; the sky is empty of any symbols, ornaments or decorations.',
  zlatorog: 'Zlatorog, a white Alpine chamois (Rupicapra rupicapra), NOT a goat: slender, sure-footed body, short smooth white coat without a beard or long fur, a slim neck and a small head with a dark facial stripe softened to pale grey; two short horns that rise straight up and hook sharply backwards at the tips, made of shining gold. He stands on a narrow limestone ledge below Triglav at dawn, looking out over the valley; small pink Triglav roses (alpine cinquefoil) grow from cracks in the rock where drops of his blood once fell; a soft golden glow comes from the horns only.',
  mora: 'Mora, the nightmare spirit: a gaunt shadowy woman in a long dark veil with glowing magenta eyes, crouching over a sleeping person in a dim old farmhouse bedroom; moonlight through a small window; wisps of dreams drawn out like smoke toward her.',
  'kurentov-plesalec': 'A Kurent (kurent / korant) carnival dancer from Ptuj in mid-leap: a huge shaggy sheepskin costume covering the whole body, a leather mask with a long red tongue, big round eyes and a long nose, two curved horns decorated with colourful paper ribbons on top, five large iron cowbells hanging from a chain around the waist, red-and-green striped stockings, holding a wooden club with a hedgehog skin. Warm bonfire glow and flying sparks around him.',
  'kresnik': 'Kresnik, son of the sun, the Slovenian solar hero: a young radiant warrior in a white linen tunic with red embroidered hem, a golden sun-ray crown, a large golden sun disk glowing behind his head and shoulders, holding a long spear tipped with a flame, standing victorious on a hilltop at the moment of sunrise, the night retreating behind him.',
  'lintvern': 'Lintvern, a heavy marsh dragon of Slovenian legend: a long serpentine reptile body with two strong front legs and broad leathery wings, scaly olive and ember-red hide, smoke curling from the nostrils, crawling out of a steaming swamp at dusk among reeds and dead willows.',
  'zmaj-smarne-gore': 'The dragon of Šmarna gora: a huge red-gold dragon curled asleep around the summit of a rounded forested hill with a small white church with a bell tower on top, wisps of warm smoke rising from its nostrils, wings folded, long tail wrapped around the hill, the Ljubljana basin below in evening haze.',
  'zeleni-lovec': 'Zeleni lovec, the green hunter from the Zlatorog legend: a young alpine hunter in a green loden jacket and grey felt hat with a feather, leather knee breeches, an old long hunting rifle in his hands, a coil of rope on his shoulder, standing on a narrow rocky ledge in the Julian Alps, looking up toward a cliff, a red glow of Triglav roses spilling down the rocks. No horns.',
  'bistriski-povodnjak': 'A povodnjak from the Bistrica river: a slimy green river creature with webbed hands, fins along the arms and back, a wide frog-like grin and glowing eyes, half-submerged in fast mountain stream water among rounded boulders, foam and spray around him.',
  'duh-jezera': 'The spirit of the intermittent Cerknica lake: a translucent pale-blue woman made of mist and water, her lower body dissolving into a shallow lake that drains into sinkholes in the meadow, reeds and karst limestone around, half of the scene water and half green meadow.',
  'kacja-kraljica': 'The Snake Queen of Slovenian legend: a large white snake with a small golden crown on its head, coiled on a mossy stone beside a forest spring, gleaming scales, wise golden eyes; other small grass snakes bowing around her in the reeds.',
  'ledeni-velikan': 'An ice giant: a huge humanoid of blue-white glacial ice with frost beard and icicles on the shoulders, stepping into a mountain stream that freezes solid around his foot, snowy riverbank, cold blue mist.',
  'barjanski-zmaj': 'The Ljubljana marsh dragon: a great green-scaled dragon with broad wings and a long finned tail rising from the misty Ljubljana marshes, a small ancient Greek ship (the Argonauts) with a striped sail and oars in the reeds in front of it, dawn fog over the water.',
  'kolisce': 'Prehistoric pile dwellings (kolišče) on the Ljubljana marsh: a few thatched wooden huts on tall wooden stilts above shallow misty water, a narrow plank walkway to the shore pulled up, a dugout canoe tied below, reeds and morning fog. No people in focus.',
  'peter-klepec': 'Peter Klepec, the strong shepherd boy of Slovenian folk tale: a barefoot young shepherd in a simple linen shirt and trousers, effortlessly lifting a whole uprooted oak tree with its roots over his head, a small flock of sheep and a surprised group of Ottoman soldiers in the distance, green hilly landscape.',
  'speci-kralj': 'King Matjaž sleeping under the mountain: an old king with a golden crown and a very long white beard wrapped around a stone table, sleeping seated with his head on his arms in a vast cave hall, a sword on the table, sleeping armoured soldiers faintly visible in the shadows, a beam of light from a crack in the rock.',
  'gorski-velikan': 'A mountain giant: a colossal figure of grey limestone rock sitting among mountain peaks, with small spruce trees growing on his shoulders and moss on his arms, eyes like two small glowing caves, clouds around his head.',
  'vila-z-nanosa': 'A vila (fairy) of Nanos: a slender woman in a long flowing white linen dress, long hair blowing in the bora wind, no wings, standing on the edge of the Nanos plateau cliff, whispering into the wind, fast clouds and the Vipava valley far below.',
  'veternica': 'Veternica, the whirlwind spirit: a young woman with wild long hair spinning inside a column of wind, dry leaves, straw and a small hat whirling around her, no wings, above a karst meadow with dry-stone walls.',
  'duh-burje': 'The spirit of the bora wind: a fierce bearded old face and arms formed of white clouds and streaks of wind, blowing hard from a karst ridge, roof tiles and a shutter flying away from a stone karst house below.',
  'vedomec': 'Vedomec, a Slovenian shapeshifter whose soul leaves his sleeping body: a sleeping man in a white shirt on a wooden bed by an open window, and his glowing pale soul, in the shape of a translucent figure with a long scarf, flying out of the window into a windy night sky.',
  'zlati-ptic': 'The golden bird of Slovenian folk tale: a radiant bird with long golden tail feathers and a small golden crown, singing on a branch of an old linden tree, soft light glowing from its feathers, windswept sky.',
  'vetrni-zmaj': 'The wind dragon of Nanos: a long slender pale-grey dragon with huge feathered wings and horns, flying through fast clouds above the Nanos plateau, a farmhouse below where white tablecloths fly off the tables in the gust.',
  'predjamski-grad': 'Predjama Castle: a white stone castle built into the mouth of a huge cave halfway up a sheer cliff face, a dark cave opening above it, a small basket of red cherries on a ledge in the foreground, karst forest below.',
  'danica': 'Danica, the morning star: a young woman in a pale blue dress with a single bright star shining above her head, no wings, standing on a mountain ridge in the last darkness before dawn, the first light on the horizon.',
  'bela-zena': 'Bela žena, the white lady: a tall calm woman in a long white veil and white dress, a soft glow around her, standing protectively at the edge of a mountain village at dawn, alpine flowers at her feet.',
  'rojenice': 'The Rojenice (fates of Slovenian folklore): three women in long white embroidered linen dresses standing around a wooden cradle, one spinning a glowing golden thread, one measuring it, one holding small scissors, soft dawn light through a farmhouse window. No wings.',
  'zarja': 'Zarja, daughter of the sun: a young woman with long golden-red hair and a golden crown of sun rays, opening her eyes as dawn breaks behind her over the Julian Alps, rose and gold sky, alpine flowers.',
  'vitez-svetle-sulice': 'A knight of the bright spear: a young knight in simple silver armour with a round shield, holding a spear whose tip glows with pink-gold dawn light, standing on an alpine meadow at sunrise.',
  'beli-konj': 'A white horse with a long flowing mane galloping across an alpine meadow at dawn, golden morning light on its coat, mountains behind.',
  'pesoglavec': 'Pesoglavec, the dog-headed giant of Slovenian folklore: a towering giant far taller than the spruce trees around his knees, with the clear head of a big hound (long muzzle, floppy ears, bared fangs) on a huge human body, an iron spiked collar, rough leather and furs, a heavy wooden club, standing at the very edge of the world where the land ends in a cliff above an endless starry void, barking up at the stars. Clearly NOT a werewolf.',
  'hudi-duh-ursljegore': 'The evil spirit of Uršlja gora: a dark horned shadow figure with glowing red eyes rising from thick fog on a mountain slope, a small white pilgrimage church on the distant summit above the fog.',
  'trot': 'Trot, the dragon of darkness: a huge black dragon with star-speckled wings and long horns, swallowing a glowing star in the night sky above dark forested hills, a thin crescent moon.',
  'morana': 'Morana, lady of winter and death: a tall pale woman in a long dark-blue robe and a crown of ice crystals, holding a bare twig, her breath freezing spring blossoms into ice around her, a dark misty forest.',
  'ledeni-dih': 'An icy breath of winter: a stream of frosty white mist flowing across a dark moonlit forest clearing, freezing early spring flowers into ice crystals as it passes. No figure.',
  'volkodlak': 'Volkodlak, the Slovenian werewolf: a large grey wolf-man half transformed, ragged shirt, standing on its hind legs under a full moon at the edge of a dark forest.',
  'grobni-duh': 'A grave spirit: a pale translucent hooded figure with glowing eyes hovering among old tilted wooden crosses in a misty village cemetery at night.',
  'nocni-skrat': 'A night gnome: a small mischievous gnome in a dark blue pointed cap carrying away a pair of old leather shoes under his arm, tiptoeing through a moonlit farmyard.',
  'crni-macek': 'A black cat with glowing yellow eyes sitting on a moonlit wooden fence post, long tail curled, fog and dark forest behind.',
  'nocna-vesca': 'A large night moth with dusky purple wings flying toward a faint glowing light in a dark foggy forest.',
  'kamniti-moz': 'A stone man: a tall cairn of stacked grey stones shaped like a person standing on a mountain ridge, moss and lichen on the stones, a hiking path winding past it.',
  'medved-s-sneznika': 'A huge brown bear rising from its den in a snowy beech and fir forest on Snežnik, breath steaming, forest silent around it.',
  'jazbec-varuh': 'A badger guarding the entrance of its burrow among beech roots and mossy rocks, alert and determined.',
  'rudarski-skrat': 'A mine gnome with a long beard, red pointed cap and small pickaxe knocking on a rock wall in a timber-propped mine tunnel, a faint ore vein glowing.',
  'skrat-z-lucko': 'A small forest gnome holding up a little glowing lantern among mossy rocks and beech roots at dusk, lighting a hidden snare on the ground.',
  'plamenski-skrat': 'A small fire gnome with a pointed red cap whose tip burns like a candle flame, mischievous grin, sitting on a glowing log at a bonfire at night.',
  'kresna-vila': 'A kresna vila (midsummer fairy): a young woman in a white linen dress with a wreath of flowers in her hair, dancing barefoot around a midsummer bonfire, glowing sparks around her, no wings.',
  'vodna-vila': 'A water vila: a young woman in a white dress with long wet hair sitting on a stone by a mountain stream, laughing, her reflection in the water, no wings.',
  'vidra-s-krke': 'An otter swimming below small travertine waterfalls of the Krka river, playful, green water and mossy cascades.',
  'rakec-iz-potoka': 'A small European freshwater crayfish (brown-olive, NOT a red lobster), big claws raised defiantly, on a pebble in a clear shallow mountain stream. A real animal with no clothing.',
  'ognjeni-petelin': 'A rooster with red and gold flame-like feathers and a big comb, crowing on a wooden fence at dawn, the first red glow of sunrise behind him.',
  'protiveter': 'A strong headwind turning a volley of arrows back in mid-air above a windswept karst plateau: the arrows bend around in a visible spiral of wind and fly back the way they came. No people.',
  'vetrna-past': 'A straw training dummy standing alone on a windy karst plateau, arrows and a thrown spear flying harmlessly past it, deflected by visible curling gusts of wind. No people.',
  'poplava': 'A river bursting its banks in a green valley: brown flood water rushing over a meadow, around tall poplars and a wooden hay rack (kozolec), uprooted big trees carried away first. No people.',
  'svetli-scit': 'A round wooden shield with an iron rim, softly glowing with pink-gold dawn light, leaning against a rock on an alpine meadow covered in dew. No people.',
  'scit-svetlobe': 'A dome of warm golden light enclosing a small alpine shepherd\'s hut at dawn, dark shadowy arrows shattering into sparks against the dome. No people.',
  'vstajenje-iz-megle': 'Pale translucent silhouettes of fallen warriors slowly rising out of thick fog in a moonlit forest clearing, their shapes half made of mist.',
  'plima': 'A great sea wave rising high on the Adriatic coast near Piran, about to crash over a stone pier, spray in the air, dramatic sky. No people.',
  'triglavska-roza': 'Triglavska roža (Potentilla nitida), the Triglav rose: a low cushion of small silvery-green leaves with delicate pale pink five-petalled flowers, growing out of a narrow crack in a grey limestone rock high in the Julian Alps, a single drop of water glistening on the rock above it. Small real alpine flower, NOT a lily or edelweiss.',
  'senca-zanka': 'A snare of living shadow: dark smoky tendrils rising from the ground of a moonlit forest path and tightening in a loop around a dropped knight\'s sword, the larger the shadow the tighter the loop. No rope, no noose, no gallows, no people.',
};

Object.assign(SUBJECTS, SUBJECTS2);

/** Poskusne karte: ena na element, različne redkosti, en urok. */
export const PILOT = ['kresna-noc', 'povodni-moz', 'perkmandeljc', 'orel-s-triglava', 'zlatorog', 'mora'];

function autoSubject(card) {
  const el = ELEMENT[card.element];
  if (card.type === 'bitje') {
    const extras = (card.art?.x || []).map(x => EXTRA[x]).filter(Boolean);
    return `"${card.name}" from Slovenian folklore: a ${el ? el.en + ' ' : ''}${ROD[card.rod] || 'creature'}${extras.length ? ' with ' + extras.join(', ') : ''}. Mood from its card saying (Slovenian): "${card.flavor}".`;
  }
  const obj = OBJ[card.art?.obj] || 'a magical object';
  const kind = card.type === 'urok' ? 'spell' : 'trap';
  return `A ${kind} card "${card.name}": ${obj} as the central motif${el ? `, ${el.en} magic` : ''}. No people or characters: the object or phenomenon itself is the subject. Mood from its card saying (Slovenian): "${card.flavor}".`;
}

/** Prompt za eno karto. */
export function promptFor(card) {
  const el = ELEMENT[card.element];
  const manual = SUBJECTS[card.id];
  const palette = card.art?.c ? ` Palette hint: main colour ${card.art.c}, accent ${card.art.a || card.art.c}.` : '';
  const scene = el ? ` Setting: ${el.scene}.` : ' Setting: neutral misty twilight.';
  const rare = card.rarity === 'ultra' || card.rarity === 'super' ? ' Epic, legendary presence.' : '';
  return {
    id: card.id, name: card.name, rarity: card.rarity, element: card.element || '—', draft: !manual,
    prompt: `${manual || autoSubject(card)}${scene}${palette}${rare} ${STYLE} ${AVOID}`,
  };
}
