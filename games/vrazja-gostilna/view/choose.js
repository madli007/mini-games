/* VRAŽJA GOSTILNA — view/choose.js: izbira igralca na potezi (gumbi, oznake na plošči, tipke 1–9 in presledek) za vse faze pravil. */
import { KINDS, marks } from '../engine/marks.js';
import { DUEL, EXTRA, act, ahead, legal, price, standings, toKey } from '../engine/game.js';
import { BETS, ITEMS } from '../engine/items.js';
import { again, prompt } from '../engine/lines.js';
import { itemHTML } from '../art/pictures.js';
import * as B from './board.js';
import * as sound from './sound.js';
import { Quit, coin, esc, plural } from './util.js';

const $ = id => document.getElementById(id);
const steps = n => (Number.isFinite(n) ? (n ? `do ključa ${n}` : 'ključ je tu!') : 'zdaj nedosegljiv');
const far = n => (Number.isFinite(n) ? n : '—');
let pending = null;
export const choosing = () => !!pending;

/** options: [{ html, main, off (onemogočen), cls ('b4' = štirje v vrsti, 'man' = gost pri veliki mizi, 'item' = predmet), at, mark, value }] → izbrana vrednost. */
export function ask(options, signal) {
  return new Promise((res, rej) => {
    const close = () => { pending = null; B.hidePicks(); $('acts').innerHTML = ''; signal.removeEventListener('abort', off); };
    const off = () => { close(); rej(new Quit()); };
    const pick = i => { if (!options[i] || options[i].off || pending !== pick) return; close(); sound.unlock(); sound.own.tone(520, 0.06); res(options[i].value); };
    if (signal.aborted) { rej(new Quit()); return; }
    signal.addEventListener('abort', off, { once: true });
    pending = pick;
    $('acts').innerHTML = options.map((o, i) => `<button class="btn${o.main ? ' main' : ''}${o.cls ? ' ' + o.cls : ''}" data-i="${i}"${o.off ? ' disabled' : ''}>${o.html}</button>`).join('');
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

/** Seznam gostov kot gumbi; pri večji mizi štirje v vrsti. */
const people = (s, list) => list.map(a => ({ value: a, cls: list.length > 4 ? 'man' : '', html: `<span>${esc(s.players[a.target].name)}</span><small>🗝${s.players[a.target].keys} 🪙${s.players[a.target].coins}${s.players[a.target].items.includes('cesen') ? ' 🧄' : ''}</small>` }));
const BACK = { value: null, html: '← Nazaj' };
/** Cilj predmeta: vrednost kocke, pot za sod ali gost. */
function targets(s, item, list) {
  if (item === 'kocka') return list.map(a => ({ value: a, cls: 'b4', html: `<b>${a.target}</b>` }));
  if (item === 'sod') return marks(s).map(({ a, at, mark }) => ({ value: a, at, mark, cls: 'b4', html: `Pot ${mark}` }));
  return people(s, list);
}
/** Vpraša igralca na sedežu me in vrne veljavno akcijo iz legal(s). */
export async function choose(s, me, { say, signal }) {
  const list = legal(s), p = s.players[me], q = options => ask(options, signal), hint = t => `<b>${t}</b>`;
  if (s.phase === 'roll') {
    const d = ahead(s, p.pos), quip = s.fix ? `Nabita kocka bo pokazala ${s.fix}.` : s.used ? 'Predmet je uporabljen. Zdaj pa vrzi.' : prompt(s, 'roll');
    for (;;) {
      say(`${quip} ${hint(Number.isFinite(d) ? `Do ključa: ${d}, cena: ${price(s)} 🪙` : 'Ključ je zdaj nedosegljiv.')}`);
      const next = `${p.boost ? ' (+3)' : ''}${p.wet ? ' (−3)' : ''}`;
      const v = await q([
        ...list.filter(a => a.type === 'roll').map(a => ({ value: a, main: !a.extra, html: a.extra ? `Dodaj kocko<small>plačaš ${coin(EXTRA)}</small>` : `Vrzi kocko${next}` })),
        ...p.items.map(k => { const can = list.some(a => a.item === k); return { value: { pick: k }, off: !can, cls: 'item', html: `${itemHTML(k, ITEMS[k])} ${ITEMS[k].name}<small>${k === 'cesen' ? 'deluje sam' : s.used ? 'en predmet na potezo' : can ? 'uporabi' : 'zdaj ni cilja'}</small>` }; }),
      ]);
      if (!v.pick) return v;
      say(`${hint(`${itemHTML(v.pick, ITEMS[v.pick])} ${ITEMS[v.pick].name}:`)} ${ITEMS[v.pick].short}.`, 'laugh');
      const a = await q([...targets(s, v.pick, list.filter(o => o.item === v.pick)), { ...BACK, cls: v.pick === 'kocka' || v.pick === 'sod' ? 'b4' : s.players.length > 5 ? 'man' : '' }]);
      if (a) return a;
    }
  }
  if (s.phase === 'shop') {
    say(`${again(s, 'shop')} ${hint(`Imaš ${coin(p.coins)}.${s.round === s.rounds ? ' Zadnji krog: nove poteze ne bo več.' : ''}`)}`);
    return q(list.map(a => ({ value: a, cls: 'item', html: a.item === 'ne' ? 'Nič, hvala' : `${itemHTML(a.item, ITEMS[a.item])} ${ITEMS[a.item].name} <span class="nb">· 🪙${ITEMS[a.item].price}</span><small>${ITEMS[a.item].short}</small>` })));
  }
  if (s.phase === 'fork') {
    say(`Razcep! Ostane ti še ${plural(s.steps, 'korak', 'koraka', 'koraki', 'korakov')}. Kam?`);
    return q(marks(s).map(({ a, at, mark }) => ({ value: a, at, mark, html: `Pot ${mark}<small>${steps(toKey(s, a.to))}</small>` })));
  }
  if (s.phase === 'bet') {
    for (;;) {
      say(again(s, 'bet'), 'laugh');
      const v = await q([...s.offers.map(k => ({ value: k, cls: 'item', html: `${BETS[k].icon} ${BETS[k].name}<small>${BETS[k].text}</small>` })), { value: 'ne', html: 'Ne, hvala' }]);
      if (v !== 'napoved') return list.find(a => a.offer === v);
      say('Kdo bo dobil naslednjo mini igro?', 'laugh');
      const a = await q([...people(s, list.filter(o => o.offer === v)), { ...BACK, cls: s.players.length > 5 ? 'man' : '' }]);
      if (a) return a;
    }
  }
  if (s.phase === 'duel') {
    say(`Dvoboj s kockami za ${coin(DUEL)}. Koga izzoveš?`, 'laugh');
    return q(people(s, list));
  }
  if (s.phase === 'power') {
    const T = { most: 'Prestavi most<small>spremeni bližnjico</small>', sod: 'Zapri pot<small>sod stoji en krog</small>', kljuc: 'Prestavi ključ<small>na eno od ponujenih polj</small>' };
    for (;;) {
      say(`<b>Zadnje mesto je tvoje</b>, ${prompt(s, 'power')}`, 'laugh');
      const kind = await q(Object.keys(KINDS).map(k => ({ value: k, html: T[k] })));
      say(kind === 'kljuc' ? 'Kam naj gre ključ?' : kind === 'sod' ? 'Katero pot zaprem?' : 'Kam naj gre most?');
      const v = await q([...marks(s).filter(o => o.kind === kind).map(({ a, at, mark }) => {
        const next = act(s, a).state; next.rule = null;          // nove razdalje, kot da bi že veljalo
        return { value: a, at, mark, html: `${mark}<small>do ključa: ${distances(next, me)}</small>` };
      }), BACK]);
      if (v) return v;
    }
  }
  return list[0];
}
