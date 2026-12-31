const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { build } = require('../build'), pub = f => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const pages = build();
test('public pages match their sources', () => { for (const [f, html] of Object.entries(pages)) assert.equal(pub(f), html, f + ' is out of date. Run npm run build.'); });
test('no page has inline scripts, which the security header blocks', () => { for (const [f, html] of Object.entries(pages)) assert.doesNotMatch(html, /<script(?! src=)|\son\w+=/, f); });
test('every internal link points to a real page', () => {
  for (const [f, html] of Object.entries(pages)) for (const [, to] of html.matchAll(/href="\/([\w-]*)(?:#[\w-]*)?"/g)) assert.ok(pages[(to || 'index') + '.html'], f + ' links to /' + to);
});
test('each page has its own title and description', () => { for (const k of [/<title>(.*?)</, /name="description" content="(.*?)"/]) assert.equal(new Set(Object.values(pages).map(h => h.match(k)[1])).size, Object.keys(pages).length); });
