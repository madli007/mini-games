/* =====================================================================
   MOTORIST — config.js: privzeti parametri fizike. Igra brez ?debug=1 vedno uporablja te vrednosti.
   Sprememba fizike = povečaj PHYS_VERSION (posnetki vnosov, časi in medalje prog niso več primerljivi)
   in znova poženi tools/motorist-tracks.mjs.
   ===================================================================== */
export const PLANCK_VERSION = '1.5.1';
export const PLANCK_URL = `https://cdn.jsdelivr.net/npm/planck@${PLANCK_VERSION}/dist/planck.min.mjs`;
export const PHYS_VERSION = 2;
export const MAX_STEPS = 8;          // največ korakov na sličico

export const REVERSE = { speed: 2.6, torque: 190, stop: 0.6 };   // vzvratno: m/s, Nm, pod to hitrostjo (m/s) se vklopi

/** Drsniki v ?debug=1: [privzeto, najmanj, največ, opis]. */
export const PARAMS = {
  gravity: [13, 6, 22, 'gravitacija (m/s²)'],
  engine: [330, 100, 900, 'moč motorja (Nm na kolesu)'],
  maxSpeed: [17, 6, 30, 'največja hitrost (m/s)'],
  brakeRear: [420, 50, 1200, 'zavora zadaj (Nm)'],
  brakeFront: [300, 50, 1200, 'zavora spredaj (Nm)'],
  springRear: [8, 2, 16, 'trdota vzmeti zadaj (Hz)'],
  springFront: [7.5, 2, 16, 'trdota vzmeti spredaj (Hz)'],
  dampRear: [0.75, 0.1, 1.5, 'dušenje zadaj'],
  dampFront: [0.8, 0.1, 1.5, 'dušenje spredaj'],
  grip: [1.35, 0.2, 2.5, 'trenje gum'],
  leanAir: [330, 50, 900, 'nagib v zraku (Nm)'],
  airSpin: [5.2, 1, 12, 'največje vrtenje v zraku (rad/s)'],
  leanGround: [400, 50, 1200, 'nagib na tleh (Nm)'],
  pitchDamp: [40, 0, 150, 'dušenje nagibanja na tleh'],
  leanLift: [0.5, 0, 1.2, 'nagib nazaj brez plina: kot dviga (rad)'],
  hop: [3.6, 0, 6, 'odriv voznika nazaj→naprej (m/s)'],
  riderMass: [36, 10, 120, 'masa voznika (kg)'],
  chassisMass: [62, 20, 150, 'masa motorja (kg)'],
  stepHz: [120, 60, 240, 'korakov na sekundo'],
};
export const defaults = () => Object.fromEntries(Object.entries(PARAMS).map(([k, v]) => [k, v[0]]));

/** Geometrija motorja (lokalne koordinate šasije, m) — isto uporablja view.js. */
export const BIKE = {
  wheelR: 0.34, rear: [-0.68, -0.32], front: [0.68, -0.32], wheelMass: 12, travel: 0.2,
  axisRear: [0.06, 1], axisFront: [-0.28, 1],
  chassis: [[-0.5, -0.16], [0.35, -0.2], [0.55, 0.15], [0.3, 0.32], [-0.6, 0.22]],
  hip: [-0.24, 0.4], peg: [-0.05, -0.1], bar: [0.42, 0.56],
  torso: 0.5, headY: 0.7, headR: 0.16,
  leanBase: -0.42, leanFwd: -0.95, leanBack: 0.38,   // kot trupa glede na šasijo
  upperArm: 0.32, foreArm: 0.32, thigh: 0.42, shin: 0.42,
};
