/* ALUMINIJADA — hud.js: ura, veter, zdravje ekip, orožje, omarica, gumbi in okna med igro (DOM nad platnom). */
import { OBRAT, STRANI } from '../data/obrati.js';
import { SKUPINE, WEAPON, WEAPONS } from '../data/weapons.js';
import { activeUnit, canUse, isTeamGame } from '../engine/turn.js';
import { najHp } from '../engine/unit.js';
import { zaNaprej } from '../play/cakanje.js';
import { Fokus } from './fokus.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ammo = n => (n < 0 ? '∞' : n);
/** Oznaka strani: črka v barvi strani. */
export const znakStrani = i => `<i class="al-stran" style="--s:${STRANI[i].barva}">${STRANI[i].znak}</i>`;
const set = (el, txt) => { if (el.textContent !== String(txt)) el.textContent = txt; };

export class Hud {
  constructor() { this.key = ''; this.hintT = 0; this.fOkno = new Fokus($('#over')); this.fOmara = new Fokus($('#armory')); $('#bralnik').textContent = ''; }
  /** Osveži prikaz; aim = trenutno namerjeni kot in moč. */
  update(s, aim, { active, polni = false }) {
    const u = activeUnit(s), t = u && s.teams[u.team], w = t && WEAPON[t.w];
    const tick = Math.max(0, Math.ceil(s.clock / 60)), own = s.stage === 'poteza' || s.stage === 'umik';
    const clock = $('#hudClock'), voz = s.dej?.v ? s.dej : null, vtik = voz ? Math.max(0, Math.ceil(voz.t / 60)) : 0;      // med vožnjo ura kaže čas vozila
    set(clock, voz ? vtik : own ? ((s.cfg.vadba || s.misija?.str) && s.stage === 'poteza' ? '∞' : tick) : '·'); clock.classList.toggle('is-voz', !!voz); clock.classList.toggle('is-low', voz ? vtik <= 3 : s.stage === 'poteza' && tick <= 5 && !s.cfg.vadba && !s.misija?.str); clock.classList.toggle('is-retreat', s.stage === 'umik');
    const wind = $('#hudWind');
    if (this.wind !== s.wind) {
      this.wind = s.wind; const n = Math.abs(s.wind);
      wind.querySelector('b').textContent = n; wind.classList.toggle('is-left', s.wind < 0);
      wind.querySelectorAll('.al-wind__a i').forEach((e, i) => e.classList.toggle('is-on', n > i * 2));
      wind.setAttribute('aria-label', n ? `Veter ${n} v ${s.wind < 0 ? 'levo' : 'desno'}` : 'Brez vetra');
    }
    const do_ = s.cfg.voda - s.round, tek = s.karta.tekocina === 'talina' ? 'talina' : 'voda', krog = s.misija?.str ? 'brez ure' : s.cfg.vadba ? 'vadba' : !s.cfg.voda ? s.round + '. krog' : do_ < 0 ? tek + ' raste!' : do_ < 3 ? `${tek} čez ${do_ + 1}` : s.round + '. krog';
    set($('#hudKrog'), krog); $('#hudKrog').classList.toggle('is-voda', !s.cfg.vadba && !!s.cfg.voda && do_ < 1);
    const ekipna = isTeamGame(s), teams = (ekipna ? [...s.teams].sort((a, b) => a.stran - b.stran || a.id - b.id) : s.teams).map(q => [q.id, s.units.filter(v => v.team === q.id).map(v => (v.m === 'ven' ? 0 : v.hp)), u?.team === q.id ? u.id : -1]);
    const key = JSON.stringify([teams, this.boti]);
    if (key !== this.key) {
      this.key = key; const el = $('#hudTeams');
      const ids = s.teams.map(t => t.obrat + t.ime + t.stran + (this.boti?.[t.id] ? 'b' : '')).join();
      if (el.childElementCount !== teams.length || this.ids !== ids) {
        this.ids = ids; el.classList.toggle('is-many', teams.length > 4); el.classList.toggle('is-most', teams.length > 6);
        el.style.setProperty('--vrst', Math.ceil(teams.length / 2)); el.innerHTML = teams.map(([id, hp]) => { const o = OBRAT[s.teams[id].obrat]; return `<div class="al-team" data-ekipa="${id}" style="--c:${o.barva}"><b>${ekipna ? znakStrani(s.teams[id].stran) : ''}${o.znak}&#xFE0E; <s>${esc(s.teams[id].ime || o.ime)}</s>${this.boti?.[id] ? '<em title="Bot">🤖</em>' : ''}</b><span class="al-team__bar">${hp.map(() => '<i><u></u></i>').join('')}</span><span class="al-team__n"></span></div>`; }).join('');
      }
      teams.forEach(([, hp, on], i) => {
        const e = el.children[i], sum = hp.reduce((a, b) => a + b, 0), mine = s.units.filter(v => v.team === teams[i][0]);
        e.classList.toggle('is-on', on >= 0); e.classList.toggle('is-out', !sum); set(e.querySelector('.al-team__n'), sum);
        e.querySelectorAll('.al-team__bar i').forEach((b, k) => { b.firstElementChild.style.width = Math.min(100, hp[k] / najHp(s, mine[k]) * 100) + '%'; b.classList.toggle('is-on', mine[k].id === on); });
      });
    }
    const can = active && s.stage === 'poteza';
    $('#pad').classList.toggle('is-off', !active || !own);
    $('#pad').classList.toggle('is-retreat', s.stage === 'umik');
    $('#pad').classList.toggle('is-brez', !w && !!s.misija); if (!w) { if (this.hintT && performance.now() > this.hintT) { this.hintT = 0; $('#hint').classList.remove('is-on'); } if (u) set($('#kJump'), '⤒'); return; }
    const wk = w.id + t.ammo[w.id] + s.salvo;
    if (this.wk !== wk) { this.wk = wk; $('#btnWeapon').innerHTML = `<span class="al-weapon__i">${w.icon}</span><span class="al-weapon__n">${esc(w.name)}</span><span class="al-weapon__a">${w.salvo ? (s.salvo || w.salvo) + '×' : ammo(t.ammo[w.id])}</span>`; const n = t.ammo[w.id]; $('#btnWeapon').setAttribute('aria-label', `Orožje: ${w.name}, ${n < 0 ? 'neomejeno' : 'zaloga ' + n}. Odpri omarico`); }
    const roped = u.m === 'vrv';
    $('#btnFuse').classList.toggle('mg-hidden', !w.fuse); $('#btnFuse').disabled = !!s.misija?.str?.cas; if (this.vzig !== t.fuse) { this.vzig = t.fuse; set($('#btnFuse'), `⏱ ${t.fuse} s`); $('#btnFuse').setAttribute('aria-label', `Vžigalnik ${t.fuse} s, zamenjaj`); }
    const leti = !!voz && !!w.voz?.leti; $('#pad').classList.toggle('is-let', leti); $('#pad').classList.toggle('is-voz', !!voz);
    $('#fineP').classList.toggle('mg-hidden', !w.moc); $('#fineA').classList.toggle('mg-hidden', !roped && !leti && ((w.cilj && w.cilj !== 'lega') || ['odlozeno', 'stanje', 'padalo', 'vozilo'].includes(w.kind)));
    $('#btnFire').disabled = !can || !!s.caka || (voz ? !!voz.brez : w.kind === 'padalo' ? u.m === 'pada' : w.kind !== 'vrv' && u.m !== 'tla');
    const napis = polni ? 'Ustreli' : voz ? 'Raznesi' : s.dej ? 'Ustavi' : w.gumb || 'Ogenj'; set($('#btnFire'), napis); $('#btnFire').classList.toggle('is-dolg', napis.length > 7);
    set($('#kJump'), roped ? 'Spusti' : u.m === 'pada' ? 'Odpni' : '⤒'); $('#kJump').classList.toggle('is-rope', roped || u.m === 'pada');
    let e = (u.dir > 0 ? aim.a : 512 - aim.a) & 1023; if (e > 512) e -= 1024; if (w.rov) e = Math.max(-w.rov.kot, Math.min(w.rov.kot, e));
    if (aim.t && !roped) e = (aim.t.a * 64 + 256) % 512 - 256; set($('#valA'), roped ? 'vrv' : (e * 360 / 1024).toFixed(1).replace('.', ',') + '°'); const moc = Math.round(aim.p); if (this.moc !== moc) { this.moc = moc; set($('#valP'), moc); $('#fineP').style.setProperty('--p', moc / 100); }
    if (this.hintT && performance.now() > this.hintT) { this.hintT = 0; $('#hint').classList.remove('is-on'); }
  }
  /** Obvestilo po ozvočenju; pomembnejšega manj pomembno ne prekine. */
  obvesti({ txt, teza }) {
    if (teza >= 9) this.povej(txt);                              // šale po ozvočenju bralnik zaslona izpusti
    const now = performance.now(); if (now < (this.obvT || 0) && teza < this.obvTeza) return;
    const e = $('#obvestilo'); e.querySelector('span').textContent = txt; e.classList.remove('is-on'); void e.offsetWidth; e.classList.add('is-on'); this.obvT = now + 3400; this.obvTeza = teza; clearTimeout(this.obvC); this.obvC = setTimeout(() => e.classList.remove('is-on'), 3400 + (teza > 8 ? 1500 : 0));
  }
  /** Besedilo samo za bralnik zaslona; ostanejo zadnja tri. */
  povej(txt) { if (!txt) return; const e = $('#bralnik'), p = document.createElement('p'); p.textContent = txt; e.append(p); while (e.childElementCount > 3) e.firstChild.remove(); }
  /** tiho: isto bralniku pove že povej(). */
  hint(txt, ms = 2200, tiho = false) { const h = $('#hint'); h.setAttribute('aria-live', tiho ? 'off' : 'polite'); h.textContent = txt; h.classList.add('is-on'); this.hintT = performance.now() + ms; }

  /** Omarica: ploščice v skupinah; opis se pokaže ob prehodu z miško, fokusu ali držanju, tap izbere. */
  armory(s, pick, cakam = null) {
    // cakam = { ekipa, id }: igralec med čakanjem gleda opise in izbere orožje za svojo naslednjo potezo
    const el = $('#armory'), u = activeUnit(s);
    if (!el.classList.contains('mg-hidden') || !u) { this.closeArmory(); return; }
    const t = s.teams[cakam ? cakam.ekipa : u.team], sme = w => (cakam ? zaNaprej(s, t.id, w) : canUse(s, t.id, w)), roka = cakam ? cakam.id : t.w, stanje = w => (t.ammo[w.id] === 0 ? (w.zaboj ? 'samo iz zaboja' : 'ni več') : s.round < w.od && !s.cfg.vadba && !s.misija ? w.od + '. krog' : !sme(w) ? '🔒' : ammo(t.ammo[w.id]));
    const ima = w => !s.misija || t.ammo[w.id] !== 0 || t.w === w.id; if (!WEAPONS.some(ima)) { this.hint('V tej misiji nimaš orožij.'); return; }      // misija pokaže samo svojo zalogo
    const opis = w => { const m = stanje(w), z = sme(w) && (s.round >= w.od || s.misija) ? '' : t.ammo[w.id] === 0 && w.zaboj ? 'Dobiš ga samo iz zaboja. ' : t.ammo[w.id] === 0 ? 'Zaloga je porabljena; nov zaboj jo lahko dopolni. ' : w.neprvi && s.round >= w.od ? 'Ekipa, ki začne, ga v prvi potezi nima. ' : `Odpre se v ${m.replace(' krog', ' krogu')}. `, strop = w.cilj === 'nebo' && s.karta.strop ? 'Nad tabo je strop: pošiljka zadene njega. ' : ''; return `<b>${esc(w.name)}</b> ${z}${strop ? `<em>${strop}</em>` : ''}${esc(w.opis)}`; };
    el.innerHTML = `<div class="al-armory__box"><div class="al-armory__head"><b>${cakam ? 'Za naslednjo potezo' : 'Omarica'}</b><small>drži ali se pomakni čez za opis</small><button type="button" class="al-ico" data-x aria-label="Zapri">✕</button></div>${SKUPINE.filter(([k]) => WEAPONS.some(w => w.sk === k && ima(w))).map(([k, ime]) => `<h3>${ime}</h3><div class="al-armory__list">${WEAPONS.filter(w => w.sk === k && ima(w)).map(w => { const i = WEAPONS.indexOf(w); return `<button type="button" class="al-item ${w.zaboj && t.ammo[w.id] === 0 ? 'is-zaboj ' : / krog$/.test(stanje(w)) ? 'is-krog ' : ''}${roka === w.id ? 'is-on' : ''} ${sme(w) ? '' : 'is-off'}" data-w="${w.id}" aria-disabled="${!sme(w)}" aria-describedby="armOpis"><span class="al-item__i">${w.icon}</span><b>${esc(w.name)}</b><span class="al-item__a">${stanje(w)}</span>${i < 9 ? `<kbd>${i + 1}</kbd>` : ''}</button>`; }).join('')}</div>`).join('')}<p class="al-armory__opis" id="armOpis" aria-live="polite">${opis(WEAPON[roka || t.w] || WEAPONS.find(ima))}</p></div>`;
    el.classList.remove('mg-hidden'); this.fOmara.odpri();
    const show = e => { const b = e.target.closest?.('[data-w]'); if (b) $('#armOpis').innerHTML = opis(WEAPON[b.dataset.w]); return b; };
    let held = false, timer = 0;
    el.onpointerover = e => { if (e.pointerType === 'mouse') show(e); }; el.onfocusin = show;
    el.onpointerdown = e => { held = false; clearTimeout(timer); if (e.pointerType !== 'mouse') timer = setTimeout(() => { held = true; show(e); }, 320); };
    el.onpointerup = el.onpointercancel = () => clearTimeout(timer); el.oncontextmenu = e => e.preventDefault();
    el.onclick = e => { if (held) { held = false; return; } const b = e.target.closest('[data-w]'); if (b && b.classList.contains('is-off')) { show(e); return; } if (b) { pick(b.dataset.w); this.closeArmory(false); return; } if (e.target.closest('[data-x]') || e.target === el) this.closeArmory(); };
    // tipkovnica: puščice po ploščicah, Enter ali preslednica izbere; do kovinarja med tem ne prideta
    const vse = [...el.querySelectorAll('.al-item')]; (el.querySelector('.al-item.is-on') || vse[0]).focus({ preventScroll: true });
    el.onkeydown = e => {
      const k = e.code, i = vse.indexOf(document.activeElement); if (!/^(Arrow|Enter|NumpadEnter|Space)/.test(k)) return;
      e.stopPropagation(); e.preventDefault();
      if (!k.startsWith('Arrow')) { if (!e.repeat) document.activeElement.click?.(); return; }
      let j = i < 0 ? 0 : k === 'ArrowRight' ? Math.min(vse.length - 1, i + 1) : k === 'ArrowLeft' ? Math.max(0, i - 1) : i;
      if (i >= 0 && (k === 'ArrowUp' || k === 'ArrowDown')) {
        const r = vse[i].getBoundingClientRect(), d = k === 'ArrowDown' ? 1 : -1; let naj = 1e9;
        vse.forEach((b, n) => { const q = b.getBoundingClientRect(), dy = (q.top - r.top) * d; if (dy > 8 && dy * 4 + Math.abs(q.left - r.left) < naj) { naj = dy * 4 + Math.abs(q.left - r.left); j = n; } });
      }
      vse[j].focus(); show({ target: vse[j] }); vse[j].scrollIntoView({ block: 'nearest' });
    };
    el.onkeyup = e => { if (e.code === 'Space') { e.preventDefault(); e.stopPropagation(); } };
  }
  /** vrni: fokus nazaj na gumb, ki je omarico odprl (ne po izbiri orožja: takrat tipke spet vodijo kovinarja). */
  closeArmory(vrni = true) { const e = $('#armory'); if (e.classList.contains('mg-hidden')) return; this.fOmara.zapri(vrni); e.classList.add('mg-hidden'); }

  /** Okno čez igro; vrne element, gumbi imajo data-do. */
  over(html, on, { light = false } = {}) {
    const el = $('#over'); this.fOkno.odpri();
    el.innerHTML = html; el.classList.remove('mg-hidden'); el.classList.toggle('al-over--light', light);
    // fokus na okno, ne na gumb: držana preslednica ob koncu ne sme začeti nove tekme
    const k = el.firstElementChild; if (k) { k.tabIndex = -1; k.setAttribute('role', 'dialog'); k.setAttribute('aria-label', k.querySelector('h2')?.textContent || 'Okno'); k.focus({ preventScroll: true }); }
    el.onclick = e => { const b = e.target.closest('[data-do]'); if (b) on[b.dataset.do]?.(); else if (light && on.start) on.start(); };
    return el;
  }
  closeOver(vrni = true) { this.fOkno.zapri(vrni); $('#over').classList.add('mg-hidden'); }
  get isOver() { return !$('#over').classList.contains('mg-hidden'); }
}
export { esc };
