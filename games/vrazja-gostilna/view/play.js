/* VRAŽJA GOSTILNA — view/play.js: predvajalnik dogodkov (besedila, zvoki, animacije) in stanje na zaslonu; pravil ne računa.
   Trajanja so v engine/tempo.js. Dogodki so dovolj: prikaz se posodablja iz njih, na koncu pa se poravna s stanjem. */
import { AWARDS, RULES, ahead } from '../engine/game.js';
import { BETS, ITEMS, LOAN } from '../engine/items.js';
import { quote } from '../engine/lines.js';
import { duration } from '../engine/tempo.js';
import { itemHTML } from '../art/pictures.js';
import { ui } from '../../../shared/hub.js';
import * as B from './board.js';
import { devilHTML } from './devil.js';
import * as sound from './sound.js';
import { COLORS, coin, esc, wait } from './util.js';

const $ = id => document.getElementById(id);
/** Kaj igralca čaka: dolg, stave, naslednji met. */
const status = (p, long) => [p.debt ? `dolg ${p.debt}` : '', p.bet ? (long ? 'stava nase' : 'stava') : '', p.guess != null ? 'napoved' : '', p.boost ? (long ? 'naslednji met +3' : '+3') : '', p.wet ? (long ? 'naslednji met −3' : '−3') : ''].filter(Boolean).join(' · ');

/** roster: [{ name, who }] po sedežih (who = podatki za ui.who), me = moj sedež ali −1, signal = izhod iz partije. */
export function createPlayer({ roster, me, signal, fast = false }) {
  let v = null, mood = '', base = 1, boost = false, skip = null, turn = -1;
  const pace = () => (fast ? 0.04 : boost ? 0.22 : base);
  const name = i => esc(roster[i].name);

  /* --- tempo: tap med potezami drugih konča trenutno čakanje in pospeši naslednje --- */
  async function sleep(ms) {
    if (ms <= 0) return;
    B.setPace(Math.max(0.15, pace()));
    await Promise.race([wait(ms * pace(), signal), new Promise(r => { skip = r; })]);
    skip = null;
  }
  const hurry = () => { boost = true; skip?.(); };
  const calm = () => { boost = false; };

  /* --- vrag in gostje --- */
  function say(html, m = 'sly') { $('say').innerHTML = `<span>${html}</span>`; if (m !== mood) { mood = m; $('devil').innerHTML = devilHTML(m); } }
  /** Moje stanje na telefonu, ki je krmilnik. */
  function own() {
    const p = v.players[me], el = $('mineV');
    if (!p) { el.innerHTML = ''; return; }
    const d = ahead(v, p.pos), extra = [status(p, true), ...p.items.map(k => `${itemHTML(k, ITEMS[k])} ${ITEMS[k].name}`)].filter(Boolean).join(' · ');
    el.style.setProperty('--c', COLORS[me]);
    el.innerHTML = `<span>🗝<b>${p.keys}</b><small>${p.keys === 1 ? 'ključ' : 'ključi'}</small></span><span>🪙<b>${p.coins}</b><small>cekini</small></span><span>👣<b>${Number.isFinite(d) ? d : '—'}</b><small>do ključa</small></span>${extra ? `<em>${extra}</em>` : ''}`;
  }
  function hud(who = turn) {
    turn = who;
    $('round').textContent = `Krog ${v.round}/${v.rounds}`;
    const r = RULES[v.rule];
    $('rule').innerHTML = r ? `<b>${r.name}:</b> ${r.text}` : 'Vrag še čaka …';
    v.players.forEach((p, i) => {
      const g = $('g' + i);
      g.classList.toggle('on', i === who);
      g.querySelector('.g-n').innerHTML = `<span title="Ključi">🗝${p.keys}</span> <span title="Cekini">🪙${p.coins}</span>${p.items.length ? `<span class="its" title="${p.items.map(k => ITEMS[k].name).join(', ')}">${p.items.map(k => ITEMS[k].icon).join('')}</span>` : ''}`;
      g.querySelector('em').textContent = status(p);
    });
    B.setTurn(who);
    own();
  }
  const bump = id => { const g = $('g' + id); g.classList.remove('bump'); void g.offsetWidth; g.classList.add('bump'); };

  /** Postavi mizo za novo partijo ali jo poravna z danim stanjem (po vrnitvi, na začetku). */
  function reset(s) {
    v = structuredClone(s);
    $('guests').className = roster.length > 4 ? 'many' : '';
    $('guests').innerHTML = roster.map((r, i) => `<div class="guest${i === me ? ' me' : ''}" id="g${i}" style="--c:${COLORS[i]}">${ui.who(r.who, 'sm', { title: false, link: false })}<div class="g-n"></div><em></em></div>`).join('');
    B.drawBoard(v);
    hud(-1);
  }
  /** Po predvajanju: natančno stanje iz pravil. */
  function sync(s) { v = structuredClone(s); B.sync(v); hud(); }

  /** Predvaja en dogodek; čaka toliko, kot določa tempo.js. */
  async function show(e) {
    const p = v.players[e.player], you = e.player === me && me >= 0, n = p ? name(e.player) : '', T = duration(e);
    switch (e.type) {
      case 'round': v.round = e.round; calm(); if (e.l) { hud(-1); say(`<b>${quote(e.l)}</b>`, 'laugh'); } break;
      case 'rule': { const r = RULES[e.rule]; v.rule = e.rule; sound.rule(); hud(-1); B.drawLinks(v); say(`<b>Novo pravilo: ${r.name}.</b> ${r.text}`, 'laugh'); break; }
      case 'dice':
        hud(e.player);
        sound.play(e.dice.length > 1 ? 'kocka2' : 'kocka1');
        $('dice').innerHTML = e.dice.map(d => B.dieHTML(d, (v.rule === 'sestica' && d === 6) || (v.rule === 'kratke' && d > 3))).join('') + (e.boost ? '<span class="plus3">+3</span>' : '') + (e.wet ? '<span class="plus3">−3</span>' : '') + (e.wet || v.rule === 'kratke' ? `<span class="plus3">= ${e.total}</span>` : '');
        await sleep(T);
        $('dice').innerHTML = '';
        p.boost = 0; p.wet = false;
        return;
      case 'step': B.hop(e.player, e.to); p.pos = e.to; if (e.player === me) own(); sound.play('korak', 0.4, 0.9 + Math.random() * 0.2); break;
      case 'coins':
        p.coins = e.coins; hud();
        if (e.d) { bump(e.player); B.pop(p.pos, (e.d > 0 ? '+' : '−') + Math.abs(e.d), e.d > 0); sound.play('cekini', 0.45, e.d > 0 ? 1.15 : 0.75); }
        if (e.d < 0 && e.why === 'davek') say(`<b>Davek na bogastvo:</b> plača ${n}.`, 'laugh');
        if (e.d < 0 && e.why === 'gneca') say(`<b>Gneča!</b> Polje je zasedeno, plača ${n}.`, 'laugh');
        break;
      case 'six': say(`<b>${n}:</b> ${quote(e.l)}`, 'laugh'); break;
      case 'taunt': say(`<b>${n}:</b> ${quote(e.l)}`, 'laugh'); break;
      case 'land': if (e.l) say(`<b>${n}${e.d ? ` ${e.d > 0 ? '+' : '−'}${Math.abs(e.d)}` : ''}:</b> ${quote(e.l)}`); break;
      case 'boost': p.boost = 3; hud(); say(`<b>${n}:</b> ${quote(e.l)}`); sound.play('cin'); break;
      case 'shop': say(`<b>${n} pri pultu.</b> ${quote(e.l)}`); sound.play('cin', 0.4); break;
      case 'buy': {
        const it = ITEMS[e.item];
        if (!it) break;
        p.items.push(e.item); hud(); bump(e.player); B.fly(0, p.pos, it.icon, 800 * Math.max(0.15, pace())); sound.play('cekini', 0.4);
        say(`<b>${n} kupi: ${itemHTML(e.item, it)} ${it.name}.</b> ${quote(e.l)}`);
        break;
      }
      case 'item': {
        const it = ITEMS[e.item], q = ['krpa', 'menjava', 'zep'].includes(e.item) ? v.players[e.target] : null;
        p.items.splice(p.items.indexOf(e.item), 1); hud(); bump(e.player); sound.item(e.item);
        if (q) B.fly(p.pos, q.pos, it.icon, 900 * Math.max(0.15, pace())); else B.pop(p.pos, it.icon, true);
        say(`<b>${n}: ${itemHTML(e.item, it)} ${it.name}${q ? ` → ${name(q.id)}` : e.item === 'kocka' ? `, pokaže ${e.target}` : ''}.</b> ${quote(e.l)}`, 'laugh');
        break;
      }
      case 'wet': p.wet = true; hud(); bump(e.player); break;
      case 'block': p.items.splice(p.items.indexOf('cesen'), 1); hud(); bump(e.player); B.pop(p.pos, '🧄', true); sound.play('trk'); sound.item('cesen'); say(`<b>${n} ima česen, ${name(e.by)} ne opravi nič.</b> ${quote(e.l)}`, 'angry'); break;
      case 'key': p.keys = e.keys; hud(); bump(e.player); sound.play('kljuc', 0.7); B.pop(p.pos, '🗝', true); say(`<b>${n}: nov ključ!</b> ${quote(e.l)}`, 'angry'); break;
      case 'poor': say(`<b>${n}, manjka ${coin(e.missing)}.</b> ${quote(e.l)}`, 'laugh'); break;
      case 'chest': v.chest = e.to; sound.tone(500, 0.5, { to: 900 }); B.placeKey(e.to); say(e.why === 'nov' ? 'Ključ je zdaj drugje. Kar iščite.' : e.why === 'bezi' ? '<b>Ključ beži!</b> Zdaj je najdlje od vseh.' : `<b>${you ? 'Ključ gre drugam!' : n + ' prestavi ključ!'}</b> ${quote(e.l)}`, e.why === 'nov' ? 'sly' : 'laugh'); break;
      case 'bridge': v.bridge = e.to; B.drawLinks(v); sound.play('les'); say(`<b>${you ? 'Most je na novem mestu!' : n + ' prestavi most!'}</b> ${quote(e.l)}`, 'laugh'); break;
      case 'barrel': v.barrel = e.edge; B.drawLinks(v); sound.play('les', 0.7, 0.7); if (e.edge) say(`<b>${you ? 'Pot je zaprta!' : n + ' zapre pot s sodom!'}</b> ${quote(e.l)}`, 'laugh'); break;
      case 'bet':
        if (e.offer === 'dvojno') {
          say(you ? 'Dvojno ali nič …' : `${n} stavi dvojno ali nič …`);
          await sleep(T * 0.6);
          say(`<b>${n}:</b> ${quote(e.l)}`, e.won ? 'angry' : 'laugh');
          if (!e.won) sound.laugh();
          await sleep(T * 0.4);
          return;
        }
        if (e.offer === 'nase') { p.bet = true; say(you ? 'Stava velja: v mini igri moraš zmagati.' : `${n} stavi nase: v mini igri mora zmagati.`); }
        if (e.offer === 'posojilo') { p.debt = LOAN.pay; say(`<b>${n} podpiše posojilo.</b> ${quote(e.l)}`, 'laugh'); sound.laugh(); }
        if (e.offer === 'napoved') { p.guess = e.target; B.pop(p.pos, BETS.napoved.icon, true); say(`<b>${n} napove zmago: ${name(e.target)}.</b> ${quote(e.l)}`, 'laugh'); }
        if (e.offer === 'zastava') { p.keys = e.keys; bump(e.player); B.pop(p.pos, '−🗝', false); sound.play('kljuc', 0.5, 0.7); say(`<b>${n} proda ključ.</b> ${quote(e.l)}`, 'laugh'); }
        if (e.offer === 'slepi') say(`<b>${n} sede na slepi stol.</b> ${quote(e.l)}`, 'laugh');
        if (e.offer === 'ne') say(`<b>${n} zavrne.</b> ${quote(e.l)}`);
        hud();
        break;
      case 'duel': {
        const w = e.won ? e.player : e.target;
        say(`<b>Dvoboj:</b> ${n} : ${name(e.target)}!`, 'laugh');
        await sleep(T * 0.38);
        sound.play('kocka2');
        $('dice').innerHTML = B.dieHTML(e.dice[0]) + '<span class="plus3">:</span>' + B.dieHTML(e.dice[1]);
        await sleep(T * 0.62);
        $('dice').innerHTML = '';
        say(w === me ? 'Dvoboj je tvoj!' : `Dvoboj dobi ${name(w)}.`);
        return;
      }
      case 'self': p.bet = false; hud(); say(`<b>${n}: stava nase ${e.won ? 'uspe!' : 'propade.'}</b> ${quote(e.l)}`, e.won ? 'angry' : 'laugh'); break;
      case 'guess': p.guess = null; hud(); say(`<b>${n}: napoved (${name(e.target)}) ${e.won ? 'drži!' : 'ne drži.'}</b> ${quote(e.l)}`, e.won ? 'angry' : 'laugh'); break;
      case 'swap': { const a = v.players[e.a], b = v.players[e.b]; [a.pos, b.pos] = [b.pos, a.pos]; say(`<b>${{ predmet: 'Zamenjava vrčkov', slepi: 'Slepi stol' }[e.why] || 'Zamenjava stolov'}:</b> ${name(e.a)} in ${name(e.b)}!`, 'laugh'); sound.play('les'); B.hop(e.a, a.pos); B.hop(e.b, b.pos); break; }
      case 'debt': p.debt = 0; p.keys = e.keys; hud(); say(e.lost ? `<b>${n}: premalo cekinov za dolg. Vzamem ključ!</b>` : `${n}: dolg je poravnan.`, e.lost ? 'laugh' : 'angry'); if (e.lost) sound.laugh(); break;
      case 'award': {
        const a = AWARDS[e.kind];
        calm(); p.keys = e.keys; hud(e.player); bump(e.player); sound.play('kljuc', 0.7); B.pop(p.pos, '🗝', true);
        say(`<b>${a.icon} ${a.name}: ${n} dobi ključ!</b> (${a.text}: ${e.value}) ${quote(e.l)}`, 'laugh');
        break;
      }
      case 'end': hud(-1); say(quote(e.l), 'beaten'); break;
    }
    await sleep(T);
  }
  return { round: () => v.round, say, hud, reset, sync, show, sleep, hurry, calm, setBase: k => { base = k; } };
}
