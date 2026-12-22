/* OPTIKOVA HIŠA — place.js: ključavnica place: dotakni se stvari, nato mesta; stvar na mestu se z izbrano zamenja, izbrana se ob drugem dotiku vrne na polico. */

/** things: skupine stvari (izhodišče spodaj na sredini), home in spots: seznama položajev [x, y, z] v parent; size: [š, v, g] prijema, spotSize za prazna mesta;
    flat: ploskev gledaš od zgoraj (okvir za tipkovnico leži). */
export function placer(K, id, spot, parent, { things, home, spots, size = [0.2, 0.22, 0.2], spotSize = size, flat = false, pick = 'Izberi stvar' }) {
  const { grab, ring } = K, live = () => !K.state.solved.includes(id), LIFT = 0.05, up = size[1] / 2;
  const list = things.map((g, i) => { parent.add(g); return { g, p: [...home[i]], to: home[i] }; });
  const frame = ring(parent, size[0] * 0.95, size[flat ? 2 : 1] * 0.95, [0, 0, 0]);
  if (flat) frame.rotation.x = -Math.PI / 2;
  let sel = -1, at = -1, value = things.map(() => -1);
  const goal = i => { const p = value[i] < 0 ? home[i] : spots[value[i]]; return i === sel ? [p[0], p[1] + LIFT, p[2] + 0.03] : p; };
  const aim = () => list.forEach((t, i) => { t.to = goal(i); });
  const put = s => { const i = sel; sel = -1; K.act({ t: 'set', id, i, value: s }); aim(); };
  function touch(i) {
    if (sel === i) { if (value[i] >= 0) put(-1); else sel = -1; } else if (sel >= 0 && value[i] >= 0) put(value[i]); else sel = i;
    aim(); K.poke();
  }
  list.forEach((t, i) => grab(spot, t.g, [0, up, 0], size, { when: live, up: (e, tap) => tap && touch(i) }));
  spots.forEach((p, s) => grab(spot, parent, [p[0], p[1] + up, p[2] - (flat ? 0 : 0.02)], spotSize, { when: () => live() && sel >= 0, up: (e, tap) => tap && put(s) }));
  const show = p => { if (flat) frame.position.set(p[0], p[1] + size[1], p[2]); else frame.position.set(p[0], p[1] + up, p[2] + size[2] / 2); frame.visible = true; };
  return K.locks[id] = {
    sync(v, now) { value = v; aim(); if (now) for (const t of list) t.p = [...t.to]; },
    first() { for (const t of list) t.g.position.set(...t.p); },
    step(dt, calm) {
      let ch = false;
      for (const t of list) {
        const d = t.to.map((x, k) => x - t.p[k]), far = Math.hypot(...d);
        if (far) { t.p = far < 0.002 || calm ? [...t.to] : t.p.map((x, k) => x + d[k] * Math.min(1, dt * 0.014)); t.g.position.set(...t.p); ch = true; }
      }
      return ch;
    },
    acts: () => (live() ? [{ read: sel < 0 ? pick : 'Izberi mesto' }] : []),
    /** Puščici izbirata stvar, po Enter pa mesto. */
    key(dx, dy, enter) {
      if (!live()) return false;
      const n = sel < 0 ? things.length : spots.length;
      if (enter) { if (at < 0) return false; if (sel < 0) { touch(at); at = 0; show(spots[0]); } else { put(at); at = -1; frame.visible = false; } return true; }
      if (!dx && !dy) return false;
      at = at < 0 ? 0 : (at + (dx || dy) + n) % n; show(sel < 0 ? goal(at) : spots[at]);
      return true;
    },
    blur() { sel = at = -1; frame.visible = false; aim(); },
    sound: ['take', () => ({})],
  };
}
