/* =====================================================================
   MOTORIST — editor/drive.js: preizkusna vožnja v plasti nad urejevalnikom (isti physics.js, view.js, input.js in sound.js).
   ===================================================================== */
import * as S from '../../../shared/storage.js';
import { detectQuality } from '../../krogla/render.js';
import { MAX_STEPS } from '../config.js';
import { loadPlanck, createRun, step, withReverse, reset, telemetry } from '../physics.js';
import { packInput, unpackInput } from '../track.js';
import * as R from '../rules.js';
import { BikeRecorder } from '../ghost.js';
import { View } from '../view.js';
import { Input } from '../input.js';
import { Sound } from '../sound.js';

const $ = s => document.querySelector(s);
const TOUCH = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1;
let view = null, input = null, run = null, st = null;
const sound = new Sound();
export const isOpen = () => !!st;
export const state = () => ({ st, run, view });

/** @param {*} track @param {{from?:number, onFinish?:Function, onClose?:Function}} o from: indeks kontrolne točke (−1 = start) */
export async function open(track, { from = -1, onFinish = null, onClose = null } = {}) {
  const planck = await loadPlanck();
  $('#drive').classList.remove('mg-hidden');
  const set = S.load('motorist:settings', {});
  if (!input) {
    input = new Input({ buttons: [...document.querySelectorAll('#drive [data-in]')], onAction: a => {
      if (!st || a === 'pause') { if (st) close(); return; }
      if (a === 'restart') start();
      if (a === 'reset' && !run.finished && !st.waiting) { reset(run); drain(); }
    } });
    $('#dBack').onclick = close; $('#dAgain').onclick = () => start();
    $('#dReset').onclick = () => { if (st && !run.finished) { reset(run); drain(); } };
    addEventListener('resize', () => st && view?.resize());
  }
  if (from >= 0) track = { ...track, start: track.checkpoints[from], checkpoints: track.checkpoints.slice(from + 1) };
  try { view ||= new View($('#cv3'), { quality: set.quality && set.quality !== 'auto' ? set.quality : detectQuality(), shake: set.shake !== false }); }
  catch (e) { $('#drive').classList.add('mg-hidden'); throw e; }
  view.load(track); view.resize();
  sound.on = set.sound !== false; sound.setMusic(set.music !== false); sound.unlock(); sound.playMusic(track);
  $('#drive').classList.toggle('mo-touchon', TOUCH);
  st = { track, from, planck, onFinish, onClose, raf: 0 };
  input.on = true;
  start();
  st.raf = requestAnimationFrame(frame);
}
function start() {
  run = createRun(st.track, null, st.planck);
  Object.assign(st, { rec: new BikeRecorder(), acc: 0, last: 0, waiting: true });
  view.cam.init = false; input.clear();
  $('#dMsg').classList.add('mg-hidden');
}
export function close() {
  if (!st) return;
  cancelAnimationFrame(st.raf);
  const cb = st.onClose;
  st = null; input.on = false; input.clear(); sound.quiet(); sound.playMusic(null);
  $('#drive').classList.add('mg-hidden');
  cb?.();
}
function drain() {
  for (const e of run.events) { view.event(e, run); sound.event(e, null); }
  run.events.length = 0;
}
function frame(ts) {
  if (!st) return;
  st.raf = requestAnimationFrame(frame);
  const dt = st.last ? Math.max(0, Math.min(0.1, (ts - st.last) / 1000)) : 0;
  st.last = ts;
  const inp = input.read();
  if (!st) return;                                        // igralni plošček je zaprl vožnjo
  if (inp.throttle || inp.brake || inp.lean) st.waiting = false;
  const was = run.finished;
  if (!st.waiting) {
    st.acc += dt;
    let n = 0;
    while (st.acc >= run.dt && n++ < MAX_STEPS) {
      if (!run.finished) st.rec.sample(run);
      step(run, run.finished ? { throttle: 0, brake: 1, lean: 0 } : unpackInput(packInput(withReverse(run, inp))));
      st.acc -= run.dt;
    }
    if (st.acc >= run.dt) st.acc = 0;
  }
  drain();
  const m = telemetry(run);
  if (run.finished) sound.engine(0, 0, 0); else sound.engine(m.rpm, (inp.throttle || run.rev) && !run.crashed, m.scrape);
  view.render(run, st.waiting || run.finished ? 0 : st.acc, dt, { riding: !st.waiting });
  const t = run.finished ? run.finishTime : run.t;
  $('#dTime').textContent = R.fmt(t * 1000);
  $('#dInfo').textContent = `Napake ${run.faults} · ${run.cp + 1}/${st.track.checkpoints.length}`;
  if (run.finished && !was) {
    st.rec.sample({ ...run, t: run.t + 1 });
    const ms = Math.round(run.finishTime * 1000);
    const text = st.onFinish?.({ ms, faults: run.faults, data: st.rec.data(), full: st.from < 0 }) || '';
    const el = $('#dMsg'); el.textContent = `Cilj! ${R.fmt(ms)} · napake ${run.faults}. ${text}`; el.classList.remove('mg-hidden');
  }
}
