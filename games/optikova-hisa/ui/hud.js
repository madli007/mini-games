/* OPTIKOVA HIŠA — hud.js: vmesnik med igro: izbirnik leč, gumbi ključavnic, inventar, sporočila, beležka, namigi. */
import { ui } from '../../../shared/hub.js';
import { EXIT, HINTS, LENSES, hintsFor, inventory, itemOf, open, puzzleOf } from '../engine/room.js';
import { LENS, lensOf } from '../view/lenses.js';
import { createNotes } from './notes.js';

const $ = id => document.getElementById(id);
const nameOf = (room, id) => (id === EXIT ? room.exit : puzzleOf(room, id)).name;

const HOLD = 420;                                                // dolg pritisk na lečo (ms)

/** h: { lens(leča), stack(leča) zloži čez vklopljeno, split() razdruži, ask(tuja leča), act(dejanje), button(ime gumba), back, pin, quit, sound, tell(predmet) pove, kaj držim } */
export function createHud(h, onNotes) {
  const notes = createNotes($('notes'), (list, isOpen, changed) => { $('nNotes').textContent = list.length; $('bNotes').setAttribute('aria-pressed', isOpen); onNotes(list, changed); });
  let sayT = 0, slots = '', holdT = 0, held = false;
  const clasp = Object.assign(document.createElement('div'), { id: 'clasp', hidden: true });
  $('lenses').addEventListener('pointerdown', e => { const b = e.target.closest('[data-m]'); clearTimeout(holdT); held = false; if (b && e.button === 0) holdT = setTimeout(() => { held = true; h.stack(b.dataset.m); }, HOLD); });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $('lenses').addEventListener(t, () => clearTimeout(holdT));
  $('lenses').addEventListener('contextmenu', e => e.preventDefault());
  $('lenses').addEventListener('click', e => { if (held) { held = false; return; } const b = e.target.closest('[data-m]'); if (e.target.closest('#clasp')) h.split(); else if (b) h.lens(b.dataset.m); else if (e.target.closest('[data-w]')) h.ask(e.target.closest('[data-w]').dataset.w); });
  $('acts').addEventListener('click', e => { const b = e.target.closest('button'); if (b) h.button(JSON.parse(b.dataset.a)); });
  $('inv').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) h.tell(b.dataset.i); });
  $('bBack').onclick = h.back; $('bPin').onclick = h.pin; $('bNotes').onclick = () => notes.toggle(); $('bHint').onclick = h.hint; $('bSound').onclick = h.sound; $('bQuit').onclick = h.quit;

  /** Okno z že odprtimi namigi; vrne true, če igralec hoče naslednjega. */
  function ladder(name, list, n, rule) {
    const more = n < HINTS ? [{ label: n === HINTS - 1 ? 'Pokaži rešitev' : `Pokaži ${n + 1}. namig`, value: true, kind: 'primary' }] : [];
    return ui.modal({ title: `Namig: ${name}`, html: n ? `<ol class="oh-hints">${list.slice(0, n).map(t => `<li>${ui.esc(t)}</li>`).join('')}</ol>` : `<p>Namigi so trije: kam poglej, kako je povezano in rešitev.${rule}</p>`, actions: [{ label: 'Zapri', value: false }, ...more] });
  }

  return {
    notes,
    say(text, ms = 3200) { $('say').textContent = text; $('say').classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => $('say').classList.remove('on'), ms); },
    hush() { clearTimeout(sayT); $('say').classList.remove('on'); },
    /** Leča, ki je igralec še nima, je prazno mesto brez imena; dokler nima nobene, izbirnika ni.
        V co-opu (net) so tuje leče vidne z avatarjem imetnika: dotik predlaga menjavo, vklopiti jih ni mogoče.
        era = leto sobe (ime rumenega stekla); pick = moji leči; mate = { lens, name } soigralčeva leča, zložena čez mojo. Med zloženima lečama je spona. */
    lenses(state, pick, net = null, mate = null, era = 0) {
      const nm = l => lensOf(l, era).name, mine = net ? net.lenses() : state.lenses, face = `viewBox="0 0 24 24" aria-hidden="true"`;
      const html = LENSES.map((m, i) => (mine.includes(m)
        ? `<button class="lens" data-m="${m}" title="Tipka ${i + 1}" style="--c:${LENS[m].color}"><svg ${face}>${LENS[m].icon}</svg>${nm(m)}</button>`
        : net && state.lenses.includes(m)
          ? `<button class="lens theirs" data-w="${m}" style="--c:${LENS[m].color}" aria-label="${nm(m)}, ima: ${ui.esc(net.holders(m).map(p => p.nickname).join(', '))}. Predlagaj menjavo."><svg ${face}>${LENS[m].icon}</svg><span>${nm(m)}</span><i>${net.holders(m).map(p => ui.avatar(p, 'sm')).join('')}</i></button>`
          : '<span class="lens none" role="img" aria-label="Prazno mesto za steklo"></span>')).join('');
      if (html !== slots) { $('lenses').innerHTML = html; $('lenses').append(clasp); slots = html; }
      $('lenses').hidden = !state.lenses.length || !!net?.watch; $('bHint').hidden = !!net?.watch;
      for (const b of $('lenses').querySelectorAll('[data-m]')) b.setAttribute('aria-pressed', pick.split('+').includes(b.dataset.m));
      const two = mate ? [pick, mate.lens] : pick.split('+'), at = two.map(m => LENSES.indexOf(m)).sort((a, b) => a - b), on = two.length > 1;
      $('lenses').classList.toggle('pair', on); clasp.hidden = !on;
      if (!on) return;
      clasp.style.setProperty('--a', at[0]); clasp.style.setProperty('--b', at[1]);
      const inside = mate ? `<span>${ui.esc(mate.name)}: ${nm(mate.lens)}</span>` : '<button aria-label="Razdruži stekli">🔗 Razdruži</button>';
      if (clasp.innerHTML !== inside) clasp.innerHTML = inside;
    },
    /** Čas dnevne sobe z dodatkom za namige (besedilo ali null). */
    clock(text) { $('clock').hidden = !text; if (text && $('clock').textContent !== text) $('clock').textContent = text; },
    /** Rob držala za hip zdrsne čez zaslon (menjava stekla). */
    edge() { const e = $('edge'); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); },
    /** Pogled skozi okroglo okence (prizor ob koncu sobe). */
    glass(on) { $('play').classList.toggle('glass', on); },
    /** Rumeno steklo: enkrat obrne peščeno uro ('turn') ali za hip utripne ('blink'), ker se je v drugem času nekaj spremenilo. */
    nudge(how) { const b = $('lenses').querySelector('[data-m=preteklost], [data-w=preteklost]'); if (!b) return; b.classList.remove('turn', 'blink'); void b.offsetWidth; b.classList.add(how); },
    call(on) { $('lenses').classList.toggle('call', on); },
    /** list: [{ label, a, main, off, who: [kdo je to izbral] }] ali { note } ali { read } */
    acts(list) {
      const html = list.map(x => (x.note ? `<span class="note">${ui.esc(x.note)}</span>` : x.read ? `<span class="read">${ui.esc(x.read)}</span>`
        : `<button data-a='${JSON.stringify(x.a)}' class="${x.main ? 'main' : ''} ${x.who ? 'end' : ''}" ${x.off ? 'disabled' : ''}>${ui.esc(x.label)}${x.who?.length ? `<small>${ui.esc(x.who.join(', '))}</small>` : ''}</button>`)).join('');
      if (acts !== html) { $('acts').innerHTML = html; acts = html; }
    },
    main() { $('acts').querySelector('.main:not(:disabled)')?.click(); },
    inv(room, state) { $('inv').innerHTML = inventory(state).map(i => { const it = itemOf(room, i); return `<button data-i="${i}">${it.icon} ${ui.esc(it.name)}</button>`; }).join(''); },
    focus(on) { $('bBack').hidden = !on; $('bQuit').hidden = !!on; },
    sound(muted) { $('bSound').textContent = muted ? '🔇' : '🔊'; $('bSound').setAttribute('aria-label', muted ? 'Vklopi zvok' : 'Izklopi zvok'); },
    /** Prosti del zaslona: odprta beležka na telefonu zavzame vrh, zato se pogled od blizu umakne podnjo. */
    free: focus => ({ top: focus && !$('notes').hidden && innerWidth < 760 ? $('notes').getBoundingClientRect().bottom + 4 : $('top').offsetHeight + 4, bottom: $('bottom').offsetHeight + 4 }),
    spots(list, enter) {
      $('spots').replaceChildren(...list.map(s => { const b = document.createElement('button'); b.textContent = s.name; b.onclick = () => { enter(s.id); b.blur(); }; return b; }));
    },
    /** Namigi: če je odprtih ugank več, igralec izbere, za katero. get() vrne trenutno stanje, ask(id) zahteva naslednji namig. */
    async hints(room, get, ask) {
      const ids = open(room, get());
      if (!ids.length) return;
      let id = ids[0];
      if (ids.length > 1) id = await ui.modal({ title: 'Namig', html: '<p>Za kaj potrebuješ namig?</p>', actions: ids.map(i => ({ label: `${nameOf(room, i)}${get().hints[i] ? ` (${get().hints[i]}/${HINTS})` : ''}`, value: i, kind: 'primary' })) });
      while (id) {
        const s = get();
        if (!await ladder(nameOf(room, id), hintsFor(room, s, id), s.hints[id], room.daily ? ' Vsak doda času eno minuto.' : ' Tri zvezdice dobiš brez namigov, dve z največ dvema.')) return;
        await ask(id);
        if (!open(room, get()).includes(id)) return;
      }
    },
    /** Namigi za drobec ob obisku: get() → { hints, found }, ask() odpre naslednjega. Na zvezdice ne vplivajo. */
    async shardHints(name, list, get, ask) { while (await ladder(name, list, get().hints, ' Na zvezdice ne vplivajo.')) ask(); },
  };
}
let acts = '';
