/* ALUMINIJADA — diapozitivi zgodbe kampanje (node tools/art.mjs … aluminijada/zgodba). Jože in Oksid sta opisana enako kot v Alu obrambi. Rezerva je prizor iz kode (view/zgodba.js). */
import { JOZE, OKSID } from '../../../alu-obramba/art/opisi.js';

const PRED = 'Wide 16:9 storybook illustration, one clear scene, warm humorous mood, strong readable shapes. The lower quarter is calm and simple (floor or water) because the game puts text there.';
const DELAVCI = 'small sturdy cartoon factory workers with hard hats and plain work overalls with a reflective vest';
const RJAVCI = 'goofy knee-high rust creatures (lumpy bodies of layered rust flakes, stubby legs, big uneven pale-yellow eyes, silly crooked mouth with two blunt teeth)';
const S = (id, name, p) => ({ id, name, group: 'Zgodba', prompt: `${PRED} ${p}` });
export default {
  title: 'Aluminijada — zgodba kampanje',
  imgDir: 'img/', exportName: 'ZGODBA_ART',
  manifestNote: 'Diapozitivi zgodbe (ustvari: node tools/art.mjs manifest aluminijada/zgodba — ne urejaj ročno).',
  sourceHint: 'games/aluminijada/art/zgodba/art.config.js',
  spec: { w: 1280, h: 720, aspect: '16:9', orientation: 'ležeče', maxKB: 185, format: 'webp' },
  style: 'Bright, playful hand-drawn cartoon game illustration with thick dark-navy outlines, soft cel shading and shiny brushed-aluminium reflections. Everything looks friendly and a little clumsy, never scary.',
  avoid: 'No text, letters, numbers, logos, flags or brand names. No famous landmarks. No real persons, no blood, no gore, no copyrighted characters. No frame, no speech bubbles.',
  rules: ['Vir in licenco orodja vpiši v `CREDITS.md`.'],
  items: () => [
    S('uvod-1', 'Prvi šiht', `Early sunny morning in front of an aluminium factory with saw-tooth roofs. ${JOZE} hands a slightly too big orange hard hat to one excited new worker, ${DELAVCI} are waving in the background.`),
    S('uvod-2', 'Livarna', `Inside a warm foundry hall at night: a big furnace glows orange and a ladle pours shining liquid aluminium. ${JOZE} points his flashlight at a suspicious trail of rust flakes on the floor that leads behind the furnace, where two pale-yellow eyes peek out.`),
    S('uvod-3', 'Po svetu', `A sunny seaside pier. ${JOZE} and three ${DELAVCI} with suitcases, tool boxes and lunch bags wait to board a small ship. In the water, one of the ${RJAVCI} swims by with a red and white swim ring and goggles, pretending to be innocent. Far away a hazy generic city skyline.`),
    S('uvod-4', 'Izpad v Alcadu', `A dark server room during a blackout, tall server cabinets with a few green and cyan lights. One worried IT worker in a green hard hat holds a flashlight, its beam catches three ${RJAVCI} who have just pulled a big plug out of the wall.`),
    S('uvod-5', 'Velika rja', `Orange stormy sunset over a factory yard. On the left a united row of ${DELAVCI} in hard hats of many different colours stands together with hammers on their shoulders. On the right, behind a rusty gate, a crowd of ${RJAVCI} and the silhouette of one huge clumsy rust giant.`),
    S('oksid', 'Mojster Oksid', `${OKSID} stands alone in a rusty workshop at night, holds an empty mailbox upside down and looks theatrically hurt. Behind him a table is set for a party with nobody there, and three ${RJAVCI} try to comfort him.`),
    S('konec-1', 'Vabilo', `Morning sun in the factory yard. ${JOZE} smiles and gives ${OKSID} a big cream envelope with a red wax seal and an old straw broom with a bow. The villain is moved to tears of joy, small ${RJAVCI} jump around them.`),
    S('konec-2', 'Podelitev', `A happy award ceremony on a stage in a factory hall with confetti. ${DELAVCI} in hard hats of many different colours lift one big shiny golden cup together. ${JOZE} applauds, next to him ${OKSID} raises his crooked hat, and a team of ${RJAVCI} in tiny matching scarves cheers the loudest.`),
  ],
};
