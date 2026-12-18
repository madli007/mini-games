/* =====================================================================
   JAMAR — lastna paleta 32 barv (slog 16-bitnih DOS/Amiga iger). Vse grafike igre uporabljajo samo te barve.
   ===================================================================== */
export const P = {
  ink: '#1a1018', white: '#fff6e0', cream: '#f0d8a8', shade: '#3a2838',
  skin: '#f0a868', skinD: '#b8683c', skinL: '#ffd0a0',
  hair: '#5c3018', hairL: '#8c5024', wood: '#a86c34', woodL: '#d09c54', woodD: '#4a2818',
  orange: '#f07820', yellow: '#f8d038', gold: '#c88c18', red: '#d83830', redD: '#8c1c28',
  green: '#48a038', greenL: '#98d848', greenD: '#1c6434', greenK: '#103c30',
  sky: '#68b8e8', skyL: '#b8e4f0', blue: '#2c68b8', blueD: '#182c60', teal: '#38c8b0',
  purple: '#8850a8', purpleD: '#402858', pink: '#e880a8',
  stone: '#8c8c98', stoneL: '#c4c4c8', stoneD: '#50505c',
};
/** Senčni nizi: [temno, srednje, svetlo]. */
export const R = {
  skin: [P.skinD, P.skin, P.skinL], hair: [P.woodD, P.hair, P.hairL], wood: [P.hair, P.wood, P.woodL], fur: [P.skinD, P.orange, P.yellow],
  green: [P.greenD, P.green, P.greenL], stone: [P.stoneD, P.stone, P.stoneL], red: [P.redD, P.red, P.orange], blue: [P.blueD, P.blue, P.sky],
  purple: [P.purpleD, P.purple, P.pink], cream: [P.woodL, P.cream, P.white], gold: [P.gold, P.yellow, P.white], boar: [P.woodD, P.hairL, P.wood],
  teal: [P.blue, P.teal, P.skyL], dark: [P.ink, P.shade, P.stoneD], sky: [P.blue, P.sky, P.skyL],
};
