/* =====================================================================
   ALU OBRAMBA — opisi slik za tools/art.mjs (enote 1:1 s prozornim ozadjem, hale 16:9).
   En sam skupni slog v vsakem promptu. Brez znamk, brez besedila, brez podobnosti z
   liki drugih iger: naši stroji iz tovarne aluminija in smešni rjavci iz rje in prahu.
   ===================================================================== */
export const STYLE = [
  'Bright, playful hand-drawn cartoon game illustration with thick dark-navy outlines, soft cel shading and shiny brushed-aluminium reflections.',
  'Set in a friendly aluminium factory. Machines look sturdy and kind with a simple expression (two round eyes made of gauges or lamps);',
  'the enemies are goofy clumsy little creatures made of rust flakes, orange-brown oxide and dust, never scary.',
].join(' ');
export const AVOID = [
  'No text, letters, numbers, logos or brand names. No plants, flowers, vegetables, no undead, no human bodies, no blood, no gore.',
  'No copyrighted characters and nothing that resembles characters from existing lane-defense games. No frame, no ground plane, no cast shadow on the ground.',
].join(' ');
const SPRITE = 'One single game sprite, whole subject visible and centred with a small margin, seen slightly from the side (three-quarter view), readable at 64 px.';
const M = 'It faces and works toward the RIGHT.';
const R = 'It walks toward the LEFT and faces LEFT. The same creature family in every picture: a lumpy knee-high body of layered rust flakes, stubby legs, short arms, big uneven pale-yellow eyes and a silly crooked mouth with two blunt teeth.';

const LIKI = ['joze', 'oksid'];
/** id = id stroja/rjavca v igri. */
export const SPRITES = [
  ['stiskalnica', 'Stiskalnica profilov', 'Stroji 1', `A compact blue-grey hydraulic extrusion press with a short thick horizontal nozzle that pushes out a square silver aluminium profile. ${M}`],
  ['celica', 'Elektrolizna celica', 'Stroji 1', 'A squat open electrolysis pot with glowing molten orange metal inside, two copper rods on top with small electric sparks, and a happy face on the front.'],
  ['ventilator', 'Hladilni ventilator', 'Stroji 1', `A round industrial cooling fan on a sturdy stand, light-blue metal, frosted edges with a few small icicles, blades visible behind a simple grille. ${M}`],
  ['rjavec', 'Rjavec', 'Rjavci 1', `The basic rust creature, empty hands, plain. ${R}`],
  ['vedro', 'Rjavec z vedrom', 'Rjavci 1', `The rust creature wearing an upside-down dented grey steel bucket on its head like a helmet, eyes peeking out below the rim. ${R}`],
  ['skakac', 'Skakač s cevjo', 'Rjavci 1', `A slimmer rust creature with a sporty orange headband carrying a long thin steel pipe horizontally like a pole-vaulter. ${R}`],
  ['blok', 'Pločevinasti blok', 'Stroji 2', 'A chunky upright block made of stacked rolled aluminium sheets held by two steel straps with rivets, a brave stubborn face on the front.'],
  ['dvojna', 'Dvojna stiskalnica', 'Stroji 2', `A bigger dark-blue extrusion press with TWO short thick horizontal nozzles one above the other, each pushing out a square silver profile. ${M}`],
  ['termit', 'Termitni lonec', 'Stroji 2', 'A round dark crucible pot filled with glowing white-orange thermite, a short burning fuse, sparks, cheeks puffed, about to burst, excited face.'],
  ['kalup', 'Kalup', 'Stroji 2', 'A low flat square casting mould half sunk in a small metal floor plate, glowing hot orange metal in the recess, two sleepy eyes peeking over the rim. Very flat and low.'],
  ['trak', 'Brusni trak', 'Stroji 2', 'A very low flat belt sander lying on the floor: a wide rough brown sanding belt running over two rollers, seen slightly from above, small sparks. Flat and wide.'],
  ['skarje', 'Škarje za pločevino', 'Stroji 2', `A machine with huge open sheet-metal shears like a big steel beak on a yellow hydraulic base, hungry eager eyes. ${M}`],
  ['robot', 'Varilni robot', 'Stroji 3', `A small orange welding robot arm on a round base, the tip is a torch with a bright blue-white flame, one round lens eye. ${M}`],
  ['magnet', 'Magnetni dvigalnik', 'Stroji 3', 'A small yellow crane-like lifter holding a big red horseshoe magnet with silver tips, curious face, faint curved magnetic lines.'],
  ['paleta', 'Visoka paleta', 'Stroji 3', 'A very tall stack of two wooden pallets loaded with shiny aluminium ingots wrapped with straps, taller than wide, proud face.'],
  ['kondenzator', 'Kondenzatorska celica', 'Stroji 3', 'A small round teal capacitor canister with two metal terminals and a soft green glowing charge window, sleepy friendly face, night-shift feeling.'],
  ['mala', 'Mala stiskalnica', 'Stroji 3', `A tiny cute battery-powered press in teal and purple with one short little horizontal nozzle and a small battery pack on its back. ${M}`],
  ['vilicar', 'Viličar', 'Stroji 3', `A small sturdy yellow forklift without a driver, forks in front, determined headlight eyes. ${M}`],
  ['vodja', 'Vodja vala', 'Rjavci 2', `The rust creature marching proudly and holding up a small plain red flag on a stick. ${R}`],
  ['celada', 'Rjavec s čelado', 'Rjavci 2', `The rust creature wearing a slightly too big yellow factory hard hat. ${R}`],
  ['vrtinec', 'Prašni vrtinec', 'Rjavci 2', 'A small spinning dust whirlwind creature of brown dust and rust flakes, no legs, two big pale-yellow dizzy eyes and a silly grin. It moves toward the LEFT.'],
  ['scit', 'Rjavec s ščitom', 'Rjavci 2', `The rust creature hiding behind a big rectangular corrugated steel sheet that it holds in front of itself on the LEFT side as a shield, eyes peeking over it. ${R}`],
  ['lestvicar', 'Lestvičar', 'Rjavci 2', `The rust creature carrying a metal ladder in front of itself. ${R}`],
  ['kislina', 'Kislinski brizgalec', 'Rjavci 2', `A greenish rust creature with a small tank on its back and a garden-sprayer hose in its hand dripping green acid, puffed cheeks. ${R}`],
  ['kopac', 'Kopač iz kanalizacije', 'Rjavci 3', `The rust creature with a small round headlamp and a pickaxe, covered in dark mud. ${R}`],
  ['velikan', 'Oksidni velikan', 'Rjavci 3', 'A huge bulky clumsy giant made of thick layered rust plates and green-white oxide patches, big heavy arms holding a bent steel beam as a club, small confused pale-yellow eyes, two blunt teeth. A tiny rust creature sits on its shoulder. It walks toward the LEFT and faces LEFT. Goofy, not scary.'],
  // --- 2. del (prompt 82): svet 3 Hladilni kanal
  ['splav', 'Plavajoča paleta', 'Kanal', 'A flat floating raft: one wooden pallet tied on top of four blue plastic barrels, seen slightly from above, empty top surface. Very flat, low and wide, no face.'],
  ['crpalka', 'Vodna črpalka', 'Kanal', 'A low round blue water pump with a wide open suction mouth like a hungry clam at water level, a swirl of water, two round gauge eyes on top. Flat and low.'],
  ['trojna', 'Trojna stiskalnica', 'Kanal', `A purple-blue extrusion press with THREE short thick nozzles in a vertical fan (one tilted up, one straight, one tilted down), each pushing out a square silver profile. ${M}`],
  ['stolp', 'Hladilni stolp', 'Kanal', 'A small plump concrete-and-steel cooling tower, light icy blue, white frosty steam puffing out of its top, snowflakes and icicles, shivering happy face.'],
  ['odsesovalnik', 'Odsesovalnik', 'Kanal', 'A cylindrical green industrial dust extractor with a big flexible hose whose wide funnel points straight UP like a trumpet, cheeks sucked in, swirling air lines.'],
  ['plavalec', 'Plavalec', 'Rjavci kanal', `The rust creature wearing a blue swimming cap and small swimming goggles, arms stretched forward for a crawl stroke, upper body only, cut off flat at the waist. ${R}`],
  ['potapljac', 'Potapljač z masko', 'Rjavci kanal', `The rust creature with a round brass diving mask and a snorkel tube, yellow rubber flippers on its feet. ${R}`],
  ['vreca', 'Leteča vreča smeti', 'Rjavci kanal', 'A puffed-up flying grey garbage bag creature inflated like a balloon, tied at the top with a red string, rusty dust leaking out, two big pale-yellow eyes and a silly grin, no legs. It floats toward the LEFT and faces LEFT.'],
  ['valjar', 'Rjasti valjar', 'Rjavci kanal', 'A small rusty steamroller machine with a huge heavy rusty drum in front on the LEFT side, driven by a lumpy rust creature with pale-yellow eyes and two blunt teeth sitting on it, rust flakes falling. It drives toward the LEFT and faces LEFT. Goofy.'],
  // svet 4 Dimna hala
  ['reflektor', 'Reflektor', 'Dimna hala', `A small work floodlight on a yellow tripod with a big round warm-glowing lamp face and a friendly blinking expression. ${M}`],
  ['iskrilnik', 'Iskrilnik', 'Dimna hala', `A copper Tesla-coil-like machine on a dark base with a shiny metal ball on top, bright blue-white electric arcs around the ball, wild excited eyes. ${M}`],
  ['valj', 'Bodičasti brusni valj', 'Dimna hala', 'A very low long horizontal steel roller studded with short sharp metal spikes lying in a flat frame on the floor, small sparks. Flat and wide.'],
  ['skrivac', 'Skrivač v dimu', 'Rjavci dim', `A sneaky rust creature wrapped in a dark grey smoke cloak, tiptoeing with one finger on its lips, only the big pale-yellow eyes bright. ${R}`],
  ['balon', 'Rjavec z balonom', 'Rjavci dim', `The rust creature hanging in the air from the string of one big round shiny orange balloon above it, legs dangling, delighted. ${R}`],
  ['delovodja', 'Delovodja korozije', 'Rjavci dim', `A pompous rust creature foreman wearing a small black bowler hat and a red armband, blowing a silver whistle with puffed cheeks, one arm pointing forward. ${R}`],
  // svet 5 Streha hale
  ['nosilec', 'Nosilec', 'Streha', 'A flat square steel mounting plate on four short thick bolts with yellow-black hazard edges, seen slightly from above, empty top surface. Very flat, low and wide, no face.'],
  ['zerjav', 'Mostni žerjav', 'Streha', `A compact yellow crane catapult with a short bent arm swung back, holding a folded silver sheet-metal ball ready to be thrown in a high arc, concentrated face. ${M}`],
  ['zajemalka', 'Livarska zajemalka', 'Streha', `A foundry ladle machine: a big dark tilting ladle on a red frame full of glowing molten orange aluminium, about to fling a splash in a high arc, gleeful face. ${M}`],
  ['kovicar', 'Kovičar', 'Streha', `A turquoise rivet-gun machine with a short barrel pointing diagonally up, a round drum magazine full of shiny dome-head rivets, focused one-eyed squint. ${M}`],
  ['strelovod', 'Strelovod', 'Streha', 'A tall thin copper lightning rod on a heavy ceramic insulator base, small blue sparks at the pointed tip, brave nervous face on the base. Taller than wide.'],
  ['deznik', 'Rjavec z dežnikom', 'Rjavci streha', `The rust creature holding a big open steel-grey umbrella above its head. ${R}`],
  ['plezalec', 'Plezalec po žlebu', 'Rjavci streha', `The rust creature with a coil of rope over its shoulder and small climbing hooks on its hands, hugging a short piece of broken metal gutter pipe. ${R}`],
  ['vzmetnik', 'Rjasti skakač na vzmeti', 'Rjavci streha', `The rust creature bouncing on one big coiled steel spring like a pogo stick, arms in the air. ${R}`],
  // nadgradnje
  ['stirikratna', 'Štirikratna stiskalnica', 'Nadgradnje', `A large mighty navy-and-gold extrusion press with FOUR short thick nozzles in a two-by-two block, each pushing out a square silver profile, proud face. ${M}`],
  ['velika', 'Velika elektrolizna celica', 'Nadgradnje', 'A big wide open electrolysis pot with gold trim full of bright glowing molten metal, four copper rods on top with electric sparks, two silver ingots resting on the rim, very happy face.'],
  ['ojacan', 'Ojačan blok', 'Nadgradnje', 'A massive upright block of thick rolled aluminium plates inside a heavy dark steel frame with gold corner brackets and big bolts, heroic stubborn face.'],
  ['krozni', 'Krožni ventilator', 'Nadgradnje', 'A round icy-blue machine with four small fan nozzles pointing in four directions (left, right, up and down) around a central body with a cool face, frost and snowflakes.'],
  ['ekstruder', 'Ekstruder', 'Nadgradnje', `A long heavy red-and-silver extruder machine with one very long thick barrel and a glowing orange hot rim from which a long bright hot bar emerges, fierce determined face. ${M}`],
  ['avtokalup', 'Avtomatski kalup', 'Nadgradnje', 'A low flat square casting mould with gold trim and glowing hot metal in the recess, with two small robotic arms at its sides that refill it, alert eyes peeking over the rim. Very flat and low.'],
  ['oksid', 'Mojster Oksid', 'Liki', 'An original goofy cartoon villain, bust portrait: a thin self-important rust-brown gentleman made of rust flakes in a worn dark-green work coat with brass buttons, a tall crooked stovepipe hat made of a rusty pipe, a curly wire moustache and pale-yellow eyes, rubbing his hands. Funny, not scary, not a real person.'],
  ['joze', 'Mojster Jože', 'Liki', 'An original friendly cartoon character, bust portrait: an elderly Slovenian factory foreman with a grey moustache, round glasses, a plain blue work coat with a pencil in the pocket, holding a piece of chalk, warm ironic smile. Not a real person.'],
].map(([id, name, group, desc]) => ({ id, name, group, prompt: `${STYLE}\n${desc}\n${LIKI.includes(id) ? 'One single character, centred.' : SPRITE} Transparent background.\n${LIKI.includes(id) ? AVOID.replace('no human bodies, ', '') : AVOID}`, draft: false }));

const HALL = 'Wide 16:9 game background of an aluminium factory hall seen from the front and slightly above. The whole middle and lower 75 % is an EMPTY flat even floor of large plain light metal plates with very low contrast (the game draws its board on top). Interesting details only along the top edge and the far left edge. No characters, no machines on the floor, no grid lines.';
export const HALLS = [
  ['livarna', 'Svet 1 — Livarna', `${HALL} Daytime foundry: big windows with warm sunlight along the top, an overhead yellow crane, a narrow conveyor belt with silver ingots hanging under the ceiling, a glowing furnace door at the far left edge. Light grey-blue floor.`],
  ['nocna', 'Svet 2 — Nočna izmena', `${HALL} Night shift: dark blue hall, moonlight through the windows along the top, a few hanging lamps with soft teal and amber light, pipes, an open sewer grate at the far left edge. Dark slate-blue floor, calm and evenly lit.`],
  ['kanal', 'Svet 3 — Hladilni kanal', `${HALL} Daytime cooling hall: big windows with fresh morning light along the top, large blue water pipes with valves and a small cooling tower with white steam in the top corners, ladders, a pump station at the far left edge. Light blue-grey floor.`],
  ['dimna', 'Svet 4 — Dimna hala', `${HALL} Night shift in a smoky casting hall: dark violet-grey hall, tall chimneys and ducts along the top with slow drifting grey smoke, a few dim orange lamps, an open furnace glow at the far left edge. Dark grey-violet floor, calm and evenly lit.`],
  ['streha', 'Svet 5 — Streha hale', `Wide 16:9 game background of the flat top of an aluminium factory roof under a late-afternoon sky, seen from the front and slightly above. The whole middle and lower 75 % is an EMPTY even surface of plain corrugated light metal roofing with very low contrast (the game draws its board on top). Interesting details only along the top edge: sky with soft orange clouds, chimneys, ventilation pipes, a valley town far away and hills. At the far left edge a small roof hatch. No characters, no machines on the roof, no grid lines.`],
].map(([id, name, desc]) => ({ id, name, group: 'Hale', prompt: `${STYLE}\n${desc}\nNo text, letters, numbers, logos, people or creatures. No frame.`, draft: false }));

/** Šef (večja slika, svoja podmapa art/sef). */
export const BOSS = [['kolos', 'Rjasti kolos', 'An enormous goofy rusty robot assembled from old machine parts: boiler body with riveted plates, two big pipe arms with excavator-bucket hands, gear shoulders, a small control cabin on top with a window in which a thin rust gentleman with a crooked pipe hat sits at the levers, furnace mouth with an orange glow and pale-yellow lamp eyes. It faces LEFT and leans toward the LEFT. Big, imposing but funny, never scary.']]
  .map(([id, name, desc]) => ({ id, name, group: 'Šef', prompt: `${STYLE}\n${desc}\nOne single game sprite, whole subject visible, filling the square, taller than wide. Transparent background.\n${AVOID}`, draft: false }));

const SLIDE = 'Wide 16:9 storybook illustration, one clear scene, warm humorous mood, strong readable shapes.';
export const JOZE = 'the factory foreman (elderly, grey moustache, round glasses, plain blue work coat)';
export const OKSID = 'the goofy villain (thin rust-brown gentleman made of rust flakes, dark-green worn coat, tall crooked hat made of a rusty pipe, curly wire moustache)';
/** Diapozitivi konca kampanje (art/zgodba). */
export const STORY = [
  ['konec-1', 'Kolos se sesede', `${SLIDE} On a factory roof at sunset a giant rusty robot falls apart into a harmless heap of gears, springs and pipes in a cloud of orange dust; small goofy rust creatures run away in all directions.`],
  ['konec-2', 'Oksid v žlebu', `${SLIDE} ${OKSID} sits dizzy inside a metal roof gutter with a spring on his head and waves a small white cloth; ${JOZE} looks down at him with his hands on his hips.`],
  ['konec-3', 'Nova služba', `${SLIDE} ${OKSID} and several small lumpy rust creatures with big pale-yellow eyes are sweeping the bright clean factory hall with brooms; ${JOZE} points with a piece of chalk, pleased.`],
  ['konec-4', 'Malica', `${SLIDE} Evening feast in the factory hall: ${JOZE}, friendly aluminium machines with gauge eyes, ${OKSID} and small rust creatures sit together at a long table made of a wooden pallet and share a big round golden filled pastry, lamps glow.`],
].map(([id, name, desc]) => ({ id, name, group: 'Konec', prompt: `${STYLE}\n${desc}\nNo text, letters, numbers, logos or brand names. No copyrighted characters, no real persons. No frame.`, draft: false }));
