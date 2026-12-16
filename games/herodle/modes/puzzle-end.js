/* =====================================================================
   HERODLE — skupni deli ugank dneva Vsiljivec in Trak (prompt 68): statusna vrstica, začetna kartica,
   končna kartica z gumbi, klik na lik → »Dosje razkrit«.
   ===================================================================== */
import { puzzleNumber, dayLevel, levelText } from '../logic.js';
import { heroCard } from '../bonus.js';
import { shareOut, countdown } from '../share.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Statusna vrstica načina. right: HTML na desni. */
export function statusHtml(ctx, date, meta, label, right = '') {
  const prac = !!ctx.archive?.practice;
  const lvl = !prac && levelText(date);
  return `<div class="hd-status">
    <span class="hd-status__no">${prac ? '♾️' : '#' + puzzleNumber(date)}</span>
    <span class="hd-status__pool"><span aria-hidden="true">${meta.icon}</span> ${prac ? 'Vadba · ' : ''}${esc(label)}</span>
    <span class="mg-spacer"></span>
    ${lvl ? `<span class="hd-level hd-level--${dayLevel(date)}" title="Težavnost dneva (po dnevu v tednu)">${esc(lvl)}</span>` : ''}${right}</div>`;
}

/** Začetna kartica (čas začne teči šele ob »Začni«). */
export const startHtml = (icon, html, btn = 'Začni') => `<div class="hd-pstart"><span class="hd-pstart__i" aria-hidden="true">${icon}</span>${html}
  <button type="button" class="mg-btn mg-btn--primary mg-btn--big" data-a="start">${esc(btn)}</button></div>`;

/** Ime lika kot gumb, ki odpre njegov dosje. */
export const nameBtn = (ctx, id, cls = '') => {
  const h = ctx.byId.get(id);
  return `<button type="button" class="hd-gr__name ${cls}" data-card="${esc(id)}" style="--c:${h?.color || '#888'}">${esc(h?.name || id)}</button>`;
};

/** Poslušalec za [data-card] (pripni na koren načina). */
export function onCardClick(ctx, e) {
  const b = e.target.closest('[data-card]');
  const h = b && ctx.byId.get(b.dataset.card);
  if (h) ctx.ui.modal({ title: h.name, html: heroCard(h, ctx.byId), actions: [{ label: 'Zapri', value: null }] });
}

/**
 * Končna kartica: naslov, vrstice kvadratkov, gumbi (deli, statistika, naslednji način, deli vse / nova vadba).
 * @param {HTMLElement} el
 * @param {{ctx:any, id:string, ok:boolean, title:string, rows:string[], text:string, hint?:string, timers:number[]}} o
 */
export function renderEnd(el, { ctx, id, ok, title, rows, text, hint = '', timers }) {
  const arch = !!ctx.archive, prac = !!ctx.archive?.practice;
  const next = arch ? null : ctx.nextMode?.(id);
  el.innerHTML = `<section class="hd-endcard ${ok ? 'ok' : 'lost'}">
    <div class="hd-end__title">${title}</div>
    <div class="hd-gr__share" aria-label="Rezultat">${rows.map(r => `<div>${r}</div>`).join('')}</div>
    ${hint ? `<p class="mg-small mg-muted">${hint}</p>` : ''}
    ${arch || !ctx.dayStats ? '' : '<div class="hd-ds" data-ds></div>'}
    ${arch ? '' : '<div class="hd-end__next">Nova uganka čez <b class="hd-cd">--:--:--</b></div>'}
    <div class="hd-end__btns">
      ${prac ? '<button type="button" class="mg-btn mg-btn--primary" data-act="practice">♾️ Nova uganka</button>'
        : '<button type="button" class="mg-btn mg-btn--primary" data-act="share">📤 Deli rezultat</button>'}
      ${arch ? '' : '<button type="button" class="mg-btn mg-btn--cyan" data-act="stats">📊 Statistika</button>'}
      ${next ? `<button type="button" class="mg-btn mg-btn--ghost" data-act="next">Naslednji način → ${next.icon} ${esc(next.label)}</button>` : ''}
      ${!arch && ctx.shareAll ? '<button type="button" class="mg-btn mg-btn--ghost" data-act="all">📋 Deli vse današnje</button>' : ''}
    </div></section>`;
  const top = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  const on = (a, fn) => el.querySelector(`[data-act="${a}"]`)?.addEventListener('click', fn);
  const cd = el.querySelector('.hd-cd');
  if (cd) countdown(cd, ctx.util, timers);
  const ds = el.querySelector('[data-ds]');
  if (ds) ctx.dayStats(ds, id);
  on('practice', () => { top(); ctx.archive.onNext(); });
  on('share', () => shareOut(ctx.ui, text));
  on('stats', () => ctx.openStats(id));
  on('next', () => { ctx.goMode(next.id); top(); });
  on('all', () => ctx.shareAll());
}
