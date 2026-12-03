/* =====================================================================
   MOTORIST — debug.js: drsniki fizike in diagnostika. Naloži se SAMO z ?debug=1; shramba je lokalna.
   ===================================================================== */
import * as S from '../../shared/storage.js';
import { PARAMS, defaults } from './config.js';
import { telemetry } from './physics.js';

const KEY = 'motorist:debug';

export class Debug {
  /** @param {(cfg)=>void} onChange nova nastavitev (null = privzeta) */
  constructor(onChange) {
    this.onChange = onChange;
    this.cfg = { ...defaults(), ...this._clean(S.load(KEY, {})) };
    const el = this.el = document.createElement('aside');
    el.className = 'mo-debug';
    el.innerHTML = `<details><summary>🔧 Razvoj</summary><pre class="mo-debug__diag"></pre><div class="mo-debug__list"></div>
      <div class="mo-row"><button class="mg-btn mg-btn--small" data-d="save">Shrani</button><button class="mg-btn mg-btn--small" data-d="load">Naloži</button><button class="mg-btn mg-btn--small" data-d="reset">Privzeto</button><button class="mg-btn mg-btn--small" data-d="export">Izvoz JSON</button></div>
      <textarea class="mo-debug__json mg-hidden" rows="6" readonly aria-label="Izvoz nastavitev"></textarea></details>`;
    document.body.append(el);
    this.diag = el.querySelector('pre'); this.list = el.querySelector('.mo-debug__list');
    this._draw();
    this.list.addEventListener('input', e => { const k = e.target.dataset.k; if (!k) return; this.cfg[k] = +e.target.value; e.target.nextElementSibling.textContent = e.target.value; this._emit(); });
    el.addEventListener('click', e => {
      const a = e.target.dataset.d;
      if (a === 'save') S.save(KEY, this.cfg);
      else if (a === 'load') { this.cfg = { ...defaults(), ...this._clean(S.load(KEY, {})) }; this._draw(); this._emit(); }
      else if (a === 'reset') { this.cfg = defaults(); this._draw(); this._emit(); }
      else if (a === 'export') { const t = el.querySelector('textarea'); t.classList.remove('mg-hidden'); t.value = JSON.stringify(this.cfg, null, 2); t.select(); }
    });
    this._emit();
  }
  _clean(o) { const out = {}; for (const [k, v] of Object.entries(PARAMS)) if (Number.isFinite(o?.[k])) out[k] = Math.max(v[1], Math.min(v[2], o[k])); return out; }
  get changed() { const d = defaults(); return Object.keys(d).some(k => d[k] !== this.cfg[k]); }
  _emit() { this.onChange(this.changed ? { ...this.cfg } : null); }
  _draw() {
    this.list.innerHTML = Object.entries(PARAMS).map(([k, [, lo, hi, name]]) => `<label><span>${name}</span><input type="range" min="${lo}" max="${hi}" step="${k === 'stepHz' ? 60 : hi - lo > 100 ? 5 : 0.05}" value="${this.cfg[k]}" data-k="${k}"><b>${this.cfg[k]}</b></label>`).join('');
  }
  update(run) {
    if (!run || !this.el.firstChild.open) return;
    const m = telemetry(run), n = (v, d = 2) => v.toFixed(d).replace('.', ',').padStart(7);
    this.diag.textContent = `čas ${n(run.t)} s   x ${n(m.x)}  y ${n(m.y)}\nhitrost ${n(m.speed)} m/s   vrtljaji ${n(m.rpm * 100, 0)} %\nkot ${n(m.angle * 180 / Math.PI, 1)}°   nagib ${n(m.lean)}\nvzmet zadaj ${n(m.rear * 100, 1)} cm ${m.rearG ? '● tla' : '○ zrak'}\nvzmet spredaj ${n(m.front * 100, 1)} cm ${m.frontG ? '● tla' : '○ zrak'}\nwheelie ${n(run.wheelie)} s   salti ${run.salto}`;
  }
}
