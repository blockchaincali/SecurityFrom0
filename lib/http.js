// Shared pieces for the server functions.
const reply = res => (code, body) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body)); };
const readBody = req => typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
// Light limit per visitor. Each server instance counts separately, so add your host's own rate limit before promoting the site.
function limiter(max, windowMs = 6e5) {
  const seen = new Map();
  return req => {
    const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim(), now = Date.now();
    if (seen.size > 5000) seen.clear();
    const l = (seen.get(ip) || []).filter(t => now - t < windowMs);
    l.push(now); seen.set(ip, l);
    return l.length > max;
  };
}
module.exports = { reply, readBody, limiter };
