/* =====================================================================
   MINI GAMES — role.js: vloga zavihka (prompt 104), brez odvisnosti (uporaben tudi v Node testih).
     'gost'    — ?gost=1 ali »Igraj kot gost«: lokalni adapter, nič v bazi, ni igralec v sobi
     'naprava' — ?tv=1 ali »📺 Ta naprava je samo zaslon«: skupni zaslon, nikoli sedež, brez točk
   Vloga velja za zavihek (sessionStorage), URL parameter ima prednost. Igre jo berejo prek hub.guest /
   hub.device; ta modul potrebujejo le moduli brez huba (npr. besedila »… deluje samo s povezavo in profilom«).
   ===================================================================== */

export const ROLE_KEY = 'mg:tab-role';

function param(name) {
  try { return new URLSearchParams(globalThis.location?.search || '').get(name); } catch { return null; }
}

/** Vloga iz URL-ja ali iz zavihka: 'gost' | 'naprava' | null. */
export function readRole() {
  if (param('tv') === '1') return 'naprava';
  if (param('gost') === '1') return 'gost';
  try { const r = globalThis.sessionStorage?.getItem(ROLE_KEY); return r === 'gost' || r === 'naprava' ? r : null; } catch { return null; }
}

/** Zapomni (ali pozabi) vlogo zavihka. */
export function writeRole(r) {
  try { if (r) globalThis.sessionStorage?.setItem(ROLE_KEY, r); else globalThis.sessionStorage?.removeItem(ROLE_KEY); } catch { /* ignore */ }
}

/** Vloga tega zavihka ob nalaganju strani. */
export const ROLE = typeof location !== 'undefined' ? readRole() : null;
if (ROLE) writeRole(ROLE);

/** Dodatek k »… deluje samo s povezavo«: gost potrebuje tudi profil. */
export const onlineSuffix = () => (ROLE === 'gost' ? ' in profilom' : '');

/** »Zbirka deluje samo s povezavo.« → pri gostu »… s povezavo in profilom.« */
export const withProfileNote = text => (ROLE === 'gost' ? String(text).replace(/samo s povezavo/, 'samo s povezavo in profilom') : text);
