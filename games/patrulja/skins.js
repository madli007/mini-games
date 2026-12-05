/* =====================================================================
   LETALSKA PATRULJA — kozmetika letala iz trgovine (samo videz; hitbox in hitrost sta enaka za vse).
   Sloti (shared/cosmetics.js → GAME_SLOTS.patrulja): plane (barvna shema), trail (sled), loop (učinek salta).
   skinOf(equipped) → { key, map, trail, loopFx } — map je preslikava znakov sprite-a Lastovke v barve 16-barvne palete.
   Drugo letalo v co-opu ima drugačno shemo, če bi bili obe enaki (privzeta P2: zelena krila, oranžen rep).
   ===================================================================== */
import { C } from '../../shared/retro/palette.js';
import { gameItemOf } from '../../shared/cosmetics.js';
import { LASTOVKA_MAP } from './sprites.js';

const P2 = { w: 'white', a: 'green', L: 'lgreen', y: 'orange', b: 'dgrey' };

function mapOf(pl) {
  if (!pl) return LASTOVKA_MAP;
  const c = k => (C[pl[k]] ?? LASTOVKA_MAP[k]);
  return { w: c('w'), g: C.lgrey, b: c('b'), a: c('a'), L: c('L'), y: c('y') };
}

/** Videz letala za opremo igralca (equipped iz profila, room.players[i], vrstice lestvice ali ghosta). */
export function skinOf(equipped) {
  const plane = gameItemOf(equipped, 'patrulja', 'plane');
  const trail = gameItemOf(equipped, 'patrulja', 'trail');
  const loop = gameItemOf(equipped, 'patrulja', 'loop');
  const key = plane && plane.id !== 'patrulja-plane-lastovka' ? plane.id : 'default';
  return { key, map: mapOf(plane?.value?.plane), trail: trail?.value?.trail || 'brez', loopFx: loop?.value?.loopFx || 'klasika' };
}

/** Videz za seznam igralcev (co-op): drugo letalo dobi P2 shemo, če ima enako kot prvo. */
export function skinsFor(list) {
  const out = list.map(e => skinOf(e));
  for (let i = 1; i < out.length; i++) if (out.slice(0, i).some(o => o.key === out[i].key)) out[i] = { ...out[i], key: 'p2-' + i, map: mapOf(P2) };
  return out;
}

export const DEFAULT_SKIN = skinOf(null);
