// Enkratna selitev anonimne seje. Supabase Realtime prenaša samo šifrirana sporočila.
// Ime kanala je izpeljano ločeno od ključa. Koda ostane samo v odprtih oknih.
const pisava = new TextEncoder();
const besedilo = new TextDecoder();
const nakljucno = n => crypto.getRandomValues(new Uint8Array(n));
const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');

export function novaKoda() {
  return hex(nakljucno(16)).toUpperCase().match(/.{4}/g).join('-');
}

export async function prenos({ backend, koda, oddaja, obvesti, signal }) {
  const niz = koda.replace(/[\s-]/g, '').toUpperCase();
  if (!/^[A-F0-9]{32}$/.test(niz)) throw new Error('Preveri kodo. Vsebuje 8 skupin po 4 znake.');
  const { client, userId } = backend;
  const auth = client.auth;
  const kljuc = await crypto.subtle.importKey('raw', new Uint8Array(niz.match(/../g).map(s => parseInt(s, 16))),
    'AES-GCM', false, ['encrypt', 'decrypt']);
  const naslov = hex(new Uint8Array(await crypto.subtle.digest('SHA-256', pisava.encode('mini-games/prenos/1/' + niz))));
  const konec = Date.now() + 300000;
  const potrdilo = oddaja ? hex(nakljucno(16)) : null;
  // Ključ za prevzem ostane v tem oknu tudi, če kdo vidi potrditveno številko.
  const rsa = { name: 'RSA-OAEP', hash: 'SHA-256' };
  const parKljucev = oddaja ? null : await crypto.subtle.generateKey({
    ...rsa, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1])
  }, false, ['encrypt', 'decrypt']);
  const javni = oddaja ? null : Array.from(new Uint8Array(await crypto.subtle.exportKey('spki', parKljucev.publicKey)));
  const oznaka = async kljuc => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(kljuc))));
  const id = oddaja ? null : await oznaka(javni);
  let stanje = 'povezava', par, cas, kanal, ponovitev;
  const velja = () => !signal.aborted && stanje !== 'konec' && Date.now() < konec;
  function ustavi() {
    clearTimeout(cas);
    clearTimeout(ponovitev);
    stanje = 'konec';
    if (kanal) client.removeChannel(kanal).catch(() => {});
  }
  function koncaj(opis) {
    if (stanje === 'konec') return;
    ustavi();
    obvesti(opis);
  }
  const napaka = () => koncaj('Prenosa ni bilo mogoče potrditi. Preveri profil na novem naslovu, preden poskusiš znova.');
  async function poslji(vsebina) {
    const iv = nakljucno(12);
    const zapis = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, kljuc, pisava.encode(JSON.stringify(vsebina)));
    if (!velja()) throw new Error();
    const payload = { iv: Array.from(iv), zapis: Array.from(new Uint8Array(zapis)) };
    if (await kanal.send({ type: 'broadcast', event: 'prenos', payload }) !== 'ok') throw new Error();
  }
  async function preveri() {
    const { data: { user }, error } = await auth.getUser();
    if (error || user?.id !== userId || !user.is_anonymous || user.email || user.new_email) throw new Error();
    if (!!(await backend.getProfile()) !== oddaja) throw new Error();
  }
  async function prejmi({ payload }) {
    if (!velja() || !Array.isArray(payload?.iv) || payload.iv.length !== 12 || !Array.isArray(payload.zapis) || payload.zapis.length > 4096) return;
    let m;
    try {
      const zapis = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(payload.iv) }, kljuc, new Uint8Array(payload.zapis));
      m = JSON.parse(besedilo.decode(zapis));
    } catch { return; }
    if (!velja() || !m?.id) return;
    if (oddaja && stanje === 'cakam' && m.tip === 'prosnja') {
      if (!Array.isArray(m.javni) || m.javni.length > 512 || await oznaka(m.javni) !== m.id) return;
      if (stanje !== 'cakam' || !velja()) return;
      stanje = 'potrditev';
      par = m.id;
      obvesti('Preveri, ali na novem portalu vidiš isto oznako. Če se razlikuje, zapri okno.', {
        stevilka: par.slice(0, 8).toUpperCase(),
        potrdi: async () => {
          if (!velja() || stanje !== 'potrditev') return;
          stanje = 'posiljam';
          try {
            await preveri();
            const { data: { session } } = await auth.getSession();
            if (session?.user.id !== userId) throw new Error();
            const prejemnik = await crypto.subtle.importKey('spki', new Uint8Array(m.javni), rsa, false, ['encrypt']);
            // Potrdilo mora vrniti prav okno, ki je odprlo paket in shranilo sejo.
            const paket = await crypto.subtle.encrypt(rsa, prejemnik, pisava.encode(JSON.stringify({
              potrdilo, zeton: session.refresh_token
            })));
            if (!velja()) return;
            stanje = 'poslano';
            await poslji({ tip: 'profil', id: par, uid: userId, osvezi: Array.from(new Uint8Array(paket)) });
          } catch { napaka(); }
        }
      });
    } else if (!oddaja && stanje === 'cakam' && m.tip === 'profil' && m.id === id) {
      stanje = 'prevzem';
      await preveri();
      if (!velja()) return;
      const paket = await crypto.subtle.decrypt(rsa, parKljucev.privateKey, new Uint8Array(m.osvezi));
      if (!velja()) return;
      const prevzem = JSON.parse(besedilo.decode(paket));
      if (!prevzem.zeton || !prevzem.potrdilo) throw new Error();
      const { data, error } = await auth.refreshSession({ refresh_token: prevzem.zeton });
      if (error || data.user?.id !== m.uid || !data.session) throw new Error();
      if (JSON.parse(localStorage.getItem(backend.storageKey))?.user?.id !== m.uid) throw new Error();
      try { await poslji({ tip: 'uspeh', id, potrdilo: prevzem.potrdilo }); }
      finally { ustavi(); location.replace('./'); }
    } else if (oddaja && stanje === 'poslano' && m.tip === 'uspeh' && m.id === par && m.potrdilo === potrdilo) {
      ustavi();
      // signOut bi preklical tudi preneseno sejo. Odstrani le lokalni zapis tega profila.
      const ime = backend.storageKey;
      if (JSON.parse(localStorage.getItem(ime))?.user?.id === userId) localStorage.removeItem(ime);
      location.replace('./?preneseno=1');
    }
  }
  await preveri();
  if (signal.aborted) return;
  if (JSON.parse(localStorage.getItem(backend.storageKey))?.user?.id !== userId) throw new Error();
  window.addEventListener('pagehide', ustavi, { once: true, signal });
  signal.addEventListener('abort', ustavi, { once: true });
  cas = setTimeout(() => koncaj('Koda je potekla. Na starem portalu ustvari novo.'), konec - Date.now());
  kanal = client.channel('prenos-' + naslov, { config: { broadcast: { ack: true, self: false } } });
  kanal.on('broadcast', { event: 'prenos' }, e => prejmi(e).catch(napaka));
  kanal.subscribe(status => {
    if (!velja()) return;
    if (['TIMED_OUT', 'CHANNEL_ERROR', 'CLOSED'].includes(status)) return napaka();
    if (status !== 'SUBSCRIBED' || stanje !== 'povezava') return;
    stanje = 'cakam';
    if (oddaja) obvesti('Na miniigre.si izberi »Prenesi profil« in vnesi kodo. To okno pusti odprto. Koda velja 5 minut.', { koda });
    else {
      obvesti('Na starem portalu potrdi to oznako. Če se ne prikaže, preveri kodo in odprto okno.', { stevilka: id.slice(0, 8).toUpperCase() });
      // Telefon lahko med preklopom zavihkov začasno uspava stari portal.
      async function zaprosi() {
        if (!velja() || stanje !== 'cakam') return;
        try { await poslji({ tip: 'prosnja', id, javni }); }
        catch { napaka(); return; }
        if (velja() && stanje === 'cakam') ponovitev = setTimeout(zaprosi, 5000);
      }
      zaprosi();
    }
  });
}
