const { scan, UserError } = require('../lib/scan');
// Light limit per visitor. Each server instance counts separately, so add your host's own rate limit before promoting the site.
const seen = new Map(), MAX = 10, WINDOW = 6e5;
function limited(ip) {
  const now = Date.now();
  if (seen.size > 5000) seen.clear();
  const l = (seen.get(ip) || []).filter(t => now - t < WINDOW);
  l.push(now); seen.set(ip, l);
  return l.length > MAX;
}
module.exports = async (req, res) => {
  const send = (code, body) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body)); };
  if (req.method !== 'POST') return send(405, { error: 'Use POST.' });
  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
  if (limited(ip)) return send(429, { error: 'That’s a lot of checks. Try again in ten minutes.' });
  let site;
  try { site = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body)?.site; } catch { return send(400, { error: 'We couldn’t read that request.' }); }
  try { send(200, await scan(site)); }
  catch (e) { if (e instanceof UserError) return send(400, { error: e.message }); console.error('scan failed', e.code || e.name); send(502, { error: 'The check didn’t finish. Try again in a moment.' }); }
};
