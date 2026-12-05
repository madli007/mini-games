/* =====================================================================
   LETALSKA PATRULJA — sprite-i kot matrike pikslov (lastni dizajn). Znak → indeks barve palete
   (shared/retro/palette.js). '.' = prozorno. Letala sovražnika gledajo navzdol (proti igralcu).
   ===================================================================== */
import { C } from '../../shared/retro/palette.js';

/** Lastovka (16×16): enokrilnik z enim propelerjem, razprta krila s svetlo modrimi konicami, rumen rep. */
export const LASTOVKA = [
  '................',
  '.......yy.......',
  '......wwww......',
  '......wbbw......',
  '..aa..wbbw..aa..',
  '.aLLLLwwwwLLLLa.',
  'aLLLLLwwwwLLLLLa',
  '.aaaaawwwwaaaaa.',
  '......gwwg......',
  '.......ww.......',
  '.......ww.......',
  '.......ww.......',
  '....yyywwyyy....',
  '.....yawway.....',
  '.......gg.......',
  '................',
];
export const LASTOVKA_MAP = { w: C.white, g: C.lgrey, b: C.blue, a: C.blue, L: C.lblue, y: C.yellow };
/** Propeler (2 sličici) — riše se nad nosom. */
export const PROP = [['.....pppppp.....'], ['.......pp.......']];

/** Spremljevalec (8×8). */
export const ESCORT = [
  '...yy...',
  '...ww...',
  'aLLwwLLa',
  '.aawwaa.',
  '...ww...',
  '..yyyy..',
  '...gg...',
  '........',
];

/** Osa (12×12): majhen lovec, nos navzdol, škrlatne lise, okrogla oznaka s krokarjem. */
export const OSA = [
  '.....kk.....',
  '....kRRk....',
  '....RRRR....',
  '.rrrRRRRrrr.',
  'rRRrRooRrRRr',
  'rRRrRokRrRRr',
  '.rr.RRRR.rr.',
  '.....RR.....',
  '.....RR.....',
  '...pRRRRp...',
  '.....pp.....',
  '............',
];
export const OSA_MAP = { R: C.red, r: C.pink, k: C.black, o: C.white, p: C.lgrey };
export const OSA_MARK = { R: C.orange, r: C.yellow, k: C.black, o: C.white, p: C.lgrey };

/** Sršen (12×12): puščičasta krila. */
export const SRSEN = [
  '.....kk.....',
  'r...kPPk...r',
  'rr..PPPP..rr',
  '.rrPPPPPPrr.',
  '..rPPooPPr..',
  '...PPokPP...',
  '....PPPP....',
  '.....PP.....',
  '....rPPr....',
  '...r.PP.r...',
  '.....pp.....',
  '............',
];
export const SRSEN_MAP = { P: C.purple, r: C.red, k: C.black, o: C.white, p: C.lgrey };

/** Galeb (14×14): hidroplan s plovcema, pride od zadaj (nos navzgor). */
export const GALEB = [
  '......pppp....',
  '......kk......',
  '.....wRRw.....',
  '.....wRRw.....',
  'rrrrrrRRrrrrrr',
  'wwwwwwRRwwwwww',
  '.ff...RR...ff.',
  '.ff...RR...ff.',
  '.ff...RR...ff.',
  '......RR......',
  '.....rRRr.....',
  '....rr..rr....',
  '..............',
  '..............',
];
export const GALEB_MAP = { R: C.red, r: C.pink, w: C.lgrey, k: C.black, f: C.white, p: C.grey };

/** Čmrlj (20×18): srednji dvomotorni bombnik. */
export const CMRLJ = [
  '.........kk.........',
  '........kRRk........',
  '........RRRR........',
  '...p....RooR....p...',
  '..eee...RokR...eee..',
  'rrrerrrrRRRRrrrrerrr',
  'RRReRRRRRRRRRRRReRRR',
  'RRRRRRRRRRRRRRRRRRRR',
  '.rrrrrr.RRRR.rrrrrr.',
  '........RRRR........',
  '........RRRR........',
  '.........RR.........',
  '.........RR.........',
  '......rrrRRrrr......',
  '......RRRRRRRR......',
  '.........RR.........',
  '.........gg.........',
  '....................',
];
export const CMRLJ_MAP = { R: C.red, r: C.pink, k: C.black, o: C.white, e: C.dgrey, p: C.lgrey, g: C.lgrey };

/** Topovnjača (10×20): ladja na morju (od zgoraj), škrlatna paluba, top. */
export const TOPOV = [
  '....gg....',
  '...gggg...',
  '..gGGGGg..',
  '..gGkkGg..',
  '.gGGkkGGg.',
  '.gGGGGGGg.',
  '.gGRRRRGg.',
  '.gGRooRGg.',
  '.gGRokRGg.',
  '.gGRRRRGg.',
  '.gGGGGGGg.',
  '.gGGddGGg.',
  '.gGGddGGg.',
  '.gGGGGGGg.',
  '.gGGkkGGg.',
  '.gGGkkGGg.',
  '..gGGGGg..',
  '..gGGGGg..',
  '...gggg...',
  '..........',
];
export const TOPOV_MAP = { g: C.lgrey, G: C.grey, k: C.black, R: C.red, o: C.white, d: C.dgrey };

/** Značka nadgradnje (10×10) — črka se izriše posebej. */
export const BADGE = [
  '...wwww...',
  '..wYYYYw..',
  '.wYYYYYYw.',
  'wYYYYYYYYw',
  'wYYYYYYYYw',
  'wYYYYYYYYw',
  'wYYYYYYYYw',
  '.wYYYYYYw.',
  '..wYYYYw..',
  '...wwww...',
];
export const BADGE_LETTER = { dbl: 'D', wing: 'S', fan: 'P', loop: 'L', pts: '+' };
export const BADGE_NAME = { dbl: 'DVOJNI STREL', wing: 'SPREMLJEVALCA', fan: 'PAHLJAČA', loop: '+1 SALTO', pts: 'BONUS TOČKE' };

export const SPR = {
  osa: [OSA, OSA_MAP], srsen: [SRSEN, SRSEN_MAP], galeb: [GALEB, GALEB_MAP], cmrlj: [CMRLJ, CMRLJ_MAP], topovnjaca: [TOPOV, TOPOV_MAP],
};

/** Silhueta (senca): vsi neprozorni piksli → ena barva. */
export const silhouette = (rows, c) => [rows, Object.fromEntries([...new Set(rows.join(''))].filter(ch => ch !== '.').map(ch => [ch, c]))];
