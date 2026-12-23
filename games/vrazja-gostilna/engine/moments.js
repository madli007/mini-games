/* VRAŽJA GOSTILNA — engine/moments.js: najboljši trenutki partije iz dogodkov, za podelitev na TV-ju. Brez DOM. */
import { ahead, standings } from './game.js';
import { PAWN } from './items.js';

const count = (n, one, two, few, many) => `${n} ${n === 1 ? one : n === 2 ? two : n < 5 ? few : many}`;
/** Trenutki enega koraka: [{ kind, w (teža), round, player, icon, text }]; prev = stanje pred korakom. */
export function momentsOf(prev, events) {
  const s = structuredClone(prev), out = [], keys = {}, name = i => s.players[i].name;
  const add = (kind, w, player, icon, text) => out.push({ kind, w, round: s.round, player, icon, text });
  const first = () => { const p = standings(s); return p.indexOf(1); };
  for (const e of events) {
    const p = s.players[e.player];
    if (e.type === 'round') s.round = e.round;
    if (e.type === 'step') p.pos = e.to;
    if (e.type === 'coins') p.coins = e.coins;
    if (e.type === 'swap') { const a = s.players[e.a], b = s.players[e.b]; [a.pos, b.pos] = [b.pos, a.pos]; }
    if (e.type === 'rule') s.rule = e.rule;
    if (e.type === 'bet' && e.keys != null) { p.keys = e.keys; add('zastava', 5, e.player, '🗝', `${name(e.player)}: ključ v zastavljalnico za ${PAWN} cekinov`); }
    if (e.type === 'block') add('cesen', 6.5, e.player, '🧄', `${name(e.player)}: česen odbije napad (${name(e.by)})`);
    if (e.type === 'guess' && e.won) add('napoved', 6, e.player, '🔮', `${name(e.player)}: pravilna napoved zmagovalca (${name(e.target)})`);
    if (e.type === 'dice' && e.total >= 12) add('met', 3 + e.total / 100, e.player, '🎲', `${name(e.player)}: ${e.total} korakov z enim metom`);
    if (e.type === 'poor' && e.missing <= 2) add('revez', 6 - e.missing, e.player, '🪙', `${name(e.player)}: do ključa ${e.missing === 1 ? 'je zmanjkal 1 cekin' : 'sta zmanjkala 2 cekina'}`);
    if (e.type === 'self' && e.won) add('nase', 8, e.player, '😎', `${name(e.player)}: stava nase in zmaga v mini igri`);
    if (e.type === 'key') {
      const was = first();
      p.keys = e.keys; keys[e.player] = (keys[e.player] || 0) + 1;
      if (keys[e.player] === 2) add('dva', 10, e.player, '🗝', `${name(e.player)}: dva ključa v eni potezi`);
      else if (s.round === s.rounds && first() !== was) add('zadnji', 7, e.player, '🗝', `${name(e.player)}: v zadnjem krogu s ključem v vodstvo`);
    }
    if (e.type === 'chest') {
      if (e.why === 'poraženec') {
        const near = s.players.map((q, i) => ({ i, d: ahead(s, q.pos) })).filter(o => o.i !== e.player && o.d <= 3).sort((a, b) => a.d - b.d)[0];
        if (near) add('izpred-nosu', 9 - near.d, e.player, '😈', `${name(e.player)} prestavi ključ izpred nosu: ${name(near.i)}, še ${count(near.d, 'korak', 'koraka', 'koraki', 'korakov')}`);
      }
      s.chest = e.to;
    }
    if (e.type === 'debt') { p.keys = e.keys; if (e.lost) add('dolg', 9, e.player, '📜', `${name(e.player)}: posojilo je odneslo ključ`); }
    if (e.type === 'award') { const was = first(); p.keys = e.keys; if (first() !== was) add('nagrada', 9.5, e.player, '🏆', `${name(e.player)}: vragova nagrada je obrnila vrstni red`); }
  }
  return out;
}
/** Največ n trenutkov različnih vrst, po vrsti, kot so se zgodili. */
export function best(list, n = 3) {
  const seen = new Set();
  return list.map((m, i) => ({ m, i })).sort((a, b) => b.m.w - a.m.w || a.i - b.i).filter(({ m }) => !seen.has(m.kind) && seen.add(m.kind)).slice(0, n).sort((a, b) => a.i - b.i).map(o => o.m);
}
