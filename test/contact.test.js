const test = require('node:test'), eq = require('node:assert/strict');
const { check, build } = require('../lib/contact'), api = require('../api/contact');
const good = { name: 'Sam Lee', email: 'sam@example.com', topic: 'course', message: 'How do I start lesson two?' };
const call = async (method, body, ip = '1.1.1.1') => { const r = { setHeader() {}, end(s) { this.body = JSON.parse(s); } }; await api({ method, body, headers: { 'content-type': 'application/json', 'x-real-ip': ip } }, r); return r; };
test('accepts a normal message and sets the reply address', () => {
  const e = build(check(good), { CONTACT_TO: 'me@example.com' });
  eq.deepEqual(e.to, ['me@example.com']); eq.equal(e.reply_to, 'sam@example.com'); eq.match(e.text, /lesson two/);
});
test('explains what is wrong', () => {
  for (const [k, v, f] of [['name', ' ', 'cname'], ['email', 'nope', 'cmail'], ['email', 'a@b.com,c@d.com', 'cmail'], ['message', 'hi', 'cmsg'], ['message', 'x'.repeat(3001), 'cmsg']]) eq.equal(check({ ...good, [k]: v }).field, f);
});
test('strips line breaks from single line fields', () => { eq.equal(check({ ...good, name: 'Sam\r\nBcc: x@y.com' }).name, 'Sam Bcc: x@y.com'); eq.equal(check({ ...good, topic: '__proto__' }).topic, 'other'); });
test('sends once, limits repeats, ignores bots and hides failures', async () => {
  const real = global.fetch; let sent = [], ok = true; global.fetch = async (u, o) => { sent.push(JSON.parse(o.body)); return { ok, status: 401 }; };
  delete process.env.RESEND_API_KEY; eq.equal((await call('POST', good)).statusCode, 503); eq.equal((await call('GET')).body.ready, false);
  process.env.RESEND_API_KEY = 'test'; process.env.CONTACT_TO = 'me@example.com';
  eq.equal((await call('POST', { ...good, website: 'spam' })).body.ok, true); eq.equal(sent.length, 0);
  for (let i = 0; i < 3; i++) eq.equal((await call('POST', good)).statusCode, 200);
  eq.equal((await call('POST', good)).statusCode, 429); eq.equal(sent.length, 3);
  ok = false; const r = await call('POST', good, '2.2.2.2'); eq.equal(r.statusCode, 502); eq.ok(!JSON.stringify(r.body).includes('me@example.com'));
  global.fetch = real;
});
