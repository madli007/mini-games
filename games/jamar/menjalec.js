/* =====================================================================
   JAMAR — vaški menjalec (čista logika): zaloga hrane → trajne nadgradnje (balance.js → UPGRADES).
   Zaloga { in, out } se združuje po poljih (max), nadgradnje so maska bitov (ali). Porabljeno je vsaj vsota cen kupljenega,
   zato dve napravi iste hrane ne moreta porabiti dvakrat in zaloga nikoli ne gre pod 0.
   ===================================================================== */
import { UPGRADES, UP_ALL } from './balance.js';

export const has = (up, k) => !!(up & (UPGRADES.find(u => u.k === k)?.bit || 0));
export const spent = up => UPGRADES.reduce((n, u) => n + (up & u.bit ? u.cost : 0), 0);
export const balance = (z, up = 0) => Math.max(0, (z?.in || 0) - Math.max(z?.out || 0, spent(up)));
/** Nakup: { ok, why: ''|'neznano'|'ze'|'premalo', z, up }. */
export function buy(z, up, k) {
  const u = UPGRADES.find(q => q.k === k), keep = why => ({ ok: false, why, z, up });
  if (!u) return keep('neznano');
  if (up & u.bit) return keep('ze');
  if (balance(z, up) < u.cost) return keep('premalo');
  return { ok: true, why: '', z: { in: z.in, out: Math.max(z.out || 0, spent(up)) + u.cost }, up: up | u.bit };
}
/** Katere nadgradnje veljajo: lestvice nivojev (nivo brez potrditve) in dnevni nivo so za vse enaki. */
export const upFor = (mode, up, wanted = false) => (mode === 'dnevni' ? 0 : mode === 'nivo' && !wanted ? 0 : up & UP_ALL);
/** Ali tek šteje za časovne lestvice in medalje. */
export const ranked = (up, round = 1) => !up && round === 1;
