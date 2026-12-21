/* =====================================================================
   Arkana — decks/summary.js: povzetek decka za prikaz pri izbiri (element, glavna karta, krivulja ravni, slog igre).
   Čista logika brez DOM-a; računa samo iz seznama kart, zato dela enako za pripravljene in lastne decke.
   Preizkus: tests/arkana-decki.js.
   ===================================================================== */
import { CARD } from '../cards/index.js';

/** Zadnji stolpec krivulje združi ravni 7 in več. */
export const CURVE_MAX = 7;
const RARITY = ['navadna', 'redka', 'super', 'ultra'];
const known = cards => cards.map(id => CARD[id]).filter(Boolean);

/** Prevladujoči element decka (ali null). */
export function deckElement(cards) {
  const n = {};
  for (const { element: e } of known(cards)) if (e) n[e] = (n[e] || 0) + 1;
  return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
}

/** Število bitij po ravneh: [raven 1, …, raven 6, raven 7+]. */
export function deckCurve(cards) {
  const out = Array(CURVE_MAX).fill(0);
  for (const c of known(cards)) if (c.type === 'bitje' && c.level > 0) out[Math.min(c.level, CURVE_MAX) - 1]++;
  return out;
}

/** Glavna karta (id): najredkejše, nato najvišje in najmočnejše bitje; brez bitij najredkejša karta. */
export function mainCard(cards) {
  const all = known(cards), beasts = all.filter(c => c.type === 'bitje');
  const key = c => [RARITY.indexOf(c.rarity), c.level, c.atk];
  const cmp = (a, b) => { const x = key(a), y = key(b); return y[0] - x[0] || y[1] - x[1] || y[2] - x[2] || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0); };
  return (beasts.length ? beasts : all).sort(cmp)[0]?.id || null;
}

/** Posebnosti decka: učinek → oznaka in najmanjše število na 30 kart. */
const SPECIAL = [
  { action: 'damage', name: 'Neposredna škoda', min: 8 },
  { action: 'bounce', name: 'Vračanje v roko', min: 6 },
  { action: 'draw', name: 'Vlečenje kart', min: 6 },
  { action: 'heal', name: 'Zdravljenje', min: 6 },
  { action: 'revive', name: 'Vstajenje', min: 4 },
];

/** Slog igre: največ dve oznaki (drža bitij, nato najizrazitejša posebnost); 'Uravnotežen', če nič ne izstopa. */
export function deckStyle(cards) {
  const all = known(cards), beasts = all.filter(c => c.type === 'bitje');
  if (!all.length) return [];
  const per30 = n => n * 30 / all.length;
  const has = k => all.filter(c => c.keywords.includes(k)).length;
  const out = [];
  if (beasts.length) {
    const atk = beasts.reduce((a, c) => a + c.atk, 0) / beasts.length, def = beasts.reduce((a, c) => a + c.def, 0) / beasts.length;
    if (atk - def >= 350) out.push('Napad');
    else if (def >= atk * 0.95) out.push('Obramba');
  }
  const special = SPECIAL.map(s => ({ name: s.name, v: per30(all.reduce((a, c) => a + c.effects.filter(e => e.action === s.action).length, 0)) / s.min }));
  // zasede: zanke in bitja, ki pridejo obrnjena (Krinka)
  special.push({ name: 'Zanke', v: per30(all.filter(c => c.type === 'zanka').length + has('krinka')) / 10 });
  out.push(...special.filter(s => s.v >= 1).sort((a, b) => b.v - a.v).map(s => s.name));
  return out.length ? out.slice(0, 2) : ['Uravnotežen'];
}

export const deckSummary = cards => ({ element: deckElement(cards), main: mainCard(cards), curve: deckCurve(cards), style: deckStyle(cards) });
