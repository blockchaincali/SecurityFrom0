// Runs the site on Railway or your own computer. Vercel doesn't use this file.
const http = require('http'), fs = require('fs'), path = require('path');
const api = { '/api/scan': require('./api/scan'), '/api/contact': require('./api/contact'), '/api/zero': require('./api/zero') }, headers = require('./headers.json');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png' };
// Every file in public/ is read once, so a request can never reach another file. Pages are served without .html.
const files = Object.fromEntries(fs.readdirSync(path.join(__dirname, 'public')).map(f => ['/' + f.replace(/^index\.html$|\.html$/, ''), [types[path.extname(f)], fs.readFileSync(path.join(__dirname, 'public', f))]]));
http.createServer((req, res) => {
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  const p = req.url.split('?')[0];
  if (Object.hasOwn(api, p)) {
    let b = '';
    req.setEncoding('utf8');
    req.on('data', d => { b += d; if (b.length > 16000) req.destroy(); });
    req.on('end', () => { req.body = b; api[p](req, res); });
    return;
  }
  const hit = Object.hasOwn(files, p) && p !== '/404' ? files[p] : null;
  if (!hit) res.statusCode = 404;
  const [type, body] = hit || files['/404'];
  res.setHeader('Content-Type', type); res.end(body);
}).listen(process.env.PORT || 3000, () => console.log('Ready on port ' + (process.env.PORT || 3000)));
