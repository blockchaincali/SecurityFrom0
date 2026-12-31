const { check, build } = require('../lib/contact');
const { reply, readBody, limiter } = require('../lib/http');
const limited = limiter(3);
module.exports = async (req, res) => {
  const send = reply(res), env = process.env, ready = !!(env.RESEND_API_KEY && env.CONTACT_TO);
  if (req.method === 'GET') return send(200, { ready });
  if (req.method !== 'POST') return send(405, { error: 'Use POST.' });
  if (!/^application\/json/i.test(req.headers['content-type'] || '')) return send(415, { error: 'We couldn’t read that message.' });
  let b;
  try { b = readBody(req); } catch { return send(400, { error: 'We couldn’t read that message.' }); }
  if (b?.website) return send(200, { ok: true }); // Hidden field that only bots fill in
  const m = check(b);
  if (m.error) return send(400, m);
  if (!ready) return send(503, { error: 'The form isn’t switched on yet. Message Caleb on LinkedIn instead.' });
  if (limited(req)) return send(429, { error: 'You’ve sent a few messages already. Try again in ten minutes.' });
  try {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json', 'User-Agent': 'SecurityFrom0/1.0' }, body: JSON.stringify(build(m, env)), signal: AbortSignal.timeout(10000) });
    if (!r.ok) { console.error('contact email refused', r.status); return send(502, { error: 'Your message didn’t send. Try again in a moment, or use LinkedIn.' }); }
    send(200, { ok: true });
  } catch (e) { console.error('contact email failed', e.name); send(502, { error: 'Your message didn’t send. Try again in a moment, or use LinkedIn.' }); }
};
