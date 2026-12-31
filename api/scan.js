const { scan, UserError } = require('../lib/scan');
const { reply, readBody, limiter } = require('../lib/http');
const limited = limiter(10);
module.exports = async (req, res) => {
  const send = reply(res);
  if (req.method !== 'POST') return send(405, { error: 'Use POST.' });
  if (limited(req)) return send(429, { error: 'That’s a lot of checks. Try again in ten minutes.' });
  let site;
  try { site = readBody(req)?.site; } catch { return send(400, { error: 'We couldn’t read that request.' }); }
  try { send(200, await scan(site)); }
  catch (e) { if (e instanceof UserError) return send(400, { error: e.message }); console.error('scan failed', e.code || e.name); send(502, { error: 'The check didn’t finish. Try again in a moment.' }); }
};
