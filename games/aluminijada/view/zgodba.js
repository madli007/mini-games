/* ALUMINIJADA — zgodba.js: diapozitivi zgodbe čez cel zaslon, podelitev pokala s konfeti in zaključni napisi kampanje. Prizor nariše koda; AI slika (art/zgodba), če je, zamenja samo ozadje. Naloži se le slika, ki je na vrsti. */
import { EKIPNI, SKUPNI } from './deli.js';
import { MISIJSKI } from './enote.js';
import { pokalNaPlatno } from './oprema.js';
import { OBRAT } from '../data/obrati.js';
import { DIAPOZITIVI, KONEC, NAPISI } from '../data/kampanja/zgodba.js';
import { ZGODBA_ART } from '../art/zgodba/img/index.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), W = 1280, H = 720, DVIG = 130, TAU = Math.PI * 2;
const mirno = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- prizori iz kode ---------- */
const del = (g, d, x, y, k = 1, r = 0, o) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(k, Math.abs(k)); d[1](g, o); g.restore(); };
/** Cel kovinar na tleh; k < 0 = gleda levo. */
export function moz(g, x, y, k, obrat, izraz = 'miren', { brki = false, dvig = 0 } = {}) {
  const o = OBRAT[obrat]; g.save(); g.translate(x, y); g.scale(k, Math.abs(k)); g.lineCap = 'round';
  for (const d of [-2, 2]) { g.strokeStyle = '#141829'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(d, -6); g.lineTo(d, -1.4); g.stroke(); g.strokeStyle = '#2f4570'; g.lineWidth = 2.2; g.stroke(); del(g, SKUPNI.cevelj, d, -0.8); }
  for (const d of [-1, 1]) { const X = d * 7, Y = dvig ? -17 : -6; g.strokeStyle = '#141829'; g.lineWidth = 3.2; g.beginPath(); g.moveTo(d * 3.8, -11); g.lineTo(X, Y); g.stroke(); g.strokeStyle = '#3d5787'; g.lineWidth = 2; g.stroke(); del(g, SKUPNI.roka, X, Y); }
  del(g, EKIPNI.telo, 0, -9, 1, 0, o); del(g, SKUPNI['obraz_' + izraz], 0.4, -15.6); if (brki) del(g, MISIJSKI.brki, 0.4, -15.6); del(g, EKIPNI.celada, 0.3, -17.3, 1, -0.05, o); g.restore();
}
const joze = (g, x, y, k, izraz = 'miren') => moz(g, x, y, k, 'joze', izraz, { brki: true }), enota = (g, ime, x, y, k) => del(g, MISIJSKI[ime], x, y, k);
const nebo = (g, ...c) => { const q = g.createLinearGradient(0, 0, 0, H); c.forEach((b, i) => q.addColorStop(i / (c.length - 1), b)); g.fillStyle = q; g.fillRect(0, 0, W, H + DVIG); };
const tla = (g, y, c, d) => { g.fillStyle = c; g.fillRect(0, y, W, H - y + DVIG); g.fillStyle = d; g.fillRect(0, y, W, 8); };
const sij = (g, x, y, r, c) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, 'transparent'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
const hala = (g, c) => { g.fillStyle = c; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(i * 230 - 40, 420); g.lineTo(i * 230 - 40, 250); g.lineTo(i * 230 + 150, 190); g.lineTo(i * 230 + 150, 250); g.lineTo(i * 230 + 190, 250); g.lineTo(i * 230 + 190, 420); g.fill(); } g.fillRect(0, 330, W, 250); for (const x of [170, 1060]) g.fillRect(x, 90, 46, 260); };
const stolpi = (g, c, x0, n, w, seme) => { for (let i = 0; i < n; i++) { const h = 130 + ((i * 83 + seme) % 7) * 38, x = x0 + i * w; g.fillStyle = c; g.fillRect(x, 500 - h, w - 10, h + 80); g.fillStyle = 'rgba(255,214,120,.5)'; for (let y = 520 - h; y < 480; y += 26) for (let q = 10; q < w - 22; q += 20) if ((q * 7 + y * 3 + i) % 5 < 2) g.fillRect(x + q, y, 8, 12); } };
const PRIZOR = {
  'uvod-1': g => { nebo(g, '#28406f', '#e08a5a', '#ffd49a'); sij(g, 980, 330, 330, 'rgba(255,230,160,.9)'); hala(g, '#24304f'); tla(g, 560, '#38435f', '#59678a'); joze(g, 500, 600, 11); moz(g, 760, 600, -10, 'llt', 'vesel'); },
  'uvod-2': g => { nebo(g, '#1a1026', '#4a1c1c', '#a8431a'); hala(g, '#1a1020'); sij(g, 900, 470, 380, 'rgba(255,150,50,.75)'); tla(g, 570, '#2c2030', '#6b3a2c'); enota(g, 'pec', 900, 610, 9); enota(g, 'robot', 640, 605, -7); joze(g, 330, 612, 10, 'resen'); },
  'uvod-3': g => { nebo(g, '#2f7fc0', '#8fd0ee', '#ffe6b8'); sij(g, 260, 180, 260, 'rgba(255,250,200,.9)'); stolpi(g, '#5b7698', 700, 8, 78, 3); g.fillStyle = '#1f6f9a'; g.fillRect(0, 500, W, 360); g.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 30; i++) g.fillRect((i * 173) % W, 520 + (i * 37) % 180, 60, 4); g.fillStyle = '#7a5a3a'; g.fillRect(0, 560, 640, 30); for (let x = 30; x < 640; x += 110) g.fillRect(x, 580, 20, 140); moz(g, 220, 566, 9, 'llt', 'vesel'); joze(g, 400, 566, 9); enota(g, 'plavalec', 900, 650, -8); g.fillStyle = '#1f6f9a'; g.fillRect(800, 610, 200, 60); },
  'uvod-4': g => { nebo(g, '#070b1c', '#101a3a', '#0a1024'); for (const x of [120, 350, 880, 1110]) enota(g, 'streznik', x, 600, 10); sij(g, 640, 420, 330, 'rgba(110,220,255,.28)'); tla(g, 600, '#131a30', '#2a3860'); moz(g, 620, 630, 10, 'alcad', 'au', { dvig: 1 }); enota(g, 'mali', 830, 632, -9); enota(g, 'mali', 240, 632, 8); },
  'uvod-5': g => { nebo(g, '#2a1420', '#7a2f1c', '#d9743a'); hala(g, '#241320'); sij(g, 640, 300, 420, 'rgba(255,150,70,.45)'); tla(g, 570, '#33202a', '#7a4128'); ['pcp', 'ft', 'llt', 'tlm'].forEach((o, i) => moz(g, 170 + i * 120, 620 + (i & 1) * 14, 8, OBRAT[o] ? o : 'llt', 'resen')); enota(g, 'rjavec', 850, 620, -8); enota(g, 'celada', 990, 632, -8); enota(g, 'velikan', 1150, 616, -6); },
  oksid: g => { nebo(g, '#0f1f1c', '#28453a', '#6b3a22'); sij(g, 640, 340, 430, 'rgba(240,170,90,.5)'); tla(g, 590, '#231c1c', '#5a3322'); enota(g, 'mali', 330, 625, 8); enota(g, 'oksid', 640, 625, 10.6); enota(g, 'rjavec', 930, 628, -8); },
  'konec-1': g => { nebo(g, '#33568f', '#f0a868', '#ffe2b0'); hala(g, '#4a5a80'); sij(g, 760, 360, 360, 'rgba(255,240,190,.7)'); tla(g, 580, '#5a6480', '#8c98b8'); joze(g, 430, 620, 11, 'vesel'); enota(g, 'oksid', 830, 622, -11); del(g, MISIJSKI.metla, 740, 560, 7, -1.2); g.save(); g.translate(610, 470); g.rotate(-0.12); g.fillStyle = '#fff8e6'; g.strokeStyle = '#141829'; g.lineWidth = 5; g.beginPath(); g.roundRect(-52, -34, 104, 68, 6); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-50, -31); g.lineTo(0, 8); g.lineTo(50, -31); g.stroke(); g.fillStyle = '#d24a2c'; g.beginPath(); g.arc(0, 8, 10, 0, TAU); g.fill(); g.restore(); },
  'konec-2': (g, obrat) => { nebo(g, '#1c2a63', '#5a3f8f', '#f0a05a'); for (const x of [240, 1040]) sij(g, x, 160, 380, 'rgba(255,230,150,.4)'); tla(g, 590, '#2f3557', '#5d6799'); g.fillStyle = '#48527f'; g.fillRect(480, 520, 320, 90); g.fillRect(270, 556, 740, 60); enota(g, 'pokal', 640, 306, 3.7); moz(g, 640, 522, 10, obrat, 'vesel', { dvig: 1 }); moz(g, 400, 560, 8.5, obrat === 'pcp' ? 'ft' : 'pcp', 'vesel', { dvig: 1 }); joze(g, 890, 560, -9, 'vesel'); enota(g, 'mali', 180, 640, 8); enota(g, 'rjavec', 1100, 640, -8); enota(g, 'oksid', 1000, 600, -7); },
};
export function prizor(cv, id, obrat = 'llt') { const g = cv.getContext('2d'); cv.width = W; cv.height = H; g.save(); g.translate(0, -DVIG); PRIZOR[id](g, obrat); g.restore(); const q = g.createLinearGradient(0, 430, 0, H); q.addColorStop(0, 'transparent'); q.addColorStop(1, 'rgba(8,10,26,.55)'); g.fillStyle = q; g.fillRect(0, 0, W, H); }

/* ---------- okno ---------- */
/** Okno čez cel zaslon; vrne { el, zapri }. Tipke ne pridejo do igre pod njim. */
function okno(html, naTipko, ime) {
  const el = document.createElement('div'), prej = document.activeElement; el.className = 'al-zgodba'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', ime); el.innerHTML = html; document.body.append(el);
  const tipka = e => { if (e.ctrlKey || e.metaKey || e.altKey) return; e.stopPropagation(); if (e.code === 'Tab') { const b = [...el.querySelectorAll('button')], i = b.indexOf(document.activeElement); e.preventDefault(); b[(i + (e.shiftKey ? b.length - 1 : 1)) % b.length]?.focus(); return; } if (naTipko(e)) e.preventDefault(); };
  addEventListener('keydown', tipka, true); return { el, zapri() { removeEventListener('keydown', tipka, true); el.remove(); prej?.focus?.({ preventScroll: true }); } };
}
/** Pokaže diapozitive po vrsti; obljuba se izpolni, ko jih igralec konča ali preskoči. o: { slike: bool, obrat, zvok(ime) } */
export function diapozitivi(ids, { slike = true, obrat = 'llt', zvok } = {}) {
  return new Promise(res => {
    let i = -1, cak = 0; const w = okno('<canvas aria-hidden="true"></canvas><img alt="" class="mg-hidden"><div class="al-zgodba__t" aria-live="polite"><h2></h2><p></p><div class="mg-row"><small></small><button type="button" class="mg-btn mg-btn--small mg-btn--ghost" data-preskoci>Preskoči</button><button type="button" class="mg-btn mg-btn--small mg-btn--primary" data-naprej>Naprej</button></div></div>',
      e => { if (e.code === 'Escape') { konec(); return true; } if (['Enter', 'Space', 'ArrowRight'].includes(e.code)) { if (!e.repeat) { if (document.activeElement?.matches?.('[data-preskoci]') && e.code !== 'ArrowRight') konec(); else naprej(); } return true; } return false; }, 'Zgodba'), { el } = w, img = el.querySelector('img');
    const konec = () => { clearTimeout(cak); w.zapri(); res(); };
    const naprej = () => {
      if (++i >= ids.length) { konec(); return; } const id = ids[i], d = DIAPOZITIVI[id], a = slike && ZGODBA_ART[id];
      const cv = el.querySelector('canvas'), rezerva = () => cv.classList.remove('is-skrit'); prizor(cv, id, obrat); clearTimeout(cak); cv.classList.toggle('is-skrit', !!a); img.classList.add('mg-hidden'); img.onload = img.onerror = null; img.removeAttribute('src');
      if (a) { img.style.objectPosition = `${d.fokus ?? 50}% 50%`; img.onload = () => { clearTimeout(cak); img.classList.remove('mg-hidden'); }; img.onerror = () => { img.classList.add('mg-hidden'); rezerva(); }; cak = setTimeout(rezerva, 1500); img.src = new URL(`../art/zgodba/img/${a.f}?v=${a.v}`, import.meta.url).href; }
      el.querySelector('h2').textContent = d.naslov; el.querySelector('p').innerHTML = d.vrstice.map(esc).join('<br>'); el.querySelector('small').textContent = ids.length > 1 ? `${i + 1}/${ids.length}` : ''; el.querySelector('[data-preskoci]').classList.toggle('mg-hidden', ids.length < 2); el.querySelector('[data-naprej]').textContent = i === ids.length - 1 ? 'V redu' : 'Naprej'; if (i) zvok?.('vrstica');
    };
    el.onclick = e => { if (e.target.closest('[data-preskoci]')) konec(); else naprej(); }; naprej(); el.querySelector('[data-naprej]').focus({ preventScroll: true });
  });
}
/** Pokal z znakom obrata na platnu (tudi v zavihku Kampanja); kljuc = pokal, ki ga igralec nosi iz trgovine. */
export function pokal(cv, obrat, kljuc) {
  if (kljuc && pokalNaPlatno(cv, kljuc, { obrat })) return;
  const g = cv.getContext('2d'), n = cv.width, o = OBRAT[obrat]; g.clearRect(0, 0, n, n); g.save(); g.scale(n / 40, n / 40); del(g, MISIJSKI.pokal, 20, 38); g.fillStyle = '#e9bd45'; g.beginPath(); g.arc(20, 14.6, 5.2, 0, TAU); g.fill(); g.fillStyle = o.barva; g.strokeStyle = '#141829'; g.lineWidth = 0.7; g.beginPath(); g.arc(20, 14.8, 4.6, 0, TAU); g.fill(); g.stroke();
  g.font = '800 6px "Segoe UI Symbol", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#141829'; g.fillText(o.znak + '\uFE0E', 20, 15); g.restore();
}
/** Podelitev in zaključni napisi. poglavja = [{ ime, misije: [{ id, ime, zvezde: html }] }], zvezd = vseh osvojenih, vseh = vseh možnih */
export function podelitev({ obrat, pokalKljuc, poglavja, zvezd, vseh, zvok }) {
  return new Promise(res => {
    const o = OBRAT[obrat], w = okno(`<canvas class="al-konf" aria-hidden="true"></canvas><div class="al-napisi" tabindex="0"><canvas class="al-napisi__p" width="360" height="360" aria-hidden="true"></canvas><p class="al-napisi__k">Pokal Aluminijade dvigne</p><h2 style="--c:${o.barva}">${esc(o.ime)}</h2><p>Skupaj z vsemi drugimi obrati. In z Rjavci.</p><p class="al-napisi__z">★ ${zvezd}/${vseh}</p>
      ${poglavja.map(p => `<h3>${esc(p.ime)}</h3><ul>${p.misije.map(m => `<li><span>${m.id} ${esc(m.ime)}</span>${m.zvezde}</li>`).join('')}</ul>`).join('')}<h3>Zahvale</h3><dl>${NAPISI.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl><p>Hvala za igranje! Naslednja izmena se začne ob šestih.</p></div><div class="al-napisi__g"><button type="button" class="mg-btn mg-btn--primary" data-zapri>Konec šihta</button></div>`,
    e => { if (e.code === 'Escape') { konec(); return true; } return false; }, 'Podelitev in zaključni napisi'), { el } = w, konf = el.querySelector('.al-konf'); let raf = 0;
    pokal(el.querySelector('.al-napisi__p'), obrat, pokalKljuc); zvok?.('zmaga');
    const konec = () => { cancelAnimationFrame(raf); w.zapri(); res(); };
    if (!mirno()) {
      const g = konf.getContext('2d'), barve = [o.barva, '#ffd23f', '#7fe0ff', '#ff8a7a', '#7dffb0'], k = Array.from({ length: 90 }, (_, i) => ({ x: Math.random(), y: -Math.random() * 1.2, v: 0.1 + Math.random() * 0.14, r: Math.random() * TAU, c: barve[i % barve.length], s: 5 + Math.random() * 6 })); let t0 = performance.now(), cas = 0;
      const risi = t => { const dt = Math.min(0.05, (t - t0) / 1000); t0 = t; cas += dt; const b = konf.width = innerWidth, h = konf.height = innerHeight; for (const q of k) { q.y += q.v * dt; q.r += dt * 3; if (q.y > 1.05 && cas < 14) q.y = -0.05; g.save(); g.translate((q.x + Math.sin(q.r * 0.7) * 0.02) * b, q.y * h); g.rotate(q.r); g.fillStyle = q.c; g.fillRect(-q.s / 2, -q.s / 4, q.s, q.s / 2); g.restore(); } if (cas < 26) raf = requestAnimationFrame(risi); };
      raf = requestAnimationFrame(risi);
    }
    el.querySelector('[data-zapri]').onclick = konec; el.querySelector('.al-napisi').focus({ preventScroll: true });
  });
}
/** Cel konec: diapozitiva, podelitev, napisi. */
export const pokaziKonec = async o => { await diapozitivi(KONEC, o); await podelitev(o); };
