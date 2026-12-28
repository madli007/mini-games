/* =====================================================================
   HERODLE — »Prijatelji danes« za Skupine 👥 in Mega 🧩 (prompt 69): kdo je kaj našel, kdo prvi, najtežja skupina dneva.
   Samo po koncu lastne uganke. Online RPC herodle_groups_friends (pred koncem vrne not_finished),
   offline isti agregat (collection.groupsDayAgg) iz lokalnih profilov v tem brskalniku (?igralec=).
   Igralci, ki še igrajo, so brez podrobnosti (»igra …«).
   ===================================================================== */
import * as C from './collection.js';
import * as G from './groups.js';
import * as S from '../../shared/storage.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MAX_ROWS = 20;

/** Podatki dneva + profili igralcev; null, če jih ni (dan pred uvozom, ni povezave). */
export async function fetchGroupsDay({ hub, store, mode, date }) {
  const client = hub.mode === 'supabase' ? hub.backend?.client : null;
  let d, profiles;
  if (client) {
    if (date < G.onlineFrom(mode)) return null;
    const { data, error } = await client.rpc('herodle_groups_friends', { p_mode: mode, p_date: date });
    if (error) throw new Error(error.message);
    d = data;
    const ids = [...new Set([...d.rows.map(r => r.user_id), ...d.first.map(f => f.user_id).filter(Boolean)])];
    const { data: ps } = ids.length ? await client.from('profiles').select('id,nickname,avatar,equipped').in('id', ids) : { data: [] };
    profiles = new Map((ps || []).map(p => [p.id, p]));
  } else if (hub.offline) {
    d = C.groupsDayAgg(mode, store.localDayPlayers(mode, date).map(x => C.groupsRow(x.userId, x.game)));
    profiles = new Map(Object.entries(S.load('db:profiles', {}) || {}));
  } else return null;
  return { ...d, first: d.first.map(f => ({ ...f, name: f.user_id ? profiles.get(f.user_id)?.nickname || 'Igralec' : null })),
    rows: d.rows.map(r => ({ ...r, p: profiles.get(r.user_id) || { nickname: 'Igralec', avatar: null } })) };
}

const row = (r, ui, me) => `<li class="hd-gd__row${r.user_id === me ? ' me' : ''}">${ui.who(r.p, 'sm', { title: false })}
  ${r.playing ? '<span class="mg-muted">igra …</span>' : `<span class="hd-gd__sq" aria-label="Vrstni red najdenih skupin">${r.found.map(l => G.LEVELS[l]?.sq || '⬛').join('')}${r.solved ? '' : '❌'}</span>
  <span class="hd-gd__m">${r.solved ? `${r.wrong} ❤️‍🩹` : 'ni rešeno'}${r.hints ? ' ' + '💡'.repeat(r.hints) : ''}</span>`}</li>`;

/** Vrstica »Najtežja skupina dneva« (labels: ime skupine po stopnji). */
export function hardestHtml(d, labels) {
  const h = C.hardestGroup(d.rates);
  if (!h || !d.finished) return '';
  return `<p class="hd-gd__hard">🏔️ Najtežja skupina dneva: <b>${G.LEVELS[h.level].sq} ${esc(labels.get(h.level) || G.LEVELS[h.level].label)}</b> (${h.pct === 100 ? 'našli so jo vsi' : `našlo jo je ${h.pct} %`})</p>`;
}

/**
 * Izriši ploščo v element (nič, če ni podatkov) in preveri dosežka prvi-v-druzbi in pozorno-oko.
 * @param {HTMLElement|null} el
 * @param {{hub, ui, store, mode:string, date:string, today:string, unlock:(k:string)=>any, onData?:(d)=>void}} o
 */
export async function renderGroupsDay(el, o) {
  if (!el) return;
  const { hub, ui, store, mode, date, today, unlock, onData } = o;
  const game = store.loadGame(mode, date);
  el.hidden = true;
  let d = null;
  try { d = await fetchGroupsDay(o); } catch (e) { if (!/not_finished|no_puzzle/.test(e.message)) console.warn('[herodle] prijatelji Skupin', e); }
  if (!el.isConnected || !d?.players) return;
  const me = hub.userId;
  const labels = new Map((game.all || []).map(g => [g.level, g.label]));
  const rank = r => (r.playing ? 2 : r.solved ? 0 : 1);
  const rows = d.rows.slice().sort((a, b) => rank(a) - rank(b) || (a.wrong | 0) - (b.wrong | 0)).slice(0, MAX_ROWS);
  el.innerHTML = `<h3 class="hd-sub">👫 Prijatelji ${date === today ? 'danes' : 'ta dan'}</h3>
    <ul class="hd-gd__list">${rows.map(r => row(r, ui, me)).join('')}</ul>${hardestHtml(d, labels)}
    ${hub.offline ? '<p class="mg-small mg-muted">Offline: iz lokalnih profilov v tem brskalniku.</p>' : ''}`;
  el.hidden = false;
  onData?.(d);
  const mine = d.rows.find(r => r.user_id === me && !r.playing);
  if (!mine) return;
  try {
    if (d.finished >= 2 && d.first.find(f => f.level === 4)?.user_id === me) await unlock('prvi-v-druzbi');
    const h = C.hardestGroup(d.rates);
    if (d.finished >= 4 && h && h.pct < 25 && mine.found.includes(h.level)) await unlock('pozorno-oko');
  } catch (e) { console.warn('[herodle] dosežki Skupin', e); }
}
