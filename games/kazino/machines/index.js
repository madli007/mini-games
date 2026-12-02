/* Seznam avtomatov v predsobi. Nov avtomat: uvozi ga in dodaj v MACHINES. */
import * as zlatorog from './zlatorog.js';

export const MACHINES = [
  { ...zlatorog.META, cfg: zlatorog.CONFIG },
];
export const machine = id => MACHINES.find(m => m.id === id) || null;
