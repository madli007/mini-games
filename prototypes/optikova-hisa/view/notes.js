/* Optikova hiša (prototip) — notes.js: beležka s slikami pogledov (največ 8), odpre se tudi ob ključavnici. */
import { LENS } from './lenses.js';

const MAX = 8;
const badge = m => (LENS[m] ? `<svg viewBox="0 0 24 24">${LENS[m].icon}</svg>` : '');

export function createNotes(root, onChange) {
  const list = [];
  let open = false, shown = -1;
  function draw() {
    root.hidden = !open;
    if (open) fill();
    onChange(list.length, open);
  }
  function fill() {
    const n = list[shown];
    root.innerHTML = list.length ? `<div class="bar"><div class="strip">${list.map((p, i) => `<button data-i="${i}" aria-pressed="${i === shown}" aria-label="Slika ${i + 1}: ${p.name}" style="--c:${LENS[p.mode]?.color || '#d8cdb8'}"><img src="${p.src}" alt="">${badge(p.mode)}</button>`).join('')}</div>${n ? `<button data-del="${shown}" aria-label="Izbriši sliko">🗑</button>` : ''}</div>
      ${n ? `<figure><img src="${n.src}" width="${n.w}" height="${n.h}" alt="${n.name}"></figure>` : ''}`
      : '<p>Beležka je prazna. »Pripni« shrani pogled, ki ga imaš pred sabo.</p>';
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) { if (e.target.closest('figure')) { shown = -1; draw(); } return; }
    if (b.dataset.del) { list.splice(+b.dataset.del, 1); shown = -1; } else shown = shown === +b.dataset.i ? -1 : +b.dataset.i;
    draw();
  });
  return {
    get full() { return list.length >= MAX; },
    get open() { return open; },
    /** Izreže del platna (v pikah CSS) in ga shrani; vrne false, če je beležka polna. */
    pin(canvas, rect, mode, where) {
      if (list.length >= MAX) return false;
      const k = canvas.width / canvas.clientWidth, w = Math.min(760, Math.round(rect.w * k)), h = Math.round(w * rect.h / rect.w);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      cv.getContext('2d').drawImage(canvas, rect.x * k, rect.y * k, rect.w * k, rect.h * k, 0, 0, w, h);
      list.push({ w, h, src: cv.toDataURL('image/jpeg', 0.86), mode, name: `${where} · ${LENS[mode]?.name || 'prosto oko'}` });
      draw();
      return true;
    },
    toggle(v = !open) { open = v; shown = -1; draw(); },
  };
}
