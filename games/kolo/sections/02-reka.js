/* KAMNITO KOLO — odsek 2: Reka želv (želve se potapljajo, hlodi s tokom; hitrost = dolžina skoka). */
import { build } from '../track.js';

export default build({ id: 'reka', n: 2, name: 'Reka želv', theme: 'reka' }, `
  kamen 160 potok 180 "HITROST_=_DOLŽINA_SKOKA 60 zelva 180 deblo 160 potok 180 zelve-3 180 sadez 160
  hlodi 180 veja 160 zelva-kamen 180 zelve-3 180 potok 160 kamen 160 hlodi 180 zelve-5 180 deblo 160
  zelva 180 hlodi 160 kamen 180 zelve-3 160 veja 160 potok 160 zelva-kamen
`);
