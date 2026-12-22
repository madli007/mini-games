/* VRAŽJA GOSTILNA — net/roles.js: kdo sedi za mizo, kaj kaže zaslon naprave (TV, krmilnik ali oboje) in ocena zamika slike na TV-ju. Brez DOM. */
import { MAX_PLAYERS, MIN_PLAYERS } from '../engine/game.js';
import { guests } from '../engine/bots.js';
import { LIVE } from '../engine/tempo.js';

/** Sedeži ob začetku: people = room.seatPlayers() (brez TV-ja in gledalcev), nato boti do izbranega števila. */
export function seatList(people, size = 4) {
  const list = people.filter(p => !p.device && !p.watching).slice(0, MAX_PLAYERS), n = Math.max(MIN_PLAYERS, list.length, Math.min(MAX_PLAYERS, size || 4));
  return [...list.map(p => ({ uid: p.id, name: p.nickname, bot: null, who: { avatar: p.avatar, equipped: p.equipped } })), ...guests(n - list.length, list.map(p => p.nickname)).map(g => ({ uid: null, name: g.name, bot: g.bot }))];
}
/** tv = ta naprava je TV, tvHere = v sobi je kakšen TV, seated = imam sedež → 'tv' | 'krmilnik' | 'oboje'. */
export const screenOf = ({ tv = false, tvHere = false, seated = true }) => (tv ? 'tv' : tvHere && seated ? 'krmilnik' : 'oboje');

/** Največji sprejemljivi zamik poteg → premik na TV-ju (ms); nad njim je pladenj tudi na telefonu. */
export const TV_LIMIT = 200;
/** Ocena zamika na TV-ju: rtt = moj ping do vodje, tvRtt = ping TV-ja, leader = 'tv' | 'jaz' | 'drug'. TV, ki vodi, kaže simulacijo naravnost. */
export function tvDelay({ rtt = 0, tvRtt = rtt, leader }) {
  const up = leader === 'jaz' ? tvRtt * LIVE.fair : rtt / 2, frame = 17;
  return Math.round(up + frame + (leader === 'tv' ? 0 : LIVE.snap / 2 + tvRtt / 2 + LIVE.interp));
}
