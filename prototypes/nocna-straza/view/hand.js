/* Nočna straža (prototip) — roka kart (DOM). */
import { CARDS, HEROES, cardBlock } from '../rules/cards.js';
import { dataUrl } from './art.js';

const EFFECT = { cancel: '🧂 stop', swap: '⇄ zamenja', heal: '♥ +3' };
const faces = {};
const face = h => (faces[h] ??= dataUrl(h));

export const starText = n => (n > 0 ? `+${n}★` : `${n}★`.replace('-', '−'));

export function renderHand(el, s, selected, onPick) {
  el.replaceChildren(...s.hand.map(id => {
    const k = CARDS[id], why = cardBlock(s, id), b = document.createElement('button');
    b.className = `card h-${k.hero}${id === selected ? ' on' : ''}${why ? ' off' : ''}${k.star < 0 ? ' strong' : ''}`;
    b.dataset.card = id;
    const stats = EFFECT[k.kind] || `${k.dmg ? `<b>⚔${k.dmg}</b>` : ''}<b>➤${k.push}</b>`;
    b.innerHTML = `<span class="top"><img src="${face(k.hero)}" alt="${HEROES[k.hero].short}"><i class="${k.star < 0 ? 'cost' : 'gain'}">${starText(k.star)}</i></span>
      <span class="name">${k.name}</span><span class="stats">${stats}</span>${why ? `<span class="why">${why}</span>` : ''}`;
    b.onclick = () => onPick(id);
    return b;
  }));
}

/** Stalni opis karte za vrstico z navodili. */
export function cardInfo(id) {
  const k = CARDS[id], bits = [];
  if (k.dmg) bits.push(`škoda ${k.dmg}`);
  if (k.push) bits.push(`porini ${k.push}`);
  return `<b>${k.name}</b>${bits.length ? ` <em>${bits.join(', ')}</em>` : ''} · ${k.text}`;
}
