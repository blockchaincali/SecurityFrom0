// "0", the AI tutor. The Orbio key stays here on the server.
const { SCHEMA, lookUp, siteIn, readAsk, messages, readAnswer } = require('../lib/zero');
const { scan, UserError } = require('../lib/scan');
const { reply, readBody, limiter } = require('../lib/http');
const BASE = process.env.ORBIO_BASE_URL || 'https://api.orbio.so/api/v1', visitor = limiter(20), everyone = limiter(240, 36e5), scans = limiter(5), all = { headers: { 'x-real-ip': 'all' } };
const key = () => process.env.ORBIO_API_KEY, auth = () => ({ Authorization: 'Bearer ' + key() });
// This site is public, so 0 stops before it can drain the account: below this balance it won't answer.
const floor = () => { const n = Number(process.env.ZERO_STOP_BELOW); return process.env.ZERO_STOP_BELOW && n >= 0 ? n : 1; };
let bal = { at: 0, usd: 0 };
async function funded() {
  if (Date.now() - bal.at > 30000) {
    const r = await fetch(BASE + '/key', { headers: auth(), signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error('balance ' + r.status);
    const b = (await r.json()).balance, usd = b?.available_micro_usd != null ? Number(b.available_micro_usd) / 1e6 : Number(b?.available);
    if (!Number.isFinite(usd)) throw new Error('balance unreadable');
    bal = { at: Date.now(), usd };
  }
  return bal.usd > floor();
}
module.exports = async (req, res) => {
  const send = reply(res), ready = !!(key() && process.env.ORBIO_MODEL);
  if (req.method === 'GET') { res.statusCode = 200; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300'); return res.end(JSON.stringify({ ready })); }
  if (req.method !== 'POST') return send(405, { error: 'Use POST.' });
  if (!/^application\/json/i.test(req.headers['content-type'] || '') || (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')) return send(415, { error: 'I couldn’t read that.' });
  let b; try { b = readBody(req); } catch { return send(400, { error: 'I couldn’t read that.' }); }
  const a = readAsk(b);
  if (a.error) return send(400, a);
  if (!ready) return send(503, { error: 'I’m not switched on yet. The lessons work without me.' });
  if (visitor(req)) return send(429, { error: 'That’s a lot of questions. Give me ten minutes, and try a lesson in the meantime.' });
  if (everyone(all)) return send(429, { error: 'I’m very busy right now. Try again in a little while.' });
  try {
    if (!(await funded())) return send(503, { error: 'I’ve used up my budget for now. The lessons and tools still work.' });
    let found = null; const site = siteIn(a.q);
    if (site && !scans(req)) {
      try { const s = await scan(site); found = { source: 'scan', text: `Our website check of ${s.host}: ${s.score} out of 100. It measures how the site is set up, not whether the business is honest.\n${s.checks.map(c => `${c.name}: ${c.v === null ? 'not scored' : c.v === 1 ? 'good' : c.v ? 'partly' : 'needs fixing'}. ${c.found} ${c.fix || ''}`).join('\n').slice(0, 3500)}` }; }
      catch (e) { found = { source: 'scan', text: `Our website check of ${site} didn't finish. ${e instanceof UserError ? e.message : ''}` }; }
    } else found = await lookUp(a.q);
    // One attempt. A silent retry could be charged twice.
    const r = await fetch(BASE + '/chat/completions', { method: 'POST', headers: { ...auth(), 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(22000), body: JSON.stringify({ model: process.env.ORBIO_MODEL, messages: messages(a, found), max_tokens: 1400, reasoning_effort: 'low', response_format: { type: 'json_schema', json_schema: { name: 'answer', strict: true, schema: SCHEMA } } }) });
    if (!r.ok) { console.error('zero refused', r.status); if (r.status === 402) bal = { at: Date.now(), usd: 0 }; return send(r.status === 429 ? 429 : 503, { error: r.status === 402 ? 'I’ve used up my budget for now. The lessons and tools still work.' : r.status === 429 ? 'I’m very busy right now. Try again in a minute.' : 'I can’t think straight right now. Try again in a minute.' }); }
    const out = readAnswer((await r.json()).choices?.[0]?.message?.content || '', a, found);
    if (!out) { console.error('zero unreadable'); return send(502, { error: 'That answer came out garbled. Ask me again.' }); }
    send(200, { ...out, used: found?.source === 'kev' ? 'Checked CISA’s list of real attacks' : found?.source === 'scan' ? `Ran a website check on ${site}` : '' });
  } catch (e) { console.error('zero failed', e.name, e.message?.slice(0, 60)); send(502, { error: e.name === 'TimeoutError' ? 'That took too long. Try a shorter question.' : 'I can’t think straight right now. Try again in a minute.' }); }
};
