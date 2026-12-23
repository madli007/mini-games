/* ALUMINIJADA — napisi.js: imena in zdravje nad kovinarji ter leteči napisi (HTML nad platnom: ostri pri vsaki povečavi). */
import { OBRAT, STRANI } from '../data/obrati.js';
import { isTeamGame } from '../engine/turn.js';

export class Napisi {
  constructor(el) { this.el = el; el.textContent = ''; this.enote = new Map(); this.lete = []; }
  napis(x, y, txt, vrsta = '', zivi = 1.5) { if (this.lete.length > 24) return; const e = document.createElement('div'); e.className = 'al-fly ' + vrsta; e.textContent = txt; this.el.append(e); this.lete.push({ e, x, y, t: 0, zivi }); }
  enota(s, u) {
    let q = this.enote.get(u.id);
    if (!q) {
      const o = OBRAT[s.teams[u.team].obrat], e = document.createElement('div');
      e.className = 'al-tag'; e.style.setProperty('--c', o.barva);
      e.innerHTML = '<i class="al-tag__m" aria-hidden="true"></i><b></b><span><i></i><em></em></span>';
      e.querySelector('b').textContent = u.name;
      if (isTeamGame(s)) { const q = STRANI[s.teams[u.team].stran], z = document.createElement('u'); z.textContent = q.znak; z.style.setProperty('--s', q.barva); e.querySelector('span').append(z); } this.el.append(e);
      this.enote.set(u.id, q = { e, hp: e.querySelector('em'), bar: e.querySelector('span i'), n: null, w: 30 + u.name.length * 6.5 });
    }
    return q;
  }
  /** tocke: [{ u, x, y, hp }] v svetu (vrh čelade); act = enota na potezi, puscica = ali jo kaže puščica. */
  osvezi(s, cam, tocke, act, puscica, dt) {
    const majhno = cam.z < 0.85, vis = majhno ? 26 : 34, dane = [];
    this.el.classList.toggle('is-far', majhno);
    const seen = new Set();
    for (const p of [...tocke].sort((a, b) => (b.u === act) - (a.u === act) || b.y - a.y)) {
      const q = this.enota(s, p.u), n = Math.round(p.hp), k = cam.toScreen(p.x, p.y);
      seen.add(p.u.id);
      let y = k.y - 4;
      // napisi se ne prekrivajo: višji se umakne navzgor
      for (let i = 0; i < 6; i++) { const b = dane.find(d => Math.abs(d.x - k.x) < (d.w + q.w) / 2 && Math.abs(d.y - y) < vis); if (!b) break; y = b.y - vis; }
      dane.push({ x: k.x, y, w: q.w });
      if (q.n !== n) { q.n = n; q.hp.textContent = n; q.bar.style.width = Math.min(100, n / s.cfg.hp * 100) + '%'; q.e.classList.toggle('is-low', n <= 30); }
      q.e.style.transform = `translate(${k.x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
      q.e.classList.toggle('is-act', p.u === act && puscica);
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
  pocisti() { this.el.textContent = ''; this.enote.clear(); this.lete = []; }
}
