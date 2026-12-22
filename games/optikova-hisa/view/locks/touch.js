/* OPTIKOVA HIŠA — touch.js: ključavnica order kot stvari, razporejene po ploskvi: dotakneš se jih po vrsti, na vsaki dotaknjeni ostane topel odtis. */

/** things: [{ g: skupina, size: [š, v, g], print: [x, y, z] }] po vrsti vrednosti ključavnice; each stvar ima izhodišče spodaj na sredini. rows: vrste za puščice (seznami številk);
    tilt = nagib odtisa in okvirja proti kameri. */
export function touch(K, id, spot, parent, { things, rows, tilt = -0.8 }) {
  const { k: count } = K.room.puzzles.find(p => p.id === id).lock, { decal, group, grab, ring } = K, live = () => !K.state.solved.includes(id);
  const list = things.map(({ g, size, print = [0, size[1] * 0.6, size[2] / 2] }, i) => {
    const mark = group(g, print); mark.rotation.x = tilt;
    decal(mark, 0.19, 0.19, K.halo, { toplota: 0.5 }); decal(mark, 0.09, 0.12, K.print, { toplota: 0.86 }, [0, 0, 0.002]);
    grab(spot, g, [0, size[1] / 2, 0], size, { when: live, down() { K.act({ t: 'set', id, i }); } });
    return { g, mark, size, y: g.position.y, v: 0 };
  });
  const frame = ring(parent, 0.3, 0.3, [0, 0, 0]); frame.rotation.x = tilt;
  let at = [-1, 0], down = [];
  return K.locks[id] = {
    sync(v) { down = v; list.forEach((t, i) => { t.mark.visible = v.includes(i); }); },
    first() {},
    /** Dotaknjena stvar poskoči. */
    step(dt, calm) { let ch = false; list.forEach(t => { if (t.v > 0) { t.v = calm ? 0 : Math.max(0, t.v - dt / 260); t.g.position.y = t.y + 0.035 * Math.sin(t.v * Math.PI); ch = true; } }); return ch; },
    pressed(i) { list[i].v = 1; },
    acts: () => (live() ? [{ read: `${down.length}/${count}` }, ...(down.length ? [{ label: 'Pobriši', set: {} }] : [])] : []),
    key(dx, dy, enter) {
      if (!live()) return false;
      if (enter) { if (at[0] >= 0) K.act({ t: 'set', id, i: rows[at[0]][at[1]] }); return at[0] >= 0; }
      if (at[0] < 0) at = [0, 0]; else { const r = (at[0] + dy + rows.length) % rows.length, n = rows[r].length; at = [r, (Math.min(at[1], n - 1) + dx + n) % n]; }
      const t = list[rows[at[0]][at[1]]], p = t.g.position; frame.position.set(p.x, t.y + t.size[1] / 2, p.z + t.size[2] / 2); frame.visible = true;
      return true;
    },
    blur() { at = [-1, 0]; frame.visible = false; },
    sound: ['tick', () => ({ rate: 0.8 })],
  };
}
