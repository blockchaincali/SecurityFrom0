// Passive website check: one ordinary visit over http, one over https, and public DNS lookups.
// It never probes for hidden files or tries attacks.
const http = require('http'), https = require('https'), net = require('net'), dns = require('dns').promises;

// Never let a visitor point this server at private or internal addresses.
const bad4 = new net.BlockList();
for (const [a, n] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]]) bad4.addSubnet(a, n, 'ipv4');
const good6 = new net.BlockList(), bad6 = new net.BlockList();
good6.addSubnet('2000::', 3, 'ipv6');
for (const [a, n] of [['2001::', 32], ['2001:db8::', 32], ['2002::', 16]]) bad6.addSubnet(a, n, 'ipv6');
const isPublic = ip => net.isIP(ip) === 4 ? !bad4.check(ip, 'ipv4') : net.isIP(ip) === 6 ? good6.check(ip, 'ipv6') && !bad6.check(ip, 'ipv6') : false;

class UserError extends Error {}

function checkUrl(u) {
  if (!['http:', 'https:'].includes(u.protocol)) throw new UserError('Only http and https addresses work.');
  if (u.username || u.password) throw new UserError('Leave user names and passwords out of the address.');
  if (u.port) throw new UserError('Use a normal website address without a port number.');
  const h = u.hostname.replace(/\.$/, '');
  if (net.isIP(h) || h.startsWith('[') || !h.includes('.') || /\.(local|internal|localhost|lan|home|arpa)$/i.test(h)) throw new UserError('Enter a public website name, such as example.com.');
  return u;
}
function parseSite(s) {
  s = String(s || '').trim();
  if (!s || s.length > 300) throw new UserError('Enter a website address, such as example.com.');
  let u;
  try { u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : 'https://' + s); } catch { throw new UserError('That doesn’t look like a website address.'); }
  return checkUrl(u).hostname.replace(/\.$/, '');
}
async function resolvePublic(host) {
  let list;
  try { list = await dns.lookup(host, { all: true }); } catch { throw new UserError('We couldn’t find that website. Check the spelling.'); }
  if (!list.length || list.some(a => !isPublic(a.address))) throw new UserError('That address isn’t on the public internet.');
  return (list.find(a => a.family === 4) || list[0]).address;
}
// Connects to the address already checked, so DNS can't change between the check and the visit.
function fetchOnce(url, ip, extra = {}) {
  return new Promise((ok, no) => {
    const tls = url.protocol === 'https:';
    const req = (tls ? https : http).request({ host: ip, servername: tls ? url.hostname : undefined, port: tls ? 443 : 80, path: url.pathname + url.search, method: 'GET', agent: false, maxHeaderSize: 32768, headers: { Host: url.hostname, 'User-Agent': 'SecurityFrom0/1.0 (passive check)', Accept: 'text/html' }, ...extra }, res => {
      clearTimeout(t);
      const cert = tls ? res.socket.getPeerCertificate() : null;
      ok({ status: res.statusCode, headers: res.headers, certEnds: cert && cert.valid_to ? Date.parse(cert.valid_to) : null });
      res.destroy();
    });
    const t = setTimeout(() => req.destroy(Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' })), 7000);
    req.on('error', e => { clearTimeout(t); no(e); });
    req.end();
  });
}
async function visit(start, io) {
  let url = new URL(start), first;
  for (let i = 0; i < 6; i++) {
    checkUrl(url);
    const r = await io.fetchOnce(url, await io.resolvePublic(url.hostname));
    first = first || r;
    if (r.status >= 300 && r.status < 400 && r.headers.location) { url = new URL(r.headers.location, url); continue; }
    return { ...r, url, firstCertEnds: first.certEnds };
  }
  throw new UserError('That website redirects too many times.');
}
const SHARED = /(^|\.)(vercel\.app|github\.io|netlify\.app|railway\.app|pages\.dev|web\.app|firebaseapp\.com|herokuapp\.com|onrender\.com|wordpress\.com|blogspot\.com|substack\.com|wixsite\.com)$/i;
const txt = async (io, n) => { try { return (await io.resolveTxt(n)).map(r => r.join('')); } catch (e) { if (['ENODATA', 'ENOTFOUND'].includes(e.code)) return []; return null; } };
async function mail(host, io) {
  if (SHARED.test(host)) return { na: 1 };
  const parts = host.split('.');
  let spf = null, dmarc = null, unknown = false;
  for (let i = 0; i <= parts.length - 2 && i < 5; i++) {
    const d = parts.slice(i).join('.');
    if (!dmarc) { const r = await txt(io, '_dmarc.' + d); if (!r) unknown = true; else dmarc = r.find(x => /^v=DMARC1/i.test(x)) || null; }
    if (!spf) { const r = await txt(io, d); if (!r) unknown = true; else spf = r.find(x => /^v=spf1(\s|$)/i.test(x)) || null; }
  }
  return { spf, dmarc, unknown };
}
const CERT = /CERT|SELF_SIGNED|UNABLE_TO|ALTNAME|SIGNATURE|ISSUER/;

async function scan(site, custom) {
  const io = { fetchOnce, resolvePublic, resolveTxt: n => dns.resolveTxt(n), now: () => Date.now(), ...custom };
  const host = parseSite(site);
  await io.resolvePublic(host);
  const [S, P, M] = await Promise.all([
    visit(`https://${host}/`, io).catch(e => ({ err: e })),
    visit(`http://${host}/`, io).catch(e => ({ err: e })),
    mail(host, io)]);
  for (const x of [S, P]) if (x.err instanceof UserError) throw x.err;
  if (S.err && P.err && !CERT.test(S.err.code || '')) throw new UserError('We couldn’t reach that website. It may be down or blocking checks.');
  const secure = !S.err && S.url.protocol === 'https:', h = secure ? S.headers : {}, out = [];
  // v: 1 pass, 0.5 partly, 0 fail, null not checked
  const add = (weight, name, v, found, fix) => out.push({ name, weight, v, found, fix: v === 1 || v === null ? '' : fix });
  add(25, 'Secure connection', secure ? 1 : 0, secure ? 'The site opens over HTTPS with a valid certificate.' : S.err && CERT.test(S.err.code || '') ? 'Browsers won’t trust this site’s certificate.' : 'The site doesn’t open securely over HTTPS.', 'Turn on HTTPS at your host. Most hosts include a free certificate.');
  const up = P.err ? 1 : P.url.protocol === 'https:' ? 1 : 0;
  add(15, 'Sends visitors to the secure version', up, P.err ? 'The insecure version doesn’t open, which is fine.' : up ? 'Visitors who type http are moved to https.' : 'The insecure version stays open.', 'Redirect every http address to https in your host’s settings.');
  if (secure && S.firstCertEnds) { const d = Math.floor((S.firstCertEnds - io.now()) / 864e5); add(8, 'Certificate date', d >= 14 ? 1 : 0.5, `The certificate lasts ${d} more day${d === 1 ? '' : 's'}.`, 'Check that automatic renewal is working.'); }
  const need = secure ? 0 : null, no = 'Not checked, because the secure version didn’t open.';
  const age = +(/max-age="?(\d+)/i.exec(h['strict-transport-security'] || '') || [])[1] || 0;
  add(8, 'Remembers to stay secure', secure ? (age >= 15552000 ? 1 : age ? 0.5 : 0) : need, secure ? (age >= 15552000 ? 'Browsers are told to always use HTTPS.' : age ? 'The setting is on, but for a short time.' : 'The Strict-Transport-Security header is missing.') : no, 'Add the header Strict-Transport-Security: max-age=31536000. Do it once every page works on HTTPS.');
  const csp = h['content-security-policy'];
  add(10, 'Limits what code can run', secure ? (csp ? (/script-src|default-src/i.test(csp) ? 1 : 0.5) : 0) : need, secure ? (csp ? (/script-src|default-src/i.test(csp) ? 'A Content-Security-Policy is set. We didn’t judge how strict it is.' : 'A Content-Security-Policy is set, but it doesn’t limit scripts.') : 'The Content-Security-Policy header is missing.') : no, 'Add a Content-Security-Policy. Start in report-only mode so you don’t break the site.');
  const fr = h['x-frame-options'] || /frame-ancestors/i.test(csp || '');
  add(5, 'Can’t be hidden inside another site', secure ? (fr ? 1 : 0) : need, secure ? (fr ? 'Other sites are limited from framing this one.' : 'Any site can load this one inside a frame.') : no, "Add frame-ancestors 'self' to your Content-Security-Policy, or X-Frame-Options: SAMEORIGIN.");
  const ns = /nosniff/i.test(h['x-content-type-options'] || '');
  add(4, 'Stops file type tricks', secure ? (ns ? 1 : 0) : need, secure ? (ns ? 'Browsers are told not to guess file types.' : 'The X-Content-Type-Options header is missing.') : no, 'Add the header X-Content-Type-Options: nosniff.');
  const ck = [].concat(h['set-cookie'] || []), weak = ck.filter(c => !/;\s*secure/i.test(c)).length;
  add(6, 'Protects cookies', secure ? (ck.length ? (weak ? 0 : 1) : null) : need, secure ? (ck.length ? (weak ? `${weak} of ${ck.length} cookies can travel over an insecure connection.` : 'Cookies only travel over secure connections.') : 'The home page set no cookies.') : no, 'Add the Secure setting to every cookie. Add HttpOnly to login cookies.');
  const ver = [h.server, h['x-powered-by'], h['x-aspnet-version']].some(x => /\d+\.\d+/.test(x || ''));
  add(4, 'Hides software versions', secure ? (ver ? 0 : 1) : need, secure ? (ver ? 'The site tells visitors its software version, which helps attackers pick an attack.' : 'No software version shown.') : no, 'Turn off version details in your server settings, and keep the software updated.');
  const pol = (/;\s*p\s*=\s*(\w+)/i.exec(M.dmarc || '') || [])[1], dv = M.na || (M.unknown && !M.dmarc) ? null : !M.dmarc ? 0 : /^(reject|quarantine)$/i.test(pol || '') ? 1 : 0.5;
  add(10, 'Stops fake emails from your name', dv, M.na ? 'Not relevant, because this name belongs to a hosting company.' : dv === null ? 'The lookup failed, so this wasn’t scored.' : dv === 1 ? 'Email services are told to block or quarantine fakes (DMARC).' : dv ? 'DMARC is set to watch only, so fakes still arrive.' : 'No DMARC record found.', dv ? 'Read your DMARC reports, then change p=none to quarantine, and later to reject.' : 'Add a DMARC record. Start with p=none, read the reports, then move to quarantine and reject.');
  const sv = M.na || (M.unknown && !M.spf) ? null : M.spf ? 1 : 0;
  add(5, 'Lists who can send your email', sv, M.na ? 'Not relevant, because this name belongs to a hosting company.' : sv === null ? 'The lookup failed, so this wasn’t scored.' : sv ? 'An SPF record is set.' : 'No SPF record found.', 'Add an SPF record naming your email provider. If the domain sends no email, use v=spf1 -all.');
  const used = out.filter(c => c.v !== null), score = Math.round(used.reduce((s, c) => s + c.v * c.weight, 0) / used.reduce((s, c) => s + c.weight, 0) * 100);
  return { host, score, note: secure && S.status >= 400 ? `The site answered with error ${S.status}, so results may differ from what visitors see.` : '', checks: out.sort((a, b) => (a.v === null) - (b.v === null) || b.weight * (1 - (b.v ?? 1)) - a.weight * (1 - (a.v ?? 1))) };
}
module.exports = { scan, isPublic, parseSite, fetchOnce, UserError };
