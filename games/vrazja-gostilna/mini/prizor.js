/* VRAŽJA GOSTILNA — mini/prizor.js: skupen potek iger »najprej glej, nato odgovori« (»Naročilo!«, »Kdo je še notri?«): prizor, zamik zaradi TV-ja, rok za odgovor. */
import { SCENE_GAP, TV_PACE, sceneEnd } from '../engine/tempo.js';

/**
 * En krog. time = dolžina prizora, limit = rok za odgovor (ms), think(sedež) = kdaj se bot »odloči« (za kljukice).
 * scene(t) riše prizor ob času t (tudi po koncu, do odprtja gumbov), open(igram) odpre gumbe, answer(t, oddani) teče med odgovarjanjem,
 * value() → pritisnjena števila, ko je odgovor popoln, sicer null; partial() → kar je vneseno ob izteku. Rezultat je [ms od odprtja gumbov, …števila].
 */
export function sceneRound(ctx, i, { time, limit, think, scene, open, answer, value, partial }) {
  return ctx.round(i, async ({ loop }) => {
    const on = ctx.me >= 0 && ctx.playing, tv = ctx.screen !== 'oboje', pace = tv ? TV_PACE : 1;
    const end = sceneEnd(time, ctx.screen === 'krmilnik' ? ctx.delay() : 0, tv);
    // kdor stran odpre sredi kroga, prizor nadaljuje, kjer je; sicer bi TV zaporedje pokazal med odgovarjanjem
    const t0 = performance.now() - (i === ctx.from && ctx.late > 1000 ? ctx.late / ctx.speed : 0);
    let since = null, out = null;
    await loop(now => {
      const t = (now - t0) * ctx.speed;
      if (t < end) { scene(t / pace); return false; }
      if (since == null) { since = t; scene(time + SCENE_GAP); open(on); }
      const e = t - since, got = ctx.got();
      answer(e, ctx.players.map((_, j) => (j === ctx.me && on ? !!value() : ctx.human(j) ? got.includes(j) : e > think(j))));
      const v = on ? value() : null;
      if (v) out = [Math.round(Math.min(limit, e)), ...v];
      return !!out || e >= limit;
    });
    return on ? out || [limit, ...partial()] : null;
  });
}
