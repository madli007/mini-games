/* =====================================================================
   HERODLE — prijava sporne skupine 🚩 (prompt 69): obrazec po koncu uganke, samo online.
   RPC herodle_group_report preveri, da je uganka končana, skupina res v njej in meje; prijave bere le tools/herodle-reports.mjs.
   ===================================================================== */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const REASONS = { lik: 'Lik ne sodi zraven', 'se-en': 'Še en lik bi ustrezal', ime: 'Napačno ime skupine', drugo: 'Drugo' };
export const NOTE_MAX = 200;

/**
 * @param {{ctx:object, mode:string, date:string, group:{level:number,label:string,ids:string[]}, all:object[], done:()=>void}} o
 */
export async function openReport({ ctx, mode, date, group, all, done }) {
  const { ui, byId, daily } = ctx;
  const v = { reason: 'lik', hero: '', note: '' };
  const own = new Set(group.ids);
  const opt = id => `<option value="${esc(id)}">${esc(byId.get(id)?.name || id)}</option>`;
  const ok = await ui.modal({
    title: '🚩 Prijavi skupino',
    html: `<div class="mg-stack hd-rep"><p><b>${esc(group.label)}</b></p>
      <label><span class="mg-label">Kaj je narobe?</span><select class="mg-input" id="repReason">${Object.entries(REASONS).map(([k, t]) => `<option value="${k}">${esc(t)}</option>`).join('')}</select></label>
      <label><span class="mg-label">Lik (neobvezno)</span><select class="mg-input" id="repHero"><option value="">—</option>
        <optgroup label="V tej skupini">${group.ids.map(opt).join('')}</optgroup><optgroup label="Drugi na mreži">${all.flatMap(g => g.ids).filter(i => !own.has(i)).map(opt).join('')}</optgroup></select></label>
      <label><span class="mg-label">Opomba (neobvezno)</span><textarea class="mg-input" id="repNote" rows="3" maxlength="${NOTE_MAX}"></textarea></label></div>`,
    actions: [{ label: 'Prekliči', value: false }, { label: 'Pošlji prijavo', value: true, kind: 'primary' }],
    onOpen: box => {
      for (const [sel, k] of [['#repReason', 'reason'], ['#repHero', 'hero'], ['#repNote', 'note']]) box.querySelector(sel).addEventListener('input', e => { v[k] = e.target.value; });
    },
  });
  if (!ok) return;
  try {
    await daily.groupReport({ mode, date, level: group.level, hero: v.hero || null, reason: v.reason, note: v.note.trim().slice(0, NOTE_MAX) });
    ui.toast('Hvala! Prijavo bomo pregledali.', { icon: '🚩' });
    done();
  } catch (e) {
    ui.toast(e.message || 'Prijave ni bilo mogoče poslati.', { icon: '⚠️' });
    if (e.code === 'already_reported') done();
  }
}
