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
export const BADGE_LETTER = { dbl: 'D', wing: 'S', fan: 'P', loop: 'L', pts: '+', rescue: 'R' };
export const BADGE_NAME = { dbl: 'DVOJNI STREL', wing: 'SPREMLJEVALCA', fan: 'PAHLJAČA', loop: '+1 SALTO', pts: 'BONUS TOČKE', rescue: 'REŠITEV' };

/* ------------------------------------------------------------ 2. del */
/** Albatros (22×14): jadralni bombnik z dolgimi krili; pod trupom nosi mine. */
export const ALBATROS = [
  '..........kk..........',
  '.........kRRk.........',
  '.........RooR.........',
  'rrrrrrrrrRokRrrrrrrrrr',
  'RRRRRRRRRRRRRRRRRRRRRR',
  '.rrrrrrrrRRRRrrrrrrrr.',
  '..........RR..........',
  '..........RR..........',
  '.........mRRm.........',
  '..........RR..........',
  '..........RR..........',
  '........rrRRrr........',
  '..........gg..........',
  '......................',
];
export const ALBATROS_MAP = { R: C.red, r: C.pink, k: C.black, o: C.white, m: C.dgrey, g: C.lgrey };

/** Mina (8×8): lebdeča krogla s konicami; sredina utripa. */
export const MINA = [
  '...kk...',
  '.k.RR.k.',
  '..RRRR..',
  'kRRyyRRk',
  'kRRyyRRk',
  '..RRRR..',
  '.k.RR.k.',
  '...kk...',
];
export const MINA_MAP = { R: C.dgrey, y: C.red, k: C.black };

/** Reflektorka (10×20): ladja z velikim reflektorjem na sredini. */
export const REFLEKTOR = [
  '....gg....',
  '...gggg...',
  '..gGGGGg..',
  '..gGkkGg..',
  '.gGGGGGGg.',
  '.gGRRRRGg.',
  '.gGRyyRGg.',
  '.gGyYYyGg.',
  '.gGyYYyGg.',
  '.gGRyyRGg.',
  '.gGRRRRGg.',
  '.gGGGGGGg.',
  '.gGGddGGg.',
  '.gGGddGGg.',
  '.gGGGGGGg.',
  '.gGRooRGg.',
  '..gRokRg..',
  '..gGGGGg..',
  '...gggg...',
  '..........',
];
export const REFLEKTOR_MAP = { g: C.lgrey, G: C.grey, k: C.black, R: C.red, o: C.white, d: C.dgrey, y: C.yellow, Y: C.white };

/** Oklepnica (14×26): oklepna ladja konvoja z dvema kupolama. */
export const OKLEPNICA = [
  '......gg......',
  '.....gGGg.....',
  '....gGGGGg....',
  '...gGGkkGGg...',
  '..gGGGkkGGGg..',
  '..gGddddddGg..',
  '..gGdRRRRdGg..',
  '.gGGdRooRdGGg.',
  '.gGGdRokRdGGg.',
  '.gGGdRRRRdGGg.',
  '.gGGddddddGGg.',
  '.gGGGGGGGGGGg.',
  '.gGGGGkkGGGGg.',
  '.gGGGGkkGGGGg.',
  '.gGGGGGGGGGGg.',
  '.gGGddddddGGg.',
  '.gGGdRRRRdGGg.',
  '.gGGdRkkRdGGg.',
  '.gGGdRkkRdGGg.',
  '..gGdRRRRdGg..',
  '..gGddddddGg..',
  '..gGGGGGGGGg..',
  '...gGGGGGGg...',
  '....gGGGGg....',
  '.....gggg.....',
  '..............',
];
export const OKLEPNICA_MAP = { g: C.lgrey, G: C.grey, k: C.black, R: C.red, o: C.white, d: C.dgrey };

/** Balon (12×14): pregradni balon armade z oznako; spodaj košara (vrv se riše posebej). */
export const BALON = [
  '....RRRR....',
  '..RRrrRRRR..',
  '.RRrrRRRRRR.',
  '.RrrRRRRRRR.',
  'RRrRRooRRRRR',
  'RRRRRokRRRRR',
  'RRRRRRRRRRRR',
  '.RRRRRRRRRR.',
  '.RRRRRRRRRR.',
  '..RRRRRRRR..',
  '....RRRR....',
  '.....kk.....',
  '....gggg....',
  '....gggg....',
];
export const BALON_MAP = { R: C.red, r: C.pink, k: C.black, o: C.white, g: C.brown };

/** Ploščad (24×24): plavajoča vzletna ploščad s stezo in hangarjem. */
export const PLOSCAD = [
  '..gggggggggggggggggggg..',
  '.gGGGGGGGGGGGGGGGGGGGGg.',
  'gGGGGGGGGGyyGGGGGGGGGGGg',
  'gGddddGGGGwwGGGGGGddddGg',
  'gGdRRdGGGGwwGGGGGGdRRdGg',
  'gGdRRdGGGGGGGGGGGGdRRdGg',
  'gGddddGGGGwwGGGGGGddddGg',
  'gGGGGGGGGGwwGGGGGGGGGGGg',
  'gGGGGGGGGGGGGGGGGGGGGGGg',
  'gGGGGGGGGGwwGGGGGGGGGGGg',
  'gGGGGGGGGGwwGGGGGGGGGGGg',
  'gGGGGGGGGGGGGGGGGGGGGGGg',
  'gGRRRRGGGGwwGGGGGGGGGGGg',
  'gGRooRGGGGwwGGGGGGGGGGGg',
  'gGRokRGGGGGGGGGGGGGGGGGg',
  'gGRRRRGGGGwwGGGGGGkkkkGg',
  'gGGGGGGGGGwwGGGGGGkddkGg',
  'gGGGGGGGGGGGGGGGGGkddkGg',
  'gGGGGGGGGGwwGGGGGGkkkkGg',
  'gGGGGGGGGGwwGGGGGGGGGGGg',
  'gGGGGGGGGGyyGGGGGGGGGGGg',
  '.gGGGGGGGGGGGGGGGGGGGGg.',
  '..gggggggggggggggggggg..',
  '........................',
];
export const PLOSCAD_MAP = { g: C.lgrey, G: C.grey, k: C.black, R: C.red, o: C.white, d: C.dgrey, w: C.white, y: C.yellow };

/** Jastreb (14×14): hiter lovec s puščičastimi krili, nos navzgor (pride od zadaj). */
export const JASTREB = [
  '......kk......',
  '......RR......',
  '.....RooR.....',
  '.....RokR.....',
  '....rRRRRr....',
  '...rrRRRRrr...',
  '..rrRRRRRRrr..',
  '.rrPPRRRRPPrr.',
  'rrPP..RR..PPrr',
  'r.....RR.....r',
  '......RR......',
  '....rrRRrr....',
  '.....pppp.....',
  '..............',
];
export const JASTREB_MAP = { R: C.red, r: C.purple, k: C.black, o: C.white, P: C.pink, p: C.grey };

export const SPR = {
  osa: [OSA, OSA_MAP], srsen: [SRSEN, SRSEN_MAP], galeb: [GALEB, GALEB_MAP], cmrlj: [CMRLJ, CMRLJ_MAP], topovnjaca: [TOPOV, TOPOV_MAP],
  albatros: [ALBATROS, ALBATROS_MAP], mina: [MINA, MINA_MAP], reflektor: [REFLEKTOR, REFLEKTOR_MAP], oklepnica: [OKLEPNICA, OKLEPNICA_MAP],
  balon: [BALON, BALON_MAP], ploscad: [PLOSCAD, PLOSCAD_MAP], jastreb: [JASTREB, JASTREB_MAP],
};

/** Silhueta (senca): vsi neprozorni piksli → ena barva. */
export const silhouette = (rows, c) => [rows, Object.fromEntries([...new Set(rows.join(''))].filter(ch => ch !== '.').map(ch => [ch, c]))];
