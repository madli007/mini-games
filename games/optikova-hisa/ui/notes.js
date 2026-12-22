/* OPTIKOVA HIŠA — notes.js: beležka s slikami pogledov (največ 8), odpre se tudi ob ključavnici. Slike ostanejo na tej napravi (IndexedDB). */
import { LENS, lensOf } from '../view/lenses.js';

const MAX = 8;
const lit = m => m.split('+').filter(x => LENS[x]);           // slika skozi par ima znaka obeh leč
const badge = m => lit(m).map(x => `<svg viewBox="0 0 24 24" style="--c:${LENS[x].color}">${LENS[x].icon}</svg>`).join('');

/* ---------- shramba slik: en zapis na igralca, { game, list } ---------- */
const db = () => new Promise((done, fail) => {
  const r = indexedDB.open('optikova-hisa', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('belezka');
  r.onsuccess = () => done(r.result); r.onerror = () => fail(r.error);
});
async function store(mode, f) {
  try {
    const d = await db();
    return await new Promise((done, fail) => {
      const t = d.transaction('belezka', mode), q = f(t.objectStore('belezka'));
      t.oncomplete = () => { d.close(); done(q.result); }; t.onerror = t.onabort = () => { d.close(); fail(t.error); };
    });
  } catch { return null; }                                 // zasebno okno: beležka deluje do osvežitve
}
/** Slike te igre (game = soba in seme) ali prazen seznam. */
export async function loadNotes(uid, game) { const v = await store('readonly', s => s.get(uid)); return v?.game === game && Array.isArray(v.list) ? v.list : []; }
export const saveNotes = (uid, game, list) => store('readwrite', s => s.put({ game, list }, uid));

/** onChange(seznam, odprta, spremenjen) */
export function createNotes(root, onChange) {
  let list = [];
  let open = false, shown = -1;
  function draw() {
    root.hidden = !open;
    if (open) fill();
    onChange(list, open, false);
  }
  function fill() {
    const n = list[shown];
    root.innerHTML = list.length ? `<div class="bar"><div class="strip">${list.map((p, i) => `<button data-i="${i}" aria-pressed="${i === shown}" aria-label="Slika ${i + 1}: ${p.name}" style="--c:${LENS[lit(p.mode)[0]]?.color || '#d8cdb8'}"><img src="${p.src}" alt=""><span>${badge(p.mode)}</span></button>`).join('')}</div>${n ? `<button data-del="${shown}" aria-label="Izbriši sliko">🗑</button>` : ''}</div>
      ${n ? `<figure><img src="${n.src}" width="${n.w}" height="${n.h}" alt="${n.name}"></figure>` : ''}`
      : '<p>Beležka je prazna. »Pripni« shrani pogled, ki ga imaš pred sabo.</p>';
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) { if (e.target.closest('figure')) { shown = -1; draw(); } return; }
    if (b.dataset.del) { list.splice(+b.dataset.del, 1); shown = -1; onChange(list, open, true); } else shown = shown === +b.dataset.i ? -1 : +b.dataset.i;
    draw();
  });
  return {
    get full() { return list.length >= MAX; },
    get open() { return open; },
    /** Izreže del platna (v pikah CSS) in ga shrani; vrne false, če je beležka polna. */
    pin(canvas, rect, mode, where, era) {
      if (list.length >= MAX) return false;
      const k = canvas.width / canvas.clientWidth, w = Math.min(760, Math.round(rect.w * k)), h = Math.round(w * rect.h / rect.w);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      cv.getContext('2d').drawImage(canvas, rect.x * k, rect.y * k, rect.w * k, rect.h * k, 0, 0, w, h);
      list.push({ w, h, src: cv.toDataURL('image/jpeg', 0.86), mode, name: `${where} · ${lit(mode).map(x => lensOf(x, era).name).join(' + ') || 'prosto oko'}` });
      draw(); onChange(list, open, true);
      return true;
    },
    /** Zamenja vse slike (nova ali nadaljevana soba). */
    set(next) { list = next; open = false; shown = -1; draw(); },
    toggle(v = !open) { open = v; shown = -1; draw(); },
  };
}
