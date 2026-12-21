/* =====================================================================
   ARKANA — ui/vzkliki.js: vzkliki nasprotnika med dvobojem — oblaček s portretom in mrmranje (ali govor, sound.js).
   talker({ id, name, node?, pic?, seed? }) → { p: 1, say(dogodek), line(besedilo), close() } za DuelView (opts.talk).
   Izklop skupaj z emote: arkana:emotesOff (gumb 💬 v spletnem dvoboju, stikalo v oknu »Zvok«).
   ===================================================================== */
import * as S from '../../../shared/storage.js';
import * as SND from '../sound.js';
import { QUIPS, quipPicker } from '../bot/vzkliki.js';
import { sayBubble } from './campaign.js';

export const QUIET_KEY = 'arkana:emotesOff';
export const quipsOff = () => !!S.load(QUIET_KEY, false);

export function talker({ id, name = '', node = null, pic = null, seed = '' }) {
  const Q = quipPicker(id, String(seed).length), voice = QUIPS[id]?.voice || {};
  let el = null;
  const show = text => { el = sayBubble(node || { name }, text, 3200, pic); SND.speak(text, voice); };
  return {
    p: 1,
    say(ev) { if (quipsOff()) return; const t = Q.next(ev, Date.now()); if (t) show(t); },
    line(text) { if (text && !quipsOff() && Q.take(Date.now())) show(text); },
    close() { el?.remove(); SND.hush(); },
  };
}
