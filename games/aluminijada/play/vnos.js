/* ALUMINIJADA — vnos.js: tipkovnica, miška in dotik → isti vnosi za motor { m, c }. Namerjanje: smer potega = smer strela; z miško je dolžina moč, na dotik moč določi držanje gumba »Ogenj«; z nastavitvijo dva prvi dotik začne nabirati moč, drugi ustreli.
   Orožja z mestom (polje cilj): miška ali prst izbere točko, ↑ ↓ zavrti nosilec in zid, Shift in puščice premikajo točko. */
import { WEAPON, WEAPONS } from '../data/weapons.js';
import { activeUnit } from '../engine/turn.js';
import { LEVO, DESNO, SKOK, GOR, DOL } from '../engine/unit.js';

const KEYS = { ArrowLeft: LEVO, KeyA: LEVO, ArrowRight: DESNO, KeyD: DESNO, Enter: SKOK, NumpadEnter: SKOK, KeyW: SKOK, ArrowUp: GOR, ArrowDown: DOL };
const CHARGE = 100 / 80;        // moč na korak: polna v 1,3 s
const DOTIK_NAJMANJ = 8;        // krajši pritisk na »Ogenj« (~0,1 s) je dotik po pomoti
/** Hitrost ↑ ↓ (enot kota na korak): premor po prvem pritisku, začetek, pospešek, največ. Tipke so hitre, gumba ▲ ▼ na telefonu sta za fino nastavitev. */
const TURN = { tipke: { wait: 6, from: 2, acc: 0.15, max: 7 }, dotik: { wait: 14, from: 0.3, acc: 0.05, max: 4.5 } };
/** Miška ali prst vodi dron v osem smeri; krajši pritisk miške je razstrelitev. */
const KLIK = 180, SMERI = [DESNO, DESNO | DOL, DOL, DOL | LEVO, LEVO, LEVO | GOR, GOR, GOR | DESNO];
export const smerLeta = (dx, dy, mrtvo = 12) => (Math.hypot(dx, dy) < mrtvo ? 0 : SMERI[Math.round(Math.atan2(dy, dx) * 4 / Math.PI) & 7]);
const norm = a => ((a % 1024) + 1024) % 1024;

export class Vnos {
  /** h: { state(), cam, active(): sme igralec igrati, onArmory(), onHint(txt), onLock(bool), onStart(): tipka med predajo, onMesto(x, y): klik ali držanje prsta na karti med čakanjem, korakMeri: največ en ukaz meri na toliko korakov (soba 3 = 20× na sekundo) } */
  constructor(canvas, h) {
    this.c = canvas; this.h = h; this.held = new Map(); this.q = []; this.aim = null; this.charge = null; this.locked = false; this.hold = 0; this.frac = 0; this.src = 'tipke';
    this.ptr = new Map(); this.offs = []; this.dva = false; this.zap = new Map(); this.tab = false;
    const on = (el, t, f, o) => { el.addEventListener(t, f, o); this.offs.push(() => el.removeEventListener(t, f, o)); };
    on(window, 'keydown', e => this.key(e, true)); on(window, 'keyup', e => this.key(e, false));
    on(window, 'blur', () => this.clear()); on(window, 'pointerdown', () => { this.tab = false; }, true);
    on(canvas, 'pointerdown', e => this.down(e)); on(canvas, 'pointermove', e => this.move(e));
    on(canvas, 'pointerup', e => this.up(e)); on(canvas, 'pointercancel', e => this.up(e, true));
    on(canvas, 'contextmenu', e => e.preventDefault());
    on(canvas, 'wheel', e => { e.preventDefault(); const p = this.at(e); h.cam.zoomAt(Math.exp(-e.deltaY * 0.0012), p.x, p.y); }, { passive: false });
  }
  destroy() { this.offs.forEach(f => f()); }
  clear() { clearTimeout(this.drzi); this.shift = false; this.odpni(); this.held.clear(); this.charge = null; this.ptr.clear(); }
  /** Nova poteza: brez ostankov prejšnje. */
  reset() { this.clear(); this.q = []; this.aim = null; this.t = null; this.konec = false; this.lock(false); }
  lock(v) { if (this.locked !== v) { this.locked = v; this.h.onLock?.(v); } }
  at(e) { const r = this.c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  get weapon() { const s = this.h.state(), u = activeUnit(s); return u ? WEAPON[s.teams[u.team].w] : null; }
  /** Orožje z mestom na karti? */
  get naMesto() { return !!this.weapon?.cilj; }
  /** Izbrano mesto { x, y, a } ali predlog pred kovinarjem; null, če ga orožje ne potrebuje. */
  get mesto() {
    if (!this.naMesto) { this.t = null; return null; }
    const u = activeUnit(this.h.state()), w = this.weapon;
    if (!this.t || this.t.w !== w.id || this.t.u !== u.id) this.t = { w: w.id, u: u.id, x: Math.round(u.x + u.dir * { lega: 62, krog: 50 }[w.cilj] || u.x + u.dir * 110), y: Math.round(u.y - (w.cilj === 'lega' ? 20 : w.cilj === 'krog' ? 0 : 60)), a: w.zid ? 4 : 0 };
    return this.t;
  }
  naTocko(p, gor = 0) { const m = this.mesto, w = this.h.cam.toWorld(p.x, p.y - gor); if (m) { m.x = Math.round(w.x); m.y = Math.round(w.y); } }
  /** Vozilo, ki ga igralec ravno vodi: podatki orožja ali null. */
  get vozi() { const s = this.h.state(); return this.h.active() && s.dej?.v ? WEAPON[s.dej.k].voz : null; }
  /** Smer drona iz pritisnjene miške (proti kazalcu) ali potega prsta (od začetka potega). */
  get letSmer() {
    const v = this.vozi; if (!v?.leti) return 0;
    for (const q of this.ptr.values()) if (q.mode === 'let') { if (!q.miska) return smerLeta(q.x - q.x0, q.y - q.y0, 16); if (!q.moved && performance.now() - q.ob < KLIK) return 0; const d = this.h.state().dej.v, p = this.h.cam.toScreen(d.x, d.y); return smerLeta(q.x - p.x, q.y - p.y, 14); }
    return 0;
  }
  get ready() { return this.h.active() && this.h.state().stage === 'poteza'; }
  /** Trenutno namerjena vrednost (še neposlana ali iz stanja). */
  get now() { const s = this.h.state(), u = activeUnit(s); return this.aim || { a: u.a, p: s.teams[u.team].p }; }

  cmd(c) { if (!this.ready) return; if (this.dva) this.charge = null; this.q.push(c); }
  /** Ogenj z dvema dotikoma: prvi začne nabirati moč, drugi ustreli. Prehiter drugi dotik (tresenje roke) ne šteje. */
  dvojni() {
    if (this.charge != null) { if (this.charge >= DOTIK_NAJMANJ) this.shoot(); }
    else if (this.ready && activeUnit(this.h.state()).m === 'tla') this.charge = 0;
  }
  /** Vožnja brez držanja (ista nastavitev): pritisk na smer jo vklopi, drugi pritisk izklopi, nasprotna smer jo zamenja. kljuc = gumb ali koda tipke. */
  get zapenja() { return this.dva && !!this.vozi; }
  zapni(kljuc, bit) {
    const bil = this.zap.has(kljuc), os = b => (b & (LEVO | DESNO) ? 1 : 2);
    for (const [k, b] of [...this.zap]) if (os(b) === os(bit)) this.odpni(k);
    if (!bil) { this.zap.set(kljuc, bit); this.held.set(kljuc, bit); kljuc.classList?.add('is-down'); }
  }
  odpni(kljuc) { for (const k of kljuc === undefined ? [...this.zap.keys()] : [kljuc]) { this.zap.delete(k); this.held.delete(k); k.classList?.remove('is-down'); } }
  /** Med umikom po strelu: poteza se konča takoj. */
  koncajUmik() { if (this.h.active() && this.h.state().stage === 'umik') this.konec = true; }
  fire() {
    if (!this.ready) return;
    if (this.h.state().caka) { this.h.onHint('Drugi strel bo, ko se vse umiri'); return; }
    if (this.naMesto) { const { x, y, a } = this.mesto; this.q.push({ k: 'tarca', x, y, a }); return; }
    const u = activeUnit(this.h.state()), w = this.weapon, n = { ...this.now }; if (!w) return;                 // misija brez orožij
    if (w.kind === 'vrv' && this.src === 'tipke' && u.m !== 'tla') n.a = (Math.abs(u.vx) > 5 ? u.vx > 0 : u.dir > 0) ? 128 : 384;   // na vrvi ↑ ↓ navijata, zato se kljuka vrže pod 45° v smeri gibanja
    this.aim = null;
    this.q.push({ k: 'ogenj', ...n });
  }

  /* ---------- tipkovnica ---------- */
  key(e, on) {
    if (e.target.closest?.('input, select, textarea, .mg-modal')) return;
    if (e.code === 'Tab') { this.tab = true; return; }
    // gumb, do katerega je igralec prišel s tabulatorko, odpre Enter ali preslednica; tipka za hojo ali namerjanje vrne igro
    const gumb = this.tab ? e.target.closest?.('button') : null; if (gumb && /^(Enter|NumpadEnter|Space)$/.test(e.code)) return;
    const k = KEYS[e.code] || (e.code === 'KeyS' && this.vozi?.leti ? DOL : 0); this.shift = e.shiftKey; if (!on && !this.zap.has(e.code)) this.held.delete(e.code);
    if (!this.h.active()) { if (on && !e.repeat && (e.code === 'Space' || e.code === 'Enter') && !e.target.closest?.('button')) { e.preventDefault(); this.h.onStart?.(); } if (!on) this.held.delete(e.code); return; }
    if (k && on) { this.tab = false; gumb?.blur(); }
    if (k && k !== SKOK && this.zapenja) { e.preventDefault(); if (on && !e.repeat) this.zapni(e.code, k); return; }
    if (k) { e.preventDefault(); if (on) this.held.set(e.code, k); else this.held.delete(e.code); if (on && (k === GOR || k === DOL)) { this.src = 'tipke'; if (!e.repeat && !e.shiftKey && this.naMesto && this.ready && activeUnit(this.h.state()).m !== 'vrv') { const t = this.mesto; t.a = (t.a + (k === GOR ? 9 : 7)) & 7; this.hold = 1; } } if (on && k & (LEVO | DESNO)) this.lock(false); return; }
    if (e.code === 'Space') {
      e.preventDefault();
      if (on && e.repeat) return;
      const w = this.weapon;
      if (!w?.moc) { if (on) this.fire(); return; }
      if (this.dva) { if (on) this.dvojni(); return; }
      if (on) { if (this.ready && activeUnit(this.h.state()).m === 'tla') this.charge = 0; }
      else if (this.charge != null) this.shoot();
      return;
    }
    if (!on || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyQ') this.h.onArmory();
    else if (e.code === 'KeyC') this.h.cam.recenter();
    else if (e.code === 'KeyT') this.fuse();
    else if (e.code === 'KeyK') this.koncajUmik();
    else if (e.code === 'Escape' && this.locked) this.lock(false);
    else if (/^Digit[1-9]$/.test(e.code)) { const w = WEAPONS[+e.code[5] - 1]; if (w) this.cmd({ k: 'orozje', id: w.id }); }
  }
  fuse(n) { const s = this.h.state(), u = activeUnit(s); if (u && this.weapon?.fuse) this.cmd({ k: 'cas', n: n || s.teams[u.team].fuse % 5 + 1 }); }
  shoot() { const p = Math.max(1, Math.round(this.charge)); this.charge = null; this.aim = { a: this.now.a, p }; this.fire(); }

  /* ---------- gumbi na zaslonu ---------- */
  /** Gumb s tipko motorja (hoja, skok, ↑ ↓). */
  button(el, bit) {
    const set = on => e => { e.preventDefault(); if (bit !== SKOK && (this.zapenja || this.zap.has(el))) { this.src = 'dotik'; if (on) this.zapni(el, bit); return; } if (on) { try { el.setPointerCapture(e.pointerId); } catch { /* navidezni kazalec */ } this.held.set(el, bit); this.src = 'dotik'; } else this.held.delete(el); el.classList.toggle('is-down', on); };
    el.addEventListener('pointerdown', set(true)); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, set(false));
    el.addEventListener('contextmenu', e => e.preventDefault());
  }
  /** Gumb »Ogenj«. Na dotik: orožje z močjo se polni, dokler gumb držiš, in ustreli, ko ga spustiš; miška ga samo klikne (moč je iz potega). dotik() = zaslon na dotik. */
  fireButton(el, dotik) {
    let drzan = false;
    el.addEventListener('pointerdown', e => {
      drzan = false;
      if (e.button || !this.weapon?.moc || !(e.pointerType !== 'mouse' || dotik())) return;
      e.preventDefault(); drzan = true; if (this.dva) { this.src = 'dotik'; this.dvojni(); return; }
      if (!this.ready || activeUnit(this.h.state()).m !== 'tla') return;
      try { el.setPointerCapture(e.pointerId); } catch { /* navidezni kazalec */ }
      this.src = 'dotik'; this.charge = 0;
    });
    el.addEventListener('pointerup', () => {
      if (!drzan || this.dva || this.charge == null) return;
      if (this.charge < DOTIK_NAJMANJ) { this.charge = null; this.h.onHint('Drži »Ogenj« za moč in spusti'); } else this.shoot();       // hiter dotik ne ustreli pred lastne noge
    });
    el.addEventListener('pointercancel', () => { if (drzan && !this.dva) this.charge = null; });
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('click', e => { if (drzan) { drzan = false; return; } if (this.dva && !e.detail && this.weapon?.moc) { this.dvojni(); return; } if (this.src !== 'miska') this.src = 'dotik'; this.fire(); });
  }

  /* ---------- miška in dotik na polju ---------- */
  down(e) {
    e.preventDefault(); document.activeElement?.blur?.();
    try { this.c.setPointerCapture(e.pointerId); } catch { /* navidezni kazalec */ }
    const p = this.at(e), miska = e.pointerType === 'mouse', mode = e.button === 2 || e.button === 1 ? 'pogled' : this.vozi ? (this.vozi.leti ? 'let' : miska ? 'poci' : 'nic') : this.ready ? (this.naMesto ? 'mesto' : 'meri') : 'pogled';
    if (mode === 'mesto') this.naTocko(p, e.pointerType === 'mouse' ? 0 : 46);       // pod prstom se mesto ne vidi
    this.src = e.pointerType === 'mouse' ? 'miska' : 'dotik';
    this.ptr.set(e.pointerId, { ...p, miska, ob: performance.now(), x0: p.x, y0: p.y, mode, btn: e.button, moved: false, old: this.ready ? { ...this.now } : null, was: this.locked });
    clearTimeout(this.drzi);
    if (mode === 'pogled' && e.pointerType !== 'mouse' && this.ptr.size === 1) this.drzi = setTimeout(() => { const q = this.ptr.get(e.pointerId); if (q && !q.moved && q.mode === 'pogled') { q.moved = true; this.h.onMesto?.(q.x, q.y); } }, 420);
    if (this.ptr.size === 2 && e.pointerType !== 'mouse') {        // drugi prst: pogled namesto namerjanja
      for (const q of this.ptr.values()) { if (q.mode === 'meri' && q.moved && q.old) { this.aim = q.old; this.lock(q.was); } q.mode = 'prsta'; }
    }
  }
  move(e) {
    const p = this.at(e), q = this.ptr.get(e.pointerId);
    if (!q) { if (e.pointerType === 'mouse') this.hover(p); return; }
    const dx = p.x - q.x, dy = p.y - q.y;
    if (q.mode === 'prsta' && this.ptr.size >= 2) {
      const [a, b] = [...this.ptr.values()], d0 = Math.hypot(a.x - b.x, a.y - b.y);
      q.x = p.x; q.y = p.y;
      const d1 = Math.hypot(a.x - b.x, a.y - b.y);
      this.h.cam.pan(dx / 2, dy / 2);
      if (d0 > 20 && d1 > 20) this.h.cam.zoomAt(d1 / d0, (a.x + b.x) / 2, (a.y + b.y) / 2);
      return;
    }
    q.x = p.x; q.y = p.y;
    const len = Math.hypot(p.x - q.x0, p.y - q.y0);
    if (!q.moved && len < 10) return;
    q.moved = true;
    if (q.mode === 'pogled') { this.h.cam.pan(dx, dy); return; }
    if (q.mode === 'let' && !q.miska) { const L = Math.hypot(p.x - q.x0, p.y - q.y0); if (L > 60) { q.x0 = p.x - (p.x - q.x0) * 60 / L; q.y0 = p.y - (p.y - q.y0) * 60 / L; } return; }      // središče potega sledi prstu, zato je obrat hiter
    if (q.mode === 'mesto') { if (this.ready) this.naTocko(p, e.pointerType === 'mouse' ? 0 : 46); return; }
    if (q.mode !== 'meri' || !this.ready) return;
    const full = Math.max(110, Math.min(this.h.cam.w, this.h.cam.h) * 0.36);
    this.aim = { a: norm(Math.round(Math.atan2(-(p.y - q.y0), p.x - q.x0) * 512 / Math.PI)), p: e.pointerType === 'mouse' ? Math.max(1, Math.min(100, Math.round((len - 10) / full * 100))) : this.now.p };
    this.lock(true);
  }
  up(e, cancel) {
    const q = this.ptr.get(e.pointerId);
    this.ptr.delete(e.pointerId);
    if (q && !cancel && q.mode === 'mesto') { if (e.pointerType === 'mouse' && this.naMesto) this.fire(); return; }
    if (!q || cancel || q.moved || q.mode === 'prsta') return;
    if (q.miska && q.btn === 0 && (q.mode === 'poci' || (q.mode === 'let' && performance.now() - q.ob < KLIK))) { if (this.vozi) this.fire(); return; }
    if (q.btn === 2) { this.h.onArmory(); return; }
    if (q.mode === 'pogled' && e.pointerType === 'mouse' && q.btn === 0) this.h.onMesto?.(q.x, q.y);
    if (q.mode !== 'meri' || e.pointerType !== 'mouse') return;       // dotik nikoli ne ustreli sam
    if (!this.weapon) return;
    if (!this.weapon.moc || this.locked) this.fire(); else this.h.onHint(this.dva ? 'Potegni za smer in moč ali dvakrat pritisni preslednico' : 'Potegni za smer in moč ali drži preslednico');
  }
  /** Premik miške brez gumba: kot od kovinarja proti kazalcu. */
  hover(p) {
    if (!this.ready || this.locked || this.charge != null || this.h.state().dej) return;
    if (this.naMesto) { this.src = 'miska'; this.naTocko(p); return; }
    const u = activeUnit(this.h.state()), w = this.h.cam.toWorld(p.x, p.y);
    if (u.m === 'tla' && [...this.held.values()].some(b => b & (LEVO | DESNO))) return;
    this.src = 'miska';
    this.aim = { a: norm(Math.round(Math.atan2(u.y - 11 - w.y, w.x - u.x) * 512 / Math.PI)), p: this.now.p };
  }

  /* ---------- vnos za en korak ---------- */
  sample() {
    const s = this.h.state(), u = activeUnit(s);
    let m = 0;
    for (const b of this.held.values()) m |= b;
    if (!u || !this.h.active()) return { m: 0, c: null };
    if (this.zap.size && !this.vozi) { this.odpni(); m = 0; for (const b of this.held.values()) m |= b; }
    m |= this.letSmer;
    if (s.stage !== 'poteza') { this.charge = null; this.aim = null; this.q = []; if (this.locked) this.lock(false); const k = this.konec && s.stage === 'umik'; this.konec = false; return { m, c: k ? { k: 'konec' } : null }; }
    if (s.dej) { this.aim = null; this.charge = null; this.hold = 0; }                       // med trajnim dejanjem se ne meri
    else if (this.naMesto && u.m !== 'vrv') {
      const t = this.mesto;
      if (this.shift) {
        t.x += ((m & DESNO ? 1 : 0) - (m & LEVO ? 1 : 0)) * 3; t.y += ((m & DOL ? 1 : 0) - (m & GOR ? 1 : 0)) * 3; m &= ~(LEVO | DESNO | GOR | DOL);
      } else { const d = (m & GOR ? 1 : 0) - (m & DOL ? 1 : 0); if (d && this.hold++ % 14 === 0) t.a = (t.a + d + 8) & 7; if (!d) this.hold = 0; }
    } else if (u.m !== 'vrv') {
      const d = (m & GOR ? 1 : 0) - (m & DOL ? 1 : 0);
      if (d) {
        // prvi pritisk premakne za eno enoto (0,35°), držanje pospešuje
        const v = this.src === 'dotik' ? TURN.dotik : TURN.tipke;
        this.frac += this.hold === 0 ? 1 : this.hold < v.wait ? 0 : Math.min(v.max, v.from + (this.hold - v.wait) * v.acc); this.hold++;
        const n = Math.floor(this.frac); this.frac -= n;
        if (n) {
          const now = this.now, right = u.dir > 0;
          let e = norm(right ? now.a : 512 - now.a); if (e > 512) e -= 1024;
          e = Math.max(-256, Math.min(256, e + d * n));
          this.aim = { a: norm(right ? e : 512 - e), p: now.p };
        }
      } else { this.hold = 0; this.frac = 0; }
    }
    if (this.charge != null) {
      if (u.m !== 'tla') this.charge = null;
      else { this.charge = Math.min(100, this.charge + CHARGE); if (s.clock <= 2) this.shoot(); }
    }
    let c = null; this.odMeri = (this.odMeri || 0) + 1;
    if (this.q.length) c = this.q.shift();
    else if (this.aim && this.odMeri >= (this.h.korakMeri || 1)) { const a = this.aim; this.aim = null; if (a.a !== u.a || a.p !== s.teams[u.team].p) { c = { k: 'meri', ...a }; this.odMeri = 0; } }
    return { m, c };
  }
}
