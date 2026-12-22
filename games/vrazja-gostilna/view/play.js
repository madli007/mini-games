/* VRAŽJA GOSTILNA — view/play.js: predvajalnik dogodkov (besedila, zvoki, animacije) in stanje na zaslonu; pravil ne računa.
   Trajanja so v engine/tempo.js. Dogodki so dovolj: prikaz se posodablja iz njih, na koncu pa se poravna s stanjem. */
import { LOAN, AWARDS, RULES, ahead } from '../engine/game.js';
import { duration } from '../engine/tempo.js';
import { ui } from '../../../shared/hub.js';
import * as B from './board.js';
import { devilSVG, line } from './devil.js';
import * as sound from './sound.js';
import { COLORS, coin, esc, wait } from './util.js';

const $ = id => document.getElementById(id);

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
  function say(html, m = 'sly') { $('say').innerHTML = `<span>${html}</span>`; if (m !== mood) { mood = m; $('devil').innerHTML = devilSVG(m); } }
  /** Moje stanje na telefonu, ki je krmilnik. */
  function own() {
    const p = v.players[me], el = $('mineV');
    if (!p) { el.innerHTML = ''; return; }
    const d = ahead(v, p.pos), extra = [p.debt ? `dolg ${p.debt}` : '', p.bet ? 'stava nase' : '', p.boost ? 'naslednji met +3' : ''].filter(Boolean).join(' · ');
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
      g.querySelector('.g-n').innerHTML = `<span title="Ključi">🗝${p.keys}</span> <span title="Cekini">🪙${p.coins}</span>`;
      g.querySelector('em').textContent = [p.debt ? `dolg ${p.debt}` : '', p.bet ? 'stava' : '', p.boost ? '+3' : ''].filter(Boolean).join(' · ');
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
      case 'round': v.round = e.round; calm(); break;
      case 'rule': { const r = RULES[e.rule]; v.rule = e.rule; sound.laugh(); hud(-1); B.drawLinks(v); say(`<b>Novo pravilo: ${r.name}.</b> ${r.text}`, 'laugh'); break; }
      case 'dice':
        hud(e.player);
        sound.play(e.dice.length > 1 ? 'kocka2' : 'kocka1');
        $('dice').innerHTML = e.dice.map(d => B.dieHTML(d, v.rule === 'sestica' && d === 6)).join('') + (e.boost ? '<span class="plus3">+3</span>' : '');
        await sleep(T);
        $('dice').innerHTML = '';
        p.boost = 0;
        return;
      case 'step': B.hop(e.player, e.to); p.pos = e.to; if (e.player === me) own(); sound.play('korak', 0.4, 0.9 + Math.random() * 0.2); break;
      case 'coins':
        p.coins = e.coins; hud();
        if (e.d) { bump(e.player); B.pop(p.pos, (e.d > 0 ? '+' : '−') + Math.abs(e.d), e.d > 0); sound.play('cekini', 0.45, e.d > 0 ? 1.15 : 0.75); }
        if (e.why === 'sestica') say(line('six'), 'laugh');
        break;
      case 'land': if (e.t === 'plus' || e.t === 'minus') say(you ? line(e.t) : `${n}: ${e.t === 'plus' ? 'tri cekine dobi' : 'tri cekine izgubi'}.`); break;
      case 'boost': p.boost = 3; hud(); say(you ? line('pivo') : `${n} pije. Naslednji met +3.`); sound.play('cin'); break;
      case 'key': p.keys = e.keys; hud(); bump(e.player); sound.play('kljuc', 0.7); B.pop(p.pos, '🗝', true); say(`<b>${n}: nov ključ!</b> ${line('key')}`, 'angry'); break;
      case 'poor': say(you ? `${line('poor')} (manjka ${coin(e.missing)})` : `${n} gre mimo ključa, a manjka ${coin(e.missing)}.`, 'laugh'); break;
      case 'chest': v.chest = e.to; sound.tone(500, 0.5, { to: 900 }); B.placeKey(e.to); say(e.why === 'nov' ? 'Ključ je zdaj drugje. Kar iščite.' : `<b>${you ? 'Ključ gre drugam!' : n + ' prestavi ključ!'}</b> ${line('done')}`, e.why === 'nov' ? 'sly' : 'laugh'); break;
      case 'bridge': v.bridge = e.to; B.drawLinks(v); sound.play('les'); say(`<b>${you ? 'Most je na novem mestu!' : n + ' prestavi most!'}</b> ${line('done')}`, 'laugh'); break;
      case 'barrel': v.barrel = e.edge; B.drawLinks(v); sound.play('les', 0.7, 0.7); if (e.edge) say(`<b>${you ? 'Pot je zaprta!' : n + ' zapre pot s sodom!'}</b> ${line('done')}`, 'laugh'); break;
      case 'bet':
        if (e.offer === 'dvojno') {
          say(you ? 'Dvojno ali nič …' : `${n} stavi dvojno ali nič …`);
          await sleep(T * 0.6);
          say(e.won ? line('won') : line('lost'), e.won ? 'angry' : 'laugh');
          if (!e.won) sound.laugh();
          await sleep(T * 0.4);
          return;
        }
        if (e.offer === 'nase') { p.bet = true; say(you ? 'Stava velja: v mini igri moraš zmagati.' : `${n} stavi nase: v mini igri mora zmagati.`); }
        if (e.offer === 'posojilo') { p.debt = LOAN.pay; say(you ? line('loan') : `${n} podpiše posojilo. He, he.`, 'laugh'); sound.laugh(); }
        if (e.offer === 'ne') say(you ? line('no') : `${n} zavrne ponudbo.`);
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
      case 'self': p.bet = false; hud(); say(e.won ? `${n}: stava nase uspela! ${line('won')}` : `${n}: stava nase propade. ${line('lost')}`, e.won ? 'angry' : 'laugh'); break;
      case 'swap': { const a = v.players[e.a], b = v.players[e.b]; [a.pos, b.pos] = [b.pos, a.pos]; say(`Zamenjava stolov: ${name(e.a)} in ${name(e.b)}!`, 'laugh'); sound.play('les'); B.hop(e.a, a.pos); B.hop(e.b, b.pos); break; }
      case 'debt': p.debt = 0; p.keys = e.keys; hud(); say(e.lost ? `<b>${n}: premalo cekinov za dolg. Vzamem ključ!</b>` : `${n}: dolg je poravnan.`, e.lost ? 'laugh' : 'angry'); if (e.lost) sound.laugh(); break;
      case 'award': {
        const a = AWARDS[e.kind];
        calm(); p.keys = e.keys; hud(e.player); bump(e.player); sound.play('kljuc', 0.7); B.pop(p.pos, '🗝', true);
        say(`<b>${a.icon} ${a.name}: ${n} dobi ključ!</b> (${a.text}: ${e.value}) ${line('award')}`, 'laugh');
        break;
      }
      case 'end': hud(-1); say(line('end')); break;
    }
    await sleep(T);
  }
  return { round: () => v.round, say, hud, reset, sync, show, sleep, hurry, calm, setBase: k => { base = k; } };
}
