// Puts each file in pages/ inside the shared layout and writes it to public/. Run "npm run build" after editing a page.
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, 'pages');
const ring = 'M11 3a8 8 0 0 1 8 8v8a8 8 0 0 1-16 0v-8a8 8 0 0 1 8-8';
const logo = `<svg viewBox="0 0 22 30" aria-hidden="true"><path d="${ring}" fill="none" stroke="currentColor" stroke-width="6"/><path d="M11 3a8 8 0 0 1 8 8v8" fill="none" stroke="#ff2e7e" stroke-width="6"/></svg>`;
const O = `<svg viewBox="0 0 22 30" aria-hidden="true"><path d="${ring}" fill="none" stroke="currentColor" stroke-width="6"/></svg>`;
exports.build = () => {
  const layout = fs.readFileSync(path.join(dir, '_layout.html'), 'utf8'), out = {};
  for (const f of fs.readdirSync(dir).filter(f => f !== '_layout.html')) {
    const [, head, body] = fs.readFileSync(path.join(dir, f), 'utf8').match(/^<!-- (\{.*?\}) -->\n([\s\S]*)$/);
    const v = { ...JSON.parse(head), page: f.replace('.html', ''), body: body.trim(), logo, O };
    out[f] = layout.replace('{{body}}', () => v.body).replace(/\{\{(\w+)\}\}/g, (_, k) => v[k]);
  }
  return out;
};
if (require.main === module) for (const [f, html] of Object.entries(exports.build())) fs.writeFileSync(path.join(__dirname, 'public', f), html);
