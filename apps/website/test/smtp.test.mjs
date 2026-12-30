import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import tls from 'node:tls';
import { test } from 'node:test';

// A pretend Gmail on this computer. Nothing leaves it, so its homemade certificate is accepted here only.
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
const dir = mkdtempSync(join(tmpdir(), 'smtp-')), key = join(dir, 'k.pem'), cert = join(dir, 'c.pem');
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', key, '-out', cert, '-days', '2', '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost'], { stdio: 'ignore' });
const { sendLetter, writeLetter } = await import('../src/lib/smtp.ts');

async function server(answers = {}) {
  const seen = [];
  const host = tls.createServer({ key: readFileSync(key), cert: readFileSync(cert) }, (socket) => {
    let data = false, buffer = '';
    socket.on('error', () => {});
    if (answers.silent) return;
    socket.write('220 siap\r\n');
    socket.on('data', (chunk) => {
      buffer += chunk;
      for (;;) {
        const end = buffer.indexOf(data ? '\r\n.\r\n' : '\r\n'); if (end < 0) return;
        const line = buffer.slice(0, end); buffer = buffer.slice(end + (data ? 5 : 2)); seen.push(line);
        if (data) { data = false; socket.write(answers.body ?? '250 diterima\r\n'); continue; }
        const word = line.split(' ')[0];
        if (word === 'EHLO') { socket.write('250-halo\r\n250-SIZE 100\r\n'); socket.write('250 AUTH PLAIN\r\n'); }
        else if (word === 'AUTH') socket.write(answers.auth ?? '235 masuk\r\n');
        else if (word === 'RCPT') socket.write(answers.rcpt ?? '250 ok\r\n');
        else if (word === 'DATA') { data = true; socket.write('354 silakan\r\n'); }
        else if (word === 'QUIT') socket.end('221 dah\r\n');
        else socket.write('250 ok\r\n');
      }
    });
  });
  await new Promise((ready) => host.listen(0, ready));
  return { seen, at: { host: 'localhost', port: host.address().port }, close: () => host.close() };
}
const letter = { from: { name: 'Ruang Digital', address: 'rd@contoh.test' }, to: 'rina@contoh.test', mail: { subject: 'Tanda terima TT-0001: Website Katering Bu Rina yang panjang sekali é', html: '<p>Halo é</p>'.repeat(40), text: 'Halo é' }, file: { name: 'Tanda Terima TT-0001.pdf', bytes: new Uint8Array(9000).map((_, index) => index % 256) } };

test('one letter goes out with its file, and arrives whole', async () => {
  const gmail = await server();
  await sendLetter(letter, 'abcdefghijklmnop', gmail.at); gmail.close();
  assert.equal(gmail.seen[1], `AUTH PLAIN ${Buffer.from('\0rd@contoh.test\0abcdefghijklmnop').toString('base64')}`);
  assert.deepEqual(gmail.seen.slice(2, 5), ['MAIL FROM:<rd@contoh.test>', 'RCPT TO:<rina@contoh.test>', 'DATA']);
  const { spawnSync } = await import('node:child_process');
  const read = spawnSync('python3', ['-c', `import sys,email,json,hashlib
from email import policy
m=email.message_from_bytes(sys.stdin.buffer.read(),policy=policy.default)
f=[p for p in m.iter_attachments()][0]
print(json.dumps([m['subject'],str(m['from']),str(m['to']),m.get_body(('html',)).get_content().strip(),m.get_body(('plain',)).get_content().strip(),f.get_filename(),hashlib.sha256(f.get_content()).hexdigest(),len(m.defects)]))`], { input: gmail.seen[5], encoding: 'utf8' });
  const { createHash } = await import('node:crypto');
  assert.deepEqual(JSON.parse(read.stdout), [letter.mail.subject, 'Ruang Digital <rd@contoh.test>', 'rina@contoh.test', letter.mail.html, letter.mail.text, letter.file.name, createHash('sha256').update(letter.file.bytes).digest('hex'), 0]);
  assert.ok(writeLetter(letter).split('\r\n').every((line) => line.length <= 200 && !line.startsWith('.')));
});

test('each refusal has its own reason, and the password is never in it', async () => {
  for (const [answers, problem] of [[{ auth: '535-5.7.8 salah\r\n535 5.7.8 abcdefghijklmnop\r\n' }, 'LOGIN'], [{ rcpt: '550 5.1.1 tidak ada\r\n' }, 'ADDRESS'], [{ rcpt: '550 5.4.5 Daily user sending limit exceeded\r\n' }, 'LIMIT'], [{ body: '421 4.3.0 nanti\r\n' }, 'CONNECTION'], [{ silent: true }, 'CONNECTION']]) {
    const gmail = await server(answers);
    await assert.rejects(sendLetter(letter, 'abcdefghijklmnop', gmail.at, 1500), (error) => error.problem === problem && !error.message.includes('abcdef'), problem);
    gmail.close();
  }
  await assert.rejects(sendLetter({ ...letter, to: 'a@b.test>\r\nRCPT TO:<x@y.test' }, 'abcdefghijklmnop', { host: 'localhost', port: 1 }), { problem: 'ADDRESS' });
  await assert.rejects(sendLetter(letter, 'abcdefghijklmnop', { host: 'localhost', port: 1 }, 1500), { problem: 'CONNECTION' });
});
