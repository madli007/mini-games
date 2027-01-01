/* ALUMINIJADA — editor/okna.js: okna urejevalnika — moje karte, nova karta (prazna, kopija, naključna, datoteka), preizkus v igri in objava s preverjanjem. */
import { hub, ui } from '../../../shared/hub.js';
import * as S from '../../../shared/storage.js';
import { MAPS } from '../data/maps/index.js';
import { oznaka, VRSTE } from '../engine/ozemlja.js';
import { besediloNapake, izZapisa, oznakaZapisa, PRAZNA, preveriObliko } from '../engine/lastna.js';
import { predogled } from '../play/predogled.js';
import { novoSeme } from '../play/nastavitve.js';
import { besediloObjave } from './objava.js';
import { NAJ_OSNUTKOV } from './osnutki.js';

const { esc } = ui, VEL = [['s', 'S – majhna, do 4 ekipe'], ['m', 'M – srednja, do 6 ekip'], ['l', 'L – velika, do 10 ekip']];
export const PREIZKUS = 'aluminijada:preizkus';
const naslovIgre = p => { const u = hub.link('games/aluminijada/index.html'); return u + (u.includes('?') ? '&' : '?') + p; };

/** o: { osnutki, naloga, nov(zapis), odpri(mesto), zdaj() → mesto odprtega, zapri(), izprazni() } */
export function createOkna(o) {
  let seznam = null;
  /** Ravna tla: takoj je kam postaviti kovinarja. */
  const ravna = vel => { const q = PRAZNA(vel); return { ...q, map: [['p', 1, 0, 600, q.size[0] * 20, 160]] }; };
  function risiSeznam() {
    const l = o.osnutki.seznam; seznam.innerHTML = l.length ? `<div class="ed-kartice">${l.map(q => `<div class="ed-kartica ${q.n === o.zdaj() ? 'is-zdaj' : ''}"><button type="button" data-odpri="${q.n}"><canvas width="200" height="90" data-n="${q.n}"></canvas><b>${esc(q.zapis.ime)}</b><small>${q.zapis.vel.toUpperCase()} · ${q.objava ? (q.objava.oznaka === oznakaZapisa(q.zapis) ? 'objavljena' : 'objavljena, spremenjena') : 'osnutek'}</small></button><button type="button" class="mg-btn mg-btn--small mg-btn--ghost" data-izbrisi="${q.n}">Izbriši</button></div>`).join('')}</div>` : '<p class="mg-muted">Tu še ni nobene karte.</p>';
    // predogledi drug za drugim, da se okno odpre takoj
    const c = [...seznam.querySelectorAll('canvas')], naprej = () => { const e = c.shift(); if (!e?.isConnected) return; const q = o.osnutki.daj(+e.dataset.n); if (q) predogled(e, izZapisa(q.zapis)); setTimeout(naprej); }; setTimeout(naprej);
  }
  async function karte(zacetek = false) {
    if (zacetek && !o.osnutki.seznam.length) { nova(true); return; }
    seznam = document.createElement('div'); let izb = null;
    const r = ui.modal({ title: `Moje karte (${o.osnutki.seznam.length}/${NAJ_OSNUTKOV})`, content: seznam, wide: true, dismissible: !zacetek, actions: [...(zacetek ? [{ label: 'Nazaj v igro', value: 'ven' }] : [{ label: 'Zapri', value: null }]), { label: '＋ Nova karta', value: 'nova', kind: 'primary' }], onOpen(el, zapri) {
      risiSeznam(); seznam.addEventListener('click', async e => {
        const a = e.target.closest('[data-odpri]'), b = e.target.closest('[data-izbrisi]'); if (a) { izb = +a.dataset.odpri; zapri('odpri'); return; } if (!b) return;
        const q = o.osnutki.daj(+b.dataset.izbrisi); if (!q || !await ui.confirm(`Osnutek »${q.zapis.ime}« bo izbrisan za vedno.${q.objava ? ' Objavljena karta ostane na seznamu.' : ''}`, { title: 'Izbriši osnutek', yes: 'Izbriši', danger: true })) return;
        const odprta = q.n === o.zdaj(); o.osnutki.brisi(q.n); if (odprta) { o.zapri(); zapri('zacetek'); } else risiSeznam();
      });
    } });
    const v = await r; seznam = null; if (v === 'odpri') o.odpri(izb); else if (v === 'nova') nova(zacetek); else if (v === 'zacetek') karte(true); else if (v === 'ven') location.href = hub.link('games/aluminijada/index.html');
  }
  async function nova(zacetek = false) {
    const el = document.createElement('div'); el.className = 'mg-stack'; let zapis = null;
    el.innerHTML = `<label class="mg-field"><span class="mg-label">Začni iz</span><select class="mg-select" data-k="iz"><option value="ravna">Ravna tla</option><option value="prazna">Prazno platno</option><option value="kopija">Kopija prizorišča</option><option value="nakljucna">Naključno ozemlje</option><option value="datoteka">Datoteka</option></select></label>
      <label class="mg-field" data-za="ravna prazna nakljucna"><span class="mg-label">Velikost</span><select class="mg-select" data-k="vel">${VEL.map(([v, t]) => `<option value="${v}" ${v === 'm' ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="mg-field" data-za="kopija"><span class="mg-label">Prizorišče</span><select class="mg-select" data-k="karta">${Object.values(MAPS).map(m => `<option value="${m.id}">${esc(m.ime)} (${m.vel})</option>`).join('')}</select></label>
      <label class="mg-field" data-za="nakljucna"><span class="mg-label">Vrsta ozemlja</span><select class="mg-select" data-k="vrsta">${VRSTE.map(v => `<option value="${v.id}">${v.ime}</option>`).join('')}</select></label>
      <label class="mg-field" data-za="datoteka"><span class="mg-label">Karta v datoteki (.json)</span><input class="mg-input" type="file" accept=".json,application/json" data-k="datoteka"></label><p class="mg-muted" data-pove role="status"></p>`;
    const k = n => el.querySelector(`[data-k="${n}"]`), pove = t => { el.querySelector('[data-pove]').textContent = t; }, vidno = () => { for (const q of el.querySelectorAll('[data-za]')) q.hidden = !q.dataset.za.split(' ').includes(k('iz').value); }; vidno(); el.addEventListener('change', () => { pove(''); vidno(); });
    const v = await ui.modal({ title: 'Nova karta', content: el, dismissible: !zacetek, actions: [{ label: zacetek ? 'Nazaj v igro' : 'Prekliči', value: 'ne' }, { label: 'Ustvari', value: 'da', kind: 'primary', close: false }], onOpen(box, zapri) {
      const b = box.querySelector('.mg-btn--primary'); b.addEventListener('click', async () => {
        if (b.disabled) return; b.disabled = true;
        try {
          const iz = k('iz').value;
          if (iz === 'ravna') zapis = ravna(k('vel').value); else if (iz === 'prazna') zapis = PRAZNA(k('vel').value);
          else if (iz === 'datoteka') { const f = k('datoteka').files[0]; if (!f) { pove('Izberi datoteko.'); return; } if (f.size > 200000) { pove('Datoteka je prevelika za karto.'); return; } let z = null; try { z = JSON.parse(await f.text()); } catch { /* sporočilo spodaj */ } const r = preveriObliko(z); if (!r.q) { pove(z ? besediloNapake(r.napake[0]) : 'Datoteka ni karta Aluminijade.'); return; } zapis = r.q; }
          else { pove('Pripravljam karto …'); const id = iz === 'kopija' ? k('karta').value : oznaka(k('vrsta').value, k('vel').value, novoSeme()), r = await o.naloga('izKarte', { id, ime: iz === 'kopija' ? `${MAPS[id].ime} (moja)` : 'Nova karta' }).izid; if (!r?.q || !preveriObliko(r.q).q) { pove('Te karte ni mogoče kopirati.'); return; } zapis = r.q; }
          zapri('da');
        } catch { pove('Ni uspelo, poskusi znova.'); } finally { b.disabled = false; }
      });
    } });
    if (v === 'da' && zapis && o.nov(zapis)) return; if (zacetek || !o.zdaj()) { if (v === 'ne' && !o.osnutki.seznam.length) location.href = hub.link('games/aluminijada/index.html'); else karte(true); }
  }
  async function preizkusi(n, zapis) {
    const v = await ui.modal({ title: 'Preizkusi karto', html: '<p>V vadbi si na karti sam, v tekmi igraš proti botu. Preizkus ne šteje v statistiko in nagrade.</p>', actions: [{ label: 'Trening', value: 'vadba' }, { label: 'Tekma proti botu', value: 'tekma', kind: 'primary' }] }); if (!v) return;
    S.save(PREIZKUS, { n, zapis, nacin: v }, 'session'); await Promise.race([o.izprazni(), new Promise(r => setTimeout(r, 1200))]); location.href = naslovIgre('preizkus=1');
  }
  /** Pogoj za objavo teče v delavcu z napredkom in preklicem, nato ime in izbira: nova karta ali posodobitev moje starejše. */
  async function objavi(n, zapis) {
    if (!hub.profile || hub.guest) { await ui.modal({ title: 'Objava', html: `<p>${esc(besediloObjave({ code: hub.device ? 'device_forbidden' : 'no_profile' }))}</p>` }); return; }
    let naloga = null, r = null; const v = await ui.modal({ title: 'Preverjam karto', dismissible: false, html: '<p data-faza role="status">Začenjam …</p><div class="ed-napredek"><i></i></div><p class="mg-muted">Bota odigrata tekmo na tvoji karti. To lahko traja do pol minute.</p>', actions: [{ label: 'Prekliči', value: 'ne' }], onOpen(el, zapri) {
      naloga = o.naloga('objava', { zapis }, q => { el.querySelector('[data-faza]').textContent = q.faza; el.querySelector('i').style.width = `${Math.round(q.delez * 100)}%`; }); naloga.izid.then(q => { r = q; if (q) zapri('da'); }, () => { r = { ok: false, razlog: 'Preverjanje ni uspelo. Poskusi znova.' }; zapri('da'); });
    } });
    if (v !== 'da') { naloga.preklici(); return; }
    if (!r.ok) { await ui.modal({ title: 'Karta še ni za objavo', html: `<p>${esc(r.razlog)}</p>` }); return; }
    let moje = []; try { moje = await hub.listLevels({ userId: hub.userId, limit: 30 }); } catch (e) { console.warn('objava:', e?.message || e); await ui.modal({ title: 'Skupnost ni dosegljiva', html: '<p>Karta je v redu, objaviti pa je zdaj ne moreš. Osnutek je shranjen, poskusi pozneje.</p>' }); return; }
    const oz = oznakaZapisa(zapis), os = o.osnutki.daj(n), ista = moje.find(q => q.hash === oz.slice(2)), prej = ista || moje.find(q => q.id === os?.objava?.id), el = document.createElement('div'); el.className = 'mg-stack';
    el.innerHTML = `<p>Karta je prestala preizkus. Videli jo bodo vsi prijavljeni igralci.</p><label class="mg-field"><span class="mg-label">Ime</span><input class="mg-input" data-ime maxlength="40" value="${esc(zapis.ime)}"></label>${moje.length ? `<label class="mg-field"><span class="mg-label">Kako</span><select class="mg-select" data-kam>${ista ? '' : `<option value="">Kot novo karto</option>`}${moje.filter(q => !ista || q === ista).map(q => `<option value="${esc(q.id)}" ${q === prej ? 'selected' : ''}>Posodobi »${esc(q.name)}«</option>`).join('')}</select></label>` : ''}<p class="mg-muted" data-pove role="alert"></p>`;
    let objavljena = null; await ui.modal({ title: 'Objavi karto', content: el, actions: [{ label: 'Prekliči', value: null }, { label: 'Objavi', value: 'da', kind: 'primary', close: false }], onOpen(box, zapri) {
      const b = box.querySelector('.mg-btn--primary'); b.addEventListener('click', async () => {
        const ime = preveriObliko({ ...zapis, ime: el.querySelector('[data-ime]').value }).q.ime; if (ime.length < 2 || ime === 'Brez imena') { el.querySelector('[data-pove]').textContent = 'Ime naj ima 2 do 40 znakov.'; return; }
        b.disabled = true; try { const q = await hub.publishLevel({ name: ime, hash: oz.slice(2), data: { ...zapis, ime }, devMs: r.devMs, replace: el.querySelector('[data-kam]')?.value || null }); objavljena = { id: q?.id || q, ime }; zapri('da'); } catch (e) { console.warn('objava:', e?.code || e?.message || e); el.querySelector('[data-pove]').textContent = besediloObjave(e); b.disabled = false; }
      });
    } });
    if (!objavljena) return;
    // staro objavo nadomesti nova: tudi drugi osnutki je ne kažejo več
    o.osnutki.shrani(n, { objava: { id: objavljena.id, oznaka: oz } }); ui.toast('Karta je objavljena.', { icon: '🌍' }); hub.unlock('arhitekt');
    await ui.modal({ title: 'Objavljeno!', html: `<p>Karto »${esc(objavljena.ime)}« najdeš v izbirniku kart pod <b>Karte igralcev</b>. V sobi jo izbere host, drugi jo dobijo samodejno.</p>` });
  }
  return { karte, nova, preizkusi, objavi, osvezi: () => { if (seznam) risiSeznam(); } };
}
