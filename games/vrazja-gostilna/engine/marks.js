/* VRAŽJA GOSTILNA — engine/marks.js: črke izbir na plošči (razcep, moč zadnjega, rezervni sod); iste na telefonu in na TV-ju. Brez DOM. */
import { BRIDGES } from './board.js';
import { legal, uses } from './game.js';

const MARK = 'ABCDEFGH';
export const KINDS = { most: 'most', sod: 'sod', kljuc: 'ključ' };
/** [{ a (akcija), at (polje ali pot), mark, kind }] za trenutno izbiro; prazno, če izbira ni na plošči. Črke se med vrstami ne ponovijo. */
export function marks(s) {
  if (!['fork', 'power', 'roll'].includes(s.phase)) return [];
  return (s.phase === 'roll' ? uses(s).filter(a => a.item === 'sod') : legal(s)).map((a, i) => ({ a, mark: MARK[i], kind: a.kind || a.item || 'pot', at: a.type === 'path' ? a.to : a.kind === 'most' ? BRIDGES[a.target] : a.target }));
}
