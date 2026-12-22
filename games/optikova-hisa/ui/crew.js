/* OPTIKOVA HIŠA — crew.js: co-op vmesnik: soigralci in pri čem so, kratka obvestila, predlog menjave leč. */
import { ui } from '../../../shared/hub.js';
import { EXIT, HINTS, itemOf, puzzleOf } from '../engine/room.js';
import { canSwap, lensesOf } from '../net/lenses.js';
import { lensOf } from '../view/lenses.js';

const $ = id => document.getElementById(id);
export const COLORS = ['#5ec8ff', '#ff9f5a', '#8fe388', '#ff8fd0'];

/** n() → vozlišče (net/protocol.js), me = moj id, spotName(id) → ime mesta v odprti sobi, era() → leto sobe, choice(id) → izbira konca. */
export function createCrew({ n, me, spotName, era, choice }) {
  const lens = l => lensOf(l, era()), lensHTML = l => `<span class="glassy" style="--c:${lens(l).color}"><svg viewBox="0 0 24 24" aria-hidden="true">${lens(l).icon}</svg>${lens(l).name}</span>`;
  const who = id => n().who[id] || { nickname: 'Igralec' }, name = id => who(id).nickname, color = id => COLORS[Math.max(0, n().roster.findIndex(r => r[0] === id)) % COLORS.length];
  let shown = '', bar = '';
  function feed(text, ms = 5000, by = null) {
    const el = document.createElement('p');
    el.textContent = text; if (by) el.style.setProperty('--c', color(by));
    $('feed').append(el);
    while ($('feed').children.length > 2) $('feed').firstChild.remove();
    setTimeout(() => el.remove(), ms);
  }
  $('offer').onclick = e => { const b = e.target.closest('button'); if (b) { n().act({ t: 'answer', yes: b.dataset.yes === '1' }); $('offer').hidden = true; bar = '…'; } };

  /** Kaj je naredil kdo drug (ali jaz, kjer sicer ni odziva). Brez podatkov, ki jih nosijo leče. */
  function tell(e, room) {
    const mine = e.by === me, N = name(e.by), of = id => (id === EXIT ? room.exit : puzzleOf(room, id)).name, say = t => feed(t, 5000, e.by);
    if (e.t === 'swap') return void (mine || e.to === me ? null : say(`${N} in ${name(e.to)}: stekli zamenjani.`));
    if (e.t === 'declined') return void (e.to === me ? say(`${N}: menjave ni bilo.`) : null);
    if (e.t === 'busy') return void (mine ? say('Ena menjava že čaka na odgovor.') : null);
    if (e.t === 'offer') return void (mine ? say(`Predlog je poslan: ${name(e.to)}.`) : null);
    if (e.t === 'away') return say(`${N}: ni povezave. Stekla so razdeljena med ostale.`);
    if (e.t === 'back') return say(`${N} je spet tu. Stekla so razdeljena na novo.`);
    if (e.t === 'vote') return say(`${mine ? 'Tvoja izbira' : N}: ${choice(e.choice).short}. ${n().roster.every(([id, away]) => away || n().votes[id] === e.choice) ? '' : 'Vsi morate izbrati isto.'}`);
    if (mine) return;
    if (e.t === 'take') say(`${N}: v rokah je ${itemOf(room, e.item).name.toLowerCase()}.`);
    if (e.t === 'use') say(`${N}: ${itemOf(room, e.item).name.toLowerCase()} je na svojem mestu.`);
    if (e.t === 'solved') say(`${N}: ${of(e.id)} – odprto!`);
    if (e.t === 'glass') say(`${N}: peta leča je v okvirju.`);
    if (e.t === 'pause') say(`${of(e.id)}: trije napačni poskusi, kratek premor.`);
    if (e.t === 'hint') say(`${N}: odprt je namig ${e.level ?? ''}/${HINTS} (${of(e.id)}). Prebereš ga pod 💡.`);
  }
  function draw() {
    const N = n();
    const html = N.roster.filter(r => r[0] !== me).map(([id, away]) => { const s = N.whereIs(id), v = N.votes[id]; return `<span class="${away ? 'off' : ''}" style="--c:${color(id)}">${ui.avatar(who(id), 'sm')}<span><b>${ui.esc(name(id))}</b><small>${ui.esc(away ? 'ni povezave' : v ? `${choice(v).icon} ${choice(v).short}` : (s && spotName(s)) || 'gleda sobo')}</small></span></span>`; }).join('');
    if (html !== shown) { $('crew').innerHTML = html; shown = html; }
    const o = N.offers.find(x => x.to === me), left = o ? Math.ceil((o.until - N.time) / 1000) : 0, next = o ? `${o.by}${o.give}${o.want}${o.until}` : '';
    if (next !== bar) {
      bar = next; $('offer').hidden = !o;
      if (o) $('offer').innerHTML = `<p><b>${ui.esc(name(o.by))}</b> predlaga menjavo: dobiš ${lensHTML(o.give)}, daš ${lensHTML(o.want)}</p><div><button data-yes="0">Ne</button><button class="main" data-yes="1">Zamenjaj <small></small></button></div>`;
    }
    const s = o && $('offer').querySelector('small'); if (s) s.textContent = `${left} s`;
  }
  /** Dotik tuje leče: izberi, katero svojo ponudiš. */
  async function ask(want) {
    const N = n(), to = N.roster.find(([id, away]) => !away && id !== me && N.own[want]?.includes(id) && lensesOf(N.own, me).some(l => canSwap(N.own, me, id, l, want)))?.[0];
    if (!to) { feed('Tega stekla zdaj ni mogoče zamenjati.'); return; }
    const give = await ui.modal({
      title: `Menjava: ${lens(want).name}`, html: `<p>Steklo ima ${ui.esc(name(to))}. Kaj ponudiš v zameno?</p>`,
      actions: [{ label: 'Prekliči', value: null }, ...lensesOf(N.own, me).filter(l => canSwap(N.own, me, to, l, want)).map(l => ({ label: lens(l).name, value: l, kind: 'primary' }))],
    });
    if (give) n().act({ t: 'swap', to, give, want });
  }
  return {
    feed, tell, draw, ask, color, name,
    show(on) { $('crew').hidden = $('coop').hidden = !on; $('play').classList.toggle('coop', on); if (!on) { $('feed').replaceChildren(); $('crew').replaceChildren(); $('offer').hidden = true; shown = bar = ''; } },
  };
}
