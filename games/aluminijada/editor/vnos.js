/* ALUMINIJADA — editor/vnos.js: kazalec na platnu — en prst ali levi gumb riše, dva prsta premikata in povečata, desni ali srednji gumb premika, kolesce povečava. */

/** c = platno, p = Platno, on = { zacni(x, y, e), vleci(x, y, e), koncaj(x, y, e), preklici(), lebdi(x, y) | lebdi(null) }; zacni vrne 'pogled', če prosti poteg premika pogled. */
export function createVnos(c, p, on) {
  const prsti = new Map(); let nacin = null, id = null, prej = null;
  const kje = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const dva = () => { const [a, b] = [...prsti.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])) }; };
  c.style.touchAction = 'none';
  c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('pointerdown', e => {
    e.preventDefault(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); try { c.setPointerCapture(e.pointerId); } catch { /* navidezen dotik */ }
    const m = kje(e); prsti.set(e.pointerId, m);
    if (prsti.size === 2) { if (nacin === 'risi') on.preklici(); nacin = 'dva'; prej = dva(); return; }
    if (prsti.size > 2) return;
    id = e.pointerId; if (e.pointerType === 'mouse' && e.button) { nacin = 'pogled'; prej = m; return; }
    nacin = on.zacni(...p.svet(...m), e) === 'pogled' ? 'pogled' : 'risi'; prej = m;
  });
  c.addEventListener('pointermove', e => {
    const m = kje(e); if (!prsti.has(e.pointerId)) { if (e.pointerType === 'mouse') on.lebdi(...p.svet(...m)); return; }
    prsti.set(e.pointerId, m);
    if (nacin === 'dva' && prsti.size >= 2) { const n = dva(); p.premakni(n.x - prej.x, n.y - prej.y); p.povecaj(n.d / prej.d, n.x, n.y); prej = n; return; }
    if (e.pointerId !== id) return;
    if (nacin === 'pogled') { p.premakni(m[0] - prej[0], m[1] - prej[1]); prej = m; return; }
    // vmesne točke hitre poteze, da čopič ne reže ovinkov
    if (nacin === 'risi') { const vse = e.getCoalescedEvents?.() || []; for (const q of vse.length > 1 ? vse : [e]) on.vleci(...p.svet(...kje(q)), e); }
  });
  const spusti = preklic => e => {
    if (!prsti.has(e.pointerId)) return; const m = prsti.get(e.pointerId); prsti.delete(e.pointerId);
    if (nacin === 'risi' && e.pointerId === id) { if (preklic) on.preklici(); else on.koncaj(...p.svet(...m), e); }
    // po dveh prstih preostali prst ne začne risati
    if (!prsti.size || e.pointerId === id) nacin = null; if (e.pointerType !== 'mouse') on.lebdi(null);
  };
  c.addEventListener('pointerup', spusti(false)); c.addEventListener('pointercancel', spusti(true));
  c.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !prsti.size) on.lebdi(null); });
  c.addEventListener('wheel', e => { e.preventDefault(); const f = e.deltaMode ? 30 : 1; p.povecaj(Math.exp(-Math.max(-120, Math.min(120, e.deltaY * f)) * 0.0022), ...kje(e)); }, { passive: false });
  return { get rise() { return nacin === 'risi'; } };
}
