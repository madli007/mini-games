/* =====================================================================
   ALU OBRAMBA — cloud.js: napredek online (shared/progress.js → hub.writeSave, tabela game_saves).
   Slot »napredek«, en ključ alu-obramba:prog:<uid>. Pravila združevanja: progress.js (testi).
   Lokalne so le nastavitve: alu-obramba:set (zvok, grafika, mojster) in izbira proste igre.
   ===================================================================== */
import { cloudSync } from '../../shared/progress.js';
import { sanitize, mergeProgress } from './progress.js';

export const progKey = uid => `alu-obramba:prog:${uid || 'anon'}`;
export const RULES = [{ name: 'prog', key: progKey, check: v => (v && typeof v === 'object' ? sanitize(v) : undefined), merge: mergeProgress }];
export const startCloud = hub => cloudSync(hub, { slot: 'napredek', rules: RULES });
