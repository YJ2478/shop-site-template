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

  const BLOCK_TYPES = ['hero', 'notice', 'text', 'image', 'split', 'gallery', 'video', 'map', 'affiliate', 'share', 'posts', 'menu', 'info', 'button'];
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
  // Googleマップの埋め込み：公式の「地図を埋め込む」のURL（google.com/maps/embed?pb=…）だけ通す。
  // コードを丸ごと貼られても、src の中身を取り出して同じ検査をする
  function mapEmbedUrl(v) {
    let s = String(v == null ? '' : v).trim();
    const m = s.match(/<iframe[^>]*\ssrc\s*=\s*["']([^"']+)["']/i);
    if (m) s = m[1].trim();
    return s.length <= 2000 && /^https:\/\/www\.google\.com\/maps\/embed\?pb=[A-Za-z0-9!%._~:;,=+\-\/*]+$/.test(s) ? s : '';
  }
  // 広告（アフィリエイト）などの外部リンクは https:// だけ
  function httpsUrl(v) { const u = url(v); return /^https:/.test(u) ? u : ''; }
  const AD_REL = 'sponsored nofollow noopener noreferrer';
  const AD_NOTE = '※このコーナーには広告（アフィリエイトリンク）が含まれます。リンク先でご購入・お申し込みされると、当サイトに紹介料が入ることがあります。';
  // アイコンの図形は Simple Icons（CC0・パブリックドメイン）のものです。[キー, 表示名, ブランド色, 図形]
  const SOCIALS = [
    ['instagram', 'Instagram', '#FF0069', 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077'],
    ['x', 'X', '#000000', 'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z'],
    ['youtube', 'YouTube', '#FF0000', 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z'],
    ['facebook', 'Facebook', '#0866FF', 'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z'],
    ['line', 'LINE', '#00C300', 'M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314'],
    ['tiktok', 'TikTok', '#000000', 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z'],
    ['linkedin', 'LinkedIn', '#0A66C2', 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z'],
    ['threads', 'Threads', '#000000', 'M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z']
  ];
  function socialHtml(d) {
    const sc = d.social && typeof d.social === 'object' ? d.social : {};
    return SOCIALS.map(function (p) {
      const u = httpsUrl(sc[p[0]]);
      return u ? '<a class="soc soc-' + p[0] + '" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer me" aria-label="' + p[1] + '" title="' + p[1] + '" style="--bc:' + p[2] + '">' +
        '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" d="' + p[3] + '"/></svg></a>' : '';
    }).join('');
  }
  function shareBar() {
    return '<div class="shareBar"><span class="shareLabel">共有する</span>' +
      '<a data-k="x" href="https://twitter.com/intent/tweet" target="_blank" rel="noopener noreferrer">X</a>' +
      '<a data-k="line" href="https://social-plugins.line.me/lineit/share" target="_blank" rel="noopener noreferrer">LINE</a>' +
      '<a data-k="fb" href="https://www.facebook.com/sharer/sharer.php" target="_blank" rel="noopener noreferrer">Facebook</a>' +
      '<button type="button" data-k="copy">リンクをコピー</button>' +
      '<button type="button" data-k="native" hidden>📱 アプリで共有（Instagramなど）</button></div>';
  }
  const SHARE_SCRIPT = "(function(){try{var u=location.href.split('#')[0],t=document.title,eu=encodeURIComponent(u),et=encodeURIComponent(t);" +
    "var bars=document.querySelectorAll('.shareBar');for(var i=0;i<bars.length;i++){(function(b){" +
    "var x=b.querySelector('[data-k=x]'),l=b.querySelector('[data-k=line]'),f=b.querySelector('[data-k=fb]'),c=b.querySelector('[data-k=copy]'),n=b.querySelector('[data-k=native]');" +
    "if(x)x.href='https://twitter.com/intent/tweet?url='+eu+'&text='+et;" +
    "if(l)l.href='https://social-plugins.line.me/lineit/share?url='+eu;" +
    "if(f)f.href='https://www.facebook.com/sharer/sharer.php?u='+eu;" +
    "if(c)c.addEventListener('click',function(){function ok(){c.textContent='コピーしました ✔';setTimeout(function(){c.textContent='リンクをコピー';},2500);}" +
    "try{navigator.clipboard.writeText(u).then(ok,function(){window.prompt('コピーしてください',u);});}catch(e){window.prompt('コピーしてください',u);}});" +
    "if(n&&navigator.share){n.hidden=false;n.addEventListener('click',function(){try{navigator.share({title:t,url:u});}catch(e){}});}" +
    "})(bars[i]);}}catch(e){}})();";
  function mapQuery(b) { return typeof b.address === 'string' ? b.address.replace(/\s+/g, ' ').trim().slice(0, 200) : ''; }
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
  function slugOk(v) { return /^[a-z0-9][a-z0-9-]{0,59}$/.test(String(v == null ? '' : v)); }
  function validDate(v) {
    const m = String(v == null ? '' : v).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return false;
    const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    return dt.getUTCFullYear() === Number(m[1]) && dt.getUTCMonth() === Number(m[2]) - 1 && dt.getUTCDate() === Number(m[3]);
  }
  function dateJa(v) {
    if (!validDate(v)) return '';
    const m = String(v).split('-');
    return Number(m[0]) + '年' + Number(m[1]) + '月' + Number(m[2]) + '日';
  }
  // 公開する記事（下書き・題名なし・slugが不正または重複のものは除く）。新しい順。
  function publicPosts(d) {
    const seen = {};
    const out = [];
    (Array.isArray(d && d.posts) ? d.posts : []).forEach(function (p, idx) {
      if (!p || typeof p !== 'object' || Array.isArray(p) || p.draft || !p.title || !slugOk(p.slug) || seen[p.slug]) return;
      seen[p.slug] = true;
      out.push({ p: p, idx: idx, date: validDate(p.date) ? p.date : '' });
    });
    out.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : a.idx - b.idx; });
    return out.map(function (o) { return o.p; });
  }
  function postCard(p) {
    const im = url(p.image);
    const dj = dateJa(p.date);
    return '<a class="postCard" href="posts/' + esc(p.slug) + '/">' +
      (im ? '<div class="pImg"><img src="' + esc(im) + '" alt="" loading="lazy"></div>' : '') +
      '<div class="pTxt">' + (dj ? '<time datetime="' + esc(p.date) + '">' + esc(dj) + '</time>' : '') +
      '<div class="pTitle">' + esc(p.title) + '</div>' +
      (p.summary ? '<div class="pSum">' + esc(p.summary) + '</div>' : '') + '</div></a>';
  }
  function renderPostHeader(p) {
    const dj = dateJa(p.date);
    return '<header class="postHead">' + (dj ? '<time datetime="' + esc(p.date) + '">' + esc(dj) + '</time>' : '') + '<h1>' + esc(p.title) + '</h1></header>';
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
    function checkBlock(b, i, prefix, inPost, ids) {
      const n = prefix + (i + 1) + '番目のブロック';
      if (!b || typeof b !== 'object' || Array.isArray(b)) { errors.push(n + 'が { } の形ではありません。'); return; }
      if (BLOCK_TYPES.indexOf(b.type) === -1) {
        errors.push(n + 'の type「' + b.type + '」は使えません。使える種類：' + BLOCK_TYPES.join('、'));
        return;
      }
      if (b.type === 'hero') { if (inPost) warnings.push(n + 'の hero（トップの大きな見出し）は、記事の中では表示されません。'); else heroes++; }
      if (b.type === 'posts' && inPost) warnings.push(n + 'の posts（記事一覧）は、記事の中では表示されません。');
      if (b.type === 'posts' && b.count != null && b.count !== 0 && [3, 6, 9, 12].indexOf(Number(b.count)) === -1) warnings.push(n + '（posts）の count は 3・6・9・12 のどれか（0 なら全部）にしてください（全部表示になります）。');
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
      if (b.type === 'map') {
        if (!mapQuery(b) && !String(b.embed || '').trim()) warnings.push(n + '（map）に address（住所または店名）がありません（何も表示されません）。');
        else if (String(b.embed || '').trim() && !mapEmbedUrl(b.embed)) warnings.push(n + '（map）の embed は使えません。Googleマップの「共有」→「地図を埋め込む」で出るコード（https://www.google.com/maps/embed?pb=… のURL）にしてください。' + (mapQuery(b) ? '（今は address で検索した地図を表示します）' : ''));
      }
      if (b.type === 'affiliate') {
        const its = Array.isArray(b.items) ? b.items : [];
        if (!its.length) warnings.push(n + '（affiliate）に items（紹介する商品）がありません（何も表示されません）。');
        its.forEach(function (it, k) {
          const m = n + '（affiliate）の' + (k + 1) + 'つ目';
          if (!it || typeof it !== 'object') { warnings.push(m + 'が { } の形ではありません。'); return; }
          if (!it.name) warnings.push(m + 'に name（商品名）がありません（表示されません）。');
          if (!it.url) warnings.push(m + 'に url（広告のリンク先）がありません（表示されません）。');
          else if (!httpsUrl(it.url)) warnings.push(m + 'の url は https:// から始まるURLにしてください（表示されません）。');
          if (it.image) imgs.push(it.image);
        });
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
    }
    d.blocks.forEach(function (b, i) { checkBlock(b, i, '', false, ids); });
    if (d.posts != null && !Array.isArray(d.posts)) warnings.push('"posts"（記事の一覧）は [ ] の形にしてください（記事は表示されません）。');
    const slugs = {};
    (Array.isArray(d.posts) ? d.posts : []).forEach(function (p, k) {
      const pn = (k + 1) + '番目の記事';
      if (!p || typeof p !== 'object' || Array.isArray(p)) { warnings.push(pn + 'が { } の形ではありません。'); return; }
      const label = pn + (p.title ? '「' + String(p.title).slice(0, 20) + '」' : '');
      if (!p.title) warnings.push(pn + 'に title（題名）がありません（公開されません）。');
      if (!slugOk(p.slug)) warnings.push(label + 'の slug は、半角の英小文字・数字・-（先頭は英数字）で60文字以内にしてください（公開されません）。');
      else if (slugs[p.slug]) warnings.push(label + 'の slug「' + p.slug + '」が重複しています（後の記事は公開されません）。');
      slugs[p.slug] = true;
      if (p.date && !validDate(p.date)) warnings.push(label + 'の date は 2026-12-31 の形にしてください。');
      if (p.comments === true && !analyticsEndpoint(d)) warnings.push(label + 'のコメントは、ページ設定の「記録の送り先URL」を入れると使えます（今はコメント欄が出ません）。');
      if (p.image && !url(p.image)) warnings.push(label + 'の image URL「' + p.image + '」は使えません（https:// から始まるURL、または assets/ の中のファイルにしてください）。');
      if (!Array.isArray(p.blocks) || !p.blocks.length) { warnings.push(label + 'に blocks（本文）がありません。'); return; }
      p.blocks.forEach(function (b, i) { checkBlock(b, i, '記事' + (k + 1) + 'の', true, {}); });
    });
    if (heroes > 1) warnings.push('hero（トップの大きな見出し）が' + heroes + 'つあります。通常は1つです。');
    if (d.analytics && d.analytics.endpoint && !analyticsEndpoint(d)) warnings.push('analytics.endpoint は https://script.google.com/macros/s/…/exec の形のURLにしてください（アクセスは記録されません）。');
    if (d.analytics && d.analytics.site && analyticsSite(d) !== String(d.analytics.site).trim()) warnings.push('analytics.site は半角の英小文字・数字・-・_ で30文字以内にしてください（「site」になります）。');
    if (d.header && Array.isArray(d.header.links)) d.header.links.forEach(function (l, k) {
      if (!l || !l.label || !link(l.url)) warnings.push('header.links の' + (k + 1) + '番目は、label（名前）と、正しい url（https://… / tel:… / #…）が必要です（表示されません）。');
    });
    if (d.header && d.header.links && d.header.links.length > 5) warnings.push('header.links は5つまでです（6つ目以降は表示されません）。');
    if (d.header && d.header.logo && !url(d.header.logo)) warnings.push('header.logo は https:// から始まるURL、または assets/ の中のファイルにしてください（店名の文字を表示します）。');
    if (d.header && d.header.cta && d.header.cta.label && !renderButton(d.header.cta, d, 'x')) warnings.push('header.cta（上の帯のボタン）の行き先が使えません（ボタンは出ません）。');
    SOCIALS.forEach(function (p) {
      const v = d.social && d.social[p[0]];
      if (v && !httpsUrl(v)) warnings.push('social.' + p[0] + ' は https:// から始まるURLにしてください（表示されません）。');
    });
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

  // コメント欄：記事の comments が true で、送り先URL（analytics.endpoint）があるときだけ出す
  function commentsOn(d, p) { return !!(p && p.comments === true && analyticsEndpoint(d)); }
  const COMMENTS_SCRIPT = "(function(){try{ var box=document.getElementById('comments');if(!box)return; var E=box.getAttribute('data-e'),P=box.getAttribute('data-p'); var list=box.querySelector('.cmList'),f=box.querySelector('form'),msg=box.querySelector('.cmMsg'),btn=f.querySelector('button[type=submit]'),rl=box.querySelector('.cmReplying'); var t0=Date.now(),rp=''; function say(t,bad){msg.textContent=t;msg.className='cmMsg'+(bad?' bad':'');} function setReply(id,name){ rp=id||'';rl.textContent=''; if(!rp){rl.hidden=true;return;} rl.hidden=false; var s=document.createElement('span');s.textContent=name+' さんへの返信'; var c=document.createElement('button');c.type='button';c.className='cmCancel';c.textContent='やめる';c.onclick=function(){setReply('');}; rl.appendChild(s);rl.appendChild(c); } function mk(it,isReply){ var d=document.createElement('div');d.className='cmItem'+(isReply?' cmReply':'')+(it.s?' cmShop':''); var h=document.createElement('div');h.className='cmHead'; var b=document.createElement('b');b.textContent=String(it.n||'匿名'); if(it.s){var g=document.createElement('span');g.className='cmBadge';g.textContent='お店';b.appendChild(g);} var tm=document.createElement('time');tm.textContent=String(it.d||''); h.appendChild(b);h.appendChild(tm); var x=document.createElement('div');x.className='cmText';x.textContent=String(it.t||''); var a=document.createElement('button');a.type='button';a.className='cmReplyBtn';a.textContent='返信する'; a.onclick=function(){setReply(it.r||it.i,String(it.n||'匿名'));f.scrollIntoView({behavior:'smooth',block:'center'});try{f.elements.cmText.focus();}catch(e){}}; d.appendChild(h);d.appendChild(x);d.appendChild(a);return d; } function show(items){ list.textContent='';items=items||[]; var tops=items.filter(function(x){return !x.r;}); if(!tops.length){var e=document.createElement('div');e.className='cmEmpty';e.textContent='まだコメントはありません。';list.appendChild(e);return;} tops.forEach(function(it){ list.appendChild(mk(it,false)); var rs=items.filter(function(x){return x.r===it.i;}); if(rs.length){var w=document.createElement('div');w.className='cmReplies';rs.forEach(function(r){w.appendChild(mk(r,true));});list.appendChild(w);} }); } try{fetch(E+'?comments='+encodeURIComponent(P)).then(function(r){return r.json();}).then(function(j){show(j&&j.ok?j.items:[]);}).catch(function(){show([]);});}catch(e){show([]);} var vid='';try{vid=localStorage.getItem('sa_v')||'';}catch(e){} f.addEventListener('submit',function(ev){ev.preventDefault(); var n=f.elements.cmName.value.replace(/\\s+/g,' ').trim(),t=f.elements.cmText.value.trim(),hp=f.elements.website.value; if(hp)return; if(!t){say('コメントを入力してください。',1);return;} if(t.length>200){say('コメントは200文字までです。',1);return;} if(n.length>20){say('お名前は20文字までです。',1);return;} if(/(https?:|www\\.|@)/i.test(t+' '+n)){say('リンクやメールアドレスは書けません。',1);return;} var last=0;try{last=Number(localStorage.getItem('sc_last')||0);}catch(e){} if(Date.now()-last<30000){say('続けて送るときは、少し時間をおいてください。',1);return;} btn.disabled=true;say('送信中…'); var u=E+'?comment=1&p='+encodeURIComponent(P)+'&n='+encodeURIComponent(n)+'&t='+encodeURIComponent(t)+'&v='+encodeURIComponent(vid)+'&e='+Math.round((Date.now()-t0)/1000)+(rp?'&r='+encodeURIComponent(rp):''); fetch(u,{mode:'no-cors'}).then(function(){try{localStorage.setItem('sc_last',String(Date.now()));}catch(e){}f.reset();setReply('');say('送信しました。確認してから表示されます。');setTimeout(function(){btn.disabled=false;},5000);}).catch(function(){btn.disabled=false;say('送信できませんでした。しばらくしてからもう一度お試しください。',1);}); }); }catch(e){}})();";
  function renderCommentsSection(d, p) {
    return '<section class="comments" id="comments" data-e="' + esc(analyticsEndpoint(d)) + '" data-p="' + esc(p.slug) + '">' +
      '<h2>コメント</h2><div class="cmList"><div class="cmEmpty">読み込み中…</div></div>' +
      '<form class="cmForm" autocomplete="off"><div class="cmReplying" hidden></div><input type="text" name="cmName" maxlength="20" placeholder="お名前（ニックネーム可・なくても可）">' +
      '<textarea name="cmText" rows="4" maxlength="200" placeholder="コメントを書く（200文字まで）"></textarea>' +
      '<input type="text" name="website" class="cmHp" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<div class="cmNote">お名前とコメントだけを記録します。確認してから表示します。リンクやメールアドレスは書けません。</div>' +
      '<button type="submit">コメントを送る</button><div class="cmMsg" role="status"></div></form></section>';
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
    const isHttps = /^https:/.test(href);
    const ad = btn.ad === true && isHttps;
    const ext = isHttps ? ' target="_blank" rel="' + (ad ? AD_REL : 'noopener noreferrer') + '"' : '';
    return '<a class="' + cls + '" href="' + esc(href) + '"' + ext + '>' + esc(btn.label) + (ad ? ' <small class="adTag">広告</small>' : '') + '</a>';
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
    map: function (b, i) {
      const q = mapQuery(b);
      const src = mapEmbedUrl(b.embed) || (q ? 'https://www.google.com/maps?q=' + encodeURIComponent(q) + '&output=embed&hl=ja' : '');
      if (!src) return '';
      const link = q ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q) : '';
      return section(b, i,
        '<figure class="map"><div class="mapBox"><iframe src="' + esc(src) + '" title="' + esc(b.caption || b.title || '地図') + '" loading="lazy" allowfullscreen referrerpolicy="no-referrer-when-downgrade"></iframe></div>' +
        (b.caption ? '<figcaption>' + esc(b.caption) + '</figcaption>' : '') +
        (link ? '<p class="mapLink"><a class="btn" href="' + esc(link) + '" target="_blank" rel="noopener">Googleマップで開く（経路を調べる）</a></p>' : '') + '</figure>');
    },
    posts: function (b, i, d) {
      const all = publicPosts(d);
      if (!all.length) return '';
      const n = [3, 6, 9, 12].indexOf(Number(b.count)) !== -1 ? Number(b.count) : 0;
      const shown = n ? all.slice(0, n) : all;
      const more = n && all.length > n ? '<p class="postMore"><a class="btn" href="blog/">記事をすべて見る</a></p>' : '';
      return section(b, i, '<div class="postList">' + shown.map(postCard).join('') + '</div>' + more);
    },
    affiliate: function (b, i) {
      const items = (Array.isArray(b.items) ? b.items : []).filter(function (it) { return it && typeof it === 'object' && it.name && httpsUrl(it.url); });
      if (!items.length) return '';
      const note = typeof b.note === 'string' && b.note.trim() ? b.note.trim() : AD_NOTE;
      const cards = items.map(function (it) {
        const img = url(it.image);
        return '<div class="adCard">' + (img ? '<img src="' + esc(img) + '" alt="' + esc(it.name) + '" loading="lazy">' : '') +
          '<div class="adBody"><span class="adBadge">広告</span><h3>' + esc(it.name) + '</h3>' +
          (it.shop ? '<div class="adShop">' + esc(it.shop) + '</div>' : '') +
          (it.text ? '<p>' + esc(it.text) + '</p>' : '') +
          '<a class="btn" href="' + esc(httpsUrl(it.url)) + '" target="_blank" rel="' + AD_REL + '">' + esc(it.button || '詳しく見る') + '</a></div></div>';
      }).join('');
      return section(b, i, '<p class="adNote">' + esc(note) + '</p><div class="adList">' + cards + '</div>');
    },
    share: function (b, i) {
      return section(b, i, shareBar());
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
    "var nt=location.search.match(/[?&]notrack=([01])/);if(nt){try{if(nt[1]==='1'){ls&&ls.setItem('sa_off','1');}else{ls&&ls.removeItem('sa_off');}}catch(e){}" +
    "try{var m=document.createElement('div');m.textContent=nt[1]==='1'?'この端末のアクセスは数えない設定にしました':'この端末のアクセスを数える設定に戻しました';m.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#2b2540;color:#fff;padding:10px 16px;border-radius:8px;font:14px sans-serif;z-index:99999';document.body.appendChild(m);setTimeout(function(){m.remove();},4000);}catch(e){}}" +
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

  // ブログへのリンク（公開できる記事があるときだけ、上の帯に出す）
  function blogNavName(d) {
    const n = d.blog && typeof d.blog.nav === 'string' ? d.blog.nav.trim() : 'ブログ';
    return publicPosts(d).length ? n : '';
  }
  function blogTitle(d) {
    return d.blog && typeof d.blog.title === 'string' && d.blog.title.trim() ? d.blog.title.trim() : 'ブログ';
  }

  // ページの外枠（上の帯・下の帯・チャット・アクセス記録）。トップ・記事・記事一覧で共通
  // o: { title, desc, canonical, ogImage, ogType, base, ld, nav, main, logoLink }
  function shell(d, o) {
    const meta = d.meta || {};
    const header = d.header || {};
    const hero = (d.blocks || []).find(function (b) { return b && b.type === 'hero'; }) || {};
    const siteName = String(header.name || hero.name || 'ホームページ');
    const th = Object.assign({}, DEFAULT_THEME, d.theme || {});
    const css = ':root{' +
      '--bg:' + color(th.bg, DEFAULT_THEME.bg) + ';' +
      '--ink:' + color(th.ink, DEFAULT_THEME.ink) + ';' +
      '--accent:' + color(th.accent, DEFAULT_THEME.accent) + ';' +
      '--dark:' + color(th.dark, DEFAULT_THEME.dark) + ';' +
      '--soft:' + color(th.soft, DEFAULT_THEME.soft) + ';' +
      '--head:' + color(th.head, color(th.dark, DEFAULT_THEME.dark)) + ';}';
    const chat = chatAvailable(d);

    const head = [
      '<meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width, initial-scale=1">',
      o.base ? '<base href="' + esc(o.base) + '">' : '',
      '<title>' + esc(o.title) + '</title>',
      o.desc ? '<meta name="description" content="' + esc(o.desc) + '">' : '',
      meta.noindex ? '<meta name="robots" content="noindex, nofollow">' : '',
      o.canonical ? '<link rel="canonical" href="' + esc(o.canonical) + '">' : '',
      '<meta property="og:type" content="' + esc(o.ogType || 'website') + '">',
      '<meta property="og:title" content="' + esc(o.title) + '">',
      o.desc ? '<meta property="og:description" content="' + esc(o.desc) + '">' : '',
      o.ogImage ? '<meta property="og:image" content="' + esc(/^assets\//.test(o.ogImage) && siteBase(d) ? siteBase(d) + o.ogImage : o.ogImage) + '">' : '',
      o.canonical ? '<meta property="og:url" content="' + esc(o.canonical) + '">' : '',
      '<link rel="stylesheet" href="style.css">',
      '<style>' + css + '</style>',
      o.ld || ''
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
    const logoImg = url(header.logo);
    const logoInner = logoImg ? '<img class="logoImg" src="' + esc(logoImg) + '" alt="' + esc(siteName) + '">' : esc(siteName);
    const logo = o.logoLink ? '<div class="logo"><a href="./">' + logoInner + '</a></div>' : '<div class="logo">' + logoInner + '</div>';
    const extra = (Array.isArray(header.links) ? header.links : []).slice(0, 5).map(function (l) {
      const h = l && l.label ? link(l.url) : '';
      return h ? '<a href="' + esc(h) + '"' + (/^https:/.test(h) ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + esc(l.label) + '</a>' : '';
    }).join('');
    let navHtml = o.nav || '';
    if (extra) navHtml = navHtml ? navHtml.replace('</nav>', extra + '</nav>') : '<nav>' + extra + '</nav>';
    const cta = renderButton(header.cta, d, 'btn navCta');
    const soc = socialHtml(d);
    const shareTail = String(o.main).indexOf('class="shareBar"') !== -1 ? '\n<script>' + SHARE_SCRIPT + '</script>' : '';

    return '<!DOCTYPE html>\n<html lang="' + esc(meta.lang || 'ja') + '">\n<head>\n' + head + '\n</head>\n<body>\n' +
      '<header class="nav' + (header.static === true ? ' navStatic' : '') + '">' + logo + navHtml + cta + '</header>\n' +
      '<main>\n' + o.main + '\n</main>\n' +
      (d.footer || soc ? '<footer>' + (soc ? '<div class="social">' + soc + '</div>' : '') + esc(d.footer || '') + '</footer>\n' : '') +
      chatHtml + shareTail + (o.tail || '') + analyticsHtml + '\n</body>\n</html>\n';
  }

  function siteNameOf(d) {
    const hero = (d.blocks || []).find(function (b) { return b && b.type === 'hero'; }) || {};
    return String((d.header && d.header.name) || hero.name || 'ホームページ');
  }
  function siteBase(d) {
    const u = url((d.meta || {}).siteUrl);
    return u ? u.replace(/\/?$/, '/') : '';
  }

  // トップページ（完成したHTML）
  function renderPage(d) {
    const meta = d.meta || {};
    const hero = (d.blocks || []).find(function (b) { return b && b.type === 'hero'; }) || {};
    const siteName = siteNameOf(d);
    const title = String(meta.title || siteName);
    const bn = blogNavName(d);
    let nav = renderNav(d);
    if (bn) {
      const link = '<a href="blog/">' + esc(bn) + '</a>';
      nav = nav ? nav.replace('</nav>', link + '</nav>') : '<nav>' + link + '</nav>';
    }
    return shell(d, {
      title: title,
      desc: String(meta.description || hero.catch || ''),
      canonical: url(meta.siteUrl),
      ogImage: url(meta.ogImage) || url(hero.image),
      ogType: 'website',
      ld: renderJsonLd(d, title),
      nav: nav,
      main: renderBody(d)
    });
  }

  // 記事のページ
  function renderPostPage(d, post) {
    const siteName = siteNameOf(d);
    const base = siteBase(d);
    const body = (Array.isArray(post.blocks) ? post.blocks : []).map(function (b, i) {
      if (!b || typeof b !== 'object' || b.type === 'hero' || b.type === 'posts') return '';
      const f = RENDERERS[b.type];
      return f ? f(b, i, d) : '';
    }).join('\n');
    const img = url(post.image);
    const o = {
      '@context': 'https://schema.org', '@type': 'BlogPosting',
      headline: String(post.title), inLanguage: String((d.meta || {}).lang || 'ja')
    };
    if (validDate(post.date)) o.datePublished = post.date;
    if (img) o.image = img;
    if (base) o.mainEntityOfPage = base + 'posts/' + post.slug + '/';
    const bn = (d.blog && typeof d.blog.nav === 'string' && d.blog.nav.trim()) || 'ブログ';
    return shell(d, {
      title: String(post.title) + ' | ' + siteName,
      desc: String(post.summary || ''),
      canonical: base ? base + 'posts/' + post.slug + '/' : '',
      ogImage: img || url(((d.blocks || []).find(function (b) { return b && b.type === 'hero'; }) || {}).image),
      ogType: 'article',
      base: '../../',
      logoLink: true,
      ld: '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>',
      nav: '<nav><a href="./">トップ</a><a href="blog/">' + esc(bn) + '</a></nav>',
      tail: commentsOn(d, post) ? '\n<script>' + COMMENTS_SCRIPT + '</script>' : '',
      main: '<article class="post">' + renderPostHeader(post) + body +
        (d.share && d.share.posts === true && body.indexOf('class="shareBar"') === -1 ? '<section class="blk blk-share">' + shareBar() + '</section>' : '') +
        (commentsOn(d, post) ? renderCommentsSection(d, post) : '') +
        '<div class="postBack"><a href="blog/">← ' + esc(blogTitle(d)) + '一覧へ</a></div></article>'
    });
  }

  // 記事一覧のページ（blog/index.html）
  function renderBlogPage(d) {
    const siteName = siteNameOf(d);
    const base = siteBase(d);
    const bt = blogTitle(d);
    const bn = (d.blog && typeof d.blog.nav === 'string' && d.blog.nav.trim()) || 'ブログ';
    return shell(d, {
      title: bt + ' | ' + siteName,
      desc: String((d.blog && d.blog.description) || ''),
      canonical: base ? base + 'blog/' : '',
      ogImage: url(((d.blocks || []).find(function (b) { return b && b.type === 'hero'; }) || {}).image),
      ogType: 'website',
      base: '../',
      logoLink: true,
      nav: '<nav><a href="./">トップ</a><a href="blog/">' + esc(bn) + '</a></nav>',
      main: '<section class="blk blk-blog"><h1 class="blogTitle">' + esc(bt) + '</h1><div class="postList">' +
        publicPosts(d).map(postCard).join('') + '</div></section>'
    });
  }

  return {
    BLOCK_TYPES: BLOCK_TYPES,
    youtubeId: youtubeId,
    mapEmbedUrl: mapEmbedUrl,
    esc: esc, url: url, link: link,
    validate: validate, renderBody: renderBody, renderPage: renderPage,
    renderPostPage: renderPostPage, renderBlogPage: renderBlogPage, renderPostHeader: renderPostHeader,
    commentsOn: commentsOn, socialHtml: socialHtml,
    publicPosts: publicPosts, slugOk: slugOk, validDate: validDate, dateJa: dateJa
  };
});
