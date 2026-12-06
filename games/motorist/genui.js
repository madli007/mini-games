/* =====================================================================
   MOTORIST — genui.js: nastavitve generatorja naključnih prog (obrazec), zagon v Web Workerju z napredkom in
   preklicem, povezava ?seme=… in shranjevanje v osnutek. Uporabljata ga meni igre in urejevalnik.
   ===================================================================== */
import { ui } from '../../shared/hub.js';
import * as S from '../../shared/storage.js';
import { THEMES } from './track.js';
import { LOOK } from './themes.js';
import * as G from './generate.js';
import { sanitizeTrack, trackHash } from './editor/model.js';
import * as D from './editor/drafts.js';
import { fmt } from './rules.js';

const KEY = 'motorist:gen:opts', esc = ui.esc;
/** Shranjene nastavitve (seme se ne shrani: vsak klik da novo progo). */
export const loadOpts = () => ({ ...G.normOpts(S.load(KEY, {})), seed: '' });
export const saveOpts = o => S.save(KEY, { ...G.normOpts(o), seed: '' });

/* ------------------------------------------------------------ obrazec */

const seg = (name, list, cur) => `<div class="mo-seg" data-gk="${name}">${list.map(([v, n]) => `<button type="button" data-gv="${v}" aria-pressed="${String(v) === String(cur)}">${n}</button>`).join('')}</div>`;
export function formHtml(o) {
  const parts = d => G.GPARTS.filter(p => p.d === d).map(p => `<label class="mo-gen__part"><input type="checkbox" data-gp="${p.id}" ${!o.parts || o.parts.includes(p.id) ? 'checked' : ''}> ${esc(p.name)}${p.themes ? ` <small>(${p.themes.map(t => LOOK[t].name).join(', ')})</small>` : ''}</label>`).join('');
  return `<div class="mo-gen">
    <div><div class="mo-gen__lbl">Težavnost</div>${seg('diff', Object.entries(G.DIFFS), o.diff)}</div>
    <div><div class="mo-gen__lbl">Dolžina</div>${seg('len', Object.keys(G.LENGTHS).map(k => [k, `${k[0].toUpperCase() + k.slice(1)} <small>~${G.LENGTHS[k]} m</small>`]), o.len)}</div>
    <div class="mo-gen__two"><label><span class="mo-gen__lbl">Tema</span><select class="mg-input" data-gk="theme"><option value="nakljucno">🎲 Naključna</option>${THEMES.map(t => `<option value="${t}" ${o.theme === t ? 'selected' : ''}>${LOOK[t].icon} ${esc(LOOK[t].name)}</option>`).join('')}</select></label>
      <label><span class="mo-gen__lbl">Seme</span><input class="mg-input" data-gk="seed" maxlength="12" autocomplete="off" spellcheck="false" placeholder="naključno" value="${esc(o.seed || '')}"></label></div>
    <details class="mo-gen__adv"${G.isCustom(o) ? ' open' : ''}><summary>Napredno${G.isCustom(o) ? ' (spremenjeno)' : ''}</summary>
      <div><div class="mo-gen__lbl">Kontrolne točke</div>${seg('cps', Object.entries(G.CPS).map(([k, v]) => [k, v.name[0].toUpperCase() + v.name.slice(1)]), o.cps)}</div>
      <div><div class="mo-gen__lbl">Poudarek</div>${seg('focus', Object.entries(G.FOCUS).map(([k, v]) => [k, v[0].toUpperCase() + v.slice(1)]), o.focus)}</div>
      <div><div class="mo-gen__lbl">Dovoljeni odseki <button type="button" class="mg-btn mg-btn--small" data-gall="1">Vsi</button></div>
        ${[1, 2, 3, 4, 5].map(d => `<div class="mo-gen__grp"><b>${G.DIFFS[d]}</b>${parts(d)}</div>`).join('')}
        <p class="mo-kbd">Odseki nad izbrano težavnostjo se ne uporabijo. Nekateri so le v določenih temah.</p></div>
    </details></div>`;
}
/** Poveži obrazec v elementu el; onChange(opts) ob vsaki spremembi (shrani se v brskalnik). */
export function bindForm(el, o, onChange = () => {}) {
  let cur = G.normOpts(o);
  const set = (k, v) => { cur = G.normOpts({ ...cur, [k]: v }); saveOpts(cur); onChange(cur); };
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-gv]');
    if (b) {
      const k = b.parentElement.dataset.gk;
      b.parentElement.querySelectorAll('[data-gv]').forEach(x => x.setAttribute('aria-pressed', x === b));
      set(k, k === 'diff' ? +b.dataset.gv : b.dataset.gv);
    }
    if (e.target.closest('[data-gall]')) { el.querySelectorAll('[data-gp]').forEach(c => { c.checked = true; }); set('parts', null); }
  });
  el.addEventListener('change', e => {
    const k = e.target.dataset.gk;
    if (k === 'theme') set('theme', e.target.value);
    if (e.target.dataset.gp) {
      const ids = [...el.querySelectorAll('[data-gp]')].filter(c => c.checked).map(c => c.dataset.gp);
      set('parts', ids);
    }
  });
  el.addEventListener('input', e => { if (e.target.dataset.gk === 'seed') { cur = { ...cur, seed: G.cleanSeed(e.target.value) }; onChange(cur); } });
  return () => cur;
}

/* ------------------------------------------------------------ zagon */

/**
 * Zaženi generator z botom: v Web Workerju, sicer v kosih na glavni niti.
 * @returns {{ done: Promise<object>, cancel: () => void }}
 */
export function runGenerator(opts, onProgress = () => {}) {
  let worker = null, stop = false, fail;
  const done = new Promise((resolve, reject) => {
    fail = reject;
    try { worker = new Worker(new URL('./gen-worker.js', import.meta.url), { type: 'module' }); } catch { worker = null; }
    if (worker) {
      worker.onmessage = e => {
        const m = e.data;
        if (m.type === 'progress') onProgress(m);
        else { worker.terminate(); worker = null; m.type === 'done' ? resolve(m.res) : reject(new Error(m.message)); }
      };
      worker.onerror = e => { e.preventDefault?.(); worker?.terminate(); worker = null; inMain(opts, onProgress, () => stop).then(resolve, reject); };
      worker.postMessage({ opts });
    } else inMain(opts, onProgress, () => stop).then(resolve, reject);
  });
  return { done, cancel: () => { stop = true; worker?.terminate(); worker = null; fail?.(new Error('preklicano')); } };
}
/** Brez Web Workerja: koraki po ~12 ms, vmes slika. */
async function inMain(opts, onProgress, stopped) {
  const [{ loadPlanck }, { generateSteps }] = await Promise.all([import('./physics.js'), import('./gen-verify.js')]);
  const it = generateSteps(opts, await loadPlanck());
  for (;;) {
    const t0 = performance.now();
    let s;
    do { s = it.next(); } while (!s.done && performance.now() - t0 < 12);
    if (s.done) return s.value;
    if (stopped()) throw new Error('preklicano');
    onProgress(s.value);
    await new Promise(r => setTimeout(r, 0));
  }
}

/**
 * Ustvari progo z oknom napredka (»Prekliči«). Ob neuspehu ponudi lažjo progo.
 * @returns {Promise<object|null>} rezultat generateSteps (ok) ali null (preklic)
 */
export async function generateWithUi(opts) {
  const o = G.normOpts(opts);
  let job = null, res = null, err = null;
  await ui.modal({
    title: '🎲 Naključna proga', dismissible: false, actions: [{ label: 'Prekliči', value: 'cancel' }],
    html: `<p id="gnTxt" style="margin:0">Sestavljam progo …</p><div class="mo-genbar" aria-hidden="true"><i id="gnBar"></i></div>
      <p class="mo-kbd">${esc(G.DIFFS[o.diff])} · ${G.LENGTH_NAME[o.len]}. Bot progo prevozi odsek za odsekom, tudi v malo slabši fiziki.</p>`,
    onOpen: (box, close) => {
      const txt = box.querySelector('#gnTxt'), bar = box.querySelector('#gnBar');
      job = runGenerator(o, m => {
        const k = (m.k || 0) + 1, f = Math.min(1, (m.seg || 0) / Math.max(1, m.nSeg || 1));
        txt.textContent = `Bot preverja odsek ${Math.min((m.seg || 0) + 1, m.nSeg || 1)} od ${m.nSeg || 1} · seme ${m.seed}${k > 1 ? ` (poskus ${k} od 20)` : ''}`;
        bar.style.width = Math.round(f * 100) + '%';
      });
      job.done.then(r => { res = r; close('done'); }, e => { err = e; close('err'); });
    },
  }).then(v => { if (v === 'cancel') job?.cancel(); });
  if (res?.ok) return res;
  if (err && err.message !== 'preklicano') { ui.toast('Generator se je ustavil: ' + err.message, { icon: '⚠️' }); return null; }
  if (!res) return null;
  const v = await ui.modal({
    title: 'Proge ni bilo mogoče prevoziti',
    html: `<p>Bot v ${res.attempts} poskusih (z različnimi semeni) ni našel poti do cilja. ${o.diff > 1 ? 'Poskusi z lažjo progo.' : 'Poskusi z drugimi nastavitvami.'}</p>${o.parts ? '<p class="mg-muted">Morda je izbranih premalo vrst odsekov.</p>' : ''}`,
    actions: [{ label: 'Zapri', value: null }, ...(o.diff > 1 ? [{ label: `Lažja proga (${G.DIFFS[o.diff - 1]})`, value: 'easier', kind: 'primary' }] : [])],
  });
  if (v !== 'easier') return null;
  const e = { ...o, diff: o.diff - 1, seed: '' };
  saveOpts(e);
  return generateWithUi(e);
}

/* ------------------------------------------------------------ deljenje in osnutek */

/** Povezava, ki prijatelju da isto progo. base: URL strani igre. */
export function linkOf(o, dev, base) {
  const u = new URL('index.html', base);
  if (/[?&]offline=1/.test(location.search)) u.searchParams.set('offline', '1');
  for (const [k, v] of G.linkParams(o, dev)) u.searchParams.set(k, v);
  return u.href;
}
export async function shareLink(o, dev, base) {
  const link = linkOf(o, dev, base);
  const v = await ui.modal({ title: 'Deli naključno progo', html: `<p>Kdor odpre povezavo, dobi isto progo (${esc(G.trackName(o.seed))}) in jo lahko takoj prevozi.</p><input class="mg-input" style="width:100%" readonly value="${esc(link)}">`, actions: [{ label: 'Zapri', value: null }, { label: 'Kopiraj', value: 'copy', kind: 'primary' }] });
  if (v !== 'copy') return;
  try { await navigator.clipboard.writeText(link); ui.toast('Povezava je kopirana.', { icon: '🔗' }); } catch { ui.toast('Kopiranje ni uspelo. Označi in kopiraj ročno.', { icon: '⚠️' }); }
}
/**
 * Shrani progo kot nov osnutek (obstoječih ne prepiše). time (ms) le, če jo je igralec sam prevozil od starta do cilja
 * (kot preizkus v urejevalniku: potem jo lahko objavi). @returns ključ osnutka ali null (preveč osnutkov)
 */
export function saveAsDraft(T, time = 0) {
  const key = D.newKey(), N = sanitizeTrack(T), verified = time > 0 ? { hash: trackHash(N), time } : null;
  if (!D.saveDraft({ key, T: N, verified, published: null })) { ui.toast(`Imaš že ${D.MAX_DRAFTS} osnutkov. Najprej katerega izbriši.`, { icon: '⚠️' }); return null; }
  return key;
}
/** Kratek opis rezultata generatorja. */
export const resultLine = r => `${G.trackName(r.seed)} · ${G.DIFFS[r.opts.diff]} · bot ${fmt(r.dev)}${r.attempts > 1 ? ` · ${r.attempts}. seme` : ''}`;
