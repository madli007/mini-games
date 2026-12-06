/* =====================================================================
   KAMNITO KOLO — sestavljanje odseka iz vzorcev (uporabljajo ga ročni odseki in dnevni generator).
   build(meta, pieces) → odsek v končnem formatu:
     { id, n, name, theme, length, h0, ground: [{ x, w, t, dy }], obstacles: [{ type, x, ...param }],
       checkpoints: [x], targetTime, boss }
   pieces: niz besed ali tabela. Beseda = id vzorca (patterns.js), število = ravnina v pikslih,
   'cp' = kontrolna točka tukaj, '"BESEDILO' (z ikono ^ v > na koncu, npr. '"SKOK^') = napis ob poti.
   Razmik med vzorci je vsaj SPACING (in več, če se izstopna in vstopna hitrost vzorcev ne prekrivata —
   »vmesna ravnina« za spremembo stopnje).
   ===================================================================== */
import { PATTERNS } from './patterns.js';
import { targetFor } from './balance.js';

export const START = 240;          // ravnina na začetku odseka (zalet)
export const END = 180;            // ravnina pred ciljem
export const SPACING = 90;         // najmanjša ravnina med vzorcema
export const PER_GEAR = 64;        // dodatna ravnina za vsako stopnjo razlike med izstopom in vstopom
export const CP_EVERY = 1800;      // samodejne kontrolne točke (moderna vožnja) približno na toliko pikslov

/** Najmanjša ravnina med vzorcema a → b (izstop a, vstop b). */
export function gapBetween(a, b) {
  if (!a) return 0;
  const [e0, e1] = a.exit, [n0, n1] = b.entry;
  const d = e1 < n0 ? n0 - e1 : n1 < e0 ? e0 - n1 : 0;
  return SPACING + d * PER_GEAR;
}
/** Zalet od začetne stopnje (2) do vstopne stopnje vzorca. */
export const runwayFor = p => SPACING + Math.max(0, p.entry[0] - 2) * PER_GEAR;

const SIGN = /^"(.+?)([\^v>])?$/;

export function build(meta, pieces) {
  const list = typeof pieces === 'string' ? pieces.trim().split(/\s+/) : pieces;
  const ground = [], obstacles = [], cps = [0];
  let x = START, prev = null, pendingFlat = 0, lastCp = 0;
  const used = [];
  for (const tok of list) {
    if (typeof tok === 'number' || /^\d+$/.test(tok)) { pendingFlat += +tok; continue; }
    if (tok === 'cp') { cps.push(x + pendingFlat); lastCp = x + pendingFlat; continue; }
    const sm = typeof tok === 'string' && tok.match(SIGN);
    if (sm) {
      obstacles.push({ type: 'napis', x: x + pendingFlat, text: sm[1].replace(/_/g, ' '), icon: { '^': 'up', v: 'down', '>': 'right' }[sm[2]] || null });
      continue;
    }
    const p = typeof tok === 'string' ? PATTERNS[tok] : tok;
    if (!p) throw new Error(`neznan vzorec: ${tok} (${meta.id})`);
    // ravnina pred vzorcem: vsaj razmik po intervalih hitrosti (oz. zalet na začetku odseka)
    const need = Math.max(prev ? gapBetween(prev, p) : Math.max(0, runwayFor(p) - START), p.pre || 0);
    x += Math.max(pendingFlat, need);
    pendingFlat = 0;
    // samodejna kontrolna točka pred vzorcem, ki ga lahko začneš s stopnjo 2 (po napaki)
    if (meta.autoCp !== false && x - lastCp >= CP_EVERY && p.entry[0] <= 2 && !p.noCp) {
      const at = x - Math.min(SPACING, x - lastCp) + 10;
      cps.push(at); lastCp = at;
    }
    for (const g of p.ground || []) ground.push({ ...g, x: x + g.x });
    for (const o of p.obstacles || []) {
      const q = { ...o, x: x + o.x };
      if (o.end != null) q.end = x + o.end;
      obstacles.push(q);
    }
    // oznaka za točke: vsaka luknja/voda/lava (površine in vrat niso ovire)
    for (const g of p.ground || []) if (g.t === 'gap' || g.t === 'water' || g.t === 'lava') obstacles.push({ type: 'luknja', x: x + g.x, w: g.w, t: g.t });
    used.push({ id: p.id, x, len: p.length });
    x += p.length;
    prev = p;
  }
  x += Math.max(pendingFlat, END);
  const sec = {
    id: meta.id, n: meta.n ?? 0, name: meta.name, theme: meta.theme, length: x, h0: meta.h0 | 0,
    ground, obstacles, checkpoints: [...new Set(cps)].sort((a, b) => a - b),
    targetTime: meta.targetTime ?? targetFor(x), boss: meta.boss || null, bossHits: meta.bossHits ?? null,
    pieces: used,
  };
  if (meta.boss) sec.checkpoints.push(x);   // arena šefa je vedno kontrolna točka
  return sec;
}
