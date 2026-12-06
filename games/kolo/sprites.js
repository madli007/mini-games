/* =====================================================================
   KAMNITO KOLO — sprite-i kot matrike pikslov (lastni, 16 barv iz shared/retro/palette.js).
   Znak → indeks barve v *_MAP; '.' = prozorno. Vsi gledajo desno (zrcaljenje v gfx.sprite).
   Kremen: zgornji del (glava in krzno) v treh pozah; kolo in noge riše draw.js (vrtenje po hitrosti).
   ===================================================================== */

/** Kremen — glava in trup, 12×14 (spodnja vrstica = sedež iz kosti). */
export const KREMEN = [
  '...0.00.0...',
  '..00000000..',
  '.0000000000.',
  '.000aaaa00..',
  '..0aaeaaaa..',
  '..0aaaaaaaa.',
  '...aaaa.a...',
  '....aaaa....',
  '...ffffff...',
  '..fdffffaaa.',
  '..ffffdf....',
  '..ffdffff...',
  '..fffffdf...',
  '...ffffff...',
];
/** Kremen v skoku — roke gor. */
export const KREMEN_JUMP = [
  'a..0.00.0..a',
  'a.00000000.a',
  '.a00000000a.',
  '.a00aaaa00a.',
  '..0aaeaaaa..',
  '..0aaaaaaaa.',
  '...aaaa.a...',
  '....aaaa....',
  '...ffffff...',
  '..fdffffff..',
  '..ffffdff...',
  '..ffdffff...',
  '..fffffdf...',
  '...ffffff...',
];
/** Kremen v sklonu — 14×8, glava naprej nad kolesom. */
export const KREMEN_DUCK = [
  '........0.00..',
  '.......000000.',
  '......000aaa..',
  '...fff00aeaaa.',
  '..fdffffaaaaa.',
  '..ffffdfaaa...',
  '..ffdffffa....',
  '...ffffff.....',
];
/** Kremen leži (padec) — 16×6. */
export const KREMEN_DOWN = [
  '.......00.0.....',
  'aa..ffff00000...',
  '.affdffff0aaaa..',
  '..fffdfff0aeaaa.',
  '...ffffff0aaaa..',
  '..aa.....aa.....',
];
export const KREMEN_MAP = { 0: 0, a: 10, e: 1, f: 8, d: 9 };

/** Majhen kamen 10×8. */
export const ROCK_S = [
  '...llgg...',
  '..lgggggg.',
  '.lgggggggd',
  '.ggggggggd',
  'gggggggdgd',
  'ggggggdddd',
  'gdgggddddd',
  'dddddddddd',
];
export const ROCK_MAP = { l: 15, g: 12, d: 11 };
export const ROCK_LAVA = { l: 12, g: 11, d: 0 };

/** Netopir 10×6 (dve sličici). */
export const BAT = [
  [
    '0........0',
    '00..00..00',
    '.0000000..',
    '..0y00y0..',
    '...0000...',
    '....00....',
  ],
  [
    '..........',
    '....00....',
    '.00000000.',
    '000y00y000',
    '0..0000..0',
    '....00....',
  ],
];
export const BAT_MAP = { 0: 4, y: 7 };

/** Sadež (jagode na vejici) 8×8. */
export const FRUIT = [
  '....g...',
  '...gg...',
  '..g.g...',
  '.rr.rr..',
  'rwrrrwr.',
  'rrrrrrr.',
  '.rrr.rr.',
  '..r..r..',
];
export const FRUIT_MAP = { g: 5, r: 2, w: 10 };

/** Želva 32×10 (oklep, glava desno). */
export const TURTLE = [
  '.........gGgGgGgGg..............',
  '......gGgGgGgGgGgGgGg...........',
  '....gGgGgGgGgGgGgGgGgGg....ggg..',
  '...gGgGgGgGgGgGgGgGgGgGg..gggye.',
  '..yyyyyyyyyyyyyyyyyyyyyyyygggggg',
  '..yyyyyyyyyyyyyyyyyyyyyyyy.ggg..',
  '...gg...................gg......',
  '..ggg..................ggg......',
  '................................',
  '................................',
];
export const TURTLE_MAP = { g: 5, G: 13, y: 7, e: 0 };

/** Ikone za napise (8×8): gor, dol, desno. */
export const ICON = {
  up: ['...11...', '..1111..', '.111111.', '11.11.11', '...11...', '...11...', '...11...', '...11...'],
  down: ['...11...', '...11...', '...11...', '...11...', '11.11.11', '.111111.', '..1111..', '...11...'],
  right: ['....1...', '....11..', '.....11.', '11111111', '11111111', '.....11.', '....11..', '....1...'],
};
export const ICON_MAP = { 1: 7 };

/** Srček (življenje) 7×6 in kamenček hitrosti 6×5. */
export const HEAD = [
  '.0.00.0',
  '0000000',
  '00aaaa0',
  '0aaeaaa',
  '.aaaaa.',
  '..fff..',
];
export const PEBBLE = [
  '.llg..',
  'lgggg.',
  'ggggdd',
  'gggddd',
  '.dddd.',
];
export const PEBBLE_OFF = { l: 11, g: 11, d: 0 };
export const PEBBLE_ON = { l: 1, g: 7, d: 8 };
