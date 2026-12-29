/* =====================================================================
   POT V SVETIŠČE — pikselni sprite-i kot nizi (brez zunanjih slik). Vse gleda v desno.
   Znaki se preslikajo v barve palete (glej HEROES in sprite()).  '.' = prozorno.
   Iskalec/Iskalka: 16×21 (noge v spodnji vrstici), enak hitbox (8×20, počep 8×11).
   ===================================================================== */
import { C } from '../../shared/retro/palette.js';

const HEAD = [
  '......hhhh......',
  '.....hhhhhh.....',
  '.....hhsssss....',
  '.....hssses.....',
  '.....hsssss.....',
  '......ssss......',
  '.......ss.......',
];
const TORSO = [
  '.....tttttt.....',
  '....ttttttts....',
  '....ttttttts....',
  '....ttttttts....',
  '.....bbbbbb.....',
  '.....tttttt.....',
];
const LEGS = {
  stand: [
    '.....ll..ll.....',
    '.....ll..ll.....',
    '.....ll..ll.....',
    '.....ll..ll.....',
    '.....ll..ll.....',
    '.....ss..ss.....',
    '.....ss..ss.....',
    '.....fff.fff....',
  ],
  walk1: [
    '.....ll..ll.....',
    '.....ll..ll.....',
    '....ll....ll....',
    '....ll....ll....',
    '...ll......ll...',
    '...ss......ss...',
    '...ss......ss...',
    '..fff......fff..',
  ],
  walk2: [
    '.....ll.ll......',
    '.....ll.ll......',
    '......lll.......',
    '......lll.......',
    '......ll.l......',
    '......ss.s......',
    '......ss.s......',
    '.....fff.ff.....',
  ],
  jump: [
    '.....llllll.....',
    '....lll..lll....',
    '....ll....ll....',
    '....ss....ss....',
    '...fff....fff...',
    '................',
    '................',
    '................',
  ],
};
const DUCK = [
  '......hhhh......',
  '.....hhsssss....',
  '.....hssses.....',
  '......ssss......',
  '....tttttts.....',
  '....tttttts.....',
  '....bbbbbb......',
  '....llllllll....',
  '....ll....ll....',
  '....ss....ss....',
  '...fff...fff....',
];

const blank = n => Array.from({ length: n }, () => '................');

export const HERO_FRAMES = {
  stand: [...HEAD, ...TORSO, ...LEGS.stand],
  walk1: [...HEAD, ...TORSO, ...LEGS.walk1],
  walk2: [...HEAD, ...TORSO, ...LEGS.walk2],
  jump: [...HEAD, ...TORSO, ...LEGS.jump],
  duck: [...blank(10), ...DUCK],
  // metalec z dvignjeno roko (kopje v roki)
  throw: [...HEAD, ...TORSO, ...LEGS.stand].map((row, y) => (y >= 0 && y <= 8 ? row.slice(0, 11) + 's' + row.slice(12) : row)),
};

/** Iskalka: dolgi lasje (stolpec za glavo). */
function longHair(rows) {
  return rows.map((row, y) => {
    const top = rows.findIndex(r => r.includes('h'));
    if (top < 0 || y < top + 1 || y > top + 7) return row;
    const a = row.split('');
    if (a[4] === '.') a[4] = 'h';
    if (y > top + 3 && a[5] === '.') a[5] = 'h';
    return a.join('');
  });
}
export const HEROINE_FRAMES = Object.fromEntries(Object.entries(HERO_FRAMES).map(([k, v]) => [k, longHair(v)]));

/** Barve likov (izbira v nastavitvah; hitbox enak). */
export const HEROES = {
  a: { name: 'Iskalec', frames: HERO_FRAMES, map: { h: C.brown, s: C.pink, e: C.black, t: C.green, b: C.yellow, l: C.orange, f: C.brown } },
  b: { name: 'Iskalka', frames: HEROINE_FRAMES, map: { h: C.black, s: C.pink, e: C.black, t: C.lblue, b: C.yellow, l: C.blue, f: C.dgrey } },
};
export const THROWER_MAP = { h: C.black, s: C.orange, e: C.black, t: C.red, b: C.yellow, l: C.brown, f: C.brown };

/** Simboli na ploščah in maski (7×7). */
export const SYMBOL_ROWS = [
  ['..###..', '.#...#.', '#.....#', '#.....#', '#.....#', '.#...#.', '..###..'],      // krog
  ['...#...', '..#.#..', '..#.#..', '.#...#.', '.#...#.', '#.....#', '#######'],      // trikotnik
  ['#######', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#######'],      // kvadrat
  ['#.....#', '.#...#.', '..#.#..', '...#...', '..#.#..', '.#...#.', '#.....#'],      // križ
  ['.......', '.##....', '#..#..#', '....##.', '.##....', '#..#..#', '....##.'],      // val
];
export const SYMBOL_COLORS = [C.yellow, C.cyan, C.lgreen, C.pink, C.lblue];

export const BIRD = [
  ['#........#', '.##....##.', '..##..##..', '...####...', '....##....'],
  ['..........', '...####...', '..######..', '.##.##.##.', '#........#'],
];
export const BAT = [
  ['#.........#', '##.......##', '###.###.###', '.##o###o##.', '...#####...', '....#.#....'],
  ['...........', '....###....', '..#o###o#..', '.#########.', '##..###..##', '#....#....#'],
];
export const FISH = ['...##...', '..####.#', '.######.', '..####.#', '...##...'];

/** Kamnita maska (16×16): k = obris, m = kamen, d = senca, y = oči (svetijo ob opozorilu). */
export const MASK = [
  '...kkkkkkkkkk...',
  '..kmmmmmmmmmmk..',
  '.kmmddmmmmddmmk.',
  '.kmdddmmmmdddmk.',
  'kmmmmmmmmmmmmmmk',
  'kmmyymmddmmyymmk',
  'kmmyymmddmmyymmk',
  'kmmmmmmddmmmmmmk',
  'kmmmmmddddmmmmmk',
  'kmdmmmmmmmmmmdmk',
  '.kmdmkkkkkkmdmk.',
  '.kmmmkmmmmkmmmk.',
  '..kmmkkkkkkmmk..',
  '..kmmmmmmmmmmk..',
  '...kkmmmmmmkk...',
  '.....kkkkkk.....',
];
