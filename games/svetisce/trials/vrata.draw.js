/* Izris: Vrata mask. */
import { C } from '../../../shared/retro/palette.js';
import { rect, sprite } from '../../../shared/retro/gfx.js';
import { FLOOR, PLATE_W, DOOR_X, OPEN_T, ceilAt, showing } from './vrata.js';
import { MASK, SYMBOL_ROWS, SYMBOL_COLORS } from '../sprites.js';
import { drawText } from '../../../shared/retro/font.js';

const MASK_MAP = { k: C.black, m: C.yellow, d: C.orange, y: C.black };
const MASK_LIT = { k: C.black, m: C.yellow, d: C.orange, y: C.white };

export function symbol(ctx, i, x, y, scale = 1, c = SYMBOL_COLORS[i]) {
  const spr = sprite('sym' + i + ':' + c, SYMBOL_ROWS[i], { '#': c });
  ctx.drawImage(spr, Math.round(x), Math.round(y), 7 * scale, 7 * scale);
}

export function draw(ctx, s, f, o) {
  const P = s.plan, t = s.t;
  // notranjost: kamnita stena
  rect(ctx, C.dgrey, 0, 16, 320, FLOOR - 16);
  for (let y = 20; y < FLOOR; y += 10) for (let x = ((y / 10 | 0) % 2) * 14; x < 320; x += 28) rect(ctx, C.grey, x, y, 26, 8);
  // vrata in maska nad njimi
  const open = Math.min(1, s.open / OPEN_T);
  rect(ctx, C.black, DOOR_X, FLOOR - 44, 30, 44);
  rect(ctx, C.brown, DOOR_X + 2, FLOOR - 42 - Math.round(open * 40), 26, 42);
  for (let y = FLOOR - 40 - Math.round(open * 40); y < FLOOR - Math.round(open * 40); y += 6) rect(ctx, C.orange, DOOR_X + 2, y, 26, 1);
  rect(ctx, C.lgrey, DOOR_X - 4, FLOOR - 48, 38, 4);
  const sh = showing(s);
  ctx.drawImage(sprite(sh >= 0 ? 'mask-lit' : 'mask-gold', MASK, sh >= 0 ? MASK_LIT : MASK_MAP), DOOR_X - 1, FLOOR - 82, 32, 32);
  // tablica z zaporedjem
  rect(ctx, C.black, DOOR_X - 2, FLOOR - 112, 34, 26);
  rect(ctx, C.brown, DOOR_X - 1, FLOOR - 111, 32, 24);
  if (sh >= 0) symbol(ctx, P.plates[sh].sym, DOOR_X + 1, FLOOR - 110, 3);
  else if (sh === -2 && s.k < P.seq.length) drawText(ctx, '?', DOOR_X + 12, FLOOR - 103, C.yellow, { shadow: C.black });
  else if (s.k >= P.seq.length) drawText(ctx, '*', DOOR_X + 12, FLOOR - 103, C.lgreen);
  // napredek (pike)
  for (let i = 0; i < P.seq.length; i++) rect(ctx, i < s.k ? C.lgreen : C.black, DOOR_X + 15 - P.seq.length * 2 + i * 4, FLOOR - 50 + 0, 3, 2);
  // plošče s simboli (simbol na steni nad ploščo)
  for (let i = 0; i < P.plates.length; i++) {
    const p = P.plates[i];
    const lit = s.on === i && t >= P.showEnd;
    rect(ctx, C.black, p.x - 6, FLOOR - 34, 13, 13);
    rect(ctx, C.brown, p.x - 5, FLOOR - 33, 11, 11);
    symbol(ctx, p.sym, p.x - 3, FLOOR - 31, 1);
    rect(ctx, lit ? C.yellow : C.orange, p.x - PLATE_W, FLOOR - 1, PLATE_W * 2 + 1, 2);
  }
  // tla
  rect(ctx, C.grey, 0, FLOOR + 1, 320, 200 - FLOOR);
  rect(ctx, C.lgrey, 0, FLOOR + 1, 320, 1);
  o.drawHero();
  // puščica iz leve stene
  if (s.status === 'fail' && s.reason === 'puscica') {
    const ax = Math.min(s.hero.x - 6, (o.deadT || 0) * 10 - 10), ay = s.hero.y - 14;
    rect(ctx, C.orange, ax - 12, ay, 12, 1); rect(ctx, C.lgrey, ax, ay - 1, 3, 3); rect(ctx, C.red, ax - 14, ay - 1, 3, 3);
  }
  // strop, ki se spušča
  const cy = Math.round(ceilAt(s));
  rect(ctx, C.dgrey, 0, 16, 320, cy - 16);
  rect(ctx, C.grey, 0, cy - 6, 320, 4);
  for (let x = 2; x < 320; x += 8) { rect(ctx, C.lgrey, x, cy - 2, 3, 2); rect(ctx, C.lgrey, x + 1, cy, 1, 1); }
}
