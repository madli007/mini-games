/* ALUMINIJADA — napisi.js: imena in zdravje nad kovinarji ter leteči napisi (HTML nad platnom: ostri pri vsaki povečavi). */
import { OBRAT, STRANI } from '../data/obrati.js';
import { isTeamGame } from '../engine/turn.js';
import { najHp } from '../engine/unit.js';
import { imeEkipe } from '../play/podelitev.js';
import { razmakni } from './razmik.js';

/** Znaki stanja ob zdravju, po pomembnosti; vidna sta največ dva. polno = tudi besedilo. */
export function znakiStanja(u) {
  const z = []; if (u.vir) z.push(['🦠', '−8 na krog']); if (u.pos) z.push(['⏳', u.pos === 2 ? 'Ne ugašajte …' : 'Posodobitev čaka']); if (u.fol) z.push(['🛡\uFE0E', '']); if (u.kop) z.push(['💾', '']);
  return z.slice(0, 2);
}
export class Napisi {
  constructor(el) { this.el = el; this.veliki = false; el.textContent = ''; this.enote = new Map(); this.lete = []; this.ozn = new Map(); this.zid = new Map(); this.tv = false; }
  napis(x, y, txt, vrsta = '', zivi = 1.5) { if (this.lete.length > 24) return; const e = document.createElement('div'); e.className = 'al-fly ' + vrsta; e.textContent = txt; this.el.append(e); this.lete.push({ e, x, y, t: 0, zivi }); }
  enota(s, u) {
    let q = this.enote.get(u.id);
    if (!q) {
      const o = OBRAT[u.ob || s.teams[u.team].obrat], e = document.createElement('div');
      e.className = 'al-tag'; e.style.setProperty('--c', o.barva);
      e.innerHTML = '<s aria-hidden="true"></s><i class="al-tag__m" aria-hidden="true"></i><b></b><div class="al-tag__v"><span><i></i><em></em></span><q></q></div>';
      // znak obrata stoji ob imenu in ostane tudi v gneči: barva ni edini znak ekipe
      e.querySelector('b').innerHTML = '<small class="al-tag__o"></small><small class="al-tag__i"></small>'; e.querySelector('.al-tag__o').textContent = o.znak + '\uFE0E'; e.querySelector('.al-tag__i').textContent = u.name;
      if (isTeamGame(s)) { const q = STRANI[s.teams[u.team].stran], z = document.createElement('u'); z.textContent = q.znak; z.style.setProperty('--s', q.barva); e.querySelector('span').append(z); } this.el.append(e);
      this.enote.set(u.id, q = { e, hp: e.querySelector('em'), bar: e.querySelector('span i'), crta: e.querySelector('s'), z: e.querySelector('q'), zn: '', n: null, m: '', w: 0, h: 0, i: 0 });
    }
    return q;
  }
  /** tocke: [{ u, x, y, hp }] v svetu (vrh čelade); act = enota na potezi, puscica = ali jo kaže puščica. */
  osvezi(s, cam, tocke, act, puscica, dt) {
    const majhno = !this.tv && cam.z < 0.85, seen = new Set(), red = [...tocke].sort((a, b) => (b.u === act) - (a.u === act) || b.y - a.y || a.u.id - b.u.id).map(p => ({ p, k: cam.toScreen(p.x, p.y) }));
    // v gneči imajo imena samo še kovinar na potezi in tisti, ki jih ima ob sebi malo; drugi pokažejo zdravje in barvo
    const vidnih = red.filter(({ k }) => k.x > 0 && k.x < cam.w && k.y > 0 && k.y < cam.h).length, gneca = vidnih * (this.tv ? 150 : (majhno ? 74 : 92) * (this.veliki ? 1.3 : 1)) > cam.w * 1.7;
    this.el.classList.toggle('is-far', majhno); this.el.classList.toggle('is-gneca', gneca);
    const videz = `${majhno}${gneca}${this.veliki}${this.tv}${this.tv ? cam.h : ''}`;
    for (const r of red) {
      const q = r.q = this.enota(s, r.p.u), polno = r.p.u === act || (this.tv && !gneca), zn = znakiStanja(r.p.u).map(([i, t]) => i + (polno && t ? ' ' + t : '')).join('  '), m = videz + (r.p.u === act) + zn; if (q.zn !== zn) { q.zn = zn; q.z.textContent = zn; } q.e.classList.toggle('is-fol', !!r.p.u.fol); q.e.classList.toggle('is-act', r.p.u === act && puscica); q.e.classList.toggle('is-ime', r.p.u === act);
      if (q.m !== m) { q.m = m; q.w = q.e.offsetWidth + 6; q.h = q.e.offsetHeight + 3; }
    }
    const mesta = razmakni(red.map(({ k, q }) => ({ x: k.x, y: k.y - 4, w: q.w, h: q.h, prej: q.i })), cam.w, 4);
    for (const [j, { p, k, q }] of red.entries()) {
      const n = Math.round(p.hp), { x, y } = mesta[j]; q.i = mesta[j].i; seen.add(p.u.id);
      // odmaknjen napis ima črto do svojega kovinarja
      const dx = k.x - x, dy = k.y - y, L = Math.hypot(dx, dy), crta = L > 16; q.crta.style.display = crta ? 'block' : 'none'; if (crta) { q.crta.style.height = (L - 2).toFixed(0) + 'px'; q.crta.style.rotate = (-Math.atan2(dx, dy)).toFixed(2) + 'rad'; }
      if (q.n !== n) { q.n = n; q.hp.textContent = n; q.bar.style.width = Math.min(100, n / najHp(s, p.u) * 100) + '%'; q.e.classList.toggle('is-low', n <= 30 * najHp(s, p.u) / s.cfg.hp); }
      q.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
      q.e.style.visibility = 'visible';
    }
    for (const [id, q] of this.enote) if (!seen.has(id)) q.e.style.visibility = 'hidden';
    this.lete = this.lete.filter(f => {
      f.t += dt;
      if (f.t >= f.zivi) { f.e.remove(); return false; }
      const k = cam.toScreen(f.x, f.y), q = f.t / f.zivi;
      f.e.style.transform = `translate(${k.x.toFixed(1)}px,${(k.y - 46 * (1 - (1 - q) ** 2)).toFixed(1)}px) translate(-50%,-50%) scale(${Math.min(1, 0.4 + f.t * 6).toFixed(2)})`;
      f.e.style.opacity = Math.min(1, (1 - q) * 3);
      return true;
    });
  }
  /** Napis ob Požarnem zidu: čigav je in do kdaj stoji. */
  zidovi(s, cam) {
    const zdaj = new Set();
    for (const z of s.zidovi) {
      const id = `${z.ek}/${z.x}/${z.y}`, t = s.teams[z.ek], o = OBRAT[t.obrat]; zdaj.add(id); let e = this.zid.get(id);
      if (!e) { e = document.createElement('div'); e.className = 'al-zidnapis'; e.style.setProperty('--c', o.barva); e.textContent = `${o.znak}\uFE0E do poteze ekipe ${imeEkipe(t)}`; this.el.append(e); this.zid.set(id, e); }
      const k = cam.toScreen(z.x, z.y); e.style.transform = `translate(${k.x.toFixed(1)}px,${(k.y + 56 * cam.z).toFixed(1)}px) translate(-50%,0)`;
    }
    for (const [id, e] of this.zid) if (!zdaj.has(id)) { e.remove(); this.zid.delete(id); }
  }
  /** Oznake soigralcev: [{ sedez, i, x, y, ikona, ime, kdo }]; zunaj kadra se držijo roba zaslona. */
  oznake(list, cam) {
    const zdaj = new Set();
    for (const o of list) {
      const id = `${o.sedez}/${o.t}`; zdaj.add(id); let e = this.ozn.get(id);
      if (!e) { e = document.createElement('div'); e.className = 'al-ozn'; e.innerHTML = '<i></i><b></b>'; e.firstChild.textContent = o.ikona; e.lastChild.textContent = `${o.kdo}: ${o.ime}`; this.el.append(e); this.ozn.set(id, e); }
      const k = cam.toScreen(o.x, o.y), x = Math.max(56, Math.min(cam.w - 56, k.x)), y = Math.max(96, Math.min(cam.h - 90, k.y)); e.classList.toggle('is-rob', x !== k.x || y !== k.y); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
    }
    for (const [id, e] of this.ozn) if (!zdaj.has(id)) { e.remove(); this.ozn.delete(id); }
  }
  pocisti() { this.el.textContent = ''; this.enote.clear(); this.ozn.clear(); this.zid.clear(); this.lete = []; }
}
