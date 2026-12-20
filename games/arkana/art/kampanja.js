/* =====================================================================
   ARKANA — slike kampanje »Dežela arkan« za tools/art.mjs: portreti nasprotnikov in šefov, ozadja pokrajin.
   Dva seznama (različno razmerje): art/portreti/art.config.js (1:1) in art/pokrajine/art.config.js (4:3).
     node tools/art.mjs status|next|prompts|run|review arkana/portreti …
     node tools/art.mjs status|next|prompts|run|review arkana/pokrajine …
   Pregled v mreži: games/arkana/art/kampanja.html.

   Id portreta = id vozlišča dvoboja iz campaign/data.js (pohorje-1 … morin-sef); izziv uporabi portret
   istoimenskega nasprotnika (portraitId). Id ozadja = id pokrajine (pohorje, barje, kras, triglav, morin).
   Opisi so ročni (po osebnosti, dialogih in pokrajini iz data.js), v angleščini; skupni slog je isti kot
   pri ilustracijah kart (gouache, slovensko izročilo). Vsi liki so iz ljudskega izročila ali izmišljeni.
   ===================================================================== */
import { NODES, REGIONS } from '../campaign/data.js';

/** Slog ilustracij kart (art/prompts.js), brez navodila za kompozicijo. */
export const STYLE_BASE = [
  'Painted fantasy trading-card illustration, flat gouache look with a limited palette, visible soft brush texture,',
  'bold readable silhouette, gentle warm rim light, Slovenian / Slavic folk-tale atmosphere.',
  'Folk-art ornament appears only where it would really exist: embroidered on clothing or carved on objects a character wears or holds.',
  'Never put ornaments, symbols or decorative patterns in the sky or background, and never on an animal\'s fur, feathers or skin. Animals are drawn as real animals and never wear clothing.',
].join(' ');

export const PORTRAIT_STYLE = STYLE_BASE + ' ' + [
  'Character portrait, head and shoulders (bust), the face looking toward the viewer, a clear expression that matches the personality.',
  'Square 1:1 composition; the head sits in the centre with a generous margin, because the portrait is cropped to a CIRCLE as small as 44 px:',
  'nothing important in the corners, nothing touching the edge. Only this one character, no other people or creatures unless described.',
  'Simple soft background with a hint of the place, darker toward the edges.',
].join(' ');

export const LANDSCAPE_STYLE = STYLE_BASE + ' ' + [
  'Wide atmospheric landscape with no characters, no people, no creatures and no animals.',
  'Landscape 4:3 composition used as the background of one region of a game map: game markers and paths are drawn on top of it,',
  'so the image is calm and fairly dark with mid-to-low contrast, details spread evenly across the whole picture, no single bright focal point in the centre,',
  'and the left and right edges may be cropped (keep the important landmarks in the middle 80 %). The top 10 % stays calm for a title.',
].join(' ');

export const AVOID = 'No text, no letters, no numbers, no card frame, no border, no logo, no watermark, no signature; not photorealistic, not a 3D render, not anime, no gore.';

/** Ročni opisi portretov (id vozlišča → opis). */
export const PORTRAITS = {
  /* 1. Pohorski gozd */
  'pohorje-1': 'Škrat Pikec, the youngest gnome of the Pohorje forest: a small cheerful gnome boy with a round rosy face, a tiny brown beard just starting, a tall pointed earth-brown felt cap, a little brass lantern with a warm yellow flame held up beside his face, a mischievous friendly grin as if he is about to tell you a riddle and its answer. Dark spruce trunks and moss behind him.',
  'pohorje-2': 'Medvedka Mrmra, a big brown bear (a real brown bear, no clothes), a she-bear peeking out from a thicket of raspberry bushes with ripe red raspberries, grumpy grumbling expression with a frown, mouth closed or only slightly open as if murmuring "mrrr" (no bared teeth), small round ears, a clean muzzle with no red stains, one ripe raspberry held delicately between her lips. Forest clearing behind.',
  'pohorje-3': 'Smolar Jaka, a patient middle-aged resin-maker from Pohorje: a calm bearded man with a thick brown beard and kind slow eyes, a worn green woollen hat, a rough linen shirt and a leather apron sticky with amber resin, holding a wooden stick dripping golden resin, a small iron pot steaming beside him, tall spruce trees with resin running down the bark behind.',
  'pohorje-4': 'Vila Pohorka, a fairy of the Lovrenc lakes under Črni vrh: a graceful young woman with long pale-green hair braided with tiny white flowers, delicate translucent dragonfly-like wings behind her shoulders, a sly charming smile and a half-wink, a soft pale-yellow glow of a small star of light in her hand, mist drifting over a dark mountain bog lake behind her.',
  'pohorje-sef': 'Škratji kralj, the gnome king and lord of Pohorje: an old proud gnome with a long braided white beard reaching his chest, a heavy golden crown set with rough green and red gems, a deep red velvet cloak with simple embroidered hem, a brass mining lantern hanging from his staff, a stern commanding frown. Behind him the dark mouth of a gnome mine tunnel with a few glints of gold.',
  /* 2. Ljubljansko barje */
  'barje-1': 'Koliščar Bor, a prehistoric pile-dweller of the Ljubljana marsh (Copper Age): a calm weathered man with long dark hair tied back and a short beard, wearing a simple woven linen tunic and a fur cape, holding a long wooden fishing spear with a bone point, unhurried peaceful look. Behind him wooden houses on stilts and a plank walkway over still misty water.',
  'barje-2': 'Vešča Zalka, a peat-gatherer witch of the marsh who collects dreams: a young pale woman with dark hair under a thin dark-violet veil, dreamy half-closed eyes and a secretive smile, a finger raised to her lips ("shh"), a small woven basket of dark peat bricks on her arm, faint violet wisps rising from the peat like dreams. Foggy dusk marsh with reeds behind.',
  'barje-3': 'Povodna deklica Lina, a playful water maiden of the Ljubljanica river: a girl with wet blue-green hair, small translucent fins instead of ears, a little crown of river shells and water-lily petals, a giggling unpredictable grin, water droplets and ripples splashing around her shoulders as she rises from a dark green river.',
  'barje-4': 'Črni mlinar, the black miller of the mill on the Ižica: a gaunt sinister man in dark clothes dusted with white flour, two short curved black horns on his forehead, glowing ember-orange eyes, a crooked grin, a wooden water-mill wheel turning in the night behind him lit by an orange glow from the mill window.',
  'barje-sef': 'Barjanski zmaj, the ancient dragon sleeping under the Ljubljana marsh: the head and neck of a huge old green-scaled dragon rising out of misty marsh water, heavy-lidded sleepy pale-green eyes just opening, fins along the jaw and neck, long whiskers, reeds and fog around, a sense of great age and annoyance at being woken. No ornaments on the scales.',
  /* 3. Kras */
  'kras-1': 'Kraški pastir Tone, a Karst shepherd: a sturdy sun-tanned man with a weathered face, a big grey moustache and a bold laugh, a brown wool cloak flapping in the strong bora wind, his hair and cloak blown sideways, a long wooden shepherd\'s staff, a dry stone wall and juniper bushes behind under a windy sky.',
  'kras-2': 'Burjač, the spirit who carries the bora wind: a wild airy spirit whose face is made of swirling pale-blue and white wind and cloud, puffed cheeks blowing a strong gust, mischievous restless eyes, wispy hair streaming like wind, swirling leaves and dust around, translucent cloud-like wings. Pale blue-grey stormy background.',
  'kras-3': 'Proteja, the olm (Proteus anguinus) from the Postojna cave: a real olm, a pale pinkish-white blind cave salamander, NOT an axolotl: a very long, thin, eel- or snake-like body, a narrow elongated head with a flat blunt snout, no visible eyes, tiny thin legs (three toes in front, two behind), and three small feathery red-pink gills on each side of the head; the body curves in an S-shape through the water, shown close-up in clear dark cave water, calm and patient, lit softly from above. A real animal, no clothes, no human features.',
  'kras-4': 'Jamska vila Škocjanka, the cave fairy of the Škocjan Caves: an elegant pale woman with silver-blue skin and long dark hair, gauzy wings like thin cave crystal, a small warm glowing light floating above her palm, an enigmatic knowing look. Behind her a vast cave hall with stalactites and the faint glint of the underground Reka river far below.',
  'kras-sef': 'Erazem Predjamski, the robber knight of Predjama Castle: a confident medieval knight in his forties with short dark hair and a trimmed beard, steel plate armour over a mail shirt, a plain round shield without any coat of arms, a defiant amused smile, holding a sprig of red Vipava cherries. Behind him the white castle built into the mouth of a huge cave in a cliff.',
  /* 4. Triglavsko pogorje */
  'triglav-1': 'Trentar Andrej, an old Trenta mountain guide under Triglav: a lean weathered man with deep wrinkles, a grey moustache and calm wise eyes, a green felt hat with a small feather, a coil of hemp climbing rope over his shoulder, a long wooden alpenstock, the sheer limestone face of the Julian Alps behind him.',
  'triglav-2': 'Ajdovska deklica, the giant maiden of Prisojnik: the huge serene face of a young giantess carved out of grey limestone, half-emerging from the mountain wall as if waking, stone hair and cheeks with small cracks and moss, her stone eyes just opening with a gentle sleepy expression, warm evening light on the rock, small pebbles falling.',
  'triglav-3': 'Kresnica Mila, the fire fairy who lights the midsummer bonfires: a lively girl with wild red-orange hair rising like flames, bright golden eyes and an impatient eager grin, small wings of glowing embers, holding a burning torch, a big kres bonfire with sparks behind her on a summer night.',
  'triglav-4': 'Bela žena s Komne, a white lady of the Komna plateau, guardian of the golden horns: a serene ghostly woman in a long white veil and white linen dress, pale luminous skin, a soft golden sun-glow behind her head like morning light, sorrowful wise eyes, a few small pink Triglav roses in her hand, alpine meadows and limestone peaks behind.',
  'triglav-sef': 'Zeleni lovec, the green hunter from the Zlatorog legend: a young alpine hunter in a green loden jacket and grey felt hat with a feather, a fierce jealous angry glare, clenched jaw, an old long hunting rifle held upright beside him (not aimed), a dark rocky ridge of the Julian Alps behind and a red glow of Triglav roses on the rocks. No horns, no chamois.',
  /* 5. Morin grad */
  'morin-1': 'Volkodlak Rajko, the werewolf who guards the castle bridge: a huge dark grey wolf with shaggy fur and hungry glowing amber eyes, howling with its head raised at a full moon, standing on an old stone castle bridge at night, a wooden baker\'s bread peel leaning against the parapet behind it as a hint that he is a baker by day. A real wolf body, no clothes.',
  'morin-2': 'Grobni čuvaj, the keeper of the castle crypt: a pale hooded ghost of a thin old man, translucent grey-blue, with a long grey beard and absent-minded counting expression, holding up an old iron lantern that glows icy cyan, a few old bones and skulls neatly stacked in stone niches of a vaulted crypt behind him. Eerie but not gory.',
  'morin-3': 'Vedomec Mrak, the vedomec who walks through dreams: a pale young man with dark tousled hair and piercing violet eyes, half-transparent as if made of night mist, a dark cloak streaming like wind, a faint violet glow around him, a slight knowing smile with a glimpse of sharp teeth. Deep violet night behind with a few real stars.',
  'morin-4': 'Kralj Matjaž, the king sleeping under Peca: a noble old king with a golden crown and an extremely long white beard that grows down and wraps around a stone table, eyes just half-opening from sleep, a sword lying on the table, warm golden light from a crack in the rock falling on his face, the dark cave hall behind.',
  'morin-sef': 'Morana, the lady of winter: a tall, beautiful but cold pale woman with silver-white hair, a crown of sharp ice crystals, a long dark-blue robe edged with frost, icy blue eyes and a calm merciless half-smile, frost flowers forming around her, holding a bare black twig, snow falling softly in a dark blue winter night. Majestic, not grotesque.',
};

Object.assign(PORTRAITS, {
  /* 6. Slivnica in jezero */
  'slivnica-1': 'Ribič Drago, a fisherman of the intermittent Lake Cerknica: a stout weathered man in his fifties with a short grey beard and a straw hat, a rolled-up linen shirt, a fishing rod over one shoulder and a hay scythe over the other, an ironic patient look. Behind him half of the landscape is lake with a wooden boat and half is a mown meadow.',
  'slivnica-2': 'Polhar Jernej, a dormouse trapper of the Snežnik forests: a wiry man with a big brown moustache and a round grey fur cap, a brown wool coat, an oil lantern in his raised hand, a finger on his lips for silence, two sleepy dormice with big dark eyes on a beech branch beside him. Dark beech forest at night behind.',
  'slivnica-3': 'Coprnica Neža, a young clumsy witch who is still learning to fly: a cheerful freckled young woman with messy pink-brown hair, a crooked pointed violet hat with a leaf stuck on it, a broom with a bent handle in her arms, a bandage on her cheek and a wide friendly grin. Full moon and treetops behind.',
  'slivnica-sef': 'Strina Uršula, the leader of the witches on Slivnica: a formidable plump old village aunt with silver hair under a black embroidered headscarf, a necklace of amber beads, sharp clever green eyes and a knowing half-smile, holding a long wooden ladle above a steaming cauldron with green glow. Behind her the bare top of Mount Slivnica under a hail cloud and a moon.',
});

/** Ročni opisi ozadij pokrajin (id pokrajine → opis). */
export const LANDSCAPES = {
  pohorje: 'Pohorski gozd at dusk: a deep dark forest of tall spruces and firs on rolling Pohorje hills, mossy roots and boulders, narrow winding forest paths, a few tiny warm lantern glows from gnome burrow entrances among the roots, a small dark mountain bog lake with mist in a clearing. Palette of deep greens and earthy browns.',
  barje: 'Ljubljansko barje at dawn: a wide flat misty marsh with reed beds, dark peat pools and slow water channels, a group of prehistoric wooden pile-dwellings on stilts connected by plank walkways, banks of fog drifting low over the water, a faint dark wooded hill on the horizon. Palette of grey-blue, teal and muted green.',
  kras: 'Kras, the Karst plateau on a windy day: rocky grey limestone ground with dry stone walls, low juniper and red smoke-bush (ruj) shrubs, a few wind-bent black pines leaning in the bora, round grassy sinkholes (dolines), the dark mouth of a cave in a rocky slope, streaks of wind in the grass and a pale stormy sky. Palette of warm ochre, grey stone and rusty red.',
  triglav: 'Triglavsko pogorje: the high Julian Alps with the three-headed peak of Triglav in the distance, sharp limestone ridges, snow fields and glittering ice, a golden morning sun breaking through the ridges, steep scree slopes and a high alpine meadow with small pink Triglav roses in the lower part. Palette of cold blue-grey with warm gold light.',
  morin: 'Morin grad, the castle of eternal winter at the edge of the world: a dark frozen land under a deep blue night, snow-covered dead trees and icy cliffs, a cold dark castle with tall spires on a far cliff glowing faintly ice-blue, a frozen stream winding toward it, gentle falling snow and a few cold real stars. Palette of indigo, violet and ice blue.',
};

LANDSCAPES.slivnica = 'Mount Slivnica and Lake Cerknica at dusk: a broad rounded mountain with a grassy bare top under a thin cloud cap, below it the wide shallow intermittent lake with reed beds, small wooden boats and round sinkholes where water drains, patches of meadow between the water, a few pale green will-o\'-the-wisp lights, a violet evening sky. Palette of deep teal, violet and dark green.';

/** Vozlišča dvobojev z lastnim portretom (vrstni red zemljevida). */
export const PORTRAIT_NODES = NODES.filter(n => n.kind === 'duel');

/** Id portreta za vozlišče dvoboja (izziv vzame portret istoimenskega nasprotnika iz iste pokrajine). */
export function portraitId(node) {
  if (!node) return null;
  if (node.kind === 'duel') return node.id;
  const same = PORTRAIT_NODES.find(n => n.region === node.region && n.name === node.name) || PORTRAIT_NODES.find(n => n.name === node.name);
  return same ? same.id : null;
}

export const portraitPrompt = node => `Wordless illustration (no title, no name, no lettering): ${PORTRAITS[node.id]} ${PORTRAIT_STYLE} ${AVOID}`;
export const landscapePrompt = R => `Wordless illustration (no title, no name, no lettering, no map symbols): ${LANDSCAPES[R.id]} ${LANDSCAPE_STYLE} ${AVOID}`;

export { REGIONS };
