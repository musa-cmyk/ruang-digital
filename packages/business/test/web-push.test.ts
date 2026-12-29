import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { fromUrl64, isPushEndpoint, makePushKeys, pushMessage, pushProof, sealPush, sendPush, toUrl64 } from '../src/web-push';

const curve = { name: 'ECDH', namedCurve: 'P-256' };

test('sealing gives exactly the published example of RFC 8291', async () => {
  const point = fromUrl64('BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8');
  const x = toUrl64(point.slice(1, 33)), y = toUrl64(point.slice(33));
  const pair = { publicKey: await crypto.subtle.importKey('raw', point, curve, true, []), privateKey: await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x, y, d: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw' }, curve, true, ['deriveBits']) };
  const sealed = await sealPush('When I grow up, I want to be a watermelon', { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' }, { salt: fromUrl64('DGv6ra1nlYgDCS1FRnbzlw'), pair });
  assert.equal(toUrl64(sealed), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});

test('the proof is signed by the key it names', async () => {
  const keys = await makePushKeys(), proof = await pushProof('https://fcm.googleapis.com/fcm/send/abc', keys, 'https://contoh.id', 0);
  const [, head, claim, signature, named] = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(proof)!;
  assert.equal(named, keys.public_key);
  assert.deepEqual(JSON.parse(new TextDecoder().decode(fromUrl64(claim!))), { aud: 'https://fcm.googleapis.com', exp: 43200, sub: 'https://contoh.id' });
  const key = await crypto.subtle.importKey('raw', fromUrl64(named!), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, fromUrl64(signature!), new TextEncoder().encode(`${head}.${claim}`)));
});

test('only push services are called', async () => {
  for (const good of ['https://fcm.googleapis.com/fcm/send/a', 'https://wns2-sg2p.notify.windows.com/w/?token=a', 'https://updates.push.services.mozilla.com/wpush/v2/a', 'https://web.push.apple.com/a']) assert.ok(isPushEndpoint(good), good);
  for (const bad of ['http://fcm.googleapis.com/a', 'https://fcm.googleapis.com.contoh.id/a', 'https://127.0.0.1/a', 'https://fcm.googleapis.com:8443/a', 'https://x@contoh.id/', null]) assert.ok(!isPushEndpoint(bad), String(bad));
  assert.equal(await sendPush({ endpoint: 'https://contoh.id/a', p256dh: '', auth: '' }, { title: 'a', body: '', path: '/' }, await makePushKeys(), 'https://contoh.id'), 'FAILED');
});

test('a Telegram message becomes a title, a body and a page', () => {
  const app = 'https://kontrol.contoh.id';
  assert.deepEqual(pushMessage(`Pembelian nomor 3: pembeli bilang sudah membayar.\nCari Rp19.941 di QRIS.\nKalau sudah masuk, tekan "Uang sudah masuk" di ${app}/sales/orders`, app), { title: 'Pembelian nomor 3: pembeli bilang sudah membayar', body: 'Cari Rp19.941 di QRIS.\nKalau sudah masuk, tekan "Uang sudah masuk"', path: '/sales/orders' });
  assert.deepEqual(pushMessage(`Ulasan baru dari pengunjung: Budi.\nBuka: ${app}/projects/testimonials`, app), { title: 'Ulasan baru dari pengunjung: Budi', body: '', path: '/projects/testimonials' });
  assert.equal(pushMessage('Undangan gratis baru: U-3.\nLihat di https://kontrol.contoh.id.jahat.id/x', app).path, '/dashboard');
});
