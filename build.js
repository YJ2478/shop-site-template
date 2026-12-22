/*
 * build.js — site.json から index.html を作ります
 *
 * 使い方（パソコンで作る場合）：  node build.js
 * GitHubに site.json を保存したときは、.github/workflows/build.yml が自動で実行します。
 */
'use strict';
const fs = require('fs');
const R = require('./render.js');

const dataFile = process.argv[2] || 'site.json';

let data;
try {
  data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
} catch (e) {
  console.error('✖ ' + dataFile + ' を読み込めませんでした。カンマや引用符の書き間違いがないか確認してください。');
  console.error('  詳細：' + e.message);
  process.exit(1);
}

const result = R.validate(data);
result.warnings.forEach(function (w) { console.warn('△ ' + w); });
if (result.errors.length) {
  result.errors.forEach(function (m) { console.error('✖ ' + m); });
  console.error('エラーがあるため、index.html は作りませんでした。');
  process.exit(1);
}

fs.writeFileSync('index.html', R.renderPage(data), 'utf8');

const meta = data.meta || {};
const siteUrl = R.url(meta.siteUrl);
const robots = meta.noindex
  ? 'User-agent: *\nDisallow: /\n'
  : 'User-agent: *\nAllow: /\n' + (siteUrl ? 'Sitemap: ' + siteUrl.replace(/\/?$/, '/') + 'sitemap.xml\n' : '');
fs.writeFileSync('robots.txt', robots, 'utf8');

if (siteUrl && !meta.noindex) {
  const loc = siteUrl.replace(/\/?$/, '/');
  fs.writeFileSync('sitemap.xml',
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>' +
    R.esc(loc) + '</loc></url>\n</urlset>\n', 'utf8');
} else if (fs.existsSync('sitemap.xml')) {
  fs.unlinkSync('sitemap.xml');
}

console.log('✔ index.html を作りました（ブロック ' + data.blocks.length + ' 個）' +
  (result.warnings.length ? '　※注意が ' + result.warnings.length + ' 件あります' : ''));
