/* AI posnetki (ustvari: node tools/zvok.mjs obdelaj ladjice — ne urejaj ročno).
   id → { f: datoteka v tej mapi, v: hash vsebine za osvežitev predpomnilnika, s: trajanje, zanka: [loopStart, loopEnd] v s }.
   Brez vnosa (ali ob napaki nalaganja) igra predvaja svojo sintezo. */
export const POSNETKI = {
  'crate': { f: 'crate.ogg', v: 'dd8bd54c', s: 0.85 },
  'decoy': { f: 'decoy.ogg', v: 'caedbfb5', s: 0.6 },
  'dvoboj': { f: 'dvoboj.ogg', v: '7452c25f', s: 63.01, zanka: [0.05529, 62.96529] },
  'emp': { f: 'emp.ogg', v: '127f970a', s: 1 },
  'hit': { f: 'hit.ogg', v: '53db6882', s: 0.85 },
  'lose': { f: 'lose.ogg', v: '8da2e9dd', s: 2.8 },
  'meteor': { f: 'meteor.ogg', v: 'a85bfb15', s: 0.75 },
  'morje': { f: 'morje.ogg', v: '035b441c', s: 41.69, zanka: [0.0679, 41.6579] },
  'ping': { f: 'ping.ogg', v: '5352aab1', s: 1.7 },
  'repair': { f: 'repair.ogg', v: '8989cde1', s: 1 },
  'shield': { f: 'shield.ogg', v: 'bcdeedac', s: 0.58 },
  'shot': { f: 'shot.ogg', v: '7ceadfbc', s: 0.58 },
  'sink': { f: 'sink.ogg', v: 'a3a3419c', s: 2.4 },
  'splash': { f: 'splash.ogg', v: '29ffc153', s: 0.9 },
  'torpedo': { f: 'torpedo.ogg', v: 'de528fc4', s: 1.2 },
  'whistle': { f: 'whistle.ogg', v: '112d9a65', s: 0.45 },
  'win': { f: 'win.ogg', v: 'a3758d3c', s: 3.2 },
};
