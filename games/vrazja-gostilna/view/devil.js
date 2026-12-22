/* VRAŽJA GOSTILNA — view/devil.js: narisan vrag (SVG z izrazi) in njegove zbadljivke. */
const MOUTH = {
  sly: '<path d="M44 84q18 10 36-6" fill="none" stroke="#2a0905" stroke-width="4" stroke-linecap="round"/>',
  laugh: '<path d="M40 78h42q-3 24-21 24T40 78z" fill="#2a0905"/><path d="M44 79h34l-4 6H48z" fill="#fff"/>',
  angry: '<path d="M44 92q17-14 34 0" fill="none" stroke="#2a0905" stroke-width="4" stroke-linecap="round"/>',
  shout: '<ellipse cx="61" cy="87" rx="14" ry="13" fill="#2a0905"/><path d="M52 95q9 6 18 0-9-8-18 0z" fill="#e2503c"/>',
};
export function devilSVG(mood = 'sly') {
  const up = mood === 'angry' ? 9 : mood === 'shout' ? -4 : 3;
  return `<svg viewBox="0 0 122 130" aria-hidden="true"><path d="M20 130q4-26 41-26t41 26z" fill="#2b1a33"/><path d="M48 107l13 15 13-15-13 5z" fill="#f2b632"/>
  <path d="M28 40Q8 30 12 4q12 18 30 22zM94 40q20-10 16-36-12 18-30 22z" fill="#f3e2bd" stroke="#2a0905" stroke-width="2"/>
  <path d="M22 60Q4 52 8 70q4 10 18 8zM100 60q18-8 14 10-4 10-18 8z" fill="#a82717"/>
  <path d="M61 18c28 0 40 20 38 46-2 28-20 48-38 48S25 92 23 64C21 38 33 18 61 18z" fill="#cf3a24"/><path d="M61 18l-9 17 9-4 9 4z" fill="#2a0905"/>
  <ellipse cx="45" cy="57" rx="9" ry="8" fill="#fff6d8"/><ellipse cx="77" cy="57" rx="9" ry="8" fill="#fff6d8"/><circle cx="47" cy="58" r="3.8" fill="#1c0502"/><circle cx="75" cy="58" r="3.8" fill="#1c0502"/>
  <path d="M31 ${50 - up}L55 ${46 + up}M91 ${50 - up}L67 ${46 + up}" stroke="#2a0905" stroke-width="5" stroke-linecap="round"/>
  <path d="M61 58q-9 14 0 14t5-4" fill="none" stroke="#8c1d10" stroke-width="3" stroke-linecap="round"/><path d="M60 75q-14-6-24 3-6 1-8-3 14-10 32-3zM62 75q14-6 24 3 6 1 8-3-14-10-32-3z" fill="#2a0905"/>
  ${MOUTH[mood] || MOUTH.sly}<path d="M53 106h16l-8 18z" fill="#2a0905"/></svg>`;
}
const LINES = {
  start: ['Dobrodošli! Vrata so zaklenjena. Pijača je na račun … vaš račun.'],
  roll: ['Vrzi, vrzi. Kocka je poštena. Skoraj.', 'No, bo kaj? Meni se nikamor ne mudi. Večnost imam.', 'Tvoja poteza. Jaz samo gledam in si zapisujem.'],
  plus: ['Trije cekini. Ne razvadi se.', 'Drobiž pod mizo! Čigav je bil, ne sprašuj.'],
  minus: ['Razbit kozarec. Trije cekini, prosim.', 'To gre na tvoj račun.'],
  pivo: ['Na zdravje! Naslednji met +3. Koraki bodo daljši, ne pa ravnejši.'],
  key: ['Ključ?! Prav. Ampak naslednjega skrijem bolje.', 'En ključ. Vrata imajo več ključavnic, kot misliš.', 'Pff. Ta je bil najbolj zarjavel.'],
  poor: ['Ključ si lahko ogledaš. Za nakup pa rabiš cekine.', 'Tako blizu, pa tako prazen mošnjiček!'],
  six: ['Šestica! Pet cekinov zame. Pravila so pravila.'],
  won: ['Prekleto. Dvakrat. To se ti ne bo ponovilo.', 'Začetniška sreča.'],
  lost: ['Hvala za prispevek!', 'Hiša vedno zmaga. Hiša sem jaz.'],
  loan: ['Podpiši tukaj. In tukaj. Drobnega tiska ne beri.'],
  no: ['Previdnost. Dolgočasno, ampak pametno.', 'Prav. Vprašam še enkrat, po naslednjem pivu.'],
  power: ['zato imaš pri meni posebno pravico: prestavi nekaj na plošči.'],
  done: ['Tako. Zdaj pa je bolj zabavno.', 'Kdor zadnji pride, plošče ureja!'],
  award: ['Red mora biti. Tudi v peklu.', 'Tega nisem hotel povedati prej.', 'Drobni tisk, zadnja stran.'],
  end: ['Pipa je zaprta. Obračun!'],
};
export const line = k => LINES[k][Math.floor(Math.random() * LINES[k].length)];
