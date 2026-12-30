/* VRAŽJA GOSTILNA — view/info.js: okna in kartice ob igri: razlaga ob prvem obisku, zvok (učinki in glasba) ter moja statistika z dosežki. */
import { ui } from '../../../shared/hub.js';
import * as storage from '../../../shared/storage.js';
import { gameAch } from '../../../shared/achievements.js';
import { KEY_PRICE } from '../engine/game.js';
import { GAMES } from '../mini/frame.js';
import { bestMini } from '../rewards.js';
import { devilHTML } from './devil.js';
import * as music from './music.js';
import * as sound from './sound.js';

/* ------------------------------------------------------------ prvi obisk */
const SEEN = 'vrazja-gostilna:uvod';
export const STEPS = [
  ['sly', 'Vrata so zaklenjena', 'Ven gre samo, kdor ima ob koncu večera <b>največ ključev</b>. Ostali pomivajo posodo.'],
  ['laugh', 'Kocka in ključ', `Vrzi kocko in hodi po plošči. Ključ 🗝 kupiš, ko prideš do njega ali greš mimo. Stane <b>${KEY_PRICE} cekinov</b>, nato se preseli drugam.`],
  ['shout', 'Mini igra', 'Po vsakem krogu je kratka mini igra. Boljši dobijo več cekinov, <b>zadnji pa spremeni ploščo</b>: prestavi most, zapre pot ali premakne ključ.'],
  ['angry', 'Vrag goljufa', 'Od 2. kroga vsakič postavi novo pravilo, na poljih <b>?</b> pa ponuja stave. Vedno ga lahko zavrneš. Pravila so ves čas pod gumbom <b>?</b> zgoraj.'],
];
let open = false;
/** Največ štirje koraki; signal ga zapre (začela se je partija). force = na željo. */
export async function intro({ force = false } = {}) {
  if (open || (!force && storage.load(SEEN, false) === true)) return;
  open = true;
  try {
    for (const [i, [mood, title, text]] of STEPS.entries()) {
      const last = i === STEPS.length - 1;
      const v = await ui.modal({ title, html: `<div class="vg-intro"><div class="hero">${devilHTML(mood)}</div><p>${text}</p><small>${i + 1} / ${STEPS.length}</small></div>`, actions: [...(last ? [] : [{ label: 'Preskoči', value: null }]), { label: last ? 'Začnimo' : 'Naprej', value: true, kind: 'primary' }] });
      if (!v) break;
    }
  } finally { open = false; storage.save(SEEN, true); }
}
/** Partija se začenja: uvod ne sme ostati čez mizo. */
export function closeIntro() { if (open) document.querySelector('.vg-intro')?.closest('.mg-modal')?.querySelector('[data-value="null"], .mg-btn')?.click(); }

/* ------------------------------------------------------------ zvok */
const TUNE = 'vrazja-gostilna:glasba', tune = { on: true, vol: 0.5, ...storage.load(TUNE, {}) };
music.set({ enabled: tune.on, vol: tune.vol });
/** pad = telefon ob TV-ju: glasbo in skupne zvoke igra TV. done() po vsaki spremembi. */
export function soundPanel({ pad, done = () => {} }) {
  const row = (id, label, on, vol) => `<div class="vg-snd"><label class="mg-check"><input type="checkbox" data-snd="${id}" ${on ? 'checked' : ''}> <span>${label}</span></label><input type="range" min="0" max="100" value="${Math.round(vol * 100)}" data-vol="${id}" aria-label="Glasnost: ${label}"></div>`;
  const effects = pad ? `<div class="vg-snd"><label for="vgPad">Zvok na tem telefonu</label><select class="mg-select" id="vgPad" data-snd="pad">${[['svoj', 'samo moji odzivi'], ['vse', 'vse'], ['nic', 'nič']].map(([v, t]) => `<option value="${v}" ${sound.padMode() === v ? 'selected' : ''}>${t}</option>`).join('')}</select><input type="range" min="0" max="100" value="${Math.round(sound.volume() * 100)}" data-vol="fx" aria-label="Glasnost učinkov"></div>` : row('fx', 'Učinki', sound.isOn(), sound.volume());
  const box = document.createElement('div');
  box.innerHTML = effects + (pad ? '<p class="mg-muted mg-small">Glasbo igra TV.</p>' : `${row('tune', 'Glasba', tune.on, tune.vol)}<p class="mg-muted mg-small">Glasba igra na TV-ju in v solo igri. Žamor gostilne spada k učinkom.</p>`);
  box.addEventListener('input', e => {
    const { snd, vol } = e.target.dataset;
    sound.unlock();
    if (snd === 'pad') sound.setPad(e.target.value);
    if (snd === 'fx') sound.setOn(e.target.checked);
    if (snd === 'tune') tune.on = e.target.checked;
    if (vol === 'fx') sound.setVolume(e.target.value / 100);
    if (vol === 'tune') tune.vol = e.target.value / 100;
    storage.save(TUNE, tune); music.set({ enabled: tune.on, vol: tune.vol });
    done();
  });
  box.addEventListener('change', e => { if (e.target.dataset.vol === 'fx') sound.own.play('cin', 0.6); });
  return ui.modal({ title: 'Zvok', content: box, actions: [{ label: 'V redu', value: true, kind: 'primary' }] });
}

/* ------------------------------------------------------------ statistika */
/** stats = rewards.stats(), have = Set odklenjenih dosežkov. */
export function statsCard(stats, have) {
  const all = gameAch('vrazja-gostilna', { hidden: true }), top = bestMini(stats), cell = (v, t) => `<div><b>${v}</b><small>${t}</small></div>`;
  return `<div class="mg-card mg-stack"><h2 class="mg-title">Moji večeri</h2>
    <div class="vg-stats">${cell(stats.partije || 0, 'partije')}${cell(stats.zmage || 0, 'zmage')}${cell(stats.kljuci || 0, 'ključi')}${cell(top ? GAMES[top.id].title : '—', top ? `najboljša mini igra (${top.n}×)` : 'najboljša mini igra')}</div>
    <details><summary>Dosežki: ${all.filter(a => have.has(a.key)).length} od ${all.length}</summary><ul class="vg-ach">${all.map(a => { const on = have.has(a.key), secret = a.hidden && !on; return `<li class="${on ? 'on' : ''}"><span>${secret ? '❔' : a.icon}</span><div><b>${secret ? 'Skrit dosežek' : a.title}${on ? ' ✔' : ''}</b><small>${secret ? 'Odkrij ga med igro.' : a.desc}</small></div></li>`; }).join('')}</ul></details></div>`;
}
