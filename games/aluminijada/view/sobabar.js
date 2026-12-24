/* ALUMINIJADA — sobabar.js: vrstica v sobi med čakanjem — kdo igra, čez koliko potez si na vrsti in štirje hitri vzkliki; vzklik se pokaže ob ekipi v zgornji vrstici. */
import { OBRAT } from '../data/obrati.js';
import { activeUnit } from '../engine/turn.js';
import { doPoteze } from '../play/vrsta.js';

const $ = s => document.querySelector(s);
const potez = n => (n === 1 ? 'naslednji si na vrsti' : `na vrsti si čez ${n} ${n === 2 ? 'potezi' : n < 5 ? 'poteze' : 'potez'}`);

export class SobaBar {
  /** soba: { sedez, boti, vzkliki, vzklik(i) → ali je bil poslan, tiho: ali vodje poteze ni slišati } */
  constructor(soba) {
    this.soba = soba; this.do = 0; this.ac = new AbortController();
    const el = $('#sobaVzkliki'); el.innerHTML = soba.sedez < 0 ? '' : soba.vzkliki.map((e, i) => `<button type="button" data-v="${i}" aria-label="Vzklik ${e}">${e}</button>`).join('');
    el.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b && soba.vzklik(+b.dataset.v)) { this.do = performance.now() + 3000; this.gumbi(true); } }, { signal: this.ac.signal });
    this.gumbi(false);
  }
  gumbi(off) { this.off = off; for (const b of document.querySelectorAll('#sobaVzkliki button')) b.disabled = off; }
  /** Ob novi potezi ali prevzemu. */
  osvezi(s) {
    const u = activeUnit(s), e = $('#sobabar'), moja = u && this.soba.vir.vrsta === 'clovek';
    e.classList.toggle('mg-hidden', !u || moja); if (!u || moja) return;
    const t = s.teams[u.team], n = u.team === this.soba.sedez ? -1 : doPoteze(s, this.soba.sedez), kdo = `${OBRAT[t.obrat].znak}\uFE0E ${t.ime || OBRAT[t.obrat].ime}${this.soba.boti[u.team] ? ' 🤖' : ''}`;
    this.napis = `Igra ${kdo}${n > 0 ? ' · ' + potez(n) : this.soba.sedez < 0 ? ' · gledaš' : ''}`; this.sproti(s);
  }
  /** Vsako sličico: odštevanje do naslednjega vzklika in opozorilo, da se čaka na povezavo. */
  sproti() {
    if (this.off && performance.now() > this.do) this.gumbi(false);
    const t = this.soba.tiho ? 'Čakam na povezavo …' : this.napis, e = $('#sobaKdo'); if (t && e.textContent !== t) e.textContent = t;
  }
  vzklik(ekipa, i) {
    const e = document.querySelectorAll('#hudTeams .al-team'), v = [...e].find(q => +q.dataset.ekipa === ekipa); if (!v) return;
    v.querySelector('.al-vzklik')?.remove();
    const q = document.createElement('span'); q.className = 'al-vzklik'; q.textContent = this.soba.vzkliki[i]; v.append(q); setTimeout(() => q.remove(), 2600);
  }
  destroy() { this.ac.abort(); $('#sobabar').classList.add('mg-hidden'); $('#sobaVzkliki').innerHTML = ''; }
}
