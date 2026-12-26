/*
 * render.js — ブロック式サイトの描画（Node.js とブラウザの両方で動く共通ファイル）
 *
 * ・build.js（ビルド）と、将来の管理画面のプレビューが、同じこのファイルを使います。
 * ・文字は必ず esc() で無害化して出力します（HTMLやスクリプトは入りません）。
 * ・URLは https:// か assets/ の中のファイルだけを通します。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SiteRender = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const BLOCK_TYPES = ['hero', 'notice', 'text', 'image', 'split', 'gallery', 'video', 'menu', 'info', 'button'];
  const DEFAULT_THEME = { bg: '#fff8ea', ink: '#3a2a1c', accent: '#d9822b', dark: '#7a4a1d', soft: '#fbe6c4', head: '' };
  const LD_TYPES = ['LocalBusiness', 'Restaurant', 'FoodEstablishment', 'Bakery', 'CafeOrCoffeeShop', 'BarOrPub',
    'Store', 'BeautySalon', 'HairSalon', 'HealthAndBeautyBusiness', 'ProfessionalService'];

  // ---------- 無害化の道具 ----------
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function color(v, fallback) {
    return /^#[0-9a-fA-F]{6}$/.test(String(v || '')) ? String(v) : fallback;
  }
  // 画像などのURL：https:// か、assets/ の中のファイルだけ
  function url(v) {
    const s = String(v == null ? '' : v).trim();
    if (!s) return '';
    if (/^https:\/\/[^\s"'<>`\\]+$/.test(s)) return s;
    if (/^assets\/[A-Za-z0-9._\/-]+$/.test(s) && s.indexOf('..') === -1) return s;
    return '';
  }
  // YouTube の動画ID（11文字）だけを取り出す。YouTube 以外のURLは空にする
  function youtubeId(v) {
    const s = String(v == null ? '' : v).trim();
    let m = s.match(/^https:\/\/(?:www\.|m\.)?youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^\s"'<>#]*&)?v=|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})(?:[&?#\/][^\s"'<>`\\]*)?$/);
    if (!m) m = s.match(/^https:\/\/youtu\.be\/([A-Za-z0-9_-]{11})(?:[?#][^\s"'<>`\\]*)?$/);
    return m ? m[1] : '';
  }
  // リンク先：上に加えて、電話・メール・ページ内リンク
  function link(v) {
    const s = String(v == null ? '' : v).trim();
    const u = url(s);
    if (u) return u;
    if (/^tel:[0-9+\-]{6,20}$/.test(s)) return s;
    if (/^mailto:[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+$/.test(s)) return s;
    if (/^#[A-Za-z0-9_-]+$/.test(s)) return s;
    return '';
  }
  function paragraphs(text) {
    return String(text == null ? '' : text).split(/\n{2,}/).map(function (p) { return p.trim(); }).filter(Boolean)
      .map(function (p) { return '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>'; }).join('');
  }
  function blockId(b, i) {
    return /^[A-Za-z0-9_-]+$/.test(String(b.id || '')) ? String(b.id) : 'b' + (i + 1);
  }

  // ---------- 内容のチェック ----------
  function validate(d) {
    const errors = [];
    const warnings = [];
    if (!d || typeof d !== 'object' || Array.isArray(d)) {
      errors.push('site.json の中身が { } の形ではありません。');
      return { errors: errors, warnings: warnings };
    }
    if (!Array.isArray(d.blocks) || !d.blocks.length) {
      errors.push('"blocks"（ブロックの一覧）がありません。');
      return { errors: errors, warnings: warnings };
    }
    const ids = {};
    let heroes = 0;
    d.blocks.forEach(function (b, i) {
      const n = (i + 1) + '番目のブロック';
      if (!b || typeof b !== 'object' || Array.isArray(b)) { errors.push(n + 'が { } の形ではありません。'); return; }
      if (BLOCK_TYPES.indexOf(b.type) === -1) {
        errors.push(n + 'の type「' + b.type + '」は使えません。使える種類：' + BLOCK_TYPES.join('、'));
        return;
      }
      if (b.type === 'hero') heroes++;
      if (b.id) {
        if (!/^[A-Za-z0-9_-]+$/.test(String(b.id))) warnings.push(n + 'の id は半角英数字・-・_ だけにしてください（自動の番号になります）。');
        else if (ids[b.id]) warnings.push(n + 'の id「' + b.id + '」が重複しています。');
        ids[b.id] = true;
      }
      const imgs = [];
      if (b.type === 'hero' && b.image) imgs.push(b.image);
      if (b.type === 'image') {
        if (!b.src) warnings.push(n + '（image）に src（画像のURL）がありません。');
        else imgs.push(b.src);
        if (!b.alt) warnings.push(n + '（image）に alt（画像の説明）がありません。検索や読み上げのために入れてください。');
      }
      if (b.type === 'split') {
        if (b.image) {
          imgs.push(b.image);
          if (!b.alt) warnings.push(n + '（split）に alt（画像の説明）がありません。検索や読み上げのために入れてください。');
        }
        if (!b.image && !b.body && !b.heading) warnings.push(n + '（split）に image も body も heading もありません（何も表示されません）。');
        if (b.side && b.side !== 'left' && b.side !== 'right') warnings.push(n + '（split）の side は "left" か "right" にしてください（left になります）。');
      }
      if (b.type === 'gallery') {
        (Array.isArray(b.images) ? b.images : []).forEach(function (im, k) {
          if (!im || !im.src) { warnings.push(n + '（gallery）の' + (k + 1) + '枚目に src がありません。'); return; }
          imgs.push(im.src);
          if (!im.alt) warnings.push(n + '（gallery）の' + (k + 1) + '枚目に alt（画像の説明）がありません。');
        });
        if (b.columns != null && [2, 3, 4].indexOf(Number(b.columns)) === -1) warnings.push(n + '（gallery）の columns は 2・3・4 のどれかにしてください（自動の列数になります）。');
      }
      if (b.type === 'video') {
        if (!b.url) warnings.push(n + '（video）に url（YouTubeのURL）がありません（何も表示されません）。');
        else if (!youtubeId(b.url)) warnings.push(n + '（video）の url「' + b.url + '」は使えません。YouTubeの動画のURL（https://www.youtube.com/watch?v=… または https://youtu.be/…）にしてください。');
      }
      if (b.type === 'menu') {
        (Array.isArray(b.groups) ? b.groups : []).forEach(function (g) {
          (Array.isArray(g && g.items) ? g.items : []).forEach(function (it) { if (it && it.image) imgs.push(it.image); });
        });
      }
      imgs.forEach(function (s) {
        if (s && !url(s)) warnings.push(n + 'の画像URL「' + s + '」は使えません（https:// から始まるURL、または assets/ の中のファイルにしてください）。');
      });
      if (b.type === 'menu' && !Array.isArray(b.groups)) warnings.push(n + '（menu）に groups（お品書きのグループ）がありません。');
      if (b.type === 'info' && !Array.isArray(b.rows)) warnings.push(n + '（info）に rows（項目の一覧）がありません。');
    });
    if (heroes > 1) warnings.push('hero（トップの大きな見出し）が' + heroes + 'つあります。通常は1つです。');
    if (d.analytics && d.analytics.endpoint && !analyticsEndpoint(d)) warnings.push('analytics.endpoint は https://script.google.com/macros/s/…/exec の形のURLにしてください（アクセスは記録されません）。');
    if (d.analytics && d.analytics.site && analyticsSite(d) !== String(d.analytics.site).trim()) warnings.push('analytics.site は半角の英小文字・数字・-・_ で30文字以内にしてください（「site」になります）。');
    if (d.chat && d.chat.url && !url(d.chat.url)) warnings.push('chat.url は https:// から始まるURLにしてください（チャットは表示されません）。');
    return { errors: errors, warnings: warnings };
  }

  // アクセス記録：送り先は GAS のウェブアプリ（…/macros/s/…/exec）だけ
  const ANALYTICS_RE = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/;
  function analyticsEndpoint(d) {
    const a = d && d.analytics;
    const e = a && typeof a.endpoint === 'string' ? a.endpoint.trim() : '';
    return ANALYTICS_RE.test(e) ? e : '';
  }
  function analyticsSite(d) {
    const s = d && d.analytics && d.analytics.site ? String(d.analytics.site).trim() : '';
    return /^[a-z0-9_-]{1,30}$/.test(s) ? s : 'site';
  }

  // ---------- ブロックごとの描画 ----------
  function chatAvailable(d) {
    return Boolean(d.chat && url(d.chat.url));
  }

  function renderButton(btn, d, cls) {
    if (!btn || !btn.label) return '';
    if (btn.action === 'chat') {
      return chatAvailable(d)
        ? '<button class="' + cls + '" type="button" data-open-chat>' + esc(btn.label) + '</button>'
        : '';
    }
    const href = link(btn.action || btn.url);
    if (!href) return '';
    const ext = /^https:/.test(href) ? ' target="_blank" rel="noopener noreferrer"' : '';
    return '<a class="' + cls + '" href="' + esc(href) + '"' + ext + '>' + esc(btn.label) + '</a>';
  }

  function section(b, i, inner, extraClass) {
    const title = b.title ? '<h2>' + esc(b.title) + '</h2>' : '';
    return '<section id="' + esc(blockId(b, i)) + '" class="blk blk-' + esc(b.type) + (extraClass ? ' ' + extraClass : '') + '">' + title + inner + '</section>';
  }

  const RENDERERS = {
    hero: function (b, i, d) {
      const img = url(b.image);
      return '<div id="' + esc(blockId(b, i)) + '" class="hero' + (img ? ' photo' : '') + '">' +
        (img ? '<img class="hero-bg" src="' + esc(img) + '" alt="" fetchpriority="high">' : '') +
        '<div class="hero-in">' +
        (!img && b.emoji ? '<div class="emoji">' + esc(b.emoji) + '</div>' : '') +
        '<h1>' + esc(b.name) + '</h1>' +
        (b.kana ? '<div class="kana">' + esc(b.kana) + '</div>' : '') +
        (b.catch ? '<p>' + esc(b.catch) + '</p>' : '') +
        renderButton(b.button, d, 'btn') +
        '</div></div>';
    },
    notice: function (b, i) {
      return '<div id="' + esc(blockId(b, i)) + '" class="blk blk-notice notice" role="note">' + esc(b.text) + '</div>';
    },
    text: function (b, i) {
      return section(b, i, paragraphs(b.body));
    },
    image: function (b, i) {
      const src = url(b.src);
      if (!src) return '';
      return section(b, i,
        '<figure class="single"><img src="' + esc(src) + '" alt="' + esc(b.alt) + '" loading="lazy">' +
        (b.caption ? '<figcaption>' + esc(b.caption) + '</figcaption>' : '') + '</figure>');
    },
    split: function (b, i, d) {
      const src = url(b.image);
      const side = b.side === 'right' ? 'right' : 'left';
      const fig = src ? '<figure><img src="' + esc(src) + '" alt="' + esc(b.alt) + '" loading="lazy"></figure>' : '';
      const btn = renderButton(b.button, d, 'btn');
      const paras = paragraphs(b.body);
      const text = (b.heading || paras || btn)
        ? '<div class="splitText">' + (b.heading ? '<h3>' + esc(b.heading) + '</h3>' : '') + paras + btn + '</div>'
        : '';
      if (!fig && !text) return '';
      return section(b, i, '<div class="split ' + (fig && text ? 'side-' + side : 'single') + '">' + fig + text + '</div>');
    },
    gallery: function (b, i) {
      const items = (Array.isArray(b.images) ? b.images : []).map(function (im) {
        const src = url(im && im.src);
        return src ? '<figure><img src="' + esc(src) + '" alt="' + esc(im.alt) + '" loading="lazy"></figure>' : '';
      }).join('');
      const cols = [2, 3, 4].indexOf(Number(b.columns)) !== -1 ? ' cols-' + Number(b.columns) : '';
      return items ? section(b, i, '<div class="gallery' + cols + '">' + items + '</div>') : '';
    },
    video: function (b, i) {
      const id = youtubeId(b.url);
      if (!id) return '';
      return section(b, i,
        '<figure class="video"><div class="videoBox"><iframe src="https://www.youtube-nocookie.com/embed/' + id + '" title="' + esc(b.caption || b.title || '動画') + '" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen"></iframe></div>' +
        (b.caption ? '<figcaption>' + esc(b.caption) + '</figcaption>' : '') + '</figure>');
    },
    menu: function (b, i) {
      const groups = (Array.isArray(b.groups) ? b.groups : []).map(function (g) {
        const items = (Array.isArray(g && g.items) ? g.items : []).map(function (it) {
          const im = url(it && it.image);
          const thumb = im ? '<img class="thumb" src="' + esc(im) + '" alt="' + esc(it.name) + '" loading="lazy">' : '';
          return '<div class="item' + (im ? ' hasImg' : '') + '"><div class="itemMain">' + thumb + '<div><div class="name">' + esc(it && it.name) + '</div>' +
            (it && it.desc ? '<div class="desc">' + esc(it.desc) + '</div>' : '') +
            '</div></div><div class="price">' + esc(it && it.price) + '</div></div>';
        }).join('');
        return '<div class="menuGroup">' + (g && g.cat ? '<h3>' + esc(g.cat) + '</h3>' : '') + items + '</div>';
      }).join('');
      return section(b, i, groups);
    },
    info: function (b, i) {
      const rows = (Array.isArray(b.rows) ? b.rows : []).map(function (r) {
        return '<tr><th>' + esc(Array.isArray(r) ? r[0] : '') + '</th><td>' + esc(Array.isArray(r) ? r[1] : '') + '</td></tr>';
      }).join('');
      return section(b, i, '<table class="info">' + rows + '</table>');
    },
    button: function (b, i, d) {
      const html = renderButton(b, d, 'btn');
      return html ? '<section id="' + esc(blockId(b, i)) + '" class="blk blk-button center">' + html + '</section>' : '';
    }
  };

  // アクセス記録のスクリプト（ページを開いた・チャットを開いた・電話を押した、の3つだけを送る。個人を特定する情報は送らない）
  const ANALYTICS_SCRIPT = "(function(){try{var sc=document.currentScript;if(!sc)return;var E=sc.getAttribute('data-e'),S=sc.getAttribute('data-s')||'site';" +
    "var ls=null;try{ls=window.localStorage;}catch(e){}" +
    "if(/[?&]notrack=1/.test(location.search)){try{ls&&ls.setItem('sa_off','1');}catch(e){}}" +
    "try{if(ls&&ls.getItem('sa_off')==='1')return;}catch(e){}" +
    "if(navigator.doNotTrack==='1'||/^(localhost|127\\.)/.test(location.hostname))return;" +
    "var v='',n=0;try{v=ls.getItem('sa_v')||'';if(!v){v=Math.random().toString(36).slice(2,12);ls.setItem('sa_v',v);n=1;}}catch(e){}" +
    "var r='';try{if(document.referrer){var h=new URL(document.referrer).hostname;if(h&&h!==location.hostname)r=h;}}catch(e){}" +
    "function send(ev){try{var q='track=1&s='+encodeURIComponent(S)+'&ev='+ev+'&p='+encodeURIComponent(location.pathname)+'&r='+encodeURIComponent(r)+'&d='+(window.innerWidth<700?'m':'p')+'&v='+encodeURIComponent(v)+'&n='+(ev==='view'?n:0);(new Image()).src=E+'?'+q;}catch(e){}}" +
    "send('view');" +
    "document.addEventListener('click',function(e){var t=e.target&&e.target.closest?e.target.closest('a,button'):null;if(!t)return;" +
    "if(t.id==='chatFab'||t.hasAttribute('data-open-chat'))send('chat');else if(t.tagName==='A'&&/^tel:/.test(t.getAttribute('href')||''))send('tel');});" +
    "}catch(e){}})();";

  // ページの本文（<body>の中身のうち、ブロック部分）
  function renderBody(d) {
    return (d.blocks || []).map(function (b, i) {
      const f = b && RENDERERS[b.type];
      return f ? f(b, i, d) : '';
    }).join('\n');
  }

  function renderNav(d) {
    const links = (d.blocks || []).map(function (b, i) {
      return b && b.nav ? '<a href="#' + esc(blockId(b, i)) + '">' + esc(b.nav) + '</a>' : '';
    }).join('');
    return links ? '<nav>' + links + '</nav>' : '';
  }

  function renderJsonLd(d, title) {
    const s = d.seo;
    if (!s || typeof s !== 'object') return '';
    const o = {
      '@context': 'https://schema.org',
      '@type': LD_TYPES.indexOf(s.businessType) !== -1 ? s.businessType : 'LocalBusiness',
      name: String(s.name || title)
    };
    if (s.telephone) o.telephone = String(s.telephone);
    if (s.address) o.address = String(s.address);
    if (Array.isArray(s.openingHours) && s.openingHours.length) o.openingHours = s.openingHours.map(String);
    if (s.priceRange) o.priceRange = String(s.priceRange);
    const m = d.meta || {};
    if (url(m.siteUrl)) o.url = url(m.siteUrl);
    if (url(s.image)) o.image = url(s.image);
    return '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>';
  }

  const CHAT_SCRIPT = "(function(){var fab=document.getElementById('chatFab');if(!fab)return;" +
    "var panel=document.getElementById('chatPanel'),body=document.getElementById('chatBody'),built=false;" +
    "function open(){if(!built){var f=document.createElement('iframe');f.src=fab.getAttribute('data-url');f.title='チャット';body.appendChild(f);built=true;}panel.classList.add('show');}" +
    "fab.addEventListener('click',function(){if(panel.classList.contains('show')){panel.classList.remove('show');}else{open();}});" +
    "document.getElementById('chatClose').addEventListener('click',function(){panel.classList.remove('show');});" +
    "var btns=document.querySelectorAll('[data-open-chat]');for(var i=0;i<btns.length;i++){btns[i].addEventListener('click',open);}})();";

  // ページ全体（完成したHTML）
  function renderPage(d) {
    const meta = d.meta || {};
    const header = d.header || {};
    const hero = (d.blocks || []).find(function (b) { return b && b.type === 'hero'; }) || {};
    const siteName = String(header.name || hero.name || 'ホームページ');
    const title = String(meta.title || siteName);
    const desc = String(meta.description || hero.catch || '');
    const th = Object.assign({}, DEFAULT_THEME, d.theme || {});
    const css = ':root{' +
      '--bg:' + color(th.bg, DEFAULT_THEME.bg) + ';' +
      '--ink:' + color(th.ink, DEFAULT_THEME.ink) + ';' +
      '--accent:' + color(th.accent, DEFAULT_THEME.accent) + ';' +
      '--dark:' + color(th.dark, DEFAULT_THEME.dark) + ';' +
      '--soft:' + color(th.soft, DEFAULT_THEME.soft) + ';' +
      '--head:' + color(th.head, color(th.dark, DEFAULT_THEME.dark)) + ';}';
    const ogImage = url(meta.ogImage) || url(hero.image);
    const siteUrl = url(meta.siteUrl);
    const chat = chatAvailable(d);

    const head = [
      '<meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width, initial-scale=1">',
      '<title>' + esc(title) + '</title>',
      desc ? '<meta name="description" content="' + esc(desc) + '">' : '',
      meta.noindex ? '<meta name="robots" content="noindex, nofollow">' : '',
      siteUrl ? '<link rel="canonical" href="' + esc(siteUrl) + '">' : '',
      '<meta property="og:type" content="website">',
      '<meta property="og:title" content="' + esc(title) + '">',
      desc ? '<meta property="og:description" content="' + esc(desc) + '">' : '',
      ogImage ? '<meta property="og:image" content="' + esc(ogImage) + '">' : '',
      siteUrl ? '<meta property="og:url" content="' + esc(siteUrl) + '">' : '',
      '<link rel="stylesheet" href="style.css">',
      '<style>' + css + '</style>',
      renderJsonLd(d, title)
    ].filter(Boolean).join('\n');

    const chatHtml = chat
      ? '<button id="chatFab" type="button" aria-label="チャットを開く" data-url="' + esc(url(d.chat.url)) + '">💬</button>\n' +
        '<div id="chatPanel"><div class="bar"><span>' + esc(d.chat.title || (siteName + ' チャット')) + '</span>' +
        '<button id="chatClose" type="button" aria-label="閉じる">✕</button></div><div id="chatBody"></div></div>\n' +
        '<script>' + CHAT_SCRIPT + '</script>'
      : '';
    const ae = analyticsEndpoint(d);
    const analyticsHtml = ae
      ? '\n<script data-e="' + esc(ae) + '" data-s="' + esc(analyticsSite(d)) + '">' + ANALYTICS_SCRIPT + '</script>'
      : '';

    return '<!DOCTYPE html>\n<html lang="' + esc(meta.lang || 'ja') + '">\n<head>\n' + head + '\n</head>\n<body>\n' +
      '<header class="nav"><div class="logo">' + esc(siteName) + '</div>' + renderNav(d) + '</header>\n' +
      '<main>\n' + renderBody(d) + '\n</main>\n' +
      (d.footer ? '<footer>' + esc(d.footer) + '</footer>\n' : '') +
      chatHtml + analyticsHtml + '\n</body>\n</html>\n';
  }

  return {
    BLOCK_TYPES: BLOCK_TYPES,
    youtubeId: youtubeId,
    esc: esc, url: url, link: link,
    validate: validate, renderBody: renderBody, renderPage: renderPage
  };
});
