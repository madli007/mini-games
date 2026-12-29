/* =====================================================================
   ARKANA — vadbeni draft: igralec in 7 botov (tri težavnosti), nato 3 dvoboji proti botom, ki so draftali ob njem.
   Deluje brez povezave: paketki iz lokalnega semena, brez vstopnine, karte ne gredo v zbirko, isker ni (samo XP in kovanci).
   Tekoči draft je shranjen lokalno (kot tekoči dvoboj), zato preživi osvežitev strani.
   ===================================================================== */
import { newDraft, advance, pick, viewOf, seedsFrom, draftDeck, rivals, DRAFT, DRAFT_RULES } from '../draft/logic.js';
import { SEALED_RULES } from '../sealed/logic.js';
import { draftTable } from './draft.js';
import { botDuel, builder, BOTS } from './sealed.js';
import { esc } from './card.js';
import { errMsg } from './online.js';
import * as SND from '../sound.js';
import * as S from '../../../shared/storage.js';

const LEVEL = { vajenec: 'Vajenec', vesc: 'Vešč', mojster: 'Mojster' };
const N = 8, DUELS = 3;
let A = null;
export function initDraftSolo(api) { A = api; }
const key = () => `arkana:draftSolo:${A.hub.userId || 'anon'}`;
const save = d => S.save(key(), d);
const check = d => (d && d.v === 1 && d.st?.seats?.length === N && DRAFT.levels[d.level] && ['draft', 'build', 'play', 'done'].includes(d.status) ? d : null);
const nameOf = (d, s) => (s ? BOTS[s - 1] : A.hub.profile?.nickname || 'Ti');

/** Nedokončan vadbeni draft (za gumb »Nadaljuj«). */
export const hasSolo = () => { const d = check(S.load(key(), null)); return !!d && d.status !== 'done'; };

export function draftSolo() {
  const d = check(S.load(key(), null));
  if (d && d.status !== 'done') { go(d); return; }
  const lv = S.load('arkana:draftLevel', 'vesc');
  A.show(`<section class="ak-screen mg-container">
    <button class="mg-btn mg-btn--ghost mg-btn--small" data-go="back">← Dvoboj s prijatelji</button>
    <div class="mg-card mg-stack">
      <h2 class="mg-title" style="margin:0">🔁 Vadbeni draft</h2>
      <ol class="mg-small" style="margin:0;padding-left:18px">
        <li>Za mizo sediš s sedmimi boti. Vsak odpre paketek z ${DRAFT.size} kartami, vzame eno in ostanek poda sosedu.</li>
        <li>Po treh paketkih imaš <b>${DRAFT.packs * DRAFT.size} kart</b>. Iz njih in kart Osnove sestaviš deck z vsaj ${SEALED_RULES.deckMin} kartami.</li>
        <li>Odigraš ${DUELS} dvoboje proti botom, ki so draftali s tabo.</li>
      </ol>
      <p class="mg-small mg-muted" style="margin:0">Namig: drži se enega ali dveh elementov. Vadba je brezplačna; karte ne gredo v zbirko in isker ni.</p>
      <div class="mg-field"><label class="mg-label" for="akDrLv">Boti</label><select class="mg-select" id="akDrLv">${Object.entries(LEVEL).map(([k, l]) => `<option value="${k}" ${k === lv ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <button class="mg-btn mg-btn--pink mg-btn--big" data-go="start">🎴 Odpri prvi paketek</button>
    </div></section>`);
  A.app.querySelector('.ak-screen').addEventListener('click', e => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    SND.play('click');
    if (b.dataset.go === 'back') { A.duelHome(); return; }
    const level = A.app.querySelector('#akDrLv').value;
    S.save('arkana:draftLevel', level);
    const id = 'v' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
    const seats = Array.from({ length: N }, (_, i) => ({ id: i ? 'bot:' + i : 'jaz', bot: i ? level : null }));
    const n = { v: 1, id, level, status: 'draft', st: newDraft({ seats, seeds: seedsFrom(id, N), timed: false }), deck: null, res: [] };
    save(n); go(n);
  });
}

function go(d) {
  if (d.status === 'draft') table(d);
  else if (d.status === 'build') build(d);
  else if (d.status === 'play') between(d);
  else final(d);
}

function table(d) {
  A.show('<div data-dr></div>');
  const T = draftTable({
    root: A.app.querySelector('[data-dr]'), me: 'jaz', title: `Vadbeni draft · ${LEVEL[d.level]}`,
    name: id => nameOf(d, d.st.seats.findIndex(s => s.id === id)), who: id => esc(nameOf(d, d.st.seats.findIndex(s => s.id === id))),
    error: e => A.ui.toast(errMsg(e), { icon: '⚠' }),
    pick: async (no, id) => {
      if (!pick(d.st, 0, no, id)) return;
      advance(d.st, 0);
      if (d.st.done) d.status = 'build';
      save(d);
      if (!d.st.done) { T.update(viewOf(d.st, 0, 0)); return; }
      T.destroy();
      SND.play('craft');
      build(d);
    },
    leave: () => { T.destroy(); A.duelHome(); },
  });
  T.update(viewOf(d.st, 0, 0));
}

function build(d) {
  builder({ id: d.id, pool: d.st.picks[0], deck: d.deck }, { title: 'Vadbeni draft · gradnja', onSave: async deck => { d.deck = deck; d.status = 'play'; save(d); between(d); } });
}

const score = d => `<div class="ak-sealed__score">${Array.from({ length: DUELS }, (_, i) => `<span class="${d.res[i] === true ? 'is-win' : d.res[i] === false ? 'is-loss' : ''}">${d.res[i] === true ? '✓' : d.res[i] === false ? '✗' : i + 1}</span>`).join('')}</div>`;

function between(d) {
  const k = d.res.length, s = rivals(N)[k], where = ['levi sosed', 'desni sosed', 'nasproti tebe'];
  const dk = `arkana:sealedDuel:draft:${d.id}:${k}`;
  A.show(`<section class="ak-screen mg-container ak-sealed">
    <button class="mg-btn mg-btn--ghost mg-btn--small" data-go="back">← Dvoboj s prijatelji</button>
    <div class="mg-card mg-stack">
      <h2 class="mg-title" style="margin:0">🔁 Vadbeni draft</h2>
      ${score(d)}
      <p style="margin:0">Naslednji: <b>${esc(nameOf(d, s))}</b> · ${where[k]} · ${LEVEL[d.level]} (dvoboj ${k + 1}/${DUELS})</p>
      <div class="mg-row" style="gap:8px;flex-wrap:wrap">
        <button class="mg-btn mg-btn--pink" data-go="play">${S.load(dk, null) ? '▶ Nadaljuj dvoboj' : '⚔ V dvoboj'}</button>
        ${k ? '' : '<button class="mg-btn" data-go="build">🛠 Spremeni deck</button>'}
        <button class="mg-btn mg-btn--ghost" data-go="drop">Opusti draft</button>
      </div>
    </div></section>`);
  A.app.querySelector('.ak-sealed').addEventListener('click', async e => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    SND.play('click');
    if (b.dataset.go === 'back') A.duelHome();
    if (b.dataset.go === 'build') { S.remove(dk); build(d); }
    if (b.dataset.go === 'drop' && await A.ui.confirm('Vadbeni draft se zavrže. Začneš lahko novega.', { yes: 'Opusti', danger: true })) { S.remove(dk); S.remove(key()); draftSolo(); }
    if (b.dataset.go === 'play') {
      botDuel({
        key: dk, seed: `draft:${d.id}:${k}`, myDeck: d.deck, botDeckCards: draftDeck(d.st.picks[s], d.id + ':' + s), level: d.level, botName: nameOf(d, s), reason: 'vadbeni draft', rules: DRAFT_RULES,
        back: () => between(d),
        onEnd: won => { d.res.push(won); if (d.res.length >= DUELS) d.status = 'done'; save(d); go(d); },
      });
    }
  });
}

function final(d) {
  S.remove(`arkana:sealedDraft:${d.id}`);   // začasni zapis gradnje
  const w = d.res.filter(Boolean).length;
  A.show(`<section class="ak-screen mg-container ak-results"><div class="mg-card" style="text-align:center">
    <div style="font-size:54px">${w >= DUELS ? '🏆' : w ? '🎖' : '🌑'}</div>
    <h2 class="mg-title" style="margin:0">Vadbeni draft končan</h2>
    <div style="display:grid;place-items:center;margin:12px 0">${score(d)}</div>
    <p>${['Brez zmage', '1 zmaga', '2 zmagi', '3 zmage'][w]} · boti ${LEVEL[d.level]}</p>
    <div class="mg-row" style="justify-content:center;gap:8px;flex-wrap:wrap"><button class="mg-btn mg-btn--pink" data-go="again">↻ Nov draft</button><button class="mg-btn mg-btn--ghost" data-go="back">Nazaj</button></div>
  </div></section>`);
  SND.play(w >= 2 ? 'win' : 'lose');
  A.app.querySelector('.ak-results').addEventListener('click', e => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    S.remove(key());
    if (b.dataset.go === 'again') draftSolo(); else A.duelHome();
  });
}
