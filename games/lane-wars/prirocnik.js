// LANE WARS — prirocnik.js: priročnik z zavihki (enote po dobah, stolpi in posebni napadi, ljudstva, pravila) in razlage lastnosti; vse številke in imena bere iz balance.js, factions.js in maps.js.
import { RULES, UNITS, TOWERS, SPECIALS, ERAS, BEATS, BEATEN_BY, TPS } from './balance.js';
import { FACTIONS, FACTION_IDS } from './factions.js';
import { MAPS } from './maps.js';
import { sign, icon } from './sprites.js';
import { KOVANEC, KRONA, POSEBNI, znakLjudstva } from './znaki.js';
import { clock } from './stats.js';

const st = (n) => n.toLocaleString('sl', { maximumFractionDigits: 1 }), s = (koraki) => st(koraki / TPS), delez = (n) => st(100 * n / RULES.length);
const KOGA = { pehota: 'pehoto', strelec: 'strelca', oklep: 'oklep' };

/** Razlaga vsake lastnosti (TRAITS) v enem stavku; v = njena številka pri enoti. */
export const LASTNOSTI = {
  zalet: () => '<b>Zalet:</b> po dolgem teku je prvi udarec dvojen.', scit: (v) => `<b>Ščit:</b> prestreže ${v} % strelov na enote ob sebi.`, eksplozija: () => `<b>Eksplozija:</b> ${RULES.splash} % škode zadene tudi sosede tarče.`,
  kritje: (v) => `<b>Kritje:</b> ko stoji, dobi ${v} % manj škode od strelcev.`, polje: (v) => `<b>Polje:</b> ščit ${v} HP se obnovi po ${s(RULES.fieldWait)} s brez zadetka.`, ostro: () => '<b>Ostro oko:</b> najprej meri na strelce.',
  odboj: (v) => `<b>Odboj:</b> napadalcu od blizu vrne ${v} % škode.`, popravilo: (v) => `<b>Popravilo:</b> soborcema ob sebi vsako sekundo vrne ${v} HP.`, mreza: (v) => `<b>Mreža:</b> zadeti je ${s(v)} s počasnejši, pri hoji in udarcih.`,
  prebod: (v) => `<b>Prebod:</b> strel zadene še naslednjega v koloni (${v} % škode).`, plen: (v) => `<b>Plen:</b> njen uboj prinese še ${v} % cene nasprotnikove enote.`, bes: (v) => `<b>Bes:</b> pod polovico HP udari ${v} % močneje.`,
};
/** Opis posebnega napada po vrsti (kind). */
const NAPADI = {
  val: (d) => `Zdrvi čez vso stezo in vsako enoto zadene enkrat. Škoda ${d.dmg}.`,
  cona: (d) => `${s(d.ticks)} s žge ${delez(d.reach)} % steze pred tvojo bazo. Škoda ${d.dmg} vsake ${s(d.every)} s.`,
  salva: (d) => `Udarcev na čelo nasprotnikove kolone: ${d.ticks / d.every}. Škoda vsakega ${d.dmg}, tudi okoli tarče.`,
  dim: (d) => `${s(d.ticks)} s obstreljuje območje, strelci v dimu ne streljajo. Škoda ${d.dmg} vsake ${s(d.every)} s.`,
  zarek: (d) => `Počasi drsi po stezi in žge vse pod sabo. Škoda ${d.dmg} vsake ${s(d.every)} s.`,
};

export const ZAVIHKI = { enote: 'Enote', stolpi: 'Stolpi', ljudstva: 'Ljudstva', pravila: 'Pravila' };
const slika = (vrsta, id) => `<img data-ikona="${vrsta}:${id}" alt="">`;
const lastnosti = (d) => Object.entries(d.traits || {}).map(([k, v]) => `<p class="last">${LASTNOSTI[k](v)}</p>`).join('');
const podatki = (l) => `<dl>${l.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
function enota(u) {
  const d = UNITS[u], F = d.faction && FACTIONS[d.faction];
  return `<article data-enota="${u}" class="c-${d.cls}"><span class="port">${slika('unit', u)}</span><div><h3>${sign(d.cls)} ${d.name}${d.elite ? ` ${KRONA}` : ''}</h3><p>${F ? `${znakLjudstva(d.faction)} ${F.name}, namesto: ${UNITS[d.for].name.toLowerCase()}` : `${d.cls}${d.elite ? ', elita' : ''}`}</p>
    ${podatki([['cena', KOVANEC + d.cost], ['HP', d.hp], ['udarec', `${d.dmg} na ${s(d.cd)} s`], ['doseg', d.range > RULES.contact + 50 ? `${delez(d.range)} % steze` : 'od blizu'], ['čez stezo', `${st(RULES.length / d.speed / TPS)} s`], ['izdelava', `${s(d.build)} s`]])}${lastnosti(d)}</div></article>`;
}
const izbiraDobe = (doba) => `<div class="dobe" role="group" aria-label="Doba">${ERAS.map((e, i) => `<button data-pr-doba="${i}" aria-pressed="${i === doba}">${e.name.replace(/ (doba|vek)$/, '').replace('Doba smodnika', 'Smodnik')}</button>`).join('')}</div>`;
/** Enote dobe: najprej skupne štiri, nato enote ljudstev. */
export const enoteDobe = (doba) => [...ERAS[doba].units, ...Object.keys(UNITS).filter((u) => UNITS[u].faction && UNITS[u].era === doba)];

const VSEBINA = {
  enote: (doba) => `${izbiraDobe(doba)}<p>${Object.keys(BEATS).map((c) => `${sign(c)} ${c} premaga ${KOGA[BEATS[c]]}`).join(' · ')} (škoda ×${st(RULES.classMul / 100)})</p><div class="seznam">${enoteDobe(doba).map(enota).join('')}</div>`,
  stolpi: () => ERAS.map((e, i) => { const n = SPECIALS[e.special]; return `<section><h2>${e.name}</h2><div class="seznam">${e.towers.map((k) => { const d = TOWERS[k]; return `<article data-stolp="${k}"><span class="port">${slika('tower', k)}</span><div><h3>${d.name}</h3><p>${d.area ? 'počasen, zadene območje' : 'hiter, ena tarča'}</p>${podatki([['cena', KOVANEC + d.cost], ['škoda', `${d.dmg} na ${s(d.cd)} s`], ['doseg', `${delez(d.range)} % steze`]])}</div></article>`; }).join('')}
    <article data-napad="${e.special}"><span class="port znak">${POSEBNI[e.special]}</span><div><h3>${n.name}</h3><p>posebni napad, brezplačen</p><p class="last">${NAPADI[n.kind](n)}</p></div></article></div></section>`; }).join(''),
  ljudstva: () => FACTION_IDS.map((id) => { const F = FACTIONS[id]; return `<section class="ljudstvo" data-ljudstvo-pr="${id}" style="--l:${F.color}"><h2>${znakLjudstva(id)}${F.name}</h2><p>${F.desc}</p><ul>${F.plus.map((x) => `<li class="plus">${x}</li>`).join('')}<li class="minus">${F.minus}</li></ul><div class="seznam">${F.own.map((u) => { const d = UNITS[u]; return `<article class="c-${d.cls}"><span class="port">${slika('unit', u)}</span><div><h3>${sign(d.cls)} ${d.name}</h3><p>${ERAS[d.era].name}, namesto: ${UNITS[d.for].name.toLowerCase()}</p>${lastnosti(d)}</div></article>`; }).join('')}</div></section>`; }).join(''),
  pravila: () => {
    const R = RULES, vrste = [
      ['Boj', `Enote hodijo in se bijejo same. ${Object.keys(BEATS).map((c) => `${sign(c)} ${c} premaga ${KOGA[BEATS[c]]}, pazi pa se: ${BEATEN_BY[c]}`).join('. ')}. Prednost razreda pomeni škodo ×${st(R.classMul / 100)}, vsaka doba prednosti še +${R.eraBonus} %. Na stezah imaš lahko ${R.cap} enot, v vrsti ${R.queue}.`],
      ['Zlato', `Začneš s ${R.startGold}. Dohodek na sekundo po dobah: ${R.income.join(', ')}. Uboj prinese ${R.killGold} % cene nasprotnikove enote.`],
      ['Nova doba', `Izkušnje prinašajo uboji, škoda bazi, čas in tudi izgubljene enote. Za naslednjo dobo jih potrebuješ ${ERAS.filter((e) => e.next).map((e) => e.next).join(', ')}. Baza (${R.baseHp} HP) dobi ob prehodih +${R.evolveHp.join(', +')} HP. Stare enote in stolpi ostanejo.`],
      ['Stolpi', `Streljajo sami, podreti jih ni mogoče. Prvo mesto je odprto, drugi dve staneta ${R.slotCost.slice(1).join(' in ')} zlata. Prodaja vrne ${R.sell} % cene.`],
      ['Posebni napad', `Brezplačen, napolni se v ${s(R.specialCd)} s. Vsaka doba ima svojega.`],
      ['Kovačnica', `Vsaka stopnja da razredu +${R.smithGain} % HP in škode, tudi enotam na stezi in v poznejših dobah. Cene stopenj: ${R.smithCost.join(', ')}.`],
      ['Rudnik', `Vsaka stopnja prinese +${R.mineGain} zlata na sekundo do ${clock(R.mineUntil)}. Cene stopenj: ${R.mineCost.join(', ')}.`],
      ['Zaostritev', `Od ${clock(R.pressureAt)} naprej se vsakih ${s(R.pressureEvery)} s škoda stolpov zmanjša za ${R.pressureTower} %, škoda enot bazam pa zraste za ${R.pressureBase} %. Ob ${clock(R.end)} odloči večji delež zdravja baze.`],
      ['Zemljevidi', Object.values(MAPS).map((m) => `<b>${m.name}:</b> ${m.desc}`).join('<br>')],
      ['Zastava', `Prevzame jo enota, ki pride do nje, ko v bližini ni nasprotnika. Do ${clock(R.pressureAt)} prinaša +${Math.max(...Object.values(MAPS).map((m) => m.flag?.gain || 0))} zlata na sekundo.`],
    ];
    return `<div class="pravila">${vrste.map(([a, b]) => `<section><h2>${a}</h2><p>${b}</p></section>`).join('')}</div>`;
  },
};
/** HTML enega zavihka; doba velja samo za enote. */
export const vsebina = (zavihek, doba = 0) => VSEBINA[zavihek](doba).replace(/ %/g, '\u00a0%');

/** Odpre priročnik v oknu čez igro; doba = začetna doba, pripravi(enote, stolpi) naloži njihove naslikane ikone. */
export function odpriPrirocnik(ui, { doba = 0, pripravi = () => {} } = {}) {
  const el = document.createElement('div'); el.className = 'prirocnik lw'; let zavihek = 'enote', ura = 0;
  const slike = () => { for (const i of el.querySelectorAll('[data-ikona]')) { const src = icon(...i.dataset.ikona.split(':')); if (i.src !== src) i.src = src; } };
  const narisi = () => {
    el.innerHTML = `<div class="zavihki" role="tablist">${Object.entries(ZAVIHKI).map(([k, n]) => `<button role="tab" data-pr="${k}" aria-selected="${k === zavihek}">${n}</button>`).join('')}</div><div class="pr-vsebina" role="tabpanel">${vsebina(zavihek, doba)}</div>`;
    pripravi(zavihek === 'enote' ? enoteDobe(doba) : zavihek === 'ljudstva' ? FACTION_IDS.flatMap((id) => FACTIONS[id].own) : [], zavihek === 'stolpi' ? Object.keys(TOWERS) : []); slike();
  };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const k = b.dataset.pr, d = b.dataset.prDoba;
    if (k) zavihek = k; else if (d) doba = +d; else return;
    narisi(); el.closest('.mg-modal').scrollTop = 0; el.querySelector(k ? `[data-pr="${k}"]` : `[data-pr-doba="${d}"]`).focus({ preventScroll: true });
  });
  narisi(); ura = setInterval(slike, 300);
  return ui.modal({ title: 'Priročnik', content: el, wide: true, actions: [{ label: 'Zapri', value: true, kind: 'primary' }] }).finally(() => clearInterval(ura));
}
