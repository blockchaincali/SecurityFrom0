const test = require('node:test'), eq = require('node:assert/strict'), http = require('http');
const { scan, isPublic, parseSite, fetchOnce } = require('../lib/scan');
const none = async () => { throw Object.assign(new Error(), { code: 'ENODATA' }); };
const now = () => Date.parse('2027-01-01');
const io = (f, t = none) => ({ now, resolvePublic: async () => '93.184.216.34', resolveTxt: t, fetchOnce: async u => { const r = f(u); if (r instanceof Error) throw r; return { certEnds: now() + 60 * 864e5, headers: {}, status: 200, ...r }; } });
test('blocks private addresses', () => {
  for (const a of ['127.0.0.1', '10.1.2.3', '169.254.169.254', '192.168.1.1', '172.20.0.1', '100.64.0.1', '0.0.0.0', '::1', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1', '64:ff9b::7f00:1']) eq.equal(isPublic(a), false, a);
  for (const a of ['8.8.8.8', '2606:4700::1111']) eq.equal(isPublic(a), true, a);
});
test('refuses unsafe input', () => {
  for (const s of ['', 'localhost', 'http://127.0.0.1', '2130706433', 'http://[::1]/', 'ftp://a.com', 'https://a.com:8080', 'https://u:p@a.com', 'printer.local', 'x.internal']) eq.throws(() => parseSite(s), undefined, s);
  eq.equal(parseSite(' Example.com/page '), 'example.com');
});
test('refuses a redirect to a private address', async () => {
  await eq.rejects(scan('a.com', io(u => u.hostname === 'a.com' ? { status: 302, headers: { location: 'http://169.254.169.254/' } } : {})), /public website name/);
});
test('strong site scores 100', async () => {
  const r = await scan('good.com', io(u => u.protocol === 'http:' ? { status: 301, headers: { location: 'https://good.com/' } } : { headers: { 'strict-transport-security': 'max-age=31536000', 'content-security-policy': "default-src 'self'; frame-ancestors 'self'", 'x-content-type-options': 'nosniff', 'set-cookie': ['a=1; Secure; HttpOnly'] } }, async n => n.startsWith('_dmarc') ? [['v=DMARC1; p=reject']] : [['v=spf1 -all']]));
  eq.equal(r.score, 100);
});
test('weak site scores low and lists the biggest fix first', async () => {
  const r = await scan('bad.com', io(u => u.protocol === 'https:' ? Object.assign(new Error(), { code: 'CERT_HAS_EXPIRED' }) : {}));
  eq.equal(r.score, 0); eq.equal(r.checks[0].name, 'Secure connection');
});
test('email checks are skipped on shared hosts', async () => {
  const r = await scan('me.vercel.app', io(() => ({})));
  eq.equal(r.checks.find(c => /fake emails/.test(c.name)).v, null);
});
test('real request returns status and headers', async () => {
  const s = http.createServer((q, r) => { r.setHeader('X-Test', q.headers.host); r.end('ok'); }); await new Promise(o => s.listen(0, o));
  const r = await fetchOnce(new URL('http://site.test/'), '127.0.0.1', { port: s.address().port });
  eq.equal(r.status, 200); eq.equal(r.headers['x-test'], 'site.test'); s.close();
});
