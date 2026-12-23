/* ALUMINIJADA — podelitev.js: lestvica strani in nagrade tekme iz statistike motorja (čista logika). */
import { OBRAT } from '../data/obrati.js';

export const imeEkipe = t => t.ime || OBRAT[t.obrat].ime;
/** [{ stran, mesto, padla, ekipe: [ekipa motorja …] }] od prve do zadnje; hkrati izločeni si mesto delijo. */
export function lestvica(s) {
  const out = s.strani.map(q => { const ekipe = q.ekipe.map(t => s.teams[t]).sort((a, b) => b.st.dmg - a.st.dmg || a.id - b.id); return { stran: q.id, ekipe, padla: ekipe.some(t => t.padla == null) ? Infinity : Math.max(...ekipe.map(t => t.padla)) }; });
  out.sort((a, b) => b.padla - a.padla || a.stran - b.stran);
  out.forEach((q, i) => { q.mesto = i && out[i - 1].padla === q.padla ? out[i - 1].mesto : i + 1; });
  return out;
}
/** Nagrade: samo tiste, ki jih je kdo res dosegel. */
export function nagrade(s) {
  const top = f => s.teams.reduce((a, b) => (f(b) > f(a) ? b : a)), out = [];
  const add = (ikona, naslov, f, opis) => { const t = top(f), v = f(t); if (v > 0) out.push({ ikona, naslov, ekipa: t.id, kdo: imeEkipe(t), vrednost: opis(v) }); };
  add('🎯', 'Najboljši strelec', t => t.st.dmg, v => v + ' škode');
  add('💥', 'Največ v eni potezi', t => t.st.naj, v => v + ' škode');
  if (s.rek) { const u = s.units[s.rek.u]; out.push({ ikona: '🕊️', naslov: 'Najdaljši let', ekipa: u.team, kdo: `${u.name} (${imeEkipe(s.teams[u.team])})`, vrednost: s.rek.d + ' enot' }); }
  add('🙈', 'Največ škode sebi', t => t.st.self, v => v + ' škode');
  add('📦', 'Skladiščnik', t => t.st.zab, v => (v === 1 ? '1 zaboj' : v === 2 ? '2 zaboja' : v < 5 ? v + ' zaboji' : v + ' zabojev'));
  return out;
}
