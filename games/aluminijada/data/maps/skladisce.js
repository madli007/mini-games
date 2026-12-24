/* ALUMINIJADA — skladisce.js: prizorišče »Skladišče rondel« (Rondal, velikost L): sedem visokih stolpov iz tankih plasti; en krater odpre luknjo v spodnje nadstropje, spodkopan stolp pa ostane v zraku. */
const p = (m, x, y, w, h) => ({ k: 'prav', m, x, y, w, h }), PLAST = 78;
/** Stolp s sredino x na tleh y: spodaj dve nogi, više v vsakem nadstropju ena na izmenični strani; plast je 22 zemlje na 8 kovinskih rondel. */
const stolp = (x, y, w, n, prva = 0) => { const o = [], a = x - w / 2; for (let i = 0; i < n; i++) { const v = y - i * PLAST; for (const s of i ? [(i + prva) % 2] : [0, 1]) o.push(p(1, s ? a + w - 24 : a, v - 48, 24, 48)); o.push(p(1, a, v - PLAST, w, 22), p(2, a, v - PLAST + 22, w, 8)); } return o; };
export default {
  id: 'skladisce', ime: 'Skladišče rondel', vel: 'L', opis: 'Sedem stolpov na tankih nogah. Za 4–10 ekip.', posebnost: 'Stolpe je lahko spodkopati', W: 2400, H: 720, voda: 676, mine: 5, sodi: 6, ekipe: [4, 10],
  izgled: [0.8, 0.64, 1.02], tla: { barva: [0.8, 0.74, 0.92], trava: 0 }, prostor: 'skladisce', meje: { polno: [0.15, 0.5], jeklo: 0.15 },
  oblike: [
    { k: 'poli', m: 1, p: [[156, 760], [160, 620], [176, 566], [584, 566], [600, 600], [604, 760]] },
    { k: 'poli', m: 1, p: [[732, 760], [736, 600], [752, 548], [1130, 548], [1146, 600], [1150, 760]] },
    { k: 'poli', m: 1, p: [[1278, 760], [1282, 600], [1298, 548], [1650, 548], [1664, 600], [1668, 760]] },
    { k: 'poli', m: 1, p: [[1796, 760], [1800, 600], [1816, 566], [2210, 566], [2226, 620], [2230, 760]] },
    ...stolp(268, 566, 104, 4), ...stolp(516, 566, 96, 4, 1), ...stolp(830, 548, 110, 4, 1), ...stolp(1060, 548, 92, 4), ...stolp(1390, 548, 108, 4), ...stolp(1884, 566, 100, 4), ...stolp(2126, 566, 106, 4, 1),
    // palete rondel med stolpi
    p(2, 392, 540, 56, 26), p(2, 930, 520, 64, 28), p(2, 1530, 520, 66, 28), p(2, 1974, 540, 54, 26),
    // jeklene police regalov in mostički
    p(3, 376, 396, 90, 10), p(2, 620, 420, 100, 10), p(3, 1166, 380, 104, 10), p(3, 1560, 386, 116, 10), p(2, 1744, 270, 72, 10), p(2, 1934, 400, 84, 10), p(2, 930, 290, 72, 10),
  ],
  mesta: [[194, 566], [242, 488], [290, 410], [370, 566], [450, 396], [530, 488], [690, 420], [802, 392], [818, 236], [850, 470], [914, 548], [962, 290], [1042, 470], [1202, 380], [1314, 548], [1362, 470], [1410, 392], [1458, 548], [1586, 386], [1618, 548], [1906, 410], [1954, 566], [2050, 566], [2146, 332], [2146, 488], [2194, 566]],
};
