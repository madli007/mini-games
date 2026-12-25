/* ALUMINIJADA — misijabar.js: vrstica cilja med misijo (števec, preostale poteze, na dotik pogoja za zvezdici) in puščice ob robu zaslona za cilje zunaj kadra. Stanje samo bere. */
import { cilji, kratko, pogojBesedilo, potez } from '../data/kampanja/besedila.js';
import { ENOTE } from '../data/kampanja/enote.js';
import { napredek, pogoj } from '../engine/misija.js';

const $ = s => document.querySelector(s), ZNAK = { zaboj: '📦', izhod: '🚪', stroj: '🛡️', ujet: '🆘', enota: '🎯', gnezdo: '🟤', stikalo: '⚡' };
/** Cilji, ki jih je vredno pokazati ob robu: [{ k, x, y }]. */
export function kazala(s) {
  const m = s.misija, out = [];
  m.cilj.forEach((c, i) => {
    if (c.k === 'poberi') for (const q of s.items) if (q.cilj && !q.off) out.push({ k: 'zaboj', x: q.x, y: q.y - 8 });
    if (c.k === 'pridi' && c.mesta[m.pot[i]]) { const o = c.mesta[m.pot[i]]; out.push({ k: c.stikala ? 'stikalo' : 'izhod', x: o.x + o.w / 2, y: o.y + o.h / 2 }); }
    if (c.k === 'zgoraj') out.push({ k: 'izhod', x: c.x + c.w / 2, y: c.y + c.h / 2 });
    if (c.k === 'resi') for (const u of s.units) if (u.vr === 'ujet' && u.m !== 'ven') out.push({ k: 'ujet', x: u.x, y: u.y - 14 });
    if (c.k === 'varuj') { const u = s.units[m.oz[c.kdo]]; if (u.m !== 'ven') out.push({ k: 'stroj', x: u.x, y: u.y - 14 }); }
    if (c.k === 'izloci') for (const u of s.units) if ((u.vr === 'tarca' || u.vr === 'gnezdo' || ENOTE[u.vr]?.sef) && u.m !== 'ven' && (!c.kdo || m.oz[c.kdo] === u.id)) out.push({ k: u.vr === 'gnezdo' ? 'gnezdo' : 'enota', x: u.x, y: u.y - 14 });
  });
  return out;
}
export class MisijaBar {
  constructor(d) {
    this.d = d; this.key = ''; this.ps = []; const e = this.e = $('#misijabar'); this.r = $('#kazala'); this.r.textContent = '';
    e.innerHTML = '<button type="button" aria-expanded="false" aria-controls="misijaVec"><b></b><span></span><i aria-hidden="true">★</i></button><div id="misijaVec" class="al-mis__v mg-hidden"></div>'; e.classList.remove('mg-hidden'); $('#play').classList.add('is-misija');
    this.b = e.firstElementChild; this.v = e.lastElementChild; this.b.onclick = () => { this.odpri(this.v.classList.contains('mg-hidden')); this.b.blur(); };
  }
  odpri(da) { this.v.classList.toggle('mg-hidden', !da); this.b.setAttribute('aria-expanded', da); clearTimeout(this.t); if (da) this.t = setTimeout(() => this.odpri(false), 9000); }
  osvezi(s, cam, vidno = true) {
    const { d } = this, m = s.misija, st = m.cilj.map((c, i) => napredek(s, i)), ista = d.cilj.length > 1 && d.cilj.every(c => c.k === d.cilj[0].k);
    const stevec = ista ? `${kratko(d, d.cilj[0])} ${st.reduce((a, q) => a + q.ima, 0)}/${st.reduce((a, q) => a + q.treba, 0)}` : d.cilj.map((c, i) => (c.k === 'pridi' && c.mesta.length === 1 ? 'Pridi do izhoda' : `${kratko(d, c)} ${st[i].ima}/${st[i].treba}`)).join(' · ');
    const potezo = m.naj ? (m.naj - m.st.potez > 0 ? `še ${potez(m.naj - m.st.potez + 1)}` : 'zadnja poteza') : '', q = m.zvezdici.map(p => (['brez-izgub', 'izgub', 'potez', 'krog', 'cas', 'brez-padca', 'brez-skode', 'zdravje'].includes(p.k) ? (pogoj(s, p) ? 1 : 0) : pogoj(s, p) ? 2 : 3)), kljuc = [stevec, potezo, q].join('|');
    if (kljuc !== this.key) {
      this.key = kljuc; this.b.children[0].textContent = stevec; this.b.children[1].textContent = potezo;
      this.v.innerHTML = `<p>${cilji(d)}</p><ul>${m.zvezdici.map((p, i) => `<li><i aria-hidden="true">${['✕', '★', '★', '☆'][q[i]]}</i>${pogojBesedilo(d, p)}<small>${['ne gre več', 'zaenkrat velja', 'doseženo', 'še ne'][q[i]]}</small></li>`).join('')}</ul>`;
    }
    const l = vidno && s.stage !== 'konec' ? kazala(s).map(k => ({ ...k, p: cam.toScreen(k.x, k.y) })).filter(({ p }) => p.x < 8 || p.x > cam.w - 8 || p.y < 40 || p.y > cam.h - 8).slice(0, 5) : [], spodaj = cam.inset ? cam.inset + 60 : 40;
    while (this.ps.length < l.length) { const a = document.createElement('div'); a.className = 'al-kaz'; a.innerHTML = '<i>➤</i><b></b>'; this.r.append(a); this.ps.push(a); }
    this.ps.forEach((a, i) => {
      const k = l[i]; a.classList.toggle('mg-hidden', !k); if (!k) return;
      // puščice na isti strani se zložijo druga pod drugo
      const vrh = cam.h > 420 ? 190 : 120, x = Math.max(26, Math.min(cam.w - 26, k.p.x)), y = Math.max(vrh, Math.min(Math.max(vrh, cam.h - spodaj), k.p.y)) + l.slice(0, i).filter(o => Math.abs(Math.max(26, Math.min(cam.w - 26, o.p.x)) - x) < 40 && Math.abs(o.p.y - k.p.y) < 40).length * 40;
      a.lastChild.textContent = ZNAK[k.k]; a.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px) translate(-50%,-50%)`; a.firstChild.style.rotate = Math.atan2(k.p.y - y, k.p.x - x).toFixed(2) + 'rad';
    });
  }
  destroy() { clearTimeout(this.t); this.e.classList.add('mg-hidden'); this.e.textContent = this.r.textContent = ''; $('#play').classList.remove('is-misija'); }
}
