/* OPTIKOVA HIŠA — hud.js: vmesnik med igro: izbirnik leč, gumbi ključavnic, inventar, sporočila, beležka, namigi. */
import { ui } from '../../../shared/hub.js';
import { EXIT, HINTS, LENSES, hintsFor, inventory, itemOf, open, puzzleOf } from '../engine/room.js';
import { LENS } from '../view/lenses.js';
import { createNotes } from './notes.js';

const $ = id => document.getElementById(id);
const nameOf = (room, id) => (id === EXIT ? room.exit : puzzleOf(room, id)).name;

/** h: { lens(leča), act(dejanje), button(ime gumba), back, pin, quit, sound } */
export function createHud(h, onNotes) {
  const notes = createNotes($('notes'), (list, isOpen, changed) => { $('nNotes').textContent = list.length; $('bNotes').setAttribute('aria-pressed', isOpen); onNotes(list, changed); });
  let sayT = 0, slots = '';
  $('lenses').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) h.lens(b.dataset.m); });
  $('acts').addEventListener('click', e => { const b = e.target.closest('button'); if (b) h.button(JSON.parse(b.dataset.a)); });
  $('bBack').onclick = h.back; $('bPin').onclick = h.pin; $('bNotes').onclick = () => notes.toggle(); $('bHint').onclick = h.hint; $('bSound').onclick = h.sound; $('bQuit').onclick = h.quit;

  return {
    notes,
    say(text, ms = 3200) { $('say').textContent = text; $('say').classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => $('say').classList.remove('on'), ms); },
    hush() { clearTimeout(sayT); $('say').classList.remove('on'); },
    /** Leča, ki je igralec še nima, je prazno mesto brez imena; dokler nima nobene, izbirnika ni. */
    lenses(state, mode) {
      const html = LENSES.map((m, i) => (state.lenses.includes(m)
        ? `<button class="lens" data-m="${m}" title="Tipka ${i + 1}" style="--c:${LENS[m].color}"><svg viewBox="0 0 24 24" aria-hidden="true">${LENS[m].icon}</svg>${LENS[m].name}</button>`
        : '<span class="lens none" role="img" aria-label="Prazno mesto za steklo"></span>')).join('');
      if (html !== slots) { $('lenses').innerHTML = html; slots = html; }
      $('lenses').hidden = !state.lenses.length;
      for (const b of $('lenses').querySelectorAll('[data-m]')) b.setAttribute('aria-pressed', b.dataset.m === mode);
    },
    /** Pogled skozi okroglo okence (prizor ob koncu sobe). */
    glass(on) { $('play').classList.toggle('glass', on); },
    call(on) { $('lenses').classList.toggle('call', on); },
    /** list: [{ label, a, main, off }] ali { note } ali { read } */
    acts(list) {
      const html = list.map(x => (x.note ? `<span class="note">${ui.esc(x.note)}</span>` : x.read ? `<span class="read">${ui.esc(x.read)}</span>`
        : `<button data-a='${JSON.stringify(x.a)}' class="${x.main ? 'main' : ''}" ${x.off ? 'disabled' : ''}>${ui.esc(x.label)}</button>`)).join('');
      if (acts !== html) { $('acts').innerHTML = html; acts = html; }
    },
    main() { $('acts').querySelector('.main:not(:disabled)')?.click(); },
    inv(room, state) { $('inv').innerHTML = inventory(state).map(i => { const it = itemOf(room, i); return `<span>${it.icon} ${ui.esc(it.name)}</span>`; }).join(''); },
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
        const s = get(), n = s.hints[id], list = hintsFor(room, s, id).slice(0, n);
        const more = n < HINTS ? [{ label: n === HINTS - 1 ? 'Pokaži rešitev' : `Pokaži ${n + 1}. namig`, value: true, kind: 'primary' }] : [];
        const go = await ui.modal({ title: `Namig: ${nameOf(room, id)}`, html: n ? `<ol class="oh-hints">${list.map(t => `<li>${ui.esc(t)}</li>`).join('')}</ol>` : '<p>Namigi so trije: kam poglej, kako je povezano in rešitev. Tri zvezdice dobiš brez namigov, dve z največ dvema.</p>', actions: [{ label: 'Zapri', value: false }, ...more] });
        if (!go) return;
        ask(id);
      }
    },
  };
}
let acts = '';
