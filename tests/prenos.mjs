// node --test tests/prenos.mjs. Samo izmišljene seje, brez dostopa do Supabase.
import test from 'node:test';
import assert from 'node:assert/strict';
import { novaKoda, prenos } from '../shared/prenos.js';

function okolje(t) {
  const shranjeno = new Map(), povezave = new Set(), obiski = [], sporocila = [];
  const staro = new AbortController(), novo = new AbortController();
  const okno = new EventTarget();
  for (const [ime, vrednost] of Object.entries({
    window: okno,
    location: { replace: pot => obiski.push(pot) },
    localStorage: { getItem: ime => shranjeno.get(ime) ?? null, removeItem: ime => shranjeno.delete(ime) }
  })) {
    const opis = Object.getOwnPropertyDescriptor(globalThis, ime);
    Object.defineProperty(globalThis, ime, { value: vrednost, configurable: true });
    t.after(() => { if (opis) Object.defineProperty(globalThis, ime, opis); else delete globalThis[ime]; });
  }
  t.after(() => { staro.abort(); novo.abort(); });
  function profil(ime, obstaja) {
    const user = { id: ime, is_anonymous: true };
    shranjeno.set(ime, JSON.stringify({ user }));
    return {
      storageKey: ime, userId: ime, getProfile: async () => obstaja ? { nickname: 'Maja' } : null,
      client: {
        auth: {
          getUser: async () => ({ data: { user } }),
          getSession: async () => ({ data: { session: { user, refresh_token: 'izmisljena-seja' } } }),
          async refreshSession({ refresh_token }) {
            assert.equal(refresh_token, 'izmisljena-seja');
            shranjeno.set(ime, shranjeno.get('stari'));
            return { data: { user: { id: 'stari' }, session: {} } };
          }
        },
        channel(naslov) {
          const kanal = {
            naslov,
            on(_, __, cb) { this.prejmi = cb; return this; },
            subscribe(cb) { povezave.add(this); cb('SUBSCRIBED'); },
            async send(m) {
              sporocila.push(m);
              for (const k of povezave) if (k !== this && k.naslov === naslov) k.prejmi(m);
              return 'ok';
            }
          };
          return kanal;
        },
        removeChannel: async k => povezave.delete(k)
      }
    };
  }
  const oddaja = { backend: profil('stari', true), signal: staro.signal, oddaja: true, koda: novaKoda() };
  const sprejem = { backend: profil('novi', false), signal: novo.signal, oddaja: false, koda: oddaja.koda };
  return { oddaja, sprejem, shranjeno, povezave, obiski, sporocila, staro, okno };
}

test('Samo potrjena enkratna selitev prestavi prijavo', { timeout: 5000 }, async t => {
  const { oddaja, sprejem, shranjeno, povezave, obiski, sporocila } = okolje(t);
  const odobritev = Promise.withResolvers();
  let oznaka;
  await prenos({ ...oddaja, obvesti: (_, d) => { if (d?.potrdi) odobritev.resolve(d); } });
  await prenos({ ...sprejem, obvesti: (_, d) => { oznaka = d?.stevilka; } });
  const odgovor = await odobritev.promise;
  assert.equal(odgovor.stevilka, oznaka);
  assert.equal(obiski.length, 0);
  assert.ok(shranjeno.has('stari'));
  await odgovor.potrdi();
  for (let i = 0; i < 80 && povezave.size; i++) await new Promise(r => setTimeout(r, 10));
  assert.equal(povezave.size, 0);
  assert.equal(shranjeno.has('stari'), false);
  assert.equal(JSON.parse(shranjeno.get('novi')).user.id, 'stari');
  await odgovor.potrdi();
  assert.equal(sporocila.length, 3);
  assert.ok(!JSON.stringify(sporocila).includes('izmisljena-seja'));
});

test('Preklic in napačna koda ohranita izvirno prijavo', async t => {
  const { oddaja, sprejem, staro, shranjeno, povezave } = okolje(t);
  await assert.rejects(prenos({ ...sprejem, koda: '1234' }), /Preveri kodo/);
  await prenos({ ...oddaja, obvesti() {} });
  staro.abort();
  assert.equal(povezave.size, 0);
  assert.ok(shranjeno.has('stari'));
});

test('Prevzem ne sme povoziti že ustvarjenega profila', async t => {
  const { sprejem, povezave } = okolje(t);
  sprejem.backend.getProfile = async () => ({ nickname: 'Bor' });
  await assert.rejects(prenos(sprejem));
  assert.equal(povezave.size, 0);
});
