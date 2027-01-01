// Testi: enoten začetni zaslon (shared/meni.js) — en glavni gumb, načini z istimi imeni v istem vrstnem redu, varen izpis.
import { NACINI, igrajHtml, naciniHtml, uredi } from '../shared/meni.js';

export function meniTests(test, { eq, ok }) {
  test('meni: načini imajo stalen vrstni red in skupna imena, prazne vrednosti izpadejo', () => {
    const s = uredi([{ nacin: 'trening', id: 'a' }, null, { nacin: 'prijatelji', id: 'b' }, { nacin: 'dnevni', id: 'c' }]);
    eq(s.map(x => x.ime).join('|'), 'Dnevni izziv|S prijatelji|Trening');
    eq(new Set(Object.values(NACINI).map(n => n.ime)).size, Object.keys(NACINI).length);
  });
  test('meni: neznan način je napaka, besedila igre so ubežana', () => {
    let napaka = false; try { uredi([{ nacin: 'vadba', id: 'x' }]); } catch { napaka = true; }
    ok(napaka, 'neznan način');
    const h = igrajHtml({ opis: '<i>x' }) + naciniHtml([{ nacin: 'dnevni', id: 'd', stanje: '<b>1' }]);
    ok(!h.includes('<i>x') && !h.includes('<b>1'), 'ubežano');
  });
}
