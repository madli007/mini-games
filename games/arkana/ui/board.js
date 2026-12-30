/* =====================================================================
   ARKANA — zaslon dvoboja (polje, roka, pregled karte, tarče, odzivi, animacije)
   new DuelView(root, opts) → .start()
   opts: { seed, players: [{ deck, name, who, bot?, botOpts? }], rules?, ruleText?, actions?, mode: 'trening'|'tutorial'|'replay'|'kampanja',
           tutorial?, onAction(actions), onEvents(events, state, action), onEnd(result), onQuit(), ui }
   botOpts: osebnost bota (bot/bot.js chooseAction opts). ruleText: pravilo pokrajine nad poljem.
   Igralec opts.me (privzeto 0) je človek; na zaslonu je vedno spodaj (prikaz d = 0), nasprotnik zgoraj (d = 1).
   Motor je vir resnice: vsa dejanja gredo skozi applyAction, UI ponuja le legalActions.
   mode 'online': stanje vodi online/duel-client.js — act() pošlje dejanje (opts.submit), poteze pridejo prek feed().
   opts.deadline() → rok poteze (časovnik), opts.emote(text) / showEmote(p, text) — vnaprej določeni emote.
   2v2 (opts.players.length === 4): prikaz d = 1 naslednji nasprotnik, 2 soigralec, 3 drugi nasprotnik. Na telefonu je
   naenkrat vidno eno tuje polje (zavihki data-tab), na širokem zaslonu vsa štiri.
   mode 'tv' (prompt 99): miza za TV in gledalce — javni pogled (publicView: brez rok, deckov, obrnjenih kart), brez gumbov in
   pregleda ob strani; napisi dogodkov enega za drugim, zadnja karta v velikem, emote igralcev in publike (showCrowd), počasnejše
   animacije (this.k), brez »Hitro«. Učinki po elementih: ui/fx.js (this.gfx; null → navadne animacije). opts.layout 'krmilnik': telefon pred TV-jem — velika roka in gumbi, majhno polje.
   opts.myDeck, opts.past (online): moj deck in poteze pred osvežitvijo strani — za odklep zgodb (ui/zgodbe.js).
   Zvok: sound.js (dogodki), music.js (podlaga po elementu mize, v napetih trenutkih dodatna plast); opts.talk = vzkliki nasprotnika
   (ui/vzkliki.js talker): { p, say(dogodek), close() }.
   ===================================================================== */
import { createGame, legalActions, applyAction, viewFor, stats, defOf, locate, tributeSets, teamOf, wonBy } from '../engine/game.js';
import { chooseAction, LEVELS } from '../bot/bot.js';
import { rngFrom } from '../engine/rng.js';
import { CARD } from '../cards/index.js';
import { cardHTML, backHTML, esc, keywordHelp, textOf, elIcon } from './card.js';
import { publicView } from '../engine/hidden.js';
import { createFx, elementOf, isLegend, causes } from './fx.js';
import { fxDialog } from './fx-settings.js';
import { RARITY_NAME, typeLine } from '../engine/describe.js';
import * as SND from '../sound.js';
import * as MUS from '../music.js';
import { isTense } from '../music/score.js';
import { soundDialog, soundIcon } from './sound-settings.js';
import * as ST from '../../../shared/storage.js';
import { ICON_IMAGES } from '../art/ikone/img/index.js';
import { TABLE_IMAGES } from '../art/mize/img/index.js';

const ICON_BASE = new URL('../art/ikone/img/', import.meta.url).href;
const TABLE_BASE = new URL('../art/mize/img/', import.meta.url).href;
/** Ikona mize (AI slika) ali rezervni znak. */
export function iconHTML(key, fb) {
  const im = ICON_IMAGES[key];
  if (!im || !/^[a-z0-9-]+\.webp$/.test(im.f)) return fb;
  return `<img class="ak-icoimg" src="${ICON_BASE}${im.f}?v=${im.v}" alt="" draggable="false" onerror="this.outerHTML='${fb}'">`;
}
/** Ozadje mize za element (ali id slike, npr. 'zmaga') → url ali null. */
export function tableURL(key) {
  const im = key && TABLE_IMAGES[String(key).toLowerCase()];
  return im && /^[a-z0-9-]+\.webp$/.test(im.f) ? `${TABLE_BASE}${im.f}?v=${im.v}` : null;
}
/** Prevladujoči element decka (seznam id-jev kart) → za ozadje mize, ko ga dvoboj ne poda. */
export function deckElement(deck) {
  if (!Array.isArray(deck)) return null;
  const n = {};
  for (const x of deck) { const c = CARD[typeof x === 'string' ? x : x?.id]; if (c?.type === 'bitje' && c.element) n[c.element] = (n[c.element] | 0) + 1; }
  return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || null;
}
/** Sprožilci, ki na polju še delujejo (oznaka ⚡ na karti). */
const LIVE_TRIG = { aura: 'Stalni učinek', onAttack: 'Ko napade', onDamage: 'Ko zada škodo', onDestroy: 'Ob uničenju', onTurnStart: 'Na začetku tvoje poteze', onTurnEnd: 'Ob koncu poteze', onWake: 'Prebujenje' };
const PHASE_ICON = { zora: ['zora', '🌅'], glavna: ['glavna', '🃏'], boj: ['boj', '⚔'], mrak: ['mrak', '🌙'] };
import { zgodbaGumb, zgodbePoDvoboju } from './zgodbe.js';
import { gameItemOf } from '../../../shared/cosmetics.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));
/** Telefon v ležečem položaju: malo višine (enak pogoj kot na koncu game.css). */
const lowLandscape = () => typeof matchMedia === 'function' && matchMedia('(orientation: landscape) and (max-height: 500px)').matches;
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const nameOf = (s, uid) => { const d = defOf(s, uid); return d.unknown ? 'obrnjena karta' : d.name; };
/** Razlage izrazov iz besedila karte (prikažejo se ob karti). */
const TERM_HELP = [
  [/ob priklicu/i, 'Ob priklicu', 'Sproži se, ko bitje prikličeš: položiš ga iz roke na polje odkrito. Če ga položiš obrnjeno v obrambo, se ne sproži.'],
  [/ob razkritju/i, 'Ob razkritju', 'Sproži se, ko se obrnjeno bitje razkrije: ko ga obrneš sam (»Obrni«) ali ko ga nasprotnik napade.'],
  [/ob uničenju/i, 'Ob uničenju', 'Sproži se, ko je bitje uničeno in gre v Pozabo.'],
  [/ko napade/i, 'Ko napade', 'Sproži se vsakič, ko to bitje napove napad (pred bojem).'],
  [/v roko/i, 'Vrne v roko', 'Karta zapusti polje in gre nazaj v roko lastnika; lahko jo odigra znova.'],
  [/pozab/i, 'Pozaba', 'Javen kup uničenih, darovanih in odvrženih kart.'],
  [/izgn/i, 'Izgnanstvo', 'Karte, odstranjene iz igre (ne vrnejo se).'],
  [/darova|daritev/i, 'Daritev', 'Svoja bitja s polja pošlješ v Pozabo kot ceno za priklic močnejšega bitja.'],
];
function termHelp(card) {
  const txt = textOf(card).lines.join(' ');
  return TERM_HELP.filter(([re]) => re.test(txt)).map(([, name, help]) => ({ name, help }));
}
const PHASE = { mulligan: 'Začetna roka', zora: 'Zora', glavna: 'Glavna faza', boj: 'Boj', mrak: 'Mrak', konec: 'Konec' };

/** Ali izbira začetne roke še velja: faza teče, igralec še ni potrdil in roka je ista kot ob odprtju okna. */
export function canMulligan(s, me, hand) {
  const P = s.players[me];
  return s.phase === 'mulligan' && s.winner == null && P.mull == null && P.hand.length === hand.length && P.hand.every((u, i) => u === hand[i]);
}

export class DuelView {
  constructor(root, opts) {
    this.root = root;
    this.o = opts;
    this.ui = opts.ui;
    this.me = opts.me ?? 0;
    this.n = opts.players.length;
    this.op = (this.me + 1) % this.n;
    this.quad = this.n > 2;
    this.tab = 1;
    this.queue = [];
    this.waiting = false;
    this.actions = [];
    this.tv = opts.mode === 'tv';
    this.fast = !!opts.fast && !this.tv;
    this.k = this.tv ? 1.6 : 1;   // TV: počasnejše animacije
    this.ctrl = opts.layout === 'krmilnik' && !this.tv;
    this.caps = [];
    this.log = [];
    this.busy = false;
    this.targeting = null;
    this.closed = false;
    this.botRng = rngFrom(String(opts.seed) + ':bot');
    this.timer = null;
  }

  /* ------------------------------------------------------------ zagon */
  start() {
    const o = this.o;
    if (o.tutorial) this.state = o.tutorial.state;
    else if (o.state) this.state = o.state;
    else this.state = createGame({ seed: o.seed, players: o.players.map(p => ({ deck: p.deck, name: p.name })), rules: o.rules || {} });
    // nadaljevanje (osvežitev strani) ali ponovitev: dejanja iz dnevnika
    if (o.actions?.length && o.mode !== 'replay') {
      for (const a of o.actions) {
        const r = applyAction(this.state, a);
        this.state = r.state;
        this.actions.push(a);
      }
      this.botRng = rngFrom(String(o.seed) + ':bot:' + this.actions.length);
      this.addLog('Dvoboj se nadaljuje iz shranjenega stanja.', 'hl');
    }
    this.replayQueue = o.mode === 'replay' ? (o.actions || []).slice() : null;
    this.build();
    this.resetFx();
    this.music();
    this.render();
    if (!this.replayQueue && !o.actions?.length && !o.tutorial) SND.play('shuffle');
    SND.loadCalls();
    this.pump();
    return this;
  }

  destroy() {
    MUS.release(this); if (!this.ended) this.o.talk?.close();
    this.closed = true; clearTimeout(this.timer); clearTimeout(this.capT); clearInterval(this.clock); this.fx?.dispose(); this.fx = null; this.mullClose?.(null); this.root.innerHTML = '';
    this.sideObs?.disconnect();
    if (this.onResize) window.removeEventListener('resize', this.onResize);
    document.body.classList.remove('ak-induel');
    document.querySelector('.ak-peekfloat')?.remove();
    document.querySelectorAll('.ak-arrow').forEach(x => x.remove());
  }

  get view() { return this.vw(this.state); }
  /** Podlaga po elementu mize; dokler element ni znan (splet, TV: decka ne vidimo), igra tema menija do prvega odkritega bitja. */
  music(el = this.element) { this.element = el; MUS.scene(el || 'meni', this); }
  /** Plast učinkov po nastavitvi »Učinki« (nova izbira velja takoj; nedokončani učinki se odrežejo, dvoboj teče naprej). */
  resetFx() { this.fx?.dispose(); this.fx = this.closed || reduced() ? null : createFx(); }
  /** Plast učinkov, če jo zdaj lahko uporabimo (sicer null → navadna animacija). */
  get gfx() { return this.fx && !this.closed && !reduced() && this.fx.ready ? this.fx : null; }
  /** Pogled na stanje s: igralec vidi svoje, TV le javno. */
  vw(s) { return this.tv ? publicView(s) : viewFor(s, this.me); }
  /** Prikaz (0 = spodaj, jaz; 1 = zgoraj) ↔ sedež v motorju. */
  D(p) { return (p - this.me + this.n) % this.n; }
  P(d) { return (this.me + d) % this.n; }
  get seats() { return this.o.players.map((_, d) => d); }
  ally(p) { return p !== this.me && teamOf(this.state, p) === teamOf(this.state, this.me); }
  /** Ime igralca za besedila (»Nasprotnik« v dvoboju, ime v 2v2). */
  nm(p) { return p === this.me && !this.tv ? 'Ti' : this.o.players[p].name; }
  /** Oprema igralca p iz trgovine (players[p].eq = equipped): ključ hrbtišča 'back', podlage 'mat' ali ovitka 'sleeve'. */
  cos(p, slot) { return gameItemOf(this.o.players[p]?.eq, 'arkana', slot)?.value.key || ''; }
  /** 2v2 na telefonu: pokaži polje igralca p. */
  showSeat(p) {
    if (!this.quad || p === this.me) return;
    this.tab = this.D(p);
    this.markTab();
  }
  markTab() {
    this.root.querySelectorAll('[data-seat]').forEach(e => e.classList.toggle('is-shown', +e.dataset.seat === this.tab));
    this.root.querySelectorAll('[data-tab]').forEach(e => e.setAttribute('aria-pressed', String(+e.dataset.tab === this.tab)));
  }
  get online() { return this.o.mode === 'online' || this.tv; }

  /* ------------------------------------------------------------ ogrodje */
  build() {
    const o = this.o;
    const opp = o.players[this.op], me = o.players[this.me];
    const hp = d => `<div class="ak-hp" aria-hidden="true"><i class="ak-hp__lag" data-hplag="${d}"></i><i class="ak-hp__fill" data-hp="${d}"></i></div>`;
    const bar = (d, pl) => `<div class="ak-bar ak-bar--opp ${d === 2 ? 'ak-bar--ally' : ''}" data-bar="${d}"><div class="ak-who">${pl.who || `<b>${esc(pl.name)}</b>`}</div><div class="ak-piles" data-piles="${d}"></div><div class="ak-vit" data-vit="${d}"></div>${hp(d)}</div>`;
    const fit = !this.quad;
    // 1v1: na namizju so ovoji .ak-lc levi stolpec (nasprotnik, poteza, jaz), sicer display: contents (vrstni red ostane)
    const lc = k => (fit ? `<div class="ak-lc ak-lc--${k}">` : ''), lcEnd = fit ? '</div>' : '';
    const side = d => `<div class="ak-hand ak-hand--opp" data-hand="${d}"></div>
      <div class="ak-side ak-side--opp" data-side="${d}"><div class="ak-row" data-row="${d}"></div><div class="ak-row ak-row--sp" data-sp="${d}"></div></div>`;
    const rule = o.ruleText ? `<div class="ak-rulebar" data-rulebar>⚖ ${esc(o.ruleText)}</div>` : '';
    this.root.innerHTML = `<section class="ak-screen ak-duel ${this.quad ? 'ak-quad' : 'ak-duel--fit'} ${this.fast ? 'ak-fast' : ''} ${this.tv ? 'ak-tv' : ''} ${this.ctrl ? 'ak-ctrl' : ''}">
      ${fit ? '<div class="ak-board">' : ''}
      ${this.quad ? `${rule}<div class="ak-tabs" role="group" aria-label="Pokaži polje">${[1, 3, 2].map(d => `<button class="ak-tab ${d === 2 ? 'is-ally' : ''}" data-tab="${d}"><b>${d === 2 ? '🤝' : '⚔'} ${esc(o.players[this.P(d)].name)}</b><small data-tabinfo="${d}"></small></button>`).join('')}</div>
      ${[1, 3, 2].map(d => `<div class="ak-seat ak-seat--${d}" data-seat="${d}">${bar(d, o.players[this.P(d)])}${side(d)}</div>`).join('')}`
    : `${lc('opp')}${bar(1, opp)}${rule}${lcEnd}${side(1)}`}
      ${lc('turn')}<div class="ak-center"><span class="ak-phase" data-phase></span><span class="ak-timer mg-hidden" data-timer></span><div class="ak-actions" data-btns></div></div>
      ${o.emotes ? '<div class="ak-emotes" data-emotes>' + o.emotes.map((t, i) => '<button class="mg-btn mg-btn--ghost mg-btn--small" data-emote="' + i + '">' + esc(t) + '</button>').join('') + '<button class="mg-btn mg-btn--ghost mg-btn--small" data-emoteoff title="' + (this.quad ? 'Skrij sporočila soigralca' : 'Skrij nasprotnikove emote') + '">' + (o.emotesOff?.() ? '🙊' : '💬') + '</button></div>' : ''}
      <div class="ak-prompt mg-hidden" data-prompt></div>${lcEnd}
      ${this.tv ? '<div class="ak-caption" data-caption aria-live="polite"></div><div class="ak-tvlast" data-tvlast></div><div class="ak-crowd" data-crowd></div>' : ''}
      <div class="ak-side ak-side--me" data-side="0"><div class="ak-row" data-row="0"></div><div class="ak-row ak-row--sp" data-sp="0"></div></div>
      <div class="ak-hand" data-hand="0"></div>
      ${lc('me')}<div class="ak-bar ak-bar--me" data-bar="0"><div class="ak-who">${me.who || `<b>${esc(me.name)}</b>`}</div><div class="ak-piles" data-piles="0"></div><div class="ak-vit" data-vit="0"></div>${hp(0)}</div>
      ${this.tv ? `<div class="mg-row ak-controls ak-controls--tv"><button class="mg-btn mg-btn--ghost mg-btn--small" data-fxset title="Učinki" aria-label="Učinki">🎇</button><button class="mg-btn mg-btn--ghost mg-btn--small" data-mute title="Zvok" aria-label="Zvok">${soundIcon()}</button></div>` : `<div class="mg-row ak-controls" style="justify-content:space-between;flex-wrap:wrap;gap:6px">
        ${fit ? '<button class="mg-btn mg-btn--ghost mg-btn--small ak-logbtn" data-logbtn aria-label="Dnevnik dvoboja">📜<span class="ak-logbtn__t"> Dnevnik</span></button>' : '<details class="ak-logbox" style="flex:1;min-width:200px"><summary>Dnevnik dvoboja</summary><ol class="ak-log" data-log></ol></details>'}
        <div class="mg-row" style="gap:6px">
          <button class="mg-btn mg-btn--ghost mg-btn--small" data-fast>${this.fast ? '⏩ Hitro: da' : '▶ Hitro: ne'}</button>
          <button class="mg-btn mg-btn--ghost mg-btn--small" data-fxset title="Učinki" aria-label="Učinki">🎇</button>
          <button class="mg-btn mg-btn--ghost mg-btn--small" data-mute title="Zvok" aria-label="Zvok">${soundIcon()}</button>
          ${o.mode === 'online' && !this.quad ? `<button class="mg-btn mg-btn--ghost mg-btn--small" data-layout title="Postavitev za igranje pred TV-jem: velika roka in gumbi" aria-pressed="${this.ctrl}">🎮 Krmilnik</button>` : ''}
          ${o.mode === 'replay' ? '<button class="mg-btn mg-btn--ghost mg-btn--small" data-stop>⏹ Ustavi</button>' : o.mode === 'tutorial' ? '<button class="mg-btn mg-btn--ghost mg-btn--small" data-quit>Zapusti vodič</button>' : '<button class="mg-btn mg-btn--danger mg-btn--small" data-concede>⚑ Predaja</button>'}
        </div>
      </div>`}${lcEnd}
      ${fit && !this.tv ? `</div>
      <aside class="ak-sidepanel">
        <div class="ak-peek" data-peek><p class="mg-muted ak-peek__empty">Pokaži z miško na karto in tu vidiš, kaj dela.</p></div>
        <div class="ak-sidelog"><button class="ak-sidelog__head" data-sidelog aria-expanded="false">📜 Dnevnik dvoboja <span data-logn></span><i>▸</i></button><ol class="ak-log" data-log></ol></div>
      </aside>` : fit ? '</div>' : ''}
    </section>`;
    this.el = sel => this.root.querySelector(sel);
    document.body.classList.toggle('ak-induel', fit);
    // ozadje mize: podan url (kampanja: pokrajina), element ali prevladujoči element nasprotnikovega decka
    this.element = o.arena || deckElement(o.players?.[this.op]?.deck) || deckElement(o.players?.[this.me]?.deck)
      || deckElement(Object.values(this.state?.cards || {}).filter(c => c.owner === this.op).map(c => c.id));   // online: decki niso podani
    const bg = o.arenaURL || tableURL(this.element);
    if (bg) { const d = document.createElement('div'); d.className = 'ak-arenabg'; d.style.backgroundImage = `url("${bg}")`; this.root.prepend(d); }
    for (const d of this.seats) {
      const p = this.P(d), mat = this.cos(p, 'mat'), sl = this.cos(p, 'sleeve');
      if (mat) this.el(`[data-side="${d}"]`).classList.add('ak-mat', 'ak-mat--' + mat);
      if (sl) for (const x of ['side', 'hand']) this.el(`[data-${x}="${d}"]`).classList.add('ak-sl', 'ak-sl--' + sl);
    }
    const R = this.root;
    R.querySelector('[data-layout]')?.addEventListener('click', e => {
      this.ctrl = !this.ctrl;
      R.querySelector('.ak-duel').classList.toggle('ak-ctrl', this.ctrl);
      e.currentTarget.setAttribute('aria-pressed', String(this.ctrl));
      this.o.onLayout?.(this.ctrl ? 'krmilnik' : 'navadno');
      SND.play('click');
      requestAnimationFrame(() => this.fit(true));
    });
    if (R.querySelector('[data-fast]')) R.querySelector('[data-fast]').onclick = () => {
      this.fast = !this.fast;
      R.querySelector('.ak-duel').classList.toggle('ak-fast', this.fast);
      R.querySelector('[data-fast]').textContent = this.fast ? '⏩ Hitro: da' : '▶ Hitro: ne';
      this.o.onFast?.(this.fast);
    };
    R.querySelector('[data-fxset]').onclick = () => { SND.play('click'); fxDialog(this.ui, { onChange: () => this.resetFx() }); };
    R.querySelector('[data-mute]').onclick = () => {
      SND.play('click');
      const onChange = () => { const b = R.querySelector('[data-mute]'), m = R.querySelector('[data-emoteoff]'); if (b) b.textContent = soundIcon(); if (m) m.textContent = o.emotesOff?.() ? '🙊' : '💬'; };
      soundDialog(this.ui, { onChange, quiet: o.toggleEmotes ? { get: () => !!o.emotesOff?.(), toggle: () => o.toggleEmotes() } : null });
    };
    R.querySelector('[data-concede]')?.addEventListener('click', async () => {
      if (this.state.winner != null) return;
      if (!(await this.ui.confirm((this.quad ? 'Res se predaš? V 2v2 to pomeni predajo cele ekipe.' : this.online ? 'Res se predaš? Ta igra šteje kot poraz.' : 'Res se predaš? Dvoboj šteje kot poraz.'), { title: 'Predaja', yes: 'Predaj se', danger: true }))) return;
      this.act({ type: 'concede', p: this.me });
    });
    R.querySelector('[data-stop]')?.addEventListener('click', () => { this.closed = true; clearTimeout(this.timer); this.o.onQuit?.(); });
    R.querySelector('[data-quit]')?.addEventListener('click', () => { this.closed = true; clearTimeout(this.timer); this.o.onQuit?.(); });
    R.querySelector('.ak-duel').addEventListener('click', e => this.onClick(e));
    R.querySelector('[data-emotes]')?.addEventListener('click', e => {
      const b = e.target.closest('[data-emote]');
      if (b) { this.o.emote?.(o.emotes[+b.dataset.emote]); b.disabled = true; setTimeout(() => { b.disabled = false; }, 2500); return; }
      const off = e.target.closest('[data-emoteoff]');
      if (off) off.textContent = this.o.toggleEmotes?.() ? '🙊' : '💬';
    });
    if (this.quad) this.markTab();
    if (o.deadline) this.clock = setInterval(() => this.renderTimer(), 500);
    this.setupDrag();
    this.setupPeek();
    const sp = R.querySelector('.ak-sidepanel');
    const setLog = open => { sp?.classList.toggle('is-logopen', open); R.querySelector('[data-sidelog]')?.setAttribute('aria-expanded', String(open)); };
    setLog(!!ST.load('arkana:sidelog', false));
    R.querySelector('[data-sidelog]')?.addEventListener('click', () => { const open = !sp.classList.contains('is-logopen'); setLog(open); ST.save('arkana:sidelog', open); SND.play('click'); });
    R.querySelector('[data-logbtn]')?.addEventListener('click', () => {
      SND.play('click');
      this.ui.modal({ title: 'Dnevnik dvoboja', html: `<ol class="ak-log ak-log--modal">${this.log.slice().reverse().map(l => `<li class="${l.cls}">${esc(l.text)}</li>`).join('')}</ol>` });
    });
    if (fit) {
      if (typeof ResizeObserver === 'function') {
        this.sideObs = new ResizeObserver(() => this.fitSide());
        R.querySelectorAll('.ak-lc, .ak-board').forEach(e => this.sideObs.observe(e));
      }
      this.onResize = () => { cancelAnimationFrame(this._fitRaf); this._fitRaf = requestAnimationFrame(() => this.fit(true)); };
      window.addEventListener('resize', this.onResize);
    }
  }

  /** Miza brez drsenja: velikost mesta za bitje (--slot) je največja, pri kateri gre vse na zaslon. */
  fit(full = true) {
    const sec = this.root.querySelector('.ak-duel--fit');
    if (!sec || !sec.isConnected) return;
    const board = sec.querySelector('.ak-board');
    const over = () => board.scrollHeight > board.clientHeight + 1 || board.scrollWidth > board.clientWidth + 1;
    if (!full && !over()) return;
    const top = sec.getBoundingClientRect().top + window.scrollY;
    const min = lowLandscape() && !this.ctrl && !this.tv ? 250 : 420;
    sec.style.height = Math.max(min, window.innerHeight - top - 4) + 'px';
    const rowW = board.clientWidth - 16;
    let lo = 40, hi = Math.min(190, Math.floor((rowW - 4 * 8) / 5));
    const set = v => sec.style.setProperty('--slot', v + 'px');
    if (hi < lo) hi = lo;
    set(hi);
    if (over()) {
      while (hi - lo > 1) { const m = (lo + hi) >> 1; set(m); if (over()) hi = m; else lo = m; }
      set(lo);
    }
  }

  /** Levi stolpec (namizje 1v1): blok s fazo in gumbi na sredino prostora med trakovoma; če je previsok, drsi. */
  fitSide() {
    const [a, b, c] = this.root.querySelectorAll('.ak-lc');
    if (!c) return;
    b.style.top = b.style.maxHeight = '';
    b.classList.remove('is-tight');
    if (getComputedStyle(b).display === 'contents') return;
    const from = a.getBoundingClientRect().bottom + 6, to = c.getBoundingClientRect().top - 6;
    if (b.scrollHeight > to - from) { b.style.maxHeight = Math.max(60, to - from) + 'px'; b.classList.add('is-tight'); }
    const r = b.getBoundingClientRect();
    b.style.top = Math.round((from + to - r.top - r.bottom) / 2) + 'px';
  }

  /* ------------------------------------------------------------ pregled karte ob prehodu z miško */
  setupPeek() {
    if (typeof matchMedia !== 'function' || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const R = this.root.querySelector('.ak-duel');
    let cur = null;
    R.addEventListener('pointerover', e => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const c = e.target.closest('[data-uid], [data-peekuid]');
      if (!c || c.closest('[data-hand]:not([data-hand="0"])')) return;
      const u = c.dataset.uid || c.dataset.peekuid;
      if (u === cur) return;
      cur = u;
      this.peek(cur, c);
    });
    R.addEventListener('pointerout', e => {
      const c = e.target.closest('[data-uid], [data-peekuid]');
      if (!c || (e.relatedTarget && c.contains(e.relatedTarget))) return;
      cur = null;
      this.hideFloat();
    });
  }
  peek(uid, el) {
    const s = this.view;
    if (!locate(s, uid)) return;
    const info = this.infoFor(uid);
    const html = `${info.card}<div class="ak-peek__info">${info.side}</div>`;
    const panel = this.el('[data-peek]');
    if (panel && panel.offsetParent) { panel.innerHTML = html; return; }
    // brez stranskega stolpca (ožje okno): plavajoči pregled ob karti
    let f = document.querySelector('.ak-peekfloat');
    if (!f) { f = document.createElement('div'); f.className = 'ak-peekfloat'; document.body.appendChild(f); }
    f.innerHTML = html;
    const r = el.getBoundingClientRect(), W = 250, H = f.offsetHeight || 420;
    const left = r.right + 12 + W < innerWidth ? r.right + 12 : Math.max(6, r.left - W - 12);
    f.style.left = left + 'px';
    f.style.top = Math.max(6, Math.min(innerHeight - H - 6, r.top + r.height / 2 - H / 2)) + 'px';
    f.classList.add('is-on');
  }
  hideFloat() { document.querySelector('.ak-peekfloat')?.classList.remove('is-on'); }

  /** Velika karta in razlage (za pregled ob kliku in ob prehodu z miško). */
  infoFor(uid) {
    const s = this.view;
    const L = locate(s, uid);
    const zone = L?.zone === 'field' ? 'creature' : L?.zone === 'spells' ? 'spell' : 'other';
    const d = defOf(s, uid, zone);
    const st = L?.zone === 'field' && !d.unknown ? stats(s, uid) : null;
    const hidden = d.unknown;
    const kwh = hidden ? [] : [...keywordHelp(d), ...termHelp(d)];
    const extra = [];
    if (st && (st.atk !== d.atk || st.def !== d.def)) extra.push(`Trenutno: NAP ${st.atk} · OBR ${st.def} (osnova ${d.atk} / ${d.def})`);
    const slot = L && (L.zone === 'field' || L.zone === 'spells') ? s.players[L.p][L.zone][L.i] : null;
    if (slot?.down && !hidden) extra.push(L.p === this.me ? 'Karta je obrnjena (nasprotnik je ne vidi).' : 'Karta je obrnjena — v uganki vidiš tudi take.');
    if (L?.zone === 'field' && slot) extra.push(slot.pos === 'def' ? 'Položaj: obramba (v boju šteje OBR).' : 'Položaj: napad (v boju šteje NAP).');
    if (slot?.att) extra.push('V tej potezi je že napadlo.');
    if (slot?.stun) extra.push('Ne more napadati.');
    if (L?.zone === 'spells' && L.p === this.me && slot?.down && slot.turn >= s.turn && !hidden) extra.push('Aktivirati jo je mogoče šele od naslednje poteze.');
    if (!hidden && d.type === 'bitje' && d.level >= 5) extra.push(`Raven ${d.level}: za priklic moraš darovati svoja bitja s skupno ravnjo vsaj ${d.level}.`);
    // Zveza: ali pogoj ta hip drži (na mojih kartah v roki in na polju)
    const rod = !hidden && L?.p === this.me && (L.zone === 'hand' || L.zone === 'field') && (d.effects || []).find(f => f.condition?.zveza && (L.zone === 'hand' || f.trigger !== 'onSummon'))?.condition.zveza;
    if (rod) {
      const mate = s.players[this.me].field.find(x => x && !x.down && x.uid !== uid && defOf(s, x.uid).rod === rod);
      extra.push(mate ? `✔ Zveza zdaj velja: na polju je ${nameOf(s, mate.uid)}.` : `✖ Zveza zdaj ne velja: na polju nimaš drugega odkritega bitja rodu ${rod}, zato učinka ne bo.`);
    }
    const card = hidden ? backHTML({ size: 'l', back: L ? this.cos(L.p, 'back') : '' }) : cardHTML(d, { size: 'l', atk: st?.atk, def: st?.def });
    const side = `${hidden ? '<p class="mg-muted">Obrnjena karta. Kaj je, izveš, ko se razkrije.</p>' : `<p class="mg-small mg-muted" style="margin:0">${esc(typeLine(d))} · ${RARITY_NAME[d.rarity]}${d.level ? ` · raven ${d.level}` : ''}</p>`}
        ${hidden ? '' : `<div class="ak-peek__text">${textOf(d).lines.map(l => `<p>${esc(l)}</p>`).join('')}</div>`}
        ${hidden ? '' : zgodbaGumb(d.id)}
        ${kwh.map(k => `<p class="ak-kwhelp"><b>${esc(k.name)}</b> — ${esc(k.help)}</p>`).join('')}
        ${extra.map(x => `<p class="ak-kwhelp">${esc(x)}</p>`).join('')}`;
    return { d, L, st, hidden, card, side };
  }

  /* ------------------------------------------------------------ izris */
  render() {
    const s = this.view;
    const legal = this.myLegal();
    for (const d of this.seats) {
      const p = this.P(d);
      const P = s.players[p];
      // vitalnost
      const v = this.el(`[data-vit="${d}"]`);
      const shown = +(v.dataset.v ?? P.vit);
      if (shown !== P.vit) this.countTo(v, shown, P.vit); else v.innerHTML = `<small>VITALNOST</small>${P.vit}`;
      v.dataset.v = P.vit;
      v.classList.toggle('low', P.vit <= 1000);
      // trak vitalnosti: polnilo takoj, rdeča »sled« z zamikom (vidiš, koliko je šlo)
      this.vitMax = Math.max(this.vitMax || 4000, P.vit);
      const pct = Math.max(0, Math.min(100, P.vit / this.vitMax * 100)) + '%';
      const fill = this.el(`[data-hp="${d}"]`), lag = this.el(`[data-hplag="${d}"]`);
      if (fill) { fill.style.width = pct; fill.classList.toggle('low', P.vit <= 1000); }
      if (lag) lag.style.width = pct;
      this.el(`[data-piles="${d}"]`).innerHTML = `<button class="ak-pile" data-pile="deck" data-deck="${d}" data-p="${p}" title="Deck: ${P.deck.length} kart">${this.cos(p, 'back') ? `<i class="ak-mini">${backHTML({ size: 's', back: this.cos(p, 'back') })}</i>` : iconHTML('deck', '🂠')} ${P.deck.length}</button><button class="ak-pile" data-pile="pozaba" data-p="${p}" title="Pozaba (tapni za ogled)">${iconHTML('pozaba', '🜂')} ${P.pozaba.length}</button>${P.exile.length ? `<span class="ak-pile" title="Izgnanstvo">✕ ${P.exile.length}</span>` : ''}`;
      // polje
      this.el(`[data-row="${d}"]`).innerHTML = P.field.map((x, i) => `<div class="ak-slot" data-slot="${d}:${i}">${x ? this.fieldCard(s, x, p, legal) : ''}</div>`).join('');
      this.el(`[data-sp="${d}"]`).innerHTML = P.spells.map((x, i) => `<div class="ak-slot" data-sslot="${d}:${i}">${x ? this.spellCard(s, x, p) : ''}</div>`).join('') + this.graveHTML(s, P, p, d);
    }
    // roke
    const myHand = s.players[this.me].hand;
    this.el('[data-hand="0"]').innerHTML = myHand.map(uid => {
      const d = defOf(s, uid);
      if (d.unknown) return backHTML({ size: 's', uid, back: this.cos(this.me, 'back') });
      const ready = this.actsFor(uid, legal).length > 0;
      return cardHTML(d, { size: 's', uid, cls: ready ? 'is-ready' : '' });
    }).join('');
    for (const d of this.seats.slice(1)) {
      const P = s.players[this.P(d)];
      this.el(`[data-hand="${d}"]`).innerHTML = P.hand.map(uid => backHTML({ size: 's', uid, back: this.cos(this.P(d), 'back') })).join('');
      if (this.quad) {
        this.el(`[data-tabinfo="${d}"]`).textContent = `✋${P.hand.length} · ⚔${P.field.filter(Boolean).length} · 🂠${P.spells.filter(Boolean).length}`;
        this.el(`[data-tab="${d}"]`).classList.toggle('is-active', s.winner == null && s.active === this.P(d) && s.phase !== 'mulligan');
        this.el(`[data-bar="${d}"]`).classList.toggle('is-active', s.winner == null && s.active === this.P(d) && s.phase !== 'mulligan');
      }
    }
    // TV: vrstica igralca na potezi sveti (tudi 1v1)
    if (this.tv) for (const d of this.seats) this.el(`[data-bar="${d}"]`)?.classList.toggle('is-active', s.winner == null && s.phase !== 'mulligan' && s.active === this.P(d));
    // faza in gumbi
    const turnOf = s.winner != null ? '' : s.phase === 'mulligan' ? '' : this.tv ? `na potezi: ${esc(this.nm(s.active))}` : s.active === this.me ? 'Tvoja poteza' : this.quad ? `${this.ally(s.active) ? '🤝 ' : ''}${esc(this.nm(s.active))}` : 'Nasprotnik';
    const pi = PHASE_ICON[s.phase];
    this.el('[data-phase]').innerHTML = `${pi ? `<span class="ak-phico">${iconHTML(pi[0], pi[1])}</span>` : ''}${s.turn ? `Poteza ${s.turn} · ` : ''}<b>${PHASE[s.phase] || ''}</b>${turnOf ? ' · ' + turnOf : ''}`;
    const btns = [];
    if (this.o.mode !== 'replay') {
      if (legal.some(a => a.type === 'battle')) btns.push('<button class="mg-btn mg-btn--pink mg-btn--small" data-do="battle">⚔ Boj</button>');
      if (legal.some(a => a.type === 'end')) btns.push(`<button class="mg-btn mg-btn--cyan mg-btn--small" data-do="end">${s.phase === 'boj' ? 'Konec poteze' : 'Konec poteze ⏭'}</button>`);
    }
    this.el('[data-btns]').innerHTML = btns.join('');
    this.renderPrompt(s, legal);
    this.markTargets();
    // okno za odziv: karte, s katerimi se lahko odzoveš, utripajo (tap → pregled z gumbom »Odzovi se«)
    const resp = new Set(legal.filter(a => a.type === 'respond').map(a => a.uid));
    this.root.querySelectorAll('.ak-duel [data-uid]').forEach(e => e.classList.toggle('is-respond', resp.has(e.dataset.uid)));
    if (this.gone) this.root.querySelectorAll('[data-row] [data-uid], [data-sp] [data-uid]').forEach(e => { if (this.gone.has(e.dataset.uid)) e.style.visibility = 'hidden'; });   // izris sredi animacije uničenih kart ne vrne
    this.renderLog();
    this.renderTimer();
    if (!this._fitted) { this._fitted = true; requestAnimationFrame(() => this.fit(true)); } else this.fit(false);
  }

  /** Kratek namig: kaj lahko igralec zdaj naredi. */
  hintText(s, legal) {
    if (s.winner != null || s.phase === 'mulligan' || this.o.mode === 'replay') return '';
    if (s.active !== this.me) return `${this.quad ? esc(this.nm(s.active)) : 'Nasprotnik'} je na potezi …`;
    if (!legal.length) return '';
    const has = t => legal.some(a => a.type === t);
    const P = s.players[this.me];
    const inHand = t => legal.some(a => a.type === t && P.hand.includes(a.uid));
    if (s.phase === 'boj') {
      return has('attack') ? '⚔ Boj: tapni svoje bitje z <b class="ak-g">zeleno obrobo</b> in izberi, koga napade. Ko končaš, »Konec poteze«.' : 'Napadov ni več. Tapni »Konec poteze«.';
    }
    const can = [];
    if (inHand('summon')) can.push('prikliči bitje iz roke');
    if (inHand('cast') || inHand('setCard')) can.push('odigraj ali nastavi urok/zanko');
    if (has('flip') || has('position')) can.push('obrni ali premakni bitje na polju');
    if (has('battle')) can.push('pojdi v <b>⚔ Boj</b>');
    const first = s.turn === 1 && !has('battle') ? ' (prva poteza: brez napada)' : '';
    return can.length ? `Tvoja poteza: ${can.join(' · ')} ali končaj potezo${first}.<span class="ak-hint2"> Karte, ki jih lahko uporabiš, imajo <b class="ak-g">zeleno obrobo</b>.</span>` : `Ni več dejanj — tapni »Konec poteze«${first}.`;
  }

  /** Časovnik poteze (online). */
  renderTimer() {
    const el = this.el && this.el('[data-timer]');
    if (!el) return;
    const dl = this.o.deadline?.();
    if (!dl || this.state.winner != null) { el.classList.add('mg-hidden'); return; }
    const left = Math.max(0, Math.ceil((dl - Date.now()) / 1000));
    el.classList.remove('mg-hidden');
    el.classList.toggle('is-low', left <= 10);
    el.textContent = `⏱ ${left} s`;
    if (left <= 5 && left > 0 && left !== this._tick && this.o.myClock?.()) { this._tick = left; SND.play('tick', { gain: 0.5 }); }
  }

  /** TV: vzklik iz publike ob robu mize. */
  showCrowd(name, text) {
    const box = this.el && this.el('[data-crowd]');
    if (!box) return;
    const b = document.createElement('div');
    b.className = 'ak-crowd__msg';
    b.innerHTML = `<small>iz publike · ${esc(name)}</small>${esc(text)}`;
    box.appendChild(b);
    while (box.children.length > 4) box.firstChild.remove();
    SND.play('emote', { gain: 0.4, rate: 1.2 });
    setTimeout(() => b.remove(), 4000);
  }
  /** TV: napisi dogodkov, eden naenkrat (velika pisava). */
  caption(lines) {
    if (!this.tv || !lines.length) return;
    this.caps.push(...lines);
    if (this.caps.length > 6) this.caps.splice(0, this.caps.length - 6);
    if (!this.capT) this.nextCaption();
  }
  nextCaption() {
    const el = this.el && this.el('[data-caption]');
    const t = this.caps.shift();
    if (!el || this.closed) return;
    if (t == null) { this.capT = null; el.classList.remove('is-on'); return; }
    el.textContent = t;
    el.classList.remove('is-on'); void el.offsetWidth; el.classList.add('is-on');
    this.capT = setTimeout(() => this.nextCaption(), this.caps.length > 2 ? 1300 : 2200);
  }
  /** Besedila napisov za dogodke ene poteze (napad + škoda v enem stavku). */
  captionsFor(events, pv, nv) {
    const n = u => nameOf(nv.cards[u]?.id ? nv : pv, u);
    const out = [], used = new Set();
    events.forEach((e, i) => {
      if (used.has(i)) return;
      if (e.t === 'attack') {
        let dmg = 0;
        const kill = [];
        for (let j = i + 1; j < events.length && events[j].t !== 'attack'; j++) {
          const f = events[j];
          if (f.t === 'damage') { dmg += f.amount | 0; used.add(j); }
          if (f.t === 'destroy') { kill.push(n(f.uid)); used.add(j); }
        }
        out.push(`${n(e.uid)} napade ${e.target === 'direct' ? this.nm(e.tp) : n(e.target)}${dmg ? ` — ${dmg} škode` : ''}${kill.length ? ` · uničeno: ${kill.join(', ')}` : ''}`);
        return;
      }
      const t = {
        summon: () => (e.down ? `${this.nm(e.p)} položi bitje obrnjeno` : `${this.nm(e.p)} prikliče ${n(e.uid)}`),
        set: () => `${this.nm(e.p)} nastavi karto obrnjeno`,
        cast: () => `${this.nm(e.p)}: urok ${n(e.uid)}${e.target ? ` → ${n(e.target)}` : ''}`,
        trap: () => `Zanka! ${n(e.uid)} (${this.nm(e.p)})`,
        damage: () => `${this.nm(e.p)}: −${e.amount} vitalnosti`,
        heal: () => `${this.nm(e.p)}: +${e.amount} vitalnosti`,
        destroy: () => `Uničeno: ${n(e.uid)}`,
        negate: () => 'Preklicano!',
        reveal: () => `Razkrito: ${n(e.uid)}`,
        lose: () => (e.reason === 'deck' ? `${this.nm(e.p)}: prazen deck!` : e.reason === 'concede' ? `${this.nm(e.p)} se preda` : `${this.nm(e.p)}: vitalnost 0`),
      }[e.t]?.();
      if (t) out.push(t);
    });
    return out;
  }
  /** TV: zadnja odigrana karta v velikem za ~2,5 s. */
  tvLast(s, uid) {
    const box = this.el && this.el('[data-tvlast]');
    const d = defOf(s, uid);
    if (!box || d.unknown) return;
    box.innerHTML = `<div class="ak-tvlast__card">${cardHTML(d, { size: 'm' })}</div><div class="ak-tvlast__who">${esc(this.nm(s.cards[uid]?.owner ?? 0))}</div>`;
    box.classList.remove('is-on'); void box.offsetWidth; box.classList.add('is-on');
    clearTimeout(this.lastT);
    this.lastT = setTimeout(() => box.classList.remove('is-on'), 2600);
  }

  /** Emote igralca p (oblaček ob njegovi vrstici). */
  showEmote(p, text) {
    const bar = this.root.querySelector(`[data-bar="${this.D(p)}"]`);
    if (this.quad) this.ui.toast(`${this.nm(p)}: ${text}`, { icon: this.ally(p) ? '🤝' : '💬' });
    if (!bar) return;
    bar.querySelector('.ak-emote')?.remove();
    const b = document.createElement('div');
    b.className = 'ak-emote';
    b.textContent = text;
    bar.appendChild(b);
    SND.play('emote', { gain: 0.6 });
    setTimeout(() => b.remove(), 2600);
  }

  fieldCard(s, x, p, legal) {
    const d = defOf(s, x.uid, 'creature');
    const cls = [x.pos === 'def' ? 'is-def' : '', x.down ? 'is-down' : '', x.att ? 'is-used' : ''];
    if (p === this.me && this.actsFor(x.uid, legal).length) cls.push('is-ready');
    if (x.down && d.unknown) return backHTML({ size: 's', uid: x.uid, cls: cls.join(' '), back: this.cos(p, 'back') });
    const st = stats(s, x.uid);
    const badges = [];
    if (x.stun) badges.push(`<i class="ak-badge ak-badge--stun" title="Ne more napadati (še ${x.stun} ${x.stun === 1 ? 'poteza' : 'poteze'})">⛓</i>`);
    const live = x.down ? [] : [...new Set((d.effects || []).map(f => f.trigger).filter(t => LIVE_TRIG[t] && !(t === 'onWake' && x.awake)))];
    if (live.length) badges.push(`<i class="ak-badge ak-badge--fx" title="${esc(live.map(t => LIVE_TRIG[t]).join(' · '))}">⚡</i>`);
    const extra = badges.length ? `<span class="ak-badges">${badges.join('')}</span>` : '';
    return cardHTML(d, { size: 's', uid: x.uid, atk: st.atk, def: st.def, pos: x.pos, cls: cls.join(' ') + (x.down ? ' ak-mine-down' : '') + (x.stun ? ' is-stun' : ''), extra });
  }
  /** Pozaba na mizi: vrhnja karta in število (tap → ves kup). */
  graveHTML(s, P, p, d) {
    const top = P.pozaba[P.pozaba.length - 1];
    const card = top ? cardHTML(defOf(s, top), { size: 's' }) : `<span class="ak-grave__empty">${iconHTML('pozaba', '🜂')}</span>`;
    return `<button class="ak-slot ak-grave" data-pile="pozaba" data-p="${p}" data-grave="${d}"${top ? ` data-peekuid="${top}"` : ''} title="Pozaba: ${P.pozaba.length} — tapni za ogled">${card}<span class="ak-grave__n">${P.pozaba.length}</span><span class="ak-grave__lbl">Pozaba</span></button>`;
  }
  spellCard(s, x, p) {
    const d = defOf(s, x.uid, 'spell');
    if (x.down && d.unknown) return backHTML({ size: 's', uid: x.uid, back: this.cos(p, 'back') });
    return cardHTML(d, { size: 's', uid: x.uid, cls: x.down ? 'is-down ak-mine-down' : '' });
  }

  renderPrompt(s, legal) {
    const box = this.el('[data-prompt]');
    let html = '';
    if (this.tv) {   // TV: le, kdo razmišlja (brez namigov in gumbov)
      html = s.winner != null ? '' : s.window ? `<p>${esc(this.nm(s.window.p))} razmišlja o odzivu …</p>` : s.pending ? `<p>${esc(this.nm(s.pending.p))} odvrže karto …</p>` : s.phase === 'mulligan' ? '<p>Igralci izbirajo začetno roko …</p>' : '';
      box.innerHTML = html;
      box.classList.toggle('mg-hidden', !html);
      return;
    }
    const tut = this.o.tutorial && this.tutStep();
    if (tut) html += `<div class="ak-tut" style="flex:1 1 100%"><h3>Korak ${this.tutIndex + 1}/${this.o.tutorial.steps.length}: ${esc(tut.title)}</h3><p>${tut.text}</p></div>`;
    if (this.targeting) {
      const direct = this.targeting.options.filter(o => o.key.startsWith('direct:'));
      html += `<p>🎯 ${esc(this.targeting.label)}${this.targeting.note ? `<br><small>${esc(this.targeting.note)}</small>` : ''}</p>${direct.map(o => `<button class="mg-btn mg-btn--pink mg-btn--small" data-tkey="${o.key}">⚔ Neposredno${this.quad ? ' · ' + esc(this.nm(this.P(+o.key.slice(7)))) : ''}${o.badge ? ` (${esc(o.badge.txt)})` : ''}</button>`).join('')}<button class="mg-btn mg-btn--ghost mg-btn--small" data-cancel>Prekliči</button>`;
    } else if (s.winner == null && s.window && s.window.p === this.me && this.o.mode !== 'replay') {
      const top = s.chain[s.chain.length - 1];
      const who = this.quad ? esc(this.nm(top.p)) : 'Nasprotnik';
      const tp = top.kind === 'attack' ? top.tp : null;
      const what = top.kind === 'attack' ? `${who} napada: <b>${esc(nameOf(s, top.uid))}</b> → <b>${top.target === 'direct' ? (tp === this.me || tp == null ? 'tebe neposredno' : 'soigralca neposredno') : esc(nameOf(s, top.target)) + (this.quad && tp !== this.me ? ' (soigralec)' : '')}</b>`
        : top.kind === 'summon' ? `${who}: priklic — <b>${esc(nameOf(s, top.uid))}</b>`
          : `${who} igra <b>${esc(nameOf(s, top.uid))}</b>`;
      const opts = legal.filter(a => a.type === 'respond');
      const byUid = [...new Set(opts.map(a => a.uid))];
      const pick = byUid.length <= 2
        ? byUid.map(u => `<button class="mg-btn mg-btn--pink mg-btn--small ak-respbtn" data-respond="${u}" title="${esc(nameOf(s, u))}">⚡ ${esc(nameOf(s, u))}</button>`).join('')
        : `<button class="mg-btn mg-btn--pink mg-btn--small" data-respondpick>⚡ Izberi odziv (${byUid.length})</button>`;
      html += `<p>${what}. Se odzoveš? <small class="ak-dimtxt">Karte za odziv utripajo.</small></p>${pick}${legal.some(a => a.type === 'pass') ? '<button class="mg-btn mg-btn--ghost mg-btn--small" data-do="pass">Naprej ⏭</button>' : ''}`;
    } else if (s.pending && s.pending.p === this.me) {
      html += `<p>V roki imaš preveč kart. Tapni karto, ki gre v Pozabo (še ${s.pending.n}).</p>`;
    } else if (s.winner == null && s.window && s.window.p !== this.me) {
      html += `<p>${this.quad ? esc(this.nm(s.window.p)) : 'Nasprotnik'} razmišlja o odzivu …</p>`;
    } else if (this.online && (this.waiting || this.o.pending?.())) {
      html += '<p class="mg-pulse">Čakam na nasprotnika …</p>';
    }
    const hint = !html && this.hintText(s, legal);
    if (hint) html = `<p>${hint}</p>`;
    box.innerHTML = html;
    box.classList.toggle('is-hint', !!hint);
    // miza brez drsenja: okvir ostane (stalna višina), sicer se skrije
    box.classList.toggle('mg-hidden', !html && this.quad);
  }

  markTargets() {
    const R = this.root;
    R.querySelectorAll('.is-target').forEach(e => e.classList.remove('is-target'));
    R.querySelectorAll('.ak-tbadge').forEach(e => e.remove());
    R.querySelector('.ak-duel')?.classList.toggle('is-targeting', !!this.targeting);
    if (!this.targeting) return;
    const tabs = new Set();
    if (this.targeting.from) R.querySelector(`.ak-duel [data-uid="${this.targeting.from}"]`)?.classList.add('is-attacker');
    for (const t of this.targeting.options) {
      const el = t.key.startsWith('direct:') ? R.querySelector(`[data-bar="${t.key.slice(7)}"]`) : R.querySelector(`.ak-duel [data-uid="${t.key}"]`);
      el?.classList.add('is-target');
      if (el && t.badge) {
        const b = document.createElement('span');
        b.className = `ak-tbadge ak-tbadge--${t.badge.cls}${t.badge.def ? ' is-def' : ''}`;
        b.textContent = t.badge.txt;
        if (t.badge.sub) { const i = document.createElement('small'); i.textContent = t.badge.sub; b.appendChild(i); }
        (el.classList.contains('ak-card') ? el.parentElement : el).appendChild(b);
      }
      const seat = el?.closest('[data-seat]')?.dataset.seat;
      if (seat) tabs.add(+seat);
    }
    // 2v2: zavihki s tarčami utripajo; če na vidnem polju ni tarče, pokaži prvo, kjer je
    for (const d of tabs) R.querySelector(`[data-tab="${d}"]`)?.classList.add('is-target');
    if (tabs.size && !tabs.has(this.tab)) { this.tab = [...tabs][0]; this.markTab(); }
  }

  addLog(text, cls = '') {
    this.log.push({ text, cls });
    if (this.log.length > 80) this.log.shift();
  }
  renderLog() {
    const el = this.el('[data-log]');
    if (el) el.innerHTML = this.log.slice().reverse().map(l => `<li class="${l.cls}">${esc(l.text)}</li>`).join('');
    const n = this.el('[data-logn]');
    if (n) n.textContent = this.log.length ? `(${this.log.length})` : '';
  }

  countTo(el, from, to) {
    const t0 = performance.now(), dur = this.fast || reduced() ? 150 : 500;
    const step = t => {
      const k = Math.min(1, (t - t0) / dur);
      el.innerHTML = `<small>VITALNOST</small>${Math.round(from + (to - from) * k)}`;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ------------------------------------------------------------ dejanja človeka */
  myLegal() {
    if (this.tv || this.o.mode === 'replay' || this.busy || this.waiting || this.queue.length) return [];
    if (this.online && this.o.pending?.()) return [];
    let L = legalActions(this.state, this.me);
    const tut = this.o.tutorial && this.tutStep();
    if (tut && tut.allow) L = L.filter(a => tut.allow(a, this.state));
    return L;
  }
  /** Dejanja za karto (tudi za drugi izvod iste karte v roki, ki ga legalActions združi). */
  actsFor(uid, legal = this.myLegal()) {
    let list = legal.filter(a => a.uid === uid);
    if (!list.length && this.state.players[this.me].hand.includes(uid)) {
      const id = this.state.cards[uid].id;
      const twin = this.state.players[this.me].hand.find(u => u !== uid && this.state.cards[u].id === id && legal.some(a => a.uid === u));
      if (twin) list = legal.filter(a => a.uid === twin && !(a.cost || []).includes(uid)).map(a => ({ ...a, uid }));
    }
    return list;
  }

  onClick(e) {
    const t = e.target;
    const tab = t.closest('[data-tab]');
    if (tab) { SND.play('select'); this.tab = +tab.dataset.tab; this.markTab(); return; }
    if (t.closest('[data-cancel]')) { this.targeting = null; this.render(); return; }
    const doBtn = t.closest('[data-do]');
    if (doBtn) {
      const type = doBtn.dataset.do;
      const a = this.myLegal().find(x => x.type === type);
      if (a) { SND.play('click'); this.act(a); }
      return;
    }
    if (t.closest('[data-respondpick]')) { this.pickResponse(); return; }
    const rb = t.closest('[data-respond]');
    if (rb) { this.chooseFor(this.myLegal().filter(a => a.type === 'respond' && a.uid === rb.dataset.respond), 'Izberi tarčo odziva.'); return; }
    const pile = t.closest('[data-pile]');
    if (pile) { if (pile.dataset.pile === 'pozaba') this.showPile(+pile.dataset.p); return; }
    const tk = t.closest('[data-tkey]');
    if (tk && this.targeting) {
      const opt = this.targeting.options.find(o => o.key === tk.dataset.tkey);
      if (opt) { this.targeting = null; SND.play('select'); this.act(opt.action); }
      return;
    }
    if (this.targeting) {
      const bar = t.closest('[data-bar]');
      const c = t.closest('[data-uid]');
      const key = bar ? 'direct:' + bar.dataset.bar : c?.dataset.uid;
      const opt = this.targeting.options.find(o => o.key === key);
      if (opt) { this.targeting = null; SND.play('select'); this.act(opt.action); }
      return;
    }
    const c = t.closest('.ak-duel [data-uid]');
    if (!c) return;
    const uid = c.dataset.uid;
    const s = this.state;
    if (s.pending && s.pending.p === this.me && s.players[this.me].hand.includes(uid)) {
      const a = this.myLegal().find(x => x.type === 'discard' && x.uid === uid);
      if (a) this.act(a);
      return;
    }
    this.preview(uid);
  }

  /** Ponudi izbiro tarče, če jih je več; sicer izvede dejanje. Napad: tarčo izbereš vedno (tudi edino), z napovedjo izida. */
  chooseFor(list, label) {
    if (!list.length) return;
    const attack = list[0].type === 'attack';
    if (!attack && (list.length === 1 || list.every(a => (a.target ?? null) === null))) { this.act(list[0]); return; }
    let note = '';
    if (attack) {
      const s = this.view;
      const opps = [...new Set(list.map(a => a.tp))];
      const guarded = opps.some(q => {
        const field = s.players[q].field.filter(Boolean);
        return field.length && list.filter(a => a.tp === q).length < field.length;
      });
      if (guarded) note = `Straža: najprej moraš napasti ${list.filter(a => a.target !== 'direct').map(a => `${nameOf(s, a.target)} (${this.shield(a.target).txt})`).join(' ali ')}. Drugih bitij zdaj ne moreš napasti.`;
      else if (list.every(a => a.target === 'direct')) note = 'Nasprotnik nima bitij — napadeš neposredno njegovo vitalnost.';
    }
    this.targeting = { label, note, from: attack ? list[0].uid : null, options: list.map(a => ({ key: a.target === 'direct' ? 'direct:' + this.D(a.tp) : a.target, action: a, badge: attack ? this.badgeOf(a) : null })) };
    this.hideFloat();
    this.render();
  }

  /** Vrednost, proti kateri se meri napad na bitje: NAP v napadu, OBR v obrambi. */
  shield(uid) {
    const s = this.view, L = locate(s, uid), T = stats(s, uid);
    const def = s.players[L.p].field[L.i].pos === 'def';
    return { def, txt: def ? `OBR ${T.def}` : `NAP ${T.atk}` };
  }

  /** Napoved izida napada (pred morebitnimi zankami in učinki). */
  predict(a) {
    const s = this.view;
    try {
      const A = stats(s, a.uid).atk;
      if (a.target === 'direct') return { txt: `−${A} vitalnosti`, cls: 'good' };
      const L = locate(s, a.target);
      const slot = L && s.players[L.p].field[L.i];
      const d = defOf(s, a.target, 'creature');
      if (!slot || d.unknown) return { txt: '? obrnjena', cls: 'mid' };
      const T = stats(s, a.target);
      const pierce = (defOf(s, a.uid, 'creature').keywords || []).includes('prebojnost');
      if (slot.pos === 'atk') {
        if (A > T.atk) return { txt: `uniči · −${A - T.atk}`, cls: 'good' };
        if (A < T.atk) return { txt: `izgubiš bitje · −${T.atk - A} tebi`, cls: 'bad' };
        return { txt: 'uničeni obe', cls: 'mid' };
      }
      if (A > T.def) return { txt: pierce ? `uniči · −${A - T.def}` : 'uniči', cls: 'good' };
      if (A < T.def) return { txt: `−${T.def - A} tebi`, cls: 'bad' };
      return { txt: 'brez učinka', cls: 'mid' };
    } catch { return null; }
  }

  /** Napoved z izračunom: »−200 tebi« in pod njo »1700 : OBR 1900«. */
  badgeOf(a) {
    const b = this.predict(a);
    if (!b || a.target === 'direct' || defOf(this.view, a.target, 'creature').unknown) return b;
    const sh = this.shield(a.target);
    return { ...b, def: sh.def, sub: `${stats(this.view, a.uid).atk} : ${sh.txt}` };
  }

  async preview(uid) {
    SND.play('select');
    const s = this.view;
    const L = locate(s, uid);
    const zone = L?.zone === 'field' ? 'creature' : L?.zone === 'spells' ? 'spell' : 'other';
    const d = defOf(s, uid, zone);
    const acts = L && L.p === this.me ? this.actsFor(uid) : [];
    const buttons = [];
    const st = L?.zone === 'field' ? stats(s, uid) : null;
    const add = (label, kind, fn) => buttons.push({ label, kind, fn });
    const sum = acts.filter(a => a.type === 'summon');
    for (const a of sum.filter(a => !a.tributes)) add(a.pos === 'atk' ? '⬆ Prikliči v napad' : '⬇ Položi obrnjeno v obrambo', a.pos === 'atk' ? 'green' : 'cyan', () => this.act(a));
    const trib = sum.filter(a => a.tributes && a.pos === 'atk');
    if (trib.length) add(`⬆ Prikliči z daritvijo (${d.level})`, 'green', () => this.pickTribute(trib, 'atk'));
    const tribSet = sum.filter(a => a.tributes && a.pos === 'set');
    if (tribSet.length) add('⬇ Daritev in položi obrnjeno', 'cyan', () => this.pickTribute(tribSet, 'set'));
    const cast = acts.filter(a => a.type === 'cast' || a.type === 'activate');
    if (cast.length) {
      if (cast.some(a => a.cost)) add('✦ Odigraj (izberi strošek)', 'pink', () => this.pickCost(cast));
      else add('✦ Odigraj', 'pink', () => this.chooseFor(cast, `${d.name}: izberi tarčo.`));
    }
    const set = acts.find(a => a.type === 'setCard');
    if (set) add('⬇ Nastavi obrnjeno', 'cyan', () => this.act(set));
    const resp = acts.filter(a => a.type === 'respond');
    if (resp.length) add('⚡ Odzovi se s to karto', 'pink', () => this.chooseFor(resp, `${d.name}: izberi tarčo odziva.`));
    const flip = acts.find(a => a.type === 'flip');
    if (flip) add('↻ Obrni (razkrij v napad)', 'cyan', () => this.act(flip));
    const pos = acts.find(a => a.type === 'position');
    if (pos) add(s.players[this.me].field.find(x => x?.uid === uid)?.pos === 'atk' ? '⬇ V obrambo' : '⬆ V napad', 'cyan', () => this.act(pos));
    const att = acts.filter(a => a.type === 'attack');
    if (att.length) add('⚔ Napadi', 'pink', () => this.chooseFor(att, `${d.name} napada: izberi tarčo${att.some(a => a.target === 'direct') ? ' (tapni nasprotnikovo vrstico za neposreden napad)' : ''}.`));
    // v glavni fazi: »Napadi« preklopi v boj
    if (!att.length && L?.zone === 'field' && L.p === this.me && s.phase === 'glavna' && this.myLegal().some(a => a.type === 'battle')) {
      const x = s.players[this.me].field[L.i];
      if (x && !x.down && x.pos === 'atk' && !x.att && !x.stun) add('⚔ Na boj in napadi', 'pink', async () => {
        await this.act({ type: 'battle', p: this.me });
        const a2 = this.actsFor(uid).filter(a => a.type === 'attack');
        if (a2.length) this.chooseFor(a2, `${d.name} napada: izberi tarčo.`);
      });
    }
    const info = this.infoFor(uid);
    const html = `<div class="ak-preview">${info.card}<div class="ak-preview__side">${info.side}
        <div data-acts style="display:flex;flex-direction:column;gap:6px;margin-top:6px"></div>
      </div></div>`;
    this.hideFloat();
    await this.ui.modal({
      title: '', html, wide: true, actions: [{ label: 'Zapri', value: null }],
      onOpen: (box, close) => {
        const wrap = box.querySelector('[data-acts]');
        for (const b of buttons) {
          const el = document.createElement('button');
          el.className = `mg-btn mg-btn--${b.kind} mg-btn--block`;
          el.textContent = b.label;
          el.onclick = () => { close(null); b.fn(); };
          wrap.appendChild(el);
        }
      },
    });
  }

  /** Več možnih odzivov: izbira v oknu s kartami in opisom. */
  async pickResponse() {
    const s = this.view;
    const legal = this.myLegal().filter(a => a.type === 'respond');
    const uids = [...new Set(legal.map(a => a.uid))];
    if (!uids.length) return;
    SND.play('select');
    await this.ui.modal({
      title: 'Izberi odziv', wide: true,
      html: `<div class="ak-resp">${uids.map(u => { const d = defOf(s, u); return `<button class="ak-resp__opt" data-pick="${u}">${cardHTML(d, { size: 'm' })}<span>${esc(textOf(d).lines.join(' '))}</span></button>`; }).join('')}</div>`,
      actions: [{ label: 'Prekliči', value: null }],
      onOpen: (box, close) => box.querySelector('.ak-resp').addEventListener('click', e => {
        const b = e.target.closest('[data-pick]');
        if (!b) return;
        close(null);
        this.chooseFor(legal.filter(a => a.uid === b.dataset.pick), 'Izberi tarčo odziva.');
      }),
    });
  }

  async pickTribute(list, pos) {
    if (!list.length) return;
    const s = this.view;
    // enake kombinacije (npr. dva enaka petelina) pokaži enkrat
    const seen = new Set();
    list = list.filter(a => { const k = a.tributes.map(u => { const st = stats(s, u); return `${defOf(s, u).id}:${st.atk}:${st.def}`; }).sort().join('|'); if (seen.has(k)) return false; seen.add(k); return true; });
    const d = defOf(s, list[0].uid);
    SND.play('select');
    const opt = (a, i) => {
      const sum = a.tributes.reduce((n, u) => n + (defOf(s, u).level | 0), 0);
      return `<button class="ak-trib__opt" data-ti="${i}">
        <span class="ak-trib__cards">${a.tributes.map(u => { const st = stats(s, u); return cardHTML(defOf(s, u), { size: 's', atk: st.atk, def: st.def }); }).join('<b class="ak-trib__plus">+</b>')}</span>
        <span class="ak-trib__sum">${a.tributes.map(u => defOf(s, u).level).join(' + ')} = <b>${sum}</b> ≥ ${d.level}</span>
        <span class="mg-btn mg-btn--green mg-btn--small">${pos === 'set' ? '⬇ Daruj in položi' : '⬆ Daruj in prikliči'}</span></button>`;
    };
    await this.ui.modal({
      title: `Daritev za ${d.name}`, wide: true,
      html: `<p class="mg-muted" style="margin-top:0">Raven ${d.level}: daruj svoja bitja s skupno ravnjo vsaj ${d.level}. Darovana bitja gredo v Pozabo.${list.length > 1 ? ' Izberi, katera:' : ''}</p>
        <div class="ak-trib">${list.map(opt).join('')}</div>`,
      actions: [{ label: 'Prekliči', value: null }],
      onOpen: (box, close) => box.querySelector('.ak-trib').addEventListener('click', e => {
        const b = e.target.closest('[data-ti]');
        if (!b) return;
        close(null);
        this.act(list[+b.dataset.ti]);
      }),
    });
  }
  async pickCost(list) {
    const s = this.state;
    const costs = [...new Map(list.map(a => [JSON.stringify(a.cost), a])).values()];
    const v = await this.ui.modal({
      title: 'Strošek', html: '<p>Izberi karto, ki jo odvržeš.</p>',
      actions: [...costs.map((a, i) => ({ label: a.cost.map(u => nameOf(s, u)).join(', '), value: i, kind: 'pink' })), { label: 'Prekliči', value: null }],
    });
    if (v == null) return;
    const c = JSON.stringify(costs[v].cost);
    this.chooseFor(list.filter(a => JSON.stringify(a.cost) === c), 'Izberi tarčo.');
  }

  async showPile(p) {
    const s = this.view;
    const list = s.players[p].pozaba.slice().reverse();
    await this.ui.modal({
      title: `Pozaba · ${s.players[p].name}`, wide: true,
      html: list.length ? `<div class="ak-grid">${list.map(u => cardHTML(defOf(s, u), { size: 'm', uid: u })).join('')}</div>` : '<p class="mg-muted">Pozaba je prazna.</p>',
    });
  }

  /* ------------------------------------------------------------ vleka (namizje, dodatna možnost) */
  setupDrag() {
    const R = this.root.querySelector('.ak-duel');
    let drag = null;
    R.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || this.targeting) return;
      const c = e.target.closest('[data-hand="0"] [data-uid], [data-row="0"] [data-uid]');
      if (!c) return;
      drag = { uid: c.dataset.uid, x: e.clientX, y: e.clientY, el: c, ghost: null };
    });
    window.addEventListener('pointermove', e => {
      if (!drag) return;
      if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 10) {
        drag.ghost = drag.el.cloneNode(true);
        Object.assign(drag.ghost.style, { position: 'fixed', pointerEvents: 'none', zIndex: 80, opacity: '.85', '--w': '76px', width: '76px' });
        document.body.appendChild(drag.ghost);
      }
      if (drag.ghost) { drag.ghost.style.left = e.clientX - 38 + 'px'; drag.ghost.style.top = e.clientY - 53 + 'px'; }
    });
    window.addEventListener('pointerup', e => {
      if (!drag) return;
      const d = drag;
      drag = null;
      if (!d.ghost) return;
      d.ghost.remove();
      this.suppressClick = true;
      setTimeout(() => { this.suppressClick = false; }, 50);
      const under = document.elementFromPoint(e.clientX, e.clientY);
      const acts = this.actsFor(d.uid);
      if (under?.closest('[data-side="0"]')) {
        const a = acts.find(x => x.type === 'summon' && x.pos === 'atk' && !x.tributes) || acts.find(x => x.type === 'cast' && x.target == null && !x.cost) || acts.find(x => x.type === 'setCard');
        if (a) this.act(a); else if (acts.some(x => x.tributes)) this.pickTribute(acts.filter(x => x.tributes && x.pos === 'atk'), 'atk');
        return;
      }
      const ub = under?.closest('[data-bar]:not([data-bar="0"])');
      const tgt = under?.closest('[data-side]:not([data-side="0"]) [data-uid]')?.dataset.uid || (ub ? 'direct' : null);
      const hit = x => x.type === 'attack' && x.target === tgt && (tgt !== 'direct' || this.D(x.tp) === +ub.dataset.bar);
      if (tgt) {
        let a = acts.find(hit) || acts.find(x => (x.type === 'cast' || x.type === 'activate') && x.target === tgt);
        if (!a && this.state.phase === 'glavna' && legalActions(this.state, this.me).some(x => x.type === 'battle')) {
          this.act({ type: 'battle', p: this.me }).then(() => { const b = this.actsFor(d.uid).find(hit); if (b) this.act(b); });
          return;
        }
        if (a) this.act(a);
      }
    });
    R.addEventListener('click', e => { if (this.suppressClick) { e.stopPropagation(); e.preventDefault(); } }, true);
  }

  /* ------------------------------------------------------------ uporaba dejanja + animacije */
  async act(a) {
    if (this.busy || this.closed) return;
    if (this.state.winner != null) return;
    if (this.online) {
      if (this.waiting && a.type !== 'concede') return;
      this.waiting = true;
      this.targeting = null;
      this.render();
      let r = false;
      try { r = await this.o.submit(a); } catch (e) { console.warn('[arkana] submit', e); }
      this.waiting = false;
      if (!r) { SND.play('error'); if (!this.closed) this.render(); }
      return;
    }
    let r;
    try { r = applyAction(this.state, a); }
    catch (e) { console.warn('[arkana]', e.message); SND.play('error'); return; }
    this.busy = true;
    const prev = this.state;
    this.actions.push(a);
    await this.animate(prev, r.state, r.events, a);
    this.state = r.state;
    this.gone = null;
    this.o.onAction?.(this.actions, this.state);
    try { this.o.onEvents?.(r.events, this.state, a); } catch (e) { console.warn('[arkana] onEvents', e); }
    if (this.o.tutorial) this.tutCheck(a, r.events);
    this.busy = false;
    if (this.closed) return;
    this.render();
    this.postAnimate(r.events);
    this.pump();
  }

  /** Online: poteza iz dnevnika (svoja ali nasprotnikova). Animira po vrsti. */
  feed(m) {
    this.queue.push(m);
    if (!this.feeding) this.drain();
  }
  async drain() {
    this.feeding = true;
    try {
      while (this.queue.length && !this.closed) {
        const m = this.queue.shift();
        this.busy = true;
        const late = this.queue.length > 5;   // zaslon zaostaja: dohiti brez animacij
        if (m.live && !late) await this.animate(m.prev, m.next, m.events, m.a);
        else for (const e of m.events) this.logEvent(e, this.vw(m.prev), this.vw(m.next), m.a);
        this.state = m.next;
        this.gone = null;
        this.actions.push(m.a);
        this.busy = false;
        if (m.claim) this.addLog(this.quad ? `${this.nm(m.a.p)}: ${m.claim === 'time' ? 'potekel je čas' : 'zapustil dvoboj'}.` : m.claim === 'time' ? 'Nasprotniku je potekel čas.' : 'Nasprotnik je zapustil dvoboj.', 'hl');
        try { this.o.onEvents?.(m.events, this.state, m.a); } catch (e) { console.warn('[arkana] onEvents', e); }
        if (this.closed) return;
        this.render();
        if (m.live && !late) this.postAnimate(m.events);
      }
    } finally { this.feeding = false; this.busy = false; }
    this.pump();
  }

  async animate(prev, next, events, a) {
    const quick = this.fast || reduced();
    const R = this.root;
    const pv = this.vw(prev), nv = this.vw(next);
    const k = this.k, G = this.gfx;
    const elOf = u => elementOf(typeof u !== 'string' || u === 'direct' ? null : defOf(nv.cards[u]?.id ? nv : pv, u));   // samo pogled igralca ali TV
    const why = G ? causes(events, elOf) : [];
    for (const e of events) this.logEvent(e, pv, nv, a);
    this.caption(this.tv ? this.captionsFor(events, pv, nv) : []);
    if (this.quad && a) {   // telefon: pokaži polje, kjer se kaj dogaja
      const at = events.find(e => e.t === 'attack');
      if (at && a.p === this.me) this.showSeat(at.tp); else if (['summon', 'attack', 'cast', 'setCard', 'respond', 'activate'].includes(a.type)) this.showSeat(a.p);
    }
    // napad: sunek proti tarči
    for (const e of events) {
      if (e.t === 'attack') {
        SND.play('attack');
        const el = R.querySelector(`[data-uid="${e.uid}"]`);
        const to = e.target === 'direct' ? R.querySelector(`[data-bar="${this.D(e.tp)}"]`) : R.querySelector(`[data-uid="${e.target}"]`);
        if (el && to && el.animate) {
          const A = el.getBoundingClientRect(), B = to.getBoundingClientRect();
          const dx = (B.left + B.width / 2 - A.left - A.width / 2) * 0.55, dy = (B.top + B.height / 2 - A.top - A.height / 2) * 0.55;
          const base = el.classList.contains('is-def') ? 'rotate(90deg) scale(.72)' : '';
          const dur = quick ? 160 : 380 * k;
          const fx = G?.attack(el, to, elOf(e.uid), { k, quick });
          if (!quick) { if (!fx) this.arrow(el, to, this.tv ? e.p === this.P(0) || teamOf(this.state, e.p) === teamOf(this.state, this.P(0)) : e.p === this.me || this.ally(e.p)); await sleep(260 * k); }
          const anim = el.animate([{ transform: base }, { transform: `${base} translate(${dx}px, ${dy}px) scale(1.08)` }, { transform: base }], { duration: dur, easing: 'ease-in-out' });
          // skrit zavihek ne poganja animacij → ne čakaj v nedogled
          await Promise.race([anim.finished.catch(() => {}), sleep(dur + 120)]);
          to.classList.add('ak-anim-shake');
        }
        if (e.target !== 'direct' && defOf(nv.cards[e.target]?.id ? nv : pv, e.target).keywords?.includes('straza')) SND.play('guard', { gain: 0.8 });
      }
      if (e.t === 'trap' || e.t === 'cast') {
        SND.play(e.t === 'trap' ? 'trap' : 'spell');
        if (!quick) {
          const ms = (e.p === this.me && !this.tv ? 520 : 900) * k;
          G?.spell(e.target ? [R.querySelector(`[data-uid="${e.target}"]`)] : [], elOf(e.uid), { trap: e.t === 'trap', k, wait: ms / 1000 });
          this.spellShow(nv, e.uid, e.t === 'trap', e.p === this.me && !this.tv);
          await sleep(ms);
        }
        else if (e.p !== this.me) this.banner(`${e.t === 'trap' ? 'Zanka' : 'Urok'}: ${nameOf(nv, e.uid)}`);
      }
    }
    // uničenje: razpad
    const dying = events.filter(e => ['destroy', 'tribute', 'bounce', 'exile'].includes(e.t) && ['field', 'spells'].includes(e.from));
    if (dying.length) {
      if (dying.some(e => e.t === 'destroy')) SND.play('destroy');
      this.sounds(events, 'polje');
      const LBL = { destroy: 'Uničeno', tribute: 'Darovano', bounce: '↩ V roko', exile: 'Izgnano' };
      for (const e of dying) {
        const c = R.querySelector(`[data-uid="${e.uid}"]`);
        if (!c) continue;
        (this.gone ||= new Set()).add(e.uid);
        this.float(c, LBL[e.t], e.t === 'bounce' ? 'info' : 'kill');
        const grave = (e.t === 'destroy' || e.t === 'tribute') && !quick && R.querySelector(`[data-grave="${this.D(e.p)}"]`);
        if ((e.t === 'destroy' || e.t === 'exile') && G?.shatter(c, why[events.indexOf(e)], { grave: grave || null, k, quick })) continue;
        if (grave) this.flyTo(c, grave); else c.classList.add(e.t === 'bounce' ? 'ak-anim-bounce' : 'ak-anim-die');
      }
      await sleep(quick ? 140 : 430 * k);
    }
    if (events.some(e => e.t === 'used')) await sleep(quick ? 50 : 200 * k);
  }

  postAnimate(events) {
    const R = this.root, G = this.gfx, quick = this.fast, k = this.k, V = this.view;
    const elOf = u => elementOf(typeof u === 'string' && V.cards[u]?.id ? defOf(V, u) : null);
    const why = G ? causes(events, elOf) : [];
    for (const [i, e] of events.entries()) {
      if (e.t === 'summon') {
        const c = R.querySelector(`[data-uid="${e.uid}"]`);
        const lv = e.down ? 0 : defOf(this.view, e.uid).level | 0;
        const legend = !e.down && isLegend(defOf(V, e.uid));
        const fx = !e.down && !!c && !!G?.summon(c, elOf(e.uid), { legend, k, quick });
        if ((lv >= 7 || (legend && fx)) && c && !this.fast && !reduced()) this.bigSummon(c, lv, fx, legend ? defOf(V, e.uid).name : '');
        else { c?.classList.add('ak-anim-drop'); if (lv >= 7) SND.play('big', { gain: 0.7 }); }
        if (legend) SND.call(defOf(V, e.uid).id, { gain: quick ? 0.6 : 1, at: fx && !quick && !reduced() ? 0.46 * k : 0.1 });   // klic ob pristanku
        if (this.tv && !e.down) this.tvLast(this.view, e.uid);
        SND.play(e.down ? 'set' : 'place');
        if (!this.element && !e.down && defOf(V, e.uid).element) this.music(defOf(V, e.uid).element);
      }
      if (e.t === 'set') { R.querySelector(`[data-uid="${e.uid}"]`)?.classList.add('ak-anim-drop'); SND.play('set'); }
      if (e.t === 'draw') {
        const d = this.D(e.p);
        const c = R.querySelector(`[data-hand="${d}"] [data-uid="${e.uid}"]`);
        const deck = R.querySelector(`[data-deck="${d}"]`);
        if (c && deck && c.animate && !this.fast && !reduced()) {
          const A = deck.getBoundingClientRect(), B = c.getBoundingClientRect();
          const dx = A.left + A.width / 2 - (B.left + B.width / 2), dy = A.top + A.height / 2 - (B.top + B.height / 2);
          c.animate([{ transform: `translate(${dx}px, ${dy}px) scale(.3) rotate(-12deg)`, opacity: 0.3 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.2, .8, .3, 1.1)' });
        } else if (d === 0) c?.classList.add('ak-anim-drop');
        if (d === 0 && !this.tv) SND.play('draw', { gain: 0.6 });
      }
      if (e.t === 'damage') {
        G?.pulse(R.querySelector(`[data-vit="${this.D(e.p)}"]`), why[i], { k, quick });
        this.float(R.querySelector(`[data-vit="${this.D(e.p)}"]`), `−${e.amount}`, 'dmg big');
        const bar = R.querySelector(`[data-bar="${this.D(e.p)}"]`);
        if (bar) { bar.classList.remove('ak-anim-hit'); void bar.offsetWidth; bar.classList.add('ak-anim-shake', 'ak-anim-hit'); setTimeout(() => bar.classList.remove('ak-anim-hit'), 900); }
        SND.play('hit');
      }
      if (e.t === 'heal') { this.float(R.querySelector(`[data-vit="${this.D(e.p)}"]`), `+${e.amount}`, 'heal'); G?.pulse(R.querySelector(`[data-vit="${this.D(e.p)}"]`), elementOf({ element: 'Svetloba' }), { k, quick, up: true }); SND.play('heal'); }
      if (e.t === 'reveal') { const c = R.querySelector(`[data-uid="${e.uid}"]`); if (c) { c.classList.add('ak-anim-flip'); this.float(c, 'Razkrito!', 'info'); } if (this.tv) this.tvLast(this.view, e.uid); }
      if (e.t === 'buff') {
        const c = R.querySelector(`[data-uid="${e.uid}"]`);
        c?.classList.add('ak-anim-flash');
        const t = [e.atk ? `${e.atk > 0 ? '+' : '−'}${Math.abs(e.atk)} NAP` : '', e.def ? `${e.def > 0 ? '+' : '−'}${Math.abs(e.def)} OBR` : ''].filter(Boolean).join(' ');
        if (c && t) this.float(c, t, (e.atk || e.def) < 0 ? 'dmg' : 'heal');
      }
      if (e.t === 'negate') this.banner('Preklicano!');
      if (e.t === 'noeffect') this.float(R.querySelector(`[data-uid="${e.uid}"]`), e.zveza ? `Brez zveze (${e.zveza})` : 'Pogoj ni izpolnjen', 'info');
      if (e.t === 'wake') { const c = R.querySelector(`[data-uid="${e.uid}"]`); if (c) { G?.pulse(c, elOf(e.uid), { k, quick, up: true }); c.classList.add('ak-anim-wake'); setTimeout(() => c.classList.remove('ak-anim-wake'), 900); } SND.play('buff'); }
      if (e.t === 'rule') { this.root.querySelector('[data-rulebar]')?.classList.add('ak-anim-flash'); setTimeout(() => this.root.querySelector('[data-rulebar]')?.classList.remove('ak-anim-flash'), 700); }
      if (e.t === 'turn' && e.turn > 1) { this.banner(this.tv ? `Na potezi: ${this.nm(e.p)}` : e.p === this.me ? 'Tvoja poteza' : this.quad ? `${this.ally(e.p) ? '🤝 ' : ''}${this.nm(e.p)}` : 'Poteza nasprotnika'); this.showSeat(e.p); }
    }
    this.sounds(events, 'po');
    this.talk(events, V);
    setTimeout(() => R.querySelectorAll('.ak-anim-shake').forEach(x => x.classList.remove('ak-anim-shake')), 400);
  }

  sounds(events, stage) { for (const [n, o] of SND.eventSounds(events, stage, { mine: p => p === this.me, tv: this.tv })) SND.play(n, o); }
  /** Vzklik nasprotnika ob dogodkih ene poteze (največ en; ui/vzkliki.js skrbi za razmik). */
  talk(events, V) {
    const T = this.o.talk;
    if (!T || V.winner != null || V.phase === 'mulligan') return;
    if (!this.greeted) { this.greeted = true; if (V.turn <= 1) { T.say('start'); return; } }
    if (events.some(e => e.t === 'summon' && e.p === T.p && !e.down && defOf(V, e.uid).level >= 7)) T.say('big');
    else if (events.some(e => e.t === 'destroy' && e.p === T.p && e.from === 'field')) T.say('lost');
  }

  /** Urok ali zanka: karta se zasuka in zasveti v sredini mize. */
  spellShow(s, uid, trap, mine) {
    const d = defOf(s, uid);
    if (d.unknown) return;
    const w = document.createElement('div');
    w.className = `ak-spellshow ${trap ? 'is-trap' : ''} ${mine ? 'is-mine' : ''}`;
    w.innerHTML = `<div class="ak-spellshow__card">${cardHTML(d, { size: 'm' })}</div><div class="ak-spellshow__lbl">${trap ? 'Zanka' : 'Urok'}: ${esc(d.name)}</div>`;
    document.body.appendChild(w);
    setTimeout(() => w.remove(), (mine ? 900 : 1300) * this.k);
  }
  /** Karta odleti na kup Pozabe. */
  flyTo(c, to) {
    const A = c.getBoundingClientRect(), B = to.getBoundingClientRect();
    const g = c.cloneNode(true);
    g.classList.remove('is-target', 'is-ready', 'is-respond', 'is-attacker');
    Object.assign(g.style, { position: 'fixed', left: A.left + 'px', top: A.top + 'px', width: A.width + 'px', height: A.height + 'px', margin: 0, zIndex: 57, pointerEvents: 'none', fontSize: getComputedStyle(c).fontSize });
    document.body.appendChild(g);
    c.style.visibility = 'hidden';
    const dx = B.left + B.width / 2 - (A.left + A.width / 2), dy = B.top + B.height / 2 - (A.top + A.height / 2);
    const base = c.classList.contains('is-def') ? 'rotate(90deg) scale(.72)' : '';
    const k = Math.min(1, B.width / A.width);
    const an = g.animate([
      { transform: base, filter: 'brightness(1)' },
      { transform: `${base} scale(1.08)`, filter: 'brightness(2) drop-shadow(0 0 12px #fff)', offset: 0.25 },
      { transform: `translate(${dx}px, ${dy}px) scale(${k}) rotate(${dx > 0 ? 14 : -14}deg)`, filter: 'brightness(.8) grayscale(.6)', opacity: 0.7 },
    ], { duration: 520, easing: 'ease-in' });
    an.finished.catch(() => {}).finally(() => g.remove());
    setTimeout(() => g.remove(), 900);
  }
  /** Priklic bitja ravni 7+ ali legende: žarki, stresanje mize, velik pristanek. fx = plast učinkov že riše svoje (brez CSS žarkov). */
  bigSummon(c, lv, fx = false, legend = '') {
    const long = fx && legend ? this.k : 1;
    c.classList.add('ak-anim-big');
    if (long > 1) c.style.animationDuration = long + 's';
    setTimeout(() => c.classList.remove('ak-anim-big'), 1100 * long);
    if (!fx) {
      const r = c.getBoundingClientRect();
      const w = document.createElement('div');
      w.className = 'ak-rays' + (lv >= 8 ? ' is-8' : '');
      w.style.left = r.left + r.width / 2 + 'px';
      w.style.top = r.top + r.height / 2 + 'px';
      document.body.appendChild(w);
      setTimeout(() => w.remove(), 1300);
    }
    const duel = this.root.querySelector('.ak-duel');
    const quake = () => { duel?.classList.add('ak-anim-quake'); setTimeout(() => duel?.classList.remove('ak-anim-quake'), 650); };
    if (fx && legend) setTimeout(quake, 460 * long); else quake();   // legenda pristane po zbiranju moči
    this.banner(fx && legend ? `✦ ${legend} ✦` : `Raven ${lv}!`);
    SND.play('big', { land: fx && legend ? 0.46 * long : 0, gain: legend && SND.callsLoaded() ? 0.65 : 1 });   // prostor za klic legende
  }

  /** Puščica napadalec → tarča (med napadom). */
  arrow(from, to, mine) {
    const A = from.getBoundingClientRect(), B = to.getBoundingClientRect();
    const x1 = A.left + A.width / 2, y1 = A.top + A.height / 2, x2 = B.left + B.width / 2, y2 = B.top + B.height / 2;
    const len = Math.hypot(x2 - x1, y2 - y1), k = Math.max(0, len - 26) / (len || 1);
    const ex = x1 + (x2 - x1) * k, ey = y1 + (y2 - y1) * k;
    const col = mine ? '#39ff88' : '#ff4f6a';
    const w = document.createElement('div');
    w.className = 'ak-arrow';
    w.innerHTML = `<svg width="100%" height="100%"><defs><marker id="akarr" markerWidth="5" markerHeight="5" refX="2.5" refY="2.5" orient="auto"><path d="M0 0L5 2.5L0 5z" fill="${col}"/></marker></defs>
      <line x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}" stroke="${col}" stroke-width="7" stroke-linecap="round" marker-end="url(#akarr)"/></svg>`;
    document.body.appendChild(w);
    setTimeout(() => w.remove(), 900);
  }

  float(el, text, cls) {
    if (!el) return;
    const r = el.getBoundingClientRect();
    const f = document.createElement('div');
    f.className = `ak-float ${cls}`;
    f.textContent = text;
    f.style.left = r.left + r.width / 2 + 'px';
    f.style.top = r.top + 'px';
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 1100);
  }
  banner(text) {
    if (this.fast) return;
    const b = document.createElement('div');
    b.className = 'ak-banner';
    b.textContent = text;
    document.body.appendChild(b);
    if (this.tv) b.style.animationDuration = 1.1 * this.k + 's';
    setTimeout(() => b.remove(), 1150 * this.k);
  }

  logEvent(e, pv, nv, a) {
    const who = p => this.nm(p);
    const n = u => nameOf(nv.cards[u]?.id ? nv : pv, u);
    switch (e.t) {
      case 'summon': this.addLog(e.down ? `${who(e.p)}: bitje položeno obrnjeno.` : `${who(e.p)}: ${e.special ? 'poseben priklic' : 'priklic'} — ${n(e.uid)}.`, e.p === this.me ? 'me' : ''); break;
      case 'tribute': this.addLog(`Darovano: ${n(e.uid)}.`); break;
      case 'set': this.addLog(`${who(e.p)}: karta nastavljena obrnjeno.`, e.p === this.me ? 'me' : ''); break;
      case 'cast': this.addLog(`${who(e.p)}: urok ${n(e.uid)}${e.target ? ` → ${n(e.target)}` : ''}.`, e.p === this.me ? 'me' : 'hl'); break;
      case 'trap': this.addLog(`${who(e.p)}: zanka ${n(e.uid)}!`, 'hl'); break;
      case 'attack': this.addLog(`${n(e.uid)} napade ${e.target === 'direct' ? 'neposredno' : n(e.target)}.`, e.p === this.me ? 'me' : ''); break;
      case 'damage': this.addLog(`${who(e.p)}: −${e.amount} vitalnosti (${e.vit}).`, e.p === this.me ? 'hl' : 'me'); break;
      case 'heal': this.addLog(`${who(e.p)}: +${e.amount} vitalnosti (${e.vit}).`); break;
      case 'destroy': this.addLog(`Uničeno: ${n(e.uid)}.`); break;
      case 'bounce': this.addLog(`${n(e.uid)} se vrne v roko.`); break;
      case 'negate': this.addLog(`Preklicano: ${e.kind === 'attack' ? 'napad' : n(e.uid)}.`, 'hl'); break;
      case 'reveal': this.addLog(`Razkrito: ${n(e.uid)}.`); break;
      case 'turn': this.addLog(`— Poteza ${e.turn}: ${e.p === this.me ? 'ti' : this.nm(e.p)} —`, 'hl'); break;
      case 'mulligan': if (e.n) this.addLog(`${who(e.p)}: zamenjanih ${e.n} kart.`); break;
      case 'discard': this.addLog(`${who(e.p)}: odvržena karta ${n(e.uid)}.`); break;
      case 'mill': this.addLog(`Iz decka v Pozabo: ${n(e.uid)}.`); break;
      case 'search': this.addLog(`${who(e.p)}: karta iz decka v roko.`); break;
      case 'noeffect': this.addLog(`${n(e.uid)}: brez učinka — ${e.zveza ? `na polju ni še enega odkritega bitja rodu ${e.zveza}` : 'pogoj ni izpolnjen'}.`, 'hl'); break;
      case 'wake': this.addLog(`Prebujenje: ${n(e.uid)}.`, 'hl'); break;
      case 'rule': this.addLog(`Pravilo pokrajine: ${{ damage: 'škoda', heal: 'zdravljenje', draw: 'dodatna karta' }[e.action] || e.action} (${who(e.p)}).`, 'hl'); break;
      case 'lose': this.addLog(e.reason === 'deck' ? `${who(e.p)}: prazen deck!` : e.reason === 'concede' ? `${who(e.p)}: predaja.` : `${who(e.p)}: vitalnost 0.`, 'hl'); break;
    }
    void a;
  }

  /** Nasprotnikovo dejanje čaka na moj odziv (enkrat na okno; samo če odziv res imam). */
  askSound(s) {
    if (this.tv || this.asked === s || s.window?.p !== this.me || s.winner != null) return;
    this.asked = s;
    if (this.o.mode !== 'replay' && legalActions(s, this.me).length > 1) SND.play('respond');
  }

  /* ------------------------------------------------------------ potek: bot, človek, konec */
  pump() {
    if (this.closed) return;
    clearTimeout(this.timer);
    const s = this.state;
    // okno mulligana je odveč, ko je odločitev že padla (iztek časa) ali je igre konec
    const V = this.view;
    MUS.tense(isTense(V, this.tv ? null : this.me, u => defOf(V, u).level | 0), this);
    this.askSound(s);
    if (this.mullOpen && (s.phase !== 'mulligan' || s.players[this.me].mull != null || s.winner != null)) this.mullClose?.(null);
    if (s.winner != null) { this.finish(); return; }
    if (this.tv) return;   // TV ne igra
    if (this.online) {
      if (this.busy || this.waiting || this.queue.length || this.o.pending?.()) return;
      const L = legalActions(s, this.me);
      if (s.phase === 'mulligan' && L.length && !this.mullOpen) { this.mulliganUI(); return; }
      // okno za odziv brez veljavnega odziva: samodejno »Naprej« (z rahlim zamikom, da ne izda ničesar)
      if (s.window && s.window.p === this.me && L.length === 1 && L[0].type === 'pass') {
        this.timer = setTimeout(() => { if (!this.closed && this.state === s) this.act(L[0]); }, 350 + Math.random() * 700);
      }
      return;
    }
    if (this.replayQueue) {
      const a = this.replayQueue.shift();
      if (!a) { this.finish(); return; }
      this.timer = setTimeout(() => this.act(a), this.fast ? 220 : 750);
      return;
    }
    let p = -1;
    for (let q = 0; q < s.players.length; q++) if (legalActions(s, q).length) { p = q; break; }
    if (p < 0) return;
    const bot = this.o.players[p]?.bot;
    if (s.phase === 'mulligan' && p === this.me && !bot) { this.mulliganUI(); return; }
    if (!bot) return;
    const delay = this.fast ? 160 : s.phase === 'mulligan' ? 300 : 650;
    this.timer = setTimeout(() => {
      if (this.closed || this.busy) return;
      const a = this.o.tutorial?.botAction?.(this.state, p, this.tutIndex) || this.o.botAction?.(this.state, p) || chooseAction(viewFor(this.state, p), p, bot, this.botRng, this.o.players[p]?.botOpts || {});
      if (a) this.act(a);
    }, delay);
  }

  async mulliganUI() {
    this.mullOpen = true;
    const s = this.state;
    const hand = s.players[this.me].hand;
    const picked = new Set();
    SND.play('fan');
    const v = await this.ui.modal({
      title: 'Začetna roka', wide: true, dismissible: false,
      html: `<p>Lahko enkrat zamenjaš poljubne karte: tapni jih, premešajo se nazaj v deck in potegneš enako število novih.</p>
        <div class="ak-grid" data-mull>${hand.map((u, i) => `<div class="ak-cell" data-i="${i}">${cardHTML(defOf(s, u), { size: 'm' })}</div>`).join('')}</div>`,
      actions: [{ label: 'Obdrži vse', value: 'keep', kind: 'green' }, { label: 'Zamenjaj izbrane', value: 'swap', kind: 'pink' }],
      onOpen: (box, close) => {
        this.mullClose = close;
        box.querySelector('[data-mull]').addEventListener('click', e => {
          const c = e.target.closest('[data-i]');
          if (!c) return;
          const i = +c.dataset.i;
          if (picked.has(i)) picked.delete(i); else picked.add(i);
          c.querySelector('.ak-card').classList.toggle('is-sel', picked.has(i));
          SND.play('select');
        });
      },
    });
    const idx = v === 'swap' ? [...picked].sort((a, b) => a - b) : [];
    this.mullClose = null;
    if (v == null) { this.mullOpen = false; return; }                                   // med tem je potekel čas (samodejno obdrži)
    // medtem je lahko svojo roko potrdil kdo drug (novo stanje ali animacija): moja izbira vseeno velja
    while (this.busy && !this.closed) await new Promise(r => setTimeout(r, 60));
    this.mullOpen = false;   // šele zdaj: pump med čakanjem ne sme okna odpreti še enkrat
    if (this.closed || !canMulligan(this.state, this.me, hand)) return;
    await this.act({ type: 'mulligan', p: this.me, idx });
    if (this.online && !this.closed && canMulligan(this.state, this.me, hand)) this.pump();   // zapis ni uspel: ponudi znova
  }

  finish() {
    if (this.ended) return;
    this.ended = true;
    const s = this.state;
    const won = this.tv || wonBy(s, this.me);
    if (this.o.mode === 'replay') MUS.release(this);
    else { if (!MUS.finish(won, this)) SND.play(won ? 'win' : 'lose'); this.o.talk?.say(won ? 'lose' : 'win'); }
    if (this.o.mode !== 'replay' && !this.closed && !reduced()) {
      const w = document.createElement('div');
      w.className = `ak-finale ${won ? 'is-win' : 'is-lose'}`;
      const winners = s.winner == null ? '' : this.o.players.map((pl, p) => (teamOf(s, p) === teamOf(s, s.winner) ? pl.name : null)).filter(Boolean).join(' + ');
      w.innerHTML = this.tv ? `<div class="ak-finale__txt">Zmaga!<small>${esc(winners)}</small></div>` : `<div class="ak-finale__txt">${won ? 'Zmaga!' : s.reason === 'concede' ? 'Predaja' : 'Poraz'}</div>`;
      this.root.querySelector('.ak-duel')?.appendChild(w);
      if (won) for (let i = 0; i < 28; i++) {
        const p = document.createElement('i');
        p.className = 'ak-confetti';
        p.style.left = Math.random() * 100 + '%';
        p.style.setProperty('--d', (Math.random() * 0.6).toFixed(2) + 's');
        p.style.setProperty('--c', ['#ffd23f', '#ff4fd8', '#39ff88', '#6fd3ff', '#fff'][i % 5]);
        w.appendChild(p);
      }
    }
    if (['trening', 'kampanja', 'online'].includes(this.o.mode)) {
      try { zgodbePoDvoboju({ state: s, actions: [...(this.o.past || []), ...this.actions], me: this.me, won, deck: this.o.myDeck || this.o.players[this.me].deck }); }
      catch (e) { console.warn('[arkana] zgodbe', e); }
    }
    this.o.onEnd?.({ state: s, actions: this.actions, won });
  }

  /* ------------------------------------------------------------ vodič */
  get tutIndex() { return this._tut | 0; }
  tutStep() { return this.o.tutorial.steps[this.tutIndex] || null; }
  tutCheck(a, events) {
    const st = this.tutStep();
    if (st && st.done(a, events, this.state)) {
      this._tut = this.tutIndex + 1;
      if (this.tutIndex >= this.o.tutorial.steps.length) this.o.tutorial.onDone?.();
      else this.banner(`Korak ${this.tutIndex + 1}: ${this.tutStep().title}`);
    }
  }
}

export { LEVELS, tributeSets, elIcon, textOf, CARD };
