/* =====================================================================
   ARKANA — ui/sound-settings.js: okno »Zvok« (izklop, drsnika Glasba in Zvoki, vzkliki, govor), dostopno v meniju in med dvobojem.
   Vse velja takoj in samo za to napravo (sound.js: arkana:mute, arkana:zvok; vzkliki: arkana:emotesOff).
   ===================================================================== */
import * as S from '../../../shared/storage.js';
import * as SND from '../sound.js';
import { QUIET_KEY, quipsOff } from './vzkliki.js';

export const soundIcon = () => (SND.isSilent() ? '🔇' : '🔊');
/** Napis gumba v meniju. */
export function soundLabel() {
  if (SND.isMuted()) return '🔇 Zvok: izklopljen';
  const p = SND.prefs();
  return SND.isSilent() ? '🔇 Zvok: tiho' : !p.music ? '🔊 Zvok: brez glasbe' : !p.sfx ? '🔊 Zvok: samo glasba' : '🔊 Zvok: vklopljen';
}

/** onChange se pokliče ob vsaki spremembi; quiet = { get(), toggle() } za spletni dvoboj (stanje emote vodi soba). */
export async function soundDialog(ui, { onChange = null, quiet = null } = {}) {
  const p = SND.prefs(), off = quiet ? quiet.get() : quipsOff(), voice = SND.slVoice();
  const speechText = v => (v ? 'Vzklike prebere slovenski glas te naprave.' : 'Ta naprava nima slovenskega glasu. Android: Nastavitve → poišči »Pretvorba besedila v govor« → dodaj slovenščino, nato znova odpri igro.');
  const slider = (k, name, text) => `<label class="ak-vol"><span><b>${name}</b><output data-out="${k}">${p[k]} %</output></span><input type="range" min="0" max="100" step="5" value="${p[k]}" data-vol="${k}" aria-label="${name}"><small>${text}</small></label>`;
  const check = (k, on, name, text, dis = false) => `<label class="ak-volcheck"><input type="checkbox" data-chk="${k}"${on ? ' checked' : ''}${dis ? ' disabled' : ''}><span><b>${name}</b><small>${text}</small></span></label>`;
  const btn = () => (SND.isMuted() ? '🔇 Zvok je izklopljen — vklopi' : '🔊 Zvok je vklopljen — izklopi');
  await ui.modal({
    title: 'Zvok',
    html: `<div class="ak-fxset ak-sndset"><p class="mg-small mg-muted">Nastavitev velja samo za to napravo.</p>
      <button type="button" class="mg-btn mg-btn--ghost" data-mutebtn aria-pressed="${SND.isMuted()}">${btn()}</button>
      <div data-vols>${slider('music', 'Glasba', 'Podlaga po elementu mize. 0 = brez glasbe.')}${slider('sfx', 'Zvoki', 'Karte, napadi, vzkliki in obvestila.')}</div>
      ${check('quips', !off, 'Vzkliki in sporočila nasprotnika', 'Oblački z besedilom med dvobojem.')}
      ${check('speech', !!voice && p.speech, 'Bot govori na glas', speechText(voice), !voice)}</div>`,
    actions: [{ label: 'Zapri', value: null }],
    onOpen: box => {
      const mute = box.querySelector('[data-mutebtn]'), vols = box.querySelector('[data-vols]');
      const dim = () => vols.classList.toggle('is-off', SND.isMuted());
      dim();
      mute.onclick = () => { SND.setMuted(!SND.isMuted()); mute.textContent = btn(); mute.setAttribute('aria-pressed', String(SND.isMuted())); dim(); SND.play('click'); onChange?.(); };
      box.querySelectorAll('[data-vol]').forEach(r => {
        const k = r.dataset.vol;
        r.oninput = () => {
          SND.unlock();
          if (SND.isMuted()) { SND.setMuted(false); mute.textContent = btn(); mute.setAttribute('aria-pressed', 'false'); dim(); }
          SND.setPref(k, +r.value);
          box.querySelector(`[data-out="${k}"]`).textContent = `${r.value} %`;
          onChange?.();
        };
        if (k === 'sfx') r.onchange = () => SND.play('spell');   // slišen primer
      });
      // telefon naloži seznam glasov z zamikom: možnost se odklene, ko se slovenski glas pojavi
      const sp = box.querySelector('[data-chk="speech"]'), synth = globalThis.speechSynthesis;
      if (!voice && synth?.addEventListener) {
        const late = () => {
          if (box.isConnected && !SND.slVoice()) return;
          synth.removeEventListener('voiceschanged', late);
          if (!box.isConnected) return;
          sp.disabled = false; sp.checked = SND.prefs().speech;
          sp.parentElement.querySelector('small').textContent = speechText(true);
        };
        synth.addEventListener('voiceschanged', late);
      }
      box.querySelectorAll('[data-chk]').forEach(c => { c.onchange = () => {
        if (c.dataset.chk === 'speech') { SND.setPref('speech', c.checked); if (c.checked) SND.speak('Dober dan!'); }
        else if (quiet) { if (quiet.get() === c.checked) quiet.toggle(); } else S.save(QUIET_KEY, !c.checked);
        onChange?.();
      }; });
    },
  });
}
