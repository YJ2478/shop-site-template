# ブロックの種類と書き方

`site.json` の `"blocks"` の中に、上から順にブロックを並べます。並べ替えは、ブロックの順番を入れ替えるだけです。

共通の項目（hero と notice 以外で使えます）：

- `"id"`：ページ内リンク用の名前（半角英数字・`-`・`_`）。省略すると自動の番号になります
- `"nav"`：上のメニューに出す名前。書いたブロックだけがメニューに出ます
- `"title"`：ブロックの見出し

## hero（トップの大きな見出し）

```json
{
  "type": "hero",
  "name": "店名",
  "kana": "ローマ字などの小さな表記",
  "catch": "キャッチコピー",
  "emoji": "🐟",
  "image": "https://（背景写真のURL）",
  "button": { "label": "💬 チャットで予約・相談する", "action": "chat" }
}
```

- `image` を入れると背景が写真になり、`emoji` は表示されません
- `button.action` は、`"chat"`（チャットを開く）か、`https://…`・`tel:0000000000`・`#info` などのリンク先

## notice（お知らせの帯）

```json
{ "type": "notice", "text": "年末年始は12/30〜1/3までお休みします。" }
```

## text（文章）

```json
{ "type": "text", "id": "about", "nav": "店について", "title": "店について", "body": "1段落目。\n\n空行で段落が分かれます。" }
```

## image（写真1枚）

```json
{ "type": "image", "src": "https://…", "alt": "店の外観", "caption": "写真の説明（省略可）" }
```

`alt` は、写真の内容を短く書きます（検索・読み上げのために必要です）。

## split（写真＋文章の左右並び）

```json
{
  "type": "split",
  "title": "こだわり",
  "image": "https://…",
  "alt": "焼き台で焼いているところ",
  "side": "left",
  "heading": "一匹ずつ丁寧に",
  "body": "文章。\n\n空行で段落が分かれます。",
  "button": { "label": "電話する", "action": "tel:0000000000" }
}
```

- `side` は写真の位置です。`"left"`（写真が左）か `"right"`（写真が右）。省略すると左です
- `title`（大見出し）、`heading`（文章の小見出し）、`button` は省略できます
- `image` を省略すると、文章だけが表示されます
- スマホでは、写真が上、文章が下に並びます

## video（動画）

```json
{ "type": "video", "title": "お店の紹介", "url": "https://www.youtube.com/watch?v=XXXXXXXXXXX", "caption": "動画の下の文字（省略可）" }
```

- 使えるのは **YouTube の動画のURLだけ**です（`youtube.com/watch?v=…`、`youtu.be/…`、`youtube.com/shorts/…`）。ほかのURLは表示されません
- 動画のファイルそのものはアップロードしません。YouTube に「限定公開」でアップロードしたURLでも使えます
- 動画は広告の少ない `youtube-nocookie.com` の埋め込みで表示されます

## map（Googleマップ）

```json
{ "type": "map", "title": "アクセス", "address": "東京都千代田区千代田1-1", "caption": "駅から徒歩5分です" }
```

- `address`：住所または店名。この文字でGoogleマップを検索して、地図を表示します
- 地図の下に「Googleマップで開く（経路を調べる）」のボタンが付きます
- うまく表示されないときは、Googleマップで場所を開き、「共有」→「地図を埋め込む」に出るコードを `embed` に貼ってください（`<iframe …>` のコードを丸ごと貼れます。使えるのは Google の `maps/embed` のURLだけです）

```json
{ "type": "map", "title": "アクセス", "embed": "<iframe src=\"https://www.google.com/maps/embed?pb=…\"></iframe>" }
```

## gallery（写真を並べる）

```json
{
  "type": "gallery",
  "title": "店内の様子",
  "images": [
    { "src": "https://…", "alt": "カウンター席" },
    { "src": "assets/table.jpg", "alt": "テーブル席" }
  ]
}
```

- `"columns"`：列の数（`2`・`3`・`4`）。省略すると、画面の幅に合わせて自動で並びます。スマホでは、3列・4列は2列になります


## posts（記事一覧：トップページに最新の記事を並べる）

```json
{ "type": "posts", "title": "お知らせ・ブログ", "count": 3 }
```

- `count` は 3・6・9・12 のどれか。0（または省略）にすると、すべて表示します
- 公開できる記事が1件もないときは、何も表示されません
- 件数より記事が多いときは、「記事をすべて見る」のボタンが出ます

## ブログ（記事）の書き方

記事は、`site.json` の一番外側の `"posts"` に並べます。1つの記事が、1つのページ（`posts/記事の名前/`）になります。

```json
"posts": [
  {
    "slug": "new-menu",
    "title": "冬の新作が登場しました",
    "date": "2026-12-20",
    "summary": "ほくほくのさつまいもあんが登場。",
    "image": "https://…",
    "draft": false,
    "blocks": [
      { "type": "text", "body": "本文です。" },
      { "type": "image", "src": "https://…", "alt": "写真の説明" },
      { "type": "video", "url": "https://youtu.be/XXXXXXXXXXX" }
    ]
  }
]
```

- `slug`：ページのアドレスになる名前。半角の英小文字・数字・`-` だけ（例：`new-menu`）。ほかの記事と重ならないようにします
- `title`：記事の題名。`date`：`2026-12-31` の形
- `summary`：一覧のカードと、検索結果に出る説明文
- `image`：一覧のカードに出す写真（省略できます）
- `draft`：`true` の間は公開されません
- `blocks`：本文。`text`・`image`・`split`・`gallery`・`video`・`button`・`notice`・`menu`・`info` が使えます（`hero` と `posts` は記事の中では表示されません）
- 新しい順に並びます（同じ日付のときは、書いた順）
- 公開サイトのURL（`meta.siteUrl`）を入れておくと、サイトマップに記事が載ります

一覧ページ（`blog/`）の名前は、次のように変えられます（省略すると「ブログ」）。

```json
"blog": { "title": "お知らせ", "nav": "お知らせ" }
```

- 公開できる記事があるとき、上の帯に自動で `nav` の名前のリンクが付きます
- 記事を削除したり下書きに戻したりすると、そのページも自動で消えます

## menu（お品書き）

```json
{
  "type": "menu",
  "nav": "お品書き",
  "title": "お品書き",
  "groups": [
    { "cat": "たい焼き", "items": [ { "name": "あんこ", "price": "200円", "desc": "説明（省略可）", "image": "https://…（省略可）" } ] }
  ]
}
```

- お品書きの各項目に `image` を入れると、その項目の左に小さな写真が出ます（写真のない項目は、これまでどおりです）

## info（店舗情報の表）

```json
{ "type": "info", "nav": "店舗情報", "title": "店舗情報", "rows": [ ["営業時間", "10:00〜19:00"], ["定休日", "水曜日"] ] }
```

## button（ボタン1つ）

```json
{ "type": "button", "label": "電話する", "action": "tel:0000000000" }
```

## 画像の置き方

- 外部の画像：`https://` から始まるURLをそのまま書きます
- このリポジトリの画像：`assets/` フォルダに入れて、`"assets/ファイル名.jpg"` と書きます（半角英数字のファイル名にしてください）

---

## おすすめ商品（広告）`affiliate`

アフィリエイトリンクを載せる部品です。**「広告」の印と説明文が自動で付きます**（広告であることを隠さないための仕組みです。消せません）。

```json
{ "type": "affiliate", "title": "おすすめの道具",
  "note": "（空なら標準の説明文）",
  "items": [
    { "name": "商品名", "url": "https://…（アフィリエイトのURL）", "shop": "Amazon",
      "text": "紹介文", "image": "https://…", "button": "詳しく見る" }
  ] }
```

- リンクは `https://` だけ使えます。リンクには `rel="sponsored nofollow"` が自動で付きます。
- `name` と `url` のない商品は表示されません。
- ボタン部品にも `"ad": true` を足すと、「広告」の印が付いた広告リンクになります。

## 共有ボタン `share`

X・LINE・Facebook・リンクコピーのボタンです。スマホでは「アプリで共有」も出ます（Instagramなどに共有できます）。
`{ "type": "share", "title": "共有" }` で好きな場所に置けます。
全部の記事の最後に自動で出すには、`"share": { "posts": true }` を入れます。

## 上の帯・SNS

```json
"header": {
  "name": "店名", "logo": "https://…/logo.png",
  "links": [ { "label": "予約", "url": "https://…" } ],
  "cta": { "label": "📞 電話する", "action": "tel:0312345678" },
  "static": false
},
"social": { "instagram": "https://www.instagram.com/…", "x": "https://x.com/…" }
```

- `links` は5つまで（パソコンの画面のみ）。`cta` はスマホでも表示されます。
- `social` は下の帯にアイコンで並びます（instagram / x / youtube / facebook / line / tiktok / linkedin / threads。入れたものだけ表示）。
