// LANE WARS — moments.js: trenutki, ki morajo izstopati (nova doba, posebni napad, elita, ogrožena baza, zaostritev, konec): pasica, utrip roba in zvoki dogodkov.
import { UNITS, TOWERS, SPECIALS, ERAS } from './balance.js';
import { laneName } from './maps.js';
import { pressure } from './sim.js';
import { STYLE } from './fx.js';
import { FACTIONS } from './factions.js';

export const nameOf = (k) => (UNITS[k] || TOWERS[k] || SPECIALS[k]).name;
const SPECIAL_SOUND = { creda: 'creda', olje: 'olje', salva: 'salva', topnistvo: 'topnistvo', zarek: 'orbita' };
const SPECIAL_HINT = { creda: 'drvi po stezi', olje: 'žge pred bazo', salva: 'trije udarci na čelo', topnistvo: 'dim ustavi strelce', zarek: 'drsi po stezi' };

const REASON = { predaja: ['nasprotnik se je predal', 'partija je predana'], prezivi: ['baza je zdržala'], ubij: ['šef je premagan', 'šef je zdržal'], karavana: ['karavana je na cilju', 'karavana je padla'], 'pod-casom': [, 'čas je potekel'] };

/** el: { banner, field, feed }; vrstni red pomembnosti odloča, ali pasica zamenja prejšnjo. */
export function createMoments({ banner, field, feed }, audio) {
  let press = 0, low = [false, false], until = 0, rank = 0, timer = 0, imena = null;      // imena = [stran 0, stran 1], kadar gleda nekdo tretji: takrat brez besed »ti« in »njegov«
  const who = new Map();

  function show(title, sub, side, weight = 1, ms = 1900) {
    const now = performance.now();
    if (now < until && weight < rank) return;
    until = now + ms; rank = weight;
    banner.className = side === 1 ? 'theirs' : side === 0 ? 'mine' : 'both'; banner.textContent = '';
    const b = document.createElement('b'), s = document.createElement('span'); b.textContent = title; s.textContent = sub; banner.append(b, s);
    void banner.offsetWidth; banner.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => banner.classList.remove('on'), ms);
  }
  function note(e) {
    const why = e.charge ? 'zalet' : e.strong ? '×1,5' : '', d = document.createElement('div'); d.className = e.side ? 'theirs' : 'mine';
    d.append(`${imena ? imena[e.side] + ':' : e.side ? 'njegov' : 'tvoj'} ${nameOf(e.u).toLowerCase()} ✖ ${nameOf(e.by).toLowerCase()} `); if (why) { const b = document.createElement('b'); b.textContent = why; d.append(b); }
    feed.append(d); while (feed.children.length > 3) feed.firstChild.remove();
  }

  function tell(side, text, strong) { const d = document.createElement('div'), b = document.createElement('b'); d.className = side ? 'theirs' : 'mine'; b.textContent = strong; d.append(text + ' ', b); feed.append(d); while (feed.children.length > 3) feed.firstChild.remove(); }

  return {
    react(evs, st) {
      const n = st.lanes.length, onLane = (l) => (n > 1 ? `, ${laneName(n, l)} steza` : ''), panOf = (side, x, lane, len = st.lanes[lane].len) => ((side ? len - x : x) / len - 0.5) * 1.3;
      st.sides.forEach((s, i) => { for (const u of s.units) who.set(i + ':' + u.id, u); });
      for (const e of evs) {
        const u = who.get(e.side + ':' + e.id), pan = u ? panOf(e.side, u.x, u.lane) : 0, era = u ? UNITS[u.u].era : 0;
        if (e.e === 'attack' && u) audio.play(STYLE[u.u] || 'udarec', pan, era);
        else if (e.e === 'shot') audio.play(STYLE[st.sides[e.side].towers[e.slot]?.k] || 'kamen', e.side ? 0.6 : -0.6);
        else if (e.e === 'hit') { if (e.charge || e.strong) audio.play('mocno', pan); }
        else if (e.e === 'boom') audio.play('boom', panOf(e.side, e.x, e.lane));
        else if (e.e === 'base') audio.play('baza', e.side ? 0.6 : -0.6);
        else if (e.e === 'death') { audio.play('padec', pan); note(e); who.delete(e.side + ':' + e.id); }
        else if (e.as && e.e === 'spawn') { const d = st.sides[e.side].posebne[e.as]; audio.play('elita', e.side ? 0.5 : -0.5, UNITS[e.u].era); show(d.name, (e.as === 'sef' ? 'premagaj ga, preden podre bazo' : 'varuj ga na poti do cilja') + onLane(e.lane), e.side, 5, 2600); }
        else if (e.e === 'val') { audio.play('zaostritev'); show('Prihaja val', `${nameOf(e.u)} ×${e.n}${onLane(e.lane)}`, e.side, 3); }
        else if (e.e === 'spawn' && !e.val && UNITS[e.u].elite) { audio.play('elita', e.side ? 0.5 : -0.5, UNITS[e.u].era); show(nameOf(e.u), imena ? `elita: ${imena[e.side]}${onLane(e.lane)}` : e.side ? (st.sides[1].faction ? FACTIONS[st.sides[1].faction].name + ' pošiljajo elito' : 'nasprotnik je poslal elito') + onLane(e.lane) : 'tvoja elita je na stezi', e.side, 2); }
        else if (e.e === 'tower' && !e.side) audio.play('stolp');
        else if (e.e === 'smith' || e.e === 'mine') { if (!e.side) audio.play('stolp'); tell(e.side, imena ? `${imena[e.side]}: ${e.e === 'mine' ? 'rudnik' : 'kovačnica, ' + e.cls}` : `${e.side ? 'njegov' : 'tvoj'}${e.e === 'mine' ? ' rudnik' : 'a kovačnica: ' + e.cls}`, `stopnja ${e.n}`); }
        else if (e.e === 'flag') { audio.play(e.side ? 'ne' : 'nakup'); if (imena) tell(1 - e.side, `${imena[e.side]}:`, 'zastava'); else tell(1 - e.side, e.side ? 'nasprotnik je prevzel' : 'prevzel si', 'zastavo'); }
        else if (e.e === 'sell' && !e.side) audio.play('prodaja');
        else if (e.e === 'evolve') { audio.play('doba', 0, e.era); show(ERAS[e.era].name, imena ? `nova doba: ${imena[e.side]}` : e.side ? 'nasprotnik je v novi dobi' : 'nove enote in stolpa, trdnejša baza', e.side, 4, 2400); }
        else if (e.e === 'special') { audio.play(SPECIAL_SOUND[e.k]); show(nameOf(e.k) + '!', (imena ? imena[e.side] + ': ' : e.side ? 'nasprotnik: ' : '') + SPECIAL_HINT[e.k] + onLane(e.lane), e.side, 3); }
        else if (e.e === 'over' && imena) { audio.play('zrusi'); const w = e.winner; show(w < 0 ? 'Neodločeno' : `Zmaga: ${imena[w]}`, st.reason === 'predaja' ? `predaja: ${imena[1 - w]}` : st.reason === 'cas' ? 'čas je potekel' : `padla je baza: ${imena[1 - w]}`, w, 9, 2600); }
        else if (e.e === 'over') { audio.play('zrusi'); show(e.winner === 0 ? 'Zmaga!' : e.winner === 1 ? 'Poraz' : 'Neodločeno', REASON[st.reason]?.[e.winner] || st.reason === 'cas' ? REASON[st.reason]?.[e.winner] || 'čas je potekel' : e.winner === 0 ? 'nasprotnikova baza je padla' : 'tvoja baza je padla', e.winner === 0 ? 0 : 1, 9, 2600); }
      }
      st.sides.forEach((s, i) => { const on = s.base * 4 < s.maxBase; if (on && !low[i] && !st.over) { audio.play('alarm'); show(imena ? `Baza se maje: ${imena[i]}` : i ? 'Njegova baza se maje' : 'Baza v nevarnosti!', 'manj kot četrtina', i ? 0 : 1, 5); } low[i] = on; });
      const p = pressure(st.t); if (p && !press) { audio.play('zaostritev'); show('Zaostritev', 'stolpi slabijo, baze padajo hitreje', -1, 4, 2600); } press = p;
      field.classList.toggle('danger', low[0]); field.classList.toggle('press', p > 0);
      if (who.size > 300) who.clear();
    },
    finale(winner) { audio.play(winner === 0 ? 'zmaga' : 'poraz'); },
    /** Imeni strani za gledalca (null = igralec na strani 0). */
    gledalec(l) { imena = l; },
    reset() { press = 0; low = [false, false]; until = 0; who.clear(); feed.textContent = ''; banner.classList.remove('on'); field.classList.remove('danger', 'press'); },
  };
}
