// LANE WARS — predvajalnik.js: zaslon s posnetki in predvajanje na odru (pavza, ×1/×2/×4, premik po času, skok na novo dobo ali posebni napad, zamenjava strani), deljenje s povezavo ali kodo.
import { ui } from '../../shared/hub.js';
import { TPS, ERAS } from './balance.js';
import { MAPS } from './maps.js';
import { FACTIONS } from './factions.js';
import { missionOf } from './missions.js';
import { bralnik, dekodiraj, odpriKodo, povezava, izBesedila, NAJDALJSA_POVEZAVA } from './replay.js';
import { nameOf } from './moments.js';
import { clock } from './stats.js';
import { PAVZA, NAPREJ } from './znaki.js';

const HITROSTI = [1, 2, 4], PRED_SKOKOM = TPS;        // skok pristane sekundo pred dogodkom
const naslov = (p) => `${{ ai: 'Proti AI', dnevni: `Dnevni izziv ${p.dan}`, bitka: `Bitka ${missionOf(p.bitka)?.name}`, dvoboj: 'Dvoboj' }[p.vrsta]}`;
const izid = (p) => (p.w < 0 ? 'neodločeno' : `zmaga: ${ui.esc(p.imena[p.w])}`);

/** Deli posnetek: kopira povezavo, predolgo zamenja s kodo. */
export async function deli(koda) {
  const url = povezava(koda, location.href), dolga = url.length > NAJDALJSA_POVEZAVA, s = dolga ? koda : url;
  try { await navigator.clipboard.writeText(s); ui.toast(dolga ? 'Koda posnetka kopirana.' : 'Povezava do posnetka kopirana.', { icon: '📋' }); }
  catch { ui.modal({ title: dolga ? 'Koda posnetka' : 'Povezava do posnetka', html: `<textarea class="mg-input" rows="6" readonly style="width:100%">${ui.esc(s)}</textarea>`, actions: [{ label: 'V redu', kind: 'primary' }] }); }
}

/** o: { oder, card, zaslon(on), meni(), plosca: element z gumbi, posnetki(): shramba ali null, ogledan(), oprema(): moja oprema } */
export function createPredvajalnik(o) {
  const el = o.plosca; let tek = null;                 // tek = { p, skoki, b, st, stran, stoji, hitrost, acc, last, konec }

  // ---------- seznam ----------
  function seznam(napaka = '') {
    const l = o.posnetki()?.get() || [];
    const vrste = l.map((x, i) => {
      const { p } = dekodiraj(x.k), dan = new Date(x.at).toLocaleDateString('sl');
      return p ? `<li><div><b>${naslov(p)}</b><span>${ui.esc(p.imena[0])} : ${ui.esc(p.imena[1])}, ${izid(p)}</span><small>${p.vrsta === 'ai' || p.vrsta === 'dvoboj' ? MAPS[p.map].name + ' · ' : ''}${clock(p.cas)} · ${dan}</small></div><button data-r="glej:${i}">Glej</button><button data-r="deli:${i}">Deli</button></li>`
        : `<li><div><b>Starejši posnetek</b><small>${dan} · druga različica igre, ni ga več mogoče predvajati</small></div></li>`;
    }).join('');
    o.card.classList.remove('siroka'); o.card.innerHTML = `<div class="set posnetki"><h1 class="mg-title">Posnetki</h1><p>Zadnjih 10 partij na tej napravi.</p>${l.length ? `<ul>${vrste}</ul>` : '<p class="hint">Odigraj partijo in tu se pojavi njen posnetek.</p>'}
      <form id="rkoda"><label for="rkodaIn">Povezava ali koda</label><input id="rkodaIn" class="mg-input" autocomplete="off" spellcheck="false" maxlength="42000"><button>Predvajaj</button></form><p class="mg-error" role="alert">${ui.esc(napaka)}</p><button class="nazaj" data-r="meni">Meni</button></div>`;
    o.card.scrollTop = 0; o.zaslon('menu');
    o.card.querySelector('#rkoda').onsubmit = (e) => { e.preventDefault(); const k = izBesedila(o.card.querySelector('#rkodaIn').value); if (k) predvajaj(k); else seznam('Koda posnetka ni veljavna ali ni cela.'); };
  }
  o.card.addEventListener('click', (e) => {
    const r = e.target.closest('[data-r]')?.dataset.r; if (!r) return; const [k, i] = r.split(':'), x = i && o.posnetki()?.get()[+i];
    if (k === 'meni') { zapri(); o.meni(); } else if (k === 'seznam') { zapri(); seznam(); } else if (k === 'znova') { o.zaslon(false); naKorak(0); tek.stoji = false; narisi(); }
    else if (x && k === 'glej') predvajaj(x.k, true); else if (x && k === 'deli') deli(x.k);
  });

  // ---------- predvajanje ----------
  /** Zažene kodo; ob napaki pokaže seznam z razlago. */
  function predvajaj(koda, moj = false) {      // moj = posnetek s te naprave: na svoji strani imam svoj prapor in učinek
    zapri(); const r = odpriKodo(koda); if (r.napaka) return seznam(r.napaka);
    tek = { p: r.p, moj, skoki: r.skoki, b: bralnik(r.p), st: null, stran: r.p.stran, stoji: false, hitrost: 1, acc: 0, last: performance.now(), konec: 0 }; tek.st = tek.b.na(0);
    document.body.classList.add('lw-posnetek'); naOder(); gumbi();
  }
  function naOder() {
    const { p, stran } = tek, imena = p.imena.map((x, i) => (p.f[i] && x === '' ? FACTIONS[p.f[i]].name : x || `Stran ${i + 1}`));
    o.oder.odpri({ obrni: stran === 1, imena: stran ? [imena[1], imena[0]] : imena, oprema: tek.moj ? [0, 1].map((i) => (i === (stran === p.stran ? 0 : 1) ? o.oprema?.() : null)) : null, nasprotnik: '', ukaz() {}, tick, part: () => (tek ? Math.min(1, tek.acc * TPS / 1000) : 1), stoji: () => true, miruje: () => !tek || tek.stoji, prosiPavzo: pavza }, tek.st);
  }
  function tick() {
    if (!tek) return; const t = performance.now(), dt = Math.min(500, t - tek.last), k = tek; k.last = t;
    if (k.st.over) { if (k.konec && t > k.konec) { k.konec = 0; konec(); } return; }
    if (k.stoji) return;
    k.acc += dt * k.hitrost; let n = Math.floor(k.acc * TPS / 1000); k.acc -= n * 1000 / TPS;
    while (n-- > 0 && !k.st.over) { o.oder.pred(k.st); o.oder.po(k.st, k.b.korak(k.st), n < 5); }
    if (k.st.over) { k.acc = 0; k.konec = t + 2600; }
    narisi();
  }
  /** Premik na korak: odigra od začetka brez prikaza (nekaj ms). */
  function naKorak(cilj) { tek.st = tek.b.na(Math.max(0, Math.min(cilj, tek.p.cas - 1))); tek.acc = 0; tek.konec = 0; tek.last = performance.now(); o.oder.nalozi(tek.st); narisi(); }
  const pavza = () => { if (!tek) return; tek.stoji = !tek.stoji; narisi(); };
  const naslednji = () => tek.skoki.find((s) => s.t - PRED_SKOKOM > tek.st.t);
  function konec() {
    const { p } = tek; o.ogledan?.();
    o.card.classList.remove('siroka'); o.card.innerHTML = `<div class="set posnetki"><h1 class="mg-title">Konec posnetka</h1><p><b>${naslov(p)}.</b> ${ui.esc(p.imena[0])} : ${ui.esc(p.imena[1])}, ${izid(p)}. Čas ${clock(p.cas)}.</p><div class="gumbi"><button data-r="seznam">Posnetki</button><button data-r="meni">Meni</button><button class="go" data-r="znova">Še enkrat</button></div></div>`;
    o.zaslon('menu');
  }
  function gumbi() {
    el.innerHTML = `<input type="range" min="0" max="${tek.p.cas - 1}" value="0" aria-label="Čas posnetka"><div><button data-v="pavza"></button><button data-v="hitrost"></button><button data-v="skok"></button><button data-v="stran">Zamenjaj stran</button><button data-v="zapri">Zapri</button></div>`;
    el.firstChild.oninput = (e) => naKorak(+e.target.value); narisi();
  }
  function narisi() {
    if (!tek) return; const [r, d] = el.children, [pa, hi, sk] = d.children, s = naslednji(), nap = s ? `Naprej: ${s.e === 'evolve' ? ERAS[s.k].name.toLowerCase() : nameOf(s.k).toLowerCase()}` : 'Ni več dogodkov';
    if (+r.value !== tek.st.t) r.value = tek.st.t; r.setAttribute('aria-valuetext', clock(tek.st.t));
    if (pa._s !== tek.stoji) { pa._s = tek.stoji; pa.innerHTML = tek.stoji ? NAPREJ : PAVZA; pa.setAttribute('aria-label', tek.stoji ? 'Nadaljuj' : 'Pavza'); }
    if (hi.textContent !== '×' + tek.hitrost) { hi.textContent = '×' + tek.hitrost; hi.setAttribute('aria-label', `Hitrost ×${tek.hitrost}`); }
    if (sk.textContent !== nap) sk.textContent = nap; sk.disabled = !s;
  }
  el.addEventListener('click', (e) => {
    const v = e.target.closest('button')?.dataset.v; if (!v || !tek) return;
    if (v === 'pavza') pavza(); else if (v === 'hitrost') { tek.hitrost = HITROSTI[(HITROSTI.indexOf(tek.hitrost) + 1) % HITROSTI.length]; narisi(); }
    else if (v === 'skok') { const s = naslednji(); if (s) naKorak(s.t - PRED_SKOKOM); } else if (v === 'stran') { tek.stran = 1 - tek.stran; naOder(); narisi(); } else { zapri(); seznam(); }
  });
  function zapri() { if (location.hash.startsWith('#posnetek=')) history.replaceState(null, '', location.pathname + location.search); if (!tek) return; tek = null; document.body.classList.remove('lw-posnetek'); el.innerHTML = ''; o.oder.zapri(); }
  /** Povezava s kodo v delu za #; vrne, ali jo je našel. */
  function izNaslova() { const k = izBesedila(location.hash); if (!location.hash.startsWith('#posnetek=')) return false; if (k) predvajaj(k); else seznam('Koda posnetka ni veljavna ali ni cela.'); return true; }
  return { seznam, predvajaj, izNaslova, get tece() { return !!tek; } };
}
