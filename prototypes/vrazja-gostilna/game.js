/* VRAŽJA GOSTILNA (prototip) — game.js: potek partije, izbire človeka in botov, prikaz dogodkov.
   ?seed=…  ista partija (mini igre so vsakič druge) · ?mini=zdravje|pivo|pladenj  samo ena mini igra
   ?krogi=2  krajša partija · ?boti=1  igra sama (samodejni preizkus) */
import * as storage from '../../shared/storage.js';
import { BRIDGES } from './rules/board.js';
import { DOUBLE, DUEL, EXTRA, KEY_PRICE, LOAN, PRIZES, ROUNDS, RULES, SELF, act, ahead, createGame, current, legal, price, standings, toKey } from './rules/game.js';
import { choose } from './rules/bots.js';
import * as B from './view/board.js';
import { devilSVG, line } from './view/devil.js';
import * as sound from './view/sound.js';
import { GAMES, runMini } from './mini/frame.js';

const $ = id => document.getElementById(id), q = new URLSearchParams(location.search);
const AUTO = q.get('boti') === '1', NAMES = ['Ti', 'Micka', 'Jaka', 'Berta'], KEY = 'vrazja-gostilna-proto:hitro';
const rounds = Math.max(1, Math.min(12, parseInt(q.get('krogi'), 10) || ROUNDS));
let s, shown = [], fast = storage.load(KEY, false) === true, pending = null;
const pace = () => (AUTO ? 0.05 : fast ? 0.5 : 1);
const sleep = ms => new Promise(r => setTimeout(r, ms * pace()));
const coin = n => `${n} ${n % 100 === 1 ? 'cekin' : n % 100 === 2 ? 'cekina' : n % 100 === 3 || n % 100 === 4 ? 'cekine' : 'cekinov'}`;

/* ------------------------------------------------------------ prikaz */
let mood = '';
function say(text, m = 'sly') { $('say').innerHTML = `<span>${text}</span>`; if (m !== mood) { mood = m; $('devil').innerHTML = devilSVG(m); } }
function hud() {
  $('round').textContent = `Krog ${s.round}/${s.rounds}`;
  const r = RULES[s.rule];
  $('rule').innerHTML = r ? `<b>${r.name}:</b> ${r.text}` : 'Vrag še čaka …';
  const who = s.phase === 'end' || s.phase === 'mini' ? -1 : current(s);
  $('guests').innerHTML = shown.map(p => `<div class="guest${p.id === who ? ' on' : ''}" id="g${p.id}" style="--c:${B.COLORS[p.id]}"><b>${p.name}</b><span class="g-k" title="Ključi">🗝${p.keys}</span> <span title="Cekini">🪙${p.coins}</span><em>${[p.debt ? `dolg ${p.debt}` : '', p.bet ? 'stava' : '', p.boost ? '+3' : ''].filter(Boolean).join(' · ')}</em></div>`).join('');
  B.setTurn(who);
}
const bump = id => $('g' + id)?.classList.add('bump');
const settings = () => { $('bSpeed').textContent = fast ? '▶▶' : '▶'; $('bSpeed').setAttribute('aria-label', fast ? 'Hitrost: hitro' : 'Hitrost: običajno'); $('bSound').textContent = sound.isOn() ? '🔊' : '🔇'; };

/* ------------------------------------------------------------ dogodki */
async function show(e) {
  const p = shown[e.player], you = e.player === 0, n = p?.name;
  switch (e.type) {
    case 'rule': { const r = RULES[e.rule]; sound.laugh(); hud(); B.drawLinks(s); say(`<b>Novo pravilo: ${r.name}.</b> ${r.text}`, 'laugh'); await sleep(2600); break; }
    case 'dice':
      sound.play(e.dice.length > 1 ? 'kocka2' : 'kocka1');
      $('dice').innerHTML = e.dice.map(v => B.dieHTML(v, s.rule === 'sestica' && v === 6)).join('') + (e.boost ? '<span class="plus3">+3</span>' : '');
      await sleep(950);
      $('dice').innerHTML = '';
      p.boost = 0;
      break;
    case 'step': B.hop(e.player, e.to); p.pos = e.to; sound.play('korak', 0.4, 0.9 + Math.random() * 0.2); await sleep(290); break;
    case 'coins':
      p.coins = e.coins; hud(); bump(e.player);
      if (e.d) { B.pop(p.pos, (e.d > 0 ? '+' : '−') + Math.abs(e.d), e.d > 0); sound.play('cekini', 0.45, e.d > 0 ? 1.15 : 0.75); }
      if (e.why === 'sestica') { say(line('six'), 'laugh'); await sleep(900); }
      await sleep(e.why === 'mini' ? 260 : 380);
      break;
    case 'land': if (e.t === 'plus' || e.t === 'minus') say(you ? line(e.t) : `${n}: ${e.t === 'plus' ? 'tri cekine dobi' : 'tri cekine izgubi'}.`); await sleep(120); break;
    case 'boost': p.boost = 3; hud(); say(you ? line('pivo') : `${n} pije. Naslednji met +3.`); sound.play('cin'); await sleep(900); break;
    case 'key': p.keys = e.keys; hud(); bump(e.player); sound.play('kljuc', 0.7); B.pop(p.pos, '🗝', true); say(`<b>${n}: nov ključ!</b> ${line('key')}`, 'angry'); await sleep(1900); break;
    case 'poor': say(you ? `${line('poor')} (manjka ${coin(e.missing)})` : `${n} gre mimo ključa, a manjka ${coin(e.missing)}.`, 'laugh'); await sleep(1300); break;
    case 'chest': sound.tone(500, 0.5, { to: 900 }); B.placeKey(e.to); say(e.why === 'nov' ? 'Ključ je zdaj drugje. Kar iščite.' : `<b>${you ? 'Ključ gre drugam!' : n + ' prestavi ključ!'}</b> ${line('done')}`, e.why === 'nov' ? 'sly' : 'laugh'); await sleep(1300); break;
    case 'bridge': B.drawLinks(s); sound.play('les'); say(`<b>${you ? 'Most je na novem mestu!' : n + ' prestavi most!'}</b> ${line('done')}`, 'laugh'); await sleep(1600); break;
    case 'barrel': B.drawLinks(s); sound.play('les', 0.7, 0.7); if (e.edge) { say(`<b>${you ? 'Pot je zaprta!' : n + ' zapre pot s sodom!'}</b> ${line('done')}`, 'laugh'); await sleep(1600); } break;
    case 'bet':
      if (e.offer === 'dvojno') { say(you ? 'Dvojno ali nič …' : `${n} stavi dvojno ali nič …`); await sleep(1100); say(e.won ? line('won') : line('lost'), e.won ? 'angry' : 'laugh'); if (!e.won) sound.laugh(); await sleep(700); }
      if (e.offer === 'nase') { p.bet = true; say(you ? 'Stava velja: v mini igri moraš zmagati.' : `${n} stavi nase: v mini igri mora zmagati.`); await sleep(1100); }
      if (e.offer === 'posojilo') { p.debt = LOAN.pay; say(you ? line('loan') : `${n} podpiše posojilo. He, he.`, 'laugh'); sound.laugh(); await sleep(1300); }
      if (e.offer === 'ne') { say(you ? line('no') : `${n} zavrne ponudbo.`); await sleep(800); }
      break;
    case 'duel':
      say(`<b>Dvoboj:</b> ${n} : ${shown[e.target].name}!`, 'laugh'); await sleep(900);
      sound.play('kocka2');
      $('dice').innerHTML = B.dieHTML(e.dice[0]) + '<span class="plus3">:</span>' + B.dieHTML(e.dice[1]);
      await sleep(1500);
      $('dice').innerHTML = '';
      { const w = e.won ? e.player : e.target; say(w === 0 ? 'Dvoboj je tvoj!' : `Dvoboj dobi ${shown[w].name}.`); };
      break;
    case 'self': p.bet = false; hud(); say(e.won ? `${n}: stava nase uspela! ${line('won')}` : `${n}: stava nase propade. ${line('lost')}`, e.won ? 'angry' : 'laugh'); await sleep(1100); break;
    case 'swap': { const a = shown[e.a], b = shown[e.b]; [a.pos, b.pos] = [b.pos, a.pos]; say(`Zamenjava stolov: ${a.name} in ${b.name}!`, 'laugh'); sound.play('les'); B.hop(a.id, a.pos); B.hop(b.id, b.pos); await sleep(1400); break; }
    case 'debt': p.debt = 0; p.keys = e.keys; hud(); say(e.lost ? `<b>${n}: premalo cekinov za dolg. Vzamem ključ!</b>` : `${n}: dolg je poravnan.`, e.lost ? 'laugh' : 'angry'); if (e.lost) sound.laugh(); await sleep(1700); break;
    case 'end': say(line('end')); await sleep(900); break;
  }
}

/* ------------------------------------------------------------ izbire človeka */
/** options: [{ html, main, at, mark, value }] → izbrana vrednost. Izbere se z gumbom, oznako na plošči ali tipko 1–9 / presledkom. */
function ask(options) {
  return new Promise(res => {
    const pick = i => { if (!options[i] || pending !== pick) return; pending = null; B.hidePicks(); $('acts').innerHTML = ''; sound.unlock(); sound.tone(520, 0.06); res(options[i].value); };
    pending = pick;
    $('acts').innerHTML = options.map((o, i) => `<button class="btn${o.main ? ' main' : ''}" data-i="${i}">${o.html}</button>`).join('');
    const marks = options.map((o, i) => ({ ...o, i })).filter(o => o.at != null);
    if (marks.length) B.showPicks(marks, k => pick(marks[k].i));
  });
}
$('acts').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) pending?.(+b.dataset.i); });
addEventListener('keydown', e => {
  if (e.repeat || !pending || !$('mini').hidden || !$('modal').hidden || e.target.closest?.('button')) return;
  if (e.key === ' ') { e.preventDefault(); pending(0); } else if (/^[1-9]$/.test(e.key)) pending(+e.key - 1);
});
const steps = n => (n === Infinity ? 'zdaj nedosegljiv' : n === 0 ? 'ključ je tu!' : `do ključa ${n}`);
const far = n => (n === Infinity ? '—' : n);
const MARK = 'ABCDEFGH';
async function human() {
  const list = legal(s), me = s.players[0];
  if (s.phase === 'roll') {
    const d = ahead(s, me.pos);
    say(`${line('roll')} <b>${d === Infinity ? 'Ključ je zdaj nedosegljiv.' : `Do ključa: ${d}, cena: ${coin(price(s))}.`}</b>`);
    return ask(list.map(a => ({ value: a, main: !a.extra, html: a.extra ? `Dve kocki<small>plačaš ${coin(EXTRA)}</small>` : `Vrzi kocko${me.boost ? ' (+3)' : ''}` })));
  }
  if (s.phase === 'fork') {
    say(`Razcep! Ostane ti še ${s.steps} ${s.steps === 1 ? 'korak' : s.steps === 2 ? 'koraka' : s.steps < 5 ? 'koraki' : 'korakov'}. Kam?`);
    return ask(list.map((a, i) => ({ value: a, at: a.to, mark: MARK[i], html: `Pot ${MARK[i]}<small>${steps(toKey(s, a.to))}</small>` })));
  }
  if (s.phase === 'bet') {
    say('Psst. Imam ponudbo, ki je ne moreš … no, lahko jo zavrneš.', 'laugh');
    const T = { dvojno: `Dvojno ali nič<small>50 %: +${DOUBLE} ali −${DOUBLE}</small>`, nase: `Stavi nase<small>plačaš ${SELF.stake}; če dobiš mini igro, +${SELF.win}</small>`, posojilo: `Posojilo<small>+${LOAN.get} zdaj, −${LOAN.pay} na koncu ali ob ključ</small>`, ne: 'Ne, hvala' };
    return ask(list.map(a => ({ value: a, html: T[a.offer] })));
  }
  if (s.phase === 'duel') {
    say(`Dvoboj s kockami za ${coin(DUEL)}. Koga izzoveš?`, 'laugh');
    return ask(list.map(a => ({ value: a, html: `${s.players[a.target].name}<small>🗝${s.players[a.target].keys} · 🪙${s.players[a.target].coins}</small>` })));
  }
  if (s.phase === 'power') {
    const T = { most: 'Prestavi most<small>spremeni bližnjico</small>', sod: 'Zapri pot<small>sod stoji en krog</small>', kljuc: 'Prestavi ključ<small>na eno od treh polj</small>' };
    for (;;) {
      say(`<b>Zadnje mesto je tvoje</b>, ${line('power')}`, 'laugh');
      const kind = await ask(Object.keys(T).map(k => ({ value: k, html: T[k] })));
      const l = list.filter(a => a.kind === kind);
      say(kind === 'kljuc' ? 'Kam naj gre ključ?' : kind === 'sod' ? 'Katero pot zaprem?' : 'Kam naj gre most?');
      const v = await ask([...l.map((a, i) => {
        const next = act(s, a).state; next.rule = null;          // novi razdalji, kot da bi že veljalo
        const at = kind === 'most' ? BRIDGES[a.target] : a.target;
        return { value: a, at, mark: MARK[i], html: `${MARK[i]}<small>do ključa: ${next.players.map(p => `${p.name} ${far(ahead(next, p.pos))}`).join(' · ')}</small>` };
      }), { value: null, html: '← Nazaj' }]);
      if (v) return v;
    }
  }
  return list[0];
}

/* ------------------------------------------------------------ partija */
async function play() {
  s = createGame({ seed: q.get('seed') || String(Math.floor(Math.random() * 1e9)), names: NAMES, rounds });
  shown = structuredClone(s.players);
  window.__gostilna = () => s;
  B.drawBoard(s);
  hud();
  say(line('start'), 'laugh');
  await sleep(1700);
  while (s.phase !== 'end') {
    hud();
    let a;
    if (s.phase === 'mini') {
      const note = s.players[0].bet ? 'Tvoja stava nase velja: zmagaj!' : s.rule === 'dvojno' ? 'Vrag časti: nagrade so dvojne.' : `Nagrade: ${PRIZES.join(', ')} cekinov. Zadnji spremeni ploščo.`;
      say('Dovolj sprehajanja. Mini igra!', 'laugh');
      await sleep(900);
      a = { type: 'mini', places: await runMini(s.minis[s.round - 1], { names: NAMES, auto: AUTO, note }) };
    } else if (s.phase === 'rule') a = { type: 'next' };
    else if (current(s) === 0 && !AUTO) a = await human();
    else {
      const id = current(s);
      $('acts').innerHTML = `<p class="wait">Na potezi: ${NAMES[id]}</p>`;
      if (s.phase === 'power') say(`<b>${NAMES[id]} je na zadnjem mestu</b>. Kaj bo na plošči drugače?`);
      await sleep(s.phase === 'power' ? 1300 : s.phase === 'roll' ? 550 : 750);
      a = choose(s, id);
    }
    const r = act(s, a);
    s = r.state;
    for (const e of r.events) await show(e);
    shown = structuredClone(s.players);
    B.sync(s);
  }
  hud();
  finish();
}
function finish() {
  const pl = standings(s), order = NAMES.map((_, i) => i).sort((a, b) => pl[a] - pl[b]), won = pl[0] === 1;
  sound.play(won ? 'zmaga' : 'les');
  if (!won) sound.laugh();
  modal(`<div class="hero">${devilSVG(won ? 'angry' : 'laugh')}</div><h2>${won ? 'Vrata so odprta!' : 'Pomivaš posodo.'}</h2><p>${won ? 'Imaš največ ključev in greš domov. Vrag si te je zapomnil.' : `Domov gre ${NAMES[order[0]]}. Tebe čaka kup umazanih vrčkov.`}</p>
    <ul class="rank">${order.map(i => `<li style="--c:${B.COLORS[i]}"><b>${pl[i]}.</b><span>${NAMES[i]}</span><span>🗝${s.players[i].keys} 🪙${s.players[i].coins}</span></li>`).join('')}</ul>
    <button class="btn main" data-a="play">Še ena runda</button><button class="btn" data-a="menu">Meni</button>`);
}

/* ------------------------------------------------------------ meni in pomoč */
const RULES_HTML = `<ul><li>Zmaga, kdor ima po ${rounds === ROUNDS ? 'šestih krogih' : `koncu (krogov: ${rounds})`} <b>največ ključev</b>. Ob enakem številu odločijo cekini.</li><li>Ključ kupiš, ko prideš do njega ali greš mimo. Stane ${KEY_PRICE} cekinov, nato se preseli.</li><li>Po vsakem krogu je mini igra. <b>Zadnji v njej spremeni ploščo:</b> most, sod ali ključ.</li><li>Od 2. kroga vrag vsakič postavi novo pravilo.</li><li>Polja: +3 in −3 cekini, ? vragova ponudba, ⚔ dvoboj, 🍺 naslednji met +3, ⌂ pult +3 vsakič mimo.</li></ul>`;
function modal(html) { $('modal').innerHTML = `<div class="card">${html}</div>`; $('modal').hidden = false; $('modal').scrollTop = 0; $('modal').querySelector('.btn')?.focus({ preventScroll: true }); }
function menu() {
  modal(`<div class="hero">${devilSVG('laugh')}</div><h1>Vražja gostilna</h1><p>Vrag je zaklenil vrata. Zberi največ ključev, preden zapre pipo.</p>
    <button class="btn main" data-a="play">Sedi za mizo<small>ti in trije gostje, približno 10 minut</small></button>${RULES_HTML}
    <p>Vaja, samo mini igra:</p><div class="row">${Object.entries(GAMES).map(([id, g]) => `<button class="btn" data-a="mini" data-id="${id}">${g.title}</button>`).join('')}</div>`);
}
$('modal').addEventListener('click', async e => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  sound.unlock();
  $('modal').hidden = true;
  if (b.dataset.a === 'play') play();
  if (b.dataset.a === 'menu') menu();
  if (b.dataset.a === 'mini') { await runMini(b.dataset.id, { names: NAMES }); menu(); }
});
$('bHelp').addEventListener('click', () => modal(`<h2>Pravila</h2>${RULES_HTML}<button class="btn main" data-a="close">Nazaj k mizi</button>`));
$('bSpeed').addEventListener('click', () => { fast = !fast; storage.save(KEY, fast); settings(); });
$('bSound').addEventListener('click', () => { sound.unlock(); sound.toggle(); settings(); });
settings();
s = createGame({ seed: 'meni', names: NAMES, rounds });
shown = structuredClone(s.players);
B.drawBoard(s); hud(); say(line('start'));
if (AUTO) play();
else if (GAMES[q.get('mini')]) runMini(q.get('mini'), { names: NAMES }).then(menu);
else menu();
