/* VRAŽJA GOSTILNA — view/choose.js: izbira igralca na potezi (gumbi, oznake na plošči, tipke 1–9 in presledek) za vse faze pravil. */
import { BRIDGES } from '../engine/board.js';
import { DOUBLE, DUEL, EXTRA, LOAN, SELF, act, ahead, legal, price, standings, toKey } from '../engine/game.js';
import * as B from './board.js';
import { line } from './devil.js';
import * as sound from './sound.js';
import { Quit, coin, esc, plural } from './util.js';

const $ = id => document.getElementById(id);
const MARK = 'ABCDEFGH';
const steps = n => (Number.isFinite(n) ? (n ? `do ključa ${n}` : 'ključ je tu!') : 'zdaj nedosegljiv');
const far = n => (Number.isFinite(n) ? n : '—');
let pending = null;
export const choosing = () => !!pending;

/** options: [{ html, main, at, mark, value }] → izbrana vrednost. */
export function ask(options, signal) {
  return new Promise((res, rej) => {
    const close = () => { pending = null; B.hidePicks(); $('acts').innerHTML = ''; signal.removeEventListener('abort', off); };
    const off = () => { close(); rej(new Quit()); };
    const pick = i => { if (!options[i] || pending !== pick) return; close(); sound.unlock(); sound.tone(520, 0.06); res(options[i].value); };
    if (signal.aborted) { rej(new Quit()); return; }
    signal.addEventListener('abort', off, { once: true });
    pending = pick;
    $('acts').innerHTML = options.map((o, i) => `<button class="btn${o.main ? ' main' : ''}" data-i="${i}">${o.html}</button>`).join('');
    const marks = options.map((o, i) => ({ ...o, i })).filter(o => o.at != null);
    if (marks.length) B.showPicks(marks, k => pick(marks[k].i));
  });
}
/** Enkratna priklopitev gumbov in tipk; busy() = čez mizo je odprto drugo okno. */
export function wireChoices(busy) {
  $('acts').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) pending?.(+b.dataset.i); });
  addEventListener('keydown', e => {
    if (e.repeat || !pending || busy() || e.target.closest?.('button')) return;
    if (e.key === ' ') { e.preventDefault(); pending(0); } else if (/^[1-9]$/.test(e.key)) pending(+e.key - 1);
  });
}
/** Razdalje do ključa po spremembi plošče: pri manjši mizi vsi, pri večji jaz in najboljša dva. */
export function distances(s, me) {
  const pl = standings(s), ids = s.players.map((_, i) => i);
  const show = ids.length <= 4 ? ids : [...(me >= 0 ? [me] : []), ...ids.filter(i => i !== me).sort((a, b) => pl[a] - pl[b]).slice(0, 2)];
  return show.map(i => `${i === me ? 'ti' : esc(s.players[i].name)} ${far(ahead(s, s.players[i].pos))}`).join(' · ');
}

/** Vpraša igralca na sedežu me in vrne veljavno akcijo iz legal(s). */
export async function choose(s, me, { say, signal }) {
  const list = legal(s), p = s.players[me], q = options => ask(options, signal);
  if (s.phase === 'roll') {
    const d = ahead(s, p.pos);
    say(`${line('roll')} <b>${Number.isFinite(d) ? `Do ključa: ${d}, cena: ${coin(price(s))}.` : 'Ključ je zdaj nedosegljiv.'}</b>`);
    return q(list.map(a => ({ value: a, main: !a.extra, html: a.extra ? `Dodaj kocko<small>plačaš ${coin(EXTRA)}</small>` : `Vrzi kocko${p.boost ? ' (+3)' : ''}` })));
  }
  if (s.phase === 'fork') {
    say(`Razcep! Ostane ti še ${plural(s.steps, 'korak', 'koraka', 'koraki', 'korakov')}. Kam?`);
    return q(list.map((a, i) => ({ value: a, at: a.to, mark: MARK[i], html: `Pot ${MARK[i]}<small>${steps(toKey(s, a.to))}</small>` })));
  }
  if (s.phase === 'bet') {
    say('Psst. Imam ponudbo, ki je ne moreš … no, lahko jo zavrneš.', 'laugh');
    const T = { dvojno: `Dvojno ali nič<small>50 %: +${DOUBLE} ali −${DOUBLE}</small>`, nase: `Stavi nase<small>plačaš ${SELF.stake}; če dobiš mini igro, +${SELF.win}</small>`, posojilo: `Posojilo<small>+${LOAN.get} zdaj, −${LOAN.pay} na koncu ali ob ključ</small>`, ne: 'Ne, hvala' };
    return q(list.map(a => ({ value: a, html: T[a.offer] })));
  }
  if (s.phase === 'duel') {
    say(`Dvoboj s kockami za ${coin(DUEL)}. Koga izzoveš?`, 'laugh');
    return q(list.map(a => ({ value: a, html: `${esc(s.players[a.target].name)}<small>🗝${s.players[a.target].keys} · 🪙${s.players[a.target].coins}</small>` })));
  }
  if (s.phase === 'power') {
    const T = { most: 'Prestavi most<small>spremeni bližnjico</small>', sod: 'Zapri pot<small>sod stoji en krog</small>', kljuc: 'Prestavi ključ<small>na eno od ponujenih polj</small>' };
    for (;;) {
      say(`<b>Zadnje mesto je tvoje</b>, ${line('power')}`, 'laugh');
      const kind = await q(Object.keys(T).map(k => ({ value: k, html: T[k] })));
      say(kind === 'kljuc' ? 'Kam naj gre ključ?' : kind === 'sod' ? 'Katero pot zaprem?' : 'Kam naj gre most?');
      const v = await q([...list.filter(a => a.kind === kind).map((a, i) => {
        const next = act(s, a).state; next.rule = null;          // nove razdalje, kot da bi že veljalo
        return { value: a, at: kind === 'most' ? BRIDGES[a.target] : a.target, mark: MARK[i], html: `${MARK[i]}<small>do ključa: ${distances(next, me)}</small>` };
      }), { value: null, html: '← Nazaj' }]);
      if (v) return v;
    }
  }
  return list[0];
}
