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

// ---- ブログ：記事ごとのページ（posts/<slug>/index.html）と一覧ページ（blog/index.html） ----
const pub = R.publicPosts(data);
function writeFile(rel, html) {
  fs.mkdirSync(require('path').dirname(rel), { recursive: true });
  fs.writeFileSync(rel, html, 'utf8');
}
// 以前作った記事ページのうち、今は公開しないもの（削除・下書き・slug変更）を消す
if (fs.existsSync('posts')) {
  const keep = {};
  pub.forEach(function (p) { keep[p.slug] = true; });
  fs.readdirSync('posts').forEach(function (name) {
    const full = require('path').join('posts', name);
    if (!keep[name] && fs.statSync(full).isDirectory() && fs.existsSync(require('path').join(full, 'index.html'))) {
      fs.rmSync(full, { recursive: true, force: true });
    }
  });
}
if (pub.length) {
  pub.forEach(function (p) { writeFile('posts/' + p.slug + '/index.html', R.renderPostPage(data, p)); });
  writeFile('blog/index.html', R.renderBlogPage(data));
} else if (fs.existsSync('blog/index.html')) {
  fs.rmSync('blog', { recursive: true, force: true });
}

const meta = data.meta || {};
const siteUrl = R.url(meta.siteUrl);
const robots = meta.noindex
  ? 'User-agent: *\nDisallow: /\n'
  : 'User-agent: *\nAllow: /\n' + (siteUrl ? 'Sitemap: ' + siteUrl.replace(/\/?$/, '/') + 'sitemap.xml\n' : '');
fs.writeFileSync('robots.txt', robots, 'utf8');

if (siteUrl && !meta.noindex) {
  const loc = siteUrl.replace(/\/?$/, '/');
  const urls = [{ loc: loc }];
  if (pub.length) urls.push({ loc: loc + 'blog/' });
  pub.forEach(function (p) { urls.push({ loc: loc + 'posts/' + p.slug + '/', lastmod: R.validDate(p.date) ? p.date : '' }); });
  fs.writeFileSync('sitemap.xml',
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(function (u) { return '  <url><loc>' + R.esc(u.loc) + '</loc>' + (u.lastmod ? '<lastmod>' + u.lastmod + '</lastmod>' : '') + '</url>\n'; }).join('') +
    '</urlset>\n', 'utf8');
} else if (fs.existsSync('sitemap.xml')) {
  fs.unlinkSync('sitemap.xml');
}

console.log('✔ index.html を作りました（ブロック ' + data.blocks.length + ' 個、公開する記事 ' + pub.length + ' 件）' +
  (result.warnings.length ? '　※注意が ' + result.warnings.length + ' 件あります' : ''));
