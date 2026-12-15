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
  ['joze', 'Mojster Jože', 'Liki', 'An original friendly cartoon character, bust portrait: an elderly Slovenian factory foreman with a grey moustache, round glasses, a plain blue work coat with a pencil in the pocket, holding a piece of chalk, warm ironic smile. Not a real person.'],
].map(([id, name, group, desc]) => ({ id, name, group, prompt: `${STYLE}\n${desc}\n${id === 'joze' ? 'One single character, centred.' : SPRITE} Transparent background.\n${id === 'joze' ? AVOID.replace('no human bodies, ', '') : AVOID}`, draft: false }));

const HALL = 'Wide 16:9 game background of an aluminium factory hall seen from the front and slightly above. The whole middle and lower 75 % is an EMPTY flat even floor of large plain light metal plates with very low contrast (the game draws its board on top). Interesting details only along the top edge and the far left edge. No characters, no machines on the floor, no grid lines.';
export const HALLS = [
  ['livarna', 'Svet 1 — Livarna', `${HALL} Daytime foundry: big windows with warm sunlight along the top, an overhead yellow crane, a narrow conveyor belt with silver ingots hanging under the ceiling, a glowing furnace door at the far left edge. Light grey-blue floor.`],
  ['nocna', 'Svet 2 — Nočna izmena', `${HALL} Night shift: dark blue hall, moonlight through the windows along the top, a few hanging lamps with soft teal and amber light, pipes, an open sewer grate at the far left edge. Dark slate-blue floor, calm and evenly lit.`],
].map(([id, name, desc]) => ({ id, name, group: 'Hale', prompt: `${STYLE}\n${desc}\nNo text, letters, numbers, logos, people or creatures. No frame.`, draft: false }));
