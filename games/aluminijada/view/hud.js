/* ALUMINIJADA — hud.js: ura, veter, zdravje ekip, orožje, omarica, gumbi in okna med igro (DOM nad platnom). */
import { OBRAT } from '../data/obrati.js';
import { WEAPON, WEAPONS } from '../data/weapons.js';
import { activeUnit, canUse } from '../engine/turn.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ammo = n => (n < 0 ? '∞' : n);
const set = (el, txt) => { if (el.textContent !== String(txt)) el.textContent = txt; };

export class Hud {
  constructor() { this.key = ''; this.hintT = 0; }
  /** Osveži prikaz; aim = trenutno namerjeni kot in moč. */
  update(s, aim, { active }) {
    const u = activeUnit(s), t = u && s.teams[u.team], w = t && WEAPON[t.w];
    const tick = Math.max(0, Math.ceil(s.clock / 60)), own = s.stage === 'poteza' || s.stage === 'umik';
    const clock = $('#hudClock');
    set(clock, own ? tick : '·'); clock.classList.toggle('is-low', s.stage === 'poteza' && tick <= 5); clock.classList.toggle('is-retreat', s.stage === 'umik');
    const wind = $('#hudWind');
    if (this.wind !== s.wind) { this.wind = s.wind; wind.querySelector('b').textContent = Math.abs(s.wind); wind.querySelector('.al-wind__l i').style.width = Math.max(0, -s.wind) * 10 + '%'; wind.querySelector('.al-wind__r i').style.width = Math.max(0, s.wind) * 10 + '%'; wind.setAttribute('aria-label', `Veter ${Math.abs(s.wind)} ${s.wind < 0 ? 'v levo' : s.wind > 0 ? 'v desno' : ''}`); }
    const teams = s.teams.map(q => [q.id, s.units.reduce((n, v) => n + (v.team === q.id && v.m !== 'ven' ? v.hp : 0), 0), s.units.filter(v => v.team === q.id && v.m !== 'ven').length, u?.team === q.id]);
    const key = JSON.stringify(teams);
    if (key !== this.key) {
      this.key = key; const max = s.cfg.hp * s.cfg.units;
      $('#hudTeams').innerHTML = teams.map(([id, hp, n, on]) => { const o = OBRAT[s.teams[id].obrat]; return `<div class="al-team ${on ? 'is-on' : ''} ${n ? '' : 'is-out'}" style="--c:${o.barva}"><b>${o.znak} ${esc(o.ime)}</b><span class="al-team__bar"><i style="width:${Math.min(100, hp / max * 100)}%"></i></span><span class="al-team__n">${hp}</span></div>`; }).join('');
    }
    const can = active && s.stage === 'poteza';
    $('#pad').classList.toggle('is-off', !active || !own);
    $('#pad').classList.toggle('is-retreat', s.stage === 'umik');
    if (!w) return;
    const wk = w.id + t.ammo[w.id] + s.salvo;
    if (this.wk !== wk) { this.wk = wk; $('#btnWeapon').innerHTML = `<span class="al-weapon__i">${w.icon}</span><span class="al-weapon__n">${esc(w.name)}</span><span class="al-weapon__a">${w.salvo ? (s.salvo || w.salvo) + '×' : ammo(t.ammo[w.id])}</span>`; }
    const roped = u.m === 'vrv';
    $('#btnFuse').classList.toggle('mg-hidden', !w.fuse); set($('#btnFuse'), `⏱ ${t.fuse} s`);
    $('#fineP').classList.toggle('mg-hidden', !w.moc);
    $('#btnFire').disabled = !can || (w.kind !== 'vrv' && u.m !== 'tla');
    set($('#btnFire'), w.kind === 'vrv' ? 'Kljuka' : w.kind === 'blizina' ? 'Udari' : 'Ogenj');
    set($('#kJump'), roped ? 'Spusti' : '⤒'); $('#kJump').classList.toggle('is-rope', roped);
    let e = (u.dir > 0 ? aim.a : 512 - aim.a) & 1023; if (e > 512) e -= 1024;
    set($('#valA'), roped ? 'vrv' : (e * 360 / 1024).toFixed(1).replace('.', ',') + '°'); set($('#valP'), Math.round(aim.p));
    if (this.hintT && performance.now() > this.hintT) { this.hintT = 0; $('#hint').classList.remove('is-on'); }
  }
  hint(txt, ms = 2200) { const h = $('#hint'); h.textContent = txt; h.classList.add('is-on'); this.hintT = performance.now() + ms; }

  /** Omarica: izbira orožja in vžigalnika. */
  armory(s, pick) {
    const el = $('#armory'), u = activeUnit(s);
    if (!el.classList.contains('mg-hidden') || !u) { this.closeArmory(); return; }
    const t = s.teams[u.team];
    el.innerHTML = `<div class="al-armory__box"><div class="al-armory__head"><b>Omarica</b><button type="button" class="al-ico" data-x aria-label="Zapri">✕</button></div><div class="al-armory__list">${WEAPONS.map((w, i) => {
      const ok = canUse(s, t.id, w), why = t.ammo[w.id] === 0 ? 'Zmanjkalo je' : s.round < w.od ? `Od ${w.od}. kroga` : w.opis;
      return `<button type="button" class="al-item ${t.w === w.id ? 'is-on' : ''}" data-w="${w.id}" ${ok ? '' : 'disabled'}><span class="al-item__i">${w.icon}</span><span class="al-item__t"><b>${esc(w.name)}</b><small>${esc(why)}</small></span><span class="al-item__a">${ammo(t.ammo[w.id])}<kbd>${i + 1}</kbd></span></button>`;
    }).join('')}</div></div>`;
    el.classList.remove('mg-hidden');
    el.onclick = e => { const b = e.target.closest('[data-w]'); if (b) pick(b.dataset.w); if (b || e.target.closest('[data-x]') || e.target === el) this.closeArmory(); };
  }
  closeArmory() { $('#armory').classList.add('mg-hidden'); }

  /** Okno čez igro; vrne element, gumbi imajo data-do. */
  over(html, on, { light = false } = {}) {
    const el = $('#over');
    el.innerHTML = html; el.classList.remove('mg-hidden'); el.classList.toggle('al-over--light', light);
    el.onclick = e => { const b = e.target.closest('[data-do]'); if (b) on[b.dataset.do]?.(); else if (light && on.start) on.start(); };
    return el;
  }
  closeOver() { $('#over').classList.add('mg-hidden'); }
  get isOver() { return !$('#over').classList.contains('mg-hidden'); }
}
export { esc };
