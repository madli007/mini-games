/* =====================================================================
   KAMNITO KOLO — kozmetika iz trgovine (samo videz; hitbox, hitrost in fizika so za vse enaki).
   Sloti (shared/cosmetics.js → GAME_SLOTS.kolo): wheel (barve kamnitega kolesa), outfit (krzno in kapa), trail (sled).
   skinOf(equipped) → { key, rim, hub, spot, fur, dot, cap, trail } — barve so indeksi 16-barvne palete.
   Vidno na Kremenu, ghostih, tekmecih v dirki in v posnetkih z lestvice (equipped iz vrstice / ghosta / sobe).
   ===================================================================== */
import { C } from '../../shared/retro/palette.js';
import { gameItemOf } from '../../shared/cosmetics.js';

const col = (name, def) => (name && C[name] != null ? C[name] : def);

/** Videz Kremena za opremo igralca (equipped iz profila, room.players[i], vrstice lestvice ali ghosta). */
export function skinOf(equipped) {
  const wheel = gameItemOf(equipped, 'kolo', 'wheel')?.value?.wheel;
  const outfit = gameItemOf(equipped, 'kolo', 'outfit')?.value?.outfit;
  const trail = gameItemOf(equipped, 'kolo', 'trail')?.value?.trail || 'prah';
  return {
    key: [wheel ? wheel.rim + wheel.hub : 'g', outfit ? outfit.fur + outfit.cap : 'o', trail].join('|'),
    rim: col(wheel?.rim, C.dgrey), hub: col(wheel?.hub, C.grey), spot: col(wheel?.spot, C.lgrey),
    fur: col(outfit?.fur, C.orange), dot: col(outfit?.dot, C.brown), cap: outfit?.cap || '',
    trail: ['prah', 'iskre', 'snezinke', 'listje'].includes(trail) ? trail : 'prah',
  };
}

export const DEFAULT_SKIN = skinOf(null);

/** Barve delcev sledi. */
export const TRAIL_COLORS = {
  prah: [C.lgrey, C.grey],
  iskre: [C.yellow, C.orange],
  snezinke: [C.white, C.lblue],
  listje: [C.lgreen, C.green],
};

/** Barve oznak tekmecev in ghostov (do 10): zastavica nad glavo in ime. */
export const MARK_COLORS = [C.yellow, C.lgreen, C.cyan, C.pink, C.lblue, C.orange, C.white, C.purple, C.red, C.lgrey];
