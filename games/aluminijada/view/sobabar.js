/* ALUMINIJADA — sobabar.js: vrstica v sobi med čakanjem — kdo igra, kdaj si na vrsti, orožje za naslednjo potezo in hitri vzkliki; na TV-ju kdo je na vrsti in kdo naslednji. Vzklik se pokaže ob ekipi v zgornji vrstici. */
import { OBRAT } from '../data/obrati.js';
import { WEAPON } from '../data/weapons.js';
import { activeUnit, teamAlive } from '../engine/turn.js';
import { cakanjeNapis } from '../play/cakanje.js';
import { naslednje } from '../play/vrsta.js';

const $ = s => document.querySelector(s), set = (e, t) => { if (e.textContent !== t) e.textContent = t; };

export class SobaBar {
  /** soba: { sedez, boti, vzkliki, vzklik(i) → ali je bil poslan, tiho: ali vodje poteze ni slišati }; trajanja = play/cakanje.js */
  constructor(soba, trajanja) {
    this.soba = soba; this.traj = trajanja; this.do = 0; this.tv = false; this.vnaprej = null; this.ac = new AbortController();
    const el = $('#sobaVzkliki'); el.innerHTML = soba.sedez < 0 ? '' : soba.vzkliki.map((e, i) => `<button type="button" data-v="${i}" aria-label="Vzklik ${e}">${e}</button>`).join('');
    el.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b && soba.vzklik(+b.dataset.v)) { this.do = performance.now() + 3000; this.gumbi(true); } }, { signal: this.ac.signal });
    this.gumbi(false);
  }
  gumbi(off) { this.off = off; for (const b of document.querySelectorAll('#sobaVzkliki button')) b.disabled = off; }
  ime(s, i) { const t = s.teams[i], o = OBRAT[t.obrat]; return `${o.znak}\uFE0E ${t.ime || o.ime}${this.soba.boti[i] ? ' 🤖' : ''}`; }
  /** Ob novi potezi, prevzemu ali menjavi zaslona. */
  osvezi(s) {
    const u = activeUnit(s), moja = u && this.soba.vir.vrsta === 'clovek', jaz = this.soba.sedez;
    $('#tvbar').classList.toggle('mg-hidden', !this.tv || !u); $('#sobabar').classList.toggle('mg-hidden', this.tv || !u || moja); this.s = null; if (!u) return;
    if (this.tv) {
      const n = naslednje(s, 2).filter((t, i, a) => t !== a[i - 1]); $('#tvbar').style.setProperty('--c', OBRAT[s.teams[u.team].obrat].barva);
      set($('#tvKdo'), `${this.ime(s, u.team)} · ${u.name}`); set($('#tvNato'), n.length ? 'Nato: ' + n.map(t => this.ime(s, t)).join(', ') : ''); return;
    }
    if (moja) return;
    this.igra = `Igra ${this.ime(s, u.team)}`; this.ziv = jaz >= 0 && teamAlive(s, jaz); this.naprejOb = 0; this.izbrano(this.vnaprej); $('#btnNaprej').classList.toggle('mg-hidden', !this.ziv);
    this.sproti(s);
  }
  /** Orožje, izbrano za naslednjo potezo. */
  izbrano(id) { this.vnaprej = id; const w = WEAPON[id], b = $('#btnNaprej'); set(b, w ? `${w.icon} ${w.name}` : '🧰 Orožje'); b.classList.toggle('is-on', !!w); b.setAttribute('aria-label', w ? `Za naslednjo potezo: ${w.name}. Zamenjaj` : 'Izberi orožje za naslednjo potezo'); }
  /** Vsako sličico: odštevanje do naslednjega vzklika, ocena čakanja in opozorilo, da se čaka na povezavo. */
  sproti(s) {
    const T = performance.now(); if (this.off && T > this.do) this.gumbi(false);
    if (this.tv) { const t = this.soba.tiho ? 'Čakam na povezavo …' : ''; if (t !== this.cakam) { this.cakam = t; $('#tvbar').classList.toggle('is-tiho', !!t); } return; }
    if (s && s.stage !== 'konec' && T > (this.naprejOb || 0) && this.igra) {
      this.naprejOb = T + 2000; const cas = this.ziv ? cakanjeNapis(this.traj.do(s, this.soba.sedez, this.soba.boti)) : this.soba.sedez < 0 ? 'gledaš' : 'izločen si, tekma teče naprej'; this.napis = this.igra + (cas ? ' · ' + cas : '');
    }
    const t = this.soba.tiho ? 'Čakam na povezavo …' : this.napis; if (t) set($('#sobaKdo'), t);
  }
  vzklik(ekipa, i) {
    const e = document.querySelectorAll('#hudTeams .al-team'), v = [...e].find(q => +q.dataset.ekipa === ekipa); if (!v) return;
    v.querySelector('.al-vzklik')?.remove();
    const q = document.createElement('span'); q.className = 'al-vzklik'; q.textContent = this.soba.vzkliki[i]; v.append(q); setTimeout(() => q.remove(), 2600);
  }
  destroy() { this.ac.abort(); $('#sobabar').classList.add('mg-hidden'); $('#tvbar').classList.add('mg-hidden'); $('#sobaVzkliki').innerHTML = ''; }
}
