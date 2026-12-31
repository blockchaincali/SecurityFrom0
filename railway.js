// Runs the site on Railway or your own computer. Vercel doesn't use this file.
const http = require('http'), fs = require('fs'), path = require('path');
const scan = require('./api/scan'), headers = require('./headers.json');
const page = fs.readFileSync(path.join(__dirname, 'public/index.html')), card = fs.readFileSync(path.join(__dirname, 'public/og.png'));
http.createServer((req, res) => {
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  const p = req.url.split('?')[0];
  if (p === '/api/scan') {
    let b = '';
    req.on('data', d => { b += d; if (b.length > 4096) req.destroy(); });
    req.on('end', () => { req.body = b; scan(req, res); });
    return;
  }
  if (p === '/' || p === '/index.html') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); return res.end(page); }
  if (p === '/og.png') { res.setHeader('Content-Type', 'image/png'); return res.end(card); }
  res.statusCode = 404; res.end('Not found');
}).listen(process.env.PORT || 3000, () => console.log('Ready on port ' + (process.env.PORT || 3000)));
