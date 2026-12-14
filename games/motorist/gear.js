/* =====================================================================
   MOTORIST — gear.js: oprema iz trgovine (»Za igre«) → barve motorja in voznika ter sled. Samo videz: fizika je za vse enaka.
   Predmeti so v shared/cosmetics.js (GAME_ITEMS, game: 'motorist'), opremljeni v equipped.games.motorist.<slot>
   (profil, presence v sobi, lestvice, ghosti). Brez DOM-a (testi: tests/motorist6.js).
   ===================================================================== */
import { GAME_SLOTS, gameItemOf } from '../../shared/cosmetics.js';

export const GAME = 'motorist';
export const SLOTS = GAME_SLOTS[GAME];
/** Privzete barve (enake kot privzeti brezplačni predmeti). */
export const DEFAULT_COLORS = { frame: '#e8e8f0', tank: '#ff3d6e', accent: '#ffd23f', suit: '#2b6cff', suit2: '#f4f6ff', helmet: '#ff3d6e', visor: '#1a2238' };
/** Barve ghostov brez opreme (po vrstnem redu v sobi). */
export const PALETTE = ['#7af0ff', '#ff7ae0', '#ffd23f', '#39ff88', '#ff8a3d', '#c77dff', '#4dabff', '#ff4d6d', '#a8ff60', '#ffffff'];
export const TRAILS = ['brez', 'dim', 'iskre', 'sneg', 'mavrica', 'ogenj', 'konfeti'];

/** Opremljeni predmeti: { bike, helmet, suit, trail } (predmet ali null). */
export const gearOf = equipped => Object.fromEntries(SLOTS.map(s => [s, gameItemOf(equipped, GAME, s)]));

/** Barve motorja in voznika iz opreme (manjkajoči sloti ostanejo privzeti). Dodatno: metal, glow, helmetMetal. */
export function colorsOf(equipped) {
  const g = gearOf(equipped), c = { ...DEFAULT_COLORS };
  if (g.bike) { const v = g.bike.value; Object.assign(c, { frame: v.frame, tank: v.tank, accent: v.accent }); if (v.metal) c.metal = true; if (v.glow) c.glow = true; }
  if (g.helmet) { c.helmet = g.helmet.value.helmet; c.visor = g.helmet.value.visor || c.visor; if (g.helmet.value.metal) c.helmetMetal = true; }
  if (g.suit) { c.suit = g.suit.value.suit; c.suit2 = g.suit.value.suit2; }
  return c;
}

/** Sled iz opreme ('brez', 'dim', 'iskre', 'sneg', 'mavrica', 'ogenj', 'konfeti'). */
export const trailOf = equipped => { const t = gameItemOf(equipped, GAME, 'trail')?.value.trail; return TRAILS.includes(t) ? t : 'brez'; };

/** Ali ima igralec kaj opreme (za ghost: barve opreme namesto barve iz palete). */
export const hasGear = equipped => SLOTS.some(s => s !== 'trail' && gameItemOf(equipped, GAME, s));

/** Barva ghosta in imena: rezervoar opreme ali barva iz palete po mestu v sobi. */
export const tintOf = (equipped, i = 0) => (gameItemOf(equipped, GAME, 'bike')?.value.tank) || PALETTE[i % PALETTE.length];

/** Ključ videza (za ponovno uporabo modela, ko se oprema ne spremeni). */
export const lookKey = equipped => SLOTS.map(s => gameItemOf(equipped, GAME, s)?.id || '-').join('.');
