// LANE WARS — pogled.js: zrcaljen pogled za igralca na strani 1 (čista logika): zamenja strani v stanju in dogodkih, da vsi moduli prikaza ostanejo pri »stran 0 sem jaz«.
// Položaj enote je razdalja od lastne baze, zato x in stez ni treba spreminjati. Simulacija vedno dobi izvirnik; pogled je plitva kopija in velja do naslednjega koraka.
const winner = (w) => (w === 0 || w === 1 ? 1 - w : w);

/** Stanje, kot ga vidi stran 1. */
export function pogled(st) {
  return { ...st, sides: [st.sides[1], st.sides[0]], winner: winner(st.winner), fx: st.fx.map((f) => ({ ...f, side: 1 - f.side })),
    ...(st.flag && { flag: { ...st.flag, owner: winner(st.flag.owner) } }), ...(st.waves && { waves: st.waves.map((w) => ({ ...w, side: 1 - w.side })) }) };
}
/** Dogodki koraka, kot jih vidi stran 1. */
export const pogledDogodkov = (evs) => evs.map((e) => ({ ...e, ...('side' in e && { side: 1 - e.side }), ...('winner' in e && { winner: winner(e.winner) }) }));
