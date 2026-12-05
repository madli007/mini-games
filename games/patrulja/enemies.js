/* =====================================================================
   LETALSKA PATRULJA — sovražniki Škrlatne armade (lastna imena, podatki).
   hp = zadetkov, r = polmer hitboxa, v = hitrost po poti (px/sličico), fire = vzorec strela,
   every = [min, max] sličic med streli (pred faktorjem težavnosti), air = v zraku (trk z igralcem).
   ===================================================================== */
export const ENEMIES = {
  osa:        { name: 'Osa',        hp: 1,  r: 5,  v: 1.5,  fire: 'down',  every: [70, 150], air: true,  size: 12, desc: 'majhen lovec v formacijah, redko strelja' },
  srsen:      { name: 'Sršen',      hp: 1,  r: 5,  v: 1.1,  fire: 'aim',   every: [45, 80],  air: true,  size: 12, desc: 'zavije proti tebi in strelja usmerjeno' },
  galeb:      { name: 'Galeb',      hp: 2,  r: 6,  v: 1.9,  fire: 'once',  every: [1, 1],     air: true,  size: 14, desc: 'hidroplan, pride od zadaj in te prehiti' },
  cmrlj:      { name: 'Čmrlj',      hp: 6,  r: 9,  v: 0.55, fire: 'fan',   every: [65, 100], air: true,  size: 20, desc: 'srednji bombnik, strelja pahljačo' },
  kragulj:    { name: 'Kragulj',    hp: 20, r: 15, v: 0.5,  fire: 'turret', every: [36, 60],  air: true,  size: 40, desc: 'velik bombnik (mini šef), dva stolpa s strelci' },
  topovnjaca: { name: 'Topovnjača', hp: 4,  r: 7,  v: 0,    fire: 'aim',   every: [70, 110], air: false, size: 16, desc: 'ladja na morju, strelja navzgor' },
};
export const TYPES = Object.keys(ENEMIES);
export const TYPE_ID = Object.fromEntries(TYPES.map((t, i) => [t, i]));
