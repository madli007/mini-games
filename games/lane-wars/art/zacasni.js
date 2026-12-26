// LANE WARS — art/zacasni.js: začasna slika z deli, narisana s kodo iz podatkov v liki.js; za stran za ogled, kadar prave slike (še) ni.
export function zacasniList(L) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024;
  const c = cv.getContext('2d'); c.lineWidth = 8; c.strokeStyle = '#15171d'; c.lineJoin = 'round';
  const barve = { telo: '#ff00ff', nogaA: '#ecc39b', nogaB: '#b98c66', roka: '#ecc39b', roka2: '#b98c66' };
  for (const [ime, a] of Object.entries(L.deli)) {
    const [x, y, w, h] = a.izrez; c.fillStyle = barve[ime] || '#a07050'; c.beginPath();
    if (a.koleno) { const s = a.sklep[0]; c.roundRect(s - 38, y + 8, 76, a.tla - y - 8, 38); c.roundRect(s - 38, a.glezenj, x + w - s + 30, a.tla - a.glezenj, 20); }
    else c.roundRect(x + 8, y + 8, w - 16, h - 16, Math.min(w, h) * 0.3);
    c.fill(); c.stroke(); c.fillStyle = '#15171d'; c.beginPath(); c.arc(a.sklep[0], a.sklep[1], 12, 0, 7); c.fill();
  }
  return cv;
}
